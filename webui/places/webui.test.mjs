import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FunWorld } from '../../src/world.js';
import { hasSafeImage, pictureData, selectedMappings, styleDescription, PLACE_LIMITS, DIRECTION_PATTERN, placeOpenNow, placePreviewIssues } from './helpers.js';
import { LIMITS } from '../../src/place-transfer.js';
import { mountPlaces } from './webui.js';
import { decodePngTextChunk, encodePngTextChunk, createCoverPng, bytesToBase64, base64ToBytes } from '../shared/png-card.js';

const oldPlaces = [{ sourceId: 'home', name: '旧家' }, { sourceId: 'river', name: '河畔' }];

import { createShimDom } from '../../test/dom-shim.mjs';

const flush = () => new Promise((resolve) => setImmediate(resolve));
// Minimal DOM for actual form/RPC interactions, not browser layout validation.
const { createDocument } = createShimDom();
async function mountLibrary(t, prepare, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'fun-locations-ui-'));
  const world = new FunWorld({ dataDir: dir });
  await world.start({});
  t.after(async () => { await world.stop(); await rm(dir, { recursive: true, force: true }); });
  const rpc = (method, payload) => world.webUi().invoke('locations', method, payload === undefined ? [] : [payload]);
  if (prepare) await prepare(rpc);
  const document = createDocument();
  const root = document.createElement('div');
  const calls = [];
  let pending = 0;
  const mounted = mountPlaces({ root, memo: options.memo, async invoke(method, args) {
    calls.push({ method, payload: structuredClone(args[0]) }); pending++;
    try { return await (options.invoke ? options.invoke(method, args[0], rpc) : rpc(method, args[0])); } finally { pending--; }
  } });
  t.after(() => mounted.dispose());
  const settled = async () => {
    for (let attempt = 0; attempt < 1000; attempt++) {
      await flush();
      if (!pending && root.childNodes[0]?.getAttribute('aria-busy') === 'false') return;
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    assert.fail('The locations UI did not settle.');
  };
  await settled();
  const click = (label) => { const button = root.querySelectorAll('button').find((item) => item.textContent.trim().startsWith(label)); assert.ok(button, label); button.click(); };
  const submit = async () => { root.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true })); await settled(); };
  return { root, rpc, calls, mounted, settled, click, submit };
}

test('settings saves twice with the latest committed revision on the same page', async (t) => {
  const h = await mountLibrary(t);
  h.click('住所与默认画风');
  for (const style of ['First style', 'Second style']) {
    h.root.querySelector('textarea').value = style;
    await h.submit();
    assert.match(h.root.textContent, /已保存默认画风/);
    assert.equal((await h.rpc('list')).defaultStyle, style);
  }
  assert.deepEqual(h.calls.filter(({ method }) => method === 'setDefaultStyle').map(({ payload }) => payload.revision), [0, 1]);
});

test('refreshing settings replaces the form and updates its revision', async (t) => {
  const h = await mountLibrary(t);
  h.click('住所与默认画风');
  const firstForm = h.root.querySelector('form');
  await h.rpc('setDefaultStyle', { style: 'External edit', revision: 0 });
  await h.mounted.refresh();
  assert.notEqual(h.root.querySelector('form'), firstForm);
  assert.equal(h.root.querySelector('textarea').value, 'External edit');
  h.root.querySelector('textarea').value = 'After refresh';
  await h.submit();
  assert.equal((await h.rpc('list')).defaultStyle, 'After refresh');
  assert.equal(h.calls.find(({ method }) => method === 'setDefaultStyle').payload.revision, 1);
});

test('refreshing during a place edit retains the draft revision and rejects a stale write', async (t) => {
  const h = await mountLibrary(t, async (rpc) => {
    assert.equal((await rpc('create', { input: { name: 'Local place' }, revision: 0 })).ok, true);
  });
  const tile = h.root.querySelectorAll('button').find((item) => item.textContent.startsWith('Local place'));
  assert.ok(tile); tile.click(); await h.settled();
  h.click('编辑地点');
  const form = h.root.querySelector('form');
  const name = form.querySelector('input'); name.value = 'Unsaved draft';
  await h.rpc('setDefaultStyle', { style: 'External edit', revision: 1 });
  await h.mounted.refresh();
  assert.equal(h.root.querySelector('form'), form);
  assert.equal(name.value, 'Unsaved draft');
  await h.submit();
  assert.match(h.root.textContent, /地点册已变更/);
  assert.equal(h.calls.find(({ method }) => method === 'update').payload.revision, 1);
  assert.ok((await h.rpc('list')).places.some((place) => place.name === 'Local place'));
  assert.equal(name.value, 'Unsaved draft');
});

test('左栏六项筛选与三项整理入口：计数按快照现算，切换后 aria-current 正确', async (t) => {
  const h = await mountLibrary(t);
  const places = (await h.rpc('list')).places;
  const expected = {
    全部地点: places.length,
    可玩场所: places.filter((place) => place.playable === true).length,
    只是地点: places.filter((place) => place.playable !== true).length,
    故事地点: places.filter((place) => place.storyBound === true).length,
    我的地点: places.filter((place) => place.userPlace === true).length,
    住所: places.filter((place) => place.isHome === true).length,
  };
  const railButton = (label) => {
    const button = h.root.querySelectorAll('button').find((item) => item.textContent.trim().startsWith(label));
    assert.ok(button, `左栏应有「${label}」`);
    return button;
  };
  for (const [label, count] of Object.entries(expected)) {
    assert.equal(Number(railButton(label).textContent.trim().slice(label.length)), count, `${label} 计数`);
  }
  for (const label of ['住所与默认画风', '本地插画', '从小世界迁入']) assert.ok(railButton(label), label);
  assert.equal(Number(railButton('全部地点').getAttribute('aria-current') === 'true'), 1, '默认停在全部地点');

  railButton('故事地点').click(); await h.settled();
  assert.equal(railButton('故事地点').getAttribute('aria-current'), 'true');
  assert.equal(railButton('全部地点').getAttribute('aria-current'), null);
  assert.match(h.root.textContent, new RegExp(`${expected.故事地点} 处地点`));
  assert.match(h.root.textContent, /折潮港/);
  assert.match(h.root.textContent, /折角巷/);

  railButton('只是地点').click(); await h.settled();
  assert.match(h.root.textContent, /0 处地点/);
  assert.match(h.root.textContent, /没有符合条件的地点/);

  railButton('全部地点').click(); await h.settled();
  assert.match(h.root.textContent, new RegExp(`${expected.全部地点} 处地点`));
  assert.match(h.root.textContent, /所有分类/);
  assert.match(h.root.textContent, /游乐场/);
  assert.doesNotMatch(h.root.textContent, /amusement|aquarium|arcade/);
});

test('列表行有封面缩略图与「编辑地点」，名字进详情、编辑进编辑器', async (t) => {
  const cover = `data:image/png;base64,${PNG.toString('base64')}`;
  const h = await mountLibrary(t, async (rpc) => {
    const created = await rpc('create', { input: { name: 'Cover place', desc: '有封面的一处。' }, revision: 0 });
    assert.equal(created.ok, true);
    const id = created.place?.id ?? created.id;
    const revision = (await rpc('list')).revision;
    assert.equal((await rpc('setCover', { id, dataUrl: cover, revision })).ok, true);
  });
  const picture = h.root.querySelectorAll('img').find((item) => item.getAttribute('alt')?.includes('Cover place'));
  assert.ok(picture, '列表行应读取并显示封面缩略图');
  const row = h.root.querySelectorAll('article').find((item) => item.textContent.includes('Cover place'));
  assert.ok(row);
  assert.ok(row.querySelectorAll('button').some((item) => item.textContent === '编辑地点'));

  h.click('Cover place'); await h.settled();
  assert.match(h.root.textContent, /编辑封面/);
  h.click('返回浏览'); await h.settled();
  h.click('编辑地点'); await h.settled();
  assert.ok(h.root.querySelector('form'), '编辑地点应进入编辑器');
});

test('列表/卡片是显式切换，aria-pressed 与面板存储同步', async (t) => {
  const memo = memoStore();
  const h = await mountLibrary(t, null, { memo });
  const toggle = () => h.root.querySelectorAll('button').find((item) => ['列表视图', '卡片视图'].includes(item.textContent.trim()));
  assert.ok(toggle());
  assert.equal(toggle().getAttribute('aria-pressed'), 'false');
  toggle().click(); await h.settled();
  assert.equal(toggle().textContent, '卡片视图');
  assert.equal(toggle().getAttribute('aria-pressed'), 'true');
  assert.equal(memo.map.get('fpl-browse-view'), 'grid');
  assert.match(h.root.textContent, /江边|游乐场/);
});

test('窄屏结构：左栏仍是一组按钮，列表行带缩略图容器与编辑入口', async (t) => {
  const h = await mountLibrary(t);
  const [rail] = h.root.querySelectorAll('aside');
  assert.ok(rail, '应有左栏');
  assert.match(rail.className, /fpl-rail/);
  assert.ok(rail.querySelectorAll('button').length >= 9, '六项筛选 + 三项设置 + 刷新');
  const rows = h.root.querySelectorAll('article').filter((item) => /fpl-listrow/.test(item.className));
  assert.ok(rows.length > 0);
  for (const row of rows) {
    assert.ok(row.querySelectorAll('button').some((item) => item.textContent === '编辑地点'));
  }
  assert.ok(h.root.querySelectorAll('button').some((item) => item.textContent === '添加地点'));
});

test('host-native locations module exports a mount function', () => {
  assert.equal(typeof mountPlaces, 'function');
});

test('前端限制和方向正则与 transfer 保持一致；营业过滤覆盖跨夜和边界', async () => {
  assert.deepEqual(PLACE_LIMITS, LIMITS);
  const transfer = await readFile(new URL('../../src/place-transfer.js', import.meta.url), 'utf8');
  assert.ok(transfer.includes(`const DIRECTION = ${DIRECTION_PATTERN.toString()};`));
  const at = (hour, minute = 0) => new Date(2026, 11, 5, hour, minute);
  const day = { hours: { open: '09:00', close: '21:00' } };
  const night = { hours: { open: '18:00', close: '02:00' } };
  assert.equal(placeOpenNow(day, at(8, 59)), false);
  assert.equal(placeOpenNow(day, at(9)), true);
  assert.equal(placeOpenNow(day, at(21)), false);
  assert.equal(placeOpenNow(night, at(23)), true);
  assert.equal(placeOpenNow(night, at(1, 59)), true);
  assert.equal(placeOpenNow(night, at(2)), false);
  assert.equal(placeOpenNow(night, at(12)), false);
  assert.equal(placeOpenNow({ hours: { open: '00:00', close: '00:00' } }, at(12)), true);
  assert.equal(placeOpenNow({}, at(12)), true);
  assert.equal(placeOpenNow({ hours: { open: 'bad', close: '99:00' } }, at(12)), true);
});

test('三种模板只填入新建表单，脏草稿确认可取消，模板可通过真实后端保存', async (t) => {
  const h = await mountLibrary(t);
  h.click('添加地点');
  let form = h.root.querySelector('form');
  assert.match(form.textContent, /还没有改动/);
  h.click('居家小屋');
  assert.equal(labeledControl(form, '地点名称').value, '我的小屋');
  assert.match(form.textContent, /有未保存的修改/);
  assert.equal(h.calls.some(({ method }) => method === 'create'), false);
  const name = labeledControl(form, '地点名称');
  name.value = '保留我的草稿'; name.dispatchEvent(new Event('input'));
  h.click('街角小店');
  assert.equal(name.value, '保留我的草稿');
  assert.match(form.textContent, /将替换表单内容/);
  h.click('保留当前内容');
  assert.equal(name.value, '保留我的草稿');
  h.click('街角小店'); h.click('确认使用模板');
  assert.equal(name.value, '我的小店');
  assert.equal(labeledControl(form, '能吃能喝的品类').value, '咖啡\n茶');
  for (const label of ['居家小屋', '街角小店', '户外去处']) {
    h.click(label);
    if (h.root.querySelectorAll('div').some((node) => node.className === 'fpl-notice fpl-stack' && !node.hidden)) h.click('确认使用模板');
    form = h.root.querySelector('form');
    for (const field of ['地点名称', '一句话介绍', '分类', '能逛的', '拍照点', '纪念品']) {
      const value = labeledControl(form, field).value;
      assert.ok(value, field);
      assert.equal(DIRECTION_PATTERN.test(value), false, field);
    }
    await h.submit();
    const input = h.calls.filter(({ method }) => method === 'create').at(-1).payload.input;
    assert.deepEqual(placePreviewIssues(input), []);
    assert.ok((await h.rpc('list')).places.some((place) => place.name === input.name));
    h.click('编辑地点');
    assert.equal(h.root.querySelectorAll('button').some((button) => button.textContent === '居家小屋'), false);
    h.click('取消编辑'); h.click('返回浏览'); h.click('添加地点');
  }
});

test('Diff 仅显示改过的预设，安全呈现文本及结构化值', async (t) => {
  let overrideDiff = [
    { field: 'desc', before: '<script>原预设</script>', after: '我的描写' },
    { field: 'areas', before: ['书架'], after: ['阅读角', '花圃'] },
    { field: 'food', before: null, after: { verb: '喝', items: ['茶'] } },
    { field: 'style', before: '水彩', after: '' },
  ];
  let preset = true;
  let overridden = true;
  const h = await mountLibrary(t, null, { invoke: async (method, payload, rpc) => {
    const result = await rpc(method, payload);
    if (method === 'get') result.place = { ...result.place, preset, overridden, overrideDiff };
    return result;
  } });
  const name = (await h.rpc('list')).places[0].name;
  h.click(name); await h.settled();
  const diff = h.root.querySelectorAll('details').find((node) => node.className === 'fpl-diff');
  assert.ok(diff); assert.equal(diff.open, false);
  assert.match(diff.textContent, /查看改动（Diff）/);
  assert.match(diff.textContent, /- 原预设：<script>原预设<\/script>/);
  assert.match(diff.textContent, /\+ 我的修改：我的描写/);
  assert.match(diff.textContent, /阅读角/);
  assert.match(diff.textContent, /（未设置）/);
  assert.match(diff.textContent, /\+ 我的修改：（空）/);
  assert.equal(diff.querySelectorAll('script').length, 0);
  for (const state of [[false, true, overrideDiff], [true, false, overrideDiff], [true, true, []], [true, true, null]]) {
    [preset, overridden, overrideDiff] = state;
    await h.mounted.refresh();
    assert.equal(h.root.querySelectorAll('details').some((node) => node.className === 'fpl-diff'), false);
  }
});

test('粘贴预览实时解析、校验并保留文本，错误恢复后可填入表单', async (t) => {
  const h = await mountLibrary(t);
  const input = pasteDraft(h, '{');
  const tab = (label) => h.root.querySelectorAll('button').find((node) => node.getAttribute('role') === 'tab' && node.textContent === label);
  assert.equal(tab('编辑').getAttribute('aria-selected'), 'true');
  tab('预览').click();
  assert.equal(tab('预览').getAttribute('aria-selected'), 'true');
  assert.match(h.root.textContent, /JSON 格式无效/);
  tab('编辑').click(); assert.equal(input.value, '{');
  input.value = JSON.stringify({ name: '书店', kind: 'place', desc: '字'.repeat(401), style: '向北', areas: ['阅读区', '花圃'], food: { verb: '喝', items: ['茶'] } });
  tab('预览').click();
  assert.match(h.root.textContent, /可逛项目：2 项/);
  assert.match(h.root.textContent, /餐饮项：茶/);
  assert.match(h.root.textContent, /超过 400 字上限/);
  assert.match(h.root.textContent, /含方向或路线词/);
  tab('编辑').click();
  input.value = JSON.stringify({ name: '书店', food: { items: '茶' } });
  tab('预览').click(); assert.match(h.root.textContent, /地点字段 food/);
  tab('编辑').click();
  input.value = JSON.stringify({ place: { name: '书店', desc: '木桌与书架。', areas: ['阅读区'] } });
  tab('预览').click();
  assert.match(h.root.textContent, /未发现超长或方向词/);
  assert.doesNotMatch(h.root.textContent, /超过 400 字上限/);
  assert.equal(h.calls.some(({ method }) => method === 'create'), false);
  h.click('填入新建表单'); await h.settled();
  assert.equal(labeledControl(h.root.querySelector('form'), '地点名称').value, '书店');
});

test('胶囊与左栏、分类、关键词取交集，计数与清空筛选同步', async (t) => {
  const fixtures = [
    { id: 'one', name: '茶屋甲', kind: 'food', userPlace: true, playable: true, food: { items: ['茶'] }, souvenirs: ['杯垫'], hours: { open: '00:00', close: '00:00' } },
    { id: 'two', name: '茶屋乙', kind: 'food', userPlace: false, playable: true, food: { items: ['茶'] } },
    { id: 'three', name: '花园', kind: 'park', userPlace: true, playable: true, souvenirs: ['书签'] },
  ];
  const h = await mountLibrary(t, null, { invoke: async (method, payload, rpc) => method === 'list' ? { ok: true, revision: 0, places: fixtures } : rpc(method, payload) });
  const chips = () => h.root.querySelectorAll('button').filter((node) => node.className === 'fpl-chip-toggle');
  const count = () => h.root.querySelectorAll('p').find((node) => node.className === 'fpl-pane-count').textContent;
  const toggle = (label) => chips().find((node) => node.textContent === label).click();
  toggle('能吃喝'); assert.match(count(), /^2 处地点/);
  toggle('有纪念品'); assert.match(count(), /^1 处地点/);
  toggle('我的地点'); toggle('此刻营业中'); assert.match(count(), /^1 处地点/);
  assert.ok(chips().every((node) => node.getAttribute('aria-pressed') === 'true'));
  const search = h.root.querySelectorAll('input').find((node) => node.getAttribute('type') === 'search');
  search.value = '茶屋'; search.dispatchEvent(new Event('input'));
  const category = h.root.querySelectorAll('select').find((node) => node.getAttribute('aria-label') === '按分类筛选');
  category.value = 'food'; category.dispatchEvent(new Event('change'));
  h.click('可玩场所');
  assert.match(count(), /^1 处地点/);
  assert.equal(h.root.querySelectorAll('input').find((node) => node.getAttribute('type') === 'search').value, '茶屋');
  const nextCategory = h.root.querySelectorAll('select').find((node) => node.getAttribute('aria-label') === '按分类筛选');
  assert.equal(nextCategory.value, 'food');
  nextCategory.value = 'park'; nextCategory.dispatchEvent(new Event('change'));
  assert.match(count(), /^0 处地点/);
  assert.match(h.root.textContent, /没有符合条件的地点/);
  h.click('清除筛选');
  assert.match(count(), /^3 处地点/);
  assert.ok(chips().every((node) => node.getAttribute('aria-pressed') === 'false'));
});

test('新建与编辑实时字数支持 Unicode，行内提示可恢复且不阻止提交', async (t) => {
  const h = await mountLibrary(t);
  h.click('添加地点');
  const form = h.root.querySelector('form');
  for (const [label, key] of [['地点名称', 'name'], ['一句话介绍', 'desc'], ['地点画风', 'style']]) {
    const control = labeledControl(form, label);
    assert.equal(control.getAttribute('maxlength'), null);
    control.value = '🌸'.repeat(PLACE_LIMITS[key] + 1); control.dispatchEvent(new Event('input'));
    assert.match(form.textContent, new RegExp(`${PLACE_LIMITS[key] + 1} / ${PLACE_LIMITS[key]}`));
    assert.equal(control.getAttribute('aria-invalid'), 'true');
    control.value = '向北'; control.dispatchEvent(new Event('input'));
    assert.equal(control.getAttribute('aria-invalid'), 'true');
    assert.match(form.textContent, /含方向或路线词/);
    control.value = '花香'; control.dispatchEvent(new Event('input'));
    assert.equal(control.getAttribute('aria-invalid'), 'false');
  }
  const name = labeledControl(form, '地点名称');
  name.value = '字'.repeat(41); name.dispatchEvent(new Event('input'));
  await h.submit();
  assert.equal(h.calls.filter(({ method }) => method === 'create').length, 1);
  assert.equal(h.root.querySelector('form'), form);
  name.value = '小花屋'; name.dispatchEvent(new Event('input'));
  await h.submit(); h.click('编辑地点');
  const editName = labeledControl(h.root.querySelector('form'), '名字');
  editName.value = '花'.repeat(41); editName.dispatchEvent(new Event('input'));
  assert.equal(editName.getAttribute('aria-invalid'), 'true');
  assert.match(h.root.querySelector('form').textContent, /41 \/ 40/);
});

test('地点册从 PNG 地点卡导入并创建地点', async (t) => {
  const h = await mountLibrary(t);
  const payload = { format: 'little-world', version: 1, state: { version: 1, places: [{ id: 'shared-id', name: 'PNG 河畔', desc: '卡片说明', categories: ['河边'] }], homeId: null }, covers: {} };
  const png = encodePngTextChunk(createCoverPng({ title: payload.state.places[0].name }), 'cortico-fun-place', bytesToBase64(new TextEncoder().encode(JSON.stringify(payload))));
  const fileInput = h.root.querySelectorAll('input').find((item) => item.getAttribute('aria-label')?.includes('导入地点 JSON'));
  assert.ok(fileInput, '地点册应提供 JSON/PNG 导入器');
  fileInput.files = [{ name: 'river.png', type: 'image/png', arrayBuffer: async () => png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength) }];
  fileInput.dispatchEvent(new Event('change'));
  await wait();
  await h.settled();
  assert.ok(h.calls.some(({ method, payload: args }) => method === 'create' && args.input.name === 'PNG 河畔'));
  assert.equal(JSON.parse(new TextDecoder().decode(base64ToBytes(decodePngTextChunk(png, 'cortico-fun-place')))).state.places[0].name, 'PNG 河畔');
});

const labeledControl = (root, label) => {
  const field = root.querySelectorAll('label').find((item) => item.textContent.startsWith(label));
  assert.ok(field, label);
  return field.querySelector('input, textarea, select');
};
const pasteDraft = (h, text) => {
  h.click('粘贴导入');
  const input = h.root.querySelector('textarea');
  assert.ok(input.ownerDocument.activeElement === input, '打开粘贴区时聚焦文本框');
  input.value = text;
  return input;
};

test('粘贴 JSON 直接导入兼容地点卡、单个地点及 place 包装，清除来源标识', async (t) => {
  const h = await mountLibrary(t);
  const originalHome = (await h.rpc('list')).homeId;
  const wrappers = [
    (place) => ({ format: 'little-world', version: 1, state: { places: [place, { name: '不应导入的第二处' }] } }),
    (place) => place,
    (place) => ({ place }),
  ];
  for (const [index, wrap] of wrappers.entries()) {
    const place = { id: 'source-id', name: `粘贴河畔 ${index}`, desc: '窗边有阳光。', areas: ['阅读区'],
      cover: 'source-cover', coverFocus: { x: 10, y: 20 }, isHome: true, kindLabel: '旧分类',
      storyBound: true, userPlace: true, effectiveStyle: '旧画风' };
    pasteDraft(h, `\uFEFF${JSON.stringify(wrap(place))}`);
    h.click('直接导入'); await h.settled();
    const request = h.calls.filter(({ method }) => method === 'create').at(-1).payload;
    assert.deepEqual(request.input, { name: place.name, desc: place.desc, areas: place.areas });
    assert.equal(request.revision, index);
    const snapshot = await h.rpc('list');
    assert.ok(snapshot.places.some((item) => item.name === place.name && item.id !== place.id));
    assert.equal(snapshot.homeId, originalHome);
    assert.match(h.root.textContent, new RegExp(`已导入地点「${place.name}」`));
    assert.ok(h.root.querySelectorAll('button').some((item) => item.textContent === place.name));
  }
  assert.equal(h.calls.filter(({ method }) => method === 'create').length, 3);
  assert.ok(!(await h.rpc('list')).places.some((item) => item.name === '不应导入的第二处'));
});

test('无效 JSON 或缺少名称时提示错误，保留文本且不创建地点', async (t) => {
  const h = await mountLibrary(t);
  const input = pasteDraft(h, '');
  for (const text of ['{', '{}', 'null', '[]', '{"name":"   "}', '{"name":42}', '{"format":"little-world","state":{"places":[]}}']) {
    for (const action of ['直接导入', '填入新建表单']) {
      input.value = text;
      h.click(action); await h.settled();
      assert.match(h.root.textContent, /JSON 格式无效|缺少有效的地点名称/);
      assert.equal(h.root.querySelectorAll('div').find((item) => item.className === 'fpl-feedback').getAttribute('role'), 'alert');
      assert.equal(input.value, text);
      assert.equal(input.disabled, false);
    }
  }
  assert.equal(h.calls.filter(({ method }) => method === 'create').length, 0);
});

test('粘贴草稿填入新建表单，微调后保存并可顺便设为住所', async (t) => {
  const h = await mountLibrary(t);
  const target = (await h.rpc('list')).places[0].id;
  const draft = { name: '河畔书店', desc: '窗边有阳光。', aliases: ['小书店'], tags: ['安静'], kind: 'place',
    scene: '书房', hours: { open: '10:00', close: '20:00' }, crowd: 'quiet', recommendedOutfit: '外套',
    areas: ['阅读区', '露台'], souvenirs: ['书签'], photoSpots: ['窗边'], randomEvents: ['翻到旧信'],
    food: { verb: '喝', items: ['茶'] }, style: '水彩', relations: [{ placeId: target, note: '附近' }] };
  pasteDraft(h, JSON.stringify({ place: draft }));
  h.click('填入新建表单'); await h.settled();
  assert.equal(h.calls.filter(({ method }) => method === 'create').length, 0);
  const form = h.root.querySelector('form');
  for (const [label, value] of [
    ['地点名称', draft.name], ['一句话介绍', draft.desc], ['别名', '小书店'], ['标签', '安静'],
    ['分类', 'place'], ['场景名', '书房'], ['开门时间', '10:00'], ['关门时间', '20:00'],
    ['人多不多', 'quiet'], ['推荐穿搭', '外套'], ['能逛的', '阅读区\n露台'], ['纪念品', '书签'],
    ['拍照点', '窗边'], ['可能碰上的小事', '翻到旧信'], ['能吃能喝', '喝'],
    ['能吃能喝的品类', '茶'], ['地点画风', '水彩'], ['关联地点', target], ['关联说明', '附近'],
  ]) assert.equal(labeledControl(form, label).value, value, label);
  const home = labeledControl(form, '顺便设为住所');
  assert.equal(home.checked, false);
  home.checked = true;
  labeledControl(form, '地点名称').value = '改好的书店';
  await h.submit();
  assert.deepEqual(h.calls.find(({ method }) => method === 'create').payload.input, { ...draft, name: '改好的书店' });
  const snapshot = await h.rpc('list');
  const created = snapshot.places.find((item) => item.name === '改好的书店');
  assert.equal(snapshot.homeId, created.id);
  const writes = h.calls.filter(({ method }) => ['create', 'setHome'].includes(method));
  assert.deepEqual(writes.map(({ method }) => method), ['create', 'setHome']);
  assert.deepEqual(writes[1].payload, { id: created.id, revision: 1 });
  assert.match(h.root.textContent, /已添加地点并设为住所/);
  assert.equal(h.root.querySelector('form'), null);
  assert.ok(h.root.querySelectorAll('h3').some((item) => item.textContent === created.name));
});

test('普通新建默认不设住所，取消草稿后新建表单为空，编辑模式无住所复选框', async (t) => {
  const h = await mountLibrary(t);
  const originalHome = (await h.rpc('list')).homeId;
  pasteDraft(h, JSON.stringify({ name: '待取消草稿', desc: '不保存' }));
  h.click('填入新建表单'); await h.settled();
  h.click('取消编辑'); h.click('添加地点');
  const form = h.root.querySelector('form');
  assert.equal(labeledControl(form, '地点名称').value, '');
  assert.equal(labeledControl(form, '顺便设为住所').checked, false);
  labeledControl(form, '地点名称').value = '普通新地点';
  labeledControl(form, '一句话介绍').value = '一间小屋。';
  await h.submit();
  assert.equal(h.calls.some(({ method }) => method === 'setHome'), false);
  assert.equal((await h.rpc('list')).homeId, originalHome);
  assert.match(h.root.textContent, /已添加地点。/);
  h.click('编辑地点');
  assert.equal(h.root.querySelectorAll('input').some((item) => item.getAttribute('type') === 'checkbox'), false);
});

test('新建成功但设住所失败时进入详情并明确提示，避免重复创建', async (t) => {
  const h = await mountLibrary(t, null, { invoke: (method, payload, rpc) => method === 'setHome'
    ? { ok: false, error: '住所暂时无法保存' } : rpc(method, payload) });
  h.click('添加地点');
  const form = h.root.querySelector('form');
  labeledControl(form, '地点名称').value = '已建好的小屋';
  labeledControl(form, '一句话介绍').value = '一间小屋。';
  labeledControl(form, '顺便设为住所').checked = true;
  await h.submit();
  assert.match(h.root.textContent, /地点已添加，但设为住所失败：住所暂时无法保存/);
  assert.equal(h.root.querySelector('form'), null);
  assert.equal(h.calls.filter(({ method }) => method === 'create').length, 1);
  assert.ok((await h.rpc('list')).places.some((item) => item.name === '已建好的小屋'));
});

test('详情导出 UTF-8 格式化 JSON，单地点结构与 PNG 一致且可再次粘贴导入', async (t) => {
  const h = await mountLibrary(t, (rpc) => rpc('create', { input: { name: '河畔书店', desc: '窗边有阳光。', areas: ['阅读区'] }, revision: 0 }));
  const blobs = [];
  const downloads = [];
  const revoked = [];
  t.mock.method(URL, 'createObjectURL', (blob) => { blobs.push(blob); return `blob:download-${blobs.length}`; });
  t.mock.method(URL, 'revokeObjectURL', (href) => revoked.push(href));
  const document = h.root.ownerDocument;
  const createElement = document.createElement.bind(document);
  t.mock.method(document, 'createElement', (tag) => {
    const element = createElement(tag);
    if (tag === 'a') element.click = () => downloads.push({ href: element.href, filename: element.download });
    return element;
  });
  h.click('河畔书店'); await h.settled();
  h.click('导出 JSON');
  assert.equal(downloads[0].filename, '河畔书店.json');
  assert.equal(blobs[0].type, 'application/json;charset=utf-8');
  const text = await blobs[0].text();
  const bundle = JSON.parse(text);
  assert.equal(text, JSON.stringify(bundle, null, 2));
  assert.equal(bundle.format, 'little-world');
  assert.equal(bundle.version, 1);
  assert.equal(bundle.state.places.length, 1);
  assert.equal(bundle.state.places[0].name, '河畔书店');
  assert.equal(bundle.state.places[0].desc, '窗边有阳光。');
  h.click('导出地点卡 (PNG)');
  const png = new Uint8Array(await blobs[1].arrayBuffer());
  assert.deepEqual(JSON.parse(new TextDecoder().decode(base64ToBytes(decodePngTextChunk(png, 'cortico-fun-place')))), bundle);
  assert.deepEqual(revoked, downloads.map(({ href }) => href));
  const restored = await mountLibrary(t);
  pasteDraft(restored, text); restored.click('直接导入'); await restored.settled();
  const copies = (await restored.rpc('list')).places.filter((place) => place.name === '河畔书店');
  assert.equal(copies.length, 1);
  assert.deepEqual(copies[0].areas, ['阅读区']);
  assert.equal(Object.hasOwn(restored.calls.find(({ method }) => method === 'create').payload.input, 'id'), false);
  assert.match(restored.root.textContent, /已导入地点「河畔书店」/);
});

/* ------------------------------ 本地插画 ------------------------------ */

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5V8AAAAASUVORK5CYII=', 'base64');
function memoStore() {
  const map = new Map();
  return { map, get: (key, fallback) => map.has(key) ? map.get(key) : fallback, set: (key, value) => { if (value === null) map.delete(key); else map.set(key, value); } };
}
function browserFileStubs(t) {
  const previous = { FileReader: globalThis.FileReader, Image: globalThis.Image };
  globalThis.FileReader = class {
    readAsDataURL(file) { this.result = file.dataUrl; queueMicrotask(() => this.onload?.()); }
  };
  globalThis.Image = class {
    set src(_value) { queueMicrotask(() => { this.naturalWidth = 100; this.naturalHeight = 100; this.onload?.(); }); }
  };
  t.after(() => { globalThis.FileReader = previous.FileReader; globalThis.Image = previous.Image; });
}
const artworkFile = (type = 'image/png', bytes = PNG) => ({
  type, size: bytes.length, dataUrl: `data:${type};base64,${bytes.toString('base64')}`,
  arrayBuffer: async () => bytes,
});
const wait = async () => { for (let i = 0; i < 20; i++) { await flush(); await new Promise((resolve) => setTimeout(resolve, 1)); } };

test('本地插画在地点册：导航进入、导入后刷新仍在、恢复示意', async (t) => {
  browserFileStubs(t);
  const memo = memoStore();
  const h = await mountLibrary(t, null, { memo });
  assert.ok(h.root.textContent.includes('本地插画'));
  h.click('本地插画'); await h.settled();
  assert.match(h.root.textContent, /只存在这台浏览器里，不上传/);
  assert.match(h.root.textContent, /鱼的家/);
  assert.match(h.root.textContent, /傍晚溪边/);
  assert.doesNotMatch(h.root.textContent, /蓝绳与便笺/, 'creek-letter-ending 不显示');

  const input = h.root.querySelectorAll('input').find((item) => item.getAttribute('aria-label')?.includes('鱼的家'));
  assert.ok(input);
  input.files = [artworkFile()];
  input.dispatchEvent(new Event('change'));
  await wait();
  assert.equal(memo.map.get('story-artwork-v1:home-day'), artworkFile().dataUrl);
  assert.match(h.root.textContent, /插画已应用/);
  assert.equal(h.root.querySelectorAll('img').length, 1);

  h.mounted.dispose();
  const reopened = await mountLibrary(t, null, { memo });
  reopened.click('本地插画'); await reopened.settled();
  assert.equal(reopened.root.querySelectorAll('img').length, 1, '刷新（重挂载）后插画仍在');
  const image = reopened.root.querySelectorAll('img')[0];
  image.dispatchEvent(new Event('error'));
  await wait();
  assert.equal(reopened.root.querySelectorAll('img').length, 0, '坏图回落到示意场景');
  assert.match(reopened.root.textContent, /没能显示/);
  reopened.click('恢复示意'); await wait();
  assert.equal(memo.map.has('story-artwork-v1:home-day'), false);
  assert.match(reopened.root.textContent, /已恢复示意/);
});

test('本地插画拒绝不支持的格式，不写浏览器存储', async (t) => {
  browserFileStubs(t);
  const memo = memoStore();
  const h = await mountLibrary(t, null, { memo });
  h.click('本地插画'); await h.settled();
  const input = h.root.querySelectorAll('input').find((item) => item.getAttribute('aria-label')?.includes('鱼的家'));
  input.files = [{ type: 'image/svg+xml', size: 10, arrayBuffer: async () => Buffer.from('<svg/>') }];
  input.dispatchEvent(new Event('change'));
  await wait();
  assert.match(h.root.textContent, /PNG、JPEG 或 WebP/);
  assert.equal(memo.map.size, 0);
  assert.equal(h.root.querySelectorAll('img').length, 0);
});

test('migration requires decisions, never maps a missing or duplicate target, and preserves explicit policy', () => {
  const choices = new Map([['home', { action: 'bind', targetId: 'new-home' }]]);
  assert.throws(() => selectedMappings(oldPlaces, choices), /河畔/);
  choices.set('river', { action: 'bind' });
  assert.throws(() => selectedMappings(oldPlaces, choices), /接收地点/);
  choices.set('river', { action: 'bind', targetId: 'new-home' });
  assert.throws(() => selectedMappings(oldPlaces, choices), /只能接收一条/);
  choices.set('river', { action: 'bind', targetId: 'new-river', policy: 'overwrite' });
  assert.deepEqual(selectedMappings(oldPlaces, choices), [
    { sourceId: 'home', action: 'bind', targetId: 'new-home', policy: 'keep' },
    { sourceId: 'river', action: 'bind', targetId: 'new-river', policy: 'overwrite' },
  ]);
  choices.set('home', { action: 'new', targetId: 'never-bind', policy: 'overwrite' });
  choices.set('river', { action: 'skip', targetId: 'never-bind' });
  assert.deepEqual(selectedMappings(oldPlaces, choices), [{ sourceId: 'home', action: 'new' }, { sourceId: 'river', action: 'skip' }]);
});

test('text identifies a place style, old default, local default, or no style', () => {
  assert.equal(styleDescription({ style: '水彩', styleSource: 'place' }), '地点画风');
  assert.equal(styleDescription({ effectiveStyle: '旧画风', styleSource: 'source-default' }), '补录的旧世界默认画风');
  assert.equal(styleDescription({ effectiveStyle: '当前兜底', styleSource: 'local-default' }), '从0开始的肥鱼大冒险默认画风');
  assert.equal(styleDescription({}), '未设置');
});

test('cover display and upload use bounded local raster data rather than external or SVG URLs', async () => {
  assert.equal(hasSafeImage('data:image/png;base64,AA=='), true);
  assert.equal(hasSafeImage('data:image/webp;base64,AA=='), true);
  for (const invalid of ['https://host/image.png', 'file:///image.png', 'data:image/svg+xml;base64,AA==', 'data:image/png;base64,','data:image/png;base64,AA==\n']) {
    assert.equal(hasSafeImage(invalid), false);
  }
  assert.throws(() => pictureData({ name: 'cover.png', size: 2 }, 1), /MiB/);
  assert.throws(() => pictureData({ name: 'cover.svg', size: 1, type: 'image/svg+xml' }, 1), /PNG/);
  class FileReaderStub {
    readAsDataURL(file) { this.result = file.contents; this.onload(); }
  }
  assert.equal(await pictureData({ name: 'cover.png', size: 1, contents: 'data:application/octet-stream;base64,AA==' }, 1024, FileReaderStub), 'data:image/png;base64,AA==');
});

test('被动刷新在新建/编辑/粘贴草稿期间跳过不丢稿，浏览态刷新保留搜索与胶囊筛选', async (t) => {
  const h = await mountLibrary(t);
  const chip = (label) => h.root.querySelectorAll('button').find((node) => node.className === 'fpl-chip-toggle' && node.textContent === label);
  const searchBox = () => h.root.querySelectorAll('input').find((node) => node.getAttribute('type') === 'search');

  // 浏览态：设置搜索词和胶囊筛选后，外部新增地点，被动刷新应拉到新地点并保留筛选
  chip('我的地点').click();
  searchBox().value = '小院';
  searchBox().dispatchEvent(new Event('input'));
  assert.match(h.root.textContent, /0 处地点/);
  assert.equal((await h.rpc('create', { input: { name: '外部新增小院', desc: '安静的院子。', areas: ['院中'] }, revision: 0 })).ok, true);
  await h.mounted.refresh({ passive: true });
  await h.settled();
  assert.equal(searchBox().value, '小院');
  assert.equal(chip('我的地点').getAttribute('aria-pressed'), 'true');
  assert.match(h.root.textContent, /外部新增小院/);

  // 粘贴面板打开或存在未清空粘贴草稿时，被动刷新跳过并保留文本
  const pasteInput = pasteDraft(h, '{"name":"未提交粘贴草稿"}');
  pasteInput.dispatchEvent(new Event('input'));
  const listCallsBeforePaste = h.calls.filter(({ method }) => method === 'list').length;
  await h.mounted.refresh({ passive: true });
  assert.equal(h.calls.filter(({ method }) => method === 'list').length, listCallsBeforePaste);
  assert.equal(h.root.querySelector('textarea'), pasteInput);
  assert.equal(pasteInput.value, '{"name":"未提交粘贴草稿"}');
  // 折叠粘贴区但草稿未清空时，被动刷新仍跳过
  h.click('粘贴导入');
  await h.mounted.refresh({ passive: true });
  assert.equal(h.calls.filter(({ method }) => method === 'list').length, listCallsBeforePaste);
  // 显式取消粘贴后清空草稿并恢复被动刷新
  h.click('粘贴导入');
  assert.equal(h.root.querySelector('textarea').value, '{"name":"未提交粘贴草稿"}');
  h.click('取消粘贴');

  // 新建表单草稿期间，被动刷新跳过不重建表单
  h.click('添加地点');
  const createForm = h.root.querySelector('form');
  const createName = labeledControl(createForm, '地点名称');
  createName.value = '新建未保存草稿';
  createName.dispatchEvent(new Event('input'));
  const listCallsBeforeCreate = h.calls.filter(({ method }) => method === 'list').length;
  await h.mounted.refresh({ passive: true });
  assert.equal(h.calls.filter(({ method }) => method === 'list').length, listCallsBeforeCreate);
  assert.equal(h.root.querySelector('form'), createForm);
  assert.equal(createName.value, '新建未保存草稿');
  h.click('取消编辑');

  // 编辑表单草稿期间，被动刷新跳过不重建表单
  h.click('外部新增小院');
  await h.settled();
  h.click('编辑地点');
  const editForm = h.root.querySelector('form');
  const editName = labeledControl(editForm, '名字');
  editName.value = '编辑未保存草稿';
  editName.dispatchEvent(new Event('input'));
  const listCallsBeforeEdit = h.calls.filter(({ method }) => method === 'list').length;
  await h.mounted.refresh({ passive: true });
  assert.equal(h.calls.filter(({ method }) => method === 'list').length, listCallsBeforeEdit);
  assert.equal(h.root.querySelector('form'), editForm);
  assert.equal(editName.value, '编辑未保存草稿');
});
