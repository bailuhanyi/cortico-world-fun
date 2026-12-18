import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { FunWorld } from '../src/world.js';
import { StoryChat } from '../src/story-chat.js';
import { cleanup } from './tmp.mjs';

const narration = '山路尽头亮起了一盏纸灯，鱼轻轻拉住你的袖子。';
const reply = JSON.stringify({ narration });
const params = (event) => JSON.parse(event.text.split('\n')[1]);

async function fixture(context, options = {}) {
  const dataDir = await mkdtemp(join(process.env.TEMP || process.cwd(), 'fun-chat-'));
  cleanup(context, dataDir);
  const cfg = { enabled: true, funStoryTextOn: true, funStoryFree: true, ...options.cfg };
  const world = new FunWorld({ dataDir, cfg, storySecretsFactory: options.secrets });
  const events = [];
  const sent = Promise.withResolvers();
  await world.start({
    pushEvent(event, delivery) {
      events.push({ event, delivery });
      if (event.type === 'fun_story_narrate') sent.resolve(event);
      return true;
    },
    ...options.host,
  });
  cleanup(context, world);
  const panel = (method, input = {}) => world.webUi().invoke('story', method, [input]);
  const act = (input) => world.tools().find(({ name }) => name === 'fun_story_act').handler(input);
  const run = async () => JSON.parse(await readFile(world.stateFile(), 'utf8')).session?.storyRun;
  const start = async () => {
    const status = await panel('status');
    const card = status.catalog.find((item) => item.mode === 'free' && item.available);
    const started = await panel('start', { packId: card.id, revision: card.revision, startStamp: status.startStamp });
    assert.equal(started.ok, true, started.error);
    return { tripId: started.trip.id, stamp: started.trip.stamp };
  };
  return { world, panel, act, start, run, cfg, events, sent: sent.promise };
}

test('普通 Coo 没有专用接口时，面板先确认再发送，重复回执只记一回合', { timeout: 5000 }, async (context) => {
  const app = await fixture(context);
  const input = { ...await app.start(), say: '沿着山路向上走。' };
  assert.equal((await app.panel('status')).narrationMode, 'main-chat');
  const declined = await app.panel('say', input);
  assert.equal(declined.ok, false);
  assert.match(declined.error, /聊天和记忆/);
  assert.equal(app.events.length, 0);
  assert.equal((await app.run()).freeCalls ?? 0, 0);
  const pending = app.panel('say', { ...input, acceptChatRisk: true });
  const event = await app.sent;
  assert.deepEqual(app.events[0].delivery, { deliver: true, trigger: 'flush' });
  assert.match(event.text, /沿着山路向上走/);
  assert.doesNotMatch(event.text, /"secret"|"when"|apiKey|story-secrets/);
  assert.notEqual(event.origin, 'internal');
  assert.equal((await app.panel('status')).trip.free.turn, 0);
  assert.equal((await app.panel('say', input)).ok, false);
  const answer = { ...params(event), say: reply };
  assert.equal((await app.act({ ...answer, stamp: 'narrate-fake' })).failed, true);
  assert.equal((await app.act({ ...answer, as: 'fish' })).failed, true);
  const responses = await Promise.all([app.act(answer), app.act(answer)]);
  assert.equal(responses.filter((item) => item.failed).length, 1);
  const result = await pending;
  assert.equal(result.ok, true, result.error);
  assert.equal(result.lastSay.narration, narration);
  assert.equal((await app.act(answer)).failed, true);
  const run = await app.run();
  assert.equal(run.free.turn, 1);
  assert.equal(run.freeCalls, 1);
  assert.equal(run.free.log.at(-1).say, input.say);
  assert.doesNotMatch(JSON.stringify(run), /narrate-/);
  assert.equal(app.events.length, 1);
});

test('主对话自己发起时立即拿到接写要求，不等自己，不重复唤醒', { timeout: 5000 }, async (context) => {
  const app = await fixture(context);
  const input = { ...await app.start(), intent: 'say', say: '检查灯笼。' };
  assert.equal((await app.act(input)).failed, true);
  const pending = JSON.parse((await app.act({ ...input, confirm: true })).text);
  assert.equal(pending.pending, true);
  assert.equal(pending.committed, false);
  assert.equal((await app.run()).free.turn, 0);
  const done = JSON.parse((await app.act({ ...pending.params, say: reply })).text);
  assert.equal(done.turn, 1);
  assert.equal(done.narration, narration);
  assert.equal(app.events.length, 0);
  assert.equal(JSON.parse((await app.act(input)).text).alreadyCommitted, true);
  assert.equal((await app.run()).freeCalls, 1);
});

test('专用接口明确不支持时只探测一次，拒绝非法增量，下一句可正常重发', { timeout: 5000 }, async (context) => {
  let calls = 0;
  const app = await fixture(context, { host: { cognition: { async request() { calls++; return { error: 'Unsupported story request' }; } } } });
  const input = { ...await app.start(), say: '我仔细观察。', acceptChatRisk: true };
  const pending = app.panel('say', input);
  const event = await app.sent;
  const bad = JSON.stringify({ narration, delta: { flags: { 'unauthorized-flag': true } } });
  assert.equal((await app.act({ ...params(event), say: bad })).failed, true);
  assert.equal((await pending).ok, false);
  assert.equal((await app.run()).free.turn, 0);
  assert.equal((await app.run()).freeCalls, 1);
  const retry = JSON.parse((await app.act({ ...input, intent: 'say' })).text);
  assert.equal(JSON.parse((await app.act({ ...retry.params, say: reply })).text).turn, 1);
  assert.equal(calls, 1);
  assert.equal((await app.run()).freeCalls, 2);
});

test('投递失败、没有通道或关闭文字工具都不扣额度', async (context) => {
  for (const options of [
    { host: { pushEvent: undefined } },
    { host: { pushEvent: () => ({ contextDelivery: 'archive-only' }) } },
    { host: { pushEvent() { throw new Error('offline'); } } },
    { cfg: { funStoryTextOn: false } },
  ]) {
    const app = await fixture(context, options);
    const result = await app.panel('say', { ...await app.start(), say: '看一看。', acceptChatRisk: true });
    assert.equal(result.ok, false);
    assert.match(result.error, /主对话|文字通道/);
    assert.doesNotMatch(result.error, /补丁|额度已消耗/);
    assert.equal((await app.run()).freeCalls ?? 0, 0);
    assert.equal((await app.run()).free.turn, 0);
    assert.equal(app.events.length, 0);
  }
});

test('收起故事或停止插件后，迟到的旁白不能写入', { timeout: 5000 }, async (context) => {
  for (const stop of [false, true]) {
    const app = await fixture(context);
    const current = await app.start();
    const pending = app.panel('say', { ...current, say: '灯在哪？', acceptChatRisk: true });
    const event = await app.sent;
    const answer = { ...params(event), say: reply };
    if (stop) await app.world.stop();
    else assert.equal((await app.panel('close', current)).ok, true);
    assert.equal((await pending).ok, false);
    assert.equal((await app.act(answer)).failed, true);
    assert.doesNotMatch(await readFile(app.world.stateFile(), 'utf8'), /轻轻拉住你的袖子/);
  }
});

test('鱼自己玩必须有面板授权，记鱼的行动并遵守决定上限', { timeout: 5000 }, async (context) => {
  const app = await fixture(context, { cfg: { funAutoCalls: 1 } });
  const current = await app.start();
  const action = { ...current, intent: 'say', as: 'fish', say: '我游向有光的地方。' };
  assert.equal((await app.act(action)).failed, true);
  assert.equal((await app.panel('mode', { ...current, enabled: true })).ok, false);
  const enabled = await app.panel('mode', { ...current, enabled: true, acceptChatRisk: true });
  assert.equal(enabled.ok, true, enabled.error);
  const pending = JSON.parse((await app.act(action)).text);
  const done = JSON.parse((await app.act({ ...pending.params, say: reply })).text);
  assert.equal(done.turn, 1);
  assert.equal((await app.run()).free.log.at(-1).from, '鱼');
  assert.equal((await app.run()).budget.calls, 1);
  assert.equal((await app.run()).budget.steps, 1);
  assert.equal((await app.act({ ...action, stamp: done.stamp })).failed, true);
  assert.equal((await app.run()).freeCalls, 1);
});

test('用户接管再授权，之前待交的鱼行动立即失效', { timeout: 5000 }, async (context) => {
  const app = await fixture(context);
  const current = await app.start();
  const enable = { ...current, enabled: true, acceptChatRisk: true };
  const first = await app.panel('mode', enable);
  const action = { ...current, intent: 'say', as: 'fish', say: '我游向有光的地方。' };
  const pending = JSON.parse((await app.act(action)).text);
  assert.equal(pending.pending, true);
  assert.equal((await app.panel('mode', { ...current, enabled: false, token: first.autonomy.token })).ok, true);
  assert.equal((await app.panel('mode', enable)).ok, true);
  assert.equal((await app.act({ ...pending.params, say: reply })).failed, true);
  assert.equal((await app.run()).free.turn, 0);
  const next = JSON.parse((await app.act(action)).text);
  assert.equal(JSON.parse((await app.act({ ...next.params, say: reply })).text).turn, 1);
});

test('独立故事只在玩家明确同意后走主对话，保持隔离回应关闭', { timeout: 5000 }, async (context) => {
  const app = await fixture(context);
  const saved = await app.panel('notebookCreate', { title: '夜行', premise: '列车来到海边。', opening: '远处传来汽笛声。' });
  assert.equal(saved.fish, true);
  assert.equal(saved.companion.available, false);
  const input = { id: saved.story.id, stamp: saved.stamp, mode: 'fish', say: '打开车窗。' };
  assert.equal((await app.panel('notebookTurn', input)).ok, false);
  assert.equal(app.events.length, 0);
  const pending = app.panel('notebookTurn', { ...input, acceptChatRisk: true });
  const event = await app.sent;
  assert.match(event.text, /打开车窗/);
  assert.doesNotMatch(event.text, new RegExp(saved.story.id));
  await app.act({ ...params(event), say: reply });
  assert.equal((await pending).story.turns[0].narration, narration);
  assert.doesNotMatch(JSON.stringify(await app.panel('status')), /轻轻拉住你的袖子/);
});

test('外接接口失败且缺少专用旁白时不向主对话转发，也不多扣一次', async (context) => {
  const app = await fixture(context, { cfg: { funStoryDM: true }, secrets: () => ({
    status: { available: true }, load() {}, legacyEndpoint: async () => ({}),
    cognition: () => ({ storyDmDirect: true, async request() { throw new Error('认证失败（401）'); } }),
  }) });
  const result = await app.panel('say', { ...await app.start(), say: '追上去。', acceptChatRisk: true });
  assert.equal(result.ok, false);
  assert.match(result.error, /401/);
  assert.equal(app.events.length, 0);
  assert.equal((await app.run()).freeCalls, 1);
});

test('超时使一次性回执立即失效', async () => {
  let event;
  const chat = new StoryChat({
    getConfig: () => ({ funStoryFree: true, funStoryTextOn: true }),
    getHost: () => ({ pushEvent() {} }), isStarted: () => true, now: Date.now, getId: () => 'fun',
    pushPanelEvent: async (input) => { event = input; return true; },
  });
  const pending = chat.request({ scope: 'story', brief: '本轮剧情', timeout: 5, complete: () => assert.fail() });
  await new Promise((resolve) => setTimeout(resolve, 15));
  assert.match((await pending).text, /超时/);
  assert.equal((await chat.accept({ ...params(event), say: reply })).failed, true);
});
