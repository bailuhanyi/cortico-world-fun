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
    assert.ok(panel.methods.includes('outingStep'));
    assert.ok(panel.methods.includes('outingCollect'));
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
      assert.equal(root.querySelector('.fun-notify-state').textContent, '已关闭');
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

  test('通知勾选立即显示开关状态，刷新和改步数保留选择，切换本身不出游', async () => {
    const fixture = await mountPanels();
    const root = await fixture.mount('places');
    const checkbox = () => control(root, 'outing-notify');
    const state = () => root.querySelector('.fun-notify-state').textContent;
    await waitFor(checkbox);
    assert.equal(checkbox().getAttribute('checked'), 'checked');
    assert.equal(state(), '已开启');
    for (const checked of [false, true, false]) {
      checkbox().checked = checked;
      checkbox().fire('change', { currentTarget: checkbox() });
      assert.equal(state(), checked ? '已开启' : '已关闭');
    }
    fill(root, 'outing-steps', '2');
    await fixture.refresh();
    assert.equal(state(), '已关闭');
    assert.equal(checkbox().getAttribute('checked'), undefined);
    assert.ok(fixture.invocations.every(({ method }) => method === 'list'));
    control(root, 'outing-go').fire();
    const call = await waitFor(() => fixture.invocations.find(({ method, result }) => method === 'outingGo' && result));
    assert.equal(call.args[0].notify, false);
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

  const control = (root, key) => root.findAll((element) => element.getAttribute('data-focus-key') === key)[0];
  const fill = (root, key, value, event = 'change') => {
    const input = control(root, key);
    input.value = value;
    input.fire(event);
  };

  test('海洋馆只记收获有明确确认，取消不落盘，双击仍为零步，之后能去水母缸', async () => {
    const fixture = await mountPanels({ cfg: { funPanelNotifyOnGo: false } });
    const root = await fixture.mount('merged-outing');
    await waitFor(() => control(root, 'outing-place'));
    assert.ok(!control(root, 'outing-collect-open'));
    fill(root, 'outing-place', 'aquarium');
    control(root, 'outing-go').fire();
    await waitFor(() => control(root, 'outing-collect-open')?.disabled === false);
    const before = await readFile(fixture.world.stateFile(), 'utf8');
    root.findByText('只记收获').fire();
    assert.equal(control(root, 'outing-collect').disabled, true);
    assert.equal(control(root, 'outing-go').disabled, true);
    assert.ok(!control(root, 'step-note') && !control(root, 'step-consume') && !control(root, 'outing-step'));
    assert.match(root.textContent, /只记收获 · 不移动/);
    fill(root, 'step-photo', '水母缸前');
    root.findByText('取消选择').fire();
    assert.equal(await readFile(fixture.world.stateFile(), 'utf8'), before);
    assert.equal(document.activeElement, control(root, 'outing-collect-open'));
    root.findByText('只记收获').fire();
    assert.equal(control(root, 'step-photo').value, '');
    fill(root, 'step-photo', '水母缸前');
    fill(root, 'step-buy', '鲸鱼挂件');
    await fixture.refresh();
    const confirm = root.findByText('确认只记收获 · 买鲸鱼挂件 · 在水母缸前拍照');
    confirm.fire();
    confirm.fire();
    assert.equal(control(root, 'outing-collect').disabled, true);
    await waitFor(() => root.querySelector('.fun-outing-result')?.textContent.includes('没有移动') && !control(root, 'outing-go').disabled);
    const writes = fixture.invocations.filter(({ method }) => method === 'outingCollect');
    assert.equal(writes.length, 1);
    assert.deepEqual(Object.keys(writes[0].args[0]).sort(), ['buy', 'notify', 'photo', 'place', 'revision', 'stamp', 'tripId']);
    assert.match(root.textContent, /本趟已逛 0 处.*通知已关闭.*6 处可去/s);
    root.findByText('水母缸').fire();
    assert.ok(!control(root, 'step-photo').textContent.includes('水母缸前'));
    assert.ok(!control(root, 'step-buy').textContent.includes('鲸鱼挂件'));
    control(root, 'outing-step').fire();
    await waitFor(() => root.textContent.includes('本趟已逛 1 处') && !control(root, 'outing-go').disabled);
    root.findByText('回家收好').fire();
    root.findByText('确认回家').fire();
    (await waitFor(() => root.findByText('查看这趟'))).fire();
    const blocks = root.querySelector('.fun-trip-detail').querySelectorAll('.fun-timeline-block');
    assert.match(blocks.find((block) => block.getAttribute('data-area') === '').textContent, /鲸鱼挂件.*水母缸前/s);
    assert.doesNotMatch(blocks.find((block) => block.getAttribute('data-area') === '水母缸').textContent, /鲸鱼挂件/);
  });

  test('聊天抢先拍照后，只记收获提示失效，可重新选择且不会沿用旧项目', async () => {
    const fixture = await mountPanels();
    await fixture.tool('fun_go')({ place: '海洋馆' });
    const root = await fixture.mount('merged-outing');
    (await waitFor(() => root.findByText('只记收获'))).fire();
    fill(root, 'step-photo', '水母缸前');
    fill(root, 'step-buy', '鲸鱼挂件');
    const previous = control(root, 'outing-collect');
    await fixture.tool('fun_wander')({ area: '水母缸', photo: '水母缸前' });
    await fixture.refresh();
    assert.match(root.textContent, /上次选择已失效.*鲸鱼挂件.*水母缸前/s);
    previous.fire();
    assert.ok(!fixture.invocations.some(({ method }) => method === 'outingCollect'));
    root.findByText('重新选择收获').fire();
    assert.equal(control(root, 'outing-collect').disabled, true);
    assert.equal(control(root, 'step-buy').value, '');
    assert.doesNotMatch(control(root, 'step-photo').textContent, /水母缸前/);
    fill(root, 'step-buy', '鲸鱼挂件');
    control(root, 'outing-collect').fire();
    await waitFor(() => root.querySelector('.fun-outing-result')?.textContent.includes('没有移动'));
    const { session } = await fixture.decl.invoke('outing', 'list');
    assert.equal(session.visited.length, 1);
    assert.deepEqual(session.photos, ['水母缸前']);
    assert.deepEqual(session.souvenirs, ['鲸鱼挂件']);
  });

  test('区域逛完后能单独记吃喝，失败保留选择，重试不新增区域，旧表单不能重放', async () => {
    const fixture = await mountPanels();
    await fixture.tool('fun_go')({ place: '咖啡店', steps: 8 });
    const root = await fixture.mount('places');
    (await waitFor(() => root.findByText('只记收获'))).fire();
    assert.equal(control(root, 'outing-go').disabled, true);
    fill(root, 'step-consume', '拿铁');
    const tmp = fixture.world.stateFile() + '.tmp';
    await mkdir(tmp);
    control(root, 'outing-collect').fire();
    await waitFor(() => root.querySelector('.fun-outing-result')?.getAttribute('role') === 'alert' && !control(root, 'outing-collect').disabled);
    assert.equal(control(root, 'step-consume').value, '拿铁');
    await rmdir(tmp);
    control(root, 'outing-collect').fire();
    await waitFor(() => root.querySelector('.fun-outing-result')?.textContent.includes('喝了拿铁') && !control(root, 'outing-collect-open').disabled);
    const { session, step } = await fixture.decl.invoke('outing', 'list');
    assert.deepEqual(step.areas, []);
    assert.equal(session.visited.length, 5);
    assert.equal(session.ate.length, 1);
    root.findByText('只记收获').fire();
    fill(root, 'step-photo', '吧台前');
    const stale = control(root, 'outing-collect');
    await fixture.tool('fun_home')({});
    await fixture.tool('fun_go')({ place: '公园' });
    await fixture.refresh();
    stale.fire();
    assert.ok(!control(root, 'outing-collect'));
    assert.equal(fixture.invocations.filter(({ method }) => method === 'outingCollect').length, 2);
    assert.deepEqual((await fixture.decl.invoke('outing', 'list')).session.photos, []);
  });

  test('海洋馆从面板进门，选区域与取消只读，双击只走一步，回执、回家和珍藏一致', async () => {
    const fixture = await mountPanels({ cfg: { funTerseReceipts: true } });
    const root = await fixture.mount('merged-outing');
    await waitFor(() => control(root, 'outing-place'));
    fill(root, 'outing-place', 'aquarium');
    root.findByText('只进门').fire();
    await waitFor(() => root.findByText('水母缸')?.disabled === false);
    const before = await readFile(fixture.world.stateFile(), 'utf8');
    assert.match(root.textContent, /本趟已逛 0 处.*6 处可去/s);
    assert.ok(!control(root, 'outing-step'));
    root.findByText('水母缸').focus();
    root.findByText('水母缸').fire();
    assert.equal(document.activeElement.getAttribute('aria-pressed'), 'true');
    assert.equal(control(root, 'step-consume'), undefined);
    fill(root, 'step-photo', '水母缸前');
    root.findByText('取消选择').fire();
    assert.equal(control(root, 'outing-step'), undefined);
    assert.equal(await readFile(fixture.world.stateFile(), 'utf8'), before);
    root.findByText('水母缸').fire();
    assert.equal(control(root, 'step-photo').value, '');
    fill(root, 'step-photo', '水母缸前');
    fill(root, 'step-buy', '鲸鱼挂件');
    fill(root, 'step-note', '水母像星星', 'input');
    control(root, 'outing-notify').fire('change', { currentTarget: { checked: false } });
    await fixture.refresh();
    assert.equal(control(root, 'step-note').value, '水母像星星');
    assert.equal(control(root, 'outing-go').disabled, true);
    const button = root.findByText('去水母缸 · 买鲸鱼挂件 · 在水母缸前拍照');
    button.fire();
    button.fire();
    assert.equal(control(root, 'outing-step').disabled, true);
    assert.equal(root.findByText('回家收好').disabled, true);
    await waitFor(() => root.textContent.includes('本趟已逛 1 处') && !root.findByText('回家收好').disabled);
    const writes = fixture.invocations.filter(({ method }) => method === 'outingStep');
    assert.equal(writes.length, 1);
    assert.equal(writes[0].args[0].notify, false);
    assert.ok(!Object.hasOwn(writes[0].args[0], 'steps'));
    assert.ok(!control(root, 'area-水母缸'));
    const receipt = root.querySelector('.fun-outing-result').textContent;
    assert.match(receipt, /本次逛了 1 处 · 水母缸.*鲸鱼挂件.*水母缸前.*水母像星星/s);
    assert.match(receipt, /通知已关闭，未发送生图提示/);
    assert.ok(receipt.includes(writes[0].result.visit.event));
    root.findByText('回家收好').fire();
    root.findByText('确认回家').fire();
    (await waitFor(() => root.findByText('查看这趟'))).fire();
    const details = root.querySelector('.fun-trip-detail').textContent;
    for (const fact of ['水母像星星', '鲸鱼挂件', '水母缸前', writes[0].result.visit.event]) assert.ok(details.includes(fact));
    root.findByText('珍藏行程').fire();
    await waitFor(() => root.findByText('已珍藏'));
    assert.equal((await fixture.decl.invoke('book', 'list')).total, 1);
  });

  test('拍照回执区分主对话接收与通知失败，不把通知显示成已经出图', async () => {
    for (const delivered of [true, false]) {
      const fixture = await mountPanels();
      const events = [];
      await fixture.world.stop();
      await fixture.world.start({ log: { info() {}, warn() {} }, pushEvent(event) {
        events.push(event);
        return { contextDelivery: delivered ? 'deliver' : 'archive-only' };
      } });
      const root = await fixture.mount('places');
      await waitFor(() => control(root, 'outing-place'));
      fill(root, 'outing-place', 'aquarium');
      control(root, 'outing-go').fire();
      await waitFor(() => root.findByText('水母缸')?.disabled === false);
      root.findByText('水母缸').fire();
      fill(root, 'step-photo', '水母缸前');
      assert.match(root.textContent, /由她决定是否生图/);
      assert.equal(events.length, 1);
      assert.doesNotMatch(events[0].text, /imggen_draw/);
      control(root, 'outing-step').fire();
      await waitFor(() => root.textContent.includes('本趟已逛 1 处') && !control(root, 'outing-go').disabled);
      const receipt = root.querySelector('.fun-outing-result').textContent;
      assert.match(receipt, delivered ? /已向主对话发送拍照提示/ : /主对话未收到拍照提示/);
      assert.doesNotMatch(receipt, /已生图|图片已生成|委派待执行/);
      assert.equal(events.length, 2);
      assert.match(events[1].text, /imggen_draw.*水族馆.*海鲸.*水母缸前/);
    }
  });

  test('咖啡店单步写盘失败保留表单，重试只记一份，随后批量不夹带收获', async () => {
    const fixture = await mountPanels();
    await fixture.tool('fun_go')({ place: '咖啡店' });
    const root = await fixture.mount('places');
    (await waitFor(() => root.findByText('吧台'))).fire();
    fill(root, 'step-consume', '拿铁');
    fill(root, 'step-note', '小雨', 'input');
    const tmp = fixture.world.stateFile() + '.tmp';
    await mkdir(tmp);
    root.findByText('去吧台 · 喝拿铁').fire();
    await waitFor(() => root.querySelector('.fun-outing-result')?.getAttribute('role') === 'alert' && !control(root, 'outing-step').disabled);
    assert.equal(control(root, 'step-consume').value, '拿铁');
    assert.equal(control(root, 'step-note').value, '小雨');
    await rmdir(tmp);
    root.findByText('去吧台 · 喝拿铁').fire();
    await waitFor(() => root.querySelector('.fun-outing-result')?.textContent.includes('喝了拿铁') && !control(root, 'outing-go').disabled);
    fill(root, 'outing-steps', '8');
    root.findByText('再逛 8 处').fire();
    await waitFor(() => root.querySelector('.fun-outing-result')?.textContent.includes('批量逛了 4 处'));
    assert.match(root.querySelector('.fun-outing-result').textContent, /剩 4 步未走.*逛完/s);
    assert.equal(root.querySelector('.fun-step'), null);
    const { session } = await fixture.decl.invoke('outing', 'list');
    assert.equal(session.ate.length, 1);
    assert.equal(session.visited.filter(({ note }) => note).length, 1);
  });

  test('没有收获清单时只显示备注，切页刷新不将过期选择套在新进度上', async () => {
    const fixture = await mountPanels();
    const { venue } = await fixture.decl.invoke('outing', 'save', [{ name: '天文台', areas: ['望远镜', '星图'], randomEvents: [] }]);
    await fixture.decl.invoke('outing', 'outingGo', [{ place: venue.id }]);
    const root = await fixture.mount('merged-outing');
    await waitFor(() => control(root, 'area-望远镜'));
    assert.ok(!control(root, 'outing-collect-open'));
    (await waitFor(() => root.findByText('望远镜'))).fire();
    assert.equal(root.querySelector('.fun-step').querySelectorAll('select').length, 0);
    fill(root, 'step-note', '天色很好', 'input');
    const previous = control(root, 'outing-step');
    root.findByText('地点册').fire();
    await fixture.tool('fun_wander')({ area: '星图' });
    root.findByText('此刻去逛').fire();
    await waitFor(() => root.textContent.includes('上次选择已失效'));
    previous.fire();
    assert.ok(!fixture.invocations.some(({ method }) => method === 'outingStep'));
    assert.ok(!control(root, 'outing-step'));
    root.findByText('望远镜').fire();
    assert.equal(control(root, 'step-note').value, '天色很好');
    control(root, 'outing-step').fire();
    await waitFor(() => root.textContent.includes('这次没有遇到小事件'));
    assert.equal((await fixture.decl.invoke('outing', 'list')).session.visited.length, 2);
  });

  test('单步回执到达前聊天已经回家并开启故事，不把旧回执放到新行程', async () => {
    const fixture = await mountPanels();
    await fixture.tool('fun_go')({ place: '海洋馆' });
    const invoke = fixture.decl.invoke;
    fixture.decl.invoke = async (panel, method, args) => {
      const response = await invoke(panel, method, args);
      if (method === 'outingStep' && response.ok) {
        await fixture.tool('fun_home')({});
        const status = await invoke('story', 'status');
        const card = status.catalog.find((item) => item.available);
        await invoke('story', 'start', [{ packId: card.id, revision: card.revision, startStamp: status.startStamp }]);
      }
      return response;
    };
    const root = await fixture.mount('places');
    (await waitFor(() => root.findByText('水母缸'))).fire();
    control(root, 'outing-step').fire();
    await waitFor(() => root.textContent.includes('故事还在继续'));
    assert.equal(root.querySelector('.fun-outing-result'), null);
    assert.equal(root.querySelector('.fun-step'), null);
    assert.equal((await invoke('book', 'list')).total, 1);
  });

  test('水母缸已保存但回执超时，重读后提示核对，不重试或把备注带去下一处', async () => {
    const fixture = await mountPanels();
    await fixture.tool('fun_go')({ place: '海洋馆' });
    const invoke = fixture.decl.invoke;
    fixture.decl.invoke = async (panel, method, args) => {
      const response = await invoke(panel, method, args);
      if (method === 'outingStep' && response.ok) throw new Error('宿主请求超时');
      return response;
    };
    const root = await fixture.mount('places');
    (await waitFor(() => root.findByText('水母缸'))).fire();
    fill(root, 'step-buy', '鲸鱼挂件');
    fill(root, 'step-photo', '水母缸前');
    fill(root, 'step-note', '像一盏盏灯', 'input');
    const button = control(root, 'outing-step');
    button.fire();
    await waitFor(() => root.textContent.includes('本趟已逛 1 处') && !root.findByText('回家收好').disabled);
    assert.match(root.textContent, /宿主请求超时/);
    assert.match(root.querySelector('.fun-step').textContent, /已去过「水母缸」.*核对.*无需重复提交/);
    assert.ok(!control(root, 'outing-step'));
    button.fire();
    root.findByText('企鹅馆').fire();
    assert.equal(control(root, 'step-note').value, '');
    assert.equal(fixture.invocations.filter(({ method }) => method === 'outingStep').length, 1);
    const { session } = await invoke('outing', 'list');
    assert.deepEqual(session.visited.map(({ area, note }) => [area, note]), [['水母缸', '像一盏盏灯']]);
    assert.deepEqual(session.souvenirs, ['鲸鱼挂件']);
    assert.deepEqual(session.photos, ['水母缸前']);
  });

  test('写入成功但重读失败时不能再提交旧选择，刷新后只显示一次记录', async () => {
    let fail = false;
    const fixture = await mountPanels({ failList: () => fail });
    await fixture.tool('fun_go')({ place: '海洋馆' });
    const root = await fixture.mount('places');
    (await waitFor(() => root.findByText('水母缸'))).fire();
    fill(root, 'step-buy', '鲸鱼挂件');
    const button = control(root, 'outing-step');
    fail = true;
    button.fire();
    await waitFor(() => root.textContent.includes('刷新失败'));
    assert.equal(control(root, 'outing-go').disabled, true);
    button.fire();
    fail = false;
    await fixture.refresh();
    assert.equal(fixture.invocations.filter(({ method }) => method === 'outingStep').length, 1);
    const { session } = await fixture.decl.invoke('outing', 'list');
    assert.equal(session.visited.length, 1);
    assert.deepEqual(session.souvenirs, ['鲸鱼挂件']);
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
    await waitFor(() => root.textContent.includes('故事手账 → 当前故事'));
    assert.ok(!root.findByText('按已有记录回家') && !root.findByText('继续逛'));
    for (const [panel, method] of [['outing', 'resume'], ['outing', 'closeDraft'], ['places', 'closeDraft'], ['outing', 'placeCloseDraft'], ['outing', 'closeOuting'], ['outing', 'outingStep'], ['outing', 'outingCollect']]) {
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
    assert.equal(plan.step, null);
    assert.match((await invoke('outing', 'outingStep', [{ area: '水母缸', tripId: plan.session.id }])).error, /故事手账/);
    assert.match((await invoke('outing', 'outingCollect', [{ photo: '水母缸前', tripId: plan.session.id }])).error, /故事手账/);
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
