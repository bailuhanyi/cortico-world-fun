import { el } from '../dom.js';
import { bytesToBase64, createCoverPng, encodePngTextChunk } from '../shared/png-card.js';
import { examples, guides, notebookTemplate, readingCopy, writingPrompt } from './creation.js';

function download(document, filename, content, type) {
  if (!document?.createElement || typeof Blob !== 'function' || !globalThis.URL?.createObjectURL) return false;
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  try { link.click(); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return true;
}

export function copyText(button, label, text) {
  const status = el('span', { role: 'status' });
  return el('div', { class: 'fun-story-row' }, button(label, async () => {
    try {
      await globalThis.navigator.clipboard.writeText(text);
      status.replaceChildren(document.createTextNode('已复制'));
    } catch {
      const output = el('textarea', { rows: '5', readonly: '', 'aria-label': '手动复制内容' });
      output.value = text;
      status.replaceChildren(document.createTextNode('请手动复制下方文字。'), output);
      output.select?.();
    }
  }), status);
}

export function shareButtons(button, json, title, filename) {
  const notice = el('span', { role: 'status' });
  const save = (png) => {
    try {
      const content = png ? encodePngTextChunk(
        createCoverPng({ title, subtitle: '从0开始的肥鱼大冒险 · 故事卡' }),
        'cortico-fun-story', bytesToBase64(new TextEncoder().encode(json)),
      ) : json;
      const saved = download(notice.ownerDocument ?? document, `${filename}.${png ? 'png' : 'json'}`, content, png ? 'image/png' : 'application/json');
      notice.textContent = saved ? '已请求下载，请检查下载目录。' : '当前窗口无法下载，请复制 JSON 保存。';
    } catch { notice.textContent = '无法生成文件，请复制 JSON 保存。'; }
  };
  return el('div', { class: 'fun-story-row' }, button('下载故事文件', () => save(false)),
    button('导出故事卡 (PNG)', () => save(true)), copyText(button, '复制 JSON', json), notice);
}

export function notebookSharing(story, button) {
  const output = el('div', { class: 'nb-stack', role: 'status' });
  const filename = story.title.replace(/[\\/:*?"<>|\u0000-\u001f]/gu, '_').slice(0, 50);
  return el('details', { class: 'nb-details' }, el('summary', {}, '分享模板与保存正文'),
    el('p', {}, '群文件请用模板。只导出名称、背景、开场白和规则，分享前请检查手写内容。'),
    button('导出自由故事模板', () => {
      const json = JSON.stringify(notebookTemplate(story), null, 2);
      const review = el('textarea', { rows: '5', readonly: '', 'aria-label': '即将分享的模板' });
      review.value = json;
      output.replaceChildren(review, shareButtons(button, json, story.title, `故事-${filename}`));
    }, { key: 'nb-share', small: true }),
    el('p', {}, '个人正文包含你和鱼的对话，只供自己留念。'),
    button('查看个人正文', () => {
      const text = readingCopy(story);
      const preview = el('textarea', { rows: '6', readonly: '', 'aria-label': '个人正文，含对话' });
      preview.value = text;
      const notice = el('p', {}, '含私人对话，请勿当作故事模板转发。');
      output.replaceChildren(notice, preview, button('保存个人正文 TXT', () => {
        if (!download(output.ownerDocument ?? document, `个人正文-${filename}.txt`, text, 'text/plain;charset=utf-8')) notice.textContent = '请手动复制正文保存。';
      }, { key: 'nb-save-reading', small: true }));
    }, { key: 'nb-reading', small: true }), output);
}

export function guideShelf(button, useExample) {
  const select = el('select', { 'aria-label': '选择编写规则' },
    guides.map(([id, title]) => el('option', { value: id }, title)));
  const content = el('div', { class: 'fun-story-guide-content' });
  const show = () => {
    const [key, title, intro] = guides.find(([id]) => id === select.value) ?? guides[0];
    const json = JSON.stringify(examples[key], null, 2);
    const output = el('textarea', { rows: '9', readonly: '', 'aria-label': '示例文件内容' });
    output.value = json;
    content.replaceChildren(el('h3', {}, title), el('p', {}, intro),
      copyText(button, '复制编写规则和示例', writingPrompt(key)),
      el('details', {}, el('summary', {}, `查看示例 · ${examples[key].title ?? examples[key].name}`), output,
        key === 'place' ? copyText(button, '复制地点示例', json) : button('用这个示例试一试', () => useExample(json))));
  };
  select.addEventListener('change', show);
  show();
  return el('section', { class: 'fun-story-guides fun-story-mode-pane' }, select, content,
    el('p', { class: 'fun-story-note' }, '把规则发给常用的 AI，替换【】里的想法。将生成的故事粘贴到「从文件导入」，如有错误可复制修复说明。地点请到「地点册」粘贴导入。'));
}
