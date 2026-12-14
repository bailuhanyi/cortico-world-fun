import test from 'node:test';
import assert from 'node:assert/strict';
import { createStoryController } from './controller.js';
import { mountPanel } from './webui.js';
import client from './webui.js';
import { validateImageBytes, MAX_IMAGE_BYTES } from './resources.js';
import { STYLES } from './styles.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const copy = (value) => structuredClone(value);

for (const mode of ['choice', 'free']) test(`${mode} 批量控件：只在授权后可用、透传 batch、保留停止回执`, async () => {
  const initial = snapshot();
  initial.trip.actor = null;
  initial.trip.step = mode === 'free' ? 'say' : 'move';
  initial.trip.pending = null;
  if (mode === 'free') {
    initial.trip.mode = 'free';
    initial.trip.free = { turn: 0, maxTurns: 20, turnsLeft: 20, log: [], facts: {}, flags: {}, counters: {}, goals: [], ended: null };
  }
  const pending = deferred();
  const timers = [];
  const h = harness((method, payload, current) => {
    if (method === 'improvise') return { ok: true, say: '走走', ticket: 'ticket-line' };
    if (method === 'auto' && payload.batch !== undefined) return pending.promise;
    if (method === 'auto' || method === 'say') { current.trip.stamp = 'stamp-2'; return copy(current); }
  }, initial);
  h.ctx.timeout = (fn) => { const timer = { fn, dispose() { this.cancelled = true; } }; timers.push(timer); return timer; };
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  const control = (key) => root.querySelector(`[data-focus="${key}"]`);
  assert.ok(control('auto-batch'));
  assert.equal(control('auto-batch-steps').value, '1');
  assert.equal(control('auto-batch-steps').getAttribute('max'), '10');
  assert.equal(control('auto-batch').disabled, true);
  if (mode === 'free') {
    const bar = root.querySelector('.sw-free-mode');
    assert.equal(bar.querySelectorAll('button').length, 1);
    assert.ok(bar.contains(control('trip-mode')));
    assert.equal(bar.querySelector('input'), null);
    assert.equal(root.querySelector('.sw-play-main').contains(control('auto-batch')), false);
    const details = root.querySelector('[data-details="free-batch"]');
    assert.ok(root.querySelector('.sw-aside').contains(details));
    assert.equal(details.querySelector('summary').textContent, '批量自演与预算');
    assert.equal(details.open, false);
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
  }
  control('trip-mode').click(); await flush(); await flush();
  assert.equal(control('auto-batch').disabled, false);
  if (mode === 'free') assert.equal(root.querySelector('[data-details="free-batch"]').open, true);
  control('auto-batch-steps').dispatchEvent(new Event('focus')); await flush();
  assert.ok(timers[0].cancelled, '填写步数时停止逐步循环，避免下一个自动动作打断输入');
  control('auto-batch-steps').value = '11'; control('auto-batch-steps').dispatchEvent(new Event('input'));
  assert.equal(control('auto-batch').disabled, true);
  control('auto-batch-steps').value = '4'; control('auto-batch-steps').dispatchEvent(new Event('input'));
  control('auto-batch').click(); await flush();
  assert.equal(control('auto-batch').disabled, true);
  const call = h.calls.find(({ method, payload }) => method === 'auto' && payload.batch !== undefined);
  assert.deepEqual(call.payload, { tripId: 'trip-1', stamp: 'stamp-2', token: 'token-on', batch: 4 });
  assert.ok(call.options.timeoutMs > 90000);
  assert.ok(timers[0].cancelled);
  const result = copy(h.current);
  result.trip.stamp = 'stamp-3'; result.trip.actor = 'owner';
  result.batch = { requested: 4, completed: 2, remaining: 2, stop: 'owner', reason: '轮到你了', summaries: [{ step: 1, report: '走到桥边' }] };
  pending.resolve(result); await flush(); await flush();
  assert.match(root.textContent, /已完成 2 步，剩下 2 步.*轮到你了/);
  assert.match(root.textContent, /走到桥边/);
  if (mode === 'free') {
    const details = root.querySelector('[data-details="free-batch"]');
    assert.equal(details.open, true);
    assert.match(details.textContent, /已完成 2 步，剩下 2 步.*轮到你了/);
    details.open = false;
    details.dispatchEvent(new Event('toggle'));
    await mounted.refresh(); await flush();
    assert.equal(root.querySelector('[data-details="free-batch"]').open, false);
  }
  assert.equal(control('trip-mode').getAttribute('aria-checked'), 'true');
  assert.equal(control('auto-batch').disabled, true);
  assert.equal(h.calls.filter(({ method, payload }) => method === 'auto' && payload.batch !== undefined).length, 1);
  mounted.dispose();
});

test('批量失败保留部分完成回执，关闭开关会暂停且不重试', async () => {
  const initial = snapshot(); initial.trip.step = 'move'; initial.trip.pending = null;
  const pending = deferred();
  const h = harness((method, payload, current) => {
    if (method === 'auto' && payload.batch !== undefined) return pending.promise;
    if (method === 'auto') { current.trip.stamp = 'stamp-2'; return copy(current); }
  }, initial);
  h.env.pacingMs = 650;
  h.ctx.timeout = () => ({ dispose() {} });
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.setMode(true); await flush();
  assert.ok(controller.canBatch());
  const batch = controller.runBatch(3); await flush();
  const off = controller.setMode(false); await flush();
  assert.ok(h.calls.some(({ method }) => method === 'pause'));
  const result = copy(h.current); result.ok = false;
  result.error = '授权已暂停';
  result.batch = { completed: 1, remaining: 2, stop: 'authorization', reason: '授权已暂停', summaries: [] };
  pending.resolve(result); await batch; await off;
  assert.equal(controller.state.batch.completed, 1);
  assert.equal(controller.state.autoplay, false);
  assert.equal(h.calls.filter(({ method, payload }) => method === 'auto' && payload.batch).length, 1);
  controller.dispose();
});

function snapshot() {
  return {
    ok: true, startStamp: 'start-0',
    catalog: [{ id: 'letter', title: '自建溪边故事', description: '在旧木桥边，遇见一封信。', placeId: 'creek', placeName: '傍晚溪边', placeDescription: '溪水绕过旧桥。', style: '柔和水彩', revision: 'r1', available: true }],
    trip: { id: 'trip-1', title: '溪边的漂流信', placeName: '傍晚溪边', placeId: 'creek', area: '旧木桥', state: 'active', packId: 'letter', revision: 'r1', stamp: 'stamp-1', step: 'choose', complete: false,
      pending: { id: 'choice-1', event: '发现漂流信', prompt: '接下来，想去哪里？', options: [{ id: 'follow', label: '沿溪寻找' }, { id: 'keep', label: '先把信收好' }] }, events: ['桥边有一封旧信。'], choices: [], timeline: [{ kind: 'event', text: '桥边有一封旧信。', area: '旧木桥' }] },
    memories: [], autonomy: { available: true, enabled: false, remaining: 8, token: 'token-0' }, autoplay: false,
  };
}
class TinyElement extends EventTarget {
  constructor(tag, doc) { super(); this.tagName = tag.toUpperCase(); this.ownerDocument = doc; this.childNodes = []; this.attributes = new Map(); this.disabled = false; this.open = false; this.checked = false; this._text = ''; this._value = ''; this.className = ''; this.parentNode = null; this.classList = { add: (...names) => { this.className = [...new Set((this.className + ' ' + names.join(' ')).trim().split(/\s+/))].join(' '); } }; }
  get value() { if (this.tagName === 'SELECT') { const options = this.querySelectorAll('option'); return (options.find((option) => option.selected) ?? (this._noSelection ? null : options[0]))?.value ?? ''; } return this._value; }
  set value(value) { this._value = String(value); if (this.tagName === 'SELECT') { const options = this.querySelectorAll('option'); for (const option of options) option.selected = option.value === this._value; this._noSelection = !options.some((option) => option.selected); } }
  setAttribute(name, value) { this.attributes.set(name, String(value)); if (name === 'class') this.className = String(value); if (name === 'value') this.value = value; }
  scrollIntoView(options) { this.lastScroll = options; }
  getAttribute(name) { return name === 'class' ? this.className : this.attributes.get(name) ?? null; }
  get textContent() { return this._text + this.childNodes.map((child) => child.textContent).join(''); }
  set textContent(value) { this._text = String(value); this.childNodes = []; }
  // 没有真实排版：滚动量由测试统一给，用来验证「重建 DOM 后回到原位」。
  get scrollHeight() { return TinyElement.metrics.scrollHeight; }
  get clientHeight() { return TinyElement.metrics.clientHeight; }
  set innerHTML(value) { this._html = value; }
  appendChild(child) { if (child.parentNode) child.remove(); this.childNodes.push(child); child.parentNode = this; return child; }
  append(...children) { for (const child of children) this.appendChild(typeof child === 'string' ? this.ownerDocument.createTextNode(child) : child); }
  replaceChildren(...children) { for (const child of this.childNodes) child.parentNode = null; this.childNodes = []; this._text = ''; this.append(...children); }
  remove() { if (this.parentNode) { const siblings = this.parentNode.childNodes; siblings.splice(siblings.indexOf(this), 1); this.parentNode = null; } }
  contains(element) { return this === element || this.childNodes.some((child) => child.contains?.(element)); }
  focus() { this.ownerDocument.activeElement = this; }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
  matches(selector) {
    const match = /^([a-z]+)?(?:\.([\w-]+))?(?:\[([\w-]+)(?:="?([^\]"]+)"?)?\])?$/i.exec(selector);
    if (!match) return false;
    return (!match[1] || this.tagName === match[1].toUpperCase()) && (!match[2] || this.className.split(/\s+/).includes(match[2]))
      && (!match[3] || this.attributes.has(match[3]) && (match[4] === undefined || this.attributes.get(match[3]) === match[4]));
  }
  querySelectorAll(selector) { const result = []; for (const child of this.childNodes) { if (child.matches?.(selector)) result.push(child); if (child.querySelectorAll) result.push(...child.querySelectorAll(selector)); } return result; }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
}
TinyElement.metrics = { scrollHeight: 0, clientHeight: 0 };
class TinyDocument extends EventTarget {  constructor() { super(); this.visibilityState = 'visible'; this.activeElement = null; }
  createElement(tag) { return new TinyElement(tag, this); }
  createElementNS(_ns, tag) { return this.createElement(tag); }
  createTextNode(value) { const element = new TinyElement('#text', this); element.textContent = value; return element; }
}
function environment() { return { document: new TinyDocument(), window: new EventTarget(), pacingMs: 0 }; }
function harness(handler, initial = snapshot()) {
  const env = environment();
  const aborter = new AbortController();
  const calls = [];
  const current = copy(initial);
  const ctx = { signal: aborter.signal, storyCall: async (method, payload, options) => {
    calls.push({ method, payload: copy(payload), options });
    if (handler) { const result = await handler(method, payload, current); if (result !== undefined) return result; }
    if (method === 'mode') { current.autonomy.enabled = payload.enabled; current.autonomy.token = payload.enabled ? 'token-on' : 'token-off'; current.autoplay = payload.enabled; }
    if (method === 'pause') { current.autonomy.enabled = false; current.autonomy.token = 'token-paused'; }
    return copy(current);
  } };
  return { ctx, calls, current, env, aborter };
}

test('未完故事在待选项和自由模式下都有恢复入口，查看不自动推进', async () => {
  for (const mode of ['static', 'free']) {
    const initial = snapshot();
    Object.assign(initial.trip, { state: 'draft', step: 'resume', mode });
    if (mode === 'free') initial.trip.pending = null;
    const h = harness(undefined, initial);
    globalThis.document = h.env.document; globalThis.window = h.env.window;
    const root = document.createElement('div');
    const mounted = mountPanel(root, h.ctx); await flush();
    const control = (key) => root.querySelector('[data-focus="' + key + '"]');
    assert.equal(control('start-letter'), null);
    control('stories-continue').click();
    assert.ok(control('resume') && control('close-early'));
    assert.equal(control('option-follow'), null);
    assert.ok(!h.calls.some(({ method }) => method === 'resume'));
    control('resume').click(); await flush();
    assert.deepEqual(h.calls.find(({ method }) => method === 'resume').payload, { tripId: 'trip-1', stamp: 'stamp-1' });
    mounted.dispose();
  }
});

test('main-chat autonomy refreshes without running host autoplay RPCs', async () => {
  const initial = snapshot();
  initial.autonomy = { available: true, driver: 'main-chat', enabled: false, remaining: 8, token: null };
  const h = harness((method, payload, current) => {
    if (method === 'mode') {
      current.autonomy.enabled = payload.enabled;
      current.autonomy.driver = 'main-chat';
      current.autonomy.token = payload.enabled ? 'main-chat-token' : null;
      current.autoplay = payload.enabled;
      return copy(current);
    }
  }, initial);
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.setMode(true); await flush();
  assert.equal(controller.state.snapshot.autonomy.driver, 'main-chat');
  assert.equal(controller.state.snapshot.autoplay, true);
  assert.match(controller.state.notice, /已唤醒 Coo 主对话/);
  assert.equal(h.calls.some(({ method }) => ['auto', 'decide', 'improvise'].includes(method)), false);
  assert.ok(h.calls.some(({ method, payload }) => method === 'mode' && payload.enabled === true));
  controller.dispose();
});

// A tiny DOM checks actual mountPanel interactions without introducing a package.
// It deliberately does not pretend to validate real browser layout or rendering.
test('native bundle exposes only its own story panel', () => {
  assert.deepEqual(Object.keys(client.panels), ['story']);
  assert.equal(typeof client.panels.story.mount, 'function');
});
test('manual first mount reads status, renders real choices, stores no progress', async () => {
  const h = harness();
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const stored = [];
  h.ctx.memo = { get: (_key, fallback) => fallback, set: (...args) => stored.push(args) };
  const mounted = mountPanel(root, h.ctx); await flush();
  assert.match(root.textContent, /故事手账/);
  assert.equal(root.querySelector('[data-focus="nav-home"]').textContent, '故事首页');
  assert.equal(root.querySelector('[data-focus="nav-memories"]').textContent, '故事足迹');
  assert.equal(h.calls[0].method, 'status'); assert.equal(h.calls.length, 1);
  root.querySelector('[data-focus="nav-play"]').click();
  assert.match(root.textContent, /接下来，想去哪里/);
  assert.equal(root.querySelector('[data-focus="option-follow"]').disabled, false);
  assert.equal(root.querySelector('[data-focus="trip-mode"]').getAttribute('aria-checked'), 'false');
  assert.deepEqual(stored, []);
  mounted.dispose();
  assert.equal(root.childNodes.length, 0);
});
test('作品库搜索与模式筛选和参与方式组合生效，并可一键重置', async () => {
  const initial = snapshot();
  initial.trip = null;
  initial.catalog.push(
    { ...initial.catalog[0], id: 'duo-option', title: '松林回声', description: '湖畔的一封信', placeName: '松林', mode: 'choice', participation: 'duo', available: false },
    { ...initial.catalog[0], id: 'free-creek', title: '自由的小路', description: '沿着溪流散步', placeName: '傍晚溪边', mode: 'free', participation: 'solo', available: true },
  );
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-stories"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 3);
  root.querySelector('[data-focus="story-mode-free"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 1);
  root.querySelector('[data-focus="participation-duo"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 0);
  assert.ok(root.querySelector('[data-focus="story-filter-reset"]'));
  root.querySelector('[data-focus="story-filter-reset"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 3);
  const search = root.querySelector('[data-focus="story-search"]'); search.value = '溪边'; search.dispatchEvent(new Event('input'));
  assert.equal(root.querySelectorAll('.sw-story-card').length, 2, '标题、简介和地点搜索与筛选共同生效');
  mounted.dispose();
});
test('故事首页优先展示可立即游玩的故事', async () => {
  const initial = snapshot(); initial.trip = null;
  initial.catalog.unshift({ ...initial.catalog[0], id: 'unavailable-first', title: '暂不可玩', available: false });
  initial.catalog[1].available = true;
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-home"]').click();
  assert.ok(root.querySelector('[data-focus="start-letter"]'));
  assert.equal(root.querySelector('[data-focus="start-unavailable-first"]'), null);
  mounted.dispose();
});
test('非出游页隐藏沉浸按钮', async () => {
  const h = harness(); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  assert.equal(root.querySelector('[data-focus="immersive"]'), null);
  root.querySelector('[data-focus="nav-play"]').click();
  assert.ok(root.querySelector('[data-focus="immersive"]'));
  root.querySelector('[data-focus="nav-home"]').click();
  assert.equal(root.querySelector('[data-focus="immersive"]'), null);
  mounted.dispose();
});
test('出游阅读区在上翻历史时显示回到底部快捷按钮', async () => {
  const h = harness(); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  TinyElement.metrics = { scrollHeight: 200, clientHeight: 100 };
  root.querySelector('[data-focus="nav-play"]').click();
  let reading = root.querySelector('[data-focus="play-reading"]');
  const shortcut = root.querySelector('[data-focus="play-return-bottom"]');
  assert.equal(shortcut.hidden, true);
  reading.scrollTop = 0; reading.dispatchEvent(new Event('scroll'));
  assert.equal(shortcut.hidden, false);
  shortcut.click();
  reading = root.querySelector('[data-focus="play-reading"]');
  assert.equal(reading.scrollTop, reading.scrollHeight);
  assert.equal(root.querySelector('[data-focus="play-return-bottom"]').hidden, true);
  TinyElement.metrics = { scrollHeight: 0, clientHeight: 0 };
  mounted.dispose();
});
test('足迹搜索匹配摘要，正史筛选可组合并在空结果时重置', async () => {
  const initial = snapshot(); initial.trip = null;
  initial.memories = [
    { id: 'main', packId: 'pack', canonical: true, title: '山路来信', summary: '主线暗号甲', complete: true, placeName: '山路', choices: [{ actor: 'fish', label: '沿山路前行' }], timeline: [{ actor: 'owner', text: '你在岔路口停下。' }], checkpoints: [] },
    { id: 'branch', packId: 'pack', canonical: false, title: '山路来信', summary: '支线暗号乙', complete: true, placeName: '山路', choices: [{ actor: 'owner', label: '转进林间' }], timeline: [], checkpoints: [] },
    { id: 'other', canonical: true, title: '林间散步', summary: '雨后松针', complete: false, placeName: '松林', choices: [], timeline: [], checkpoints: [] },
  ];
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-memories"]').click();
  assert.equal(root.querySelectorAll('.sw-memory').length, 2);
  const search = root.querySelector('[data-focus="memory-search"]'); search.value = '暗号乙'; search.dispatchEvent(new Event('input'));
  assert.equal(root.querySelectorAll('.sw-memory').length, 1, '按事实摘要搜索到符合的分支记录');
  assert.match(root.querySelector('.sw-memory').textContent, /支线暗号乙/);
  root.querySelector('[data-focus="memory-branch-canonical"]').click();
  assert.equal(root.querySelectorAll('.sw-memory').length, 0);
  assert.ok(root.querySelector('[data-focus="memory-filter-reset"]'));
  root.querySelector('[data-focus="memory-filter-reset"]').click();
  assert.equal(root.querySelectorAll('.sw-memory').length, 2);
  const details = root.querySelector('[data-details="memory-main"]'); details.open = true; details.dispatchEvent(new Event('toggle'));
  assert.ok(details.querySelector('.sw-choice-actor-fish'));
  assert.ok(details.querySelector('.sw-choice-actor-owner'));
  mounted.dispose();
});
test('quick start puts play modes and open choice stories before folded free stories and authoring', async () => {
  const initial = snapshot(); initial.trip = null; initial.showFreeDefault = true;
  initial.catalog.push(...Array.from({ length: 5 }, (_, index) => ({ ...initial.catalog[0],
    id: `free-${index}`, title: `自由故事 ${index}`, mode: 'free', formatVersion: 3 })));
  const h = harness(null, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  const free = root.querySelector('[data-details="free-stories"]');
  assert.equal(free.open, false, '自由故事在次级折叠区，仍能展开');
  const featured = free.querySelector('[aria-label="自由故事"]');
  assert.equal(featured.querySelectorAll('.sw-story-card').length, 5, '自由故事全在这一段里');
  assert.match(featured.textContent, /自由故事 4/);
  assert.doesNotMatch(featured.textContent, /自建溪边故事/);
  const option = root.querySelector('[data-details="option-stories"]');
  assert.equal(option.open, true, '选项故事默认展开，即开即玩');
  const content = root.querySelector('.sw-stack');
  const selection = root.querySelector('.sw-story-selection');
  assert.ok(content.childNodes.indexOf(root.querySelector('.sw-start-guide')) < content.childNodes.indexOf(selection));
  assert.ok(selection.childNodes.indexOf(option) < selection.childNodes.indexOf(free));
  assert.equal(root.querySelector('[data-details="story-host-help"]').open, false);
  assert.match(root.querySelector('.sw-start-guide').textContent, /宿主直接带玩/);
  assert.match(option.textContent, /自建溪边故事/);
  assert.doesNotMatch(option.textContent, /自由故事已默认开启/);
  assert.equal(root.querySelector('[data-details="story-authoring"]').open, false);
  assert.match(root.textContent, /自由故事已默认开启/);
  assert.doesNotMatch(root.textContent, /更多故事/);
  mounted.dispose();
});

test('participation filters are read-only, keep folds and recover from an empty selection', async () => {
  const initial = snapshot(); initial.trip = null;
  initial.catalog.push({ ...initial.catalog[0], id: 'duo', title: '双人故事', participation: 'duo' });
  const h = harness(null, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="participation-duo"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 1);
  assert.match(root.querySelector('.sw-story-info').textContent, /双人故事/);
  assert.equal(root.querySelector('[data-focus="participation-duo"]').getAttribute('aria-pressed'), 'true');
  const options = root.querySelector('[data-details="option-stories"]');
  options.open = false; options.dispatchEvent(new Event('toggle'));
  root.querySelector('[data-focus="participation-solo"]').click();
  assert.equal(root.querySelector('[data-details="option-stories"]').open, false);
  assert.equal(root.querySelectorAll('.sw-story-card').length, 1);
  h.current.catalog = h.current.catalog.filter((story) => story.id !== 'duo');
  root.querySelector('[data-focus="participation-duo"]').click();
  await mounted.refresh(); await flush();
  assert.match(root.querySelector('.fun-ui-empty-state').textContent, /还没有这种参与方式/);
  root.querySelector('[data-focus="participation-reset"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 1);
  assert.deepEqual(h.calls.map(({ method }) => method), ['status', 'status']);
  assert.equal(root.querySelector('[data-focus="settings-apiKey"]'), null);
  mounted.dispose();
});

test('manual start and unavailable host autonomy never enable self-play', async () => {
  for (const available of [true, false]) {
    const initial = snapshot(); initial.trip = null; initial.autonomy.available = available;
    const h = harness((method, _payload, current) => {
      if (method === 'start') { current.trip = copy(snapshot().trip); return copy(current); }
    }, initial);
    globalThis.document = h.env.document; globalThis.window = h.env.window;
    const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
    const preset = root.querySelector('[data-focus="auto-preset"]');
    if (available) preset.click(); else assert.equal(preset.disabled, true);
    assert.equal(root.querySelector('[data-focus="auto-preset"]').getAttribute('aria-checked'), 'false');
    root.querySelector('[data-focus="start-letter"]').click(); await flush(); await flush();
    assert.deepEqual(h.calls.filter(({ method }) => ['start', 'mode'].includes(method)).map(({ method }) => method), ['start']);
    mounted.dispose();
  }
});

test('fallback receipt remains visible with a status role after panel refresh and rerender', async () => {
  const initial = snapshot();
  initial.dm = {
    enabled: true, available: true, pending: false, remainingCalls: 5,
    budget: { calls: 1, totalTokens: 7, unknownUsageCalls: 0 },
    message: '主持只提供待确认提议。',
    proposal: { id: 'proposal-fallback', stamp: initial.trip.stamp, optionId: 'follow', narration: '宿主主持提出一个待确认的方案。',
      receipt: { kind: 'fallback', message: '已回退宿主主持' } },
  };
  const h = harness(null, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  const receipt = root.querySelector('.sw-dm-receipt');
  assert.ok(receipt);
  assert.equal(receipt.getAttribute('role'), 'status');
  assert.equal(receipt.textContent, '已回退宿主主持');
  root.querySelector('[data-focus="refresh"]').click(); await flush(); await flush();
  const refreshed = root.querySelector('.sw-dm-receipt');
  assert.ok(refreshed, 'refresh/rerender keeps the receipt attached to the current proposal');
  assert.equal(refreshed.getAttribute('role'), 'status');
  assert.equal(refreshed.textContent, '已回退宿主主持');
  mounted.dispose();
});
test('a delayed decide is invalidated immediately by mode off; manual can take over', async () => {
  const decision = deferred();
  const h = harness(async (method, payload, current) => {
    if (method === 'decide') return decision.promise;
    if (method === 'choose') { current.trip.stamp = 'stamp-2'; current.trip.pending = null; current.trip.step = 'move'; return copy(current); }
  });
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.setMode(true); await flush();
  const oldDecision = { ...copy(h.current), ticket: 'late-ticket', reason: '沿着溪边看看。' };
  await controller.setMode(false);
  await controller.mutate('choose', { choiceId: 'choice-1', optionId: 'keep' });
  assert.equal(h.calls.filter((call) => call.method === 'choose').length, 1, 'manual takeover should not wait for the stale model');
  decision.resolve(oldDecision); await flush();
  assert.equal(h.calls.filter((call) => call.method === 'auto').length, 0);
  assert.equal(controller.state.snapshot.trip.stamp, 'stamp-2');
  controller.dispose();
});
test('decide snapshot with a changed stamp never reaches auto', async () => {
  const h = harness((method, _payload, current) => method === 'decide'
    ? { ...copy(current), trip: { ...copy(current.trip), stamp: 'other-window' }, ticket: 'wrong-stamp' } : undefined);
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.setMode(true); await flush();
  assert.equal(h.calls.some((call) => call.method === 'auto'), false);
  assert.match(controller.state.error, /实际进度或游玩模式已改变/);
  assert.ok(h.calls.filter((call) => call.method === 'status').length >= 2);
  controller.dispose();
});
// 服务端会把共同决定的视图算好放在 trip.joint（见 src/joint.js）；这里只仿一份给面板用。
function jointPayload(votes = {}) {
  const label = (id) => ({ follow: '沿溪寻找', keep: '先把信收好' })[id] ?? '';
  const stage = votes.owner && votes.fish ? (votes.owner === votes.fish ? 'agreed' : 'disagree')
    : votes.owner ? 'waiting-fish' : votes.fish ? 'waiting-owner' : 'empty';
  const headline = { empty: '两席各选一项', 'waiting-fish': '现在轮到鱼', 'waiting-owner': '现在轮到你了', disagree: '两边票不一样', agreed: '两票一致' }[stage];
  return {
    stage, seat: stage === 'waiting-fish' ? 'fish' : 'owner', resolution: 'require-agreement', votes: { ...votes },
    canVote: { owner: stage === 'empty' || stage === 'waiting-owner' || stage === 'disagree', fish: stage === 'empty' || stage === 'waiting-fish' || stage === 'disagree' },
    seats: [
      { seat: 'owner', name: '你这一席', voted: Boolean(votes.owner), optionId: votes.owner ?? null, label: label(votes.owner) },
      { seat: 'fish', name: '鱼那一席', voted: Boolean(votes.fish), optionId: votes.fish ?? null, label: label(votes.fish) },
    ],
    headline, hint: '两席各投一票，同票才出发：谁先投都行；两票一致才前进。', note: '共同决定：等待与超时都不算同意。',
    resolutionNote: '双方必须明确同意；分歧保持待定',
    seatsText: `你${votes.owner ? `已选「${label(votes.owner)}」` : '还没投'}，鱼${votes.fish ? `已选「${label(votes.fish)}」` : '还没投'}`,
  };
}
test('共同决定：用户投完票后，面板说清轮到鱼、并摆出两席的票', async () => {
  const initial = snapshot();
  initial.trip.actor = 'fish';
  initial.trip.pending = { id: 'choice-joint', event: '两处都可以去', prompt: '两席各自明确选一项。', actor: 'joint', jointResolution: 'require-agreement',
    votes: { owner: 'follow' }, options: [{ id: 'follow', label: '沿溪寻找' }, { id: 'keep', label: '先把信收好' }] };
  initial.trip.joint = jointPayload({ owner: 'follow' });
  const h = harness(null, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  assert.match(root.textContent, /现在轮到鱼/);
  assert.match(root.textContent, /等鱼提交/);
  assert.equal(root.querySelector('[data-focus="option-follow"]').disabled, true, '鱼那一票不能在这里代投');
  assert.match(root.textContent, /沿溪寻找/);
  assert.match(root.textContent, /还没投/, '鱼那一席要显示还没投');
  assert.ok(root.querySelector('[data-focus="joint-refresh"]'), '可以手动刷新看鱼投了没');
  mounted.dispose();
});
test('unmount pauses with keepalive and cannot submit a late decide', async () => {
  const decision = deferred(); const h = harness((method) => method === 'decide' ? decision.promise : undefined);
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.setMode(true); await flush();
  const result = { ...copy(h.current), ticket: 'late' };
  h.aborter.abort(); decision.resolve(result); await flush();
  const pause = h.calls.find((call) => call.method === 'pause');
  assert.equal(pause.options.keepalive, true);
  assert.equal(pause.options.signal, undefined);
  assert.equal(h.calls.some((call) => call.method === 'auto'), false);
  controller.dispose();
});
test('visibility hidden pauses; visible re-arms the persistent autoplay preference', async () => {
  const decision = deferred(); const h = harness((method) => method === 'decide' ? decision.promise : undefined);
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.setMode(true); await flush();
  const result = { ...copy(h.current), ticket: 'late' };
  h.env.document.visibilityState = 'hidden'; h.env.document.dispatchEvent(new Event('visibilitychange')); await flush();
  decision.resolve(result); await flush();
  assert.equal(h.calls.some((call) => call.method === 'auto'), false);
  h.env.document.visibilityState = 'visible'; h.env.document.dispatchEvent(new Event('visibilitychange')); await flush();
  assert.ok(h.calls.filter((call) => call.method === 'status').length >= 2);
  assert.ok(h.calls.filter((call) => call.method === 'mode' && call.payload.enabled === true).length >= 2, '重新可见时按持久偏好续上');
  controller.dispose();
});
test('persisted autoplay auto-arms without a click and stays on during owner turns', async () => {
  const initial = snapshot(); initial.autoplay = true;
  const h = harness(null, initial); const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  assert.equal(controller.state.autoplay, true);
  assert.ok(h.calls.some((call) => call.method === 'mode' && call.payload.enabled === true), '不需要手点就会续上');
  controller.dispose();

  const owner = snapshot(); owner.autoplay = true; owner.trip.actor = 'owner';
  const ownerHarness = harness(null, owner); const ownerController = createStoryController(ownerHarness.ctx, () => {}, ownerHarness.env); await flush();
  assert.equal(ownerHarness.calls.some((call) => call.method === 'mode'), false, '用户回合不抢选择');
  assert.equal(ownerController.state.autoplay, true, '偏好保持开着');
  ownerController.dispose();
});
test('reopening an enabled mode pauses instead of resuming', async () => {
  const initial = snapshot(); initial.autonomy.enabled = true;
  const h = harness(null, initial); const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  assert.deepEqual(h.calls.slice(0, 2).map((call) => call.method), ['status', 'pause']);
  assert.equal(controller.state.loading, false);
  assert.equal(controller.state.autoAuthorized, false);
  controller.dispose();
});
test('an uncertain mutation is never replayed and refreshes actual state', async () => {
  const h = harness((method) => { if (method === 'choose') throw new Error('transport lost after save'); });
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.mutate('choose', { choiceId: 'choice-1', optionId: 'follow' });
  assert.equal(h.calls.filter((call) => call.method === 'choose').length, 1);
  assert.ok(h.calls.some((call) => call.method === 'pause'));
  assert.equal(h.calls.filter((call) => call.method === 'status').length, 2);
  assert.match(controller.state.error, /不会自动重试/);
  controller.dispose();
});
test('double-clicking a manual choice submits only once', async () => {
  const pending = deferred(); const h = harness((method) => method === 'choose' ? pending.promise : undefined);
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  const first = controller.mutate('choose', { choiceId: 'choice-1', optionId: 'follow' });
  const second = controller.mutate('choose', { choiceId: 'choice-1', optionId: 'follow' });
  pending.resolve(copy(h.current)); await Promise.all([first, second]);
  assert.equal(h.calls.filter((call) => call.method === 'choose').length, 1);
  controller.dispose();
});
test('auto performs one ordered action per fresh stamp, including ticket on choose', async () => {
  let step = 0; let inFlight = 0;
  const h = harness(async (method, payload, current) => {
    if (method === 'decide') return { ...copy(current), ticket: 'ticket-verified', reason: '我想沿溪看看。' };
    if (method === 'auto') {
      inFlight++; assert.equal(inFlight, 1);
      if (step === 0) { assert.equal(payload.ticket, 'ticket-verified'); assert.equal(payload.stamp, 'stamp-1'); current.trip.pending = null; current.trip.step = 'move'; }
      if (step === 1) { assert.equal(payload.ticket, undefined); assert.equal(payload.stamp, 'stamp-2'); current.trip.step = 'close'; current.trip.complete = true; }
      if (step === 2) { current.trip = null; current.autonomy.enabled = false; }
      step++;
      if (current.trip) current.trip.stamp = `stamp-${step + 1}`;
      current.autonomy.remaining--;
      await flush(); inFlight--; return copy(current);
    }
  });
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.setMode(true);
  for (let index = 0; index < 8; index++) await flush();
  assert.equal(step, 3);
  assert.equal(controller.state.snapshot.trip, null);
  assert.deepEqual(h.calls.filter((call) => ['decide', 'auto'].includes(call.method)).map((call) => call.method), ['decide', 'auto', 'auto', 'auto']);
  controller.dispose();
});
test('explicit start carries pack revision and fresh startStamp', async () => {
  const initial = snapshot(); initial.trip = null;
  const h = harness(null, initial); const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.mutate('start', { packId: 'letter', revision: 'r1' });
  assert.deepEqual(h.calls.find((call) => call.method === 'start').payload, { packId: 'letter', revision: 'r1', startStamp: 'start-0' });
  assert.equal(h.calls.some((call) => call.method === 'mode'), false);
  controller.dispose();
});
test('image failures fall back locally and preserve story controls', async () => {
  const h = harness(); globalThis.document = h.env.document; globalThis.window = h.env.window;
  h.ctx.memo = { get: (key, fallback) => key.endsWith('home-day') ? 'data:image/png;base64,iVBORw==' : fallback };
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-home"]').click();
  const image = root.querySelector('img'); assert.ok(image); image.dispatchEvent(new Event('error'));
  assert.equal(root.querySelector('img'), null);
  assert.match(root.textContent, /图片未能加载/);
  root.querySelector('[data-focus="nav-play"]').click();
  assert.equal(root.querySelector('[data-focus="option-follow"]').disabled, false);
  mounted.dispose();
});
test('user story endings do not inherit removed sample artwork', async () => {
  for (const [packId, endingNodeId, expectedSlot, imageExpected] of [
    ['letter', 'reeds-ending', null, false],
    ['letter', 'bench-ending', null, false],
    ['custom-pack', 'reeds-ending', null, false],
  ]) {
    const initial = snapshot(); initial.trip.packId = packId; initial.trip.complete = true; initial.trip.endingNodeId = endingNodeId; initial.trip.pending = null; initial.trip.step = 'close';
    const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
    h.ctx.memo = { get: (_key, _fallback) => 'data:image/png;base64,iVBORw==' };
    const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
    root.querySelector('[data-focus="nav-play"]').click();
    assert.equal(root.querySelector('.sw-scene').getAttribute('data-resource-slot'), expectedSlot);
    assert.equal(Boolean(root.querySelector('img')), imageExpected);
    mounted.dispose();
  }
});
test('late enable response after dispose is revoked with its returned token', async () => {
  const mode = deferred(); const h = harness((method, payload) => method === 'mode' && payload.enabled ? mode.promise : undefined);
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  const enabling = controller.setMode(true); controller.dispose();
  const late = snapshot(); late.autonomy.enabled = true; late.autonomy.token = 'new-token-after-unmount';
  mode.resolve(late); await enabling; await flush();
  assert.ok(h.calls.some((call) => call.method === 'pause' && call.payload.token === 'new-token-after-unmount' && call.options.keepalive));
  assert.equal(h.calls.some((call) => call.method === 'auto'), false);
});
test('mode off cancels the inter-step pacing timer before another action', async () => {
  const h = harness((method, _payload, current) => {
    if (method === 'decide') return { ...copy(current), ticket: 'approved' };
    if (method === 'auto') { current.trip.stamp = 'stamp-2'; current.trip.step = 'move'; current.trip.pending = null; return copy(current); }
  });
  const timers = []; h.env.pacingMs = 650;
  h.ctx.timeout = (fn, ms) => { const timer = { fn, ms, cancelled: false, dispose() { this.cancelled = true; } }; timers.push(timer); return timer; };
  const controller = createStoryController(h.ctx, () => {}, h.env); await flush();
  await controller.setMode(true); await flush();
  assert.equal(timers.length, 1); assert.equal(timers[0].ms, 650);
  await controller.setMode(false); await flush();
  assert.equal(timers[0].cancelled, true);
  assert.equal(h.calls.filter((call) => call.method === 'auto').length, 1);
  controller.dispose();
});
test('start UI preset defaults to on and enables autonomy only after start', async () => {
  const initial = snapshot(); initial.trip = null;
  const h = harness((method, _payload, current) => {
    if (method === 'start') { current.trip = copy(snapshot().trip); current.trip.step = 'blocked'; current.trip.blocked = 'test stop'; return copy(current); }
  }, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-stories"]').click();
  const preset = root.querySelector('[data-focus="auto-preset"]');
  assert.equal(preset.getAttribute('aria-checked'), 'true', '鱼自己游玩默认开启');
  assert.equal(h.calls.some((call) => call.method === 'mode'), false);
  root.querySelector('[data-focus="start-letter"]').click();
  for (let index = 0; index < 4; index++) await flush();
  assert.deepEqual(h.calls.filter((call) => ['start', 'mode'].includes(call.method)).map((call) => call.method), ['start', 'mode']);
  mounted.dispose();
});
test('回忆可以移到回收站，也能从回收站恢复', async () => {
  const initial = snapshot();
  initial.memories = [{ id: 'memory-1', title: '旧故事', summary: '实际发生的片段', complete: false, endedAt: '2026-11-22T10:50:00+08:00', placeName: '江边', choices: [], timeline: [], checkpoints: [] }];
  initial.trash = [{ id: 'trash-1', title: '删掉的旧故事', placeName: '江边', deletedAt: '2026-11-22T10:40:00+08:00', complete: true, tripId: 'old-trip' }];
  const h = harness(null, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-memories"]').click();
  assert.match(root.textContent, /移到回收站/);
  assert.match(root.textContent, /回收站（1）/);
  const trash = root.querySelector('.sw-trash');
  assert.equal(trash.open, false);
  trash.open = true; trash.dispatchEvent(new Event('toggle'));
  globalThis.confirm = () => true;
  root.querySelector('[data-focus="delete-memory-1"]').click();
  await flush();
  assert.ok(h.calls.some((call) => call.method === 'deleteMemory' && call.payload.memoryId === 'memory-1'));
  root.querySelector('[data-focus="restore-trash-1"]').click();
  await flush();
  assert.ok(h.calls.some((call) => call.method === 'restoreMemory' && call.payload.trashId === 'trash-1'));
  assert.equal(root.querySelector('.sw-trash').open, true, '恢复后保留管理区展开状态');
  delete globalThis.confirm;
  mounted.dispose();
});

test('同故事回忆在卡片顶部用分支选择器切换版本', async () => {
  const initial = snapshot(); initial.trip = null;
  initial.memories = [
    { id: 'memory-main', packId: 'same-story', canonical: true, title: '同一篇故事', summary: '主线记录', complete: true,
      endedAt: '2026-12-03T13:17:00+08:00', placeName: '山路', choices: [], timeline: [], checkpoints: [] },
    { id: 'memory-branch', packId: 'same-story', canonical: false, title: '同一篇故事', summary: '分支记录', complete: false,
      endedAt: '2026-12-02T12:00:00+08:00', placeName: '山路', choices: [], timeline: [], checkpoints: [] },
  ];
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-memories"]').click();
  const grid = root.querySelector('.sw-memory-grid');
  assert.ok(grid.querySelector('.sw-branch-bar'));
  const select = grid.querySelector('select[data-focus="branch-select-same-story"]');
  assert.ok(select);
  assert.equal(select.parentNode.parentNode.className, 'sw-branch-bar');
  assert.equal(root.querySelector('.sw-branch-switch'), null);
  assert.equal(grid.querySelectorAll('.sw-memory').length, 1);
  assert.match(grid.textContent, /主线记录/);
  select.value = 'memory-branch'; select.dispatchEvent(new Event('change')); await flush();
  assert.equal(root.querySelector('.sw-memory-grid').querySelector('.sw-memory').textContent.includes('分支记录'), true);
  assert.equal(root.querySelector('.sw-memory-grid').querySelector('.sw-memory').textContent.includes('主线记录'), false);
  mounted.dispose();
});

test('secondary trash management keeps purge and empty behind confirmation', async () => {
  const initial = snapshot();
  initial.trash = [{ id: 'trash-1', title: '旧故事', placeName: '江边', deletedAt: '2026-11-22T10:40:00+08:00' }];
  const h = harness(null, initial);
  let allow = false;
  h.ctx.ui = { confirm: async () => allow };
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-memories"]').click();
  const trash = root.querySelector('.sw-trash');
  assert.equal(trash.open, false);
  trash.open = true; trash.dispatchEvent(new Event('toggle'));
  root.querySelector('[data-focus="purge-trash-1"]').click(); await flush();
  root.querySelector('[data-focus="empty-trash"]').click(); await flush();
  assert.equal(h.calls.some(({ method }) => ['purgeMemory', 'emptyTrash'].includes(method)), false);
  allow = true;
  root.querySelector('[data-focus="purge-trash-1"]').click(); await flush();
  assert.deepEqual(h.calls.find(({ method }) => method === 'purgeMemory').payload, { trashId: 'trash-1' });
  root.querySelector('[data-focus="empty-trash"]').click(); await flush();
  assert.equal(h.calls.filter(({ method }) => method === 'emptyTrash').length, 1);
  assert.equal(root.querySelector('.sw-trash').open, true);
  mounted.dispose();
});

test('image validation rejects active formats, MIME spoofing and excessive bytes', () => {
  assert.throws(() => validateImageBytes('image/svg+xml', new Uint8Array([60, 115, 118, 103]).buffer), /PNG/);
  assert.throws(() => validateImageBytes('image/png', new Uint8Array([60, 115, 118, 103]).buffer), /不一致/);
  assert.throws(() => validateImageBytes('image/jpeg', new ArrayBuffer(MAX_IMAGE_BYTES + 1)), /2 MB/);
  assert.equal(validateImageBytes('image/png', new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]).buffer), true);
});


test('double-player panel shows actor, keeps owner choices explicit and disables fish choices', async () => {
  const initial = snapshot(); initial.trip.actor = 'fish';
  initial.trip.pending.actor = 'joint'; initial.trip.pending.jointResolution = 'require-agreement';
  initial.trip.pending.votes = { owner: 'follow' };
  initial.trip.joint = jointPayload({ owner: 'follow' });
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  assert.match(root.textContent, /当前行动者：鱼/);
  assert.match(root.textContent, /双方必须明确同意/);
  assert.equal(root.querySelector('[data-focus="option-follow"]').disabled, true);
  root.querySelector('[data-focus="option-follow"]').click(); await flush();
  assert.equal(h.calls.some(call => call.method === 'choose'), false);
  mounted.dispose();
});

test('when the fish cannot decide, the panel offers an explicit substitute and a new segment', async () => {
  const initial = snapshot();
  initial.trip.actor = 'fish';
  initial.trip.pending.actor = 'fish';
  initial.autonomy = { available: true, enabled: false, remaining: 11, remainingCalls: 0, stop: 'calls', canSubstitute: true, canContinue: true,
    segment: 1, segmentsLeft: 2, limit: { steps: 20, calls: 6 } };
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  assert.match(root.textContent, /鱼这一步没法自己决定/);
  assert.match(root.textContent, /还能 2 段/);
  const option = root.querySelector('[data-focus="option-follow"]');
  assert.equal(option.disabled, false, '鱼走不动时选项要能点');
  globalThis.confirm = () => true;
  option.click(); await flush();
  const chosen = h.calls.find((call) => call.method === 'choose');
  assert.equal(chosen.payload.substitute, true);
  assert.equal(chosen.payload.optionId, 'follow');
  root.querySelector('[data-focus="segment"]').click(); await flush();
  const segment = h.calls.find((call) => call.method === 'segment');
  assert.ok(segment);
  assert.equal(segment.payload.confirm, true, '新的一段必须显式确认');
  delete globalThis.confirm;
  mounted.dispose();
});

test('free mode closes its input when the segment is spent and offers another segment', async () => {
  const initial = snapshot();
  initial.trip = { ...initial.trip, mode: 'free', step: 'say', actor: null, pending: null, choices: [], ends: [], maxTurns: 2,
    free: { turn: 2, maxTurns: 2, limit: 2, turnsLeft: 0, segment: 1, segmentsLeft: 2, canContinue: true,
      summary: '', facts: {}, flags: {}, counters: {}, goals: [], log: [], ended: null } };
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  assert.match(root.textContent, /这段说完了/);
  assert.equal(root.querySelector('[data-focus="free-say"]').disabled, true, '说完了就不再收新的一句');
  assert.match(root.textContent, /还能 2 段/);
  root.querySelector('[data-focus="free-segment"]').click(); await flush();
  const segment = h.calls.find((call) => call.method === 'segment');
  assert.ok(segment);
  assert.equal(segment.payload.confirm, true);
  mounted.dispose();
});

test('chat styles reserve readable space and let controls expand the card', () => {
  const declarations = (selector) => {
    const rules = [...STYLES.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter((match) => match[1].trim() === selector);
    assert.ok(rules.length, selector);
    return Object.fromEntries(rules.flatMap((match) => match[2].split(';').filter(Boolean).map((declaration) => {
      const separator = declaration.indexOf(':');
      return [declaration.slice(0, separator).trim(), declaration.slice(separator + 1).trim()];
    })));
  };
  const card = declarations('.sw-play>article.sw-card');
  assert.equal(card.height, 'auto');
  assert.equal(card['min-height'], 'var(--sw-play-h)');
  assert.equal(card.overflow, 'visible');
  const reading = declarations('.sw-play .sw-reading');
  assert.equal(reading['min-height'], 'clamp(220px,34vh,380px)');
  assert.equal(reading['overflow-y'], 'auto');
  assert.doesNotMatch(STYLES, /(?:-webkit-)?mask-image\s*:/);
  assert.equal(declarations('.sw-play .sw-play-action').flex, 'none');
  assert.equal(declarations('.sw-play .sw-play-foot').flex, 'none');
  assert.equal(declarations('.sw-play .sw-free-mode').flex, 'none');
  assert.equal(declarations('.sw-play .sw-free-compose .sw-quick-replies')['margin-bottom'], '0');
  assert.match(STYLES, /@container\s*\(max-width:650px\)\s*\{\s*\.sw-grid\s*\{\s*grid-template-columns:minmax\(0,1fr\)/);
});

test('free chat keeps narration, state, composer and footer in order across mode switches', async () => {
  const initial = snapshot();
  initial.trip = { ...initial.trip, mode: 'free', step: 'say', pending: null,
    free: { turn: 1, maxTurns: 6, turnsLeft: 5, summary: '',
      log: [{ say: '沿着雾中的小路向前走。', narration: '阿岚提起灯，照亮了山路。'.repeat(40) }],
      facts: { 'mist-path': '山路' }, flags: { 'met-a-lan': true }, counters: {}, ended: null } };
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  const card = root.querySelector('.sw-play-main');
  assert.deepEqual(card.childNodes.map((child) => child.className), [
    'sw-play-head', 'sw-play-context', 'sw-free-mode', 'sw-scene sw-play-scene sw-play-strip',
    'sw-reading', 'sw-play-action sw-free-compose', 'sw-play-foot',
  ]);
  const reading = root.querySelector('[data-focus="play-reading"]');
  assert.equal(reading.querySelector('.sw-prose').textContent, initial.trip.free.log[0].narration);
  assert.match(reading.textContent, /沿着雾中的小路向前走。.*mist-path.*met-a-lan/s);
  const action = card.querySelector('.sw-play-action');
  assert.equal(action.querySelector('.sw-free-input').getAttribute('aria-label'), '这一回合做什么');
  assert.ok(action.querySelector('[data-focus="free-say"]'));
  assert.ok(card.querySelector('.sw-play-foot').querySelector('[role="status"]'));
  root.querySelector('[data-focus="immersive"]').click();
  assert.ok(root.querySelector('.sw-imm'));
  assert.equal(root.querySelector('[data-focus="play-reading"]'), null);
  assert.match(root.querySelector('.sw-imm').textContent, /阿岚提起灯/);
  root.querySelector('[data-focus="immersive"]').click();
  assert.ok(root.querySelector('[data-focus="play-reading"]'));
  assert.ok(root.querySelector('[data-focus="free-say"]'));
  mounted.dispose();
});

test('chat layout pins the current step and folds long history', async () => {
  const initial = snapshot();
  initial.trip.events = ['片段一', '片段二', '片段三', '片段四', '片段五', '片段六'];
  initial.trip.choices = [
    { event: 'e1', option: 'a', result: '第一次', actor: 'owner', label: '选择甲' },
    { event: 'e2', option: 'b', result: '第二次', actor: 'fish', label: '选择乙' },
    { event: 'e3', option: 'c', result: '第三次', actor: 'owner', label: '选择丙' },
  ];
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  assert.ok(root.querySelector('[data-focus="play-reading"]'), '中间那段自己滚');
  assert.match(root.textContent, /更早的 3 条片段/);
  assert.match(root.textContent, /这趟的 3 次选择/);
  const action = root.querySelector('.sw-play-action');
  assert.ok(action, '当前这一步钉在底部');
  assert.match(action.textContent, /现在轮到你了/);
  assert.ok(action.querySelector('[data-focus="option-follow"]'), '选项就在这一块里，不用先滚到底');
  assert.ok(root.querySelector('.sw-play-foot'), '状态与次要按钮在页脚');
  mounted.dispose();
});

test('play stage exposes the one-line director note and free-story quick replies', async () => {
  const initial = snapshot();
  initial.trip.authorNote = 'Keep the scene hushed.';
  initial.trip.mode = 'free';
  initial.trip.step = 'say';
  initial.trip.free = { turn: 1, maxTurns: 6, turnsLeft: 5, log: [], summary: '', facts: {}, flags: {}, counters: {}, ended: null };
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();

  const note = root.querySelector('.sw-author-note-input');
  assert.equal(note.value, 'Keep the scene hushed.');
  assert.equal(note.getAttribute('maxlength'), '120');
  const replies = root.querySelector('.sw-quick-replies').querySelectorAll('button');
  assert.equal(replies.length, 3);
  replies[1].click();
  assert.equal(root.querySelector('.sw-free-input').value, '问她怎么看');
  mounted.dispose();
});

test('a refresh that changes nothing keeps the reading scroll position', async () => {
  const h = harness(null, snapshot()); globalThis.document = h.env.document; globalThis.window = h.env.window;
  TinyElement.metrics = { scrollHeight: 1000, clientHeight: 300 };
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  const reading = root.querySelector('[data-focus="play-reading"]');
  reading.scrollTop = 420;
  await mounted.refresh(); await flush();
  const next = root.querySelector('[data-focus="play-reading"]');
  assert.equal(next.scrollTop, 420, '重建 DOM 后回到原来的位置');
  TinyElement.metrics = { scrollHeight: 0, clientHeight: 0 };
  mounted.dispose();
});

test('the immersive toggle shows one scene, its choices and a review drawer', async () => {
  const initial = snapshot();
  initial.trip.events = ['桥边有一封旧信。', '风把纸吹开了一点。'];
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-play"]').click();
  root.querySelector('[data-focus="immersive"]').click();
  assert.ok(root.querySelector('.sw-imm'), '切到一屏一幕');
  assert.equal(root.querySelector('[data-focus="play-reading"]'), null, '沉浸模式没有滚动区');
  assert.match(root.textContent, /风把纸吹开了一点/);
  assert.ok(root.querySelector('.sw-imm-choices'), '选项排成一屏');
  assert.ok(root.querySelector('[data-focus="option-follow"]'));
  root.querySelector('[data-focus="imm-history"]').click();
  assert.ok(root.querySelector('.sw-drawer'), '历史收在回看里');
  assert.match(root.querySelector('.sw-drawer').textContent, /回看 · 2 个片段/);
  root.querySelector('[data-focus="imm-drawer-close"]').click();
  assert.equal(root.querySelector('.sw-drawer'), null);
  root.querySelector('[data-focus="immersive"]').click();
  assert.ok(root.querySelector('[data-focus="play-reading"]'), '切回对话式');
  mounted.dispose();
});

test('a stopped segment never re-opens autoplay on its own; it states the reason instead', async () => {
  const initial = snapshot();
  initial.trip.actor = 'fish';
  initial.autoplay = true;
  initial.autonomy = { available: true, enabled: false, remaining: 0, remainingCalls: 0, stop: 'steps', canContinue: true,
    segment: 1, segmentsLeft: 2, limit: { steps: 20, calls: 6 }, reason: '这一趟的自主步数已经用满（20 步）。' };
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  assert.equal(h.calls.some((call) => call.method === 'mode'), false, '不会反复发注定失败的开启请求');
  root.querySelector('[data-focus="nav-play"]').click();
  assert.match(root.textContent, /自主步数已经用满/);
  mounted.dispose();
});

test('public resumable checkpoint exposes a branch button without private graph data', async () => {
  const initial = snapshot(); initial.trip = null;
  initial.memories = [{ id: 'memory-1', title: '旧故事', summary: '实际发生的片段', complete: true,
    checkpoints: [{ id: 'checkpoint-1', resumable: true, revision: 'r1' }], timeline: [], choices: [] }];
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-memories"]').click();
  const fork = root.querySelector('[data-focus="fork-memory-1"]'); assert.ok(fork);
  fork.click(); await flush();
  const call = h.calls.find(call => call.method === 'fork'); assert.ok(call);
  assert.equal(call.payload.memoryId, 'memory-1'); assert.equal(call.payload.checkpointId, 'checkpoint-1');
  assert.match(call.payload.forkToken, /^[A-Za-z0-9_-]{16,80}$/);
  mounted.dispose();
});

test('从回忆开分支后直接跳到出游，不用再自己找', async () => {
  const initial = snapshot(); initial.trip = null;
  initial.memories = [{ id: 'memory-1', title: '旧故事', summary: '实际发生的片段', complete: true,
    checkpoints: [{ id: 'checkpoint-1', resumable: true, revision: 'r1' }], timeline: [], choices: [] }];
  const branch = snapshot().trip; branch.title = '旧故事 · 分支';
  const h = harness(async (method, payload, current) => {
    if (method !== 'fork') return undefined;
    return { ...copy(current), trip: copy(branch) };
  }, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-memories"]').click();
  root.querySelector('[data-focus="fork-memory-1"]').click(); await flush();
  assert.ok(root.querySelector('[data-focus="play-reading"]'), '分支建好后落在出游页');
  assert.match(root.textContent, /旧故事 · 分支/);
  assert.match(root.textContent, /已从已验证检查点创建新 runId/, '分支说明仍在，不需要再点一次');
  mounted.dispose();
});

async function settingsHarness(handler, options = {}) {
  const initial = snapshot();
  if (options.trip === null) initial.trip = null;
  initial.images = { enabled: true, masterOn: true, auto: true, sourceKind: 'plugin', source: '',
    generationAvailable: true, message: '图片开关已开', ...options.images };
  const stored = { dmSaved: false, dmEnabled: options.dmEnabled ?? true, dmUrl: 'https://example.test/v1', dmModel: 'test-model', imageSource: options.images?.source ?? '' };
  const settings = () => ({ ok: true, dm: { saved: stored.dmSaved, supported: true }, dmEnabled: stored.dmEnabled,
    dmUrl: stored.dmUrl, dmModel: stored.dmModel, imageSource: stored.imageSource,
    imageUrl: initial.images.sourceKind === 'comfyui' ? stored.imageSource : '',
    imageMode: initial.images.enabled === false ? 'off' : initial.images.sourceKind === 'comfyui' ? 'comfyui' : 'delegate',
    imageWorkflow: '', nodeLimit: 16, imagesEnabled: initial.images.enabled });
  const h = harness(async (method, payload, current) => {
    const result = await handler?.(method, payload, current);
    if (result !== undefined) return method === 'storySettings' || method === 'saveStorySettings' || method === 'clearStoryKey'
      ? { ...settings(), ...result } : result;
    if (method === 'storySettings') return settings();
    if (method === 'saveStorySettings') {
      if (typeof payload?.apiKey === 'string' && payload.apiKey) stored.dmSaved = true;
      if (typeof payload?.dmEnabled === 'boolean') stored.dmEnabled = payload.dmEnabled;
      if (typeof payload?.apiUrl === 'string') stored.dmUrl = payload.apiUrl;
      if (typeof payload?.model === 'string') stored.dmModel = payload.model;
      if (typeof payload?.imageMode === 'string') {
        initial.images.enabled = payload.imageMode !== 'off';
        initial.images.sourceKind = payload.imageMode === 'comfyui' ? 'comfyui' : 'plugin';
        if (typeof payload.imageSource === 'string') stored.imageSource = payload.imageSource;
      }
      return { ...settings(), dm: { saved: stored.dmSaved, supported: true }, imageWorkflow: payload?.workflow ?? '' };
    }
    if (method === 'clearStoryKey') {
      stored.dmSaved = false;
      return { ...settings(), dm: { saved: false, supported: true }, imageWorkflow: '' };
    }
    if (method === 'saveStoryAutoImages') { current.images.auto = payload.auto; return { ok: true, autoImages: payload.auto }; }
  }, initial);
  h.ctx.language = options.language ?? 'zh';
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-settings"]').click(); await flush();
  const control = (name) => root.querySelector(`[data-focus="settings-${name}"]`);
  const enter = (name, value) => { const input = control(name); assert.ok(input, name); input.value = value; input.dispatchEvent(new Event('input')); return input; };
  return { ...h, root, mounted, control, enter, stored };
}

test('settings page exposes selectors and direct-only controls only in their selected modes', async () => {
  const h = await settingsHarness();
  assert.match(h.root.textContent, /高级设置/);
  assert.ok(h.control('apiKey'), '密钥输入还在');
  assert.ok(h.control('apiUrl'), '外接模式显示接口地址');
  assert.ok(h.control('model'), '外接模式显示模型名');
  assert.ok(h.control('dmMode'), '主持方式选择器显示');
  assert.ok(h.control('imageMode'), '图片来源选择器显示');
  assert.equal(h.root.querySelector('[data-focus="story-node-limit"]'), null, '故事长度不在面板');
  assert.match(h.root.textContent, /配置 → 从0开始的肥鱼大冒险/);
  assert.match(h.root.textContent, /地点册 → 本地插画/);
  assert.doesNotMatch(h.root.textContent, /故事节点上限|生成／委派当前场景图片/);
  assert.equal(h.root.querySelector('.sw-settings-manual'), null, '委派来源不渲染直连设置');
  h.mounted.dispose();
});

test('host-default DM omits the entire external credential group from the rendered settings', async () => {
  const h = await settingsHarness(null, { dmEnabled: false });
  assert.equal(h.root.querySelector('.sw-host-settings').open, false, '高级主持设置默认折叠');
  assert.ok(h.root.querySelector('.sw-host-settings').contains(h.control('dmMode')));
  assert.ok(h.control('dmMode'));
  for (const key of ['apiUrl', 'model', 'apiKey', 'test-dm', 'clear']) {
    assert.equal(h.root.querySelector(`[data-focus="settings-${key}"]`), null, `${key} is not rendered in host mode`);
  }
  h.mounted.dispose();
});

test('image source selector renders the loopback URL and workflow only in direct mode', async () => {
  const h = await settingsHarness();
  assert.equal(h.root.querySelector('[data-focus="settings-imageUrl"]'), null);
  const mode = h.control('imageMode'); mode.value = 'comfyui'; mode.dispatchEvent(new Event('change'));
  assert.ok(h.control('imageUrl'));
  assert.ok(h.control('workflow'));
  mode.value = 'off'; mode.dispatchEvent(new Event('change'));
  assert.equal(h.control('imageUrl'), null);
  assert.equal(h.control('workflow'), null);
  h.mounted.dispose();
});

test('R1 API key is a password, masks on blur/save, and only the key is submitted', async () => {
  const stored = []; const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null, setItem: (...args) => stored.push(args) };
  try {
    const h = await settingsHarness((method, payload) => {
      if (method === 'saveStorySettings') {
        assert.deepEqual(payload, { apiKey: 'offline-test-private-value' });
        return { ok: true, dm: { saved: true, supported: true }, imageWorkflow: '', imagesEnabled: true };
      }
    });
    const key = h.enter('apiKey', 'offline-test-private-value');
    assert.equal(key.getAttribute('type'), 'password');
    assert.equal(h.root.querySelectorAll('.sw-settings-help').length, 1, '只剩一段可展开说明');
    assert.ok(h.root.querySelector('.sw-settings-actions'), '设置动作集中在底部操作条');
    assert.equal(h.root.querySelectorAll('.sw-settings-card-head').length, 1);
    key.dispatchEvent(new Event('blur'));
    assert.equal(key.value, '••••••••');
    h.control('save').click(); await flush();
    const call = h.calls.find((item) => item.method === 'saveStorySettings');
    assert.deepEqual(call.payload, { apiKey: 'offline-test-private-value' });
    assert.equal(key.value, '••••••••'); assert.match(h.root.textContent, /已保存/);
    key.dispatchEvent(new Event('focus')); assert.equal(key.value, '', '重获焦点不回显保存值');
    assert.doesNotMatch(h.root.textContent, /offline-test-private-value/);
    const saveCalls = h.calls.filter((call) => call.method === 'saveStorySettings').length;
    assert.equal(h.control('save').disabled, true, '保存后无修改时操作条安静禁用');
    h.control('save').click(); await flush();
    assert.equal(h.calls.filter((call) => call.method === 'saveStorySettings').length, saveCalls, '无改动时不重发');
    assert.deepEqual(stored, []);
    h.mounted.dispose();
  } finally { globalThis.localStorage = previousStorage; }
});

test('R1 loading failure keeps the masked draft and a retry; clear calls immediately', async () => {
  const read = deferred(); const removal = deferred();
  let firstRead = true;
  const h = await settingsHarness((method) => {
    if (method === 'storySettings' && firstRead) { firstRead = false; return read.promise; }
    if (method === 'clearStoryKey') return removal.promise;
  });
  h.control('dmMode').value = 'external'; h.control('dmMode').dispatchEvent(new Event('change'));
  const key = h.enter('apiKey', 'retry-private-value');
  assert.equal(h.control('save').disabled, true);
  read.reject(new Error('transport must not echo retry-private-value')); await flush();
  assert.match(h.root.textContent, /读取设置失败/);
  assert.doesNotMatch(h.root.textContent, /retry-private-value/);
  h.control('reload').click(); await flush();
  assert.equal(h.control('apiKey'), key);
  h.stored.dmSaved = true;
  await h.mounted.refresh(); await flush();
  h.control('reload').click(); await flush();
  h.control('clear').click();
  assert.equal(h.calls.filter((call) => call.method === 'clearStoryKey').length, 1, '清除按钮立即发请求');
  removal.resolve({ ok: true, dm: { saved: false, supported: true }, imageWorkflow: '', imagesEnabled: true }); await flush();
  assert.equal(h.control('apiKey').value, '');
  assert.match(h.root.textContent, /密钥已立即清除/);
  h.mounted.dispose();
});

test('R1 unsupported encryption disables the key input but keeps the page usable', async () => {
  const h = await settingsHarness((method) => {
    if (method === 'storySettings') return { ok: true, dm: { saved: false, supported: false }, imageSource: '', imageWorkflow: '', nodeLimit: 16, imagesEnabled: true };
  });
  assert.equal(h.control('apiKey').disabled, true);
  assert.match(h.root.textContent, /Windows.*DPAPI/);
  h.mounted.dispose();
});

test('direct source shows the manual image button and custom workflow; delegation hides them', async () => {
  const delegated = await settingsHarness();
  assert.equal(delegated.root.querySelector('.sw-settings-manual'), null);
  delegated.mounted.dispose();

  const direct = await settingsHarness(null, { images: { sourceKind: 'comfyui', enabled: true } });
  assert.ok(direct.root.querySelector('.sw-settings-manual'));
  direct.enter('workflow', '{"1":{"class_type":"CLIPTextEncode","inputs":{"text":"{{prompt}}"}}}');
  direct.control('save').click(); await flush();
  const call = direct.calls.find((item) => item.method === 'saveStorySettings');
  assert.equal(Object.hasOwn(call.payload, 'apiKey'), false, '只改工作流时不再提交密钥');
  assert.match(call.payload.workflow, /\{\{prompt\}\}/);
  direct.mounted.dispose();
});

test('R2 a manual image request never blocks text play and renders only a read-back data URL', async () => {
  const pending = deferred();
  const h = await settingsHarness((method, payload) => {
    if (method === 'storyImage') return pending.promise;
    if (method === 'storyImageRead') { assert.deepEqual(payload, { id: 'image-local-1' }); return { ok: true, image: { dataUrl: 'data:image/png;base64,iVBORw===' } }; }
  }, { images: { sourceKind: 'comfyui' } });
  h.root.querySelector('[data-focus="story-image"]').click();
  assert.equal(h.root.querySelector('[data-focus="story-image"]').disabled, true);
  h.root.querySelector('[data-focus="nav-play"]').click();
  assert.equal(h.root.querySelector('[data-focus="option-follow"]').disabled, false);
  pending.resolve({ ok: true, image: { status: 'ready', imageId: 'image-local-1' } }); await flush(); await flush();
  h.root.querySelector('[data-focus="nav-settings"]').click();
  const image = h.root.querySelector('.sw-generated-image'); assert.ok(image);
  image.dispatchEvent(new Event('error'));
  assert.equal(h.root.querySelector('.sw-generated-image'), null);
  assert.match(h.root.textContent, /图片请求失败/);
  h.mounted.dispose();

  const failed = await settingsHarness((method) => { if (method === 'storyImage') throw new Error('private transport'); }, { images: { sourceKind: 'comfyui' } });
  failed.root.querySelector('[data-focus="story-image"]').click(); await flush();
  assert.match(failed.root.textContent, /图片请求失败.*文字故事照常继续/);
  failed.mounted.dispose();
});

test('R2 a failed regeneration retains the last successfully displayed image', async () => {
  let fail = false;
  const h = await settingsHarness((method) => {
    if (method === 'storyImage') return fail ? { ok: false } : { ok: true, image: { status: 'ready', imageId: 'old-image' } };
    if (method === 'storyImageRead') return { ok: true, image: { dataUrl: 'data:image/png;base64,iVBORw==' } };
  }, { images: { sourceKind: 'comfyui' } });
  h.root.querySelector('[data-focus="story-image"]').click(); await flush(); await flush();
  const previous = h.root.querySelector('.sw-generated-image'); assert.ok(previous);
  fail = true; h.root.querySelector('[data-focus="story-image"]').click(); await flush();
  assert.equal(h.root.querySelector('.sw-generated-image'), previous);
  assert.match(h.root.textContent, /图片请求失败/);
  h.mounted.dispose();
});

test('a partial save reports the saved key and keeps the workflow draft', async () => {
  let partial = true;
  const h = await settingsHarness((method, payload) => {
    if (method === 'storySettings') return { ok: true, dm: { saved: false, supported: true }, imageSource: '', imageWorkflow: '', nodeLimit: 16, imagesEnabled: true };
    if (method === 'saveStorySettings') return partial
      ? { ok: false, partial: 'dm', dm: { saved: true, supported: true }, imageWorkflow: '', error: 'private backend detail' }
      : { ok: true, dm: { saved: true, supported: true }, imageWorkflow: payload.workflow, imagesEnabled: true };
  }, { images: { sourceKind: 'comfyui' } });
  h.enter('apiKey', 'submitted-secret');
  h.enter('workflow', '{"1":{"class_type":"X","inputs":{"text":"{{prompt}}"}}}');
  h.control('save').click(); await flush();
  assert.match(h.root.textContent, /密钥已保存.*工作流没保存/);
  assert.doesNotMatch(h.root.textContent, /submitted-secret|private backend detail/);
  assert.equal(h.control('apiKey').value, '••••••••');
  partial = false; h.control('save').click(); await flush();
  assert.deepEqual(h.calls.filter((call) => call.method === 'saveStorySettings').at(-1).payload, { workflow: '{"1":{"class_type":"X","inputs":{"text":"{{prompt}}"}}}' });
  h.mounted.dispose();
});

test('top-bar auto-image switch sits in sw-top-actions and writes funStoryAutoImages', async () => {
  const h = await settingsHarness();
  const sw = h.root.querySelector('[data-focus="auto-images"]');
  assert.ok(sw);
  assert.ok(h.root.querySelector('.sw-top-actions').contains(sw), '开关在顶栏');
  assert.equal(sw.getAttribute('role'), 'switch');
  assert.equal(sw.getAttribute('aria-checked'), 'true');
  assert.equal(sw.disabled, false);
  sw.click(); await flush();
  const call = h.calls.find((item) => item.method === 'saveStoryAutoImages');
  assert.deepEqual(call.payload, { auto: false });
  assert.equal(h.root.querySelector('[data-focus="auto-images"]').getAttribute('aria-checked'), 'false');
  assert.match(h.root.textContent, /自动配图已关闭/);
  h.mounted.dispose();
});

test('top-bar auto-image switch is disabled with an aria-live reason without a trip or with the master off', async () => {
  const noTrip = await settingsHarness(null, { trip: null });
  const offTrip = noTrip.root.querySelector('[data-focus="auto-images"]');
  assert.equal(offTrip.disabled, true);
  assert.match(noTrip.root.textContent, /有进行中的行程时才能自动准备配图/);
  assert.ok(noTrip.root.querySelector('[aria-live="polite"]'), '禁用原因用 aria-live 说出来');
  noTrip.mounted.dispose();

  const masterOff = await settingsHarness(null, { images: { masterOn: false, enabled: false } });
  const offMaster = masterOff.root.querySelector('[data-focus="auto-images"]');
  assert.equal(offMaster.disabled, true);
  assert.equal(offMaster.getAttribute('aria-checked'), 'false');
  assert.match(masterOff.root.textContent, /剧情图片已关闭/);
  masterOff.mounted.dispose();
});

test('a failed auto-image save rolls back and says so in aria-live', async () => {
  const h = await settingsHarness((method) => method === 'saveStoryAutoImages'
    ? { ok: false, autoImages: true, error: 'disk full' }
    : undefined);
  const sw = h.root.querySelector('[data-focus="auto-images"]');
  assert.equal(sw.getAttribute('aria-checked'), 'true');
  sw.click(); await flush();
  assert.equal(h.root.querySelector('[data-focus="auto-images"]').getAttribute('aria-checked'), 'true', '失败回滚');
  assert.match(h.root.textContent, /没保存成功.*恢复原来的设置/);
  h.mounted.dispose();
});

test('R4 自由场景包表单：切过去填完就能产出 v3 场景包', async () => {
  const initial = snapshot(); initial.catalog = []; initial.trip = null;
  const places = [{ id: 'riverside', name: '江边', areas: ['步道'] }];
  const h = harness((method) => method === 'authorList' ? { ok: true, packs: [], places }
    : method === 'authorImport' ? { ok: true, id: 'user-free' } : undefined, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="stories-write"]').click(); await flush();
  const freeTab = [...root.querySelectorAll('.fun-story-mode-tab')].find((node) => /自由场景包/.test(node.textContent));
  assert.ok(freeTab);
  freeTab.click(); await flush();
  assert.equal(root.querySelector('.fun-story-free-form').getAttribute('aria-label'), '自由场景包表单');
  assert.equal(root.querySelector('.fun-story-free-form').hidden, false);
  assert.equal(root.querySelectorAll('.fun-story-free-group').length, 4);
  const set = (key, value) => {
    const field = root.querySelector(`[data-free-field="${key}"]`);
    assert.ok(field, key);
    field.value = value;
    field.dispatchEvent(new Event('input'));
  };
  set('place', 'riverside');
  set('title', '折潮港的雨夜');
  set('synopsis', '雨夜里的一封信');
  set('author', '本地作者');
  set('genre', '悬疑');
  set('premise', '弄清楚那封信为什么没寄出去');
  set('opening', '雨把港口泡得发亮');
  set('canon', '钟停在 23:40\n写信的人三年前离开了\n潮水在 01:00 漫过栈桥');
  set('cast-name', '看灯人');
  set('loc-name', '栈桥');
  set('fact-initial', '还在邮筒里');
  root.querySelector('.fun-story-free-save').click();
  await flush();
  const call = h.calls.filter((item) => item.method === 'authorImport').at(-1);
  assert.ok(call, '表单保存会走 authorImport');
  const pack = JSON.parse(call.payload.json);
  assert.equal(pack.version, 3);
  assert.equal(pack.metadata.mode, 'free');
  assert.equal(pack.metadata.maxTurns, 20);
  assert.equal(pack.setting.canon.length, 3);
  assert.deepEqual(pack.setting.ends[0].when.all[1], { counter: 'trust', gte: 2 });
  mounted.dispose();
});

test('R4 no-sample empty state enters the full author panel through same-world RPC aliases', async () => {
  const initial = snapshot(); initial.catalog = []; initial.trip = null;
  const h = harness((method) => method === 'authorList' ? { ok: true, packs: [], places: [] } : undefined, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  assert.match(root.textContent, /还没有故事.*编写故事/s);
  assert.doesNotMatch(root.textContent, /样章|漂流信|导入样章/);
  const writing = root.querySelector('[data-details="story-authoring"]');
  assert.equal(writing.open, false, 'writing controls are folded on the first screen');
  writing.open = true;
  writing.querySelector('[data-focus="stories-write"]').click(); await flush();
  assert.equal(h.calls.filter((call) => call.method === 'authorList').length, 1);
  assert.equal(root.querySelector('.fun-story-editor-toggle').getAttribute('aria-expanded'), 'true');
  const modes = root.querySelectorAll('.fun-story-mode-tab');
  assert.equal(modes.length, 3, 'author form offers both story kinds plus file import');
  assert.deepEqual([...modes].map((node) => node.textContent), ['选项式故事', '自由场景包', '从文件导入']);
  const groups = root.querySelectorAll('.fun-story-static-group');
  assert.equal(groups.length, 4, 'author form is divided into four sections');
  assert.equal(groups[0].getAttribute('open'), ''); assert.equal(groups[1].getAttribute('open'), '');
  assert.equal(groups[2].getAttribute('open'), null, 'branches start folded');
  assert.equal(groups[3].getAttribute('open'), null, 'optional time window starts folded');
  assert.ok(root.querySelector('.fun-story-sticky-actions'));
  assert.ok(root.querySelector('.fun-story-group-progress'));
  const draft = root.querySelector('.fun-story-json'); draft.value = 'unfinished'; draft.dispatchEvent(new Event('input'));
  root.querySelector('[data-focus="nav-home"]').click(); root.querySelector('[data-focus="nav-author"]').click();
  assert.equal(root.querySelector('.fun-story-json'), draft); assert.equal(draft.value, 'unfinished');
  assert.equal(h.calls.some((call) => call.method === 'installSample'), false);
  mounted.dispose();
});

test('R1/R2 English copy covers the advanced page, auto-image switch and where things live', async () => {
  const h = await settingsHarness(null, { language: 'en', images: { sourceKind: 'comfyui' } });
  assert.match(h.root.textContent, /Advanced settings/);
  assert.match(h.root.textContent, /Text DM key/);
  assert.match(h.root.textContent, /OpenAI-compatible/);
  assert.match(h.root.textContent, /Configuration → Adventures of Fat Fish from Scratch/);
  assert.match(h.root.textContent, /Place Book → Local artwork/);
  assert.match(h.root.textContent, /Direct image generation/);
  assert.match(h.root.textContent, /DPAPI CurrentUser/);
  assert.equal(h.control('apiKey').getAttribute('type'), 'password');
  assert.equal(h.control('save').textContent, 'Save settings');
  assert.match(h.root.textContent, /Auto images/);
  h.mounted.dispose();
});

test('故事首页在普通出游进行中与暂停时不误报「此刻 · 在家」，并给出准确状态与指引', async () => {
  const cases = [
    {
      name: 'active-outing',
      setup: (initial) => {
        initial.trip = null;
        initial.current = {
          kind: 'outing',
          paused: false,
          placeName: '海洋馆',
          hint: '「海洋馆」有一趟进行中的普通出游，请在「自己去逛 → 此刻去逛」继续或回家收好。',
        };
        initial.conflict = initial.current.hint;
      },
      status: '旅途进行中',
      tag: '住所 · 普通出游中',
      sceneDesc: '当前正在外面出游，这里仅展示住所插画。',
      heading: '正在「海洋馆」普通出游',
      bodyMatch: /自己去逛 → 此刻去逛/,
      actionLabel: '查看作品库',
      primary: false,
    },
    {
      name: 'paused-outing',
      setup: (initial) => {
        initial.trip = null;
        initial.current = {
          kind: 'outing',
          paused: true,
          placeName: '海洋馆',
        };
      },
      status: '等待继续',
      tag: '住所 · 普通出游未完',
      sceneDesc: '外面还有一趟未完的出游，这里仅展示住所插画。',
      heading: '「海洋馆」有未完的普通出游',
      bodyMatch: /请回到「自己去逛 → 此刻去逛」恢复或按已有记录回家。/,
      actionLabel: '查看作品库',
      primary: false,
    },
    {
      name: 'pending-route',
      setup: (initial) => {
        initial.trip = null;
        initial.current = {
          kind: 'route',
          placeName: '植物园',
          hint: '旧联程下一站是「植物园」。请在「自己去逛 → 此刻去逛」选择地点。',
        };
        initial.conflict = initial.current.hint;
      },
      status: '旧联程待续',
      tag: '住所 · 旧联程待续',
      heading: '有一条旧联程还没走完',
      bodyMatch: /植物园/,
      actionLabel: '看看地点与故事',
      primary: false,
    },
  ];
  for (const item of cases) {
    const initial = snapshot();
    item.setup(initial);
    const h = harness(null, initial);
    globalThis.document = h.env.document; globalThis.window = h.env.window;
    const root = document.createElement('div');
    const mounted = mountPanel(root, h.ctx); await flush();
    root.querySelector('[data-focus="nav-home"]').click();
    const hero = root.querySelector('article.sw-card');
    assert.ok(hero, item.name);
    assert.equal(hero.querySelector('.sw-scene').getAttribute('data-resource-slot'), 'home-day', item.name);
    assert.equal(hero.querySelector('.sw-scene-tag').textContent, item.tag, item.name);
    if (item.sceneDesc) assert.equal(hero.querySelector('.sw-scene-label').querySelector('p').textContent, item.sceneDesc, item.name);
    assert.equal(root.querySelector('.sw-status').textContent, item.status, item.name);
    const caption = hero.querySelector('.sw-home-caption');
    assert.equal(caption.querySelector('strong').textContent, item.heading, item.name);
    assert.match(caption.querySelector('p').textContent, item.bodyMatch, item.name);
    assert.doesNotMatch(hero.textContent, /此刻 · 在家|今天，想去哪里走走/, item.name);
    const btn = caption.querySelector('[data-focus="home-primary"]');
    assert.ok(btn, item.name);
    assert.equal(btn.textContent, item.actionLabel, item.name);
    assert.equal(btn.className.includes('sw-btn-primary'), item.primary, item.name);
    assert.equal(root.querySelector('[data-focus="start-letter"]'), null, item.name);
    btn.click();
    assert.equal(root.querySelector('[data-focus="nav-stories"]').getAttribute('aria-current'), 'page', item.name);
    mounted.dispose();
  }
});

test('故事首页在故事进行中、故事暂停与真正空闲时各自显示对应标签、文案和顶栏状态', async () => {
  const cases = [
    {
      name: 'active-story',
      setup: (initial) => {
        initial.trip.state = 'active';
        delete initial.current;
      },
      status: '旅途进行中',
      tag: '住所 · 故事进行中',
      heading: '故事正在进行中',
      body: '傍晚溪边 · 旧木桥',
      actionLabel: '继续这趟故事',
      primary: true,
      targetTab: 'nav-play',
    },
    {
      name: 'paused-story',
      setup: (initial) => {
        initial.trip.state = 'draft';
        initial.trip.step = 'resume';
        delete initial.current;
      },
      status: '等待继续',
      tag: '住所 · 故事等待继续',
      heading: '上次的故事，还在这里',
      body: '傍晚溪边 · 旧木桥',
      actionLabel: '继续这趟故事',
      primary: true,
      targetTab: 'nav-play',
    },
    {
      name: 'idle-home',
      setup: (initial) => {
        initial.trip = null;
        initial.current = null;
        delete initial.conflict;
      },
      status: '欢迎回家',
      tag: '此刻 · 在家',
      heading: '今天，想去哪里走走？',
      body: '选一个地方，亲自出发；也可以让鱼自己走一趟。',
      actionLabel: '看看地点与故事',
      primary: true,
      targetTab: 'nav-stories',
    },
  ];
  for (const item of cases) {
    const initial = snapshot();
    item.setup(initial);
    const h = harness(null, initial);
    globalThis.document = h.env.document; globalThis.window = h.env.window;
    const root = document.createElement('div');
    const mounted = mountPanel(root, h.ctx); await flush();
    root.querySelector('[data-focus="nav-home"]').click();
    const hero = root.querySelector('article.sw-card');
    assert.equal(hero.querySelector('.sw-scene').getAttribute('data-resource-slot'), 'home-day', item.name);
    assert.equal(hero.querySelector('.sw-scene-tag').textContent, item.tag, item.name);
    if (item.sceneDesc) assert.equal(hero.querySelector('.sw-scene-label').querySelector('p').textContent, item.sceneDesc, item.name);
    assert.equal(root.querySelector('.sw-status').textContent, item.status, item.name);
    const caption = hero.querySelector('.sw-home-caption');
    assert.equal(caption.querySelector('strong').textContent, item.heading, item.name);
    assert.equal(caption.querySelector('p').textContent, item.body, item.name);
    const btn = caption.querySelector('[data-focus="home-primary"]');
    assert.ok(btn, item.name);
    assert.equal(btn.textContent, item.actionLabel, item.name);
    assert.equal(btn.className.includes('sw-btn-primary'), item.primary, item.name);
    if (item.name !== 'idle-home') {
      assert.doesNotMatch(hero.textContent, /此刻 · 在家|今天，想去哪里走走/, item.name);
    }
    btn.click();
    assert.equal(root.querySelector(`[data-focus="${item.targetTab}"]`).getAttribute('aria-current'), 'page', item.name);
    mounted.dispose();
  }
});
