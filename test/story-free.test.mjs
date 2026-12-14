import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { FunWorld } from '../src/world.js';
import { validateStoryPack } from '../src/story-packs.js';
import {
  applyFreeDelta, checkEnd, continueFreeSegment, effectiveMaxTurns, evaluateWhen, freeCanContinue, freeCallsLimit, fitNarratePayload,
  HOST_NARRATOR_PREFIX, FREE_NARRATE_BRIEF_MAX, freeLinePayload, freeSegmentsLeft, freeTurn,
  freeTurnsLeft, freeSummaryText, newFreeState, normalizeFreeActions, normalizeFreeState, normalizeStoryParty, parseFreeLine, parseFreeOutput, freePromptPayload, requestFreeLine, requestFreeTurn, resolveMatchedEnd,
} from '../src/story-free.js';
import { cleanup } from './tmp.mjs';

const AT = '2026-11-21T14:00:00+08:00';

function freePack(overrides = {}) {
  const base = {
    version: 3,
    id: 'rain-night',
    title: '折潮港的雨夜',
    description: '一封没寄出的信。',
    placeId: 'riverside',
    metadata: { mode: 'free', author: '本地作者', release: '1.0.0', genre: '悬疑', synopsis: '雨夜的港口，你们要弄清那封信为什么没寄出。', participation: 'solo', maxTurns: 6 },
    setting: {
      premise: '雨夜的折潮港，你们要弄清那封信为什么没寄出去，并在潮水漫上来之前离开。',
      canon: ['港口的钟停在 23:40', '写信的人三年前就离开了港口', '潮水在 01:00 漫过栈桥'],
      forbidden: ['写信的人今夜不会出现'],
      cast: [{ id: 'keeper', name: '看灯人', role: '守灯塔的老人', secret: '他知道信被谁取走了' }],
      locations: [{ id: 'pier', name: '栈桥', desc: '木板湿滑，尽头挂着一盏没点亮的灯' }],
      opening: '雨把港口泡得发亮。看灯人把一盏没点的灯推到你面前。',
      flags: [{ id: 'met-keeper', label: '见过看灯人', initial: false }],
      counters: [{ id: 'trust', label: '看灯人的信任', initial: 0, min: 0, max: 5 }],
      facts: [{ id: 'letter-state', label: '信的现状', initial: '还在邮筒里' }],
      goals: [{ id: 'find-reason', text: '知道信为什么没寄出', when: { all: [{ flag: 'met-keeper' }, { counter: 'trust', gte: 2 }] } }],
      ends: [{ id: 'leave-before-tide', text: '赶在潮水前离开', when: { all: [{ counter: 'trust', gte: 2 }] } }],
      beats: ['雨忽然大了一阵'],
    },
  };
  return { ...base, ...overrides, setting: { ...base.setting, ...(overrides.setting ?? {}) } };
}

function staticPack() {
  return {
    version: 1, id: 'pier-page', title: '步道上的一页', placeId: 'riverside', start: 'notice', nodes: [
      { id: 'notice', area: '步道', event: '步道上落着一页被雨打湿的信纸', prompt: '要捡起来看，还是继续往栏杆边走？', choices: [
        { id: 'pick', label: '捡起来看', result: '你把那页纸捡了起来', next: 'pick-end' },
        { id: 'walk', label: '去栏杆边', result: '你走到栏杆边看江面', next: 'walk-end' },
      ] },
      { id: 'pick-end', area: '步道', event: '纸上的字被雨晕开，只认得出一个名字' },
      { id: 'walk-end', area: '栏杆边', event: '江面上有船慢慢过去，灯一串一串地晃' },
    ],
  };
}

const narration = (extra = '') => `雨声盖住了脚步，看灯人把灯举高一点，照亮了栈桥尽头的水光。${extra}`;

async function boot(t, options = {}) {
  const dir = await mkdtemp(join(process.env.TEMP || process.cwd(), 'fun-free-'));
  cleanup(t, dir);
  const replies = [...(options.replies ?? [])];
  const requests = [];
  const cognition = {
    request: options.request ?? (async (payload) => {
      requests.push(payload);
      const next = replies.shift();
      return { text: typeof next === 'string' ? next : JSON.stringify(next ?? { narration: narration() }) };
    }),
  };
  const cfg = { enabled: true, funStoryTextOn: true, funStoryFree: true, ...(options.cfg ?? {}) };
  const world = new FunWorld({ dataDir: dir, cfg, timezone: 'Asia/Shanghai', now: () => Date.parse(AT), random: () => 0 });
  await world.start({ cognition, log: { info() {}, warn() {} }, ...(options.host ?? {}) });
  const tool = (name, args = {}) => world.tools().find((row) => row.name === name).handler(args);
  const panel = (id, method, payload = {}) => world.webUi().invoke(id, method, [payload]);
  const json = async (name, args = {}) => JSON.parse((await tool(name, args)).text);
  return { dir, world, tool, panel, json, requests, replies };
}

async function importFree(b) {
  const imported = await b.panel('stories', 'import', { json: JSON.stringify(freePack()) });
  assert.equal(imported.ok, true, imported.error);
  const candidates = await b.json('fun_story_candidates');
  const card = candidates.candidates.find((row) => row.id === 'rain-night');
  assert.ok(card, 'free pack should be listed');
  return card;
}

async function startFree(b, party) {
  const card = await importFree(b);
  const current = await b.json('fun_story_current');
  const started = await b.json('fun_story_start', { packId: card.id, revision: card.revision, startStamp: current.startStamp, confirm: true,
    ...(party === undefined ? {} : { party }) });
  assert.equal(started.ok, true, started.error);
  return started;
}

test('场景包只写设定和条件：拒绝节点字段、缺正史、引用未登记状态', () => {
  const good = validateStoryPack(freePack());
  assert.equal(good.ok, true, good.errors?.join('；'));
  assert.equal(good.pack.version, 3);
  assert.equal(good.pack.setting.canon.length, 3);

  const withNodes = validateStoryPack(freePack({ start: 'notice', nodes: [] }));
  assert.equal(withNodes.ok, false);
  assert.match(withNodes.errors.join('；'), /unsupported field/);

  const noCanon = validateStoryPack(freePack({ setting: { canon: ['只有一条'] } }));
  assert.equal(noCanon.ok, false);
  assert.match(noCanon.errors.join('；'), /at least 3/);

  const badWhen = validateStoryPack(freePack({ setting: { ends: [{ id: 'leave', text: '离开', when: { flag: 'nope' } }] } }));
  assert.equal(badWhen.ok, false);
  assert.match(badWhen.errors.join('；'), /unknown flag id/);
});

test('主持的返回严格限定字段，短叙述和多余字段都不收', () => {
  assert.equal(parseFreeOutput(JSON.stringify({ narration: narration() })).ok, true);
  assert.equal(parseFreeOutput(JSON.stringify({ narration: '太短' })).ok, false);
  assert.equal(parseFreeOutput(JSON.stringify({ narration: narration(), choice: 'a' })).ok, false);
  assert.equal(parseFreeOutput('不是 JSON').ok, false);
  const withDelta = parseFreeOutput(JSON.stringify({ narration: narration(), delta: { flags: { 'met-keeper': true } } }));
  assert.equal(withDelta.ok, true);
  assert.deepEqual(withDelta.delta.flags, { 'met-keeper': true });
});

test('说明文字包围的唯一 fenced JSON 代码块仍可解析', () => {
  const output = parseFreeOutput(`下面是本回合结果：\n\`\`\`json\n${JSON.stringify({ narration: narration() })}\n\`\`\`\n请继续。`);
  assert.equal(output.ok, true, output.error);
  assert.equal(output.mode, 'json');
  assert.equal(output.narration, narration());
});

test('fenced JSON 损坏或含未知字段时仍严格拒绝', () => {
  assert.equal(parseFreeOutput(`结果如下：\n\`\`\`json\n{"narration":\n\`\`\`\n结束。`).ok, false);
  assert.equal(parseFreeOutput(`结果如下：\n\`\`\`json\n${JSON.stringify({ narration: narration(), choice: 'a' })}\n\`\`\`\n结束。`).ok, false);
});

test('纯文本兜底只接 12–1500 字的非 JSON 开头；引号合法且标记非结构化', () => {
  const quoted = parseFreeOutput('他说“走吧”，雨声里有人答应了，灯影落在湿透的木板上。');
  assert.equal(quoted.ok, true);
  assert.equal(quoted.mode, 'prose');
  assert.equal(quoted.endRequest, null);
  assert.equal(parseFreeOutput('{坏掉的 JSON').ok, false);
  assert.equal(parseFreeOutput('[' + '字'.repeat(20)).ok, false);
  assert.equal(parseFreeOutput('短句').ok, false);
  assert.equal(parseFreeOutput('叙'.repeat(1501)).ok, false);
  const setting = freePack().setting;
  const turn = freeTurn(setting, newFreeState(setting), quoted, { say: '试试', maxTurns: 6 });
  assert.equal(turn.ok, true);
  assert.equal(turn.free.log[0].unstructured, true);
  assert.match(freeSummaryText(setting, turn.free), /本回合由纯文本接住/);
});

test('多人动作限长、合计、归属和党名单人设注入；日志容量为 1500', () => {
  const party = normalizeStoryParty([{ who: '阿枫', tag: '勇敢' }, { who: '小汐', tag: '谨慎' }]);
  assert.deepEqual(party, [{ who: '阿枫', tag: '勇敢' }, { who: '小汐', tag: '谨慎' }]);
  const actions = normalizeFreeActions([{ who: '阿枫', say: '看四周' }, { who: '路过的人', say: '借过' }], party);
  assert.equal(actions.ok, true);
  assert.equal(actions.actions[1].who, '路人');
  assert.equal(normalizeFreeActions([{ who: '阿枫', say: '字'.repeat(501) }, { who: '小汐', say: '好' }], party).ok, true, '单条截断后有效');
  const single = normalizeFreeActions([{ who: '阿枫', say: '字'.repeat(501) }], party);
  assert.equal(single.ok, true);
  assert.equal(single.actions[0].say.length, 500, '每条发言上限为 500 字');
  assert.equal(normalizeFreeActions(Array.from({ length: 4 }, () => ({ who: '阿枫', say: '字'.repeat(500) })), party).ok, false);
  const payload = freePromptPayload(freePack().setting, newFreeState(freePack().setting), { say: actions.say, actions: actions.actions, party });
  assert.deepEqual(payload.party, party);
  assert.equal(payload.player.say, actions.say);
  const long = '字'.repeat(1500);
  const normalized = normalizeFreeState({ ...newFreeState({}), log: [{ narration: '叙述', say: long }] }, {});
  assert.equal(normalized.log[0].say.length, 1500);
});

test('自由故事只把最近两轮命中的 lore 和非空导演备注送入主持资料', () => {
  const setting = freePack().setting;
  const free = { ...newFreeState(setting), log: [
    { say: 'older clue', narration: 'old fog', from: 'owner' },
    { say: 'the brass key', narration: 'a blue door', from: 'owner' },
    { say: 'recent input', narration: 'lantern light', from: 'owner' },
  ] };
  const lorebook = [
    { keys: ['older clue'], entry: 'stale entry' },
    { keys: ['key'], entry: 'key entry' },
    { keys: ['player input'], entry: 'new input entry' },
    { keys: ['lantern'], entry: 'lantern entry' },
  ];
  const payload = freePromptPayload(setting, free, { say: 'I check the player input', lorebook, authorNote: 'Keep the mood quiet.' });
  assert.deepEqual(payload.activeLore, ['key entry', 'new input entry']);
  assert.equal(payload.authorNote, 'Keep the mood quiet.');
  assert.equal('activeLore' in freePromptPayload(setting, free, { lorebook: [{ keys: ['never-seen'], entry: 'dormant' }] }), false, 'unmatched notes are not injected');
  assert.equal('authorNote' in freePromptPayload(setting, free, { authorNote: '   ' }), false, 'empty notes cost no prompt space');
});

test('自由状态与连续回合读取按 party 归属，未知动作不自建白名单', () => {
  const party = [{ who: '阿枫', tag: '勇敢' }];
  const raw = { ...newFreeState({}), log: [{ turn: 1, narration: '有人经过。',
    actions: [{ who: '阿枫', say: '看看' }, { who: '冒名者', say: '借过' }] }] };
  const expected = [{ who: '阿枫', say: '看看' }, { who: '路人', say: '借过' }];
  const normalized = normalizeFreeState(raw, {}, party);
  assert.deepEqual(normalized.log[0].actions, expected);
  assert.deepEqual(normalizeFreeState(JSON.parse(JSON.stringify(normalized)), {}, party).log[0].actions, expected);
  assert.deepEqual(normalizeFreeState(raw).log[0].actions.map(({ who }) => who), ['路人', '路人']);
  const next = freeTurn({}, raw, { narration: narration() }, { party });
  assert.equal(next.ok, true);
  assert.deepEqual(next.free.log[0].actions, expected, '后续回合不把真实成员改成路人，也不接受冒名者');
});

test('无登记槽位的包走宽松旁白，不应用 delta 或结束请求', () => {
  const setting = { canon: [], facts: [], flags: [], counters: [], ends: [] };
  const output = { ok: true, mode: 'json', narration: narration(), delta: { invent: true }, endRequest: 'end', summary: '' };
  const turn = freeTurn(setting, newFreeState(setting), output, { maxTurns: 3 });
  assert.equal(turn.ok, true);
  assert.deepEqual(turn.free.flags, {});
  assert.equal(turn.free.ended, 'end');
  const registered = freeTurn(freePack().setting, newFreeState(freePack().setting),
    { ...output, delta: undefined, endRequest: 'missing' }, { maxTurns: 3 });
  assert.equal(registered.ok, true);
  assert.equal(registered.free.ended, null);
  assert.match(registered.endRejected, /没有登记/);
});

test('状态增量白名单：未登记、类型错、越界、未知分区都整份拒绝', () => {
  const pack = validateStoryPack(freePack()).pack;
  const free = newFreeState(pack.setting);
  assert.equal(applyFreeDelta(pack.setting, free, { flags: { 'met-keeper': true } }).ok, true);
  assert.equal(applyFreeDelta(pack.setting, free, { flags: { nope: true } }).ok, false);
  assert.equal(applyFreeDelta(pack.setting, free, { facts: { 'letter-state': 3 } }).ok, false);
  assert.equal(applyFreeDelta(pack.setting, free, { counters: { trust: 9 } }).ok, false);
  assert.equal(applyFreeDelta(pack.setting, free, { counters: { trust: 1.5 } }).ok, false);
  assert.equal(applyFreeDelta(pack.setting, free, { health: { x: 1 } }).ok, false);
  const tooMany = { flags: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`f${i}`, true])) };
  assert.equal(applyFreeDelta(pack.setting, free, tooMany).ok, false);
});

test('结局由程序判定：条件没满足时只记一次拒绝，满足了才收尾', () => {
  const pack = validateStoryPack(freePack()).pack;
  const free = newFreeState(pack.setting);
  assert.equal(evaluateWhen({ counter: 'trust', gte: 2 }, free), false);
  const early = checkEnd(pack.setting, free, 'leave-before-tide');
  assert.equal(early.ok, false);
  assert.equal(early.requested, true);
  const turn = freeTurn(pack.setting, free, { narration: narration(), endRequest: 'leave-before-tide' }, { now: 1, say: '我们想走了' });
  assert.equal(turn.ok, true);
  assert.equal(turn.free.ended, null);
  assert.match(turn.endRejected, /条件还没有满足/);
  const ready = { ...turn.free, counters: { ...turn.free.counters, trust: 3 } };
  const ended = freeTurn(pack.setting, ready, { narration: narration(), endRequest: 'leave-before-tide' }, { now: 2, say: '趁潮水还没上来' });
  assert.equal(ended.ok, true);
  assert.equal(ended.free.ended, 'leave-before-tide');
});

test('归档兜底按 ends 顺序匹配，但不会在自由回合中提前收尾', async (t) => {
  const setting = { flags: [{ id: 'lantern-lit', initial: false }, { id: 'chose-home', initial: false }],
    counters: [], facts: [], goals: [], ends: [
      { id: 'end-home', text: '回家', when: { all: [{ flag: 'lantern-lit' }, { flag: 'chose-home' }] } },
      { id: 'end-stay', text: '留下', when: { flag: 'lantern-lit' } },
    ] };
  const matched = { ...newFreeState(setting), flags: { 'lantern-lit': true, 'chose-home': true } };
  assert.deepEqual(resolveMatchedEnd(setting, matched), { id: 'end-home', text: '回家' });
  assert.deepEqual(resolveMatchedEnd(setting, { ...matched, ended: 'end-stay' }), { id: 'end-stay', text: '' });
  assert.equal(resolveMatchedEnd(setting, newFreeState(setting)), null);

  const b = await boot(t, { replies: [
    { narration: narration('灯重新亮起。'), delta: { flags: { 'lantern-lit': true, 'chose-home': true } } },
    { narration: narration('你们又安静地说了一会儿。' ) },
  ] });
  const pack = freePack({ id: 'close-fallback', title: '归档兜底测试', setting });
  const imported = await b.panel('stories', 'import', { json: JSON.stringify(pack) });
  assert.equal(imported.ok, true, imported.error);
  const card = (await b.json('fun_story_candidates')).candidates.find(({ id }) => id === 'close-fallback');
  const current = await b.json('fun_story_current');
  const started = await b.json('fun_story_start', { packId: card.id, revision: card.revision, startStamp: current.startStamp, confirm: true });
  const first = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '把灯重新点亮，也决定回家' });
  assert.equal(first.ok, true, first.error);
  assert.equal(first.free.ended, null, '条件满足也不会抢先结束告别回合');
  const farewell = await b.json('fun_story_act', { tripId: started.tripId, stamp: first.stamp, intent: 'say', say: '再陪阿岚说几句话' });
  assert.equal(farewell.ok, true, farewell.error);
  assert.equal(farewell.free.ended, null);
  const closed = await b.json('fun_story_act', { tripId: started.tripId, stamp: farewell.stamp, intent: 'close', confirm: true });
  assert.equal(closed.ok, true, closed.error);
  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  const memory = state.trips.find(({ id }) => id === closed.memoryId).storyRun;
  assert.equal(memory.free.ended, 'end-home');
  assert.equal(memory.endingNodeId, 'end-home');
  const memories = await b.panel('story', 'status');
  assert.equal(memories.memories.find(({ id }) => id === closed.memoryId).complete, true);
});

test('条件未满足时 fun_home 归档仍保持中途回家', async (t) => {
  const setting = { flags: [{ id: 'lantern-lit', initial: false }], counters: [], facts: [], goals: [],
    ends: [{ id: 'end-home', text: '回家', when: { flag: 'lantern-lit' } }] };
  const b = await boot(t, { replies: [{ narration: narration() }] });
  const imported = await b.panel('stories', 'import', { json: JSON.stringify(freePack({ id: 'unmet-close', setting })) });
  assert.equal(imported.ok, true, imported.error);
  const card = (await b.json('fun_story_candidates')).candidates.find(({ id }) => id === 'unmet-close');
  const current = await b.json('fun_story_current');
  const started = await b.json('fun_story_start', { packId: card.id, revision: card.revision, startStamp: current.startStamp, confirm: true });
  const said = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '我们还没有点亮那盏灯' });
  assert.equal(said.ok, true, said.error);
  const home = await b.tool('fun_home');
  assert.equal(home.failed, undefined);
  const memory = (await b.panel('story', 'status')).memories.find(({ packId }) => packId === 'unmet-close');
  assert.equal(memory.complete, false);
  assert.equal(memory.endingNodeId, null);
});

test('每回合合并：回合 +1、日志有界、状态合并、摘要可更新', () => {
  const pack = validateStoryPack(freePack()).pack;
  let free = newFreeState(pack.setting);
  const output = parseFreeOutput(JSON.stringify({
    narration: narration(), delta: { flags: { 'met-keeper': true }, counters: { trust: 2 }, facts: { 'letter-state': '被人从邮筒里取走了' } },
    summary: '看灯人承认信是他取走的。',
  }));
  const turn = freeTurn(pack.setting, free, output, { now: 5, from: '阿枫', say: '那封信是你拿的吗' });
  assert.equal(turn.ok, true, turn.error);
  assert.equal(turn.free.turn, 1);
  assert.equal(turn.free.flags['met-keeper'], true);
  assert.equal(turn.free.counters.trust, 2);
  assert.equal(turn.free.summary, '看灯人承认信是他取走的。');
  assert.equal(turn.free.log.at(-1).from, '阿枫');
  const normalized = normalizeFreeState({ ...turn.free, facts: { ...turn.free.facts, unknown: 'x' } }, pack.setting);
  assert.equal('unknown' in normalized.facts, false);
  assert.equal(effectiveMaxTurns({ metadata: { maxTurns: 30 } }, 40), 30);
  assert.equal(effectiveMaxTurns({ metadata: { maxTurns: 30 } }, 10), 10);
});

test('文字通道关闭时聊天里只留候选与详情两个查询', async (t) => {
  const b = await boot(t, { cfg: { funStoryTextOn: false } });
  await importFree(b);
  const names = b.world.tools().map((row) => row.name);
  // 折中：聊天里问「有什么故事」还答得上，其余故事工具全部收起来省 schema。
  assert.ok(names.includes('fun_story_candidates') && names.includes('fun_story_detail'), '两个查询要留着');
  for (const name of ['fun_story', 'fun_story_start', 'fun_story_act', 'fun_story_places', 'fun_story_current', 'fun_story_recap', 'fun_story_schedule']) {
    assert.ok(!names.includes(name), `${name} 关着时不该出现`);
  }
  const candidates = await b.json('fun_story_candidates', { full: true });
  assert.ok(candidates.candidates.some((row) => row.id === 'rain-night'), '候选仍能查');
});

test('自由模式开关关闭时场景包不可开始', async (t) => {
  const b = await boot(t, { cfg: { funStoryFree: false } });
  const card = await importFree(b);
  assert.equal(card.available, false);
  assert.match(card.reason, /自由模式未开启/);
  const current = await b.json('fun_story_current');
  const started = await b.tool('fun_story_start', { packId: card.id, revision: card.revision, startStamp: current.startStamp, confirm: true });
  assert.equal(started.failed, true);
});

test('自由模式在聊天里走一回合：落盘、旧 stamp 拒绝、不重复推进', async (t) => {
  const b = await boot(t, { replies: [{ narration: narration('看灯人没有回答。') }] });
  const started = await startFree(b);
  assert.equal(started.mode, 'free');
  const first = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '那封信是你拿的吗', from: '阿枫' });
  assert.equal(first.ok, true, first.error);
  assert.equal(first.turn, 1);
  assert.match(first.narration, /看灯人没有回答/);
  assert.equal(typeof first.report, 'string');
  assert.ok(first.report.length <= 400);
  assert.doesNotMatch(first.report, /[{}]|(?:report|narration|turn):/i, '播报字段只含可直接转述的纯文本');

  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(state.session.storyRun.free.turn, 1);
  assert.equal(state.session.storyRun.free.log.length, 1);
  assert.equal(state.session.storyRun.free.log[0].from, '阿枫');

  const stale = await b.tool('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '再问一次' });
  assert.equal(stale.failed, true);
  assert.match(stale.text, /STALE/);
  const after = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(after.session.storyRun.free.turn, 1);
});

test('多人 actions 一组只推进一回合；party 快照注入、幂等回执和原子 redo', async (t) => {
  const b = await boot(t, { replies: [
    { narration: narration('两个人一起走到灯下。') },
    '他说“再等一会儿”，雨声从屋檐落下，灯影在木板之间慢慢晃动。',
  ] });
  const party = [{ who: '阿枫', tag: '勇敢，先观察再行动' }, { who: '小汐', tag: '谨慎，留意周围声响' }];
  const started = await startFree(b, party);
  assert.deepEqual(started.party, party);
  assert.deepEqual((await b.json('fun_story_current')).party, party);
  const actions = [{ who: '阿枫', say: '我走近灯塔看看。' }, { who: '小汐', say: '我留在门边听雨声。' }];
  const first = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', actions });
  assert.equal(first.ok, true, first.error);
  assert.equal(first.turn, 1);
  assert.equal(first.recorded, 2);
  assert.ok(first.stamp && first.stamp !== started.stamp);
  assert.match(first.report, /两个人一起/);
  assert.ok(first.report.length <= 400);
  assert.match(b.requests[0].brief, /勇敢，先观察再行动/);
  assert.match(b.requests[0].brief, /小汐：我留在门边听雨声/);

  const replay = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', actions });
  assert.equal(replay.alreadyCommitted, true);
  assert.equal(replay.stamp, first.stamp);
  assert.equal(b.requests.length, 1, '重复回执不再次调用主持');

  const redone = await b.json('fun_story_act', { tripId: started.tripId, stamp: first.stamp, intent: 'redo', say: '补上大家回头确认了灯还亮着。' });
  assert.equal(redone.ok, true, redone.error);
  assert.equal(redone.turn, 1, '回滚加重做原子完成，净回合仍为一');
  assert.equal(redone.unstructured, true);
  assert.match(redone.summary, /本回合由纯文本接住/);
  assert.notEqual(redone.stamp, first.stamp);

  const rewind = await b.json('fun_story_act', { tripId: started.tripId, stamp: redone.stamp, intent: 'redo' });
  assert.equal(rewind.rewound, true);
  assert.equal(rewind.turn, 0);
  assert.notEqual(rewind.stamp, started.stamp, 'redo 计数避免回到旧 stamp');
  const rewindReplay = await b.json('fun_story_act', { tripId: started.tripId, stamp: redone.stamp, intent: 'redo' });
  assert.equal(rewindReplay.alreadyCommitted, true);
});

test('自由模式「再来一段」只抬高本段下限，最多三段', () => {
  const setting = freePack().setting;
  const maxTurns = 2;
  const spent = { ...newFreeState(setting), turn: 2, turnBase: 0 };
  assert.equal(freeTurnsLeft(spent, maxTurns), 0);
  assert.equal(freeCanContinue(spent, maxTurns), true);
  assert.equal(freeSegmentsLeft(spent), 2);
  assert.equal(continueFreeSegment({ ...spent, turn: 1 }, maxTurns).ok, false, '没用完不能开新段');
  const second = continueFreeSegment(spent, maxTurns);
  assert.equal(second.ok, true);
  assert.equal(second.free.segment, 1);
  assert.equal(second.free.turnBase, 2);
  assert.equal(freeTurnsLeft(second.free, maxTurns), 2);
  assert.equal(freeCanContinue(second.free, maxTurns), false, '新的一段又能说了');
  const turn = freeTurn(setting, second.free, { narration: narration() }, { maxTurns });
  assert.equal(turn.ok, true);
  assert.equal(turn.free.turn, 3);
  const third = continueFreeSegment({ ...turn.free, turn: 4 }, maxTurns);
  assert.equal(third.free.segment, 2);
  const refused = continueFreeSegment({ ...turn.free, turn: 6, turnBase: 4, segment: 2 }, maxTurns);
  assert.equal(refused.ok, false);
  assert.match(refused.error, /3 段/);
  assert.equal(continueFreeSegment({ ...spent, ended: 'leave-before-tide' }, maxTurns).ok, false, '收尾后不再续段');
});

test('自由模式回合说完后在面板里显式再来一段，段号落盘且最多三段', async (t) => {
  const b = await boot(t, { cfg: { funStoryFreeTurns: 1 }, replies: [{ narration: narration('第一段') }, { narration: narration('第二段') }] });
  const started = await startFree(b);
  assert.equal(started.free.maxTurns, 1);
  assert.equal(started.free.segment, 1);
  assert.equal(started.free.turnsLeft, 1);
  const first = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '看灯人，借个火' });
  assert.equal(first.ok, true, first.error);
  assert.equal(first.free.turnsLeft, 0);
  assert.equal(first.free.canContinue, true);
  const spent = await b.panel('story', 'status');
  assert.equal(spent.trip.free.canContinue, true);
  assert.equal(spent.trip.free.segmentsLeft, 2);
  assert.equal((await b.panel('story', 'segment', { tripId: spent.trip.id, stamp: spent.trip.stamp })).ok, false, '开新的一段必须显式确认');
  const second = await b.panel('story', 'segment', { tripId: spent.trip.id, stamp: spent.trip.stamp, confirm: true });
  assert.equal(second.ok, true, second.error);
  assert.equal(second.trip.free.segment, 2);
  assert.equal(second.trip.free.turnsLeft, 1);
  assert.equal(second.trip.free.canContinue, false);
  assert.equal((await b.panel('story', 'segment', { tripId: second.trip.id, stamp: second.trip.stamp, confirm: true })).ok, false, '没用完不需要新的一段');
  const said = await b.panel('story', 'say', { tripId: second.trip.id, stamp: second.trip.stamp, say: '这一段再说一句' });
  assert.equal(said.ok, true, said.error);
  assert.equal(said.trip.free.turn, 2);
  assert.equal(said.trip.free.segment, 2);
  const disk = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(disk.session.storyRun.free.segment, 1, '段号落盘');
  assert.equal(disk.session.storyRun.free.turnBase, 1, '本段起点落盘');
});

test('故事自动配图 cadence：自由模式段内节流，段落结束触发，step 每戳触发', async (t) => {
  for (const cadence of ['segment', 'step']) {
    const events = [];
    const b = await boot(t, {
      cfg: { funStoryImages: true, funStoryAutoImages: true, funStoryImageSource: '', funStoryAutoImageCadence: cadence, funStoryFreeTurns: 3 },
      host: { pushEvent: (event) => events.push(event) },
      replies: [{ narration: narration('第一步') }, { narration: narration('第二步') }, { narration: narration('第三步') }],
    });
    const started = await startFree(b);
    await b.panel('story', 'status');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(events.length, 1, `${cadence}: opening triggers once`);
    let current = started;
    for (let index = 0; index < 3; index++) {
      const result = await b.json('fun_story_act', { tripId: started.tripId, stamp: current.stamp, intent: 'say', say: `继续第${index + 1}步` });
      assert.equal(result.ok, true, result.error);
      current = result;
      await b.panel('story', 'status');
      await new Promise((resolve) => setImmediate(resolve));
      const expected = cadence === 'step' ? index + 2 : index < 2 ? 1 : 2;
      assert.equal(events.length, expected, `${cadence}: free turn ${index + 1}`);
    }
  }
});

test('主持返回非法状态时这一回合不提交，进度和日志都不变', async (t) => {
  const invalid = { narration: narration(), delta: { flags: { 'not-registered': true } } };
  const b = await boot(t, { replies: [invalid, invalid] });
  const started = await startFree(b);
  const failed = await b.tool('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '我想去栈桥' });
  assert.equal(failed.failed, true);
  assert.match(failed.text, /没有登记/);
  const failure = JSON.parse(failed.text);
  assert.match(failure.error, /这一回合没有提交.*调用额度已消耗/);
  assert.equal(failure.current.stamp, started.stamp);
  assert.equal(failure.current.free.turn, 0);
  assert.ok(failure.nextActions.length);
  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(state.session.storyRun.free.turn, 0);
  assert.equal(state.session.storyRun.free.log.length, 0);
  assert.ok(state.session.storyRun.freeCalls >= 1);
});

test('自由模式的回合上限来自用户设置与场景包的较小值', async (t) => {
  const b = await boot(t, { cfg: { funStoryFreeTurns: 1 } });
  const started = await startFree(b);
  assert.equal(started.free.maxTurns, 1);
  const one = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '看灯人，借个火' });
  assert.equal(one.ok, true, one.error);
  const two = await b.tool('fun_story_act', { tripId: started.tripId, stamp: one.stamp ?? started.stamp, intent: 'say', say: '再问一句' });
  assert.equal(two.failed, true);
  assert.match(two.text, /回合数已经用完/);
  const failure = JSON.parse(two.text);
  assert.equal(failure.current.free.turnsLeft, 0);
  assert.ok(failure.nextActions.some(({ channel, action }) => channel === 'panel' && action === 'segment'));
  assert.ok(!failure.nextActions.some(({ params }) => params?.intent === 'say' || params?.intent === 'auto'));
});

test('面板也能推进自由模式：不受文字通道开关限制', async (t) => {
  const b = await boot(t, { cfg: { funStoryTextOn: false }, replies: [{ narration: narration() }] });
  const card = await importFree(b);
  const status = await b.panel('story', 'status');
  assert.equal(status.ok, true);
  const started = await b.panel('story', 'start', { startStamp: status.startStamp, packId: card.id, revision: card.revision });
  assert.equal(started.ok, true, started.error);
  assert.equal(started.trip.mode, 'free');
  const said = await b.panel('story', 'say', { tripId: started.trip.id, stamp: started.trip.stamp, say: '我先去看看那盏灯' });
  assert.equal(said.ok, true, said.error);
  assert.equal(said.trip.free.turn, 1);
  assert.match(said.lastSay.narration, /雨声/);
  const stale = await b.panel('story', 'say', { tripId: started.trip.id, stamp: started.trip.stamp, say: '再说一次' });
  assert.equal(stale.ok, false);
  assert.match(stale.error, /进度已经变了/);
});

test('自由模式可以退回上一回合：状态与日志一起回滚，额度不退', async (t) => {
  const b = await boot(t);
  const started = await startFree(b);
  const first = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '第一句' });
  assert.equal(first.turn, 1);
  const before = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  const rewind = await b.panel('story', 'rewind', {});
  assert.equal(rewind.ok, true, rewind.error);
  assert.equal(rewind.trip.free.turn, 0);
  assert.equal(rewind.trip.free.log.length, 0);
  const after = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(after.session.storyRun.free.turn, 0);
  assert.equal(after.session.storyRun.freeCalls, before.session.storyRun.freeCalls, '已经花掉的调用不退');
  const empty = await b.panel('story', 'rewind', {});
  assert.equal(empty.ok, false);
  assert.match(empty.error, /还没有可以退回/);
});

test('自由模式生图用最后一条叙述，不拿选项式事件凑', async (t) => {
  const b = await boot(t, { cfg: { funStoryImages: true } });
  const started = await startFree(b);
  await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '我去看看那盏灯' });
  const result = await b.panel('story', 'storyImage');
  assert.equal(result.ok, true, result.error);
  assert.match(result.image.prompt, /看灯人把灯举高/);
  assert.match(result.image.prompt, /栈桥/);
  assert.equal(result.image.status === 'delegated' || result.image.status === 'unavailable', true);
});

test('文字通道一次提交后 stamp 变化，重复同一句不会双推进', async (t) => {
  const b = await boot(t, { replies: [{ narration: narration() }] });
  const started = await startFree(b);
  const args = { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '看灯人，借个火' };
  const first = await b.json('fun_story_act', args);
  assert.equal(first.ok, true, first.error);
  const again = await b.tool('fun_story_act', args);
  assert.equal(JSON.parse(again.text).alreadyCommitted, true);
  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(state.session.storyRun.free.turn, 1);
});

test('选项式故事在聊天里：原话命中直接生效，对不上先给待确认提议', async (t) => {
  const b = await boot(t);
  const imported = await b.panel('stories', 'import', { json: JSON.stringify(staticPack()) });
  assert.equal(imported.ok, true, imported.error);
  const candidates = await b.json('fun_story_candidates');
  const card = candidates.candidates.find((row) => row.id === 'pier-page');
  const current = await b.json('fun_story_current');
  const started = await b.json('fun_story_start', { packId: card.id, revision: card.revision, startStamp: current.startStamp, confirm: true });
  assert.equal(started.ok, true, started.error);

  // 开局后先走到起始区域（故事节点绑在「步道」上）。
  const moved = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '往里走' });
  assert.equal(moved.ok, true, moved.error);
  assert.ok(moved.pending, '应出现待选事件');
  assert.equal(moved.pending.options.length, 2);

  // 原话正好包含选项文字：直接提交。
  const hit = await b.json('fun_story_act', { tripId: moved.stamp ? started.tripId : started.tripId, stamp: moved.stamp, intent: 'say', say: '我捡起来看' });
  assert.equal(hit.ok, true, hit.error);
  assert.equal(hit.chosen, 'pick');
  assert.equal(hit.pending, null);
  assert.match(hit.result, /捡了起来/);
});

test('选项式故事的选择对不上时，先返回 proposalId，确认后才提交', async (t) => {
  const b = await boot(t, { replies: [{ optionId: 'walk', reason: '用户想靠近栏杆' }] });
  const imported = await b.panel('stories', 'import', { json: JSON.stringify(staticPack()) });
  assert.equal(imported.ok, true, imported.error);
  const card = (await b.json('fun_story_candidates')).candidates.find((row) => row.id === 'pier-page');
  const current = await b.json('fun_story_current');
  const started = await b.json('fun_story_start', { packId: card.id, revision: card.revision, startStamp: current.startStamp, confirm: true });
  const moved = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '往里走' });
  const proposal = await b.json('fun_story_act', { tripId: started.tripId, stamp: moved.stamp, intent: 'say', say: '我想靠水近一点' });
  assert.equal(proposal.ok, true, proposal.error);
  assert.equal(proposal.needConfirm, true);
  assert.equal(proposal.optionId, 'walk');
  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.ok(state.session.pendingChoice, '未确认时不能提交');
  const confirmed = await b.json('fun_story_act', { tripId: started.tripId, stamp: moved.stamp, intent: 'say', proposalId: proposal.proposalId, optionId: 'walk' });
  assert.equal(confirmed.ok, true, confirmed.error);
  assert.equal(confirmed.chosen, 'walk');
});

// ---- 自由模式的自演（「鱼自己玩」） ------------------------------------------

test('自演的一句只收 say / reason；给她的资料里没有结局、节拍和秘密', () => {
  const good = parseFreeLine(JSON.stringify({ say: '我把灯杆接过来，先掂一掂它有多沉。', reason: '她想先确认自己拿得动' }));
  assert.equal(good.ok, true, good.error);
  assert.equal(good.say, '我把灯杆接过来，先掂一掂它有多沉。');
  assert.equal(parseFreeLine(JSON.stringify({ say: '好' })).ok, false, '太短');
  assert.equal(parseFreeLine(JSON.stringify({ say: '我走过去。', narration: '越权写旁白' })).ok, false, '多余字段');
  assert.equal(parseFreeLine(JSON.stringify({ say: '我走过去。', reason: '  ' })).ok, false, '空理由');
  assert.equal(parseFreeLine('不是 JSON').ok, false);
  const long = parseFreeLine(JSON.stringify({ say: '字'.repeat(400) }));
  assert.equal(long.ok, true);
  assert.equal(long.say.length, 300, '超长按上限截断');

  const setting = freePack().setting;
  const payload = freeLinePayload(setting, newFreeState(setting));
  assert.equal('ends' in payload, false, '不能让她看到结局原文');
  assert.equal('beats' in payload, false, '不能给她下一拍');
  assert.equal(JSON.stringify(payload).includes('secret'), false, '秘密一律不给');
  assert.deepEqual(payload.canon, setting.canon);
  assert.equal(payload.locations.length, setting.locations.length);
  assert.equal(typeof payload.locations[0].name, 'string');
  assert.equal(payload.turn, 1);
});

test('自演请求要过宿主那道闸门：以「在虚构故事里，」开头、2500 字以内、不带 tools', async () => {
  const seen = [];
  const cognition = { request: async (payload) => {
    seen.push(payload);
    return { text: JSON.stringify({ say: '我把灯杆接过来。', reason: '她不想再等' }) };
  } };
  const setting = freePack().setting;
  const free = newFreeState(setting);
  const first = await requestFreeLine(cognition, freeLinePayload(setting, free));
  assert.equal(first.ok, true, first.error);
  assert.equal(seen[0].brief.startsWith('在虚构故事里，'), true, '宿主按这个前缀认请求');
  assert.ok(seen[0].brief.length <= 2500, `brief ${seen[0].brief.length}`);
  assert.deepEqual(seen[0].tools, []);
  assert.equal(seen[0].hint.rounds, 1);

  const heavy = {
    ...freeLinePayload(setting, free),
    canon: Array.from({ length: 10 }, (_, index) => `正史第${index}条` + '字'.repeat(180)),
    recent: Array.from({ length: 5 }, () => ({ from: '鱼', say: '字'.repeat(900), narration: '字'.repeat(900) })),
    summary: '字'.repeat(200),
  };
  const second = await requestFreeLine(cognition, heavy);
  assert.equal(second.ok, true, second.error);
  const brief = seen[1].brief;
  assert.ok(brief.length <= 2500, `brief ${brief.length} 超过了宿主上限`);
  assert.ok(brief.includes('正史第0条'), 'canon 不能被整段丢掉');
  assert.equal(brief.includes(setting.forbidden[0]), false, '超长时先丢 forbidden');
});

test('宿主拒绝时把它的原话带回来，不再笼统地说超时', async () => {
  const cognition = { request: async () => ({ error: 'Unsupported story decision request' }) };
  const out = await requestFreeLine(cognition, { premise: 'x', canon: [], forbidden: [], locations: [], party: [],
    summary: '', turn: 1, state: { facts: {}, flags: {}, counters: {} }, recent: [] });
  assert.equal(out.ok, false);
  assert.match(out.error, /Unsupported story decision request/);
});

test('每段旁白调用上限：20 回合的包是 88，往后每段再加 88', () => {
  assert.equal(freeCallsLimit({ segment: 0 }, 20), 88);
  assert.equal(freeCallsLimit({ segment: 1 }, 20), 176);
  assert.equal(freeCallsLimit({ segment: 2 }, 20), 264);
  assert.equal(freeCallsLimit({}, 20), 88);
  // 旧口径 44/段是 maxTurns*2+4；新口径给到每回合 4 次 + 段底 8。
  assert.equal(freeCallsLimit({ segment: 0 }, 20), 20 * 4 + 8);
});

test('宿主主持旁白：brief 以「请主持这段虚构故事：」开头、2400 字以内、正史不丢', async () => {
  const seen = [];
  const cognition = { request: async (payload) => { seen.push(payload); return { text: JSON.stringify({ narration: '灯杆往上抬起一线，雾退开半步，阿岚没有动。' }) }; } };
  const setting = freePack().setting;
  const free = newFreeState(setting);
  const heavy = {
    ...freePromptPayload(setting, free, { say: '我握住灯杆', from: '青', turn: 3 }),
    canon: ['正史第0条' + '字'.repeat(160), '正史第1条' + '字'.repeat(160)],
    recent: Array.from({ length: 5 }, () => ({ from: '青', say: '字'.repeat(500), narration: '字'.repeat(500) })),
    summary: '字'.repeat(200),
  };
  const out = await requestFreeTurn(cognition, heavy, '', 5_000, true);
  assert.equal(out.ok, true, out.error);
  assert.equal(seen[0].brief.startsWith(HOST_NARRATOR_PREFIX), true, '宿主按这个前缀认旁白');
  assert.ok(seen[0].brief.length <= FREE_NARRATE_BRIEF_MAX, `brief ${seen[0].brief.length}`);
  assert.ok(seen[0].brief.includes('正史第0条'), 'canon 不能被整段丢掉');
  assert.deepEqual(seen[0].tools, []);
  assert.equal(seen[0].hint.rounds, 1);
  // 压缩后的 payload 自己也要在上限内，留出指令的余量。
  assert.ok(JSON.stringify(fitNarratePayload(heavy)).length <= 1650);
});

test('宿主没有 v2 补丁时，回执直接说清楚要更新补丁', async () => {
  const cognition = { request: async () => ({ error: 'Unsupported story request' }) };
  const out = await requestFreeTurn(cognition, { premise: 'x' }, '', 5_000, true);
  assert.equal(out.ok, false);
  assert.match(out.error, /兼容补丁 v2/);
});

test('外接主持超时/失败时，把上游那句话原样带到回执里', async () => {
  const cognition = { request: async () => { throw new Error('主持接口等待超时；上游可能仍计费，可以有限重试。'); } };
  const turn = await requestFreeTurn(cognition, { premise: 'x' });
  assert.equal(turn.ok, false);
  assert.match(turn.error, /等待超时/);

  const line = await requestFreeLine(cognition, { premise: 'x', canon: [], forbidden: [], locations: [], party: [],
    summary: '', turn: 1, state: { facts: {}, flags: {}, counters: {} }, recent: [] });
  assert.equal(line.ok, false);
  assert.match(line.error, /等待超时/);
});

test('自由模式自演：签票的一句走正常主持通道，回执记在鱼名下', async (t) => {
  const b = await boot(t, { replies: [
    { say: '我把灯杆接过来，先掂一掂它有多沉。', reason: '她想先确认自己拿得动' },
    { narration: narration() },
    { narration: narration() },
  ] });
  await startFree(b);
  const status = await b.panel('story', 'status');
  const steps = { tripId: status.trip.id, stamp: status.trip.stamp };

  const before = await b.panel('story', 'improvise', { ...steps });
  assert.equal(before.ok, false, '没有授权时不能自演');

  const mode = await b.panel('story', 'mode', { ...steps, enabled: true });
  assert.equal(mode.ok, true, mode.error);
  assert.ok(mode.autonomy.token, '开启后要有租约');
  assert.equal(mode.autoplay, true);

  const improvised = await b.panel('story', 'improvise', { ...steps, token: mode.autonomy.token });
  assert.equal(improvised.ok, true, improvised.error);
  assert.equal(improvised.say, '我把灯杆接过来，先掂一掂它有多沉。');
  assert.ok(improvised.ticket, '要有可核验的票');

  const said = await b.panel('story', 'say', { tripId: steps.tripId, stamp: improvised.trip.stamp,
    say: improvised.say, auto: true, token: mode.autonomy.token, ticket: improvised.ticket });
  assert.equal(said.ok, true, said.error);
  assert.equal(said.trip.free.turn, 1);
  assert.equal(said.trip.free.log.at(-1).from, '鱼');
  assert.equal(said.trip.budget.steps, 1, '一句算一步');
  assert.equal(said.trip.budget.calls, 1, '一句算一次决定');
  assert.match(b.requests[1].brief, /"from":"鱼"/);

  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.ok(state.storyReceipts.some((row) => row.action === 'say' && row.actor === 'fish'), '回执要记在鱼名下');
  assert.ok(!state.storyReceipts.some((row) => row.action === 'say' && row.actor === 'owner'), '这一句不是主人写的');

  const replay = await b.panel('story', 'say', { tripId: steps.tripId, stamp: improvised.trip.stamp,
    say: improvised.say, auto: true, token: mode.autonomy.token, ticket: improvised.ticket });
  assert.equal(replay.ok, false, '同一张票只能提交一次');

  const manual = await b.panel('story', 'say', { tripId: said.trip.id, stamp: said.trip.stamp, say: '我自己来一句。' });
  assert.equal(manual.ok, true, manual.error);
  assert.equal(manual.autoplay, false, '你说了一句就是接管');
});

test('自由自演 batch:3 逐句签票计次，一条回执汇总三回合', async (t) => {
  const replies = Array.from({ length: 3 }, () => [{ say: '我接过灯杆，去栈桥边看一看。' }, { narration: narration() }]).flat();
  const b = await boot(t, { replies });
  const started = await startFree(b);
  const mode = await b.panel('story', 'mode', { tripId: started.tripId, stamp: started.stamp, enabled: true });
  const result = await b.tool('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'auto', token: mode.autonomy.token, batch: 3 });
  assert.equal(result.failed, undefined, result.text);
  const payload = JSON.parse(result.text);
  assert.equal(payload.batch.completed, 3);
  assert.equal(payload.batch.stop, 'requested');
  assert.equal(payload.batch.summaries.length, 3);
  assert.equal(payload.budget.steps, 3);
  assert.equal(payload.budget.calls, 3);
  assert.equal(b.requests.length, 6);
  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(state.session.storyRun.free.turn, 3);
  assert.equal(state.storyReceipts.filter(({ action, actor }) => action === 'say' && actor === 'fish').length, 3);
  assert.ok(payload.batch.summaries.every(({ receipt }) => receipt.actor === 'fish' && receipt.stepId && receipt.stamp));
  assert.equal(state.session.storyRun.freeCalls, 3);
});

test('自由自演批量在决定额度用完时停下，不自动续段', async (t) => {
  const b = await boot(t, { cfg: { funAutoCalls: 1 }, replies: [{ say: '我接过灯杆，去栈桥边看一看。' }, { narration: narration() }] });
  const started = await startFree(b);
  const mode = await b.panel('story', 'mode', { tripId: started.tripId, stamp: started.stamp, enabled: true });
  const result = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'auto', token: mode.autonomy.token, batch: 10 });
  assert.equal(result.batch.completed, 1);
  assert.equal(result.batch.remaining, 9);
  assert.equal(result.batch.stop, 'calls');
  assert.deepEqual([result.budget.steps, result.budget.calls, result.budget.segment], [1, 1, 0]);
  assert.equal(b.requests.length, 2);
});

test('自由自演 batch 硬上限十步，单回合默认 batch:1 仍须显式授权', async (t) => {
  const b = await boot(t, { cfg: { funAutoSteps: 200, funAutoCalls: 120 }, replies:
    Array.from({ length: 12 }, () => [{ say: '我接过灯杆，去栈桥边看一看。' }, { narration: narration() }]).flat() });
  const pack = freePack();
  pack.metadata.maxTurns = 20;
  const imported = await b.panel('stories', 'import', { json: JSON.stringify(pack) });
  assert.equal(imported.ok, true, imported.error);
  const status = await b.panel('story', 'status');
  const card = status.catalog.find(({ id }) => id === pack.id);
  const started = await b.panel('story', 'start', { packId: card.id, revision: card.revision, startStamp: status.startStamp });
  const mode = await b.panel('story', 'mode', { tripId: started.trip.id, stamp: started.trip.stamp, enabled: true });
  const result = await b.panel('story', 'auto', { tripId: started.trip.id, stamp: started.trip.stamp, token: mode.autonomy.token, batch: 10 });
  assert.equal(result.ok, true, result.error);
  assert.equal(result.batch.completed, 10);
  assert.equal(result.batch.stop, 'requested');
  assert.equal(result.trip.free.turn, 10);
  assert.equal(b.requests.length, 20);
  const single = await b.json('fun_story_act', { tripId: result.trip.id, stamp: result.trip.stamp, token: mode.autonomy.token, intent: 'auto' });
  assert.equal(single.batch.completed, 1);
  assert.equal(single.batch.requested, 1);
  assert.equal(single.budget.steps, 11);
  assert.equal(b.requests.length, 22);
});

test('自由自演批量等待主持时可暂停，迟到旁白不提交且保留已花额度', async (t) => {
  let finishNarration;
  const narrationEntered = Promise.withResolvers();
  let requests = 0;
  const b = await boot(t, { request: async () => {
    requests++;
    if (requests === 1) return { text: JSON.stringify({ say: '我接过灯杆，去栈桥边看一看。' }) };
    return new Promise((resolve) => {
      finishNarration = resolve;
      narrationEntered.resolve();
    });
  } });
  const started = await startFree(b);
  const identity = { tripId: started.tripId, stamp: started.stamp };
  const mode = await b.panel('story', 'mode', { ...identity, enabled: true });
  const running = b.panel('story', 'auto', { ...identity, token: mode.autonomy.token, batch: 3 });
  await Promise.race([
    narrationEntered.promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Timed out waiting for narration request')), 5000)),
  ]);
  assert.equal(typeof finishNarration, 'function');
  const during = await b.panel('story', 'status');
  assert.equal(during.trip.stamp, identity.stamp);
  await b.panel('story', 'pause', { tripId: identity.tripId, token: mode.autonomy.token });
  finishNarration({ text: JSON.stringify({ narration: narration() }) });
  const result = await running;
  assert.equal(result.ok, false);
  assert.equal(result.batch.completed, 0);
  assert.equal(result.batch.remaining, 3);
  assert.match(result.batch.reason, /这一回合没有提交.*调用额度已消耗/);
  assert.doesNotMatch(result.batch.reason, /进度没有变化/);
  assert.equal(result.current.tripId, started.tripId);
  assert.equal(result.current.free.turn, 0);
  assert.ok(result.nextActions.some(({ channel, action }) => channel === 'panel' && action === 'mode'));
  assert.equal(result.trip.free.turn, 0);
  assert.deepEqual([result.trip.budget.steps, result.trip.budget.calls], [0, 1]);
  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(state.session.storyRun.freeCalls, 1);
  assert.equal(state.session.storyRun.free.turn, 0);
  assert.equal(requests, 2);
});

test('面板自由 say 保留 STALE 与公开上下文，redo 空输入失败也自包含', async (t) => {
  const b = await boot(t);
  const started = await startFree(b);
  const stale = await b.panel('story', 'say', { tripId: started.tripId, stamp: 'old', say: '看看灯' });
  assert.equal(stale.ok, false);
  assert.equal(stale.code, 'STALE');
  assert.equal(stale.stamp, started.stamp);
  assert.equal(stale.current.stamp, started.stamp);
  assert.deepEqual(Object.keys(stale.current.free).sort(), ['turn', 'maxTurns', 'turnsLeft', 'segment', 'segmentsLeft', 'canContinue', 'ended'].sort());
  assert.ok(stale.nextActions.some(({ params }) => params?.intent === 'say'));
  const redo = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'redo' });
  assert.equal(redo.ok, false);
  assert.match(redo.error, /还没有可以退回/);
  assert.equal(redo.current.free.turn, 0);
  assert.ok(redo.nextActions.length);
});

test('主持等待时结束故事，失败回执重新采样且不冒充旧行程', async (t) => {
  const entered = Promise.withResolvers();
  const finish = Promise.withResolvers();
  const b = await boot(t, { request: async () => { entered.resolve(); return finish.promise; } });
  const started = await startFree(b);
  const running = b.tool('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '看看灯' });
  await entered.promise;
  const closed = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'close', confirm: true });
  assert.equal(closed.ok, true);
  finish.resolve({ text: '{invalid' });
  const result = await running;
  assert.equal(result.failed, true);
  const failure = JSON.parse(result.text);
  assert.equal(failure.current.state, 'none');
  assert.equal(failure.current.tripId, undefined);
  assert.ok(failure.current.startStamp);
  assert.ok(failure.nextActions.some(({ tool }) => tool === 'fun_story_start'));
});

test('自由自演批量到本段回合上限停下，不能用 batch 搭配手动提交', async (t) => {
  const b = await boot(t, { cfg: { funStoryFreeTurns: 5 }, replies:
    Array.from({ length: 5 }, () => [{ say: '我接过灯杆，去栈桥边看一看。' }, { narration: narration() }]).flat() });
  const started = await startFree(b);
  const identity = { tripId: started.tripId, stamp: started.stamp };
  const denied = await b.tool('fun_story_act', { ...identity, intent: 'say', say: '用户自己说。', batch: 2 });
  assert.equal(denied.failed, true);
  const mode = await b.panel('story', 'mode', { ...identity, enabled: true });
  const result = await b.json('fun_story_act', { ...identity, intent: 'auto', token: mode.autonomy.token, batch: 10 });
  assert.equal(result.batch.completed, 5);
  assert.equal(result.batch.remaining, 5);
  assert.equal(result.batch.stop, 'segment');
  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.equal(state.session.storyRun.free.segment, 0);
  assert.equal(state.session.storyRun.budget.segment, 0);
  assert.equal(b.requests.length, 10);
});

test('自由自演批量遇结局只汇报并等待 close 确认', async (t) => {
  const b = await boot(t, { replies: [{ say: '我接过灯杆，去栈桥边看一看。' },
    { narration: narration(), delta: { counters: { trust: 2 } }, endRequest: 'leave-before-tide' }] });
  const started = await startFree(b);
  const identity = { tripId: started.tripId, stamp: started.stamp };
  const mode = await b.panel('story', 'mode', { ...identity, enabled: true });
  const result = await b.json('fun_story_act', { ...identity, intent: 'auto', token: mode.autonomy.token, batch: 3 });
  assert.equal(result.batch.completed, 1);
  assert.equal(result.batch.stop, 'confirm');
  assert.equal(result.step, 'close');
  const state = JSON.parse(await readFile(b.world.stateFile(), 'utf8'));
  assert.ok(state.session);
  assert.equal(state.trips.length, 0);
});

test('主持还在路上时，status 不会被排到锁后面', async (t) => {
  const waiting = [];
  const b = await boot(t, { request: () => new Promise((resolve) => { waiting.push(resolve); }) });
  await startFree(b);
  const before = await b.panel('story', 'status');
  const steps = { tripId: before.trip.id, stamp: before.trip.stamp };
  const saying = b.panel('story', 'say', { ...steps, say: '我先进屋。' });
  await new Promise((resolve) => setTimeout(resolve, 20));
  const started = Date.now();
  const during = await b.panel('story', 'status');
  const waited = Date.now() - started;
  assert.ok(waited < 1000, 'status 不该等主持，实际等了 ' + waited + 'ms');
  assert.equal(during.trip.stamp, steps.stamp, '这一回合还没提交');
  waiting.shift()({ text: JSON.stringify({ narration: narration() }) });
  const done = await saying;
  assert.equal(done.ok, true, done.error);
});

test('内置无预设结局的咖啡店故事可请求收尾并归档为完成', async (t) => {
  const b = await boot(t, { replies: [
    { say: '我们为这杯饮料取名叫雨后配方。' },
    { narration: narration('菜单上终于留下了名字，大家笑着道别。'), endRequest: 'end' },
  ] });
  const candidate = (await b.json('fun_story_candidates')).candidates.find(({ id }) => id === 'free-cafe-recipe');
  assert.ok(candidate, 'built-in cafe story should be available');
  const current = await b.json('fun_story_current');
  const started = await b.json('fun_story_start', {
    packId: candidate.id, revision: candidate.revision, startStamp: current.startStamp, confirm: true,
  });
  assert.equal(started.ok, true, started.error);
  const turn = await b.json('fun_story_act', {
    tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '给这杯特调取个名字。',
  });
  assert.equal(turn.ok, true, turn.error);
  assert.equal(turn.free.ended, 'end');
  const closed = await b.json('fun_story_act', {
    tripId: started.tripId, stamp: turn.stamp, intent: 'close', confirm: true,
  });
  assert.equal(closed.ok, true, closed.error);
  const memories = await b.panel('story', 'status');
  const memory = memories.memories.find(({ id }) => id === closed.memoryId);
  assert.equal(memory.complete, true);
  assert.equal(memory.endingNodeId, 'end');
});

test('无预设 ends 的宿主持人提示允许主动填写 endRequest', async () => {
  let brief = '';
  const cognition = { request: async (payload) => {
    brief = payload.brief;
    return { text: JSON.stringify({ narration: narration() }) };
  } };
  const result = await requestFreeTurn(cognition, { premise: '咖啡店', ends: [] }, '', 5_000, true);
  assert.equal(result.ok, true, result.error);
  assert.match(brief, /没有预设 ends.*主动填写 endRequest/);
  assert.ok(brief.length <= FREE_NARRATE_BRIEF_MAX);
});
