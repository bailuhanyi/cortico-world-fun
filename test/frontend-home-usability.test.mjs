import assert from 'node:assert/strict';
import test from 'node:test';
import { createShimDom } from './dom-shim.mjs';
import { HOME_STYLES } from '../webui/home/styles.js';
import { COZY_LAYOUT, COZY_NARROW_LAYOUT } from '../webui/home/layout.js';
import { mountHome } from '../webui/home/webui.js';
import { COZY_BACKGROUND_NARROW, COZY_BACKGROUND_WIDE } from '../webui/home/room-art.js';

// 仅扩展此测试自己的 DOM 桩；模拟浏览器的树操作和手动 load/error，不伪造布局结果。
const { ShimNode, createDocument } = createShimDom({ textValueFallback: true });
Object.defineProperties(ShimNode.prototype, {
  firstChild: { get() { return this.childNodes[0] ?? null; } },
  isConnected: { get() { return Boolean(this.ownerDocument.root?.contains(this)); } },
});
ShimNode.prototype.insertBefore = function insertBefore(node, reference) {
  if (reference === null || reference === undefined) return this.appendChild(node);
  assert.ok(this.childNodes.includes(reference), 'insertBefore 的参考节点必须仍在父节点中');
  node.remove();
  this.childNodes.splice(this.childNodes.indexOf(reference), 0, node);
  node.parentNode = this;
  return node;
};
ShimNode.prototype.querySelectorAll = function querySelectorAll(selector) {
  const choices = selector.split(',').map((value) => value.trim());
  return [...this.walk()].filter((node) => node !== this && choices.some((choice) => (
    choice.startsWith('.') ? node.className.split(/\s+/).includes(choice.slice(1))
      : node.tagName === choice.toUpperCase()
  )));
};

const flush = () => new Promise((resolve) => setImmediate(resolve));
const DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';
const ACTIVITIES = [
  ['idle', '发呆'], ['reading', '读书'], ['watching', '刷视频'], ['cards', '打牌'], ['gaming', '打游戏'],
  ['chatting', '聊天'], ['cooking', '做饭'], ['painting', '画画'], ['looking_outside', '看窗外'], ['sleeping', '睡觉'],
].map(([id, label]) => ({ id, label, hint: `${label}的样子` }));
const baseState = () => ({
  ok: true, revision: 2, damaged: false, warning: '', phase: 'day',
  room: { activity: 'reading', label: '读书', note: '保留上次的房间备注', plan: '慢慢读一本书', elapsedMinutes: 12 },
  activities: ACTIVITIES, art: { characters: {}, builtin: [], hotspots: [] }, placements: {},
  trip: { mode: 'home' }, place: { name: '家' }, pendingLine: '11 月 22 日 · 在家读书',
  resume: { id: 'trip-1', placeName: '海洋馆', visited: 1, total: 3 },
});

async function panel(t, options = {}) {
  const { defaultView = {}, ...overrides } = options;
  const document = createDocument();
  const root = document.createElement('div');
  document.root = root;
  const copied = [];
  let fileReads = 0;
  document.defaultView = {
    navigator: { clipboard: { async writeText(text) { copied.push(text); } } },
    FileReader: class FileReader { constructor() { fileReads += 1; throw new Error('此测试不应读取文件'); } },
    ...defaultView,
  };
  const handlers = {
    state: async () => baseState(),
    art: async () => ({ ok: true, image: { dataUrl: DATA_URL } }),
    snapshotList: async () => ({ ok: true, items: [{ id: 23, at: 1_700_000_000_000, label: '读书' }] }),
    exportRoom: async () => ({ ok: true, room: { note: '备份还在' } }),
    write: async () => ({ ok: true }),
    ...overrides,
  };
  const calls = [];
  let pickCount = 0;
  let tick;
  let pending = 0;
  const mounted = mountHome({
    root,
    interval(callback) { tick = callback; return () => {}; },
    async pickPath() { pickCount += 1; return 'should-not-open.png'; },
    async invoke(method, args) {
      calls.push({ method, args });
      pending += 1;
      try {
        const handler = handlers[method] ?? handlers.write;
        return await handler(args?.[0], method);
      } finally { pending -= 1; }
    },
  });
  t.after(() => mounted.dispose());
  const settle = async () => {
    for (let i = 0; i < 40; i += 1) {
      await flush();
      if (pending === 0) { await flush(); return; }
    }
    assert.fail('家面板异步请求没有结束');
  };
  const nodes = (className) => root.querySelectorAll(`.${className}`);
  const button = (label) => {
    const found = root.querySelectorAll('button').find((node) => node.textContent === label);
    assert.ok(found, `找不到按钮：${label}`);
    return found;
  };
  await mounted.ready;
  await settle();
  return { root, mounted, handlers, calls, copied, settle, nodes, button, tick: () => tick(),
    pickCount: () => pickCount, fileReads: () => fileReads };
}

function resizeObserverControl() {
  let callback;
  let observed;
  let disconnected = false;
  return {
    ResizeObserver: class ResizeObserver {
      constructor(handler) { callback = handler; }
      observe(target) { observed = target; }
      disconnect() { disconnected = true; }
    },
    resize(width) { callback([{ target: observed, contentRect: { width } }]); },
    observed: () => observed,
    disconnected: () => disconnected,
  };
}

for (const [name, state, message] of [
  ['异常', async () => { throw new Error('暂时断开'); }, '暂时断开'],
  ['失败响应', async () => ({ ok: false, error: '宿主暂时忙' }), '宿主暂时忙'],
  ['不完整响应', async () => ({ ok: true }), '房间状态返回不完整'],
]) {
  test(`家首次加载${name}保留标题、alert 错误卡与可用重试`, async (t) => {
    const h = await panel(t, { state });
    assert.equal(h.root.querySelector('h2').textContent, '鱼的家');
    const card = h.nodes('fhm-error-card')[0];
    assert.equal(card.getAttribute('role'), 'alert');
    assert.ok(card.textContent.includes(message));
    assert.equal(h.nodes('fhm-stage').length, 0);
    h.handlers.state = async () => baseState();
    h.button('重试').click();
    await h.settle();
    assert.equal(h.nodes('fhm-error-card').length, 0);
    assert.equal(h.nodes('fhm-stage').length, 1);
    assert.equal(h.calls.filter(({ method }) => !['state', 'art', 'snapshotList'].includes(method)).length, 0);
  });
}

test('家刷新失败保留房间与快照列表，只显示 status 轻提示；成功后提示清除', async (t) => {
  const h = await panel(t);
  decorate(h, '快照与备份');
  h.handlers.state = async () => ({ ok: false, error: '刷新读取失败' });
  await h.mounted.refresh();
  assert.equal(h.nodes('fhm-stage').length, 1);
  assert.equal(h.nodes('fhm-note')[0].textContent, '保留上次的房间备注');
  assert.equal(h.nodes('fhm-snap-row').length, 1);
  assert.equal(h.nodes('fhm-refresh-hint')[0].getAttribute('role'), 'status');
  assert.match(h.nodes('fhm-refresh-hint')[0].textContent, /仍显示上次/);
  assert.equal(h.nodes('fhm-error-card').length, 0);
  h.handlers.state = async () => baseState();
  await h.mounted.refresh();
  assert.equal(h.nodes('fhm-refresh-hint').length, 0);
});

test('家写接口仅返回 ok 也算成功，保留完整 room 与成功提示', async (t) => {
  const h = await panel(t);
  decorate(h, '快照与备份');
  h.button('存快照').click();
  await h.settle();
  assert.ok(h.calls.some(({ method }) => method === 'snapshotSave'));
  assert.match(h.nodes('fhm-feedback')[0].textContent, /快照存好了/);
  assert.equal(h.nodes('fhm-note')[0].textContent, '保留上次的房间备注');
  assert.doesNotMatch(h.root.textContent, /房间状态返回不完整/);
});

function withArt(prefix) {
  const state = baseState();
  state.art = { ...state.art, background: `${prefix}-bg`, foreground: `${prefix}-front`, painting: `${prefix}-painting`,
    characters: { reading: `${prefix}-character` } };
  return state;
}

for (const [name, art] of [
  ['null', async () => ({ ok: true, image: null })],
  ['抛错', async () => { throw new Error('素材读取失败'); }],
]) {
  test(`家素材读取${name}移除所有 img，保留 CSS 房间、剪影和异步可见说明`, async (t) => {
    const h = await panel(t, { state: async () => withArt(`missing-${name}`), art });
    assert.equal(h.root.querySelectorAll('img').length, 0);
    assert.equal(h.nodes('fhm-room').length, 1);
    assert.equal(h.nodes('fhm-char-fallback').length, 1);
    assert.equal(h.nodes('fhm-char-shadow').length, 0);
    const note = h.nodes('fhm-art-fallback-note')[0];
    assert.equal(note.hidden, false);
    assert.equal(note.getAttribute('role'), 'status');
    assert.equal(note.parentNode.className, 'fhm-stage-wrap', '降级说明独立于房间舞台，不遮挡房间备注');
    for (const text of ['背景图', '角色插画', '前景图片', '画架图片']) assert.ok(note.textContent.includes(text));
  });
}

test('家图片 src 已取得但还没 load 不画接触阴影；load 后才画，error 后移除并降级', async (t) => {
  const h = await panel(t, { state: async () => withArt('decode-error') });
  const images = h.root.querySelectorAll('img');
  assert.equal(images.length, 4);
  const character = images.find((node) => node.className === 'fhm-char');
  assert.ok(character.getAttribute('src'));
  assert.equal(h.nodes('fhm-char-shadow').length, 0);
  character.dispatchEvent(new Event('load'));
  assert.equal(h.nodes('fhm-char-shadow').length, 1);
  for (const image of images) image.dispatchEvent(new Event('error'));
  assert.equal(h.root.querySelectorAll('img').length, 0);
  assert.equal(h.nodes('fhm-room').length, 1);
  assert.equal(h.nodes('fhm-char-fallback').length, 1);
  assert.equal(h.nodes('fhm-char-shadow').length, 0);
  assert.equal(h.nodes('fhm-art-fallback-note')[0].hidden, false);
});

test('家图片 error 后迟到的 load 不会留下孤立阴影；无角色素材也显示剪影', async (t) => {
  const h = await panel(t, { state: async () => withArt('error-before-load') });
  const character = h.nodes('fhm-char')[0];
  character.dispatchEvent(new Event('error'));
  character.dispatchEvent(new Event('load'));
  assert.equal(h.nodes('fhm-char-shadow').length, 0);
  assert.equal(h.nodes('fhm-char-fallback').length, 1);
  const empty = await panel(t);
  assert.equal(empty.nodes('fhm-char-fallback').length, 1);
  assert.equal(empty.nodes('fhm-char-shadow').length, 0);
});

const READ_METHODS = new Set(['state', 'art', 'snapshotList', 'exportRoom']);

function decorate(h, tab = '摆件与心愿') {
  if (h.nodes('fhm-tools')[0].hidden) h.button('装修房间').click();
  h.button(tab).click();
}

test('外出空镜随轮询切换，迟到的角色事件不重现立绘；回家和草稿恢复角色', async (context) => {
  let state = withArt('trip-transition');
  const harness = await panel(context, { state: async () => structuredClone(state) });
  const previousCharacter = harness.nodes('fhm-char')[0];
  previousCharacter.dispatchEvent(new Event('load'));
  assert.equal(harness.nodes('fhm-char-shadow').length, 1);
  for (const mode of ['out', 'home', 'out', 'draft']) {
    state.trip = { mode, placeName: '海洋馆' };
    await harness.tick();
    await harness.settle();
    if (mode === 'out') {
      previousCharacter.dispatchEvent(new Event('load'));
      previousCharacter.dispatchEvent(new Event('error'));
      for (const className of ['fhm-char', 'fhm-char-shadow', 'fhm-char-fallback']) {
        assert.equal(harness.nodes(className).length, 0, `${className} 外出时不渲染`);
      }
      assert.equal(harness.nodes('fhm-place')[0].getAttribute('data-out'), '1');
      assert.equal(harness.nodes('fhm-place')[0].textContent, '去海洋馆逛着了');
      const doorplate = harness.nodes('fhm-away-note').find((node) => node.getAttribute('role') === 'status');
      assert.ok(harness.nodes('fhm-stage')[0].contains(doorplate));
      assert.equal(doorplate.textContent, '外出中 · 去海洋馆逛着了');
      assert.match(harness.nodes('fhm-away-note')[1].textContent, /屋里这会儿空着.*自己去逛/);
      assert.doesNotMatch(harness.nodes('fhm-stage')[0].getAttribute('aria-label'), /正在读书/);
    } else {
      assert.equal(harness.nodes('fhm-char').length, 1);
      harness.nodes('fhm-char')[0].dispatchEvent(new Event('load'));
      assert.equal(harness.nodes('fhm-char-shadow').length, 1);
      assert.equal(harness.nodes('fhm-away-note').length, 0);
    }
    assert.equal(harness.nodes('fhm-light').length, 1);
    assert.equal(harness.nodes('fhm-bg').length, 1);
  }
  state.art = { characters: {}, builtin: [], hotspots: [] };
  state.trip = { mode: 'out', placeName: '图书馆' };
  await harness.tick();
  assert.equal(harness.nodes('fhm-char-fallback').length, 0);
  assert.equal(harness.calls.filter(({ method }) => !READ_METHODS.has(method)).length, 0);
});

test('日常界面不出现装修表单，换装页的姿势上传与位置微调独立折叠并保留状态', async (context) => {
  const harness = await panel(context);
  for (const className of ['fhm-plan', 'fhm-snaps', 'fhm-pending']) {
    assert.equal(harness.nodes(className).length, 0);
  }
  assert.equal(harness.nodes('fhm-dress').length, 0);
  assert.equal(harness.root.querySelectorAll('input').length, 0);
  assert.doesNotMatch(harness.root.textContent, /恢复默认|导入备份|digest|复制字节/);
  decorate(harness, '换装与位置');
  const dress = harness.nodes('fhm-dress')[0];
  assert.ok(dress);
  assert.equal(harness.nodes('fhm-backup').length, 0);
  for (const className of ['fhm-poses', 'fhm-placements']) {
    const fold = harness.nodes(className)[0];
    assert.equal(fold.tagName, 'DETAILS');
    assert.equal(fold.open, false);
  }
  assert.equal(harness.nodes('fhm-poses')[0].querySelectorAll('input').length, 10);
  assert.equal(harness.nodes('fhm-placements')[0].querySelectorAll('input').length, 30);
  harness.nodes('fhm-placements')[0].open = true;
  harness.button('添加热点').click();
  assert.equal(harness.nodes('fhm-placements')[0].open, true);
  assert.equal(harness.nodes('fhm-poses')[0].open, false);
  harness.button('快照与备份').click();
  harness.button('换装与位置').click();
  assert.equal(harness.nodes('fhm-placements')[0].open, true);
  assert.equal(harness.nodes('fhm-poses')[0].open, false);
  assert.equal(harness.nodes('fhm-pose-pop')[0].querySelectorAll('button').length, 10);
});

test('装修页签切换保留备注、计划、心愿和热点草稿；拖动入口进入舞台再结束', async (t) => {
  const h = await panel(t);
  decorate(h);
  const input = (label) => h.root.querySelectorAll('textarea').find((node) => node.getAttribute('aria-label') === label);
  for (const [label, value] of [['房间备注', '新的便签'], ['今天想做什么', '想画画'], ['当前小心愿', '去公园']]) {
    input(label).value = value;
    input(label).dispatchEvent(new Event('input'));
  }
  h.button('换装与位置').click();
  h.button('添加热点').click();
  const hotspot = h.root.querySelectorAll('input').find((node) => node.getAttribute('aria-label') === '热点名称');
  hotspot.value = '沙发边';
  hotspot.dispatchEvent(new Event('input'));
  h.button('快照与备份').click();
  h.button('摆件与心愿').click();
  for (const [label, value] of [['房间备注', '新的便签'], ['今天想做什么', '想画画'], ['当前小心愿', '去公园']]) assert.equal(input(label).value, value);
  h.button('换装与位置').click();
  assert.equal(h.root.querySelectorAll('input').find((node) => node.getAttribute('aria-label') === '热点名称').value, '沙发边');
  h.button('拖动微调模式').click();
  assert.equal(h.nodes('fhm-tools')[0].hidden, true);
  assert.equal(h.nodes('fhm-stage')[0].getAttribute('data-editing'), '1');
  h.button('装修房间').click();
  assert.equal(h.button('换装与位置').getAttribute('aria-selected'), 'true');
  assert.equal(h.button('结束拖动微调').getAttribute('aria-pressed'), 'true');
  h.button('结束拖动微调').click();
  assert.equal(h.nodes('fhm-stage')[0].getAttribute('data-editing'), '0');
  assert.equal(h.calls.filter(({ method }) => !READ_METHODS.has(method)).length, 0);
});

const backupReader = class {
  readAsText(file) { this.result = file.text; this.onload(); }
};

async function selectBackup(harness, text = '{"room":{},"snapshots":[]}') {
  const input = harness.root.querySelectorAll('input').find((node) => node.getAttribute('aria-label') === '导入房间备份');
  assert.ok(input);
  assert.equal(input.disabled, false);
  input.files = [{ text }];
  input.value = 'backup.json';
  input.dispatchEvent(new Event('change'));
  await harness.settle();
  assert.equal(input.value, '');
}

for (const [name, mutate] of [
  ['revision', (state) => { state.revision = 1; }],
  ['备注', (state) => { state.room.note = '旧备注'; }],
  ['背景', (state) => { state.art.background = 'custom-background'; }],
  ['前景', (state) => { state.art.foreground = 'custom-foreground'; }],
  ['画架', (state) => { state.art.painting = 'custom-painting'; }],
  ['立绘', (state) => { state.art.characters = { idle: 'custom-character' }; }],
  ['热点', (state) => { state.art.hotspots = [{ id: 'desk', x: 0.5, y: 0.5 }]; }],
]) {
  test(`房间只有${name}也需确认，取消不导入，确认后传 replace 并刷新快照`, async (context) => {
    const state = baseState();
    state.revision = 0;
    state.room.note = '';
    state.room.plan = '';
    mutate(state);
    let approved = false;
    const prompts = [];
    let imported = false;
    const harness = await panel(context, {
      state: async () => state,
      defaultView: { FileReader: backupReader, confirm(message) { prompts.push(message); return approved; } },
      snapshotList: async () => ({ ok: true, items: imported ? [{ id: 'imported', label: '导入的快照' }] : [] }),
      importRoom: async () => { imported = true; return { ...state, room: { ...state.room, note: '备份备注' } }; },
    });
    decorate(harness, '快照与备份');
    await selectBackup(harness);
    assert.equal(harness.calls.some(({ method }) => method === 'importRoom'), false);
    approved = true;
    await selectBackup(harness);
    assert.equal(prompts.length, 2);
    assert.match(prompts[0], /覆盖当前房间布局、备注与画架引用.*快照.*确定继续/);
    const calls = harness.calls.filter(({ method }) => method === 'importRoom');
    assert.deepEqual(calls.map(({ args }) => args[0]), [{ data: { room: {}, snapshots: [] }, replace: true }]);
    assert.match(harness.nodes('fhm-snaps')[0].textContent, /导入的快照/);
    harness.button('摆件与心愿').click();
    assert.equal(harness.root.querySelectorAll('textarea').find((node) => node.getAttribute('aria-label') === '房间备注').value, '备份备注');
  });
}

for (const mode of ['home', 'out', 'draft']) {
  test(`${mode} 状态均允许备份导入，真正空房无需覆盖确认，坏 JSON 不写入`, async (context) => {
    const state = baseState();
    state.revision = 0;
    state.room.note = '';
    state.room.plan = '';
    state.trip = { mode, placeName: '海洋馆' };
    const harness = await panel(context, {
      state: async () => state,
      snapshotList: async () => ({ ok: true, items: [] }),
      defaultView: { FileReader: backupReader, confirm() { assert.fail('空房无需确认'); } },
    });
    decorate(harness, '快照与备份');
    await selectBackup(harness, 'invalid JSON');
    assert.equal(harness.calls.some(({ method }) => method === 'importRoom'), false);
    assert.match(harness.root.textContent, /不是一份备份 JSON/);
    await selectBackup(harness);
    assert.equal(harness.calls.filter(({ method }) => method === 'importRoom').length, 1);
  });
}

test('非空房缺少确认能力时说明原因，不默认覆盖', async (context) => {
  const harness = await panel(context, { defaultView: { FileReader: backupReader } });
  decorate(harness, '快照与备份');
  await selectBackup(harness);
  assert.equal(harness.calls.some(({ method }) => method === 'importRoom'), false);
  assert.match(harness.root.textContent, /无法确认覆盖/);
});

function assertReadOnly(h) {
  const allowed = new Set(['装修房间', '关闭装修', '导出备份', '记一笔', '自然时段光', '留盏暖灯', '收音机 · 关', '细雨', '水波']);
  const controls = h.root.querySelectorAll('input,button,textarea,select');
  let disabled = 0;
  for (const control of controls) {
    if (allowed.has(control.textContent) || control.className === 'fhm-spot' || control.getAttribute('role') === 'tab'
      || control.getAttribute('readonly') !== null) {
      assert.equal(control.disabled, false, `${control.textContent} 应保留读取/复制`);
    } else {
      assert.equal(control.disabled, true, `${control.getAttribute('aria-label') || control.textContent} 必须禁用`);
      assert.equal(control.getAttribute('aria-describedby'), 'fhm-readonly-note');
      assert.match(control.getAttribute('title'), /只读/);
      disabled += 1;
    }
  }
  assert.ok(disabled >= 12, '十个姿势、姿势入口及心愿便签等写入口都要进入只读');
  const note = h.nodes('fhm-readonly-note')[0].textContent;
  assert.match(note, /只读.*查看/);
  assert.match(note, /记一笔.*复制文本/);
  assert.match(note, /仅房间档案完好时可导出备份/);
}

test('家 damaged 初始状态统一禁用写控件，保留查看、导出入口、记一笔复制', async (t) => {
  const state = baseState();
  state.damaged = true;
  state.warning = '房间档案损坏';
  state.art.hotspots = [{ id: 'desk', label: '书桌', note: '一本旧书', x: 0.4, y: 0.5 }];
  const h = await panel(t, { state: async () => state });
  assertReadOnly(h);
  h.nodes('fhm-spot')[0].click();
  assert.equal(h.nodes('fhm-spot-bubble')[0].hidden, false);
  decorate(h, '换装与位置');
  assert.ok(h.nodes('fhm-dress').length, '初始损坏状态也能展开布置页查看');
  assertReadOnly(h);
  const inputs = h.root.querySelectorAll('input').filter((node) => node.getAttribute('type') === 'file');
  assert.equal(inputs.length, 13);
  assert.ok(inputs.every((node) => node.disabled), '展开后的全部文件选择器禁用');
  h.button('快照与备份').click();
  assertReadOnly(h);
  assert.equal(h.root.querySelectorAll('input')[0].disabled, true);
  h.button('导出备份').click();
  h.button('记一笔').click();
  h.nodes('fhm-pending')[0].querySelector('button').click();
  await h.settle();
  assert.ok(h.calls.some(({ method }) => method === 'exportRoom'));
  assert.deepEqual(h.copied, [state.pendingLine]);
  assert.equal(h.calls.filter(({ method }) => !READ_METHODS.has(method)).length, 0);
});

test('家布置页打开后变为 damaged：所有文件 picker/编辑字段禁用，直接事件也不弹选择器或发写请求', async (t) => {
  const state = baseState();
  state.art.hotspots = [{ id: 'desk', label: '书桌', note: '一本旧书', x: 0.4, y: 0.5 }];
  const h = await panel(t, { state: async () => structuredClone(state) });
  decorate(h, '换装与位置');
  assert.ok(h.nodes('fhm-dress').length);
  state.damaged = true;
  await h.mounted.refresh();
  assertReadOnly(h);
  const dress = h.nodes('fhm-dress')[0];
  for (const control of dress.querySelectorAll('input,button,textarea,select')) {
    assert.equal(control.disabled, control.textContent !== '导出备份');
  }
  const files = h.root.querySelectorAll('input').filter((node) => node.getAttribute('type') === 'file');
  assert.equal(files.length, 13);
  for (const input of files) {
    input.files = [{ name: 'should-not-read.png' }];
    input.dispatchEvent(new Event('change'));
  }
  h.button('选一张本地图').dispatchEvent(new Event('click'));
  h.button('快照与备份').click();
  const backup = h.root.querySelectorAll('input')[0];
  backup.files = [{ text: '{}' }];
  backup.dispatchEvent(new Event('change'));
  h.button('存快照').dispatchEvent(new Event('click'));
  h.nodes('fhm-spot')[0].click();
  await h.settle();
  assert.equal(h.nodes('fhm-spot-bubble')[0].hidden, false, '只读时仍能查看热点说明');
  assert.equal(h.fileReads(), 0);
  assert.equal(h.pickCount(), 0);
  assert.equal(h.calls.filter(({ method }) => !READ_METHODS.has(method)).length, 0);
});

test('家定时刷新 damaged 切换时重绘写控件，失败时保留画面和轻提示', async (t) => {
  const h = await panel(t);
  h.handlers.state = async () => ({ ...baseState(), damaged: true });
  await h.tick();
  assertReadOnly(h);
  h.handlers.state = async () => { throw new Error('定时读取失败'); };
  await h.tick();
  assert.equal(h.nodes('fhm-stage').length, 1);
  assert.equal(h.nodes('fhm-refresh-hint')[0].getAttribute('role'), 'status');
  h.handlers.state = async () => baseState();
  await h.tick();
  assert.equal(h.nodes('fhm-readonly-note').length, 0);
  assert.equal(h.nodes('fhm-refresh-hint').length, 0);
  assert.equal(h.button('装修房间').disabled, false);
});

test('家页脚使用新入口名；十个姿势在 2×5 网格内独立选择', async (t) => {
  const h = await panel(t);
  assert.equal(h.nodes('fhm-foot')[0].textContent, '出门在『自己去逛』，故事在『故事手账』');
  assert.equal(h.nodes('fhm-chip').length, 10);
  const poses = h.nodes('fhm-pose-pop')[0];
  assert.equal(poses.hidden, true);
  assert.equal(poses.getAttribute('role'), 'group');
  assert.equal(poses.getAttribute('aria-label'), '选择姿势');
  h.nodes('fhm-dock-pose')[0].click();
  assert.equal(h.nodes('fhm-pose-pop')[0].hidden, false);
  assert.equal(h.nodes('fhm-dock-pose')[0].getAttribute('aria-expanded'), 'true');
  const grid = /\.fhm-pose-pop\s*\{([^}]+)\}/.exec(HOME_STYLES)?.[1] ?? '';
  assert.match(grid, /display:\s*grid/);
  assert.match(grid, /grid-template-columns:\s*repeat\(5,/);
  assert.equal(h.nodes('fhm-dock')[0].childNodes.filter((node) => node.tagName === 'BUTTON').length, 4);
  assert.equal(h.calls.filter(({ method }) => !READ_METHODS.has(method)).length, 0);
});

test('留灯开关同步色罩与按下状态，刷新保留设置且不写房间', async (t) => {
  const h = await panel(t);
  assert.equal(h.button('自然时段光').getAttribute('aria-pressed'), 'false');
  assert.equal(h.nodes('fhm-light')[0].getAttribute('data-lamp'), '0');
  h.button('自然时段光').click();
  assert.equal(h.button('留盏暖灯').getAttribute('aria-pressed'), 'true');
  assert.equal(h.nodes('fhm-light')[0].getAttribute('data-lamp'), '1');
  await h.mounted.refresh();
  assert.equal(h.nodes('fhm-light')[0].getAttribute('data-lamp'), '1');
  h.button('留盏暖灯').click();
  assert.equal(h.nodes('fhm-light')[0].getAttribute('data-lamp'), '0');
  assert.equal(h.calls.filter(({ method }) => !READ_METHODS.has(method)).length, 0);
});

test('家默认房间的宽窄背景随面板内嵌，不增加图片 RPC 或写入请求', async (t) => {
  const h = await panel(t);
  const picture = h.nodes('fhm-default-art')[0];
  assert.equal(picture.tagName, 'PICTURE');
  const source = picture.querySelector('source');
  assert.match(source.getAttribute('media'), /max-width:\s*560px/);
  assert.equal(source.getAttribute('srcset'), COZY_BACKGROUND_NARROW);
  assert.equal(picture.querySelector('img').getAttribute('src'), COZY_BACKGROUND_WIDE);
  assert.equal(h.nodes('fhm-stage')[0].getAttribute('data-scene'), 'cozy');
  assert.equal(h.calls.some(({ method }) => method === 'art'), false);
  assert.equal(h.calls.filter(({ method }) => !READ_METHODS.has(method)).length, 0);
  assert.match(COZY_BACKGROUND_WIDE, /^data:image\/webp;base64,/);
  assert.match(COZY_BACKGROUND_NARROW, /^data:image\/webp;base64,/);
  assert.notEqual(COZY_BACKGROUND_WIDE, COZY_BACKGROUND_NARROW);
});

test('家自传背景优先原图片通道，不叠内置房间', async (t) => {
  const state = baseState();
  state.art.background = 'custom-background-precedence';
  const h = await panel(t, { state: async () => state });
  assert.equal(h.nodes('fhm-default-art').length, 0);
  assert.equal(h.nodes('fhm-stage')[0].getAttribute('data-scene'), 'custom');
  assert.equal(h.nodes('fhm-bg')[0].getAttribute('src'), DATA_URL);
  const calls = h.calls.filter(({ method }) => method === 'art');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].args[0].slot, 'background');
});

test('家内置背景解码失败后移除图片并退回 CSS，保留舞台与可见降级说明', async (t) => {
  const h = await panel(t);
  h.nodes('fhm-bg')[0].dispatchEvent(new Event('error'));
  assert.equal(h.nodes('fhm-default-art').length, 0);
  assert.equal(h.nodes('fhm-bg').length, 0);
  assert.equal(h.nodes('fhm-room').length, 1);
  assert.equal(h.nodes('fhm-stage')[0].getAttribute('data-scene'), 'fallback');
  assert.equal(h.nodes('fhm-art-fallback-note')[0].hidden, false);
  assert.match(h.nodes('fhm-art-fallback-note')[0].textContent, /背景图/);
  assert.equal(h.calls.filter(({ method }) => !READ_METHODS.has(method)).length, 0);
});

test('装修三页签互斥渲染，点击与键盘切换、刷新及重新打开均保留当前页签', async (t) => {
  const h = await panel(t);
  assert.equal(h.nodes('fhm-tools')[0].hidden, true);
  decorate(h);
  assert.equal(h.nodes('fhm-tools')[0].getAttribute('role'), 'dialog');
  assert.equal(h.nodes('fhm-tools')[0].getAttribute('aria-modal'), 'true');
  const expected = [
    ['摆件与心愿', ['fhm-note-form', 'fhm-plan', 'fhm-pending'], ['fhm-dress', 'fhm-position-tools', 'fhm-snaps', 'fhm-backup']],
    ['换装与位置', ['fhm-dress', 'fhm-position-tools', 'fhm-poses', 'fhm-placements'], ['fhm-note-form', 'fhm-plan', 'fhm-pending', 'fhm-snaps', 'fhm-backup']],
    ['快照与备份', ['fhm-snaps', 'fhm-backup'], ['fhm-note-form', 'fhm-plan', 'fhm-pending', 'fhm-dress', 'fhm-position-tools']],
  ];
  for (const [label, present, absent] of expected) {
    h.button(label).click();
    const tools = h.nodes('fhm-tools')[0];
    const tablist = tools.querySelectorAll('div').find((node) => node.getAttribute('role') === 'tablist');
    const tabs = tablist.querySelectorAll('button');
    assert.equal(tabs.length, 3);
    assert.ok(tabs.every((tab) => tab.getAttribute('role') === 'tab'));
    assert.deepEqual(tabs.filter((tab) => tab.getAttribute('aria-selected') === 'true').map((tab) => tab.textContent), [label]);
    const selected = h.button(label);
    const content = tools.querySelectorAll('div').find((node) => node.getAttribute('role') === 'tabpanel');
    assert.equal(selected.getAttribute('aria-controls'), content.getAttribute('id'));
    assert.equal(content.getAttribute('aria-labelledby'), selected.getAttribute('id'));
    assert.equal(selected.getAttribute('tabindex'), '0');
    assert.equal(h.root.ownerDocument.activeElement, selected);
    for (const className of present) assert.ok(content.contains(h.nodes(className)[0]), className);
    for (const className of absent) assert.equal(h.nodes(className).length, 0, className);
    if (label === '摆件与心愿') {
      assert.equal(content.querySelectorAll('select').length, 3);
      assert.ok(content.querySelectorAll('textarea').some((node) => node.getAttribute('aria-label') === '当前小心愿'));
    }
    assert.equal(tools.textContent.includes('恢复默认'), label === '快照与备份');
  }
  await h.mounted.refresh();
  assert.equal(h.button('快照与备份').getAttribute('aria-selected'), 'true');
  h.button('关闭装修').click();
  assert.equal(h.nodes('fhm-tools')[0].hidden, true);
  assert.equal(h.root.ownerDocument.activeElement, h.button('装修房间'));
  h.button('装修房间').click();
  assert.equal(h.button('快照与备份').getAttribute('aria-selected'), 'true');
  for (const [key, from, to] of [['ArrowRight', '快照与备份', '摆件与心愿'], ['ArrowLeft', '摆件与心愿', '快照与备份'], ['Home', '快照与备份', '摆件与心愿'], ['End', '摆件与心愿', '快照与备份']]) {
    const event = new Event('keydown', { cancelable: true });
    Object.defineProperty(event, 'key', { value: key });
    h.button(from).dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    assert.equal(h.button(to).getAttribute('aria-selected'), 'true');
    assert.equal(h.root.ownerDocument.activeElement, h.button(to));
  }
  const escape = new Event('keydown');
  Object.defineProperty(escape, 'key', { value: 'Escape' });
  h.nodes('fhm-tools')[0].dispatchEvent(escape);
  assert.equal(h.nodes('fhm-tools')[0].hidden, true);
  await h.mounted.refresh();
  assert.equal(h.nodes('fhm-tools')[0].hidden, true);
});

test('家按容器宽度切换宽窄背景、角色与阴影，销毁时断开尺寸观察', async (context) => {
  const observer = resizeObserverControl();
  const state = baseState();
  state.art.builtin = ['reading'];
  const harness = await panel(context, {
    state: async () => state,
    defaultView: { ResizeObserver: observer.ResizeObserver, matchMedia: () => ({ matches: false }) },
  });
  assert.equal(observer.observed(), harness.root.querySelector('section'));
  const stage = harness.nodes('fhm-stage')[0];
  const source = harness.nodes('fhm-default-art')[0].querySelector('source');
  const character = harness.nodes('fhm-char')[0];
  character.dispatchEvent(new Event('load'));
  const shadow = harness.nodes('fhm-char-shadow')[0];
  const beforeCalls = harness.calls.length;

  observer.resize(560);
  assert.equal(stage.getAttribute('data-room-size'), 'narrow');
  assert.equal(source.getAttribute('media'), 'all', '宽视口内的窄侧栏也应选竖图');
  assert.equal(character.getAttribute('style'), 'left:48.00%;bottom:13.00%;height:58.00%');
  assert.match(shadow.getAttribute('style'), /^left:48\.00%;bottom:13\.00%;/);

  observer.resize(561);
  assert.equal(stage.getAttribute('data-room-size'), 'wide');
  assert.equal(source.getAttribute('media'), 'not all');
  assert.equal(character.getAttribute('style'), 'left:49.00%;bottom:14.00%;height:62.00%');
  assert.match(shadow.getAttribute('style'), /^left:49\.00%;bottom:14\.00%;/);
  observer.resize(0);
  assert.equal(stage.getAttribute('data-room-size'), 'wide', '隐藏时的零尺寸不应改变布局');
  assert.equal(harness.calls.length, beforeCalls, '容器变化不应重复读取状态或写入位置');

  harness.mounted.dispose();
  assert.equal(observer.disconnected(), true);
  observer.resize(360);
  assert.equal(stage.getAttribute('data-room-size'), 'wide', '销毁后的回调不应再更新面板');
});

test('家新场景宽窄切换继续优先使用已保存的位置覆盖，不发位置迁移写入', async (t) => {
  const observer = resizeObserverControl();
  const state = baseState();
  state.art.builtin = ['reading'];
  state.placements.reading = { x: 0.44, y: 0.86, scale: 0.37 };
  const h = await panel(t, {
    state: async () => state,
    defaultView: { ResizeObserver: observer.ResizeObserver },
  });
  const character = h.nodes('fhm-char')[0];
  const style = character.getAttribute('style');
  assert.match(style, /left:44\.00%/);
  assert.match(style, /bottom:14\.00%/);
  assert.match(style, /height:37\.00%/);
  for (const width of [390, 960]) {
    observer.resize(width);
    assert.equal(character.getAttribute('style'), style, `${width}px 下应保留已保存的位置覆盖`);
  }
  assert.equal(h.calls.some(({ method }) => method === 'savePlacements'), false);
});

test('家减少动画模式关闭轻呼吸与转场，窄屏舞台不再受旧高度上限挤压', () => {
  assert.match(HOME_STYLES, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(HOME_STYLES, /animation:\s*none\s*!important/);
  assert.match(HOME_STYLES, /transition:\s*none\s*!important/);
  assert.doesNotMatch(HOME_STYLES, /max-height:40vh;min-height:170px/);
});

test('默认挂画位于宽窄房间墙面留白，不压窗户或任一默认姿势；自定义定位不受覆盖', () => {
  const baseRule = /\.fhm-painting\{([^}]+)\}/.exec(HOME_STYLES)[1];
  const cozyRule = /\.fhm-stage\[data-scene="cozy"\] \.fhm-painting\{([^}]+)\}/.exec(HOME_STYLES)[1];
  const narrowRule = /\.fhm-stage\[data-scene="cozy"\]\[data-room-size="narrow"\] \.fhm-painting\{([^}]+)\}/.exec(HOME_STYLES)[1];
  const dimensions = (rule) => Object.fromEntries([...rule.matchAll(/(?:^|;)(left|top|width|height):([\d.]+)%/g)]
    .map(([, key, value]) => [key, Number(value) / 100]));
  const wide = dimensions(cozyRule);
  const narrow = { ...wide, ...dimensions(narrowRule) };
  assert.equal(dimensions(baseRule).left, 0.34);
  assert.equal(dimensions(baseRule).top, 0.37);
  for (const [frame, poses, windowEdge] of [[wide, COZY_LAYOUT, 0.24], [narrow, COZY_NARROW_LAYOUT, 0.38]]) {
    assert.ok(frame.left - frame.width / 2 > windowEdge, '画框左缘应在窗户右侧');
    assert.ok(frame.left + frame.width / 2 < 0.6, '画框右缘应避开书架');
    for (const [activity, spot] of Object.entries(poses)) {
      assert.ok(frame.top + frame.height < spot.y - spot.scale, `画框应高于${activity}立绘顶部`);
    }
  }
  assert.match(cozyRule, /border:2px solid color-mix/);
  assert.match(cozyRule, /background:var\(--f-card\)/);
  assert.match(HOME_STYLES, /mask-image:linear-gradient/);
  const awayRule = /\.fhm-away-note\{([^}]+)\}/.exec(HOME_STYLES)[1];
  assert.match(awayRule, /overflow-wrap:anywhere/);
  assert.match(awayRule, /background:var\(--f-card\);color:var\(--f-dim\)/);
});

const rgb = (hex) => hex.match(/[a-f0-9]{2}/gi).map((part) => Number.parseInt(part, 16));
const luminance = (color) => color.map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  .reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

test('家「在外」使用不透明底，浅色/深色主题配色的 WCAG 对比度均至少 4.5', (t) => {
  const rule = /\.fhm-place\[data-out="1"\]\{([^}]+)\}/.exec(HOME_STYLES)?.[1] ?? '';
  assert.match(rule, /background:var\(--f-card,#fbfbfb\)/);
  assert.match(rule, /color:var\(--f-status-out/);
  const [, hex, percent] = /--f-status-out:color-mix\(in srgb,(#[a-f0-9]{6}) (\d+)%,var\(--f-ink\)\)/i.exec(HOME_STYLES);
  const weight = Number(percent) / 100;
  for (const [name, ink, card] of [['light', '#1b1a1e', '#fbfbfb'], ['dark', '#ebebed', '#202024'], ['dark-soft', '#ebebed', '#343438']]) {
    const mixed = rgb(hex).map((value, i) => value * weight + rgb(ink)[i] * (1 - weight));
    const ratio = contrast(mixed, rgb(card));
    t.diagnostic(`${name}: ${ratio.toFixed(2)}:1`);
    assert.ok(ratio >= 4.5, `${name}: ${ratio.toFixed(2)}:1 < 4.5:1`);
  }
});
