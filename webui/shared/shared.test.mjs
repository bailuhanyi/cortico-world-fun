import assert from 'node:assert/strict';
import test from 'node:test';
import { createShimDom } from '../../test/dom-shim.mjs';
import { el, elIn, errorCard, heading, feedback } from '../dom.js';
import { createCard, createBadge, createEmptyState, createActionBar, createBanner } from './components.js';
import { SHARED_CSS, injectSharedStyles } from './styles.js';
import client, * as entry from '../webui.js';

const { createDocument } = createShimDom();
const byClass = (root, className) => [...root.walk()].filter((node) => node.className.split(/\s+/).includes(className));

test('全部工厂支持全局 document，并由主入口导出', (context) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const doc = createDocument();
  Object.defineProperty(globalThis, 'document', { configurable: true, value: doc });
  context.after(() => {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  });
  const nodes = [createCard({ title: '卡片' }), createBadge('开放', 'open'),
    createEmptyState({ title: '空' }), createActionBar([{ label: '操作' }]), createBanner('已保存')];
  for (const root of nodes) {
    for (const node of root.walk()) assert.equal(node.ownerDocument, doc);
  }
  for (const factory of [createCard, createBadge, createEmptyState, createActionBar, createBanner]) {
    assert.equal(entry[factory.name], factory);
  }
});

test('显式 doc 不访问全局 document；嵌套节点、数组和按钮均使用注入文档', () => {
  const doc = createDocument();
  const body = elIn(doc, 'strong', { text: '正文' });
  let clicks = 0;
  const card = createCard({
    title: '标题', subtitle: '副标题', badge: '徽章', body: [body, ['尾注', 0]], className: 'custom-card', doc,
    actions: [{ label: '继续', onClick: () => { clicks += 1; }, variant: 'primary' }],
  });
  for (const node of card.walk()) assert.equal(node.ownerDocument, doc);
  assert.ok(card.className.includes('custom-card'));
  assert.equal(byClass(card, 'fun-ui-card-body')[0].childNodes[0], body);
  assert.equal(byClass(card, 'fun-ui-card-body')[0].textContent, '正文尾注0');
  assert.equal(byClass(card, 'fun-ui-badge')[0].textContent, '徽章');
  const button = card.querySelector('button');
  assert.equal(button.getAttribute('type'), 'button');
  button.click();
  assert.equal(clicks, 1);
});

test('卡片可省略全部区块，保留零值及现有徽章、操作节点', () => {
  const doc = createDocument();
  assert.equal(createCard({ doc, actions: [] }).childNodes.length, 0);
  const badge = createBadge('特别', 'warm', doc);
  const actions = createActionBar([], doc);
  const card = createCard({ title: 0, badge, body: 0, actions, doc });
  assert.equal(byClass(card, 'fun-ui-title')[0].textContent, '0');
  assert.equal(byClass(card, 'fun-ui-card-body')[0].textContent, '0');
  assert.equal(byClass(card, 'fun-ui-badge')[0], badge);
  assert.equal(byClass(card, 'fun-ui-card-actions')[0].childNodes[0], actions);
});

test('徽章支持全部 tone，未知值安全回退且文本不解析为 HTML', () => {
  const doc = createDocument();
  const text = '<img src=x onerror=alert(1)>';
  for (const tone of ['neutral', 'accent', 'warm', 'open', 'danger']) {
    const badge = createBadge(text, tone, doc);
    assert.ok(badge.className.includes(`fun-ui-tone-${tone}`));
    assert.equal(badge.textContent, text);
    assert.equal(badge.childNodes.length, 0);
    assert.equal(badge.innerHTML, undefined);
  }
  assert.equal(createBadge('未知', 'danger extra-class', doc).className, 'fun-ui fun-ui-badge fun-ui-tone-neutral');
});

test('空状态有可点击操作和装饰图标，缺少回调不生成无效按钮', () => {
  const doc = createDocument();
  let clicks = 0;
  const icon = elIn(doc, 'span', { text: '鱼' });
  const empty = createEmptyState({ icon, title: '空状态', description: '稍后再来', actionLabel: '开始', onAction: () => { clicks += 1; }, doc });
  assert.equal(byClass(empty, 'fun-ui-empty-icon')[0].getAttribute('aria-hidden'), 'true');
  assert.equal(byClass(empty, 'fun-ui-empty-icon')[0].childNodes[0], icon);
  assert.equal(byClass(empty, 'fun-ui-description')[0].textContent, '稍后再来');
  empty.querySelector('button').click();
  assert.equal(clicks, 1);
  assert.equal(createEmptyState({ title: '无操作', actionLabel: '开始', doc }).querySelector('button'), null);
  assert.equal(createEmptyState({ doc }).childNodes.length, 0);
});

test('操作条保留现有按钮身份、处理禁用和四种按钮外观', () => {
  const doc = createDocument();
  let clicks = 0;
  const existing = elIn(doc, 'button', { onclick: () => { clicks += 1; }, text: '旧按钮' });
  const bar = createActionBar([existing, null, false,
    ...['primary', 'secondary', 'ghost', 'danger'].map((variant) => ({ label: variant, variant })),
    { label: '禁用', disabled: true, onClick: () => { clicks += 100; }, ariaLabel: '保存不可用' },
    { label: '回退', variant: 'unknown', className: 'custom-button' },
  ], doc);
  const buttons = bar.querySelectorAll('button');
  assert.equal(buttons.length, 7);
  assert.equal(buttons[0], existing);
  existing.click();
  assert.equal(clicks, 1);
  for (const [index, variant] of ['primary', 'secondary', 'ghost', 'danger'].entries()) {
    assert.ok(buttons[index + 1].className.includes(`fun-ui-button-${variant}`));
    assert.equal(buttons[index + 1].disabled, false);
  }
  buttons[5].click();
  assert.equal(clicks, 1);
  assert.equal(buttons[5].getAttribute('aria-label'), '保存不可用');
  assert.ok(buttons[6].className.includes('fun-ui-button-secondary custom-button'));
});

test('提示条按危险程度提供 alert/status 语义', () => {
  const doc = createDocument();
  for (const tone of ['neutral', 'accent', 'warm', 'open', 'danger', 'invalid']) {
    const banner = createBanner('提示文字', tone, doc);
    assert.equal(banner.getAttribute('role'), tone === 'danger' ? 'alert' : 'status');
    assert.equal(banner.getAttribute('aria-atomic'), 'true');
    assert.equal(banner.textContent, '提示文字');
    assert.equal(banner.ownerDocument, doc);
  }
});

test('普通根与 ShadowRoot 接口注入使用 ownerDocument、可去重和重新挂载', () => {
  const doc = createDocument();
  for (const tag of ['div', '#document-fragment']) {
    const root = doc.createElement(tag);
    root.querySelector = (selector) => selector === 'style.fun-ui-style'
      ? root.querySelectorAll('style').find((node) => node.className === 'fun-ui-style') ?? null : null;
    const style = injectSharedStyles(root);
    assert.equal(style.ownerDocument, doc);
    assert.equal(style.textContent, SHARED_CSS);
    assert.equal(injectSharedStyles(root), style);
    assert.equal(root.childNodes.length, 1);
    root.replaceChildren();
    assert.notEqual(injectSharedStyles(root), style);
    assert.equal(root.childNodes.length, 1);
  }
});

test('公共 CSS 不包含旧面板选择器、全局根或通配重置，并覆盖宿主主题与基本状态', () => {
  const selectors = [...SHARED_CSS.matchAll(/([^{}]+)\{/g)].flatMap((match) => match[1].trim().split(','));
  for (const selector of selectors) assert.match(selector.trim(), /^(?:button)?\.fun-ui(?:\b|-)/);
  for (const variable of ['surface', 'foreground', 'muted-foreground', 'border', 'accent', 'radius-sm']) {
    assert.ok(SHARED_CSS.includes(`var(--${variable},`));
  }
  assert.match(SHARED_CSS, /light-dark\(/);
  assert.match(SHARED_CSS, /:focus-visible/);
  assert.match(SHARED_CSS, /:disabled/);
  for (const name of ['card', 'badge', 'chip', 'empty-state', 'banner', 'toast']) assert.ok(SHARED_CSS.includes(`.fun-ui-${name}`));
});

test('合入既有样式节点时保持 DOM、原样式及类名，再次注入不重复', () => {
  const doc = createDocument();
  const root = doc.createElement('section');
  const style = elIn(doc, 'style', { class: 'existing-style', text: '.existing { color: red; }' });
  root.appendChild(style);
  assert.equal(injectSharedStyles(root), style);
  assert.equal(root.childNodes.length, 1);
  assert.equal(style.className, 'existing-style');
  assert.equal(style.textContent, SHARED_CSS + '.existing { color: red; }');
  injectSharedStyles(root);
  assert.equal(style.textContent, SHARED_CSS + '.existing { color: red; }');
});

test('家面板公开入口注入公共样式并保留 ready/dispose 生命周期', async () => {
  const doc = createDocument();
  const root = doc.createElement('div');
  const mounted = client.panels.home.mount({ root, invoke: async () => ({ ok: false, error: '测试加载失败' }), interval: () => () => {} });
  await mounted.ready;
  const styles = root.querySelectorAll('style');
  assert.equal(styles.filter((style) => style.textContent.includes(SHARED_CSS)).length, 1);
  assert.equal(root.childNodes.length, 1);
  assert.ok(byClass(root, 'fhm').length);
  assert.ok(byClass(root, 'fhm-error-card').length);
  mounted.dispose();
});

test('原 DOM 导出及错误卡、抬头、反馈节点协议保持不变', (context) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const doc = createDocument();
  Object.defineProperty(globalThis, 'document', { configurable: true, value: doc });
  context.after(() => {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  });
  let retries = 0;
  const error = errorCard(new Error('失败'), () => { retries += 1; }, true);
  assert.equal(error.className, 'fun-err fun-error-card');
  assert.equal(error.getAttribute('data-retained'), 'true');
  error.querySelector('button').click();
  assert.equal(retries, 1);
  assert.equal(heading('标题', '副标题').className, 'fun-heading');
  const box = el('div');
  const status = feedback(box);
  assert.equal(status.className, 'fun-feedback');
  assert.equal(box.childNodes[0], status);
});
