import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fsPromises, { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';

import { DEFAULTS } from '../src/config.js';
import { FunWorld } from '../src/world.js';
import { VENUES, hoursState } from '../src/venues.js';
import { areasNow } from '../src/phases.js';
import { newState, enterVenue } from '../src/state.js';
import { OutingService } from '../src/outing-service.js';
import funDefinition from '../src/definition.js';
import { cleanupAll, tempDir, trackWorld } from './tmp.mjs';

// 临时目录与 World 统一登记：文件结束时先 stop 再删（见 test/tmp.mjs）。
after(cleanupAll);
const makeWorld = (options) => trackWorld(new FunWorld(options));

const TZ = 'Asia/Shanghai';
const at = (s) => Date.parse(s);

async function boot(overrides = {}) {
  const dir = overrides.dir ?? await tempDir('fun-');
  let now = overrides.now ?? at('2026-11-15T14:00:00+08:00');
  const persisted = [];
  const host = { log: { info() {}, warn() {}, error() {} }, ...overrides.host };
  const world = makeWorld({
    cfg: { ...DEFAULTS, enabled: true, ...overrides.cfg },
    dataDir: dir,
    timezone: TZ,
    now: () => now,
    random: overrides.random ?? (() => 0),
    persist: overrides.persist ?? ((patch) => { persisted.push(patch); }),
  });
  await world.start(host);
  return {
    dir, world, persisted,
    setNow: (v) => { now = v; },
    tool: (name) => world.tools().find((t) => t.name === name).handler,
  };
}

test('普通出游拒绝自包含真实状态、开放推荐和草稿恢复参数', async () => {
  const b = await boot();
  const data = await b.world.webUi().invoke('places', 'list', []);
  const open = data.places.filter(({ state }) => state !== 'closed').map(({ name }) => name);
  for (const reply of [await b.tool('fun_wander')({}), await b.tool('fun_home')({}),
    await b.tool('fun_home')({ draftId: 'missing' }), await b.tool('fun_go')({ tripId: 'missing' }),
    await b.tool('fun_go')({ place: '不存在' })]) {
    assert.match(reply.text, /当前在家/);
    const names = reply.text.match(/此刻开放推荐：([^。]+)/)[1].split(' / ');
    assert.ok(names.length <= 5 && names.every((name) => open.includes(name)));
    assert.match(reply.text, /fun_go\(\{"place":/);
  }
  await b.tool('fun_go')({ place: 'cafe' });
  await b.tool('fun_wander')({ area: '靠窗的位子', buy: '一包挂耳' });
  for (const reply of [await b.tool('fun_go')({ place: 'cafe' }), await b.tool('fun_go')({ steps: 9 }),
    await b.tool('fun_go')({ tripId: 'missing' }), await b.tool('fun_home')({ draftId: 'missing' })]) {
    assert.match(reply.text, /当前在「咖啡店」/);
    assert.match(reply.text, /已逛 1\/5/);
    assert.match(reply.text, /买了一包挂耳/);
    assert.match(reply.text, /fun_home\(\{\}\)/);
    assert.doesNotMatch(reply.text.match(/此刻剩余未逛项目：([^。]+)/)[1], /靠窗的位子/);
  }
  b.setNow(at('2026-11-16T14:00:00+08:00'));
  const draft = (await b.world.webUi().invoke('places', 'list', [])).draft;
  for (const reply of [await b.tool('fun_go')({ tripId: 'missing' }), await b.tool('fun_home')({ draftId: 'missing' }),
    await b.tool('fun_go')({ steps: 9 }), await b.tool('fun_wander')({})]) {
    assert.ok(reply.text.includes(`fun_go(${JSON.stringify({ tripId: draft.id })})`));
    assert.ok(reply.text.includes(`fun_home(${JSON.stringify({ draftId: draft.id })})`));
    assert.match(reply.text, /已逛 1\/5/);
  }
});

test('错误 area 的部分收获照常保存，非法字段仅列对应可选列表', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: 'cafe' });
  const partial = await b.tool('fun_wander')({ area: '虚构区域', buy: '一包挂耳', photo: '不存在', consume: '拿铁' });
  assert.match(partial.text, /没有「虚构区域」这处.*这会儿能逛的是：/);
  assert.match(partial.text, /买了：一包挂耳（已记）/);
  assert.match(partial.text, /拿铁（已记）/);
  assert.match(partial.text.split('\n')[0], /photo 合法可选：靠窗的位子上、吧台前、门口的招牌下面/);
  assert.doesNotMatch(partial.text, /buy 合法可选|consume 合法可选|纪念品：|拍照点：/);
  assert.match(partial.text, /这一处没记/);
  const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session;
  assert.equal(saved.visited.length, 0);
  assert.deepEqual(saved.souvenirs, ['一包挂耳']);
  assert.equal(saved.ate[0].item, '拿铁');
  const invalid = await b.tool('fun_wander')({ buy: '不存在', consume: '不存在' });
  assert.match(invalid.text, /buy 合法可选：.*一包挂耳/);
  assert.match(invalid.text, /consume 合法可选：.*拿铁/);
  assert.doesNotMatch(invalid.text, /photo 合法可选/);
  const before = JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session.visited;
  const repeat = await b.tool('fun_wander')({ area: before[0].area });
  assert.equal(repeat.failed, undefined);
  assert.deepEqual(JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session.visited, before);
});

test('fun_wander 填错拍照点时首行列出本趟可用的完整名称，支持自建地点和逛完后的查询', async () => {
  const fixture = await boot();
  const saved = await fixture.world.webUi().invoke('places', 'save', [{
    name: '白鹭栈道', areas: ['岸边'], photoSpots: ['芦苇旁', '木桥下'],
  }]);
  assert.equal(saved.ok, true, saved.error);
  await fixture.tool('fun_go')({ place: '白鹭栈道' });
  const wander = fixture.tool('fun_wander');
  const first = await wander({ photo: '白鹭旁' });
  assert.match(first.text.split('\n')[0], /白鹭栈道.*photo 合法可选：芦苇旁、木桥下/);
  assert.equal(first.text.match(/photo 合法可选/g).length, 1);
  await wander({ area: '岸边', photo: '芦苇旁' });
  const before = await readFile(fixture.world.stateFile(), 'utf8');
  const exhausted = await wander({ photo: '白鹭旁' });
  assert.match(exhausted.text.split('\n')[0], /photo 合法可选：木桥下。$/);
  assert.match(exhausted.text, /当前时段的项目已经逛完/);
  assert.equal(await readFile(fixture.world.stateFile(), 'utf8'), before);
  await wander({ area: '岸边', photo: '木桥下' });
  const complete = await wander({ area: '岸边', photo: '白鹭旁' });
  assert.match(complete.text.split('\n')[0], /这趟都拍过了.*省略 photo/);
  assert.doesNotMatch(complete.text, /photo 合法可选|imggen_draw/);
  assert.deepEqual(JSON.parse(await readFile(fixture.world.stateFile(), 'utf8')).session.photos, ['芦苇旁', '木桥下']);
});

test('fun_wander 自建地点没有拍照点时说明可省略 photo', async () => {
  const fixture = await boot();
  const saved = await fixture.world.webUi().invoke('places', 'save', [{ name: '小茶室', areas: ['窗边'], photoSpots: [] }]);
  assert.equal(saved.ok, true, saved.error);
  await fixture.tool('fun_go')({ place: '小茶室' });
  const reply = await fixture.tool('fun_wander')({ photo: '窗外' });
  assert.match(reply.text, /^小茶室没有设置拍照点，请省略 photo/);
  assert.doesNotMatch(reply.text, /photo 合法可选|imggen_draw/);
});

test('此刻剩余项目与全地点进度分开，过滤关门地点后才截推荐', async () => {
  const now = at('2026-11-15T14:00:00+08:00');
  const venue = { ...VENUES.find(({ id }) => id === 'cafe'), phases: [{ from: '13:00', to: '15:00', areas: ['靠窗的位子'] }] };
  const state = newState('2026-11-15');
  const { session } = enterVenue(state, venue, now, () => 0);
  state.session = session;
  session.visited = [{ area: '靠窗的位子', at: now, note: '' }];
  session.souvenirs = ['一包挂耳'];
  const closed = Array.from({ length: 6 }, (_, index) => ({ ...venue, id: `closed-${index}`, name: `关门${index}`, hours: { open: '18:00', close: '20:00' } }));
  let places = [...closed, venue];
  const service = new OutingService({ now: () => now, getTimezone: () => TZ, getState: () => state,
    normalizeState: () => state, setState() {}, places: () => places, ttlMin: () => 120,
    history: () => ({}), random: () => 0 });
  assert.deepEqual(areasNow(venue, 840), ['靠窗的位子']);
  assert.equal(hoursState(closed[0], 840), 'closed');
  assert.doesNotMatch(service.openPlacesHint(), /关门/);
  assert.match(service.openPlacesHint(), /咖啡店/);
  const exhausted = await service.wanderTool({});
  assert.match(exhausted.text, /当前时段的项目已经逛完/);
  assert.match(exhausted.text, /已逛 1\/5/);
  assert.match(exhausted.text, /此刻剩余未逛项目：无/);
  places = [];
  const missing = await service.wanderTool({});
  assert.match(missing.text, /买了一包挂耳/);
  assert.match(missing.text, /fun_home\(\{\}\)/);
  state.draft = session;
  state.session = null;
  const resume = await service.resumeTool(session.id);
  assert.equal(resume.failed, true);
  assert.match(resume.text, /地点已不在清单/);
  assert.ok(resume.text.includes(`fun_home(${JSON.stringify({ draftId: session.id })})`));
  assert.doesNotMatch(resume.text, /fun_go\(/);
  assert.match(service.openPlacesHint(), /此刻没有开放/);
});

test('故事拦截及批量停止返回公开进度、票面和合法调用，不请求配图', async () => {
  const now = at('2026-11-15T14:00:00+08:00');
  const venue = VENUES.find(({ id }) => id === 'cafe');
  const state = newState('2026-11-15');
  const { session } = enterVenue(state, venue, now, () => 0);
  session.storyRun = { packId: 'test-story', revision: 1, title: '测试故事' };
  session.souvenirs = ['一包挂耳'];
  let trip = { id: session.id, title: '测试故事', stamp: 'stamp-now', step: 'move', actor: 'owner', nextArea: venue.areas[0],
    references: ['不得输出的资料'], timeline: ['不得输出的历史'] };
  let reads = 0;
  let rows = [];
  const service = new OutingService({ now: () => now, getTimezone: () => TZ, getState: () => state,
    normalizeState: () => state, setState() {}, places: () => [venue], ttlMin: () => 120,
    getConfig: () => ({ funStoryTextOn: true }), history: () => ({}), storyCatalog: () => rows,
    storyChoiceHint: (pending) => pending.options.map(({ id, label }) => `${id}：${label}`).join(' / '),
    storyStatus: (token, options) => {
      assert.equal(token, undefined);
      assert.deepEqual(options, { autoImage: false, chat: true });
      reads++;
      return { trip, memories: ['不得输出的存档'] };
    } });
  const assertStory = (reply) => {
    assert.ok(reply.text.includes(session.id));
    assert.match(reply.text, /"stamp":"stamp-now"/);
    assert.match(reply.text, /测试故事/);
    assert.match(reply.text, /fun_story_act\(/);
    assert.doesNotMatch(reply.text, /不得输出|下一处：无；可用 fun_home/);
    assert.equal(reply.autoHomed, undefined);
  };
  const batch = await service.goOuting({ place: venue.id, steps: 3, autoHome: true }, { continueSession: true });
  assertStory(batch);
  assert.equal(batch.batch.stop, 'story');
  assert.equal(batch.batch.completed, 0);
  assert.match(batch.text, /未自动回家：/);
  assert.match(batch.text, /买了一包挂耳/);
  const already = await service.goOuting({ place: venue.id, autoHome: true });
  assertStory(already);
  assert.equal(already.already, true);
  assert.match(already.text, /已经在「咖啡店」逛着/);
  trip = { ...trip, participation: 'solo', actor: 'fish' };
  assert.match(service.storyContext(), /"intent":"say","as":"fish"/);
  trip = { ...trip, actor: 'owner' };
  session.pendingChoice = { id: 'pick', actor: 'joint', options: [{ id: 'left', label: '左边', result: '隐藏结局' }, { id: 'right', label: '右边' }] };
  session.storyRun.participation = 'duo';
  trip = { ...trip, step: 'choose', nextArea: undefined, participation: 'duo', pending: session.pendingChoice,
    joint: { stage: 'waiting', canVote: { owner: true, fish: false }, votes: { fish: 'left' }, hint: '等待用户投票' } };
  const pending = await service.wanderTool({});
  assertStory(pending);
  assert.match(pending.text, /"joint":.*"votes":\{"fish":"left"\}/);
  assert.match(pending.text, /"options":\[\{"id":"left","label":"左边"\}/);
  assert.match(pending.text, /"intent":"say","say":"左边"/);
  assert.doesNotMatch(pending.text, /隐藏结局/);
  trip.actor = 'fish';
  trip.joint = { stage: 'waiting-fish', seat: 'fish', canVote: { owner: false, fish: true }, votes: { owner: 'right' }, hint: '等待鱼投票' };
  const fish = await service.wanderTool({});
  assertStory(fish);
  assert.match(fish.text, /鱼按自己的角色选择/);
  assert.match(fish.text, /"intent":"say","say":"右边"/);
  const duo = await service.goOuting({ place: venue.id, steps: 2, autoHome: true }, { continueSession: true });
  assertStory(duo);
  assert.match(duo.text, /未自动回家：双人故事/);
  session.pendingChoice = null;
  session.storyRun.participation = 'solo';
  rows = [{ pack: { id: 'test-story', revision: 1, version: 3 } }];
  trip = { id: session.id, title: '测试故事', stamp: 'stamp-now', step: 'say', actor: null, mode: 'free',
    free: { turn: 2, turnsLeft: 6, maxTurns: 8 } };
  const free = await service.wanderTool({});
  assertStory(free);
  assert.equal(free.failed, true);
  assert.match(free.text, /"turnsLeft":6/);
  assert.match(free.text, /"say":"用户本回合原话"/);
  assert.ok(reads >= 6);
});

test('autoHome 回家失败保留完成步数与收获，仍可继续当前行程', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: 'cafe' });
  await b.tool('fun_wander')({ area: '靠窗的位子', buy: '一包挂耳' });
  const original = OutingService.prototype.homeTool;
  OutingService.prototype.homeTool = async () => { throw new Error('回家保存失败'); };
  try {
    const failed = await b.tool('fun_go')({ place: 'cafe', steps: 2, autoHome: true });
    assert.equal(failed.failed, true);
    assert.equal(failed.autoHomed, undefined);
    assert.equal(failed.batch.completed, 2);
    assert.match(failed.text, /未自动回家：回家保存失败/);
    assert.match(failed.text, /本次已完成 2 步/);
    assert.match(failed.text, /已逛 3\/5/);
    assert.match(failed.text, /买了一包挂耳/);
    assert.match(failed.text, /fun_wander\(/);
  } finally {
    OutingService.prototype.homeTool = original;
  }
});

test('自建地点错误 id 回执包含不可游逛地点，最多八项且错误码不变', async () => {
  const b = await boot();
  const save = b.tool('fun_place_save');
  assert.match((await save({ id: 'cafe' })).error, /暂无自建地点；省略 id 新建/);
  const created = [];
  for (let index = 0; index < 9; index++) {
    const result = await save({ name: `自建小屋${index}`, desc: '窗边有书架的小屋。' });
    assert.equal(result.ok, true, result.text);
    created.push(result.place);
  }
  const preset = await save({ id: 'cafe' });
  assert.equal(preset.code, 'INVALID_PLACE');
  assert.match(preset.error, /不可修改内置预设/);
  const missing = await save({ id: 'user-missing' });
  assert.equal(missing.code, 'NOT_FOUND');
  for (const reply of [preset, missing]) {
    for (const place of created.slice(0, 8)) {
      assert.ok(reply.error.includes(place.id));
      assert.ok(reply.error.includes(place.name));
    }
    assert.ok(!reply.error.includes(created[8].id));
  }
});

function outingClient(world) {
  const call = (method, payload = {}) => world.webUi().invoke('outing', method, [payload]);
  const plan = () => call('outingPlan');
  const selection = async (gains) => {
    const { session, step } = await plan();
    return { tripId: session.id, place: session.placeId, stamp: session.stamp, revision: step.revision, ...gains };
  };
  const request = (area, gains) => selection({ area, ...gains });
  return { call, plan, selection, request, move: (payload) => call('outingStep', payload), collect: (payload) => call('outingCollect', payload) };
}

test('只进门即可独立拍照和分次购买，零移动零抽取，重启与回家不重复入账', async () => {
  const notices = [];
  let draws = 0;
  const fixture = await boot({ random: () => { draws++; return 0; }, host: { pushEvent: async (event) => {
    const stored = JSON.parse(await readFile(fixture.world.stateFile(), 'utf8'));
    notices.push({ event, photos: stored.session.photos });
  } } });
  const { call, plan, selection, collect, move } = outingClient(fixture.world);
  await call('outingGo', { place: 'aquarium', notify: false });
  const before = await plan();
  const baseline = draws;
  const payload = await selection({ photo: '水母缸前' });
  const [saved, repeated, competing] = await Promise.all([
    collect(payload), collect(payload), move({ ...payload, area: '水母缸' }),
  ]);
  assert.equal(saved.ok, true, saved.error);
  assert.equal(saved.gains.photo, payload.photo);
  assert.equal(saved.visit, undefined);
  assert.equal(saved.photoNotice, 'sent');
  assert.equal(repeated.ok || competing.ok, false);
  assert.equal(notices.length, 1);
  assert.deepEqual(notices[0].photos, [payload.photo]);
  assert.equal(notices[0].event.meta.steps, 0);
  assert.match(notices[0].event.text, /单独记录.*没有移动.*主对话决定是否生图.*水族馆.*水母缸前留影/s);
  assert.doesNotMatch(notices[0].event.text, /继续逛了|fun_wander|本次逛了 1 处/);
  for (const buy of ['鲸鱼挂件', '一枚贝壳']) {
    assert.equal((await collect(await selection({ buy, notify: false }))).ok, true);
  }
  assert.equal(notices.length, 1);
  const after = await plan();
  assert.deepEqual(after.step.areas, before.step.areas);
  assert.deepEqual(after.session.events, []);
  assert.deepEqual(after.session.visited, []);
  assert.equal(draws, baseline);
  const disk = JSON.parse(await readFile(fixture.world.stateFile(), 'utf8'));
  assert.deepEqual(disk.session.timeline.map(({ kind }) => kind), ['enter', 'photo', 'buy', 'buy']);
  assert.deepEqual(disk.collection, []);
  await fixture.world.stop();
  const restarted = await boot({ dir: fixture.dir });
  const client = outingClient(restarted.world);
  assert.equal((await client.collect(payload)).ok, false);
  assert.equal((await client.collect(await client.selection({ buy: '鲸鱼挂件' }))).ok, false);
  assert.equal((await client.move(await client.request('水母缸', { photo: payload.photo }))).ok, false);
  const session = (await client.plan()).session;
  const closed = await client.call('closeOuting', session);
  assert.equal((await client.call('closeOuting', session)).ok, false);
  assert.deepEqual(closed.trip.visited, []);
  assert.deepEqual(closed.trip.photos, ['水母缸前']);
  assert.deepEqual(closed.trip.souvenirs, ['鲸鱼挂件', '一枚贝壳']);
  const shelf = await restarted.world.webUi().invoke('shelf', 'list', []);
  assert.equal(shelf.pieces, 2);
  assert.ok(shelf.items.every(({ times, memories }) => times === 1 && memories[0].purchased === '2026-11-15 14:00'));
});

test('独立收获不归到上一处或小事件，不占用下一步，聊天原有自动选区语义不变', async () => {
  const fixture = await boot();
  const { call, plan, selection, collect, move, request } = outingClient(fixture.world);
  await call('outingGo', { place: 'cafe' });
  const step = await move(await request('吧台', { note: '看咖啡机' }));
  assert.ok(step.visit.event);
  const before = await plan();
  fixture.setNow(at('2026-11-15T14:12:00+08:00'));
  const result = await collect(await selection({ buy: '一包挂耳', photo: '吧台前', consume: '拿铁', notify: false }));
  assert.equal(result.ok, true, result.error);
  assert.equal(result.photoNotice, 'off');
  assert.match(result.text, /没有移动.*一包挂耳.*吧台前.*喝了拿铁/s);
  assert.ok(!result.text.includes(step.visit.event));
  const after = await plan();
  for (const key of ['visited', 'events', 'choices']) assert.deepEqual(after.session[key], before.session[key]);
  assert.deepEqual(after.step.areas, before.step.areas);
  assert.equal(after.session.lastHm, '14:12');
  const disk = JSON.parse(await readFile(fixture.world.stateFile(), 'utf8'));
  assert.deepEqual(disk.session.timeline.slice(-3).map(({ kind, area, event }) => [kind, area, event]),
    [['buy', '', ''], ['photo', '', ''], ['consume', '', '']]);
  await fixture.tool('fun_wander')({ photo: after.step.photo[0] });
  assert.equal((await plan()).session.visited.length, 2);
});

test('独立记录严格校验整组收获，失败可重试，跨时段、批量及重开的同地点拒收旧请求', async () => {
  const events = [];
  const fixture = await boot({ host: { pushEvent: (event) => events.push(event) } });
  const { call, selection, collect, plan } = outingClient(fixture.world);
  assert.equal((await collect({ buy: '一包挂耳' })).ok, false);
  await call('outingGo', { place: 'cafe', notify: false });
  const base = await selection();
  const payload = { ...base, buy: '一包挂耳', photo: '吧台前', consume: '拿铁' };
  const file = fixture.world.stateFile();
  const before = await readFile(file, 'utf8');
  assert.equal((await collect(base)).ok, false);
  for (const extra of [{ area: '吧台' }, { note: '不应挂到别的区域' }, { steps: 1 }, { autoHome: true },
    { buy: '挂耳' }, { photo: '未知地点' }, { consume: '未知饮料' }, { notify: 'true' }, { revision: '' },
    { stamp: undefined }, { tripId: undefined }, { place: '咖啡店' }, { consume: ['拿铁'] }]) {
    assert.equal((await collect({ ...payload, ...extra })).ok, false, JSON.stringify(extra));
  }
  await mkdir(file + '.tmp');
  assert.equal((await collect(payload)).ok, false);
  await rm(file + '.tmp', { recursive: true });
  assert.equal(await readFile(file, 'utf8'), before);
  assert.deepEqual(events, []);
  assert.equal((await collect(payload)).ok, true);
  assert.equal((await collect(await selection({ consume: '拿铁', photo: '靠窗的位子上' }))).ok, false);
  assert.deepEqual((await plan()).session.photos, ['吧台前']);
  const late = await selection({ photo: '靠窗的位子上' });
  await call('outingGo', { place: late.place, tripId: late.tripId, steps: 1, notify: false });
  assert.equal((await collect(late)).ok, false);
  await fixture.tool('fun_home')({});
  await fixture.tool('fun_go')({ place: '咖啡店' });
  assert.equal((await collect(payload)).ok, false);
  const now = await selection({ consume: '拿铁' });
  fixture.setNow(at('2026-11-15T20:00:00+08:00'));
  assert.equal((await collect(now)).ok, false);
  const night = await selection({ consume: '拿铁' });
  fixture.setNow(at('2026-11-15T22:00:00+08:00'));
  assert.equal((await collect(night)).ok, false);
  fixture.setNow(at('2026-11-16T10:00:00+08:00'));
  assert.equal((await collect(now)).ok, false);
  assert.deepEqual((await plan()).draft.ate, []);
  assert.equal(events.length, 1);
});

test('指定水母缸只提交一次，事件、收获与时间线对齐，重启后能回家并珍藏', { timeout: 5000 }, async () => {
  const notifications = [];
  const fixture = await boot({ host: { pushEvent: async (event) => {
    const disk = JSON.parse(await readFile(fixture.world.stateFile(), 'utf8'));
    const duplicate = await client.move(payload);
    notifications.push({ disk, event, duplicate });
  } } });
  const client = outingClient(fixture.world);
  await client.call('outingGo', { place: 'aquarium', notify: false });
  const payload = await client.request('水母缸', { buy: '鲸鱼挂件', photo: '水母缸前', note: '看见一团小星星' });
  const [result, again, other] = await Promise.all([client.move(payload), client.move(payload), client.move({ ...payload, area: '企鹅馆' })]);
  assert.equal(result.ok, true, result.error);
  assert.equal(again.ok || other.ok, false);
  assert.equal(notifications.length, 1);
  const { disk, event, duplicate } = notifications[0];
  assert.equal(duplicate.ok, false);
  assert.equal(event.meta.steps, 1);
  assert.equal(event.meta.tripId, payload.tripId);
  assert.match(event.text, /水母缸.*鲸鱼挂件.*水母缸前/s);
  assert.equal(result.photoNotice, 'sent');
  assert.match(event.text, /主对话决定是否生图.*imggen_draw.*scene 填「水族馆」.*outfits 填「海鲸」.*prompt 填「海洋馆，在水母缸前留影」/);
  assert.doesNotMatch(event.text, /配图见面板|委派待执行|请调用 imggen_draw|看见一团小星星/);
  assert.ok(result.visit.event);
  assert.deepEqual(disk.session.events, [result.visit.event]);
  assert.deepEqual(disk.session.visited.map(({ area, note }) => ({ area, note })), [{ area: '水母缸', note: payload.note }]);
  assert.deepEqual(disk.session.timeline.slice(1).map(({ kind, area }) => [kind, area]),
    ['area', 'event', 'buy', 'photo'].map((kind) => [kind, payload.area]));
  assert.deepEqual(disk.collection, []);
  assert.equal((await client.plan()).session.stamp, result.stamp);
  await fixture.world.stop();
  const restarted = await boot({ dir: fixture.dir });
  const saved = outingClient(restarted.world);
  assert.equal((await saved.move(payload)).ok, false);
  const { session, step } = await saved.plan();
  assert.equal(step.areas.length, 5);
  assert.ok(!step.areas.includes(payload.area) && !step.buy.includes(payload.buy) && !step.photo.includes(payload.photo));
  const closed = await saved.call('closeOuting', session);
  assert.equal(closed.ok, true, closed.error);
  assert.deepEqual(closed.trip.souvenirs, [payload.buy]);
  assert.deepEqual(closed.trip.photos, [payload.photo]);
  assert.equal((await saved.call('keepTrip', { id: closed.savedId })).ok, true);
  await restarted.world.stop();
  const archived = await boot({ dir: fixture.dir });
  const book = await archived.world.webUi().invoke('book', 'list', []);
  assert.equal(book.total, 1);
  assert.equal(book.trips[0].id, closed.savedId);
  assert.equal(book.trips[0].kept, true);
  assert.equal(book.trips[0].timeline.find(({ kind }) => kind === 'area').text, `水母缸 · ${payload.note}`);
  const state = JSON.parse(await readFile(archived.world.stateFile(), 'utf8'));
  assert.equal(state.trips[0].visited[0].note, payload.note);
  assert.deepEqual(state.collection.map(({ name, times }) => [name, times]), [[payload.buy, 1]]);
  const shelf = await archived.world.webUi().invoke('shelf', 'list', []);
  assert.equal(shelf.pieces, 1);
  assert.deepEqual(shelf.items[0].memories.map(({ id, purchased }) => [id, purchased]), [[closed.savedId, '2026-11-15 14:00']]);
});

test('拍照通知遵循本次开关，宿主仅归档或拒收时仍保存拍照点，面板回家不补发', async () => {
  for (const [notify, reply, expected] of [
    [false, undefined, 'off'], [true, { contextDelivery: 'archive-only' }, 'failed'],
    [true, false, 'failed'], [true, { contextDelivery: 'deliver' }, 'sent'],
  ]) {
    const events = [];
    const fixture = await boot({ cfg: { funTerseReceipts: true, funStoryImages: true, funStoryImageSource: 'http://127.0.0.1:8188' },
      host: { pushEvent(event) { events.push(event); return reply; } } });
    const { call, plan, move, request } = outingClient(fixture.world);
    await call('outingGo', { place: 'riverside', notify: false });
    const payload = await request('步道', { photo: '白色栏杆前', notify });
    const result = await move(payload);
    assert.equal(result.ok, true, result.error);
    assert.equal(result.photoNotice, expected);
    assert.equal((await move(payload)).ok, false);
    const closed = await call('closeOuting', (await plan()).session);
    assert.deepEqual(closed.trip.photos, [payload.photo]);
    assert.equal(events.length, notify ? 1 : 0);
    if (notify) {
      assert.match(events[0].text, /imggen_draw.*scene 不用填.*prompt 填「江边，在白色栏杆前留影」/);
      assert.doesNotMatch(events[0].text, /ComfyUI|委派|见面板|scene 填「江边」/);
    }
  }
});

test('普通出游聊天拍照与回家由主对话选择是否生图，重复或无效拍照不再提示', async () => {
  for (const funTerseReceipts of [false, true]) {
    const events = [];
    const fixture = await boot({ cfg: { funTerseReceipts, funStoryImages: true, funStoryAutoImages: true },
      host: { pushEvent: (event) => events.push(event) } });
    await fixture.tool('fun_go')({ place: '海洋馆' });
    const wander = fixture.tool('fun_wander');
    const first = await wander({ area: '水母缸', photo: '水母缸前' });
    const duplicate = await wander({ area: '企鹅馆', photo: '水母缸前' });
    const invalid = await wander({ area: '触摸池', photo: '不存在的点' });
    assert.match(invalid.text.split('\n')[0], /photo 合法可选：海底隧道正中间、鲸豚湾的玻璃幕墙前。$/);
    assert.doesNotMatch(first.text + duplicate.text, /photo 合法可选/);
    const home = await fixture.tool('fun_home')({});
    for (const receipt of [first, home]) {
      assert.match(receipt.text, /主对话.*imggen_draw.*scene.*水族馆.*outfits.*海鲸.*prompt.*水母缸前留影/);
      assert.doesNotMatch(receipt.text, /委派|见面板|面板手动生成/);
      assert.equal(receipt.text.match(/imggen_draw/g).length, 1);
    }
    for (const receipt of [duplicate, invalid]) assert.doesNotMatch(receipt.text, /imggen_draw|见面板/);
    assert.equal(events.length, 0);
  }
});

test('单步缺目标、过期、附带项有误或混入批量字段时不抽事件、不写盘和通知', async () => {
  let draws = 0;
  const notifications = [];
  const fixture = await boot({ random: () => { draws++; return 0; }, host: { pushEvent: (event) => notifications.push(event) } });
  const { call, move, request, plan } = outingClient(fixture.world);
  assert.equal((await move({ area: '水母缸', place: 'aquarium' })).ok, false);
  await call('outingGo', { place: 'aquarium', notify: false });
  const before = await readFile(fixture.world.stateFile(), 'utf8');
  const baseline = draws;
  const payload = await request('水母缸', { buy: '鲸鱼挂件', photo: '水母缸前' });
  for (const invalid of [
    { area: undefined }, { area: '' }, { area: '水母' }, { area: ['水母缸'] }, { area: '吧台' },
    { tripId: undefined }, { stamp: undefined }, { stamp: '旧进度' }, { place: '海洋馆' }, { revision: undefined },
    { buy: '鲸鱼' }, { photo: '前' }, { consume: '拿铁' }, { photo: null }, { buy: [] }, { note: 42 },
    { note: '字'.repeat(121) }, { notify: 'false' }, { steps: 1 }, { autoHome: true }, { choiceId: 'bad' },
  ]) {
    const result = await move({ ...payload, ...invalid });
    assert.equal(result.ok, false, JSON.stringify(invalid));
    assert.ok(result.error);
  }
  assert.equal((await call('outingGo', { ...payload, steps: 1 })).ok, false);
  assert.equal((await plan()).session.stamp, payload.stamp);
  assert.equal(draws, baseline);
  assert.equal(await readFile(fixture.world.stateFile(), 'utf8'), before);
  assert.deepEqual(notifications, []);
});

test('单步保存失败整步回滚，可原样重试，吃喝、购买与拍照保持同趟去重', async () => {
  const notifications = [];
  const fixture = await boot({ cfg: { funPanelNotifyOnGo: false }, host: { pushEvent: (event) => notifications.push(event) } });
  const { call, plan, move, request } = outingClient(fixture.world);
  await call('outingGo', { place: 'cafe' });
  const gains = { buy: '一包挂耳', photo: '吧台前', consume: '拿铁', note: '字'.repeat(120) };
  const payload = await request('吧台', { ...gains, notify: true });
  const file = fixture.world.stateFile();
  const before = await readFile(file, 'utf8');
  await mkdir(file + '.tmp');
  assert.equal((await move(payload)).ok, false);
  assert.equal((await plan()).session.stamp, payload.stamp);
  assert.equal(await readFile(file, 'utf8'), before);
  assert.equal(notifications.length, 0);
  await rm(file + '.tmp', { recursive: true });
  const result = await move(payload);
  assert.equal(result.ok, true, result.error);
  assert.match(result.text, /喝了拿铁/);
  assert.equal(notifications.length, 1);
  for (const key of ['buy', 'photo', 'consume']) {
    assert.equal((await move(await request('书架角', { [key]: gains[key] }))).ok, false);
  }
  assert.equal((await move(await request('吧台'))).ok, false);
  const another = await move(await request('书架角'));
  assert.equal(another.ok, true);
  assert.doesNotMatch(another.text, /一包挂耳|吧台前|喝了拿铁/);
  assert.equal(notifications.length, 1);
  const { session } = await plan();
  assert.equal(session.visited.length, 2);
  assert.equal(session.visited[0].note.length, 120);
  assert.deepEqual(session.ate.map(({ item }) => item), ['拿铁']);
  assert.deepEqual(session.photos, ['吧台前']);
  assert.deepEqual(session.souvenirs, ['一包挂耳']);
});

test('选好区域后存档被改坏或另一实例已推进，单步和退出均保留磁盘原件', async () => {
  for (const damaged of [true, false]) {
    const events = [];
    const fixture = await boot({ host: { pushEvent: (event) => events.push(event) } });
    const { call, plan, request, move } = outingClient(fixture.world);
    await call('outingGo', { place: 'aquarium', notify: false });
    const pending = await request('水母缸', { photo: '水母缸前', buy: '鲸鱼挂件' });
    const file = fixture.world.stateFile();
    if (damaged) {
      await writeFile(file, '{"session":');
    } else {
      const other = await boot({ dir: fixture.dir });
      await other.tool('fun_wander')({ area: '企鹅馆' });
      await other.world.stop();
    }
    const original = await readFile(file);
    const result = await move(pending);
    assert.equal(result.ok, false);
    assert.match(result.error, /存档.*变化/);
    assert.equal((await plan()).available, false);
    assert.equal((await call('closeOuting', (await plan()).session)).ok, false);
    assert.deepEqual(events, []);
    await fixture.world.stop();
    assert.deepEqual(await readFile(file), original);
  }
});

test('进门后聊天只读查询手账不使已选区域失效，推进后旧请求仍被拦截', async () => {
  const fixture = await boot();
  const { call, plan, request, move } = outingClient(fixture.world);
  await call('outingGo', { place: 'aquarium', notify: false });
  const pending = await request('水母缸', { photo: '水母缸前', buy: '鲸鱼挂件' });
  const before = await readFile(fixture.world.stateFile(), 'utf8');
  await fixture.tool('fun_journal')({ view: 'trips' });
  assert.equal(await readFile(fixture.world.stateFile(), 'utf8'), before);
  assert.equal((await plan()).session.stamp, pending.stamp);
  const result = await move(pending);
  assert.equal(result.ok, true, result.error);
  assert.equal((await move(pending)).ok, false);
  const { session } = await plan();
  assert.deepEqual(session.visited.map(({ area }) => area), ['水母缸']);
  assert.deepEqual(session.photos, ['水母缸前']);
  assert.deepEqual(session.souvenirs, ['鲸鱼挂件']);
});

test('同一时刻重开海洋馆，旧面板不能续逛或结束新行程', async () => {
  const fixture = await boot();
  const { call, plan, request, move } = outingClient(fixture.world);
  const enter = () => call('outingGo', { place: 'aquarium', notify: false });
  await enter();
  const previous = (await plan()).session;
  const pending = await request('水母缸', { buy: '鲸鱼挂件' });
  await fixture.tool('fun_home')({});
  await enter();
  const before = await readFile(fixture.world.stateFile(), 'utf8');
  assert.equal((await move(pending)).ok, false);
  assert.equal((await call('closeOuting', previous)).ok, false);
  assert.equal((await call('outingGo', { place: previous.placeId, tripId: previous.id, stamp: previous.stamp, steps: 1 })).ok, false);
  assert.equal(await readFile(fixture.world.stateFile(), 'utf8'), before);
  assert.equal((await move(await request('水母缸'))).ok, true);
});

test('过期单步不能接在聊天、批量或同一时刻重开的同地点行程之后', async () => {
  const fixture = await boot();
  const { call, plan, request, move } = outingClient(fixture.world);
  await call('outingGo', { place: 'aquarium' });
  const first = await request('水母缸', { buy: '鲸鱼挂件' });
  await fixture.tool('fun_wander')({ area: '海底隧道' });
  assert.equal((await move(first)).ok, false);
  const second = await request('水母缸', { photo: '水母缸前' });
  const [batch, delayed] = await Promise.all([
    call('outingGo', { tripId: second.tripId, place: second.place, stamp: second.stamp, steps: 1 }), move(second),
  ]);
  assert.equal(batch.batch.completed, 1);
  assert.equal(delayed.ok, false);
  await fixture.tool('fun_home')({});
  await fixture.tool('fun_go')({ place: '海洋馆' });
  assert.equal((await move(first)).ok, false);
  assert.deepEqual((await plan()).session.visited, []);
  const next = await request('水母缸');
  const [moved, outdated] = await Promise.all([move(next), call('closeOuting', { id: next.tripId, stamp: next.stamp })]);
  assert.equal(moved.ok, true);
  assert.equal(outdated.ok, false);
  assert.equal((await plan()).session.visited.length, 1);
});

test('自建地点改名、清单更新和删除使旧选择失效，空事件池不补事件，仍可回家', async () => {
  const fixture = await boot();
  const { call, plan, move, request, selection, collect } = outingClient(fixture.world);
  const { venue } = await call('save', { name: '星星展', areas: ['入口', '星图'], randomEvents: [], souvenirs: ['纸星星'] });
  await call('outingGo', { place: venue.id });
  for (const changes of [{ name: '星星小展' }, { souvenirs: ['纸星星', '卡片'] }]) {
    const old = await request('入口', { buy: '纸星星' });
    const oldGain = await selection({ buy: '纸星星' });
    assert.equal((await call('save', { id: venue.id, ...changes })).ok, true);
    assert.equal((await move(old)).ok, false);
    assert.equal((await collect(oldGain)).ok, false);
    assert.deepEqual((await plan()).session.visited, []);
  }
  const visit = await move(await request('入口', { buy: '纸星星' }));
  assert.equal(visit.visit.event, null);
  assert.deepEqual((await plan()).session.events, []);
  assert.equal((await collect(await selection({ buy: '纸星星' }))).ok, false);
  const removed = await request('星图');
  const removedGain = await selection({ buy: '卡片' });
  assert.equal((await call('remove', { id: venue.id })).ok, true);
  assert.equal((await move(removed)).ok, false);
  assert.equal((await collect(removedGain)).ok, false);
  const current = await plan();
  assert.deepEqual(current.session.souvenirs, ['纸星星']);
  assert.equal(current.step, null);
  assert.equal((await call('closeOuting', current.session)).ok, true);
});

test('时段改变、打烊、跨天草稿均拒绝旧单步，恢复后可按当前时段选择', async () => {
  const fixture = await boot();
  const { call, plan, move, request } = outingClient(fixture.world);
  await call('outingGo', { place: 'cafe' });
  const noon = await request('靠窗的位子', { consume: '拿铁' });
  fixture.setNow(at('2026-11-15T20:00:00+08:00'));
  assert.equal((await move(noon)).ok, false);
  assert.equal((await move(await request('吧台'))).ok, false);
  const late = await request('靠窗的位子');
  fixture.setNow(at('2026-11-15T22:00:00+08:00'));
  assert.equal((await plan()).step, null);
  assert.equal((await move(late)).ok, false);
  fixture.setNow(at('2026-11-16T10:00:00+08:00'));
  assert.equal((await move(noon)).ok, false);
  const paused = await plan();
  assert.equal(paused.step, null);
  assert.deepEqual(paused.draft.visited, []);
  assert.equal((await call('resume', paused.draft)).ok, true);
  assert.equal((await move(noon)).ok, false);
  assert.equal((await move(await request('吧台', { consume: '拿铁' }))).ok, true);
});

test('自建地点的收获不超过旧档可回读容量，超限不移动', async () => {
  const fixture = await boot();
  const { call, plan, move, request, selection, collect } = outingClient(fixture.world);
  const areas = Array.from({ length: 13 }, (_, index) => `展区${index}`);
  const souvenirs = areas.map((area) => area + '徽章');
  const photoSpots = areas.map((area) => area + '门口');
  const { venue } = await call('save', { name: '徽章馆', areas, souvenirs, photoSpots });
  await call('outingGo', { place: venue.id });
  for (const [index, area] of areas.entries()) {
    const result = await move(await request(area, { buy: souvenirs[index], photo: photoSpots[index] }));
    assert.equal(result.ok, index < 12, result.error);
  }
  const { step, session } = await plan();
  assert.deepEqual(step.areas, [areas[12]]);
  assert.deepEqual(step.buy, []);
  assert.deepEqual(step.photo, []);
  assert.equal((await collect(await selection({ buy: souvenirs[12] }))).ok, false);
  assert.equal((await collect(await selection({ photo: photoSpots[12] }))).ok, false);
  assert.equal(session.visited.length, 12);
  const { trip } = await call('closeOuting', session);
  assert.deepEqual(trip.souvenirs, souvenirs.slice(0, 12));
  assert.deepEqual(trip.photos, photoSpots.slice(0, 12));
});

test('outingGo 进门和续逛保存失败均回滚内存与磁盘', async () => {
  const events = [];
  const b = await boot({ host: { pushEvent: (event) => { events.push(event); } } });
  const invoke = (args) => b.world.webUi().invoke('outing', 'outingGo', [args]);
  const before = await readFile(b.world.stateFile(), 'utf8').catch(() => null);
  const obstruction = `${b.world.stateFile()}.tmp`;
  await mkdir(join(b.dir, 'fun'), { recursive: true });
  await mkdir(obstruction);
  assert.equal((await invoke({ place: 'amusement', steps: 3 })).ok, false);
  assert.equal(await readFile(b.world.stateFile(), 'utf8').catch(() => null), before);
  assert.equal((await b.world.webUi().invoke('outing', 'outingPlan', [])).session, null);
  assert.equal(events.length, 0);
  await rm(obstruction, { recursive: true });
  assert.equal((await invoke({ place: 'amusement', steps: 1 })).ok, true);
  const entered = await readFile(b.world.stateFile(), 'utf8');
  const session = (await b.world.webUi().invoke('outing', 'outingPlan', [])).session;
  await mkdir(obstruction);
  assert.equal((await invoke({ place: 'amusement', tripId: session.id, steps: 3 })).ok, false);
  assert.equal(await readFile(b.world.stateFile(), 'utf8'), entered);
  const after = (await b.world.webUi().invoke('outing', 'outingPlan', [])).session;
  assert.equal(after.id, session.id);
  assert.deepEqual(after.visited, session.visited);
  assert.equal(events.length, 1);
});

test('outingGo 保存后唤醒主会话，进门和续逛事件携带进度且不占用串行锁', { timeout: 5000 }, async () => {
  const events = [];
  const warnings = [];
  const b = await boot({ host: { log: { warn: (...args) => warnings.push(args) }, pushEvent: async (event, options) => {
    const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(event.meta.tripId, saved.session.id);
    events.push({ event, options });
    // 借用同一串行队列中的写操作，确认通知触发时锁已释放。
    const changed = await b.world.webUi().invoke('outing', 'save', [{ name: '通知测试地点' + events.length, desc: '收到出游通知。' }]);
    assert.notEqual(changed.ok, false, changed.error);
    return { ok: true };
  } } });
  const invoke = (args) => b.world.webUi().invoke('outing', 'outingGo', [args]);
  const entered = await invoke({ place: 'amusement' });
  assert.equal(entered.ok, true);
  assert.deepEqual(warnings, []);
  assert.equal(events.length, 1);
  const first = events[0].event;
  assert.deepEqual(events[0].options, { deliver: true, trigger: 'flush' });
  assert.equal(first.type, 'fun_outing_panel');
  assert.equal(first.source, b.world.id);
  assert.equal(first.senderKey, 'fun-outing');
  assert.equal(first.origin, 'internal');
  assert.equal(first.ts, new Date(at('2026-11-15T14:00:00+08:00')).toISOString());
  assert.equal(first.meta.placeId, 'amusement');
  assert.equal(first.meta.placeName, VENUES.find(({ id }) => id === 'amusement').name);
  assert.equal(first.meta.steps, 1);
  assert.equal(first.meta.continuing, false);
  assert.match(first.text, /只进门/);
  assert.match(first.text, /fun_wander.*fun_home.*回执记账/s);
  const continued = await invoke({ place: 'amusement', tripId: first.meta.tripId, steps: 3 });
  assert.equal(continued.ok, true);
  assert.deepEqual(warnings, []);
  assert.equal(events.length, 2);
  assert.deepEqual(events[1].options, { deliver: true, trigger: 'flush' });
  assert.equal(events[1].event.meta.continuing, true);
  assert.equal(events[1].event.meta.steps, 3);
  assert.equal(events[1].event.meta.tripId, first.meta.tripId);
  assert.ok(events[1].event.text.includes(`批量逛了 ${continued.batch.completed} 处`));
  for (const visit of continued.batch.visits) {
    assert.ok(events[1].event.text.includes(visit.area));
    if (visit.event) assert.ok(events[1].event.text.includes(visit.event));
  }
});

test('outingGo 尊重全局与单次通知开关，同时保存行程', async () => {
  for (const { cfg, notify, expected } of [
    { cfg: {}, expected: 1 },
    { cfg: { funPanelNotifyOnGo: false }, expected: 0 },
    { cfg: {}, notify: false, expected: 0 },
  ]) {
    const events = [];
    const b = await boot({ cfg, host: { pushEvent: (event) => events.push(event) } });
    const plan = await b.world.webUi().invoke('outing', 'outingPlan', []);
    assert.equal(plan.notifyOnGo, cfg.funPanelNotifyOnGo !== false);
    const result = await b.world.webUi().invoke('outing', 'outingGo', [{ place: 'amusement', steps: 1, ...(notify === undefined ? {} : { notify }) }]);
    assert.equal(result.ok, true, result.error);
    assert.equal(events.length, expected);
    assert.equal((await readFile(b.world.stateFile(), 'utf8')).includes('amusement'), true);
  }
});

test('fun_go autoHome 完成后回家归档；未开启时保留原行为', async () => {
  for (const args of [
    { place: 'amusement', steps: 2, autoHome: true, homeNote: '玩得很开心' },
    { place: 'amusement', steps: 1, autoHome: true },
  ]) {
    const b = await boot({ cfg: { funShareAfter: true } });
    const result = await b.tool('fun_go')(args);
    assert.equal(result.autoHomed, true, result.text);
    assert.match(result.text, /回家|到家/);
    assert.match(result.text, /feast_life_play/);
    const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(state.session, null);
    assert.ok((await b.world.webUi().invoke('book', 'list', [])).trips.some(({ id }) => id.startsWith(result.tripId)));
    if (args.homeNote) assert.match(result.text, /玩得很开心/);
  }
  for (const autoHome of [undefined, false]) {
    const b = await boot();
    const result = await b.tool('fun_go')({ place: 'amusement', steps: 1, ...(autoHome === undefined ? {} : { autoHome }) });
    assert.equal(result.autoHomed, undefined);
    assert.ok(JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session);
  }
  const b = await boot();
  await b.tool('fun_go')({ place: 'amusement', steps: 1 });
  const enteredSession = (await b.world.webUi().invoke('outing', 'outingPlan', [])).session;
  const failed = await b.tool('fun_go')({ place: 'amusement', tripId: enteredSession.id, steps: 2, autoHome: true, area: '不存在的项目' });
  assert.equal(failed.failed, true);
  assert.match(failed.text, /未自动回家/);
  assert.equal(JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session.id, enteredSession.id);
  const continued = await b.tool('fun_go')({ place: 'amusement', steps: 2, autoHome: true });
  assert.equal(continued.autoHomed, true, continued.text);
  assert.equal(continued.tripId, enteredSession.id);
  assert.equal(continued.batch.completed, 2);
  assert.equal(JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session, null);
});

test('不消费旧房间心愿，保留旧明信片与地点熟客度', async () => {
  const b = await boot();

  const first = await b.tool('fun_go')({ place: '海洋馆', autoHome: true });
  assert.equal(first.autoHomed, true, first.text);

  let book = await b.world.webUi().invoke('book', 'list', []);
  let trip = book.trips.find((item) => item.id.startsWith(first.tripId));
  assert.match(trip.postcard, /海洋馆/);
  assert.equal(trip.wishCompleted, false);
  const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  saved.trips[0].events[0] = '[postcard:wish] 旧版小心愿已经实现。';
  await b.world.stop();
  await writeFile(b.world.stateFile(), JSON.stringify(saved));
  await b.world.start({ log: { info() {}, warn() {} } });
  book = await b.world.webUi().invoke('book', 'list', []);
  trip = book.trips.find((item) => item.id.startsWith(first.tripId));
  assert.match(trip.postcard, /小心愿.*实现/);
  assert.equal(trip.wishCompleted, true);

  for (let count = 1; count < 5; count++) {
    const repeat = await b.tool('fun_go')({ place: '海洋馆', autoHome: true });
    assert.equal(repeat.autoHomed, true, repeat.text);
  }
  const place = (await b.world.webUi().invoke('places', 'list', [{ all: true }])).places.find((item) => item.name === '海洋馆');
  assert.equal(place.visitCount, 5);
  assert.equal(place.familiarity, '熟门熟路');
});

test('outingGo 缺少、拒绝或抛错的 pushEvent 不破坏已保存的出游状态', async () => {
  for (const pushEvent of [undefined, () => false, () => ({ ok: false }), () => { throw new Error('host failed'); }, async () => { throw new Error('host rejected'); }]) {
    const warnings = [];
    const b = await boot({ host: { pushEvent, log: { warn: (...args) => warnings.push(args) } } });
    const result = await b.world.webUi().invoke('outing', 'outingGo', [{ place: 'amusement', steps: 3 }]);
    assert.equal(result.ok, true, result.error);
    const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    const plan = await b.world.webUi().invoke('outing', 'outingPlan', []);
    assert.equal(saved.session.id, result.tripId);
    assert.equal(plan.session.id, result.tripId);
    assert.equal(saved.session.visited.length, result.batch.completed);
    assert.deepEqual(plan.session.visited.map(({ area, note }) => ({ area, note })), saved.session.visited.map(({ area, note }) => ({ area, note })));
    assert.equal(warnings.length, 1);
  }
});

test('出游回执保留行程正文与拍照参数，精简正文和配图提示分别限长', async () => {
  const fixtures = JSON.parse(await readFile(new URL('./fixtures/outing-receipts.json', import.meta.url), 'utf8'));
  for (const fixture of fixtures) {
    const venue = VENUES.find(({ id }) => id === fixture.place);
    const lengths = [];
    for (const funTerseReceipts of [undefined, false, true]) {
      const b = await boot({ cfg: { funShareAfter: true, funTasteFromFeast: true, funStoryEncounters: false,
        ...(funTerseReceipts === undefined ? {} : { funTerseReceipts }) } });
      const receipts = [];
      for (const [index, [name, args]] of fixture.calls.entries()) {
        const result = await b.tool(name)(args);
        assert.equal(result.failed, undefined, result.text);
        receipts.push(result.text);
        if (!funTerseReceipts) {
          let expected = fixture.receipts[index];
          if (name === 'fun_home') {
            const souvenir = fixture.calls[1][1].buy;
            expected = expected.replace('\n', `\n买回的纪念品（${souvenir}）已收进纪念册（可用 fun_journal view:"shelf" 查看）。\n`);
          }
          assert.equal(result.text, expected, `${fixture.place}/${name}`);
        }
        else {
          const lines = result.text.split('\n');
          const hints = lines.filter((line) => line.startsWith('主对话可选 imggen_draw'));
          assert.equal(hints.length, index === 0 ? 0 : 1);
          if (hints.length) {
            assert.ok(hints[0].length <= 70, hints[0]);
            assert.ok(hints[0].includes(`prompt=${venue.name}，在${fixture.calls[1][1].photo}留影`));
            assert.ok(hints[0].includes(`outfits=${venue.recommendedOutfit}`));
            if (venue.scene) assert.ok(hints[0].includes(`scene=${venue.scene}`));
            else assert.doesNotMatch(hints[0], /scene=/);
          }
          const body = lines.filter((line) => !hints.includes(line)).join('\n');
          assert.ok(body.length <= [120, 120, 150][index], `${fixture.place}/${name}: ${body.length}\n${body}`);
        }
      }
      if (funTerseReceipts) {
        for (const name of [...venue.areas, ...(venue.souvenirs ?? []), ...(venue.photoSpots ?? []), ...(venue.food?.items ?? [])]) {
          assert.ok(receipts[0].includes(name), `${fixture.place}: ${name}`);
        }
        assert.match(receipts[0], /能逛的：/);
        const args = fixture.calls[1][1];
        for (const name of [args.buy, args.photo, args.consume].filter(Boolean)) {
          assert.ok(receipts[1].includes(name), name);
          assert.ok(receipts[2].includes(name), name);
        }
      }
      lengths.push(receipts.map((receipt) => receipt.length));
    }
    console.log(`回执长度 ${fixture.place} 关=${lengths[1].join('/')} 开=${lengths[2].join('/')}`);
  }
});

test('fun_go steps:3 在同地点复用游逛，长短版均汇总三处和完整契约', async () => {
  for (const funTerseReceipts of [false, true]) {
    const b = await boot({ cfg: { funTerseReceipts } });
    const result = await b.tool('fun_go')({ place: 'amusement', steps: 3 });
    assert.equal(result.failed, undefined, result.text);
    assert.equal(result.batch.completed, 3);
    assert.equal(result.batch.remaining, 0);
    assert.equal(result.batch.stop, 'requested');
    assert.deepEqual(result.batch.visits.map(({ area }) => area), VENUES.find(({ id }) => id === 'amusement').areas.slice(0, 3));
    assert.match(result.text, /批量逛：3\/3，剩 0 步/);
    assert.match(result.text, /累计收获：/);
    assert.match(result.text, /下一处：鬼屋/);
    assert.match(result.text, /能逛的：.*小吃车/);
    assert.match(result.text, /纪念品：.*纪念币/);
    assert.ok(result.text.includes(result.tripId));
    const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
    assert.equal(saved.session.visited.length, 3);
    assert.equal(saved.session.placeId, 'amusement');
    assert.deepEqual(saved.session.souvenirs, []);
    assert.deepEqual(saved.session.photos, []);
    assert.deepEqual(saved.session.ate, []);
  }
});

test('fun_go 批量拒绝越界与写操作参数，逛完停止，已有收获如实汇总', async () => {
  const b = await boot();
  for (const steps of [0, 9, 1.5, '3', null]) {
    assert.equal((await b.tool('fun_go')({ place: 'cafe', steps })).failed, true);
  }
  for (const key of ['area', 'note', 'buy', 'photo', 'consume']) {
    for (const steps of [undefined, 1, 3]) {
      const denied = await b.tool('fun_go')({ place: 'cafe', ...(steps === undefined ? {} : { steps }), [key]: '拿铁' });
      assert.equal(denied.failed, true);
      assert.match(denied.text, /本次未执行/);
      assert.doesNotMatch(denied.text, /steps>1/);
    }
  }
  await assert.rejects(readFile(b.world.stateFile()), { code: 'ENOENT' });
  await b.tool('fun_go')({ place: 'cafe' });
  await b.tool('fun_wander')({ area: '靠窗的位子', buy: '一包挂耳', photo: '吧台前', consume: '拿铁' });
  const other = await b.tool('fun_go')({ place: 'amusement', steps: 3 });
  assert.equal(other.batch, undefined);
  const result = await b.tool('fun_go')({ place: 'cafe', steps: 8 });
  assert.equal(result.batch.completed, 4);
  assert.equal(result.batch.remaining, 4);
  assert.equal(result.batch.stop, 'exhausted');
  assert.equal(result.batch.nextArea, null);
  assert.deepEqual(result.batch.gains.buy, ['一包挂耳']);
  assert.deepEqual(result.batch.gains.photo, ['吧台前']);
  assert.equal(result.batch.gains.consume[0].item, '拿铁');
  assert.match(result.text, /买了一包挂耳.*吧台前.*喝了拿铁/);
  const again = await b.tool('fun_go')({ place: 'cafe', steps: 3 });
  assert.equal(again.batch.completed, 0);
  assert.equal(again.batch.stop, 'exhausted');
});

test('definition 的 create() 必须纯：不读盘、不建目录、不起定时器', async () => {
  const dir = await tempDir('fun-pure-');
  const w = funDefinition.create({ cfg: {}, dataDir: dir, timezone: TZ });
  assert.equal(typeof w, 'object');
  // 纯的意思：create 之后目录里什么都还没建。
  const { readdir } = await import('node:fs/promises');
  assert.deepEqual(await readdir(dir), []);
});

test('describe 不再声明事件：自己出门只是许可，叫醒归「鱼的每一天」', () => {
  assert.equal(funDefinition.describe.events.length, 0, 'fun.home.free 已随方案 B 的时段一起移除');
  assert.equal(funDefinition.id, 'fun');
  assert.equal(funDefinition.label, '从0开始的肥鱼大冒险');
  for (const t of funDefinition.describe.tools) {
    if (t.name === 'fun_place_save') {
      assert.match(t.description, /^新建或修改自建地点，不可改内置预设或删除；/);
      continue;
    }
    assert.ok(t.summary?.zh, `${t.name} 缺中文 summary`);
    assert.ok(t.summary?.en, `${t.name} 缺英文 summary`);
  }
});

test('故事公共查询工具已分离声明为只读', () => {
  const w = funDefinition.create({ cfg: { funStoryTextOn: true }, dataDir: process.cwd(), timezone: TZ });
  const names = w.tools().map((t) => t.name);
  for (const name of ['fun_story_places', 'fun_story_candidates', 'fun_story_detail', 'fun_story_current', 'fun_story_recap', 'fun_story_schedule']) {
    assert.ok(names.includes(name), `${name} missing`);
    const declaration = funDefinition.describe.tools.find((tool) => tool.name === name);
    assert.deepEqual(declaration?.tags, ['read', 'snapshot']);
  }
});

test('默认 14 件（文字通道开、作者闸关）；两个开关各自生效', () => {
  const noText = ['fun_go', 'fun_home', 'fun_journal', 'fun_place_save', 'fun_places', 'fun_story_candidates', 'fun_story_detail', 'fun_wander'];

  // 默认：文字通道开着（群友反馈聊天里要能玩），只藏作者工具。
  const def = funDefinition.create({ cfg: {}, dataDir: process.cwd(), timezone: TZ });
  const defNames = def.tools().map((t) => t.name);
  assert.equal(defNames.length, 14);
  for (const name of ['fun_story_start', 'fun_story_act', 'fun_story_places', 'fun_story_current', 'fun_story_recap', 'fun_story_schedule']) {
    assert.ok(defNames.includes(name), `默认应该有 ${name}`);
  }
  assert.ok(!defNames.includes('fun_story'), '作者工具默认不挂');

  // 关掉文字通道：保留 6 个非故事工具与 candidates / detail 两个故事查询。
  const off = funDefinition.create({ cfg: { funStoryTextOn: false }, dataDir: process.cwd(), timezone: TZ });
  assert.deepEqual(off.tools().map((t) => t.name).sort(), noText);
  assert.ok(!off.tools().some((t) => t.name === 'fun_story'), '作者工具仍不挂');

  // 关文字通道 + 开作者闸：9 件，作者工具回来、文字通道那批仍不在。
  const authorOnly = funDefinition.create({ cfg: { funStoryTextOn: false, funStoryAuthorInChat: true }, dataDir: process.cwd(), timezone: TZ });
  const authorNames = authorOnly.tools().map((t) => t.name);
  assert.equal(authorNames.length, 9);
  assert.ok(authorNames.includes('fun_story'));
  assert.ok(!authorNames.includes('fun_story_start'));

  // 作者闸也开：15 条声明全部暴露。
  const both = funDefinition.create({ cfg: { funStoryAuthorInChat: true }, dataDir: process.cwd(), timezone: TZ });
  assert.equal(both.tools().length, 15);
});

test('envPromptVars 不常驻完整地点清单，关闭时同样为空', async () => {
  const b = await boot();
  assert.equal(b.world.envPromptVars().fun_places_block, '');

  const off = makeWorld({ cfg: { ...DEFAULTS, funOn: false }, dataDir: b.dir, timezone: TZ });
  await off.start({ log: { info() {}, warn() {} } });
  assert.equal(off.envPromptVars().fun_places_block, '');
});

test('配置段缺键会被补齐（宿主 /api/config 不合并 defaults）', async () => {
  const dir = await tempDir('fun-cfg-');
  const persisted = [];
  const world = makeWorld({
    cfg: { enabled: true, funOn: true }, // 只给了两项
    dataDir: dir,
    timezone: TZ,
    persist: (patch) => { persisted.push(patch); },
  });
  await world.start({ log: { info() {}, warn() {} } });
  assert.equal(persisted.length, 1);
  assert.deepEqual(Object.keys(persisted[0]).sort(),
    ['funAskReport', 'funAutoCalls', 'funAutoOuting', 'funAutoSteps', 'funHomeAutoGo', 'funPanelNotifyOnGo', 'funSessionTTLMin', 'funShareAfter', 'funStoryAuthorInChat', 'funStoryAutoImageCadence', 'funStoryAutoImages', 'funStoryDM', 'funStoryDirect', 'funStoryDmModel', 'funStoryDmUrl', 'funStoryEncounters', 'funStoryFree', 'funStoryFreeTurns', 'funStoryImageSource', 'funStoryImages', 'funStoryNodeLimit', 'funStoryTextOn', 'funTasteFromFeast', 'funTerseReceipts']);
  assert.equal(persisted[0].funStoryEncounters, true);
  assert.equal(persisted[0].funStoryDirect, true);
  assert.equal(persisted[0].funAskReport, false);
  assert.equal(persisted[0].funShareAfter, false);
  assert.equal(persisted[0].funSessionTTLMin, 90);
  assert.equal(persisted[0].funAutoSteps, 20);
  assert.equal(persisted[0].funAutoCalls, 6);
  assert.equal(persisted[0].funStoryImages, false);
  assert.equal(persisted[0].funStoryDM, false);
  assert.equal(persisted[0].funStoryNodeLimit, 16);
  assert.equal(persisted[0].funStoryDmUrl, '');
  assert.equal(persisted[0].funStoryDmModel, '');
  assert.equal(persisted[0].funStoryImageSource, '');
  assert.equal(persisted[0].funTasteFromFeast, false);
  assert.equal(persisted[0].funHomeAutoGo, false, '旧名自动出门默认关');
  assert.equal(persisted[0].funAutoOuting, false, '新名自动出门默认关');
  assert.equal(persisted[0].funStoryFree, true, '自由模式默认开启');
  assert.equal(persisted[0].funStoryFreeTurns, 200, '自由模式默认软上限');
});

test('缺键补齐：盘上已有的值一个都不覆盖', async () => {
  const dir = await tempDir('fun-cfg2-');
  const persisted = [];
  const world = makeWorld({
    cfg: {
      enabled: true, funOn: false, funSessionTTLMin: 30, funTerseReceipts: false,
      funAskReport: true, funShareAfter: true, funTasteFromFeast: true, funHomeAutoGo: false, funAutoOuting: false, funStoryImages: false, funStoryDM: true,
      funStoryTextOn: true, funStoryFree: false, funStoryFreeTurns: 40, funAutoSteps: 20, funAutoCalls: 6,
      funStoryEncounters: false, funStoryDirect: false,
      funStoryAutoImages: true, funStoryAuthorInChat: false,
      funStoryNodeLimit: 16, funStoryDmUrl: '', funStoryDmModel: '', funStoryImageSource: '',
      funPanelNotifyOnGo: true, funStoryAutoImageCadence: 'segment',
    },
    dataDir: dir,
    timezone: TZ,
    persist: (patch) => { persisted.push(patch); },
  });
  await world.start({ log: { info() {}, warn() {} } });
  assert.deepEqual(persisted, [], '配置项都在，不该补任何东西');
});

test('fun_places：按开放时段排，正文带开没开和人多少', async () => {
  const b = await boot();
  const r = await b.tool('fun_places')({});
  assert.match(r.text, /这会儿 14:00/);
  assert.match(r.text, /开着/);
  assert.match(r.text, /人很多|人不少|人不多/);
  assert.doesNotMatch(r.text, /失败/);
  // 默认只排前几个，并提示能看全
  assert.match(r.text, new RegExp(`一共 ${VENUES.length} 处`));
});

test('fun_places all=true 列全所有场所，kind 能只看一类', async () => {
  const b = await boot();
  const all = await b.tool('fun_places')({ all: true });
  for (const v of VENUES) assert.ok(all.text.includes(v.name), `全列里应当有 ${v.name}`);
  assert.doesNotMatch(all.text, /一共 \d+ 处/, 'all 视图不该再提示「想看全的」');

  const indoor = await b.tool('fun_places')({ kind: '室内' });
  assert.match(indoor.text, /电影院|海洋馆|漫展/);
  assert.doesNotMatch(indoor.text, /爬山/, '「室内」不该列爬山');

  const named = await b.tool('fun_places')({ kind: '猫咖' });
  assert.match(named.text, /猫咖/);

  const bad = await b.tool('fun_places')({ kind: '月球' });
  assert.match(bad.text, /没有「月球」这一类/);
  // 筛不到时的提示要说清三档，不然她不知道还能填什么
  assert.match(bad.text, /吃饭喝东西/);
  assert.match(bad.text, /室内/);
});

test('详细推荐展示当前时段的样子，now 推荐保持精简', async () => {
  const b = await boot({ now: at('2026-11-15T06:30:00+08:00') });
  const dawn = await b.tool('fun_places')({ kind: '江边' });
  assert.match(dawn.text, /样子：江面上还压着一层薄雾，对岸的楼只剩下轮廓；/);
  assert.doesNotMatch(dawn.text, /样子：江边/);
  b.setNow(at('2026-11-15T22:00:00+08:00'));
  const night = await b.tool('fun_places')({ kind: '江边' });
  assert.match(night.text, /样子：江面变成一整块黑，只有对岸的灯和船的航灯在上面拖出线；/);
  assert.doesNotMatch(night.text, /薄雾/);
  const compact = await b.tool('fun_places')({ now: true });
  assert.doesNotMatch(compact.text, /样子：|现在能逛：/);
});

test('推荐样子取首句、去前缀、限长，缺描述不留空标签', () => {
  const service = new OutingService({ getTimezone: () => TZ, now: () => at('2026-11-15T14:00:00+08:00') });
  for (const [desc, expected] of [
    ['小屋：窗边有书。门外有人。', '窗边有书'],
    ['窗边有书！门外有人。', '窗边有书'],
    ['小屋：' + '木'.repeat(61) + '；门外有人。', '木'.repeat(59) + '…'],
    ['', ''],
  ]) {
    const pick = { venue: { name: '小屋', desc, hours: { open: '00:00', close: '23:59' } }, state: 'open', areas: [] };
    const line = service.recommendationLine(pick, true);
    assert.equal(line, `- 小屋（开着，人不少）；00:00–23:59${expected ? `；样子：${expected}` : ''}`);
    assert.equal(service.recommendationLine(pick, false), '- 小屋（开着，人不少）');
  }
});

test('kind 筛选三档都能用：大类 / 感受 / 正名', async () => {
  const b = await boot();
  const names = (r) => r.text.split('\n').filter((l) => l.startsWith('- '))
    .map((l) => l.split('（')[0].replace('- ', ''));

  // 「吃饭喝东西」这个大类要按 hasFood 判：夜市是 market 大类但也能吃，必须一起出来
  const eat = names(await b.tool('fun_places')({ kind: '吃饭喝东西' }));
  for (const must of ['咖啡店', '奶茶店', '餐厅', '夜市', '漫展']) {
    assert.ok(eat.includes(must), `「吃饭喝东西」应当包含 ${must}，实际：${eat.join('、')}`);
  }

  // 感受类：免费 / 一个人 / 便宜
  const free = names(await b.tool('fun_places')({ kind: '免费' }));
  assert.ok(free.includes('图书馆') && free.includes('江边'), `免费：${free.join('、')}`);
  const solo = names(await b.tool('fun_places')({ kind: '一个人' }));
  assert.ok(solo.length >= 2, `一个人的选项太少：${solo.join('、')}`);

  // 正名 + 细类词（0.1.3 时「咖啡」筛不到咖啡店，tags 补上了）
  const coffee = names(await b.tool('fun_places')({ kind: '咖啡' }));
  assert.deepEqual(coffee, ['咖啡店'], `「咖啡」应当只筛出咖啡店，实际：${coffee.join('、')}`);
});

test('完整一趟：进门 → 逛 → 买 → 拍照 → 回家，落盘且纪念册有记录', async () => {
  const b = await boot({ cfg: { funShareAfter: true } });
  const go = await b.tool('fun_go')({ place: '漫展', company: '小鱼' });
  assert.match(go.text, /进了漫展/);
  assert.match(go.text, /跟小鱼一起/);
  assert.match(go.text, /能逛的：/);
  assert.match(go.text, /纪念品：[^\n]*吧唧/);
  assert.match(go.text, /拍照点：海报墙前/);

  const w1 = await b.tool('fun_wander')({ area: '同人展台', buy: '吧唧', photo: '海报墙前' });
  assert.match(w1.text, /漫展 · 同人展台/);
  assert.match(w1.text, /买了：吧唧/);
  assert.match(w1.text, /拍了张照：海报墙前/);
  assert.doesNotMatch(w1.text, /还能买的：|还能拍的：|这儿能吃：/);

  b.setNow(at('2026-11-15T15:30:00+08:00'));
  const home = await b.tool('fun_home')({ note: '腿有点酸' });
  assert.match(home.text, /回家：这一趟在漫展/);
  assert.match(home.text, /买了吧唧/);
  assert.match(home.text, /scene 填「漫展」/);
  assert.match(home.text, /outfits 填「宅卫衣」/);
  assert.match(home.text, /feast_life_play/);
  assert.match(home.text, /跟主人说一句/);
  assert.match(home.text, /待了大约 90 分钟/);

  const saved = JSON.parse(await readFile(join(b.dir, 'fun', 'state.json'), 'utf8'));
  assert.equal(saved.session, null);
  assert.equal(saved.trips.length, 1);
  assert.equal(saved.trips[0].placeName, '漫展');
  assert.deepEqual(saved.trips[0].souvenirs, ['吧唧']);
});

test('回家回执里的 scene 名跟素材库对得上（水族馆 / 神社）', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  await b.tool('fun_wander')({ area: '海底隧道' });
  const home = await b.tool('fun_home')({});
  assert.match(home.text, /scene 填「水族馆」/);

  await b.tool('fun_go')({ place: '庙会' });
  await b.tool('fun_wander')({ area: '捞金鱼' });
  const home2 = await b.tool('fun_home')({});
  assert.match(home2.text, /scene 填「神社」/);
});

test('素材库里没有的场所，回家时一个字都不提 scene', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '电影院' });
  await b.tool('fun_wander')({ area: '影厅' });
  const home = await b.tool('fun_home')({});
  assert.match(home.text, /scene 不用填/);
  assert.match(home.text, /素材库里没有电影院这个场景/);
  // 绝不能出现「scene 填「电影院」」——那会让 imggen 提示「库里没找到」
  assert.doesNotMatch(home.text, /scene 填「电影院」/);
  // 但 outfits 的建议还在
  assert.match(home.text, /outfits 填「外出外套」/);
});

test('自填地点同样没有 scene：回家回执明说不用填', async () => {
  const b = await boot();
  await b.world.webUi('zh').invoke('places', 'save', [{
    name: '旧书店', areas: ['书架间'], recommendedOutfit: '通勤衬衫',
  }]);
  await b.tool('fun_go')({ place: '旧书店' });
  await b.tool('fun_wander')({ area: '书架间' });
  const home = await b.tool('fun_home')({});
  assert.match(home.text, /scene 不用填/);
  assert.doesNotMatch(home.text, /scene 填「旧书店」/);
});

test('没进门就逛 / 没在逛就回家：给提示不报错', async () => {
  const b = await boot();
  const wander = await b.tool('fun_wander')({});
  assert.match(wander.text, /还没进门/);
  assert.equal(wander.failed, undefined);

  const home = await b.tool('fun_home')({});
  assert.match(home.text, /没在逛/);
});

test('报了个不存在的地方：说清能去哪儿，不炸', async () => {
  const b = await boot();
  const r = await b.tool('fun_go')({ place: '月球' });
  assert.equal(r.failed, true);
  assert.match(r.text, /没听说过「月球」/);
  assert.match(r.text, /此刻开放推荐：游乐场 \/ 海洋馆 \/ 漫展/);
  assert.doesNotMatch(r.text, /庙会/);
});

test('已经在逛时再进门：不覆盖，提示先回家', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  const again = await b.tool('fun_go')({ place: '海洋馆' });
  assert.match(again.text, /已经在「漫展」逛着/);
  assert.equal(b.world.webUi().badges[0].value.startsWith('漫展'), true);
});

test('fun_ask_report 关掉后，回家不提记账和跟主人说话', async () => {
  const b = await boot({ cfg: { funAskReport: false } });
  await b.tool('fun_go')({ place: '游乐场' });
  await b.tool('fun_wander')({ area: '过山车' });
  const home = await b.tool('fun_home')({});
  assert.doesNotMatch(home.text, /feast_life_play 记一笔/);
  assert.doesNotMatch(home.text, /跟主人说一句/);
  // 但「发图该填什么」那句还在——那是联动，不是汇报。
  assert.match(home.text, /scene 填「游乐场」/);
});

test('逛遍所有项目之后再逛：提示差不多逛遍了', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  const CON_AREAS = 6;
  for (let i = 0; i < CON_AREAS; i += 1) {
    // 依次点名，避免随机
    await b.tool('fun_wander')({ area: ['同人展台', '企业馆', '舞台区', '排队的通道', '海报墙', '餐饮区'][i] });
  }
  const again = await b.tool('fun_wander')({});
  assert.ok(again.text.length > 0);
  assert.doesNotMatch(again.text, /失败/);
});

test('fun_start：给出推荐地点而不重复项目清单', async () => {
  const b = await boot();
  const r = await b.tool('fun_places')({ now: true });
  assert.match(r.text, /想现在就出门/);
  assert.match(r.text, /fun_go 进门/);
  assert.doesNotMatch(r.text, /过山车|鲸豚湾|捞金鱼/);
});

test('fun_view：空册子有话；逛完之后能查回来', async () => {
  const b = await boot();
  const empty = await b.tool('fun_journal')({ view: 'trips' });
  assert.match(empty.text, /纪念册还是空的/);

  await b.tool('fun_go')({ place: '海洋馆' });
  await b.tool('fun_wander')({ area: '鲸豚湾', buy: '鲸鱼挂件' });
  await b.tool('fun_home')({});
  const r = await b.tool('fun_journal')({ view: 'trips' });
  assert.match(r.text, /海洋馆/);
  assert.match(r.text, /买了鲸鱼挂件/);
});

test('串味的纪念品/拍照点会被拦下：海洋馆里买不到漫展的吧唧', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  const r = await b.tool('fun_wander')({ area: '鲸豚湾', buy: '吧唧', photo: '海报墙前' });
  assert.match(r.text, /「吧唧」不是海洋馆的东西，没记/);
  assert.match(r.text, /「海报墙前」不是海洋馆的拍照点，没记/);

  // 本地真有的照收
  const ok = await b.tool('fun_wander')({ area: '海底隧道', buy: '鲸鱼挂件', photo: '海底隧道正中间' });
  assert.match(ok.text, /买了：鲸鱼挂件/);
  assert.match(ok.text, /拍了张照：海底隧道正中间/);
  assert.doesNotMatch(ok.text, /不是海洋馆/);
});

test('漫展可原地喝四种饮品，回家摘要和落盘保留且默认不提 feast', async () => {
  for (const funTerseReceipts of [false, true]) {
    for (const item of ['瓶装水', '冰美式', '热奶茶', '运动饮料']) {
      const b = await boot({ cfg: { funTerseReceipts } });
      const go = await b.tool('fun_go')({ place: '漫展' });
      assert.match(go.text, /可喝：瓶装水、冰美式、热奶茶、运动饮料。/);
      const wander = await b.tool('fun_wander')({ area: '餐饮区', consume: item });
      assert.ok(wander.text.includes(`喝了：${item}。`), wander.text);
      const session = JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session;
      assert.equal(session.placeId, 'con');
      assert.deepEqual(session.ate.map(({ verb, item }) => ({ verb, item })), [{ verb: '喝', item }]);
      const home = await b.tool('fun_home')({});
      assert.ok(home.text.split('\n')[0].includes(`喝了${item}`), home.text);
      for (const result of [go, wander, home]) {
        assert.notEqual(result.failed, true, result.text);
        assert.doesNotMatch(result.text, /feast_/);
      }
      const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
      assert.equal(saved.session, null);
      assert.equal(saved.trips[0].placeId, 'con');
      assert.deepEqual(saved.trips[0].ate.map(({ verb, item }) => ({ verb, item })), [{ verb: '喝', item }]);
      assert.doesNotMatch(home.text, /买回的纪念品/);
    }
  }
});

test('纪念品回家明确收尾且架子可查，精简版和未购买不增加说明', async () => {
  for (const funTerseReceipts of [false, true]) {
    const b = await boot({ cfg: { funTerseReceipts }, now: at('2026-11-15T10:00:00+08:00') });
    await b.tool('fun_go')({ place: '旧货市场' });
    await b.tool('fun_wander')({ area: '旧书摊', buy: '一本旧书' });
    await b.tool('fun_wander')({ area: '磁带和唱片', buy: '一盘磁带' });
    const home = await b.tool('fun_home')({});
    assert.match(home.text, /买了一本旧书、一盘磁带/);
    if (funTerseReceipts) {
      assert.doesNotMatch(home.text, /买回的纪念品|fun_journal|摆件槽位/);
      assert.ok(home.text.length <= 150, home.text);
    } else {
      assert.ok(home.text.includes('买回的纪念品（一本旧书、一盘磁带）已收进纪念册（可用 fun_journal view:"shelf" 查看）。'), home.text);
    }
    const shelf = await b.tool('fun_journal')({ view: 'shelf' });
    assert.match(shelf.text, /一本旧书/);
    assert.match(shelf.text, /一盘磁带/);
    await b.tool('fun_go')({ place: '旧货市场' });
    const emptyHome = await b.tool('fun_home')({});
    assert.doesNotMatch(emptyHome.text, /买回的纪念品|摆件槽位/);
  }
});

test('吃喝：进门就说这儿有什么，逛的时候把味道交回给鱼的每一天', async () => {
  const b = await boot({ cfg: { funTasteFromFeast: true } });
  const go = await b.tool('fun_go')({ place: '奶茶店' });
  assert.match(go.text, /可喝：珍珠奶茶/);

  const w = await b.tool('fun_wander')({ area: '点单的档口', consume: '珍珠奶茶' });
  assert.match(w.text, /喝了：珍珠奶茶/);
  // 关键：把「去 feast 点一道」递到嘴边，而不是自己编味道
  assert.match(w.text, /feast_menu/);
  assert.match(w.text, /feast_eat/);
  assert.match(w.text, /九维口感/);
  // 并且明确说了没装时怎么办
  assert.match(w.text, /没装就只说/);
  // 绝不自称知道味道
  assert.doesNotMatch(w.text, /香浓|回甘|弹牙|顺滑/);
});

test('吃喝：这一处没有的那样会被拦下，不记', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '咖啡店' });
  const bad = await b.tool('fun_wander')({ area: '吧台', consume: '珍珠奶茶' });
  assert.match(bad.text, /「珍珠奶茶」不是咖啡店有的，没记/);
  assert.doesNotMatch(bad.text, /喝了：/);

  const ok = await b.tool('fun_wander')({ area: '靠窗的位子', consume: '拿铁' });
  assert.match(ok.text, /喝了：拿铁/);
});

test('吃喝：没有吃喝的地方填 consume 会被拦下', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  const r = await b.tool('fun_wander')({ area: '鲸豚湾', consume: '拿铁' });
  assert.match(r.text, /海洋馆没有能吃能喝的，没记/);
});

test('吃喝：回家那句话里会写喝了什么，但不写味道', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '餐厅' });
  await b.tool('fun_wander')({ area: '窗边的位子', consume: '一桌热菜' });
  const home = await b.tool('fun_home')({});
  assert.match(home.text, /一桌热菜/);
  assert.doesNotMatch(home.text, /香浓|回甘|弹牙|鲜嫩爽口/);
});

test('吃喝：同一样记一次，重复会标出来', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '咖啡店' });
  await b.tool('fun_wander')({ area: '吧台', consume: '美式' });
  const again = await b.tool('fun_wander')({ area: '书架角', consume: '美式' });
  assert.match(again.text, /美式 你这一趟已经.*过了/);
});

test('吃喝：面板数据带上 food，但不带味道', async () => {
  const b = await boot();
  const data = await b.world.webUi('zh').invoke('places', 'list', []);
  const cafe = data.places.find((p) => p.id === 'cafe');
  assert.ok(cafe.food, '咖啡店要带 food');
  assert.equal(cafe.food.verb, '喝');
  assert.ok(cafe.food.items.includes('拿铁'));
  // payload 里不能有味道字段：味道在鱼的每一天里
  assert.equal(cafe.food.taste, undefined);
  assert.equal(cafe.food.aroma, undefined);
  const aquarium = data.places.find((p) => p.id === 'aquarium');
  assert.equal(aquarium.food, null, '海洋馆没有 food');
});

test('时段气氛：同一处地方，不同时刻进门读到的是不同的描写', async () => {
  // 江边开 17.5 小时，是最能体现时段差异的一处。
  const dawn = await boot({ now: at('2026-11-15T06:30:00+08:00') });
  const goDawn = await dawn.tool('fun_go')({ place: '江边' });
  assert.match(goDawn.text, /进了江边（清早）/);
  assert.match(goDawn.text, /雾/);

  const night = await boot({ now: at('2026-11-15T22:00:00+08:00') });
  const goNight = await night.tool('fun_go')({ place: '江边' });
  assert.match(goNight.text, /进了江边（夜里）/);
  assert.match(goNight.text, /航灯|路灯/);

  assert.notEqual(goDawn.text, goNight.text, '清早和夜里不能是同一段话');
});

test('时段气氛：进门会告诉她这处换时间再来是另一副样子', async () => {
  const b = await boot({ now: at('2026-11-15T06:30:00+08:00') });
  const r = await b.tool('fun_go')({ place: '江边' });
  assert.match(r.text, /不同时段不一样/);
  assert.match(r.text, /清早/);
  assert.match(r.text, /夜里/);
});

test('时段气氛：没配阶段的场所照旧，一个字都不多', async () => {
  const b = await boot();
  const r = await b.tool('fun_go')({ place: '海洋馆' });
  assert.match(r.text, /进了海洋馆。/);
  assert.doesNotMatch(r.text, /不同时段不一样/);
  assert.ok(r.text.includes(VENUES.find((v) => v.id === 'aquarium').desc));
});

test('时段气氛：跨夜场所的深夜段能命中（夜市 00:30 = 快收了）', async () => {
  const b = await boot({ now: at('2026-11-15T00:30:00+08:00') });
  const r = await b.tool('fun_go')({ place: '夜市' });
  assert.match(r.text, /进了夜市（快收了）/);
  assert.match(r.text, /卷帘门|最后/);
});

test('时段气氛：可逛的项目随时段收窄（夜市快收时摊子变少）', async () => {
  const late = await boot({ now: at('2026-11-15T00:30:00+08:00') });
  const goLate = await late.tool('fun_go')({ place: '夜市' });
  const lateAreas = goLate.text.split('能逛的：')[1].split('\n')[0].replace('。', '').split('、');
  assert.ok(lateAreas.length < 6, `快收时的摊子应当变少，实际 ${lateAreas.length} 处`);
  assert.ok(lateAreas.includes('烧烤摊'));

  const peak = await boot({ now: at('2026-11-15T21:00:00+08:00') });
  const goPeak = await peak.tool('fun_go')({ place: '夜市' });
  const peakAreas = goPeak.text.split('能逛的：')[1].split('\n')[0].replace('。', '').split('、');
  assert.ok(peakAreas.length > lateAreas.length, '最热闹时候的摊子应当比快收时多');
});

test('时段气氛：逛的回执标题带上时段名', async () => {
  const b = await boot({ now: at('2026-11-15T06:30:00+08:00') });
  await b.tool('fun_go')({ place: '江边' });
  const w = await b.tool('fun_wander')({});
  assert.match(w.text.split('\n')[0], /江边（清早） · /);
});

test('去过的痕迹：第一次去一个字都不提', async () => {
  const b = await boot();
  const r = await b.tool('fun_go')({ place: '漫展' });
  assert.doesNotMatch(r.text, /来过/, '第一次去不该有「上次」的口气');
  assert.doesNotMatch(r.text, /还没去过/);
});

test('去过的痕迹：第二次去能说出上次逛了什么、买了什么', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  await b.tool('fun_wander')({ area: '同人展台', buy: '吧唧' });
  await b.tool('fun_home')({});

  // 隔天再去
  b.setNow(at('2026-11-16T15:00:00+08:00'));
  const r = await b.tool('fun_go')({ place: '漫展' });
  assert.match(r.text, /你之前来过这里 1 次/);
  assert.match(r.text, /上一次是昨天/);
  assert.match(r.text, /逛过同人展台/);
  assert.match(r.text, /买过吧唧/);
});

test('去过的痕迹：跨天之后纪念册还在（0.1.x 的 bug）', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  await b.tool('fun_wander')({ area: '鲸豚湾' });
  await b.tool('fun_home')({});

  // 换一天重新进世界（模拟跨天后启动）
  b.setNow(at('2026-11-18T10:00:00+08:00'));
  const r = await b.tool('fun_go')({ place: '海洋馆' });
  assert.match(r.text, /你之前来过这里 1 次/, '跨天不该把纪念册清空');
});

test('去过的痕迹：来过两次以上会点出「还没去过」的那几处', async () => {
  const b = await boot();
  for (const day of ['2026-11-13', '2026-11-14']) {
    b.setNow(at(`${day}T14:00:00+08:00`));
    await b.tool('fun_go')({ place: '漫展' });
    await b.tool('fun_wander')({ area: '同人展台' });
    await b.tool('fun_home')({});
  }
  b.setNow(at('2026-11-15T15:00:00+08:00'));
  const r = await b.tool('fun_go')({ place: '漫展' });
  assert.match(r.text, /还没去过：/);
  assert.match(r.text, /企业馆|舞台区|海报墙/, '要点出没逛过的地方');
  assert.doesNotMatch(r.text.split('还没去过：')[1].split('\n')[0], /同人展台/, '逛过的不能再列进「还没去过」');
});

test('去过的痕迹：只提这一处，别的场所的痕迹不算', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  await b.tool('fun_wander')({ area: '鲸豚湾' });
  await b.tool('fun_home')({});

  const r = await b.tool('fun_go')({ place: '漫展' });
  assert.doesNotMatch(r.text, /来过/, '漫展是第一次去，不该提海洋馆的历史');
});

test('去过的痕迹：同一天再来一次，说的是「今天已经来过」而不是「上一次是今天」', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  await b.tool('fun_wander')({ area: '鲸豚湾' });
  await b.tool('fun_home')({});

  b.setNow(at('2026-11-15T18:00:00+08:00'));
  const r = await b.tool('fun_go')({ place: '海洋馆' });
  assert.match(r.text, /今天你已经来过一次了/);
  assert.doesNotMatch(r.text, /上一次是今天/, '别复读');
});

test('游逛只返回本次事实，不重复历史次数', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  await b.tool('fun_wander')({ area: '鲸豚湾' });
  await b.tool('fun_home')({});

  b.setNow(at('2026-11-16T15:00:00+08:00'));
  await b.tool('fun_go')({ place: '海洋馆' });
  const w = await b.tool('fun_wander')({ area: '鲸豚湾' });
  assert.match(w.text, /海洋馆 · 鲸豚湾/);
  assert.doesNotMatch(w.text, /这处你之前来过/);
});

test('去过的痕迹：以前买过的东西，不会再抽到同一件小事件', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  await b.tool('fun_wander')({ area: '同人展台', buy: '吧唧' });
  await b.tool('fun_home')({});

  b.setNow(at('2026-11-16T15:00:00+08:00'));
  await b.tool('fun_go')({ place: '漫展' });
  // 连逛几次，一次都不该再出现「吧唧挑了半天」那条
  for (let i = 0; i < 6; i += 1) {
    b.setNow(at(`2026-11-16T15:1${i}:00+08:00`));
    const w = await b.tool('fun_wander')({});
    assert.doesNotMatch(w.text, /吧唧挑了半天/, `第 ${i + 1} 次仍抽到了买过的那件事`);
  }
});

test('fun_place_save 创建多项目住所，字段落盘且重启可用', { timeout: 5000 }, async () => {
  const b = await boot();
  const input = {
    name: '鱼的小家', desc: '有柔软沙发和书桌的小屋。', aliases: ['小鱼窝'], tags: ['室内', '家'], kind: 'home',
    hours: { open: '00:00', close: '23:59' }, crowd: 'quiet', recommendedOutfit: '居家服',
    areas: ['客厅', '书房', '厨房'], souvenirs: ['手绘书签'], photoSpots: ['窗台'], randomEvents: ['猫咪伸了个懒腰'],
    food: { verb: '喝', items: ['茶'] }, style: '温暖水彩', setHome: true,
  };
  const before = await b.world.webUi().invoke('locations', 'list', []);
  const saved = await b.tool('fun_place_save')(input);
  assert.equal(saved.ok, true, saved.text);
  assert.match(saved.place.id, /^user-/);
  assert.equal(saved.place.playable, true);
  assert.equal(saved.place.isHome, true);
  assert.equal(saved.homeId, saved.place.id);
  assert.ok(saved.revision > before.revision);
  assert.deepEqual(JSON.parse(saved.text).place, saved.place);
  for (const key of Object.keys(input).filter((key) => !['setHome', 'food'].includes(key))) {
    assert.deepEqual(saved.place[key], input[key], key);
  }
  assert.deepEqual(saved.place.food, { label: '喝的', ...input.food });
  const disk = JSON.parse(await readFile(join(b.dir, 'fun', 'venues.json'), 'utf8'));
  assert.deepEqual(disk.venues.find(({ id }) => id === saved.place.id).areas, input.areas);
  const original = await b.world.webUi().invoke('locations', 'list', []);
  await b.world.stop();
  const restarted = await boot({ dir: b.dir });
  const snapshot = await restarted.world.webUi().invoke('locations', 'list', []);
  assert.equal(snapshot.homeId, saved.place.id);
  assert.deepEqual(snapshot.places.find(({ id }) => id === saved.place.id),
    original.places.find(({ id }) => id === saved.place.id));
  assert.match((await restarted.tool('fun_places')({ all: true })).text, /鱼的小家/);
  assert.notEqual((await restarted.tool('fun_go')({ place: '小鱼窝' })).failed, true);
  assert.notEqual((await restarted.tool('fun_wander')({ area: '书房' })).failed, true);
  assert.notEqual((await restarted.tool('fun_home')({})).failed, true);
});

test('fun_place_save 部分编辑、画风、清空吃喝、住所切换及旧自建 ID', async () => {
  const b = await boot();
  const save = b.tool('fun_place_save');
  const first = await save({ name: '小屋', desc: '安静的小屋。', style: '铅笔画', food: { verb: '吃', items: ['面包'] }, setHome: true });
  const second = await save({ name: '树屋', desc: '枝叶环绕的树屋。', setHome: false });
  assert.equal(first.ok, true, first.text);
  assert.equal(second.ok, true, second.text);
  assert.equal(first.place.playable, false);
  assert.equal(second.homeId, first.place.id);
  const updated = await save({ id: second.place.id, areas: ['小吊床', '茶桌'], style: '水彩', setHome: true });
  assert.equal(updated.ok, true, updated.text);
  assert.equal(updated.place.playable, true);
  assert.equal(updated.place.desc, second.place.desc);
  assert.equal(updated.place.style, '水彩');
  assert.equal(updated.homeId, second.place.id);
  const cleared = await save({ id: first.place.id, food: null, style: '', setHome: false });
  assert.equal(cleared.ok, true, cleared.text);
  assert.equal(cleared.place.food, null);
  assert.equal(cleared.place.style, '');
  assert.equal(cleared.homeId, second.place.id);
  const styleOnly = await save({ id: first.place.id, style: '油画' });
  assert.equal(styleOnly.ok, true, styleOnly.text);
  assert.ok(styleOnly.revision > cleared.revision);
  const unplayable = await save({ id: second.place.id, areas: [] });
  assert.equal(unplayable.place.playable, false);
  const legacy = await b.world.webUi().invoke('places', 'save', [{ id: 'place-old-home', name: '旧家', desc: '旧书围绕的小屋。' }]);
  assert.equal(legacy.ok, true, legacy.error);
  const edited = await save({ id: legacy.venue.id, desc: '放满新书的小屋。', setHome: true });
  assert.equal(edited.ok, true, edited.text);
  assert.equal(edited.homeId, legacy.venue.id);
});

test('fun_place_save 拒绝预设、不存在及非法 ID，不能用扩展字段改预设或删除', async () => {
  const b = await boot();
  const before = await b.world.webUi().invoke('locations', 'list', []);
  const file = join(b.dir, 'fun', 'venues.json');
  const bytes = await readFile(file, 'utf8').catch(() => null);
  for (const args of [
    { id: VENUES[0].id, desc: '试图修改预设', setHome: true },
    { id: 'user-missing', name: '不能变成新建', desc: '小屋。', setHome: true },
    { id: 'place-missing', style: '水彩' }, { id: 'other', name: '小屋' },
    { id: '' }, { id: null }, { id: 1 }, { id: ' user-missing ' },
    { name: '小屋', desc: '小屋。', action: 'remove' },
    { name: '小屋', desc: '小屋。', playable: true },
    { name: '小屋', desc: '小屋。', scene: '虚构素材' },
    { name: '小屋', desc: '小屋。', relations: [] },
  ]) {
    const result = await b.tool('fun_place_save')(args);
    assert.equal(result.failed, true, JSON.stringify(args));
    assert.equal(result.ok, false);
    assert.ok(result.error);
  }
  assert.deepEqual(await b.world.webUi().invoke('locations', 'list', []), before);
  assert.equal(await readFile(file, 'utf8').catch(() => null), bytes);
});

test('fun_place_save 复用重名、文本和时段校验；无效补充字段在写入前拒绝', async () => {
  const b = await boot();
  const save = b.tool('fun_place_save');
  const first = await save({ name: 'My Home', desc: '温暖的小屋。' });
  assert.equal(first.ok, true, first.text);
  const before = await b.world.webUi().invoke('locations', 'list', []);
  const file = join(b.dir, 'fun', 'venues.json');
  const bytes = await readFile(file, 'utf8');
  for (const args of [
    {}, { name: '小屋' }, { desc: '温暖的小屋。' }, { name: '小屋', desc: ' ' },
    { name: '小屋', desc: 1 }, { name: '小屋', desc: '温暖的小屋。', setHome: 'true' },
    { name: '小屋', desc: '向东走三百米。' }, { name: '小屋', desc: '<script>小屋</script>' },
    { name: '小屋', desc: '温暖的小屋。', hours: { open: '25:00', close: '12:00' } },
    { name: 'My Home', desc: '另一个家。' }, { name: 'ＭＹ ＨＯＭＥ', desc: '另一个家。' },
    { name: VENUES[0].name, desc: '同名预设。' },
    { id: first.place.id, name: VENUES[0].name },
    { id: first.place.id, desc: '不应写入。', style: '坐标 1,2' },
    { id: first.place.id, desc: '不应写入。', style: 1 },
    { id: first.place.id, aliases: '错误类型' },
  ]) {
    const result = await save(args);
    assert.equal(result.failed, true, JSON.stringify(args));
    assert.ok(result.error);
  }
  assert.deepEqual(await b.world.webUi().invoke('locations', 'list', []), before);
  assert.equal(await readFile(file, 'utf8'), bytes);
  const results = await Promise.all([
    save({ name: '并发小屋', desc: '第一间小屋。' }), save({ name: '并发小屋', desc: '第二间小屋。' }),
  ]);
  assert.equal(results.filter(({ ok }) => ok).length, 1);
  assert.equal(results.find(({ failed }) => failed).code, 'NAME_CONFLICT');
});

test('fun_place_save 刷新故事查询缓存并使 WebUI 旧 revision 失效', async () => {
  const b = await boot();
  const query = b.tool('fun_story_places');
  assert.equal((await query({})).ok, true);
  assert.equal((await query({})).unchanged, true);
  const before = await b.world.webUi().invoke('locations', 'list', []);
  const saved = await b.tool('fun_place_save')({ name: '书屋', desc: '堆满书的屋子。' });
  assert.equal(saved.ok, true, saved.text);
  assert.notEqual((await query({})).unchanged, true);
  const stale = await b.world.webUi().invoke('locations', 'update', [{ id: saved.place.id, revision: before.revision, patch: { venue: { desc: '旧面板写入' } } }]);
  assert.equal(stale.code, 'STALE_LOCATION');
  assert.equal((await query({})).unchanged, true);
  const edited = await b.tool('fun_place_save')({ id: saved.place.id, desc: '添了书桌的小屋。', setHome: true });
  assert.equal(edited.ok, true, edited.text);
  assert.ok(edited.revision > saved.revision);
  assert.notEqual((await query({})).unchanged, true);
  assert.equal((await query({})).unchanged, true);
  const styled = await b.tool('fun_place_save')({ id: saved.place.id, style: '水彩' });
  assert.equal(styled.ok, true, styled.text);
  assert.notEqual((await query({})).unchanged, true);
});

test('自填地点：保存后能进门、能逛、能回家', async () => {
  const b = await boot();
  const saved = await b.world.webUi('zh').invoke('places', 'save', [{
    name: '巷子里的旧书店',
    desc: '木门，书堆到天花板。',
    hours: { open: '10:00', close: '20:00' },
    areas: ['书架之间', '柜台'],
    souvenirs: ['一本旧书'],
    photoSpots: ['柜台前'],
    tags: ['室内', '安静', '淘'],
  }]);
  assert.equal(saved.ok, true, saved.error);
  assert.ok(saved.venue.id.startsWith('user-'));

  const places = await b.tool('fun_places')({ all: true });
  assert.match(places.text, /巷子里的旧书店/);

  const go = await b.tool('fun_go')({ place: '旧书店' });
  assert.match(go.text, /进了巷子里的旧书店/);
  assert.match(go.text, /书架之间、柜台/);
  const wander = await b.tool('fun_wander')({ area: '柜台', buy: '一本旧书' });
  assert.match(wander.text, /买了：一本旧书/);
  const home = await b.tool('fun_home')({});
  assert.match(home.text, /巷子里的旧书店/);
  assert.match(home.text, /scene 不用填/, '自填地点没有素材库场景，不能编');

  // 落盘了
  const raw = JSON.parse(await readFile(join(b.dir, 'fun', 'venues.json'), 'utf8'));
  assert.equal(raw.venues.length, 1);
  assert.equal(raw.venues[0].name, '巷子里的旧书店');
});

test('自填地点：重启之后还在', async () => {
  const b = await boot();
  const saved = await b.world.webUi('zh').invoke('places', 'save', [{ name: '天台上的小桌椅', areas: ['栏杆边'] }]);
  assert.equal(saved.ok, true);
  await b.world.stop();

  const world2 = makeWorld({
    cfg: { ...DEFAULTS, enabled: true },
    dataDir: b.dir,
    timezone: TZ,
    now: () => at('2026-11-15T14:00:00+08:00'),
    random: () => 0,
  });
  await world2.start({ log: { info() {}, warn() {} } });
  const r = await world2.tools().find((t) => t.name === 'fun_places').handler({ all: true });
  assert.match(r.text, /天台上的小桌椅/);
  await world2.stop();
});

// B 阶段：预设可以改（写覆盖层），但**不能删**；新建自填仍不能撞预设正名。
const presetForm = (id, patch = {}) => {
  const v = VENUES.find((x) => x.id === id);
  return {
    id, name: v.name, aliases: v.aliases, tags: v.tags, desc: v.desc,
    recommendedOutfit: v.recommendedOutfit, crowd: v.crowd, hours: v.hours,
    areas: v.areas, souvenirs: v.souvenirs, photoSpots: v.photoSpots,
    randomEvents: v.randomEvents, ...(v.food ? { food: v.food } : {}), ...patch,
  };
};

test('B 阶段：预设能改，落的是稀疏覆盖层，且不能删', async () => {
  const b = await boot();
  const ui = b.world.webUi('zh').invoke.bind(b.world.webUi('zh'));

  const edit = await ui('places', 'save', [presetForm('con', { souvenirs: ['我自己写的吧唧'] })]);
  assert.equal(edit.ok, true, edit.error);
  let data = await ui('places', 'list', []);
  const con = data.places.find((p) => p.id === 'con');
  assert.deepEqual(con.souvenirs, ['我自己写的吧唧'], '改的字段生效');
  assert.equal(con.name, '漫展', '没改的字段仍来自预设');
  assert.equal(con.overridden, true, '面板要标出已改');
  assert.equal(data.overriddenCount, 1);
  assert.equal(data.total, VENUES.length, '改预设不会多出一处，也不会少一处');

  // 落盘形状：只有改过的字段，且带 id
  const raw = JSON.parse(await readFile(join(b.dir, 'fun', 'venues.json'), 'utf8'));
  assert.deepEqual(raw.overrides.con, {
    souvenirs: ['我自己写的吧唧'],
  }, '覆盖层仅含修改的纪念品');
  assert.deepEqual(raw.venues, [], '自填列表没动');

  // 预设删不掉
  const del = await ui('places', 'remove', [{ id: 'con' }]);
  assert.equal(del.ok, false);
  assert.match(del.error, /删不掉/);

  // 新建自填仍不能撞预设正名
  const dup = await ui('places', 'save', [{ name: '咖啡店', areas: ['x'] }]);
  assert.equal(dup.ok, false);
  assert.match(dup.error, /预设里的名字/);
});

test('B 阶段：编辑预设不能把名字/别名改成另一处预设的正名', async () => {
  const b = await boot();
  const ui = b.world.webUi('zh').invoke.bind(b.world.webUi('zh'));
  const bad = await ui('places', 'save', [presetForm('con', { name: '咖啡店' })]);
  assert.equal(bad.ok, false);
  assert.match(bad.error, /另一处预设的名字/);
});

test('B 阶段：预设改动重启后还在；恢复一处 / 恢复全部都回到预设', async () => {
  const b = await boot();
  const ui = b.world.webUi('zh').invoke.bind(b.world.webUi('zh'));
  await ui('places', 'save', [presetForm('con', { souvenirs: ['吧唧A'] })]);
  await ui('places', 'save', [presetForm('aquarium', { desc: '我改过的海洋馆' })]);
  assert.equal((await ui('places', 'list', [])).overriddenCount, 2);

  await b.world.stop();
  const world2 = makeWorld({
    cfg: { ...DEFAULTS, enabled: true }, dataDir: b.dir, timezone: TZ,
    now: () => at('2026-11-15T14:00:00+08:00'), random: () => 0,
  });
  await world2.start({ log: { info() {}, warn() {} } });
  const ui2 = world2.webUi('zh').invoke.bind(world2.webUi('zh'));
  let data = await ui2('places', 'list', []);
  assert.equal(data.overriddenCount, 2, '重启之后覆盖层还在');
  assert.deepEqual(data.places.find((p) => p.id === 'con').souvenirs, ['吧唧A']);

  const one = await ui2('places', 'reset', [{ id: 'con' }]);
  assert.equal(one.ok, true);
  data = await ui2('places', 'list', []);
  assert.equal(data.overriddenCount, 1);
  assert.equal(data.places.find((p) => p.id === 'con').overridden, false);
  assert.ok(data.places.find((p) => p.id === 'aquarium').desc.includes('我改过的'));

  const all = await ui2('places', 'resetAll', []);
  assert.equal(all.ok, true);
  assert.equal(all.cleared, 1);
  data = await ui2('places', 'list', []);
  assert.equal(data.overriddenCount, 0);
  assert.deepEqual(data.places.find((p) => p.id === 'aquarium').desc,
    VENUES.find((v) => v.id === 'aquarium').desc);
  await world2.stop();
});

test('B 阶段：预设升级照常生效——没改过的字段跟着新版预设走', async () => {
  const b = await boot();
  const ui = b.world.webUi('zh').invoke.bind(b.world.webUi('zh'));
  await ui('places', 'save', [presetForm('con', { souvenirs: ['我自己的吧唧'] })]);
  // 模拟预设升级：给漫展加一个新摊位（不改 mergeVenues 之外的东西，直接测纯函数）
  const { mergeVenues } = await import('../src/user-venues.js');
  const grown = VENUES.map((v) => (v.id === 'con' ? { ...v, areas: [...v.areas, '新加的摊位'] } : v));
  const raw = JSON.parse(await readFile(join(b.dir, 'fun', 'venues.json'), 'utf8'));
  const merged = mergeVenues(grown, raw.venues, raw.overrides);
  const con = merged.find((v) => v.id === 'con');
  assert.deepEqual(con.souvenirs, ['我自己的吧唧'], '用户改动优先');
  assert.ok(con.areas.includes('新加的摊位'), '没碰过的字段拿到预设的新内容');
});

test('B 阶段：自填地点与预设改动共存，互不串味', async () => {
  const b = await boot();
  const ui = b.world.webUi('zh').invoke.bind(b.world.webUi('zh'));
  const mine = await ui('places', 'save', [{ name: '我的小院', areas: ['藤椅'] }]);
  assert.equal(mine.ok, true);
  await ui('places', 'save', [presetForm('con', { souvenirs: ['吧唧B'] })]);

  const data = await ui('places', 'list', []);
  assert.equal(data.total, VENUES.length + 1);
  assert.equal(data.userVenueCount, 1);
  assert.equal(data.overriddenCount, 1);
  assert.deepEqual(data.places.find((p) => p.id === mine.venue.id).areas, ['藤椅']);
  assert.deepEqual(data.places.find((p) => p.id === 'con').souvenirs, ['吧唧B']);
});

test('自填地点：改自己的、删自己的都行', async () => {
  const b = await boot();
  const ui = b.world.webUi('zh').invoke.bind(b.world.webUi('zh'));
  const made = await ui('places', 'save', [{ name: '我的小院', areas: ['藤椅'] }]);
  assert.equal(made.ok, true);

  const edited = await ui('places', 'save', [{ id: made.venue.id, name: '我的小院', areas: ['藤椅', '花架'], souvenirs: ['一片叶子'] }]);
  assert.equal(edited.ok, true);
  let data = await ui('places', 'list', []);
  const mine = data.places.find((p) => p.name === '我的小院');
  assert.deepEqual(mine.allAreas, ['藤椅', '花架']);
  assert.deepEqual(mine.souvenirs, ['一片叶子']);
  assert.equal(data.userVenueCount, 1);

  const removed = await ui('places', 'remove', [{ id: made.venue.id }]);
  assert.equal(removed.ok, true);
  data = await ui('places', 'list', []);
  assert.equal(data.userVenueCount, 0);
  assert.equal(data.total, VENUES.length, '删掉之后回到纯预设');
});

test('自填地点：预设升级照常生效、用户改动优先', async () => {
  // 这一条直接测合并层：用户改了漫展的纪念品，预设后来加了新摊位。
  const { mergeVenues } = await import('../src/user-venues.js');
  const grown = VENUES.map((v) => (v.id === 'con' ? { ...v, areas: [...v.areas, '新加的摊位'] } : v));
  const merged = mergeVenues(grown, [{ id: 'con', souvenirs: ['我自己的吧唧'] }]);
  const con = merged.find((v) => v.id === 'con');
  assert.deepEqual(con.souvenirs, ['我自己的吧唧']);
  assert.ok(con.areas.includes('新加的摊位'));
  assert.equal(con.name, '漫展', '没写的字段仍来自预设');
});

test('鱼的开关：开着时吃喝回执指向 feast_menu / feast_eat', async () => {
  const b = await boot({ cfg: { funTasteFromFeast: true } });
  await b.tool('fun_go')({ place: '奶茶店' });
  const w = await b.tool('fun_wander')({ consume: '珍珠奶茶' });
  assert.match(w.text, /feast_menu/);
  assert.match(w.text, /feast_eat/);
  assert.match(w.text, /九维口感/);
});

test('鱼的开关：关掉后只说喝了什么，一个字都不提味道和 feast', async () => {
  const b = await boot({ cfg: { funTasteFromFeast: false } });
  const data = await b.world.webUi('zh').invoke('places', 'list', []);
  assert.equal(data.feast, false, '面板要能显示开关状态');

  await b.tool('fun_go')({ place: '奶茶店' });
  const w = await b.tool('fun_wander')({ consume: '珍珠奶茶' });
  assert.match(w.text, /喝了：珍珠奶茶/, '吃喝这件事照常记');
  assert.doesNotMatch(w.text, /feast_menu|feast_eat/);
  assert.doesNotMatch(w.text, /九维|口感|香气|余韵/);
  assert.doesNotMatch(w.text, /味道别自己编/);
});

test('鱼的开关：关掉也不影响别的回执（进门、回家照常）', async () => {
  const b = await boot({ cfg: { funTasteFromFeast: false, funShareAfter: true } });
  const go = await b.tool('fun_go')({ place: '奶茶店' });
  assert.match(go.text, /可喝：珍珠奶茶/, '能喝什么照常列');
  await b.tool('fun_wander')({ consume: '珍珠奶茶' });
  const home = await b.tool('fun_home')({});
  assert.match(home.text, /喝了珍珠奶茶/);
  assert.match(home.text, /feast_life_play/, '记账提醒跟这个开关无关');
});

test('挂太久会提醒回家，但不替她收', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  b.setNow(at('2026-11-15T16:00:00+08:00')); // 进门后 120 分钟 > 90
  const r = await b.tool('fun_wander')({});
  assert.match(r.text, /挂得有点久了/);
  assert.match(r.text, /fun_home/);
  assert.ok(!/回家：/.test(r.text));
  assert.ok(b.world.webUi().badges.some((x) => x.label === '正在逛'), '仍算在逛');
});

test('未完行程重启后可续逛，旧普通岔路自动跳过且不再锁住行程', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  b.setNow(at('2026-11-15T14:10:00+08:00'));
  await b.tool('fun_wander')({ area: '海底隧道' });
  const statePath = join(b.dir, 'fun', 'state.json');
  const legacy = JSON.parse(await readFile(statePath, 'utf8'));
  legacy.session.pendingChoice = { id: 'legacy-branch', event: '旧岔路', area: '海底隧道', prompt: '旧问题',
    options: [{ id: 'keep', label: '继续', result: '继续' }] };
  await writeFile(statePath, JSON.stringify(legacy, null, 2));
  const again = await boot({ dir: b.dir, now: at('2026-11-16T10:00:00+08:00') });
  const view = await again.tool('fun_journal')({ view: 'trips' });
  const data = await again.world.webUi().invoke('places', 'list', []);
  assert.equal(data.session, null);
  assert.equal(data.draft.stayedMin, 10);
  assert.equal(data.draft.visited[0].area, '海底隧道');
  assert.ok(view.text.includes(data.draft.id));
  assert.match((await again.tool('fun_wander')({})).text, /未逛完/);
  assert.equal((await again.tool('fun_go')({ place: '漫展' })).failed, true);
  assert.equal((await again.tool('fun_go')({ tripId: '旧行程' })).failed, true);
  const resumed = await again.tool('fun_go')({ tripId: data.draft.id });
  assert.match(resumed.text, /接着逛/);
  assert.equal(Object.hasOwn(data.draft, 'pendingChoice'), false);
  assert.equal(JSON.parse(await readFile(statePath, 'utf8')).notices.choiceDropped, '这一趟的岔路已跳过');
  again.setNow(at('2026-11-16T10:03:00+08:00'));
  assert.equal((await again.tool('fun_wander')({ area: '水母缸' })).failed, undefined);
  const home = await again.tool('fun_home')({});
  assert.match(home.text, /待了大约 13 分钟/);
  const trip = (await again.world.webUi().invoke('book', 'list', [])).trips[0];
  assert.deepEqual(trip.visited, ['海底隧道', '水母缸']);
  assert.deepEqual(trip.choices, []);
});

test('面板只读识别草稿，显式回家按原行程日期记入纪念册且不会重复', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  b.setNow(at('2026-11-15T14:10:00+08:00'));
  await b.tool('fun_wander')({ area: '同人展台', buy: '吧唧' });
  const before = await readFile(b.world.stateFile(), 'utf8');
  b.setNow(at('2026-11-16T10:00:00+08:00'));
  const { invoke } = b.world.webUi();
  const data = await invoke('places', 'list', []);
  assert.equal((await invoke('book', 'list', [])).trips.length, 0);
  assert.equal(await readFile(b.world.stateFile(), 'utf8'), before);
  assert.equal((await invoke('places', 'closeDraft', [{ id: 'wrong' }])).ok, false);
  assert.equal((await b.tool('fun_home')({})).failed, true);
  const results = await Promise.all([1, 2].map(() => invoke('places', 'closeDraft', [{ id: data.draft.id }])));
  assert.deepEqual(results.map((result) => result.ok), [true, false]);
  const { trips } = await invoke('book', 'list', []);
  assert.equal(trips.length, 1);
  assert.equal(trips[0].day, '2026-11-15');
  assert.equal(trips[0].stayedMin, 10);
  assert.deepEqual(trips[0].souvenirs, ['吧唧']);
  assert.equal((await invoke('places', 'list', [])).draft, null);
});

test('旧心愿字段仍可读取并原样保留，但不再进入推荐或管理界面', async () => {
  const initial = await boot({ now: at('2026-11-15T17:30:00+08:00') });
  const venue = VENUES.find((v) => v.name === '夜市');
  const phase = venue.phases[0];
  const later = venue.phases[1];
  const unavailable = venue.areas.find((a) => !phase.areas.includes(a));
  assert.ok(unavailable);
  await initial.world.stop();
  const statePath = join(initial.dir, 'fun', 'state.json');
  const legacy = JSON.parse(await readFile(statePath, 'utf8'));
  legacy.wishes = [{ id: 'legacy-phase-wish', placeId: venue.id, placeName: venue.name, type: 'phase', target: later.label,
    reason: '想看看夜里的摊灯', status: 'active', createdAt: '2026-11-15T09:00:00.000Z', updatedAt: '2026-11-15T09:00:00.000Z', completedAt: '' }];
  await writeFile(statePath, JSON.stringify(legacy, null, 2));
  const b = await boot({ dir: initial.dir, now: at('2026-11-15T17:30:00+08:00') });
  const list = await b.tool('fun_places')({ kind: '夜市' });
  assert.ok(list.text.includes(`现在能逛：${phase.areas.slice(0, 5).join('、')}`));
  assert.ok(!list.text.includes(unavailable));
  const data = await b.world.webUi().invoke('places', 'list', []);
  const card = data.places.find((p) => p.id === venue.id);
  assert.deepEqual(card.areas, phase.areas);
  assert.equal(Object.hasOwn(data, 'upcomingWish'), false);
  assert.equal(Object.hasOwn(card, 'wishReason'), false);
  assert.doesNotMatch(list.text, /心愿/);
  const book = await b.world.webUi().invoke('book', 'list', []);
  assert.equal(Object.hasOwn(book, 'wishes'), false);
  assert.equal((await b.world.webUi().invoke('book', 'wish', [{ action: 'add' }])).ok, false);
  await b.tool('fun_go')({ place: '夜市' });
  await b.tool('fun_wander')({ area: phase.areas[0] });
  await b.tool('fun_home')({});
  assert.deepEqual(JSON.parse(await readFile(statePath, 'utf8')).wishes, legacy.wishes);
});

test('跨午夜：夜市逛着过零点，这一趟不能丢', async () => {
  // 真会踩：夜市 17:30–01:00。23:50 进门，00:05 再逛，以前回「你还没进门呢」。
  const b = await boot({ now: at('2026-11-17T23:50:00+08:00') });
  await b.tool('fun_go')({ place: '夜市' });
  await b.tool('fun_wander')({});
  b.setNow(at('2026-11-18T00:05:00+08:00'));
  const r = await b.tool('fun_wander')({});
  assert.ok(!/还没进门/.test(r.text), '跨过午夜不该把正在逛的这一趟丢掉');
  assert.match(r.text, /夜市/);
  assert.doesNotMatch(r.text, /这一趟逛了/);
});

test('fun_wander：填一处这儿没有的地方，不编一个「逛了」', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  const r = await b.tool('fun_wander')({ area: '蹦极' });
  assert.match(r.text, /海洋馆没有「蹦极」这处/, '要么认这处，要么如实说没有，不能原样接受');
  assert.ok(!/海洋馆 · 蹦极/.test(r.text), '不能把库里没有的地方当标题');
  assert.match(r.text, /这会儿能逛的是：/);
  // 也不能记进这一趟
  const view = await b.tool('fun_journal')({ view: 'trips' });
  assert.ok(!/蹦极/.test(view.text), '没逛成的东西不该进纪念册');
});

test('fun_wander：时段收窄时说「这会儿还没开」，不是「没有这处」', async () => {
  // 夜市白天只开一半摊子；「糖水铺」是深夜才有的（见 phases 数据）。
  const b = await boot({ now: at('2026-11-15T11:00:00+08:00') });
  await b.tool('fun_go')({ place: '夜市' });
  const r = await b.tool('fun_wander')({ area: '深夜才有的摊' });
  assert.match(r.text, /夜市没有「深夜才有的摊」这处/);
});

test('fun_view 按需查询仍保留行程 ID 与回家备注', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  await b.tool('fun_wander')({ area: '同人展台' });
  await b.tool('fun_home')({ note: '今天人很多，但很开心' });
  const view = await b.tool('fun_journal')({ view: 'trips' });
  assert.match(view.text, /行程 ID：/);
  assert.match(view.text, /你记的：今天人很多，但很开心/);
});

test('同行的人进纪念册', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展', company: '阿岚' });
  await b.tool('fun_wander')({});
  await b.tool('fun_home')({});
  const view = await b.tool('fun_journal')({ view: 'trips' });
  assert.match(view.text, /跟阿岚一起/);
});

test('回家日期按本地时区存，早上 8 点前不会算成前一天', async () => {
  // 上海 06:20 回家：UTC 还是前一天 22:20。以前纪念册会标成 11-17。
  const b = await boot({ now: at('2026-11-18T06:20:00+08:00') });
  await b.tool('fun_go')({ place: '爬山' });
  await b.tool('fun_wander')({});
  await b.tool('fun_home')({});
  const book = await b.world.webUi('zh').invoke('book', 'list');
  assert.equal(book.trips[0].day, '2026-11-18', '要按本地日期，不是 UTC');
});

test('同一天早上再去：说「今天来过」，不是「上一次是昨天」', async () => {
  const b = await boot({ now: at('2026-11-18T06:20:00+08:00') });
  await b.tool('fun_go')({ place: '爬山' });
  await b.tool('fun_wander')({});
  await b.tool('fun_home')({});
  b.setNow(at('2026-11-18T07:10:00+08:00'));   // 同一天，一小时后
  const r = await b.tool('fun_go')({ place: '爬山' });
  assert.match(r.text, /今天你已经来过一次了/, '同一天要认成今天');
  assert.ok(!/上一次是昨天/.test(r.text), '不能把同一天早上说成昨天');
});

test('重启后同一趟还在（同一天）', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '庙会' });
  await b.tool('fun_wander')({ area: '抽签处' });

  const world2 = makeWorld({
    cfg: { ...DEFAULTS, enabled: true },
    dataDir: b.dir,
    timezone: TZ,
    now: () => at('2026-11-15T15:00:00+08:00'),
    random: () => 0,
  });
  await world2.start({ log: { info() {}, warn() {} } });
  const again = await world2.tools().find((t) => t.name === 'fun_home').handler({});
  assert.match(again.text, /回家：这一趟在庙会/);
});

test('简称购买与拍照按正名落盘，收藏进度和重复判断一致', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  const first = await b.tool('fun_wander')({ area: '纪念品店', buy: '鲸鱼', photo: '隧道正中间' });
  assert.match(first.text, /买了：鲸鱼挂件/);
  assert.match(first.text, /拍了张照：海底隧道正中间/);
  const again = await b.tool('fun_wander')({ area: '纪念品店', buy: '鲸鱼挂件', photo: '海底隧道正中间' });
  assert.match(again.text, /鲸鱼挂件 你之前已经买过了/);
  assert.match(again.text, /海底隧道正中间 已经拍过了/);
  await b.tool('fun_home')({});
  const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.deepEqual(saved.trips[0].souvenirs, ['鲸鱼挂件']);
  assert.deepEqual(saved.trips[0].photos, ['海底隧道正中间']);
  const { progressFor } = await import('../src/keepsakes.js');
  const progress = progressFor(VENUES.find((v) => v.id === 'aquarium'), saved.trips);
  assert.equal(progress.souvenirs.done, 1);
  assert.equal(progress.photos.done, 1);
});

test('名称解析精确优先、唯一简称归一、多义输入不猜', async () => {
  const { resolveName } = await import('../src/names.js');
  assert.equal(resolveName(['鲸鱼', '鲸鱼挂件'], '鲸鱼').name, '鲸鱼');
  assert.equal(resolveName(['鲸鱼挂件'], '鲸鱼').name, '鲸鱼挂件');
  assert.equal(resolveName(['鲸鱼挂件', '鲸鱼贴纸'], '鲸鱼').name, null);
  assert.deepEqual(resolveName(['鲸鱼挂件', '鲸鱼贴纸'], '鲸鱼').candidates, ['鲸鱼挂件', '鲸鱼贴纸']);
  assert.equal(resolveName([], '鲸鱼').name, null);
});

test('包含匹配不擅自选择多义物品，精确正名仍优先', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  const r = await b.tool('fun_wander')({ area: '纪念品店', photo: '前' });
  assert.match(r.text, /能对应多样/);
  assert.match(r.text.split('\n')[0], /photo 合法可选：海底隧道正中间、水母缸前、鲸豚湾的玻璃幕墙前/);
  const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.deepEqual(saved.session.photos, []);
});

test('吃喝简称统一为清单正名，同一趟不重复记', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '咖啡店' });
  const venue = VENUES.find((v) => v.id === 'cafe');
  const name = venue.food.items[0];
  await b.tool('fun_wander')({ consume: `一杯${name}` });
  await b.tool('fun_wander')({ consume: name });
  const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.deepEqual(saved.session.ate.map((a) => a.item), [name]);
});

test('自动和指定项目都不复活历史耗尽的事件池', async () => {
  const { writeFile } = await import('node:fs/promises');
  const b = await boot();
  const venue = VENUES.find((v) => v.id === 'aquarium');
  await b.tool('fun_go')({ place: venue.name });
  await b.tool('fun_home')({});
  const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  saved.trips[0].events = [...venue.randomEvents, ...venue.rareEvents];
  await b.world.stop();
  await writeFile(b.world.stateFile(), JSON.stringify(saved));
  const next = await boot({ dir: b.dir });
  await next.tool('fun_go')({ place: venue.name });
  const auto = await next.tool('fun_wander')({});
  const explicit = await next.tool('fun_wander')({ area: '纪念品店' });
  assert.doesNotMatch(auto.text, /——/);
  assert.doesNotMatch(explicit.text, /——/);
  const result = JSON.parse(await readFile(next.world.stateFile(), 'utf8'));
  assert.deepEqual(result.session.events, []);
});

test('旋转木马不抽到过山车体验，未购买不生成鲸鱼挂件收获', async () => {
  const b = await boot({ random: () => 0.12 });
  await b.tool('fun_go')({ place: '游乐场' });
  const r = await b.tool('fun_wander')({ area: '旋转木马' });
  assert.doesNotMatch(r.text, /过山车冲下去/);
  await b.tool('fun_home')({});
  await b.tool('fun_go')({ place: '海洋馆' });
  const shop = await b.tool('fun_wander')({ area: '纪念品店' });
  assert.doesNotMatch(shop.text, /最后挑了那个鲸鱼挂件/);
});

test('自动逛只记录一次项目一致事件，本次购买可以满足事件前置条件', async () => {
  const b = await boot({ random: () => 0 });
  await b.tool('fun_go')({ place: '游乐场' });
  await b.tool('fun_wander')({});
  let saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(saved.session.events.length, 1);
  await b.tool('fun_home')({});
  await b.tool('fun_go')({ place: '海洋馆' });
  // 纪念品店剩两个有效事件；0 选中有本次购买作依据的那条。
  const r = await b.tool('fun_wander')({ area: '纪念品店', buy: '鲸鱼' });
  assert.match(r.text, /最后挑了那个鲸鱼挂件/);
  saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(saved.session.events.length, 1);
  assert.deepEqual(saved.session.souvenirs, ['鲸鱼挂件']);
});

test('珍藏行程独立于40趟上限，取消珍藏不影响长期收藏', async () => {
  const b = await boot();
  for (let i = 0; i < 42; i += 1) {
    await b.tool('fun_go')({ place: '海洋馆' });
    await b.tool('fun_wander')({ area: '纪念品店', buy: '鲸鱼挂件' });
    await b.tool('fun_home')({ note: `第${i + 1}趟` });
  }
  let saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(saved.trips.length, 40);
  assert.equal(saved.collection.find((x) => x.name === '鲸鱼挂件').times, 42);
  const old = saved.trips.find((t) => t.note === '第3趟');
  assert.ok(old, '即将离开近期窗口的行程仍可珍藏');
  assert.equal((await b.tool('fun_journal')({ view: 'keepsake', id: old.id, keep: true })).failed, undefined);
  for (let i = 0; i < 2; i += 1) {
    await b.tool('fun_go')({ place: '海洋馆' });
    await b.tool('fun_home')({});
  }
  saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(saved.trips.length, 40);
  assert.ok(saved.keepsakeTrips.some((t) => t.id === old.id));
  const book = await b.world.webUi('zh').invoke('book', 'list', []);
  assert.ok(book.trips.some((t) => t.id === old.id && t.kept), `珍藏行程应仍可见：${JSON.stringify({ old: old.id, trips: book.trips.map((t) => ({ id: t.id, kept: t.kept, archived: t.archived })) })}`);
  const shelf = await b.world.webUi('zh').invoke('shelf', 'list', []);
  assert.equal(shelf.items.find((x) => x.name === '鲸鱼挂件').times, 42);
  await b.tool('fun_journal')({ view: 'keepsake', id: old.id, keep: false });
  saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(saved.keepsakeTrips.some((t) => t.id === old.id), false);
  assert.equal(saved.collection.find((x) => x.name === '鲸鱼挂件').times, 42);
});

test('心愿管理入口已收起，但旧 wishes 数据仍留在存档', async () => {
  const initial = await boot();
  await initial.world.stop();
  const statePath = join(initial.dir, 'fun', 'state.json');
  const legacy = JSON.parse(await readFile(statePath, 'utf8'));
  legacy.wishes = [{ id: 'legacy-wish', placeId: 'riverside', placeName: '江边', type: 'visit', target: '',
    reason: '想看看晚上的航灯', status: 'active', createdAt: '2026-11-15T05:00:00.000Z', updatedAt: '2026-11-15T05:00:00.000Z', completedAt: '' }];
  await writeFile(statePath, JSON.stringify(legacy, null, 2));
  const b = await boot({ dir: initial.dir });
  const names = b.world.tools().map((tool) => tool.name);
  assert.ok(!names.includes('fun_wish'));
  assert.ok(!names.includes('fun_wishes'));
  await b.tool('fun_journal')({ view: 'trips' });
  const saved = JSON.parse(await readFile(statePath, 'utf8'));
  assert.equal(saved.wishes[0].id, 'legacy-wish');
  assert.equal(saved.wishes[0].reason, '想看看晚上的航灯');
});

test('普通游逛的随机事件不生成旧待选项，也不再阻止继续游逛', async () => {
  const b = await boot({ random: () => 0 });
  await b.tool('fun_go')({ place: '海洋馆' });
  const first = await b.tool('fun_wander')({ area: '海底隧道' });
  assert.doesNotMatch(first.text, /choiceId|optionId|fun_choice/);
  const saved = JSON.parse(await readFile(join(b.dir, 'fun', 'state.json'), 'utf8'));
  assert.equal(saved.session.pendingChoice, null);
  assert.equal((await b.tool('fun_wander')({ area: '水母缸' })).failed, undefined);
  const after = JSON.parse(await readFile(join(b.dir, 'fun', 'state.json'), 'utf8'));
  assert.equal(after.session.pendingChoice, null);
  await b.tool('fun_home')({});
  const trip = JSON.parse(await readFile(join(b.dir, 'fun', 'state.json'), 'utf8')).trips[0];
  assert.deepEqual(trip.choices, []);
});

test('工具内部抛错也兜住：返回 failed 而不是炸掉整个世界', async () => {
  const b = await boot();
  // 传一个刚好在参数里会导致类型异常的坏值（对象当 count）。
  const r = await b.tool('fun_places')({ count: { evil: true } });
  assert.equal(r.failed, undefined, '坏参数应当被夹回默认值，不该失败');
  assert.match(r.text, /能去逛的/);
});

test('关闭等待正在提交的回家，不用旧状态覆盖行程记录', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  await b.tool('fun_wander')({ area: '同人展台' });
  const closing = b.tool('fun_home')({});
  await Promise.resolve();
  await b.world.stop();
  assert.match((await closing).text, /回家/);
  const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(saved.session, null);
  assert.equal(saved.draft, null);
  assert.equal(saved.trips.length, 1);
  assert.equal(saved.trips[0].visited[0].area, '同人展台');
});

test('保存续逛或草稿回家失败时仍保留原记录', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '漫展' });
  b.setNow(at('2026-11-16T10:00:00+08:00'));
  const data = await b.world.webUi().invoke('places', 'list', []);
  const before = await readFile(b.world.stateFile(), 'utf8');
  await mkdir(`${b.world.stateFile()}.tmp`);
  const resumed = await b.tool('fun_go')({ tripId: data.draft.id });
  assert.equal(resumed.failed, true);
  const closed = await b.tool('fun_home')({ draftId: data.draft.id });
  assert.equal(closed.failed, true);
  assert.equal(await readFile(b.world.stateFile(), 'utf8'), before);
  const after = await b.world.webUi().invoke('places', 'list', []);
  assert.equal(after.draft.id, data.draft.id);
  assert.equal(after.session, null);
  assert.equal((await b.world.webUi().invoke('book', 'list', [])).trips.length, 0);
});

test('webUi：没在逛时给场所数和灯；在逛时多一个正在逛的徽章', async () => {
  const b = await boot();
  const idle = b.world.webUi('zh');
  assert.equal(idle.label, '从0开始的肥鱼大冒险');
  assert.equal(idle.lamps[0].state, 'online');
  assert.ok(idle.config.length === 1);
  assert.ok(idle.promptDocs[0].path.endsWith('ENV_PROMPT.md'));
  assert.equal(idle.badges.length, 1);

  await b.tool('fun_go')({ place: '漫展' });
  const busy = b.world.webUi('zh');
  assert.equal(busy.badges[0].label, '正在逛');
  assert.match(busy.badges[0].value, /^漫展/);
  assert.match(busy.lamps[0].hint, /正在漫展逛/);
});

// ---------------------------------------------------------------------------
// C 版：地点就是场所（旧地点库并进 venues.json）
// ---------------------------------------------------------------------------

const legacyLibrary = (places, homeId) => ({
  version: 1, revision: 3,
  data: { places, extras: [], sources: [], homeId, defaultStyle: '' },
  recovery: null,
});

test('C 版迁移：旧地点库的地点和原 id 并进 venues，画风 / home / 关联不断', async () => {
  const dir = await tempDir('fun-migrate-');
  const libDir = join(dir, 'fun', 'place-library');
  await mkdir(libDir, { recursive: true });
  const bookId = 'place-11111111-1111-4111-8111-111111111111';
  const dockId = 'place-22222222-2222-4222-8222-222222222222';
  const places = [
    { id: bookId, name: '旧书店', desc: '巷子深处', kind: 'around', aliases: ['书店'], tags: ['室内'],
      style: '水彩', scene: '', relations: [], cover: '', coverFocus: null },
    { id: dockId, name: '旧码头', desc: '河边', kind: 'place', aliases: [], tags: [],
      style: '', scene: '码头', relations: [{ placeId: bookId, note: '常去' }], cover: '', coverFocus: null },
  ];
  await writeFile(join(libDir, 'library.json'), JSON.stringify(legacyLibrary(places, bookId)));
  await mkdir(join(dir, 'fun'), { recursive: true });
  await writeFile(join(dir, 'fun', 'venues.json'), JSON.stringify({ venues: [], overrides: {} }));

  const b = await boot({ dir });
  const ui = b.world.webUi('zh').invoke.bind(b.world.webUi('zh'));
  const stored = JSON.parse(await readFile(join(dir, 'fun', 'venues.json'), 'utf8'));
  assert.deepEqual(stored.venues.map((row) => row.id).sort(), [bookId, dockId].sort());
  assert.ok(stored.venues.every((row) => row.playable === false), '旧地点是地图上的点，不是能逛的场所');
  assert.equal(stored.venues.find((row) => row.id === bookId).name, '旧书店');

  const manifest = JSON.parse(await readFile(join(libDir, 'library.json'), 'utf8'));
  assert.deepEqual(manifest.data.places, [], '旧表搬空');
  assert.equal(manifest.data.homeId, bookId, 'home 不能断');
  assert.deepEqual(manifest.data.extras.find((row) => row.id === bookId).style, '水彩', '画风搬进 extras');
  assert.deepEqual(manifest.data.extras.find((row) => row.id === dockId).relations,
    [{ placeId: bookId, note: '常去' }], '关联原样保留');

  const snapshot = await ui('locations', 'list', []);
  const book = snapshot.places.find((row) => row.id === bookId);
  assert.equal(book.isHome, true);
  assert.equal(book.style, '水彩');
  assert.equal(book.playable, false);
  assert.ok(!(await ui('places', 'list', [])).places.some((row) => row.id === bookId), '不可玩不进去哪儿');
  // 「地点册」里能把它改成能逛的场所
  const edited = await ui('locations', 'update', [{ id: dockId, revision: snapshot.revision,
    patch: { venue: { areas: ['栈桥'] } } }]);
  assert.equal(edited.ok, true, edited.error);
  assert.ok((await ui('places', 'list', [])).places.some((row) => row.id === dockId), '填了能逛的就进哪儿');

  // 重启不重复迁移
  await b.world.stop();
  const b2 = await boot({ dir });
  const again = JSON.parse(await readFile(join(dir, 'fun', 'venues.json'), 'utf8'));
  assert.equal(again.venues.filter((row) => row.id === bookId).length, 1);
  await b2.world.stop();
});

test('C 版迁移：旧地点库读不出来时不迁、不覆盖 venues，保存被拦', async () => {
  const dir = await tempDir('fun-migrate-bad-');
  const libDir = join(dir, 'fun', 'place-library');
  await mkdir(libDir, { recursive: true });
  await writeFile(join(libDir, 'library.json'), 'not-json');
  await mkdir(join(dir, 'fun'), { recursive: true });
  const venues = JSON.stringify({ venues: [], overrides: {} });
  await writeFile(join(dir, 'fun', 'venues.json'), venues);

  const b = await boot({ dir });
  assert.equal(await readFile(join(dir, 'fun', 'venues.json'), 'utf8'), venues, '坏地点库不许动 venues');
  const saved = await b.world.webUi('zh').invoke('places', 'save', [{ name: '小院', areas: ['藤椅'] }]);
  assert.equal(saved.ok, false);
  assert.match(saved.error, /迁移失败|暂不允许保存地点/);
  await b.world.stop();
});

test('部分损坏的 state.json 不静默覆盖，所有读写入口明确报损坏且保留原字节，exportRoom 独立可用', async () => {
  const dir = await tempDir('fun-partial-damage-');
  const statePath = join(dir, 'fun', 'state.json');
  const roomDir = join(dir, 'fun', 'home');
  await mkdir(roomDir, { recursive: true });
  const now = at('2026-11-15T14:00:00+08:00');
  const legacyRoom = {
    version: 2,
    revision: 1,
    room: { activity: 'reading', since: now, source: 'panel', note: '旧备注', plan: '读书' },
    art: { background: '', characters: {}, hotspots: [], foreground: '', painting: '' },
    placements: {},
    updatedAt: now,
  };
  await writeFile(join(roomDir, 'room.json'), JSON.stringify(legacyRoom), 'utf8');

  // 复现报告场景：1 条有效行程 + 1 条缺 placeId 的行程 + collection 类型错误
  const damaged = JSON.stringify({
    day: '2026-11-15',
    trips: [
      { id: 't1', placeId: 'con', placeName: '漫展', souvenirs: ['吧唧'] },
      { id: 't2', placeName: '海洋馆', souvenirs: ['鲸鱼挂件'] },
    ],
    collection: {},
  }, null, 2);
  await writeFile(statePath, damaged, 'utf8');
  const beforeBytes = await readFile(statePath);

  const warnings = [];
  const b = await boot({ dir, now, host: { log: { info() {}, warn: (m) => warnings.push(m), error() {} } } });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /部分字段损坏.*trips\[1\].*placeId/);
  assert.match(warnings[0], /存档.*未改动/);

  const ui = b.world.webUi('zh');
  assert.equal(ui.storage[0].stat(), warnings[0]);

  // 所有依赖状态的聊天工具均报具体损坏原因，不假装空白或覆写
  for (const [name, args] of [
    ['fun_journal', { view: 'trips' }],
    ['fun_journal', { view: 'shelf' }],
    ['fun_journal', { view: 'keepsake' }],
    ['fun_go', { place: '漫展' }],
    ['fun_wander', {}],
    ['fun_home', {}],
    ['fun_story_current', {}],
    ['fun_story_recap', {}],
  ]) {
    const res = await b.tool(name)(args);
    assert.equal(res.ok, false, `${name} 应返回 ok:false`);
    assert.equal(res.failed, true, `${name} 应返回 failed:true`);
    assert.match(res.error, /部分字段损坏.*trips\[1\].*placeId/, name);
    assert.match(res.text, /存档.*未改动/, name);
  }

  // 不碰 state.json 的工具保持可用
  const placesRes = await b.tool('fun_places')({});
  assert.equal(placesRes.failed, undefined);
  assert.match(placesRes.text, /能去逛的/);
  const savePlaceRes = await b.tool('fun_place_save')({ name: '独立小屋', desc: '不受损坏存档影响的小屋。' });
  assert.equal(savePlaceRes.ok, true, savePlaceRes.text);

  // 所有依赖状态的面板接口均报具体损坏原因
  for (const [panel, method, args] of [
    ['journal', 'list', []],
    ['journal', 'list', [{ __panelSource: 'shelf' }]],
    ['journal', 'trip', [{ id: 't1' }]],
    ['journal', 'favorite', [{ id: 't1', keep: true }]],
    ['journal', 'keep', [{ id: 't1', keep: true }]],
    ['book', 'list', []],
    ['book', 'favorite', [{ id: 't1', keep: true }]],
    ['shelf', 'list', []],
    ['shelf', 'trip', [{ id: 't1' }]],
    ['places', 'history', [{ placeId: 'con' }]],
    ['outing', 'history', [{ placeId: 'con' }]],
    ['outing', 'outingGo', [{ place: 'amusement' }]],
    ['outing', 'outingStep', [{ place: 'aquarium', area: '水母缸' }]],
    ['outing', 'outingCollect', [{ place: 'aquarium', photo: '水母缸前' }]],
    ['outing', 'keepTrip', [{ id: 't1' }]],
    ['story', 'status', []],
  ]) {
    const res = await ui.invoke(panel, method, args);
    assert.equal(res.ok, false, `${panel}/${method} 应失败`);
    assert.equal(res.error, warnings[0], `${panel}/${method} 应返回具体损坏原因`);
  }
  const plan = await ui.invoke('outing', 'outingPlan', []);
  assert.equal(plan.available, false);
  assert.equal(plan.reason, warnings[0]);

  // journal/exportRoom 独立于出游存档，仍可正常导出旧房档
  const exported = await ui.invoke('journal', 'exportRoom', []);
  assert.equal(exported.ok, true, exported.error);
  assert.deepEqual(exported.room, legacyRoom);

  // 存储页清空同样被拒，绝不覆盖损坏存档
  await assert.rejects(() => ui.storage[0].clear(), /部分字段损坏.*trips\[1\].*placeId/);

  // stop() 同样跳过写盘，原字节一字未改
  await b.world.stop();
  assert.deepEqual(await readFile(statePath), beforeBytes);
});

test('仅 collection 字段类型损坏时也拒写保留原文件，而合法缺省的旧版存档正常读取与续用', async () => {
  // 1) trips 全合法但 collection 为 {}：仍识别损坏并保留原字节
  const badDir = await tempDir('fun-bad-collection-');
  const badPath = join(badDir, 'fun', 'state.json');
  await mkdir(join(badDir, 'fun'), { recursive: true });
  const badJson = JSON.stringify({
    day: '2026-11-15',
    trips: [{ id: 't1', placeId: 'con', placeName: '漫展', souvenirs: ['吧唧'] }],
    collection: {},
  });
  await writeFile(badPath, badJson, 'utf8');
  const badBytes = await readFile(badPath);
  const bad = await boot({ dir: badDir });
  const shelfRes = await bad.world.webUi('zh').invoke('shelf', 'list', []);
  assert.equal(shelfRes.ok, false);
  assert.match(shelfRes.error, /collection 不是数组/);
  await bad.world.stop();
  assert.deepEqual(await readFile(badPath), badBytes);

  // 2) 合法缺省旧档（缺 collection/keepsakeTrips/storyCanon/wishes/trash/party/draft/route 等，旧 exploration.places，旧普通 pendingChoice）正常加载
  const okDir = await tempDir('fun-legacy-ok-');
  const okPath = join(okDir, 'fun', 'state.json');
  await mkdir(join(okDir, 'fun'), { recursive: true });
  const now = at('2026-11-15T14:00:00+08:00');
  await writeFile(okPath, JSON.stringify({
    day: '2026-11-15',
    session: {
      placeId: 'aquarium',
      placeName: '海洋馆',
      enteredAt: now - 60000,
      pendingChoice: { id: 'old-branch', event: '旧岔路', options: [{ id: 'wait', label: '等一会儿', result: '等了' }] },
    },
    trips: [{ placeId: 'con', placeName: '漫展', souvenirs: ['吧唧'] }],
    exploration: { places: [{ placeId: 'con', visits: 1, areas: ['同人展台'] }] },
  }), 'utf8');
  const ok = await boot({ dir: okDir, now });
  const ui = ok.world.webUi('zh');
  assert.doesNotMatch(ui.storage[0].stat(), /损坏/);
  const book = await ui.invoke('book', 'list', []);
  assert.equal(book.ok, true);
  assert.equal(book.trips.length, 1);
  assert.equal(book.trips[0].placeId, 'con');
  const wander = await ok.tool('fun_wander')({ area: '海底隧道' });
  assert.equal(wander.failed, undefined);
  assert.match(wander.text, /海洋馆 · 海底隧道/);
  const home = await ok.tool('fun_home')({});
  assert.equal(home.failed, undefined);
  assert.match(home.text, /回家/);
});

test('子字段损坏（times / checkpoint.progress / free.facts / leftAt / storyReceipts）端到端拒写保原字节，exportRoom 独立成功', async (t) => {
  const now = at('2026-11-15T14:00:00+08:00');
  const legacyRoom = {
    version: 2,
    revision: 1,
    room: { activity: 'reading', since: now, source: 'panel', note: '旧备注', plan: '读书' },
    art: { background: '', characters: {}, hotspots: [], foreground: '', painting: '' },
    placements: {},
    updatedAt: now,
  };
  const cursor = { packId: 'story', revision: 'v1', nodeId: 'start', options: [], done: false };
  const cases = [
    ['检查点内的 triggered 为对象', /trips\[0\]\.storyRun\.checkpoints\[0\]\.progress\[0\]\.triggered/, {
      trips: [{ placeId: 'park', storyRun: {
        packId: 'story', revision: 'v1', title: '旅程',
        checkpoints: [{ id: 'cp', nodeId: 'start', progress: [{ ...cursor, triggered: { saved: ['start'] } }] }],
      } }],
    }],
    ['进行中的 triggered 含非法节点', /session\.storyProgress\[0\]\.triggered\[1\]/, {
      trips: [], session: { placeId: 'park', storyProgress: [{ ...cursor, triggered: ['start', 5] }] },
    }],
    ['collection[0].times 为对象', /collection\[0\]\.times/, {
      day: '2026-11-15',
      trips: [{ id: 't1', placeId: 'con', placeName: '漫展', enteredAt: now - 3600000, leftAt: now - 60000, souvenirs: ['吧唧'] }],
      collection: [{ placeId: 'con', placeName: '漫展', name: '吧唧', times: { old: 9 }, tripIds: ['t1'] }],
    }],
    ['trips[0].storyRun.checkpoints[0].progress 为对象', /trips\[0\]\.storyRun\.checkpoints\[0\]\.progress/, {
      day: '2026-11-15',
      trips: [{
        id: 't1', placeId: 'con', placeName: '漫展', enteredAt: now - 3600000, leftAt: now - 60000,
        storyRun: {
          packId: 'story_1', revision: 'r1', title: '测试故事',
          checkpoints: [{ id: 'cp1', nodeId: 'n1', progress: { old: 1 } }],
        },
      }],
    }],
    ['trips[0].storyRun.free.facts.item 为对象', /trips\[0\]\.storyRun\.free\.facts/, {
      day: '2026-11-15',
      trips: [{
        id: 't1', placeId: 'con', placeName: '漫展', enteredAt: now - 3600000, leftAt: now - 60000,
        storyRun: {
          packId: 'free_1', revision: 'r1', title: '自由故事',
          free: { turn: 1, facts: { item: { value: '卡片' } }, flags: {}, counters: {}, log: [{ narration: '桌上有张卡片。' }] },
        },
      }],
    }],
    ['trips[0].leftAt 为对象', /trips\[0\]\.leftAt/, {
      day: '2026-11-15',
      trips: [{ id: 't1', placeId: 'con', placeName: '漫展', enteredAt: now - 3600000, leftAt: { old: now - 60000 } }],
    }],
    ['storyReceipts[0] 结构损坏', /storyReceipts\[0\]/, {
      day: '2026-11-15',
      trips: [{ id: 't1', placeId: 'con', placeName: '漫展', enteredAt: now - 3600000, leftAt: now - 60000 }],
      storyReceipts: [{ key: 'bad', at: { old: 1 } }],
    }],
  ];

  for (const [label, fieldPattern, payload] of cases) {
    await t.test(label, async () => {
      const dir = await tempDir('fun-subfield-damage-');
      const statePath = join(dir, 'fun', 'state.json');
      const roomDir = join(dir, 'fun', 'home');
      await mkdir(roomDir, { recursive: true });
      await writeFile(join(roomDir, 'room.json'), JSON.stringify(legacyRoom), 'utf8');
      await writeFile(statePath, JSON.stringify(payload, null, 2), 'utf8');
      const beforeBytes = await readFile(statePath);

      const warnings = [];
      const b = await boot({ dir, now, host: { log: { info() {}, warn: (m) => warnings.push(m), error() {} } } });
      try {
        assert.equal(warnings.length, 1, `${label}: 启动应记录 1 条损坏告警`);
        assert.match(warnings[0], fieldPattern);
        assert.match(warnings[0], /存档.*未改动/);

        const ui = b.world.webUi('zh');
        assert.equal(ui.storage[0].stat(), warnings[0]);

        for (const [name, args] of [['fun_journal', { view: 'trips' }], ['fun_go', { place: '漫展' }]]) {
          const res = await b.tool(name)(args);
          assert.equal(res.ok, false, `${label}/${name} 应返回 ok:false`);
          assert.equal(res.failed, true, `${label}/${name} 应返回 failed:true`);
          assert.match(res.error, fieldPattern, `${label}/${name}`);
          assert.match(res.text, /存档.*未改动/, `${label}/${name}`);
        }

        await assert.rejects(() => ui.storage[0].clear(), fieldPattern);

        const exported = await ui.invoke('journal', 'exportRoom', []);
        assert.equal(exported.ok, true, exported.error);
        assert.equal(exported.format, 1);
        assert.deepEqual(exported.room, legacyRoom);
      } finally {
        await b.world.stop();
      }

      assert.deepEqual(await readFile(statePath), beforeBytes);
    });
  }
});

test('结构合法的过期 storyReceipts 与跨天超时 session 正常加载，自动裁剪过期回执并转为 draft', async () => {
  const dir = await tempDir('fun-expired-valid-');
  const statePath = join(dir, 'fun', 'state.json');
  await mkdir(join(dir, 'fun'), { recursive: true });

  const yesterday = at('2026-11-14T14:00:00+08:00');
  const now = at('2026-11-15T14:00:00+08:00');
  const sessionId = `con-${yesterday}`;
  const validWithExpired = {
    day: '2026-11-14',
    session: {
      id: sessionId,
      placeId: 'con',
      placeName: '漫展',
      enteredAt: yesterday,
      lastAt: yesterday + 10 * 60 * 1000,
      visited: [{ area: '同人展台', note: '很热闹', at: yesterday + 5 * 60 * 1000 }],
      souvenirs: ['吧唧'],
      photos: [],
      ate: [],
      events: [],
      choices: [],
      phases: [],
      branchSeen: [],
      storyProgress: [],
      timeline: [{ kind: 'enter', text: '进了漫展', at: yesterday }],
    },
    trips: [],
    storyReceipts: [{
      key: 'a'.repeat(43),
      digest: 'b'.repeat(43),
      at: now - 30 * 24 * 60 * 60 * 1000,
      action: 'move',
      actor: 'owner',
      runId: 'run-expired-1',
      stepId: 'step-1',
      revision: 'rev1',
      area: '旧木桥',
    }],
  };
  await writeFile(statePath, JSON.stringify(validWithExpired, null, 2), 'utf8');

  const warnings = [];
  const b = await boot({ dir, now, host: { log: { info() {}, warn: (m) => warnings.push(m), error() {} } } });
  const ui = b.world.webUi('zh');
  assert.deepEqual(warnings, []);
  assert.doesNotMatch(ui.storage[0].stat(), /损坏|未改动/);

  const places = await ui.invoke('places', 'list', []);
  assert.equal(places.session, null);
  assert.equal(places.draft?.id, sessionId);
  assert.equal(places.draft?.placeId, 'con');

  const journal = await b.tool('fun_journal')({ view: 'trips' });
  assert.equal(journal.failed, undefined);

  await b.world.stop();
  const saved = JSON.parse(await readFile(statePath, 'utf8'));
  assert.equal(saved.session, null);
  assert.equal(saved.draft?.id, sessionId);
  assert.deepEqual(saved.storyReceipts, []);
});

test('空闲退出、空闲珍藏与故事中退出遇磁盘损坏/丢失/外部变更均保留原件并回滚内存', async () => {
  // 1) 空闲退出：启动后磁盘被改为残缺 JSON，stop() 不覆盖
  {
    const dir = await tempDir('fun-idle-stop-');
    const b1 = await boot({ dir });
    await b1.tool('fun_go')({ place: '海洋馆' });
    await b1.tool('fun_home')({ note: '普通一趟' });
    await b1.world.stop();

    const b2 = await boot({ dir });
    const file = b2.world.stateFile();
    await writeFile(file, '{"trips":[');
    await b2.world.stop();
    assert.equal(await readFile(file, 'utf8'), '{"trips":[');
  }

  // 2) 空闲时珍藏（面板与工具）：磁盘损坏时拒写、保留原字节、内存回滚且 stop() 不写回
  for (const mode of ['panel', 'tool']) {
    const dir = await tempDir(`fun-idle-fav-${mode}-`);
    const b1 = await boot({ dir });
    await b1.tool('fun_go')({ place: '海洋馆' });
    await b1.tool('fun_home')({ note: '待珍藏' });
    const tripId = (await b1.world.webUi().invoke('book', 'list', [])).trips[0].id;
    await b1.world.stop();

    const b2 = await boot({ dir });
    const file = b2.world.stateFile();
    const corrupt = '{"trips":[{"bad"';
    await writeFile(file, corrupt);
    const res = mode === 'panel'
      ? await b2.world.webUi().invoke('journal', 'favorite', [{ id: tripId, keep: true }])
      : await b2.tool('fun_journal')({ view: 'keepsake', id: tripId, keep: true });
    assert.equal(mode === 'panel' ? res.ok : !res.failed, false);
    assert.match(mode === 'panel' ? res.error : res.text, /存档.*变化.*已损坏/);
    assert.equal(await readFile(file, 'utf8'), corrupt);
    // 重试与退出均拒绝覆写
    await b2.world.stop();
    assert.equal(await readFile(file, 'utf8'), corrupt);
  }

  // 3) 故事进行中磁盘损坏：推进与 stop() 均保留原件
  {
    const dir = await tempDir('fun-story-stop-');
    const b = await boot({ dir, now: at('2026-11-15T14:00:00+08:00') });
    const status = await b.world.webUi().invoke('story', 'status', [{}]);
    const card = status.catalog.find((c) => c.id === 'bridge-echo-solo');
    assert.ok(card?.available);
    const started = await b.world.webUi().invoke('story', 'start', [{ packId: card.id, revision: card.revision, startStamp: status.startStamp }]);
    assert.equal(started.ok, true, started.error);
    const file = b.world.stateFile();
    const corrupt = '{"session":{"storyRun":';
    await writeFile(file, corrupt);
    const moved = await b.world.webUi().invoke('story', 'move', [{ tripId: started.trip.id, stamp: started.trip.stamp }]);
    assert.equal(moved.ok, false);
    assert.match(moved.error, /存档.*变化.*已损坏/);
    assert.equal(await readFile(file, 'utf8'), corrupt);
    await b.world.stop();
    assert.equal(await readFile(file, 'utf8'), corrupt);
  }

  // 4) 加载后磁盘被删除：拒写提示丢失，stop() 不重建覆盖
  {
    const dir = await tempDir('fun-deleted-after-load-');
    const b1 = await boot({ dir });
    await b1.tool('fun_go')({ place: '公园' });
    await b1.tool('fun_home')({});
    await b1.world.stop();

    const b2 = await boot({ dir });
    const file = b2.world.stateFile();
    await rm(file);
    const attempt = await b2.tool('fun_go')({ place: '海洋馆' });
    assert.equal(attempt.failed, true);
    assert.match(attempt.text, /存档.*变化.*已丢失/);
    await assert.rejects(readFile(file), { code: 'ENOENT' });
    await b2.world.stop();
    await assert.rejects(readFile(file), { code: 'ENOENT' });
  }

  // 5) 初次不存在，运行期间外部写入合法或坏档：本实例首次写与 stop() 均保留外部文件
  for (const externalContent of ['{"broken', JSON.stringify(newState('2026-11-15'), null, 2)]) {
    const dir = await tempDir('fun-external-create-');
    const b = await boot({ dir });
    const file = b.world.stateFile();
    await mkdir(join(dir, 'fun'), { recursive: true });
    await writeFile(file, externalContent);
    const attempt = await b.tool('fun_go')({ place: '海洋馆' });
    assert.equal(attempt.failed, true);
    assert.match(attempt.text, /存档.*变化/);
    assert.equal(await readFile(file, 'utf8'), externalContent);
    await b.world.stop();
    assert.equal(await readFile(file, 'utf8'), externalContent);
  }

  // 6) 同实例并发请求串行一致；两实例先后写入冲突保护，重启读取先写实例数据
  {
    const dir = await tempDir('fun-concurrent-and-two-');
    const a = await boot({ dir });
    await a.tool('fun_go')({ place: '海洋馆' });
    await a.tool('fun_home')({ note: '并发基准' });
    const tripId = (await a.world.webUi().invoke('book', 'list', [])).trips[0].id;
    const [r1, r2] = await Promise.all([
      a.world.webUi().invoke('journal', 'favorite', [{ id: tripId, keep: true }]),
      a.world.webUi().invoke('journal', 'favorite', [{ id: tripId, keep: false }]),
    ]);
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    const diskAfterConcurrent = JSON.parse(await readFile(a.world.stateFile(), 'utf8'));
    assert.equal(diskAfterConcurrent.keepsakeTrips.length, 0);

    // 另一实例启动并在磁盘提交新行程；实例 a 不知情地写入与 stop() 均被拦截
    const b = await boot({ dir });
    await b.tool('fun_go')({ place: '咖啡店' });
    await b.tool('fun_wander')({ area: '靠窗的位子' });
    await b.tool('fun_home')({ note: '实例 B 提交' });
    await b.world.stop();
    const bBytes = await readFile(a.world.stateFile(), 'utf8');

    const conflict = await a.world.webUi().invoke('journal', 'favorite', [{ id: tripId, keep: true }]);
    assert.equal(conflict.ok, false);
    assert.match(conflict.error, /存档.*变化.*外部修改/);
    assert.equal(await readFile(a.world.stateFile(), 'utf8'), bBytes);
    await a.world.stop();
    assert.equal(await readFile(a.world.stateFile(), 'utf8'), bBytes);

    const restarted = await boot({ dir });
    const notes = (await restarted.world.webUi().invoke('book', 'list', [])).trips.map((t) => t.note);
    assert.deepEqual(notes, ['实例 B 提交', '并发基准']);
    await restarted.world.stop();
  }
});

test('06：地点编辑整组先校验再提交，校验或后续文件保存失败时名称、画风、关联、版本与磁盘全部回滚', async (t) => {
  const b = await boot();
  const ui = b.world.webUi('zh');
  const loc = (method, payload = {}) => ui.invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const init = await loc('list');
  const created = await loc('create', { revision: init.revision, input: { name: '白鹭书屋', desc: '安静的旧书屋', areas: ['书架'] } });
  assert.equal(created.ok, true, created.error);
  const placeId = created.place.id;
  const venueFile = join(b.dir, 'fun', 'venues.json');
  const libFile = join(b.dir, 'fun', 'place-library', 'library.json');
  const beforeSnap = await loc('list');
  const beforeVenueBytes = await readFile(venueFile, 'utf8');
  const beforeLibBytes = await readFile(libFile, 'utf8');

  // 1) 同时改名、改画风并传非法关联（方向词）-> 整组拒绝，名称/画风/关联/revision/磁盘均不变
  const failed = await loc('update', {
    id: placeId,
    revision: beforeSnap.revision,
    patch: {
      venue: { name: '白鹭新馆' },
      style: '水彩插画',
      relations: [{ placeId: 'park', note: '向北走' }],
    },
  });
  assert.equal(failed.ok, false);
  const afterFail = await loc('list');
  assert.equal(afterFail.revision, beforeSnap.revision, '校验失败后 revision 不能递增');
  assert.equal(afterFail.places.find((p) => p.id === placeId).name, '白鹭书屋');
  assert.equal(afterFail.places.find((p) => p.id === placeId).style, '');
  assert.deepEqual(afterFail.places.find((p) => p.id === placeId).relations, []);
  assert.equal(await readFile(venueFile, 'utf8'), beforeVenueBytes);
  assert.equal(await readFile(libFile, 'utf8'), beforeLibBytes);

  // 重启后仍为原名称与原版本
  await b.world.stop();
  const restarted = await boot({ dir: b.dir });
  const rLoc = (method, payload = {}) => restarted.world.webUi('zh').invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const rSnap = await rLoc('list');
  assert.equal(rSnap.revision, beforeSnap.revision);
  assert.equal(rSnap.places.find((p) => p.id === placeId).name, '白鹭书屋');

  // 2) 模拟后续 library.json 保存失败 -> 名称、画风、关联、revision、内存和磁盘全部回滚
  const origRename = fsPromises.rename;
  const mock = t.mock.method(fsPromises, 'rename', async (from, to) => {
    if (to === libFile) throw Object.assign(new Error('模拟 library.json 保存失败'), { code: 'EACCES' });
    return origRename(from, to);
  });
  syncBuiltinESMExports();
  try {
    const saveFail = await rLoc('update', {
      id: placeId,
      revision: rSnap.revision,
      patch: {
        venue: { name: '不应落盘的馆名' },
        style: '水彩插画',
        relations: [{ placeId: 'park', note: '常顺路过去' }],
      },
    });
    assert.equal(saveFail.ok, false);
  } finally {
    mock.mock.restore();
    syncBuiltinESMExports();
  }
  const afterSaveFail = await rLoc('list');
  assert.equal(afterSaveFail.revision, beforeSnap.revision);
  assert.equal(afterSaveFail.places.find((p) => p.id === placeId).name, '白鹭书屋');
  assert.equal(afterSaveFail.places.find((p) => p.id === placeId).style, '');
  assert.deepEqual(afterSaveFail.places.find((p) => p.id === placeId).relations, []);
  assert.equal(await readFile(venueFile, 'utf8'), beforeVenueBytes);
  assert.equal(await readFile(libFile, 'utf8'), beforeLibBytes);
  await restarted.world.stop();
});

test('07：单个与全部恢复预设均递增 revision 使旧面板过期，保存失败回滚且刷新后合法请求可成功', async (t) => {
  const b = await boot();
  const ui = b.world.webUi('zh');
  const loc = (method, payload = {}) => ui.invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const venueFile = join(b.dir, 'fun', 'venues.json');
  const libFile = join(b.dir, 'fun', 'place-library', 'library.json');

  // 先修改两处预设（cafe、park）
  let snap = await loc('list');
  let res = await loc('update', { id: 'cafe', revision: snap.revision, patch: { venue: { desc: '改过的咖啡店描述' } } });
  assert.equal(res.ok, true, res.error);
  res = await loc('update', { id: 'park', revision: res.revision, patch: { venue: { desc: '改过的公园描述' } } });
  assert.equal(res.ok, true, res.error);
  const staleBeforeSingleReset = res.revision;

  // 1) 单个恢复预设（通过真实 outing + __panelSource:'locations'）-> revision 递增，旧面板提交报 STALE_LOCATION
  const singleReset = await loc('reset', { id: 'cafe', revision: staleBeforeSingleReset });
  assert.equal(singleReset.ok, true, singleReset.error);
  assert.ok(singleReset.revision > staleBeforeSingleReset, '单个恢复预设必须递增 revision');
  const staleAttempt1 = await loc('update', { id: 'cafe', revision: staleBeforeSingleReset, patch: { venue: { desc: '旧面板覆盖' } } });
  assert.equal(staleAttempt1.ok, false);
  assert.equal(staleAttempt1.code, 'STALE_LOCATION');
  assert.equal((await loc('list')).places.find((p) => p.id === 'cafe').overridden, false);

  // 2) 全部恢复预设前，模拟 library.json 保存失败 -> venues.json 覆盖层与 revision 全部回滚
  const beforeFailRevision = singleReset.revision;
  const beforeFailVenues = await readFile(venueFile, 'utf8');
  const beforeFailLib = await readFile(libFile, 'utf8');
  const origRename = fsPromises.rename;
  const mock = t.mock.method(fsPromises, 'rename', async (from, to) => {
    if (to === libFile) throw Object.assign(new Error('模拟 resetAll revision 写入失败'), { code: 'EACCES' });
    return origRename(from, to);
  });
  syncBuiltinESMExports();
  try {
    const failedResetAll = await loc('resetAll', { revision: beforeFailRevision });
    assert.equal(failedResetAll.ok, false);
  } finally {
    mock.mock.restore();
    syncBuiltinESMExports();
  }
  assert.equal((await loc('list')).revision, beforeFailRevision);
  assert.equal((await loc('list')).places.find((p) => p.id === 'park').overridden, true);
  assert.equal(await readFile(venueFile, 'utf8'), beforeFailVenues);
  assert.equal(await readFile(libFile, 'utf8'), beforeFailLib);

  // 3) 正常执行全部恢复预设 -> revision 递增，旧请求报 STALE_LOCATION，刷新后新请求成功
  const resetAll = await loc('resetAll', { revision: beforeFailRevision });
  assert.equal(resetAll.ok, true, resetAll.error);
  assert.ok(resetAll.revision > beforeFailRevision, '全部恢复预设必须递增 revision');
  const staleAttempt2 = await loc('update', { id: 'park', revision: beforeFailRevision, patch: { venue: { desc: '旧面板覆盖2' } } });
  assert.equal(staleAttempt2.ok, false);
  assert.equal(staleAttempt2.code, 'STALE_LOCATION');
  const freshUpdate = await loc('update', { id: 'park', revision: resetAll.revision, patch: { venue: { desc: '刷新后的合法更新' } } });
  assert.equal(freshUpdate.ok, true, freshUpdate.error);
  assert.equal(freshUpdate.places.find((p) => p.id === 'park').desc, '刷新后的合法更新');
  await b.world.stop();
});

test('08：聊天 fun_wander 收获遵守单趟上限（12 纪念品 / 12 拍照点），保留部分成功与省略 area 自动移动，重启与账单一致', async () => {
  const b = await boot();
  const areas = Array.from({ length: 16 }, (_, i) => `展区${i + 1}`);
  const souvenirs = Array.from({ length: 15 }, (_, i) => `徽章${i + 1}`);
  const photoSpots = Array.from({ length: 15 }, (_, i) => `打卡点${i + 1}`);
  const savedVenue = await b.world.webUi().invoke('places', 'save', [{ name: '大型展馆', areas, souvenirs, photoSpots }]);
  assert.equal(savedVenue.ok, true, savedVenue.error);
  await b.tool('fun_go')({ place: '大型展馆' });

  // 前 11 项均正常记录
  for (let i = 0; i < 11; i += 1) {
    const r = await b.tool('fun_wander')({ area: areas[i], buy: souvenirs[i], photo: photoSpots[i] });
    assert.match(r.text, new RegExp(`买了：${souvenirs[i]}`));
    assert.match(r.text, new RegExp(`拍了张照：${photoSpots[i]}`));
  }
  // 第 12 项成功（达上限），且验证省略 area 时自动移动 + 混合成功与失败：
  // 先只买第 12 件纪念品（留 1 个拍照位），再同一次请求买第 13 件纪念品（超限拒绝）+ 拍第 12 个拍照点（成功）且省略 area（自动移动）
  const twelfthBuy = await b.tool('fun_wander')({ area: areas[11], buy: souvenirs[11] });
  assert.match(twelfthBuy.text, /买了：徽章12/);
  const mixed = await b.tool('fun_wander')({ buy: souvenirs[12], photo: photoSpots[11] });
  assert.match(mixed.text, /展区13/, '省略 area 仍自动移动到下一处');
  assert.match(mixed.text, /单趟最多记录 12 件纪念品.*徽章13.*没记/);
  assert.doesNotMatch(mixed.text, /买了：徽章13/);
  assert.match(mixed.text, /拍了张照：打卡点12/);
  assert.match(mixed.text, /imggen_draw/, '合法第 12 个拍照点仍提供生图参数');

  // 第 13 个拍照点超限拒绝，不进时间线、不给生图参数
  const thirteenthPhoto = await b.tool('fun_wander')({ area: areas[13], photo: photoSpots[12] });
  assert.match(thirteenthPhoto.text, /单趟最多记录 12 个拍照点.*打卡点13.*没记/);
  assert.doesNotMatch(thirteenthPhoto.text, /拍了张照：打卡点13/);
  assert.doesNotMatch(thirteenthPhoto.text, /imggen_draw/);
  const invalidFull = await b.tool('fun_wander')({ area: areas[13], photo: '未设置的展台' });
  assert.match(invalidFull.text, /^本趟已记满 12 个拍照点，请省略 photo/);
  assert.doesNotMatch(invalidFull.text, /photo 合法可选|imggen_draw/);

  // 重复已购纪念品仍按重复处理，不误报超限
  const dupBuy = await b.tool('fun_wander')({ area: areas[14], buy: souvenirs[0] });
  assert.match(dupBuy.text, /徽章1 你之前已经买过了/);

  const diskBeforeHome = JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session;
  assert.equal(diskBeforeHome.souvenirs.length, 12);
  assert.equal(diskBeforeHome.photos.length, 12);
  assert.ok(!diskBeforeHome.timeline.some((m) => m.text.includes('徽章13') || m.text.includes('打卡点13')));

  await b.tool('fun_home')({ note: '满载而归' });
  await b.world.stop();

  const restarted = await boot({ dir: b.dir });
  const book = await restarted.world.webUi().invoke('book', 'list', []);
  assert.equal(book.trips[0].souvenirs.length, 12);
  assert.equal(book.trips[0].photos.length, 12);
  assert.ok(!book.trips[0].timeline.some((m) => m.text.includes('徽章13') || m.text.includes('打卡点13')));
  const shelf = await restarted.world.webUi().invoke('shelf', 'list', []);
  assert.equal(shelf.total, 12);
  assert.ok(!shelf.items.some((x) => x.name === '徽章13'));
  await restarted.world.stop();
});

test('10：聊天重复区域游逛回执取本次备注，不串用上次备注且留空时不沿用', async () => {
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  const r1 = await b.tool('fun_wander')({ area: '水母缸', note: '备注A' });
  assert.match(r1.text, /你记的：备注A/);
  const r2 = await b.tool('fun_wander')({ area: '海底隧道', note: '备注B' });
  assert.match(r2.text, /你记的：备注B/);
  const r3 = await b.tool('fun_wander')({ area: '水母缸', note: '备注C' });
  assert.match(r3.text, /你记的：备注C/);
  assert.doesNotMatch(r3.text, /你记的：备注B/);
  // 再逛一次不填备注：不得沿用备注 B 或备注 A
  const r4 = await b.tool('fun_wander')({ area: '水母缸' });
  assert.doesNotMatch(r4.text, /你记的：/);
  // 原有 visited 去重规则不变，时间线按次保留
  const session = JSON.parse(await readFile(b.world.stateFile(), 'utf8')).session;
  assert.deepEqual(session.visited.map((v) => v.area), ['水母缸', '海底隧道']);
  assert.ok(session.timeline.some((m) => m.kind === 'area' && m.text.includes('水母缸 · 备注C')));
});

test('Batch3：placesData 单次请求对 22 处地点只调用 22 次 history，跨请求实时反映新写入并锁定 food/favorite 语义', async () => {
  const now = at('2026-11-15T14:00:00+08:00');
  let historyCalls = 0;
  let visitsByPlace = { aquarium: 1 };
  const customEmptyFood = {
    ...VENUES[0],
    id: 'user-empty-food',
    name: '空餐饮馆',
    food: { verb: '喝', label: '喝的', items: [] },
  };
  let places = [...VENUES];
  const service = new OutingService({
    now: () => now,
    getTimezone: () => TZ,
    getState: () => newState('2026-11-15'),
    getStateError: () => undefined,
    getOverrides: () => ({}),
    getConfig: () => DEFAULTS,
    askReport: () => false,
    tasteFromFeast: () => false,
    on: () => true,
    places: () => places,
    allPlaces: () => places,
    ttlMin: () => 90,
    random: () => 0,
    history: (placeId) => {
      historyCalls += 1;
      const count = visitsByPlace[placeId] ?? 0;
      return count ? { visitCount: count, areas: [] } : null;
    },
  });

  const first = service.placesData(now);
  assert.equal(first.places.length, 22);
  assert.equal(historyCalls, 22, '单次列出 22 个地点应恰好调用 22 次 history');
  assert.equal(first.places.find((p) => p.id === 'aquarium').visitCount, 1);
  assert.equal(first.places.find((p) => p.id === 'aquarium').familiarity, '初来乍到');
  assert.ok(first.places.find((p) => p.id === 'cafe').food?.items?.length > 0);

  // 写入后下一次请求必须看到最新历史（无跨请求缓存）
  visitsByPlace = { aquarium: 5 };
  historyCalls = 0;
  places = [...VENUES, customEmptyFood];
  const second = service.placesData(now);
  assert.equal(historyCalls, 23);
  assert.equal(second.places.find((p) => p.id === 'aquarium').visitCount, 5);
  assert.equal(second.places.find((p) => p.id === 'aquarium').familiarity, '熟门熟路');
  // 锁定 food 重复键合并后的真实有效语义：items 为空时 hasFood 为 false -> food 为 null
  assert.equal(second.places.find((p) => p.id === 'user-empty-food').food, null);

  // 锁定 closeSession 的 favorite 默认语义为 false
  const b = await boot();
  await b.tool('fun_go')({ place: '海洋馆' });
  await b.tool('fun_home')({ note: '语义锁定' });
  const saved = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(saved.trips[0].favorite, false);
});
