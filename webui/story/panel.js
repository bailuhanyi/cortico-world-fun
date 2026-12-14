import { createStoryController } from './controller.js';
import { createArtworkStore } from './resources.js';
import { illustration, icon } from './artwork.js';
import { STYLES } from './styles.js';
import { mountStories } from '../stories.js';
import { storyText } from '../ui-text.js';
import { createCard, createBadge, createEmptyState } from '../shared/components.js';

function node(tag, attrs, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (name === 'class') element.className = value;
    else if (name === 'text') element.textContent = String(value);
    else if (name === 'disabled' || name === 'checked' || name === 'open') element[name] = Boolean(value);
    else if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    element.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : child);
  }
  return element;
}
const text = (value, fallback = '') => typeof value === 'string' || typeof value === 'number' ? String(value) : fallback;
const list = (value) => Array.isArray(value) ? value : [];
const badge = (label, warm = false) => {
  const element = createBadge(label, warm ? 'warm' : 'accent');
  element.classList.add('sw-badge');
  if (warm) element.classList.add('sw-badge-warm');
  return element;
};
const actionRow = (...children) => node('div', { class: 'sw-actions' }, children);
const note = (message) => node('p', { class: 'sw-note' }, message);
const sectionHead = (title, suffix) => node('div', { class: 'sw-section-head' }, node('h3', {}, title), suffix);
function button(label, handler, options = {}) {
  return node('button', { type: 'button', class: `fun-ui-button fun-ui-button-${options.danger ? 'danger' : options.primary ? 'primary' : options.quiet ? 'ghost' : 'secondary'} sw-btn ${options.primary ? 'sw-btn-primary ' : ''}${options.quiet ? 'sw-btn-quiet ' : ''}${options.small ? 'sw-btn-small ' : ''}${options.danger ? 'sw-btn-danger ' : ''}${options.block ? 'sw-btn-block ' : ''}`,
    onclick: handler, disabled: options.disabled, 'data-focus': options.key, 'aria-label': options.ariaLabel, 'aria-pressed': options.pressed === undefined ? undefined : String(options.pressed) },
  options.icon ? icon(options.icon) : null, label);
}
const date = (value) => {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(parsed) : '时间未记录';
};
const actor = (value) => value === 'fish' ? '鱼选择' : value === 'owner' ? '你选择' : '选择者未标注';

/**
 * Own-panel renderer. The embedding owner supplies ctx.storyCall; this module does
 * not know another World's RPC URL, filesystem or transport envelope.
 * @returns {{dispose:Function,refresh:Function}}
 */
export function mountPanel(root, ctx) {
  if (!root?.replaceChildren) throw new Error('故事面板缺少有效的 DOM 根。');
  const t = storyText(ctx.language);
  // 合并页（故事手账）把作品库那一块交进来：「编写故事」页签显示它，别的页签不挂。
  const sharedAuthor = typeof ctx.authorNode === 'function';
  let disposed = false;
  let controller;
  let authorRoot;
  let authorPanel;
  let advancedSettings;
  let imageBusy = false;
  let imageResult;
  let autoImageBusy = false;
  let autoImageNotice = '';
  const imageOutput = node('div', { class: 'sw-image-result', role: 'status' });
  async function ownCall(method, payload) {
    if (typeof ctx.storyCall === 'function') return ctx.storyCall(method, payload, { signal: ctx.signal, timeoutMs: method === 'storyImage' ? 65000 : 20000 });
    if (typeof ctx.invoke === 'function') return ctx.invoke(method, payload === undefined ? [] : [payload]);
    throw new Error('Story adapter unavailable');
  }
  function authorView() {
    if (!authorRoot) {
      authorRoot = node('div', { class: 'sw-authoring-view' });
      authorPanel = mountStories({ ...ctx, root: authorRoot, invoke: (method, args = []) =>
        ownCall(`author${method[0].toUpperCase()}${method.slice(1)}`, args[0]) });
    }
    return authorRoot;
  }
  // 进作者视图不替用户展开：编辑区默认收起，展开状态由用户上次的选择决定。
  function openAuthor(expand = false) {
    navigate('author');
    if (!expand) return;
    if (sharedAuthor) ctx.openAuthor?.(); else authorPanel?.expand();
  }
  let view = 'stories';
  let freeNoticeAcknowledged = false;
  let memoryFilter = 'all';
  const selectedBranches = new Map();
  let noteDraft = { tripId: '', saved: '', value: '' };
  let autoPreset = true;
  let participationFilter = 'all';
  let storySearch = '';
  let storyModeFilter = 'all';
  let memorySearch = '';
  let memoryBranchFilter = 'all';
  let batchSteps = 1;
  // 出游页的两种读法：默认对话式（钉住头尾、中间滚），顶栏可切到「沉浸」的一屏一幕。
  let immersive = false;
  let drawerOpen = false;
  let playScroll = { key: '', top: 0, atBottom: true };
  let localNotice = '';
  let localError = '';
  const openDetails = new Set(['option-stories']);
  const shell = node('section', { class: 'fun-ui sw', 'aria-label': '故事工坊' });
  const style = node('style', { text: STYLES });
  const top = node('header', { class: 'sw-top' });
  const nav = node('nav', { class: 'sw-tabs', 'aria-label': '故事世界导航' });
  const feedback = node('div', { 'aria-live': 'polite', 'aria-atomic': 'true' });
  const main = node('main', { class: 'sw-main', id: 'story-panel-content' });
  shell.append(style, top, nav, feedback, main, node('footer', { class: 'sw-bottom-note' }, '在熟悉的日常里，留一点位置给新的故事。'));
  root.replaceChildren(shell);
  const artwork = createArtworkStore(ctx, () => render());
  const locationCovers = new Map();
  function locationCover(art) {
    if (!art?.id || !art.cover || typeof ctx.storyCall !== 'function') return null;
    if (!locationCovers.has(art.cover)) {
      if (locationCovers.size >= 8) locationCovers.delete(locationCovers.keys().next().value);
      locationCovers.set(art.cover, Promise.resolve().then(() => ctx.storyCall('locationCover', { id: art.id }))
        .then(({ ok, image }) => ok && image?.cover === art.cover
          && /^data:image\/(?:png|jpe?g|gif|webp);base64,/.test(image.dataUrl) ? image.dataUrl : null)
        .catch(() => null));
    }
    return locationCovers.get(art.cover);
  }

  function navigate(next) { view = next; localNotice = ''; localError = ''; if (next !== 'play') drawerOpen = false; render(); }
  function scene(slot, title, description, options = {}) {
    const home = slot === 'home-day';
    const element = node('div', { class: `sw-scene ${options.class ?? ''}`, 'data-resource-slot': slot });
    element.append(illustration(home ? 'home' : slot === 'creek-letter-ending' ? 'ending' : 'creek'));
    const source = slot ? artwork.get(slot) : null;
    if (source) {
      const image = node('img', { src: source, alt: `${title}的本地插画`, decoding: 'async' });
      image.addEventListener('error', () => {
        image.remove(); artwork.markFailed(slot);
        const marker = element.querySelector('.sw-scene-art-note');
        if (marker) marker.textContent = '图片未能加载 · 文字场景';
      }, { once: true });
      element.append(image);
    }
    const shared = options.preferSlot && source ? null : locationCover(options.location);
    if (shared) void shared.then((dataUrl) => {
      if (!dataUrl || disposed || ctx.signal?.aborted || !shell.contains(element)) return;
      const image = node('img', { src: dataUrl, alt: `${title}的地点封面`, decoding: 'async' });
      const focus = options.location.coverFocus;
      if (Number.isFinite(focus?.x) && Number.isFinite(focus?.y)) image.style.objectPosition = `${focus.x}% ${focus.y}%`;
      image.addEventListener('error', () => image.remove(), { once: true });
      element.append(image);
    });
    element.append(node('span', { class: 'sw-scene-tag' }, options.tag ?? (home ? '此刻 · 在家' : '故事场景')),
      node('span', { class: 'sw-scene-art-note' }, source ? '本地插画' : '文字场景 · 原创示意'),
      node('div', { class: 'sw-scene-label' }, node('h2', {}, title), description ? node('p', {}, description) : null));
    return element;
  }
  function trackedDetails(key, summary, ...content) {
    const element = node('details', { class: 'sw-details', open: openDetails.has(key), 'data-details': key }, summary, content);
    element.open = openDetails.has(key);
    element.addEventListener('toggle', () => { if (element.open) openDetails.add(key); else openDetails.delete(key); });
    return element;
  }
  function conflict(snapshot) {
    return text(snapshot?.conflict);
  }
  function canAct(state) {
    return state.ready && !state.loading && !state.busy && !state.recovering && !state.autoAuthorized && !state.autoRunning;
  }
  async function startStory(story) {
    if (!controller || !canAct(controller.state)) return;
    const wantsAuto = autoPreset && controller.state.snapshot?.autonomy.available;
    await controller.mutate('start', { packId: story.id, revision: story.revision });
    if (disposed || ctx.signal?.aborted) return;
    if (controller.state.snapshot?.trip) {
      view = 'play'; render();
      // Mode is explicitly enabled only after the explicit start succeeds.
      if (wantsAuto && !controller.state.error && controller.state.snapshot.trip.state === 'active') await controller.setMode(true);
    }
  }
  function timeline(items, empty = '还没有发生的片段。', memory, state) {
    if (!list(items).length) return note(empty);
    return node('ol', { class: 'sw-route' }, list(items).map((item) => node('li', {},
      item.area ? node('small', {}, text(item.area)) : null,
      item.actor === 'fish' || item.actor === 'owner'
        ? node('span', { class: `sw-choice-actor ${item.actor === 'fish' ? 'sw-choice-actor-fish' : 'sw-choice-actor-owner'}` }, actor(item.actor)) : null,
      node('p', {}, text(item.text)),
      memory && item.checkpointId ? replayButton(memory, item.checkpointId, state) : null)));
  }

  function replayButton(memory, checkpointId, state) {
    return button('从此重演 / 开新分支', () => {
      void controller.fork(memory.id, checkpointId).then((created) => { if (created && !disposed) navigate('play'); });
    }, { small: true, key: `replay-${memory.id}-${checkpointId}`, disabled: !canAct(state) || Boolean(state.snapshot.trip) });
  }

  function branchIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '14'); svg.setAttribute('height', '14');
    svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8'); svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="7" r="2"/><path d="M6 7v10M8 5h4a6 6 0 0 1 6 6v-2"/>';
    return svg;
  }

  function branchBar(memory, branches) {
    if (branches.length < 2) return null;
    const selected = selectedBranches.get(memory.packId);
    const selectedId = branches.some((item) => item.id === selected) ? selected : branches[0].id;
    selectedBranches.set(memory.packId, selectedId);
    const select = node('select', { class: 'sw-branch-select', 'aria-label': `${text(memory.title, '故事')} · 切换分支或版本`, 'data-focus': `branch-select-${memory.packId}` },
      branches.map((item, index) => node('option', { value: item.id }, `${item.canonical === false ? '分支' : '主线'} ${index + 1} · ${date(item.endedAt)}（${item.complete ? '完整' : '中途'}）`)));
    select.value = selectedId;
    select.addEventListener('change', () => { selectedBranches.set(memory.packId, select.value); render(); });
    return node('div', { class: 'sw-branch-bar', role: 'group', 'aria-label': `${text(memory.title, '故事')}的分支切换` },
      node('div', { class: 'sw-branch-select-wrap' }, branchIcon(), select),
      node('span', { class: 'sw-branch-count' }, `${branches.length} 个版本`));
  }

  function authorNoteEditor(state, current) {
    const saved = text(current.authorNote);
    if (noteDraft.tripId !== current.id || noteDraft.saved !== saved) noteDraft = { tripId: current.id, saved, value: saved };
    const disabled = !canAct(state) || current.state === 'draft';
    const input = node('input', { type: 'text', maxlength: '120', class: 'sw-author-note-input',
      'aria-label': '导演备注（氛围锚定）', 'data-focus': 'author-note', placeholder: '导演备注（氛围锚定）', disabled });
    input.value = noteDraft.value;
    input.addEventListener('input', () => { noteDraft.value = input.value; });
    return node('div', { class: 'sw-author-note' }, node('label', {}, node('span', {}, '导演备注（氛围锚定）'), input),
      button('保存', () => controller.mutate('setAuthorNote', { authorNote: input.value }), { small: true, key: 'author-note-save', disabled }),
      button('清空', () => { noteDraft.value = ''; void controller.mutate('setAuthorNote', { authorNote: '' }); }, { small: true, quiet: true, key: 'author-note-clear', disabled }));
  }

  function quickReplies(input, disabled) {
    return node('div', { class: 'sw-quick-replies', role: 'group', 'aria-label': '快捷动作' },
      ['继续观察四周', '问她怎么看', '顺势收尾这一段'].map((say, index) => button(say, () => {
        input.value = say; input.focus(); input.dispatchEvent(new Event('input', { bubbles: true }));
      }, { small: true, key: `quick-reply-${index}`, disabled })));
  }
  function choiceRecords(items) {
    return list(items).map((choice) => node('div', { class: 'sw-choice-record' },
      node('strong', {}, text(choice.label, text(choice.option, '已确认选择'))),
      choice.result ? node('p', {}, text(choice.result)) : null,
      node('span', { class: `sw-choice-actor ${choice.actor === 'fish' ? 'sw-choice-actor-fish' : choice.actor === 'owner' ? 'sw-choice-actor-owner' : 'sw-choice-actor-unknown'}` }, actor(choice.actor)),
      choice.reason ? node('p', { class: 'sw-note' }, `当时的想法：${text(choice.reason)}`) : null));
  }
  function empty(title, message, action) {
    const element = createEmptyState({ icon: icon('book'), title, description: message });
    element.classList.add('sw-empty');
    if (action) element.append(actionRow(action));
    return element;
  }

  function storyCard(story, state, compact = false) {
    const snapshot = state.snapshot;
    const playable = story.available;
    const blockedByTrip = Boolean(snapshot.trip) || Boolean(conflict(snapshot)) || Boolean(snapshot.current?.kind);
    const card = createCard({ className: 'sw-card sw-story-card' });
    card.append(scene(null, text(story.placeName, '故事地点'), '', { location: story.locationArt, tag: t.storyEnabled }));
    const info = node('div', { class: 'sw-story-info' },
      node('h3', {}, text(story.title, '未命名故事')), node('p', {}, text(story.description, '从这个地方，开始一段新的经历。')));
    if (!compact && story.placeDescription) info.append(trackedDetails(`place-${story.id}`,
      node('summary', {}, '看看这个地方'), node('p', { class: 'sw-card-note' }, text(story.placeDescription))));
    info.append(node('div', { class: 'sw-story-meta' },
      badge(text(story.placeName, '地点待配置')), story.style ? badge(text(story.style), true) : null,
      badge(story.mode === 'free' ? '自由叙事' : '选项式 · 即开即玩'),
      badge(story.participation === 'duo' ? '双人 · 两席决定' : story.participation === 'group' ? '多人' : '单人'),
      badge(t.storyCustom, true)));
    if (story.metadata) info.append(node('p', { class: 'sw-card-note' },
      `作者：${text(story.metadata.author)} · 版本：${text(story.metadata.release)} · 类型：${text(story.metadata.genre)} · ${story.participation === 'duo' ? '双人' : '单人'} · 时长：${story.durationMinutes == null ? '未知' : `${story.durationMinutes} 分钟`}`),
      list(story.metadata.requirements).length ? note(`能力要求：${story.metadata.requirements.join('；')}`) : note('能力要求：无额外要求'));
    else info.append(note('作者与类型未标注 · 单人 · 时长未知'));
    if (story.problem) info.append(note(text(story.problem)));
    const primary = blockedByTrip ? null : button(t.storyStart, () => startStory(story),
      { icon: 'arrow', primary: true, disabled: !playable || !canAct(state), key: `start-${story.id}` });
    info.append(node('div', { class: 'sw-story-footer' }, node('small', {}, playable ? t.storyProgress : t.storyBlocked), primary));
    card.append(info);
    return card;
  }

  function homeActivity(snapshot) {
    const trip = snapshot?.trip ?? null;
    const current = snapshot?.current ?? null;
    const conflictText = conflict(snapshot);
    if (trip || current?.kind === 'story') {
      const paused = trip ? trip.state === 'draft' : Boolean(current?.paused);
      const placeName = text(trip?.placeName) || text(current?.placeName);
      const area = text(trip?.area);
      const fallbackArea = paused ? '等待继续' : '正在进行';
      return {
        status: paused ? '等待继续' : '旅途进行中',
        tag: paused ? '住所 · 故事等待继续' : '住所 · 故事进行中',
        sceneDesc: paused ? '有一段故事还等着继续，这里仅展示住所插画。' : '当前正在故事旅途中，这里仅展示住所插画。',
        title: paused ? '上次的故事，还在这里' : '故事正在进行中',
        body: placeName ? `${placeName} · ${area || fallbackArea}` : (area || fallbackArea),
        actionLabel: '继续这趟故事',
        actionView: 'play',
        primary: true,
      };
    }
    if (current?.kind === 'outing') {
      const paused = Boolean(current.paused);
      const placeName = text(current.placeName);
      const hint = text(current.hint);
      return {
        status: paused ? '等待继续' : '旅途进行中',
        tag: paused ? '住所 · 普通出游未完' : '住所 · 普通出游中',
        sceneDesc: paused ? '外面还有一趟未完的出游，这里仅展示住所插画。' : '当前正在外面出游，这里仅展示住所插画。',
        title: paused
          ? (placeName ? `「${placeName}」有未完的普通出游` : '有一趟未完的普通出游')
          : (placeName ? `正在「${placeName}」普通出游` : '正在外面普通出游'),
        body: hint || (paused ? '请回到「自己去逛 → 此刻去逛」恢复或按已有记录回家。' : '请回到「自己去逛 → 此刻去逛」继续或回家收好。'),
        actionLabel: '查看作品库',
        actionView: 'stories',
        primary: false,
      };
    }
    if (current?.kind === 'route') {
      const hint = text(current.hint) || conflictText;
      return {
        status: '旧联程待续',
        tag: '住所 · 旧联程待续',
        sceneDesc: '有一条旧联程还没走完，这里仅展示住所插画。',
        title: '有一条旧联程还没走完',
        body: hint || '请在「自己去逛 → 此刻去逛」选择地点，或改去别处停止旧联程。',
        actionLabel: '看看地点与故事',
        actionView: 'stories',
        primary: false,
      };
    }
    if (conflictText) {
      return {
        status: '旅途进行中',
        tag: '住所 · 行程未结束',
        sceneDesc: '当前有未结束的行程，这里仅展示住所插画。',
        title: '先处理当前行程',
        body: conflictText,
        actionLabel: '查看作品库',
        actionView: 'stories',
        primary: false,
      };
    }
    return {
      status: '欢迎回家',
      tag: '此刻 · 在家',
      sceneDesc: '门外有新的故事，家里也有安稳的日常。',
      title: '今天，想去哪里走走？',
      body: '选一个地方，亲自出发；也可以让鱼自己走一趟。',
      actionLabel: '看看地点与故事',
      actionView: 'stories',
      primary: true,
    };
  }

  function home(state) {
    const snapshot = state.snapshot;
    const activity = homeActivity(snapshot);
    const memories = list(snapshot.memories);
    const left = node('div', { class: 'sw-stack' });
    const hero = node('article', { class: 'sw-card' },
      scene('home-day', snapshot.home?.name || '鱼的家', snapshot.home?.desc || activity.sceneDesc, { location: snapshot.home, tag: activity.tag }),
      node('div', { class: 'sw-home-caption' },
        node('div', {}, node('strong', {}, activity.title), node('p', {}, activity.body)),
        button(activity.actionLabel, () => navigate(activity.actionView), { primary: activity.primary, icon: 'arrow', key: 'home-primary' })));
    left.append(hero);
    const catalog = list(snapshot.catalog);
    const firstStory = catalog.find((story) => story.available === true) ?? catalog[0];
    left.append(firstStory
      ? node('section', {}, sectionHead(t.storyCatalogTitle), storyCard(firstStory, state, true))
      : empty(t.storyEmptyTitle, t.storyEmptyBody, button(t.storyWrite, () => openAuthor(true), { primary: true, icon: 'book', key: 'home-write' })));
    const right = node('aside', { class: 'sw-stack sw-aside', 'aria-label': '在家小记' });
    right.append(node('section', { class: 'sw-card sw-card-pad' }, node('div', { class: 'sw-side-title' }, icon('leaf'), '家里的小记'),
      node('div', { class: 'sw-quotation' }, '有些故事不用走很远。沿着溪水，或者坐一会儿，就会遇见。', node('small', {}, '写给下一次出发')),
      node('hr', { class: 'sw-divider' }), node('div', { class: 'sw-stat-row' },
        node('div', {}, node('strong', {}, memories.length), node('span', {}, '趟已留下的回忆')),
        node('div', {}, node('strong', {}, memories.filter((memory) => memory.complete).length), node('span', {}, '趟完整的故事')))));
    const latest = memories[0];
    right.append(node('section', { class: 'sw-card sw-card-pad' }, node('div', { class: 'sw-side-title' }, icon('book'), '最近的回忆'),
      latest ? node('div', {}, node('h4', {}, text(latest.title, latest.placeName)), node('p', { class: 'sw-card-note' }, text(list(latest.timeline).at(-1)?.text, '这段经历已被妥善收好。')),
        node('p', { class: 'sw-memory-date' }, date(latest.endedAt)), node('hr', { class: 'sw-divider' }), button('翻开回忆', () => navigate('memories'), { small: true, icon: 'arrow', key: 'latest-memory' }))
        : node('div', {}, node('p', { class: 'sw-card-note' }, '第一趟出游结束后，走过的地方、真实发生的事和做过的选择，会留在这里。'))));
    right.append(node('section', { class: 'sw-card sw-card-pad sw-side-secondary' }, node('div', { class: 'sw-side-title' }, icon('clock'), '关于日程与日常'),
      node('p', { class: 'sw-card-note' }, '今天的安排仍在「鱼的每一天」中查看。故事需要你明确出发，不会到了时间自动开始。'),
      note('读书、视频与其他居家活动，继续从对应 World 或会话入口使用。')));
    return node('div', { class: 'sw-grid' }, left, right);
  }

  function stories(state) {
    const snapshot = state.snapshot;
    const all = list(snapshot.catalog);
    const query = storySearch.trim().toLocaleLowerCase();
    const matches = all.filter((story) => {
      const isFree = story.mode === 'free' || story.formatVersion === 3;
      const matchesParticipation = participationFilter === 'all' || (story.participation ?? 'solo') === participationFilter;
      const matchesMode = storyModeFilter === 'all' || (storyModeFilter === 'free' ? isFree
        : storyModeFilter === 'option' ? !isFree : story.available === true);
      const searchable = [story.title, story.description, story.placeName].map((value) => text(value).toLocaleLowerCase()).join('\n');
      return matchesParticipation && matchesMode && (!query || searchable.includes(query));
    });
    const freeStories = matches.filter((story) => story.mode === 'free' || story.formatVersion === 3);
    const optionStories = matches.filter((story) => !freeStories.includes(story));
    const intro = node('div', { class: 'sw-lead' }, node('h2', {}, '选一篇，就能开演'), node('p', {}, '先选单人或双人，再点故事上的「出发」。第一次推荐选项故事，跟着按钮就能玩。'));
    const preset = createCard({ title: '01 · 选个顺手的玩法', badge: badge('宿主直接带玩'), className: 'sw-start-guide', body: [
      node('div', { class: 'sw-filter', role: 'group', 'aria-label': '故事参与方式' },
        [['all', '全部故事'], ['solo', '单人'], ['duo', '双人']].map(([id, label]) => button(label, () => { participationFilter = id; render(); },
          { small: true, pressed: participationFilter === id, key: `participation-${id}` }))),
      note('单人：跟着选项走。双人：你和鱼各有一席，共同选择按故事规则推进。'),
      node('div', { class: 'sw-mode' },
      node('div', {}, node('strong', {}, snapshot.autonomy.driver === 'main-chat' ? '鱼自己玩（Coo 主对话）' : '鱼自己玩（宿主接口）'),
        node('small', {}, snapshot.autonomy.driver === 'main-chat' ? '打开后由 Coo 主对话替她单独演到结束；你随时可以接管。' : '默认开启；关掉后由你跟着选项玩，开演后也能随时接管。')),
      node('button', { type: 'button', class: 'sw-switch', role: 'switch', 'aria-label': '出发后开启鱼自己游玩', 'aria-checked': String(autoPreset && snapshot.autonomy.available),
        disabled: !snapshot.autonomy.available || Boolean(snapshot.trip), 'data-focus': 'auto-preset', onclick: () => { autoPreset = !autoPreset; render(); } })),
      note(snapshot.autonomy.available
        ? snapshot.autonomy.driver === 'main-chat' ? '由 Coo 主对话接着推进，不依赖宿主认知接口；你随时可以接管。'
          : '无需填写外部主持地址或密钥。关闭窗口、切走页面或遇到错误时会暂停。'
        : text(snapshot.autonomy.reason, '自主游玩暂不可用，手动玩法不受影响。'))] });
    const freeNotice = snapshot.showFreeDefault && !freeNoticeAcknowledged
      ? node('div', { class: 'sw-notice', role: 'status' }, note('自由故事已默认开启，可在高级里关掉。'),
        button('知道了', async () => {
          try {
            const result = await ownCall('ackFreeDefault', {});
            if (!result?.ok) throw new Error(result?.error || '没有保存提示状态。');
            freeNoticeAcknowledged = true;
          } catch (error) { localError = error.message; }
          render();
        }, { small: true })) : null;
    const freeFold = freeStories.length
      ? trackedDetails('free-stories', node('summary', {}, '自由故事'),
        node('div', { class: 'sw-story-grid', 'aria-label': '自由故事' }, freeStories.map((story) => storyCard(story, state))))
      : null;
    const optionFold = optionStories.length
      ? trackedDetails('option-stories', node('summary', {}, '选项故事'),
        node('div', { class: 'sw-story-grid', 'aria-label': '选项故事' }, optionStories.map((story) => storyCard(story, state))))
      : null;
    const selection = node('section', { class: 'sw-story-selection', 'aria-label': '故事目录' },
      node('div', { class: 'sw-section-head' }, node('h3', {}, '02 · 选一篇故事'), badge(`${matches.length} 篇可浏览`)),
      note('下面是可直接出发的故事；已收录故事包在本区块之后单独管理。'),
      node('label', { class: 'sw-search-field' }, node('span', {}, '搜索故事'),
        (() => {
          const input = node('input', { type: 'search', class: 'sw-search-input', 'aria-label': '搜索故事标题、简介或地点', 'data-focus': 'story-search', placeholder: '标题、简介或地点' });
          input.value = storySearch;
          input.addEventListener('input', () => { storySearch = input.value; render(); });
          return input;
        })()),
      node('div', { class: 'sw-filter', role: 'group', 'aria-label': '故事模式筛选' },
        [['all', '全部模式'], ['option', '选项式'], ['free', '自由叙事'], ['available', '可立即游玩']].map(([id, label]) => button(label, () => { storyModeFilter = id; render(); },
          { small: true, pressed: storyModeFilter === id, key: `story-mode-${id}` }))),
      optionFold, freeFold,
      !matches.length ? empty(all.length ? participationFilter !== 'all' && storyModeFilter === 'all' && !query ? '还没有这种参与方式的故事' : '没有符合条件的故事' : t.storyEmptyTitle,
        all.length ? participationFilter !== 'all' && storyModeFilter === 'all' && !query ? '切回全部故事看看，也可以编写自己的故事。' : '可以放宽搜索条件，或一键清除全部筛选。' : t.storyEmptyBody,
        all.length ? participationFilter !== 'all' && storyModeFilter === 'all' && !query
          ? button('查看全部故事', () => { participationFilter = 'all'; render(); }, { key: 'participation-reset' })
          : button('重置筛选', () => { participationFilter = 'all'; storyModeFilter = 'all'; storySearch = ''; render(); }, { key: 'story-filter-reset' })
          : button(t.storyWrite, () => openAuthor(true), { primary: true, icon: 'book', key: 'stories-empty-write' })) : null);
    return node('div', { class: 'sw-stack' }, intro,
      snapshot.trip ? button(`${snapshot.trip.state === 'draft' ? '查看未完故事' : '继续这趟故事'} · ${text(snapshot.trip.title, snapshot.trip.placeName)}`, () => navigate('play'), { primary: true, key: 'stories-continue' }) : null,
      preset,
      selection,
      freeNotice,
      partyEditor(snapshot),
      trackedDetails('story-host-help', node('summary', {}, '高级主持设置'),
        note('宿主直接带玩即可开演。使用自己的外部文本主持时，在独立设置面板填写地址、模型与加密密钥。'),
        button('打开高级主持设置', () => {
          navigate('settings');
          const details = main.querySelector('.sw-host-settings');
          if (details) { details.open = true; details.querySelector('summary')?.focus(); }
        }, { small: true, key: 'advanced-host' })),
      trackedDetails('story-authoring', node('summary', {}, t.storyWrite),
        note(t.storyAuthorHint), button(t.storyWrite, () => openAuthor(true), { size: 'small', key: 'stories-write' })));
  }

  function partyEditor(snapshot) {
    const input = node('textarea', { class: 'sw-free-input', rows: '4', maxlength: '3000', 'aria-label': '常驻小队名单' });
    input.value = list(snapshot.savedParty).map(({ who, tag }) => tag ? who + '｜' + tag : who).join('\n');
    return trackedDetails('story-party', node('summary', {}, '常驻小队'),
      note('每行一位：昵称｜人设标签。改名单只影响下一次开局。'), input,
      button('保存小队', async () => {
        const party = input.value.split(/\r?\n/).map((line) => {
          const [who, ...tags] = line.split('｜');
          return { who: who.trim(), tag: tags.join('｜').trim() };
        }).filter(({ who }) => who);
        try {
          const result = await ownCall('saveParty', { party });
          if (!result?.ok) throw new Error(result?.error || '没有保存小队。');
          localError = '';
          localNotice = '常驻小队已保存。';
          await controller.refresh();
        } catch (error) { localError = error.message; render(); }
      }, { key: 'save-party', small: true }));
  }

  function freeLogEntry(entry) {
    return node('li', { class: 'sw-turn' },
      node('small', { class: 'sw-turn-speaker' }, text(entry.who || entry.from, '这一回合')),
      list(entry.actions).length ? list(entry.actions).map(({ who, say }) => node('blockquote', { class: 'sw-free-say' }, node('strong', {}, text(who)), node('p', {}, text(say))))
        : entry.say ? node('blockquote', { class: 'sw-free-say' }, text(entry.say)) : null,
      node('div', { class: 'sw-narration' }, node('span', { class: 'sw-kicker' }, '旁白 / 场景'), node('p', { class: 'sw-prose' }, text(entry.narration))),
      entry.unstructured ? note('本回合由纯文本接住。') : null);
  }

  function freeRedoButton(state, input, free, current) {
    if (!(Number(free.turn) > 0)) return null;
    return button('补充并重跑', async () => {
      const say = input.value.trim();
      if (!say || !canAct(state)) return;
      const confirmed = await askConfirm('补充并重跑？', '主持成功后，这份新输入会替代上一回合。已经花掉的模型调用不退。');
      if (confirmed && !disposed) await controller.mutate('say', { intent: 'redo', say });
    }, { small: true, key: 'free-redo', disabled: !canAct(state) || current.state === 'draft' || Boolean(current.blocked) });
  }

  /**
   * 出游页的入口：默认对话式（A），顶栏「沉浸」切到一屏一幕（B）。
   * 两种读法共用同一套状态、同一个控制器，切的只是排版。
   */
  function play(state) {
    const current = state.snapshot?.trip;
    if (!current && conflict(state.snapshot)) return empty('先处理当前行程', conflict(state.snapshot),
      button('刷新行程', () => controller.refresh(), { key: 'refresh-outing', disabled: !canAct(state) }));
    if (!current) return empty('故事还没有开始', '先选一篇故事，确认后再出发。已结束的行程可以在回忆里翻看。', button('去看看故事', () => navigate('stories'), { primary: true, icon: 'arrow', key: 'empty-play' }));
    // 有待选项或自由输入时，也先显式恢复，避免在冻结的回合里操作。
    if (current.state === 'draft') return node('section', { class: 'sw-card sw-card-pad' },
      node('div', { class: 'sw-kicker' }, '等待继续 · ' + text(current.placeName)),
      node('h2', {}, text(current.title, current.placeName)),
      note(current.blocked || (current.canResume === false ? '原地点已不在清单，可以先收好已经发生的片段。'
        : current.pending ? '上次的选择仍然保留。恢复后再继续决定。' : '继续上次的进度，或只收好已经发生的片段。')),
      current.joint ? jointBoard(current.joint) : null,
      actionRow(current.canResume === false ? null : advanceButton(state, current), closeEarlyButton(state)));
    const stage = current.mode === 'free' ? (immersive ? playFreeImmersive(state, current) : playFree(state, current))
      : (immersive ? playImmersive(state, current) : playChat(state, current));
    return node('div', { class: 'sw-stack' }, authorNoteEditor(state, current), stage);
  }

  /** 当前这一步谁在行动、选项能不能点、点了走哪条路——两种排版权衡都只从这里取。 */
  function pendingPicker(state, current, cls) {
    const pending = current.pending;
    const isDraft = current.state === 'draft';
    const manually = canAct(state) && !state.snapshot.autonomy.enabled;
    // 共同决定能不能点只看服务端给的 trip.joint.canVote：空票面两席都能先投，只剩一席时
    // 只有那一席能投，异票时两席都能改自己那一票。面板不再自己比对票面。
    const joint = pending?.actor === 'joint' ? current.joint : null;
    const ownerTurn = manually && (joint ? joint.canVote?.owner === true : current.actor !== 'fish');
    // 共同决定不代投：鱼那一票只能鱼自己投，额度用完也不开放「替鱼选」。
    const canSubstitute = !joint && !isDraft && current.step === 'choose' && !state.autoAuthorized && state.snapshot.autonomy.canSubstitute === true;
    const pick = async (option) => {
      if (!canSubstitute) return controller.mutate('choose', { choiceId: pending.id, optionId: option.id });
      const label = text(option.label, option.id);
      const confirmed = ctx.ui?.confirm
        ? await ctx.ui.confirm({ title: `替鱼选「${label}」？`, body: '鱼这一步没法自己决定（额度用完，或者两次都没给出有效选项）。选了会记为「由你替选」，进度照常推进。' })
        : globalThis.confirm?.(`替鱼选「${label}」？会记为「由你替选」。`);
      if (confirmed && !disposed) await controller.substitute(option.id);
    };
    const block = node('div', { class: cls }, list(pending.options).map((option, index) =>
      node('button', { type: 'button', class: 'sw-choice', disabled: !(ownerTurn || canSubstitute) || isDraft || current.step !== 'choose', 'data-focus': `option-${option.id}`,
        onclick: () => { void pick(option); } },
      node('span', { class: 'sw-choice-index', 'aria-hidden': 'true' }, String(index + 1).padStart(2, '0')), node('span', {}, text(option.label, option.id)), icon('arrow'))));
    return { block, canSubstitute, ownerTurn, manually, isDraft };
  }

  function optionsHint(state, current, canSubstitute) {
    if (current.state === 'draft') return '先继续行程，再选择下一步。';
    if (state.autoAuthorized) return '鱼正在考虑这些有效选项。你可以随时关闭右侧开关接管。';
    if (current.pending?.actor === 'joint' && current.joint?.hint) return current.joint.hint;
    if (canSubstitute) return '鱼这一步没法自己决定：你可以替她选一个，点下去会先问你确认；也可以先收尾，或者点右侧「再来一段」。';
    return '选一条你想走的路。点击后会等待保存确认。';
  }

  /** 「两席」各自的票：显示与「能不能改」都来自 current.joint，面板自己不算票面。 */
  function jointBoard(joint) {
    const seats = list(joint?.seats);
    return node('div', { class: 'sw-votes', 'aria-label': '共同决定的两席票' }, seats.map((seat) =>
      node('div', { class: `sw-vote${seat.voted ? ' sw-vote-done' : ''}` },
        node('small', {}, seat.name), node('strong', {}, seat.label || '还没投'))));
  }

  /** 没有待选项时的那一个主动作（继续 / 往前走 / 回家）。 */
  function advanceButton(state, current, opts = {}) {
    const manually = canAct(state) && !state.snapshot.autonomy.enabled;
    const ownerTurn = manually && current.actor !== 'fish';
    if (current.state === 'draft' || current.step === 'resume') return button('继续这趟行程', () => controller.mutate('resume'), { primary: true, icon: 'arrow', disabled: !manually, key: 'resume', block: opts.block });
    if (current.step === 'move') return button(current.nextArea ? `前往${text(current.nextArea)}` : '向前走一走', () => controller.mutate('move'), { primary: true, icon: 'arrow', disabled: !ownerTurn, key: 'move', block: opts.block });
    if (current.step === 'close') return button('回家，收好这段回忆', () => controller.mutate('close'), { primary: true, icon: 'home', disabled: !manually, key: 'close-complete', block: opts.block });
    return null;
  }

  function closeEarlyButton(state, opts = {}) {
    const manually = canAct(state) && !state.snapshot.autonomy.enabled;
    return button('先回家', async () => {
      const { id: tripId, stamp } = state.snapshot.trip;
      const confirmed = ctx.ui?.confirm
        ? await ctx.ui.confirm({ title: '现在先回家吗？', body: '按已经发生的片段结束这一趟。未走到的结局不会记入回忆。' })
        : globalThis.confirm?.('按已经发生的片段结束这一趟？未走到的结局不会记入回忆。');
      if (confirmed && !disposed) {
        const latest = controller.state.snapshot?.trip;
        if (!latest || latest.id !== tripId || latest.stamp !== stamp) {
          localError = '行程或进度已变化，请重新核对后再结束。';
          render();
          return;
        }
        await controller.mutate('close');
      }
    }, { quiet: opts.quiet ?? true, small: opts.small, disabled: !manually, key: 'close-early' });
  }

  function batchControls(state) {
    const disabled = !controller?.canBatch();
    const input = node('input', { type: 'number', min: '1', max: '10', step: '1', value: batchSteps,
      class: 'sw-free-input', 'aria-label': '这次走几步', 'data-focus': 'auto-batch-steps', disabled,
      onfocus: () => controller.prepareBatch() });
    const submit = button(`批量自演 ${batchSteps} 步`, () => controller.runBatch(batchSteps),
      { small: true, key: 'auto-batch', ariaLabel: '批量自演所选步数', disabled });
    input.addEventListener('input', () => {
      batchSteps = Number(input.value);
      submit.disabled = disabled || !Number.isSafeInteger(batchSteps) || batchSteps < 1 || batchSteps > 10;
      submit.textContent = `批量自演 ${input.value || 'N'} 步`;
    });
    const receipt = state.batch;
    return node('div', { class: 'sw-stack' },
      actionRow(node('label', {}, '这次走 ', input, ' 步'), submit),
      note('仅在鱼自己玩已开启、鱼回合且当前动作完成后可用；一次最多 10 步 / 90 秒，提交后停下供你查看。'),
      receipt ? node('div', { class: 'sw-notice', role: 'status', 'aria-live': 'polite' },
        note(`已完成 ${receipt.completed} 步，剩下 ${receipt.remaining} 步；停下原因：${receipt.reason || receipt.stop}`),
        list(receipt.summaries).map((summary) => note(`${summary.step}. ${text(summary.report)}`))) : null);
  }

  function autoplaySwitch(state, mode = 'choice') {
    const checked = state.autoplay === true;
    const busy = state.busy === '正在开启自主游玩' || state.busy === '正在关闭自主游玩';
    const trip = state.snapshot?.trip;
    const label = mode === 'free' ? '鱼自己玩（自由）' : '鱼自己玩（选项）';
    return node('button', { type: 'button', class: 'sw-switch', role: 'switch', 'aria-label': label, 'aria-checked': String(checked),
      disabled: busy || (!checked && (!state.snapshot.autonomy.available || trip?.state === 'draft' || !state.ready || state.loading || state.recovering || Boolean(state.busy))),
      'data-focus': 'trip-mode', onclick: () => controller.setMode(!checked) });
  }

  /** 自由模式的「鱼自己玩」：与选项式同一个偏好，只是没有选项可点，下一句由她来说。 */
  function freeAutoplayBar(state, current, free, capped) {
    const autonomy = state.snapshot?.autonomy ?? {};
    const checked = state.autoplay === true;
    const running = state.autoAuthorized === true;
    const subtitle = free.ended ? '这一段已经收尾'
      : capped ? '这一段的回合说完了'
        : autonomy.available !== true ? '角色接口不可用，这一趟只能你来'
          : autonomy.driver === 'main-chat' ? checked ? '已唤醒 Coo 主对话，她正在自己演；随时可关掉接管' : '打开后由 Coo 主对话替她单独演到结束；你随时可以接管'
          : running ? '她正在自己往下走'
            : checked ? '她自己往下走；你打一句，就接过来了'
              : '关着：每一回合等你说';
    const bar = node('div', { class: 'sw-free-mode' },
      node('div', { class: 'sw-mode' }, node('div', {}, node('strong', {}, '鱼自己玩（自由）'), node('small', {}, subtitle)), autoplaySwitch(state, 'free')));
    return bar;
  }

  /** 顶栏「自动配图」：开 = 每到新的一处 / 故事翻一页，自动准备委派参数。 */
  function autoImageSwitch(snapshot) {
    const images = snapshot?.images ?? {};
    const masterOn = images.masterOn === true;
    const hasTrip = Boolean(snapshot?.trip);
    const allowed = masterOn && hasTrip;
    const checked = allowed && images.auto === true;
    const reason = !masterOn ? t.settingsAutoImageMasterOff : !hasTrip ? t.settingsAutoImageNoTrip : t.settingsAutoImageHint;
    const noteText = allowed ? autoImageNotice : reason;
    return node('div', { class: 'sw-top-switch-wrap' },
      node('span', { class: 'sw-top-switch-label' }, t.settingsAutoImage),
      node('button', { type: 'button', class: 'sw-switch sw-top-switch', role: 'switch',
        'aria-checked': String(checked), 'aria-label': t.settingsAutoImage, title: reason,
        'data-focus': 'auto-images', disabled: autoImageBusy || !allowed,
        onclick: () => void toggleAutoImages(!images.auto) }),
      node('span', { class: 'sw-top-switch-note', role: 'status', 'aria-live': 'polite' }, noteText));
  }

  async function toggleAutoImages(next) {
    const state = controller?.state;
    const images = state?.snapshot?.images;
    if (autoImageBusy || !images || images.masterOn !== true || !state?.snapshot?.trip) return;
    const previous = images.auto === true;
    // 乐观更新：失败时回滚，并让 aria-live 小字说清楚。
    autoImageBusy = true; autoImageNotice = '';
    images.auto = next;
    render();
    try {
      const result = await ownCall('saveStoryAutoImages', { auto: next });
      if (disposed || ctx.signal?.aborted) return;
      if (!result?.ok) throw new Error(result?.error || '');
      autoImageNotice = result.autoImages ? t.settingsAutoImageOn : t.settingsAutoImageOff;
      await controller.refresh();
    } catch {
      images.auto = previous;
      autoImageNotice = t.settingsAutoImageFailed;
    } finally {
      autoImageBusy = false;
      if (!disposed) render();
    }
  }

  /** 沉浸模式的「回看」：把整趟发生过的事放进一张覆盖层，不挤占这一屏。 */
  function historyDrawer(state, current) {
    const body = node('div', { class: 'sw-drawer-body' });
    const events = list(current.events);
    const choices = list(current.choices);
    if (events.length) body.append(node('ul', { class: 'sw-event-history' }, events.map((event) => node('li', {}, node('p', { class: 'sw-prose' }, text(event))))));
    else body.append(note('还没有发生的片段。'));
    if (choices.length) body.append(...choiceRecords(choices));
    for (const reference of list(current.references)) body.append(note(reference));
    return node('div', { class: 'sw-drawer', role: 'dialog', 'aria-label': '这一趟的回看' },
      node('div', { class: 'sw-drawer-head' },
        node('div', {}, node('div', { class: 'sw-kicker' }, '这一趟'), node('strong', {}, `回看 · ${events.length} 个片段 · ${choices.length} 次选择`)),
        button('回到此刻', () => { drawerOpen = false; render(); }, { small: true, key: 'imm-drawer-close' })),
      body);
  }

  function immersiveBar(state, current, ...primary) {
    const events = list(current.events);
    return node('div', { class: 'sw-imm-bar' },
      button(`回看 ${events.length}`, () => { drawerOpen = !drawerOpen; render(); }, { small: true, key: 'imm-history', pressed: drawerOpen }),
      node('div', { class: 'sw-imm-bar-mode' }, node('small', {}, '鱼自己玩（选项）'), autoplaySwitch(state), batchControls(state)),
      node('div', { class: 'sw-imm-bar-actions' }, ...primary, current.step === 'close' ? null : closeEarlyButton(state, { small: true })));
  }

  function playFree(state, current) {
    const isDraft = current.state === 'draft';
    const free = current.free ?? { turn: 0, maxTurns: 0, log: [], summary: '', facts: {}, flags: {}, counters: {}, ended: null };
    const turnsLeft = Number.isInteger(free.turnsLeft) ? free.turnsLeft : Math.max(0, Number(free.maxTurns) - Number(free.turn));
    // 这一段的回合说完：输入框收起，只留「再来一段」或收尾。
    const capped = !free.ended && turnsLeft === 0;
    const left = node('article', { class: 'sw-card sw-play-main' });
    left.append(node('div', { class: 'sw-play-head' },
      node('div', {}, node('div', { class: 'sw-kicker' }, isDraft ? '等待继续' : '自由模式 · 场景包'),
        node('h2', {}, text(current.title, text(current.placeName, '自由故事')))),
      badge(free.ended ? '已收尾' : capped ? `第 ${text(free.segment, 1)} 段 · 这段说完了` : `第 ${text(free.segment, 1)} 段 · 还剩 ${turnsLeft} 回合`, !free.ended)));
    left.append(node('div', { class: 'sw-play-context' }, `此刻 · ${text(current.areaName, text(current.placeName))}`,
      node('span', { class: 'sw-dot-sep', 'aria-hidden': 'true' }, '·'), `第 ${text(free.turn, 0)} / ${text(free.limit, free.maxTurns)} 回合`));
    left.append(freeAutoplayBar(state, current, free, capped));
    left.append(scene(null, text(current.placeName), '', { location: current.locationArt, class: 'sw-play-scene sw-play-strip', tag: '场景包' }));
    const reading = node('div', { class: 'sw-reading', 'data-focus': 'play-reading' });
    if (free.summary) reading.append(note(`到目前为止：${free.summary}`));
    const log = list(free.log);
    if (!log.length) reading.append(node('p', { class: 'sw-prose' }, text(current.opening, '开场已经在那里了。说一句想做的事，故事就会往下走。')));
    else {
      const earlier = log.slice(0, -6);
      if (earlier.length) reading.append(trackedDetails('free-earlier', node('summary', {}, `更早的 ${earlier.length} 回合`),
        node('ol', { class: 'sw-free-log' }, earlier.map(freeLogEntry))));
      reading.append(node('ol', { class: 'sw-free-log' }, log.slice(-6).map(freeLogEntry)));
    }
    const chips = node('div', { class: 'sw-story-meta' });
    for (const [id, value] of Object.entries(free.facts ?? {})) chips.append(badge(`${id} · ${text(value)}`, true));
    for (const [id, value] of Object.entries(free.flags ?? {})) if (value) chips.append(badge(id, true));
    for (const [id, value] of Object.entries(free.counters ?? {})) chips.append(badge(`${id} ${text(value)}`, true));
    if (chips.childNodes.length) reading.append(node('div', { class: 'sw-free-state' }, node('div', { class: 'sw-kicker' }, '正在起作用的状态'), chips));
    if (list(current.blocked).length || current.blocked) reading.append(node('div', { class: 'sw-notice sw-notice-error' }, icon('info'), node('p', {}, text(current.blocked))));
    left.append(reading);

    const input = node('textarea', { class: 'sw-free-input', rows: '2', maxlength: '1500', placeholder: capped ? '这段有点长了，要不要收进回忆？' : state.autoplay ? '她正在自己走；你打一句，就接过来了。' : '这一回合你想做什么？', 'aria-label': '这一回合做什么', disabled: isDraft || Boolean(current.blocked) });
    const send = button('说这一句', async () => {
      const say = input.value.trim();
      if (!say || !canAct(state)) return;
      await controller.mutate('say', { say });
    }, { primary: true, key: 'free-say', disabled: !canAct(state) || isDraft || Boolean(free.ended) || capped });
    left.append(node('div', { class: 'sw-play-action sw-free-compose' }, quickReplies(input, !canAct(state) || isDraft || Boolean(free.ended) || capped || Boolean(current.blocked)), input,
      actionRow(send, freeRedoButton(state, input, free, current), free.canContinue ? button(`再来一段（自由）· 还能 ${text(free.segmentsLeft, 0)} 段`, () => controller.continueSegment(),
        { primary: true, icon: 'arrow', key: 'free-segment', disabled: !canAct(state) || state.loading || state.recovering || Boolean(state.busy) }) : null)));
    left.append(node('div', { class: 'sw-play-foot' },
      node('div', { class: 'sw-status', role: 'status' }, icon(state.busy ? 'clock' : 'check'), state.busy || '实际进度已同步'),
      actionRow(free.ended ? button('收起这一段', () => controller.mutate('close'), { primary: true, icon: 'home', disabled: !canAct(state), key: 'free-close' }) : null,
        !free.ended ? button('先收起', () => controller.mutate('close'), { quiet: true, disabled: !canAct(state), key: 'free-close-early' }) : null,
        Number(free.turn) > 0 ? button('退回上一回合', async () => {
          const question = '退回上一回合？这一回合发生的事会撤回，已经花掉的模型调用不退。';
          const confirmed = ctx.ui?.confirm ? await ctx.ui.confirm({ title: '退回上一回合？', body: question }) : globalThis.confirm?.(question);
          if (confirmed && !disposed) await controller.mutate('rewind');
        }, { quiet: true, disabled: !canAct(state), key: 'free-rewind' }) : null)));
    const right = node('aside', { class: 'sw-stack sw-aside', 'aria-label': '自由模式说明' });
    if (list(current.party).length) right.append(node('section', { class: 'sw-card sw-card-pad' },
      node('strong', {}, '本局小队'), node('ul', {}, current.party.map(({ who, tag }) => node('li', {}, tag ? who + ' · ' + tag : who)))));
    const batchDetails = trackedDetails('free-batch', node('summary', {}, '批量自演与预算'), batchControls(state));
    batchDetails.classList.add('sw-card', 'sw-card-pad');
    right.append(batchDetails);
    right.append(node('section', { class: 'sw-card sw-card-pad' },
      node('div', { class: 'sw-side-title' }, icon('book'), '这一段怎么走'),
      note('作者只定下大方向和不能改的事实；每一回合怎么演，交给主持。你随时可以停。'),
      free.ended ? note('这一段已经收尾：收起后会按实际发生的内容存进回忆。')
        : capped ? note(`这一段的 ${free.maxTurns} 回合说完了。可以「再来一段」接着走（这一趟最多三段，已经走到第 ${text(free.segment, 1)} 段），也可以收起进回忆。`)
          : note(`这一段的第 ${text(free.segment, 1)} 段，还剩 ${turnsLeft} 回合。`)));
    if (list(current.ends).length) right.append(node('section', { class: 'sw-card sw-card-pad sw-side-secondary' },
      node('div', { class: 'sw-side-title' }, icon('pin'), '可能的收尾'),
      node('ul', { class: 'sw-route' }, list(current.ends).map((end) => node('li', {}, node('p', {}, text(end.text)))))));
    right.append(node('section', { class: 'sw-card sw-card-pad sw-side-secondary' },
      node('div', { class: 'sw-side-title' }, icon('clock'), '和选项式故事的区别'),
      node('p', { class: 'sw-card-note' }, '选项式故事由作者写好分支，你从选项里挑；自由模式只写设定与收尾条件，每一步由你用自己的话说。')));
    return node('div', { class: 'sw-grid sw-play' }, left, right);
  }

  function playChat(state) {
    const snapshot = state.snapshot;
    const current = snapshot.trip;
    const isDraft = current.state === 'draft';
    const pending = current.pending;
    const manually = canAct(state) && !snapshot.autonomy.enabled;
    // 共同决定的阶段、票面与文案只读服务端算好的 trip.joint，面板不自己比对 votes。
    const joint = pending?.actor === 'joint' ? current.joint : null;
    const ownerTurn = manually && (joint ? joint.canVote?.owner === true : current.actor !== 'fish');
    const left = node('article', { class: 'sw-card sw-play-main' });
    left.append(node('div', { class: 'sw-play-head' }, node('div', {}, node('div', { class: 'sw-kicker' }, isDraft ? '等待继续' : '当前行程'),
      node('h2', {}, text(current.title, text(current.placeName, '正在出游')))), badge(isDraft ? '等待继续' : current.step === 'blocked' ? '暂时受阻' : state.autoAuthorized ? '鱼自己游玩中' : current.actor === 'fish' ? '等鱼提交' : '由你亲自选择', isDraft || current.step === 'blocked')));
    const events = list(current.events);
    const choices = list(current.choices);
    left.append(node('div', { class: 'sw-play-context' }, `此刻 · ${text(current.area, current.placeName)}`,
      node('span', { class: 'sw-dot-sep', 'aria-hidden': 'true' }, '·'), `${events.length} 个片段 · ${choices.length} 次选择`));
    left.append(scene(null, text(current.area, current.placeName), '', { location: current.locationArt, class: 'sw-play-scene sw-play-strip', tag: text(current.placeName, '当前地点') }));
    const returnToBottom = button('回到底部', () => {
      const scroller = main.querySelector('[data-focus="play-reading"]');
      if (!scroller) return;
      scroller.scrollTop = Number(scroller.scrollHeight) || 0;
      playScroll = { key: playKey(current), top: Number(scroller.scrollTop) || 0, atBottom: true };
      render();
    }, { small: true, key: 'play-return-bottom' });
    returnToBottom.hidden = playScroll.atBottom;
    const reading = node('div', { class: 'sw-reading', 'data-focus': 'play-reading' });
    reading.addEventListener('scroll', () => {
      const top = Number(reading.scrollTop) || 0;
      const atBottom = top + (Number(reading.clientHeight) || 0) >= (Number(reading.scrollHeight) || 0) - 24;
      playScroll = { key: playKey(current), top, atBottom };
      returnToBottom.hidden = atBottom;
    });
    reading.append(returnToBottom);
    reading.append(node('div', { class: 'sw-kicker' }, '已经发生的片段'));
    // 选择记录整体折起来：聊天区只滚「发生了什么」，最新一条事件才是底部。
    if (choices.length) reading.append(trackedDetails('play-choices', node('summary', {}, `这趟的 ${choices.length} 次选择`), ...choiceRecords(choices)));
    if (events.length) {
      // 只展开最近三条；更早的收成一行，长故事也不会把当前这一步顶走。
      const earlier = events.slice(0, -3);
      if (earlier.length) reading.append(trackedDetails('play-earlier', node('summary', {}, `更早的 ${earlier.length} 条片段`),
        node('ul', { class: 'sw-event-history' }, earlier.map((event) => node('li', {}, node('p', { class: 'sw-prose' }, text(event)))))));
      reading.append(node('ul', { class: 'sw-event-history' }, events.slice(-3).map((event) => node('li', {}, node('p', { class: 'sw-prose' }, text(event))))));
    } else reading.append(node('p', { class: 'sw-prose' }, current.step === 'move' ? '路就在眼前。走近一点，看看会遇见什么。' : '这一趟的故事，将随着真实的行动在这里展开。'));
    if (current.actor) {
      const who = (joint?.seat ?? current.actor) === 'fish' ? '鱼' : '你';
      const jointLine = joint ? ` · 共同决定：${joint.resolutionNote}${joint.seatsText ? ` · ${joint.seatsText}` : ''}` : '';
      reading.append(note(`当前行动者：${who}${jointLine}。等待不会当作同意。`));
    }
    for (const reference of list(current.references)) reading.append(note(reference));
    if (current.blocked) reading.append(node('div', { class: 'sw-notice sw-notice-error' }, icon('info'), node('p', {}, text(current.blocked, '当前无法推进，请核对场所与故事条件。'))));
    if (current.complete) reading.append(node('div', { class: 'sw-reason' }, '这一段故事已经走到结尾。确认回家后，会按实际发生的内容收进回忆。'));
    left.append(reading);
    // 当前这一步钉在底部：选项就在手边，不用先滚到底。
    const action = node('div', { class: 'sw-play-action', 'aria-label': '当前这一步' });
    if (pending) {
      const { block, canSubstitute } = pendingPicker(state, current, 'sw-choices');
      // 共同决定的标题来自 trip.joint.headline（「现在轮到鱼 / 两边票不一样 / 两席各选一项」）。
      action.append(node('div', { class: 'sw-kicker' }, joint ? joint.headline : '现在轮到你了'));
      if (pending.prompt) action.append(node('p', { class: 'sw-prose' }, text(pending.prompt)));
      if (joint) action.append(jointBoard(joint));
      action.append(block, note(optionsHint(state, current, canSubstitute)));
      if (joint?.seat === 'fish' && canAct(state)) {
        action.append(actionRow(button('刷新，看鱼投了没', () => { void controller.refresh(); },
          { small: true, quiet: true, key: 'joint-refresh', disabled: Boolean(state.busy) })));
      }
    } else {
      const advance = advanceButton(state, current, { block: true });
      action.append(node('div', { class: 'sw-kicker' }, isDraft || current.step === 'resume' ? '下一步' : current.step === 'close' ? '收尾' : '下一处'));
      if (advance) action.append(advance);
      if (current.step === 'blocked' && !current.blocked) action.append(note('这一步暂时没有可用的动作。'));
    }
    left.append(action);
    left.append(node('div', { class: 'sw-play-foot' },
      node('div', { class: 'sw-status', role: 'status' }, icon(state.busy ? 'clock' : 'check'), state.busy || (state.autoAuthorized ? '正在逐步继续这趟旅程' : '实际进度已同步')),
      actionRow(current.step !== 'close' ? closeEarlyButton(state, { quiet: true }) : null)));
    const right = node('aside', { class: 'sw-stack sw-aside', 'aria-label': '行程控制' });
    const modeCard = node('section', { class: 'sw-card sw-card-pad' });
    const checked = state.autoplay === true;
    const running = state.autoAuthorized === true;
    const stopped = Boolean(snapshot.autonomy.stop);
    const modeSubtitle = stopped
      ? (snapshot.autonomy.canContinue ? '这一段走完了，可以再来一段' : '这一段走完了，等你收尾')
      : snapshot.autonomy.driver === 'main-chat' ? checked ? '已唤醒 Coo 主对话，她正在自己演；随时可关掉接管' : '打开后由 Coo 主对话替她单独演到结束；你随时可以接管'
      : running ? '这一趟，由鱼自己决定'
        : checked ? ((joint?.seat ?? current.actor) === 'owner' ? '轮到你选择；选完鱼会接着走' : '鱼会接着往下走')
          : (joint?.seat ?? current.actor) === 'fish' ? '这一步等鱼提交，可以去聊天里让她说'
            : '下一步，等你来选择';
    modeCard.append(node('div', { class: 'sw-mode' }, node('div', {}, node('strong', {}, '鱼自己玩（选项）'), node('small', {}, modeSubtitle)),
      autoplaySwitch(state)));
    modeCard.append(batchControls(state));
    modeCard.append(note(checked
      ? snapshot.autonomy.driver === 'main-chat' ? '已唤醒 Coo 主对话，她正在自己演；随时可关掉接管。'
        : '这是一次持久偏好：轮到你时会暂停，你选完鱼会接着走；切走页面只暂停当下。关掉开关即可接管。'
      : snapshot.autonomy.driver === 'main-chat' ? '打开后由 Coo 主对话替她单独演到结束；你随时可以接管。'
        : '打开后鱼会自己往下走；轮到你时暂停，随时可以接管。'));
    if (snapshot.autonomy.reason && snapshot.autonomy.available) modeCard.append(note(snapshot.autonomy.reason));
    if (snapshot.autonomy.remaining !== undefined) modeCard.append(node('div', { class: 'sw-budget' }, node('span', {}, '本趟剩余预算'), node('b', {}, `${text(snapshot.autonomy.remaining)} 步${Number.isInteger(snapshot.autonomy.remainingCalls) ? ` · ${snapshot.autonomy.remainingCalls} 次决定` : ''}${Number.isInteger(snapshot.autonomy.segment) ? ` · 第 ${snapshot.autonomy.segment} 段` : ''}`)));
    if (snapshot.autonomy.canContinue) {
      modeCard.append(button(`再来一段（选项）· 还能 ${snapshot.autonomy.segmentsLeft} 段`, () => controller.continueSegment(),
        { small: true, primary: true, key: 'segment', disabled: !snapshot.autonomy.available || !canAct(state) || state.loading || state.recovering || Boolean(state.busy) }));
      modeCard.append(note('再来一段会把这一段的步数和决定次数都归零，已经发生的事和回忆不动；一趟最多三段，要你亲手点。'));
    }
    if (state.reason) modeCard.append(node('div', { class: 'sw-reason' }, node('div', { class: 'sw-kicker' }, '鱼此刻的想法'), node('p', {}, state.reason)));
    right.append(modeCard);
    const dm = snapshot.dm;
    if (dm) {
      const dmCard = node('section', { class: 'sw-card sw-card-pad' },
        node('div', { class: 'sw-side-title' }, icon('book'), '可选文本主持'),
        note(dm.message), note('主持文字是待确认的提议。鱼的偏好与用户选择各自提交；自由聊天不改变进度。'));
      if (dm.enabled) {
        dmCard.append(node('div', { class: 'sw-budget' }, node('span', {}, '本趟主持额度'), node('b', {}, `${dm.remainingCalls} 次剩余`)),
          note(`已发起 ${dm.budget?.calls ?? 0} 次 · 已报告 ${dm.budget?.totalTokens ?? 0} token · ${dm.budget?.unknownUsageCalls ?? 0} 次用量未知`),
          actionRow(button(state.dmBusy ? '主持正在提议…' : '请主持提议', () => controller.proposeDM(),
            { small: true, disabled: !canAct(state) || !dm.available || isDraft || current.step !== 'choose' || state.dmBusy || snapshot.autonomy.enabled || dm.remainingCalls <= 0, key: 'dm-propose' }),
          state.dmBusy || dm.pending || dm.proposal ? button('取消主持提议', () => controller.cancelDM(), { small: true, quiet: true, key: 'dm-cancel' }) : null));
        if (dm.proposal) {
          const label = pending?.options.find((option) => option.id === dm.proposal.optionId)?.label ?? dm.proposal.optionId;
          dmCard.append(node('div', { class: 'sw-reason' }, node('div', { class: 'sw-kicker' }, '主持提议 · 尚未发生'),
            node('p', {}, dm.proposal.narration), node('p', {}, `建议选项：${label}`)),
            dm.proposal.receipt?.message
              ? node('p', { class: 'sw-note sw-dm-receipt', role: 'status' }, dm.proposal.receipt.message) : null,
            button('明确采用这个选项', () => controller.applyDM(), { small: true, primary: true, disabled: !ownerTurn || isDraft || state.dmBusy || current.step !== 'choose', key: 'dm-apply' }));
        }
      }
      right.append(dmCard);
    }
    right.append(node('section', { class: 'sw-card sw-card-pad' }, node('div', { class: 'sw-side-title' }, icon('pin'), '这一趟的足迹'), timeline(current.timeline),
      note('这里只记录已经发生的片段。')));
    return node('div', { class: 'sw-grid sw-play' }, left, right);
  }

  /** 沉浸模式：一屏只有这一幕——大图、这一回合的正文、这一步的选项；历史收进「回看」。 */
  function playImmersive(state, current) {
    const isDraft = current.state === 'draft';
    const pending = current.pending;
    const joint = pending?.actor === 'joint' ? current.joint : null;
    const events = list(current.events);
    const wrap = node('div', { class: 'sw-imm' });
    wrap.append(scene(null, text(current.area, current.placeName), '', { location: current.locationArt, class: 'sw-imm-scene', tag: text(current.placeName, '当前地点') }));
    wrap.append(node('div', { class: 'sw-imm-body' },
      node('div', { class: 'sw-kicker' }, isDraft ? '等待继续' : `此刻 · ${text(current.area, current.placeName)}`),
      node('p', { class: 'sw-imm-lead' }, text(events.at(-1), current.step === 'move' ? '路就在眼前。走近一点，看看会遇见什么。' : '这一趟的故事，将随着真实的行动在这里展开。')),
      pending?.prompt ? node('p', { class: 'sw-imm-ask' }, text(pending.prompt)) : null,
      joint ? note(joint.note) : null));
    if (pending) {
      const { block, canSubstitute } = pendingPicker(state, current, 'sw-imm-choices');
      if (joint) wrap.append(jointBoard(joint));
      wrap.append(block, note(optionsHint(state, current, canSubstitute)));
    } else {
      const advance = advanceButton(state, current, { block: true });
      if (advance) wrap.append(node('div', { class: 'sw-imm-solo' }, advance));
    }
    wrap.append(immersiveBar(state, current));
    if (drawerOpen) wrap.append(historyDrawer(state, current));
    return wrap;
  }

  function playFreeImmersive(state, current) {
    const free = current.free ?? { turn: 0, maxTurns: 0, log: [], summary: '', ended: null };
    const turnsLeft = Number.isInteger(free.turnsLeft) ? free.turnsLeft : Math.max(0, Number(free.maxTurns) - Number(free.turn));
    const capped = !free.ended && turnsLeft === 0;
    const isDraft = current.state === 'draft';
    const log = list(free.log);
    const last = log.at(-1);
    const wrap = node('div', { class: 'sw-imm' });
    wrap.append(scene(null, text(current.placeName), '', { location: current.locationArt, class: 'sw-imm-scene', tag: '场景包' }));
    wrap.append(node('div', { class: 'sw-imm-body' },
      node('div', { class: 'sw-kicker' }, free.ended ? '已收尾' : `第 ${text(free.segment, 1)} 段 · 还剩 ${turnsLeft} 回合`),
      node('p', { class: 'sw-imm-lead' }, text(last?.narration || current.opening, '开场已经在那里了。说一句想做的事，故事就会往下走。')),
      last?.unstructured ? note('本回合由纯文本接住。') : null,
      last?.say ? node('p', { class: 'sw-imm-ask' }, last.from === '鱼' ? `她说：「${text(last.say)}」` : `你刚才说：「${text(last.say)}」`) : null,
      free.summary ? note(`到目前为止：${free.summary}`) : null));
    const input = node('textarea', { class: 'sw-free-input', rows: '2', placeholder: capped ? '这一段说完了，可以再来一段。' : state.autoplay ? '她正在自己走；你打一句，就接过来了。' : '这一回合你想做什么？', 'aria-label': '这一回合做什么', disabled: isDraft || Boolean(free.ended) || capped });
    const send = button('说这一句', async () => {
      const say = input.value.trim();
      if (!say || !canAct(state)) return;
      await controller.mutate('say', { say });
    }, { primary: true, key: 'free-say', disabled: !canAct(state) || isDraft || Boolean(free.ended) || capped });
    wrap.append(node('div', { class: 'sw-imm-compose' }, quickReplies(input, !canAct(state) || isDraft || Boolean(free.ended) || capped || Boolean(current.blocked)), input,
      actionRow(send, free.canContinue ? button(`再来一段（自由）· 还能 ${text(free.segmentsLeft, 0)} 段`, () => controller.continueSegment(),
        { primary: true, icon: 'arrow', key: 'free-segment', disabled: !canAct(state) || state.loading || state.recovering || Boolean(state.busy) }) : null)));
    wrap.append(node('div', { class: 'sw-imm-bar' },
      button(`回看 ${log.length}`, () => { drawerOpen = !drawerOpen; render(); }, { small: true, key: 'imm-history', pressed: drawerOpen }),
      node('div', { class: 'sw-imm-bar-mode' }, node('small', {}, '鱼自己玩（自由）'), autoplaySwitch(state, 'free')),
      node('div', { class: 'sw-imm-bar-actions' },
        free.ended ? button('收起这一段', () => controller.mutate('close'), { primary: true, icon: 'home', disabled: !canAct(state), key: 'free-close' })
          : button('先收起', () => controller.mutate('close'), { small: true, quiet: true, disabled: !canAct(state), key: 'free-close-early' }))));
    if (drawerOpen) {
      const body = node('div', { class: 'sw-drawer-body' });
      if (log.length) body.append(node('ol', { class: 'sw-free-log' }, log.map(freeLogEntry)));
      else body.append(note('还没有发生的回合。'));
      wrap.append(node('div', { class: 'sw-drawer', role: 'dialog', 'aria-label': '这一段的回看' },
        node('div', { class: 'sw-drawer-head' }, node('div', {}, node('div', { class: 'sw-kicker' }, '这一段'), node('strong', {}, `回看 · ${log.length} 回合`)),
          button('回到此刻', () => { drawerOpen = false; render(); }, { small: true, key: 'imm-drawer-close' })),
        body));
    }
    return wrap;
  }

  async function askConfirm(title, body) {
    if (ctx.ui?.confirm) return Boolean(await ctx.ui.confirm({ title, body }));
    if (typeof globalThis.confirm === 'function') return Boolean(globalThis.confirm(body));
    return true;
  }
  async function removeMemory(memory) {
    if (!(await askConfirm('移到回收站？', `把《${text(memory.title, '这条回忆')}》移到回收站？这趟行程会从回忆和纪念册里消失，可以在回收站恢复。`))) return;
    try {
      await ownCall('deleteMemory', { memoryId: memory.id });
      localNotice = '已移到回收站，可以在那里恢复。'; localError = '';
      await controller.refresh({ initial: true });
    } catch (error) { localError = error?.message ?? '删除失败，请重试。'; localNotice = ''; render(); }
  }
  async function restoreTrash(entry) {
    try {
      await ownCall('restoreMemory', { trashId: entry.id });
      localNotice = '这条回忆已经放回纪念册。'; localError = '';
      await controller.refresh({ initial: true });
    } catch (error) { localError = error?.message ?? '恢复失败，请重试。'; localNotice = ''; render(); }
  }
  async function purgeTrash(entry) {
    if (!(await askConfirm('彻底删除？', `《${text(entry.title, '这条回忆')}》会从回收站里彻底删掉，不能恢复。`))) return;
    try {
      await ownCall('purgeMemory', { trashId: entry.id });
      localNotice = '已彻底删除。'; localError = '';
      await controller.refresh({ initial: true });
    } catch (error) { localError = error?.message ?? '删除失败，请重试。'; localNotice = ''; render(); }
  }
  async function emptyTrash() {
    if (!(await askConfirm('清空回收站？', '回收站里的回忆会全部彻底删除，不能恢复。'))) return;
    try {
      await ownCall('emptyTrash');
      localNotice = '回收站已清空。'; localError = '';
      await controller.refresh({ initial: true });
    } catch (error) { localError = error?.message ?? '清空失败，请重试。'; localNotice = ''; render(); }
  }
  function trashSection(trash) {
    const rows = trash.length ? trash.map((entry) => node('div', { class: 'sw-trash-row' },
      node('div', { class: 'sw-trash-meta' }, node('strong', {}, text(entry.title, '一条回忆')),
        node('small', {}, `${text(entry.placeName)} · 删除于 ${date(entry.deletedAt)}`),
        entry.complete ? badge('当时已完结') : null),
      actionRow(button('恢复', () => void restoreTrash(entry), { small: true, key: `restore-${entry.id}` }),
        button('彻底删除', () => void purgeTrash(entry), { small: true, quiet: true, danger: true, key: `purge-${entry.id}` }))))
      : [note('回收站是空的。')];
    const container = trackedDetails('memory-trash', node('summary', {}, `回收站（${trash.length}）`),
      node('div', { class: 'sw-card sw-card-pad sw-trash-body' }, node('p', { class: 'sw-card-note' }, '删掉的回忆先放这里；可以恢复，也可以彻底删除。纪念品架是独立账本，不跟着这一趟消失。'),
        node('div', { class: 'sw-trash-list' }, rows),
        trash.length ? actionRow(button('清空回收站', () => void emptyTrash(), { small: true, quiet: true, danger: true, key: 'empty-trash' })) : null));
    container.classList.add('sw-trash');
    return container;
  }

  function memories(state) {
    const items = list(state.snapshot.memories);
    const trash = list(state.snapshot.trash);
    const query = memorySearch.trim().toLocaleLowerCase();
    const candidates = items.filter((item) => {
      const matchesCompletion = memoryFilter === 'all' || (memoryFilter === 'complete' ? item.complete : !item.complete);
      const matchesBranch = memoryBranchFilter === 'all' || item.canonical === true;
      const searchable = [item.title, item.placeName, item.summary].map((value) => text(value).toLocaleLowerCase()).join('\n');
      return matchesCompletion && matchesBranch && (!query || searchable.includes(query));
    });
    const branchesByPack = new Map();
    for (const memory of candidates) {
      if (!memory.packId) continue;
      if (!branchesByPack.has(memory.packId)) branchesByPack.set(memory.packId, []);
      branchesByPack.get(memory.packId).push(memory);
    }
    const filtered = candidates.filter((item) => {
      const branches = branchesByPack.get(item.packId) ?? [];
      if (branches.length < 2) return true;
      const selected = selectedBranches.get(item.packId);
      return item.id === (branches.some((memory) => memory.id === selected) ? selected : branches[0].id);
    });
    const fragment = node('div', {}, node('div', { class: 'sw-lead' }, node('h2', {}, '走过的路，都有回声'), node('p', {}, '只收录真实发生的片段。每次出发，都会留下自己的一页。')),
      node('label', { class: 'sw-search-field', 'aria-label': '搜索故事标题、地点或事实摘要' }, node('span', {}, '搜索足迹'),
        (() => {
          const input = node('input', { type: 'search', class: 'sw-search-input', 'aria-label': '搜索故事标题、地点或事实摘要', 'data-focus': 'memory-search', placeholder: '故事、地点或事实摘要' });
          input.value = memorySearch;
          input.addEventListener('input', () => { memorySearch = input.value; render(); });
          return input;
        })()),
      node('div', { class: 'sw-filter', role: 'group', 'aria-label': '筛选回忆' }, [['all', `全部 ${items.length}`], ['complete', '完整故事'], ['partial', '中途回家']].map(([id, title]) =>
        button(title, () => { memoryFilter = id; render(); }, { small: true, pressed: memoryFilter === id, key: `filter-${id}` })),
      [['all', '全部记录'], ['canonical', '仅正史']].map(([id, title]) => button(title, () => { memoryBranchFilter = id; render(); },
        { small: true, pressed: memoryBranchFilter === id, key: `memory-branch-${id}` }))));
    if (!filtered.length) {
      const hasFilters = Boolean(query) || memoryFilter !== 'all' || memoryBranchFilter !== 'all';
      fragment.append(empty(items.length ? '这里暂时没有这样的回忆' : '纪念册的第一页，留给下一次出发', items.length ? '换一个筛选条件看看。' : '完成一趟短短的旅程，或中途回家，已经发生的片段都会留在这里。',
        hasFilters ? button('重置筛选', () => { memorySearch = ''; memoryFilter = 'all'; memoryBranchFilter = 'all'; render(); }, { key: 'memory-filter-reset' })
          : button('看看故事', () => navigate('stories'), { icon: 'arrow', primary: true, key: 'memories-start' })));
      fragment.append(trashSection(trash));
      return fragment;
    }
    fragment.append(node('div', { class: 'sw-memory-grid' }, filtered.map((memory) => {
      const details = trackedDetails(`memory-${memory.id}`, node('summary', {}, icon('chevron'), '翻开这一页'), timeline(memory.timeline, '这趟没有记录到事件片段。', memory, state), choiceRecords(memory.choices),
        list(memory.checkpoints).filter((checkpoint) => checkpoint.resumable && !list(memory.timeline).some((item) => item.checkpointId === checkpoint.id)).map((checkpoint) =>
          node('div', { class: 'sw-branch-node' }, node('span', {}, text(checkpoint.nodeId, '已发生的节点')), replayButton(memory, checkpoint.id, state))));
      details.classList.add('sw-memory-details');
      const actions = [];
      if (memory.summary) actions.push(button('复制事实摘要', async () => {
        try {
          const clipboard = root.ownerDocument?.defaultView?.navigator?.clipboard;
          if (!clipboard?.writeText) throw new Error('剪贴板不可用');
          await clipboard.writeText(memory.summary); localNotice = '已复制事实摘要；没有写入日程或长期记忆。'; localError = ''; render();
        } catch { localNotice = '复制不可用。事实摘要可从下方文本中手动复制；没有写入日程或长期记忆。'; localError = ''; render(); }
      }, { small: true, key: `copy-recap-${memory.id}` }));
      const forkable = (memory.checkpoints ?? []).filter((checkpoint) => checkpoint.resumable === true);
      if (forkable.length && !state.snapshot.trip) actions.push(button('从最近可继续检查点开分支', () => {
        const checkpoint = forkable.at(-1);
        if (!checkpoint) return;
        // 分支建好就直接跳到「出游」接着走；没建出来（错误/被回放挡住）就留在原地看提示。
        void controller.fork(memory.id, checkpoint.id).then((created) => { if (created && !disposed) navigate('play'); });
      }, { small: true, key: `fork-${memory.id}` }));
      actions.push(button('移到回收站', () => void removeMemory(memory), { small: true, quiet: true, danger: true, key: `delete-${memory.id}` }));
      return node('article', { class: 'sw-card sw-memory' }, node('div', { class: 'sw-card-pad' }, branchBar(memory, branchesByPack.get(memory.packId) ?? []), badge(memory.complete ? '故事完成' : '中途回家', !memory.complete),
        node('h3', {}, text(memory.title, '这一趟的回忆')), node('div', { class: 'sw-memory-place' }, text(memory.placeName)),
        node('p', { class: 'sw-memory-preview' }, text(memory.summary, list(memory.timeline).at(-1)?.text ?? '按实际发生的经历收好，未发生的结局不会补写。')),
        memory.sourceRunId ? note(`分支来源 runId：${memory.sourceRunId} · ${memory.canonical ? '正史' : '隔离分支'}`) : null,
        node('div', { class: 'sw-memory-date' }, date(memory.endedAt)), actionRow(...actions), details));
    })));
    fragment.append(trashSection(trash));
    return fragment;
  }

  function buildAdvancedSettings() {
    const mask = '••••••••';
    const model = { saved: false, supported: true, loaded: false, busy: '', revision: 0,
      workflow: '', workflowTouched: false, imagesEnabled: false, dmEnabled: false, dmUrl: '', dmModel: '',
      imageMode: 'delegate', imageUrl: '', dmModeTouched: false, dmUrlTouched: false, dmModelTouched: false,
      imageModeTouched: false, imageUrlTouched: false,
      apiKey: { value: '', touched: false, revision: 0 } };
    const status = node('p', { class: 'sw-note', role: 'status', 'aria-live': 'polite' });
    const error = node('p', { class: 'sw-settings-error', role: 'alert' });
    const support = note('');
    const saved = node('span', { class: 'sw-badge', 'data-settings-saved': '' });
    const imageBadge = node('span', { class: 'sw-badge sw-settings-state', 'data-settings-image-state': '' });
    const dmMode = node('select', { 'data-focus': 'settings-dmMode', 'aria-label': t.settingsDmMode },
      node('option', { value: 'host' }, t.settingsDmHost), node('option', { value: 'external' }, t.settingsDmExternal));
    dmMode.addEventListener('change', () => {
      model.dmEnabled = dmMode.value === 'external'; model.dmModeTouched = true; ++model.revision; paint();
    });
    const dmUrl = node('input', { type: 'url', autocomplete: 'off', spellcheck: 'false',
      'data-focus': 'settings-apiUrl', 'aria-label': t.settingsDmUrl });
    dmUrl.addEventListener('input', () => { model.dmUrl = dmUrl.value; model.dmUrlTouched = true; ++model.revision; paint(); });
    const dmModel = node('input', { type: 'text', autocomplete: 'off', spellcheck: 'false',
      'data-focus': 'settings-model', 'aria-label': t.settingsDmModel });
    dmModel.addEventListener('input', () => { model.dmModel = dmModel.value; model.dmModelTouched = true; ++model.revision; paint(); });
    const imageMode = node('select', { 'data-focus': 'settings-imageMode', 'aria-label': t.settingsImageMode },
      node('option', { value: 'off' }, t.settingsImageSourceOff),
      node('option', { value: 'delegate' }, t.settingsImageSourceDelegate),
      node('option', { value: 'comfyui' }, t.settingsImageSourceDirect));
    imageMode.addEventListener('change', () => {
      model.imageMode = imageMode.value; model.imageModeTouched = true; model.imagesEnabled = model.imageMode !== 'off';
      if (model.imageMode === 'comfyui' && !model.imageUrl.trim()) {
        model.imageUrl = 'http://127.0.0.1:8188'; imageUrl.value = model.imageUrl; model.imageUrlTouched = true;
      }
      ++model.revision; paint();
    });
    const imageUrl = node('input', { type: 'url', autocomplete: 'off', spellcheck: 'false',
      'data-focus': 'settings-imageUrl', 'aria-label': t.settingsImageUrl });
    imageUrl.addEventListener('input', () => { model.imageUrl = imageUrl.value; model.imageUrlTouched = true; ++model.revision; paint(); });
    const keyInput = node('input', { type: 'password', autocomplete: 'new-password', spellcheck: 'false',
      'data-focus': 'settings-apiKey', 'aria-label': t.storyDmApiKey, 'data-private-setting': 'apiKey' });
    const repaintKey = () => { keyInput.value = model.apiKey.value || model.saved ? mask : ''; };
    keyInput.addEventListener('input', () => {
      model.apiKey.value = keyInput.value; model.apiKey.touched = true; ++model.apiKey.revision; ++model.revision; paint();
    });
    // Never reveal a previous value when refocusing a masked input.
    keyInput.addEventListener('focus', () => { if (keyInput.value === mask) keyInput.value = ''; });
    keyInput.addEventListener('blur', repaintKey);
    const workflow = node('textarea', { rows: '6', spellcheck: 'false', class: 'sw-workflow-json',
      'data-focus': 'settings-workflow', 'aria-label': t.storyImageWorkflowLabel, placeholder: t.storyImageWorkflowPlaceholder });
    workflow.addEventListener('input', () => { model.workflow = workflow.value; model.workflowTouched = true; paint(); });
    const workflowBadge = node('span', { class: 'sw-badge sw-settings-state', 'data-settings-workflow-state': '' });
    const workflowBox = node('details', { class: 'sw-settings-workflow' },
      node('summary', {}, node('span', {}, t.storyImageWorkflowTitle), workflowBadge),
      node('p', { class: 'sw-card-note' }, t.storyImageWorkflowSummary),
      node('label', { class: 'sw-setting-field' }, t.storyImageWorkflowLabel, workflow),
      note(t.storyImageWorkflowHint));
    const manualButton = button(t.storyImageManual, () => void requestImage(), { key: 'story-image' });
    const save = button(t.settingsSave, async () => {
      if (model.busy) return;
      const args = {};
      if (model.dmModeTouched) args.dmEnabled = model.dmEnabled;
      if (model.dmUrlTouched) args.apiUrl = model.dmUrl.trim();
      if (model.dmModelTouched) args.model = model.dmModel.trim();
      if (model.imageModeTouched) args.imageMode = model.imageMode;
      if (model.imageUrlTouched || (model.imageModeTouched && model.imageMode === 'comfyui')) args.imageSource = model.imageUrl.trim();
      if (model.apiKey.touched) args.apiKey = model.apiKey.value.trim();
      if (model.workflowTouched) {
        args.workflow = model.workflow.trim();
        if (args.workflow) {
          try { JSON.parse(args.workflow); } catch { error.textContent = t.storyImageWorkflowInvalid; return; }
          if (!args.workflow.includes('{{prompt}}')) { error.textContent = t.storyImageWorkflowNoPrompt; return; }
          if (args.workflow.length > 32 * 1024) { error.textContent = t.storyImageWorkflowInvalid; return; }
        }
      }
      const revision = model.revision;
      const keyRevision = model.apiKey.revision;
      model.busy = 'save'; status.textContent = t.settingsSaving; error.textContent = ''; paint();
      repaintKey();
      try {
        const result = await ownCall('saveStorySettings', args);
        if (disposed || ctx.signal?.aborted) return;
        if (!result?.ok) {
          if (result) applySafeView(result);
          // partial: dm 表示密钥已经落盘，界面上的明文可以清掉；工作流草稿留着。
          if (result?.partial === 'dm') { clearPrivate(); model.apiKey.touched = false; }
          error.textContent = result?.partial === 'dm' ? t.settingsPartialDm : (result?.error || t.settingsFailure);
          return;
        }
        applySafeView(result);
        // Remove submitted plaintext; a newer draft stays masked and unsaved.
        if (model.apiKey.revision === keyRevision) {
          model.apiKey.value = ''; model.apiKey.touched = false;
        }
        if (Object.hasOwn(args, 'workflow') && model.workflow.trim() === args.workflow) {
          model.workflowTouched = false; workflow.value = model.workflow = savedWorkflow;
        }
        model.dmModeTouched = model.dmUrlTouched = model.dmModelTouched = false;
        model.imageModeTouched = model.imageUrlTouched = false;
        status.textContent = t.settingsSaved;
        if (revision === model.revision) error.textContent = '';
      } catch { if (!disposed) error.textContent = t.settingsFailure; }
      finally { if (!disposed) { model.busy = ''; paint(); repaintKey(); } }
    }, { primary: true, key: 'settings-save' });
    const cancel = button(t.settingsCancel, () => {
      clearPrivate(); model.workflowTouched = false; workflow.value = model.workflow = savedWorkflow;
      model.dmEnabled = savedSettings.dmEnabled; model.dmUrl = savedSettings.dmUrl; model.dmModel = savedSettings.dmModel;
      model.imageMode = savedSettings.imageMode; model.imageUrl = savedSettings.imageUrl; model.imagesEnabled = model.imageMode !== 'off';
      model.dmModeTouched = model.dmUrlTouched = model.dmModelTouched = false;
      model.imageModeTouched = model.imageUrlTouched = false;
      dmMode.value = model.dmEnabled ? 'external' : 'host'; dmUrl.value = model.dmUrl; dmModel.value = model.dmModel;
      imageMode.value = model.imageMode; imageUrl.value = model.imageUrl;
      ++model.revision; error.textContent = ''; status.textContent = t.settingsCancelled; paint();
    }, { quiet: true, key: 'settings-cancel' });
    const clear = button(t.storyDmApiClear, async () => {
      if (model.busy) return;
      clearPrivate(); ++model.revision; model.busy = 'clear'; error.textContent = ''; status.textContent = t.settingsClearing; paint();
      try {
        const result = await ownCall('clearStoryKey');
        if (disposed || ctx.signal?.aborted) return;
        if (!result?.ok) throw new Error();
        applySafeView(result); model.saved = false; clearPrivate(); status.textContent = t.settingsCleared;
      } catch { if (!disposed) error.textContent = t.settingsClearFailure; }
      finally { if (!disposed) { model.busy = ''; paint(); repaintKey(); } }
    }, { danger: true, key: 'settings-clear' });
    const reload = button(t.settingsReload, () => void load(), { quiet: true, key: 'settings-reload' });
    const testDm = button(t.settingsDmTest, async () => {
      if (model.busy || !model.dmEnabled || model.dmModeTouched || model.dmUrlTouched || model.dmModelTouched || model.apiKey.touched) return;
      model.busy = 'test'; status.textContent = t.settingsDmTesting; error.textContent = ''; paint();
      try {
        const result = await ownCall('testStoryDm');
        if (disposed || ctx.signal?.aborted) return;
        status.textContent = result?.ok ? (result.message || t.settingsDmTestSuccess) : (result?.error || t.settingsDmTestFailure);
      } catch { if (!disposed) status.textContent = t.settingsDmTestFailure; }
      finally { if (!disposed) { model.busy = ''; paint(); } }
    }, { quiet: true, key: 'settings-test-dm' });
    let savedWorkflow = '';
    const savedSettings = { dmEnabled: false, dmUrl: '', dmModel: '', imageMode: 'delegate', imageUrl: '' };
    function applySafeView(result) {
      // Deliberately read only public status, never credential values from a response.
      if (typeof result.dm?.saved === 'boolean') model.saved = result.dm.saved;
      if (typeof result.dm?.supported === 'boolean') model.supported = result.dm.supported;
      if (typeof result.dmEnabled === 'boolean') {
        savedSettings.dmEnabled = result.dmEnabled;
        if (!model.dmModeTouched) { model.dmEnabled = result.dmEnabled; dmMode.value = result.dmEnabled ? 'external' : 'host'; }
      }
      if (typeof result.dmUrl === 'string') {
        savedSettings.dmUrl = result.dmUrl;
        if (!model.dmUrlTouched) { model.dmUrl = result.dmUrl; dmUrl.value = result.dmUrl; }
      }
      if (typeof result.dmModel === 'string') {
        savedSettings.dmModel = result.dmModel;
        if (!model.dmModelTouched) { model.dmModel = result.dmModel; dmModel.value = result.dmModel; }
      }
      if (typeof result.imageWorkflow === 'string') {
        savedWorkflow = result.imageWorkflow;
        if (!model.workflowTouched) workflow.value = model.workflow = savedWorkflow;
      }
      let isLoopback = false;
      try {
        const parsed = new URL(result.imageSource);
        isLoopback = /^https?:$/.test(parsed.protocol) && (parsed.hostname === 'localhost' || parsed.hostname === '[::1]' || /^127\./.test(parsed.hostname))
          && parsed.pathname === '/' && !parsed.username && !parsed.password && !parsed.search && !parsed.hash;
      } catch { /* A non-URL source is a delegation. */ }
      const inferredMode = result.imageMode ?? (result.imagesEnabled === false ? 'off' : isLoopback ? 'comfyui' : 'delegate');
      if (['off', 'delegate', 'comfyui'].includes(inferredMode)) {
        savedSettings.imageMode = inferredMode;
        if (!model.imageModeTouched) { model.imageMode = inferredMode; imageMode.value = inferredMode; }
      }
      const resolvedImageUrl = typeof result.imageUrl === 'string' ? result.imageUrl : isLoopback ? result.imageSource : '';
      if (resolvedImageUrl) {
        savedSettings.imageUrl = resolvedImageUrl;
        if (!model.imageUrlTouched) { model.imageUrl = resolvedImageUrl; imageUrl.value = resolvedImageUrl; }
      }
      if (typeof result.imagesEnabled === 'boolean') model.imagesEnabled = result.imagesEnabled;
      else model.imagesEnabled = model.imageMode !== 'off';
    }
    function clearPrivate() {
      model.apiKey.value = ''; model.apiKey.touched = false; repaintKey();
    }
    function paint() {
      const dirty = model.dmModeTouched || model.dmUrlTouched || model.dmModelTouched || model.imageModeTouched
        || model.imageUrlTouched || model.apiKey.touched || model.workflowTouched;
      saved.textContent = dirty ? t.storyDmApiPending : model.saved ? t.storyDmApiSaved : t.storyDmApiUnset;
      support.textContent = model.supported ? '' : t.storyDmApiUnsupported;
      save.disabled = Boolean(model.busy) || !model.loaded || !dirty;
      clear.disabled = Boolean(model.busy) || !model.loaded || !model.saved;
      cancel.disabled = Boolean(model.busy) || !dirty;
      reload.disabled = Boolean(model.busy);
      keyInput.disabled = !model.supported;
      testDm.disabled = Boolean(model.busy) || !model.loaded || !model.dmEnabled || model.dmModeTouched
        || model.dmUrlTouched || model.dmModelTouched || model.apiKey.touched;
      const hasWorkflow = Boolean(model.workflow.trim());
      workflowBadge.textContent = hasWorkflow ? t.storyImageWorkflowOn : t.storyImageWorkflowOff;
      workflowBadge.className = hasWorkflow ? 'sw-badge sw-settings-state sw-settings-state-on' : 'sw-badge sw-settings-state';
      imageBadge.textContent = model.imagesEnabled ? t.storyImageOn : t.storyImageOff;
      imageBadge.className = model.imagesEnabled ? 'sw-badge sw-settings-state sw-settings-state-on' : 'sw-badge sw-settings-state';
      manualButton.disabled = Boolean(model.busy) || imageBusy || !model.imagesEnabled;
      manualButton.textContent = imageBusy ? t.storyImagePending : t.storyImageManual;
      if (dmFieldsMounted !== model.dmEnabled) {
        dmFieldsMount.replaceChildren(...(model.dmEnabled ? [dmFields] : [])); dmFieldsMounted = model.dmEnabled;
      }
      const directImages = model.imageMode === 'comfyui';
      if (imageFieldsMounted !== directImages) {
        imageFieldsMount.replaceChildren(...(directImages ? [imageDirectCard] : [])); imageFieldsMounted = directImages;
      }
      container.setAttribute('aria-busy', String(Boolean(model.busy)));
    }
    function setImageState({ enabled, direct } = {}) {
      if (typeof enabled === 'boolean') model.imagesEnabled = enabled;
      if (typeof direct === 'boolean' && !model.imageModeTouched) model.imageMode = direct ? 'comfyui' : model.imagesEnabled ? 'delegate' : 'off';
      imageMode.value = model.imageMode;
      paint();
    }
    async function load() {
      if (model.busy) return;
      model.busy = 'read'; status.textContent = t.settingsLoading; error.textContent = ''; paint();
      try {
        const result = await ownCall('storySettings');
        if (disposed || ctx.signal?.aborted) return;
        if (!result?.ok) throw new Error();
        applySafeView(result); model.loaded = true; status.textContent = '';
        repaintKey();
      } catch { if (!disposed) error.textContent = t.settingsLoadFailure; }
      finally { if (!disposed) { model.busy = ''; paint(); } }
    }
    const dmFieldsMount = node('div', { class: 'sw-settings-dm-fields' });
    let dmFieldsMounted = false;
    const imageFieldsMount = node('div', { class: 'sw-settings-image-fields' });
    let imageFieldsMounted = false;
    const dmFields = node('section', { class: 'sw-card sw-card-pad sw-private-settings-card' },
      node('div', { class: 'sw-settings-card-head' },
        node('div', { class: 'sw-settings-card-title' }, icon('settings'), node('div', {}, node('h3', {}, t.settingsKeyTitle), node('p', { class: 'sw-card-summary' }, t.settingsKeySummary))), saved),
      node('label', { class: 'sw-setting-field' }, t.settingsDmUrl, dmUrl),
      node('label', { class: 'sw-setting-field' }, t.settingsDmModel, dmModel),
      node('label', { class: 'sw-setting-field' }, t.storyDmApiKey, keyInput),
      note(t.settingsKeyHint), support,
      node('details', { class: 'sw-settings-help' }, node('summary', {}, t.storyDmHelpSummary), note(t.storyDmApiHint)),
      node('div', { class: 'sw-settings-actions' }, actionRow(testDm, clear)));
    const imageUrlField = node('label', { class: 'sw-setting-field' }, t.settingsImageUrl, imageUrl);
    const imageDirectCard = node('section', { class: 'sw-card sw-card-pad sw-settings-manual' },
      node('div', { class: 'sw-settings-subhead' }, node('div', {}, node('h3', {}, t.settingsImageManualTitle), node('p', { class: 'sw-card-summary' }, t.settingsImageManualSummary)), imageBadge),
      node('p', { class: 'sw-card-note' }, t.settingsImageManualHint),
      imageUrlField,
      node('div', { class: 'sw-settings-actions' }, actionRow(manualButton)),
      imageOutput, workflowBox);
    const dmModeCard = node('details', { class: 'sw-details sw-host-settings', 'data-focus': 'advanced-host-settings' },
      node('summary', {}, '高级主持设置'),
      note('默认使用宿主主持。外部文本主持的密钥仅通过独立面板加密保存（Windows DPAPI），已保存的密钥不会回显。'),
      node('label', { class: 'sw-setting-field' }, t.settingsDmMode, dmMode), dmFieldsMount);
    const imageModeCard = node('section', { class: 'sw-card sw-card-pad' },
      node('label', { class: 'sw-setting-field' }, t.settingsImageMode, imageMode), imageFieldsMount);
    const saveBar = node('div', { class: 'sw-settings-actions' }, actionRow(save, cancel, reload));
    const container = node('div', { class: 'sw-settings-stack sw-private-settings' }, dmModeCard, imageModeCard, saveBar, status, error);
    paint();
    return { node: container, load, clear: clearPrivate, setImageState };
  }

  async function requestImage() {
    if (imageBusy) return;
    const previousImage = imageOutput.querySelector('.sw-generated-image');
    const previousDelegation = imageOutput.querySelector('.sw-delegation');
    const show = (message) => imageOutput.replaceChildren(note(message), ...[previousDelegation, previousImage].filter(Boolean));
    imageBusy = true; show(t.storyImagePending); render();
    try {
      const result = await ownCall('storyImage');
      if (disposed || ctx.signal?.aborted) return;
      if (!result?.ok || !result.image) throw new Error();
      imageResult = result.image;
      const image = imageResult;
      show(image.status === 'delegated' ? t.storyImageDelegated : image.status === 'ready' ? t.storyImageDirect : t.storyImageUnavailable);
      if (image.message) imageOutput.append(note(text(image.message)));
      if (image.status === 'delegated') {
        const output = node('textarea', { class: 'sw-delegation', rows: '7', readonly: '', 'aria-label': t.storyImageParams });
        output.value = JSON.stringify({ source: image.source, scene: image.scene, outfits: image.outfits, prompt: image.prompt }, null, 2);
        previousDelegation?.remove();
        imageOutput.append(output);
      }
      if (image.status === 'ready' && image.imageId) {
        const read = await ownCall('storyImageRead', { id: image.imageId });
        if (disposed || ctx.signal?.aborted) return;
        if (!read?.ok || !/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z\d+/]+=*$/.test(read.image?.dataUrl ?? '')) throw new Error();
        const picture = node('img', { class: 'sw-generated-image', src: read.image.dataUrl, alt: t.storyImageAlt });
        picture.addEventListener('error', () => { picture.remove(); show(t.storyImageFailed); }, { once: true });
        previousImage?.remove();
        imageOutput.append(picture);
      }
    } catch { if (!disposed) show(t.storyImageFailed); }
    finally { imageBusy = false; if (!disposed) render(); }
  }

  function settings(state) {
    if (!advancedSettings) { advancedSettings = buildAdvancedSettings(); void advancedSettings.load(); }
    const images = state?.snapshot?.images ?? {};
    advancedSettings.setImageState({ enabled: images.enabled === true, direct: images.sourceKind === 'comfyui' });
    return node('div', { class: 'sw-stack' },
      node('div', { class: 'sw-lead' }, node('h2', {}, t.settingsTitle), node('p', {}, t.settingsIntro)),
      advancedSettings.node,
      node('section', { class: 'sw-settings-part' },
        node('div', { class: 'sw-settings-part-head' }, node('h3', {}, t.settingsPartElsewhere)),
        node('section', { class: 'sw-card sw-card-pad' },
          node('div', { class: 'sw-side-title' }, icon('settings'), t.settingsElsewhereTitle),
          node('ul', { class: 'sw-where-list' },
            node('li', {}, t.settingsWhereLength),
            node('li', {}, t.settingsWhereArtwork)),
          node('p', { class: 'sw-card-note' }, t.settingsElsewhereNote))));
  }

  /** 这一段的「第几步」：两个值一变，就说明发生了新的事，可以自动滚到底。 */
  const playKey = (current) => current ? `${current.id}:${text(current.stamp)}:${list(current.events).length}:${list(current.free?.log).length}` : '';

  function render() {
    if (disposed || ctx.signal?.aborted) return;
    const state = controller?.state;
    const snapshot = state?.snapshot;
    const focused = root.ownerDocument?.activeElement;
    const focusKey = shell.contains(focused) ? focused?.getAttribute?.('data-focus') : null;
    // Details are retained through live status renders, without storing progress.
    for (const detail of main.querySelectorAll('details[data-details]')) {
      if (detail.open) openDetails.add(detail.getAttribute('data-details')); else openDetails.delete(detail.getAttribute('data-details'));
    }
    // 重建 DOM 会把滚动位置清零：先记下来，重建后再放回去（用户正在往上翻历史时不抢）。
    const scroller = main.querySelector('[data-focus="play-reading"]');
    if (scroller) {
      const top = Number(scroller.scrollTop) || 0;
      const height = Number(scroller.clientHeight) || 0;
      const total = Number(scroller.scrollHeight) || 0;
      playScroll = { key: playKey(snapshot?.trip), top, atBottom: top + height >= total - 24 };
    } else if (view !== 'play') {
      playScroll = { key: '', top: 0, atBottom: true };
    }
    const activity = homeActivity(snapshot);
    top.replaceChildren(node('div', { class: 'sw-brand' }, node('span', { class: 'sw-logo' }, icon('fish')), node('div', {}, node('strong', {}, t.storyTitle), node('small', {}, '把日常，慢慢过成故事'))),
      node('div', { class: 'sw-top-actions' }, node('span', { class: 'sw-status' }, node('span', { class: 'sw-dot' }), activity.status),
        autoImageSwitch(snapshot),
        view === 'play' ? button(immersive ? '沉浸中' : '沉浸', () => { immersive = !immersive; drawerOpen = false; render(); },
          { quiet: !immersive, primary: immersive, small: true, icon: immersive ? 'book' : 'image', key: 'immersive', pressed: immersive, ariaLabel: immersive ? '退出沉浸模式，回到对话式' : '切换沉浸模式：一屏一幕' }) : null,
        button('刷新', () => controller?.refresh(), { quiet: true, small: true, icon: 'refresh', disabled: !state || state.loading || Boolean(state.busy) || state.recovering, key: 'refresh' })));
    const tabDefs = [['home', '故事首页', 'home'], ['stories', '作品库', 'leaf'], ['play', '出游', 'pin'], ['memories', '故事足迹', 'book'], ['settings', t.settingsTab, 'image'], ['author', t.storyWrite, 'book']];
    nav.replaceChildren(...tabDefs.map(([id, title, glyph]) =>
      node('button', { type: 'button', class: 'sw-tab', 'aria-current': view === id ? 'page' : undefined, 'aria-controls': 'story-panel-content', 'data-focus': `nav-${id}`, onclick: () => navigate(id) }, icon(glyph), title,
        id === 'memories' && list(snapshot?.memories).length ? node('span', { class: 'sw-count' }, list(snapshot.memories).length) : null)));
    const notices = [];
    if (state?.loading || state?.recovering) notices.push(node('div', { class: 'sw-loader', role: 'progressbar', 'aria-label': state.recovering ? '正在核对实际进度' : '正在读取故事状态' }));
    for (const [message, error] of [[state?.error, true], [localError, true], [view === 'play' ? '' : conflict(snapshot), false], [localNotice || state?.notice, false]]) {
      if (!message) continue;
      notices.push(node('div', { class: `sw-notice${error ? ' sw-notice-error' : ''}`, role: error ? 'alert' : 'status' }, icon('info'), node('p', {}, message),
        error ? button('读取最新进度', () => controller?.refresh(), { small: true, disabled: state?.loading || Boolean(state?.busy) || state?.recovering, key: 'retry-status' }) : null));
    }
    feedback.replaceChildren(...notices);
    if (view === 'author') main.replaceChildren(sharedAuthor ? ctx.authorNode() : authorView());
    else if (view === 'settings') main.replaceChildren(settings(state));
    else {
      const content = !snapshot
        ? empty(state?.loading ? '正在打开故事世界' : '暂时没有读到故事状态', state?.loading ? '从实际记录中，找回这一刻。' : '请检查故事调用适配器或服务连接，再读取最新进度。')
        : ({ home, stories, play, memories }[view] ?? home)(state);
      // 「作品库」页签下面接一份已收录故事包（启用 / 导出 / 移除都在那儿），取不到故事状态时也照给。
      const packs = view === 'stories' && sharedAuthor && typeof ctx.packNode === 'function' ? ctx.packNode() : null;
      main.replaceChildren(...(packs ? [content, node('section', { class: 'sw-pack-library', 'aria-label': '已收录故事包' },
        node('div', { class: 'sw-pack-library-head' }, node('h2', {}, '已收录故事包'), node('p', {}, '这里管理已经收录的故事包，与上方的可出发故事目录分开展示。')), packs)] : [content]));
    }
    main.setAttribute('aria-busy', String(Boolean(state?.loading || state?.recovering)));
    const nextScroller = main.querySelector('[data-focus="play-reading"]');
    if (nextScroller) {
      const key = playKey(snapshot?.trip);
      const fresh = key !== playScroll.key;
      if (fresh || playScroll.atBottom) nextScroller.scrollTop = Number(nextScroller.scrollHeight) || 0;
      else nextScroller.scrollTop = playScroll.top;
      playScroll = { key, top: Number(nextScroller.scrollTop) || 0, atBottom: fresh || playScroll.atBottom };
    }
    if (focusKey) for (const candidate of shell.querySelectorAll('[data-focus]')) {
      if (candidate.getAttribute('data-focus') === focusKey && !candidate.disabled) { candidate.focus({ preventScroll: true }); break; }
    }
  }
  controller = createStoryController(ctx, render);
  render();
  function dispose() {
    if (disposed) return;
    advancedSettings?.clear();
    controller.dispose(); disposed = true;
    ctx.signal?.removeEventListener('abort', dispose);
    if (shell.parentNode === root) shell.remove();
  }
  ctx.signal?.addEventListener('abort', dispose, { once: true });
  return { dispose, refresh: () => controller.refresh(), goAuthor: () => navigate('author') };
}
