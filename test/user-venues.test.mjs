import test from 'node:test';
import assert from 'node:assert/strict';

import {
  OVERRIDABLE, USER_PREFIX, blankVenue, cleanOverride, cleanUserVenue, idFromName,
  inspectVenueFile, isPresetId, isUserPlaceId, mergeVenues, overrideEntries, parseVenueFile, stringifyVenueFile,
} from '../src/user-venues.js';
import { VENUES } from '../src/venues.js';

const valid = () => ({
  name: '巷子里的旧书店',
  desc: '一条巷子里的旧书店，木门，里面堆到天花板。',
  hours: { open: '10:00', close: '20:00' },
  areas: ['书架之间', '柜台', '靠窗的小凳'],
  souvenirs: ['一本旧书'],
  photoSpots: ['柜台前'],
  tags: ['室内', '安静'],
});

test('cleanUserVenue：id 一律加 user- 前缀，撞不上预设', () => {
  const { venue, problems } = cleanUserVenue({ id: 'book', ...valid() });
  assert.deepEqual(problems, []);
  assert.equal(venue.id, 'user-book');
  assert.ok(venue.id.startsWith(USER_PREFIX));
  assert.ok(!VENUES.some((v) => v.id === venue.id));
});

test('cleanUserVenue：形状跟预设完全一致（下游不用分两套逻辑）', () => {
  const { venue } = cleanUserVenue({ id: 'xx', ...valid() });
  const presetKeys = Object.keys(VENUES[0]).sort();
  const userKeys = Object.keys(venue).sort();
  for (const key of ['id', 'name', 'aliases', 'tags', 'desc', 'scene', 'recommendedOutfit', 'crowd', 'hours', 'areas', 'souvenirs', 'photoSpots', 'randomEvents', 'kind']) {
    assert.ok(userKeys.includes(key), `缺字段 ${key}`);
  }
  void presetKeys;
  // 场景名现在透传（地点册要能填），没填就是空串。
  assert.equal(venue.scene, '');
  assert.equal(venue.kind, 'custom');
});

test('cleanUserVenue：id 允许 64 字符与 place- 前缀（旧地点库迁移要保留原 id）', () => {
  const uuid = '11111111-1111-4111-8111-111111111111';
  const place = `place-${uuid}`;
  assert.equal(cleanUserVenue({ id: place, name: '旧书店' }).venue.id, place);
  assert.equal(isUserPlaceId(place), true);
  assert.equal(isUserPlaceId('user-x'), true);
  assert.equal(isUserPlaceId('con'), false);

  const longest = `place-${'a'.repeat(58)}`; // 64 字符
  assert.equal(cleanUserVenue({ id: longest, name: 'X' }).venue.id, longest);
  assert.equal(cleanUserVenue({ id: `place-${'a'.repeat(59)}`, name: 'X' }).venue, null, '超过 64 字符要拒绝');
  assert.equal(cleanUserVenue({ id: 'a'.repeat(64), name: 'X' }).venue, null, '裸 id 最多 63 字符');

  const parsed = parseVenueFile({ venues: [{ id: place, name: '旧书店', playable: false,
    hours: { open: '00:00', close: '23:59' } }], overrides: { [place]: { souvenirs: ['x'] } } });
  assert.equal(parsed.venues.length, 1, '旧地点库的 place- id 不能被读盘丢掉');
  assert.equal(parsed.venues[0].id, place);
  assert.ok(!(place in parsed.overrides), 'place- 是地点 id，不进预设覆盖层');
});

test('cleanUserVenue：坏数据报得清清楚楚，不抛', () => {
  assert.equal(cleanUserVenue(null).venue, null);
  assert.equal(cleanUserVenue({}).problems.length >= 2, true);
  // 没有能逛的 = 只是地图上的一个点（C 版），不是错误。
  const noAreas = cleanUserVenue({ name: '空地方', areas: [] }, { requireId: false });
  assert.deepEqual(noAreas.problems, []);
  assert.equal(noAreas.venue.playable, false);
  assert.deepEqual(noAreas.venue.hours, { open: '00:00', close: '23:59' });
  // 硬说可玩却拿不出能逛的，才报错。
  const forced = cleanUserVenue({ name: '硬说可玩', areas: [], playable: true }, { requireId: false });
  assert.ok(forced.problems.some((p) => /能逛的/.test(p)));
  assert.equal(cleanUserVenue({ name: '点', playable: false, areas: ['a'] }, { requireId: false }).venue.playable, false);
  const badHours = cleanUserVenue({ ...valid(), hours: { open: '9:00', close: '99:99' } });
  assert.ok(badHours.problems.some((p) => /HH:MM/.test(p)), `应当报时段，实际：${badHours.problems}`);
  const sameHours = cleanUserVenue({ ...valid(), hours: { open: '10:00', close: '10:00' } });
  assert.ok(sameHours.problems.some((p) => /不能一样/.test(p)));
});

test('cleanUserVenue：列表去重、去空、限长', () => {
  const { venue } = cleanUserVenue({
    id: 'xx',
    name: 'X',
    areas: ['书架', '书架', '', '  柜台  ', null],
    souvenirs: ['书', '书'],
  });
  assert.deepEqual(venue.areas, ['书架', '柜台']);
  assert.deepEqual(venue.souvenirs, ['书']);
});

test('cleanUserVenue：food 只认「吃 / 喝」，别的不收', () => {
  const { venue } = cleanUserVenue({
    id: 'xx', name: 'X', areas: ['柜台'],
    food: { verb: '喝', items: ['奶茶', '柠檬水'] },
  });
  assert.equal(venue.food.verb, '喝');
  assert.deepEqual(venue.food.items, ['奶茶', '柠檬水']);

  const bad = cleanUserVenue({ id: 'yy', name: 'Y', areas: ['x'], food: { verb: '闻', items: ['花'] } });
  assert.equal(bad.venue.food, undefined);
});

test('cleanUserVenue：没写时段就给个合理的默认，不报错', () => {
  const { venue, problems } = cleanUserVenue({ id: 'xx', name: 'X', areas: ['a'] });
  assert.deepEqual(problems, []);
  assert.deepEqual(venue.hours, { open: '09:00', close: '21:00' });
});

test('mergeVenues：预设一条不少，自填的追加在后面', () => {
  const { venue } = cleanUserVenue({ id: 'book', ...valid() });
  const merged = mergeVenues(VENUES, [venue]);
  assert.equal(merged.length, VENUES.length + 1);
  assert.deepEqual(merged.slice(0, VENUES.length).map((v) => v.id), VENUES.map((v) => v.id));
  assert.equal(merged[merged.length - 1].id, 'user-book');
});

test('mergeVenues：预设升级照常生效，用户改动优先（用户选的那条）', () => {
  // 用户改过漫展的纪念品；预设后来给漫展加了新摊位。
  // 期望：用户改的纪念品生效，但预设新加的摊位也要拿到。
  const grownPreset = VENUES.map((v) => (v.id === 'con'
    ? { ...v, areas: [...v.areas, '新加的摊位'] }
    : v));
  const override = { id: 'con', souvenirs: ['我自己写的吧唧'] };
  const merged = mergeVenues(grownPreset, [override]);
  const con = merged.find((v) => v.id === 'con');
  assert.deepEqual(con.souvenirs, ['我自己写的吧唧'], '用户的改动优先');
  assert.ok(con.areas.includes('新加的摊位'), '预设的新内容也要生效');
  // 用户没写的字段仍来自预设
  assert.equal(con.scene, '漫展');
  assert.equal(con.name, '漫展');
});

test('mergeVenues：坏数据不影响预设，且永远返回数组', () => {
  assert.deepEqual(mergeVenues(VENUES, null), VENUES);
  assert.equal(mergeVenues(null, []).length, 0);
  const merged = mergeVenues(VENUES, ['garbage', null, { id: 'okay', name: '好地方' }]);
  assert.equal(merged.length, VENUES.length + 1);
});

test('idFromName：同一名字永远同一个 id，撞了会加后缀', () => {
  const a = idFromName('我的小院');
  const b = idFromName('我的小院');
  assert.equal(a, b);
  assert.ok(a.startsWith(USER_PREFIX));
  const c = idFromName('我的小院', [a]);
  assert.notEqual(c, a);
  assert.ok(c.startsWith(a));
});

test('blankVenue：给面板的空白骨架', () => {
  const b = blankVenue();
  assert.equal(b.name, '');
  assert.deepEqual(b.areas, []);
  assert.deepEqual(b.hours, { open: '09:00', close: '21:00' });
  // 空白骨架不能直接存（没名字、没可逛的）
  assert.ok(cleanUserVenue(b).problems.length >= 2);
});

// ---------------------------------------------------------------------------
// B 阶段：预设覆盖层
// ---------------------------------------------------------------------------

const presetForm = (v, patch = {}) => ({
  id: v.id, name: v.name, aliases: v.aliases, tags: v.tags, desc: v.desc,
  recommendedOutfit: v.recommendedOutfit, crowd: v.crowd, hours: v.hours,
  areas: v.areas, souvenirs: v.souvenirs, photoSpots: v.photoSpots,
  randomEvents: v.randomEvents, ...(v.food ? { food: v.food } : {}), ...patch,
});

test('cleanOverride：未改动的表单不产生覆盖层（否则会锁死预设升级）', () => {
  for (const v of VENUES) {
    const { fields, problems } = cleanOverride(presetForm(v), v);
    assert.deepEqual(problems, [], `${v.id} 不该报错`);
    assert.deepEqual(fields, {}, `${v.id} 不该产生假覆盖层`);
  }
});

test('cleanOverride：只存真改过的字段，且校验照旧', () => {
  const con = VENUES.find((v) => v.id === 'con');
  const { fields } = cleanOverride(presetForm(con, { souvenirs: ['我自己的吧唧'] }), con);
  assert.deepEqual(Object.keys(fields), ['souvenirs']);
  assert.deepEqual(fields.souvenirs, ['我自己的吧唧']);

  // scene / phases / kind 永远不进覆盖层
  const dirty = cleanOverride({ ...presetForm(con), scene: '乱填的', kind: 'x', phases: [{ key: 'x' }] }, con);
  assert.ok(!('scene' in dirty.fields) && !('kind' in dirty.fields) && !('phases' in dirty.fields));

  // 坏数据仍报得清清楚楚（名字空 + 时段非法；没有能逛的已经不算错）
  const bad = cleanOverride(presetForm(con, { name: '', areas: [], hours: { open: '99:99', close: 'x' } }), con);
  assert.ok(bad.problems.length >= 2);
  assert.deepEqual(bad.fields, {});
});

test('cleanOverride：改回预设值就等于没有改动', () => {
  const con = VENUES.find((v) => v.id === 'con');
  const changed = cleanOverride(presetForm(con, { souvenirs: ['别的'] }), con);
  assert.deepEqual(Object.keys(changed.fields), ['souvenirs']);
  const back = cleanOverride(presetForm(con, { souvenirs: con.souvenirs }), con);
  assert.deepEqual(back.fields, {});
});

test('overrideEntries：只认白名单，稀疏条目带预设 id', () => {
  // overrideEntries 只管「展开 + 白名单」；过滤 user- 前缀是 parseVenueFile 的职责
  // （恶意 id 在落盘读取那一层就被挡掉了，合并层不必重复判）。
  const entries = overrideEntries({
    con: { souvenirs: ['吧唧'], scene: '乱填', kind: 'x' },
    'user-x': { name: '也展开，但读盘时会被拦' },
    bad: null,
  });
  assert.equal(entries.length, 2);
  const con = entries.find((x) => x.id === 'con');
  assert.deepEqual(con.souvenirs, ['吧唧']);
  assert.ok(!('scene' in con) && !('kind' in con), '非白名单字段不带');
  assert.equal(entries.find((x) => x.id === 'bad'), undefined, '空值跳过');
  assert.ok(OVERRIDABLE.includes('souvenirs'));
});

test('mergeVenues 三参数：覆盖层按预设 id 叠加，不新增场所', () => {
  const merged = mergeVenues(VENUES, [], { con: { souvenirs: ['我自己的吧唧'] } });
  assert.equal(merged.length, VENUES.length, '覆盖层不该多出一处');
  const con = merged.find((v) => v.id === 'con');
  assert.deepEqual(con.souvenirs, ['我自己的吧唧']);
  assert.equal(con.scene, '漫展', '没改的字段仍来自预设');
  assert.equal(con.name, '漫展');
});

test('parseVenueFile：兼容 A 阶段旧格式，坏数据一律跳过', () => {
  // 旧格式：顶层数组
  const { venue } = cleanUserVenue({ id: 'book', ...valid() });
  const old = parseVenueFile([venue]);
  assert.equal(old.venues.length, 1);
  assert.deepEqual(old.overrides, {});

  // 旧格式：只有 { venues: [...] }
  const old2 = parseVenueFile({ venues: [venue] });
  assert.equal(old2.venues.length, 1);

  // 新格式：venues + overrides
  const now = parseVenueFile({
    venues: [venue],
    overrides: { con: { souvenirs: ['吧唧'], scene: '乱填' }, 'user-x': { name: 'x' } },
  });
  assert.equal(now.venues.length, 1);
  assert.deepEqual(now.overrides.con, { souvenirs: ['吧唧'] });
  assert.ok(!('user-x' in now.overrides), 'user- 前缀不进覆盖层');

  // 坏数据不抛
  for (const junk of [null, 'garbage', 42, { venues: 'no' }, { overrides: [] }]) {
    const r = parseVenueFile(junk);
    assert.ok(Array.isArray(r.venues));
    assert.equal(typeof r.overrides, 'object');
  }
});

test('stringifyVenueFile / parseVenueFile 往返一致', () => {
  const { venue } = cleanUserVenue({ id: 'book', ...valid() });
  const data = { venues: [venue], overrides: { con: { souvenirs: ['吧唧'] } } };
  const back = parseVenueFile(JSON.parse(stringifyVenueFile(data)));
  assert.equal(back.venues.length, 1);
  assert.equal(back.venues[0].name, '巷子里的旧书店');
  assert.deepEqual(back.overrides.con, { souvenirs: ['吧唧'] });
});

test('inspectVenueFile：放行兼容格式，精确指出损坏路径', () => {
  const { venue } = cleanUserVenue({ id: 'book', ...valid() });
  const mapPoint = cleanUserVenue({ id: 'place-legacy', name: '旧地图点', playable: false }, { requireId: true }).venue;
  for (const raw of [[venue], { venues: [venue] }, { venues: [venue, mapPoint], overrides: {
    con: { name: '漫展特别版', hours: { open: '10:00', close: '22:00' }, tags: ['展会'] },
  } }]) assert.equal(inspectVenueFile(raw), null);

  assert.match(inspectVenueFile(null), /根节点/);
  assert.match(inspectVenueFile({ bad: 1 }), /venues/);
  assert.match(inspectVenueFile({ venues: 'bad' }), /venues/);
  assert.match(inspectVenueFile({ overrides: [] }), /overrides/);
  assert.match(inspectVenueFile({ venues: [venue, null] }), /venues\[1\]/);
  assert.match(inspectVenueFile({ venues: [{ ...venue, id: 'bad id' }] }), /venues\[0\].*id/);
  assert.match(inspectVenueFile({ venues: [{ ...venue, name: '' }] }), /venues\[0\]/);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { '': {} } }), /overrides.*id/);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { 'user-bad': {} } }), /overrides.*id/);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { 'not-a-preset': {} } }), /overrides.*id/);
  // G：内置化但沿用 user- 前缀的折潮港与折角巷允许进入 overrides，且 parseVenueFile 保留
  const promotedOverrides = {
    'user-ezfvd': { name: '折潮港·新灯塔', desc: '改过的折潮港' },
    'user-f3u9p': { desc: '改过的折角巷' },
  };
  assert.equal(inspectVenueFile({ venues: [venue], overrides: promotedOverrides }), null);
  const parsedPromoted = parseVenueFile({ venues: [venue], overrides: promotedOverrides });
  assert.deepEqual(parsedPromoted.overrides, promotedOverrides);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { con: [] } }), /overrides\.con/);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { con: { hours: 'bad' } } }), /overrides\.con\.hours/);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { con: { tags: 'bad' } } }), /overrides\.con\.tags/);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { con: { name: 42 } } }), /overrides\.con\.name/);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { con: { crowd: 'wild' } } }), /overrides\.con\.crowd/);
  assert.match(inspectVenueFile({ venues: [venue], overrides: { con: { food: 42 } } }), /overrides\.con\.food/);

  // 合法旧数组/缺省可选字段与 food:null 必须继续放行
  for (const legacyValid of [
    [{ id: 'user-min', name: '极简书屋', areas: ['书架'] }],
    [{ id: 'place-old', name: '旧地图点' }],
    { venues: [{ id: 'user-min', name: '极简书屋', areas: ['书架'], food: null }] },
  ]) assert.equal(inspectVenueFile(legacyValid), null);

  // 自建条目的已知字段类型损坏不能被 cleanList/cleanUserVenue 静默吞掉
  for (const [field, badValue] of [
    ['souvenirs', { items: ['书签'] }],
    ['areas', '书架'],
    ['aliases', [123]],
    ['tags', { a: 1 }],
    ['photoSpots', 42],
    ['randomEvents', '小事'],
    ['food', '拿铁'],
    ['food', { verb: '吃', items: [] }],
    ['food', { verb: '玩', items: ['球'] }],
    ['crowd', 'wild'],
    ['playable', 'true'],
    ['desc', 42],
    ['kind', 123],
    ['scene', []],
    ['recommendedOutfit', {}],
    ['hours', '09:00-21:00'],
  ]) {
    const reason = inspectVenueFile({ venues: [{ ...venue, [field]: badValue }] });
    assert.ok(reason, `venues[0].${field} 损坏应被 inspectVenueFile 拦截`);
    assert.match(reason, new RegExp(`venues\\[0\\]\\.${field}`), `应指出具体损坏字段 ${field}`);
  }
});

test('isPresetId：认预设，不认自填', () => {
  assert.equal(isPresetId(VENUES, 'con'), true);
  assert.equal(isPresetId(VENUES, 'user-abc'), false);
  assert.equal(isPresetId(VENUES, 'nope'), false);
});

test('K2：mergeVenues 按预设 → 旧副本 → 稀疏覆盖层逐字段叠加，保留旧副本字段并尊重覆盖层显式清空', () => {
  const port = VENUES.find((v) => v.id === 'user-ezfvd');
  const legacyPort = {
    ...port,
    desc: '旧档自定义折潮港描写',
    aliases: ['旧港'],
    food: { label: '喝的', verb: '喝', items: ['旧档青梅茶'] },
  };
  // 稀疏覆盖层只改 name，不得吞掉旧副本的 desc / aliases / food
  const merged = mergeVenues(VENUES, [legacyPort], { 'user-ezfvd': { name: '折潮港·覆盖名' } });
  const got = merged.find((v) => v.id === 'user-ezfvd');
  assert.equal(got.name, '折潮港·覆盖名');
  assert.equal(got.desc, '旧档自定义折潮港描写');
  assert.deepEqual(got.aliases, ['旧港']);
  assert.deepEqual(got.food, { label: '喝的', verb: '喝', items: ['旧档青梅茶'] });

  // 稀疏覆盖层显式清空 food: null 与 aliases: []，必须覆盖旧副本而不是被旧副本盖回来
  const cleared = mergeVenues(VENUES, [legacyPort], {
    'user-ezfvd': { name: '折潮港·清空版', food: null, aliases: [] },
  });
  const gotCleared = cleared.find((v) => v.id === 'user-ezfvd');
  assert.equal(gotCleared.name, '折潮港·清空版');
  assert.equal(gotCleared.desc, '旧档自定义折潮港描写');
  assert.equal(gotCleared.food, null);
  assert.deepEqual(gotCleared.aliases, []);

  // 预设升级 + 稀疏旧副本 + 稀疏覆盖层三层均保留
  const grown = VENUES.map((v) => (v.id === 'con' ? { ...v, areas: [...v.areas, '新加的摊位'] } : v));
  const threeWay = mergeVenues(grown, [{ id: 'con', souvenirs: ['旧纪念品'] }], { con: { tags: ['新标签'] } });
  const con = threeWay.find((v) => v.id === 'con');
  assert.ok(con.areas.includes('新加的摊位'));
  assert.deepEqual(con.souvenirs, ['旧纪念品']);
  assert.deepEqual(con.tags, ['新标签']);

  // 非预设的孤立 overrides 键不得作为残缺场所混入列表末尾
  const withStray = mergeVenues(VENUES, [], { 'user-not-a-preset': { name: '孤立覆盖' } });
  assert.equal(withStray.length, VENUES.length);
});

test('K2：inspectVenueFile 拦截 venues[] 重复 id 冲突，避免合并时静默丢弃另一条副本', () => {
  const port = VENUES.find((v) => v.id === 'user-ezfvd');
  const dup = {
    venues: [
      { ...port, desc: '副本一' },
      { ...port, desc: '副本二' },
    ],
    overrides: {},
  };
  const reason = inspectVenueFile(dup);
  assert.ok(reason, '重复 id 必须被拦截');
  assert.match(reason, /重复 id/);
});

for (const [id, name, overrideName] of [
  ['user-ezfvd', 'Old port', 'port name'],
  ['user-f3u9p', 'Old lane', 'lane name'],
]) {
  test(`L3：${id} 缺字段旧副本只保留原始字段，往返后仍继承内置内容`, () => {
    const raw = { venues: [{ id, name, food: { verb: '喝', items: ['Tea'] } }], overrides: { [id]: { name: overrideName } } };
    assert.equal(inspectVenueFile(raw), null);
    const parsed = parseVenueFile(raw);
    assert.deepEqual(parsed.venues, [{ id, name, food: { label: '喝的', verb: '喝', items: ['Tea'] } }]);
    const disk = JSON.parse(stringifyVenueFile(parsed));
    assert.equal(inspectVenueFile(disk), null);
    assert.deepEqual(parseVenueFile(disk), parsed);
    const preset = VENUES.find((entry) => entry.id === id);
    const merged = mergeVenues(VENUES, parsed.venues, parsed.overrides).find((entry) => entry.id === id);
    assert.equal(merged.name, overrideName);
    assert.deepEqual(merged.food.items, ['Tea']);
    assert.equal(merged.areas.length, 5);
    for (const key of ['areas', 'desc', 'souvenirs', 'photoSpots', 'randomEvents', 'hours', 'aliases', 'tags', 'crowd']) {
      assert.deepEqual(merged[key], preset[key], `${key} 必须继承内置预设`);
    }
  });
}

test('L3：内置旧副本保留显式清空与元字段，忽略 undefined 和继承属性', () => {
  const id = 'user-ezfvd';
  const item = Object.assign(Object.create({ tags: ['继承属性'] }), {
    id, name: '旧港', kind: ' story ', playable: false, scene: ' 旧场景 ',
    food: null, aliases: [], areas: [], desc: '  ', hours: undefined,
  });
  const parsed = parseVenueFile({ venues: [item] });
  assert.deepEqual(parsed.venues, [{
    id, name: '旧港', kind: 'story', playable: false, scene: '旧场景',
    food: null, aliases: [], areas: [], desc: '',
  }]);
  const disk = JSON.parse(stringifyVenueFile(parsed));
  assert.equal(inspectVenueFile(disk), null);
  assert.deepEqual(parseVenueFile(disk), parsed);
  const [merged] = mergeVenues([{ id, food: { verb: '喝', items: ['Tea'] }, aliases: ['港口'], areas: ['码头'] }], parsed.venues);
  assert.equal(merged.food, null);
  assert.equal(merged.desc, '');
  assert.deepEqual(merged.aliases, []);
  assert.deepEqual(merged.areas, []);
  const invalid = parseVenueFile([{ id, name: '旧港', food: { verb: '闻', items: ['花'] } }]);
  assert.equal(Object.hasOwn(invalid.venues[0], 'food'), false);
});

test('L3：普通自建和 place- 旧地图点仍保留完整默认值', () => {
  const points = [{ id: 'user-map-only', name: '河边小亭' }, { id: 'place-legacy', name: '旧地图点' }];
  const parsed = parseVenueFile({ venues: points });
  assert.equal(parsed.venues.length, points.length);
  for (const { id, name } of points) {
    const venue = parsed.venues.find((entry) => entry.id === id);
    assert.equal(venue.playable, false);
    assert.deepEqual(venue.areas, []);
    assert.equal(venue.desc, `${name}：这样一个地方。`);
    assert.deepEqual(venue.hours, { open: '00:00', close: '23:59' });
  }
  assert.deepEqual(parseVenueFile(points, points).venues, points, '应按传入的预设目录识别同 ID 副本');
});

test('L3：cleanOverride 保留显式空描写，不替换成默认占位文案；普通自建地点默认值不变', () => {
  const port = VENUES.find((v) => v.id === 'user-ezfvd');
  const { fields, problems } = cleanOverride(presetForm(port, { desc: '' }), port);
  assert.deepEqual(problems, []);
  assert.equal(fields.desc, '');

  const { venue } = cleanUserVenue({ id: 'user-plain', name: '空白小店', desc: '' });
  assert.equal(venue.desc, '空白小店：这样一个地方。');
});
