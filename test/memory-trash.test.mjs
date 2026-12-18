import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FunWorld } from '../src/world.js';
import { cleanup } from './tmp.mjs';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

const AT = '2026-11-22T14:00:00+08:00';

async function boot(t, opts = {}) {
  const dir = opts.dir ?? await mkdtemp(join(process.env.TEMP || process.cwd(), 'fun-trash-'));
  if (!opts.dir) cleanup(t, dir);
  let now = opts.now ?? Date.parse(AT);
  const world = new FunWorld({ dataDir: dir, cfg: { enabled: true }, timezone: 'Asia/Shanghai', now: () => now, random: () => 0 });
  await world.start({ log: { info() {}, warn() {} } });
  const invoke = (panel, method, args = []) => world.webUi().invoke(panel, method, args);
  const rpc = (method, payload = {}) => invoke('story', method, [payload]);
  const tool = (name, args = {}) => world.tools().find((item) => item.name === name).handler(args);
  return { dir, world, invoke, rpc, tool, setNow: (value) => { now = value; }, advance: (ms) => { now += ms; } };
}

/** 玩一趟最短的故事并回家，留下一条回忆。 */
async function playOne(b) {
  const saved = await b.invoke('places', 'save', [{ name: '自己的书屋', areas: ['窗边', '门口'], hours: { open: '00:00', close: '23:59' }, randomEvents: [] }]);
  assert.equal(saved.ok, true, saved.error);
  const venue = (await b.invoke('places', 'list')).places.find((place) => place.name === '自己的书屋');
  const pack = {
    version: 1, id: 'window-page', title: '窗边的一页', placeId: venue.id, start: 'start', nodes: [
      { id: 'start', area: '窗边', event: '窗边有一页翻开的书', prompt: '停一会儿还是去门口？', choices: [
        { id: 'stay', label: '停一会儿', result: '决定在窗边停一会儿', next: 'end-a' },
        { id: 'walk', label: '去门口', result: '决定去门口看看', next: 'end-b' }] },
      { id: 'end-a', area: '窗边', event: '又看了一会儿窗边的书页' },
      { id: 'end-b', area: '门口', event: '从窗边走到门口，回头看了一眼书屋' },
    ],
  };
  const imported = await b.invoke('stories', 'import', [{ json: JSON.stringify(pack) }]);
  assert.equal(imported.ok, true, imported.error);
  const status = await b.rpc('status');
  const card = status.catalog.find((row) => row.id === 'window-page');
  let s = await b.rpc('start', { startStamp: status.startStamp, packId: card.id, revision: card.revision });
  assert.equal(s.ok, true, s.error);
  s = await b.rpc('move', { tripId: s.trip.id, stamp: s.trip.stamp });
  s = await b.rpc('choose', { tripId: s.trip.id, stamp: s.trip.stamp, choiceId: s.trip.pending.id, optionId: 'walk' });
  s = await b.rpc('close', { tripId: s.trip.id, stamp: s.trip.stamp });
  assert.equal(s.ok, true, s.error);
  return s;
}

test('删除回忆先进回收站，能恢复，也能彻底删除', async (t) => {
  const b = await boot(t);
  let status = await playOne(b);
  assert.equal(status.memories.length, 1);
  assert.equal(status.trash.length, 0);
  const memory = status.memories[0];

  status = await b.rpc('deleteMemory', { memoryId: memory.id });
  assert.equal(status.ok, true);
  assert.equal(status.memories.length, 0);
  assert.equal(status.trash.length, 1);
  assert.equal(status.trash[0].tripId, memory.id);
  assert.match(status.trash[0].title, /窗边的一页/);
  const onDisk = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(onDisk.trash.length, 1);
  assert.equal(onDisk.trips.length, 0);

  status = await b.rpc('restoreMemory', { trashId: status.trash[0].id });
  assert.equal(status.ok, true);
  assert.equal(status.memories.length, 1);
  assert.equal(status.trash.length, 0);

  status = await b.rpc('deleteMemory', { memoryId: memory.id });
  const trashId = status.trash[0].id;
  status = await b.rpc('purgeMemory', { trashId });
  assert.equal(status.trash.length, 0);
  assert.equal(status.memories.length, 0);
});

test('回收站：重复删除、清空和过期条目的处理', async (t) => {
  const b = await boot(t);
  let status = await playOne(b);
  const memory = status.memories[0];
  status = await b.rpc('deleteMemory', { memoryId: memory.id });
  const again = await b.rpc('deleteMemory', { memoryId: memory.id });
  assert.equal(again.ok, false);
  assert.match(again.error, /回收站/);
  const missing = await b.rpc('purgeMemory', { trashId: 'trash-nope' });
  assert.equal(missing.ok, false);
  status = await b.rpc('emptyTrash');
  assert.equal(status.ok, true);
  assert.equal(status.trash.length, 0);
  assert.equal(status.memories.length, 0);
  const empty = await b.rpc('restoreMemory', { trashId: 'trash-nope' });
  assert.equal(empty.ok, false);
});

test('回收站条目重启后仍在，恢复回纪念册', async (t) => {
  const b = await boot(t);
  let status = await playOne(b);
  const memory = status.memories[0];
  status = await b.rpc('deleteMemory', { memoryId: memory.id });
  const trashId = status.trash[0].id;
  const again = new FunWorld({ dataDir: b.world.dataDir, cfg: { enabled: true }, timezone: 'Asia/Shanghai', now: () => Date.parse(AT), random: () => 0 });
  await again.start({ log: { info() {}, warn() {} } });
  const restarted = await again.webUi().invoke('story', 'status');
  assert.equal(restarted.trash.length, 1);
  const restored = await again.webUi().invoke('story', 'restoreMemory', [{ trashId }]);
  assert.equal(restored.ok, true);
  assert.equal(restored.memories.length, 1);
  assert.equal(restored.memories[0].id, memory.id);
  assert.equal(restored.trash.length, 0);
});

async function completeTrips(b, count) {
  const ids = [];
  for (let i = 0; i < count; i += 1) {
    b.advance(60 * 1000);
    await b.tool('fun_go', { place: '公园' });
    b.advance(30 * 1000);
    await b.tool('fun_home', { note: `普通行程-${i + 1}` });
    const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    ids.push(saved.trips[0].id);
  }
  return ids;
}

test('01：近期 39 趟可恢复未珍藏回忆；满 40 趟时拒绝恢复并保留回收站条目，不自动珍藏也不挤掉其他行程', async (t) => {
  // 对照：39 趟时正常恢复
  {
    const b = await boot(t);
    let status = await playOne(b);
    const storyId = status.memories[0].id;
    status = await b.rpc('deleteMemory', { memoryId: storyId });
    const trashId = status.trash[0].id;
    const recentIds = await completeTrips(b, 39);
    const restored = await b.rpc('restoreMemory', { trashId });
    assert.equal(restored.ok, true, restored.error);
    assert.equal(restored.trash.length, 0);
    const disk = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(disk.trips.length, 40);
    assert.equal(disk.keepsakeTrips.length, 0);
    assert.deepEqual(new Set(disk.trips.map((item) => item.id)), new Set([storyId, ...recentIds]));
    await b.world.stop();
    const restarted = await boot(t, { dir: b.dir });
    const book = await restarted.invoke('book', 'list');
    assert.ok(book.trips.some((item) => item.id === storyId));
    await restarted.world.stop();
  }

  // 40 趟满载（回收站条目较旧，恢复会丢失唯一副本）
  {
    const b = await boot(t);
    let status = await playOne(b);
    const storyId = status.memories[0].id;
    status = await b.rpc('deleteMemory', { memoryId: storyId });
    const trashId = status.trash[0].id;
    const recentIds = await completeTrips(b, 40);
    const beforeBytes = await readFile(b.world.stateFile(), 'utf8');

    const blocked = await b.rpc('restoreMemory', { trashId });
    assert.equal(blocked.ok, false);
    assert.match(blocked.error, /40|已满|容量/);
    assert.equal(await readFile(b.world.stateFile(), 'utf8'), beforeBytes);
    const afterBlocked = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(afterBlocked.trash.length, 1);
    assert.equal(afterBlocked.trash[0].id, trashId);
    assert.equal(afterBlocked.keepsakeTrips.length, 0, '不得自动替用户珍藏');
    assert.deepEqual(afterBlocked.trips.map((item) => item.id), [...recentIds].reverse());

    // 腾出 1 个近期名额后重试恢复成功，重启仍在
    const deletedOne = await b.rpc('deleteMemory', { memoryId: recentIds[0] });
    assert.equal(deletedOne.ok, true, deletedOne.error);
    const retried = await b.rpc('restoreMemory', { trashId });
    assert.equal(retried.ok, true, retried.error);
    const afterRetry = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(afterRetry.trips.length, 40);
    assert.ok(afterRetry.trips.some((item) => item.id === storyId));
    assert.equal(afterRetry.keepsakeTrips.length, 0);
    await b.world.stop();

    const restarted = await boot(t, { dir: b.dir });
    assert.ok((await restarted.invoke('book', 'list')).trips.some((item) => item.id === storyId));
    await restarted.world.stop();
  }

  // 40 趟满载且回收站条目比最旧近期更新（恢复会静默挤掉另一篇未珍藏行程）
  {
    const b = await boot(t);
    const olderIds = await completeTrips(b, 40);
    b.advance(60 * 1000);
    let status = await playOne(b);
    const newerStoryId = status.memories[0].id;
    status = await b.rpc('deleteMemory', { memoryId: newerStoryId });
    const trashId = status.trash[0].id;
    const extraId = (await completeTrips(b, 1))[0];
    // 此时近期满 40 趟（olderIds[1..39] + extraId），newerStoryId 的时间晚于 olderIds[1]
    const expectedIds = JSON.parse(await readFile(b.world.stateFile(), 'utf8')).trips.map((item) => item.id);
    assert.equal(expectedIds.length, 40);
    assert.ok(expectedIds.includes(extraId));
    const blocked = await b.rpc('restoreMemory', { trashId });
    assert.equal(blocked.ok, false);
    assert.match(blocked.error, /40|已满|容量/);
    const after = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.deepEqual(after.trips.map((item) => item.id), expectedIds, '不能静默挤掉任何近期行程');
    assert.ok(after.trash.some((entry) => entry.id === trashId));
    await b.world.stop();
  }
});

test('02：珍藏故事删除后恢复保留双归属、仅归档、旧格式与近期满载，取消珍藏不悄悄丢唯一副本', async (t) => {
  // 1) 两处都有：完成 -> 珍藏 -> 删除 -> 恢复 -> 取消珍藏，仍在近期且重启可查
  {
    const b = await boot(t);
    let status = await playOne(b);
    const storyId = status.memories[0].id;
    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
    status = await b.rpc('deleteMemory', { memoryId: storyId });
    assert.equal(status.ok, true);
    const trashId = status.trash[0].id;
    const diskDeleted = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(diskDeleted.trash[0].from, 'keepsakeTrips');
    assert.deepEqual(diskDeleted.trash[0].sources, ['trips', 'keepsakeTrips']);

    status = await b.rpc('restoreMemory', { trashId });
    assert.equal(status.ok, true, status.error);
    const bookAfterRestore = await b.invoke('book', 'list');
    assert.equal(bookAfterRestore.trips.length, 1);
    assert.equal(bookAfterRestore.trips[0].id, storyId);
    assert.equal(bookAfterRestore.trips[0].kept, true);
    assert.equal(bookAfterRestore.trips[0].archived, false, '应恢复回近期与珍藏两处');

    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: false }])).ok, true);
    const bookAfterUnkeep = await b.invoke('book', 'list');
    assert.equal(bookAfterUnkeep.trips.length, 1);
    assert.equal(bookAfterUnkeep.trips[0].id, storyId);
    assert.equal(bookAfterUnkeep.trips[0].kept, false);
    assert.equal(bookAfterUnkeep.trips[0].archived, false);
    await b.world.stop();

    const restarted = await boot(t, { dir: b.dir });
    const afterRestart = await restarted.invoke('book', 'list');
    assert.equal(afterRestart.trips.length, 1);
    assert.equal(afterRestart.trips[0].id, storyId);
    await restarted.world.stop();
  }

  // 2) 两处都有，但恢复时近期已满 40 趟：恢复到珍藏，不挤掉任何近期行程
  {
    const b = await boot(t);
    let status = await playOne(b);
    const storyId = status.memories[0].id;
    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
    status = await b.rpc('deleteMemory', { memoryId: storyId });
    const trashId = status.trash[0].id;
    const recentIds = await completeTrips(b, 40);
    status = await b.rpc('restoreMemory', { trashId });
    assert.equal(status.ok, true, status.error);
    const disk = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.deepEqual(disk.trips.map((item) => item.id), [...recentIds].reverse());
    assert.deepEqual(disk.keepsakeTrips.map((item) => item.id), [storyId]);
    assert.equal(disk.trash.length, 0);

    // 取消珍藏时近期已满 40 趟：不得悄悄删掉唯一副本，转入回收站并重启可查
    const unkept = await b.tool('fun_journal', { view: 'keepsake', id: storyId, keep: false });
    assert.equal(unkept.failed, undefined);
    assert.match(unkept.text, /回收站/);
    const diskAfterUnkeep = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(diskAfterUnkeep.keepsakeTrips.length, 0);
    assert.equal(diskAfterUnkeep.trash.some((entry) => entry.trip.id === storyId), true);
    await b.world.stop();

    const restarted = await boot(t, { dir: b.dir });
    const statusAfterRestart = await restarted.rpc('status');
    assert.equal(statusAfterRestart.trash.some((entry) => entry.tripId === storyId), true);
    await restarted.world.stop();
  }

  // 3) 仅归档（珍藏且已滚出近期 40 趟）：删除记录 sources=['keepsakeTrips']；近期腾空后恢复仍仅归档；取消珍藏因近期有空位转回近期不丢失
  {
    const b = await boot(t);
    let status = await playOne(b);
    const storyId = status.memories[0].id;
    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
    const recentIds = await completeTrips(b, 40);
    status = await b.rpc('deleteMemory', { memoryId: storyId });
    const trashId = status.trash[0].id;
    const diskDel = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.deepEqual(diskDel.trash[0].sources, ['keepsakeTrips']);

    // 删掉 1 条近期腾出空间，再恢复仅归档记录：忠实恢复到 keepsakeTrips
    await b.rpc('deleteMemory', { memoryId: recentIds[0] });
    status = await b.rpc('restoreMemory', { trashId });
    assert.equal(status.ok, true, status.error);
    let disk = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(disk.trips.some((item) => item.id === storyId), false);
    assert.equal(disk.keepsakeTrips.some((item) => item.id === storyId), true);

    // 此时取消珍藏：近期仅 39 趟，应保底移回近期而非删掉唯一副本
    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: false }])).ok, true);
    disk = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(disk.keepsakeTrips.length, 0);
    assert.equal(disk.trips.some((item) => item.id === storyId && item.favorite === false), true);
    await b.world.stop();
  }

  // 4) 旧回收站记录缺少 sources 字段（仅有 from:'keepsakeTrips'）：保守恢复，取消珍藏后仍在且重启可查
  {
    const b = await boot(t);
    let status = await playOne(b);
    const storyId = status.memories[0].id;
    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
    status = await b.rpc('deleteMemory', { memoryId: storyId });
    const trashId = status.trash[0].id;
    await b.world.stop();

    // 模拟旧格式回收站记录（删除 sources 字段）
    const statePath = b.world.stateFile();
    const raw = JSON.parse(await readFile(statePath, 'utf8'));
    delete raw.trash[0].sources;
    await writeFile(statePath, JSON.stringify(raw, null, 2), 'utf8');

    const b2 = await boot(t, { dir: b.dir });
    const restored = await b2.rpc('restoreMemory', { trashId });
    assert.equal(restored.ok, true, restored.error);
    assert.equal((await b2.invoke('journal', 'favorite', [{ id: storyId, keep: false }])).ok, true);
    const book = await b2.invoke('book', 'list');
    assert.ok(book.trips.some((item) => item.id === storyId));
    await b2.world.stop();

    const b3 = await boot(t, { dir: b.dir });
    assert.ok((await b3.invoke('book', 'list')).trips.some((item) => item.id === storyId));
    await b3.world.stop();
  }
});

test('C：回收站 29→30 允许移入；满 30 条时拒绝删除且不挤掉最早条目，腾空一条后可重试并重启一致', async (t) => {
  const b = await boot(t);
  let status = await playOne(b);
  const storyId = status.memories[0].id;
  assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
  // 再补 1 趟普通行程用于测 29 -> 30
  const [extraTripId] = await completeTrips(b, 1);
  await b.world.stop();

  const statePath = b.world.stateFile();
  const seeded = JSON.parse(await readFile(statePath, 'utf8'));
  const baseTrip = structuredClone(seeded.trips.find((trip) => trip.id === extraTripId));
  seeded.trash = Array.from({ length: 29 }, (_, idx) => {
    const id = `trash-seed-trip-${String(idx).padStart(2, '0')}`;
    const at = Date.parse('2026-12-01T10:00:00+08:00') + idx * 60_000;
    return {
      id: `trash-${id}-${at}`,
      from: 'trips',
      sources: ['trips'],
      deletedAt: at,
      trip: { ...structuredClone(baseTrip), id, enteredAt: at - 30_000, leftAt: at, lastAt: at },
    };
  });
  const earliestTripId = seeded.trash[0].trip.id;
  const secondTrashId = seeded.trash[1].id;
  await writeFile(statePath, JSON.stringify(seeded, null, 2), 'utf8');

  const b2 = await boot(t, { dir: b.dir });
  // 29 -> 30 成功
  const to30 = await b2.rpc('deleteMemory', { memoryId: extraTripId });
  assert.equal(to30.ok, true, to30.error);
  assert.equal(to30.trash.length, 30);
  assert.equal(to30.trash[0].tripId, earliestTripId);

  const bytesAt30 = await readFile(statePath);
  // 30 -> 拒绝删除可见故事，不删近期/珍藏副本，不挤掉最早条目，磁盘字节不变
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const blocked = await b2.rpc('deleteMemory', { memoryId: storyId });
    assert.equal(blocked.ok, false, `第 ${attempt + 1} 次满载删除应拒绝`);
    assert.match(blocked.error, /回收站.*30|已满/);
    assert.deepEqual(await readFile(statePath), bytesAt30, '满载拒删时磁盘字节不得变化');
  }
  const stAfterBlock = await b2.rpc('status');
  assert.equal(stAfterBlock.trash.length, 30);
  assert.equal(stAfterBlock.trash.some((e) => e.tripId === earliestTripId), true, '最早一条不得被挤掉');
  assert.equal(stAfterBlock.memories.some((m) => m.id === storyId), true, '可见故事应仍保留在回忆里');
  const diskAtBlock = JSON.parse(await readFile(statePath, 'utf8'));
  assert.equal(diskAtBlock.trips.some((x) => x.id === storyId), true);
  assert.equal(diskAtBlock.keepsakeTrips.some((x) => x.id === storyId), true);

  // 彻底删除 1 条（30 -> 29），再重试删除可见故事（29 -> 30）应成功
  const purged = await b2.rpc('purgeMemory', { trashId: secondTrashId });
  assert.equal(purged.ok, true, purged.error);
  assert.equal(purged.trash.length, 29);

  const retried = await b2.rpc('deleteMemory', { memoryId: storyId });
  assert.equal(retried.ok, true, retried.error);
  assert.equal(retried.trash.length, 30);
  assert.equal(retried.trash.some((e) => e.tripId === earliestTripId), true, '最早条目仍存在');
  assert.equal(retried.trash.some((e) => e.tripId === storyId), true, '新删除的故事已进入回收站');
  assert.equal(retried.memories.some((m) => m.id === storyId), false);
  await b2.world.stop();

  // 重启核对所有 ID 与持久化状态
  const b3 = await boot(t, { dir: b.dir });
  const afterRestart = await b3.rpc('status');
  assert.equal(afterRestart.trash.length, 30);
  assert.equal(afterRestart.trash.some((e) => e.tripId === earliestTripId), true);
  assert.equal(afterRestart.trash.some((e) => e.tripId === storyId), true);
  assert.equal(afterRestart.trash.some((e) => e.tripId === extraTripId), true);
  await b3.world.stop();
});

test('F：跨版本（v0.9.6 / v0.10.0 / v0.11.0）读写保留行程正文，明确覆盖仅近期/仅珍藏/双归属/近期满载四类恢复降级行为', async (t) => {
  const dropSourcesOnDisk = async (file) => {
    const raw = JSON.parse(await readFile(file, 'utf8'));
    for (const entry of raw.trash ?? []) delete entry.sources;
    await writeFile(file, JSON.stringify(raw, null, 2), 'utf8');
  };

  // 1) 仅近期（sources:['trips'] -> 旧版丢弃 sources 仅留 from:'trips'）：恢复回近期，不自动珍藏；近期满 40 拒恢复
  {
    const b = await boot(t);
    const status = await playOne(b);
    const storyId = status.memories[0].id;
    const origNote = status.memories[0].title;
    const del = await b.rpc('deleteMemory', { memoryId: storyId });
    const trashId = del.trash[0].id;
    const diskDel = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.deepEqual(diskDel.trash[0].sources, ['trips']);
    await b.world.stop();

    await dropSourcesOnDisk(b.world.stateFile());
    const b2 = await boot(t, { dir: b.dir });
    const res = await b2.rpc('restoreMemory', { trashId });
    assert.equal(res.ok, true, res.error);
    const disk = JSON.parse(await readFile(b2.world.stateFile(), 'utf8'));
    assert.equal(disk.trips.some((x) => x.id === storyId && x.storyRun?.title === origNote), true);
    assert.equal(disk.keepsakeTrips.some((x) => x.id === storyId), false);
    await b2.world.stop();
  }

  // 2) 仅珍藏（sources:['keepsakeTrips'] -> 旧版保存后退化为仅 from:'keepsakeTrips'）：近期有空位时保守恢复为 1 近期 + 1 珍藏，行程正文完好
  {
    const b = await boot(t);
    const status = await playOne(b);
    const storyId = status.memories[0].id;
    const origTitle = status.memories[0].title;
    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
    await b.world.stop();
    // 构造“仅在珍藏、近期为空”的初始状态
    const raw0 = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    raw0.trips = [];
    await writeFile(b.world.stateFile(), JSON.stringify(raw0, null, 2), 'utf8');

    const b1 = await boot(t, { dir: b.dir });
    const del = await b1.rpc('deleteMemory', { memoryId: storyId });
    const trashId = del.trash[0].id;
    const diskDel = JSON.parse(await readFile(b1.world.stateFile(), 'utf8'));
    assert.deepEqual(diskDel.trash[0].sources, ['keepsakeTrips']);
    assert.equal(diskDel.trash[0].from, 'keepsakeTrips');
    await b1.world.stop();

    await dropSourcesOnDisk(b.world.stateFile());
    const b2 = await boot(t, { dir: b.dir });
    const res = await b2.rpc('restoreMemory', { trashId });
    assert.equal(res.ok, true, res.error);
    const disk = JSON.parse(await readFile(b2.world.stateFile(), 'utf8'));
    assert.equal(disk.keepsakeTrips.some((x) => x.id === storyId && x.storyRun?.title === origTitle), true, '珍藏保留且正文完好');
    assert.equal(disk.trips.some((x) => x.id === storyId && x.storyRun?.title === origTitle), true, '缺少 sources 时保守同步放回近期');
    assert.equal(disk.trips.length, 1);
    assert.equal(disk.keepsakeTrips.length, 1);
    await b2.world.stop();
  }

  // 3) 双归属（sources:['trips','keepsakeTrips'] -> 旧版保存后退化为仅 from:'keepsakeTrips'）：保守恢复同时保留近期与珍藏
  {
    const b = await boot(t);
    const status = await playOne(b);
    const storyId = status.memories[0].id;
    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
    const del = await b.rpc('deleteMemory', { memoryId: storyId });
    const trashId = del.trash[0].id;
    assert.deepEqual(JSON.parse(await readFile(b.world.stateFile(), 'utf8')).trash[0].sources, ['trips', 'keepsakeTrips']);
    await b.world.stop();

    await dropSourcesOnDisk(b.world.stateFile());
    const b2 = await boot(t, { dir: b.dir });
    const res = await b2.rpc('restoreMemory', { trashId });
    assert.equal(res.ok, true, res.error);
    const disk = JSON.parse(await readFile(b2.world.stateFile(), 'utf8'));
    assert.equal(disk.trips.some((x) => x.id === storyId), true);
    assert.equal(disk.keepsakeTrips.some((x) => x.id === storyId), true);
    await b2.world.stop();
  }

  // 4) 近期满载 40 趟 + 缺少 sources 的 from:'keepsakeTrips'：仅恢复到珍藏，不挤掉任何一条近期行程
  {
    const b = await boot(t);
    const status = await playOne(b);
    const storyId = status.memories[0].id;
    assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
    const recentIds = await completeTrips(b, 40);
    const del = await b.rpc('deleteMemory', { memoryId: storyId });
    const trashId = del.trash[0].id;
    await b.world.stop();

    await dropSourcesOnDisk(b.world.stateFile());
    const b2 = await boot(t, { dir: b.dir });
    const res = await b2.rpc('restoreMemory', { trashId });
    assert.equal(res.ok, true, res.error);
    const disk = JSON.parse(await readFile(b2.world.stateFile(), 'utf8'));
    assert.equal(disk.trips.length, 40);
    for (const id of recentIds) assert.equal(disk.trips.some((x) => x.id === id), true, `近期行程 ${id} 不得被挤掉`);
    assert.equal(disk.keepsakeTrips.some((x) => x.id === storyId), true);
    await b2.world.stop();
  }

  // 5) 若仓库含本地标签 v0.9.6 / v0.10.0 / v0.11.0，实际启动三代旧版 World 验证读入→落盘丢 sources→回当前版保守恢复
  const tags = ['v0.9.6', 'v0.10.0', 'v0.11.0'];
  const hasAllTags = tags.every((tag) => spawnSync('git', ['-c', `safe.directory=${REPO_ROOT}`, 'rev-parse', '--verify', `${tag}^{commit}`], { cwd: REPO_ROOT }).status === 0);
  if (hasAllTags) {
    for (const tag of tags) {
      const b = await boot(t);
      const status = await playOne(b);
      const storyId = status.memories[0].id;
      const origTitle = status.memories[0].title;
      assert.equal((await b.invoke('journal', 'favorite', [{ id: storyId, keep: true }])).ok, true);
      await b.world.stop();
      const raw0 = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
      raw0.trips = [];
      await writeFile(b.world.stateFile(), JSON.stringify(raw0, null, 2), 'utf8');

      const bCur = await boot(t, { dir: b.dir });
      const del = await bCur.rpc('deleteMemory', { memoryId: storyId });
      const trashId = del.trash[0].id;
      assert.deepEqual(JSON.parse(await readFile(bCur.world.stateFile(), 'utf8')).trash[0].sources, ['keepsakeTrips']);
      await bCur.world.stop();

      const oldSrc = await mkdtemp(join(tmpdir(), `fun-old-${tag}-`));
      cleanup(t, oldSrc);
      const tarBytes = execFileSync('git', ['-c', `safe.directory=${REPO_ROOT}`, 'archive', '--format=tar', tag, 'src', 'package.json'], { cwd: REPO_ROOT, maxBuffer: 8 * 1024 * 1024 });
      execFileSync('tar', ['-xf', '-', '-C', oldSrc], { input: tarBytes, maxBuffer: 8 * 1024 * 1024 });
      const { FunWorld: OldWorld } = await import(pathToFileURL(join(oldSrc, 'src', 'world.js')));

      const oldWorld = new OldWorld({ dataDir: b.dir, cfg: { enabled: true }, timezone: 'Asia/Shanghai', now: () => Date.parse(AT) + 60_000, random: () => 0 });
      await oldWorld.start({ log: { info() {}, warn() {} } });
      await oldWorld.stop();

      const afterOld = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
      assert.equal(afterOld.trash.length, 1, `${tag} 保存后应保留回收站条目`);
      assert.equal(afterOld.trash[0].from, 'keepsakeTrips', `${tag} 应保留 from`);
      assert.equal(Object.hasOwn(afterOld.trash[0], 'sources'), false, `${tag} 旧版落盘会丢弃新增 sources 字段`);
      assert.equal(afterOld.trash[0].trip.storyRun?.title, origTitle, `${tag} 行程正文应完好`);

      const bBack = await boot(t, { dir: b.dir, now: Date.parse(AT) + 120_000 });
      const restored = await bBack.rpc('restoreMemory', { trashId });
      assert.equal(restored.ok, true, `${tag} 回当前版恢复失败: ${restored.error}`);
      const finalDisk = JSON.parse(await readFile(bBack.world.stateFile(), 'utf8'));
      assert.equal(finalDisk.trips.length, 1, `${tag} 缺 sources 时保守多放回 1 条近期`);
      assert.equal(finalDisk.keepsakeTrips.length, 1, `${tag} 珍藏保留`);
      assert.equal(finalDisk.keepsakeTrips[0].storyRun?.title, origTitle);
      await bBack.world.stop();
    }
  }
});
