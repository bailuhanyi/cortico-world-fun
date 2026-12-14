import assert from 'node:assert/strict';
import { mkdir, readFile, rmdir } from 'node:fs/promises';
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
    assert.equal(control('go').textContent, '只进门');
    assert.equal(control('go').getAttribute('aria-label'), '只进门');
    assert.equal(control('steps').value, '1');
    assert.equal(control('steps').querySelectorAll('option').length, 8);
    assert.doesNotMatch(root.querySelector('.fun-live').textContent, /点卡片看详情/,
      '顶部行动中枢不应再暗示地点卡只用于看详情');
    assert.equal(fixture.invocations.some(({ method }) => method === 'outingGo'), false);
    control('place').value = 'park'; control('place').fire('change');
    control('steps').value = '2'; control('steps').fire('change');
    assert.equal(control('go').textContent, '进门并逛 2 处');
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
    assert.equal(startButton.textContent, '只进门');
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
    assert.equal(continueButton.textContent, '再逛 1 处');
    const before = (await activeFixture.decl.invoke('outing', 'outingPlan', [])).session;
    continueButton.fire();
    await waitFor(() => activeFixture.invocations.some(({ method, result }) => method === 'outingGo' && result), '地点详情续逛');
    assert.deepEqual(activeFixture.invocations.find(({ method }) => method === 'outingGo').args[0], {
      place: 'park', steps: 1, notify: true, tripId: before.id, stamp: before.stamp,
    });
  });

  test('面板只进门、续逛、确认回家、回看与珍藏共用一份存档', async () => {
    const b = await mountPanels();
    const root = await b.mount('places');
    const click = async (label) => (await waitFor(() => {
      const button = root.findByText(label);
      return button && !button.disabled && button;
    }, label)).fire();
    await click('只进门');
    await click('再逛 1 处');
    await click('回家收好');
    await click('暂不结束');
    assert.equal((await b.decl.invoke('book', 'list')).total, 0);
    await click('回家收好');
    await click('确认回家');
    await click('查看这趟');
    assert.ok(root.querySelector('.fun-trip-detail'));
    await click('珍藏行程');
    await waitFor(() => root.findByText('已珍藏'));
    const book = await b.decl.invoke('book', 'list');
    assert.equal(book.total, 1);
    assert.equal(book.trips[0].kept, true);
    assert.equal(book.trips[0].visited.length, 1);
    assert.equal(book.trips[0].id, b.invocations.find((call) => call.method === 'closeOuting').result.savedId);
    assert.equal(book.session, null);
    await click('再选地点');
    assert.equal(root.querySelector('.fun-settlement'), null);
  });

  test('普通行程收尾校验进度，同一趟并发只写一次，旧请求不影响新行程', async () => {
    const b = await mountPanels();
    const rpc = (method, payload = {}) => b.decl.raw.invoke('outing', method, [payload]);
    await rpc('outingGo', { place: 'park' });
    const first = (await rpc('list')).session;
    assert.equal((await rpc('closeOuting')).ok, false);
    assert.equal((await rpc('outingGo', { place: 'park' })).ok, false);
    assert.match((await b.decl.invoke('story', 'status')).conflict, /自己去逛 → 此刻去逛/);
    await rpc('outingGo', { place: 'park', tripId: first.id, steps: 1 });
    assert.equal((await rpc('closeOuting', first)).ok, false);
    const latest = (await rpc('list')).session;
    const results = await Promise.all([rpc('closeOuting', latest), rpc('closeOuting', latest)]);
    assert.equal(results.filter((x) => x.ok).length, 1);
    assert.equal((await b.decl.invoke('book', 'list')).total, 1);
    b.setNow(Date.parse('2026-11-15T16:00:00+08:00'));
    await rpc('outingGo', { place: 'park' });
    assert.equal((await rpc('closeOuting', latest)).ok, false);
    assert.ok((await rpc('list')).session);
  });

  test('只进门即可回家，写入失败时保留当前行程与磁盘记录', async () => {
    const b = await mountPanels();
    const invoke = (method, data) => b.decl.raw.invoke('outing', method, [data]);
    await invoke('outingGo', { place: 'park' });
    const first = (await invoke('list')).session;
    assert.equal(first.visited.length, 0);
    const file = b.world.stateFile();
    const before = await readFile(file, 'utf8');
    await mkdir(file + '.tmp');
    const result = await invoke('closeOuting', { id: first.id, stamp: first.stamp });
    assert.equal(result.ok, false);
    assert.equal(await readFile(file, 'utf8'), before);
    assert.equal((await invoke('list')).session.id, first.id);
    assert.equal((await b.decl.invoke('book', 'list')).total, 0);
    await rmdir(file + '.tmp');
    const closed = await invoke('closeOuting', { id: first.id, stamp: first.stamp });
    assert.equal(closed.ok, true, closed.error);
    assert.equal(closed.trip.visited.length, 0);
    assert.equal(closed.trip.events.length, 0);
  });

  for (const mode of ['duo', 'free']) test('跨天故事在故事面板恢复与明确收尾 · ' + mode, async () => {
    const b = await mountPanels();
    const call = (panel, method, payload = {}) => b.decl.raw.invoke(panel, method, [payload]);
    const status = await call('story', 'status');
    const card = status.catalog.find((item) => item.available && (mode === 'duo' ? item.participation === 'duo' : item.mode === 'free'));
    assert.ok(card);
    const start = await call('story', 'start', { packId: card.id, revision: card.revision, startStamp: status.startStamp });
    assert.equal(start.ok, true, start.error);
    b.setNow(Date.parse('2026-11-16T10:00:00+08:00'));
    const plan = await call('outing', 'list');
    const draft = (await call('story', 'status')).trip;
    assert.equal(draft.step, 'resume');
    assert.equal(plan.draft.id, draft.id);
    assert.equal(plan.current.kind, 'story');
    assert.deepEqual((await call('journal', 'list')).current, plan.current);
    const root = await b.mount('places');
    await waitFor(() => root.textContent.includes('故事手账 → 出游'));
    assert.ok(!root.findByText('按已有记录回家') && !root.findByText('继续逛'));
    for (const [panel, method] of [['outing', 'resume'], ['outing', 'closeDraft'], ['places', 'closeDraft'], ['outing', 'placeCloseDraft'], ['outing', 'closeOuting']]) {
      const result = await call(panel, method, { id: draft.id });
      assert.equal(result.ok, false);
      assert.match(result.error, /故事手账/);
    }
    if (mode === 'duo') {
      assert.equal((await b.tool('fun_home')({ draftId: draft.id })).failed, true);
      assert.equal((await b.tool('fun_story_act')({ intent: 'close', tripId: draft.id, stamp: draft.stamp, confirm: true })).failed, true);
    }
    assert.equal((await call('story', 'status')).trip.stamp, draft.stamp);
    assert.equal((await call('journal', 'list')).total, 0);
    const resumed = await call('story', 'resume', { tripId: draft.id, stamp: draft.stamp });
    assert.equal(resumed.ok, true, resumed.error);
    assert.equal(resumed.trip.state, 'active');
    assert.equal(resumed.trip.id, draft.id);
    const closed = await call('story', 'close', { tripId: draft.id, stamp: resumed.trip.stamp });
    assert.equal(closed.ok, true, closed.error);
    assert.equal((await call('journal', 'list')).total, 1);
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
    await waitFor(() => root.textContent.includes('请去故事手账'));
    assert.equal(button(), undefined);
    assert.ok(!root.findByText('回家收好'));
    assert.match(root.textContent, /请去故事手账/);
  });
}
