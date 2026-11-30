import test from 'node:test';
import assert from 'node:assert/strict';

import { VENUES } from '../src/venues.js';
import { collectSouvenirs, progressFor } from '../src/keepsakes.js';
import { explorationFor } from '../src/exploration.js';
import { normalizeRoute } from '../src/journeys.js';
import {
  buySouvenir, closeSession, dayIn, enterVenue, favoriteTrip, hmIn, isStale, minutesIn,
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
