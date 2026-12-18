import { dom, hasSafeImage, list, pictureData, styleDescription, PLACE_LIMITS, placeTextIssues, placePreviewIssues } from './helpers.js';
import { createMigrationView } from './migration.js';
import { STYLES } from './styles.js';
import { SHARED_CSS } from '../shared/styles.js';
import { createBadge, createEmptyState } from '../shared/components.js';
import { createArtworkStore, RESOURCE_SLOTS } from '../story/resources.js';
import { base64ToBytes, bytesToBase64, createCoverPng, decodePngTextChunk, encodePngTextChunk } from '../shared/png-card.js';

const split = (value) => [...new Set(value.split(/[\n，、,；;]+/u).map((item) => item.trim()).filter(Boolean))];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const placeBundle = (place) => ({ format: 'little-world', version: 1, state: { version: 1, places: [place], homeId: null }, covers: {} });
function parsePlace(text) {
  let parsed;
  try { parsed = JSON.parse(String(text).replace(/^\uFEFF/, '')); }
  catch { throw new Error('JSON 格式无效，请检查引号、逗号和括号。'); }
  const imported = parsed?.format === 'little-world' ? parsed.state?.places?.[0] : parsed?.place ?? parsed;
  if (!imported || typeof imported !== 'object' || Array.isArray(imported)
    || typeof imported.name !== 'string' || !imported.name.trim()) throw new Error('地点草稿缺少有效的地点名称（name）。');
  for (const key of ['desc', 'scene', 'kind', 'crowd', 'recommendedOutfit', 'style']) {
    if (imported[key] != null && typeof imported[key] !== 'string') throw new Error(`地点字段 ${key} 必须是文本。`);
  }
  for (const key of ['aliases', 'tags', 'areas', 'souvenirs', 'photoSpots', 'randomEvents']) {
    if (imported[key] != null && (!Array.isArray(imported[key]) || imported[key].some((item) => typeof item !== 'string'))) {
      throw new Error(`地点字段 ${key} 必须是文本数组。`);
    }
  }
  if (imported.food != null && (typeof imported.food !== 'object' || Array.isArray(imported.food)
    || !['吃', '喝'].includes(imported.food.verb) || !Array.isArray(imported.food.items)
    || imported.food.items.some((item) => typeof item !== 'string'))) throw new Error('地点字段 food 必须包含餐饮类型（吃 / 喝）与文本数组 items。');
  const fields = ['name', 'aliases', 'tags', 'kind', 'desc', 'style', 'scene', 'relations', 'hours', 'crowd',
    'recommendedOutfit', 'areas', 'souvenirs', 'photoSpots', 'randomEvents', 'food', 'playable'];
  return { ...Object.fromEntries(Object.entries(imported).filter(([key]) => fields.includes(key))), name: imported.name.trim() };
}
const kinds = { home: '家', around: '附近', frequent: '常去', travel: '旅行', venue: '娱乐场所', place: '普通地点' };
const kindLabel = (place) => place.kindLabel || kinds[place.kind] || place.kind || (place.playable ? '自填场所' : '普通地点');
// 分类下拉按大类分组；键是场所的 kind，故事地点单独成组。
const CATEGORY_GROUPS = [
  ['玩乐与热闹', ['amusement', 'arcade', 'ktv', 'cinema', 'con', 'templefair', 'market', 'bathhouse', 'thrift', 'venue']],
  ['自然与户外', ['zoo', 'park', 'nature']],
  ['文化与展馆', ['aquarium', 'museum', 'library']],
  ['吃喝与休息', ['food', 'catcafe']],
  ['故事地点', ['story']],
  ['其他地点', ['__none__', 'home', 'around', 'frequent', 'travel', 'place']],
];
const categoryValue = (place) => place.kind || '__none__';
/** 左栏「我的地点册」六项：计数从 places() 现算，口径与文件里的 quickMatch 一致。 */
const RAIL_FILTERS = [
  ['', '全部地点'],
  ['playable', '可玩场所'],
  ['plain', '只是地点'],
  ['story', '关联故事'],
  ['mine', '我的地点'],
  ['home', '住所'],
];
/** 「整理与设置」三项：右栏复用已有的 settings / artworkView / migration 视图。 */
const RAIL_SETTINGS = [
  ['settings', '住所与默认画风'],
  ['artwork', '本地插画'],
  ['migration', '从小世界迁入'],
];
const BROWSE_VIEWS = ['browse', 'detail', 'edit', 'create', 'cover'];
const PLACE_TEMPLATES = [
  ['居家小屋', { name: '我的小屋', kind: 'home', desc: '暖灯照着木桌，柔软的沙发和书架让小屋安静舒适。',
    areas: ['客厅', '阅读角'], photoSpots: ['花瓶与书架'], souvenirs: ['手绘相片'], style: '温暖水彩' }],
  ['街角小店', { name: '我的小店', kind: 'food', desc: '木质柜台摆着杯碟，玻璃花瓶映着柔和的光。',
    areas: ['咖啡吧', '手作展示区'], photoSpots: ['花饰橱窗'], souvenirs: ['手作杯垫'], food: { verb: '喝', items: ['咖啡', '茶'] }, style: '清新水彩' }],
  ['户外去处', { name: '我的花园', kind: 'park', desc: '草坪铺满阳光，花丛与树荫围着石凳。',
    areas: ['花圃', '草坪'], photoSpots: ['开花的树'], souvenirs: ['植物明信片'], style: '自然水彩' }],
];
const quickMatch = (place, quick) => {
  switch (quick) {
    case 'story': return place.storyBound === true;
    case 'playable': return place.playable === true;
    case 'plain': return place.playable !== true;
    case 'mine': return place.userPlace === true;
    case 'home': return place.isHome === true;
    default: return true;
  }
};

export function mountPlaces(ctx) {
  const root = ctx.root;
  const document = root.ownerDocument;
  const { node, row, note, button, field, option, chip } = dom(document);
  const downloadBytes = (bytes, filename, type = 'application/octet-stream') => {
    if (typeof Blob !== 'function' || !document?.createElement) return false;
    const href = globalThis.URL?.createObjectURL?.(new Blob([bytes], { type }));
    if (!href) return false;
    const link = document.createElement('a'); link.href = href; link.download = filename; link.click?.();
    globalThis.URL.revokeObjectURL?.(href); return true;
  };
  const placeCardBytes = (place) => {
    const bundle = placeBundle(place);
    return encodePngTextChunk(createCoverPng({ title: place.name, subtitle: '从0开始的肥鱼大冒险 · 地点卡' }),
      'cortico-fun-place', bytesToBase64(new TextEncoder().encode(JSON.stringify(bundle))));
  };
  const section = node('section', { class: 'fpl', 'aria-label': '地点册' });
  const feedback = node('div', { class: 'fpl-feedback', role: 'status' });
  const railFilters = node('div', { class: 'fpl-rail-list fpl-rail-filters', role: 'group', 'aria-label': '地点筛选' });
  const railSettings = node('div', { class: 'fpl-rail-list' });
  const rail = node('aside', { class: 'fpl-rail', 'aria-label': '我的地点册' },
    node('section', { class: 'fpl-rail-group' }, node('p', { class: 'fpl-rail-title' }, '我的地点册'), railFilters),
    node('section', { class: 'fpl-rail-group' }, node('p', { class: 'fpl-rail-title' }, '整理与设置'), railSettings));
  const main = node('div', { class: 'fpl-pane' });
  const shell = node('div', { class: 'fpl-shell' }, rail, main);
  const addPlace = button('添加地点', () => { tell(); go('create'); }, { class: 'fpl-primary' });
  const dailyTab = button('日常地点', () => selectLibrary(false), { 'aria-pressed': 'true' });
  const storyTab = button('故事包地点', () => selectLibrary(true), { 'aria-pressed': 'false' });
  const switcher = node('div', { class: 'fpl-switcher', role: 'group', 'aria-label': '地点册分页' }, dailyTab, storyTab);
  const heading = node('div', { class: 'fpl-heading' }, switcher, addPlace);
  const content = node('div', {}, shell);
  const packPage = node('section', { class: 'fpl-stack', 'aria-label': '故事包地点' });
  section.append(node('style', {}, SHARED_CSS + STYLES),
    node('header', { class: 'fpl-header' },
      node('h2', {}, '地点册'), heading),
    feedback, content);
  root.replaceChildren(section);

  let snapshot;
  let showingPacks = false;
  let view = 'browse';
  let busy = false;
  let disposed = false;
  let focusAfterRender = false;
  let browseFilter = { text: '', kind: '', quick: '' };
  // 列表 / 卡片是显式切换；宿主给的面板存储（ctx.memo）能记住上次选择。
  let browseMode = ctx.memo?.get('fpl-browse-view', 'list') === 'grid' ? 'grid' : 'list';
  let pasteOpen = false;
  let pasteDraft = '';
  /** 列表封面缩略图：id → data URL（或 null，表示这处没有可用封面）。 */
  const coverCache = new Map();
  let detailId;
  let detail;
  let editRevision;
  let createDraft;
  let image;
  let imageError;
  let confirmAction;
  let artworkBusy = '';
  let artworkNotice = '';
  let artworkError = '';
  /** 图片解码失败的槽位：仍要留「恢复示意」，否则坏图会把唯一的出口也藏掉。 */
  const artworkFailed = new Set();
  const artwork = createArtworkStore(ctx, () => { if (live() && view === 'artwork') render(); });
  const live = () => !disposed && !ctx.signal?.aborted;
  const places = () => list(snapshot?.places);
  const find = (id) => places().find((place) => place.id === id);
  const isHome = (place) => Boolean(place && (place.isHome || snapshot?.homeId === place.id));
  const tell = (message = '', error = false) => {
    feedback.setAttribute('role', error ? 'alert' : 'status');
    feedback.textContent = message;
  };
  const tellSuccess = (message, result) => {
    tell(typeof result?.warning === 'string' && result.warning.trim() ? `${message} ${result.warning}` : message);
  };
  async function call(method, payload) {
    const response = await ctx.invoke(method, payload === undefined ? [] : [payload]);
    if (response?.ok === false) throw new Error(response.error || '宿主拒绝了请求。');
    if (response?.ok !== true) throw new Error('宿主未返回有效结果。');
    return response;
  }
  function accept(result) {
    const next = result.snapshot ?? result;
    if (Array.isArray(next.places)) { snapshot = next; coverCache.clear(); }
  }
  async function refreshSnapshot() {
    const result = await call('list');
    if (!Array.isArray((result.snapshot ?? result).places)) throw new Error('没有收到地点列表。');
    accept(result);
  }
  function selectLibrary(packs) {
    if (busy || showingPacks === packs) return;
    showingPacks = packs;
    tell();
    dailyTab.setAttribute('aria-pressed', String(!packs));
    storyTab.setAttribute('aria-pressed', String(packs));
    addPlace.hidden = packs || !BROWSE_VIEWS.includes(view);
    content.replaceChildren(packs ? packPage : shell);
    if (packs) void refresh();
    else void refresh({ passive: true });
  }
  async function refreshPackPlaces() {
    const expanded = new Set(Array.from(packPage.querySelectorAll('details'))
      .filter((item) => item.open).map((item) => item.getAttribute('data-pack')));
    const reload = button('刷新', () => void refresh());
    packPage.replaceChildren(row(note('正在读取故事包地点…'), reload));
    const { packs } = await call('list', { view: 'storyPlaces' });
    if (!live()) return;
    if (!Array.isArray(packs)) throw new Error('没有收到故事包地点。');
    const groups = packs.map((pack) => {
      const places = list(pack.locations);
      const summary = node('summary', {},
        node('strong', {}, pack.title),
        node('span', { class: 'fpl-muted' }, `${pack.mode === 'free' ? '自由故事' : '选项式'} · ${places.length} 处${pack.enabled === false ? ' · 已停用' : ''}`));
      const cards = places.map((place) => node('article', { class: 'fpl-pack-place' },
        node('h4', {}, place.name), place.desc ? note(place.desc) : null));
      const group = node('details', { class: 'fpl-pack', 'data-pack': pack.id }, summary,
        places.length ? node('div', { class: 'fpl-grid' }, cards) : note('这篇故事没有单独列出地点。'));
      group.open = expanded.has(pack.id);
      return group;
    });
    packPage.replaceChildren(
      node('div', { class: 'fpl-heading' }, node('h3', {}, `${packs.length} 个故事包`), reload),
      note('展开故事查看场景。这里的地点只供查阅，游玩请到「故事手账 → 作品库」。'),
      ...(groups.length ? groups : [note('还没有故事包。')]));
  }
  function lock(value) {
    busy = value;
    section.setAttribute('aria-busy', String(value));
    const controls = section.querySelectorAll('button, input, select, textarea');
    for (const control of controls) {
      if (value && !control.disabled) {
        control.disabled = true;
        control.dataset.fplLocked = 'true';
      } else if (!value && control.dataset.fplLocked) {
        control.disabled = false;
        delete control.dataset.fplLocked;
      }
    }
  }
  async function run(operation, { write = false, onError } = {}) {
    if (busy || !live()) return;
    tell();
    lock(true);
    try { await operation(); }
    catch (error) {
      if (!live()) return;
      if (write) {
        try { await refreshSnapshot(); } catch { /* A manual refresh remains available. */ }
      }
      if (!live()) return;
      onError?.();
      tell(`${error?.message || '操作失败。'}${write ? ' 请核对当前地点与恢复点，系统不会自动重试写入。' : ''}`, true);
    } finally {
      if (live()) lock(false);
    }
  }
  async function readDetail(id) {
    const result = await call('get', { id });
    if (!live()) return;
    detail = result.place;
    if (!detail) throw new Error('这处地点已找不到。');
    image = undefined;
    imageError = '';
    if (detail.cover) {
      try {
        const result = await call('cover', { id });
        if (hasSafeImage(result.image?.dataUrl)) image = result.image.dataUrl;
        else imageError = '封面文件暂不可用。';
      } catch { imageError = '封面暂时无法读取。'; }
    }
  }
  function open(id) {
    void run(async () => {
      await readDetail(id);
      if (!live()) return;
      detailId = id;
      go('detail');
    });
  }
  async function submit(method, payload, message, onSuccess) {
    await run(async () => {
      const data = typeof payload === 'function' ? await payload() : payload;
      if (!live()) return;
      const result = await call(method, { ...data, revision: editRevision ?? snapshot?.revision });
      if (!live()) return;
      accept(result);
      await onSuccess?.(result);
      if (!live()) return;
      tellSuccess(message, result);
    }, { write: true });
  }
  function go(next, draft) {
    if (!live()) return;
    view = next;
    createDraft = next === 'create' ? draft : undefined;
    editRevision = ['edit', 'create', 'cover', 'settings'].includes(next) ? snapshot?.revision : undefined;
    confirmAction = undefined;
    focusAfterRender = true;
    render();
  }
  function thumbnail(place) {
    const badges = [place.playable ? '可玩场所' : '只是地点', kindLabel(place)];
    if (isHome(place)) badges.unshift('住所');
    const thumb = node('div', { class: 'fpl-thumb', 'aria-hidden': 'true' },
      node('span', { class: 'fpl-thumb-empty' }, place.cover ? '封面加载中' : '暂无封面'));
    const tile = node('button', { type: 'button', class: 'fpl-tile', onclick: () => open(place.id) },
      thumb, node('strong', {}, place.name), row(badges.map((label) => createBadge(label, 'neutral', document))),
      place.desc ? note(place.desc) : note('还没有地点描写'));
    return { place, thumb, rowNode: tile };
  }
  /**
   * 列表里的一行：封面缩略图 + 名字与徽章 + 描写 + 元信息 + 「编辑地点」。
   * 封面不在 `list` 回执里，按需用 `cover` 读；这里只把行和缩略图容器交给调用方去补。
   */
  function listRow(place) {
    const badges = [];
    if (isHome(place)) badges.push(['住所', '']);
    if (place.storyBound) badges.push(['有故事', 'warm']);
    badges.push(place.playable ? ['可玩场所', ''] : ['只是地点', '']);
    const meta = [
      kindLabel(place),
      `${place.hours?.open || '—'}–${place.hours?.close || '—'}`,
      place.style ? '有地点画风' : (snapshot?.defaultStyle ? '使用默认画风' : '未设画风'),
      list(place.relations).length ? `${list(place.relations).length} 条关联` : null,
    ].filter(Boolean);
    const thumb = node('div', { class: 'fpl-thumb', 'aria-hidden': 'true' });
    thumb.append(node('span', { class: 'fpl-thumb-empty' }, place.cover ? '封面加载中' : '暂无封面'));
    const rowNode = node('article', { class: 'fpl-listrow', 'data-place-id': place.id },
      thumb,
      node('div', { class: 'fpl-listrow-main' },
        node('div', { class: 'fpl-listrow-head' },
          button(place.name, () => open(place.id), { class: 'fpl-name' }),
          ...badges.map(([text, tone]) => createBadge(text, tone || 'neutral', document))),
        place.desc ? node('p', { class: 'fpl-listrow-desc' }, place.desc) : note('还没有地点描写'),
        node('div', { class: 'fpl-listrow-meta' }, meta.map((item) => node('span', {}, item)))),
      button('编辑地点', () => { detail = place; detailId = place.id; go('edit'); }, { class: 'fpl-edit' }));
    return { place, thumb, rowNode };
  }
  /** 按需补封面：前 12 行直接读，其余用 IntersectionObserver 懒读；失败留占位，不回退整页。 */
  function hydrateCovers(rows) {
    const targets = rows.filter((entry) => entry.place.cover);
    if (!targets.length) return;
    const load = async ({ place, thumb }) => {
      let url = coverCache.get(place.id);
      if (url === undefined) {
        try {
          const result = await call('cover', { id: place.id });
          url = hasSafeImage(result.image?.dataUrl) ? result.image.dataUrl : null;
        } catch { url = null; }
        coverCache.set(place.id, url);
      }
      if (!live()) return;
      if (!url) { thumb.replaceChildren(node('span', { class: 'fpl-thumb-empty' }, '暂无封面')); return; }
      const picture = node('img', { src: url, alt: `${place.name}的封面`, decoding: 'async', loading: 'lazy' });
      picture.addEventListener('error', () => {
        coverCache.delete(place.id); thumb.replaceChildren(node('span', { class: 'fpl-thumb-empty' }, '暂无封面'));
      }, { once: true });
      thumb.replaceChildren(picture);
    };
    for (const entry of targets.slice(0, 12)) void load(entry);
    const lazy = targets.slice(12);
    if (!lazy.length) return;
    const Observer = document.defaultView?.IntersectionObserver;
    if (typeof Observer !== 'function') { for (const entry of lazy) void load(entry); return; }
    const observer = new Observer((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const found = lazy.find((item) => item.thumb === entry.target);
        if (found) void load(found);
      }
    });
    for (const entry of lazy) observer.observe(entry.thumb);
  }
  function browse() {
    const search = node('input', { type: 'search', value: browseFilter.text, placeholder: '搜索名称、别名或标签', 'aria-label': '搜索地点' });
    const present = [...new Set(places().map(categoryValue))];
    const labelFor = (key) => {
      const place = places().find((item) => categoryValue(item) === key);
      return place ? kindLabel(place) : key === '__none__' ? '普通地点' : key;
    };
    const used = new Set();
    const groups = [];
    for (const [label, keys] of CATEGORY_GROUPS) {
      const entries = keys.filter((key) => present.includes(key));
      if (!entries.length) continue;
      for (const key of entries) used.add(key);
      groups.push(node('optgroup', { label }, entries.map((key) => option(key, labelFor(key)))));
    }
    const rest = present.filter((key) => !used.has(key)).sort();
    if (rest.length) groups.push(node('optgroup', { label: '其他地点' }, rest.map((key) => option(key, labelFor(key)))));
    const category = node('select', { 'aria-label': '按分类筛选' }, option('', '所有分类'), groups);
    category.value = browseFilter.kind;
    // 列表与卡片是两套结果，显式切换；窄屏不再靠 CSS 偷偷换。
    const listResults = node('div', { class: 'fpl-row-list' });
    const tileResults = node('div', { class: 'fpl-grid' });
    const count = node('p', { class: 'fpl-pane-count', role: 'status' });
    const viewToggle = button('列表视图', () => {
      browseMode = browseMode === 'list' ? 'grid' : 'list';
      try { ctx.memo?.set('fpl-browse-view', browseMode); } catch { /* 记住选择失败不影响切换 */ }
      display();
    }, { class: 'fpl-viewtoggle', 'aria-pressed': 'false' });
    const importFile = node('input', { type: 'file', accept: '.json,.png,application/json,image/png', hidden: true, 'aria-label': '导入地点 JSON 或 PNG 地点卡' });
    const importButton = button('导入地点卡', () => importFile.click(), { class: 'fpl-import' });
    const importPlace = async (input, { fromPaste = false } = {}) => {
      const result = await call('create', { input, revision: snapshot?.revision });
      if (!live()) return;
      accept(result);
      if (fromPaste) { pasteOpen = false; pasteDraft = ''; }
      tellSuccess(`已导入地点「${input.name}」。`, result); render();
    };
    const pasteText = node('textarea', { rows: 8, 'aria-label': '地点 JSON 或地点草稿', placeholder: '{ "name": "河畔书店", "desc": "窗边总有阳光。", "areas": ["阅读区"] }', spellcheck: 'false' }, pasteDraft);
    pasteText.value = pasteDraft;
    pasteText.addEventListener('input', () => { pasteDraft = pasteText.value; });
    const pasteEdit = node('div', { role: 'tabpanel', id: 'fpl-paste-edit', 'aria-labelledby': 'fpl-tab-edit' },
      field('地点 JSON 或地点草稿', pasteText, '支持 little-world 地点卡（取第一个地点）、单个地点对象或 { "place": { … } }。'));
    const pastePreview = node('div', { class: 'fpl-stack', role: 'tabpanel', id: 'fpl-paste-preview', 'aria-labelledby': 'fpl-tab-preview', 'aria-live': 'polite' });
    const showPasteTab = (preview) => {
      pasteEdit.hidden = preview;
      pastePreview.hidden = !preview;
      for (const [tab, selected] of [[editTab, !preview], [previewTab, preview]]) {
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('tabindex', selected ? '0' : '-1');
      }
      if (!preview) return;
      try {
        const draft = parsePlace(pasteText.value);
        const issues = placePreviewIssues(draft);
        pastePreview.replaceChildren(node('article', { class: 'fpl-card fpl-stack' },
          node('h4', {}, draft.name), note(`分类：${kindLabel(draft)} · 可逛项目：${list(draft.areas).length} 项`),
          note(`餐饮项：${list(draft.food?.items).join('、') || '无'}`), draft.desc ? note(draft.desc) : null,
          issues.length ? node('div', { class: 'fpl-error', role: 'alert' }, node('p', {}, '校验提示：'),
            node('ul', {}, issues.map((issue) => node('li', {}, issue)))) : note('未发现超长或方向词；保存时仍由后端最终校验。')));
      } catch (error) {
        pastePreview.replaceChildren(node('p', { class: 'fpl-error', role: 'alert' }, error.message));
      }
    };
    const editTab = button('编辑', () => showPasteTab(false), { role: 'tab', id: 'fpl-tab-edit', 'aria-controls': 'fpl-paste-edit' });
    const previewTab = button('预览', () => showPasteTab(true), { role: 'tab', id: 'fpl-tab-preview', 'aria-controls': 'fpl-paste-preview' });
    const pasteTabs = node('div', { class: 'fpl-tabs', role: 'tablist', 'aria-label': '粘贴导入模式' }, editTab, previewTab);
    pasteTabs.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const preview = event.key === 'End' || (event.key !== 'Home' && previewTab.getAttribute('aria-selected') !== 'true');
      showPasteTab(preview);
      (preview ? previewTab : editTab).focus();
    });
    showPasteTab(false);
    const pastePanel = node('section', { class: 'fpl-card fpl-stack fpl-paste', 'aria-label': '粘贴导入地点' },
      pasteTabs, pasteEdit, pastePreview,
      row(button('直接导入', () => void run(() => importPlace(parsePlace(pasteText.value), { fromPaste: true }), { write: true }), { class: 'fpl-primary' }),
        button('填入新建表单', () => void run(async () => {
          const draft = parsePlace(pasteText.value);
          pasteOpen = false;
          pasteDraft = '';
          go('create', draft);
          tell('已填入新建表单，微调后点击「添加地点」保存。');
        })),
        button('取消粘贴', () => {
          pasteOpen = false;
          pasteDraft = '';
          pasteText.value = '';
          pastePanel.hidden = true;
          pasteButton.setAttribute('aria-expanded', 'false');
          pasteButton.focus();
        })));
    pastePanel.hidden = !pasteOpen;
    const pasteButton = button('粘贴导入', () => {
      pasteOpen = !pasteOpen;
      pastePanel.hidden = !pasteOpen;
      pasteButton.setAttribute('aria-expanded', String(pasteOpen));
      if (pasteOpen) { showPasteTab(false); pasteText.focus(); }
    }, { class: 'fpl-import', 'aria-expanded': String(pasteOpen) });
    importFile.addEventListener('change', () => {
      const file = importFile.files?.[0]; importFile.value = '';
      if (!file) return;
      void run(async () => {
        let text;
        try {
          if (String(file.type).toLowerCase() === 'image/png' || /\.png$/iu.test(file.name)) {
            const encoded = decodePngTextChunk(new Uint8Array(await file.arrayBuffer()), 'cortico-fun-place');
            if (!encoded) throw new Error('这张 PNG 没有地点卡元数据。');
            text = new TextDecoder().decode(base64ToBytes(encoded));
          } else text = await file.text();
        } catch (error) { throw new Error(error?.message || '地点卡文件无法读取。'); }
        await importPlace(parsePlace(text));
      }, { write: true });
    });
    const paintView = () => {
      const grid = browseMode === 'grid';
      viewToggle.textContent = grid ? '卡片视图' : '列表视图';
      viewToggle.setAttribute('aria-pressed', String(grid));
      listResults.hidden = grid;
      tileResults.hidden = !grid;
    };
    const display = () => {
      const query = browseFilter.text.trim().toLocaleLowerCase();
      const matches = places().filter((place) => quickMatch(place, browseFilter.quick)
        && (!browseFilter.kind || categoryValue(place) === browseFilter.kind)
        && (!query || [place.name, place.desc, ...list(place.aliases), ...list(place.tags)].some((text) => String(text ?? '').toLocaleLowerCase().includes(query))));
      const filtered = browseFilter.quick || browseFilter.kind || query;
      count.textContent = filtered ? `${matches.length} 处地点（共 ${places().length} 处）` : `${matches.length} 处地点 · 按分类浏览`;
      const empty = () => createEmptyState({ doc: document, title: '没有符合条件的地点。',
        description: filtered ? '试试清除筛选，或者把喜欢的新地方加进来。' : '从一处喜欢的地方开始，写下名字和一句介绍就好。',
        actionLabel: filtered ? '清除筛选' : '添加地点', onAction: () => {
          browseFilter = { text: '', kind: '', quick: '' }; go(filtered ? 'browse' : 'create');
        } });
      const rows = matches.map(browseMode === 'grid' ? thumbnail : listRow);
      listResults.replaceChildren(...(browseMode === 'list' ? (rows.length ? rows.map((entry) => entry.rowNode) : [empty()]) : []));
      tileResults.replaceChildren(...(browseMode === 'grid' ? (rows.length ? rows.map((entry) => entry.rowNode) : [empty()]) : []));
      paintView();
      hydrateCovers(rows);
    };
    search.addEventListener('input', () => { browseFilter.text = search.value; display(); });
    category.addEventListener('change', () => { browseFilter.kind = category.value; display(); });
    display();
    return node('section', { class: 'fpl-stack' },
      node('div', { class: 'fpl-toolbar' }, node('label', { class: 'fpl-search' }, search), category),
      node('div', { class: 'fpl-panehead' }, count, viewToggle, importButton, pasteButton, importFile),
      pastePanel,
      listResults, tileResults,
      node('p', { class: 'fpl-pane-hint' }, '有「能逛的」就是可玩场所，留空也能作为地点保留。'));
  }
  function confirm(label, message, action) {
    return button(label, () => { confirmAction = { label, message, action }; render(); main.querySelector('[data-confirm]')?.focus(); });
  }
  function confirmation() {
    if (!confirmAction) return null;
    const entry = confirmAction;
    return node('section', { class: 'fpl-card fpl-stack', 'aria-label': entry.label }, node('p', {}, entry.message),
      row(button(`确认${entry.label}`, () => { confirmAction = undefined; render(); void entry.action(); }, { class: 'fpl-primary', 'data-confirm': '' }),
        button('取消', () => { confirmAction = undefined; render(); main.querySelector('h3')?.focus(); })));
  }
  function coverPreview(place) {
    const preview = node('div', { class: 'fpl-cover' });
    if (!image) {
      preview.append(note(imageError || '没有封面 · 仍可阅读地点描写'));
      return preview;
    }
    const picture = node('img', { src: image, alt: `${place.name}的封面`, decoding: 'async' });
    const original = node('details', {}, node('summary', {}, '查看原图'), node('img', { class: 'fpl-original', src: image, loading: 'lazy', alt: `${place.name}的完整封面` }));
    picture.style.objectPosition = `${place.coverFocus?.x ?? 50}% ${place.coverFocus?.y ?? 50}%`;
    picture.addEventListener('error', () => { preview.replaceChildren(note('封面无法显示。')); original.remove(); }, { once: true });
    preview.append(picture);
    return node('div', { class: 'fpl-stack' }, preview, original);
  }
  function coverEditor(place) {
    const file = node('input', { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp,.png,.jpg,.jpeg,.gif,.webp' });
    const focalX = node('input', { type: 'range', min: 0, max: 100, value: place.coverFocus?.x ?? 50 });
    const focalY = node('input', { type: 'range', min: 0, max: 100, value: place.coverFocus?.y ?? 50 });
    const readFocus = () => ({ x: Number(focalX.value), y: Number(focalY.value) });
    const focusStatus = note('');
    const preview = coverPreview(place);
    const updatePreview = () => {
      const { x, y } = readFocus();
      focusStatus.textContent = `裁切焦点 ${x}% 横向，${y}% 纵向`;
      const cover = preview.querySelector('img');
      if (cover) cover.style.objectPosition = `${x}% ${y}%`;
    };
    focalX.addEventListener('input', updatePreview);
    focalY.addEventListener('input', updatePreview);
    updatePreview();
    const reload = async () => { await readDetail(place.id); if (live()) { editRevision = snapshot?.revision; render(); } };
    const upload = button(place.cover ? '替换封面' : '上传封面', () => {
      const chosen = file.files?.[0];
      if (!chosen) { tell('请选择要上传的封面图片。', true); return; }
      void submit('setCover', async () => ({ id: place.id, dataUrl: await pictureData(chosen, MAX_IMAGE_BYTES, document.defaultView?.FileReader), coverFocus: readFocus() }), '已保存封面。', reload);
    });
    return node('section', { class: 'fpl-card fpl-stack' }, node('h4', {}, '编辑封面'), preview,
      field('选择图片', file, 'PNG、JPEG、GIF 或 WebP，最大 8 MiB。'),
      node('div', { class: 'fpl-grid' }, field('水平焦点', focalX), field('垂直焦点', focalY)), focusStatus,
      row(upload, place.cover ? button('保存焦点', () => submit('update', { id: place.id, patch: { coverFocus: readFocus() } }, '已保存封面焦点。', reload)) : null,
        place.coverFocus ? button('重置焦点', () => submit('update', { id: place.id, patch: { coverFocus: null } }, '封面已恢复默认居中。', reload)) : null,
        place.cover ? confirm('清空封面', `清空「${place.name}」当前展示的封面？`, () => submit('clearCover', { id: place.id }, '已清空封面。', reload)) : null,
        button('返回地点', () => go('detail'))));
  }
  const CROWD_LABEL = { quiet: '人不多', normal: '人不算多', packed: '人很多' };
  /** 编辑器里的一份值：载入时用它做「有没有改动」的比对，保存前也用它组请求。 */
  function editorValues(place, controls) {
    if (!controls) {
      return {
        name: place?.name ?? '', aliases: list(place?.aliases), tags: list(place?.tags), desc: place?.desc ?? '',
        scene: place?.scene ?? '', kind: place?.kind ?? '', hours: place?.hours ?? null, crowd: place?.crowd ?? 'normal',
        outfit: place?.recommendedOutfit ?? '', areas: list(place?.areas), souvenirs: list(place?.souvenirs),
        photoSpots: list(place?.photoSpots), randomEvents: list(place?.randomEvents), food: place?.food ?? null,
        style: place?.style ?? '', relations: list(place?.relations),
      };
    }
    const { name, aliases, tags, desc, scene, kind, open, close, crowd, outfit, areas, souvenirs, photoSpots,
      randomEvents, foodVerb, foodItems, style, relationRows } = controls;
    return {
      name: name.value.trim(), aliases: split(aliases.value), tags: split(tags.value), desc: desc.value.trim(),
      scene: scene.value.trim(), kind: kind.value.trim(), hours: { open: open.value.trim(), close: close.value.trim() },
      crowd: crowd.value, outfit: outfit.value.trim(), areas: split(areas.value), souvenirs: split(souvenirs.value),
      photoSpots: split(photoSpots.value), randomEvents: split(randomEvents.value),
      food: foodVerb.value === 'none' ? null : { verb: foodVerb.value, items: split(foodItems.value) },
      style: style.value.trim(),
      relations: relationRows.map(({ target, annotation }) => ({ placeId: target.value, note: annotation.value.trim() })),
    };
  }
  const lines = (value) => list(value).join('\n');
  /** 编辑器的四个分组：同一份草稿，切组不重建控件。 */
  const GROUPS = [
    ['基础资料', '先说明这是一处什么样的地方。'],
    ['游玩内容', '开放时间、能逛的地方与收获都在这儿。'],
    ['画风与封面', '这一处看起来是什么样子。'],
    ['地点关联', '记录两处地点之间的联系。'],
  ];
  function detailSection(title, items) {
    return list(items).length
      ? node('div', { class: 'fpl-stack' }, node('h4', {}, title), node('ul', { class: 'fpl-list' }, items.map((item) => node('li', {}, item))))
      : null;
  }
  function describePlace(place) {
    const facts = [
      isHome(place) ? '住所' : '',
      place.playable ? '可玩场所' : '只是地点',
      kindLabel(place),
      place.overridden ? '改过预设' : '',
    ].filter(Boolean);
    const food = place.food && list(place.food.items).length
      ? node('div', { class: 'fpl-stack' }, node('h4', {}, place.food.verb === '喝' ? '能喝的' : '能吃的'),
        row(place.food.items.map(chip)))
      : null;
    const diffValue = (value) => value == null ? '（未设置）' : typeof value === 'string' ? value || '（空）' : JSON.stringify(value, null, 2);
    const diff = place.preset && place.overridden && Array.isArray(place.overrideDiff) && place.overrideDiff.length
      ? node('details', { class: 'fpl-diff' }, node('summary', {}, '查看改动（Diff）'),
        place.overrideDiff.filter((entry) => entry && typeof entry === 'object').map((entry) =>
          node('section', { class: 'fpl-diff-field' }, node('h4', {}, entry.label || entry.field || entry.key || '字段'),
            node('pre', { class: 'fpl-diff-before' }, `- 原预设：${diffValue(Object.hasOwn(entry, 'before') ? entry.before : entry.original)}`),
            node('pre', { class: 'fpl-diff-after' }, `+ 我的修改：${diffValue(Object.hasOwn(entry, 'after') ? entry.after : entry.current)}`))))
      : null;
    return node('section', { class: 'fpl-card fpl-stack' }, row(node('h3', { tabindex: -1 }, place.name), ...facts.map(chip)),
      coverPreview(place), node('p', { class: 'fpl-wrap' }, place.desc || '还没有地点描写。'),
      diff,
      node('div', { class: 'fpl-stack' },
        note(`开放时间：${place.hours?.open || '—'}–${place.hours?.close || '—'} · ${CROWD_LABEL[place.crowd] ?? '人不算多'}`),
        place.recommendedOutfit ? note(`推荐穿搭：${place.recommendedOutfit}`) : null,
        place.scene ? note(`场景名：${place.scene}`) : null,
        list(place.aliases).length ? note(`别名：${place.aliases.join('、')}`) : null,
        list(place.tags).length ? row(place.tags.map(chip)) : null,
        node('p', { class: 'fpl-wrap' }, `有效画风：${place.effectiveStyle || place.style || '未设置'}`, place.effectiveStyle || place.style ? `（${styleDescription(place)}）` : ''),
        list(place.relations).length ? node('div', {}, node('h4', {}, '地点关联'), node('ul', {}, place.relations.map((relation) => node('li', {}, `${find(relation.placeId)?.name ?? relation.placeId} · ${relation.note}`)))) : null,
        node('div', { class: 'fpl-grid' },
          detailSection('能逛的', place.areas),
          detailSection('纪念品', place.souvenirs),
          detailSection('拍照点', place.photoSpots),
          detailSection('可能碰上的小事', place.randomEvents),
          food),
        note(`地点 ID：${place.id}`)),
      row(button('编辑地点', () => go('edit'), { class: 'fpl-primary' }), button('编辑封面', () => go('cover')),
        button('导出地点卡 (PNG)', () => {
          if (!downloadBytes(placeCardBytes(place), `${place.id || 'place-card'}.png`, 'image/png')) tell('当前环境不支持下载 PNG 地点卡。', true);
        }),
        button('导出 JSON', () => {
          const bytes = new TextEncoder().encode(JSON.stringify(placeBundle(place), null, 2));
          if (!downloadBytes(bytes, `${place.name}.json`, 'application/json;charset=utf-8')) tell('当前环境不支持下载 JSON。', true);
        }),
        isHome(place) ? confirm('取消住所', `取消把「${place.name}」设为住所？`, () => submit('setHome', { id: null }, '已取消住所。', () => { detail = find(place.id) ?? detail; render(); }))
          : confirm('设为住所', `将「${place.name}」设为住所？当前出游位置会保持原样。`, () => submit('setHome', { id: place.id }, '已更新住所。', () => { detail = find(place.id) ?? detail; render(); })),
        !place.preset ? confirm('删除这处', `删除「${place.name}」？它会从地点表里移除，历史行程与回忆不受影响。`, () => submit('remove', { id: place.id }, '已删除地点。', () => { detail = undefined; detailId = undefined; go('browse'); })) : null,
        place.preset && place.overridden ? confirm('恢复预设', `把「${place.name}」恢复成预设？你改过的字段会丢掉。`, () => submit('reset', { id: place.id }, '已恢复预设。', async () => { await readDetail(place.id); render(); })) : null,
        button('返回浏览', () => go('browse'))));
  }
  function editor(place, draft) {
    // 预设的分类和场景名是内置定义的一部分（覆盖层只开放叙事/场所字段），这里锁住。
    const locked = Boolean(place?.preset);
    const source = place ?? draft;
    const setHome = node('input', { type: 'checkbox', checked: false, 'aria-label': '顺便设为住所' });
    const name = node('input', { value: source?.name || '', required: true });
    const aliases = node('input', { value: list(source?.aliases).join('、') });
    const kind = node('input', { value: source?.kind || '', placeholder: '例如：附近', maxlength: 40, ...(locked ? { readonly: '' } : {}) });
    const desc = node('textarea', { rows: place ? 4 : 2, required: !place,
      placeholder: '例如：一间临河的小书店，窗边总有阳光。' }, source?.desc || '');
    const tags = node('input', { value: list(source?.tags).join('、') });
    const scene = node('input', { value: source?.scene || '', maxlength: 40, ...(locked ? { readonly: '' } : {}) });
    const open = node('input', { value: source?.hours?.open || '09:00', placeholder: 'HH:MM', maxlength: 5 });
    const close = node('input', { value: source?.hours?.close || '21:00', placeholder: 'HH:MM', maxlength: 5 });
    const crowd = node('select', {}, option('quiet', '人不多'), option('normal', '人不算多'), option('packed', '人很多'));
    crowd.value = source?.crowd ?? 'normal';
    const outfit = node('input', { value: source?.recommendedOutfit || '', maxlength: 40, placeholder: '可选，例如「外出外套」' });
    const areas = node('textarea', { rows: 4, placeholder: '一行一处，至少一处才算能逛的场所' }, lines(source?.areas));
    const souvenirs = node('textarea', { rows: 2, placeholder: '一行一样' }, lines(source?.souvenirs));
    const photoSpots = node('textarea', { rows: 2, placeholder: '一行一处' }, lines(source?.photoSpots));
    const randomEvents = node('textarea', { rows: 2, placeholder: '一行一条，可选' }, lines(source?.randomEvents));
    const foodVerb = node('select', {}, option('none', '没有'), option('喝', '喝的'), option('吃', '吃的'));
    foodVerb.value = source?.food?.verb === '喝' ? '喝' : (source?.food?.verb === '吃' ? '吃' : 'none');
    const foodItems = node('textarea', { rows: 2, placeholder: '品类名，一行一样；别写味道' }, lines(source?.food?.items));
    const style = node('textarea', { rows: 2 }, source?.style || '');
    const validation = new Map();
    const countedField = (label, control, key, hint) => {
      const counter = node('span', { class: 'fpl-counter', id: `fpl-${key}-count` });
      const message = node('span', { class: 'fpl-error', id: `fpl-${key}-issues`, 'aria-live': 'polite' });
      control.setAttribute('aria-describedby', `fpl-${key}-count fpl-${key}-issues`);
      validation.set(key, { control, counter, message });
      return field(label, [control, counter, message], hint);
    };
    const relations = node('div', { class: 'fpl-stack' });
    const relationRows = [];
    const addRelation = (existing) => {
      const target = node('select', { required: true }, option('', '选择已登记的地点'), places().filter((item) => item.id !== place?.id)
        .map((item) => option(item.id, `${item.name} (${item.id})`)));
      target.value = existing?.placeId ?? '';
      const annotation = node('input', { value: existing?.note ?? '', required: true });
      const entry = { target, annotation };
      relationRows.push(entry);
      const line = node('div', { class: 'fpl-relation fpl-stack' }, node('div', { class: 'fpl-grid' }, field('关联地点', target), field('关联说明', annotation)),
        row(button('移除这条关联', () => { relationRows.splice(relationRows.indexOf(entry), 1); line.remove(); addButton.focus(); })));
      relations.append(line);
      return target;
    };
    const addButton = button('添加地点关联', () => addRelation()?.focus(), { disabled: !places().some((item) => item.id !== place?.id) });
    for (const existing of list(source?.relations)) addRelation(existing);

    // 四组控件只建一次，切组只切显隐：未保存的内容不会因为换组丢掉。
    let group = 0;
    const panels = [];
    const statusText = node('span', {});
    const statusLine = node('div', { class: 'fpl-savebar-status' }, node('span', { class: 'fpl-dirty-dot' }), statusText);
    const nav = node('nav', { class: 'fpl-editnav', 'aria-label': '编辑分组' });
    const headTitle = node('h4', {});
    const headNote = node('small', {});
    const body = node('div', { class: 'fpl-stack' }, node('div', { class: 'fpl-grouphead' }, headTitle, headNote));
    const more = node('details', { class: 'fpl-more' }, node('summary', {}, '更多细节（可选）'));
    const savebar = node('div', { class: 'fpl-savebar' });
    const groupPanel = (index, ...content) => {
      const panel = node('section', { class: 'fpl-formgroup fpl-stack', 'data-group': String(index) }, ...content);
      panels.push(panel);
      return panel;
    };
    // 草稿是否与载入值不同：只用来提示，不阻止保存（服务端仍会校验）。
    const controls = () => ({ name, aliases, tags, desc, scene, kind, open, close, crowd, outfit, areas, souvenirs,
      photoSpots, randomEvents, foodVerb, foodItems, style, relationRows });
    const initial = JSON.stringify(editorValues(place, controls()));
    const dirty = () => setHome.checked || JSON.stringify(editorValues(place, controls())) !== initial;
    function paint() {
      for (const [index, panel] of panels.entries()) panel.hidden = Boolean(place) && index !== group;
      headTitle.textContent = GROUPS[group][0];
      headNote.textContent = GROUPS[group][1];
      statusText.textContent = dirty() ? '有未保存的修改' : '还没有改动';
      statusLine.setAttribute('data-dirty', String(dirty()));
      for (const [key, { control, counter, message }] of validation) {
        counter.textContent = `${Array.from(control.value).length} / ${PLACE_LIMITS[key]}`;
        const issues = placeTextIssues(control.value, key);
        message.textContent = issues.join('；');
        control.setAttribute('aria-invalid', String(issues.length > 0));
      }
    }
    nav.append(...GROUPS.map(([label], index) => button(`${index + 1}. ${label}`, () => { group = index; paint(); }, { 'aria-current': group === index ? 'page' : null })));

    const form = node('form', { class: 'fpl-stack', onsubmit: (event) => {
      event.preventDefault();
      const relationValues = relationRows.map(({ target, annotation }) => ({ placeId: target.value, note: annotation.value.trim() }));
      if (!name.value.trim() || (!place && !desc.value.trim()) || relationValues.some((rel) => !rel.note || !rel.placeId)) {
        group = name.value.trim() ? 3 : 0; paint();
        if (!place) more.open = true;
        tell('请补全地点名称、一句话介绍和已添加的关联说明。', true);
        return;
      }
      if (new Set(relationValues.map((item) => item.placeId)).size !== relationValues.length) {
        group = 3; paint();
        if (!place) more.open = true;
        tell('请为每个关联地点保留一条说明。', true);
        return;
      }
      const venue = {
        name: name.value.trim(),
        aliases: split(aliases.value),
        tags: split(tags.value),
        desc: desc.value.trim(),
        scene: scene.value.trim(),
        hours: { open: open.value.trim(), close: close.value.trim() },
        crowd: crowd.value,
        recommendedOutfit: outfit.value.trim(),
        areas: split(areas.value),
        souvenirs: split(souvenirs.value),
        photoSpots: split(photoSpots.value),
        randomEvents: split(randomEvents.value),
        food: foodVerb.value === 'none' ? null : { verb: foodVerb.value, items: split(foodItems.value) },
      };
      if (!locked) venue.kind = kind.value.trim();
      const values = { venue, style: style.value.trim(), relations: relationValues };
      const makeHome = !place && setHome.checked;
      void submit(place ? 'update' : 'create', place ? { id: place.id, patch: values } : { input: { ...venue, style: values.style, relations: values.relations } },
        place ? '已保存地点。' : makeHome ? '已添加地点并设为住所。' : '已添加地点。', async (result) => {
          const id = place?.id ?? result.place?.id ?? result.id;
          if (!id) { go('browse'); return; }
          let homeError;
          if (makeHome) {
            try { accept(await call('setHome', { id, revision: snapshot?.revision })); }
            catch (error) { homeError = new Error(`地点已添加，但设为住所失败：${error?.message || '请稍后在详情页重试。'}`); }
          }
          await readDetail(id);
          if (live()) { detailId = id; go('detail'); }
          if (homeError) throw homeError;
        });
    } });

    body.append(
      groupPanel(0,
        node('div', { class: 'fpl-grid' }, place ? countedField('名字', name, 'name') : null, field('别名', aliases, '用顿号或逗号分隔。'), field('分类', kind, locked ? '预设分类由内置定义决定。' : null), field('标签', tags, '用顿号或逗号分隔。')),
        place ? countedField('描写', desc, 'desc', '只写空间与陈设，别写她在干什么。') : null,
        field('场景名（可选）', scene, locked ? '预设的场景名由内置素材决定。' : '素材库里的正名；不知道就留空。'),
        locked ? note('这是预设地点：改名、描写、时间、能逛的、纪念品这些会存成覆盖层，预设本身不动；分类和场景名由内置定义决定。') : null),
      groupPanel(1,
        node('div', { class: 'fpl-grid' }, field('开门时间', open, 'HH:MM'), field('关门时间', close, 'HH:MM'), field('人多不多', crowd), field('推荐穿搭', outfit)),
        field('能逛的', areas, '一行一处。至少一处才算可玩场所；留空就是地图上的一个点。'),
        node('div', { class: 'fpl-grid' }, field('纪念品', souvenirs), field('拍照点', photoSpots)),
        field('可能碰上的小事', randomEvents),
        node('div', { class: 'fpl-grid' }, field('能吃能喝', foodVerb), field('能吃能喝的品类', foodItems, '只写品类名，味道归「鱼的每一天」。'))),
      groupPanel(2,
        countedField('地点画风', style, 'style', '留空时使用全局默认画风。画风更新后，封面仍使用已保存的图片。'),
        note('封面在浏览列表里打开一处地点后点「编辑封面」上传；这里只改画风。')),
      groupPanel(3,
        note('以文字记录两处地点的联系，不生成路线或距离。'),
        relations, row(addButton)),
    );

    if (!place) {
      for (const panel of panels) { panel.remove(); more.append(panel); }
      body.replaceChildren(node('section', { class: 'fpl-formgroup fpl-stack' },
        countedField('地点名称（必填）', name, 'name'), countedField('一句话介绍（必填）', desc, 'desc', '写写这里的空间与陈设。')), more);
      form.addEventListener('invalid', () => { more.open = true; }, true);
    }

    for (const control of [name, aliases, tags, desc, scene, kind, open, close, crowd, outfit, areas, souvenirs, photoSpots, randomEvents, foodVerb, foodItems, style, setHome]) {
      control.addEventListener?.('input', paint);
      control.addEventListener?.('change', paint);
    }

    savebar.append(statusLine,
      !place ? node('label', { class: 'fpl-check fpl-home-check' }, setHome, '顺便设为住所') : null,
      row(node('button', { type: 'submit', class: 'fpl-primary' }, place ? '保存地点' : '添加地点'),
        place?.preset && place.overridden ? button('恢复预设', () => confirm('恢复预设', `把「${place.name}」恢复成预设？你改过的字段会丢掉。`, () => submit('reset', { id: place.id }, '已恢复预设。', async () => { await readDetail(place.id); render(); }))) : null,
        !place?.preset && place ? button('删除这处', () => confirm('删除这处', `删除「${place.name}」？它会从地点表里移除，历史行程与回忆不受影响。`, () => submit('remove', { id: place.id }, '已删除地点。', () => { detail = undefined; detailId = undefined; go('browse'); }))) : null,
        button('取消编辑', () => go(place ? 'detail' : 'browse'))));
    if (!place) {
      const templateConfirm = node('div', { class: 'fpl-notice fpl-stack', role: 'status' });
      templateConfirm.hidden = true;
      const applyTemplate = (draft) => {
        for (const [key, control] of Object.entries({ name, aliases, tags, desc, scene, kind, crowd, areas, souvenirs, photoSpots, randomEvents, style })) {
          const value = draft[key] ?? (key === 'crowd' ? 'normal' : '');
          control.value = Array.isArray(value) ? value.join('\n') : value;
        }
        open.value = '09:00'; close.value = '21:00'; outfit.value = '';
        foodVerb.value = draft.food?.verb ?? 'none'; foodItems.value = lines(draft.food?.items);
        relationRows.splice(0); relations.replaceChildren(); setHome.checked = false;
        templateConfirm.hidden = true;
        paint(); name.focus();
      };
      const templates = node('section', { class: 'fpl-card fpl-stack', 'aria-label': '地点模板' }, node('h4', {}, '地点模板'),
        note('填入可修改的骨架，检查后再保存。'), row(PLACE_TEMPLATES.map(([label, draft]) => {
          const pick = button(label, () => {
            if (!dirty()) { applyTemplate(draft); return; }
            templateConfirm.hidden = false;
            const apply = button('确认使用模板', () => applyTemplate(draft), { class: 'fpl-primary' });
            templateConfirm.replaceChildren(node('p', {}, `当前表单有未保存的修改。使用「${label}」将替换表单内容。`),
              row(apply, button('保留当前内容', () => { templateConfirm.hidden = true; pick.focus(); })));
            apply.focus();
          });
          return pick;
        })), templateConfirm);
      form.append(templates);
    }
    form.append(body, savebar);

    const wrapper = node('div', { class: place ? 'fpl-editor' : 'fpl-create fpl-stack' },
      node('div', { class: 'fpl-stack' },
        node('div', { class: 'fpl-editnav-meta' }, node('h3', { tabindex: -1 }, place ? `编辑地点：${place.name}` : '添加地点'),
          note(place ? `${place.preset ? '预设地点' : '自己的地点'} · ${place.playable ? '可玩场所' : '只是地点'}` : '先记下名字和一句介绍。想带她来逛，再到「更多细节」填写「能逛的」。'),
          place?.preset ? note('改的是覆盖层：只存你真改过的字段，预设本身不动；分类和场景名由内置定义决定。') : null),
        place ? nav : null),
      form);
    paint();
    return wrapper;
  }
  /** 本地插画：槽位与校验复用出游面板那一套，存储键不变，已导入的图不会丢。 */
  async function importArtwork(slot, input) {
    const picked = input.files?.[0];
    if (!picked || artworkBusy) return;
    artworkBusy = slot.id; artworkError = ''; artworkNotice = '';
    render();
    try {
      const result = await artwork.import(slot.id, picked);
      if (!live()) return;
      artworkFailed.delete(slot.id);
      artworkNotice = result?.persistent
        ? '插画已应用，并保存在这台浏览器里。'
        : '插画已应用；这个浏览器不允许长期保存，刷新后会没有。';
    } catch (error) {
      if (!live()) return;
      artworkError = error?.message || '图片导入失败。';
    } finally {
      artworkBusy = '';
      if (live()) render();
    }
  }
  function artworkView() {
    const slots = RESOURCE_SLOTS.filter((slot) => slot.id !== 'creek-letter-ending');
    const cards = slots.map((slot) => {
      const saved = artwork.get(slot.id);
      const failed = artworkFailed.has(slot.id);
      const hasArt = Boolean(saved || failed);
      const file = node('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, 'aria-label': `导入${slot.title}插画` });
      file.addEventListener('change', () => void importArtwork(slot, file));
      const preview = node('div', { class: 'fpl-artwork-preview' });
      if (saved) {
        const picture = node('img', { src: saved, alt: `${slot.title}的本地插画`, decoding: 'async' });
        // 坏图：标记后回落到示意场景，下一次渲染就不再挂这张图。
        picture.addEventListener('error', () => {
          artwork.markFailed(slot.id);
          artworkFailed.add(slot.id);
          artworkError = '这张图没能显示，已回到示意场景。';
          if (live()) render();
        }, { once: true });
        preview.append(picture);
      } else {
        preview.append(node('p', { class: 'fpl-muted' }, failed ? '图片未能加载 · 默认示意场景' : '默认示意场景'));
      }
      return node('section', { class: 'fpl-card fpl-artwork-card' },
        node('div', {}, node('h4', {}, slot.title), node('p', { class: 'fpl-muted' }, slot.description)),
        preview,
        node('code', {}, `story-artwork-v1:${slot.id}`),
        row(button(artworkBusy === slot.id ? '正在读取…' : saved ? '换一张本地图' : '选择本地图', () => file.click(), { disabled: Boolean(artworkBusy) }),
          hasArt ? button('恢复示意', () => {
            artwork.clear(slot.id);
            artworkFailed.delete(slot.id);
            artworkError = '';
            artworkNotice = '已恢复示意场景。';
            render();
          }) : null),
        file);
    });
    return node('section', { class: 'fpl-stack' },
      node('h3', { tabindex: -1 }, '本地插画'),
      note('只存在这台浏览器里，不上传；换浏览器或清缓存会没有。导入后回到这里、或重新进一次出游面板就能看到。'),
      artworkNotice ? node('p', { class: 'fpl-notice', role: 'status' }, artworkNotice) : null,
      artworkError ? node('p', { class: 'fpl-error', role: 'alert' }, artworkError) : null,
      node('div', { class: 'fpl-artwork-grid' }, cards),
      node('section', { class: 'fpl-card fpl-stack' }, node('h4', {}, '关于本地插画'),
        node('p', {}, '仅接受 PNG、JPEG、WebP，每张不超过 2 MB、1600 万像素；会检查文件类型与内容，不接受 SVG。图片不会上传，请只导入你有权使用的素材。'),
        note('清理浏览器数据可能移除插画；图片加载失败时会回到文字与示意场景，操作入口照常保留。')));
  }
  function settings() {
    // This form is rebuilt from the snapshot, so its revision must match the displayed values.
    editRevision = snapshot.revision;
    const style = node('textarea', { rows: 3 }, snapshot.defaultStyle || '');
    const home = find(snapshot.homeId);
    const overridden = places().filter((place) => place.overridden).length;
    const card = node('section', { class: 'fpl-card fpl-stack' }, node('h3', { tabindex: -1 }, '住所与画风'),
      node('p', {}, `当前住所：${home?.name ?? '未设置'}`), note('打开一个地点即可设置住所。出游位置单独记录。'),
      node('form', { class: 'fpl-stack', onsubmit: (event) => {
        event.preventDefault();
        void submit('setDefaultStyle', { style: style.value.trim() }, '已保存默认画风。', render);
      } }, field('全局默认画风', style, '仅在地点画风留空时使用。清空后保存即可移除默认画风。'),
      row(node('button', { type: 'submit', class: 'fpl-primary' }, '保存默认画风'))));
    if (!overridden) return card;
    // 恢复预设的入口已从「去哪儿」挪到这里（逐处恢复在详情页）。
    return node('div', { class: 'fpl-stack' }, card,
      node('section', { class: 'fpl-card fpl-stack' }, node('h4', {}, '预设地点'),
        note(`有 ${overridden} 处预设被改过。打开那一处可以单独恢复；也可以一次全部恢复。`),
        row(confirm(`恢复全部预设（${overridden} 处）`, '把所有改过的预设恢复成插件自带的版本？你自己加的地点不受影响。',
          () => submit('resetAll', {}, '已恢复全部预设。', render)))));
  }
  const migration = createMigrationView({ document, places, snapshot: () => snapshot, run, call, tell, render, refreshSnapshot, live });
  function railButton(label, count, active, onclick) {
    return node('button', { type: 'button', class: `fpl-rail-item${active ? ' on' : ''}`, 'aria-current': active ? 'true' : null, onclick },
      node('span', { class: 'fpl-rail-label' }, label), node('b', { class: 'fpl-rail-count' }, String(count)));
  }
  function renderRail() {
    const browsing = BROWSE_VIEWS.includes(view);
    const counts = new Map(RAIL_FILTERS.map(([key]) => [key, snapshot ? places().filter((place) => quickMatch(place, key)).length : '—']));
    railFilters.replaceChildren(...RAIL_FILTERS.map(([key, label]) => railButton(label, counts.get(key),
      browsing && browseFilter.quick === key, () => { tell(); browseFilter.quick = key; go('browse'); })));
    railSettings.replaceChildren(
      ...RAIL_SETTINGS.map(([id, label]) => node('button', {
        type: 'button', class: `fpl-rail-set${view === id ? ' on' : ''}`, 'aria-current': view === id ? 'true' : null,
        onclick: () => { tell(); go(id); },
      }, label)),
      node('button', { type: 'button', class: 'fpl-rail-set fpl-rail-refresh', onclick: () => void refresh() }, '刷新'));
  }
  function render() {
    if (!live()) return;
    renderRail();
    addPlace.hidden = showingPacks || !BROWSE_VIEWS.includes(view);
    let contents;
    if (!snapshot) contents = node('p', { class: 'fpl-empty' }, '正在读取地点库…');
    else if (view === 'settings') contents = settings();
    else if (view === 'artwork') contents = artworkView();
    else if (view === 'migration') contents = migration.render();
    else if (view === 'create') contents = editor(undefined, createDraft);
    else if (view === 'edit' && detail) contents = editor(detail);
    else if (view === 'cover' && detail) contents = coverEditor(detail);
    else if (view === 'detail' && detail) contents = describePlace(detail);
    else contents = browse();
    const pending = confirmation();
    main.replaceChildren(...(pending ? [pending, contents] : [contents]));
    if (busy) lock(true);
    if (focusAfterRender) { focusAfterRender = false; main.querySelector('h3')?.focus(); }
  }
  async function refresh({ passive = false } = {}) {
    if (showingPacks) {
      return run(refreshPackPlaces, { onError: () => packPage.replaceChildren(
        row(note('暂时读不到故事包地点。'), button('重新读取', () => void refresh()))) });
    }
    if (passive && (busy || ['create', 'edit', 'cover', 'settings', 'migration'].includes(view) || pasteOpen || pasteDraft.trim())) return;
    await run(async () => {
      await refreshSnapshot();
      if (!live()) return;
      if (detailId && view === 'detail') {
        if (find(detailId)) await readDetail(detailId);
        else { detail = undefined; detailId = undefined; view = 'browse'; }
      }
      if (live() && !['create', 'edit', 'cover'].includes(view)) render();
    }, { onError: () => { if (!snapshot) main.replaceChildren(node('p', { class: 'fpl-empty' }, '暂时读不到地点库，请刷新重试。')); } });
  }
  function dispose() {
    disposed = true;
    ctx.signal?.removeEventListener('abort', dispose);
    if (section.parentNode === root) section.remove();
  }
  ctx.signal?.addEventListener('abort', dispose, { once: true });
  render();
  void refresh();
  return { refresh, dispose };
}
