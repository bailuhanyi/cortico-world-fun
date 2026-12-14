import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdir, mkdtemp, readFile, writeFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FunWorld } from '../src/world.js';
import { cleanup } from './tmp.mjs';

const now = Date.parse('2026-12-14T14:00:00+08:00');
const art = 'b'.repeat(64) + '.webp';
const layout = {
  bed: { x: -12, z: -5, turn: 0 }, shelf: { x: -4, z: -10, turn: 0 },
  sofa: { x: 7, z: -9, turn: 0 }, table: { x: 2, z: 4, turn: 0 },
  cart: { x: 12, z: 6, turn: 0 }, plant: { x: -14, z: 10, turn: 0 },
  lamp: { x: 14, z: -9, turn: 0 },
};
function legacy(version) {
  return {
    version, revision: 7,
    room: { activity: 'reading', since: now, source: 'panel', note: '旧备注', plan: '读书' },
    art: { background: '', characters: { reading: art }, hotspots: [],
      ...(version >= 2 ? { foreground: '', painting: '' } : {}) },
    ...(version >= 2 ? { placements: { reading: { x: 0.4, y: 0.7, scale: 1 } } } : {}),
    updatedAt: now,
    ...(version >= 3 ? { keepsakeSlots: { desk: { name: '鲸鱼挂件', placeName: '海洋馆', day: '2026-11-15' } }, wish: '海洋馆' } : {}),
    ...(version === 4 ? { furniture: layout } : {}),
  };
}
async function fixture(t, room, brokenTrip = false) {
  const dataDir = await mkdtemp(join(tmpdir(), 'fun-legacy-'));
  const dir = join(dataDir, 'fun', 'home');
  const file = join(dir, 'room.json');
  const world = new FunWorld({ dataDir, cfg: { enabled: true }, now: () => now, timezone: 'Asia/Shanghai' });
  cleanup(t, dataDir, world);
  if (room) {
    await mkdir(dir, { recursive: true });
    await writeFile(file, typeof room === 'string' ? room : JSON.stringify(room));
  }
  if (brokenTrip) await writeFile(world.stateFile(), '{broken');
  await world.start({ log: { info() {}, warn() {} } });
  const ui = world.webUi();
  return { dir, file, world, ui, backup: () => ui.invoke('journal', 'exportRoom', []),
    call: (name, args = {}) => world.tools().find(x => x.name === name).handler(args) };
}

for (const version of [1, 2, 3, 4]) test('旧房档 v' + version + ' 只读导出原格式，坏行程不阻塞', async t => {
  const data = legacy(version);
  const b = await fixture(t, data, true);
  const result = await b.backup();
  assert.equal(result.ok, true, result.error);
  assert.equal(result.format, 1);
  assert.deepEqual(result.artRefs, [art]);
  assert.deepEqual(result.room, version === 1 ? { ...legacy(2), placements: {} } : data);
  assert.match(result.warning, /图片缺失/);
  assert.equal(await readFile(b.file, 'utf8'), JSON.stringify(data));
  assert.equal(await readFile(b.world.stateFile(), 'utf8'), '{broken');
});

test('快照专用引用、旧布局与坏快照均保留，导出只含可读快照', async t => {
  const data = legacy(4);
  data.art.characters = {};
  const b = await fixture(t, data);
  const dir = join(b.dir, 'snapshots');
  await mkdir(dir);
  const snapshot = { version: 1, at: now, phase: 'day', room: { activity: 'reading', label: '读书', note: '快照', plan: '' },
    art: legacy(4).art, placements: {}, furniture: layout, keepsakes: [] };
  await writeFile(join(dir, now + '.json'), JSON.stringify(snapshot));
  const bad = join(dir, (now + 1) + '.json');
  await writeFile(bad, '{bad');
  const result = await b.backup();
  assert.deepEqual(result.snapshots, [{ id: String(now), data: snapshot }]);
  assert.deepEqual(result.artRefs, []);
  assert.match(result.warning, /快照无法读取/);
  assert.match(result.warning, /图片缺失/);
  assert.equal(await readFile(bad, 'utf8'), '{bad');
});

test('独立安装无房间与居家工具，不创建房档，fun_home 正常收尾', async t => {
  const b = await fixture(t);
  assert.deepEqual(b.ui.panels.map(p => p.id), ['outing', 'story', 'journal']);
  assert.ok(!b.world.tools().some(t => t.name === 'fun_home_room'));
  assert.equal((await b.ui.invoke('home', 'state', [])).ok, false);
  assert.equal((await b.backup()).code, 'NO_ROOM');
  await b.call('fun_go', { place: '海洋馆' });
  assert.match((await b.call('fun_home')).text, /回家/);
  await assert.rejects(readdir(b.dir), { code: 'ENOENT' });
});

for (const raw of ['{bad', JSON.stringify(legacy(4))]) test('旧房档不参与冒险结算或收藏 · ' + (raw === '{bad' ? '损坏' : '匹配心愿'), async t => {
  const b = await fixture(t, raw);
  if (raw === '{bad') assert.equal((await b.backup()).code, 'DAMAGED_ROOM');
  assert.equal((await b.ui.invoke('outing', 'list', [])).wish, undefined);
  const shelf = () => b.ui.invoke('journal', 'list', [{ __panelSource: 'shelf' }]);
  assert.equal((await shelf()).items.length, 0);
  await b.call('fun_go', { place: '海洋馆' });
  await b.call('fun_wander', { area: '水母缸', buy: '鲸鱼挂件' });
  assert.match((await b.call('fun_home')).text, /鲸鱼挂件/);
  assert.equal((await shelf()).items[0].name, '鲸鱼挂件');
  assert.equal((await b.ui.invoke('journal', 'list', [])).trips[0].wishCompleted, false);
  assert.equal(await readFile(b.file, 'utf8'), raw);
});

const art2 = 'c'.repeat(64) + '.png';

function reverseKeys(value) {
  if (Array.isArray(value)) return value.map(reverseKeys);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).reverse().map(([k, v]) => [k, reverseKeys(v)]));
}

test('旧房档 v2 对象键顺序变化（含 updatedAt 置顶与嵌套重排）仍可只读导出', async t => {
  const reorderedV2 = {
    updatedAt: now,
    placements: {
      watching: { scale: 1.2, y: 0.5, x: 0.8 },
      reading: { scale: 1, y: 0.7, x: 0.4 },
    },
    art: {
      painting: '',
      foreground: '',
      hotspots: [
        { note: '看雨', label: '窗边', y: 0.4, x: 0.2, id: 'win' },
        { label: '书桌', y: 0.6, id: 'desk', x: 0.7 },
      ],
      characters: { watching: art2, reading: art },
      background: '',
    },
    room: { note: '旧备注', source: 'panel', since: now, activity: 'reading' },
    revision: 7,
    version: 2,
  };
  const expected = {
    version: 2,
    revision: 7,
    room: { activity: 'reading', since: now, source: 'panel', note: '旧备注' },
    art: {
      background: '',
      characters: { reading: art, watching: art2 },
      hotspots: [
        { id: 'win', x: 0.2, y: 0.4, label: '窗边', note: '看雨' },
        { id: 'desk', x: 0.7, y: 0.6, label: '书桌' },
      ],
      foreground: '',
      painting: '',
    },
    placements: {
      reading: { x: 0.4, y: 0.7, scale: 1 },
      watching: { x: 0.8, y: 0.5, scale: 1.2 },
    },
    updatedAt: now,
  };
  const rawText = JSON.stringify(reorderedV2);
  assert.equal(Object.keys(JSON.parse(rawText))[0], 'updatedAt');
  assert.notEqual(rawText, JSON.stringify(expected));

  const b = await fixture(t, rawText);
  const result = await b.backup();
  assert.equal(result.ok, true, result.error);
  assert.equal(result.format, 1);
  assert.deepEqual(result.room, expected);
  assert.equal(JSON.stringify(result.room), JSON.stringify(expected));
  assert.deepEqual(result.artRefs, [art, art2]);
  assert.equal(await readFile(b.file, 'utf8'), rawText);
});

for (const version of [1, 2, 3, 4]) test('旧房档 v' + version + ' 全层级重排键顺序仍保留规范导出与原字节', async t => {
  const canonical = legacy(version);
  canonical.art.characters = { reading: art, watching: art2 };
  canonical.art.hotspots = [{ id: 'win', x: 0.25, y: 0.75, label: '窗边', note: '微风' }];
  if (version >= 2) {
    canonical.placements = {
      reading: { x: 0.4, y: 0.7, scale: 1 },
      watching: { x: 0.6, y: 0.5, scale: 1.1 },
    };
  }
  const reordered = reverseKeys(canonical);
  const rawText = JSON.stringify(reordered);
  const expected = version === 1
    ? {
        ...legacy(2),
        art: { ...legacy(2).art, characters: canonical.art.characters, hotspots: canonical.art.hotspots },
        placements: {},
      }
    : canonical;
  assert.notEqual(rawText, JSON.stringify(expected));

  const b = await fixture(t, rawText);
  const result = await b.backup();
  assert.equal(result.ok, true, result.error);
  assert.equal(result.format, 1);
  assert.deepEqual(result.room, expected);
  assert.equal(JSON.stringify(result.room), JSON.stringify(expected));
  assert.deepEqual(result.artRefs, [art, art2]);
  assert.equal(await readFile(b.file, 'utf8'), rawText);
});

const strictCases = [
  ['重排后根层多出未知键', () => ({ ...reverseKeys(legacy(2)), extra: 1 })],
  ['重排后 room 多出未知键', () => {
    const r = reverseKeys(legacy(2));
    r.room.extra = true;
    return r;
  }],
  ['重排后 hotspot 多出未知键', () => {
    const r = reverseKeys(legacy(2));
    r.art.hotspots = [{ label: '窗', y: 0.5, x: 0.5, id: 'win', extra: 1 }];
    return r;
  }],
  ['重排后 placement 多出未知键', () => {
    const r = reverseKeys(legacy(2));
    r.placements.reading.extra = 1;
    return r;
  }],
  ['重排后 characters 多出未知活动键', () => {
    const r = reverseKeys(legacy(2));
    r.art.characters.unknown = art;
    return r;
  }],
  ['重排后 keepsakeSlot 多出未知键', () => {
    const r = reverseKeys(legacy(3));
    r.keepsakeSlots.desk.extra = 1;
    return r;
  }],
  ['重排后 furniture 家具多出未知键', () => {
    const r = reverseKeys(legacy(4));
    r.furniture.bed.extra = 1;
    return r;
  }],
  ['重排后含 __proto__ 未知自有键', () => '{"__proto__":1,' + JSON.stringify(reverseKeys(legacy(2))).slice(1)],
  ['重排后缺少必填键 placements', () => {
    const r = reverseKeys(legacy(2));
    delete r.placements;
    return r;
  }],
  ['重排后缺少必填键 revision', () => {
    const r = reverseKeys(legacy(2));
    delete r.revision;
    return r;
  }],
  ['重排后保留空 plan 字符串', () => {
    const r = reverseKeys(legacy(2));
    r.room.plan = '';
    return r;
  }],
  ['重排后 hotspot 坐标未舍入', () => {
    const r = reverseKeys(legacy(2));
    r.art.hotspots = [{ label: '窗', y: 0.5, x: 0.12345, id: 'win' }];
    return r;
  }],
  ['重排后 placement 坐标未舍入', () => {
    const r = reverseKeys(legacy(2));
    r.placements.reading.x = 0.12345;
    return r;
  }],
  ['重排后 room.note 含首尾空白', () => {
    const r = reverseKeys(legacy(2));
    r.room.note = ' hi ';
    return r;
  }],
  ['重排后 hotspot.note 含首尾空白', () => {
    const r = reverseKeys(legacy(2));
    r.art.hotspots = [{ note: ' hi ', label: '窗', y: 0.5, x: 0.5, id: 'win' }];
    return r;
  }],
  ['重排后 keepsake name 含首尾空白', () => {
    const r = reverseKeys(legacy(3));
    r.keepsakeSlots.desk.name = ' 鲸鱼挂件 ';
    return r;
  }],
  ['重排后数字字段变成字符串 scale', () => {
    const r = reverseKeys(legacy(2));
    r.placements.reading.scale = '1';
    return r;
  }],
  ['重排后数字字段变成字符串 revision', () => {
    const r = reverseKeys(legacy(2));
    r.revision = '7';
    return r;
  }],
  ['未知版本 5', () => ({ ...reverseKeys(legacy(4)), version: 5 })],
  ['畸形结构 hotspots 不是数组', () => {
    const r = reverseKeys(legacy(2));
    r.art.hotspots = { 0: { id: 'win', x: 0.5, y: 0.5, label: '窗' } };
    return r;
  }],
  ['畸形结构 placements 是数组', () => {
    const r = reverseKeys(legacy(2));
    r.placements = [];
    return r;
  }],
  ['畸形结构顶层是数组', () => [reverseKeys(legacy(2))]],
];

for (const [label, build] of strictCases) test('严格完整性校验仍拒绝损坏旧房档 · ' + label, async t => {
  const built = build();
  const rawText = typeof built === 'string' ? built : JSON.stringify(built);
  const b = await fixture(t, rawText);
  const result = await b.backup();
  assert.equal(result.ok, false);
  assert.equal(result.code, 'DAMAGED_ROOM');
  assert.equal(await readFile(b.file, 'utf8'), rawText);
});
