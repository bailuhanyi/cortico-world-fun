import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FunWorld } from '../../src/world.js';
import { cleanup } from '../../test/tmp.mjs';
import { createStoryController } from './controller.js';
import { mountPanel } from './webui.js';
import client from './webui.js';
import { validateImageBytes, MAX_IMAGE_BYTES } from './resources.js';
import { STYLES } from './styles.js';
import { previewCall } from '../../tools/notebook-preview-adapter.js';
import { notebookView } from './panel.js';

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
    assert.equal(details.querySelector('summary').textContent, '高级操作');
    assert.match(details.textContent, /批量自演与预算/);
    assert.ok(details.contains(control('author-note')));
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
    const match = /^([a-z][a-z0-9]*)?(?:\.([\w-]+))?(?:\[([\w-]+)(?:="?([^\]"]+)"?)?\])?$/i.exec(selector);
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

test('独立故事可离线开场、暂停后续玩，不改动旧行程或泄漏未发送的草稿', async () => {
  const call = previewCall();
  const fixture = harness((method, payload) => method.startsWith('notebook') ? call(method, payload) : undefined);
  globalThis.document = fixture.env.document; globalThis.window = fixture.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, fixture.ctx);
  const control = (name) => root.querySelector(`[data-focus="nb-${name}"]`);
  const click = async (name) => { control(name).click(); await flush(); };
  const fill = (name, value) => { control(name).value = value; control(name).dispatchEvent(new Event('input')); };
  await flush();
  await click('enter');
  await click('sample');
  await click('choice-0');
  assert.match(root.textContent, /贝壳里传来报站声/);
  fill('say', '未发的草稿');
  await click('pause');
  assert.ok(control('open-1'));
  await click('new');
  await click('create');
  assert.match(root.textContent, /必填/);
  fill('title', '无地点的故事');
  fill('premise', '纸飞机也会说话');
  fill('opening', '鱼捡到一架纸飞机。');
  await click('create');
  assert.equal(control('say').value, '');
  fill('say', '跟它打招呼');
  fill('narration', '纸飞机开心地绕了个圈。');
  await click('send');
  assert.match(root.textContent, /纸飞机开心/);
  await click('pause');
  await click('open-1');
  assert.equal(control('say').value, '未发的草稿');
  assert.doesNotMatch(root.textContent, /纸飞机/);
  await click('choice-1');
  await click('choice-0');
  assert.ok(control('replay'));
  await click('pause');
  await click('exit');
  assert.ok(root.querySelector('[data-focus="stories-continue"]'));
  assert.match(root.querySelector('.sw-notebook-entry').textContent, /无地点的故事/);
  await click('continue');
  assert.match(root.textContent, /纸飞机开心/);
  assert.doesNotMatch(root.textContent, /贝壳里传来报站声/);
  await click('finish');
  await click('pause');
  await click('exit');
  assert.equal(control('continue'), null);
  assert.deepEqual(fixture.calls.filter(({ method }) => !method.startsWith('notebook')).map(({ method }) => method), ['status']);
  mounted.dispose();
});

test('独立故事外接失败后保留输入，等待期间防止重复提交', async () => {
  const reply = deferred();
  const story = { id: 'one', title: '测试', premise: '背景', opening: '开场', turns: [] };
  const fixture = harness((method, input) => {
    if (method === 'notebooks') return { ok: true, story, stamp: 'original', enabled: true, external: true, limit: 20 };
    if (method === 'notebookTurn' && input.mode === 'manual') {
      return { ok: true, story: { ...story, turns: [input] }, stamp: 'next', enabled: true, external: true, limit: 20 };
    }
    if (method === 'notebookTurn') return reply.promise;
  });
  globalThis.document = fixture.env.document; globalThis.window = fixture.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, fixture.ctx);
  const control = (name) => root.querySelector(`[data-focus="nb-${name}"]`);
  await flush();
  control('enter').click(); await flush();
  assert.match(root.textContent, /可能收费/);
  control('say').value = '给鱼折一只纸船';
  control('say').dispatchEvent(new Event('input'));
  control('send').click();
  assert.equal(control('send').disabled, true);
  control('send').click();
  reply.resolve({ ok: false, error: '本次失败' });
  await flush();
  assert.match(root.textContent, /本次失败/);
  assert.equal(control('say').value, '给鱼折一只纸船');
  assert.equal(fixture.calls.filter(({ method }) => method === 'notebookTurn').length, 1);
  assert.equal(fixture.calls.at(-1).options.timeoutMs, 150000);
  control('toggle').click();
  assert.ok(control('narration'));
  control('narration').value = '鱼轻轻捧住纸船。';
  control('narration').dispatchEvent(new Event('input'));
  control('send').click(); await flush();
  assert.equal(control('narration').value, '');
  assert.equal(control('send').textContent, '记下这一回合');
  assert.equal(fixture.calls.filter(({ payload }) => payload?.mode === 'external').length, 1);
  mounted.dispose();
});

test('独立故事在旧行程损坏时仍能进入，恢复窗口不会唤起旧故事自主游玩', async () => {
  const call = previewCall();
  let broken = true;
  const fixture = harness((method, input) => {
    if (method === 'status' && broken) throw new Error('旧行程无法读取');
    if (method.startsWith('notebook')) return call(method, input);
  });
  globalThis.document = fixture.env.document; globalThis.window = fixture.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, fixture.ctx);
  await flush();
  root.querySelector('[data-focus="nb-enter"]').click(); await flush();
  broken = false;
  fixture.current.autoplay = true;
  fixture.current.trip.actor = 'fish';
  document.dispatchEvent(new Event('visibilitychange')); await flush();
  assert.ok(root.querySelector('[data-focus="nb-sample"]'));
  assert.deepEqual(fixture.calls.map(({ method }) => method), ['status', 'notebooks', 'status']);
  mounted.dispose();
});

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

test('专用旁白不受支持时，只在用户确认后才把原句交回主对话', async () => {
  for (const approve of [true, false]) {
    const initial = snapshot();
    initial.narrationMode = 'host';
    Object.assign(initial.trip, { mode: 'free', step: 'say', pending: null });
    const fixture = harness((method, payload) => {
      if (method === 'say' && !payload.acceptChatRisk) return { ok: false, code: 'CHAT_CONSENT' };
    }, initial);
    let prompts = 0;
    fixture.ctx.ui = { confirm: async ({ body }) => {
      prompts++;
      assert.match(body, /聊天和记忆/);
      return approve;
    } };
    const controller = createStoryController(fixture.ctx, () => {}, fixture.env);
    await flush();
    await controller.mutate('say', { say: '沿河寻找。' });
    const sent = fixture.calls.filter(({ method }) => method === 'say');
    assert.equal(sent.length, approve ? 2 : 1);
    assert.equal(prompts, 1);
    if (approve) assert.deepEqual(sent[1].payload, { ...sent[0].payload, acceptChatRisk: true });
    controller.dispose();
  }
});

test('主对话正在推进或已到结局时，刷新不重复唤醒', async () => {
  const initial = snapshot();
  initial.autonomy = { available: true, driver: 'main-chat', enabled: false, remaining: 8 };
  initial.autoplay = true;
  initial.trip.mainChatTurn = true;
  const view = harness(null, initial);
  const controller = createStoryController(view.ctx, () => {}, view.env);
  await flush();
  await controller.refresh();
  view.current.trip.mainChatTurn = false;
  view.current.trip.step = 'close';
  await controller.refresh();
  assert.equal(view.calls.some(({ method }) => method === 'mode'), false);
  controller.dispose();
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
  assert.equal(root.querySelector('[data-focus="nav-home"]'), null);
  const firstTab = root.querySelector('.sw-tabs').querySelector('button');
  assert.equal(firstTab.textContent, '作品库');
  assert.equal(firstTab.getAttribute('aria-current'), 'page');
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
  assert.equal(root.querySelector('[data-details="free-results"]').open, true);
  root.querySelector('[data-focus="participation-duo"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 0);
  assert.ok(root.querySelector('[data-focus="story-filter-reset"]'));
  root.querySelector('[data-focus="story-filter-reset"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 3);
  const search = root.querySelector('[data-focus="story-search"]'); search.value = '溪边'; search.dispatchEvent(new Event('input'));
  assert.equal(root.querySelectorAll('.sw-story-card').length, 2, '标题、简介和地点搜索与筛选共同生效');
  assert.equal(root.querySelector('[data-details="free-results"]').open, true);
  assert.equal(root.querySelector('[data-details="option-results"]').open, true);
  mounted.dispose();
});
test('作品库优先展示可玩的故事，区分内置和自定义，开场限制始终可见', async () => {
  const initial = snapshot(); initial.trip = null;
  initial.catalog.unshift({ ...initial.catalog[0], id: 'unavailable-first', title: '暂不可玩', available: false, problem: '请先完成第一章' });
  Object.assign(initial.catalog[1], { builtin: true, metadata: { author: '小林', release: '1.2', requirements: ['主持'] } });
  const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  const [first, second] = root.querySelectorAll('.sw-story-card');
  assert.ok(first.querySelector('[data-focus="start-letter"]'));
  assert.match(first.textContent, /内置故事/);
  assert.doesNotMatch(first.textContent, /自定义故事/);
  const details = first.querySelector('details');
  assert.equal(details.open, false);
  assert.match(details.textContent, /小林.*1\.2.*溪水绕过旧桥.*主持/);
  assert.match(second.textContent, /自定义故事/);
  assert.equal(second.querySelector('.sw-story-problem').textContent, '请先完成第一章');
  assert.equal(root.querySelector('[data-focus="start-unavailable-first"]'), null);
  root.querySelector('[data-focus="story-mode-available"]').click();
  assert.equal(root.querySelectorAll('.sw-story-card').length, 1);
  assert.ok(root.querySelector('[data-focus="start-letter"]'));
  mounted.dispose();
});
test('只有可阅读的当前故事显示沉浸按钮', async () => {
  const h = harness(); globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  assert.equal(root.querySelector('[data-focus="immersive"]'), null);
  root.querySelector('[data-focus="nav-play"]').click();
  assert.ok(root.querySelector('[data-focus="immersive"]'));
  root.querySelector('[data-focus="nav-stories"]').click();
  assert.equal(root.querySelector('[data-focus="immersive"]'), null);
  mounted.dispose();
});
test('故事阅读区在上翻历史时显示回到底部快捷按钮', async () => {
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
test('足迹仅按完整故事和中途回家筛选，兼容分支搜索、取消和空结果重置', async () => {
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
  const filters = () => root.querySelector('.sw-filter').querySelectorAll('button');
  assert.deepEqual([...filters()].map((item) => item.textContent), ['完整故事', '中途回家']);
  assert.deepEqual([...filters()].map((item) => item.getAttribute('aria-pressed')), ['false', 'false']);
  assert.equal(root.querySelector('[data-focus="memory-branch-canonical"]'), null);
  assert.equal(root.querySelector('[data-focus="filter-all"]'), null);
  filters()[0].click();
  assert.equal(root.querySelectorAll('.sw-memory').length, 1);
  assert.match(root.querySelector('.sw-memory').textContent, /主线暗号甲/);
  filters()[1].click();
  assert.deepEqual([...filters()].map((item) => item.getAttribute('aria-pressed')), ['false', 'true']);
  assert.match(root.querySelector('.sw-memory').textContent, /雨后松针/);
  filters()[1].click();
  assert.equal(root.querySelectorAll('.sw-memory').length, 2);
  const search = root.querySelector('[data-focus="memory-search"]'); search.value = '暗号乙'; search.dispatchEvent(new Event('input'));
  assert.equal(root.querySelectorAll('.sw-memory').length, 1, '按事实摘要搜索到符合的分支记录');
  assert.match(root.querySelector('.sw-memory').textContent, /支线暗号乙/);
  filters()[0].click();
  assert.match(root.querySelector('.sw-memory').textContent, /支线暗号乙/);
  filters()[1].click();
  assert.equal(root.querySelectorAll('.sw-memory').length, 0);
  assert.ok(root.querySelector('[data-focus="memory-filter-reset"]'));
  root.querySelector('[data-focus="memory-filter-reset"]').click();
  assert.equal(root.querySelectorAll('.sw-memory').length, 2);
  assert.deepEqual([...filters()].map((item) => item.getAttribute('aria-pressed')), ['false', 'false']);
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
  const selection = root.querySelector('.sw-story-selection');
  const guide = selection.querySelector('.sw-start-guide');
  assert.ok(guide && selection.childNodes.indexOf(guide) < selection.childNodes.indexOf(option));
  assert.ok(selection.childNodes.indexOf(option) < selection.childNodes.indexOf(free));
  assert.equal(root.querySelector('[data-details="story-host-help"]').open, false);
  assert.match(guide.textContent, /已开启.*宿主接口/);
  assert.match(option.textContent, /自建溪边故事/);
  assert.doesNotMatch(option.textContent, /自由故事已默认开启/);
  assert.equal(root.querySelector('[data-details="story-options"]').open, false);
  assert.ok(root.querySelector('[data-focus="nav-author"]'));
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
test('作品封面加载失败保留地点、文字场景和续玩入口', async () => {
  const initial = snapshot();
  initial.catalog[0].locationArt = { id: 'creek', cover: 'test-cover' };
  const h = harness((method) => method === 'locationCover'
    ? { ok: true, image: { cover: 'test-cover', dataUrl: 'data:image/png;base64,iVBORw==' } } : undefined, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  const image = root.querySelector('img'); assert.ok(image); image.dispatchEvent(new Event('error'));
  assert.equal(root.querySelector('img'), null);
  assert.match(root.querySelector('.sw-scene').textContent, /文字场景.*傍晚溪边/);
  root.querySelector('[data-focus="stories-continue"]').click();
  assert.equal(root.querySelector('[data-focus="option-follow"]').disabled, false);
  mounted.dispose();
});
test('user story endings do not inherit removed sample artwork', async () => {
  for (const [packId, endingNodeId] of [
    ['letter', 'reeds-ending'],
    ['letter', 'bench-ending'],
    ['custom-pack', 'reeds-ending'],
  ]) {
    const initial = snapshot(); initial.trip.packId = packId; initial.trip.complete = true; initial.trip.endingNodeId = endingNodeId; initial.trip.pending = null; initial.trip.step = 'close';
    const h = harness(null, initial); globalThis.document = h.env.document; globalThis.window = h.env.window;
    h.ctx.memo = { get: (_key, _fallback) => 'data:image/png;base64,iVBORw==' };
    const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
    root.querySelector('[data-focus="nav-play"]').click();
    assert.equal(root.querySelector('.sw-scene'), null);
    assert.equal(root.querySelector('.sw-play-picture'), null);
    assert.equal(root.querySelector('img'), null);
    assert.match(root.querySelector('.sw-chapter').textContent, /桥边有一封旧信/);
    assert.equal(root.querySelector('[data-focus="close-complete"]').disabled, false);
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

test('C：回收站满载返回 ok:false 时故事面板展示真实报错，不误提示已移到回收站', async () => {
  const initial = snapshot();
  initial.memories = [{ id: 'memory-full', title: '满载故事', summary: '实际片段', complete: true, endedAt: '2026-12-15T10:50:00+08:00', placeName: '海洋馆', choices: [], timeline: [], checkpoints: [] }];
  const h = harness((method) => {
    if (method === 'deleteMemory') return { ok: false, error: '回收站已满 30 条，请先清理后再试。' };
  }, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  root.querySelector('[data-focus="nav-memories"]').click();
  globalThis.confirm = () => true;
  root.querySelector('[data-focus="delete-memory-full"]').click();
  await flush();
  assert.match(root.textContent, /回收站已满 30 条/);
  assert.doesNotMatch(root.textContent, /已移到回收站，可以在那里恢复/);
  delete globalThis.confirm;
  mounted.dispose();
});

test('同故事最新一次中途回家不遮住完整故事，分类与手动选择分别生效', async () => {
  const initial = snapshot(); initial.trip = null;
  initial.memories = [
    { id: 'memory-branch', packId: 'same-story', canonical: false, title: '同一篇故事', summary: '分支记录', complete: false,
      endedAt: '2026-12-04T12:00:00+08:00', placeName: '山路', choices: [], timeline: [], checkpoints: [] },
    { id: 'memory-main', packId: 'same-story', canonical: true, title: '同一篇故事', summary: '完整：同一篇故事。山路。主线记录', complete: true,
      endedAt: '2026-12-03T13:17:00+08:00', placeName: '山路', choices: [], timeline: [], checkpoints: [] },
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
  assert.equal(select.value, 'memory-main');
  assert.equal(grid.querySelector('.sw-badge'), null);
  assert.match(select.querySelectorAll('option')[1].textContent, /^完整故事/);
  assert.equal(grid.querySelector('.sw-memory-preview').textContent, '主线记录');
  root.querySelector('[data-focus="filter-partial"]').click();
  assert.equal(root.querySelector('.sw-memory').querySelector('.sw-badge').textContent, '中途回家');
  assert.match(root.querySelector('.sw-memory').textContent, /分支记录/);
  root.querySelector('[data-focus="filter-partial"]').click();
  assert.match(root.querySelector('.sw-memory').textContent, /主线记录/);
  const current = root.querySelector('select[data-focus="branch-select-same-story"]');
  current.value = 'memory-branch'; current.dispatchEvent(new Event('change')); await flush();
  assert.equal(root.querySelector('.sw-memory-grid').querySelector('.sw-memory').textContent.includes('分支记录'), true);
  assert.equal(root.querySelector('.sw-memory-grid').querySelector('.sw-memory').textContent.includes('主线记录'), false);
  root.querySelector('[data-focus="filter-complete"]').click();
  assert.match(root.querySelector('.sw-memory').textContent, /主线记录/);
  root.querySelector('[data-focus="filter-complete"]').click();
  assert.match(root.querySelector('.sw-memory').textContent, /分支记录/);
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
  assert.equal(root.querySelector('[data-focus="free-say"]'), null, '说完了就不再收新的一句');
  assert.equal(root.querySelector('[data-details="free-rewrite"]').open, false);
  assert.ok(root.querySelector('[data-focus="free-redo"]'));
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
  assert.equal(card['min-height'], undefined);
  assert.equal(card.overflow, 'visible');
  const reading = declarations('.sw-play .sw-reading');
  assert.equal(reading['min-height'], '104px');
  assert.equal(reading['max-height'], 'clamp(220px,42vh,465px)');
  assert.equal(declarations('.sw-play .sw-reading:has(>.sw-free-log)')['min-height'], 'clamp(220px,34vh,380px)');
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
    'sw-play-head', 'sw-play-context',
    'sw-reading', 'sw-play-action sw-free-compose', 'sw-play-foot',
  ]);
  const reading = root.querySelector('[data-focus="play-reading"]');
  assert.equal(reading.querySelector('.sw-prose').textContent, initial.trip.free.log[0].narration);
  assert.ok(root.querySelector('.sw-dialogue'));
  assert.match(reading.querySelector('.sw-say-player').textContent, /你沿着雾中的小路向前走。/);
  assert.doesNotMatch(reading.textContent, /mist-path|met-a-lan/);
  assert.match(root.querySelector('.sw-advanced').textContent, /mist-path.*met-a-lan/s);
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

test('选项式故事按小说段落阅读，选择区独立，长历史折起', async () => {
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
  assert.equal(root.querySelector('[data-focus="nav-play"]').textContent, '当前故事');
  const novel = root.querySelector('.sw-novel');
  assert.deepEqual(novel.querySelectorAll('.sw-chapter').at(-1).querySelectorAll('.sw-prose').map((element) => element.textContent), initial.trip.events.slice(-3));
  assert.equal(novel.querySelector('.sw-free-log'), null);
  assert.equal(novel.querySelector('[data-details="choice-batch"]').open, false);
  assert.ok(novel.querySelector('.sw-advanced').contains(novel.querySelector('[data-focus="author-note"]')));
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

async function readingHarness(initial, handler) {
  const fixture = harness(handler, initial);
  globalThis.document = fixture.env.document;
  globalThis.window = fixture.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, fixture.ctx);
  await flush();
  const control = (key) => root.querySelector(`[data-focus="${key}"]`);
  control('nav-play').click();
  return { ...fixture, root, control, mounted };
}

function dialogueSnapshot() {
  const initial = snapshot();
  Object.assign(initial.trip, { mode: 'free', formatVersion: 3, step: 'say', pending: null, opening: '灯亮了。',
    free: { turn: 1, maxTurns: 5, turnsLeft: 4, log: [{ turn: 1, say: '看一看。', narration: '鱼说这里亮了。' }] } });
  return initial;
}

test('大字只作用于本次阅读，切换字号不重建输入、不推进故事', async () => {
  const { control, mounted, calls, root } = await readingHarness(dialogueSnapshot());
  const input = control('free-input');
  input.value = '等我读完这一段。';
  input.dispatchEvent(new Event('input'));
  const before = calls.length;
  control('reading-size').click();
  assert.equal(root.querySelector('.sw').getAttribute('data-large'), 'true');
  assert.equal(control('reading-size').getAttribute('aria-pressed'), 'true');
  assert.equal(control('free-input'), input);
  assert.equal(calls.length, before);
  control('immersive').click();
  control('imm-more').click();
  assert.equal(control('reading-size').getAttribute('aria-pressed'), 'true');
  control('reading-size').click();
  assert.equal(root.querySelector('.sw').getAttribute('data-large'), 'false');
  assert.equal(control('free-input').value, '等我读完这一段。');
  assert.equal(calls.length, before);
  mounted.dispose();
});

test('展开作品和搜索栏不出发，刷新保留开合，主对话的记忆提示可见', async () => {
  const initial = snapshot();
  initial.trip = null;
  initial.autonomy.driver = 'main-chat';
  initial.catalog.push({ ...initial.catalog[0], id: 'second', title: '另一封信' });
  const fixture = harness(null, initial);
  globalThis.document = fixture.env.document;
  globalThis.window = fixture.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, fixture.ctx);
  await flush();
  assert.match(root.querySelector('.sw-start-guide').textContent, /日常聊天和记忆/);
  assert.equal(root.querySelectorAll('.sw-featured').length, 1);
  for (const key of ['catalog-filters', 'story-info-second', 'reader-tools']) {
    const detail = root.querySelector(`[data-details="${key}"]`);
    assert.equal(detail.open, false);
    detail.open = true;
    detail.dispatchEvent(new Event('toggle'));
  }
  await mounted.refresh();
  for (const key of ['catalog-filters', 'story-info-second', 'reader-tools']) {
    assert.equal(root.querySelector(`[data-details="${key}"]`).open, true);
  }
  assert.ok(fixture.calls.every(({ method }) => method === 'status'));
  mounted.dispose();
});

test('自由对话按实际来源分行，旁白不拆台词，沉浸回看保留多人顺序', async () => {
  const initial = dialogueSnapshot();
  initial.trip.free.log.push({ turn: 2, from: '鱼', say: '去码头吧。', narration: '水面平静。' },
    { turn: 3, who: '小林、鱼', say: '重复汇总', actions: [{ who: '小林', say: '我来撑船。' }, { who: '鱼', say: '好。' }], narration: '船离岸了。' });
  initial.trip.free.turn = 3;
  const { root, control, calls, mounted } = await readingHarness(initial);
  const lines = (element) => element.querySelectorAll('.sw-free-say').map((line) => line.textContent);
  const expected = ['你看一看。', '鱼去码头吧。', '小林我来撑船。', '鱼好。'];
  assert.deepEqual(lines(root), expected);
  assert.equal(root.querySelectorAll('.sw-say-fish').length, 2);
  assert.equal(root.querySelector('.sw-say-party').textContent, '小林我来撑船。');
  assert.equal(root.querySelector('.sw-narration').textContent, '旁白鱼说这里亮了。');
  assert.equal(root.querySelector('.sw-chapter'), null);
  control('immersive').click();
  assert.deepEqual(lines(root), expected.slice(-2));
  control('imm-history').click();
  assert.deepEqual(lines(root.querySelector('.sw-drawer')), expected);
  assert.deepEqual(calls.map(({ method }) => method), ['status']);
  mounted.dispose();
});

test('未发送的文字跟随本回合，刷新、沉浸、返回和失败不丢失，成功及换篇清空', async () => {
  let fail = true;
  const { control, mounted, calls, current } = await readingHarness(dialogueSnapshot(), (method, payload, data) => {
    if (method !== 'say') return;
    if (fail) return { ok: false, error: '离线测试失败' };
    data.trip.stamp = 'next';
    data.trip.free.turn += 1;
    data.trip.free.log.push({ turn: data.trip.free.turn, say: payload.say, narration: '听见了。' });
    return copy(data);
  });
  control('quick-reply-1').click();
  control('immersive').click();
  assert.equal(control('free-input').value, '问她怎么看');
  assert.equal(control('free-input').getAttribute('maxlength'), '1500');
  control('free-input').value = '等一下。';
  control('free-input').dispatchEvent(new Event('input'));
  await mounted.refresh();
  control('imm-more').click();
  control('play-back').click();
  control('stories-continue').click();
  assert.equal(control('free-input').value, '等一下。');
  assert.ok(calls.every(({ method }) => method === 'status'));
  control('free-say').click(); await flush();
  assert.equal(control('free-input').value, '等一下。');
  assert.equal(calls.filter(({ method }) => method === 'say').length, 1);
  fail = false;
  control('free-say').click(); await flush();
  assert.equal(control('free-input').value, '');
  control('quick-reply-0').click();
  current.trip.id = 'another-story';
  await mounted.refresh();
  assert.equal(control('free-input').value, '');
  mounted.dispose();
});

test('自由故事两种读法都保留受阻原因，禁止继续、发送和重跑', async () => {
  const initial = dialogueSnapshot();
  initial.trip.step = 'blocked';
  initial.trip.blocked = '原地点不可用';
  initial.trip.free.canContinue = true;
  const { root, control, mounted, calls } = await readingHarness(initial);
  for (const mode of ['normal', 'immersive']) {
    if (mode === 'immersive') control('immersive').click();
    assert.match(root.querySelector('.sw-play-main').textContent, /原地点不可用/);
    for (const key of ['free-input', 'free-say', 'free-redo', 'free-segment']) assert.equal(control(key).disabled, true, key);
    if (mode === 'immersive') control('imm-more').click();
    assert.equal(control('free-rewind').disabled, true);
    assert.equal(control('free-close-early').disabled, false);
  }
  assert.deepEqual(calls.map(({ method }) => method), ['status']);
  mounted.dispose();
});

test('自由故事提前结束需要确认，等待确认时换篇不能结束另一篇', async () => {
  const confirmation = deferred();
  const { ctx, root, control, current, mounted, calls } = await readingHarness(dialogueSnapshot());
  ctx.ui = { confirm: () => confirmation.promise };
  control('free-close-early').click();
  assert.equal(calls.some(({ method }) => method === 'close'), false);
  current.trip.id = 'next-story';
  await mounted.refresh();
  confirmation.resolve(true); await flush();
  assert.match(root.textContent, /进度已变化/);
  assert.equal(calls.some(({ method }) => method === 'close'), false);
  mounted.dispose();
});

test('返回作品库先确认关掉自演，失败留在当前故事，成功不结束行程', async () => {
  const initial = snapshot();
  initial.autoplay = true;
  initial.trip.actor = 'owner';
  let fail = true;
  const { control, calls, mounted } = await readingHarness(initial, (method) => {
    if (method === 'mode' && fail) return { ok: false, error: '未关闭' };
  });
  control('play-back').click(); await flush();
  assert.ok(control('option-follow'));
  fail = false;
  control('play-back').click(); await flush();
  assert.ok(control('stories-continue'));
  assert.deepEqual(calls.filter(({ method }) => method === 'mode').map(({ payload }) => payload.enabled), [false, false]);
  assert.equal(calls.some(({ method }) => method === 'close'), false);
  mounted.dispose();
});

test('另一篇故事开始时清除前一篇的收尾提示和沉浸回看', async () => {
  const initial = snapshot();
  initial.trip.step = 'close';
  initial.trip.pending = null;
  const { control, root, current, mounted } = await readingHarness(initial, (method, payload, data) => {
    if (method === 'close') data.trip = null;
  });
  control('close-complete').click(); await flush();
  assert.match(root.textContent, /这趟经历已收进回忆/);
  current.trip = dialogueSnapshot().trip;
  current.trip.id = 'new-story';
  await mounted.refresh();
  assert.doesNotMatch(root.textContent, /这趟经历已收进回忆/);
  control('immersive').click();
  control('imm-history').click();
  assert.ok(root.querySelector('.sw-drawer'));
  current.trip = snapshot().trip;
  await mounted.refresh();
  assert.equal(root.querySelector('.sw-drawer'), null);
  assert.ok(control('option-follow'));
  mounted.dispose();
});

test('沉浸模式不代投鱼的共同决定，票面缺失也不开放投票', async () => {
  const initial = snapshot();
  initial.trip.actor = 'fish';
  initial.trip.pending.actor = 'joint';
  initial.trip.joint = jointPayload({ owner: 'follow' });
  initial.autonomy.canSubstitute = true;
  const { root, control, mounted, calls, current } = await readingHarness(initial);
  control('immersive').click();
  assert.match(root.querySelector('.sw-play-action').textContent, /现在轮到鱼/);
  assert.doesNotMatch(root.querySelector('.sw-play-action').textContent, /现在轮到你了/);
  assert.equal(control('option-follow').disabled, true);
  assert.ok(control('joint-refresh'));
  current.trip.actor = 'owner';
  current.trip.joint = null;
  await mounted.refresh();
  assert.equal(control('option-follow').disabled, true);
  control('option-follow').click();
  assert.equal(calls.some(({ method }) => method === 'choose'), false);
  mounted.dispose();
});

test('有地点封面才配图，解码失败不留插画，迟到的其他地点封面不串场', async () => {
  const pending = deferred();
  const initial = dialogueSnapshot();
  initial.trip.locationArt = { id: 'creek', cover: 'cover' };
  const { root, control, mounted, current, calls } = await readingHarness(initial, (method, payload) => {
    if (method === 'locationCover') return payload.id === 'creek' ? pending.promise
      : { ok: true, image: { cover: 'cover', dataUrl: 'data:image/png;base64,NEW=' } };
  });
  await flush();
  current.trip.locationArt = { id: 'port', cover: 'cover' };
  current.trip.id = 'port-trip';
  await mounted.refresh(); await flush();
  pending.resolve({ ok: true, image: { cover: 'cover', dataUrl: 'data:image/png;base64,OLD=' } }); await flush();
  assert.deepEqual(root.querySelectorAll('img').map((picture) => picture.getAttribute('src')), ['data:image/png;base64,NEW=']);
  root.querySelector('img').dispatchEvent(new Event('error'));
  assert.equal(root.querySelector('img'), null);
  assert.equal(root.querySelector('.sw-scene'), null);
  assert.equal(control('free-say').disabled, false);
  assert.equal(calls.some(({ method }) => method === 'storyImage'), false);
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
  assert.ok(root.querySelector('[data-focus="play-reading"]'), '切回小说阅读');
  mounted.dispose();
});

test('面板沉浸保留宿主，收起管理区，Esc 逐层返回，不额外读写故事', async () => {
  const { root, control, calls, mounted } = await readingHarness(snapshot());
  const shell = root.querySelector('.sw');
  const escape = (options = {}) => shell.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' }, options));
  control('immersive').click();
  assert.equal(root.querySelector('.sw-reader'), shell);
  for (const selector of ['.sw-top', '.sw-tabs', '.sw-bottom-note']) assert.equal(root.querySelector(selector).hidden, true);
  for (const selector of ['.sw-play-head', '.sw-play-context', '.sw-advanced', '.sw-play-foot', '.sw-play-picture']) assert.equal(root.querySelector(selector), null);
  assert.equal(root.querySelector('.sw-imm-place').textContent, '傍晚溪边 · 旧木桥');
  assert.ok(root.querySelector('.sw-imm-divider'));
  assert.equal(control('immersive').getAttribute('aria-label'), '退出沉浸');
  assert.equal(document.activeElement, control('immersive'));
  control('imm-more').click();
  assert.ok(root.querySelector('.sw-drawer').contains(control('play-back')));
  assert.equal(root.querySelector('.sw-imm-stage').getAttribute('inert'), '');
  assert.equal(document.activeElement, control('imm-drawer-close'));
  escape({ isComposing: true });
  assert.ok(root.querySelector('.sw-drawer'));
  escape();
  assert.equal(document.activeElement, control('imm-more'));
  assert.equal(root.querySelector('.sw-drawer'), null);
  control('imm-history').click();
  escape();
  assert.equal(document.activeElement, control('imm-history'));
  escape();
  assert.equal(root.querySelector('.sw-reader'), null);
  assert.equal(document.activeElement, control('immersive'));
  assert.equal(root.querySelector('.sw-tabs').hidden, false);
  assert.ok(control('author-note'));
  assert.deepEqual(calls.map(({ method }) => method), ['status']);
  mounted.dispose();
});

test('仅成功加载的封面进入图景，切换、回看不重复读取，失败仍能正常选择', async () => {
  const initial = snapshot();
  initial.trip.locationArt = { id: 'creek', cover: 'bridge' };
  const { root, control, mounted, calls } = await readingHarness(initial, (method) => {
    if (method === 'locationCover') return { ok: true, image: { cover: 'bridge', dataUrl: 'data:image/png;base64,AQ==' } };
  });
  control('immersive').click();
  await flush();
  const image = root.querySelector('img');
  assert.ok(image);
  assert.equal(root.querySelector('.sw-picture-ready'), null);
  image.dispatchEvent(new Event('load'));
  control('imm-history').click();
  control('imm-drawer-close').click();
  assert.equal(root.querySelector('.sw-picture-ready'), image);
  assert.equal(root.querySelector('.sw-imm').contains(image), true);
  image.dispatchEvent(new Event('error'));
  assert.equal(root.querySelector('.sw-picture-ready'), null);
  assert.ok(root.querySelector('.sw-imm-body'));
  assert.equal(control('option-follow').disabled, false);
  assert.deepEqual(calls.map(({ method }) => method), ['status', 'locationCover']);
  mounted.dispose();
});

test('沉浸自演可直接接管，回看时也可关闭，刷新及接管都不提交选项', async () => {
  for (const review of [false, true]) {
    const initial = snapshot();
    initial.autoplay = true;
    initial.autonomy.enabled = true;
    initial.autonomy.driver = 'main-chat';
    const { control, calls, mounted } = await readingHarness(initial);
    control('immersive').click();
    if (review) control('imm-history').click();
    assert.equal(control('option-follow').disabled, true);
    const prior = calls.length;
    control('imm-takeover').click();
    await flush();
    assert.equal(control('imm-takeover'), null);
    if (review) control('imm-drawer-close').click();
    assert.equal(control('option-follow').disabled, false);
    assert.deepEqual(calls.slice(prior).map(({ method, payload }) => [method, payload.enabled]), [['mode', false]]);
    mounted.dispose();
  }
});

test('沉浸幕内刷新保留滚动，换幕回到开头，暂停后回到可恢复的普通界面', async () => {
  const { control, current, root, mounted } = await readingHarness(snapshot());
  control('immersive').click();
  control('imm-flow').scrollTop = 175;
  await mounted.refresh();
  assert.equal(control('imm-flow').scrollTop, 175);
  current.trip.stamp = 'stamp-2';
  await mounted.refresh();
  assert.equal(control('imm-flow').scrollTop || 0, 0);
  control('imm-more').click();
  current.trip.state = 'draft';
  await mounted.refresh();
  assert.equal(root.querySelector('.sw-reader'), null);
  assert.equal(root.querySelector('.sw-drawer'), null);
  assert.ok(control('resume'));
  assert.ok(control('nav-stories'));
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

test('直连图只在同一行程同一进度显示，迟到的图仅留在设置，不因切换重复取图', async () => {
  for (const timing of ['same', 'advanced', 'different-story', 'missing-ref']) {
    const pending = deferred();
    const { root, calls, current, mounted } = await settingsHarness((method) => {
      if (method === 'storyImage') return pending.promise;
      if (method === 'storyImageRead') return { ok: true, image: { dataUrl: 'data:image/png;base64,iVBORw==' } };
    }, { images: { sourceKind: 'comfyui' } });
    const control = (key) => root.querySelector(`[data-focus="${key}"]`);
    control('story-image').click();
    control('nav-play').click();
    if (timing === 'advanced') current.trip.stamp = 'advanced';
    if (timing === 'different-story') current.trip.id = 'next-trip';
    await mounted.refresh();
    pending.resolve({ ok: true, image: { status: 'ready', imageId: 'mock' },
      sceneRef: timing === 'missing-ref' ? undefined : { tripId: 'trip-1', stamp: 'stamp-1' } });
    await flush();
    assert.equal(Boolean(root.querySelector('.sw-play-illustration')), timing === 'same', timing);
    control('immersive').click();
    assert.equal(Boolean(root.querySelector('.sw-play-illustration')), timing === 'same', timing);
    current.trip.stamp = 'another-step';
    await mounted.refresh();
    assert.equal(root.querySelector('.sw-play-picture'), null);
    control('immersive').click();
    control('nav-settings').click();
    assert.ok(root.querySelector('.sw-generated-image'));
    assert.equal(calls.filter(({ method }) => method === 'storyImageRead').length, 1);
    mounted.dispose();
  }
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
  assert.equal(sw.getAttribute('aria-label'), '自动请鱼配图');
  assert.match(h.root.textContent, /由主对话决定是否绘制/);
  assert.match(h.root.textContent, /手账无法确认是否出图/);
  assert.equal(sw.getAttribute('aria-checked'), 'true');
  assert.equal(sw.disabled, false);
  sw.click(); await flush();
  const call = h.calls.find((item) => item.method === 'saveStoryAutoImages');
  assert.deepEqual(call.payload, { auto: false });
  assert.equal(h.root.querySelector('[data-focus="auto-images"]').getAttribute('aria-checked'), 'false');
  assert.match(h.root.textContent, /已关闭配图请求/);
  h.mounted.dispose();
});

test('top-bar auto-image switch is disabled with an aria-live reason without a trip or with the master off', async () => {
  const noTrip = await settingsHarness(null, { trip: null });
  const offTrip = noTrip.root.querySelector('[data-focus="auto-images"]');
  assert.equal(offTrip.disabled, true);
  assert.match(noTrip.root.textContent, /故事进行中才能自动请鱼配图/);
  assert.ok(noTrip.root.querySelector('[aria-live="polite"]'), '禁用原因用 aria-live 说出来');
  noTrip.mounted.dispose();

  const masterOff = await settingsHarness(null, { images: { masterOn: false, enabled: false } });
  const offMaster = masterOff.root.querySelector('[data-focus="auto-images"]');
  assert.equal(offMaster.disabled, true);
  assert.equal(offMaster.getAttribute('aria-checked'), 'false');
  assert.match(masterOff.root.textContent, /剧情图片已关闭/);
  masterOff.mounted.dispose();
});

test('配图开关只报告请求状态，本机直连不会显示成自动出图', async () => {
  for (const [delivery, message] of [['pending', /正在发送配图请求/], ['delivered', /已发给主对话，出图未确认/],
    ['fallback', /未送达/], ['shown', /已提醒一次/]]) {
    const view = await settingsHarness(null, { images: { delivery } });
    assert.match(view.root.querySelector('.sw-top-switch-note').textContent, message);
    view.mounted.dispose();
  }
  const view = await settingsHarness(null, { images: { sourceKind: 'comfyui' } });
  const toggle = view.root.querySelector('[data-focus="auto-images"]');
  assert.equal(toggle.disabled, true);
  assert.equal(toggle.getAttribute('aria-checked'), 'false');
  assert.match(view.root.textContent, /本机直连仅支持手动出图/);
  assert.ok(view.root.querySelector('[data-focus="story-image"]'));
  view.mounted.dispose();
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


test('R4 empty state opens free-story first; other author modes load only on demand', async () => {
  const initial = snapshot(); initial.catalog = []; initial.trip = null;
  const h = harness((method) => method === 'authorList' ? { ok: true, packs: [], places: [] } : undefined, initial);
  globalThis.document = h.env.document; globalThis.window = h.env.window;
  const root = document.createElement('div'); const mounted = mountPanel(root, h.ctx); await flush();
  assert.match(root.textContent, /还没有故事.*创作与导入/s);
  assert.doesNotMatch(root.textContent, /样章|漂流信|导入样章/);
  assert.equal(root.querySelector('.fun-story-authoring'), null);
  root.querySelector('[data-focus="stories-empty-write"]').click(); await flush();
  assert.equal(h.calls.filter((call) => call.method === 'authorList').length, 0, 'free story has no place binding');
  assert.equal(root.querySelector('.fun-story-editor-toggle'), null);
  assert.equal(root.querySelector('.fun-story-new'), null);
  const modes = root.querySelectorAll('.fun-story-mode-tab');
  assert.equal(modes.length, 3, 'unified authoring offers three entry points');
  assert.deepEqual([...modes].map((node) => node.textContent), ['快速开场', 'AI 编写规则', '从文件导入']);
  modes[1].click(); await flush();
  assert.equal(h.calls.filter(call => call.method === 'authorList').length, 0);
  assert.ok(root.querySelector('.fun-story-guides'));
  modes[2].click(); await flush();
  assert.equal(h.calls.filter(call => call.method === 'authorList').length, 1);
  const draft = root.querySelector('.fun-story-json'); draft.value = 'unfinished'; draft.dispatchEvent(new Event('input'));
  root.querySelector('[data-focus="nav-stories"]').click(); root.querySelector('[data-focus="nav-author"]').click();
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

test('作品库为普通出游和旧联程保留唯一指引，不开放重复出发', async () => {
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
      status: '普通出游中',
      bodyMatch: /海洋馆.*自己去逛 → 此刻去逛.*继续/,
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
      status: '普通出游未完',
      bodyMatch: /海洋馆.*自己去逛 → 此刻去逛.*恢复/,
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
        initial.conflict = '还有一条旧联程，请用 fun_go 选择地点。';
      },
      status: '旧联程待续',
      bodyMatch: /植物园.*自己去逛 → 此刻去逛/,
    },
  ];
  for (const item of cases) {
    const initial = snapshot();
    item.setup(initial);
    const h = harness(null, initial);
    globalThis.document = h.env.document; globalThis.window = h.env.window;
    const root = document.createElement('div');
    const mounted = mountPanel(root, h.ctx); await flush();
    assert.equal(root.querySelector('.sw-status').textContent, item.status, item.name);
    assert.equal(root.querySelectorAll('.sw-notice').length, 1, item.name);
    assert.match(root.querySelector('.sw-notice').textContent, item.bodyMatch, item.name);
    assert.doesNotMatch(root.textContent, /此刻 · 在家|欢迎回家|fun_go/, item.name);
    assert.equal(root.querySelector('[data-focus="stories-continue"]'), null, item.name);
    assert.equal(root.querySelector('[data-focus="start-letter"]'), null, item.name);
    assert.ok(root.querySelector('[data-focus="nb-enter"]'), item.name);
    root.querySelector('[data-focus="story-mode-available"]').click();
    assert.equal(root.querySelectorAll('.sw-story-card').length, 0, item.name);
    assert.match(root.textContent, /当前行程尚未结束/);
    root.querySelector('[data-focus="nav-play"]').click();
    assert.ok(root.querySelector('[data-focus="refresh-outing"]'));
    assert.deepEqual(h.calls.map(({ method }) => method), ['status']);
    mounted.dispose();
  }
});

test('作品库置顶真实未完进度，筛选和打开详情不推进故事', async () => {
  const cases = [
    { trip: { choices: [{ label: '看一看' }] }, status: '故事进行中', info: /已选 1 次/, action: '继续故事' },
    { trip: { state: 'draft', step: 'resume', mode: 'free', free: { turn: 2 } }, status: '已暂停', info: /已玩 2 回合/, action: '查看进度' },
    { trip: { step: 'close', complete: true, pending: null }, status: '等待收尾', info: /等待收尾/, action: '查看进度' },
    { trip: { state: 'draft', canResume: false, blocked: '地点已失效' }, status: '暂时受阻', info: /地点已失效/, action: '查看进度' },
  ];
  for (const item of cases) {
    const initial = snapshot();
    Object.assign(initial.trip, item.trip);
    const fixture = harness(null, initial);
    globalThis.document = fixture.env.document; globalThis.window = fixture.env.window;
    const root = document.createElement('div');
    const mounted = mountPanel(root, fixture.ctx); await flush();
    const topStory = root.querySelector('.sw-current-story');
    assert.equal(root.querySelector('.sw-library').childNodes[0], topStory);
    assert.equal(root.querySelector('.sw-status').textContent, item.status);
    assert.equal(topStory.querySelector('small').textContent, item.status);
    assert.match(topStory.textContent, /溪边的漂流信.*傍晚溪边 · 旧木桥/);
    assert.match(topStory.textContent, item.info);
    assert.equal(root.querySelector('[data-focus="start-letter"]'), null);
    root.querySelector('[data-focus="story-mode-available"]').click();
    assert.equal(root.querySelector('.sw-story-card'), null);
    const open = root.querySelector('[data-focus="stories-continue"]');
    assert.equal(open.textContent, item.action);
    open.click();
    assert.equal(root.querySelector('[data-focus="nav-play"]').getAttribute('aria-current'), 'page');
    if (item.trip.canResume === false) assert.equal(root.querySelector('[data-focus="resume"]'), null);
    assert.deepEqual(fixture.calls.map(({ method }) => method), ['status']);
    mounted.dispose();
  }
});

test('空闲时不显示续玩，行程信息不完整时仍保留指引并阻止开新故事', async () => {
  for (const extra of [{}, { conflict: '数据待核对' }, { current: { kind: 'story', paused: true } }]) {
    const fixture = harness(null, { ...snapshot(), trip: null, ...extra });
    globalThis.document = fixture.env.document; globalThis.window = fixture.env.window;
    const root = document.createElement('div');
    const mounted = mountPanel(root, fixture.ctx); await flush();
    assert.equal(root.querySelector('.sw-current-story'), null);
    assert.equal(root.querySelector('[data-focus="stories-continue"]'), null);
    assert.equal(root.querySelector('[data-focus="nb-continue"]'), null);
    if (extra.conflict || extra.current) {
      assert.match(root.querySelector('.sw-notice').textContent, /数据待核对|请刷新行程/);
      assert.equal(root.querySelector('[data-focus="start-letter"]'), null);
    } else {
      assert.equal(root.querySelector('.sw-status'), null);
      assert.ok(root.querySelector('[data-focus="start-letter"]'));
    }
    assert.deepEqual(fixture.calls.map(({ method }) => method), ['status']);
    mounted.dispose();
  }
});

function notebookFixture(overrides = {}) {
  return {
    ok: true, enabled: true, external: true, limit: 20, stamp: 'stamp-0',
    story: { id: 'story-1', title: '测试故事', premise: '背景', opening: '开场', rules: '', sample: false, turns: [] },
    ...overrides,
  };
}

async function openNotebookView(reply, preview = false) {
  const env = environment();
  globalThis.document = env.document;
  globalThis.window = env.window;
  const calls = [];
  const root = document.createElement('div');
  const view = notebookView(async (method, payload, options) => {
    calls.push({ method, payload: copy(payload), options });
    return typeof reply === 'function' ? reply(method, payload, calls) : copy(reply);
  }, null, preview);
  root.appendChild(view.root);
  await view.open();
  return { root, calls, view, env };
}

async function openFormalNotebook(reply) {
  const fixture = harness((method, payload) => method.startsWith('notebook') ? reply(method, payload, fixture.calls) : undefined);
  globalThis.document = fixture.env.document;
  globalThis.window = fixture.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, fixture.ctx);
  await flush();
  root.querySelector('[data-focus="nb-enter"]').click();
  await flush();
  return { ...fixture, root, mounted, control: (name) => root.querySelector(`[data-focus="${name.startsWith('nb-') ? name : `nb-${name}`}"]`) };
}

const setNotebookField = (control, value) => {
  control.value = value;
  control.dispatchEvent(new Event('input'));
};

test('独立故事完结后只回看，恢复接写取回本页草稿，完结操作不发送文字', async () => {
  const { root, calls } = await openNotebookView(previewCall(), true);
  const control = (name) => root.querySelector(`[data-focus="nb-${name}"]`);
  const click = async (name) => { control(name).click(); await flush(); };
  await click('new');
  setNotebookField(control('title'), '夜车');
  setNotebookField(control('premise'), '雨停了。');
  setNotebookField(control('opening'), '鱼打开车窗。');
  await click('create');
  setNotebookField(control('say'), '看看窗外');
  setNotebookField(control('narration'), '灯光映在水面上。');
  await click('send');
  setNotebookField(control('say'), '没发送的动作');
  setNotebookField(control('narration'), '没发送的旁白');
  await click('pause');
  assert.equal(control('open-1').textContent, '继续');
  await click('open-1');
  await click('finish');
  assert.equal(control('send'), null);
  assert.match(root.textContent, /故事已完结/);
  await click('pause');
  assert.equal(control('open-1').textContent, '回看');
  assert.match(root.textContent, /已完结/);
  await click('open-1');
  assert.match(root.querySelector('.nb-reading').textContent, /鱼打开车窗。看看窗外灯光映在水面上。/);
  assert.equal(control('say'), null);
  await click('reopen');
  assert.equal(control('say').value, '没发送的动作');
  assert.equal(control('narration').value, '没发送的旁白');
  assert.deepEqual(calls.filter(({ method }) => method === 'notebookFinish').map(({ payload }) => payload),
    [{ id: '1', stamp: 1, finished: true }, { id: '1', stamp: 2, finished: false }]);
  assert.equal(calls.filter(({ method }) => method === 'notebookTurn').length, 1);
  assert.doesNotMatch(JSON.stringify(calls), /没发送/);
  await click('send');
  assert.match(root.querySelector('.nb-reading').textContent, /没发送的动作没发送的旁白/);
  await click('pause');
  await click('sample');
  assert.equal(control('finish'), null);
});

test('独立故事面板通过 World 实际路由连续接写与回看，隔离能力撤销后不转发', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'fun-notebook-ui-'));
  const requests = [];
  const cognition = {
    storyRoleIsolation: 'persona-only-v1',
    request: () => {
      requests.push('鱼');
      return { text: JSON.stringify({ say: '你听，这里有海浪声。', reason: '只有角色知道的想法' }) };
    },
  };
  const world = new FunWorld({
    dataDir, cfg: { funStoryFree: true, funStoryDM: true },
    storySecretsFactory: () => ({
      status: { available: true }, load: async () => ({}), legacyEndpoint: async () => ({}),
      cognition: () => ({ storyDmDirect: true, request: () => {
        requests.push('旁白');
        return { text: JSON.stringify({ narration: '不远处，一盏灯在雾里亮了起来。' }) };
      } }),
    }),
  });
  cleanup(context, dataDir, world);
  await world.start({ cognition });
  let pending;
  const view = await openNotebookView((method, input) => {
    pending = world.webUi().invoke('story', method, [input]);
    return pending;
  });
  const control = (name) => view.root.querySelector(`[data-focus="nb-${name}"]`);
  const click = async (name) => {
    control(name).click();
    await pending;
    await flush();
  };
  await click('new');
  setNotebookField(control('title'), '雾里');
  setNotebookField(control('premise'), '码头');
  setNotebookField(control('opening'), '天黑了。');
  await click('create');
  const { story } = await pending;
  assert.equal(control('mode-manual').getAttribute('aria-pressed'), 'true');
  await click('mode-companion');
  setNotebookField(control('say'), '听一听。');
  assert.deepEqual(requests, []);
  await click('send');
  assert.deepEqual(requests, ['鱼', '旁白']);
  await click('pause');
  await click(`open-${story.id}`);
  assert.match(view.root.querySelector('.nb-reading').textContent, /你听一听。鱼你听.*旁白不远处/);
  assert.doesNotMatch(view.root.textContent, /只有角色知道的想法/);
  delete cognition.storyRoleIsolation;
  setNotebookField(control('say'), '沿着灯光走。');
  await click('send');
  assert.equal(control('send').disabled, true);
  assert.equal(control('say').value, '沿着灯光走。');
  assert.ok(view.root.querySelector('.nb-mode-alert'));
  assert.deepEqual(requests, ['鱼', '旁白']);
});

test('独立故事能力门禁拒绝缺失、异常、不匹配、短篇、满回合与关闭状态', async () => {
  const invalid = [
    { external: true },
    { companion: { available: false, simulated: false } },
    { companion: null },
    { companion: { available: 'true', simulated: false } },
    { companion: { available: true } },
    { companion: { available: true, simulated: 'false' } },
  ];
  for (const capability of invalid) {
    const h = await openNotebookView(notebookFixture(capability), false);
    assert.equal(h.root.querySelector('[data-focus="nb-mode-companion"]'), null);
    assert.ok(h.root.querySelector('[data-focus="nb-mode-manual"]'));
    assert.ok(h.root.querySelector('[data-focus="nb-mode-external"]'));
    assert.equal(h.calls.filter(({ method }) => method === 'notebookTurn').length, 0);
  }
  for (const [preview, simulated] of [[false, true], [true, false]]) {
    const h = await openNotebookView(notebookFixture({ companion: { available: true, simulated } }), preview);
    assert.equal(h.root.querySelector('[data-focus="nb-mode-companion"]'), null);
  }
  for (const invalid of [{ limit: 2.5 }, { story: { ...notebookFixture().story, sample: undefined } }]) {
    const view = await openNotebookView(notebookFixture({ companion: { available: true, simulated: false }, ...invalid }));
    assert.equal(view.root.querySelector('[data-focus="nb-mode-companion"]'), null);
  }
  const sampleStory = previewCall({ simulateCompanion: true })('notebookCreate', { sample: true }).story;
  for (const preview of [false, true]) {
    const h = await openNotebookView(notebookFixture({ companion: { available: true, simulated: preview }, story: sampleStory }), preview);
    assert.equal(h.root.querySelector('[data-focus="nb-mode-companion"]'), null);
    assert.ok(h.root.querySelector('[data-focus="nb-choice-0"]'));
  }
  for (const state of [
    notebookFixture({ companion: { available: true, simulated: false }, story: { ...notebookFixture().story, turns: Array(20).fill({ mode: 'manual', say: '旧正文', narration: '旧场景' }) } }),
    notebookFixture({ companion: { available: true, simulated: false }, enabled: false }),
  ]) {
    const h = await openNotebookView(state);
    assert.equal(h.root.querySelector('[data-focus="nb-mode-companion"]'), null);
    assert.equal(h.root.querySelector('[data-focus="nb-say"]'), null);
    assert.equal(h.root.querySelector('[data-focus="nb-send"]'), null);
    assert.match(h.root.textContent, /开场|旧正文/);
  }
  const legacy = await openNotebookView((method, payload) => {
    if (method === 'notebooks') return notebookFixture({ external: true });
    if (method === 'notebookTurn') {
      return notebookFixture({
        external: true, stamp: `stamp-${payload.mode}`,
        story: { ...notebookFixture().story, turns: [{ mode: payload.mode, say: payload.say, narration: payload.narration || '外接续写' }] },
      });
    }
  }, false);
  assert.equal(legacy.root.querySelector('[data-focus="nb-mode-companion"]'), null);
  assert.ok(legacy.root.querySelector('[data-focus="nb-toggle"]'));
  setNotebookField(legacy.root.querySelector('[data-focus="nb-say"]'), '走原外接');
  legacy.root.querySelector('[data-focus="nb-send"]').click(); await flush();
  legacy.root.querySelector('[data-focus="nb-toggle"]').click();
  setNotebookField(legacy.root.querySelector('[data-focus="nb-say"]'), '走原手动');
  setNotebookField(legacy.root.querySelector('[data-focus="nb-narration"]'), '手动场景');
  legacy.root.querySelector('[data-focus="nb-send"]').click(); await flush();
  assert.deepEqual(legacy.calls.filter(({ method }) => method === 'notebookTurn').map(({ payload }) => payload.mode), ['external', 'manual']);
});

test('独立故事正式模式需显式选择、严格白名单提交并阻止重复请求', async () => {
  const pending = deferred();
  let response = notebookFixture({ stamp: 0, companion: { available: true, simulated: false } });
  const h = await openFormalNotebook((method) => method === 'notebooks' ? copy(response) : pending.promise);
  assert.notEqual(h.control('nb-mode-companion')?.getAttribute('aria-pressed'), 'true');
  h.control('nb-mode-manual').click();
  setNotebookField(h.control('narration'), '不该上传的旁白草稿');
  assert.equal(h.calls.filter(({ method }) => method === 'notebookTurn').length, 0);
  h.control('nb-mode-companion').click();
  assert.equal(h.root.querySelector('[data-focus="nb-narration"]'), null);
  assert.match(h.root.textContent, /当前故事的公开内容.*鱼的公开回应.*最多两次模型请求.*可能收费/);
  setNotebookField(h.control('say'), '请看看这封信');
  h.control('send').click();
  assert.equal(h.control('send').disabled, true);
  h.control('send').click();
  const sent = h.calls.filter(({ method }) => method === 'notebookTurn');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].options.timeoutMs, 150000);
  assert.deepEqual(Object.keys(sent[0].payload).sort(), ['id', 'mode', 'say', 'stamp']);
  assert.equal(sent[0].payload.stamp, 0);
  assert.equal(sent[0].payload.mode, 'companion');
  response = notebookFixture({ stamp: 1, companion: { available: true, simulated: false }, story: { ...notebookFixture().story, turns: [{ mode: 'companion', say: '请看看这封信', fishSay: '我陪你看', narration: '窗外亮了' }] } });
  pending.resolve(copy(response));
  await flush(); await flush();
  assert.match(h.root.textContent, /窗外亮了/);
  assert.equal(h.control('send').disabled, false);
  h.mounted.dispose();
});

test('独立故事混排按三方顺序展示纯文本并在关闭能力后完整回看', async () => {
  const oldTurn = { mode: 'manual', say: '旧玩家内容', narration: '旧旁白', fishSay: '旧回合不应拆出' };
  const injected = '<img src=x onerror=alert(1)>';
  let state = notebookFixture({ stamp: 'before', companion: { available: true, simulated: false }, story: { ...notebookFixture().story, turns: [oldTurn] } });
  let listMode = false;
  const h = await openFormalNotebook((method, payload) => {
    if (method === 'notebooks') return payload.id ? copy(state) : listMode
      ? { ...state, story: undefined, items: [{ id: state.story.id, title: state.story.title, turn: state.story.turns.length, updated: 0 }] }
      : copy(state);
    if (method === 'notebookTurn') {
      state = notebookFixture({ stamp: 'after', companion: { available: true, simulated: false }, story: { ...state.story, turns: [...state.story.turns, { mode: 'companion', say: injected, fishSay: '鱼的公开回应', narration: '新的旁白', reason: '私有推理绝不展示', privateMemory: '禁止泄露的记忆' }] } });
      return copy(state);
    }
  });
  h.control('nb-mode-companion').click();
  setNotebookField(h.control('say'), injected);
  h.control('send').click(); await flush(); await flush();
  const reading = h.root.querySelector('.nb-reading');
  const oldBlock = reading.querySelectorAll('.nb-player');
  assert.equal(oldBlock[0].textContent, '旧玩家内容');
  assert.equal(reading.querySelectorAll('.nb-fish').length, 1);
  assert.doesNotMatch(reading.textContent, /旧回合不应拆出/);
  const companion = reading.querySelector('.nb-turn-companion');
  assert.ok(companion);
  assert.deepEqual(companion.childNodes.map((node) => node.className), ['nb-player', 'nb-fish', 'nb-narration']);
  assert.match(companion.textContent, /你.*鱼.*旁白/s);
  assert.doesNotMatch(h.root.textContent, /私有推理绝不展示|禁止泄露的记忆/);
  assert.equal(reading.querySelectorAll('img').length, 0);
  assert.ok(reading.textContent.includes(injected));
  for (const update of [
    { companion: { available: false, simulated: false } },
    { enabled: false },
  ]) {
    listMode = true;
    h.control('pause').click(); await flush();
    state = { ...state, ...update };
    h.control('open-story-1').click(); await flush();
    listMode = false;
    const reopened = h.root.querySelector('.nb-reading');
    assert.equal(reopened.querySelectorAll('.nb-turn-companion').length, 1);
    assert.equal(reopened.querySelectorAll('.nb-player').length, 2);
    assert.equal(reopened.querySelector('.nb-turn-companion').querySelectorAll('.nb-fish').length, 1);
    assert.ok(reopened.textContent.includes(injected));
    assert.match(reopened.textContent, /鱼.*鱼的公开回应.*旁白.*新的旁白/s);
  }
  h.mounted.dispose();
});

test('独立故事模拟演示适配器默认隔离并支持两条稳定分支与完整三回合验收', async () => {
  const standard = previewCall();
  const standardState = await standard('notebooks', {});
  assert.equal(Object.hasOwn(standardState, 'companion'), false);
  const standardStory = await standard('notebookCreate', { title: '默认模式', premise: '背景', opening: '开场' });
  assert.throws(() => standard('notebookTurn', { id: standardStory.story.id, stamp: standardStory.stamp, mode: 'companion', say: '开始' }), /可用的续写方式/);

  const demo = previewCall({ simulateCompanion: true });
  const h = await openNotebookView((method, payload) => demo(method, payload), true);
  assert.match(h.root.textContent, /离线模拟 · 预写回应 · 不调用模型/);
  assert.match(h.root.textContent, /云上邮局|雨夜特快|新建故事/);
  h.root.querySelector('[data-focus="nb-open-cloud-post"]')?.click();
  await flush();
  assert.ok(h.root.querySelector('[data-focus="nb-mode-companion"]'));
  const beforeSelect = h.calls.filter(({ method }) => method === 'notebookTurn').length;
  h.root.querySelector('[data-focus="nb-mode-companion"]').click();
  assert.equal(h.calls.filter(({ method }) => method === 'notebookTurn').length, beforeSelect);
  const play = async (text) => {
    setNotebookField(h.root.querySelector('[data-focus="nb-say"]'), text);
    h.root.querySelector('[data-focus="nb-send"]').click(); await flush(); await flush();
  };
  await play('直接拆开看看');
  assert.match(h.root.textContent, /鱼.*等一下嘛/);
  h.root.querySelector('[data-focus="nb-pause"]').click(); await flush();
  h.root.querySelector('[data-focus="nb-new"]').click();
  assert.match(h.root.textContent, /离线模拟 · 预写回应 · 不调用模型/);
  for (const [key, value] of [['title', '另一篇'], ['premise', '另一段背景'], ['opening', '另一段开场']]) setNotebookField(h.root.querySelector(`[data-focus="nb-${key}"]`), value);
  h.root.querySelector('[data-focus="nb-create"]').click(); await flush(); await flush();
  assert.match(h.root.textContent, /离线模拟 · 预写回应 · 不调用模型/);
  assert.equal(h.root.querySelector('[data-focus="nb-mode-companion"]')?.getAttribute('aria-pressed'), 'false');
  assert.equal(h.root.querySelector('[data-focus="nb-say"]').value, '');
  h.root.querySelector('[data-focus="nb-pause"]').click(); await flush();
  h.root.querySelector('[data-focus="nb-sample"]').click(); await flush();
  assert.equal(h.root.querySelector('[data-focus="nb-mode-companion"]'), null);
  assert.ok(h.root.querySelector('[data-focus="nb-choice-0"]'));
  h.root.querySelector('[data-focus="nb-pause"]').click(); await flush();
  h.root.querySelector('[data-focus="nb-open-cloud-post"]').click(); await flush();
  assert.match(h.root.textContent, /离线模拟 · 预写回应 · 不调用模型/);
  await play('继续读一读'); await play('把信纸抽出来');
  assert.match(h.root.textContent, /演示已完成/);
  assert.match(h.root.textContent, /离线模拟 3 \/ 3 回合/);
  assert.equal(h.root.querySelector('[data-focus="nb-send"]').disabled, true);
  const finished = h.root.querySelector('.nb-reading').textContent;
  await play('再看第四轮');
  assert.equal(h.root.querySelector('.nb-reading').textContent, finished);
  assert.match(h.root.textContent, /本篇的 3 轮离线模拟演示已结束/);
  const fourth = demo('notebookTurn', { id: 'cloud-post', stamp: 3, mode: 'companion', say: '第四轮' });
  assert.equal(fourth.ok, false);
  assert.match(fourth.error, /演示已结束/);
  h.root.querySelector('[data-focus="nb-mode-manual"]').click();
  assert.equal(h.root.querySelector('[data-focus="nb-say"]').value, '再看第四轮');
  assert.equal(h.root.querySelector('[data-focus="nb-send"]').disabled, false);
  h.view.root.remove();

  const branchResult = async (firstSay) => {
    const call = previewCall({ simulateCompanion: true });
    const initial = await call('notebooks', {});
    const story = initial.items.find((item) => item.id === 'cloud-post');
    const opened = await call('notebooks', { id: story.id });
    assert.equal(opened.story.turns.length, 0);
    const reply = await call('notebookTurn', { id: story.id, stamp: 0, mode: 'companion', say: firstSay });
    return reply.story.turns.at(-1);
  };
  const openA = await branchResult('直接拆开看看');
  const waitB = await branchResult('先等一等');
  assert.notEqual(openA.fishSay, waitB.fishSay);
  assert.notEqual(openA.narration, waitB.narration);
  assert.deepEqual(await branchResult('直接拆开看看'), openA);
  assert.deepEqual(await branchResult('先等一等'), waitB);
});

test('独立故事先等再选，明确不拆和决定拆信走不同分支', () => {
  const second = (say) => {
    const call = previewCall({ simulateCompanion: true });
    const input = { id: 'cloud-post', mode: 'companion' };
    call('notebookTurn', { ...input, stamp: 0, say: '先等一等' });
    return call('notebookTurn', { ...input, stamp: 1, say }).story.turns[1];
  };
  for (const text of ['还是不拆，收起来吧', '先别打开', '我不想拆信']) {
    assert.match(second(text).fishSay, /稳稳收好/);
    assert.doesNotMatch(second(text).narration, /封口.*分开/);
  }
  assert.match(second('天晴了，现在拆开吧').narration, /封口.*分开/);
});

test('独立故事拒绝与异常失败保留草稿、回合进度和原 stamp 且不重试', async () => {
  for (const failure of [
    () => ({ ok: false, error: '本次拒绝' }),
    () => { throw new Error('连接中断'); },
  ]) {
    const h = await openFormalNotebook((method) => method === 'notebooks'
      ? notebookFixture({ stamp: 'old-stamp', companion: { available: true, simulated: false } })
      : failure());
    h.control('nb-mode-companion').click();
    setNotebookField(h.control('say'), '失败后保留的输入');
    h.control('send').click(); await flush();
    assert.match(h.root.textContent, /本次拒绝|连接中断/);
    assert.match(h.root.textContent, /已保存 0 \/ 20 回合/);
    assert.equal(h.control('say').value, '失败后保留的输入');
    const turnCalls = h.calls.filter(({ method }) => method === 'notebookTurn');
    assert.equal(turnCalls.length, 1);
    assert.equal(turnCalls[0].payload.stamp, 'old-stamp');
    assert.equal(h.calls.some(({ payload }) => payload?.mode === 'external'), false);
    h.mounted.dispose();
  }
});

test('独立故事能力中途失效要求显式重选且不自动转发外接渠道', async () => {
  let submissionCount = 0;
  const h = await openFormalNotebook((method, payload) => {
    if (method === 'notebooks') return notebookFixture({ companion: { available: true, simulated: false } });
    if (method === 'notebookTurn' && payload.mode === 'companion') {
      submissionCount += 1;
      return { ok: false, external: true, companion: { available: false, simulated: false }, error: '能力已失效' };
    }
    if (method === 'notebookTurn' && payload.mode === 'manual') {
      submissionCount += 1;
      return notebookFixture({ stamp: 'next', companion: { available: false, simulated: false }, story: { ...notebookFixture().story, turns: [{ mode: 'manual', say: payload.say, narration: payload.narration }] } });
    }
  });
  h.control('nb-mode-companion').click();
  setNotebookField(h.control('say'), '不能丢的草稿');
  h.control('send').click(); await flush();
  assert.ok(h.root.querySelector('.nb-mode-alert'));
  assert.equal(h.control('nb-mode-external')?.getAttribute('aria-pressed'), 'false');
  assert.equal(h.control('send').disabled, true);
  assert.equal(h.control('say').value, '不能丢的草稿');
  h.control('send').click();
  assert.equal(h.calls.filter(({ method }) => method === 'notebookTurn').length, 1);
  h.control('nb-mode-manual').click();
  assert.equal(h.control('send').disabled, false);
  assert.equal(h.control('say').value, '不能丢的草稿');
  setNotebookField(h.control('narration'), '改由自己接写的场景');
  h.control('send').click(); await flush();
  assert.equal(submissionCount, 2);
  assert.equal(h.calls.filter(({ payload }) => payload?.mode === 'external').length, 0);
  h.mounted.dispose();

  let companionAlive = true;
  let reopenList = false;
  const viaReload = await openFormalNotebook((method, payload) => {
    if (method === 'notebooks') {
      if (reopenList && !payload.id) return { ok: true, enabled: true, external: true, limit: 20, companion: { available: companionAlive, simulated: false }, items: [{ id: 'story-1', title: '测试故事', turn: 0, updated: 0 }] };
      return notebookFixture({ external: true, companion: { available: companionAlive, simulated: false } });
    }
    return { ok: false, error: '不应自动发送' };
  });
  viaReload.control('nb-mode-companion').click();
  setNotebookField(viaReload.control('say'), '重开后保留草稿');
  reopenList = true;
  viaReload.control('pause').click(); await flush();
  viaReload.control('refresh').click(); await flush();
  companionAlive = false;
  viaReload.control('open-story-1').click(); await flush();
  document.dispatchEvent(new Event('visibilitychange')); await flush();
  assert.ok(viaReload.root.querySelector('.nb-mode-alert'));
  assert.equal(viaReload.control('nb-mode-external')?.getAttribute('aria-pressed'), 'false');
  assert.equal(viaReload.control('send').disabled, true);
  assert.equal(viaReload.control('say').value, '重开后保留草稿');
  assert.equal(viaReload.calls.filter(({ method }) => method === 'notebookTurn').length, 0);
  viaReload.mounted.dispose();

  const manualOnly = await openFormalNotebook((method, payload) => method === 'notebooks'
    ? notebookFixture({ external: false, companion: { available: true, simulated: false } })
    : { ok: false, external: false, companion: { available: false, simulated: false }, error: '离线能力已失效' });
  manualOnly.control('nb-mode-companion').click();
  setNotebookField(manualOnly.control('say'), '仍要保留');
  manualOnly.control('send').click(); await flush();
  assert.ok(manualOnly.root.querySelector('.nb-mode-alert'));
  assert.ok(manualOnly.control('nb-mode-manual'));
  assert.equal(manualOnly.control('say').value, '仍要保留');
  manualOnly.mounted.dispose();
});

test('独立故事切档隔离身份、方式、说话草稿和旁白草稿', async () => {
  const stories = new Map([
    ['A', notebookFixture({ stamp: 'A-stamp', companion: { available: true, simulated: false }, story: { ...notebookFixture().story, id: 'A', title: '故事 A' } }).story],
    ['B', notebookFixture({ stamp: 'B-stamp', companion: { available: true, simulated: false }, story: { ...notebookFixture().story, id: 'B', title: '故事 B' } }).story],
  ]);
  let selected = null;
  const h = await openNotebookView(async (method, payload) => {
    if (method === 'notebooks' && payload.id) { selected = payload.id; return { ...notebookFixture({ stamp: `${selected}-stamp`, companion: { available: true, simulated: false } }), story: copy(stories.get(selected)) }; }
    if (method === 'notebooks') return { ...notebookFixture({ story: undefined, companion: { available: true, simulated: false } }), items: [...stories.values()].map((story) => ({ id: story.id, title: story.title, turn: story.turns.length, updated: 0 })) };
    if (method === 'notebookTurn') {
      assert.equal(payload.id, 'A');
      return { ...notebookFixture({ stamp: 'A-next', companion: { available: true, simulated: false } }), story: { ...stories.get('A'), turns: [{ mode: 'companion', say: payload.say, fishSay: '回应', narration: '场景' }] } };
    }
  }, false);
  h.root.querySelector('[data-focus="nb-open-A"]').click(); await flush();
  h.root.querySelector('[data-focus="nb-mode-companion"]').click();
  setNotebookField(h.root.querySelector('[data-focus="nb-say"]'), 'A草稿');
  h.root.querySelector('[data-focus="nb-pause"]').click(); await flush();
  h.root.querySelector('[data-focus="nb-open-B"]').click(); await flush();
  assert.equal(h.root.querySelector('[data-focus="nb-mode-companion"]')?.getAttribute('aria-pressed'), 'false');
  assert.equal(h.root.querySelector('[data-focus="nb-say"]').value, '');
  h.root.querySelector('[data-focus="nb-mode-manual"]').click();
  setNotebookField(h.root.querySelector('[data-focus="nb-say"]'), 'B草稿');
  setNotebookField(h.root.querySelector('[data-focus="nb-narration"]'), 'B旁白');
  h.root.querySelector('[data-focus="nb-pause"]').click(); await flush();
  h.root.querySelector('[data-focus="nb-open-A"]').click(); await flush();
  assert.equal(h.root.querySelector('[data-focus="nb-mode-companion"]').getAttribute('aria-pressed'), 'true');
  assert.equal(h.root.querySelector('[data-focus="nb-say"]').value, 'A草稿');
  assert.equal(h.root.querySelector('[data-focus="nb-narration"]'), null);
  h.root.querySelector('[data-focus="nb-send"]').click(); await flush(); await flush();
  const sent = h.calls.filter(({ method }) => method === 'notebookTurn');
  assert.equal(sent.length, 1);
  assert.deepEqual(Object.keys(sent[0].payload).sort(), ['id', 'mode', 'say', 'stamp']);
  assert.deepEqual(sent[0].payload, { id: 'A', mode: 'companion', say: 'A草稿', stamp: 'A-stamp' });
});

const authorDraft = {
  title: '云端邮局', premise: '邮局收寄给明天的信。', opening: '鱼递来一封信。',
  characters: '邮差阿沐', locations: '雨天车站', world: '云上过一天\r\n地面过一分钟',
  rules: '只有收信人能拆信。', ending: '把信送给未来的自己。',
};
const authorFields = Object.keys(authorDraft);
const fillAuthor = (control, draft = authorDraft) => {
  for (const [key, value] of Object.entries(draft)) setNotebookField(control(`nb-${key}`), value);
};
const readAuthor = (control) => Object.fromEntries(authorFields.map((key) => [key, control(`nb-${key}`).value]));
const byFocus = (root) => (key) => root.querySelector(`[data-focus="${key}"]`);
const authorMode = (root, label) => root.querySelectorAll('.fun-story-mode-tab').find((tab) => tab.textContent === label);

async function openAuthorHarness(t, reply, initial = snapshot()) {
  const fixture = harness(reply, initial);
  globalThis.document = fixture.env.document;
  globalThis.window = fixture.env.window;
  const root = document.createElement('div');
  const mounted = mountPanel(root, fixture.ctx);
  t.after(() => mounted.dispose());
  await flush();
  return { ...fixture, root, control: byFocus(root) };
}

test('自由故事默认表单校验必填与合计字数，预览与保存复用同一份开场', async (t) => {
  const backend = previewCall();
  const { root, control, calls, env } = await openAuthorHarness(t, (method, payload) =>
    method.startsWith('notebook') ? backend(method, payload) : undefined);
  control('nav-author').click();
  await flush();
  assert.equal(authorMode(root, '快速开场').getAttribute('aria-pressed'), 'true');
  assert.equal(calls.filter(({ method }) => method === 'authorList').length, 0);
  for (const key of ['title', 'premise', 'opening']) {
    const field = control(`nb-${key}`);
    assert.ok(field);
    for (let node = field; node && node !== root; node = node.parentNode) assert.ok(!node.hidden);
  }
  const more = control('nb-more');
  assert.equal(more.open, false);
  assert.equal(root.querySelector('.fun-story-new'), null);
  assert.equal(root.querySelector('.fun-story-editor-toggle'), null);
  const invalid = (action, key, pattern) => {
    control(`nb-${action}`).click();
    assert.match(root.querySelector('[role="alert"]').textContent, pattern);
    assert.equal(env.document.activeElement, control(`nb-${key}`));
    assert.equal(calls.filter(({ method }) => method === 'notebookCreate').length, 0);
  };
  for (const key of ['title', 'premise', 'opening']) {
    fillAuthor(control, { [key]: '  ' });
    invalid('preview', key, /必填/);
    invalid('create', key, /必填/);
    fillAuthor(control, { [key]: authorDraft[key] });
  }
  const limit = (key) => Number(control(`nb-${key}`).getAttribute('maxlength'));
  fillAuthor(control, { premise: '景'.repeat(limit('premise') - 1), world: '云\r\n雨' });
  invalid('preview', 'world', /背景和世界设定合计超出 8 字/);
  assert.equal(more.open, true);
  more.open = false;
  fillAuthor(control, { premise: authorDraft.premise, world: '', rules: '规'.repeat(limit('rules') - 1), ending: '归家' });
  invalid('create', 'rules', /主持提示合计超出 7 字/);
  assert.equal(more.open, true);

  fillAuthor(control);
  const expected = {
    title: authorDraft.title, opening: authorDraft.opening,
    premise: '邮局收寄给明天的信。\n\n出场角色：邮差阿沐\n故事地点：雨天车站\n世界观：云上过一天\n地面过一分钟',
    rules: '只有收信人能拆信。\n结局方向：把信送给未来的自己。',
  };
  control('nb-preview').click();
  const proof = root.querySelector('.nb-proof');
  assert.equal(proof.hidden, false);
  assert.equal(proof.querySelector('h2').textContent, expected.title);
  assert.equal(proof.querySelector('.nb-proof-premise').textContent, expected.premise);
  assert.ok(proof.textContent.includes(expected.opening));
  assert.equal(proof.querySelector('.nb-proof-rules').querySelector('p').textContent, expected.rules);
  assert.equal(control('nb-preview').getAttribute('aria-pressed'), 'true');
  assert.equal(control('nb-preview').textContent, '继续编辑');
  assert.equal(calls.filter(({ method }) => method === 'notebookCreate').length, 0);
  control('nb-preview').click();
  assert.equal(proof.hidden, true);
  assert.deepEqual(readAuthor(control), authorDraft);
  const before = calls.length;
  control('nb-create').click();
  await flush();
  assert.deepEqual(calls.slice(before).map(({ method, payload }) => ({ method, payload })),
    [{ method: 'notebookCreate', payload: expected }]);
  assert.ok(control('nb-say'));
  assert.ok(control('nb-finish'));
});

for (const [error, settle] of [
  ['磁盘已满', (request) => request.resolve({ ok: false, error: '磁盘已满' })],
  ['连接断开', (request) => request.reject(new Error('连接断开'))],
]) {
  test(`自由故事保存遇到「${error}」保留八项草稿，待提交防重且可重试`, async (t) => {
    const pending = deferred();
    const retry = deferred();
    let creates = 0;
    const { root, control } = await openAuthorHarness(t, (method) => {
      if (method === 'notebookCreate') return (++creates === 1 ? pending : retry).promise;
    });
    control('nav-author').click();
    fillAuthor(control);
    const more = control('nb-more');
    const wasOpen = error === '磁盘已满';
    more.open = wasOpen;
    const controls = [...authorFields, 'preview', 'create'].map((key) => control(`nb-${key}`));
    const save = control('nb-create');
    save.click();
    assert.ok(controls.every((field) => field.disabled === true));
    save.click();
    assert.equal(creates, 1);
    settle(pending);
    await flush();
    assert.equal(root.querySelector('[role="alert"]').textContent, error);
    assert.deepEqual(readAuthor(control), authorDraft);
    assert.equal(more.open, wasOpen);
    assert.equal(root.querySelector('.fun-story-dirty').textContent, '有未保存修改');
    assert.ok(controls.every((field) => field.disabled === false));
    save.click();
    assert.equal(creates, 2);
    retry.resolve({ ok: false, error });
    await flush();
  });
}

for (const destination of ['留在自由故事', 'AI 编写规则', '作品库']) {
  test(`自由故事保存成功时${destination}，仅在原编辑页自动开场`, async (t) => {
    const pending = deferred();
    const backend = previewCall();
    const { root, control, calls } = await openAuthorHarness(t, (method, payload) => {
      if (method === 'notebookCreate') return pending.promise.then(() => backend(method, payload));
      if (method === 'authorList') return { ok: true, packs: [], places: [] };
    });
    control('nav-author').click();
    fillAuthor(control);
    assert.equal(root.querySelector('.fun-story-dirty').textContent, '有未保存修改');
    const notebookLists = () => calls.filter(({ method }) => method === 'notebooks').length;
    const before = notebookLists();
    control('nb-create').click();
    assert.equal(control('nb-create').disabled, true);
    if (destination === 'AI 编写规则') authorMode(root, 'AI 编写规则').click();
    if (destination === '作品库') control('nav-stories').click();
    pending.resolve();
    await flush();
    assert.equal(notebookLists(), before);
    if (destination === '留在自由故事') {
      assert.ok(control('nb-say'));
      control('nav-author').click();
    } else {
      assert.equal(control('nb-say'), null);
      if (destination === '作品库') {
        assert.equal(control('nav-stories').getAttribute('aria-current'), 'page');
        assert.ok(root.querySelector('.sw-notebook-entry').textContent.includes(authorDraft.title));
        control('nav-author').click();
      } else {
        assert.equal(control('nav-author').getAttribute('aria-current'), 'page');
        assert.equal(authorMode(root, 'AI 编写规则').getAttribute('aria-pressed'), 'true');
        authorMode(root, '快速开场').click();
      }
      assert.match(root.querySelector('.nb-form-status').textContent, /已保存，可在「独立故事」中继续/);
    }
    assert.ok(Object.values(readAuthor(control)).every((value) => value === ''));
    assert.equal(control('nb-more').open, false);
    assert.ok(root.querySelector('.fun-story-dirty').hidden);
  });
}

test('独立创作保存期间返回存档，迟到成功只更新存档列表', async (t) => {
  const pending = deferred();
  const backend = previewCall();
  const { root, view, calls } = await openNotebookView((method, payload) => method === 'notebookCreate'
    ? pending.promise.then(() => backend(method, payload)) : backend(method, payload));
  t.after(() => view.dispose());
  const control = byFocus(root);
  control('nb-new').click();
  fillAuthor(control);
  control('nb-create').click();
  assert.equal(control('nb-create').disabled, true);
  assert.equal(control('nb-cancel').textContent, '返回存档');
  control('nb-cancel').click();
  assert.ok(control('nb-new'));
  pending.resolve();
  await flush();
  assert.ok(control('nb-new'));
  assert.equal(control('nb-say'), null);
  assert.ok([...root.querySelectorAll('.nb-sheet')].some((card) => card.textContent.includes(authorDraft.title)
    && card.querySelector('button')?.textContent === '继续'));
  assert.deepEqual(calls.map(({ method }) => method), ['notebooks', 'notebookCreate']);
});

test('独立故事新建汇入编写页，四模式草稿跨页签保留，编辑故事包保留自由故事', async (t) => {
  const pack = { id: 'letter', title: '溪边故事包', enabled: true, available: true };
  const packJson = JSON.stringify({ id: pack.id, title: pack.title });
  const backend = previewCall();
  const { root, control, env, calls } = await openAuthorHarness(t, (method, payload) => {
    if (method === 'authorList') return { ok: true, packs: [pack], places: [] };
    if (method === 'authorExport') return { ok: true, json: packJson };
    if (method === 'notebooks') return backend(method, payload);
  });
  control('nb-enter').click();
  await flush();
  control('nb-new').click();
  assert.equal(control('nav-author').getAttribute('aria-current'), 'page');
  assert.equal(authorMode(root, '快速开场').getAttribute('aria-pressed'), 'true');
  assert.equal(env.document.activeElement, control('nb-title'));
  fillAuthor(control);
  const drafts = [
    ['从文件导入', '.fun-story-json', '{"draft":true}'],
  ];
  for (const [mode, selector, value] of drafts) {
    authorMode(root, mode).click();
    await flush();
    setNotebookField(root.querySelector(selector), value);
  }
  for (const page of ['stories', 'memories', 'settings', 'author']) {
    control(`nav-${page}`).click();
    assert.equal(control(`nav-${page}`).getAttribute('aria-current'), 'page');
  }
  for (const [mode, selector, value] of drafts) {
    authorMode(root, mode).click();
    assert.equal(root.querySelector(selector).value, value);
    assert.equal(root.querySelector('.fun-story-dirty').textContent, '有未保存修改');
  }
  authorMode(root, '快速开场').click();
  assert.deepEqual(readAuthor(control), authorDraft);
  control('nav-stories').click();
  const management = root.querySelector('[data-details="pack-management"]');
  management.open = true;
  management.dispatchEvent(new Event('toggle'));
  await flush();
  root.querySelector('[data-story-focus="letter:edit"]').click();
  await flush();
  assert.deepEqual(calls.find(({ method }) => method === 'authorExport').payload, { id: pack.id });
  assert.equal(control('nav-author').getAttribute('aria-current'), 'page');
  assert.equal(authorMode(root, '从文件导入').getAttribute('aria-pressed'), 'true');
  assert.equal(root.querySelector('.fun-story-json').value, packJson);
  authorMode(root, '快速开场').click();
  assert.deepEqual(readAuthor(control), authorDraft);
  assert.equal(root.querySelector('.fun-story-dirty').textContent, '有未保存修改');
});

test('R6-1：旧故事自主游玩、提交操作或恢复进度期间允许保存自由故事，但不跳入也不终止旧行程', async (t) => {
  // 1) 旧故事正在自主游玩（runAuto 等待 decide）
  {
    const decideGate = deferred();
    const backend = previewCall();
    const initial = snapshot();
    initial.trip.actor = 'fish';
    const { root, control, calls, current } = await openAuthorHarness(t, (method, payload, state) => {
      if (method === 'mode') {
        state.autonomy.enabled = payload.enabled;
        state.autonomy.token = payload.enabled ? 'token-auto' : 'token-off';
        state.autoplay = payload.enabled;
        return copy(state);
      }
      if (method === 'decide') return decideGate.promise;
      if (method.startsWith('notebook')) return backend(method, payload);
    }, initial);
    // 开启旧故事自主游玩，进入 runAuto 等待 decide 状态。
    control('nav-play').click();
    control('trip-mode').click();
    await flush();
    assert.equal(calls.filter(({ method }) => method === 'decide').length, 1);

    // 切到创作与导入创建自由故事：允许保存，但不跳入新故事，也不终止旧行程。
    control('nav-author').click();
    fillAuthor(control);
    control('nb-create').click();
    await flush();
    assert.equal(calls.filter(({ method }) => method === 'notebookCreate').length, 1);
    assert.equal(control('nav-author').getAttribute('aria-current'), 'page');
    assert.equal(control('nb-say'), null);
    assert.match(root.querySelector('.nb-form-status').textContent, /《云端邮局》已保存到「独立故事」.*旧故事正在自主游玩/);
    assert.equal(calls.filter(({ method }) => method === 'pause' || method === 'close').length, 0);
    assert.equal(calls.filter(({ method, payload }) => method === 'mode' && payload.enabled === false).length, 0);

    // 作品库的独立故事入口遵守同一禁用条件。
    control('nav-stories').click();
    assert.equal(control('nb-enter').disabled, true);
    assert.equal(control('nb-continue').disabled, true);
    assert.match(root.querySelector('.sw-notebook-entry').textContent, /旧故事正在自主游玩/);

    // 显式关闭自演后，新故事存档完好并可正常进入。
    control('nav-play').click();
    control('trip-mode').click();
    decideGate.resolve({ ok: true, trip: copy(current.trip), autonomy: copy(current.autonomy), ticket: 'late-ticket' });
    await flush();
    control('nav-stories').click();
    assert.equal(control('nb-enter').disabled, false);
    assert.equal(control('nb-continue').disabled, false);
    control('nb-continue').click();
    await flush();
    assert.ok(control('nb-say'));
    assert.match(root.querySelector('.nb-reading').textContent, /鱼递来一封信/);
  }

  // 2) 旧故事提交操作中（busy）与恢复进度期间（recovering）
  {
    const chooseGate = deferred();
    const recoverStatusGate = deferred();
    const backend = previewCall();
    let statusCalls = 0;
    const { root, control, calls, current } = await openAuthorHarness(t, (method, payload, state) => {
      if (method === 'choose') return chooseGate.promise;
      if (method === 'status') {
        statusCalls += 1;
        if (statusCalls >= 2) return recoverStatusGate.promise;
        return copy(state);
      }
      if (method.startsWith('notebook')) return backend(method, payload);
    });
    control('nav-play').click();
    control('option-follow').click();
    await flush();

    // 提交操作进行中创建自由故事：保存成功但不跳入。
    control('nav-author').click();
    fillAuthor(control, { ...authorDraft, title: '提交期故事' });
    control('nb-create').click();
    await flush();
    assert.equal(control('nav-author').getAttribute('aria-current'), 'page');
    assert.equal(control('nb-say'), null);
    assert.match(root.querySelector('.nb-form-status').textContent, /《提交期故事》已保存到「独立故事」.*旧故事正在处理操作/);

    // 提交失败进入恢复进度阶段：创建另一篇同样只保存不跳入。
    chooseGate.reject(new Error('网络波动'));
    await flush();
    fillAuthor(control, { ...authorDraft, title: '恢复期故事' });
    control('nb-create').click();
    await flush();
    assert.equal(control('nav-author').getAttribute('aria-current'), 'page');
    assert.equal(control('nb-say'), null);
    assert.match(root.querySelector('.nb-form-status').textContent, /《恢复期故事》已保存到「独立故事」.*旧故事正在核对恢复进度/);
    assert.equal(calls.filter(({ method }) => method === 'notebookCreate').length, 2);

    // 恢复完成后两篇新存档都完好保留在独立故事列表中。
    recoverStatusGate.resolve(copy(current));
    await flush();
    control('nav-stories').click();
    assert.equal(control('nb-enter').disabled, false);
    control('nb-enter').click();
    await flush();
    assert.match(root.textContent, /提交期故事/);
    assert.match(root.textContent, /恢复期故事/);
  }
});

test('R6-1：controller runAuto 尊重 canResume，切入不可恢复状态后不再推进旧故事', async () => {
  const decideGate = deferred();
  let allowResume = true;
  const initial = snapshot();
  initial.trip.actor = 'fish';
  const h = harness((method, payload, current) => {
    if (method === 'mode') {
      current.autonomy.enabled = payload.enabled;
      current.autonomy.token = 'token-auto';
      current.autoplay = payload.enabled;
      return copy(current);
    }
    if (method === 'decide') return decideGate.promise;
  }, initial);
  const controller = createStoryController(h.ctx, () => {}, { ...h.env, canResume: () => allowResume });
  await flush();
  const modePromise = controller.setMode(true);
  await flush();
  assert.equal(h.calls.filter(({ method }) => method === 'decide').length, 1);
  allowResume = false;
  decideGate.resolve({ ok: true, trip: copy(h.current.trip), autonomy: copy(h.current.autonomy), ticket: 'ticket-1' });
  await modePromise;
  await flush();
  assert.equal(h.calls.filter(({ method }) => method === 'auto').length, 0);
  controller.dispose();
});

test('R6-2：跨故事迟到保存回执只更新存档列表，不污染当前故事状态也不重建正在输入的界面', async (t) => {
  const storyA = {
    version: 1, id: 'story-a', sample: false, updated: 1000,
    title: '正在游玩的旧故事', premise: '海风里的旧书店。', opening: '柜台后的挂钟敲了两下。', rules: '', turns: [],
  };
  const storyB = {
    version: 1, id: 'story-b', sample: false, updated: 2000,
    title: authorDraft.title, premise: authorDraft.premise, opening: authorDraft.opening, rules: authorDraft.rules, turns: [],
  };
  const cardOf = (story) => ({ id: story.id, title: story.title, sample: story.sample, updated: story.updated, turn: story.turns.length });
  const poisonedCreateResult = {
    ok: true, enabled: false, external: true, limit: 3,
    companion: { available: true, simulated: false },
    story: copy(storyB), stamp: 'stamp-b',
  };

  // 1) 通过主面板「创作与导入 → 独立故事另一篇」复现跨故事迟到回执
  {
    const createGate = deferred();
    const listItems = [cardOf(storyA)];
    const { root, control, calls, env } = await openAuthorHarness(t, (method, payload) => {
      if (method === 'notebookCreate') return createGate.promise.then((res) => { listItems.unshift(cardOf(storyB)); return res; });
      if (method === 'notebooks') {
        if (payload?.id === 'story-a') {
          return {
            ok: true, enabled: true, external: false, limit: 20,
            companion: { available: false },
            items: copy(listItems), story: copy(storyA), stamp: 'stamp-a',
          };
        }
        return { ok: true, enabled: true, external: false, limit: 20, companion: { available: false }, items: copy(listItems) };
      }
      if (method === 'notebookTurn') {
        const updated = { ...copy(storyA), updated: 3000, turns: [{ mode: payload.mode, say: payload.say, narration: payload.narration }] };
        return { ok: true, enabled: true, external: false, limit: 20, companion: { available: false }, story: updated, stamp: 'stamp-a-2' };
      }
    });
    control('nav-author').click();
    fillAuthor(control);
    control('nb-create').click();
    control('nav-stories').click();
    control('nb-enter').click();
    await flush();
    control('nb-open-story-a').click();
    await flush();

    const sayBefore = control('nb-say');
    const narrationBefore = control('nb-narration');
    sayBefore.focus();
    setNotebookField(sayBefore, '先看看窗外');
    sayBefore.selectionStart = 2;
    sayBefore.selectionEnd = 4;
    setNotebookField(narrationBefore, '鱼顺着窗框望去');

    // 迟到的创建回执携带着不同的 enabled/external/limit/companion 抵达。
    createGate.resolve(copy(poisonedCreateResult));
    await flush();

    // 不重建 DOM，不丢焦点/光标/草稿，不覆盖当前故事的能力与上限。
    assert.equal(control('nb-say'), sayBefore);
    assert.equal(control('nb-narration'), narrationBefore);
    assert.equal(env.document.activeElement, sayBefore);
    assert.equal(sayBefore.selectionStart, 2);
    assert.equal(sayBefore.selectionEnd, 4);
    assert.equal(sayBefore.value, '先看看窗外');
    assert.equal(narrationBefore.value, '鱼顺着窗框望去');
    assert.match(root.textContent, /已保存 0 \/ 20 回合/);
    assert.doesNotMatch(root.textContent, /自由模式已关闭|已保存 0 \/ 3 回合/);
    assert.equal(control('nb-mode-external'), null);
    assert.equal(control('nb-mode-companion'), null);

    // 继续提交当前故事仍用原 stamp 与 manual 模式。
    control('nb-send').click();
    await flush();
    const sent = calls.find(({ method }) => method === 'notebookTurn');
    assert.deepEqual(sent.payload, { id: 'story-a', stamp: 'stamp-a', mode: 'manual', say: '先看看窗外', narration: '鱼顺着窗框望去' });

    // 暂停返回存档列表后可见迟到保存的新故事。
    control('nb-pause').click();
    await flush();
    assert.ok(control('nb-open-story-b'));
    assert.match(root.textContent, /云端邮局/);
  }

  // 2) 通过独立 notebookView 内部「新建 → 返回存档 → 打开另一篇」复现跨故事迟到回执
  {
    const createGate = deferred();
    const listItems = [cardOf(storyA)];
    const { root, view, env } = await openNotebookView((method, payload) => {
      if (method === 'notebookCreate') return createGate.promise.then((res) => { listItems.unshift(cardOf(storyB)); return res; });
      if (method === 'notebooks') {
        if (payload?.id === 'story-a') {
          return {
            ok: true, enabled: true, external: false, limit: 20,
            companion: { available: false },
            items: copy(listItems), story: copy(storyA), stamp: 'stamp-a',
          };
        }
        return { ok: true, enabled: true, external: false, limit: 20, companion: { available: false }, items: copy(listItems) };
      }
    });
    t.after(() => view.dispose());
    const control = byFocus(root);
    control('nb-new').click();
    fillAuthor(control);
    control('nb-create').click();
    control('nb-cancel').click();
    control('nb-open-story-a').click();
    await flush();

    const sayBefore = control('nb-say');
    sayBefore.focus();
    setNotebookField(sayBefore, '留在旧故事里');
    sayBefore.selectionStart = 1;
    sayBefore.selectionEnd = 5;

    createGate.resolve(copy(poisonedCreateResult));
    await flush();

    assert.equal(control('nb-say'), sayBefore);
    assert.equal(env.document.activeElement, sayBefore);
    assert.equal(sayBefore.selectionStart, 1);
    assert.equal(sayBefore.selectionEnd, 5);
    assert.equal(sayBefore.value, '留在旧故事里');
    assert.match(root.textContent, /已保存 0 \/ 20 回合/);
    assert.equal(control('nb-mode-external'), null);
    assert.equal(control('nb-mode-companion'), null);

    control('nb-pause').click();
    await flush();
    assert.ok(control('nb-open-story-b'));
  }
});
