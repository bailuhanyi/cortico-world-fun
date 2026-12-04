/**
 * M5「房间与回忆」验收：快照、画架、导出/导入、自动出门开关。
 *
 * 重点守：
 *   · 快照只存 digest，不复制图片字节；图没了列表要能看出来；
 *   · 导入只在空房间、图片逐张校验、失败回滚；
 *   · 「允许她自己出门」只是提示词许可：默认关、没有定时器、出门回执提示写进日程。
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULTS, configGroup } from '../src/config.js';
import { HomeRoom } from '../src/home-room.js';
import { FunWorld } from '../src/world.js';
import { cleanup } from './tmp.mjs';

const TZ = 'Asia/Shanghai';
const NOON = Date.parse('2026-11-22T12:00:00+08:00');
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const PNG_BYTES = Buffer.from(PNG, 'base64');
const dataUrl = () => `data:image/png;base64,${PNG}`;

async function home(t) {
  const dir = await mkdtemp(join(tmpdir(), 'fun-home-circle-'));
  const room = new HomeRoom({ dataDir: dir, now: () => NOON });
  cleanup(t, dir);
  return { dir, room };
}

test('快照：存/列/删；图被清掉后列表明确说「不在了」', async (t) => {
  const { room } = await home(t);
  const withArt = await room.setBackground(dataUrl(), 0);
  const snap = await room.saveSnapshot({
    phase: 'night',
    room: { activity: 'reading', label: '读书', note: '在沙发上翻一本旧书', plan: '' },
    art: { background: withArt.art.background, characters: {}, hotspots: [], foreground: '', painting: '' },
    placements: {}, keepsakes: [{ name: '鲸鱼挂件', placeName: '海洋馆', day: '2026-11-22', category: 'doll' }],
  });
  assert.match(snap.id, /^\d+$/);
  const listed = await room.listSnapshots();
  assert.equal(listed.items.length, 1);
  assert.equal(listed.items[0].missing, 0);
  assert.equal(listed.items[0].label, '读书');
  assert.equal(JSON.stringify(listed.items[0].data).includes('data:image'), false, '快照不含图片字节');
  assert.equal(JSON.stringify(listed.items[0].data).includes(PNG), false);

  // 清掉背景 → 没人引用的图被回收；快照引用还在，列表要标出来。
  await room.clearBackground(withArt.revision);
  const after = await room.listSnapshots();
  assert.equal(after.items[0].missing, 1);

  await room.removeSnapshot(snap.id);
  assert.equal((await room.listSnapshots()).items.length, 0);
  await assert.rejects(room.removeSnapshot('../evil'), (error) => error.code === 'INVALID_ROOM');
});

test('画架：本地图片复制进 art/，读得回；不调生图工作室', async (t) => {
  const { dir, room } = await home(t);
  const source = join(dir, 'pick.png');
  await writeFile(source, PNG_BYTES);
  const next = await room.attachPainting(source, 0);
  assert.match(next.art.painting, /^[a-f0-9]{64}\.png$/);
  const image = await room.readArt('painting');
  assert.equal(image.mime, 'image/png');
  await assert.rejects(room.attachPainting(join(dir, 'missing.png'), next.revision), (error) => error.code === 'INVALID_COVER');
  await room.clearPainting(next.revision);
  assert.equal(await room.readArt('painting'), null);
});

test('导出/导入：只含引用不含字节；只允许空房间；缺图失败且不留下房间文件', async (t) => {
  const { dir: sourceDir, room: source } = await home(t);
  const withArt = await source.setBackground(dataUrl(), 0);
  await source.setActivity('reading', { note: '在沙发上翻一本旧书', revision: withArt.revision });
  await source.saveSnapshot({
    phase: 'night',
    room: { activity: 'reading', label: '读书', note: '在沙发上翻一本旧书', plan: '' },
    art: { background: withArt.art.background, characters: {}, hotspots: [], foreground: '', painting: '' },
    placements: {}, keepsakes: [],
  });
  const exported = await source.exportRoom();
  assert.deepEqual(exported.artRefs, [withArt.art.background]);
  assert.equal(JSON.stringify(exported).includes('data:image'), false);
  assert.equal(JSON.stringify(exported).includes(PNG), false);
  assert.equal(exported.snapshots.length, 1);

  const targetDir = await mkdtemp(join(tmpdir(), 'fun-home-circle-target-'));
  cleanup(t, targetDir);
  const target = new HomeRoom({ dataDir: targetDir, now: () => NOON });
  await mkdir(join(targetDir, 'fun', 'home', 'art'), { recursive: true });
  await writeFile(join(targetDir, 'fun', 'home', 'art', withArt.art.background), PNG_BYTES);
  const imported = await target.importRoom(exported);
  assert.equal(imported.room.activity, 'reading');
  assert.equal(imported.room.note, '在沙发上翻一本旧书');
  assert.equal(imported.art.background, withArt.art.background);
  assert.equal(JSON.parse(await readFile(join(targetDir, 'fun', 'home', 'room.json'), 'utf8')).version, 2);
  assert.equal((await target.listSnapshots()).items.length, 1);

  // 非空房间拒绝导入。
  await assert.rejects(target.importRoom(exported), (error) => error.code === 'INVALID_ROOM');

  // 空房间但缺图：拒绝，且没有写出 room.json。
  const brokenDir = await mkdtemp(join(tmpdir(), 'fun-home-circle-broken-'));
  cleanup(t, brokenDir);
  const broken = new HomeRoom({ dataDir: brokenDir, now: () => NOON });
  await assert.rejects(broken.importRoom(exported), (error) => error.code === 'INVALID_ROOM');
  await assert.rejects(readFile(join(brokenDir, 'fun', 'home', 'room.json')), { code: 'ENOENT' });
  void sourceDir;
});

test('覆盖导入需确认，替换同 ID 快照、移除旧快照并使旧 revision 失效', async (t) => {
  const { room } = await home(t);
  await room.setActivity('reading', { revision: 0 });
  const backup = await room.exportRoom();
  const payload = { room: backup.room.room, art: backup.room.art, placements: {}, keepsakes: [] };
  const first = await room.saveSnapshot(payload);
  const second = await room.saveSnapshot(payload);
  backup.room.room.note = '从备份恢复';
  backup.snapshots = [{ id: first.id, data: { ...(await room.listSnapshots()).items.find(({ id }) => id === first.id).data,
    room: { ...payload.room, note: '替换快照' } } }];
  await assert.rejects(room.importRoom(backup), { code: 'INVALID_ROOM' });
  const imported = await room.importRoom(backup, { replace: true });
  assert.equal(imported.room.note, '从备份恢复');
  assert.equal(imported.revision, 2);
  await assert.rejects(room.setNote('旧窗口', 1), { code: 'STALE_ROOM' });
  const snapshots = (await room.listSnapshots()).items;
  assert.deepEqual(snapshots.map(({ id }) => id), [first.id]);
  assert.equal(snapshots[0].note, '替换快照');
  await assert.rejects(readFile(join(room.snapshotsDir(), `${second.id}.json`)), { code: 'ENOENT' });
});

test('快照全部图片槽与 ID 拒绝路径穿越，覆盖失败保留原档', async (t) => {
  const { room } = await home(t);
  await room.setActivity('reading', { revision: 0 });
  const backup = await room.exportRoom();
  await room.saveSnapshot({ room: backup.room.room, art: backup.room.art, placements: {}, keepsakes: [] });
  const original = await room.exportRoom();
  for (const slot of ['background', 'foreground', 'painting', 'character', 'unknown-character', 'id']) {
    const invalid = structuredClone(original);
    if (slot === 'id') invalid.snapshots[0].id = '../outside';
    else if (slot === 'character') invalid.snapshots[0].data.art.characters.idle = '../../outside.png';
    else if (slot === 'unknown-character') invalid.snapshots[0].data.art.characters.outside = 'a'.repeat(64) + '.png';
    else invalid.snapshots[0].data.art[slot] = '../../outside.png';
    await assert.rejects(room.importRoom(invalid, { replace: true }), { code: 'INVALID_ROOM' });
    assert.deepEqual(await room.exportRoom(), original);
  }
});

test('覆盖提交失败回滚已替换和已删除的快照，不删除原房间', async (t) => {
  const { room } = await home(t);
  await room.setActivity('reading', { revision: 0 });
  const backup = await room.exportRoom();
  const payload = { room: backup.room.room, art: backup.room.art, placements: {}, keepsakes: [] };
  const first = await room.saveSnapshot(payload);
  const second = await room.saveSnapshot(payload);
  const firstFile = join(room.snapshotsDir(), `${first.id}.json`);
  const secondFile = join(room.snapshotsDir(), `${second.id}.json`);
  const beforeFirst = await readFile(firstFile, 'utf8');
  const beforeSecond = await readFile(secondFile, 'utf8');
  backup.snapshots = [{ id: first.id, data: { ...JSON.parse(beforeFirst), phase: 'night' } }];
  const beforeRoom = await readFile(room.roomFile(), 'utf8');
  const rename = fs.rename;
  const replacement = t.mock.method(fs, 'rename', async (source, target) => {
    if (target === room.roomFile()) throw Object.assign(new Error('模拟提交失败'), { code: 'EACCES' });
    return rename(source, target);
  });
  syncBuiltinESMExports();
  try { await assert.rejects(room.importRoom(backup, { replace: true }), { code: 'EACCES' }); }
  finally { replacement.mock.restore(); syncBuiltinESMExports(); }
  assert.equal(await readFile(firstFile, 'utf8'), beforeFirst);
  assert.equal(await readFile(secondFile, 'utf8'), beforeSecond);
  assert.equal(await readFile(room.roomFile(), 'utf8'), beforeRoom);
});

test('自己出门：只剩许可，不再自带时段或叫醒；时间跟着「她自己的时间」', async (t) => {
  assert.equal(DEFAULTS.funHomeAutoGo, false, '默认关');
  assert.equal('funHomeAutoSlots' in DEFAULTS, false, '不再有自己出门的时段');
  const group = configGroup('zh');
  const on = group.schema.properties['worlds.fun.funAutoOuting'];
  assert.equal(on.type, 'boolean');
  assert.match(on.description, /她自己的时间/);
  assert.equal(group.schema.properties['worlds.fun.funHomeAutoSlots'], undefined, '时段已从配置页移除');

  const pushes = [];
  const host = {
    log: { info() {}, warn() {} },
    pushEvent: (event, options) => { pushes.push({ event, options }); },
  };

  const onDir = await mkdtemp(join(tmpdir(), 'fun-home-selfgo-on-'));
  const world = new FunWorld({
    cfg: { ...DEFAULTS, enabled: true, funHomeAutoGo: true }, dataDir: onDir, timezone: TZ, now: () => NOON,
  });
  await world.start(host);
  cleanup(t, onDir, world);

  const block = world.envPromptVars().fun_places_block;
  assert.match(block, /主人允许你自己出门/);
  assert.match(block, /鱼的每一天/, '许可指向「她自己的时间」');
  assert.match(block, /feast_life_now/, '叫醒后先看日程');
  assert.match(block, /feast_life_play/, '回来记一笔');
  assert.match(block, /不会自己把你送出门/);
  assert.doesNotMatch(block, /我会提醒你/, '不再声称自己叫醒');
  assert.equal(typeof world.runAutoInvite, 'undefined', '本 World 不再注册自己的叫醒');
  assert.equal(pushes.length, 0, '启动后不推任何事件');

  const offDir = await mkdtemp(join(tmpdir(), 'fun-home-selfgo-off-'));
  const off = new FunWorld({ cfg: { ...DEFAULTS, enabled: true }, dataDir: offDir, timezone: TZ, now: () => NOON });
  await off.start(host);
  cleanup(t, offDir, off);
  assert.doesNotMatch(off.envPromptVars().fun_places_block, /主人允许你自己出门/, '关着就没有这段许可');
});

test('出门回执提示写进日程；面板不再有撤销自动出门', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'fun-home-selfgo-trip-'));
  const world = new FunWorld({
    cfg: { ...DEFAULTS, enabled: true, funHomeAutoGo: true, funShareAfter: true }, dataDir: dir, timezone: TZ, now: () => NOON,
  });
  await world.start({ log: { info() {}, warn() {} } });
  cleanup(t, dir, world);

  const go = world.tools().find((tool) => tool.name === 'fun_go').handler;
  const entered = await go({ place: '咖啡店' });
  assert.equal(entered.failed, undefined, entered.text);
  assert.match(entered.text, /feast_life_adjust/, '出门回执要提示写进当天日程');
  assert.match(entered.text, /feast_life_play/);

  const state = await world.webUi('zh').invoke('home', 'state', []);
  assert.equal(state.trip.mode, 'out');
  assert.equal(state.trip.auto, false, '不再有自动出门标记');
  const undo = await world.webUi('zh').invoke('home', 'undoAutoGo', [{}]);
  assert.equal(undo.ok, false, 'undoAutoGo 已经移除');
});
