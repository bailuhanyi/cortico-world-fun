import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export function registerOutingTests({ test, mountPanels, waitFor }) {
  test('outingPlan/outingGo：声明、只读、批量与当前地点续逛', async () => {
    const fixture = await mountPanels();
    const rpc = (method, payload) => fixture.decl.raw.invoke('outing', method, payload ? [payload] : []);
    const panel = fixture.decl.raw.panels.find(({ id }) => id === 'outing');
    assert.ok(panel.getMethods.includes('outingPlan'));
    assert.ok(panel.methods.includes('outingGo'));
    assert.ok(fixture.decl.raw.panels.find(({ id }) => id === 'story').methods.includes('auto'));
    const statePath = join(fixture.dataDir, 'fun', 'state.json');
    const before = await readFile(statePath, 'utf8').catch(() => null);
    const plan = await rpc('outingPlan');
    assert.equal(plan.available, true);
    assert.equal(plan.stepsMax, 8);
    assert.ok(plan.recommendationIds.length);
    assert.equal(await readFile(statePath, 'utf8').catch(() => null), before);
    for (const steps of [0, 9, 1.5]) assert.equal((await rpc('outingGo', { place: 'park', steps })).ok, false);
    for (const key of ['area', 'note', 'buy', 'photo', 'consume']) {
      assert.equal((await rpc('outingGo', { place: 'park', steps: 3, [key]: 'x' })).ok, false);
    }
    assert.equal((await rpc('outingPlan')).session, null);
    assert.equal((await rpc('outingGo', { place: 'park' })).ok, true);
    const entered = await rpc('outingPlan');
    assert.equal(entered.session.visited.length, 0);
    const continued = await rpc('outingGo', { place: 'park', tripId: entered.session.id, steps: 1 });
    assert.equal(continued.ok, true);
    assert.equal(continued.continuing, true);
    assert.equal(continued.batch.completed, 1);
    assert.equal(continued.tripId, entered.session.id);
    const more = await rpc('outingGo', { place: 'park', tripId: entered.session.id, steps: 3 });
    assert.equal(more.ok, true);
    assert.equal(more.batch.requested, 3);
    assert.deepEqual(more.batch.gains, { buy: [], photo: [], consume: [] });
    assert.equal((await rpc('outingGo', { place: 'cafe', steps: 2 })).ok, false);
    assert.equal((await rpc('outingGo', { place: 'park', tripId: 'stale', steps: 2 })).ok, false);
  });

  test('出游按钮：地点卡只展开详情、明确点击带 steps、进行中禁用并显示回执', async () => {
    const fixture = await mountPanels();
    const root = await fixture.mount('places');
    const control = (key) => root.findAll((element) => element.getAttribute('data-focus-key') === `outing-${key}`)[0];
    await waitFor(() => control('go'));
    assert.equal(control('go').textContent, '让她去逛');
    assert.equal(control('go').getAttribute('aria-label'), '让她去逛');
    assert.equal(control('steps').value, '1');
    assert.equal(control('steps').querySelectorAll('option').length, 8);
    assert.doesNotMatch(root.querySelector('.fun-live').textContent, /点卡片看详情/,
      '顶部行动中枢不应再暗示地点卡只用于看详情');
    assert.equal(fixture.invocations.some(({ method }) => method === 'outingGo'), false);
    control('place').value = 'park'; control('place').fire('change');
    control('steps').value = '2'; control('steps').fire('change');
    control('go').fire();
    assert.equal(control('go').disabled, true);
    await waitFor(() => fixture.invocations.some(({ method, result }) => method === 'outingGo' && result));
    await waitFor(() => control('go').disabled === false);
    const call = fixture.invocations.find(({ method }) => method === 'outingGo');
    assert.deepEqual(call.args[0], { place: 'park', steps: 2, notify: true });
    assert.equal(control('go').textContent, '再逛 2 处');
    assert.equal(control('place').disabled, true);
    assert.match(root.querySelector('.fun-outing-result').textContent, /批量逛.*剩/s);
  });

  test('出游通知勾选遵循全局默认值，单次操作可覆盖', async () => {
    for (const override of [false, true]) {
      const fixture = await mountPanels({ cfg: { funPanelNotifyOnGo: false } });
      const root = await fixture.mount('places');
      const find = (name, value) => root.findAll((element) => element.getAttribute(name) === value)[0];
      const checkbox = await waitFor(() => find('aria-label', '通知她聊一聊'));
      assert.equal(Boolean(checkbox.checked), false);
      if (override) {
        checkbox.checked = true;
        checkbox.fire('change', { currentTarget: checkbox });
      }
      const go = find('data-focus-key', 'outing-go');
      assert.equal(go.disabled, false);
      go.fire();
      const call = await waitFor(() => fixture.invocations.find(({ method, result }) => method === 'outingGo' && result));
      assert.equal(call.args[0].notify, override);
      assert.equal(call.result.ok, true);
    }
  });

  test('地点详情可直接出发，并且进行中的地点按钮使用续逛文案', async () => {
    const fixture = await mountPanels();
    const root = await fixture.mount('places');
    await waitFor(() => root.querySelectorAll('.fun-card').length > 0, '地点卡片');
    const parkCard = root.querySelectorAll('.fun-card').find((card) => card.getAttribute('data-place-id') === 'park');
    assert.ok(parkCard, '找到公园卡片');
    parkCard.fire();
    const startButton = await waitFor(() => root.querySelector('.fun-detail-actions')?.querySelector('.fun-primary'), '详情出发按钮');
    assert.equal(startButton.textContent, '带她去这里逛');
    assert.equal(startButton.disabled, false);
    startButton.fire();
    await waitFor(() => fixture.invocations.some(({ method, result }) => method === 'outingGo' && result), '地点详情出发');
    assert.deepEqual(fixture.invocations.find(({ method }) => method === 'outingGo').args[0], { place: 'park', steps: 1, notify: true });

    const activeFixture = await mountPanels();
    const start = await activeFixture.tool('fun_go')({ place: '公园' });
    assert.equal(start.failed, undefined, start.text);
    const activeRoot = await activeFixture.mount('places');
    await waitFor(() => activeRoot.querySelectorAll('.fun-card').length > 0, '正在逛时的地点卡片');
    const activeCard = activeRoot.querySelectorAll('.fun-card').find((card) => card.getAttribute('data-place-id') === 'park');
    assert.ok(activeCard, `找到正在逛的公园卡片；当前地点 ID：${activeRoot.querySelectorAll('.fun-card').map((card) => card.getAttribute('data-place-id')).join(',')}`);
    activeCard.fire();
    const continueButton = await waitFor(() => activeRoot.querySelector('.fun-detail-actions')?.querySelector('.fun-primary'), '续逛按钮');
    assert.equal(continueButton.textContent, '在这里再逛几步');
    continueButton.fire();
    await waitFor(() => activeFixture.invocations.some(({ method, result }) => method === 'outingGo' && result), '地点详情续逛');
    assert.deepEqual(activeFixture.invocations.find(({ method }) => method === 'outingGo').args[0], {
      place: 'park', steps: 1, notify: true, tripId: (await activeFixture.decl.invoke('outing', 'outingPlan', [])).session.id,
    });
  });

  test('故事进行中：出游计划、RPC 与面板均拒绝推进', async () => {
    const fixture = await mountPanels();
    const invoke = fixture.decl.raw.invoke;
    const status = await invoke('story', 'status', []);
    const card = status.catalog.find((item) => item.available);
    assert.ok(card);
    const started = await invoke('story', 'start', [{ packId: card.id, revision: card.revision, startStamp: status.startStamp }]);
    assert.equal(started.ok, true);
    const invalidBatch = await invoke('story', 'auto', [{ tripId: started.trip.id, stamp: started.trip.stamp, batch: 11 }]);
    assert.equal(invalidBatch.ok, false);
    assert.match(invalidBatch.error, /batch/);
    const unauthorizedBatch = await invoke('story', 'auto', [{ tripId: started.trip.id, stamp: started.trip.stamp, batch: 3 }]);
    assert.equal(unauthorizedBatch.batch.requested, 3);
    assert.equal(unauthorizedBatch.batch.completed, 0);
    assert.equal((await invoke('story', 'status', [])).trip.stamp, started.trip.stamp);
    const plan = await invoke('outing', 'outingPlan', []);
    assert.equal(plan.storyActive, true);
    assert.equal(plan.available, false);
    const result = await invoke('outing', 'outingGo', [{ place: plan.session.placeId, steps: 3 }]);
    assert.equal(result.ok, false);
    assert.match(result.error, /故事手账/);
    const root = await fixture.mount('places');
    const button = () => root.findAll((element) => element.getAttribute('data-focus-key') === 'outing-go')[0];
    await waitFor(() => button());
    assert.equal(button().disabled, true);
    assert.match(root.textContent, /请去故事手账/);
  });
}
