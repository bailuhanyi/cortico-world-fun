/** 只在用户导出时加载。校验 v1–v4 语义完整性（字段集合、类型值与数组顺序，忽略对象键顺序）和快照，不写入或升级房档。 */
import { constants } from 'node:fs';
import { lstat, open, readdir } from 'node:fs/promises';
import { join } from 'node:path';

// v4 历史布局只需验证边界、重叠及可达性，无需场景、动画或默认家具。
const pieces = {
  bed:    { w: 7, d: 12 },
  shelf:  { w: 7, d: 3 },
  sofa:   { w: 10, d: 5 },
  table:  { w: 6, d: 4 },
  cart:   { w: 6, d: 4 },
  plant:  { w: 4, d: 4 },
  lamp:   { w: 3, d: 3 },
};
function boxes(layout) {
  return Object.entries(pieces).map(([id, {w,d}]) => {
    const {x,z,turn} = layout[id];
    return {id,x,z,rx:(turn % 2 ? d : w)/2,rz:(turn % 2 ? w : d)/2};
  });
}

function reachable(blocks, from) {
  const valid = (x,z) => Math.abs(x)<=15 && Math.abs(z)<=11 &&
    blocks.every(b => Math.abs(b.x-x)>=b.rx+1 || Math.abs(b.z-z)>=b.rz+1);
  const queue = [valid(from.x,from.z) ? from : {x:0,z:0}];
  const seen = new Set([queue[0].x*32+queue[0].z]);
  for (let i=0;i<queue.length;i++) {
    const prev = queue[i];
    for (const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const x=prev.x+dx, z=prev.z+dz, key=x*32+z;
      if (seen.has(key) || !valid(x,z)) continue;
      seen.add(key);
      queue.push({x,z});
    }
  }
  return queue;
}

function checkLayout(layout) {
  if (!layout || Array.isArray(layout) || typeof layout!=='object' ||
    Object.keys(layout).length!==Object.keys(pieces).length) return '家具清单不完整。';
  for (const id of Object.keys(pieces)) {
    const p=layout[id];
    if (!p || Object.keys(p).length!==3 || ![p.x,p.z,p.turn].every(Number.isInteger) ||
      p.turn<0 || p.turn>3) return '家具位置或朝向无效。';
  }
  const blocks=boxes(layout);
  for (const b of blocks) {
    if (Math.abs(b.x)+b.rx>16 || Math.abs(b.z)+b.rz>12) return '家具要放在地板内。';
    if (Math.abs(b.x)<b.rx+1 && Math.abs(b.z)<b.rz+1) return '请留出房间中央的过道。';
    if (blocks.some(a=>a!==b && Math.abs(a.x-b.x)<a.rx+b.rx && Math.abs(a.z-b.z)<a.rz+b.rz))
      return '家具挤在一起了，换个位置吧。';
  }
  const points=reachable(blocks,{x:0,z:0});
  if (blocks.some(b=>!points.some(p => Math.hypot(Math.max(0, Math.abs(p.x-b.x)-b.rx), Math.max(0, Math.abs(p.z-b.z)-b.rz)) <= 3.6))) return '有家具被挡住了，给鱼留条路吧。';
  return '';
}

const ACTIVITIES = Object.freeze([
  'idle', 'reading', 'watching', 'cards', 'gaming',
  'painting', 'cooking', 'looking_outside', 'sleeping', 'chatting',
]);

const MAX_ROOM_BYTES = 256 * 1024;
const MAX_NOTE = 120;
const MAX_PLAN = 60;
const MAX_HOTSPOTS = 12;
const MAX_HOTSPOT_NOTE = 60;
const MIN_SCALE = 0.1;
const MAX_SCALE = 2;
const SNAPSHOT_ID = /^\d{10,20}$/;
const REF = /^[a-f0-9]{64}\.(?:png|jpg|gif|webp)$/;
const HOTSPOT_ID = /^[a-z0-9-]{1,32}$/;
const SOURCES = new Set(['default', 'panel']);
const KEEPSAKE_SLOTS = Object.freeze(['windowsill', 'desk', 'cabinet']);
const MAX_WISH = 40;
class HomeRoomError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'HomeRoomError';
    this.code = code;
  }
}

const fail = (code, message) => { throw new HomeRoomError(code, message); };
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const round3 = (value) => Math.round(value * 1000) / 1000;

function blankRoom() {
  return {
    version: 2,
    revision: 0,
    room: { activity: 'idle', since: null, source: 'default', note: '', plan: '' },
    art: { background: '', characters: {}, hotspots: [], foreground: '', painting: '' },
    placements: {},
    updatedAt: null,
  };
}

function hotspotShape(item) {
  return {
    id: item.id,
    x: item.x,
    y: item.y,
    label: item.label,
    ...(item.note ? { note: item.note } : {}),
  };
}

function placementShape(item) {
  return { x: item.x, y: item.y, scale: item.scale };
}

function charactersOf(characters) {
  const result = {};
  for (const activity of ACTIVITIES) {
    if (characters[activity]) result[activity] = characters[activity];
  }
  return result;
}

function placementsOf(placements) {
  const result = {};
  for (const activity of ACTIVITIES) {
    if (placements[activity]) result[activity] = placementShape(placements[activity]);
  }
  return result;
}

function cleanKeepsakeSlots(value) {
  if (!isObject(value)) fail('INVALID_ROOM', '纪念品槽位格式不对。');
  const result = {};
  for (const [slot, item] of Object.entries(value)) {
    if (!KEEPSAKE_SLOTS.includes(slot) || !isObject(item)) fail('INVALID_ROOM', '纪念品槽位不认识。');
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    const placeName = typeof item.placeName === 'string' ? item.placeName.trim() : '';
    const day = typeof item.day === 'string' ? item.day.trim() : '';
    if (!name || !placeName || name.length > 40 || placeName.length > 40 || day.length > 10) {
      fail('INVALID_ROOM', '纪念品信息无效。');
    }
    result[slot] = { name, placeName, day };
  }
  return result;
}

/** 房间引用的全部图片 digest（去重、稳定顺序）。导出清单和快照缺图判断共用。 */
function refsOf(state) {
  const refs = [state.art.background, ...Object.values(charactersOf(state.art.characters)),
    state.art.foreground, state.art.painting].filter(Boolean);
  return [...new Set(refs)];
}

function roomOf(state) {
  return {
    activity: state.room.activity,
    since: state.room.since,
    source: state.room.source,
    note: state.room.note,
    // 空 plan 整条省略：老文件（没有这个键）读进来再写回去仍然合法、可比较。
    ...(state.room.plan ? { plan: state.room.plan } : {}),
  };
}

/** v2 的规范形状：导出按固定字段顺序输出；读盘按语义严格校验字段集合、值与数组顺序，忽略 JSON 对象键顺序。 */
function canonicalV2(state) {
  return {
    version: 2,
    revision: state.revision,
    room: roomOf(state),
    art: {
      background: state.art.background,
      characters: charactersOf(state.art.characters),
      hotspots: state.art.hotspots.map(hotspotShape),
      foreground: state.art.foreground,
      painting: state.art.painting,
    },
    placements: placementsOf(state.placements ?? {}),
    updatedAt: state.updatedAt,
  };
}

function canonicalV3(state) {
  return {
    ...canonicalV2(state),
    version: 3,
    keepsakeSlots: cleanKeepsakeSlots(state.keepsakeSlots ?? {}),
    wish: state.wish ?? '',
  };
}

function cleanLayout(value) {
  const problem = checkLayout(value);
  if (problem) fail('INVALID_ROOM', problem);
  return Object.fromEntries(Object.keys(pieces).map(id => {
    const {x, z, turn} = value[id];
    return [id, {x, z, turn}];
  }));
}

// 只有主动保存家具才会生成 v4。查看立体场景不迁移旧档。
function canonicalV4(state) {
  return { ...canonicalV3(state), version: 4, furniture: cleanLayout(state.furniture) };
}

function canonicalRoom(state) {
  if (state.furniture) return canonicalV4(state);
  return state.wish || Object.keys(state.keepsakeSlots ?? {}).length
    ? canonicalV3(state) : canonicalV2(state);
}

/** v1 的规范形状：没有 placements / foreground / painting，读旧文件时按语义结构严格校验（忽略对象键顺序）。 */
function canonicalV1(state) {
  return {
    version: 1,
    revision: state.revision,
    room: roomOf(state),
    art: {
      background: state.art.background,
      characters: charactersOf(state.art.characters),
      hotspots: state.art.hotspots.map(hotspotShape),
    },
    updatedAt: state.updatedAt,
  };
}
function cleanHotspots(value) {
  if (!Array.isArray(value)) fail('INVALID_ROOM', '热点必须是一个列表。');
  if (value.length > MAX_HOTSPOTS) fail('LIMIT', `热点最多 ${MAX_HOTSPOTS} 个。`);
  const seen = new Set();
  return value.map((item) => {
    if (!isObject(item)) fail('INVALID_ROOM', '热点格式不对。');
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!HOTSPOT_ID.test(id) || seen.has(id)) fail('INVALID_ROOM', '热点 ID 只能是小写字母、数字和短横线，且不能重复。');
    seen.add(id);
    const x = Number(item.x);
    const y = Number(item.y);
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
      fail('INVALID_ROOM', '热点的位置必须是 0 到 1 之间的小数。');
    }
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, 24) : '';
    const note = typeof item.note === 'string' ? item.note.trim().slice(0, MAX_HOTSPOT_NOTE) : '';
    if (/[\u0000-\u001f\u007f]/u.test(note)) fail('INVALID_ROOM', '热点那句里不能有控制字符。');
    return { id, x: round3(x), y: round3(y), label, ...(note ? { note } : {}) };
  });
}

/** 位置微调：只接受十个活动键；只存提交上来的（UI 负责只提交改过的）。 */
function cleanPlacements(value) {
  if (!isObject(value)) fail('INVALID_ROOM', '位置微调必须是一份对象。');
  const result = {};
  for (const [activity, placement] of Object.entries(value)) {
    if (!ACTIVITIES.includes(activity)) fail('INVALID_ROOM', '位置微调里有不认识的活动。');
    if (!isObject(placement)) fail('INVALID_ROOM', '位置微调格式不对。');
    const x = Number(placement.x);
    const y = Number(placement.y);
    const scale = Number(placement.scale);
    if (!Number.isFinite(x) || x < 0 || x > 1 || !Number.isFinite(y) || y < 0 || y > 1) {
      fail('INVALID_ROOM', '位置微调的 x/y 必须是 0 到 1 之间的小数。');
    }
    if (!Number.isFinite(scale) || scale < MIN_SCALE || scale > MAX_SCALE) {
      fail('INVALID_ROOM', `位置微调的缩放要在 ${MIN_SCALE} 到 ${MAX_SCALE} 之间。`);
    }
    result[activity] = { x: round3(x), y: round3(y), scale: round3(scale) };
  }
  return result;
}

/** 严格结构等价比较：精确校验基本类型、数组顺序与对象键集合，忽略 JSON 对象键顺序。 */
function sameRoomValue(expected, raw) {
  if (Array.isArray(expected) || Array.isArray(raw)) {
    return Array.isArray(expected) && Array.isArray(raw)
      && expected.length === raw.length
      && expected.every((item, index) => sameRoomValue(item, raw[index]));
  }
  if (isObject(expected) || isObject(raw)) {
    if (!isObject(expected) || !isObject(raw)) return false;
    const keys = Object.keys(expected);
    if (keys.length !== Object.keys(raw).length) return false;
    return keys.every((key) => Object.hasOwn(raw, key) && sameRoomValue(expected[key], raw[key]));
  }
  return typeof expected === typeof raw && expected === raw;
}

function readState(raw) {
  if (!isObject(raw)) fail('DAMAGED_ROOM', '房间档案不是一份 JSON 对象。');
  if (![1,2,3,4].includes(raw.version)) fail('DAMAGED_ROOM', '房间档案版本不认识。');
  if (!isObject(raw.room) || !isObject(raw.art) || !isObject(raw.art.characters)
    || !Array.isArray(raw.art.hotspots)) fail('DAMAGED_ROOM', '房间档案缺少字段。');
  const version = raw.version;
  const state = {
    version: 2,
    revision: raw.revision,
    room: {
      activity: raw.room.activity,
      since: raw.room.since,
      source: raw.room.source,
      note: raw.room.note ?? '',
      plan: raw.room.plan ?? '',
    },
    art: {
      background: raw.art.background ?? '',
      characters: raw.art.characters,
      hotspots: cleanHotspots(raw.art.hotspots),
      foreground: version >= 2 ? raw.art.foreground ?? '' : '',
      painting: version >= 2 ? raw.art.painting ?? '' : '',
    },
    placements: version >= 2 ? cleanPlacements(raw.placements ?? {}) : {},
    keepsakeSlots: version >= 3 ? cleanKeepsakeSlots(raw.keepsakeSlots ?? {}) : {},
    wish: version >= 3 ? raw.wish : '',
    ...(version === 4 ? { furniture: cleanLayout(raw.furniture) } : {}),
    updatedAt: raw.updatedAt ?? null,
  };
  const expected = [null, canonicalV1, canonicalV2, canonicalV3, canonicalV4][version](state);
  if (!sameRoomValue(expected, raw)) fail('DAMAGED_ROOM', '房间档案损坏，已保留原文件。');

  const okActivity = ACTIVITIES.includes(state.room.activity);
  const okSince = state.room.since === null || (Number.isFinite(state.room.since) && state.room.since > 0);
  const okRevision = Number.isSafeInteger(state.revision) && state.revision >= 0;
  const okSource = SOURCES.has(state.room.source);
  const okNote = typeof state.room.note === 'string' && state.room.note === state.room.note.trim()
    && state.room.note.length <= MAX_NOTE && !/[\u0000-\u001f\u007f]/u.test(state.room.note);
  const okPlan = typeof state.room.plan === 'string' && state.room.plan === state.room.plan.trim()
    && state.room.plan.length <= MAX_PLAN && !/[\u0000-\u001f\u007f]/u.test(state.room.plan);
  const okWish = typeof state.wish === 'string' && state.wish === state.wish.trim()
    && state.wish.length <= MAX_WISH && !/[\u0000-\u001f\u007f]/u.test(state.wish);
  const okBackground = state.art.background === '' || REF.test(state.art.background);
  const okForeground = state.art.foreground === '' || REF.test(state.art.foreground);
  const okPainting = state.art.painting === '' || REF.test(state.art.painting);
  const okCharacters = Object.entries(state.art.characters)
    .every(([activity, ref]) => ACTIVITIES.includes(activity) && REF.test(ref));
  const okUpdated = state.updatedAt === null || (Number.isFinite(state.updatedAt) && state.updatedAt > 0);
  if (!okActivity || !okSince || !okRevision || !okSource || !okNote || !okPlan || !okWish
    || !okBackground || !okForeground || !okPainting || !okCharacters || !okUpdated) {
    fail('DAMAGED_ROOM', '房间档案损坏，已保留原文件。');
  }
  return state;
}

async function readBounded(file) {
  let entry;
  try {
    entry = await lstat(file);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
  if (!entry.isFile() || entry.size > MAX_ROOM_BYTES) fail('DAMAGED_ROOM', '房间档案无效或过大。');
  const handle = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const bytes = Buffer.alloc(entry.size);
    let offset = 0;
    while (offset < bytes.length) {
      const part = await handle.read(bytes, offset, bytes.length - offset, offset);
      if (!part.bytesRead) fail('DAMAGED_ROOM', '房间档案在读取时被改动。');
      offset += part.bytesRead;
    }
    return bytes.toString('utf8');
  } finally {
    await handle.close();
  }
}

function snapshotRecord(raw) {
  if (!isObject(raw)) fail('INVALID_ROOM', '快照不是一份 JSON 对象。');
  if (raw.version !== 1) fail('INVALID_ROOM', '快照版本不认识。');
  const at = Number(raw.at);
  if (!Number.isFinite(at) || at <= 0) fail('INVALID_ROOM', '快照时间不对。');
  if (!isObject(raw.room) || !isObject(raw.art) || !isObject(raw.art.characters)
    || !Array.isArray(raw.art.hotspots) || !isObject(raw.placements) || !Array.isArray(raw.keepsakes)) {
    fail('INVALID_ROOM', '快照缺少字段。');
  }
  for (const [activity, ref] of Object.entries(raw.art.characters)) {
    if (!ACTIVITIES.includes(activity) || typeof ref !== 'string' || !REF.test(ref)) fail('INVALID_ROOM', '快照角色图片引用无效。');
  }
  for (const key of ['background', 'foreground', 'painting']) {
    const value = raw.art[key] ?? '';
    if (typeof value !== 'string' || (value !== '' && !REF.test(value))) fail('INVALID_ROOM', '快照图片引用无效。');
  }
  return {
    version: 1,
    at,
    phase: typeof raw.phase === 'string' ? raw.phase : 'day',
    room: {
      activity: ACTIVITIES.includes(raw.room.activity) ? raw.room.activity : 'idle',
      label: typeof raw.room.label === 'string' ? raw.room.label : '',
      note: typeof raw.room.note === 'string' ? raw.room.note : '',
      plan: typeof raw.room.plan === 'string' ? raw.room.plan : '',
    },
    art: {
      background: raw.art.background ?? '',
      characters: { ...raw.art.characters },
      hotspots: cleanHotspots(raw.art.hotspots),
      foreground: raw.art.foreground ?? '',
      painting: raw.art.painting ?? '',
    },
    placements: cleanPlacements(raw.placements),
    ...(raw.furniture === undefined ? {} : { furniture: cleanLayout(raw.furniture) }),
    keepsakes: raw.keepsakes.slice(0, 5).map((item) => ({
      name: typeof item?.name === 'string' ? item.name.slice(0, 40) : '',
      placeName: typeof item?.placeName === 'string' ? item.placeName.slice(0, 40) : '',
      day: typeof item?.day === 'string' ? item.day.slice(0, 10) : '',
      category: typeof item?.category === 'string' ? item.category.slice(0, 12) : 'shelf',
    })),
  };
}


class LegacyRoomReader {
  #dir;
  #file;
  #artDir;
  #snapDir;
  #now;
  constructor({ dataDir, now = () => Date.now() } = {}) {
    this.#dir = join(dataDir, 'fun', 'home');
    this.#file = join(this.#dir, 'room.json');
    this.#artDir = join(this.#dir, 'art');
    this.#snapDir = join(this.#dir, 'snapshots');
    this.#now = now;
  }
  async #load() {
    let text;
    try {
      text = await readBounded(this.#file);
    } catch (error) {
      if (error instanceof HomeRoomError) return { state: blankRoom(), damaged: true, warning: error.message };
      throw error;
    }
    if (text === null) return { state: blankRoom(), absent: true };
    try {
      return { state: readState(JSON.parse(text)), damaged: false, warning: '' };
    } catch {
      return { state: blankRoom(), damaged: true, warning: '房间档案损坏，已保留原文件。' };
    }
  }
  async listSnapshots() {
    let entries;
    try {
      entries = await readdir(this.#snapDir, { withFileTypes: true });
    } catch (error) {
      if (error?.code === 'ENOENT') return { items: [] };
      throw error;
    }
    const items = [];
    let unreadable = 0;
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const id = entry.name.slice(0, -5);
      if (!SNAPSHOT_ID.test(id)) continue;
      let record;
      try {
        record = snapshotRecord(JSON.parse(await readBounded(join(this.#snapDir, entry.name))));
      } catch {
        unreadable++;
        continue;
      }
      items.push({ id, data: record });
    }
    items.sort((a, b) => Number(b.id) - Number(a.id));
    return unreadable ? { items, unreadable } : { items };
  }
  async exportRoom() {
    const { state, damaged, warning, absent } = await this.#load();
    if (damaged) fail('DAMAGED_ROOM', warning || '房间档案损坏，不能导出。');
    const snapshots = await this.listSnapshots();
    if (absent && !snapshots.items.length && !snapshots.unreadable) fail('NO_ROOM', '没有找到旧房间或快照。');
    const warnings = absent ? ['未找到原房间文件，备份仅有快照，主房间使用空白占位。'] : [];
    if (snapshots.unreadable) warnings.push(`有 ${snapshots.unreadable} 张快照无法读取，未包含在备份中。请保留原快照目录。`);
    const artRefs = refsOf(state);
    const allRefs = new Set([...artRefs, ...snapshots.items.flatMap(({ data }) => refsOf(data))]);
    let missing = 0;
    for (const ref of allRefs) {
      try {
        if (!(await lstat(join(this.#artDir, ref))).isFile()) missing++;
      } catch {
        missing++;
      }
    }
    if (missing) warnings.push(`房间或快照有 ${missing} 张图片缺失或无法读取，恢复前请补齐原图。`);
    return {
      format: 1,
      exportedAt: this.#now(),
      ...(warnings.length ? { warning: warnings.join(' ') } : {}),
      room: canonicalRoom(state),
      artRefs,
      snapshots: snapshots.items,
    };
  }
}

export async function exportLegacyRoom(dataDir, now) {
  const reader = new LegacyRoomReader({ dataDir, now });
  return { ok: true, ...await reader.exportRoom() };
}
