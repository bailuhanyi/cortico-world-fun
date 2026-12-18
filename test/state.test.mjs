import test from 'node:test';
import assert from 'node:assert/strict';

import { VENUES } from '../src/venues.js';
import { collectSouvenirs, progressFor } from '../src/keepsakes.js';
import { explorationFor } from '../src/exploration.js';
import { normalizeRoute } from '../src/journeys.js';
import {
  buySouvenir, closeSession, dayIn, enterVenue, favoriteTrip, hmIn, inspectStateFile, isStale, minutesIn,
  newState, normalizeState, photoSpotsFor, recentPlaceIds, sessionAlive, souvenirsFor,
  takePhoto, tripDay, tripSummary, venueById, visitedText, wanderOnce,
} from '../src/state.js';

const TZ = 'Asia/Shanghai';
const at = (s) => Date.parse(s);
const CON = VENUES.find((v) => v.id === 'con');

test('显式空事件池不回退通用事件，未指定仍用默认池', () => {
  const state = newState('2026-11-17');
  enterVenue(state, CON, 1);
  const empty = wanderOnce(state, CON, 2, () => 0, null, []);
  assert.equal(empty.event, null);
  assert.deepEqual(state.session.events, []);
  const defaults = wanderOnce(state, CON, 3, () => 0);
  assert.equal(defaults.event, CON.randomEvents[0]);
});

test('dayIn / hmIn / minutesIn 按时区算', () => {
  const t = at('2026-11-15T14:05:00+08:00');
  assert.equal(dayIn(TZ, t), '2026-11-15');
  assert.equal(hmIn(TZ, t), '14:05');
  assert.equal(minutesIn(TZ, t), 14 * 60 + 5);
});

test('normalizeState：坏数据不炸，坏 session 丢掉', () => {
  const day = '2026-11-15';
  assert.deepEqual(normalizeState(null, day), newState(day));
  // session 形状坏（连 placeId 都没有）→ 丢掉；但纪念册照旧读。
  assert.deepEqual(normalizeState({ day: '2026-11-14', session: {} }, day), newState(day));
  assert.deepEqual(normalizeState({ day, session: 'garbage', trips: 'nope' }, day), newState(day));
  // 同一天：session 与 trips 都补齐成当前形状。
  const s = normalizeState({
    day,
    session: { placeId: 'con', placeName: '漫展', visited: [{ area: '同人展台', at: 1 }, { bad: true }] },
    trips: [{ placeId: 'con', placeName: '漫展' }, { nothing: 1 }],
  }, day);
  assert.equal(s.session.placeName, '漫展');
  assert.equal(s.session.visited.length, 1, '坏 visited 项要丢掉');
  assert.equal(s.trips.length, 1, '坏 trip 要丢掉');
});

test('normalizeState：纪念册任何时候都不清', () => {
  // 0.1.x 早期「跨天整份重来」让纪念册活不过一天——做「去过的痕迹」时才发现。
  const raw = {
    day: '2026-11-14',
    session: null,
    trips: [{ placeId: 'con', placeName: '漫展', enteredAt: 1, leftAt: 2, visited: [{ area: '同人展台' }] }],
  };
  const next = normalizeState(raw, '2026-11-15');
  assert.equal(next.day, '2026-11-15');
  assert.equal(next.trips.length, 1, '纪念册要跨天留着');
  assert.equal(next.trips[0].placeName, '漫展');
});

test('normalizeState：跨午夜但还没挂太久，这一趟要保住', () => {
  // 真会踩的场景：夜市 17:30–01:00、KTV 18:00–02:00。
  // 23:50 进门逛着，过了午夜再 fun_wander，以前会回「你还没进门呢」。
  const entered = at('2026-11-17T23:50:00+08:00');
  const now = at('2026-11-18T00:05:00+08:00');      // 15 分钟后，已经跨了日历日
  const raw = { day: '2026-11-17', session: { placeId: 'nightmarket', placeName: '夜市', enteredAt: entered, lastAt: entered }, trips: [] };
  const next = normalizeState(raw, '2026-11-18', now, 90);
  assert.ok(next.session, '跨午夜不该把正在逛的这一趟丢掉');
  assert.equal(next.session.placeName, '夜市');
});

test('normalizeState：跨天超时保留为未完行程，重复读取不会重新激活', () => {
  const entered = at('2026-11-17T23:50:00+08:00');
  const midnight = at('2026-11-18T00:05:00+08:00');
  const late = at('2026-11-18T04:00:00+08:00');
  const raw = { day: '2026-11-17', session: { placeId: 'nightmarket', placeName: '夜市', enteredAt: entered, lastAt: entered }, trips: [] };
  const shortlyAfterMidnight = normalizeState(raw, '2026-11-18', midnight, 90);
  const next = normalizeState(shortlyAfterMidnight, '2026-11-18', late, 90);
  assert.equal(next.session, null);
  assert.equal(next.draft.placeName, '夜市');
  assert.deepEqual(next.trips, []);
  assert.deepEqual(normalizeState(next, '2026-11-19', late, 90).draft, next.draft);
});

test('normalizeState：时钟往回调过也不踢人', () => {
  const future = at('2026-11-18T10:00:00+08:00');
  const now = at('2026-11-18T09:00:00+08:00');
  const raw = { day: '2026-11-18', session: { placeId: 'con', placeName: '漫展', enteredAt: future, lastAt: future }, trips: [] };
  assert.ok(normalizeState(raw, '2026-11-18', now, 90).session, 'lastAt 在未来时应当当作还活着');
});

test('normalizeState：不传 now 时宁可留着（fail-safe）', () => {
  // 不传 now 就没有「过了多久」可判。这时**留着**比丢掉安全：
  // 丢错了她会「你还没进门呢」，留错了顶多是下次 fun_wander 提一句该收摊了。
  const raw = { day: '2026-11-14', session: { placeId: 'con', placeName: '漫展', enteredAt: 1, lastAt: 1 }, trips: [] };
  assert.ok(normalizeState(raw, '2026-11-15').session, '不传 now 时不该把这一趟丢掉');
});

test('sessionAlive：判据就是「上次动过之后过了多久」', () => {
  const now = at('2026-11-18T12:00:00+08:00');
  const fresh = { enteredAt: now - 10 * 60000, lastAt: now - 10 * 60000 };
  const old = { enteredAt: now - 300 * 60000, lastAt: now - 300 * 60000 };
  assert.equal(sessionAlive(fresh, now, 90), true);
  assert.equal(sessionAlive(old, now, 90), false);
  assert.equal(sessionAlive(null, now, 90), false);
  // 没有 lastAt 的老数据：用 enteredAt 判，别因为缺字段就踢人。
  assert.equal(sessionAlive({ enteredAt: now - 5 * 60000 }, now, 90), true);
});

test('closeSession：收摊那句话、同行的人、本地日期都进纪念册', () => {
  const st = newState('2026-11-18');
  const now = at('2026-11-18T00:10:00+08:00');   // 凌晨收摊：UTC 还是前一天
  enterVenue(st, CON, now, Math.random, '阿岚');
  const closed = closeSession(st, now, '今天人很多，但很开心', '2026-11-18');
  assert.equal(closed.note, '今天人很多，但很开心');
  assert.equal(closed.trip.note, '今天人很多，但很开心', '收摊那句话要存进 trip');
  assert.equal(closed.trip.company, '阿岚', '同行的人要存进 trip');
  assert.equal(closed.trip.leftDay, '2026-11-18', '日期要按本地存，不能存 UTC 那天');
  assert.match(tripSummary(closed.trip), /跟阿岚一起/);
});

test('tripDay：优先用存下的 leftDay，老数据回退到反算', () => {
  const now = at('2026-11-18T00:10:00+08:00');
  assert.equal(tripDay({ leftAt: now, leftDay: '2026-11-18' }), '2026-11-18');
  // 旧记录按当前插件时区读取，已有 leftDay 不受读取时区影响。
  assert.equal(tripDay({ leftAt: now }), '2026-11-18');
  assert.equal(tripDay({ leftAt: now }, 'UTC'), '2026-11-17');
  assert.equal(tripDay({ leftAt: now, leftDay: '2026-11-18' }, 'UTC'), '2026-11-18');
  assert.equal(tripDay({}), '');
  assert.equal(tripDay({ leftDay: 'garbage', leftAt: now }), '2026-11-18');
});

test('enterVenue：进门建 session；已经在逛就不覆盖', () => {
  const day = '2026-11-15';
  const st = newState(day);
  const now = at('2026-11-15T14:00:00+08:00');
  const first = enterVenue(st, CON, now);
  assert.equal(first.already, false);
  assert.equal(st.session.placeName, '漫展');
  assert.equal(st.session.scene, '漫展');
  assert.equal(st.session.outfit, '宅卫衣');
  assert.equal(st.session.enteredAt, now);
  assert.deepEqual(st.session.visited, []);

  const aquarium = VENUES.find((v) => v.id === 'aquarium');
  const second = enterVenue(st, aquarium, now + 60000);
  assert.equal(second.already, true);
  assert.equal(st.session.placeId, 'con', '没先收摊就不该被换掉');
});

test('wanderOnce：不重复逛同一处，逛遍了会标记 exhausted', () => {
  const st = newState('2026-11-15');
  const now = at('2026-11-15T14:00:00+08:00');
  enterVenue(st, CON, now);
  const seen = new Set();
  for (let i = 0; i < CON.areas.length; i += 1) {
    const r = wanderOnce(st, CON, now + i * 60000, () => 0.3);
    assert.ok(r, `第 ${i + 1} 次逛应当有结果`);
    assert.ok(!seen.has(r.area), `不该连着逛同一处：${r.area}`);
    seen.add(r.area);
  }
  assert.equal(st.session.visited.length, CON.areas.length);
  const extra = wanderOnce(st, CON, now + 999000, () => 0.3);
  assert.ok(extra, '逛遍了仍能再逛一遍（不报错）');
  assert.equal(extra.exhausted, true);
});

test('wanderOnce 没有 session 时返回 null（调用方给提示，不抛）', () => {
  const st = newState('2026-11-15');
  assert.equal(wanderOnce(st, CON, Date.now()), null);
});

test('买纪念品 / 拍照：同一件记一次，重复会标出来', () => {
  const st = newState('2026-11-15');
  enterVenue(st, CON, at('2026-11-15T14:00:00+08:00'));
  const a = buySouvenir(st, '吧唧', at('2026-11-15T14:10:00+08:00'));
  assert.deepEqual([a.item, a.duplicate], ['吧唧', false]);
  const b = buySouvenir(st, '吧唧', at('2026-11-15T14:20:00+08:00'));
  assert.equal(b.duplicate, true);
  assert.deepEqual(st.session.souvenirs, ['吧唧']);

  const p1 = takePhoto(st, '海报墙前', at('2026-11-15T14:30:00+08:00'));
  assert.equal(p1.duplicate, false);
  const p2 = takePhoto(st, '海报墙前', at('2026-11-15T14:40:00+08:00'));
  assert.equal(p2.duplicate, true);
  assert.deepEqual(st.session.photos, ['海报墙前']);
});

test('拍照点 / 纪念品候选会过滤掉已经买过的', () => {
  const st = newState('2026-11-15');
  enterVenue(st, CON, Date.now());
  buySouvenir(st, CON.souvenirs[0], Date.now());
  takePhoto(st, CON.photoSpots[0], Date.now());
  assert.ok(!souvenirsFor(st.session, CON).includes(CON.souvenirs[0]));
  assert.ok(!photoSpotsFor(st.session, CON).includes(CON.photoSpots[0]));
});

test('closeSession：收摊进纪念册、算停留时长、session 清空', () => {
  const entered = at('2026-11-15T14:00:00+08:00');
  const left = at('2026-11-15T15:30:00+08:00');
  const st = newState('2026-11-15');
  enterVenue(st, CON, entered);
  wanderOnce(st, CON, entered + 1000, () => 0);
  buySouvenir(st, '吧唧', entered + 2000);
  takePhoto(st, '海报墙前', entered + 3000);

  const closed = closeSession(st, left, '腿有点酸');
  assert.equal(st.session, null);
  assert.equal(st.trips.length, 1);
  assert.equal(closed.stayedMin, 90);
  assert.equal(closed.note, '腿有点酸');
  assert.equal(closed.trip.placeName, '漫展');
  assert.equal(closed.trip.leftAt, left);
  assert.deepEqual(closed.trip.souvenirs, ['吧唧']);

  assert.equal(closeSession(st, left), null, '没在逛时收摊返回 null');
});

test('closeSession 超过 MAX_TRIPS 会裁掉最老的', () => {
  const st = newState('2026-11-15');
  const base = at('2026-11-15T10:00:00+08:00');
  for (let i = 0; i < 45; i += 1) {
    enterVenue(st, CON, base + i * 60000);
    closeSession(st, base + i * 60000 + 1000);
  }
  assert.equal(st.trips.length, 40);
  assert.equal(st.trips[0].enteredAt, base + 44 * 60000, '最近的一趟在最前面');
});

test('isStale：超过 TTL 才算挂太久', () => {
  const st = newState('2026-11-15');
  const entered = at('2026-11-15T14:00:00+08:00');
  enterVenue(st, CON, entered);
  assert.equal(isStale(st.session, entered + 30 * 60000, 90), false);
  assert.equal(isStale(st.session, entered + 91 * 60000, 90), true);
  assert.equal(isStale(null, entered, 90), false);
});

test('tripSummary / visitedText 说人话，空的时候也有话', () => {
  const st = newState('2026-11-15');
  enterVenue(st, CON, at('2026-11-15T14:00:00+08:00'));
  wanderOnce(st, CON, at('2026-11-15T14:05:00+08:00'), () => 0);
  buySouvenir(st, '吧唧', at('2026-11-15T14:06:00+08:00'));
  takePhoto(st, '海报墙前', at('2026-11-15T14:07:00+08:00'));
  const text = tripSummary(st.session);
  assert.match(text, /漫展/);
  assert.match(text, /买了吧唧/);
  assert.match(text, /拍了照/);
  assert.equal(visitedText(newState('2026-11-15').session), '还没逛到哪儿');
});

test('recentPlaceIds：在逛的地方排最前，去重', () => {
  const st = newState('2026-11-15');
  const base = at('2026-11-15T10:00:00+08:00');
  const aquarium = VENUES.find((v) => v.id === 'aquarium');
  enterVenue(st, CON, base);
  closeSession(st, base + 1000);
  enterVenue(st, aquarium, base + 2000);
  closeSession(st, base + 3000);
  assert.deepEqual(recentPlaceIds(st), ['aquarium', 'con']);

  enterVenue(st, CON, base + 4000);
  assert.equal(recentPlaceIds(st)[0], 'con', '正在逛的排最前');
});

test('旧状态首次升级补建长期收藏；后续不受40趟裁剪影响', () => {
  const rawTrips = Array.from({ length: 45 }, (_, i) => ({
    id: `trip-${i}`, placeId: 'aquarium', placeName: '海洋馆', enteredAt: i + 1, leftAt: i + 2,
    souvenirs: [`纪念品${i}`], visited: [], photos: [], ate: [], events: [],
  }));
  const upgraded = normalizeState({ day: '2026-11-15', trips: rawTrips }, '2026-11-15', 0, 90, TZ);
  assert.equal(upgraded.trips.length, 40);
  assert.equal(upgraded.collection.length, 40, '升级只从当前仍保留的近期行程补建');
  const persisted = normalizeState(upgraded, '2026-11-16', 0, 90, TZ);
  assert.equal(persisted.collection.length, 40);
});

test('收摊将收藏次数写入独立账本，珍藏行程可取消且不丢记录', () => {
  const st = newState('2026-11-15');
  const now = at('2026-11-15T14:00:00+08:00');
  enterVenue(st, VENUES.find((v) => v.id === 'aquarium'), now);
  buySouvenir(st, '鲸鱼挂件', now + 1);
  buySouvenir(st, '鲸鱼挂件', now + 2);
  const { trip } = closeSession(st, now + 60000, '很开心', '2026-11-15');
  assert.equal(st.collection[0].times, 1, '同一趟重复操作不重复计收藏');
  assert.equal(st.collection[0].name, '鲸鱼挂件');
  const kept = favoriteTrip(st, trip.id, true);
  assert.equal(kept.ok, true);
  assert.equal(st.keepsakeTrips.length, 1);
  assert.equal(favoriteTrip(st, trip.id, false).ok, true);
  assert.equal(st.keepsakeTrips.length, 0);
  assert.equal(st.trips.length, 1, '取消珍藏不删近期行程');
});

test('自由日志按真实 party 归属，当前状态和检查点往返不信任动作自报名单', () => {
  const actions = [{ who: '阿枫', say: '看看' }, { who: '冒名者', say: '借过' }];
  const free = { turn: 1, log: [{ turn: 1, actions, narration: '有人经过。' }] };
  const storyRun = { packId: 'free-test', revision: 'r1', title: '自由故事', party: [{ who: '阿枫', tag: '观察者' }],
    free, checkpoints: [{ id: 'cp1', nodeId: 't1', free }] };
  const raw = { day: '2026-11-15', session: { id: 'run1', placeId: 'con', storyRun } };
  const once = normalizeState(raw, raw.day);
  const run = once.session.storyRun;
  const expected = [{ who: '阿枫', say: '看看' }, { who: '路人', say: '借过' }];
  assert.deepEqual(run.free.log[0].actions, expected);
  assert.deepEqual(run.checkpoints[0].free.log[0].actions, expected);
  const twice = normalizeState(JSON.parse(JSON.stringify(once)), raw.day);
  assert.deepEqual(twice.session.storyRun.free.log[0].actions, expected);
  assert.deepEqual(twice.session.storyRun.checkpoints[0].free.log[0].actions, expected);
  raw.session.storyRun.party = [];
  assert.deepEqual(normalizeState(raw, raw.day).session.storyRun.free.log[0].actions.map(({ who }) => who), ['路人', '路人']);
});

test('venueById 找不到返回 null', () => {
  assert.equal(venueById('con').name, '漫展');
  assert.equal(venueById('nope'), null);
});

test('41–80 字符 placeId 在行程、收藏、探索与联程往返中不截断不串地点', () => {
  for (const length of [41, 42, 80]) {
    const placeId = 'place-' + 'a'.repeat(length - 6);
    const otherId = placeId.slice(0, -1) + 'b';
    const state = newState('2026-11-15');
    const venue = { ...CON, id: placeId };
    enterVenue(state, venue, 100);
    wanderOnce(state, venue, 101, () => 0);
    buySouvenir(state, '吧唧', 102);
    const closed = closeSession(state, 103);
    assert.equal(closed.trip.placeId, placeId);
    favoriteTrip(state, closed.trip.id);
    const restored = normalizeState(JSON.parse(JSON.stringify(state)), state.day, 103, 90, TZ);
    assert.equal(restored.trips[0].placeId, placeId);
    assert.equal(restored.keepsakeTrips[0].placeId, placeId);
    assert.equal(restored.collection[0].placeId, placeId);
    assert.equal(collectSouvenirs(restored.trips, TZ, restored.collection).items[0].placeId, placeId);
    assert.equal(explorationFor(restored.exploration, placeId).visits, 1);
    assert.equal(explorationFor(restored.exploration, otherId), null);
    assert.equal(progressFor(venue, restored.trips, restored.collection, restored.exploration).visits, 1);
    const route = normalizeRoute({ id: 'long-id-route', stops: [
      { placeId, placeName: '甲地' }, { placeId: otherId, placeName: '乙地' },
    ] });
    assert.deepEqual(route.stops.map((stop) => stop.placeId), [placeId, otherId]);
  }
});

test('旧自由回忆只有 free.ended 也补建正史，重读不重复收录', () => {
  const trip = { id: 'free-legacy', placeId: 'con', leftAt: 100,
    storyRun: { packId: 'free-legacy', title: '自由故事', revision: 'r1', runId: 'free-run',
      free: { turn: 1, ended: 'home' } } };
  const restored = normalizeState({ day: '2026-11-15', trips: [trip] }, '2026-11-15');
  assert.deepEqual(restored.storyCanon, [{ packId: 'free-legacy', runId: 'free-run', revision: 'r1', endingNodeId: 'home' }]);
  assert.deepEqual(normalizeState(restored, restored.day).storyCanon, restored.storyCanon);
});

test('inspectStateFile：合法极简存档、v0.1–v0.8 旧档与完整存档均通过', () => {
  assert.equal(inspectStateFile({ trips: [] }), null);
  assert.equal(inspectStateFile(newState('2026-11-15')), null);
  // v0.1–v0.8 旧档：缺少所有新增可选字段、旧 trip 缺 id/timeline/leftDay、旧普通岔路与旧 exploration.places 结构
  const legacySave = {
    day: '2026-11-15',
    session: {
      placeId: 'aquarium',
      placeName: '海洋馆',
      enteredAt: 100,
      pendingChoice: {
        id: 'old-branch',
        event: '旧岔路',
        options: [{ id: 'wait', label: '等一会儿', result: '等了一会儿' }],
      },
    },
    trips: [{ placeId: 'con', placeName: '漫展' }],
    exploration: {
      places: [{ placeId: 'con', areas: ['同人展台'], areaCounts: { 同人展台: 1 } }],
    },
  };
  assert.equal(inspectStateFile(legacySave), null);

  // 完整现代存档（含自由/静态故事、检查点、正史、联程、心愿、回收站、小队、回执、提示）
  const fullSave = {
    day: '2026-11-15',
    tripSeq: 2,
    routeSeq: 1,
    notices: { freeDefaultOn: true },
    storyReceipts: [],
    party: [{ who: '阿岚', tag: '朋友' }],
    session: {
      id: 's1',
      placeId: 'con',
      placeName: '漫展',
      visited: [{ area: '同人展台', note: '很热闹', at: 10 }],
      souvenirs: ['吧唧'],
      photos: ['海报墙前'],
      events: ['路过摊位'],
      phases: ['下午'],
      branchSeen: ['b1'],
      ate: [{ item: '冰美式', verb: '喝', at: 11 }],
      choices: [{ event: '岔路', option: 'left', result: '向左走', at: 12 }],
      timeline: [{ kind: 'enter', text: '进了漫展', at: 1 }],
      storyProgress: [{ packId: 'story_1', revision: 'rev1', nodeId: 'n1', waitingChoiceId: null, options: [], done: false }],
      storyRun: {
        packId: 'story_1',
        revision: 'rev1',
        title: '测试故事',
        party: [{ who: '阿岚', tag: '观察者' }],
        checkpoints: [{ id: 'cp1', nodeId: 't1', free: { turn: 1, log: [{ narration: '风吹过树梢。' }], facts: {}, flags: {}, counters: {} } }],
        free: { turn: 1, log: [{ narration: '有人经过。' }, { narration: '   自由文本', unstructured: true }], facts: { loc: '桥边' }, flags: { met: true }, counters: { mood: 2 } },
      },
      pendingChoice: { id: 'c1', event: '抉择', options: [{ id: 'a', label: '继续' }] },
    },
    draft: { placeId: 'park', placeName: '公园', pendingChoice: null },
    trips: [{ id: 't1', placeId: 'con', placeName: '漫展', souvenirs: ['吧唧'] }],
    keepsakeTrips: [{ id: 't1', placeId: 'con', placeName: '漫展', favorite: true }],
    collection: [{ placeId: 'con', name: '吧唧', tripIds: ['t1'] }],
    exploration: [{ placeId: 'con', areas: ['同人展台'], photos: ['海报墙前'], events: ['e1'], phases: ['下午'], tripIds: ['t1'], areaCounts: { 同人展台: 1 } }],
    storyCanon: [
      { packId: 'story_1', runId: 'run-1', revision: 'rev1', endingNodeId: 'end_1' },
      { packId: 'free_1', runId: 'run-2', revision: 'rev2', free: { ended: 'home' } },
    ],
    route: { id: 'route-1', stops: [{ placeId: 'con', placeName: '漫展' }, { placeId: 'park', placeName: '公园' }], status: 'active' },
    routes: [{ id: 'route-1', stops: [{ placeId: 'con', placeName: '漫展' }, { placeId: 'park', placeName: '公园' }], status: 'active' }],
    wishes: [
      { placeId: 'park', placeName: '公园', type: 'visit', target: '' },
      { placeId: 'con', placeName: '漫展', type: 'souvenir', target: '吧唧' },
    ],
    trash: [{ id: 'tr1', from: 'trips', deletedAt: 1, trip: { placeId: 'park', placeName: '公园' } }],
  };
  assert.equal(inspectStateFile(fullSave), null);
});

test('inspectStateFile：识别各类部分损坏字段并返回中文原因', () => {
  const validTrip = { id: 't1', placeId: 'con', placeName: '漫展', souvenirs: ['吧唧'] };
  const validRoute = { id: 'r1', stops: [{ placeId: 'con', placeName: '漫展' }, { placeId: 'park', placeName: '公园' }] };
  const cases = [
    ['非对象根', null, /根节点/],
    ['数组根', [], /根节点/],
    ['缺 trips', { day: '2026-11-15' }, /trips/],
    ['非法 day', { day: 123, trips: [] }, /day/],
    ['复现场景：第二趟缺 placeId', { day: '2026-11-15', trips: [validTrip, { placeName: '海洋馆', souvenirs: ['鲸鱼挂件'] }], collection: {} }, /trips\[1\].*placeId/],
    ['复现场景：collection 为对象', { day: '2026-11-15', trips: [validTrip], collection: {} }, /collection/],
    ['collection 条目缺 name', { trips: [], collection: [{ placeId: 'con' }] }, /collection\[0\]/],
    ['collection.tripIds 非字符串数组', { trips: [], collection: [{ placeId: 'con', name: '吧唧', tripIds: [1] }] }, /tripIds/],
    ['trip.placeName 非字符串', { trips: [{ placeId: 'con', placeName: 123 }] }, /placeName/],
    ['trip.visited 坏条目', { trips: [{ placeId: 'con', visited: [{ note: '无区域' }] }] }, /visited\[0\]/],
    ['trip.souvenirs 含非字符串', { trips: [{ placeId: 'con', souvenirs: ['吧唧', 42] }] }, /souvenirs\[1\]/],
    ['trip.ate 坏条目', { trips: [{ placeId: 'con', ate: [{ verb: '喝' }] }] }, /ate\[0\]/],
    ['trip.choices 坏条目', { trips: [{ placeId: 'con', choices: [{ event: '事件' }] }] }, /choices\[0\]/],
    ['trip.timeline 非法 kind', { trips: [{ placeId: 'con', timeline: [{ kind: 'bogus', text: '文本' }] }] }, /timeline\[0\]/],
    ['trip.storyProgress 含坏条目', { trips: [{ placeId: 'con', storyProgress: [{ packId: 'ok' }] }] }, /storyProgress/],
    ['trip.storyRun 缺标题', { trips: [{ placeId: 'con', storyRun: { packId: 's1', revision: 'r1' } }] }, /storyRun/],
    ['trip.storyRun.checkpoints 缺 nodeId', { trips: [{ placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', checkpoints: [{ id: 'c1' }] } }] }, /checkpoints\[0\]/],
    ['trip.storyRun.free.log 缺 narration', { trips: [{ placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', free: { log: [{ turn: 1 }] } } }] }, /free\.log\[0\]/],
    ['trip.storyRun.free.facts 非对象', { trips: [{ placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', free: { facts: [] } } }] }, /free\.facts/],
    ['trip.storyRun.party 缺 who', { trips: [{ placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', party: [{}] } }] }, /party\[0\]/],
    ['keepsakeTrips 非数组', { trips: [], keepsakeTrips: {} }, /keepsakeTrips/],
    ['keepsakeTrips 缺 placeId', { trips: [], keepsakeTrips: [{ placeName: '公园' }] }, /keepsakeTrips\[0\]/],
    ['exploration 非法对象', { trips: [], exploration: {} }, /exploration/],
    ['exploration 缺 placeId', { trips: [], exploration: [{ placeName: '漫展' }] }, /exploration\[0\]/],
    ['exploration.areaCounts 非对象', { trips: [], exploration: [{ placeId: 'con', areaCounts: [] }] }, /areaCounts/],
    ['storyCanon 非数组', { trips: [], storyCanon: {} }, /storyCanon/],
    ['storyCanon 非法 packId', { trips: [], storyCanon: [{ packId: 'BAD ID', runId: 'r1', revision: 'v1', endingNodeId: 'e1' }] }, /storyCanon\[0\]/],
    ['storyCanon 缺结局', { trips: [], storyCanon: [{ packId: 'ok', runId: 'r1', revision: 'v1' }] }, /storyCanon\[0\]/],
    ['wishes 非数组', { trips: [], wishes: 'bad' }, /wishes/],
    ['wishes 非 visit 缺 target', { trips: [], wishes: [{ placeId: 'con', placeName: '漫展', type: 'area', target: '' }] }, /wishes\[0\]/],
    ['trash 非数组', { trips: [], trash: {} }, /trash/],
    ['trash.trip 缺 placeId', { trips: [], trash: [{ id: 'tr1', trip: { placeName: '公园' } }] }, /trash\[0\]\.trip/],
    ['session 缺 placeId', { trips: [], session: { placeName: '漫展' } }, /session/],
    ['session.pendingChoice 空选项', { trips: [], session: { placeId: 'con', pendingChoice: { id: 'c1', event: 'e', options: [] } } }, /pendingChoice/],
    ['draft 坏结构', { trips: [], draft: 'bad' }, /draft/],
    ['route 无效', { trips: [], route: { id: 'r1', stops: [{ placeId: 'con', placeName: '漫展' }] } }, /route/],
    ['routes 含坏项', { trips: [], routes: [validRoute, {}] }, /routes\[1\]/],
    ['party 缺 who', { trips: [], party: [{ tag: '朋友' }] }, /party\[0\]/],
    ['tripSeq 负数', { trips: [], tripSeq: -1 }, /tripSeq/],
    ['routeSeq 小数', { trips: [], routeSeq: 1.5 }, /routeSeq/],
    ['notices 非对象', { trips: [], notices: [] }, /notices/],
    ['storyReceipts 非数组', { trips: [], storyReceipts: {} }, /storyReceipts/],
  ];
  for (const [label, raw, pattern] of cases) {
    const reason = inspectStateFile(raw);
    assert.equal(typeof reason, 'string', `${label} 应当返回错误原因`);
    assert.match(reason, pattern, `${label}: 实际原因 ${reason}`);
  }
});

test('当前进度与检查点保留有效的触发记录，兼容未记录触发节点的旧档', () => {
  const cursor = { packId: 'story', revision: 'v1', nodeId: 'start', options: [], done: false };
  const triggered = Array.from({ length: 17 }, (_, i) => 'node-' + i);
  for (const extra of [{}, { triggered: [] }, { triggered }]) {
    const progress = [{ ...cursor, ...extra }];
    const state = { trips: [{
      placeId: 'park', storyProgress: progress,
      storyRun: { packId: 'story', revision: 'v1', title: '旅程', checkpoints: [{ id: 'cp', nodeId: 'start', progress }] },
    }] };
    assert.equal(inspectStateFile(state), null);
    const trip = normalizeState(state, '2026-12-14').trips[0];
    for (const items of [trip.storyProgress, trip.storyRun.checkpoints[0].progress]) {
      assert.deepEqual(items[0].triggered ?? [], extra.triggered ?? []);
    }
  }
});

test('触发记录中的非法节点不能被静默过滤，错误指出具体的数组下标', () => {
  for (const invalid of [null, 42, '', 'invalid id', { id: 'n' }]) {
    const entry = { packId: 'story', revision: 'v1', nodeId: 'start', options: [], done: false, triggered: ['start', invalid] };
    const state = { trips: [], draft: { placeId: 'park', storyProgress: [entry] } };
    assert.match(inspectStateFile(state), /draft\.storyProgress\[0\]\.triggered\[1\]/);
  }
});

test('inspectStateFile：子字段合法缺省、双人/非正史标记、null 时间戳与结构合法的过期 storyReceipts 均通过', () => {
  const now = at('2026-11-15T14:00:00+08:00');
  const expiredAt = now - 30 * 24 * 60 * 60 * 1000;

  // 旧档缺省：缺失 participation / canonical / times / progress / facts / leftAt / storyReceipts
  const legacyMissing = {
    day: '2026-11-15',
    session: {
      placeId: 'con',
      storyRun: {
        packId: 'story_1',
        revision: 'r1',
        title: '旧故事',
        checkpoints: [{ id: 'cp1', nodeId: 'n1' }],
        free: { turn: 1, log: [{ narration: '旧自由日志' }] },
      },
    },
    trips: [{
      placeId: 'con',
      storyRun: { packId: 'story_1', revision: 'r1', title: '旧故事' },
    }],
    collection: [{ placeId: 'con', name: '吧唧' }],
  };
  assert.equal(inspectStateFile(legacyMissing), null);

  // 合法现代对照：canonical: false、participation: 'duo'、timeline[0].at: null、route.startedAt: null、30天前过期回执
  const expiredReceipt = {
    key: 'a'.repeat(43),
    digest: 'b'.repeat(43),
    at: expiredAt,
    action: 'choose',
    actor: 'joint',
    runId: 'run-old-1',
    stepId: 'step-1',
    revision: 'rev1',
    turn: 2,
    votes: [{ actor: 'owner', option: 'rail' }, { actor: 'fish', option: 'rail' }],
  };
  const validControls = {
    day: '2026-11-15',
    notices: { freeDefaultOn: true },
    session: {
      id: 's-duo',
      placeId: 'con',
      enteredAt: now - 60000,
      lastAt: now - 30000,
      storyRun: {
        packId: 'duo_1',
        revision: 'rev1',
        title: '双人故事',
        participation: 'duo',
        budget: { steps: 2, calls: 1, attemptStep: '', attempts: 0, segment: 0 },
        dmBudget: { calls: 1, attemptStep: '', attempts: 1, knownUsageCalls: 1, unknownUsageCalls: 0, inputTokens: 10, outputTokens: 5, totalTokens: 15 },
      },
      pendingChoice: {
        id: 'c1',
        event: '共同决定',
        actor: 'joint',
        options: [{ id: 'rail', label: '看栏杆' }, { id: 'bench', label: '坐长椅' }],
      },
    },
    trips: [{
      id: 't-branch',
      placeId: 'con',
      enteredAt: now - 3600000,
      leftAt: now - 1800000,
      favorite: false,
      timeline: [{ kind: 'event', text: '路过摊位', at: null }],
      storyRun: {
        packId: 'story_1',
        revision: 'rev1',
        title: '支线故事',
        canonical: false,
        checkpoints: [{ id: 'cp1', nodeId: 'n1', progress: [] }],
        free: { turn: 1, facts: { item: '卡片' }, flags: { ok: true }, counters: { clue: 3 }, log: [{ narration: '桌上有一张卡片。' }] },
      },
    }],
    collection: [{ placeId: 'con', name: '吧唧', times: 3, tripIds: ['t-branch'] }],
    exploration: [{ placeId: 'con', areas: ['a'], areaCounts: { a: 2 } }],
    route: {
      id: 'route-1',
      stops: [{ placeId: 'con', placeName: '漫展' }, { placeId: 'park', placeName: '公园' }],
      startedAt: null,
      status: 'planned',
    },
    wishes: [{ placeId: 'con', placeName: '漫展', type: 'visit', target: '', status: 'paused' }],
    trash: [{ id: 'tr1', from: 'keepsakeTrips', deletedAt: now - 1000, trip: { placeId: 'park' } }],
    storyReceipts: [expiredReceipt],
  };
  assert.equal(inspectStateFile(validControls), null);
  const normalized = normalizeState(validControls, '2026-11-15', now, 90, TZ);
  assert.deepEqual(normalized.storyReceipts, [], '结构合法的过期 storyReceipts 应正常裁剪');
});

test('inspectStateFile：识别权限、正史、计数、时间戳、自由槽位、回执及同类子字段损坏并返回精确路径', async (t) => {
  const validReceipt = {
    key: 'a'.repeat(43),
    digest: 'b'.repeat(43),
    at: at('2026-11-15T13:00:00+08:00'),
    action: 'move',
    actor: 'owner',
    runId: 'run-1',
  };
  const validRoute = {
    id: 'r1',
    stops: [{ placeId: 'con', placeName: '漫展' }, { placeId: 'park', placeName: '公园' }],
  };
  const cases = [
    ['session.storyRun.participation 非字符串数字', {
      trips: [],
      session: { placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', participation: 42 } },
    }, /session\.storyRun\.participation/],
    ['session.storyRun.participation 未知枚举', {
      trips: [],
      session: { placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', participation: 'invalid' } },
    }, /session\.storyRun\.participation/],
    ['trips[0].storyRun.canonical 字符串 false', {
      trips: [{ placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', canonical: 'false' } }],
    }, /trips\[0\]\.storyRun\.canonical/],
    ['collection[0].times 为对象', {
      trips: [],
      collection: [{ placeId: 'con', name: '吧唧', times: { old: 9 } }],
    }, /collection\[0\]\.times/],
    ['trips[0].storyRun.checkpoints[0].progress 为对象', {
      trips: [{
        placeId: 'con',
        storyRun: { packId: 's1', revision: 'r1', title: '题', checkpoints: [{ id: 'cp1', nodeId: 'n1', progress: { old: 1 } }] },
      }],
    }, /trips\[0\]\.storyRun\.checkpoints\[0\]\.progress/],
    ['trips[0].storyRun.free.facts 值非字符串', {
      trips: [{
        placeId: 'con',
        storyRun: { packId: 's1', revision: 'r1', title: '题', free: { facts: { item: { value: '卡片' } } } },
      }],
    }, /trips\[0\]\.storyRun\.free\.facts/],
    ['trips[0].storyRun.free.flags 值非布尔', {
      trips: [{
        placeId: 'con',
        storyRun: { packId: 's1', revision: 'r1', title: '题', free: { flags: { ok: 'true' } } },
      }],
    }, /trips\[0\]\.storyRun\.free\.flags/],
    ['trips[0].storyRun.free.counters 值非整数', {
      trips: [{
        placeId: 'con',
        storyRun: { packId: 's1', revision: 'r1', title: '题', free: { counters: { clue: '3' } } },
      }],
    }, /trips\[0\]\.storyRun\.free\.counters/],
    ['trips[0].leftAt 为对象', {
      trips: [{ placeId: 'con', leftAt: { old: 100 } }],
    }, /trips\[0\]\.leftAt/],
    ['trips[0].enteredAt 为对象', {
      trips: [{ placeId: 'con', enteredAt: { old: 1 } }],
    }, /trips\[0\]\.enteredAt/],
    ['trips[0].favorite 为字符串', {
      trips: [{ placeId: 'con', favorite: 'true' }],
    }, /trips\[0\]\.favorite/],
    ['storyReceipts[0] key 非法', {
      trips: [],
      storyReceipts: [{ ...validReceipt, key: 'bad' }],
    }, /storyReceipts\[0\]/],
    ['storyReceipts[0] digest 非法', {
      trips: [],
      storyReceipts: [{ ...validReceipt, digest: 'short' }],
    }, /storyReceipts\[0\]/],
    ['storyReceipts[0] at 为对象', {
      trips: [],
      storyReceipts: [{ ...validReceipt, at: { old: 1 } }],
    }, /storyReceipts\[0\]/],
    ['storyReceipts[0] 未知 action', {
      trips: [],
      storyReceipts: [{ ...validReceipt, action: 'unknown' }],
    }, /storyReceipts\[0\]/],
    ['storyReceipts[0] 未知 actor', {
      trips: [],
      storyReceipts: [{ ...validReceipt, actor: 'stranger' }],
    }, /storyReceipts\[0\]/],
    ['storyReceipts[0] turn 非整数', {
      trips: [],
      storyReceipts: [{ ...validReceipt, action: 'say', turn: '3' }],
    }, /storyReceipts\[0\]/],
    ['storyReceipts[0] votes 结构损坏', {
      trips: [],
      storyReceipts: [{ ...validReceipt, action: 'choose', actor: 'joint', votes: [{ actor: 'bad', option: 123 }] }],
    }, /storyReceipts\[0\]/],
    ['exploration[0].areaCounts 值非计数', {
      trips: [],
      exploration: [{ placeId: 'con', areaCounts: { a: { n: 1 } } }],
    }, /exploration\[0\]\.areaCounts/],
    ['wishes[0].status 非法枚举', {
      trips: [],
      wishes: [{ placeId: 'con', placeName: '漫展', type: 'visit', target: '', status: 'bad' }],
    }, /wishes\[0\]\.status/],
    ['route.status 非法枚举', {
      trips: [],
      route: { ...validRoute, status: 'bad' },
    }, /route\.status/],
    ['trash[0].from 非法枚举', {
      trips: [],
      trash: [{ id: 'tr1', from: 'bad', deletedAt: 1, trip: { placeId: 'con' } }],
    }, /trash\[0\]\.from/],
    ['trash[0].sources 非数组', {
      trips: [],
      trash: [{ id: 'tr1', from: 'trips', sources: 'trips', deletedAt: 1, trip: { placeId: 'con' } }],
    }, /trash\[0\]\.sources/],
    ['trash[0].sources 含非法归属', {
      trips: [],
      trash: [{ id: 'tr1', from: 'trips', sources: ['trips', 'unknown'], deletedAt: 1, trip: { placeId: 'con' } }],
    }, /trash\[0\]\.sources/],
    ['trash[0].sources 为空数组', {
      trips: [],
      trash: [{ id: 'tr1', from: 'trips', sources: [], deletedAt: 1, trip: { placeId: 'con' } }],
    }, /trash\[0\]\.sources/],
    ['session.pendingChoice.actor 为数字', {
      trips: [],
      session: { placeId: 'con', pendingChoice: { id: 'c1', event: '抉择', options: [{ id: 'a', label: '继续' }], actor: 99 } },
    }, /session\.pendingChoice\.actor/],
    ['trips[0].storyRun.budget.steps 非整数', {
      trips: [{ placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', budget: { steps: '3' } } }],
    }, /trips\[0\]\.storyRun\.budget/],
    ['trips[0].storyRun.dmBudget.calls 为对象', {
      trips: [{ placeId: 'con', storyRun: { packId: 's1', revision: 'r1', title: '题', dmBudget: { calls: {} } } }],
    }, /trips\[0\]\.storyRun\.dmBudget/],
    ['notices.freeDefaultOn 非布尔', {
      trips: [],
      notices: { freeDefaultOn: 'yes' },
    }, /notices\.freeDefaultOn/],
  ];

  for (const [label, raw, pattern] of cases) {
    await t.test(label, () => {
      const reason = inspectStateFile(raw);
      assert.equal(typeof reason, 'string', `${label} 应当返回错误原因`);
      assert.match(reason, pattern, `${label}: 实际原因 ${reason}`);
    });
  }
});
