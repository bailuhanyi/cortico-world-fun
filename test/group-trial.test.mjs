import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { FunWorld } from '../src/world.js';
import { VENUES } from '../src/venues.js';
import { localScenes, specialOffer } from '../src/outing-details.js';
import { examples, guides, notebookTemplate, readingCopy, repairHints, storySource, writingPrompt } from '../webui/story/creation.js';
import { base64ToBytes, bytesToBase64, createCoverPng, decodePngTextChunk, encodePngTextChunk } from '../webui/shared/png-card.js';
import { tempDir, trackWorld, cleanupAll } from './tmp.mjs';
after(cleanupAll);

async function environment(options = {}) {
  const folder = options.folder ?? await tempDir('fun-group-');
  const calls = [];
  const world = trackWorld(new FunWorld({
    cfg: { enabled: true, funStoryTextOn: true, funStoryFree: true, funStoryImages: false },
    dataDir: folder, timezone: 'Asia/Shanghai', now: () => Date.parse('2026-12-18T15:30:00+08:00'),
    random: () => options.random ?? 0,
  }));
  await world.start({ log: { info() {}, warn() {} }, cognition: { request: async payload => {
    calls.push(payload);
    return { text: JSON.stringify({ narration: '灰燕从钟楼上探出脑袋，郑重接过信。朝霞映亮了它的翅膀，远处第一班邮车开出了山谷。', delta: { flags: { delivered: true } }, endRequest: 'dawn' }) };
  } } });
  const panel = (name, method, payload = {}) => world.webUi().invoke(name, method, [payload]);
  const tool = async (name, args = {}) => {
    const result = await world.tools().find(row => row.name === name).handler(args);
    assert.equal(result.failed, undefined, result.text);
    return result.text;
  };
  return { folder, calls, panel, tool, world, state: async () => JSON.parse(await readFile(world.stateFile(), 'utf8')) };
}

function throughCard(json) {
  const keyword = 'cortico-fun-story';
  const card = encodePngTextChunk(createCoverPng({ title: '测试作品', subtitle: '群文件' }), keyword, bytesToBase64(new TextEncoder().encode(json)));
  return new TextDecoder().decode(base64ToBytes(decodePngTextChunk(card, keyword)));
}

for (const [key, name] of guides) {
  test(`${name} · 规则内示例可以独立导入和体验`, async () => {
    const original = JSON.stringify(examples[key], null, 2);
    assert.ok(writingPrompt(key).endsWith(original));
    const receiver = await environment();
    const { panel, tool } = receiver;
    if (key === 'place') {
      const saved = await panel('places', 'save', JSON.parse(original));
      assert.equal(saved.ok, true, saved.error);
      await tool('fun_go', { place: saved.venue.id });
      await tool('fun_wander', { area: '蓝信箱', buy: '贝壳邮票' });
      await tool('fun_home');
      assert.deepEqual((await receiver.state()).trips[0].souvenirs, ['贝壳邮票']);
      return;
    }
    const sender = await environment();
    if (key === 'notebook') {
      const first = await sender.panel('story', 'notebookCreate', storySource(original).template);
      const next = await sender.panel('story', 'notebookTurn', { id: first.story.id, stamp: first.stamp, mode: 'manual', say: '私人发言', narration: '私人旁白' });
      const json = JSON.stringify(notebookTemplate(next.story));
      assert.doesNotMatch(json, /私人|turns|updated|secret|stamp/);
      assert.match(readingCopy(next.story), /私人发言.*私人旁白/s);
      const created = await panel('story', 'notebookCreate', storySource(throughCard(json)).template);
      assert.notEqual(created.story.id, first.story.id);
      assert.deepEqual(created.story.turns, []);
      const reply = await panel('story', 'notebookTurn', { id: created.story.id, stamp: created.stamp, mode: 'manual', say: '打开伞', narration: '小雪人走进了店里。' });
      const end = await panel('story', 'notebookFinish', { id: reply.story.id, stamp: reply.stamp, finished: true });
      assert.equal(end.story.finished, true);
      assert.equal(receiver.calls.length, 0);
      return;
    }
    const imported = await sender.panel('story', 'import', { json: original });
    assert.equal(imported.ok, true, imported.error);
    const result = await sender.panel('story', 'export', { id: imported.id });
    const { json, pack } = storySource('```json\n' + throughCard(result.json) + '\n```');
    const saved = await panel('story', 'import', { json });
    assert.equal(saved.ok, true, saved.error);
    const revision = (await panel('story', 'list')).packs.find(row => row.id === saved.id).revision;
    const stale = await panel('story', 'import', { json, replace: true, expectedRevision: 'old-version' });
    assert.equal(stale.ok, false);
    assert.match(stale.error, /版本已变化/);
    assert.deepEqual(JSON.parse((await panel('story', 'export', { id: saved.id })).json), pack);
    const byId = new Map(pack.nodes?.map(node => [node.id, node]));
    for (const first of byId.get(pack.start)?.choices ?? []) {
      for (const second of byId.get(first.next).choices) {
        const trial = await panel('story', 'playtest', { json, path: [first.id, second.id] });
        assert.equal(trial.complete, true, trial.error);
        assert.equal(trial.path.at(-1).nodeId, second.next);
      }
    }
    if (key === 'encounter') {
      await tool('fun_go', { place: 'museum' });
      await tool('fun_wander', { area: '青铜器展厅', buy: '一枚冰箱贴' });
      assert.equal((await panel('outing', 'list')).encounter?.packId, saved.id);
    }
    const initial = JSON.parse(await tool('fun_story_current', { full: true }));
    const startStamp = initial.encounter?.startStamp ?? initial.startStamp;
    let stage = JSON.parse(await tool('fun_story_start', { packId: saved.id, revision, startStamp, confirm: true }));
    const tripId = stage.tripId;
    const act = async extra => {
      stage = JSON.parse(await tool('fun_story_act', { tripId, stamp: stage.stamp, intent: 'say', ...extra }));
    };
    let ending = 'dawn';
    if (key === 'free') {
      await act({ say: '把信送给灰燕。' });
      assert.equal(stage.free.ended, 'dawn');
    } else {
      let current = byId.get(pack.start);
      while (current.choices) {
        await act({ say: '走过去' });
        const option = current.choices[0];
        await act({ say: option.label, as: current.actor === 'fish' ? 'fish' : 'owner' });
        if (current.actor === 'joint') {
          assert.equal((await panel('story', 'status')).trip.pending.actor, 'joint');
          await act({ say: option.id, as: 'fish' });
        }
        current = byId.get(option.next);
      }
      ending = current.id;
      await act({ say: '继续' });
      assert.equal(stage.step, 'close');
    }
    await act({ intent: 'close', confirm: true });
    const state = await receiver.state();
    assert.equal(state.trips[0].storyRun.endingNodeId, ending);
    if (key === 'encounter') {
      assert.equal(state.session.placeId, 'museum');
      assert.deepEqual(state.session.souvenirs, ['一枚冰箱贴']);
      assert.equal(state.session.timeline.at(-1).storyTripId, state.trips[0].id);
    }
    assert.equal(receiver.calls.length, key === 'free' ? 1 : 0);
    assert.equal(sender.calls.length, 0);
  });
}

test('错误可定位到选项，模板拒绝附带进度、接口和密钥', async () => {
  const app = await environment();
  const broken = structuredClone(examples.solo);
  broken.nodes[0].choices[0].next = 'missing';
  const json = JSON.stringify(broken);
  const result = await app.panel('story', 'validate', { json });
  assert.equal(result.ok, false);
  assert.match(repairHints(result, json).join('\n'), /第 1 幕「写下昨天」.*不存在/);
  for (const key of ['turns', 'apiKey', 'endpoint', 'id', 'sample']) {
    assert.throws(() => storySource(JSON.stringify({ ...examples.notebook, [key]: 'x' })), /额外字段/);
  }
  assert.throws(() => storySource('x'.repeat(32769)), /32 KB/);
  assert.throws(() => storySource(JSON.stringify(examples.place)), /地点册/);
  assert.equal(app.calls.length, 0);
});

test('二十处预设有分时与重访内容，修改过区域的地点不套用原事件', () => {
  let count = 0;
  for (const venue of VENUES) {
    for (const area of venue.areas ?? []) {
      const first = localScenes(venue, area, 7 * 60, 0);
      if (!first.length) continue;
      count++;
      const later = localScenes(venue, area, 23 * 60, 2);
      assert.equal(new Set([...first, ...later]).size, 3);
      assert.deepEqual(localScenes({ ...venue, areas: ['新景点'] }, area, 600, 3), []);
    }
  }
  assert.equal(count, 20);
});

test('只在实际遇到小事后提供特色纪念品，手动收取一次，回忆有来源', async () => {
  const app = await environment({ random: 0.999 });
  await app.tool('fun_go', { place: 'aquarium' });
  const plan = () => app.panel('outing', 'list');
  assert.ok(!(await plan()).step.buy.includes('水母明信片'));
  await app.tool('fun_wander', { area: '水母缸' });
  const state = await app.state();
  const offer = specialOffer(state.session);
  assert.equal(offer?.item, '水母明信片', state.session.events.join('，'));
  assert.deepEqual(state.session.souvenirs, []);
  const { session, step } = await plan();
  assert.ok(step.buy.includes(offer.item));
  const args = { tripId: session.id, stamp: session.stamp, revision: step.revision, place: 'aquarium', buy: offer.item };
  const collected = await app.panel('outing', 'outingCollect', args);
  assert.equal(collected.ok, true, collected.error);
  assert.equal((await app.panel('outing', 'outingCollect', args)).ok, false);
  assert.ok(!(await plan()).step.buy.includes(offer.item));
  await app.tool('fun_home');
  const shelf = await app.panel('shelf', 'list');
  const memory = shelf.items.find(item => item.name === offer.item).memories[0];
  assert.equal(memory.discovery, offer.event);
  assert.equal(memory.discoveryArea, '水母缸');
  assert.equal(app.calls.length, 0);
});
