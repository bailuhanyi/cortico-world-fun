import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { FunWorld } from '../src/world.js';
import { jointActor, jointStage } from '../src/joint.js';
import { cleanup } from './tmp.mjs';
import { FUN_TOOL_DECLS } from '../src/world-decls.js';
import { StoryRuntime } from '../src/story-runtime.js';
import { storyFailure } from '../src/story-panel.js';

const AT = '2026-11-22T14:00:00+08:00';

function assertRecovery(reply) {
  assert.equal(reply.failed, true);
  const body = JSON.parse(reply.text);
  assert.equal(body.ok, false);
  assert.ok(body.error && body.current && body.nextActions.length);
  for (const action of body.nextActions) {
    assert.ok(['tool', 'panel', 'wait'].includes(action.channel));
    if (action.channel !== 'tool') continue;
    const schema = FUN_TOOL_DECLS.find(({ name }) => name === action.tool)?.parameters;
    assert.ok(schema, action.tool);
    for (const [key, value] of Object.entries(action.params)) {
      assert.ok(schema.properties[key], `${action.tool}.${key}`);
      if (schema.properties[key].enum) assert.ok(schema.properties[key].enum.includes(value));
    }
    assert.notEqual(action.params.confirm, true);
  }
  for (const field of ['catalog', 'memories', 'trash', 'images', 'dm', 'api', 'authorNote', 'activeLore', 'timeline', 'references']) {
    assert.equal(Object.hasOwn(body.current, field), false, field);
  }
  return body;
}

test('storyFailure keeps legacy shape and optional context fields', () => {
  assert.deepEqual(storyFailure('拒绝'), { ok: false, error: '拒绝' });
  assert.deepEqual(storyFailure('拒绝', { code: 'STALE', current: { state: 'none' }, nextActions: [] }),
    { ok: false, error: '拒绝', code: 'STALE', current: { state: 'none' }, nextActions: [] });
});

test('开局拒绝自包含可用候选、普通行程冲突和合法参数', async (t) => {
  let now = Date.parse(AT);
  const b = await boot(t, { now: () => now });
  const empty = assertRecovery(await b.tool('fun_story_start', {}));
  assert.equal(empty.current.state, 'none');
  assert.ok(empty.current.startStamp);
  const catalog = (await b.panel('story', 'status')).catalog;
  assert.deepEqual(empty.current.availableStories.map(({ packId }) => packId), catalog.filter(({ available }) => available === true).slice(0, 5).map(({ id }) => id));
  const chosen = empty.nextActions.find(({ tool }) => tool === 'fun_story_start');
  assert.equal(chosen.needsUserConfirm, true);
  await b.tool('fun_go', { place: b.venue.name });
  const conflict = assertRecovery(await b.tool('fun_story_start', { ...chosen.params, confirm: true }));
  assert.equal(conflict.current.outingConflict.placeName, b.venue.name);
  assert.ok(conflict.nextActions.some(({ tool }) => tool === 'fun_home'));
  assert.ok(!conflict.nextActions.some(({ tool }) => tool === 'fun_story_start'));
  now += 24 * 60 * 60 * 1000;
  const draft = assertRecovery(await b.tool('fun_story_start', { ...chosen.params, confirm: true }));
  assert.ok(draft.current.outingConflict.draftId);
  assert.ok(draft.nextActions.some(({ tool, params }) => tool === 'fun_go' && params.tripId === draft.current.outingConflict.draftId));
  assert.ok(draft.nextActions.some(({ tool, params }) => tool === 'fun_home' && params.draftId === draft.current.outingConflict.draftId));
  await b.world.stop();
});

test('STALE、提议与双人回家拦截都携带公开快照且不触发自动配图', async (t) => {
  let now = Date.parse(AT);
  const b = await boot(t, { now: () => now });
  const started = await startPack(b, duoPack(b.venue.id));
  const moved = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say' });
  const proposal = await b.json('fun_story_act', { tripId: started.tripId, stamp: moved.stamp, intent: 'say', say: '朝亮的地方去' });
  assert.equal(proposal.needConfirm, true);
  const original = StoryRuntime.prototype.maybeAutoImageRequest;
  let images = 0;
  StoryRuntime.prototype.maybeAutoImageRequest = function (...args) { images++; return original.apply(this, args); };
  try {
    const stale = assertRecovery(await b.tool('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say' }));
    assert.equal(stale.code, 'STALE');
    assert.equal(stale.current.stamp, moved.stamp);
    assert.equal(stale.stamp, moved.stamp);
    assert.equal(stale.step, 'choose');
    assert.deepEqual(stale.current.proposal, { proposalId: proposal.proposalId, optionId: proposal.optionId, label: proposal.label });
    assert.ok(stale.current.pending.options.length);
    assert.doesNotMatch(stale.error, /fun_story_current/);
    const home = assertRecovery(await b.tool('fun_home'));
    assert.match(home.error, /双人故事由用户在故事面板明确结束/);
    assert.equal(home.current.title, '桥边的两个人');
    assert.equal(home.current.tripId, started.tripId);
    assert.ok(home.nextActions.some(({ channel, action }) => channel === 'panel' && action === 'close'));
    now += 11 * 60 * 1000;
    const expired = assertRecovery(await b.tool('fun_story_act', { tripId: started.tripId, stamp: moved.stamp, intent: 'say', proposalId: proposal.proposalId }));
    assert.equal(expired.current.proposal, undefined);
    assert.equal(images, 0);
  } finally { StoryRuntime.prototype.maybeAutoImageRequest = original; await b.world.stop(); }
});

test('同票拒绝按 canVote 区分可提交席位与等待用户，不伪造 as 参数', async (t) => {
  const { b, trip } = await openJoint(t);
  const empty = assertRecovery(await b.tool('fun_story_act', { tripId: trip.id, stamp: 'old', intent: 'say' }));
  assert.deepEqual(empty.current.joint.canVote, { owner: true, fish: true });
  const voted = await b.panel('story', 'choose', { tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId: 'rail', as: 'fish' });
  assert.equal(voted.ok, true);
  const waiting = assertRecovery(await b.tool('fun_story_act', { tripId: trip.id, stamp: trip.stamp, intent: 'say' }));
  assert.deepEqual(waiting.current.joint.canVote, { owner: true, fish: false });
  assert.equal(waiting.current.joint.stage, 'waiting-owner');
  assert.ok(waiting.nextActions.some(({ channel, actor }) => channel === 'wait' && actor === 'owner'));
  assert.ok(waiting.nextActions.filter(({ tool }) => tool === 'fun_story_act').every(({ needsUserConfirm }) => needsUserConfirm));
  await b.world.stop();
});

test('映射等待期间已提交新进度时，不创建旧戳提议，失败也重新采样', async (t) => {
  for (const success of [true, false]) {
    let b;
    let latest;
    const entered = Promise.withResolvers();
    const finish = Promise.withResolvers();
    b = await boot(t, { cognition: { request: async () => { entered.resolve(); return finish.promise; } } });
    const started = await startPack(b, duoPack(b.venue.id));
    const moved = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say' });
    const runtime = StoryRuntime.prototype;
    const original = runtime.mapSayToOption;
    runtime.mapSayToOption = async function (...args) {
      const pending = original.apply(this, args);
      await entered.promise;
      latest = await this.runStoryAction('choose', { tripId: started.tripId, stamp: moved.stamp, choiceId: moved.pending.id, optionId: 'left' });
      finish.resolve(success ? { text: JSON.stringify({ optionId: 'left' }) } : { error: 'failed' });
      return pending;
    };
    try {
      const result = assertRecovery(await b.tool('fun_story_act', { tripId: started.tripId, stamp: moved.stamp, intent: 'say', say: '朝亮的地方去' }));
      assert.equal(result.current.stamp, latest.trip.stamp);
      assert.equal(result.current.step, 'move');
      assert.equal(result.current.proposal, undefined);
      if (success) assert.equal(result.code, 'STALE');
    } finally { runtime.mapSayToOption = original; await b.world.stop(); }
  }
});

async function boot(t, options = {}) {
  const dir = await mkdtemp(join(process.env.TEMP || process.cwd(), 'fun-text-'));
  cleanup(t, dir);
  const cognition = options.cognition ?? { request: async () => ({ text: JSON.stringify({ optionId: 'left', reason: '随便' }) }) };
  const cfg = { enabled: true, funStoryTextOn: true, ...(options.cfg ?? {}) };
  const now = options.now ?? (() => Date.parse(AT));
  const world = new FunWorld({ dataDir: dir, cfg, timezone: 'Asia/Shanghai', now, random: () => 0 });
  await world.start({ cognition, log: { info() {}, warn() {} } });
  const tool = (name, args = {}) => world.tools().find((row) => row.name === name).handler(args);
  const panel = (id, method, payload = {}) => world.webUi().invoke(id, method, [payload]);
  const json = async (name, args = {}) => JSON.parse((await tool(name, args)).text);
  const place = await panel('places', 'save', { name: '测试步道', areas: ['步道', '栏杆边', '长椅上'], hours: { open: '00:00', close: '23:59' }, randomEvents: [] });
  assert.equal(place.ok, true, place.error);
  const venue = (await panel('places', 'list')).places.find((row) => row.name === '测试步道');
  return { world, dir, tool, panel, json, venue };
}

function duoPack(placeId) {
  return {
    version: 2, id: 'duo-test', title: '桥边的两个人', placeId,
    metadata: { author: '测试', release: '1.0.0', genre: '日常', synopsis: '两个人在桥边做决定。', participation: 'duo', jointResolution: 'require-agreement' },
    start: 'a',
    nodes: [
      { id: 'a', area: '步道', event: '两个人站在步道上', prompt: '往哪边走？', actor: 'owner', choices: [
        { id: 'left', label: '往左走', result: '决定往左', next: 'b' },
        { id: 'right', label: '往右走', result: '决定往右', next: 'b' }] },
      { id: 'b', area: '栏杆边', event: '到了栏杆边，鱼想停下来', prompt: '鱼要做什么？', actor: 'fish', choices: [
        { id: 'stay', label: '停下来', result: '鱼决定停下来', next: 'c' },
        { id: 'go', label: '继续走', result: '鱼决定继续走', next: 'c' }] },
      { id: 'c', area: '栏杆边', event: '天暗下来了' },
    ],
  };
}

function jointPack(placeId, resolution = 'require-agreement') {
  return {
    version: 2, id: 'joint-test', title: '两席同票', placeId,
    metadata: { author: '测试', release: '1.0.0', genre: '日常', synopsis: '两个人一起选一处。', participation: 'duo', jointResolution: resolution },
    start: 'a',
    nodes: [
      { id: 'a', area: '步道', event: '两个人站在步道上', prompt: '往哪边走？', actor: 'owner', choices: [
        { id: 'left', label: '往左走', result: '决定往左', next: 'b' },
        { id: 'right', label: '往右走', result: '决定往右', next: 'b' }] },
      { id: 'b', area: '栏杆边', event: '两处都可以去', prompt: '两席各自明确选一项。', actor: 'joint', choices: [
        { id: 'rail', label: '一起看栏杆', result: '一起看栏杆', next: 'c' },
        { id: 'bench', label: '一起坐长椅', result: '一起坐长椅', next: 'c' }] },
      { id: 'c', area: '长椅上', event: '天暗下来了' },
    ],
  };
}

function soloPack(placeId) {
  return {
    version: 1, id: 'solo-test', title: '窗边的一页', placeId, start: 'a',
    nodes: [
      { id: 'a', area: '步道', event: '步道上有一页纸', prompt: '捡起来还是继续走？', choices: [
        { id: 'pick', label: '捡起来看', result: '捡起了纸', next: 'b' },
        { id: 'walk', label: '继续走', result: '继续往前走', next: 'b' }] },
      { id: 'b', area: '步道', event: '风把纸吹走了' },
    ],
  };
}

async function startPack(b, pack) {
  const imported = await b.panel('stories', 'import', { json: JSON.stringify(pack) });
  assert.equal(imported.ok, true, imported.error);
  const cards = await b.json('fun_story_candidates');
  const card = cards.candidates.find((row) => row.id === pack.id);
  const current = await b.json('fun_story_current');
  const started = await b.json('fun_story_start', { packId: card.id, revision: card.revision, startStamp: current.startStamp, confirm: true });
  assert.equal(started.ok, true, started.error);
  return started;
}

test('文字通道：用户回合可以按原话替用户提交，鱼的回合以鱼身份提交', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, duoPack(b.venue.id));
  const move = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '往里走' });
  assert.equal(move.ok, true, move.error);
  assert.ok(move.pending, '走一步后出现待选');
  const chosen = await b.json('fun_story_act', { tripId: started.tripId, stamp: move.stamp, intent: 'say', say: '往左走' });
  assert.equal(chosen.ok, true, chosen.error);
  assert.equal(chosen.as, 'owner');
  const current = await b.panel('story', 'status');
  assert.equal(current.trip.choices.at(-1).actor, 'owner', '替用户提交记为 owner');
  // 轮到鱼：以 fish 身份走一步、再选一次。
  const fishMove = await b.json('fun_story_act', { tripId: current.trip.id, stamp: current.trip.stamp, intent: 'say', say: '鱼走过去' });
  assert.equal(fishMove.ok, true, fishMove.error);
  const fishChoice = await b.json('fun_story_act', { tripId: current.trip.id, stamp: fishMove.stamp, intent: 'say', say: '停下来' });
  assert.equal(fishChoice.ok, true, fishChoice.error);
  assert.equal(fishChoice.as, 'fish');
  const after = await b.panel('story', 'status');
  const actors = after.trip.choices.map((row) => row.actor);
  assert.deepEqual(actors.slice(-2), ['owner', 'fish']);
});

test('双人文字收尾：无待决或主人待决可以确认收尾，鱼待决和 fun_home 仍拦截', async (t) => {
  for (const seat of ['none', 'owner', 'fish']) {
    const b = await boot(t);
    const started = await startPack(b, duoPack(b.venue.id));
    let stamp = started.stamp;
    const act = (intent, args) => b.tool('fun_story_act', { tripId: started.tripId, stamp, intent, ...args });
    async function say(line) {
      const result = await act('say', { say: line });
      assert.ok(!result.failed, result.text);
      const body = JSON.parse(result.text);
      stamp = body.stamp;
      return body.pending?.actor;
    }
    if (seat !== 'none') assert.equal(await say('往里走'), 'owner');
    if (seat === 'fish') { await say('往左走'); assert.equal(await say('走到栏杆边'), 'fish'); }
    assert.equal((await b.tool('fun_home')).failed, true);
    assert.equal((await act('close', {})).failed, true);
    const result = await act('close', { confirm: true });
    if (seat === 'fish') assert.match(result.text, /轮到鱼/);
    else assert.ok(JSON.parse(result.text).closed, result.text);
    await b.world.stop();
  }
});

test('文字通道：说「第二个」也能落到对应选项', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, soloPack(b.venue.id));
  const moved = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '往前走' });
  assert.equal(moved.ok, true, moved.error);
  const picked = await b.json('fun_story_act', { tripId: started.tripId, stamp: moved.stamp, intent: 'say', say: '那就第二个' });
  assert.equal(picked.ok, true, picked.error);
  assert.equal(picked.chosen, 'walk');
});

test('文字通道：轮到鱼而用户没指定时，鱼按自己角色决定', async (t) => {
  const b = await boot(t, { cognition: { request: async () => ({ text: JSON.stringify({ optionId: 'stay', reason: '想停下来' }) }) } });
  const started = await startPack(b, duoPack(b.venue.id));
  const move = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '往里走' });
  await b.json('fun_story_act', { tripId: started.tripId, stamp: move.stamp, intent: 'say', say: '往左走' });
  const status = await b.panel('story', 'status');
  const fishMove = await b.json('fun_story_act', { tripId: status.trip.id, stamp: status.trip.stamp, intent: 'say', say: '你走过去' });
  const decided = await b.json('fun_story_act', { tripId: status.trip.id, stamp: fishMove.stamp, intent: 'say', say: '你来决定吧' });
  assert.equal(decided.ok, true, decided.error);
  assert.equal(decided.as, 'fish');
  assert.equal(decided.chosen, 'stay');
});

/** 走到共同决定那一步：进门、用户选一次、再走一步。 */
async function reachJoint(b, started) {
  const move = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '往里走' });
  assert.equal(move.ok, true, move.error);
  const owner = await b.json('fun_story_act', { tripId: started.tripId, stamp: move.stamp, intent: 'say', say: '往左走' });
  assert.equal(owner.ok, true, owner.error);
  const into = await b.json('fun_story_act', { tripId: started.tripId, stamp: owner.stamp, intent: 'say', say: '鱼走过去' });
  assert.equal(into.ok, true, into.error);
  const status = await b.panel('story', 'status');
  assert.equal(status.trip.pending.actor, 'joint');
  assert.equal(status.trip.actor, 'owner');
  return status;
}

test('跨天保留共同决定的一票，普通面板与文字不能代收尾，用户明确结束不会补票', async (t) => {
  let now = Date.parse(AT);
  const b = await boot(t, { now: () => now });
  const started = await startPack(b, jointPack(b.venue.id));
  const { trip } = await reachJoint(b, started);
  const voted = await b.panel('story', 'choose', {
    tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId: 'rail',
  });
  assert.equal(voted.ok, true);
  const nextDay = async () => {
    now += 24 * 60 * 60 * 1000;
    const draft = (await b.panel('story', 'status')).trip;
    assert.equal(draft.step, 'resume');
    assert.deepEqual(draft.jointVotes, { owner: 'rail' });
    return { tripId: trip.id, stamp: draft.stamp };
  };
  const first = await nextDay();
  assert.equal((await b.panel('outing', 'closeDraft', { id: trip.id })).ok, false);
  assert.equal((await b.panel('story', 'close', { ...first, as: 'fish' })).ok, false);
  assertRecovery(await b.tool('fun_story_act', { ...first, intent: 'close', confirm: true }));
  const resumed = await b.panel('story', 'resume', first);
  assert.equal(resumed.trip.actor, 'fish');
  assert.deepEqual(resumed.trip.jointVotes, { owner: 'rail' });
  assert.equal((await b.panel('story', 'close', first)).ok, false);
  const second = await nextDay();
  const closed = await b.panel('story', 'close', second);
  assert.equal(closed.ok, true, closed.error);
  assert.equal(closed.memories[0].complete, false);
  assert.match(closed.memories[0].summary, /共同决定未完成/);
  assert.deepEqual(closed.memories[0].choices, voted.trip.choices);
  assert.equal((await b.panel('journal', 'list')).total, 1);
});

test('文字通道：共同决定先记用户那一票，再让鱼自己投她那一票', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, jointPack(b.venue.id));
  const status = await reachJoint(b, started);
  const voted = await b.panel('story', 'choose', { tripId: status.trip.id, stamp: status.trip.stamp, choiceId: status.trip.pending.id, optionId: 'rail' });
  assert.equal(voted.ok, true, voted.error);
  assert.equal(voted.trip.actor, 'fish', '用户投完就轮到鱼');
  assert.deepEqual(voted.trip.jointVotes, { owner: 'rail' });

  const fish = await b.tool('fun_story_act', { tripId: voted.trip.id, stamp: voted.trip.stamp, intent: 'say', say: '一起看栏杆' });
  assert.equal(fish.failed, undefined, fish.text);
  const payload = JSON.parse(fish.text);
  assert.equal(payload.as, 'fish', '这一票要记在鱼名下');
  assert.equal(payload.chosen, 'rail');
  const after = await b.panel('story', 'status');
  assert.equal(after.trip.pending, null, '同票后这一段继续往下走');
  const last = after.trip.choices.at(-1);
  assert.equal(last.actor, 'joint');
  assert.deepEqual(last.votes, [{ actor: 'owner', option: 'rail' }, { actor: 'fish', option: 'rail' }]);
});

test('文字通道：共同决定轮到鱼时，用户没指定就由鱼按角色决定', async (t) => {
  const b = await boot(t, { cognition: { request: async () => ({ text: JSON.stringify({ optionId: 'rail', reason: '想一起看栏杆' }) }) } });
  const started = await startPack(b, jointPack(b.venue.id));
  const status = await reachJoint(b, started);
  const voted = await b.panel('story', 'choose', { tripId: status.trip.id, stamp: status.trip.stamp, choiceId: status.trip.pending.id, optionId: 'rail' });
  assert.equal(voted.ok, true, voted.error);
  const fish = await b.json('fun_story_act', { tripId: voted.trip.id, stamp: voted.trip.stamp, intent: 'say', say: '你来定吧' });
  assert.equal(fish.ok, true, fish.error);
  assert.equal(fish.as, 'fish');
  assert.equal(fish.chosen, 'rail', '没指定时鱼自己决定，不再让用户代投');
});

test('文字通道：共同决定的票和该谁投能从 fun_story_current 读到', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, jointPack(b.venue.id));
  const status = await reachJoint(b, started);
  const voted = await b.panel('story', 'choose', { tripId: status.trip.id, stamp: status.trip.stamp, choiceId: status.trip.pending.id, optionId: 'rail' });
  assert.equal(voted.ok, true, voted.error);
  const current = await b.json('fun_story_current');
  assert.equal(current.trip.actor, 'fish');
  assert.equal(current.trip.pending.actor, 'joint');
  assert.deepEqual(current.trip.pending.votes, { owner: 'rail' });
  assert.match(current.trip.hint, /鱼/);
});

test('共同决定：异票不吞任何一席，两边改到一致才前进', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, jointPack(b.venue.id));
  const status = await reachJoint(b, started);
  const owner = await b.panel('story', 'choose', { tripId: status.trip.id, stamp: status.trip.stamp, choiceId: status.trip.pending.id, optionId: 'rail' });
  assert.equal(owner.ok, true, owner.error);
  const fish = await b.json('fun_story_act', { tripId: owner.trip.id, stamp: owner.trip.stamp, intent: 'say', say: '一起坐长椅' });
  assert.equal(fish.ok, true, fish.error);
  assert.equal(fish.as, 'fish');
  const disagree = (await b.panel('story', 'status')).trip;
  assert.ok(disagree.pending, '异票不前进');
  assert.deepEqual(disagree.pending.votes, { owner: 'rail', fish: 'bench' }, '鱼投的票不能把主人那一票顶掉');
  assert.equal(disagree.actor, 'owner', '两票都在时回到主人这一席');
  const merged = await b.panel('story', 'choose', { tripId: disagree.id, stamp: disagree.stamp, choiceId: disagree.pending.id, optionId: 'bench' });
  assert.equal(merged.ok, true, merged.error);
  assert.equal(merged.trip.pending, null, '两边一致才前进');
  assert.deepEqual(merged.trip.choices.at(-1).votes, [{ actor: 'owner', option: 'bench' }, { actor: 'fish', option: 'bench' }]);
});

test('共同决定：鱼可以改自己那一票，主人那一票也不会被顶掉', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, jointPack(b.venue.id));
  const status = await reachJoint(b, started);
  const owner = await b.panel('story', 'choose', { tripId: status.trip.id, stamp: status.trip.stamp, choiceId: status.trip.pending.id, optionId: 'rail' });
  const fish = await b.json('fun_story_act', { tripId: owner.trip.id, stamp: owner.trip.stamp, intent: 'say', say: '一起坐长椅' });
  assert.equal(fish.as, 'fish');
  const disagree = (await b.panel('story', 'status')).trip;
  const changed = await b.json('fun_story_act', { tripId: disagree.id, stamp: disagree.stamp, intent: 'say', say: '一起看栏杆', as: 'fish' });
  assert.equal(changed.ok, true, changed.error);
  assert.equal(changed.as, 'fish');
  const after = (await b.panel('story', 'status')).trip;
  assert.equal(after.pending, null, '鱼改成和主人一样就前进');
  assert.deepEqual(after.choices.at(-1).votes, [{ actor: 'owner', option: 'rail' }, { actor: 'fish', option: 'rail' }]);
});

test('共同决定：异票僵住时也回得了家', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, jointPack(b.venue.id));
  const status = await reachJoint(b, started);
  const owner = await b.panel('story', 'choose', { tripId: status.trip.id, stamp: status.trip.stamp, choiceId: status.trip.pending.id, optionId: 'rail' });
  await b.json('fun_story_act', { tripId: owner.trip.id, stamp: owner.trip.stamp, intent: 'say', say: '一起坐长椅' });
  const stuck = (await b.panel('story', 'status')).trip;
  assert.ok(stuck.pending, '确实停在异票状态');
  const home = await b.panel('story', 'close', { tripId: stuck.id, stamp: stuck.stamp });
  assert.equal(home.ok, true, home.error);
  const after = await b.panel('story', 'status');
  assert.equal(after.trip, null, '回家成功，不再卡在这一步');
});

// ---------------------------------------------------------------------------
// §5 矩阵：先投顺序 × 选项是否一致 × 三种 jointResolution，外加「被拒必须是纯拒绝」。
// 规则见 docs/JOINT-DECISION-SPEC.md：空票面两席都能先投；只剩一席没投时只有那一席能投；
// 异票时两席都能改自己那一票；同票（或 owner-final / fish-final 裁定）才前进。
// ---------------------------------------------------------------------------

const JOINT_LABEL = { rail: '一起看栏杆', bench: '一起坐长椅' };
const RESOLUTIONS = ['require-agreement', 'owner-final', 'fish-final'];

const readTrip = async (b) => (await b.panel('story', 'status')).trip;

async function openJoint(t, resolution = 'require-agreement') {
  const b = await boot(t);
  const started = await startPack(b, jointPack(b.venue.id, resolution));
  const status = await reachJoint(b, started);
  return { b, trip: status.trip };
}

/** 以某一席的身份投一票：主人走面板，鱼走文字通道并显式带 as: 'fish'。 */
function castVote(b, trip, seat, optionId) {
  if (seat === 'owner') return b.panel('story', 'choose', { tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId });
  return b.tool('fun_story_act', { tripId: trip.id, stamp: trip.stamp, intent: 'say', say: JOINT_LABEL[optionId], as: 'fish' });
}

function assertVoteAccepted(result, seat) {
  if (seat === 'owner') { assert.equal(result.ok, true, result.error); return; }
  assert.equal(result.failed, undefined, result.text);
  assert.equal(JSON.parse(result.text).as, 'fish');
}

function assertRejected(result) {
  if (typeof result.ok === 'boolean') assert.equal(result.ok, false, result.error);
  else assert.equal(result.failed, true, result.text);
}

async function prepareVotes(b, pairs) {
  let trip = await readTrip(b);
  for (const [seat, optionId] of pairs) {
    assertVoteAccepted(await castVote(b, trip, seat, optionId), seat);
    trip = await readTrip(b);
  }
  return trip;
}

for (const resolution of RESOLUTIONS) {
  for (const first of ['owner', 'fish']) {
    for (const second of ['same', 'different']) {
      test(`共同决定矩阵：${resolution} · ${first === 'owner' ? '主人先投' : '鱼先投'} · 第二票${second === 'same' ? '相同' : '不同'}`, async (t) => {
        const { b, trip } = await openJoint(t, resolution);
        const firstOption = 'rail';
        const secondOption = second === 'same' ? 'rail' : 'bench';
        const other = first === 'owner' ? 'fish' : 'owner';

        assertVoteAccepted(await castVote(b, trip, first, firstOption), first);
        const waiting = await readTrip(b);
        assert.deepEqual(waiting.pending?.votes, { [first]: firstOption }, '第一票只写自己那一席，不前进');
        assert.equal(waiting.actor, first === 'owner' ? 'fish' : 'owner');
        assert.equal(waiting.joint.stage, first === 'owner' ? 'waiting-fish' : 'waiting-owner');

        assertVoteAccepted(await castVote(b, waiting, other, secondOption), other);
        const after = await readTrip(b);
        const votes = { [first]: firstOption, [other]: secondOption };
        const advances = second === 'same' || resolution !== 'require-agreement';
        if (!advances) {
          assert.ok(after.pending, '异票在 require-agreement 下保持待定');
          assert.deepEqual(after.pending.votes, votes, '两票都留，谁都不清');
          assert.equal(after.actor, 'owner');
          assert.equal(after.joint.stage, 'disagree');
          assert.match(after.joint.hint, /不一样/);
          assert.equal(after.choices.length, trip.choices.length, '异票不额外写 choices');
          return;
        }
        assert.equal(after.pending, null, '前进就是清空 pendingChoice');
        assert.notEqual(after.step, 'choose');
        const expected = second === 'same' ? firstOption
          : resolution === 'owner-final' ? votes.owner : votes.fish;
        const last = after.choices.at(-1);
        assert.equal(last.option, expected, '按 resolution 取哪一票');
        assert.equal(last.actor, 'joint');
        assert.deepEqual(last.votes, [{ actor: 'owner', option: votes.owner }, { actor: 'fish', option: votes.fish }]);
      });
    }
  }
}

const EXTRA_CASES = [
  {
    name: '只剩主人一票时，主人不能改票，也不能连投第二次',
    prepare: [['owner', 'rail']],
    act: (b, trip) => b.panel('story', 'choose', { tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId: 'bench' }),
    expect: { rejected: true, votes: { owner: 'rail' } },
  },
  {
    name: '只剩鱼一票时，鱼不能改票，也不能连投第二次',
    prepare: [['fish', 'rail']],
    act: (b, trip) => b.tool('fun_story_act', { tripId: trip.id, stamp: trip.stamp, intent: 'say', say: JOINT_LABEL.bench, as: 'fish' }),
    expect: { rejected: true, votes: { fish: 'rail' } },
  },
  {
    name: '空票面时 skip 也非法',
    prepare: [],
    act: (b, trip) => b.panel('story', 'choose', { tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId: 'skip' }),
    expect: { rejected: true, votes: {} },
  },
  {
    name: '异票时 skip 仍非法',
    prepare: [['owner', 'rail'], ['fish', 'bench']],
    act: (b, trip) => b.panel('story', 'choose', { tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId: 'skip' }),
    expect: { rejected: true, votes: { owner: 'rail', fish: 'bench' } },
  },
  {
    name: '非法 optionId 被拒，票面一点不动',
    prepare: [],
    act: (b, trip) => b.panel('story', 'choose', { tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId: 'no-such-option' }),
    expect: { rejected: true, votes: {} },
  },
  {
    name: '共同决定不接受替一席代投',
    prepare: [],
    act: (b, trip) => b.panel('story', 'choose', { tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId: 'rail', substitute: true }),
    expect: { rejected: true, votes: {} },
  },
  {
    name: '异票时主人改自己那一票，改到一致就前进',
    prepare: [['owner', 'rail'], ['fish', 'bench']],
    act: (b, trip) => b.panel('story', 'choose', { tripId: trip.id, stamp: trip.stamp, choiceId: trip.pending.id, optionId: 'bench' }),
    expect: { advanced: true, option: 'bench', votes: { owner: 'bench', fish: 'bench' } },
  },
  {
    name: '异票时鱼改自己那一票，改到一致就前进',
    prepare: [['owner', 'rail'], ['fish', 'bench']],
    act: (b, trip) => b.tool('fun_story_act', { tripId: trip.id, stamp: trip.stamp, intent: 'say', say: JOINT_LABEL.rail, as: 'fish' }),
    expect: { advanced: true, option: 'rail', votes: { owner: 'rail', fish: 'rail' } },
  },
  {
    name: '异票僵住时先回家，不卡在这一步',
    prepare: [['owner', 'rail'], ['fish', 'bench']],
    act: (b, trip) => b.panel('story', 'close', { tripId: trip.id, stamp: trip.stamp }),
    expect: { closed: true },
  },
];

for (const row of EXTRA_CASES) {
  test(`共同决定动作：${row.name}`, async (t) => {
    const { b } = await openJoint(t, 'require-agreement');
    const before = await prepareVotes(b, row.prepare);
    const result = await row.act(b, before);
    const after = await readTrip(b);
    if (row.expect.rejected) {
      assertRejected(result);
      assert.equal(after.stamp, before.stamp, '拒绝不能刷进度戳');
      assert.deepEqual(after.pending?.votes ?? {}, row.expect.votes, '拒绝不能改票面');
      assert.equal(after.choices.length, before.choices.length, '拒绝不写 choices');
      return;
    }
    if (typeof result.ok === 'boolean') assert.equal(result.ok, true, result.error);
    else { assert.equal(result.failed, undefined, result.text); assert.equal(JSON.parse(result.text).ok, true); }
    if (row.expect.closed) { assert.equal(after, null, '回家成功'); return; }
    assert.equal(after.pending, null, '改到一致就前进');
    assert.notEqual(after.step, 'choose');
    const last = after.choices.at(-1);
    assert.equal(last.option, row.expect.option);
    assert.equal(last.actor, 'joint');
    assert.deepEqual(last.votes, [{ actor: 'owner', option: row.expect.votes.owner }, { actor: 'fish', option: row.expect.votes.fish }]);
  });
}

test('共同决定：空票面时鱼可以先投，并且那一票记在鱼名下', async (t) => {
  const { b, trip } = await openJoint(t, 'require-agreement');
  const fish = await b.tool('fun_story_act', { tripId: trip.id, stamp: trip.stamp, intent: 'say', say: JOINT_LABEL.rail, as: 'fish' });
  assert.equal(fish.failed, undefined, fish.text);
  assert.equal(JSON.parse(fish.text).as, 'fish');
  const after = await readTrip(b);
  assert.deepEqual(after.pending.votes, { fish: 'rail' }, '票记在鱼名下，不能变成 { owner: X }');
  assert.notDeepEqual(after.pending.votes, { owner: 'rail' });
  assert.equal(after.actor, 'owner');
  assert.equal(after.joint.stage, 'waiting-owner');
});

test('共同决定：同一份票面，只读查询、面板与文字通道给出同一个答案', async (t) => {
  const combos = [
    { name: '空票面', votes: [] },
    { name: '只有主人一票', votes: [['owner', 'rail']] },
    { name: '只有鱼一票', votes: [['fish', 'rail']] },
    { name: '两票不同', votes: [['owner', 'rail'], ['fish', 'bench']] },
  ];
  for (const combo of combos) {
    await t.test(combo.name, async (t2) => {
      const { b } = await openJoint(t2, 'require-agreement');
      const trip = await prepareVotes(b, combo.votes);
      const current = await b.json('fun_story_current');
      assert.equal(current.trip.actor, trip.actor, '只读查询与面板的 actor 一致');
      assert.equal(current.trip.joint.stage, trip.joint.stage, '阶段一致');
      assert.equal(current.trip.joint.seat, trip.joint.seat, '该提示谁一致');
      assert.deepEqual(current.trip.joint.canVote, trip.joint.canVote, '谁能投一致');
      assert.equal(trip.actor, jointActor(trip.pending), 'actor 来自 jointActor');
      assert.equal(trip.joint.stage, jointStage(trip.pending), 'stage 来自 jointStage');
      const say = trip.actor === 'fish' ? JOINT_LABEL.rail : JOINT_LABEL.bench;
      const acted = await b.tool('fun_story_act', { tripId: trip.id, stamp: trip.stamp, intent: 'say', say });
      assert.equal(acted.failed, undefined, acted.text);
      assert.equal(JSON.parse(acted.text).as, trip.actor, '文字通道默认身份与两个入口一致');
    });
  }
});

test('共同决定：面板文案跟着服务端阶段走，不是面板自己猜票面', async (t) => {
  const { b } = await openJoint(t, 'require-agreement');
  await prepareVotes(b, [['owner', 'rail']]);
  const waiting = await readTrip(b);
  assert.equal(waiting.joint.stage, 'waiting-fish');
  assert.match(waiting.joint.headline, /鱼/);
  assert.match(waiting.joint.hint, /鱼/);
  assert.equal(waiting.joint.canVote.owner, false, '等鱼那一票时主人点不了');
  assert.equal(waiting.joint.canVote.fish, true);
  await prepareVotes(b, [['fish', 'bench']]);
  const disagree = await readTrip(b);
  assert.equal(disagree.joint.stage, 'disagree');
  assert.match(`${disagree.joint.headline} ${disagree.joint.hint} ${disagree.joint.note}`, /不一样/);
  assert.equal(disagree.joint.canVote.owner, true, '异票时两席都能改自己那一票');
  assert.equal(disagree.joint.canVote.fish, true);
});

test('主人在面板上点的配图会进她的提示词，45 分钟后自己消失', async (t) => {
  const clock = { now: Date.parse(AT) };
  const b = await boot(t, { cfg: { funStoryImages: true }, now: () => clock.now });
  assert.equal(b.world.envPromptVars().fun_places_block, '', '没点之前提示词不多一句');
  const image = await b.panel('story', 'storyImage');
  assert.equal(image.ok, true, image.error);
  assert.equal(image.image.status, 'delegated');
  const block = b.world.envPromptVars().fun_places_block;
  assert.match(block, /imggen_draw/, '委派参数要递到她眼前，否则这一下点了等于没点');
  assert.match(block, /主人刚在面板上/);
  assert.match(block, /鱼的家/, 'prompt 用的是真实场景描述');
  clock.now += 46 * 60 * 1000;
  assert.equal(b.world.envPromptVars().fun_places_block, '', '过期后不再反复提');
});

test('自动配图：普通出游走到一处就把参数写进回执，不用去面板点', async (t) => {
  const b = await boot(t, { cfg: { funStoryImages: true } });
  const go = await b.tool('fun_go', { place: '测试步道' });
  assert.equal(go.failed, undefined, go.text);
  const walk = await b.tool('fun_wander', {});
  assert.equal(walk.failed, undefined, walk.text);
  assert.match(walk.text, /imggen_draw/, '不用点按钮也会把参数递到她手边');
  assert.match(walk.text, /仅描绘已发生的场景/);

  const off = await boot(t, { cfg: { funStoryImages: true, funStoryAutoImages: false } });
  await off.tool('fun_go', { place: '测试步道' });
  const quiet = await off.tool('fun_wander', {});
  assert.doesNotMatch(quiet.text, /imggen_draw/, '关掉自动准备就回到旧回执');
});

test('自动配图：故事翻页也会准备一份，只对委派来源生效', async (t) => {
  const b = await boot(t, { cfg: { funStoryImages: true } });
  const started = await startPack(b, duoPack(b.venue.id));
  const before = b.world.envPromptVars().fun_places_block;
  assert.doesNotMatch(before, /imggen_draw/, '还没走入第一幕时不发空画面');
  const move = await b.json('fun_story_act', { tripId: started.tripId, stamp: started.stamp, intent: 'say', say: '往里走' });
  assert.equal(move.ok, true, move.error);
  const block = b.world.envPromptVars().fun_places_block;
  assert.match(block, /imggen_draw/, '第一幕有正文后才准备画面');
  assert.doesNotMatch(b.world.envPromptVars().fun_places_block, /imggen_draw/);
  assert.notEqual(block, before);

  const quiet = await boot(t, { cfg: { funStoryImages: true, funStoryAutoImages: false } });
  const quietStart = await startPack(quiet, duoPack(quiet.venue.id));
  await quiet.json('fun_story_act', { tripId: quietStart.tripId, stamp: quietStart.stamp, intent: 'say', say: '往里走' });
  assert.equal(quiet.world.envPromptVars().fun_places_block, '');
});

test('鱼自己游玩是持久偏好：用户回合也记住，轮到鱼自动可用', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, duoPack(b.venue.id));
  const status = await b.panel('story', 'status');
  const enabled = await b.panel('story', 'mode', { tripId: status.trip.id, stamp: status.trip.stamp, enabled: true });
  assert.equal(enabled.ok, true, enabled.error);
  assert.equal(enabled.autoplay, true, '用户回合先记住偏好');
  assert.equal(enabled.autonomy.enabled, false, '用户回合不发授权');
  assert.equal(enabled.autonomy.token, undefined);

  const move = await b.json('fun_story_act', { tripId: status.trip.id, stamp: status.trip.stamp, intent: 'say', say: '往里走' });
  const chosen = await b.json('fun_story_act', { tripId: status.trip.id, stamp: move.stamp, intent: 'say', say: '往左走' });
  assert.equal(chosen.ok, true, chosen.error);
  const fishTurn = await b.panel('story', 'status');
  assert.equal(fishTurn.trip.actor, 'fish');
  const granted = await b.panel('story', 'mode', { tripId: fishTurn.trip.id, stamp: fishTurn.trip.stamp, enabled: true });
  assert.equal(granted.autonomy.enabled, true, '轮到鱼时能拿到授权');
  assert.equal(typeof granted.autonomy.token, 'string');

  const reopened = new FunWorld({ dataDir: b.dir, cfg: { enabled: true, funStoryTextOn: true }, timezone: 'Asia/Shanghai', now: () => Date.parse(AT), random: () => 0 });
  await reopened.start({ cognition: { request: async () => ({ text: '{}' }) }, log: { info() {}, warn() {} } });
  const restarted = await reopened.webUi().invoke('story', 'status');
  assert.equal(restarted.autoplay, true, '重启后偏好还在');
});

test('双人故事 session.storyRun.participation 损坏时不降级成单人归档，原存档字节不变', async (t) => {
  const b = await boot(t);
  const started = await startPack(b, duoPack(b.venue.id));
  await b.world.stop();

  const stateFile = b.world.stateFile();
  const validRaw = await readFile(stateFile, 'utf8');
  const validObj = JSON.parse(validRaw);
  assert.equal(validObj.session?.storyRun?.participation, 'duo');

  const nextDay = Date.parse(AT) + 24 * 60 * 60 * 1000;
  const openAtNextDay = async (warn = () => {}) => {
    const world = new FunWorld({
      dataDir: b.dir,
      cfg: { enabled: true, funStoryTextOn: true },
      timezone: 'Asia/Shanghai',
      now: () => nextDay,
      random: () => 0,
    });
    await world.start({
      cognition: { request: async () => ({ text: '{}' }) },
      log: { info() {}, warn, error() {} },
    });
    const tool = (name, args = {}) => world.tools().find((row) => row.name === name).handler(args);
    return { world, tool };
  };

  // 对照：合法 "duo" 跨天重启后 fun_home({ draftId }) 仍被拦截，trips 为空
  const control = await openAtNextDay();
  try {
    const refused = await control.tool('fun_home', { draftId: started.tripId });
    assert.equal(refused.failed, true);
    assert.match(refused.text, /双人故事由用户在故事面板明确结束/);
    const book = await control.world.webUi().invoke('book', 'list', []);
    assert.equal(book.trips.length, 0);
  } finally {
    await control.world.stop();
  }
  assert.equal(JSON.parse(await readFile(stateFile, 'utf8')).trips.length, 0);

  // 损坏：仅把已停机存档的 session.storyRun.participation 改为 42，跨天重启
  const damagedObj = JSON.parse(validRaw);
  damagedObj.session.storyRun.participation = 42;
  await writeFile(stateFile, JSON.stringify(damagedObj, null, 2), 'utf8');
  const beforeBytes = await readFile(stateFile);

  const warnings = [];
  const damaged = await openAtNextDay((msg) => warnings.push(msg));
  try {
    const journal = await damaged.tool('fun_journal', { view: 'trips' });
    assert.equal(journal.ok, false);
    assert.equal(journal.failed, true);
    assert.match(journal.error, /session\.storyRun\.participation/);
    assert.match(journal.text, /存档.*未改动/);

    const home = await damaged.tool('fun_home', { draftId: started.tripId });
    assert.equal(home.failed, true);
    assert.match(home.text, /session\.storyRun\.participation/);
    assert.match(home.text, /存档.*未改动/);

    await assert.rejects(
      () => damaged.world.webUi().storage[0].clear(),
      /session\.storyRun\.participation/,
    );

    const exported = await damaged.world.webUi().invoke('journal', 'exportRoom', []);
    assert.equal(exported.ok, false);
    assert.equal(exported.code, 'NO_ROOM');
  } finally {
    await damaged.world.stop();
  }

  assert.deepEqual(await readFile(stateFile), beforeBytes);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /session\.storyRun\.participation/);
});
