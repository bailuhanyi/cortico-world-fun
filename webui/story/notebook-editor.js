import { NOTEBOOK_LIMITS } from '../../src/notebook-story.js';
import { el } from '../dom.js';

const fields = [
  ['title', '故事名称', '云上邮局', 1],
  ['premise', '故事背景', '你和鱼在云层边缘开了一家邮局，专门收寄给明天的信。', 2],
  ['opening', '开场白', '鱼举起一封湿漉漉的信，指着邮戳问你，“这封信怎么是明天寄出的？”', 3],
];
const setting = [
  ['characters', '出场角色', '邮差阿沐，怕高，送信时总闭着一只眼。'],
  ['locations', '故事地点', '邮局屋顶有一座只有雨天才能看见的车站。'],
  ['world', '世界观', '云层之上的一天，等于地面的一分钟。'],
];
const guidance = [
  ['rules', '故事规则', '只有收信人能拆信。'],
  ['ending', '结局方向', '希望最后能把这封信送给未来的自己。'],
];

export function createNotebookEditor({ create, onSaveStart, onSaved, onDirty, preview = false }) {
  const controls = new Map();
  let busy = false;
  const value = (key) => String(controls.get(key).value ?? '').replace(/\r\n?/g, '\n').trim();
  const isDirty = () => [...controls.values()].some((control) => control.value !== '');
  const status = el('p', { class: 'nb-form-status', role: 'status', hidden: true });
  const message = (text, error = false) => {
    status.hidden = !text;
    status.textContent = text;
    status.setAttribute('role', error ? 'alert' : 'status');
    status.setAttribute('data-error', String(error));
  };
  const join = (group) => group.flatMap(([key, label]) => {
    const text = value(key);
    if (!text) return [];
    return [key === 'rules' ? text : `${label}：${text}`];
  }).join('\n');
  const payload = () => ({
    title: value('title'), opening: value('opening'),
    premise: [value('premise'), join(setting)].filter(Boolean).join('\n\n'),
    rules: join(guidance),
  });
  const publicCount = el('small', {});
  const privateCount = el('small', {});
  function syncCounts() {
    const { premise, rules } = payload();
    publicCount.textContent = `含故事背景 ${premise.length} / ${NOTEBOOK_LIMITS.premise}`;
    privateCount.textContent = `${rules.length} / ${NOTEBOOK_LIMITS.rules}`;
    publicCount.setAttribute('data-over', String(premise.length > NOTEBOOK_LIMITS.premise));
    privateCount.setAttribute('data-over', String(rules.length > NOTEBOOK_LIMITS.rules));
  }
  function update() {
    syncCounts();
    message('');
    onDirty?.();
  }
  function field([key, label, placeholder, rows = 2]) {
    const limit = NOTEBOOK_LIMITS[key] ?? (key === 'ending' ? NOTEBOOK_LIMITS.rules : NOTEBOOK_LIMITS.premise);
    const attrs = {
      'data-focus': `nb-${key}`, 'aria-label': label, maxlength: limit, placeholder,
      required: fields.some(([name]) => name === key), oninput: update,
    };
    if (rows === 1) attrs.type = 'text';
    else attrs.rows = rows;
    const control = el(rows === 1 ? 'input' : 'textarea', attrs);
    controls.set(key, control);
    return el('label', { class: 'nb-field' }, label, control);
  }
  const more = el('details', { class: 'nb-more', 'data-focus': 'nb-more' },
    el('summary', {}, '更多设定', el('small', {}, '选填')),
    el('div', { class: 'nb-stack' },
      el('div', { class: 'nb-row' }, el('strong', {}, '故事里的世界'), publicCount),
      setting.map(field),
      el('div', { class: 'nb-row' }, el('strong', {}, '写给主持的提示'), privateCount),
      guidance.map(field),
      el('p', { class: 'sw-note' }, '这些提示供续写时参考。什么时候完结，由你决定。')));
  more.open = false;
  const summary = more.querySelector('summary');
  const guardMore = (event) => {
    if (busy && (event.type === 'click' || ['Enter', ' '].includes(event.key))) event.preventDefault();
  };
  summary.addEventListener('click', guardMore);
  summary.addEventListener('keydown', guardMore);
  const inputs = el('div', { class: 'nb-stack' }, fields.map(field), more);
  const reading = el('article', { class: 'nb-proof', hidden: true, tabindex: '-1', 'aria-label': '开场预览' });
  function check() {
    for (const [key, label] of fields) {
      if (value(key)) continue;
      if (!reading.hidden) showPreview(null);
      message(`请先填写${label}（必填）。`, true);
      controls.get(key).focus();
      return null;
    }
    const story = payload();
    for (const [key, label] of [['title', '故事名称'], ['opening', '开场白']]) {
      const excess = story[key].length - NOTEBOOK_LIMITS[key];
      if (excess <= 0) continue;
      if (!reading.hidden) showPreview(null);
      message(`${label}超出 ${excess} 字，请删减后再试。`, true);
      controls.get(key).focus();
      return null;
    }
    for (const [key, label, group] of [['premise', '背景和世界设定', setting], ['rules', '主持提示', guidance]]) {
      const excess = story[key].length - NOTEBOOK_LIMITS[key];
      if (excess <= 0) continue;
      if (!reading.hidden) showPreview(null);
      const extraField = group.find(([name]) => value(name))?.[0];
      if (extraField || key === 'rules') more.open = true;
      message(`${label}合计超出 ${excess} 字，请删减后再试。`, true);
      controls.get(extraField ?? key).focus();
      return null;
    }
    return story;
  }
  function showPreview(story) {
    inputs.hidden = Boolean(story);
    reading.hidden = !story;
    proof.textContent = story ? '继续编辑' : '预览开场';
    proof.setAttribute('aria-pressed', String(Boolean(story)));
    reading.replaceChildren();
    if (story) {
      reading.append(...[
        el('small', {}, '开场预览 · 尚未保存'),
        el('h2', {}, story.title),
        el('p', { class: 'nb-proof-premise' }, story.premise),
        el('p', {}, story.opening),
        story.rules
          ? el('aside', { class: 'nb-proof-rules' },
            el('small', {}, '写给主持的提示（仅参考）'),
            el('p', {}, story.rules))
          : null,
      ].filter(Boolean));
      reading.focus();
    }
  }
  const proof = el('button', { type: 'button', class: 'sw-btn', 'data-focus': 'nb-preview', 'aria-pressed': 'false',
    onclick: () => {
      if (busy) return;
      message('');
      if (!reading.hidden) return showPreview(null);
      const story = check();
      if (story) showPreview(story);
    } }, '预览开场');
  const save = el('button', { type: 'button', class: 'sw-btn sw-btn-primary', 'data-focus': 'nb-create', onclick: async () => {
    if (busy) return;
    const story = check();
    if (!story) return;
    busy = true;
    node.setAttribute('aria-busy', 'true');
    summary.setAttribute('aria-disabled', 'true');
    for (const control of [...controls.values(), proof, save]) control.disabled = true;
    message('正在保存开场…');
    try {
      const context = onSaveStart?.();
      const result = await create(story);
      if (!result?.ok || !result.story) throw new Error(result?.error || '没有收到保存结果，请先核对独立故事存档。');
      for (const control of controls.values()) control.value = '';
      more.open = false;
      showPreview(null);
      update();
      const entered = onSaved?.(result, context);
      if (entered === true) message('');
      else if (typeof entered === 'string' && entered) message(entered);
      else message(`《${result.story.title}》已保存，可在「独立故事」中继续。`);
    } catch (error) {
      message(error?.message || '暂时无法保存，草稿仍在这里。', true);
    } finally {
      busy = false;
      node.setAttribute('aria-busy', 'false');
      summary.setAttribute('aria-disabled', 'false');
      for (const control of [...controls.values(), proof, save]) control.disabled = false;
    }
  } }, '保存并开场');
  syncCounts();
  const node = el('div', { class: 'nb-editor nb-stack' }, inputs, reading, status,
    el('div', { class: 'nb-row nb-editor-foot' },
      el('small', {}, preview ? '仅保留在本页，刷新后清空。' : '存入独立故事 · 开场不调用模型'),
      el('div', { class: 'nb-buttons' }, proof, save)));
  return { node, isDirty, focus: () => (reading.hidden ? controls.get('title') : reading).focus() };
}
