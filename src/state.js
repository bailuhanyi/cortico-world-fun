/**
 * 出游状态的纯逻辑：一趟从进门到回家。
 *
 * 不碰文件、不碰定时器、不碰宿主，便于单测；World 只负责把结果变成工具回执。
 *
 * 状态形状（落 `<dataDir>/fun/state.json`）：
 * {
 *   day: '2026-11-15',            // 本地日期
 *   session: null | {             // 正在逛的这一趟；null = 没在逛
 *     id, placeId, placeName, scene, outfit,
 *     enteredAt, lastAt,          // ms
 *     visited: [{ area, note, at }],
 *     souvenirs: [string],
 *     photos: [string],
 *     events: [string],
 *   },
 *   draft: null,                  // 跨天超时、等待处理的行程
 *   trips: [{ placeId, placeName, scene, outfit, enteredAt, leftAt, visited, souvenirs, photos, events }],
 * }
 *
 * `trips` 只留最近若干条，给 `fun_view` 看；**不回家不落 trips**——
 * 中途关掉应用等于这趟没逛完，不该在纪念册里出现半趟。
 */

import { VENUES, hoursState, pickSome } from './venues.js';
import { normalizeWishes } from './wishes.js';
import { inspectStoryProgress, normalizeStoryProgress } from './story-packs.js';
import { normalizeExploration, recordExploration } from './exploration.js';
import { normalizeTimeline, normalizeRoute, normalizeRoutes, addMoment, timelineFor } from './journeys.js';
import { souvenirMenu } from './outing-details.js';
import { normalizeStoryCanon } from './story-canon.js';
import { dmBudget } from './story-dm.js';
import { normalizeStoryReceipts, storyBudget, AUTO_SEGMENTS } from './story-reliability.js';
import { FREE_TURN_CAP, normalizeFreeActions, normalizeStoryParty } from './story-free.js';

/** 纪念册最多留几趟。 */
export const MAX_TRIPS = 40;

const dayFormatterCache = new Map();

function dayFormatter(tz) {
  let f = dayFormatterCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    });
    dayFormatterCache.set(tz, f);
  }
  return f;
}

const hmFormatterCache = new Map();

function hmFormatter(tz) {
  let f = hmFormatterCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    });
    hmFormatterCache.set(tz, f);
  }
  return f;
}

/** 本地日期 YYYY-MM-DD。 */
export function dayIn(tz, nowMs) {
  return dayFormatter(tz).format(new Date(nowMs));
}

/** 本地时刻 HH:MM。 */
export function hmIn(tz, nowMs) {
  return hmFormatter(tz).format(new Date(nowMs));
}

/** 本地当天第几分钟（0–1439）。 */
export function minutesIn(tz, nowMs) {
  const [h, m] = hmIn(tz, nowMs).split(':').map(Number);
  return h * 60 + m;
}

/** 当天的新状态。 */
export function newState(day) {
  return { day, session: null, draft: null, route: null, routes: [], routeSeq: 0, exploration: [], storyCanon: [], trips: [], collection: [], keepsakeTrips: [], tripSeq: 0, wishes: [], trash: [], party: [] };
}

export function newTripId(placeId, enteredAt, leftAt) {
  return `${text(placeId, 80)}-${Number(enteredAt) || 0}-${Number(leftAt) || 0}`;
}

function seedCollection(trips, timezone = 'Asia/Shanghai') {
  const entries = [];
  for (const trip of Array.isArray(trips) ? trips : []) {
    if (trip?.storyRun?.canonical === false) continue;
    const placeId = text(trip?.placeId, 80);
    const placeName = text(trip?.placeName, 40) || placeId;
    const day = tripDay(trip, timezone);
    for (const name of new Set(textList(trip?.souvenirs, 12, 40))) {
      entries.push({ placeId, placeName, name, day, at: Number(trip.leftAt) || 0, tripId: text(trip.id, 100) });
    }
  }
  return mergeCollection([], entries);
}

function mergeKeptTrips(kept, recent) {
  const map = new Map();
  for (const raw of [...(Array.isArray(kept) ? kept : []), ...(Array.isArray(recent) ? recent.filter((t) => t?.favorite) : [])]) {
    const key = stableTripId(raw);
    const trip = normalizeTrip(raw, key);
    if (trip) map.set(trip.id, trip);
  }
  return [...map.values()].sort((a, b) => b.leftAt - a.leftAt);
}

function stableTripId(raw) {
  const id = text(raw?.id, 100);
  return id || newTripId(raw?.placeId, raw?.enteredAt, raw?.leftAt);
}

function pruneTripIds(ids, retainedIds = null, max = 100) {
  const unique = [];
  const seen = new Set();
  for (const raw of Array.isArray(ids) ? ids : []) {
    const id = text(raw, 100);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    unique.push(id);
  }
  if (unique.length <= max) return unique;
  const keep = new Set();
  if (retainedIds && retainedIds.size) {
    const priority = unique.filter((id) => retainedIds.has(id));
    for (const id of priority.slice(-max)) keep.add(id);
  }
  if (keep.size < max) {
    const rest = unique.filter((id) => !keep.has(id));
    for (const id of rest.slice(-(max - keep.size))) keep.add(id);
  }
  return unique.filter((id) => keep.has(id));
}

function mergeCollection(existing, additions, retainedIds = null) {
  const map = new Map();
  for (const item of [...(Array.isArray(existing) ? existing : []), ...(Array.isArray(additions) ? additions : [])]) {
    const placeId = text(item?.placeId, 80);
    const name = text(item?.name, 40);
    if (!placeId || !name) continue;
    const key = `${placeId}::${name}`;
    const day = text(item.day, 10);
    const at = Number(item.at) || 0;
    const incomingIds = Array.isArray(item.tripIds)
      ? item.tripIds.map((x) => text(x, 100)).filter(Boolean)
      : (item.tripId ? [text(item.tripId, 100)].filter(Boolean) : []);
    const cur = map.get(key);
    if (!cur) {
      map.set(key, {
        key, placeId, placeName: text(item.placeName, 40) || placeId, name,
        firstDay: text(item.firstDay, 10) || day, lastDay: text(item.lastDay, 10) || day,
        firstAt: Number(item.firstAt) || at, lastAt: Number(item.lastAt) || at,
        times: Math.max(1, Number(item.times) || 1),
        tripIds: incomingIds,
      });
    } else {
      cur.times += Math.max(1, Number(item.times) || 1);
      for (const tripId of incomingIds) if (!cur.tripIds.includes(tripId)) cur.tripIds.push(tripId);
      if (day && (!cur.firstDay || day < cur.firstDay)) { cur.firstDay = day; cur.firstAt = at; }
      if (day && (!cur.lastDay || day > cur.lastDay)) { cur.lastDay = day; cur.lastAt = at; }
    }
  }
  const result = [...map.values()];
  for (const entry of result) {
    entry.tripIds = pruneTripIds(entry.tripIds, retainedIds, 100);
  }
  return result.sort((a, b) => b.lastAt - a.lastAt || a.name.localeCompare(b.name));
}

const text = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** 本地日期形状：`YYYY-MM-DD`。存在 trip 上，读回来时校验形状而不是重新换算。 */
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function textList(v, maxItems, maxLen) {
  const arr = Array.isArray(v) ? v : [];
  return arr.map((x) => text(x, maxLen)).filter(Boolean).slice(0, maxItems);
}

export const TRIP_LIMITS = { areas: 30, souvenirs: 12, photos: 12, ate: 20, note: 120 };

function normalizeVisited(v) {
  const arr = Array.isArray(v) ? v : [];
  const out = [];
  for (const it of arr) {
    if (!it || typeof it !== 'object') continue;
    const area = text(it.area, 40);
    if (!area) continue;
    out.push({
      area,
      note: text(it.note, TRIP_LIMITS.note),
      at: Number.isFinite(Number(it.at)) ? Number(it.at) : 0,
    });
    if (out.length >= TRIP_LIMITS.areas) break;
  }
  return out;
}

function normalizeAte(v) {
  const arr = Array.isArray(v) ? v : [];
  const out = [];
  for (const it of arr) {
    if (!it || typeof it !== 'object') continue;
    const item = text(it.item, 30);
    if (!item) continue;
    out.push({
      item,
      verb: text(it.verb, 4) || '吃',
      at: Number.isFinite(Number(it.at)) ? Number(it.at) : 0,
    });
    if (out.length >= TRIP_LIMITS.ate) break;
  }
  return out;
}

function normalizeChoices(v) {
  const arr = Array.isArray(v) ? v : [];
  return arr.map((x) => ({
    event: text(x?.event, 120), option: text(x?.option, 60), result: text(x?.result, 160), at: Number(x?.at) || 0,
    ...(['owner', 'fish', 'joint'].includes(x?.actor) ? { actor: x.actor, label: text(x.label, 100) } : {}),
    ...(x?.actor === 'fish' && x.reason ? { reason: text(x.reason, 120) } : {}),
    ...(x?.substituted === true ? { substituted: true } : {}),
    ...(x?.actor === 'joint' && Array.isArray(x.votes) ? { votes: x.votes.filter((vote) => ['owner', 'fish'].includes(vote.actor) && typeof vote.option === 'string').slice(0, 2).map((vote) => ({ actor: vote.actor, option: text(vote.option, 24) })) } : {}),
  })).filter((x) => x.event && x.option).slice(0, 20);
}

const FREE_NAME_RE = /^[a-z0-9_-]{1,24}$/;

/** 自由模式那一趟的持久状态；槽位合法性在读取时按场景包再裁一次。 */
function normalizeFreeRun(raw, party = []) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const turnCeiling = FREE_TURN_CAP * AUTO_SEGMENTS;
  const turn = Number.isSafeInteger(raw.turn) && raw.turn >= 0 ? Math.min(raw.turn, turnCeiling) : 0;
  const turnBase = Number.isSafeInteger(raw.turnBase) && raw.turnBase >= 0 ? Math.min(raw.turnBase, turnCeiling) : 0;
  const segment = Number.isSafeInteger(raw.segment) && raw.segment >= 0 ? Math.min(raw.segment, AUTO_SEGMENTS - 1) : 0;
  const redo = Number.isSafeInteger(raw.redo) && raw.redo >= 0 ? Math.min(raw.redo, 100_000) : 0;
  const facts = {};
  if (raw.facts && typeof raw.facts === 'object' && !Array.isArray(raw.facts)) {
    for (const [id, value] of Object.entries(raw.facts).slice(0, 24)) {
      if (FREE_NAME_RE.test(id) && typeof value === 'string') facts[id] = text(value, 200);
    }
  }
  const flags = {};
  if (raw.flags && typeof raw.flags === 'object' && !Array.isArray(raw.flags)) {
    for (const [id, value] of Object.entries(raw.flags).slice(0, 24)) {
      if (FREE_NAME_RE.test(id) && typeof value === 'boolean') flags[id] = value;
    }
  }
  const counters = {};
  if (raw.counters && typeof raw.counters === 'object' && !Array.isArray(raw.counters)) {
    for (const [id, value] of Object.entries(raw.counters).slice(0, 24)) {
      if (FREE_NAME_RE.test(id) && Number.isSafeInteger(value)) counters[id] = Math.min(100, Math.max(0, value));
    }
  }
  const log = (Array.isArray(raw.log) ? raw.log : []).slice(-40).flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const narration = entry.unstructured === true && typeof entry.narration === 'string'
      ? entry.narration.slice(0, 1500) : text(entry.narration, 900);
    if (!narration) return [];
    const actions = normalizeFreeActions(entry.actions, party);
    return [{ turn: Number.isSafeInteger(entry.turn) && entry.turn >= 0 ? entry.turn : 0, from: text(entry.from, 40),
      ...(entry.who ? { who: text(entry.who, 200) } : {}), say: typeof entry.say === 'string' ? entry.say.trim().slice(0, 1500) : '', narration,
      at: Number.isFinite(Number(entry.at)) ? Number(entry.at) : 0, ...(entry.unstructured === true ? { unstructured: true } : {}),
      ...(actions.ok ? { actions: actions.actions } : {}) }];
  });
  return { turn, turnBase, segment, redo, facts, flags, counters, summary: text(raw.summary, 200), log,
    ended: typeof raw.ended === 'string' && FREE_NAME_RE.test(raw.ended) ? raw.ended : null };
}

function authorNoteFields(value) {
  const authorNote = typeof value === 'string' && !/[\r\n]/.test(value) ? text(value, 120) : '';
  return authorNote ? { authorNote } : {};
}

function normalizeStoryRun(raw) {
  const packId = text(raw?.packId, 24);
  const revision = text(raw?.revision, 60);
  const title = text(raw?.title, 80);
  if (!packId || !revision || !title) return {};
  const seq = Number.isSafeInteger(raw.seq) && raw.seq >= 0 ? raw.seq : 0;
  const party = normalizeStoryParty(raw.party);
  const checkpoints = (Array.isArray(raw.checkpoints) ? raw.checkpoints : []).slice(-32).map((item) => {
    const id = text(item?.id, 80); const nodeId = text(item?.nodeId, 24);
    if (!id || !nodeId) return null;
    const free = normalizeFreeRun(item?.free, party);
    return { id, nodeId, packId: text(item?.packId, 24) || packId, runId: text(item?.runId, 100) || null, revision: text(item?.revision, 60) || revision,
      resourceVersion: text(item?.resourceVersion, 80) || 'legacy-unknown',
      seq: Number.isSafeInteger(item?.seq) && item.seq >= 0 ? item.seq : 0,
      budget: storyBudget(item?.budget),
      ...authorNoteFields(item.authorNote),
      progress: normalizeStoryProgress(item?.progress), events: textList(item?.events, 16, 120),
      visited: normalizeVisited(item?.visited), choices: normalizeChoices(item?.choices), timeline: normalizeTimeline(item?.timeline),
      ...(free ? { free } : {}),
      pendingChoice: normalizePendingChoice(item?.pendingChoice), at: Number.isFinite(Number(item?.at)) ? Number(item.at) : 0 };
  }).filter(Boolean);
  const free = normalizeFreeRun(raw.free, party);
  return { storyRun: { packId, revision, title, endingNodeId: text(raw.endingNodeId, 24) || null, seq, budget: storyBudget(raw.budget), dmBudget: dmBudget(raw.dmBudget),
    ...authorNoteFields(raw.authorNote),
    ...(free ? { free } : {}),
    autoplay: raw.autoplay === true,
    freeCalls: Number.isSafeInteger(raw.freeCalls) && raw.freeCalls >= 0 ? Math.min(raw.freeCalls, AUTO_SEGMENTS * (FREE_TURN_CAP * 4 + 8)) : 0,
    forkToken: typeof raw.forkToken === 'string' && /^[A-Za-z0-9_-]{16,80}$/.test(raw.forkToken) ? raw.forkToken : null,
    participation: raw.participation === 'duo' ? 'duo' : 'solo',
    party,
    runId: text(raw.runId, 100) || null, sourceRunId: text(raw.sourceRunId, 100) || null, sourceMemoryId: text(raw.sourceMemoryId, 100) || null,
    sourceCheckpointId: text(raw.sourceCheckpointId, 80) || null,
    canonical: raw.canonical !== false, resourceVersion: text(raw.resourceVersion, 80) || 'legacy-unknown', checkpoints } };
}

function normalizePendingChoice(v) {
  if (!v || typeof v !== 'object') return null;
  const options = Array.isArray(v.options) ? v.options.map((x) => ({ id: text(x?.id, 50), label: text(x?.label, 100), result: text(x?.result, 160) })).filter((x) => x.id && x.label).slice(0, 4) : [];
  const id = text(v.id, 100); const event = text(v.event, 120);
  if (!id || !event || !options.length) return null;
  const votes = {};
  for (const actor of ['owner', 'fish']) if (typeof v.votes?.[actor] === 'string' && options.some((option) => option.id === v.votes[actor])) votes[actor] = v.votes[actor];
  const actor = ['owner', 'fish', 'joint'].includes(v.actor) ? v.actor : null;
  const jointResolution = ['require-agreement', 'owner-final', 'fish-final'].includes(v.jointResolution) ? v.jointResolution : null;
  return { id, event, area: text(v.area, 40), prompt: text(v.prompt, 160), options,
    ...(actor ? { actor } : {}), ...(jointResolution ? { jointResolution } : {}), ...(Object.keys(votes).length ? { votes } : {}) };
}

function isStoryPendingChoice(outing) {
  const run = outing?.storyRun;
  const choiceId = text(outing?.pendingChoice?.id, 100);
  return Boolean(run?.packId && run?.revision && choiceId && normalizeStoryProgress(outing?.storyProgress).some((entry) =>
    entry.waitingChoiceId === choiceId && entry.packId === run.packId && entry.revision === run.revision));
}

function normalizeTrip(raw, fallbackId = '') {
  if (!raw || typeof raw !== 'object') return null;
  const placeId = text(raw.placeId, 80);
  if (!placeId) return null;
  return {
    id: fallbackId || text(raw.id, 100) || newTripId(placeId, raw.enteredAt, raw.leftAt),
    placeId,
    sequence: Number.isSafeInteger(raw.sequence) && raw.sequence > 0 ? raw.sequence : 0,
    placeName: text(raw.placeName, 40) || placeId,
    scene: text(raw.scene, 40),
    outfit: text(raw.outfit, 40),
    // 跟谁一起去的：只进回执不留档的话，「上一次是和阿岚去的」这种话永远说不出来。
    company: text(raw.company, 40),
    enteredAt: Number.isFinite(Number(raw.enteredAt)) ? Number(raw.enteredAt) : 0,
    leftAt: Number.isFinite(Number(raw.leftAt)) ? Number(raw.leftAt) : 0,
    pausedMs: Number.isFinite(raw.pausedMs) ? Math.max(0, raw.pausedMs) : 0,
    routeId: text(raw.routeId, 100),
    routeOrder: [1, 2].includes(raw.routeOrder) ? raw.routeOrder : 0,
    phases: [...new Set(textList(raw.phases, 20, 40))],
    branchSeen: [...new Set(textList(raw.branchSeen, 40, 100))],
    storyProgress: normalizeStoryProgress(raw.storyProgress),
    ...normalizeStoryRun(raw.storyRun),
    timelineTruncated: raw.timelineTruncated === true || (Array.isArray(raw.timeline) && raw.timeline.length > 240),
    timeline: normalizeTimeline(raw.timeline?.length ? raw.timeline : timelineFor({ ...raw, placeName: text(raw.placeName, 40) || placeId })),
    /**
     * 回家那天的**本地**日期（YYYY-MM-DD）。
     *
     * 为什么单存一个：`leftAt` 是毫秒，换算成「哪天」需要时区。老代码用
     * `toISOString().slice(0,10)` 取 UTC 日期，于是上海时间早上 8 点前收的摊
     * 会被算成前一天——「同一天早上去过两次」会被说成「上一次是昨天」。
     * 回家时由 World 按它自己的时区算好存下来，读的人就不用再猜了。
     */
    leftDay: DAY_RE.test(text(raw.leftDay, 10)) ? text(raw.leftDay, 10) : '',
    /** 回家时说的那一句（和 `visited[].note` 不是一回事：那是逛某处时记的）。 */
    note: text(raw.note, 120),
    ...(Number.isSafeInteger(raw.visitCount) && raw.visitCount > 0 ? { visitCount: raw.visitCount } : {}),
    ...(text(raw.familiarity, 20) ? { familiarity: text(raw.familiarity, 20) } : {}),
    ...(text(raw.postcard, 200) ? { postcard: text(raw.postcard, 200) } : {}),
    favorite: raw.favorite === true,
    // 自动出门的标记：稀疏写入，老行程没有这个键就还是原样。
    ...(raw.auto === true ? { auto: true } : {}),
    visited: normalizeVisited(raw.visited),
    souvenirs: textList(raw.souvenirs, TRIP_LIMITS.souvenirs, 40),
    photos: textList(raw.photos, TRIP_LIMITS.photos, 60),
    ate: normalizeAte(raw.ate),
    events: textList(raw.events, 16, 120),
    choices: normalizeChoices(raw.choices),
  };
}

export function normalizeSession(raw) {
  const trip = normalizeTrip(raw);
  if (!trip) return null;
  return {
    ...trip,
    id: text(raw.id, 100) || `${trip.placeId}-${trip.enteredAt}`,
    ...(raw.encounter ? { encounter: { ...raw.encounter } } : {}),
    lastAt: Number.isFinite(Number(raw.lastAt)) ? Number(raw.lastAt) : trip.enteredAt,
    // 仅选项式故事的真实待选由 storyProgress.waitingChoiceId 锚定；普通出游的旧岔路已下线。
    pendingChoice: isStoryPendingChoice(raw) ? normalizePendingChoice(raw.pendingChoice) : null,
  };
}

/** 只读区分正在逛和跨天超时的未完行程。 */
export function outingStatus(state, day, nowMs, ttlMin, timezone = 'Asia/Shanghai') {
  const session = state?.session ?? null;
  const lastAt = session?.lastAt || session?.enteredAt;
  const expired = session && !sessionAlive(session, nowMs, ttlMin)
    && (lastAt ? dayIn(timezone, lastAt) : state.day) !== day;
  return { session: expired ? null : session, draft: expired ? session : (state?.draft ?? null) };
}

/** 兼容旧状态，跨天超时只暂停行程，仍保留已发生的事。 */
/** 回收站最多留几趟；更早的自动彻底删掉。 */
export const MAX_TRASH_TRIPS = 30;

const TRASH_SOURCES = new Set(['trips', 'keepsakeTrips']);

function normalizeTrashSources(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [...new Set(raw.filter((source) => TRASH_SOURCES.has(source)))];
  return out.length ? out : null;
}

/**
 * 回收站：删除的行程先放这里，可恢复，也可彻底删除。
 * 只认能解析的行程；同一条不重复放。
 */
function normalizeTrash(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const entry of raw.slice(-MAX_TRASH_TRIPS * 2)) {
    const trip = normalizeTrip(entry?.trip);
    if (!trip || seen.has(trip.id)) continue;
    seen.add(trip.id);
    const sources = normalizeTrashSources(entry?.sources);
    const from = entry?.from === 'keepsakeTrips'
      ? 'keepsakeTrips'
      : entry?.from === 'trips'
        ? 'trips'
        : sources?.includes('keepsakeTrips') || trip.favorite === true
          ? 'keepsakeTrips'
          : 'trips';
    out.push({
      id: text(entry?.id, 100) || `trash-${trip.id}`,
      from,
      ...(sources ? { sources } : {}),
      deletedAt: Number.isFinite(Number(entry?.deletedAt)) ? Number(entry.deletedAt) : 0,
      trip,
    });
  }
  return out.slice(-MAX_TRASH_TRIPS);
}

const TIMELINE_KINDS = new Set(['enter', 'area', 'event', 'choice', 'buy', 'photo', 'consume', 'close']);
const WISH_TYPES = new Set(['visit', 'area', 'phase', 'souvenir']);
const WISH_STATUSES = new Set(['active', 'paused', 'completed', 'cancelled']);
const ROUTE_STATUSES = new Set(['planned', 'active', 'between', 'completed', 'cancelled']);
const CHOICE_ACTORS = new Set(['owner', 'fish', 'joint']);
const JOINT_RESOLUTIONS = new Set(['require-agreement', 'owner-final', 'fish-final']);
const RECEIPT_ACTIONS = new Set(['start', 'move', 'choose', 'resume', 'close', 'say', 'redo']);
const DIGEST_RE = /^[\w-]{43}$/;
const FORK_TOKEN_RE = /^[A-Za-z0-9_-]{16,80}$/;

function isPlainObject(v) {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function hasText(v, max) {
  return typeof v === 'string' && text(v, max).length > 0;
}

function isNonNegNumber(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isNonNegInt(v) {
  return Number.isSafeInteger(v) && v >= 0;
}

function isPosInt(v) {
  return Number.isSafeInteger(v) && v > 0;
}

function isOptionalDay(v) {
  return typeof v === 'string' && (v === '' || DAY_RE.test(v));
}

function isValidWishTimestamp(v) {
  return (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && !Number.isNaN(Date.parse(v)));
}

function inspectStringArray(v, path) {
  if (!Array.isArray(v)) return `${path} 不是数组`;
  for (let i = 0; i < v.length; i += 1) {
    if (typeof v[i] !== 'string') return `${path}[${i}] 不是字符串`;
  }
  return null;
}

function inspectVisited(raw, path) {
  if (!Array.isArray(raw)) return `${path} 不是数组`;
  for (let i = 0; i < raw.length; i += 1) {
    const it = raw[i];
    if (!isPlainObject(it) || !hasText(it.area, 40)) return `${path}[${i}] 缺少有效的 area`;
    if (it.note !== undefined && it.note !== null && typeof it.note !== 'string') {
      return `${path}[${i}].note 不是字符串`;
    }
    if (it.at !== undefined && !isNonNegNumber(it.at)) return `${path}[${i}].at 不是有效数字`;
  }
  return null;
}

function inspectAte(raw, path) {
  if (!Array.isArray(raw)) return `${path} 不是数组`;
  for (let i = 0; i < raw.length; i += 1) {
    const it = raw[i];
    if (!isPlainObject(it) || !hasText(it.item, 30)) return `${path}[${i}] 缺少有效的 item`;
    if (it.verb !== undefined && it.verb !== null && typeof it.verb !== 'string') {
      return `${path}[${i}].verb 不是字符串`;
    }
    if (it.at !== undefined && !isNonNegNumber(it.at)) return `${path}[${i}].at 不是有效数字`;
  }
  return null;
}

function inspectChoices(raw, path) {
  if (!Array.isArray(raw)) return `${path} 不是数组`;
  for (let i = 0; i < raw.length; i += 1) {
    const it = raw[i];
    if (!isPlainObject(it) || !hasText(it.event, 120) || !hasText(it.option, 60)) {
      return `${path}[${i}] 缺少有效的 event 或 option`;
    }
    for (const key of ['result', 'label', 'reason']) {
      if (it[key] !== undefined && it[key] !== null && typeof it[key] !== 'string') {
        return `${path}[${i}].${key} 不是字符串`;
      }
    }
    if (it.at !== undefined && !isNonNegNumber(it.at)) return `${path}[${i}].at 不是有效数字`;
    if (it.actor !== undefined && !CHOICE_ACTORS.has(it.actor)) return `${path}[${i}].actor 无效`;
    if (it.substituted !== undefined && typeof it.substituted !== 'boolean') {
      return `${path}[${i}].substituted 不是布尔值`;
    }
    if (it.votes !== undefined) {
      if (!Array.isArray(it.votes)) return `${path}[${i}].votes 不是数组`;
      for (let j = 0; j < it.votes.length; j += 1) {
        const vote = it.votes[j];
        if (!isPlainObject(vote) || (vote.actor !== 'owner' && vote.actor !== 'fish') || typeof vote.option !== 'string') {
          return `${path}[${i}].votes[${j}] 无效`;
        }
      }
    }
  }
  return null;
}

function inspectTimeline(raw, path) {
  if (!Array.isArray(raw)) return `${path} 不是数组`;
  for (let i = 0; i < raw.length; i += 1) {
    const it = raw[i];
    if (!isPlainObject(it) || !TIMELINE_KINDS.has(it.kind) || !hasText(it.text, 240)) {
      return `${path}[${i}] 的 kind 或 text 无效`;
    }
    if (it.storyTripId !== undefined && (it.kind !== 'event' || !hasText(it.storyTripId, 100))) {
      return `${path}[${i}] 关联的故事行程编号无效`;
    }
    if (it.at !== undefined && it.at !== null && !isNonNegNumber(it.at)) {
      return `${path}[${i}].at 不是有效数字`;
    }
    for (const key of ['area', 'event']) {
      if (it[key] !== undefined && it[key] !== null && typeof it[key] !== 'string') {
        return `${path}[${i}].${key} 不是字符串`;
      }
    }
  }
  return null;
}

function inspectPendingChoice(raw, path) {
  if (!isPlainObject(raw)) return `${path} 不是对象`;
  if (!hasText(raw.id, 100)) return `${path} 缺少有效的 id`;
  if (!hasText(raw.event, 120)) return `${path} 缺少有效的 event`;
  for (const key of ['area', 'prompt']) {
    if (raw[key] !== undefined && raw[key] !== null && typeof raw[key] !== 'string') {
      return `${path}.${key} 不是字符串`;
    }
  }
  if (raw.actor !== undefined && !CHOICE_ACTORS.has(raw.actor)) return `${path}.actor 无效`;
  if (raw.jointResolution !== undefined && raw.jointResolution !== null && !JOINT_RESOLUTIONS.has(raw.jointResolution)) {
    return `${path}.jointResolution 无效`;
  }
  if (!Array.isArray(raw.options) || !raw.options.length) return `${path}.options 必须是非空数组`;
  for (let i = 0; i < raw.options.length; i += 1) {
    const opt = raw.options[i];
    if (!isPlainObject(opt) || !hasText(opt.id, 50) || !hasText(opt.label, 100)) {
      return `${path}.options[${i}] 缺少有效的 id 或 label`;
    }
    if (opt.result !== undefined && opt.result !== null && typeof opt.result !== 'string') {
      return `${path}.options[${i}].result 不是字符串`;
    }
  }
  if (raw.votes !== undefined) {
    if (!isPlainObject(raw.votes)) return `${path}.votes 不是对象`;
    const optionIds = new Set(raw.options.map((opt) => text(opt.id, 50)));
    for (const [k, v] of Object.entries(raw.votes)) {
      if ((k !== 'owner' && k !== 'fish') || typeof v !== 'string' || !optionIds.has(v)) {
        return `${path}.votes.${k} 无效`;
      }
    }
  }
  return null;
}

function inspectBudget(raw, path, intKeys) {
  if (!isPlainObject(raw)) return `${path} 不是对象`;
  for (const k of intKeys) {
    if (raw[k] !== undefined && !isNonNegInt(raw[k])) return `${path}.${k} 不是非负安全整数`;
  }
  if (raw.attemptStep !== undefined && raw.attemptStep !== null && typeof raw.attemptStep !== 'string') {
    return `${path}.attemptStep 不是字符串`;
  }
  return null;
}

function inspectStoryBudget(raw, path) {
  return inspectBudget(raw, path, ['steps', 'calls', 'attempts', 'segment']);
}

function inspectDmBudget(raw, path) {
  return inspectBudget(raw, path, ['calls', 'attempts', 'knownUsageCalls', 'unknownUsageCalls', 'inputTokens', 'outputTokens', 'totalTokens']);
}

function inspectFreeRun(raw, path) {
  if (!isPlainObject(raw)) return `${path} 不是对象`;
  for (const k of ['turn', 'turnBase', 'segment', 'redo']) {
    if (raw[k] !== undefined && !isNonNegInt(raw[k])) return `${path}.${k} 不是非负安全整数`;
  }
  for (const [key, checkVal] of [
    ['facts', (v) => typeof v === 'string'],
    ['flags', (v) => typeof v === 'boolean'],
    ['counters', (v) => Number.isSafeInteger(v) && v >= 0 && v <= 100],
  ]) {
    if (raw[key] !== undefined) {
      if (!isPlainObject(raw[key])) return `${path}.${key} 不是对象`;
      for (const [k, v] of Object.entries(raw[key])) {
        if (!FREE_NAME_RE.test(k) || !checkVal(v)) return `${path}.${key}.${k} 无效`;
      }
    }
  }
  if (raw.summary !== undefined && raw.summary !== null && typeof raw.summary !== 'string') {
    return `${path}.summary 不是字符串`;
  }
  if (raw.ended !== undefined && raw.ended !== null && (typeof raw.ended !== 'string' || !FREE_NAME_RE.test(raw.ended))) {
    return `${path}.ended 无效`;
  }
  if (raw.log !== undefined) {
    if (!Array.isArray(raw.log)) return `${path}.log 不是数组`;
    for (let i = 0; i < raw.log.length; i += 1) {
      const entry = raw.log[i];
      const entryPath = `${path}.log[${i}]`;
      if (!isPlainObject(entry)) return `${entryPath} 不是对象`;
      if (entry.unstructured !== undefined && typeof entry.unstructured !== 'boolean') {
        return `${entryPath}.unstructured 不是布尔值`;
      }
      const okNarration = typeof entry.narration === 'string'
        && (entry.unstructured === true ? entry.narration.length > 0 : text(entry.narration, 900).length > 0);
      if (!okNarration) return `${entryPath} 缺少有效的 narration`;
      if (entry.turn !== undefined && !isNonNegInt(entry.turn)) return `${entryPath}.turn 不是非负安全整数`;
      if (entry.at !== undefined && !isNonNegNumber(entry.at)) return `${entryPath}.at 不是有效时间戳`;
      for (const k of ['from', 'who', 'say']) {
        if (entry[k] !== undefined && entry[k] !== null && typeof entry[k] !== 'string') {
          return `${entryPath}.${k} 不是字符串`;
        }
      }
      if (entry.actions !== undefined) {
        if (!Array.isArray(entry.actions) || entry.actions.length === 0 || entry.actions.length > 20) {
          return `${entryPath}.actions 须为 1–20 项数组`;
        }
        for (let j = 0; j < entry.actions.length; j += 1) {
          const act = entry.actions[j];
          if (!isPlainObject(act) || !hasText(act.who, 40) || !hasText(act.say, 500)) {
            return `${entryPath}.actions[${j}] 缺少有效的 who 或 say`;
          }
        }
      }
    }
  }
  return null;
}

function inspectPartyList(raw, path) {
  if (!Array.isArray(raw)) return `${path} 不是数组`;
  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (!isPlainObject(entry) || !hasText(entry.who, 40)) return `${path}[${i}] 缺少有效的 who`;
    if (entry.tag !== undefined && entry.tag !== null && typeof entry.tag !== 'string') {
      return `${path}[${i}].tag 不是字符串`;
    }
  }
  return null;
}

function inspectStoryRun(raw, path) {
  if (!isPlainObject(raw)) return `${path} 不是对象`;
  if (!hasText(raw.packId, 24) || !hasText(raw.revision, 60) || !hasText(raw.title, 80)) {
    return `${path} 缺少有效的 packId、revision 或 title`;
  }
  if (raw.participation !== undefined && raw.participation !== 'solo' && raw.participation !== 'duo') {
    return `${path}.participation 无效`;
  }
  if (raw.canonical !== undefined && typeof raw.canonical !== 'boolean') {
    return `${path}.canonical 不是布尔值`;
  }
  for (const k of ['seq', 'freeCalls']) {
    if (raw[k] !== undefined && !isNonNegInt(raw[k])) return `${path}.${k} 不是非负安全整数`;
  }
  if (raw.autoplay !== undefined && typeof raw.autoplay !== 'boolean') {
    return `${path}.autoplay 不是布尔值`;
  }
  if (raw.budget !== undefined && raw.budget !== null) {
    const budgetErr = inspectStoryBudget(raw.budget, `${path}.budget`);
    if (budgetErr) return budgetErr;
  }
  if (raw.dmBudget !== undefined && raw.dmBudget !== null) {
    const dmBudgetErr = inspectDmBudget(raw.dmBudget, `${path}.dmBudget`);
    if (dmBudgetErr) return dmBudgetErr;
  }
  if (raw.authorNote !== undefined && raw.authorNote !== null && (typeof raw.authorNote !== 'string' || /[\r\n]/.test(raw.authorNote))) {
    return `${path}.authorNote 无效`;
  }
  if (raw.forkToken !== undefined && raw.forkToken !== null && (typeof raw.forkToken !== 'string' || !FORK_TOKEN_RE.test(raw.forkToken))) {
    return `${path}.forkToken 无效`;
  }
  for (const k of ['endingNodeId', 'runId', 'sourceRunId', 'sourceMemoryId', 'sourceCheckpointId', 'resourceVersion']) {
    if (raw[k] !== undefined && raw[k] !== null && typeof raw[k] !== 'string') {
      return `${path}.${k} 不是字符串`;
    }
  }
  if (raw.checkpoints !== undefined) {
    if (!Array.isArray(raw.checkpoints)) return `${path}.checkpoints 不是数组`;
    for (let i = 0; i < raw.checkpoints.length; i += 1) {
      const cp = raw.checkpoints[i];
      const cpPath = `${path}.checkpoints[${i}]`;
      if (!isPlainObject(cp) || !hasText(cp.id, 80) || !hasText(cp.nodeId, 24)) {
        return `${cpPath} 缺少有效的 id 或 nodeId`;
      }
      for (const k of ['packId', 'runId', 'revision', 'resourceVersion']) {
        if (cp[k] !== undefined && cp[k] !== null && typeof cp[k] !== 'string') {
          return `${cpPath}.${k} 不是字符串`;
        }
      }
      if (cp.authorNote !== undefined && cp.authorNote !== null && (typeof cp.authorNote !== 'string' || /[\r\n]/.test(cp.authorNote))) {
        return `${cpPath}.authorNote 无效`;
      }
      if (cp.seq !== undefined && !isNonNegInt(cp.seq)) return `${cpPath}.seq 不是非负安全整数`;
      if (cp.at !== undefined && !isNonNegNumber(cp.at)) return `${cpPath}.at 不是有效时间戳`;
      if (cp.budget !== undefined && cp.budget !== null) {
        const budgetErr = inspectStoryBudget(cp.budget, `${cpPath}.budget`);
        if (budgetErr) return budgetErr;
      }
      if (cp.progress !== undefined) {
        const err = inspectStoryProgress(cp.progress, `${cpPath}.progress`);
        if (err) return err;
      }
      for (const [k, fn] of [
        ['events', inspectStringArray],
        ['visited', inspectVisited],
        ['choices', inspectChoices],
        ['timeline', inspectTimeline],
      ]) {
        if (cp[k] !== undefined) {
          const err = fn(cp[k], `${cpPath}.${k}`);
          if (err) return err;
        }
      }
      if (cp.pendingChoice !== undefined && cp.pendingChoice !== null) {
        const pendingErr = inspectPendingChoice(cp.pendingChoice, `${cpPath}.pendingChoice`);
        if (pendingErr) return pendingErr;
      }
      if (cp.free !== undefined && cp.free !== null) {
        const freeErr = inspectFreeRun(cp.free, `${cpPath}.free`);
        if (freeErr) return freeErr;
      }
    }
  }
  if (raw.free !== undefined && raw.free !== null) {
    const freeErr = inspectFreeRun(raw.free, `${path}.free`);
    if (freeErr) return freeErr;
  }
  if (raw.party !== undefined) {
    const partyErr = inspectPartyList(raw.party, `${path}.party`);
    if (partyErr) return partyErr;
  }
  return null;
}

function inspectTrip(raw, path, { checkPendingChoice = false } = {}) {
  if (!isPlainObject(raw)) return `${path} 不是对象`;
  if (!hasText(raw.placeId, 80)) return `${path} 缺少有效的 placeId`;
  if (raw.encounter !== undefined) {
    const offer = raw.encounter;
    if (!checkPendingChoice || raw.storyRun || !isPlainObject(offer) || !hasText(offer.packId, 24)
      || !hasText(offer.revision, 100) || !hasText(offer.area, 80)
      || !Array.isArray(raw.visited) || !raw.visited.some((visit) => visit?.area === offer.area)) return `${path}.encounter 无效`;
  }
  for (const key of ['id', 'placeName', 'scene', 'outfit', 'company', 'routeId', 'note', 'familiarity', 'postcard']) {
    if (raw[key] !== undefined && raw[key] !== null && typeof raw[key] !== 'string') {
      return `${path}.${key} 不是字符串`;
    }
  }
  for (const key of ['enteredAt', 'leftAt', 'lastAt', 'pausedMs']) {
    if (raw[key] !== undefined && !isNonNegNumber(raw[key])) {
      return `${path}.${key} 不是有效数字`;
    }
  }
  if (raw.sequence !== undefined && !isNonNegInt(raw.sequence)) {
    return `${path}.sequence 不是非负安全整数`;
  }
  if (raw.visitCount !== undefined && !isPosInt(raw.visitCount)) {
    return `${path}.visitCount 不是正安全整数`;
  }
  if (raw.routeOrder !== undefined && ![0, 1, 2].includes(raw.routeOrder)) {
    return `${path}.routeOrder 无效`;
  }
  for (const key of ['favorite', 'auto', 'timelineTruncated']) {
    if (raw[key] !== undefined && typeof raw[key] !== 'boolean') {
      return `${path}.${key} 不是布尔值`;
    }
  }
  if (raw.leftDay !== undefined && !isOptionalDay(raw.leftDay)) {
    return `${path}.leftDay 格式无效`;
  }
  if (raw.visited !== undefined) {
    const err = inspectVisited(raw.visited, `${path}.visited`);
    if (err) return err;
  }
  for (const key of ['souvenirs', 'photos', 'events', 'phases', 'branchSeen']) {
    if (raw[key] !== undefined) {
      const err = inspectStringArray(raw[key], `${path}.${key}`);
      if (err) return err;
    }
  }
  if (raw.ate !== undefined) {
    const err = inspectAte(raw.ate, `${path}.ate`);
    if (err) return err;
  }
  if (raw.choices !== undefined) {
    const err = inspectChoices(raw.choices, `${path}.choices`);
    if (err) return err;
  }
  if (raw.timeline !== undefined) {
    const err = inspectTimeline(raw.timeline, `${path}.timeline`);
    if (err) return err;
  }
  if (raw.storyProgress !== undefined) {
    const err = inspectStoryProgress(raw.storyProgress, `${path}.storyProgress`);
    if (err) return err;
  }
  if (raw.storyRun !== undefined && raw.storyRun !== null) {
    const runErr = inspectStoryRun(raw.storyRun, `${path}.storyRun`);
    if (runErr) return runErr;
  }
  if (checkPendingChoice && raw.pendingChoice !== undefined && raw.pendingChoice !== null) {
    const choiceErr = inspectPendingChoice(raw.pendingChoice, `${path}.pendingChoice`);
    if (choiceErr) return choiceErr;
  }
  return null;
}

function inspectRoute(raw, path) {
  if (!isPlainObject(raw) || normalizeRoute(raw) === null) return `${path} 格式无效`;
  if (raw.status !== undefined && !ROUTE_STATUSES.has(raw.status)) return `${path}.status 无效`;
  if (raw.nextIndex !== undefined && (!Number.isSafeInteger(raw.nextIndex) || raw.nextIndex < 0 || raw.nextIndex > 2)) {
    return `${path}.nextIndex 无效`;
  }
  if (raw.startedAt !== undefined && raw.startedAt !== null && !isNonNegNumber(raw.startedAt)) {
    return `${path}.startedAt 不是有效时间戳`;
  }
  if (raw.company !== undefined && raw.company !== null && typeof raw.company !== 'string') {
    return `${path}.company 不是字符串`;
  }
  if (raw.tripIds !== undefined) {
    const err = inspectStringArray(raw.tripIds, `${path}.tripIds`);
    if (err) return err;
  }
  return null;
}

function inspectStoryReceipt(r, path) {
  if (!isPlainObject(r)) return `${path} 不是对象`;
  if (typeof r.key !== 'string' || !DIGEST_RE.test(r.key)) return `${path}.key 无效`;
  if (typeof r.digest !== 'string' || !DIGEST_RE.test(r.digest)) return `${path}.digest 无效`;
  if (!isPosInt(r.at)) return `${path}.at 不是正安全整数`;
  if (!RECEIPT_ACTIONS.has(r.action)) return `${path}.action 无效`;
  if (!CHOICE_ACTORS.has(r.actor)) return `${path}.actor 无效`;
  if (typeof r.runId !== 'string' || r.runId.length > 100) return `${path}.runId 无效`;
  for (const k of ['stepId', 'revision', 'report', 'reply', 'area', 'optionId', 'memoryId']) {
    if (r[k] !== undefined && r[k] !== null && typeof r[k] !== 'string') {
      return `${path}.${k} 不是字符串`;
    }
  }
  if (r.stamp !== undefined && r.stamp !== null && (typeof r.stamp !== 'string' || !DIGEST_RE.test(r.stamp))) {
    return `${path}.stamp 无效`;
  }
  for (const k of ['turn', 'recorded']) {
    if (r[k] !== undefined && !isNonNegInt(r[k])) {
      return `${path}.${k} 不是非负安全整数`;
    }
  }
  for (const k of ['rewound', 'unstructured', 'substituted']) {
    if (r[k] !== undefined && typeof r[k] !== 'boolean') {
      return `${path}.${k} 不是布尔值`;
    }
  }
  if (r.votes !== undefined) {
    if (!Array.isArray(r.votes)) return `${path}.votes 不是数组`;
    for (let j = 0; j < r.votes.length; j += 1) {
      const vote = r.votes[j];
      if (!isPlainObject(vote) || (vote.actor !== 'owner' && vote.actor !== 'fish') || typeof vote.option !== 'string') {
        return `${path}.votes[${j}] 无效`;
      }
    }
  }
  return null;
}

/**
 * 落盘存档完整性检查（纯函数）。
 * 区分合法缺省的旧版存档与存在无效类型/损坏条目的部分损坏存档；
 * 合法返回 null，损坏返回简短中文原因，防止归一化静默丢数据后写盘覆盖。
 */
export function inspectStateFile(raw) {
  if (!isPlainObject(raw)) return '根节点不是对象';
  if (!Array.isArray(raw.trips)) return 'trips 不是数组';
  if (raw.day !== undefined && raw.day !== null && typeof raw.day !== 'string') return 'day 不是字符串';
  if (raw.tripSeq !== undefined && raw.tripSeq !== null && (!Number.isSafeInteger(raw.tripSeq) || raw.tripSeq < 0)) {
    return 'tripSeq 不是非负安全整数';
  }
  if (raw.routeSeq !== undefined && raw.routeSeq !== null && (!Number.isSafeInteger(raw.routeSeq) || raw.routeSeq < 0)) {
    return 'routeSeq 不是非负安全整数';
  }
  if (raw.notices !== undefined && raw.notices !== null) {
    if (!isPlainObject(raw.notices)) return 'notices 不是对象';
    if (raw.notices.freeDefaultOn !== undefined && typeof raw.notices.freeDefaultOn !== 'boolean') {
      return 'notices.freeDefaultOn 不是布尔值';
    }
    if (raw.notices.choiceDropped !== undefined && raw.notices.choiceDropped !== null && typeof raw.notices.choiceDropped !== 'string') {
      return 'notices.choiceDropped 不是字符串';
    }
  }
  if (raw.storyReceipts !== undefined && raw.storyReceipts !== null) {
    if (!Array.isArray(raw.storyReceipts)) return 'storyReceipts 不是数组';
    for (let i = 0; i < raw.storyReceipts.length; i += 1) {
      const err = inspectStoryReceipt(raw.storyReceipts[i], `storyReceipts[${i}]`);
      if (err) return err;
    }
  }
  if (raw.session !== undefined && raw.session !== null) {
    const err = inspectTrip(raw.session, 'session', { checkPendingChoice: true });
    if (err) return err;
  }
  if (raw.draft !== undefined && raw.draft !== null) {
    const err = inspectTrip(raw.draft, 'draft', { checkPendingChoice: true });
    if (err) return err;
  }
  if (raw.suspendedOuting !== undefined) {
    const saved = raw.suspendedOuting;
    const active = raw.session ?? raw.draft;
    if (!isPlainObject(saved) || !isNonNegNumber(saved.pausedAt) || !active?.storyRun || (raw.session && raw.draft)
      || !hasText(saved.session?.id, 100) || saved.session.id === active.id || saved.session.storyRun || saved.session.encounter
      || saved.session.pendingChoice || saved.session.suspendedOuting || !isNonNegNumber(saved.session.enteredAt)
      || !isNonNegNumber(saved.session.lastAt) || !Array.isArray(saved.session.visited)) return 'suspendedOuting 与当前故事不匹配';
    const err = inspectTrip(saved.session, 'suspendedOuting.session', { checkPendingChoice: true });
    if (err) return err;
  }
  if (raw.discoveredStories !== undefined && (!Array.isArray(raw.discoveredStories)
    || raw.discoveredStories.some((id) => typeof id !== 'string' || !/^[a-z0-9_-]{1,24}$/.test(id)))) return 'discoveredStories 无效';
  for (let i = 0; i < raw.trips.length; i += 1) {
    const err = inspectTrip(raw.trips[i], `trips[${i}]`);
    if (err) return err;
  }
  if (raw.keepsakeTrips !== undefined) {
    if (!Array.isArray(raw.keepsakeTrips)) return 'keepsakeTrips 不是数组';
    for (let i = 0; i < raw.keepsakeTrips.length; i += 1) {
      const err = inspectTrip(raw.keepsakeTrips[i], `keepsakeTrips[${i}]`);
      if (err) return err;
    }
  }
  if (raw.collection !== undefined) {
    if (!Array.isArray(raw.collection)) return 'collection 不是数组';
    for (let i = 0; i < raw.collection.length; i += 1) {
      const item = raw.collection[i];
      if (!isPlainObject(item) || !hasText(item.placeId, 80) || !hasText(item.name, 40)) {
        return `collection[${i}] 缺少有效的 placeId 或 name`;
      }
      if (item.tripIds !== undefined) {
        const err = inspectStringArray(item.tripIds, `collection[${i}].tripIds`);
        if (err) return err;
      }
      if (item.times !== undefined && !isPosInt(item.times)) {
        return `collection[${i}].times 不是正安全整数`;
      }
      for (const k of ['at', 'firstAt', 'lastAt']) {
        if (item[k] !== undefined && !isNonNegNumber(item[k])) {
          return `collection[${i}].${k} 不是有效时间戳`;
        }
      }
      for (const k of ['day', 'firstDay', 'lastDay']) {
        if (item[k] !== undefined && !isOptionalDay(item[k])) {
          return `collection[${i}].${k} 格式无效`;
        }
      }
      for (const k of ['key', 'placeName', 'tripId']) {
        if (item[k] !== undefined && item[k] !== null && typeof item[k] !== 'string') {
          return `collection[${i}].${k} 不是字符串`;
        }
      }
    }
  }
  if (raw.exploration !== undefined) {
    let rows = null;
    if (Array.isArray(raw.exploration)) rows = raw.exploration;
    else if (isPlainObject(raw.exploration) && Array.isArray(raw.exploration.places)) rows = raw.exploration.places;
    else return 'exploration 格式无效';
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!isPlainObject(row) || !hasText(row.placeId, 80)) return `exploration[${i}] 缺少有效的 placeId`;
      for (const key of ['areas', 'photos', 'events', 'phases', 'tripIds']) {
        if (row[key] !== undefined) {
          const err = inspectStringArray(row[key], `exploration[${i}].${key}`);
          if (err) return err;
        }
      }
      for (const k of ['visits', 'lastSequence']) {
        if (row[k] !== undefined && !isNonNegInt(row[k])) {
          return `exploration[${i}].${k} 不是非负安全整数`;
        }
      }
      for (const k of ['firstDay', 'lastDay']) {
        if (row[k] !== undefined && !isOptionalDay(row[k])) {
          return `exploration[${i}].${k} 格式无效`;
        }
      }
      if (row.placeName !== undefined && row.placeName !== null && typeof row.placeName !== 'string') {
        return `exploration[${i}].placeName 不是字符串`;
      }
      if (row.areaCounts !== undefined) {
        if (!isPlainObject(row.areaCounts)) return `exploration[${i}].areaCounts 不是对象`;
        for (const [area, count] of Object.entries(row.areaCounts)) {
          if (!hasText(area, 40) || !isNonNegInt(count)) {
            return `exploration[${i}].areaCounts.${area} 无效`;
          }
        }
      }
    }
  }
  if (raw.storyCanon !== undefined) {
    if (!Array.isArray(raw.storyCanon)) return 'storyCanon 不是数组';
    for (let i = 0; i < raw.storyCanon.length; i += 1) {
      const row = raw.storyCanon[i];
      const ending = row?.endingNodeId ?? row?.free?.ended;
      if (!isPlainObject(row)
        || typeof row.packId !== 'string' || !FREE_NAME_RE.test(row.packId)
        || typeof row.runId !== 'string' || !row.runId || row.runId.length > 100
        || typeof ending !== 'string' || !ending || ending.length > 24
        || typeof row.revision !== 'string' || row.revision.length > 60) {
        return `storyCanon[${i}] 字段无效`;
      }
    }
  }
  if (raw.route !== undefined && raw.route !== null) {
    const err = inspectRoute(raw.route, 'route');
    if (err) return err;
  }
  if (raw.routes !== undefined) {
    if (!Array.isArray(raw.routes)) return 'routes 不是数组';
    for (let i = 0; i < raw.routes.length; i += 1) {
      const err = inspectRoute(raw.routes[i], `routes[${i}]`);
      if (err) return err;
    }
  }
  if (raw.wishes !== undefined) {
    if (!Array.isArray(raw.wishes)) return 'wishes 不是数组';
    for (let i = 0; i < raw.wishes.length; i += 1) {
      const wish = raw.wishes[i];
      const type = isPlainObject(wish) ? text(wish.type, 20) : '';
      if (!isPlainObject(wish) || !hasText(wish.placeId, 80) || !hasText(wish.placeName, 80)
        || !WISH_TYPES.has(type) || (type !== 'visit' && !hasText(wish.target, 120))) {
        return `wishes[${i}] 字段无效`;
      }
      if (wish.status !== undefined && !WISH_STATUSES.has(wish.status)) {
        return `wishes[${i}].status 无效`;
      }
      for (const k of ['id', 'reason', 'target']) {
        if (wish[k] !== undefined && wish[k] !== null && typeof wish[k] !== 'string') {
          return `wishes[${i}].${k} 不是字符串`;
        }
      }
      for (const k of ['createdAt', 'updatedAt', 'completedAt']) {
        if (wish[k] !== undefined && wish[k] !== null && wish[k] !== '' && !isValidWishTimestamp(wish[k])) {
          return `wishes[${i}].${k} 不是有效时间`;
        }
      }
    }
  }
  if (raw.trash !== undefined) {
    if (!Array.isArray(raw.trash)) return 'trash 不是数组';
    for (let i = 0; i < raw.trash.length; i += 1) {
      const entry = raw.trash[i];
      if (!isPlainObject(entry)) return `trash[${i}] 不是对象`;
      const err = inspectTrip(entry.trip, `trash[${i}].trip`);
      if (err) return err;
      if (entry.from !== undefined && entry.from !== 'trips' && entry.from !== 'keepsakeTrips') {
        return `trash[${i}].from 无效`;
      }
      if (entry.sources !== undefined) {
        if (!Array.isArray(entry.sources) || !entry.sources.length || entry.sources.some((s) => !TRASH_SOURCES.has(s))) {
          return `trash[${i}].sources 无效`;
        }
      }
      if (entry.deletedAt !== undefined && !isNonNegNumber(entry.deletedAt)) {
        return `trash[${i}].deletedAt 不是有效时间戳`;
      }
      if (entry.id !== undefined && entry.id !== null && typeof entry.id !== 'string') {
        return `trash[${i}].id 不是字符串`;
      }
    }
  }
  if (raw.party !== undefined) {
    const err = inspectPartyList(raw.party, 'party');
    if (err) return err;
  }
  return null;
}

export function normalizeState(raw, day, nowMs = 0, ttlMin = DEFAULT_TTL_MIN, timezone = 'Asia/Shanghai') {
  if (!raw || typeof raw !== 'object') return newState(day);
  const choiceDropped = [raw.session, raw.draft].some((outing) => outing?.pendingChoice && !isStoryPendingChoice(outing));
  const { session, draft } = outingStatus({
    day: raw.day, session: normalizeSession(raw.session), draft: normalizeSession(raw.draft),
  }, day, nowMs, ttlMin, timezone);
  const rawTrips = Array.isArray(raw.trips) ? raw.trips : [];
  const used = new Set();
  const trips = rawTrips.map((t, i) => {
    const base = stableTripId(t);
    const id = used.has(base) ? `${base}-legacy-${i}` : base;
    used.add(base);
    const normalized = normalizeTrip(t, id);
    if (normalized && !t?.id) normalized.id = id;
    return normalized;
  }).filter(Boolean).slice(0, MAX_TRIPS);
  const routes = normalizeRoutes([...(Array.isArray(raw.routes) ? raw.routes : []), raw.route]);
  const candidate = normalizeRoute(raw.route);
  const route = raw.route === undefined
    ? [...routes].reverse().find((r) => ['planned', 'active', 'between'].includes(r.status)) ?? null
    : candidate && ['planned', 'active', 'between'].includes(candidate.status) ? candidate : null;
  const keepsakeTrips = mergeKeptTrips(raw.keepsakeTrips, trips);
  const saved = [...trips, ...keepsakeTrips];
  const retainedIds = new Set(saved.map((trip) => trip.id).filter(Boolean));
  const exploration = normalizeExploration(raw.exploration, saved, timezone);
  const priorTripSeq = Number.isInteger(raw.tripSeq) && raw.tripSeq >= 0
    ? raw.tripSeq
    : trips.length + (Array.isArray(raw.keepsakeTrips) ? raw.keepsakeTrips.length : 0);
  const nextTripSeq = Math.max(priorTripSeq, exploration.reduce((n, row) => Math.max(n, row.lastSequence || 0), 0), trips.reduce((n, trip) => Math.max(n, trip.sequence || 0), 0));
  return {
    day,
    session,
    draft,
    ...(raw.suspendedOuting ? { suspendedOuting: { pausedAt: raw.suspendedOuting.pausedAt, session: normalizeSession(raw.suspendedOuting.session) } } : {}),
    ...(Array.isArray(raw.discoveredStories) ? { discoveredStories: [...new Set(raw.discoveredStories)] } : {}),
    trips,
    // 无账本的旧档可能只剩已珍藏行程。同一趟在近期与珍藏中只计一次。
    collection: Array.isArray(raw.collection) ? mergeCollection(raw.collection, [], retainedIds)
      : seedCollection([...new Map(saved.map((trip) => [trip.id, trip])).values()], timezone),
    keepsakeTrips,
    tripSeq: nextTripSeq,
    routeSeq: Math.max(0, Math.floor(Number(raw.routeSeq) || 0)),
    route,
    routes,
    exploration,
    storyCanon: normalizeStoryCanon(raw.storyCanon, saved),
    wishes: normalizeWishes(raw.wishes),
    party: normalizeStoryParty(raw.party),
    ...((raw.notices?.freeDefaultOn === true || choiceDropped || raw.notices?.choiceDropped)
      ? { notices: {
        ...(raw.notices?.freeDefaultOn === true ? { freeDefaultOn: true } : {}),
        ...(choiceDropped ? { choiceDropped: '这一趟的岔路已跳过' }
          : typeof raw.notices?.choiceDropped === 'string' ? { choiceDropped: text(raw.notices.choiceDropped, 80) } : {}),
      } } : {}),
    trash: normalizeTrash(raw.trash),
    ...(raw.storyReceipts ? { storyReceipts: normalizeStoryReceipts(raw.storyReceipts, nowMs) } : {}),
  };
}

/** 逗留时间不包含上次活动到恢复之间的暂停。 */
export function outingMinutes(outing, endAt) {
  return Math.max(0, Math.round((endAt - outing.enteredAt - (outing.pausedMs ?? 0)) / 60000));
}

/** 和 config.js 的 `funSessionTTLMin` 默认值保持一致（纯函数不 import 配置，防循环依赖）。 */
export const DEFAULT_TTL_MIN = 90;

/**
 * 这一趟挂太久没有（跨天时用来判「还认不认昨天那一趟」）。
 *
 * 只看「上次动过之后过了多久」，不看日历。**不传 now 时返回 true**
 * （没有时间可判时宁可留着——丢错了她会「你还没进门呢」，留错了顶多提醒一句回家）。
 */
export function sessionAlive(session, nowMs, ttlMin = DEFAULT_TTL_MIN) {
  if (!session) return false;
  const now = Number(nowMs);
  const last = Number(session.lastAt ?? session.enteredAt);
  if (!Number.isFinite(now) || now <= 0) return true;
  if (!Number.isFinite(last) || last <= 0) return true;
  // 时钟往回调过（last 在未来）：当作还活着，别因为对钟就把人踢出去。
  if (last > now) return true;
  const ttl = Math.max(1, Math.round(Number(ttlMin) || DEFAULT_TTL_MIN));
  return now - last <= ttl * 60000;
}

/**
 * 进门：把一处场所变成一趟 session。
 * 已经在逛就**不覆盖**——先让她 `fun_home` 回家，或者她自己说换地方。
 *
 * `company` 是「跟谁一起去的」，进 session 也进纪念册：只写进当次回执的话，
 * 「上一次是和阿岚去的」这种话以后永远说不出来。
 *
 * 返回 { session, already } —— already 为 true 表示原来就有一趟没结束。
 */
export function enterVenue(state, venue, nowMs, random = Math.random, company = '') {
  if (state.session) return { session: state.session, already: true };
  const session = {
    id: `${venue.id}-${nowMs}`,
    placeId: venue.id,
    placeName: venue.name,
    // scene 只认 venue 上真有的那个名字；素材库没有就留空。
    // **绝不兜成场所名**——那等于替她编了一个库里没有的场景，
    // imggen 会提示「库里没找到」，那一项白填还显得她填错了。
    scene: typeof venue.scene === 'string' ? venue.scene.trim() : '',
    outfit: venue.recommendedOutfit || '',
    company: text(company, 40),
    enteredAt: nowMs,
    lastAt: nowMs,
    visited: [],
    souvenirs: [],
    photos: [],
    ate: [],
    events: [],
    choices: [],
    phases: [],
    branchSeen: [],
    storyProgress: [],
    timeline: [],
  };
  state.session = session;
  return { session, already: false };
}

/**
 * 逛一处：挑一个还没去过的项目，顺手记一条随机小事件。
 *
 * `areas` / `events` 可以由调用方传（时段气氛：夜市快收的时候只剩几家摊子，
 * 池子该由 phases 决定，不该在 state 层再算一遍时间）。不传就用场所的全部。
 *
 * 项目按「剩下的优先」取——逛了三次不会连着去同一个过山车。
 * 项目全逛完了就返回 null，让调用方提醒她回家（而不是硬编一个）。
 */
export function wanderOnce(state, venue, nowMs, random = Math.random, areas = null, events = null) {
  const s = state.session;
  if (!s) return null;
  const areaPool = Array.isArray(areas) && areas.length ? areas : (venue.areas || []);
  const done = new Set(s.visited.map((v) => v.area));
  const left = areaPool.filter((a) => !done.has(a));
  const pool = left.length ? left : areaPool;
  if (!pool.length) return null;
  const i = Math.floor(random() * pool.length) % pool.length;
  const area = pool[i];
  const evSource = Array.isArray(events) ? events : (venue.randomEvents || []);
  const evPool = evSource.filter((e) => !s.events.includes(e));
  const ev = evPool.length
    ? evPool[Math.floor(random() * evPool.length) % evPool.length]
    : null;
  s.visited.push({ area, note: '', at: nowMs });
  s.lastAt = nowMs;
  if (ev) s.events.push(ev);
  return { area, event: ev, exhausted: left.length <= 1 };
}

/** 逛完之后递到嘴边的拍照点 / 纪念品候选（不重复已买过的）。 */
export function photoSpotsFor(session, venue) {
  const taken = new Set(session.photos);
  return (venue.photoSpots || []).filter((p) => !taken.has(p));
}

export function souvenirsFor(session, venue) {
  const bought = new Set(session.souvenirs);
  return souvenirMenu(session, venue).filter((p) => !bought.has(p));
}

/** 记一张照。返回 { spot, duplicate, limitReached?, limit? }。 */
export function takePhoto(state, spot, nowMs) {
  const s = state.session;
  if (!s) return null;
  const name = text(spot, 60);
  if (!name) return null;
  const duplicate = s.photos.includes(name);
  if (!duplicate && s.photos.length >= TRIP_LIMITS.photos) {
    return { spot: name, duplicate: false, limitReached: true, limit: TRIP_LIMITS.photos };
  }
  if (!duplicate) s.photos.push(name);
  s.lastAt = nowMs;
  return { spot: name, duplicate };
}

/**
 * 记一样吃了/喝了的东西。
 *
 * **只记名字，不记味道。** 味道（九维、香气、口感、余韵）在「鱼的每一天」的菜品库里，
 * 本插件不读它——所以这里存的是 `{ item, verb }` 这种「喝了杯奶茶」级别的事实。
 * 没装 feast 时，这一条就是她对这趟唯一的饮食记忆，不能编。
 *
 * 返回 { item, verb, duplicate, limitReached?, limit? }。
 */
export function recordConsume(state, venue, item, nowMs) {
  const s = state.session;
  if (!s) return null;
  const name = text(item, 30);
  if (!name) return null;
  if (!Array.isArray(s.ate)) s.ate = [];
  const verb = text(venue?.food?.verb, 4) || '吃';
  const duplicate = s.ate.some((x) => x.item === name);
  if (!duplicate && s.ate.length >= TRIP_LIMITS.ate) {
    return { item: name, verb, duplicate: false, limitReached: true, limit: TRIP_LIMITS.ate };
  }
  if (!duplicate) s.ate.push({ item: name, verb, at: nowMs });
  s.lastAt = nowMs;
  return { item: name, verb, duplicate };
}

/** 买一件纪念品。返回 { item, duplicate, limitReached?, limit? }。 */
export function buySouvenir(state, item, nowMs) {
  const s = state.session;
  if (!s) return null;
  const name = text(item, 40);
  if (!name) return null;
  const duplicate = s.souvenirs.includes(name);
  if (!duplicate && s.souvenirs.length >= TRIP_LIMITS.souvenirs) {
    return { item: name, duplicate: false, limitReached: true, limit: TRIP_LIMITS.souvenirs };
  }
  if (!duplicate) s.souvenirs.push(name);
  s.lastAt = nowMs;
  return { item: name, duplicate };
}

/**
 * 回家：把 session 收成一条 trip 存进纪念册，返回这一趟和正文要用的摘要。
 *
 * `note` 是她回家时说的一句话（可空）。**回执正文由 World 拼**，
 * 这里只给结构化摘要，便于单测断言。
 *
 * `day` 必须由调用方按**本地时区**算好传进来（`dayIn(tz, nowMs)`），
 * 存进 `trip.leftDay`。以前不传，于是所有读纪念册的地方都用 UTC 反算日期，
 * 上海时间早上 8 点前收的摊会被算成前一天。不传就留空，读的一方回退到
 * 按插件当前时区读取 leftAt（不迁移、不改写旧记录）。
 */
export function closeSession(state, nowMs, note = '', day = '', timezone = 'Asia/Shanghai') {
  const s = state.session;
  if (!s) return null;
  const said = text(note, 120);
  state.tripSeq = (Number(state.tripSeq) || 0) + 1;
  const trip = {
    id: `${newTripId(s.placeId, s.enteredAt, nowMs)}-${state.tripSeq}`,
    favorite: false,
    sequence: state.tripSeq,
    placeId: s.placeId,
    placeName: s.placeName,
    scene: s.scene,
    outfit: s.outfit,
    company: text(s.company, 40),
    enteredAt: s.enteredAt,
    leftAt: nowMs,
    pausedMs: s.pausedMs ?? 0,
    routeId: text(s.routeId, 100),
    routeOrder: [1, 2].includes(s.routeOrder) ? s.routeOrder : 0,
    phases: [...(s.phases ?? [])],
    branchSeen: [...(s.branchSeen ?? [])],
    storyProgress: normalizeStoryProgress(s.storyProgress),
    ...normalizeStoryRun(s.storyRun),
    timelineTruncated: s.timelineTruncated === true || (s.timeline?.length ?? 0) >= 240,
    timeline: normalizeTimeline(s.timeline),
    leftDay: DAY_RE.test(text(day, 10)) ? text(day, 10) : '',
    // 回家这句话以前只出现在回执里，转头就没了：纪念册重看这一趟只剩「逛了哪儿」。
    // 「今天人很多，但很开心」这种话才是她自己的记录，必须存。
    note: said,
    ...(s.auto === true ? { auto: true } : {}),
    visited: s.visited.map((v) => ({ ...v })),
    souvenirs: [...s.souvenirs],
    photos: [...s.photos],
    ate: (s.ate ?? []).map((x) => ({ ...x })),
    events: [...s.events],
    choices: normalizeChoices(s.choices),
  };
  addMoment(trip, 'close', said ? '回家 · ' + said : '回家', nowMs);
  state.session = null;
  state.trips.unshift(trip);
  const savedTrip = state.keepsakeTrips?.find((x) => x.id === trip.id);
  if (savedTrip) state.keepsakeTrips = state.keepsakeTrips.map((x) => x.id === trip.id ? structuredClone(trip) : x);
  if (state.trips.length > MAX_TRIPS) state.trips.length = MAX_TRIPS;
  if (trip.storyRun?.canonical !== false) {
    const retainedIds = new Set([
      ...state.trips.map((t) => t.id),
      ...(state.keepsakeTrips ?? []).map((t) => t.id),
    ].filter(Boolean));
    state.storyCanon = normalizeStoryCanon(state.storyCanon, [trip]);
    state.exploration = recordExploration(state.exploration, trip, timezone);
    state.collection = mergeCollection(
      state.collection,
      [...new Set(s.souvenirs)].map((name) => ({ placeId: s.placeId, placeName: s.placeName, name, day, at: nowMs, tripId: trip.id })),
      retainedIds,
    );
  }
  const stayedMin = outingMinutes(s, nowMs);
  return { trip, stayedMin, note: said };
}

export function favoriteTrip(state, id, keep = true, nowMs = Date.now()) {
  const recent = (state.trips ?? []).find((t) => t.id === id) ?? null;
  const keptEntry = (state.keepsakeTrips ?? []).find((t) => t.id === id) ?? null;
  const trip = recent ?? keptEntry;
  if (!trip) return { ok: false, error: '找不到这趟行程，请先翻纪念册取得行程 ID。' };
  if (keep) {
    state.keepsakeTrips = (state.keepsakeTrips ?? []).filter((t) => t.id !== id);
    trip.favorite = true;
    state.keepsakeTrips.unshift(structuredClone(trip));
    state.keepsakeTrips.sort((a, b) => b.leftAt - a.leftAt);
    if (recent) recent.favorite = true;
    return { ok: true, trip, kept: true };
  }
  if (recent) {
    state.keepsakeTrips = (state.keepsakeTrips ?? []).filter((t) => t.id !== id);
    recent.favorite = false;
    return { ok: true, trip: recent, kept: false };
  }
  const copy = structuredClone(trip);
  copy.favorite = false;
  const currentTrips = Array.isArray(state.trips) ? state.trips : [];
  if (currentTrips.length < MAX_TRIPS) {
    state.keepsakeTrips = (state.keepsakeTrips ?? []).filter((t) => t.id !== id);
    state.trips = [...currentTrips, copy].sort((a, b) => b.leftAt - a.leftAt);
    return { ok: true, trip: copy, kept: false, movedToRecent: true };
  }
  const trash = Array.isArray(state.trash) ? state.trash : [];
  const alreadyTrashed = trash.some((entry) => entry?.trip?.id === id);
  if (!alreadyTrashed && trash.length >= MAX_TRASH_TRIPS) {
    return {
      ok: false,
      error: `近期纪念册（${MAX_TRIPS} 趟）与回收站（${MAX_TRASH_TRIPS} 条）均已满，取消珍藏会导致唯一副本丢失；请先清理回收站或删除一条近期行程后再试。`,
    };
  }
  state.keepsakeTrips = (state.keepsakeTrips ?? []).filter((t) => t.id !== id);
  if (!alreadyTrashed) {
    const at = Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : 0;
    state.trash = [...trash, {
      id: `trash-${copy.id}-${at}`,
      from: 'keepsakeTrips',
      sources: ['keepsakeTrips'],
      deletedAt: at,
      trip: copy,
    }];
  }
  return { ok: true, trip: copy, kept: false, movedToTrash: true };
}

/** 这一趟挂太久了没？超过 ttlMin 就该提醒回家（但绝不替她收）。 */
export function isStale(session, nowMs, ttlMin) {
  if (!session) return false;
  const ttl = Math.max(1, Math.round(Number(ttlMin) || 0));
  return nowMs - session.lastAt > ttl * 60000;
}

/** 今天（或这一趟）逛过的项目列表，给回执用；空的时候给一句人话。 */
export function visitedText(session) {
  if (!session?.visited?.length) return '还没逛到哪儿';
  return session.visited.map((v) => v.area).join('、');
}

/** 一趟的一句话说人话，给回家正文和 fun_view 共用。 */
export function tripSummary(trip) {
  if (!trip) return '';
  const parts = [trip.placeName];
  if (trip.company) parts.push(`跟${trip.company}一起`);
  if (trip.visited?.length) parts.push(`逛了${trip.visited.map((v) => v.area).join('、')}`);
  if (trip.souvenirs?.length) parts.push(`买了${trip.souvenirs.join('、')}`);
  if (trip.photos?.length) parts.push(`在${trip.photos.join('、')}拍了照`);
  // 吃了/喝了什么：只说「喝了杯奶茶」，不说味道——味道不在这个插件里。
  if (trip.ate?.length) parts.push(`${trip.ate.map((x) => `${x.verb}了${x.item}`).join('、')}`);
  return parts.join('，');
}

/**
 * 这一趟算哪一天（本地日期）。
 *
 * 优先用回家时存下的 `leftDay`；旧记录按当前插件时区解释时间戳。
 * 只在读取时换算，不迁移、不改写旧记录；无法还原旧记录当时未保存的时区。
 */
export function tripDay(trip, timezone = 'Asia/Shanghai') {
  const stored = text(trip?.leftDay, 10);
  if (DAY_RE.test(stored)) return stored;
  try {
    if (!trip?.leftAt) return '';
    const day = dayIn(timezone, trip.leftAt);
    return DAY_RE.test(day) ? day : '';
  } catch {
    return '';
  }
}

/** 最近去过的地方 id（跨天也算），给 fun_places 排序用。正在逛的排最前。 */
export function recentPlaceIds(state, limit = 3) {
  const ids = [];
  const cap = Math.max(1, Math.round(Number(limit) || 3));
  // 正在逛的先占位，再补纪念册：先插再截断，否则正逛的地方会被裁掉。
  const current = state.suspendedOuting?.session ?? state.session;
  if (current?.placeId && !current.placeId.startsWith('story:')) ids.push(current.placeId);
  for (const t of state.trips || []) {
    if (ids.length >= cap) break;
    if (t.placeId && !t.placeId.startsWith('story:') && !ids.includes(t.placeId)) ids.push(t.placeId);
  }
  return ids;
}

/** 转一下，把一个场所的所有候选摊平（测试与面板共用）。 */
export function venueBundle(venue, random = Math.random) {
  return {
    venue,
    areas: [...(venue.areas || [])],
    souvenirs: pickSome(venue.souvenirs, 3, random),
    photoSpots: pickSome(venue.photoSpots, 2, random),
    randomEvent: pickSome(venue.randomEvents, 1, random)[0] ?? null,
  };
}

/** 场所库里有这个 id 吗（回家后仍能按 id 回查，给 fun_view 用）。 */
export function venueById(id) {
  return VENUES.find((v) => v.id === id) ?? null;
}

/** 现在这个点，这处开着吗（面板徽章用）。 */
export function openStateOf(venue, tz, nowMs) {
  return hoursState(venue, minutesIn(tz, nowMs));
}
