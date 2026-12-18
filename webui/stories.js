/** Venue story pack authoring for Coo WebUI. */
import { storyText } from './ui-text.js';
import { venueArtwork } from './artwork.js';
import { el } from './dom.js';
import { createCard, createBadge } from './shared/components.js';
import { SHARED_CSS } from './shared/styles.js';
import { createNotebookEditor } from './story/notebook-editor.js';
import { NOTEBOOK_EDITOR_STYLES } from './story/styles.js';
import { base64ToBytes, decodePngTextChunk } from './shared/png-card.js';
import { storySource, repairHints } from './story/creation.js';
import { copyText, guideShelf, shareButtons } from './story/sharing.js';
const CSS = `
.fun-stories{--fs-line:var(--border,#dfe6df);--fs-ink:var(--foreground,#243b38);--fs-dim:var(--muted-foreground,#6a7c76);--fs-card:var(--surface,#fffefa);--fs-soft:color-mix(in srgb,var(--fs-card) 93%,var(--fs-ink));--fs-accent:var(--accent,#397568);--fs-error:var(--destructive,#b34a45);font:14px/1.7 var(--sans,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);color:var(--fs-ink);padding:8px 4px 24px;overflow-wrap:anywhere;container-type:inline-size}
.fun-stories *{box-sizing:border-box}
.fun-stories h2,.fun-stories h3,.fun-stories h4,.fun-stories p{margin:0}
.fun-stories h2{font-size:20px}.fun-stories h3{font-size:15px}.fun-stories h4{font-size:14px}
.fun-story-heading{margin-bottom:14px;padding:4px 0 12px;border-bottom:1px solid var(--fs-line)}
.fun-story-note,.fun-story-field,.fun-story-feedback{color:var(--fs-dim);font-size:12px}
.fun-story-editor,.fun-story-pack{border:1px solid var(--fs-line);border-radius:16px;background:var(--fs-card);padding:16px;margin-bottom:12px;box-shadow:0 5px 18px color-mix(in srgb,var(--fs-ink) 5%,transparent)}
.fun-story-editor{background:var(--fs-soft);margin-bottom:16px}
.fun-stories [hidden]{display:none!important}.fun-story-authoring{min-width:0}.fun-story-editor-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}.fun-story-editor-head h3{margin-right:auto}.fun-story-editor-toggle{white-space:normal}.fun-story-dirty{color:var(--fs-error);font-size:12px}.fun-stories :is(input,select,textarea,fieldset,section,details){min-width:0;max-width:100%}.fun-story-author-content{margin-top:10px}.fun-story-advanced{margin:8px 0 14px}.fun-story-advanced>summary{cursor:pointer;font-weight:600}.fun-story-editor>summary{cursor:pointer;font-weight:600}
.fun-story-guides,.fun-story-guide-content{display:grid;gap:12px}
.fun-story-guides select{width:100%;min-height:40px}
.fun-story-guide-content,.fun-story-intake:not(:empty){background:var(--fs-card);border:1px solid var(--fs-line);border-radius:12px;padding:14px}
.fun-story-guides summary,.fun-story-advanced summary{cursor:pointer;color:var(--fs-ink);font-weight:600}
.fun-stories .fun-story-authoring :is(.fun-story-note,.fun-story-mode-note,.fun-story-feedback,.fun-story-file-note){color:var(--fs-ink);font-size:13px}
.fun-stories .fun-story-authoring button{min-height:36px;font-size:13px}
.fun-stories .fun-story-authoring [data-state=error]{color:var(--fs-error)}
.fun-story-intake{margin-block:10px}
.fun-story-intake p{white-space:pre-wrap}
.fun-story-row{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;margin:6px 0}
.fun-story-row>h3,.fun-story-row>h4{margin-right:auto}
.fun-story-field{display:block;font-weight:600}
.fun-story-row label{display:inline-flex;align-items:center;gap:5px}
.fun-stories button,.fun-stories select,.fun-stories textarea,.fun-story-grid input{font:inherit;color:inherit;background:var(--fs-card);border:1px solid var(--fs-line);border-radius:var(--radius-sm,6px);padding:4px 9px}
.fun-stories button,.fun-stories select{min-height:31px;max-width:100%}
.fun-stories button{cursor:pointer}
.fun-stories button:hover{border-color:var(--fs-accent)}
.fun-stories button[aria-disabled=true]{opacity:.55;cursor:default}
.fun-stories :is(button,select,textarea,input):focus-visible{outline:2px solid var(--fs-accent);outline-offset:2px}
.fun-stories .fun-story-primary{border-color:var(--fs-accent);background:var(--fs-accent);color:var(--accent-foreground,#fff);font-weight:600}
.fun-stories .fun-story-danger,.fun-story-errors{color:var(--fs-error)}
.fun-stories textarea{display:block;width:100%;margin:4px 0;resize:vertical;font:12px/1.55 ui-monospace,Consolas,monospace}
.fun-story-badge{font-size:11.5px;color:var(--fs-dim);border:1px solid var(--fs-line);border-radius:999px;padding:0 7px;background:var(--fs-soft)}
.fun-story-unavailable{border-style:dashed}
.fun-stories ul,.fun-stories ol{margin:3px 0;padding-inline-start:19px}
.fun-story-feedback>:empty,.fun-story-result:empty,.fun-story-confirm:empty{display:none}
.fun-story-counter{display:block;text-align:right;color:var(--fs-dim);font-size:11px;font-weight:400}.fun-story-inline-hint{display:block;color:var(--fs-dim);font-size:11px;font-weight:400}.fun-story-inline-hint[data-state=error]{color:var(--fs-error)}.fun-story-tabs,.fun-story-template-row{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}.fun-story-tabs [aria-selected=true]{border-color:var(--fs-accent);background:var(--fs-soft);font-weight:700}.fun-story-preview{border:1px solid var(--fs-line);border-radius:12px;background:var(--fs-card);padding:12px}
.fun-story-confirm,.fun-story-result{margin-top:8px}
.fun-story-node{padding:5px 0;border-bottom:1px solid var(--fs-line)}
.fun-story-node:last-child{border-bottom:0}
.fun-story-node p{white-space:pre-wrap}
/* 作品库页签只露「已收录故事包」，编写故事页签只露编写表单：同一块，按 data-mode 切。 */
.fun-story-pane[data-mode=packs] .fun-story-heading,.fun-story-pane[data-mode=packs] .fun-story-authoring{display:none!important}
.fun-story-pane[data-mode=author] .fun-story-library{display:none!important}.fun-story-editor-head{padding-bottom:4px}
.fun-story-mode{display:flex;gap:6px;margin:4px 0 10px;flex-wrap:wrap;align-items:center}
.fun-story-mode button{border:1px solid var(--fs-line);border-radius:99px;background:var(--fs-card);color:inherit;padding:5px 12px;font:inherit;font-size:12px;cursor:pointer}
.fun-story-mode button[aria-pressed=true]{border-color:var(--fs-accent);background:color-mix(in srgb,var(--fs-accent) 12%,var(--fs-card));font-weight:700}
.fun-story-mode-note{margin:0 0 8px;color:var(--fs-dim);font-size:11.5px}
/* 从文件导入：选文件是主路径，粘贴保留 */
.fun-story-file{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0 4px}
.fun-stories .fun-story-file-btn{min-height:0;padding:5px 14px;border:1px solid var(--fs-accent);border-radius:999px;background:var(--fs-card);color:var(--fs-accent);font-size:12.5px;font-weight:600}
.fun-story-file-btn:hover{background:color-mix(in srgb,var(--fs-accent) 8%,var(--fs-card))}
.fun-story-file-note{margin:0;font-size:11.5px;color:var(--fs-dim)}
.fun-story-file-note[data-state=ok]{color:var(--fs-accent)}
.fun-story-file-note[data-state=error]{color:var(--fs-error)}
/* 地点编号对不上时的就地改绑（导入失败与作品卡共用） */
.fun-story-bind{margin:8px 0;padding:8px 10px;border:1px dashed var(--fs-line);border-radius:10px;background:color-mix(in srgb,var(--fs-accent) 5%,var(--fs-card))}
.fun-story-bind>.fun-story-note{margin:0 0 4px}
.fun-story-bind .fun-story-row{margin:0}
.fun-story-bind .fun-story-bind-place{max-width:100%}
/* 作品库：一个创建入口 + 作品卡；去掉右栏，正文收窄到 1040 居中 */
.fun-story-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px 18px;flex-wrap:wrap;padding-bottom:14px;margin-bottom:18px;border-bottom:1px solid var(--fs-line)}
.fun-story-head h2{margin:3px 0 5px}
.fun-story-kicker{font-size:11px;letter-spacing:.14em;color:var(--fs-dim);text-transform:uppercase}
.fun-story-head-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.fun-story-new{min-height:40px!important;padding:0 18px!important;border-radius:999px!important;white-space:nowrap}
.fun-stories{max-width:1040px;margin:0 auto}
.fun-story-layout{display:grid;gap:20px}
.fun-story-main{min-width:0}
@media(max-width:999px){.fun-stories{max-width:none}}
.fun-story-filters{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0 14px}
.fun-story-filters button{border-radius:999px;padding:5px 13px;background:transparent;min-height:32px;font-size:12.5px}
.fun-story-filters button[aria-pressed=true]{border-color:var(--fs-accent);background:color-mix(in srgb,var(--fs-accent) 12%,var(--fs-card));font-weight:700}
.fun-story-count{font-size:11.5px;color:var(--fs-dim);margin-left:auto}
.fun-story-pack{padding:0;overflow:hidden}
@media(min-width:720px){.fun-story-pack{display:grid;grid-template-columns:132px minmax(0,1fr);align-items:stretch}}
.fun-story-cover{display:flex;align-items:center;justify-content:center;min-height:96px;padding:12px;background:color-mix(in srgb,var(--fs-accent) 5%,var(--fs-card));border-right:1px solid var(--fs-line);color:color-mix(in srgb,var(--fs-ink) 66%,var(--fs-card));--f-card:color-mix(in srgb,var(--fs-card) 88%,var(--fs-ink) 12%)}
.fun-story-cover svg{display:block;width:100%;height:auto;max-height:118px}
.fun-story-body{min-width:0;padding:12px 14px}
.fun-story-body>p{margin-top:5px}
.fun-story-body>.fun-story-row:last-of-type{margin-bottom:0}
.fun-story-body .fun-story-result,.fun-story-body .fun-story-confirm,.fun-story-body .fun-story-feedback{margin-top:8px}
@media(max-width:719px){
  .fun-story-cover{border-right:0;border-bottom:1px solid var(--fs-line);min-height:0;padding:8px 14px}
  .fun-story-cover svg{max-height:74px}
}
@media(max-width:420px){.fun-stories{padding-inline:0}.fun-story-editor{padding:10px}.fun-story-body{padding:10px 11px}}
.fun-stories .fun-story-pack{padding:0}
.fun-story-pack>.fun-ui-card-body{display:contents}
.fun-stories .fun-ui-badge{font-size:11px}
.fun-ui .fun-stories{--fs-line:var(--fun-ui-border);--fs-ink:var(--fun-ui-foreground);--fs-dim:var(--fun-ui-muted);--fs-card:var(--fun-ui-surface);--fs-accent:var(--fun-ui-open)}
.fun-stories .fun-story-authoring{padding:0;background:none;border:0;box-shadow:none;font-size:15px}
.fun-story-authoring .fun-story-editor-head:has(.fun-story-dirty[hidden]){display:none}
.fun-story-authoring .fun-story-mode{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:var(--fs-soft);padding:4px;border-radius:12px}
.fun-stories .fun-story-mode .fun-story-mode-tab{min-height:42px;padding:6px 2px;border:1px solid transparent;border-radius:9px;background:none;color:var(--fs-ink);font-size:14px;white-space:normal}
.fun-stories .fun-story-mode .fun-story-mode-tab[aria-pressed=true]{background:var(--fs-card);border-color:var(--fs-line);color:var(--fs-accent)}
.fun-stories .fun-story-authoring :is(.fun-story-mode-note,.fun-story-field,.fun-story-file-note,.fun-story-note,.fun-story-feedback,button){font-size:14px;line-height:1.6}
.fun-stories .fun-story-authoring .fun-story-mode-note{margin:10px 0 14px}
.fun-stories .fun-story-authoring .fun-story-file-btn{color:var(--fun-ui-accent-foreground);background:var(--fun-ui-accent);border:0;min-height:42px;border-radius:10px}
.fun-stories .fun-story-authoring details>summary{padding:9px 0;font-size:14px}
.fun-story-authoring .fun-story-intake:not(:empty){margin:10px 0}
.fun-story-preview:not([hidden])+.fun-story-intake .fun-story-draft-summary{display:none}
.fun-story-preview:not([hidden])+.fun-story-intake:not(:empty){border:0;background:none;padding:0}
.fun-story-authoring .fun-story-preview{font-size:15px;overflow-wrap:anywhere}
.fun-story-authoring .fun-story-inline-hint{font-size:14px}
.fun-story-authoring .fun-story-json{min-height:110px;max-height:32vh}
.fun-story-authoring .fun-story-json-pane>details{margin-top:12px;border-top:1px solid var(--fs-line)}
`;

function messageList(messages) {
  return messages?.length ? el('ul', {}, messages.map((message) => el('li', {}, String(message)))) : null;
}

function feedback() {
  const status = el('div', { role: 'status' });
  const alert = el('div', { class: 'fun-story-errors', role: 'alert' });
  return {
    node: el('div', { class: 'fun-story-feedback' }, status, alert),
    set(text = '', result) {
      const warnings = messageList(result?.warnings);
      status.replaceChildren(...[text ? document.createTextNode(text) : null, warnings].filter(Boolean));
      const errors = [...new Set([result?.error, ...(result?.errors ?? [])].filter(Boolean))];
      if (result?.ok === false && !errors.length) errors.push('操作失败，请重试。');
      alert.replaceChildren(...(errors.length ? [messageList(errors)] : []));
    },
  };
}

function previewGraph(result) {
  if (result.free) return el('section', { class: 'fun-story-graph' }, el('h4', {}, result.title),
    el('p', {}, result.setting?.premise), el('p', {}, result.setting?.opening),
    el('p', { class: 'fun-story-note' }, (result.setting?.locations ?? []).join(' · ')));
  const nodes = (result.nodes ?? []).map((node) => {
    const when = node.when && Object.keys(node.when).length
      ? `条件：${typeof node.when === 'string' ? node.when : JSON.stringify(node.when)}` : '';
    const choices = (node.choices ?? []).map((choice) => el('li', {}, `${choice.label || choice.id} → ${choice.next || '结束'}`));
    return el('li', { class: 'fun-story-node' },
      el('strong', {}, `${node.id}${node.area ? ` · ${node.area}` : ''}`),
      node.event ? el('p', {}, node.event) : null,
      when ? el('p', { class: 'fun-story-note' }, when) : null,
      node.next ? el('p', { class: 'fun-story-note' }, `下一节点 → ${node.next}`) : null,
      choices.length ? el('ul', {}, choices) : null,
      !node.next && !choices.length ? el('p', { class: 'fun-story-note' }, '结束') : null);
  });
  return el('section', { class: 'fun-story-graph', 'aria-label': '只读节点图' },
    el('h4', {}, result.title || '节点图'),
    el('p', { class: 'fun-story-note' }, result.eligible ? '当前预览条件匹配' : '当前预览条件未匹配'),
    el('ol', {}, nodes));
}

export function mountStories(ctx) {
  const { root } = ctx;
  const t = storyText(ctx.language);
  const box = el('div', { class: 'fun-ui fun-stories' });
  root.replaceChildren(el('style', {}, SHARED_CSS + CSS + NOTEBOOK_EDITOR_STYLES), box);
  let disposed = false;
  let modeVersion = 0;
  let loadingList;
  let busy = false;
  let listRequest = 0;
  let lastPacks;
  let draftEdits = 0;
  let jsonBaseline = '';
  let editingId = '';
  const jsonDrafts = new Map();
  const dirtyBadge = el('span', { class: 'fun-story-dirty', role: 'status' });
  const authorContent = el('div', { class: 'fun-story-author-content', id: 'fun-story-author-content' });
  const authoring = el('section', { class: 'fun-story-editor fun-story-authoring', 'aria-label': t.storyEditorTitle },
    el('div', { class: 'fun-story-editor-head' }, el('h3', {}, t.storyEditorTitle), dirtyBadge), authorContent);
  function updateDirty() {
    const otherDirty = [...jsonDrafts].some(([id, cached]) => id !== editingId && cached.value !== cached.baseline);
    const dirty = Boolean(notebook?.isDirty() || draft?.value !== jsonBaseline || otherDirty);
    dirtyBadge.textContent = dirty ? t.storyEditorDirty : '';
    dirtyBadge.hidden = !dirty;
  }
  function setExpanded(_value, scroll = false) {
    authorContent.hidden = false;
    updateDirty();
    if (scroll) authoring.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }

  function button(text, handler, attrs = {}) {
    const node = el('button', { type: 'button', ...attrs }, text);
    node.addEventListener('click', () => {
      if (node.getAttribute('aria-disabled') !== 'true' && !ctx.signal?.aborted) handler();
    });
    return node;
  }

  const errorResult = (error) => ({ ok: false, error: error?.message ?? String(error) });
  function setBusy(value) {
    busy = value;
    for (const node of box.querySelectorAll('.fun-story-action')) node.setAttribute('aria-disabled', String(value));
  }
  async function run(report, pending, method, args, render) {
    if (busy) return;
    setBusy(true);
    report.set(pending);
    try {
      const result = await ctx.invoke(method, [args]);
      if (!ctx.signal?.aborted) await render(result ?? { ok: false, error: '返回结果为空。' });
      return result;
    } catch (error) {
      if (!ctx.signal?.aborted) report.set('', errorResult(error));
      return errorResult(error);
    } finally {
      if (!ctx.signal?.aborted) setBusy(false);
    }
  }

  const place = el('select', { class: 'fun-story-place' });
  const defaultPlace = () => el('option', { value: '' }, '默认地点');
  place.appendChild(defaultPlace());
  const draft = el('textarea', { class: 'fun-story-json', rows: '8', spellcheck: 'false', placeholder: '粘贴故事包 JSON…' });
  const overwrite = el('input', { type: 'checkbox', class: 'fun-story-overwrite' });
  const editorReport = feedback();
  const editorResult = el('div', { class: 'fun-story-result' });
  const intake = el('div', { class: 'fun-story-intake', 'aria-live': 'polite' });
  let fileSequence = 0;
  let acceptedRevision;
  overwrite.addEventListener('change', () => {
    acceptedRevision = overwrite.checked ? conflict()?.revision : undefined;
  });
  function conflict() {
    try {
      const { pack } = storySource(draft.value);
      return pack?.id ? lastData?.packs?.find(row => row.id === pack.id) : undefined;
    } catch { return undefined; }
  }
  function describeDraft() {
    intake.replaceChildren();
    if (!draft.value?.trim()) return;
    let source;
    try { source = storySource(draft.value); } catch (error) {
      intake.replaceChildren(el('p', { class: 'fun-story-errors' }, error.message));
      return;
    }
    const { pack, template } = source;
    const title = template?.title ?? pack?.title;
    const meta = pack?.metadata;
    const text = value => typeof value === 'string' ? value : '';
    const existing = pack?.id && lastData?.packs?.find(row => row.id === pack.id);
    const sameTitle = !existing && lastData?.packs?.some(row => row.title === title);
    const kind = template ? '自由故事 · 新建独立存档' : pack.version === 3 ? '自由故事' : '选项式故事';
    const details = [kind, meta?.participation === 'duo' ? '双人' : meta?.participation === 'group' ? '多人' : template ? '' : '单人',
      text(meta?.author), text(meta?.release), Number.isInteger(meta?.durationMinutes) && `${meta.durationMinutes} 分钟`];
    intake.replaceChildren(el('div', { class: 'fun-story-draft-summary' },
      el('h4', {}, text(title) || '未命名作品'),
      el('p', { class: 'fun-story-note' }, details.filter(Boolean).join(' · ')),
      el('p', {}, template?.premise ?? (text(meta?.synopsis) || text(pack?.description)))),
      el('p', { class: 'fun-story-note' }, template ? '确认导入会创建新故事，原有存档保留。' :
        pack?.placeId && lastData && !lastData.places.some(row => row.id === pack.placeId) ? '缺少日常偶遇入口，仍可独立游玩。' :
        sameTitle ? '有同名作品，编号不同，导入后两篇并存。' : '请先检查作品，只有确认导入才会保存。'));
    if (existing) {
      intake.appendChild(el('p', {}, `作品库已有《${existing.title}》${existing.metadata?.release ? ` · ${existing.metadata.release}` : ''}。${existing.builtin ? '内置作品只能另存。' : '更新会替换旧版，旧检查点可能不能重开。建议另存。'}`));
      intake.appendChild(button('另存为新作品', () => {
        if (busy || (editingId && !canReplaceDraft())) return;
        let suffix = 2;
        let id;
        do { id = `${pack.id.slice(0, 18)}-${suffix++}`; } while (lastData.packs.some(row => row.id === id));
        replaceDraft(JSON.stringify({ ...pack, id, title: `${text(title).slice(0, 72)}（副本）` }));
        editorReport.set('已生成副本草稿，确认导入后两篇并存。');
      }));
    }
  }
  function replaceDraft(value) {
    if (editingId) retainJson();
    editingId = '';
    editingLabel.textContent = '';
    jsonBaseline = '';
    draft.value = value;
    draftEdits += 1;
    overwrite.checked = false;
    acceptedRevision = undefined;
    hideImportBind();
    editorResult.replaceChildren();
    editorReport.set();
    setAuthorMode('json');
    setJsonSubTab('edit');
    describeDraft();
  }
  // 包里地点本地没有时的「就地改绑」：导入失败或校验发现地点缺失都落到这里，
  // 选一处现有地点后，下一次「导入故事包」会带上 bindPlaceId 一次完成改绑。
  const importBind = el('div', { class: 'fun-story-bind fun-story-bind-import', hidden: true });
  let bindTarget = '';
  function hideImportBind() { importBind.hidden = true; importBind.replaceChildren(); bindTarget = ''; }
  function showImportBind(placeId) {
    const venues = lastData?.places ?? [];
    if (!venues.length) return;
    const select = el('select', { class: 'fun-story-bind-place', 'aria-label': '导入时绑定到的地点' });
    select.appendChild(el('option', { value: '' }, '选择要绑定到的地点'));
    for (const venue of venues) select.appendChild(el('option', { value: venue.id }, `${venue.name || venue.id} · ${venue.id}`));
    // 重试导入时保留刚才选好的那一处；只有换草稿或导入成功才清掉。
    select.value = venues.some((venue) => venue.id === bindTarget) ? bindTarget : '';
    select.addEventListener('change', () => { bindTarget = select.value; });
    importBind.replaceChildren(
      el('p', { class: 'fun-story-note' }, `本机没有「${placeId}」，仍可直接导入游玩。想在日常出游中偶遇这篇故事，可以另选一处入口。`),
      el('div', { class: 'fun-story-row' }, select));
    importBind.hidden = false;
  }
  // List renders and pending requests never replace the editable control.
  draft.addEventListener('input', () => {
    draftEdits += 1;
    if (overwrite.checked && (!editingId || conflict()?.id !== editingId)) {
      overwrite.checked = false;
      acceptedRevision = undefined;
    }
    if (!busy) editorReport.set();
    editorResult.replaceChildren();
    hideImportBind();
    describeDraft();
    updateDirty();
  });
  const editingLabel = el('p', { class: 'fun-story-note fun-story-editing', role: 'status' });
  const retainJson = () => jsonDrafts.set(editingId, { value: draft.value, baseline: jsonBaseline, overwrite: overwrite.checked, revision: acceptedRevision });
  function loadJson(value, id = '', title = '') {
    // 在「作品库」页签点「编辑」时，先切到编写故事，再填表单。
    ctx.openEditor?.();
    retainJson();
    editingId = id;
    const cached = jsonDrafts.get(id);
    const retained = id && cached?.value === cached?.baseline ? null : cached;
    draft.value = retained?.value ?? value;
    jsonBaseline = retained?.baseline ?? value;
    overwrite.checked = retained?.overwrite ?? false;
    acceptedRevision = retained?.revision;
    hideImportBind();
    describeDraft();
    setJsonSubTab('edit');
    draftEdits += 1;
    editingLabel.textContent = id ? `${t.storyEditing} · ${title || id}` : '';
    editorResult.replaceChildren();
    editorReport.set(retained && retained.value !== retained.baseline ? t.storyEditRetained : id ? t.storyEditLoaded : t.storyNewJsonReady);
    setAuthorMode('json');
    setExpanded(true, true);
    draft.focus({ preventScroll: true });
  }

  function reportIssue(result, source, message) {
    const errors = repairHints(result, source);
    editorReport.set(message, { ok: false, errors });
    if (result.placeMissing || /同 ID|内置作品|进度|存档|上限.*保存|正在游玩|版本已变化/.test(result.error ?? '')) return;
    const instruction = `请修复上一次输出的故事，保留原剧情和合法编号。只返回完整的 JSON，不要解释。检查以下问题\n${errors.join('\n')}`;
    editorResult.appendChild(copyText(button, '复制给 AI 的修复说明', instruction));
  }
  function playDraft(json, path = []) {
    const edits = draftEdits;
    void run(editorReport, '正在试玩…', 'playtest', { json, path }, result => {
      if (edits !== draftEdits) { editorReport.set(); return; }
      editorResult.replaceChildren();
      if (!result.ok) return reportIssue(result, json, '试玩失败。');
      const current = result.current;
      editorReport.set(result.complete ? '已到结局，未保存进度。' : '只读试玩，不调用模型或写入存档。');
      editorResult.appendChild(el('section', { class: 'fun-story-preview' }, el('h4', {}, result.title),
        result.path.map(step => el('p', {}, [step.event, step.option, step.result].filter(Boolean).join(' · '))),
        !result.complete && current ? el('p', {}, current.event, current.prompt !== current.event ? ` ${current.prompt}` : '') : null,
        result.free ? el('p', {}, '这里只展示自由故事开场。导入后可以继续互动。') : null,
        el('div', { class: 'fun-story-row' }, (current?.options ?? []).map(option =>
          button(option.label, () => playDraft(json, [...path, option.id]))), path.length ? button('重玩', () => playDraft(json)) : null)));
    });
  }
  async function importTemplate(template) {
    if (busy) return;
    const edits = draftEdits;
    const mode = modeVersion;
    const owner = ctx.onNotebookSaveStart?.();
    setBusy(true);
    editorReport.set('正在保存自由故事…');
    try {
      const result = await createStory(template);
      if (disposed || ctx.signal?.aborted) return;
      if (!result?.ok) { editorReport.set('导入失败。', result); return; }
      const active = edits === draftEdits && mode === modeVersion && authorMode === 'json';
      if (edits === draftEdits) { jsonBaseline = draft.value; updateDirty(); }
      const opened = ctx.onNotebookSaved?.(result, owner, active);
      editorReport.set(typeof opened === 'string' ? opened : `已保存《${template.title}》，可从「我的自由故事」继续。`);
    } catch (error) { editorReport.set('导入失败。', errorResult(error)); }
    finally { if (!disposed) setBusy(false); }
  }
  function editAction(text, method, pending) {
    return button(text, () => {
      const json = draft.value;
      const edits = draftEdits;
      const placeId = place.value;
      const args = method === 'template' ? (placeId ? { placeId } : {}) : { json };
      editorResult.replaceChildren();
      if (method !== 'template') {
        let source;
        try { source = storySource(json); }
        catch (error) { reportIssue(errorResult(error), json, '校验未通过。'); return; }
        args.json = source.json;
        if (source.template) {
          if (method === 'import') return void importTemplate(source.template);
          editorReport.set('自由故事模板校验通过。预览不会保存进度。');
          editorResult.appendChild(el('div', { class: 'fun-story-preview' }, el('h4', {}, source.template.title),
            el('p', {}, source.template.opening), el('p', {}, source.template.rules)));
          return;
        }
        if (method === 'playtest') return playDraft(args.json);
      }
      if (method === 'import') {
        if (overwrite.checked) {
          args.replace = true;
          args.expectedRevision = acceptedRevision ?? conflict()?.revision;
        }
        // 包里地点本地没有时，第二步带上玩家刚选好的绑定目标，一次导入就改绑。
        if (bindTarget) args.bindPlaceId = bindTarget;
      }
      void run(editorReport, pending, method, args, async (result) => {
        const changed = draftEdits !== edits || draft.value !== json;
        const previous = changed ? '上次提交：' : '';
        if (changed && method !== 'import') { editorReport.set('草稿已修改，已保留新内容。'); return; }
        if (!result.ok && !changed && method !== 'template') {
          reportIssue(result, args.json, method === 'import' ? '导入失败。' : '校验未通过。');
          if (result.placeMissing) showImportBind(result.placeId ?? '');
          return;
        }
        if (method === 'template') {
          if (result.ok && !changed && (!draft.value || draft.value === jsonBaseline) && canReplaceDraft()) {
            if (typeof result.json !== 'string') throw new Error('模板没有返回 JSON。');
            replaceDraft(result.json);
          } else if (result.ok && !changed) {
            const output = el('textarea', { class: 'fun-story-export', rows: '6', readonly: '', spellcheck: 'false' });
            output.value = result.json;
            editorResult.appendChild(output);
          }
          editorReport.set(result.ok ? (changed || draft.value !== result.json ? '草稿已修改，保留当前内容。' : '模板已填入。') : '', result);
        } else if (method === 'validate') {
          editorReport.set(previous + (result.ok ? (result.placeMissing ? '校验通过。缺少日常入口，仍可直接游玩。' : '校验通过。') : '校验未通过。'), result);
          if (result.ok && result.placeMissing) showImportBind(result.pack?.placeId ?? '');
        } else if (method === 'preview') {
          editorReport.set(previous + (result.ok ? '只读预览已生成。' : '预览失败。'), result);
          if (result.ok) editorResult.appendChild(previewGraph(result));
          if (result.ok && result.placeMissing) showImportBind(result.placeId ?? '');
        } else {
          editorReport.set(previous + (result.ok ? `已导入${result.id ? ` · ${result.id}` : ''}。` : '导入失败。'), result);
          if (!result.ok && result.placeMissing) showImportBind(result.placeId ?? '');
          if (result.ok) {
            if (!changed) {
              hideImportBind();
              jsonBaseline = json;
              overwrite.checked = false;
              acceptedRevision = undefined;
            }
            updateDirty();
            await load();
          }
        }
      });
    }, { class: `fun-story-action${method === 'import' ? ' fun-story-primary' : ''}` });
  }

  const loadReport = feedback();
  const libraryReport = feedback();
  const packList = el('div', { class: 'fun-story-list' });
  const refreshButton = button('刷新列表', () => { void load(); });
  let packFilter = 'all';
  let lastData = null;
  const countNote = el('span', { class: 'fun-story-count' });
  const filterButtons = [];
  const filters = el('nav', { class: 'fun-story-filters', 'aria-label': '作品筛选' });
  for (const [id, label] of [['all', '全部作品'], ['builtin', '内置故事'], ['mine', '我的作品']]) {
    const node = button(label, () => { packFilter = id; syncFilters(); renderCards(); }, { 'aria-pressed': 'false' });
    node.setAttribute('data-filter', id);
    filterButtons.push(node);
    filters.appendChild(node);
  }
  function syncFilters() {
    for (const node of filterButtons) node.setAttribute('aria-pressed', String(node.getAttribute('data-filter') === packFilter));
  }
  syncFilters();
  const createStory = story => ctx.notebookCreate ? ctx.notebookCreate(story)
    : ctx.storyCall ? ctx.storyCall('notebookCreate', story) : ctx.invoke('notebookCreate', [story]);
  const notebook = createNotebookEditor({
    create: createStory,
    preview: ctx.preview === true, onDirty: updateDirty,
    onSaveStart: () => ({ mode: modeVersion, owner: ctx.onNotebookSaveStart?.() }),
    onSaved: (result, started) => {
      const active = !disposed && !ctx.signal?.aborted && started.mode === modeVersion
        && authorMode === 'notebook' && root.isConnected !== false
        && root.getAttribute('data-mode') !== 'packs';
      return ctx.onNotebookSaved?.(result, started.owner, active);
    },
  });
  notebook.node.classList.add('fun-story-mode-pane');
  notebook.node.setAttribute('data-pane', 'notebook');
  function canReplaceDraft() {
    const pending = editingId ? jsonDrafts.get('') : { value: draft.value, baseline: jsonBaseline };
    if (!pending?.value || pending.value === pending.baseline) return true;
    const view = root.ownerDocument?.defaultView ?? globalThis;
    return typeof view.confirm === 'function' && view.confirm('导入区有未保存的草稿，要用新内容替换吗？');
  }
  const shelf = guideShelf(button, json => {
    if (busy || !canReplaceDraft()) return;
    replaceDraft(json);
    setJsonSubTab('preview');
    editorReport.set('示例已放入草稿，可以先试玩或确认导入。');
  });
  let authorMode = 'notebook';
  const MODES = [
    ['notebook', '快速开场', '填写名称、背景和开场白，三项即可开场，无需绑定日常地点。'],
    ['ai', 'AI 编写规则', '选好玩法，复制规则交给你常用的 AI。这里不会自动发送内容。'],
    ['json', '从文件导入', '选择群文件，或粘贴 AI 生成的内容。仅导入可信作品，先看预览再保存。'],
  ];
  const modeButtons = new Map(MODES.map(([id, label]) => [id, button(label, () => setAuthorMode(id), { class: 'fun-story-mode-tab', 'aria-pressed': 'false' })]));
  const modeBar = el('div', { class: 'fun-story-mode', role: 'group', 'aria-label': '从哪儿开始' }, [...modeButtons.values()]);
  const modeNote = el('p', { class: 'fun-story-mode-note' });
  function setAuthorMode(mode) {
    if (authorMode !== mode) modeVersion += 1;
    authorMode = mode;
    for (const [id, node] of modeButtons) node.setAttribute('aria-pressed', String(id === mode));
    shelf.hidden = mode !== 'ai';
    jsonPane.hidden = mode !== 'json';
    notebook.node.hidden = mode !== 'notebook';
    modeNote.textContent = MODES.find(([id]) => id === mode)?.[2] ?? '';
    updateDirty();
    if (mode === 'json') void ensureLoaded();
  }
  // 选文件是导入的主路径：读成文本后仍走原有校验 / 导入，粘贴也保留。
  const MAX_STORY_JSON_BYTES = 32 * 1024;
  const MAX_STORY_PNG_BYTES = 2 * 1024 * 1024;
  const jsonFile = el('input', { type: 'file', accept: '.json,.png,application/json,image/png', hidden: true, class: 'fun-story-json-file', 'aria-label': '选择故事包 JSON 或 PNG 文件' });
  const jsonFileNote = el('p', { class: 'fun-story-file-note', role: 'status' }, '单个 .json（≤ 32 KB）或 PNG 故事卡（图片 ≤ 2 MB、内含故事 JSON ≤ 32 KB）；也可以直接粘贴到下面');
  const jsonPick = button('选择 JSON / PNG 文件…', () => jsonFile.click(), { class: 'fun-story-file-btn' });
  jsonFile.addEventListener('change', () => {
    const file = jsonFile.files?.[0];
    jsonFile.value = '';
    if (!file) return;
    const sequence = ++fileSequence;
    const edits = draftEdits;
    const mode = modeVersion;
    const outdated = () => disposed || ctx.signal?.aborted || sequence !== fileSequence || edits !== draftEdits || mode !== modeVersion;
    const size = Number(file.size) || 0;
    const isPng = String(file.type).toLowerCase() === 'image/png' || /\.png$/iu.test(file.name);
    if (!isPng && size > MAX_STORY_JSON_BYTES) {
      jsonFileNote.setAttribute('data-state', 'error');
      jsonFileNote.textContent = `「${file.name}」有 ${(size / 1024).toFixed(1)} KB，超过 32 KB 上限`;
      return;
    }
    if (isPng && size > MAX_STORY_PNG_BYTES) {
      jsonFileNote.setAttribute('data-state', 'error');
      jsonFileNote.textContent = `「${file.name}」有 ${(size / (1024 * 1024)).toFixed(2)} MB，超过 2 MB PNG 故事卡容器上限`;
      return;
    }
    void (async () => {
      try {
        let text;
        let payloadBytes = size;
        if (isPng) {
          const rawPng = new Uint8Array(await file.arrayBuffer());
          if (rawPng.byteLength > MAX_STORY_PNG_BYTES) {
            throw new Error(`「${file.name}」有 ${(rawPng.byteLength / (1024 * 1024)).toFixed(2)} MB，超过 2 MB PNG 故事卡容器上限`);
          }
          const encoded = decodePngTextChunk(rawPng, 'cortico-fun-story');
          if (!encoded) throw new Error('这张 PNG 没有故事卡元数据。');
          const decodedBytes = base64ToBytes(encoded);
          payloadBytes = decodedBytes.byteLength;
          if (payloadBytes > MAX_STORY_JSON_BYTES) {
            throw new Error(`故事卡内故事 JSON 有 ${(payloadBytes / 1024).toFixed(1)} KB，超过 32 KB 上限。`);
          }
          text = new TextDecoder('utf-8', { fatal: true }).decode(decodedBytes).replace(/^\uFEFF/, '');
        } else {
          text = String(await file.text()).replace(/^\uFEFF/, '');
          payloadBytes = new TextEncoder().encode(text).byteLength;
          if (payloadBytes > MAX_STORY_JSON_BYTES) {
            throw new Error(`「${file.name}」有 ${(payloadBytes / 1024).toFixed(1)} KB，超过 32 KB 上限`);
          }
        }
        if (outdated()) return;
        const source = storySource(text);
        if (!canReplaceDraft()) return;
        replaceDraft(source.json);
        setJsonSubTab('preview');
        jsonFileNote.setAttribute('data-state', 'ok');
        jsonFileNote.textContent = isPng
          ? `已选 ${file.name} · ${(size / 1024).toFixed(1)} KB（正文 ${(payloadBytes / 1024).toFixed(1)} KB）`
          : `已选 ${file.name} · ${(size / 1024).toFixed(1)} KB`;
        updateDirty();
      } catch (error) {
        if (outdated()) return;
        jsonFileNote.setAttribute('data-state', 'error');
        jsonFileNote.textContent = error instanceof SyntaxError || /JSON 格式不正确/.test(error?.message)
          ? '这个文件不是有效的 JSON，先确认导出的是故事包。'
          : error?.message || '这个文件读不出来，换一个 .json 或 .png 试试。';
      }
    })();
  });
  const jsonDraftLabel = el('label', { class: 'fun-story-field' }, '粘贴 AI 生成的内容或故事 JSON', draft);
  const jsonPreviewBox = el('div', { class: 'fun-story-preview', hidden: true });
  let jsonSubTab = 'edit';
  const renderJsonPreview = () => {
    const raw = String(draft.value ?? '').trim();
    if (!raw) {
      jsonPreviewBox.replaceChildren(el('p', { class: 'fun-story-note' }, '还没有 JSON 内容，先在「编辑」页签粘贴或选择文件。'));
      return;
    }
    let parsed;
    try {
      const source = storySource(raw);
      if (source.template) {
        jsonPreviewBox.replaceChildren(el('h4', {}, source.template.title), createBadge('自由故事 · 新建独立存档'),
          el('p', {}, source.template.premise), el('p', {}, source.template.opening));
        return;
      }
      parsed = source.pack;
    } catch {
      jsonPreviewBox.replaceChildren(el('p', { class: 'fun-story-inline-hint', 'data-state': 'error' }, 'JSON 格式有误，请切回「编辑」页签检查语法。'));
      return;
    }
    const pack = parsed;
    const isFree = pack?.version === 3 || pack?.metadata?.mode === 'free';
    const part = pack?.metadata?.participation === 'duo' ? '双人' : pack?.metadata?.participation === 'group' ? '多人' : '单人';
    const nodeCount = Array.isArray(pack?.nodes) ? pack.nodes.length : isFree ? 1 : 0;
    const placeId = typeof pack.placeId === 'string' ? pack.placeId.trim() : '';
    const localPlaces = lastData?.places ?? [];
    const matchedPlace = placeId ? localPlaces.find((item) => item.id === placeId) : null;
    const placeStatus = !placeId
      ? '仅在作品库开始'
      : localPlaces.length && !matchedPlace
        ? `本机没有「${placeId}」，仍可直接游玩`
        : matchedPlace?.name || placeId;
    const warnings = [];
    if (!pack?.title) warnings.push('缺少故事标题（title）');
    if (!isFree && (!Array.isArray(pack?.nodes) || !pack.nodes.length)) warnings.push('选项式故事缺少 nodes 节点列表');
    if (!isFree && !pack?.start) warnings.push('缺少起始节点（start）');
    const meta = pack.metadata ?? {};
    const credits = [meta.author, meta.release, Number.isInteger(meta.durationMinutes) && `约 ${meta.durationMinutes} 分钟`]
      .filter(value => typeof value === 'string' && value.trim()).join(' · ');
    const synopsis = typeof meta.synopsis === 'string' && meta.synopsis.trim() ? meta.synopsis : pack.description;
    jsonPreviewBox.replaceChildren(
      el('div', { class: 'fun-story-row' },
        el('strong', {}, typeof pack.title === 'string' ? pack.title : '未命名故事包'),
        createBadge(isFree ? '自由叙事' : '选项式'),
        createBadge(part)),
      ...(credits ? [el('p', { class: 'fun-story-note' }, credits)] : []),
      ...(typeof synopsis === 'string' ? [el('p', {}, synopsis)] : []),
      el('p', { class: 'fun-story-note' }, `${isFree ? '自由开场' : `${nodeCount} 个片段`} · ${placeStatus}`),
      ...(warnings.length ? [el('div', { class: 'fun-story-inline-hint', 'data-state': 'error' }, warnings.join('。'))] : []));
  };
  const jsonEditTab = button('编辑', () => setJsonSubTab('edit'), { class: 'fun-story-tab-btn', role: 'tab', 'aria-selected': 'true' });
  const jsonPreviewTab = button('预览', () => setJsonSubTab('preview'), { class: 'fun-story-tab-btn', role: 'tab', 'aria-selected': 'false' });
  function setJsonSubTab(tab) {
    jsonSubTab = tab;
    jsonEditTab.setAttribute('aria-selected', String(tab === 'edit'));
    jsonPreviewTab.setAttribute('aria-selected', String(tab === 'preview'));
    jsonDraftLabel.hidden = tab !== 'edit';
    jsonPreviewBox.hidden = tab !== 'preview';
    if (tab === 'preview') renderJsonPreview();
  }
  draft.addEventListener('input', () => { if (jsonSubTab === 'preview') renderJsonPreview(); });
  const legacyTemplates = el('details', {}, el('summary', {}, '高级 · 旧版模板与草稿'), button(t.storyNewJson, () => loadJson('')),
    el('div', { class: 'fun-story-row' }, el('label', { class: 'fun-story-field' }, '模板地点', place),
      editAction('填入模板', 'template', '正在取模板…'),
      button('自由模式模板', () => {
        const placeId = place.value;
        const args = { ...(placeId ? { placeId } : {}), mode: 'free' };
        const edits = draftEdits;
        editorResult.replaceChildren();
        void run(editorReport, '正在取模板…', 'template', args, (result) => {
          if (!result.ok || typeof result.json !== 'string') { editorReport.set('模板没有返回 JSON。', result); return; }
          if (edits !== draftEdits || !canReplaceDraft()) { editorReport.set('已保留原草稿。'); return; }
          replaceDraft(result.json);
          editorReport.set('自由模式模板已填入：只写设定与收尾条件，不写分支。', result);
        });
      }, { class: 'fun-story-action' })));
  const jsonPane = el('section', { class: 'fun-story-advanced fun-story-json-editor fun-story-json-pane fun-story-mode-pane', 'data-pane': 'json', 'aria-label': '从文件导入', hidden: true },
    el('div', { class: 'fun-story-file' }, jsonPick, jsonFile, jsonFileNote),
    editingLabel,
    el('div', { class: 'fun-story-tabs', role: 'tablist', 'aria-label': 'JSON 导入视图' }, jsonEditTab, jsonPreviewTab),
    jsonDraftLabel,
    jsonPreviewBox, intake,
    el('div', { class: 'fun-story-row' }, editAction('校验 JSON', 'validate', '正在校验…'),
      editAction('预览草稿', 'preview', '正在预览…'), editAction('试玩草稿', 'playtest', '正在试玩…'),
      editAction('确认导入', 'import', '正在导入…'),
      el('label', { class: 'fun-story-field' }, overwrite, '允许更新同编号作品')),
    importBind, editorReport.node, editorResult, legacyTemplates);
  authorContent.appendChild(modeBar);
  authorContent.appendChild(modeNote);
  authorContent.appendChild(notebook.node);
  authorContent.appendChild(shelf);
  authorContent.appendChild(jsonPane);
  setAuthorMode('notebook');
  setExpanded(true);
  function startNew(mode = 'notebook') {
    setAuthorMode(mode);
    setExpanded(true, true);
    if (mode === 'notebook') return notebook.focus();
    if (mode === 'json') draft.focus({ preventScroll: true });
  }
  const library = el('section', { class: 'fun-story-library', 'aria-label': '故事包列表' },
    el('div', { class: 'fun-story-row' }, el('h3', {}, '已收录故事包'), countNote, refreshButton),
    filters, loadReport.node, libraryReport.node, packList);
  box.replaceChildren(
    el('div', { class: 'fun-story-layout' },
      el('div', { class: 'fun-story-main' },
        authoring, library)));

  function packCard(pack) {
    const title = pack.title || pack.id;
    const metadata = pack.metadata;
    const durationLabel = metadata?.durationMinutes === undefined ? '时长未知' : `${metadata.durationMinutes} 分钟`;
    const report = feedback();
    const resultBox = el('div', { class: 'fun-story-result' });
    const confirm = el('div', { class: 'fun-story-confirm' });
    const packAction = (text, key, handler, css = '') => button(text, handler, {
      class: `fun-story-action ${css}`, 'aria-disabled': String(busy),
      'aria-label': `${text} ${title}`, 'data-story-focus': `${pack.id}:${key}`,
    });
    const read = (method, label) => {
      const opener = packAction(label, method, () => {
        confirm.replaceChildren();
        resultBox.replaceChildren();
        void run(report, method === 'preview' ? '正在预览…' : '正在导出…', method, { id: pack.id }, (result) => {
          report.set(result.ok ? (method === 'preview' ? '只读预览已生成。' : '已导出，可复制 JSON。') : '', result);
          if (!result.ok) return;
          if (method === 'preview') {
            resultBox.appendChild(previewGraph(result));
          } else {
            if (typeof result.json !== 'string') throw new Error('导出没有返回 JSON。');
            const output = el('textarea', { class: 'fun-story-export', rows: '6', readonly: '', spellcheck: 'false' });
            output.value = result.json;
            resultBox.appendChild(el('label', { class: 'fun-story-field' }, `导出的 JSON · ${title}`, output));
            resultBox.appendChild(shareButtons(button, result.json, title, pack.id || 'story-card'));
          }
          resultBox.appendChild(button('收起', () => {
            resultBox.replaceChildren();
            report.set();
            opener.focus();
          }));
        });
      });
      return opener;
    };
    const mutate = (method, label) => {
      void run(report, `正在${label}…`, method, { id: pack.id }, async (result) => {
        libraryReport.set();
        report.set('', result);
        if (!result.ok) return;
        libraryReport.set(`已${label}「${title}」。`, result);
        await load();
        confirm.replaceChildren();
      });
    };
    const toggle = pack.enabled ? ['disable', '停用'] : ['enable', '启用'];
    const remove = pack.builtin ? null : packAction('移除', 'remove', () => {
      const cancel = button('取消', () => { confirm.replaceChildren(); remove.focus(); });
      confirm.replaceChildren(el('span', {}, `移除「${title}」？`),
        el('div', { class: 'fun-story-row' }, cancel, packAction('确认移除', 'confirm', () => mutate('remove', '移除'), 'fun-story-danger')));
      cancel.focus();
    }, 'fun-story-danger');
    const warnings = pack.warnings?.length ? pack.warnings : pack.available === false ? ['绑定地点或区域当前不匹配。'] : [];
    // 地点编号对不上时，卡上直接给「绑定到现有地点」：这类包不会再只显示一句
    // 「暂不可用」就没了下文（内置故事只能停用，所以不给改绑按钮）。
    const placeBind = pack.placeMissing ? (() => {
      const venues = lastData?.places ?? [];
      const select = el('select', { class: 'fun-story-bind-place', 'aria-label': `把「${title}」绑定到的地点` });
      select.appendChild(el('option', { value: '' }, '选择要绑定到的地点'));
      for (const venue of venues) select.appendChild(el('option', { value: venue.id }, `${venue.name || venue.id} · ${venue.id}`));
      const apply = pack.builtin ? null : packAction('绑定到此处', 'bind', () => {
        if (!select.value) { report.set('先在下拉里选一处地点。'); return; }
        const target = select.value;
        void run(report, '正在绑定…', 'rebind', { id: pack.id, placeId: target }, async (result) => {
          report.set('', result);
          if (!result.ok) return;
          libraryReport.set(result.message || '已绑定。', result);
          await load();
        });
      });
      return el('div', { class: 'fun-story-bind' },
        el('p', { class: 'fun-story-note' }, `包里写的地点编号是「${pack.placeId}」，本地没有这处。`),
        apply && venues.length ? el('div', { class: 'fun-story-row' }, select, apply) : null);
    })() : null;
    // 作品卡左边留一块该地点的原创线稿；没有绑定地点时用通用图。
    const cover = el('div', { class: 'fun-story-cover', 'aria-hidden': 'true' });
    cover.innerHTML = venueArtwork(pack.placeId || '');
    const body = el('div', { class: 'fun-story-body' },
      el('div', { class: 'fun-story-row' }, el('h4', {}, title),
        createBadge(pack.builtin ? '内置' : '自定义'),
        createBadge(pack.enabled ? '已启用' : '已停用', pack.enabled ? 'open' : 'neutral'),
        pack.available === false ? el('span', { class: 'fun-story-badge fun-story-unavailable' }, '暂不可用') : null),
      el('p', { class: 'fun-story-note' }, `${pack.placeName || pack.placeId || '未绑定地点'} · ${pack.nodeCount} 个节点 · 格式 v${pack.formatVersion ?? 1} · ${pack.revision}`),
      metadata ? el('p', { class: 'fun-story-note' }, `作者：${metadata.author} · 类型：${metadata.genre} · ${metadata.participation === 'duo' ? '双人' : '单人'} · 时长：${durationLabel}`) : el('p', { class: 'fun-story-note' }, `时长未知 · ${pack.nodeCount} 个节点不用于估算时长`),
      pack.description ? el('p', {}, pack.description) : null,
      warnings.length ? el('div', { class: 'fun-story-note' }, messageList(warnings)) : null,
      placeBind,
      el('div', { class: 'fun-story-row' }, packAction(t.storyEdit, 'edit', () => {
        const edits = draftEdits;
        const before = draft.value;
        void run(report, t.storyEditLoading, 'export', { id: pack.id }, (result) => {
          if (!result.ok) { report.set('', result); return; }
          if (typeof result.json !== 'string') throw new Error('导出没有返回 JSON。');
          if (draftEdits !== edits || draft.value !== before) { report.set(t.storyEditChanged); return; }
          loadJson(result.json, pack.id, title);
          report.set();
        });
      }), read('preview', '预览'), read('export', '导出 JSON'),
        packAction(toggle[1], 'toggle', () => mutate(...toggle)), remove), confirm, report.node, resultBox);
    const card = createCard({ className: 'fun-story-pack', body: [cover, body] });
    card.setAttribute('data-pack-id', pack.id);
    return card;
  }

  /** 按页签画作品卡；切换页签只重画列表，不动创作区里的草稿。 */
  function renderCards() {
    if (!lastData) return;
    const packs = lastData.packs ?? [];
    const visible = packs.filter((pack) => packFilter === 'all'
      || (packFilter === 'builtin' ? Boolean(pack.builtin) : !pack.builtin));
    countNote.textContent = `${visible.length} 篇故事 · 选项式与自由模式`;
    lastPacks = `${packFilter}|${JSON.stringify(packs)}`;
    syncFilters();
    if (visible.length) { packList.replaceChildren(...visible.map(packCard)); return; }
    packList.replaceChildren(el('section', { class: 'fun-story-empty' },
      el('h4', {}, packFilter === 'all' ? t.storyEmptyTitle : packFilter === 'builtin' ? '还没有内置故事' : '还没有自己的作品'),
      el('p', { class: 'fun-story-note' }, packFilter === 'all'
        ? t.storyEmptyBody
        : packFilter === 'builtin' ? '内置故事随版本提供，停用后仍会留在这里。' : '在「创作与导入」新建一篇，或从文件导入。'),
      packFilter === 'all' ? button(t.storyWrite, () => { ctx.openEditor?.(); startNew(); }) : null));
  }

  function renderList(data) {
    lastData = data;
    const selected = place.value;
    place.replaceChildren(defaultPlace(), ...data.places.map((item) => el('option', { value: item.id }, item.name || item.id)),
      ...(selected && !data.places.some((item) => item.id === selected) ? [el('option', { value: selected }, selected)] : []));
    place.value = selected;
    describeDraft();
    const signature = `${packFilter}|${JSON.stringify(data.packs)}`;
    if (signature === lastPacks) return;
    const focused = root.activeElement ?? document.activeElement;
    const buttonWasFocused = [...packList.querySelectorAll('button')].includes(focused);
    const focusKey = focused?.getAttribute?.('data-story-focus');
    renderCards();
    if (buttonWasFocused) {
      const replacement = [...packList.querySelectorAll('button')].find((node) => focusKey && node.getAttribute('data-story-focus') === focusKey);
      (replacement || refreshButton).focus();
    }
  }

  async function load() {
    if (disposed || ctx.signal?.aborted) return;
    const sequence = ++listRequest;
    refreshButton.setAttribute('aria-disabled', 'true');
    loadReport.set('正在读取故事包…');
    try {
      const data = await ctx.invoke('list', []);
      if (sequence !== listRequest || ctx.signal?.aborted) return;
      if (!data?.ok) {
        loadReport.set('列表加载失败。', data ?? { ok: false });
        return;
      }
      renderList(data);
      loadReport.set('', data);
    } catch (error) {
      if (sequence === listRequest && !ctx.signal?.aborted) loadReport.set('列表加载失败。', errorResult(error));
    } finally {
      if (sequence === listRequest && !ctx.signal?.aborted) {
        refreshButton.setAttribute('aria-disabled', 'false');
        refreshButton.textContent = loadReport.node.querySelector('.fun-story-errors').textContent ? '重试' : '刷新列表';
      }
    }
  }

  function ensureLoaded() {
    if (lastData || disposed || ctx.signal?.aborted) return Promise.resolve();
    if (!loadingList) loadingList = load().finally(() => { loadingList = null; });
    return loadingList;
  }
  if (!ctx.lazyList) void ensureLoaded();
  return { refresh: load, ensureLoaded, library, expand: () => startNew(),
    dispose: () => { disposed = true; modeVersion += 1; listRequest += 1; } };
}
