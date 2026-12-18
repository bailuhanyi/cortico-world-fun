/**
 * 六个只读故事查询的记忆化：短回执、`full:true` 逃生门、写操作失效。
 *
 * 为什么要钉住：这几个工具的回执是常驻开销里唯一「重复问」的大头
 *（`fun_story_places` / `fun_story_candidates` 各约 1.8k 字符）。
 * 记忆化一旦漏了「写后失效」，她会拿着过期的故事进度继续走；
 * 一旦把失败也缓存住，一次临时错误会钉十分钟。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DEFAULTS } from '../src/config.js';
import { FunWorld } from '../src/world.js';
import { SAMPLE_STORY, SAMPLE_VENUE } from './fixtures/story-presets.mjs';
import './story-import-cache-race.test.mjs';

const TEST_VENUE = { ...SAMPLE_VENUE, id: 'user-cache-creek' };
const TEST_STORY = { ...SAMPLE_STORY, id: 'user-cache-letter', placeId: TEST_VENUE.id };

const TZ = 'Asia/Shanghai';
const MIN = 60 * 1000;

async function boot(cfg = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'fun-read-cache-'));
  let now = Date.parse('2026-11-23T10:47:00+08:00');
  const world = new FunWorld({
    cfg: { ...DEFAULTS, enabled: true, funStoryTextOn: true, ...cfg },
    dataDir: dir,
    timezone: TZ,
    now: () => now,
    random: () => 0,
    persist: () => {},
  });
  await world.start({ log: { info() {}, warn() {}, error() {} } });
  return {
    world,
    dir,
    advance: (ms) => { now += ms; },
    tool: (name) => world.tools().find((t) => t.name === name).handler,
    call: (name, args) => world.tools().find((t) => t.name === name).handler(args ?? {}),
    close: () => rm(dir, { recursive: true, force: true }),
  };
}

test('同一查询第二次只回短回执，不再重发整份 JSON', async () => {
  const b = await boot();
  try {
    const first = await b.call('fun_story_candidates');
    assert.equal(first.ok, true);
    assert.ok(Array.isArray(first.candidates) && first.candidates.length, '第一次是完整候选清单');
    assert.ok(first.text.length > 300, `第一次回执应该不短（实际 ${first.text.length}）`);

    const second = await b.call('fun_story_candidates');
    assert.equal(second.ok, true);
    assert.equal(second.unchanged, true);
    assert.equal(second.candidates, undefined, '短回执不该再带整份 candidates');
    assert.match(second.since, /^\d{2}:\d{2}$/, 'since 是 HH:MM');
    assert.ok(second.text.length < 260, `短回执要短（实际 ${second.text.length}）`);
    assert.equal(JSON.parse(second.text).unchanged, true);
  } finally {
    await b.close();
  }
});

test('full:true 穿透记忆化，重取一份完整结果并刷新缓存', async () => {
  const b = await boot();
  try {
    await b.call('fun_story_places');
    const short = await b.call('fun_story_places');
    assert.equal(short.unchanged, true);

    const full = await b.call('fun_story_places', { full: true });
    assert.equal(full.ok, true);
    assert.equal(full.unchanged, undefined);
    assert.ok(Array.isArray(full.places) && full.places.length, 'full:true 拿到完整地点索引');

    // 穿透之后缓存里是新的完整结果，紧接着再问还是短回执。
    assert.equal((await b.call('fun_story_places')).unchanged, true);
  } finally {
    await b.close();
  }
});

test('写操作让缓存失效：出门后 fun_story_current 立刻反映新行程', async () => {
  const b = await boot();
  try {
    const before = await b.call('fun_story_current');
    assert.equal(before.state, 'none');
    assert.equal((await b.call('fun_story_current')).unchanged, true, '没写之前命中缓存');

    await b.call('fun_go', { place: '江边' });
    const after = await b.call('fun_story_current');
    assert.equal(after.unchanged, undefined, '写之后必须重取');
    assert.equal(after.state, 'none', '普通出游不是故事行程');
    assert.ok(after.trip === null || after.trip === undefined);
  } finally {
    await b.close();
  }
});

test('面板写操作同样让缓存失效（不只有工具写）', async () => {
  const b = await boot();
  try {
    await b.call('fun_story_places');
    assert.equal((await b.call('fun_story_places')).unchanged, true);

    // 面板改一处地点：走 venues 的 save 口，不改 state。
    const saved = await b.world.webUi().invoke('places', 'save', [{ id: 'park', name: '江边公园', areas: ['步道'] }]);
    assert.equal(saved.ok, true, saved.error);

    const after = await b.call('fun_story_places');
    assert.equal(after.unchanged, undefined, '面板写完不能继续回旧缓存');
    assert.equal(after.ok, true, '重取仍然成功');
    assert.ok(after.places.length > 0);
  } finally {
    await b.close();
  }
});

test('面板故事 start / move 都让 fun_story_current 缓存失效', async () => {
  const b = await boot();
  try {
    const panel = (id, method, payload = {}) => b.world.webUi().invoke(id, method, [payload]);
    const venue = await panel('places', 'save', TEST_VENUE);
    assert.equal(venue.ok, true, venue.error);
    const imported = await panel('stories', 'import', { json: JSON.stringify(TEST_STORY), replace: true });
    assert.equal(imported.ok, true, imported.error);

    const status = await panel('story', 'status');
    assert.equal(status.ok, true, status.error);
    const card = status.catalog.find((item) => item.id === TEST_STORY.id);
    assert.ok(card, '安装的故事应出现在面板目录');

    const beforeStart = await b.call('fun_story_current');
    assert.equal(beforeStart.state, 'none');
    assert.equal((await b.call('fun_story_current')).unchanged, true, '开始前缓存已建立');

    const started = await panel('story', 'start', {
      packId: card.id, revision: card.revision, startStamp: status.startStamp,
    });
    assert.equal(started.ok, true, started.error);
    const afterStart = await b.call('fun_story_current');
    assert.equal(afterStart.unchanged, undefined, '面板 start 后必须重取当前故事');
    assert.equal(afterStart.trip.id, started.trip.id);

    assert.equal((await b.call('fun_story_current')).unchanged, true, 'start 后重新缓存');
    const moved = await panel('story', 'move', { tripId: started.trip.id, stamp: started.trip.stamp });
    assert.equal(moved.ok, true, moved.error);
    const afterMove = await b.call('fun_story_current');
    assert.equal(afterMove.unchanged, undefined, '面板 move 后必须重取当前故事');
    assert.equal(afterMove.trip.id, started.trip.id);
    assert.equal(afterMove.trip.step, 'choose');
    assert.ok(afterMove.trip.pending, '当前结果应包含 move 生成的待选');
  } finally {
    await b.close();
  }
});

test('10 分钟后自然过期', async () => {
  const b = await boot();
  try {
    await b.call('fun_story_candidates');
    assert.equal((await b.call('fun_story_candidates')).unchanged, true);

    b.advance(11 * MIN);
    const again = await b.call('fun_story_candidates');
    assert.equal(again.unchanged, undefined, '过了 TTL 要重取');
    assert.ok(Array.isArray(again.candidates));
  } finally {
    await b.close();
  }
});

test('失败不缓存：临时错误不会钉住十分钟', async () => {
  const b = await boot();
  try {
    const missing = await b.call('fun_story_detail', { id: 'no-such-story' });
    assert.equal(missing.ok, false);
    const again = await b.call('fun_story_detail', { id: 'no-such-story' });
    assert.equal(again.unchanged, undefined, '失败结果不进缓存');
    assert.equal(again.code, 'NOT_FOUND');
  } finally {
    await b.close();
  }
});

test('11：跨营业边界、时段边界与跨天不复用过期缓存，未变化时仍命中 10 分钟缓存', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'fun-read-cache-boundary-'));
  let now = Date.parse('2026-11-23T09:29:00+08:00');
  const world = new FunWorld({
    cfg: { ...DEFAULTS, enabled: true, funStoryTextOn: true },
    dataDir: dir,
    timezone: TZ,
    now: () => now,
    random: () => 0,
    persist: () => {},
  });
  await world.start({ log: { info() {}, warn() {}, error() {} } });
  const call = (name, args) => world.tools().find((t) => t.name === name).handler(args ?? {});
  try {
    // 09:29 海洋馆尚未开门（09:30 开门）
    const closed = await call('fun_story_places', { id: 'aquarium' });
    assert.equal(closed.ok, true);
    assert.equal(closed.place.openState, 'closed');
    // 09:29:30 状态未变 -> 命中 10 分钟缓存
    now = Date.parse('2026-11-23T09:29:30+08:00');
    const stillClosed = await call('fun_story_places', { id: 'aquarium' });
    assert.equal(stillClosed.unchanged, true);

    // 09:31 跨越营业边界 -> 必须返回新结果 open
    now = Date.parse('2026-11-23T09:31:00+08:00');
    const opened = await call('fun_story_places', { id: 'aquarium' });
    assert.equal(opened.unchanged, undefined, '跨 09:30 开门边界不得返回 unchanged');
    assert.equal(opened.place.openState, 'open');
    // 09:35 状态未变 -> 再次命中缓存
    now = Date.parse('2026-11-23T09:35:00+08:00');
    assert.equal((await call('fun_story_places', { id: 'aquarium' })).unchanged, true);

    // 16:59 open -> 17:01 closingSoon（18:00 关门，60 分钟内快关了）
    now = Date.parse('2026-11-23T16:59:00+08:00');
    assert.equal((await call('fun_story_places', { id: 'aquarium' })).place.openState, 'open');
    now = Date.parse('2026-11-23T17:01:00+08:00');
    const closingSoon = await call('fun_story_places', { id: 'aquarium' });
    assert.equal(closingSoon.unchanged, undefined, '跨 closingSoon 边界不得返回 unchanged');
    assert.equal(closingSoon.place.openState, 'closingSoon');

    // 时段边界：咖啡店 10:59（早上）-> 11:01（白天）
    now = Date.parse('2026-11-23T10:59:00+08:00');
    const morning = await call('fun_story_places', { id: 'cafe' });
    assert.equal(morning.unchanged, undefined);
    now = Date.parse('2026-11-23T11:01:00+08:00');
    const daytime = await call('fun_story_places', { id: 'cafe' });
    assert.equal(daytime.unchanged, undefined, '跨时段边界不得返回 unchanged');
    assert.notEqual(daytime.place.description, morning.place.description);

    // 跨天边界：夜市 23:59 -> 次日 00:01（均开着，但跨天且时段进入「快收了」）
    now = Date.parse('2026-11-23T23:59:00+08:00');
    const beforeMidnight = await call('fun_story_places', { id: 'nightmarket' });
    assert.equal(beforeMidnight.unchanged, undefined);
    now = Date.parse('2026-11-24T00:01:00+08:00');
    const afterMidnight = await call('fun_story_places', { id: 'nightmarket' });
    assert.equal(afterMidnight.unchanged, undefined, '跨天边界不得返回 unchanged');

    // 列表查询跨营业边界
    now = Date.parse('2026-11-24T09:29:00+08:00');
    const listClosed = await call('fun_story_places');
    assert.equal(listClosed.places.find((p) => p.id === 'aquarium').openState, 'closed');
    now = Date.parse('2026-11-24T09:31:00+08:00');
    const listOpen = await call('fun_story_places');
    assert.equal(listOpen.unchanged, undefined);
    assert.equal(listOpen.places.find((p) => p.id === 'aquarium').openState, 'open');

    // full:true 强制刷新仍有效
    const forced = await call('fun_story_places', { id: 'aquarium', full: true });
    assert.equal(forced.unchanged, undefined);
    assert.equal(forced.place.openState, 'open');
  } finally {
    await world.stop();
    await rm(dir, { recursive: true, force: true });
  }
});