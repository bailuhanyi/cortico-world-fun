import { outingSummary } from './outing-summary.js';
import { CROWD_LABEL, KIND_LABEL, VENUES, allPlaces, findVenue, hasFood, hasScene, hoursState } from './venues.js';
import { areasNow, descNow, eventPool, eventsNow, phaseLabelAt, rareEventsNow } from './phases.js';
import { cameEarlierToday, filterRepeatedEvents, memoryLine, pickEvent, regularLine } from './memories.js';
import { isPresetId } from './user-venues.js';
import { progressFor } from './keepsakes.js';
import { resolveName } from './names.js';
import { filterEventsForArea } from './events.js';
import { localScenes, souvenirMenu, specialOffer } from './outing-details.js';
import { addMoment, storeRoute, routeText } from './journeys.js';
import { recommendVenue } from './recommendations.js';
import { randomUUID } from 'node:crypto';
import { pickStory, advanceStoryChoice, encounterArea, encounterEligible, resolveTripVenue } from './story-packs.js';
import { describeStoryTrip, storyStamp, storyStepHint } from './story-panel.js';
import { isFreePack, newFreeState, normalizeStoryParty } from './story-free.js';
import { TRIP_LIMITS, buySouvenir, closeSession, dayIn, enterVenue, hmIn, isStale, minutesIn, newState, normalizeSession, outingMinutes, outingStatus, photoSpotsFor, recentPlaceIds, recordConsume, souvenirsFor, takePhoto, tripSummary, visitedText, wanderOnce } from './state.js';
import { msg, clampInt } from './world-utils.js';

const STATE_LABEL = {
  open: '开着',
  closingSoon: '快关了',
  closed: '已经关了',
};

/** 排序用：开着的 0、快关的 1、关着的 2。 */
const rankOf = (state) => (state === 'open' ? 0 : (state === 'closingSoon' ? 1 : 2));

const gainFields = new Set(['tripId', 'place', 'stamp', 'revision', 'buy', 'photo', 'consume', 'notify']);
const stepFields = new Set([...gainFields, 'area', 'note']);

function photoHint(venue, outing, spot, terse = false) {
  const prompt = `${outing.placeName}，在${spot}留影`;
  if (terse) return ['主对话可选 imggen_draw，勿重画。', hasScene(venue) && `scene=${venue.scene}`,
    outing.outfit && `outfits=${outing.outfit}`, `prompt=${prompt}`].filter(Boolean).join(' ');
  const scene = hasScene(venue) ? `scene 填「${venue.scene}」` : 'scene 不用填';
  const outfit = outing.outfit ? `outfits 填「${outing.outfit}」` : 'outfits 不用填';
  return `由主对话决定是否生图，已画过就跳过。可用 imggen_draw，${scene}，${outfit}，prompt 填「${prompt}」。`;
}

function remainingPhotos(session, venue) {
  return session.photos.length >= TRIP_LIMITS.photos ? [] : photoSpotsFor(session, venue);
}

function photoChoicesHint(session, venue) {
  const spots = remainingPhotos(session, venue);
  if (spots.length) return `${venue.name}本趟可拍 · photo 合法可选：${spots.join('、')}。`;
  if (!venue.photoSpots?.length) return `${venue.name}没有设置拍照点，请省略 photo。`;
  if (session.photos.length >= TRIP_LIMITS.photos) return `本趟已记满 ${TRIP_LIMITS.photos} 个拍照点，请省略 photo。`;
  return `${venue.name}的拍照点这趟都拍过了，请省略 photo。`;
}

function stepOptions(venue, session, nowMin, day, tripSeq) {
  if (!venue || hoursState(venue, nowMin) === 'closed') return null;
  const visited = new Set(session.visited.map(({ area }) => area));
  const consumed = new Set(session.ate.map(({ item }) => item));
  return {
    revision: storyStamp([tripSeq, day, phaseLabelAt(venue, nowMin), venue]),
    areas: session.visited.length >= TRIP_LIMITS.areas ? []
      : areasNow(venue, nowMin).filter((area) => venue.areas.includes(area) && !visited.has(area)),
    buy: session.souvenirs.length >= TRIP_LIMITS.souvenirs ? [] : souvenirsFor(session, venue),
    photo: remainingPhotos(session, venue),
    consume: session.ate.length >= TRIP_LIMITS.ate || !hasFood(venue) ? [] : venue.food.items.filter((item) => !consumed.has(item)),
    noteMax: TRIP_LIMITS.note,
  };
}

function validateStep(payload, options, collectOnly) {
  if (!options) return '地点已不开放或不在清单中，请刷新行程。';
  if (payload.revision !== options.revision) return '地点、时段或清单已变化，请刷新后重新选择。';
  if (collectOnly) {
    if (Object.keys(payload).some((key) => !gainFields.has(key))) return '只记收获不能同时移动、填写游逛备注或执行其他操作。';
    if (!payload.buy && !payload.photo && !payload.consume) return '请至少选择一项收获。';
  } else {
    if (Object.keys(payload).some((key) => !stepFields.has(key))) return '选一处只接受单次游逛，不能混用其他操作。';
    if (!options.areas.includes(payload.area)) return '请选择一处此刻开放、本趟还没去过的区域。';
  }
  for (const [key, label] of [['buy', '纪念品'], ['photo', '拍照点'], ['consume', '吃喝']]) {
    if (Object.hasOwn(payload, key) && !options[key].includes(payload[key])) return `${label}不在可选清单中或这趟已记录，请重新选择。`;
  }
  if (Object.hasOwn(payload, 'note') && (typeof payload.note !== 'string' || payload.note.length > options.noteMax)) {
    return `游逛备注请填写 ${options.noteMax} 字以内的文字。`;
  }
  if (Object.hasOwn(payload, 'notify') && typeof payload.notify !== 'boolean') return '请重新选择通知方式。';
  return '';
}

/** 出游流程与地点推荐；状态、时钟和故事能力均由协调器注入。 */
export class OutingService {
  #ctx;

  /**
   * @param {Object} context
   * @param {Function} context.allPlaces
   * @param {Function} context.askReport
   * @param {Function} context.autoImageHint
   * @param {Function} context.commitState
   * @param {Function} context.completedStoryIds
   * @param {Function} context.generateImage
   * @param {() => Object} context.getConfig
   * @param {() => string} context.getId
   * @param {() => string} context.getLanguage
   * @param {() => Object} context.getOverrides
   * @param {() => Object|null} context.getState
   * @param {() => string|undefined} context.getStateError
   * @param {() => string} context.getTimezone
   * @param {Function} context.history
   * @param {Function} context.imageStatus
   * @param {Function} context.normalizeState
   * @param {() => number} context.now
   * @param {Function} context.on
   * @param {Function} context.places
   * @param {Function} context.pushPanelEvent
   * @param {() => number} context.random
   * @param {Function} context.save
   * @param {Function} context.settleStoryBeforeClose
   * @param {(task: Function) => Promise<any>} context.serial
   * @param {(state: Object|null) => void} context.setState
   * @param {Function} context.storyCatalog
   * @param {Function} context.storyChoiceHint
   * @param {Function} context.storyStatus
   * @param {Function} context.tasteFromFeast
   * @param {Function} context.ttlMin
   */
  constructor(context) {
    this.#ctx = context;
  }

  outings(now = this.#ctx.now()) {
    return outingStatus(this.#ctx.getState(), dayIn(this.#ctx.getTimezone(), now), now, this.#ctx.ttlMin(), this.#ctx.getTimezone());
  }

  draftHint(draft) {
    if (draft.storyRun?.participation === 'duo') return outingSummary({ draft }).hint;
    const venue = draft.storyRun ? resolveTripVenue(draft, this.#ctx.storyCatalog(), this.#ctx.places())
      : this.#ctx.places().find(({ id }) => id === draft.placeId);
    return `「${draft.placeName}」还有一趟未逛完（draftId：${draft.id}），已逛 ${draft.visited.length}/${venue?.areas.length ?? '未知'}（全地点总项目）。已有记录：${tripSummary(draft)}。\n`
      + (venue ? `继续：fun_go(${JSON.stringify({ tripId: draft.id })})；` : '地点已不在清单，无法继续；')
      + `按已有记录回家：fun_home(${JSON.stringify({ draftId: draft.id })})。`;
  }

  openPlacesHint() {
    const nowMin = minutesIn(this.#ctx.getTimezone(), this.#ctx.now());
    const places = this.#ctx.places().filter((venue) => hoursState(venue, nowMin) !== 'closed').slice(0, 5);
    return places.length
      ? `此刻开放推荐：${places.map(({ name }) => name).join(' / ')}。\n下一步：fun_go(${JSON.stringify({ place: places[0].name })})。`
      : '此刻没有开放的推荐地点；稍后可用 fun_places({}) 查看开放情况。';
  }

  storyContext() {
    const status = this.#ctx.storyStatus(undefined, { autoImage: false, chat: true });
    const trip = status.trip;
    if (!trip) return status.error || '故事状态暂不可读，可在故事面板查看。';
    const { title, stamp, step, nextArea, pending, joint, free } = trip;
    const actor = trip.mainChatTurn ? 'fish' : trip.actor;
    const seat = trip.mainChatTurn || (step === 'move' && actor === 'fish') ? { as: 'fish' } : trip.mainChatStop ? { as: 'owner' } : {};
    const current = { title, tripId: trip.id, stamp, step, actor, nextArea,
      ...(pending ? { pending: { id: pending.id, actor: pending.actor ?? actor,
        options: pending.options.map(({ id, label }) => ({ id, label })) } } : {}),
      ...(joint ? { joint: { stage: joint.stage, seat: joint.seat, canVote: joint.canVote, votes: joint.votes, hint: joint.hint } } : {}),
      ...(free ? { free: { turn: free.turn, turnsLeft: free.turnsLeft, maxTurns: free.maxTurns, canContinue: free.canContinue } } : {}) };
    const lines = [`当前故事：${JSON.stringify(current)}`];
    if (pending) lines.push(this.#ctx.storyChoiceHint(pending));
    if (trip.blocked || trip.mainChatStop) lines.push(trip.blocked || trip.mainChatStop);
    const act = (params) => `fun_story_act(${JSON.stringify({ tripId: trip.id, stamp, ...params })})`;
    if (this.#ctx.getConfig()?.funStoryTextOn !== true) {
      lines.push('下一步：在故事面板继续，或开启「文字通道也能玩故事」。');
    } else if (pending && step === 'choose') {
      const voter = (joint?.seat ?? actor ?? pending.actor) === 'fish' ? 'fish' : 'owner';
      if (!joint || joint.canVote?.[voter]) {
        lines.push(...pending.options.map(({ label }) => `下一步（${voter === 'fish' ? '鱼按自己的角色选择' : '用户明确选择此项后提交'}）：${act({ intent: 'say', say: label, ...seat })}`));
      } else lines.push(`下一步：${joint.hint}；在故事面板由有投票权的一方提交。`);
    } else if (['move', 'resume'].includes(step)) {
      lines.push(`下一步（${actor === 'owner' || trip.mainChatStop ? '用户确认后' : '继续故事'}）：${act({ intent: 'say', ...seat })}`);
    } else if (free && free.turnsLeft > 0 && !free.ended && step !== 'blocked') {
      lines.push(`下一步：将用户原话填入 say：${act({ intent: 'say', say: '用户本回合原话' })}`);
    }
    if (trip.participation === 'duo') lines.push('收尾：由用户在故事面板明确结束双人故事。');
    else if (this.#ctx.getConfig()?.funStoryTextOn === true) lines.push(`用户确认收尾后：${act({ intent: 'close', confirm: true })}`);
    return lines.join('\n');
  }

  outingErrorContext(state = this.outings()) {
    const { session, draft } = state;
    if (!session) return draft ? this.draftHint(draft) : `当前在家，没有进行中的行程。${this.openPlacesHint()}`;
    const venue = this.#ctx.places().find(({ id }) => id === session.placeId);
    const remaining = venue ? areasNow(venue, minutesIn(this.#ctx.getTimezone(), this.#ctx.now()))
      .filter((area) => !session.visited.some((entry) => entry.area === area)) : null;
    const lines = [`当前在「${session.placeName}」，tripId：${session.id}；已逛 ${session.visited.length}/${venue?.areas.length ?? '未知'}（全地点总项目）。`,
      `此刻剩余未逛项目：${remaining === null ? '地点已不在清单，无法确认' : remaining.join('、') || '无'}。`,
      `已有记录与收获：${tripSummary(session)}。`];
    if (session.storyRun) lines.push(this.storyContext());
    else {
      if (session.pendingChoice) lines.push(this.#ctx.storyChoiceHint(session.pendingChoice));
      else if (remaining?.length) lines.push(`下一步：fun_wander(${JSON.stringify({ area: remaining[0] })})。`);
      lines.push('按已有记录回家：fun_home({})。');
    }
    return lines.join('\n');
  }

  async resumeTool(id) {
    const next = this.#ctx.normalizeState();
    const draft = next.draft;
    if (!draft || id !== draft.id || next.session) {
      return { text: `找不到可继续的这趟行程。\n${this.outingErrorContext(next)}`, failed: true };
    }
    if (!resolveTripVenue(draft, draft.storyRun ? this.#ctx.storyCatalog() : [], this.#ctx.places())) {
      return { text: this.draftHint(draft), failed: true };
    }
    const now = this.#ctx.now();
    draft.pausedMs += Math.max(0, now - draft.lastAt);
    draft.lastAt = now;
    next.session = draft;
    next.draft = null;
    await this.#ctx.commitState(next);
    return { text: [`接着逛「${draft.placeName}」。${visitedText(draft)}。`,
      draft.pendingChoice ? this.#ctx.storyChoiceHint(draft.pendingChoice) : '接着用 fun_wander 逛下一处。',
    ].join('\n') };
  }

  recommendations(picks, nowMin, now, historyOf = null) {
    const day = dayIn(this.#ctx.getTimezone(), now);
    const readHistory = typeof historyOf === 'function' ? historyOf : (placeId) => this.#ctx.history(placeId, day);
    return picks.map((p) => ({
      ...p,
      ...recommendVenue(p.venue, nowMin, [], readHistory(p.venue.id)),
    })).sort((a, b) => rankOf(a.state) - rankOf(b.state));
  }

  recommendationLine(pick, detailed = false) {
    const { venue, state, phase, areas, revisitReason } = pick;
    const bits = [`${venue.name}（${[STATE_LABEL[state], phase, CROWD_LABEL[venue.crowd] || '人不少'].filter(Boolean).join('，')}）`];
    if (detailed) {
      bits.push(`${venue.hours.open}–${venue.hours.close}`);
      const nowMin = minutesIn(this.#ctx.getTimezone(), this.#ctx.now());
      const first = descNow(venue, nowMin).split(/[；;。！？.!?]/)[0].trim();
      const colon = first.startsWith(venue.name) ? first.search(/[：:]/) : -1;
      const scenery = colon >= 0 ? first.slice(colon + 1).trim() : first;
      if (scenery) bits.push(`样子：${scenery.length > 60 ? scenery.slice(0, 59) + '…' : scenery}`);
    }
    if (areas.length && detailed) bits.push(`现在能逛：${areas.slice(0, 5).join('、')}`);
    if (revisitReason) bits.push(revisitReason);
    return `- ${bits.join('；')}`;
  }

  placesTool(args) {
    const now = this.#ctx.now();
    const nowMin = minutesIn(this.#ctx.getTimezone(), now);
    const places = this.#ctx.places();
    const all = args?.all === true;
    const count = clampInt(args?.count, 1, 8, 4);
    const avoid = recentPlaceIds(this.#ctx.getState(), 2);

    // kind 三档都认：某种体验（室内 / 户外 / 夜 / 排队，走 tags）、
    // 某个大类（吃饭喝东西 / 户外，走 KIND_LABEL）、某一处正名或别名。
    // 以前只查 tags + KIND_LABEL，于是「咖啡」这种细类词筛不到咖啡店——现在 tags 补全了。
    const kindFilter = typeof args?.kind === 'string' ? args.kind.trim() : '';
    let picks;
    if (kindFilter) {
      const byName = findVenue(places, kindFilter);
      // 「吃饭喝东西」按 hasFood 判，不只看 kind：夜市是 market 大类，但它也能吃。
      // 这样以后再加能吃喝的地方不用回来改筛选逻辑。
      const wantsFood = kindFilter === KIND_LABEL.food;
      const matched = byName
        ? [byName]
        : places.filter((v) => (wantsFood ? hasFood(v) : false)
          || v.tags.includes(kindFilter)
          || KIND_LABEL[v.kind] === kindFilter
          || v.kind === kindFilter);
      if (!matched.length) {
        const kinds = [...new Set(Object.values(KIND_LABEL))].join(' / ');
        const tagHints = '室内 / 户外 / 夜 / 排队 / 安静';
        return { text: `没有「${kindFilter}」这一类。能填的是：${kinds}；或者感受类的 ${tagHints}；或者某一处的正名（咖啡店 / 猫咖 …）。` };
      }
      picks = matched
        .map((venue) => ({ venue, state: hoursState(venue, nowMin) }))
        .sort((a, b) => rankOf(a.state) - rankOf(b.state));
    } else {
      picks = allPlaces(nowMin, avoid, places);
    }
    picks = this.recommendations(picks, nowMin, now);
    if (!all && !kindFilter) picks = picks.slice(0, count);

    const lines = [`这会儿 ${hmIn(this.#ctx.getTimezone(), now)}，能去逛的：`];
    lines.push(...picks.map((p) => this.recommendationLine(p, true)));
    const { session, draft } = this.outings(now);
    if (session?.storyRun?.participation === 'duo') lines.push(outingSummary({ session }).hint);
    else if (session) lines.push(`（你正在「${session.placeName}」逛着，${visitedText(session)}；要换地方先 fun_home 收个摊。）`);
    if (draft) lines.push(this.draftHint(draft));
    if (!all && !kindFilter && places.length > picks.length) {
      lines.push(`（一共 ${places.length} 处，这里只排了 ${picks.length} 处；想看全的就 all 填 true，只想看室内/户外/夜就填 kind。）`);
    }
    if (!draft) lines.push('定了就用 fun_go（place 填地方名）进门。');
    return { text: lines.join('\n') };
  }

  venueOffers(venue, nowMin) {
    return [
      `能逛的：${areasNow(venue, nowMin).join('、')}。`,
      ...(venue.souvenirs?.length ? [`纪念品：${venue.souvenirs.join('、')}。`] : []),
      ...(venue.photoSpots?.length ? [`拍照点：${venue.photoSpots.join('、')}。`] : []),
      ...(hasFood(venue) ? [`可${venue.food.verb}：${venue.food.items.join('、')}。`] : []),
    ];
  }

  async goOuting(args = {}, { continueSession = false } = {}) {
    const requested = args.steps === undefined ? 1 : args.steps;
    const reject = (text) => ({ failed: true, text: `${text}\n${args.autoHome === true ? '未自动回家：本次逛行未执行，已完成 0 步。\n' : ''}${this.outingErrorContext()}` });
    if (!Number.isSafeInteger(requested) || requested < 1 || requested > 8) return reject('steps 必须是 1–8 的整数；默认 1 只进门。');
    // fun_go（包含默认或显式 steps=1 及 steps=2–8）统一不接受单处游逛/收获参数。
    if (['area', 'note', 'buy', 'photo', 'consume'].some((key) => Object.hasOwn(args, key))) {
      return reject('fun_go 不接受 area/note/buy/photo/consume（无论 steps 是否为 1）；本次未执行，请另用 fun_wander 在一处记录真实收获。');
    }
    const beforeEntry = structuredClone(this.#ctx.getState());
    let entered;
    try {
      entered = continueSession ? { text: '继续当前行程。' }
        : args.tripId ? await this.resumeTool(args.tripId) : await this.goTool(args);
    } catch (error) {
      this.#ctx.setState(beforeEntry);
      throw error;
    }
    const session = this.#ctx.getState().session;
    const alreadyBlocked = entered.already && !continueSession
      && (requested === 1 || (!session?.storyRun && findVenue(this.#ctx.places(), args.place)?.id !== session?.placeId));
    if (args.autoHome === true && (alreadyBlocked || entered.failed)) {
      const current = this.#ctx.getState().session;
      const reason = current?.pendingChoice ? this.#ctx.storyChoiceHint(current.pendingChoice)
        : current?.storyRun ? '故事尚未结束，请用 fun_story_act 继续。'
          : entered.text;
      return { ...entered, text: `${entered.text}\n未自动回家：${reason}\n本次已完成 0 步。\n${this.outingErrorContext()}` };
    }
    if (alreadyBlocked) return entered;
    const tripId = this.#ctx.getState().session?.id;
    const finish = async (result, stop = 'requested', reason = '') => {
      if (args.autoHome !== true) return result;
      const current = this.#ctx.getState().session;
      const blocked = !current || current.id !== tripId ? '当前行程已变化。'
        : current.storyRun?.participation === 'duo' ? '双人故事需要双方明确操作。'
          : ['choice', 'story', 'failed', 'blocked', 'changed'].includes(stop) ? reason
            : current.pendingChoice ? this.#ctx.storyChoiceHint(current.pendingChoice)
              : current.storyRun && !current.storyRun.endingNodeId ? '故事尚未结束，请用 fun_story_act 继续。' : '';
      if (blocked) return { ...result, text: `${result.text}\n未自动回家：${blocked}\n本次已完成 ${result.batch?.completed ?? 0} 步。\n${this.outingErrorContext()}` };
      const note = typeof args.homeNote === 'string' ? args.homeNote.trim().slice(0, 120) : '';
      try {
        const home = await this.homeTool(note ? { note } : {});
        return { ...result, tripId, text: `${result.text}\n${home.failed ? '未自动回家：' : ''}${home.text}${home.failed ? `\n本次已完成 ${result.batch?.completed ?? 0} 步。\n${this.outingErrorContext()}` : ''}`,
          ...(home.failed ? { failed: true } : { autoHomed: true }) };
      } catch (error) {
        return { ...result, failed: true, text: `${result.text}\n未自动回家：${msg(error)}\n本次已完成 ${result.batch?.completed ?? 0} 步。\n${this.outingErrorContext()}` };
      }
    };
    if ((requested === 1 && !continueSession) || entered.failed) return finish(entered);
    const venue = session?.storyRun ? resolveTripVenue(session, this.#ctx.storyCatalog(), this.#ctx.places())
      : this.#ctx.places().find(({ id }) => id === session?.placeId);
    if (!session || !venue || (!session.storyRun && !args.tripId && findVenue(this.#ctx.places(), args.place)?.id !== venue.id)) return entered;
    const visits = [];
    let lastSession = session;
    let stop = 'requested';
    let reason = '已完成请求步数。';
    for (let index = 0; index < requested; index++) {
      const current = this.#ctx.getState().session;
      if (!current || current.id !== session.id) { stop = 'changed'; reason = '当前行程已变化。'; break; }
      if (current.pendingChoice) { stop = 'choice'; reason = this.#ctx.storyChoiceHint(current.pendingChoice); break; }
      if (current.storyRun) { stop = 'story'; reason = '故事须用 fun_story_act 按回合身份和进度戳提交。'; break; }
      const liveAreas = areasNow(venue, minutesIn(this.#ctx.getTimezone(), this.#ctx.now()));
      if (!liveAreas.some((area) => !current.visited.some((entry) => entry.area === area))) {
        stop = 'exhausted'; reason = '当前时段的项目已经逛完。'; break;
      }
      const previous = structuredClone(this.#ctx.getState());
      try {
        const result = await this.wanderTool({}, 'owner', visits.length > 0);
        const updated = this.#ctx.getState().session;
        if (result.failed || updated?.visited.length !== current.visited.length + 1) {
          stop = 'blocked'; reason = result.text; break;
        }
        visits.push({ area: updated.visited.at(-1).area,
          event: updated.events.length > current.events.length ? updated.events.at(-1) : '' });
        lastSession = updated;
      } catch (error) {
        this.#ctx.setState(previous);
        stop = 'failed'; reason = msg(error); break;
      }
    }
    const current = this.#ctx.getState().session?.id === session.id ? this.#ctx.getState().session : lastSession;
    const nowMin = minutesIn(this.#ctx.getTimezone(), this.#ctx.now());
    const nextArea = current.storyRun ? null : areasNow(venue, nowMin).find((area) => !current.visited.some((entry) => entry.area === area)) ?? null;
    const story = current.storyRun ? this.#ctx.storyStatus(undefined, { autoImage: false, chat: true }).trip : null;
    const gains = { buy: [...current.souvenirs], photo: [...current.photos], consume: current.ate.map((entry) => ({ ...entry })) };
    const batch = { requested, completed: visits.length, remaining: requested - visits.length, stop, reason, visits, gains, nextArea };
    const lines = [`${venue.name}批量逛：${batch.completed}/${requested}，剩 ${batch.remaining} 步。行程 ID：${current.id}。`];
    if (story) lines.push(`stamp：${story.stamp}。`);
    if (this.#ctx.getConfig()?.funTerseReceipts !== true) lines.push(descNow(venue, nowMin));
    lines.push(...visits.map(({ area, event }) => `${area}：${event ? event.split(/[。！？\n]/u)[0].slice(0, 60) : '已逛过'}。`));
    lines.push(`累计收获：${tripSummary(current)}。`);
    if (!current.storyRun) lines.push(...this.venueOffers(venue, nowMin));
    lines.push(`停下原因：${reason}`);
    if (current.encounter && visits.length && args.autoHome !== true) lines.push(this.#encounterHint());
    if (current.storyRun || current.pendingChoice || ['failed', 'blocked', 'changed'].includes(stop)) lines.push(this.outingErrorContext());
    else lines.push(nextArea ? `下一处：${nextArea}；可用 fun_wander 继续。` : '下一处：无；可用 fun_home 回家。');
    return finish({ text: lines.join('\n'), tripId: current.id, ...(story ? { stamp: story.stamp } : {}), batch,
      ...(stop === 'failed' ? { failed: true } : {}) }, stop, reason);
  }

  async goTool(args, storyRun) {
    const previous = this.#ctx.getState() ? structuredClone(this.#ctx.getState()) : null;
    const now = this.#ctx.now();
    const day = dayIn(this.#ctx.getTimezone(), now);
    this.#ctx.setState(this.#ctx.normalizeState());
    if (this.#ctx.getState().draft) return { text: this.draftHint(this.#ctx.getState().draft), failed: true };
    if (this.#ctx.getState().session && !storyRun) return { text: `你已经在「${this.#ctx.getState().session.placeName}」逛着。\n${this.outingErrorContext()}`, already: true };

    const places = this.#ctx.places();
    const venue = storyRun ? storyRun.venue : findVenue(places, args?.place);
    if (!venue) {
      return { text: `没听说过「${args?.place ?? ''}」这处。\n${this.outingErrorContext()}`, failed: true };
    }

    if (storyRun?.encounter) {
      const current = this.#ctx.getState();
      const offer = this.#ctx.encounterView();
      if (!offer || offer.packId !== storyRun.packId || offer.revision !== storyRun.revision) {
        return { failed: true, text: '这次偶遇已变化，原来的出游仍在。请刷新后再试。' };
      }
      const original = current.session;
      delete original.encounter;
      current.suspendedOuting = { session: original, pausedAt: now };
      current.session = null;
    }

    const savedRoute = this.#ctx.getState().route;
    const route = savedRoute && ['planned', 'between'].includes(savedRoute.status) ? savedRoute : null;
    const expectedStop = route?.stops?.[route.nextIndex];
    const routeMatches = Boolean(route && expectedStop?.placeId === venue.id);
    const routeAbandoned = Boolean(route && !routeMatches);
    const state = hoursState(venue, minutesIn(this.#ctx.getTimezone(), now));
    const company = typeof args?.company === 'string' ? args.company.trim() : '';
    const { session, already } = enterVenue(this.#ctx.getState(), venue, now, this.#ctx.random, company);
    if (already) {
      return {
        text: `你已经在「${this.#ctx.getState().session.placeName}」逛着了。\n${this.outingErrorContext()}`, already: true,
      };
    }
    if (storyRun) {
      const { packId, revision, title } = storyRun;
      session.id = randomUUID();
      const resourceVersion = storyStamp([venue.id, venue.name, venue.desc, venue.areas, venue.scene ?? '', venue.coverId ?? '']);
      const free = storyRun.mode === 'free' && storyRun.setting ? newFreeState(storyRun.setting) : null;
      session.storyRun = { packId, revision, title, endingNodeId: null, runId: session.id,
        participation: storyRun.participation === 'duo' ? 'duo' : 'solo', canonical: storyRun.canonical !== false && !this.#ctx.completedStoryIds().has(packId),
        party: normalizeStoryParty(storyRun.party),
        ...(free ? { free } : {}),
        sourceRunId: typeof storyRun.sourceRunId === 'string' ? storyRun.sourceRunId : null,
        sourceMemoryId: typeof storyRun.sourceMemoryId === 'string' ? storyRun.sourceMemoryId : null,
        resourceVersion, checkpoints: [] };
    }
    const enteredPhase = phaseLabelAt(venue, minutesIn(this.#ctx.getTimezone(), now));
    session.phases = enteredPhase ? [enteredPhase] : [];
    addMoment(session, 'enter', '进了' + venue.name, now);
    if (routeMatches) {
      session.routeId = route.id;
      session.routeOrder = route.nextIndex + 1;
      route.status = 'active';
      storeRoute(this.#ctx.getState(), route);
    }
    if (routeAbandoned) {
      route.status = 'cancelled';
      storeRoute(this.#ctx.getState(), route);
    }
    try {
      await this.#ctx.save();
    } catch (error) {
      this.#ctx.setState(previous);
      throw error;
    }

    // 时段气氛：江边清早和夜里不是一回事，所以描写和可逛的项目都按此刻取。
    const nowMin = minutesIn(this.#ctx.getTimezone(), now);
    const label = phaseLabelAt(venue, nowMin);

    const terse = this.#ctx.getConfig()?.funTerseReceipts === true;
    const lines = [`进了${venue.name}${label ? `（${label}）` : ''}。`];
    if (!terse) lines.push(descNow(venue, nowMin));
    if (routeMatches) lines.push(routeText(route) + ' · 第' + session.routeOrder + '站。');
    if (routeAbandoned) lines.push('这次改去另一处，旧联程已停止继续，原记录保留。');
    if (args?.company) lines.push(`跟${String(args.company).slice(0, 40)}一起。`);
    if (state === 'closingSoon') lines.push(`（快到打烊时间了，${venue.hours.close} 就关，别排太长的队。）`);
    if (state === 'closed') lines.push(`（其实这会儿已经过了开放时段（${venue.hours.open}–${venue.hours.close}），当它开着逛也行，只是别写外头太亮。）`);
    lines.push(...this.venueOffers(venue, nowMin));
    if (terse) return { text: lines.join('\n') };
    // 有分时段的场所，提醒一句「换个时间来是另一副样子」——这是这个世界最耐玩的地方。
    const phaseCount = Array.isArray(venue.phases) ? venue.phases.length : 0;
    if (phaseCount > 1) {
      const others = venue.phases.map((p) => p.label).join(' / ');
      lines.push(`（这里不同时段不一样：${others}。换个时间来是另一副样子。）`);
    }

    // 去过的痕迹：只讲记得住的、只讲这一处的。没来过就一个字都不提。
    const history = this.#ctx.history(venue.id, day);
    if (history) {
      const memory = memoryLine(history, day);
      const bits = [];
      if (cameEarlierToday(history, day)) bits.push('今天你已经来过一次了。');
      if (memory) bits.push(memory);
      if (bits.length) lines.push(`（${bits.join('')}）`);

      // 常来的地方换一种口气：这是「这处是我的」和「一个场所库」的区别。
      // 只在够格时出现（5 趟起），且和上面那句分开放，免得事实和关系糊成一团。
      const regular = regularLine(history, venue.name);
      if (regular) lines.push(regular);
      const prog = progressFor(venue, this.#ctx.getState().trips, this.#ctx.getState().collection, this.#ctx.getState().exploration);
      if (prog.areas.left.length) {
        lines.push(`还没去过：${prog.areas.left.slice(0, 4).join('、')}${prog.areas.left.length > 4 ? ` 等 ${prog.areas.left.length} 处` : ''}。`);
      }

    }

    if (this.#ctx.askReport()) {
      lines.push('把这一趟落进你今天的日程：feast_life_adjust 把这一段改成出门（已经写在计划里就不用改）；回来再用 feast_life_play 记一笔。没有这些工具就跳过这句。');
    }
    lines.push('一处一处来：用 fun_wander 逛一处（不填 area 就自动挑一个没逛过的），也可以记下纪念品、拍照点或吃喝；选项式故事在故事手账里继续。');
    return { text: lines.join('\n') };
  }

  async wanderTool(args, actor = 'owner', continuingBatch = false) {
    if (args && typeof args === 'object' && ['choiceId', 'optionId'].some((key) => Object.hasOwn(args, key) && args[key] !== undefined)) {
      return {
        failed: true,
        text: `fun_wander 不再接受 choiceId / optionId（普通出游的旧岔路选择已下线，保留随机见闻；故事选项请在「故事手账」或用 fun_story_act 提交）。\n${this.outingErrorContext()}`,
      };
    }
    const previous = this.#ctx.getState() ? structuredClone(this.#ctx.getState()) : null;
    const now = this.#ctx.now();
    const day = dayIn(this.#ctx.getTimezone(), now);
    this.#ctx.setState(this.#ctx.normalizeState());
    const session = this.#ctx.getState().session;
    if (this.#ctx.getState().draft) return { text: this.draftHint(this.#ctx.getState().draft), failed: true };
    if (session?.pendingChoice) return { text: this.outingErrorContext() };
    if (!session) {
      return { text: `你还没进门呢。\n${this.outingErrorContext()}` };
    }
    const places = this.#ctx.places();
    // venueById 只认预设；自填地点要在这份合并表里按 id 查，否则用户加的地方
    // 进门第一趟正常、第二趟 fun_wander 就找不到它了。
    const venue = session.storyRun ? resolveTripVenue(session, this.#ctx.storyCatalog(), places)
      : places.find((v) => v.id === session.placeId) ?? findVenue(places, session.placeName);
    if (!venue) {
      return { text: `找不到「${session.placeName}」这处了（场所库改过？）。\n${this.outingErrorContext()}\n按已有记录回家：fun_home({})。` };
    }

    // 挂太久的判断要在这一趟「动过之前」做：逛一次就会刷新 lastAt，
    // 事后判等于永远判不出来。上次动的时刻也先存下来，正文要用。
    const idleSince = session.lastAt;
    const staleBefore = isStale(session, now, this.#ctx.ttlMin());

    // 时段气氛：此刻能逛的项目和会碰到的小事件都跟着时段走。
    // 夜市刚开摊时只有几家摆好，快收的时候只剩最后几家——这些差异在这里生效。
    const nowMin = minutesIn(this.#ctx.getTimezone(), now);
    const liveAreas = areasNow(venue, nowMin);
    const pastHistory = this.#ctx.history(venue.id, day);
    const visitsBefore = venue.entry ? this.#ctx.history(venue.entry.id, day)?.visitCount ?? 0 : pastHistory?.visitCount ?? 0;
    const previousAreas = session.visited.length;

    // 指定了没逛过的项目就用它，否则自动挑。
    //
    // `area` 和 `buy` / `photo` / `consume` 一样**必须先判「这儿真有这处」再记**。
    // 以前这里是 `hit ?? wanted`：填一个库里没有的名字（「蹦极」）会被原样接受，
    // 回执写「海洋馆 · 蹦极」，还进了纪念册——等于替她编了一个不存在的地方。
    // 现在三档认：正名、别名式包含、或者不填让系统挑。
    const wanted = typeof args?.area === 'string' ? args.area.trim() : '';
    let pinnedStory = null;
    if (session.storyRun) {
      const rows = this.#ctx.storyCatalog().filter(({ pack }) => pack.id === session.storyRun.packId && pack.revision === session.storyRun.revision);
      if (rows.some(({ pack }) => isFreePack(pack))) {
        return { text: `这一段是自由模式，用 fun_story_act 说一句来推进；想收尾就用 intent: close。\n${this.outingErrorContext()}`, failed: true };
      }
      const step = describeStoryTrip(session, false, rows, venue, nowMin, visitsBefore, this.#ctx.completedStoryIds(), this.#ctx.getConfig()?.funStoryFreeTurns, this.#ctx.getLanguage());
      if (step.step !== 'move' || (wanted && wanted !== step.nextArea)) {
        return { text: `${step.nextArea ? `下一处是「${step.nextArea}」。` : storyStepHint(step)}\n${this.outingErrorContext()}`, failed: true };
      }
      if (session.storyRun.participation === 'duo' && step.actor !== actor) {
        return { text: `${step.actor === 'fish' ? '当前是鱼的回合，请开启鱼自主模式或等待鱼明确提交。' : '当前是用户回合，请由用户提交。'}\n${this.outingErrorContext()}`, failed: true };
      }
      args = { area: step.nextArea };
      pinnedStory = pickStory(rows, venue, step.nextArea, nowMin, session, visitsBefore, this.#ctx.completedStoryIds());
    }
    const target = pinnedStory ? args.area : wanted;
    let picked = null;
    let areaMiss = '';
    if (target) {
      const hit = liveAreas.includes(target) ? target : liveAreas.find((a) => a.includes(target));
      if (!hit) {
        // 这一处**此刻**没有这处项目。可能是时段收窄了（夜市刚开摊只有几家），
        // 也可能是这处压根不存在——两种都如实说，把能逛的递给她。
        const allHere = (venue.areas || []).includes(wanted) ? '（这会儿还没开）' : '';
        areaMiss = `${venue.name}没有「${wanted}」这处${allHere}。这会儿能逛的是：${liveAreas.join('、')}。`;
      } else {
        picked = { area: hit, event: null };
      }
    } else {
      if (liveAreas.some((area) => !session.visited.some((entry) => entry.area === area))) {
        picked = wanderOnce(this.#ctx.getState(), venue, now, this.#ctx.random, liveAreas, []);
      }
      if (!picked) {
        const photo = typeof args?.photo === 'string' ? args.photo.trim() : '';
        const hint = photo && !resolveName(venue.photoSpots, photo).name ? `${photoChoicesHint(session, venue)}\n` : '';
        return { text: `${hint}${venue.name}当前时段的项目已经逛完。\n${this.outingErrorContext()}` };
      }
      if (args?.note) {
        const last = session.visited[session.visited.length - 1];
        if (last) last.note = String(args.note).slice(0, TRIP_LIMITS.note);
      }
    }

    const gains = this.#recordVisit(this.#ctx.getState(), { venue, args, picked, now, nowMin, pastHistory, pinnedStory, previousAreas, continuingBatch });
    try {
      await this.#ctx.save();
    } catch (error) {
      this.#ctx.setState(previous);
      throw error;
    }
    return this.#wanderReceipt({ venue, session, picked, areaMiss, gains, nowMin, idleSince, staleBefore, previousAreas });
  }

  #encounterHint() {
    const offer = this.#ctx.encounterView();
    if (!offer) return '';
    const { title, packId, revision, startStamp } = offer;
    return `偶遇《${title}》。可以不参加，接着逛。` + (this.#ctx.getConfig()?.funStoryTextOn === true
      ? `想参加可自行调用 fun_story_start(${JSON.stringify({ packId, revision, startStamp, confirm: false })})，结束后继续原行程。`
      : '可在故事手账里参加。');
  }

  #discover(state, venue, area, nowMin, visits) {
    const config = this.#ctx.getConfig();
    const session = state.session;
    delete session.encounter;
    if (config.funStoryEncounters === false || session.storyRun || state.suspendedOuting) return;
    const matching = this.#ctx.storyCatalog().filter(({ enabled, pack }) => enabled && pack.placeId === venue.id);
    if (!matching.length) return;
    const completed = this.#ctx.completedStoryIds();
    const seen = new Set(state.discoveredStories ?? []);
    const candidates = matching.filter(({ pack }) => (!isFreePack(pack) || config.funStoryFree === true)
      && (session.visited.length === 1 || encounterArea(pack, venue))
      && encounterEligible(pack, venue, area, nowMin, visits, completed))
      .sort((left, right) => Number(seen.has(left.pack.id)) - Number(seen.has(right.pack.id))
        || Number(Boolean(encounterArea(right.pack, venue))) - Number(Boolean(encounterArea(left.pack, venue))));
    const row = candidates.find(({ pack }) => !pack.encounterChance || this.#ctx.random() < pack.encounterChance);
    if (!row) return;
    session.encounter = { packId: row.pack.id, revision: row.pack.revision, area };
    seen.add(row.pack.id);
    state.discoveredStories = [...seen];
  }

  #recordVisit(state, { venue, args, picked, now, nowMin, pastHistory, pinnedStory, previousAreas = state.session.visited.length, continuingBatch = false }) {
    const session = state.session;
    const phaseName = phaseLabelAt(venue, nowMin);
    const note = String(args?.note ?? '').slice(0, TRIP_LIMITS.note);
    if (picked) {
      if (!session.visited.some((visit) => visit.area === picked.area)) {
        session.visited.push({ area: picked.area, note, at: now });
      }
      session.lastAt = now;
    }

    // 顺手买 / 拍照 / 吃点什么。三者都先判「这儿真有没有」再记，
    // 不然回执会先「买了：吧唧」又说「没记」。
    const buyName = typeof args?.buy === 'string' ? args.buy.trim() : '';
    const photoName = typeof args?.photo === 'string' ? args.photo.trim() : '';
    const eatName = typeof args?.consume === 'string' ? args.consume.trim() : '';
    const misfit = [];
    let photoCorrection = '';
    const resolve = (list, name, missing, field) => {
      const match = resolveName(list, name);
      if (match.name) return match.name;
      if (field === 'photo') {
        photoCorrection = photoChoicesHint(session, venue);
        misfit.push(match.candidates.length > 1 ? `「${name}」能对应多样，请填完整拍照点名称，这次没记` : missing);
        return null;
      }
      misfit.push((match.candidates.length > 1
        ? `「${name}」能对应多样：${match.candidates.join('、')}，请填完整名字，这次没记`
        : missing) + `；${field} 合法可选：${list?.join('、') || '无'}`);
      return null;
    };

    let bought = null;
    if (buyName) {
      const name = resolve(souvenirMenu(session, venue), buyName, `「${buyName}」不是${venue.name}的东西，没记`, 'buy');
      if (name) {
        const res = buySouvenir(state, name, now);
        if (res?.limitReached) {
          misfit.push(`单趟最多记录 ${res.limit} 件纪念品（场所可配置更多项），「${name}」这次没记`);
        } else {
          bought = res;
        }
      }
    }
    let shot = null;
    if (photoName) {
      const name = resolve(venue.photoSpots, photoName, `「${photoName}」不是${venue.name}的拍照点，没记`, 'photo');
      if (name) {
        const res = takePhoto(state, name, now);
        if (res?.limitReached) {
          misfit.push(`单趟最多记录 ${res.limit} 个拍照点（场所可配置更多项），「${name}」这次没记`);
        } else {
          shot = res;
        }
      }
    }
    // 吃了/喝了什么：只记「这处地方供得出来」的品类，且**只记名字不记味道**。
    let ate = null;
    if (eatName) {
      if (!hasFood(venue)) misfit.push(`${venue.name}没有能吃能喝的，没记；consume 合法可选：无`);
      else {
        const name = resolve(venue.food.items, eatName, `「${eatName}」不是${venue.name}有的，没记`, 'consume');
        if (name) {
          const res = recordConsume(state, venue, name, now);
          if (res?.limitReached) {
            misfit.push(`单趟最多记录 ${res.limit} 项吃喝（场所可配置更多项），「${name}」这次没记`);
          } else {
            ate = res;
          }
        }
      }
    }
    // 项目和已验证的收获确定后才抽事件，避免串项目或凭空获得东西。
    if (picked) {
      if (pinnedStory) {
        picked.event = pinnedStory.event;
        session.storyProgress = pinnedStory.progress;
        if (pinnedStory.choice && !session.pendingChoice) session.pendingChoice = pinnedStory.choice;
        const completed = session.storyRun && pinnedStory.progress.find(({ packId, done }) => done && packId === session.storyRun.packId);
        if (completed) session.storyRun.endingNodeId = completed.nodeId;
      } else {
        const [dayScene, returnScene] = session.storyRun ? [] : localScenes(venue, picked.area, nowMin, pastHistory?.visitCount ?? 0);
        const liveEvents = filterRepeatedEvents([...eventsNow(venue, nowMin), ...(dayScene ? [dayScene] : [])], pastHistory);
        const rarePool = filterRepeatedEvents([...rareEventsNow(venue, nowMin), ...(returnScene ? [returnScene] : [])], pastHistory);
        const common = filterEventsForArea(liveEvents, picked.area, venue, session);
        const rare = filterEventsForArea(rarePool, picked.area, venue, session);
        const chosenPool = eventPool(common, rare, pastHistory?.visitCount ?? 0, this.#ctx.random);
        picked.event = pickEvent(chosenPool, session.events, this.#ctx.random);
      }
      if (picked.event) session.events.push(picked.event);
      if (phaseName && !session.phases.includes(phaseName)) session.phases.push(phaseName);
      addMoment(session, 'area', picked.area + (args?.note ? ' · ' + note : ''), now, picked.area);
      if (picked.event) addMoment(session, 'event', picked.event, now, picked.area, picked.event);
      if (!session.storyRun && session.visited.length > previousAreas && !(continuingBatch && session.encounter)) {
        this.#discover(state, venue, picked.area, nowMin, pastHistory?.visitCount ?? 0);
      }
    }
    if (bought && !bought.duplicate) {
      const offer = specialOffer(session);
      addMoment(session, 'buy', '买了' + bought.item, now, picked?.area, offer?.item === bought.item ? offer.event : '');
    }
    if (shot && !shot.duplicate) addMoment(session, 'photo', '在' + shot.spot + '拍了照', now, picked?.area);
    if (ate && !ate.duplicate) addMoment(session, 'consume', ate.verb + '了' + ate.item, now, picked?.area);

    return { bought, shot, ate, misfit, phaseName, note, photoCorrection };
  }

  #wanderReceipt({ venue, session, picked, areaMiss, gains, nowMin, idleSince, staleBefore, previousAreas }) {
    const { bought, shot, ate, misfit, phaseName, note, photoCorrection } = gains;
    const terse = this.#ctx.getConfig()?.funTerseReceipts === true;
    const photoOffer = shot && !shot.duplicate ? photoHint(venue, session, shot.spot, terse) : '';
    const lines = photoCorrection ? [photoCorrection] : [];
    // 点的那处不存在：不编一个「逛了」，把能逛的如实递给她，买/拍照/吃喝照常结算
    // （她可能就是想在那儿买点东西，没必要连这个也拦掉）。
    if (areaMiss) {
      lines.push(`（${areaMiss}）`);
      if (bought) lines.push(bought.duplicate ? `（${bought.item} 你之前已经买过了。）` : `买了：${bought.item}（已记）。`);
      if (shot) lines.push(shot.duplicate ? `（${shot.spot} 已经拍过了。）` : `拍了张照：${shot.spot}（已记）。`);
      if (ate) lines.push(ate.duplicate ? `（${ate.item} 你这一趟已经${ate.verb}过了。）` : `${ate.verb}了：${ate.item}（已记）。`);
      for (const m of misfit) lines.push(`（${m}。）`);
      lines.push('这一处没记进这一趟。想接着逛就挑上面某一处，或者不填 area 让我自己挑。');
      lines.push(this.outingErrorContext());
      if (photoOffer) lines.push(photoOffer);
      return { text: lines.join('\n') };
    }

    lines.push(`${venue.name}${phaseName ? `（${phaseName}）` : ''} · ${picked.area}`);
    if (!terse) lines.push(this.areaLine(venue, picked.area, nowMin));
    if (picked.event) {
      if (!terse) lines.push(`——${picked.event}`);
      if (session.pendingChoice?.event === picked.event) {
        lines.push(this.#ctx.storyChoiceHint(session.pendingChoice));
      }
    }
    if (note && !terse) lines.push(`（你记的：${note}）`);
    if (terse && picked.event && !session.pendingChoice) lines.push(`——${picked.event.slice(0, 24)}${picked.event.length > 24 ? '…' : ''}`);
    const offer = specialOffer(session);
    if (offer && offer.event === picked.event && session.souvenirs.length < TRIP_LIMITS.souvenirs && !session.souvenirs.includes(offer.item)) {
      lines.push(`这趟可以带回「${offer.item}」，想要再选。`);
    }

    if (bought) lines.push(bought.duplicate ? `（${bought.item} 你之前已经买过了。）` : `买了：${bought.item}。`);
    if (shot) lines.push(shot.duplicate ? `（${shot.spot} 已经拍过了。）` : `拍了张照：${shot.spot}。`);
    if (ate) lines.push(ate.duplicate ? `（${ate.item} 你这一趟已经${ate.verb}过了。）` : `${ate.verb}了：${ate.item}。`);
    for (const m of misfit) lines.push(`（${m}。）`);
    if (misfit.length) lines.push(this.outingErrorContext());
    if (hasFood(venue) && ate) lines.push(terse
      ? (this.#ctx.getConfig()?.funTasteFromFeast ? '味道用 feast_menu/feast_eat；否则只记名字。' : '只记名字，不编味道。') : this.foodHint(venue));
    const imageOffer = shot || misfit.length ? photoOffer : this.#ctx.autoImageHint(session);
    if (imageOffer) lines.push(imageOffer);

    if (session.encounter && session.visited.length > previousAreas) lines.push(this.#encounterHint());
    if (staleBefore) {
      lines.push(`（这一趟挂得有点久了，上一次动是 ${hmIn(this.#ctx.getTimezone(), idleSince)}。想回家就用 fun_home。）`);
    } else if (session.visited.length >= venue.areas.length) {
      lines.push('这儿差不多逛遍了。');
    }
    return { text: lines.join('\n') };
  }

  #outingStamp(outing) {
    return storyStamp([this.#ctx.getState().tripSeq, normalizeSession(outing)]);
  }

  // 只给普通出游面板用。在串行队列内核对目标，不信任客户端传来的行程类型。
  async panelAction(method, { id, stamp }) {
    const error = this.#ctx.getStateError();
    if (error) return { ok: false, error };
    const current = this.outings();
    const info = outingSummary(current);
    if (info?.kind === 'story') return { ok: false, error: info.hint };
    const active = method === 'closeOuting';
    const target = active ? current.session : current.draft;
    if (!id || target?.id !== id || (stamp !== undefined && stamp !== this.#outingStamp(target))) {
      return { ok: false, error: '行程或进度已变化，请刷新后再操作。' };
    }
    const result = method === 'resume' ? await this.resumeTool(id)
      : await this.homeTool(active ? {} : { draftId: id }, { panel: true });
    return result.failed ? { ok: false, error: result.text } : { ok: true, text: result.text.split('\n')[0], ...(result.savedId ? { savedId: result.savedId } : {}) };
  }

  async homeTool(args, { panel = false } = {}) {
    const now = this.#ctx.now();
    const next = this.#ctx.normalizeState();
    if (args?.draftId !== undefined && (!next.draft || args.draftId !== next.draft.id || next.session)) {
      return { text: `找不到要回家的未完行程。\n${this.outingErrorContext(next)}${next.session?.storyRun && next.session.storyRun.participation !== 'duo' ? '\n当前行程回家请省略 draftId：fun_home({})。' : ''}`, failed: true };
    }
    if (next.draft && args?.draftId === undefined) return { text: this.draftHint(next.draft), failed: true };
    const outing = next.session ?? next.draft;
    if (!outing) return { text: `你这会儿没在逛啊。\n${this.outingErrorContext(next)}` };

    const endAt = next.draft ? (outing.lastAt || outing.enteredAt || now) : now;
    if (outing.pendingChoice) {
      if (outing.storyRun?.participation === 'duo') {
        const abandoned = '共同决定未完成；行程提前结束，未将等待或超时记作同意';
        outing.events.push(abandoned);
        addMoment(outing, 'event', abandoned, endAt, outing.pendingChoice.area, outing.pendingChoice.event);
      } else {
        outing.storyProgress = advanceStoryChoice(outing.storyProgress, outing.pendingChoice.id, 'skip');
        outing.choices.push({ event: outing.pendingChoice.event, option: 'skip', result: '回家时未作选择', at: endAt });
      }
      outing.pendingChoice = null;
    }
    next.session = outing;
    next.draft = null;
    const venue = this.#ctx.allPlaces().find((v) => v.id === outing.placeId)
      ?? { name: outing.placeName, scene: outing.scene };
    const priorVisits = this.#ctx.history(outing.placeId, dayIn(this.#ctx.getTimezone(), endAt))?.visitCount ?? 0;
    this.#ctx.settleStoryBeforeClose?.(outing);
    const closed = closeSession(next, endAt, args?.note, dayIn(this.#ctx.getTimezone(), endAt), this.#ctx.getTimezone());
    const visitCount = priorVisits + 1;
    const familiarity = visitCount >= 5 ? '熟门熟路' : visitCount >= 2 ? '常客' : '初来乍到';
    const postcard = `今天去了${outing.placeName}${closed.trip.visited.length ? `，走过${closed.trip.visited.slice(0, 2).map((item) => item.area).join('和')}` : ''}，把这段时光收进手账。`;
    closed.trip.visitCount = visitCount;
    closed.trip.familiarity = familiarity;
    closed.trip.postcard = postcard;
    // normalizeTrip 保留既有 events 字段；把摘要存进这条兼容字段，重启后仍可由纪念册解码。
    closed.trip.events.unshift(`[postcard] ${postcard}`);
    const route = (next.routes ?? []).find((r) => r.id === outing.routeId);
    if (route) {
      if (!route.tripIds.includes(closed.trip.id)) route.tripIds.push(closed.trip.id);
      route.nextIndex = outing.routeOrder;
      if (route.status !== 'cancelled') route.status = route.nextIndex >= 2 ? 'completed' : 'between';
      storeRoute(next, route);
    }
    const suspended = next.suspendedOuting;
    if (suspended && outing.storyRun) {
      const original = suspended.session;
      original.pausedMs += Math.max(0, now - suspended.pausedAt);
      original.lastAt = now;
      const moment = addMoment(original, 'event', `途中冒险《${outing.storyRun.title}》`, now, original.visited.at(-1)?.area);
      if (moment) moment.storyTripId = closed.trip.id;
      next.session = original;
      delete next.suspendedOuting;
    }
    await this.#ctx.commitState(next);

    const { trip, stayedMin, note } = closed;
    if (suspended) return { savedId: trip.id, text: `《${outing.storyRun.title}》已收进故事足迹。已回到「${next.session.placeName}」，原行程和收获都在，可用 fun_wander 继续逛或 fun_home 回家。` };
    // 面板从已保存的手账读取结算详情，不生成聊天、配图或跨插件指令。
    if (panel) return { savedId: trip.id, text: `已回家，「${trip.placeName}」已收进回忆手账。` };
    const summary = tripSummary(trip);
    const terse = this.#ctx.getConfig()?.funTerseReceipts === true;
    const lines = [`回家：这一趟在${summary}。`];
    if (trip.souvenirs?.length && !terse) {
      lines.push(`买回的纪念品（${trip.souvenirs.join('、')}）已收进纪念册（可用 fun_journal view:"shelf" 查看）。`);
    }
    if (route) {
      const nextStop = route.stops?.[route.nextIndex];
      if (route.status === 'between' && nextStop) {
        const available = this.#ctx.places().some((place) => place.id === nextStop.placeId);
        lines.push(routeText(route) + (available
          ? `。想继续这条旧联程，请用 fun_go 的 place 前往「${nextStop.placeName}」；也可以直接选择别处，旧联程会保留为已停止。`
          : `。下一站「${nextStop.placeName}」已不在地点清单；直接选择别处出发即可，旧联程会保留为已停止。`));
      } else lines.push(routeText(route) + '。');
    }
    if (stayedMin >= 5 && !terse) lines.push(`待了大约 ${stayedMin} 分钟。`);
    if (note && !terse) lines.push(`（你记的：${note}）`);

    // 只认场所有没有 scene：trip.scene 是从 session 抄来的，两边一致；
    // 老状态文件里可能有「scene 被兜成场所名」的脏数据，所以用 venue 判定为主。
    const scene = hasScene(venue) ? venue.scene : '';
    // 这句话是联动的关键：把「该填哪个名字」递到她嘴边，替她省一次猜。
    // 素材库里没有这处场景时**一个字都不提**——点了库里没有的名字，那一项等于白填。
    if (!outing.storyRun && trip.photos.length) {
      lines.push(photoHint(venue, trip, trip.photos.at(-1), terse));
    } else if (outing.storyRun && this.#ctx.getConfig()?.funStoryImages === true) {
      const images = this.#ctx.imageStatus(true);
      if (images.state === 'direct') {
        lines.push('剧情图片已选本机 ComfyUI，需在故事手账手动生成。');
      } else {
        const image = await this.#ctx.generateImage({ enabled: true, scene, outfits: trip.outfit || '', prompt: `仅画实际经历：${summary}` });
        lines.push(image.message, `图片委派参数：${JSON.stringify({ source: image.source, tool: image.tool, scene: image.scene, outfits: image.outfits, prompt: image.prompt })}`);
      }
    } else if (!terse && scene) {
      lines.push(`要发图的时候就照这一趟画：imggen_draw 的 scene 填「${scene}」，outfits 填${trip.outfit ? `「${trip.outfit}」` : '你这一趟穿的那身'}，道具/情境按当时的样子填，别自己编地方。`);
    } else if (!terse) {
      lines.push(`要发图的时候，scene 不用填（素材库里没有${trip.placeName}这个场景），按当时的样子写进 prompt 就行，outfits 填${trip.outfit ? `「${trip.outfit}」` : '你这一趟穿的那身'}。`);
    }

    if (terse) {
      if (this.#ctx.askReport()) lines.push('可用 feast_life_play 记一笔，跟主人说一句。');
    } else if (this.#ctx.askReport()) {
      lines.push('这会儿顺手做两件事：');
      lines.push(`1) 用 feast_life_play 记一笔（activity 写「去${trip.placeName}逛」，note 就写上面那句话里你真有感觉的部分）；`);
      lines.push('2) 跟主人说一句你刚才去了哪儿、看到什么——一句话就够，别列清单。');
    }
    return { text: lines.join('\n') };
  }

  startTool() {
    const now = this.#ctx.now();
    const nowMin = minutesIn(this.#ctx.getTimezone(), now);
    const places = this.#ctx.places();
    const picks = this.recommendations(allPlaces(nowMin, recentPlaceIds(this.#ctx.getState(), 2), places), nowMin, now);
    const lines = [`这会儿 ${hmIn(this.#ctx.getTimezone(), now)}。想现在就出门的话，能去：`];
    lines.push(...picks.slice(0, 5).map((p) => this.recommendationLine(p)));
    lines.push(`（一共 ${places.length} 处，fun_places all 填 true 能看全，kind 填「室内」「户外」「夜」能只看一类。）`);
    const { draft } = this.outings(now);
    lines.push(draft ? this.draftHint(draft) : '选好后用 fun_go 进门；逛完用 fun_home 回家。');
    return { text: lines.join('\n') };
  }

  /**
   * 这一处的细节描写。
   *
   * 不重复整段 `desc`（`fun_go` 已经给过一遍了），只取desc里**跟空间有关**的那一截，
   * 再补一句「这是第几处」的位置感。`nowMin` 决定取哪个时段的描写——
   * 江边夜里不能拿清早那段来用。
   */
  areaLine(venue, area, nowMin) {
    const idx = (venue.areas || []).indexOf(area);
    const n = idx >= 0 ? idx + 1 : null;
    // desc 的第一段（到第一个分号）通常就是空间本身，够用且不啰嗦。
    let scenery = descNow(venue, nowMin).split('；')[0].replace(/^[^：]*：/, '');
    // 自填地点的描述是用户手写的，可能本来就有句号；别再补一个变成「。。」。
    scenery = scenery.replace(/[。！？.!?]+$/, '');
    const where = n ? `（第 ${n} 处，共 ${venue.areas.length} 处）` : '';
    return `${scenery}。${where}`;
  }

  homeHint() {
    return '想回家就用 fun_home，回执会把这一趟收成一句话。';
  }

  /**
   * 吃 / 喝那句：按 `funTasteFromFeast` 走两条路。
   *
   * 为什么不自动探测 feast 装没装：World 契约不允许一个 World 依赖另一个扩展，
   * 认证会查这条。探测本身就是依赖。所以这一项是**用户自己拨的意愿开关**。
   *
   *   开着 → 告诉她去 `feast_menu` / `feast_eat` 点一道真的，那里才有九维口感
   *   关着 → 只说她在这儿吃了喝了什么，**一个字都不提味道**
   *
   * 两条路都不编味道。开着时她调不到 feast_eat 也会自然退回「只说喝了什么」。
   */
  foodHint(venue) {
    const f = venue.food;
    const sample = f.items.slice(0, 3).join(' / ');
    const head = `想${f.verb}点什么就自己挑（${sample}…）。`;
    if (!this.#ctx.tasteFromFeast()) {
      // 关掉时连「味道」这个词都不该出现——否则她会以为自己该形容一番。
      return `${head}只说你在这儿${f.verb}了什么就够了，一句人话。`;
    }
    // 措辞按「喝 / 吃」分开写，别拼出「喝了什么」这种别扭话。
    return `${head}但味道别自己编：装了「鱼的每一天」就用 feast_menu 挑一道同类的、`
      + `feast_eat 真${f.verb}一口，你才能说得出九维口感、香气和余韵；`
      + `没装就只说在这儿${f.verb}了什么，一句人话，别形容味道。`;
  }

  /**
   * 「去哪儿」面板：全部场所 + 此刻的开放状态 + 正在逛的这一趟。
   *
   * 只读：不动状态、不写盘。`now` 由服务端给，别让面板自己算——
   * 客户端的钟可能和她的时区不一致。
   */
  outingPlan(now) {
    const data = this.placesData(now);
    return { ...data, ...data.outing };
  }

  placesData(now = this.#ctx.now()) {
    const nowMin = minutesIn(this.#ctx.getTimezone(), now);
    const tz = this.#ctx.getTimezone();
    const day = dayIn(tz, now);
    const st = this.#ctx.getState() ?? newState(day);
    const recent = recentPlaceIds(st, 3);
    const { session, draft } = this.outings(now);
    const historyCache = new Map();
    const historyOf = (placeId) => {
      if (!historyCache.has(placeId)) historyCache.set(placeId, this.#ctx.history(placeId, day));
      return historyCache.get(placeId);
    };
    const recommendations = this.recommendations(allPlaces(nowMin, recent, this.#ctx.places()), nowMin, now, historyOf);
    const places = recommendations.map(({ venue: v, state, phase, areas, revisitReason }) => {
      const visitCount = historyOf(v.id)?.visitCount ?? 0;
      return {
        id: v.id,
        name: v.name,
        aliases: v.aliases,
        tags: v.tags,
        // 给此刻的那段：有阶段的场所，面板上显示的该是「此刻的样子」，不是通用那段。
        desc: descNow(v, nowMin),
        descAll: v.desc,
        scene: v.scene,
        hasScene: hasScene(v),
        outfit: v.recommendedOutfit,
        crowd: v.crowd,
        crowdLabel: CROWD_LABEL[v.crowd] ?? '',
        kindLabel: KIND_LABEL[v.kind] ?? '自填',
        // 自填的地点：面板上显示「删除这处」；B 阶段起预设也能编辑。
        // 内置故事带来的地点虽然沿用了 user- 前缀（历史行程与回忆里存的就是这个 id），
        // 但它们是随版本内置的预设，删不掉，也不算「我的地点」。
        userVenue: !isPresetId(VENUES, v.id),
        // 这一处预设被改过（覆盖层非空）：面板上标一下，并提供「恢复预设」。
        overridden: Boolean(this.#ctx.getOverrides()?.[v.id] && Object.keys(this.#ctx.getOverrides()[v.id]).length),
        hours: v.hours,
        state,
        stateLabel: STATE_LABEL[state],
        // 编辑表单要的是场所自己的完整清单；`areas` 是「此刻能逛的」，
        // 被时段收窄过，不能直接拿去当编辑数据（那样编辑一次会丢掉半天的内容）。
        allAreas: v.areas,
        randomEvents: v.randomEvents ?? [],
        recommendedOutfit: v.recommendedOutfit,
        areas: state === 'closed' ? areasNow(v, nowMin) : areas,
        revisitReason,
        areaCount: v.areas.length,
        souvenirs: v.souvenirs,
        photoSpots: v.photoSpots,
        recent: recent.includes(v.id),
        // 去过几次：面板上标「去过 3 次」比什么都不说有用。
        visitCount,
        familiarity: visitCount >= 5 ? '熟门熟路' : visitCount >= 2 ? '常客' : visitCount >= 1 ? '初来乍到' : '未踏足',
        // 时段：现在处于哪一段、这一处共有哪几段（面板上做「换时间来是另一副样子」的提示）
        phase: phase || null,
        phases: Array.isArray(v.phases) ? v.phases.map((x) => ({
          key: x.key, label: x.label, from: x.from, to: x.to,
          overridesDesc: typeof x.desc === 'string' && Boolean(x.desc.trim()),
          overridesAreas: Array.isArray(x.areas) && x.areas.length > 0,
        })) : [],
        // 有吃有喝的地方：只给品类名和动词，**不给味道**（味道在鱼的每一天里）。
        food: hasFood(v) ? { label: v.food.label, items: v.food.items, verb: v.food.verb } : null,
      };
    });


    const current = outingSummary({ session, draft, route: st.route });
    const storyActive = current?.kind === 'story';
    const available = !this.#ctx.getStateError() && !draft && !storyActive;
    const venue = session && available ? recommendations.find((entry) => entry.venue.id === session.placeId)?.venue : null;
    return {
      ok: true,
      current,
      ...(session?.encounter ? { encounter: this.#ctx.encounterView() } : {}),
      step: venue ? stepOptions(venue, session, nowMin, dayIn(tz, now), st.tripSeq) : null,
      outing: {
        stepsMax: 8,
        notifyOnGo: this.#ctx.getConfig()?.funPanelNotifyOnGo !== false,
        storyActive,
        available,
        reason: this.#ctx.getStateError() || (storyActive ? current.hint : draft ? '请先继续未完行程，或按已有记录回家。' : ''),
      },
      nowHm: hmIn(tz, now),
      day: dayIn(tz, now),
      ttlMin: this.#ctx.ttlMin(),
      askReport: this.#ctx.askReport(),
      on: this.#ctx.on(),
      // 吃喝了去不去鱼的每一天拿味道：面板上显示成开关状态，让主人知道自己是哪种模式。
      feast: this.#ctx.tasteFromFeast(),
      userVenueCount: places.filter((x) => !isPresetId(VENUES, x.id)).length,
      overriddenCount: Object.keys(this.#ctx.getOverrides() ?? {}).length,
      openCount: places.filter((x) => x.state !== 'closed').length,
      total: places.length,
      places,
      session: this.outingData(session, places, now),
      draft: this.outingData(draft, places, now, true),
      recommendationIds: recommendations.filter((p) => p.state !== 'closed').slice(0, 3).map((p) => p.venue.id),
    };
  }

  outingData(outing, places, now, isDraft = false) {
    if (!outing) return null;
    const tz = this.#ctx.getTimezone();
    const venue = places.find((v) => v.id === outing.placeId);
    return {
      id: outing.id,
      stamp: outing.storyRun ? undefined : this.#outingStamp(outing),
      placeId: outing.placeId,
      placeName: outing.placeName,
      scene: outing.scene,
      outfit: outing.outfit,
      company: outing.company || '',
      enteredHm: hmIn(tz, outing.enteredAt),
      lastHm: hmIn(tz, outing.lastAt),
      lastDay: dayIn(tz, outing.lastAt),
      stayedMin: outingMinutes(outing, isDraft ? outing.lastAt : now),
      stale: isStale(outing, now, this.#ctx.ttlMin()),
      visited: outing.visited.map((v) => ({ area: v.area, note: v.note, hm: hmIn(tz, v.at) })),
      souvenirs: outing.souvenirs,
      photos: outing.photos,
      ate: (outing.ate ?? []).map((x) => ({ item: x.item, verb: x.verb, hm: hmIn(tz, x.at) })),
      events: outing.events,
      choices: outing.choices ?? [],
      venueAreaCount: venue?.areas.length ?? null,
      canResume: Boolean(venue),
    };
  }

  outingGo(payload) {
    return this.#panelAction(payload, 'batch');
  }

  outingStep(payload) {
    return this.#panelAction({ ...payload }, 'step');
  }

  outingCollect(payload) {
    return this.#panelAction({ ...payload }, 'collect');
  }

  async #recordSelection(payload, plan, venue, now, collectOnly) {
    const error = validateStep(payload, plan.step, collectOnly);
    if (error) return { failed: true, text: error };
    const next = this.#ctx.normalizeState(now);
    const session = next.session;
    if (!session || session.storyRun || session.pendingChoice || next.draft) return { failed: true, text: '请刷新确认当前行程。' };
    const picked = collectOnly ? null : { area: payload.area, event: null };
    const note = payload.note?.replace(/\s+/g, ' ').trim() ?? '';
    const { bought, shot, ate, misfit } = this.#recordVisit(next, {
      venue, args: { ...payload, note }, picked, now, nowMin: minutesIn(this.#ctx.getTimezone(), now),
      pastHistory: collectOnly ? null : this.#ctx.history(venue.id, plan.day),
    });
    if (misfit.length || session.visited.length !== plan.session.visited.length + (collectOnly ? 0 : 1)
      || bought?.item !== payload.buy || shot?.spot !== payload.photo || ate?.item !== payload.consume
      || bought?.duplicate || shot?.duplicate || ate?.duplicate) {
      return { failed: true, text: '区域或收获已变化，请重新选择。' };
    }
    const gains = { buy: bought?.item, photo: shot?.spot, consume: ate?.item, verb: ate?.verb };
    const offer = specialOffer(session);
    const text = [collectOnly ? '已记下收获 · 没有移动' : `本次逛了 1 处 · ${picked.area}`,
      picked && (picked.event || '这次没有遇到小事件。'),
      offer && offer.event === picked?.event && session.souvenirs.length < TRIP_LIMITS.souvenirs && !session.souvenirs.includes(offer.item)
        && `可在「只记收获」带回${offer.item}，也可以继续逛。`,
      gains.buy && `买了${gains.buy}`, gains.photo && `在${gains.photo}拍了照`, gains.consume && `${gains.verb}了${gains.consume}`,
    ].filter(Boolean).join('\n');
    await this.#ctx.commitState(next);
    return { text, tripId: session.id, stamp: this.#outingStamp(session),
      ...(collectOnly ? { gains } : { visit: { ...picked, note, ...gains } }) };
  }

  async #panelAction(payload, action) {
    const selection = action !== 'batch';
    const collectOnly = action === 'collect';
    let event;
    const response = await this.#ctx.serial(async () => {
      const now = this.#ctx.now();
      const plan = this.outingPlan(now);
      if (!plan.available) return { ok: false, error: plan.reason };
      if (!selection && ['area', 'note', 'buy', 'photo', 'consume'].some((key) => Object.hasOwn(payload, key))) {
        return { ok: false, error: '批量出游不接受 area/note/buy/photo/consume，请用「选一处」或「只记收获」。' };
      }
      const venue = selection ? this.#ctx.places().find(({ id }) => id === payload.place) : findVenue(this.#ctx.places(), payload.place);
      if (!venue || venue.id !== (plan.session?.placeId ?? venue.id)
        || payload.tripId !== plan.session?.id
        || (selection && (!plan.session || !payload.stamp))
        || (payload.stamp !== undefined && payload.stamp !== plan.session?.stamp)
        || (plan.current?.kind === 'route' && payload.routeId !== plan.current.id)
        || (payload.routeId !== undefined && plan.current?.kind !== 'route')) {
        return { ok: false, error: '地点或当前行程已变化，请刷新后再试；换地方前请先回家。' };
      }
      if (!plan.places.some((place) => place.id === venue.id && place.state !== 'closed')) {
        return { ok: false, error: '这处此刻没有开放，请换一处或稍后再来。' };
      }
      const result = selection ? await this.#recordSelection(payload, plan, venue, now, collectOnly)
        : await this.goOuting({ place: venue.id, steps: payload.steps, company: payload.company }, { continueSession: Boolean(plan.session) });
      const shouldNotify = typeof payload.notify === 'boolean' ? payload.notify : (this.#ctx.getConfig()?.funPanelNotifyOnGo !== false);
      if (!result.failed && shouldNotify) {
        const progress = selection ? result.text : result.batch
          ? `批量逛了 ${result.batch.completed} 处：${result.batch.visits.map(({ area, event }) => `${area}${event ? `（${event}）` : ''}`).join('、') || '尚未推进'}。停下原因：${result.batch.reason}`
          : '只进门，还没开始逛。';
        const intro = collectOnly ? `主人在「自己去逛」面板为《${venue.name}》单独记录了收获。`
          : `主人在「自己去逛」面板让你${plan.session ? '继续逛' : '去逛'}了《${venue.name}》。`;
        const hint = selection ? '已保存，不要重复操作或自动续逛。' : '可用 fun_wander 继续，或 fun_home 回家，并按回执记账。';
        const photo = result.visit?.photo ?? result.gains?.photo;
        const imageOffer = photo ? `\n${photoHint(venue, plan.session, photo)}` : '';
        const encounter = !collectOnly && this.#ctx.getState().session?.encounter ? this.#encounterHint() : '';
        event = {
          type: 'fun_outing_panel', source: this.#ctx.getId(), senderKey: 'fun-outing', origin: 'internal',
          ts: new Date(this.#ctx.now()).toISOString(),
          text: `${intro}${progress}\n${hint}${imageOffer}${encounter ? `\n${encounter}` : ''}`,
          meta: { placeId: venue.id, placeName: venue.name, tripId: result.tripId ?? plan.session?.id ?? this.#ctx.getState().session?.id ?? null,
            // meta.steps 按既有契约记录请求步数（只记收获为 0，进门/单步为 1，批量为请求步数）；正文显示实际完成步数。
            steps: collectOnly ? 0 : payload.steps ?? 1, continuing: Boolean(plan.session) },
        };
      }
      return { ...result, ok: !result.failed, ...(result.failed ? { error: result.text } : {}),
        continuing: Boolean(plan.session) };
    });
    const notified = event && await this.#ctx.pushPanelEvent(event);
    if (response.visit?.photo || response.gains?.photo) response.photoNotice = !event ? 'off' : notified ? 'sent' : 'failed';
    return response;
  }
}
