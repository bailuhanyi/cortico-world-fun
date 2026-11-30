import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULTS } from '../src/config.js';
import { FunWorld } from '../src/world.js';
import { StoryLibrary } from '../src/story-library.js';
import { PlaceLibrary } from '../src/place-library.js';
import { SAMPLE_STORY, SAMPLE_VENUE } from './fixtures/story-presets.mjs';

const VENUE = { ...SAMPLE_VENUE, id: 'user-import-cache-place' };
const OLD = { ...SAMPLE_STORY, id: 'user-import-cache-old', placeId: VENUE.id };
const NEW = { ...SAMPLE_STORY, id: 'user-import-cache-new', placeId: VENUE.id };
const IMPORT_PATHS = ['stories/import', 'story/import', 'story/authorImport', 'fun_story'];

async function boot(t) {
  const dir = await mkdtemp(join(tmpdir(), 'fun-import-cache-'));
  let now = Date.parse('2026-11-23T10:47:00+08:00');
  const world = new FunWorld({ dataDir: dir, cfg: { ...DEFAULTS, enabled: true, funOn: true,
    funStoryTextOn: true, funStoryAuthorInChat: true }, timezone: 'Asia/Shanghai', now: () => now });
  t.after(async () => { await world.stop(); await rm(dir, { recursive: true, force: true }); });
  await world.start({ log: { info() {}, warn() {}, error() {} } });
  const call = (name, args = {}) => world.tools().find((tool) => tool.name === name).handler(args);
  const panel = (panel, method, payload) => world.webUi().invoke(panel, method, [payload ?? {}]);
  assert.equal((await panel('places', 'save', VENUE)).ok, true);
  const importPack = async (path, payload = { json: JSON.stringify(NEW), replace: true }) => {
    if (path === 'fun_story') {
      const result = await call('fun_story', { ...payload, action: 'import' });
      return { ...result, ok: result.failed !== true, error: result.failed ? result.text : undefined };
    }
    const [id, method] = path.split('/');
    return panel(id, method, payload);
  };
  return { world, call, panel, importPack, advance: (ms) => { now += ms; } };
}

// Capture the real catalog before blocking. All subsequent catalog calls (including
// the import itself) retain their synchronous contract and are scoped to this World.
function pauseCatalog(t, world, { fail = false } = {}) {
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  const original = StoryLibrary.prototype.catalog;
  let held = false;
  t.mock.method(StoryLibrary.prototype, 'catalog', function () {
    const snapshot = original.call(this);
    if (this.file !== world.storiesFile() || held) return snapshot;
    held = true;
    entered.resolve(snapshot);
    return release.promise.then(() => {
      if (fail) throw new Error('controlled old catalog read failed');
      return snapshot;
    });
  });
  // A failed assertion must never strand stop() behind an unresolved read.
  t.after(() => release.resolve());
  return { entered: entered.promise, release: () => release.resolve() };
}

const contains = (result, pack = NEW) => result.candidates?.some((card) => card.id === pack.id) === true;

for (const path of IMPORT_PATHS) {
  test(`导入竞态 ${path}：成功导入后才释放旧候选，迟到结果不能缓存`, { timeout: 5000 }, async (t) => {
    const b = await boot(t);
    const gate = pauseCatalog(t, b.world);
    let settled = false;
    const pending = b.call('fun_story_candidates').then((result) => { settled = true; return result; });
    try {
      const snapshot = await gate.entered;
      assert.equal(snapshot.some(({ pack }) => pack.id === NEW.id), false);
      const imported = await b.importPack(path);
      assert.equal(imported.ok, true, imported.error);
      assert.equal(settled, false, '导入必须已成功，旧查询仍未完成');
      assert.equal(JSON.parse(await readFile(b.world.storiesFile(), 'utf8')).packs.some((pack) => pack.id === NEW.id), true);
      gate.release();
      const old = await pending;
      assert.equal(old.ok, true, old.error);
      assert.equal(contains(old), false, '旧查询确实返回导入前的快照');
      const after = await b.call('fun_story_candidates');
      assert.equal(after.unchanged, undefined, '迟到旧查询不能把新 epoch 标记成已读');
      assert.equal(contains(after), true, '下一次普通查询必须包含新候选');
      assert.equal((await b.call('fun_story_candidates')).unchanged, true);
    } finally { gate.release(); await pending; }
  });
}

test('迟到的 full:true 旧读取不能覆盖导入后已经建立的新缓存', async (t) => {
  const b = await boot(t);
  const gate = pauseCatalog(t, b.world);
  const pending = b.call('fun_story_candidates', { full: true });
  try {
    await gate.entered;
    assert.equal((await b.importPack('stories/import')).ok, true);
    b.advance(60_000);
    const fresh = await b.call('fun_story_candidates');
    assert.equal(contains(fresh), true);
    const newSince = (await b.call('fun_story_candidates')).since;
    b.advance(60_000);
    gate.release();
    assert.equal(contains(await pending), false);
    const after = await b.call('fun_story_candidates');
    assert.equal(after.unchanged, true, '新缓存应保持有效，不能被粗暴清空');
    assert.equal(after.since, newSince, '旧结果不能覆盖新缓存的查询时间');
  } finally { gate.release(); await pending; }
});

for (const path of IMPORT_PATHS) {
  for (const failure of ['invalid-json', 'duplicate-id', 'disk-write']) {
    test(`失败导入 ${path}/${failure}：旧数据、原文件与缓存保持，可重试`, async (t) => {
      const b = await boot(t);
      assert.equal((await b.importPack('stories/import', { json: JSON.stringify(OLD) })).ok, true);
      const file = b.world.storiesFile();
      const beforeBytes = await readFile(file);
      const before = await b.call('fun_story_candidates');
      assert.equal(contains(before, OLD), true);
      assert.equal((await b.call('fun_story_candidates')).unchanged, true);
      const gate = pauseCatalog(t, b.world);
      const pending = b.call('fun_story_candidates', { full: true });
      try {
        await gate.entered;
        let payload = { json: JSON.stringify(NEW), replace: true };
        if (failure === 'invalid-json') payload = { json: '{' };
        if (failure === 'duplicate-id') payload = { json: JSON.stringify(OLD) };
        // This is a real writeFile failure in this isolated World, not a mocked save.
        if (failure === 'disk-write') await mkdir(file + '.tmp');
        const failed = await b.importPack(path, payload);
        assert.equal(failed.ok, false, '导入失败必须如实返回');
        assert.ok(failed.error);
        assert.deepEqual(await readFile(file), beforeBytes, '原始已提交文件字节不变');
        assert.equal((await b.call('fun_story_candidates')).unchanged, true, '失败不能清掉既有缓存');
        gate.release();
        assert.equal(contains(await pending, OLD), true);
        assert.equal((await b.call('fun_story_candidates')).unchanged, true);
        const full = await b.call('fun_story_candidates', { full: true });
        assert.deepEqual(full.candidates, before.candidates, '内存仍为原始候选');
        if (failure === 'disk-write') await rm(file + '.tmp', { recursive: true });
        assert.equal((await b.importPack(path)).ok, true, '故障恢复后可重试');
        const retried = await b.call('fun_story_candidates');
        assert.equal(retried.unchanged, undefined);
        assert.equal(contains(retried), true);
      } finally { gate.release(); await pending; }
    });
  }
}

test('迟到读取失败不缓存，也不回滚已经成功导入的新数据', async (t) => {
  const b = await boot(t);
  const gate = pauseCatalog(t, b.world, { fail: true });
  const pending = b.call('fun_story_candidates');
  try {
    await gate.entered;
    assert.equal((await b.importPack('stories/import')).ok, true);
    gate.release();
    const failed = await pending;
    assert.equal(failed.ok, false);
    assert.equal(failed.code, 'QUERY_FAILED');
    assert.match(failed.error, /controlled old catalog read failed/);
    assert.equal(contains(await b.call('fun_story_candidates')), true);
    assert.equal(JSON.parse(await readFile(b.world.storiesFile(), 'utf8')).packs.some((pack) => pack.id === NEW.id), true);
  } finally { gate.release(); await pending; }
});

test('只读查询仍在队列内启动：等待前序导入提交，不读取写入中的状态', async (t) => {
  const b = await boot(t);
  const entered = Promise.withResolvers(), release = Promise.withResolvers();
  const save = StoryLibrary.prototype.save;
  const events = [];
  t.mock.method(StoryLibrary.prototype, 'save', async function (next) {
    if (this.file !== b.world.storiesFile()) return save.call(this, next);
    events.push('saving'); entered.resolve();
    await release.promise;
    await save.call(this, next);
    events.push('committed');
  });
  t.after(() => release.resolve());
  const imported = b.importPack('stories/import');
  await entered.promise;
  const pending = b.call('fun_story_candidates').then((result) => { events.push('read'); return result; });
  release.resolve();
  assert.equal((await imported).ok, true);
  assert.equal(contains(await pending), true);
  assert.deepEqual(events, ['saving', 'committed', 'read']);
});

test('地点查询保留完整串行等待：后续地点读取和保存不能越过未完成快照', { timeout: 5000 }, async (t) => {
  const b = await boot(t);
  const entered = Promise.withResolvers(), release = Promise.withResolvers();
  const original = PlaceLibrary.prototype.snapshot;
  let calls = 0, saveEntered = false;
  t.mock.method(PlaceLibrary.prototype, 'snapshot', async function () {
    calls += 1;
    if (calls === 1) { entered.resolve(); await release.promise; }
    return original.call(this);
  });
  t.after(() => release.resolve());
  const first = b.call('fun_story_places', { full: true });
  await entered.promise;
  const second = b.call('fun_story_places', { full: true });
  const other = { ...VENUE, id: 'user-import-cache-queued-place' };
  Object.defineProperty(other, 'name', { enumerable: true, get() { saveEntered = true; return '排队保存的地点'; } });
  const save = b.panel('places', 'save', other);
  try {
    // A single event-loop checkpoint drains the queued Promise callbacks without
    // using a wall-clock delay; the first snapshot remains explicitly gated.
    await new Promise(setImmediate);
    assert.equal(calls, 1, '第二个地点快照必须等待第一个快照完整结束');
    assert.equal(saveEntered, false, '地点保存不能越过未完成的地点查询');
    release.resolve();
    const [old, alsoOld, saved] = await Promise.all([first, second, save]);
    assert.equal(old.ok, true);
    assert.equal(alsoOld.ok, true);
    assert.equal(old.places.some((place) => place.id === other.id), false);
    assert.equal(alsoOld.places.some((place) => place.id === other.id), false);
    assert.equal(saved.ok, true, saved.error);
    const fresh = await b.call('fun_story_places', { full: true });
    const place = fresh.places.find((row) => row.id === other.id);
    assert.equal(place?.playable, true);
    assert.ok(place.openState);
  } finally { release.resolve(); await Promise.all([first, second, save]); }
});

test('故事库提交失效覆盖 disable/enable/rebind/remove 和 author 别名', async (t) => {
  const b = await boot(t);
  assert.equal((await b.importPack('story/authorImport')).ok, true);
  const read = async (expected) => {
    const result = await b.call('fun_story_candidates');
    assert.equal(result.unchanged, undefined);
    assert.equal(contains(result), expected);
    assert.equal((await b.call('fun_story_candidates')).unchanged, true);
    return result;
  };
  await read(true);
  assert.equal((await b.panel('story', 'authorDisable', { id: NEW.id })).ok, true);
  await read(false);
  assert.equal((await b.panel('story', 'authorEnable', { id: NEW.id })).ok, true);
  await read(true);
  const otherVenue = { ...VENUE, id: 'user-import-cache-other', name: '另一处缓存测试地点' };
  assert.equal((await b.panel('places', 'save', otherVenue)).ok, true);
  await read(true);
  assert.equal((await b.panel('story', 'authorRebind', { id: NEW.id, placeId: otherVenue.id })).ok, true);
  assert.equal((await read(true)).candidates.find((card) => card.id === NEW.id).placeId, otherVenue.id);
  assert.equal((await b.panel('story', 'authorRemove', { id: NEW.id })).ok, true);
  await read(false);
});
