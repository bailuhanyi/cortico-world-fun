import { createStoryController } from './controller.js';
import { createArtworkStore } from './resources.js';
import { createNotebooks } from './notebooks.js';
import { illustration, icon } from './artwork.js';
import { STYLES } from './styles.js';
import { mountStories } from '../stories.js';
import { storyText } from '../ui-text.js';
import { createCard, createBadge, createEmptyState } from '../shared/components.js';
import { journalLogo, postcardArt } from '../shared/postcards.js';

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
const isFreeStory = (story) => story.mode === 'free' || story.formatVersion === 3;
const memoryStatus = (memory) => memory.complete ? '完整故事' : '中途回家';
function memoryPreview(memory) {
  const prefix = [`${memory.complete ? '完整' : '中途结束'}：${memory.title}`, memory.placeName].filter(Boolean).join('。');
  const summary = text(memory.summary);
  const preview = summary.startsWith(`${prefix}。`) ? summary.slice(prefix.length + 1) : summary === prefix ? '' : summary;
  return preview || list(memory.timeline).at(-1)?.text || '这趟没有记录到事件片段。';
}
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

export function notebookView(call, exit, preview = false, onCreate, fontControl) {
  return createNotebooks({ node, button, actionRow, note, date, call, exit, preview, onCreate, fontControl });
}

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
  let navigation = 0;
  let controller;
  let authorRoot;
  let authorPanel;
  let advancedSettings;
  let imageBusy = false;
  let imageResult;
  let readingImage;
  let autoImageBusy = false;
  let autoImageNotice = '';
  const imageOutput = node('div', { class: 'sw-image-result', role: 'status' });
  async function ownCall(method, payload) {
    if (typeof ctx.storyCall === 'function') return ctx.storyCall(method, payload, { signal: ctx.signal, timeoutMs: method === 'notebookTurn' ? 150000 : method === 'storyImage' ? 65000 : 20000 });
    if (typeof ctx.invoke === 'function') return ctx.invoke(method, payload === undefined ? [] : [payload]);
    throw new Error('Story adapter unavailable');
  }
  function authorView() {
    if (!authorRoot) {
      authorRoot = node('div', { class: 'sw-authoring-view fun-story-pane' });
      authorPanel = mountStories({ ...ctx, root: authorRoot, lazyList: true,
        openEditor: () => navigate('author'),
        notebookCreate: (story) => ownCall('notebookCreate', story),
        onNotebookSaveStart: () => navigation,
        onNotebookSaved: acceptNotebook,
        invoke: (method, args = []) =>
        ownCall(`author${method[0].toUpperCase()}${method.slice(1)}`, args[0]) });
    }
    return authorRoot;
  }
  function openAuthor(expand = false) {
    navigate('author');
    if (!expand) return;
    if (sharedAuthor) ctx.openAuthor?.(); else authorPanel?.expand();
  }
  let view = 'stories';
  let freeNoticeAcknowledged = false;
  let memoryFilter = null;
  const selectedBranches = new Map();
  let noteDraft = { tripId: '', saved: '', value: '' };
  let autoPreset = true;
  let participationFilter = 'all';
  let storySearch = '';
  let storyModeFilter = 'all';
  let largeText = false;
  let memorySearch = '';
  let batchSteps = 1;
  let freeDraft;
  let immersive = false;
  let drawer = '';
  let readingTripId;
  let playScroll = { key: '', top: 0, atBottom: true };
  let localNotice = '';
  let localError = '';
  const openDetails = new Set(['option-stories', 'option-results', 'free-results']);
  const shell = node('section', { class: 'fun-ui sw', 'aria-label': t.storyTitle });
  const style = node('style', { text: STYLES });
  const top = node('header', { class: 'sw-top' });
  const nav = node('nav', { class: 'sw-tabs', 'aria-label': '故事世界导航' });
  const feedback = node('div', { 'aria-live': 'polite', 'aria-atomic': 'true' });
  const main = node('main', { class: 'sw-main', id: 'story-panel-content' });
  const footer = node('footer', { class: 'sw-bottom-note' }, '在熟悉的日常里，留一点位置给新的故事。');
  const notebooks = notebookView(ownCall, () => navigate('stories'), ctx.preview === true, () => openAuthor(true), fontControl);
  shell.append(style, top, nav, feedback, main, footer);
  function fontControl() {
    const control = button('大字', () => {
      largeText = !largeText;
      shell.setAttribute('data-large', String(largeText));
      control.setAttribute('aria-pressed', String(largeText));
    }, { key: 'reading-size', small: true, quiet: true, pressed: largeText, ariaLabel: '大字阅读' });
    return control;
  }
  function notebookBlockedReason(state = controller?.state) {
    if (!state) return '';
    if (state.autoAuthorized || state.autoRunning || state.snapshot?.autonomy?.enabled) {
      return '旧故事正在自主游玩，请先在「当前故事」关闭自演后再进入独立故事。';
    }
    if (state.recovering) return '旧故事正在核对恢复进度，请等待完成后再进入独立故事。';
    if (state.loading || state.busy || state.dmBusy) return '旧故事正在处理操作，请等待完成后再进入独立故事。';
    return '';
  }
  function acceptNotebook(result, started, active = true) {
    const blocked = notebookBlockedReason(controller?.state);
    const sameAuthor = active && started === navigation && view === 'author' && !disposed
      && !ctx.signal?.aborted && shell.parentNode === root && root.isConnected !== false;
    const open = sameAuthor && !blocked;
    notebooks.acceptCreated(result, { open });
    if (open) {
      navigate('notebooks');
      return true;
    }
    if (!disposed && view === 'stories') render();
    if (sameAuthor && blocked) return `《${result.story.title}》已保存到「独立故事」。${blocked}`;
    return false;
  }
  shell.addEventListener('keydown', (event) => {
    if (!immersive || event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.repeat) return;
    event.preventDefault();
    event.stopPropagation();
    if (drawer) setDrawer('');
    else toggleImmersion();
  });
  root.replaceChildren(shell);
  const artwork = createArtworkStore(ctx, () => render());
  const locationCovers = new Map();
  function locationCover(art) {
    if (!art?.id || !art.cover || typeof ctx.storyCall !== 'function') return null;
    const key = JSON.stringify([art.id, art.cover]);
    if (!locationCovers.has(key)) {
      if (locationCovers.size >= 8) locationCovers.delete(locationCovers.keys().next().value);
      locationCovers.set(key, Promise.resolve().then(() => ctx.storyCall('locationCover', { id: art.id }))
        .then(({ ok, image }) => ok && image?.cover === art.cover
          && /^data:image\/(?:png|jpe?g|gif|webp);base64,/.test(image.dataUrl) ? image.dataUrl : null)
        .catch(() => null));
    }
    return locationCovers.get(key);
  }

  function matchesScene(sceneRef, current) {
    return Boolean(current?.id && current.stamp && sceneRef?.tripId === current.id && sceneRef.stamp === current.stamp);
  }

  function readingPicture(current) {
    const generated = matchesScene(readingImage, current) ? readingImage : null;
    if (!generated && !current.locationArt?.cover) return null;
    const art = current.locationArt;
    const key = JSON.stringify([current.id, current.stamp, art?.id, art?.cover, art?.coverFocus, Boolean(generated)]);
    const previous = main.querySelector('.sw-play-picture');
    if (previous?.getAttribute('data-scene') === key && (!generated || previous.querySelector('img')?.getAttribute('src') === generated.dataUrl)) return previous;
    const frame = node('div', { class: 'sw-play-picture', 'data-scene': key });
    const attach = (image) => {
      image.addEventListener('load', () => image.classList.add('sw-picture-ready'), { once: true });
      frame.append(image);
    };
    const showCover = () => {
      const cover = locationCover(current.locationArt);
      if (!cover) return;
      void cover.then((dataUrl) => {
        if (!dataUrl || disposed || ctx.signal?.aborted || !shell.contains(frame)) return;
        const image = node('img', { src: dataUrl, alt: `${text(current.placeName)}的地点封面`, decoding: 'async' });
        const focus = current.locationArt.coverFocus;
        if (image.style && Number.isFinite(focus?.x) && Number.isFinite(focus?.y)) image.style.objectPosition = `${focus.x}% ${focus.y}%`;
        image.addEventListener('error', () => image.remove(), { once: true });
        attach(image);
      });
    };
    if (generated) {
      const image = node('img', { class: 'sw-play-illustration', src: generated.dataUrl, alt: `${text(current.title)}的当前场景`, decoding: 'async' });
      image.addEventListener('error', () => {
        image.remove();
        if (readingImage === generated) readingImage = null;
        if (shell.contains(frame)) showCover();
      }, { once: true });
      attach(image);
    } else showCover();
    return frame;
  }

  function navigate(next) {
    const started = ++navigation;
    view = next;
    localNotice = '';
    localError = '';
    render();
    if (next === 'memories') void notebooks.loadCards().catch(() => {
      if (started === navigation) localError = '自由故事存档暂时无法读取，其他足迹仍可查看。';
    }).finally(() => { if (!disposed && started === navigation) render(); });
  }
  function toggleImmersion() {
    immersive = !immersive;
    drawer = '';
    render();
    shell.querySelector('[data-focus="immersive"]')?.focus({ preventScroll: true });
  }
  function setDrawer(next) {
    const focus = next ? 'imm-drawer-close' : `imm-${drawer}`;
    drawer = next;
    render();
    main.querySelector(`[data-focus="${focus}"]`)?.focus({ preventScroll: true });
  }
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
    if (snapshot?.encounter) return `在「${snapshot.encounter.placeName}」遇到了故事，结束后会回到原来的出游。`;
    const current = snapshot?.current;
    if (snapshot?.trip || !current?.kind) return text(snapshot?.conflict);
    if (current.kind === 'story') return text(snapshot.conflict) || '还有未完故事，请刷新行程后查看进度。';
    if (current.hint) return text(current.hint);
    if (snapshot.conflict) return text(snapshot.conflict);
    const place = current.placeName ? `「${text(current.placeName)}」` : '';
    if (current.kind === 'route') return `旧联程还没走完，请在「自己去逛 → 此刻去逛」选择下一站${place}。`;
    return `${place}有${current.paused ? '未完的' : '进行中的'}普通出游，请在「自己去逛 → 此刻去逛」${current.paused ? '恢复' : '继续'}或回家收好。`;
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
    if (branches.length < 2) return badge(memoryStatus(memory), !memory.complete);
    const select = node('select', { class: 'sw-branch-select', 'aria-label': `${text(memory.title, '故事')} · 切换分支或版本`, 'data-focus': `branch-select-${memory.packId}` },
      branches.map((item) => node('option', { value: item.id }, `${memoryStatus(item)} · ${item.canonical === false ? '分支' : '主线'} · ${date(item.endedAt)}`)));
    select.value = memory.id;
    select.addEventListener('change', () => { selectedBranches.set(memory.packId, select.value); render(); });
    return node('div', { class: 'sw-branch-bar', role: 'group', 'aria-label': `${text(memory.title, '故事')}的分支切换` },
      node('div', { class: 'sw-branch-select-wrap' }, branchIcon(), select),
      node('span', { class: 'sw-branch-count' }, `${branches.length} 条记录`));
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

  function storyArt(story) {
    if (!story.locationArt?.cover) return postcardArt(story);
    return node('span', { class: 'fj-art sw-cover-art' },
      scene(null, text(story.placeName), '', { location: story.locationArt, tag: story.builtin ? t.storyBuiltin : t.storyCustom }));
  }

  function storyCard(story, state, blockedByTrip, featured) {
    const playable = story.available === true;
    const place = text(story.placeName) || '独立故事';
    const source = story.builtin ? t.storyBuiltin : t.storyCustom;
    const participation = story.participation === 'duo' ? '双人' : story.participation === 'group' ? '多人' : '单人';
    const card = createCard({ className: `sw-card sw-story-card${featured ? ' sw-featured' : ''}` });
    const title = text(story.title) || '未命名故事';
    const info = node('div', { class: 'sw-story-info' });
    const metadata = story.metadata;
    const details = [source, metadata?.author, metadata?.release && `版本 ${metadata.release}`, metadata?.genre, story.style,
      story.durationMinutes != null && `约 ${story.durationMinutes} 分钟`].filter(Boolean);
    const start = blockedByTrip || !playable ? null : button(t.storyStart, () => startStory(story),
      { icon: 'arrow', primary: true, disabled: !canAct(state), key: `start-${story.id}` });
    const meta = `${place} · ${participation}`;
    if (featured) info.append(node('div', { class: 'fj-cover' }, storyArt(story),
      node('div', { class: 'fj-copy' }, node('small', {}, meta), node('h3', {}, title), start)));
    const summary = node('summary', { 'data-focus': `story-info-${story.id}` }, featured ? '作品详情' : [
      storyArt(story), node('span', { class: 'sw-title-block' }, node('strong', {}, title), node('small', {}, meta)), icon('chevron')]);
    info.append(trackedDetails(`story-info-${story.id}`, summary,
      node('div', { class: 'sw-story-body' },
        story.description ? node('p', {}, text(story.description)) : null,
        note(details.join(' · ')), story.placeDescription ? note(text(story.placeDescription)) : null,
        list(metadata?.requirements).length ? note(metadata.requirements.join('、')) : null,
        featured ? null : start)));
    if (story.problem || !playable) info.append(node('div', { class: 'sw-story-problem' }, text(story.problem) || t.storyBlocked));
    card.append(info);
    return card;
  }

  function activityStatus(snapshot) {
    const trip = snapshot?.trip;
    if (trip) {
      if (trip.blocked || trip.step === 'blocked' || (trip.state === 'draft' && trip.canResume === false)) return '暂时受阻';
      if (trip.state === 'draft') return '已暂停';
      if (trip.step === 'close' || trip.complete) return '等待收尾';
      return '故事进行中';
    }
    const current = snapshot?.current;
    if (current?.kind === 'route') return '旧联程待续';
    if (current?.kind === 'outing') return current.paused ? '普通出游未完' : '普通出游中';
    return conflict(snapshot) ? '行程未结束' : '';
  }

  function currentStory(snapshot) {
    const trip = snapshot.trip;
    if (!trip && snapshot.encounter) {
      const offer = snapshot.encounter;
      return node('section', { class: 'fj-cover sw-current-story', 'aria-label': '日常偶遇' }, postcardArt(offer),
        node('div', { class: 'fj-copy' }, node('small', {}, `偶遇 · ${offer.placeName} / ${offer.area}`), node('h2', {}, offer.title),
          note('结束后回到原处，也可以接着逛。'),
        button('进入故事', () => startStory({ id: offer.packId, revision: offer.revision }),
          { primary: true, key: 'join-encounter', disabled: !canAct(controller.state) })));
    }
    if (!trip) return null;
    const location = [...new Set([text(trip.placeName), text(trip.area)].filter(Boolean))];
    if (Number.isInteger(trip.free?.turn)) location.push(`已玩 ${trip.free.turn} 回合`);
    else if (list(trip.choices).length) location.push(`已选 ${trip.choices.length} 次`);
    const active = trip.state === 'active' && !trip.blocked && !trip.complete && !['blocked', 'close'].includes(trip.step);
    return node('section', { class: 'fj-cover sw-current-story', 'aria-label': '未完故事' }, storyArt(trip),
      node('div', { class: 'fj-copy' }, node('small', {}, activityStatus(snapshot)), node('h2', {}, text(trip.title) || '未完故事'),
        location.length ? node('p', {}, location.join(' · ')) : null,
        snapshot.returnTo ? note(`收尾后继续逛「${snapshot.returnTo}」。`) : null, trip.blocked ? note(text(trip.blocked)) : null,
        button(active ? '继续故事' : '查看进度', () => navigate('play'), { primary: true, icon: 'arrow', key: 'stories-continue' })));
  }

  function openNotebook(id) {
    const reason = notebookBlockedReason(controller?.state);
    if (reason) { localNotice = reason; render(); return; }
    navigate('notebooks');
    void notebooks.open(id);
  }

  function notebookEntry(state) {
    const latest = notebooks.latestUnfinished() || (!notebooks.cards().length && state?.snapshot?.recentNotebook);
    const blocked = notebookBlockedReason(state);
    const disabled = Boolean(blocked);
    if (latest && !state?.snapshot?.trip && !state?.snapshot?.encounter) {
      return node('section', { class: 'fj-cover sw-notebook-entry' }, postcardArt(latest),
        node('div', { class: 'fj-copy' }, node('small', {}, `我的自由故事 · 已玩 ${latest.turn} 回合`),
          node('h2', {}, latest.title), blocked ? note(blocked) : null,
          actionRow(button('继续阅读', () => openNotebook(latest.id), { key: 'nb-continue', primary: true, disabled }),
            button('打开存档与短篇', () => openNotebook(), { key: 'nb-enter', disabled, quiet: true }))));
    }
    return node('section', { class: 'nb-row sw-notebook-entry' },
      node('div', {}, node('h3', {}, '我的自由故事'), blocked || latest
        ? node('p', {}, blocked || `上次读到《${latest.title}》 · 已玩 ${latest.turn} 回合`) : null),
      actionRow(latest ? button('继续阅读', () => openNotebook(latest.id), { key: 'nb-continue', disabled }) : null,
        button('打开存档与短篇', () => openNotebook(), { key: 'nb-enter', disabled, icon: 'book' })));
  }

  function stories(state) {
    const snapshot = state.snapshot;
    const all = list(snapshot.catalog);
    const blockedByTrip = Boolean(snapshot.trip || conflict(snapshot) || snapshot.current?.kind);
    const query = storySearch.trim().toLocaleLowerCase();
    const filterActive = Boolean(query || storyModeFilter !== 'all' || participationFilter !== 'all');
    const hasNotebook = notebooks.latestUnfinished() || (!notebooks.cards().length && snapshot.recentNotebook);
    const matches = all.filter((story) => {
      const isFree = isFreeStory(story);
      const matchesParticipation = participationFilter === 'all' || (story.participation ?? 'solo') === participationFilter;
      const matchesMode = storyModeFilter === 'all' || (storyModeFilter === 'free' ? isFree
        : storyModeFilter === 'option' ? !isFree : story.available === true && !blockedByTrip);
      const searchable = [story.title, story.description, story.placeName].map((value) => text(value).toLocaleLowerCase()).join('\n');
      return matchesParticipation && matchesMode && (!query || searchable.includes(query));
    }).sort((left, right) => Number(right.available === true) - Number(left.available === true));
    function group(mode, label) {
      const entries = matches.filter((story) => isFreeStory(story) === (mode === 'free'));
      if (!entries.length) return null;
      const filtered = query || storyModeFilter !== 'all';
      const feature = !blockedByTrip && !filterActive && !hasNotebook && mode === 'option' && entries[0].available === true;
      return trackedDetails(`${mode}-${filtered ? 'results' : 'stories'}`, node('summary', {}, label),
        node('div', { class: 'sw-story-grid', 'aria-label': label }, entries.map((story, index) => storyCard(story, state, blockedByTrip, feature && index === 0))));
    }
    const driver = snapshot.autonomy.driver === 'main-chat' ? 'Coo 主对话' : '宿主接口';
    const preset = blockedByTrip || !all.length ? null : node('div', { class: 'sw-mode sw-start-guide' },
      node('div', {}, node('strong', {}, '出发后让鱼自己玩'),
        node('small', {}, snapshot.autonomy.available
          ? autoPreset ? `已开启 · ${driver}推进，可随时接管` : '已关闭 · 由你推进'
          : text(snapshot.autonomy.reason) || '自主游玩暂不可用，仍可手动游玩。'),
        autoPreset && snapshot.autonomy.available && snapshot.autonomy.driver === 'main-chat'
          ? node('small', {}, '剧情可能影响日常聊天和记忆。') : null),
      node('button', { type: 'button', class: 'sw-switch', role: 'switch', 'aria-label': '出发后开启鱼自己游玩', 'aria-checked': String(autoPreset && snapshot.autonomy.available),
        disabled: !snapshot.autonomy.available, 'data-focus': 'auto-preset', onclick: () => { autoPreset = !autoPreset; render(); } }));
    const freeNotice = snapshot.showFreeDefault && !freeNoticeAcknowledged
      ? node('div', { class: 'sw-notice', role: 'status' }, note('自由故事已默认开启，可在高级里关掉。鱼通过 Coo 主对话参与时，剧情可能影响日常聊天和记忆。'),
        button('知道了', async () => {
          try {
            const result = await ownCall('ackFreeDefault', {});
            if (!result?.ok) throw new Error(result?.error || '没有保存提示状态。');
            freeNoticeAcknowledged = true;
          } catch (error) { localError = error.message; }
          render();
        }, { small: true })) : null;
    const search = node('input', { type: 'search', class: 'sw-search-input', 'aria-label': '搜索故事标题、简介或地点', 'data-focus': 'story-search', placeholder: '搜索标题、简介或地点' });
    search.value = storySearch;
    search.addEventListener('input', () => { storySearch = search.value; render(); });
    function emptySelection() {
      if (!all.length) return empty(t.storyEmptyTitle, t.storyEmptyBody,
        button(t.storyWrite, () => openAuthor(true), { primary: true, icon: 'book', key: 'stories-empty-write' }));
      if (participationFilter !== 'all' && storyModeFilter === 'all' && !query) {
        return empty('还没有这种参与方式的故事', '切回全部故事看看，也可以编写自己的故事。',
          button('查看全部故事', () => { participationFilter = 'all'; render(); }, { key: 'participation-reset' }));
      }
      const waiting = storyModeFilter === 'available' && blockedByTrip;
      return empty(waiting ? '当前行程尚未结束' : '没有符合条件的故事',
        waiting ? '可以先浏览作品，结束当前行程后再出发。' : '可以放宽搜索条件，或一键清除全部筛选。',
        button('重置筛选', () => { participationFilter = 'all'; storyModeFilter = 'all'; storySearch = ''; render(); }, { key: 'story-filter-reset' }));
    }
    const selection = node('section', { class: 'sw-story-selection', 'aria-label': '故事目录' },
      trackedDetails('catalog-filters', node('summary', { class: 'sw-library-head', 'data-focus': 'catalog-filters' },
        node('strong', {}, `作品 · ${matches.length}`), node('span', {}, icon('search'), filterActive ? '已筛选 · 修改' : '搜索与筛选')),
      search,
      node('div', { class: 'sw-library-filters' },
        node('div', { class: 'sw-filter', role: 'group', 'aria-label': '故事模式筛选' },
          [['all', '全部模式'], ['option', '选项式'], ['free', '自由叙事'], ['available', '可立即游玩']].map(([id, label]) => button(label, () => { storyModeFilter = id; render(); },
            { small: true, pressed: storyModeFilter === id, key: `story-mode-${id}` }))),
        node('div', { class: 'sw-filter', role: 'group', 'aria-label': '故事参与方式' },
          [['all', '不限人数'], ['solo', '单人'], ['duo', '双人']].map(([id, label]) => button(label, () => { participationFilter = id; render(); },
            { small: true, pressed: participationFilter === id, key: `participation-${id}` }))))),
      preset,
      group('option', '选项故事'), group('free', '自由故事'), !matches.length ? emptySelection() : null);
    const notebookFirst = hasNotebook && !snapshot.trip && !snapshot.encounter;
    return node('div', { class: 'sw-stack sw-library' }, currentStory(snapshot), notebookFirst ? notebookEntry(state) : null,
      selection, notebookFirst ? null : notebookEntry(state), freeNotice,
      trackedDetails('story-options', node('summary', {}, '小队与主持设置'), partyEditor(snapshot),
      trackedDetails('story-host-help', node('summary', {}, '高级主持设置'),
        note('如需外接文本主持，可在设置里填写地址、模型与密钥。'),
        button('打开高级主持设置', () => {
          navigate('settings');
          const details = main.querySelector('.sw-host-settings');
          if (details) { details.open = true; details.querySelector('summary')?.focus(); }
        }, { small: true, key: 'advanced-host' }))));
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

  function packManagement() {
    const details = trackedDetails('pack-management', node('summary', {}, '管理故事包'));
    const show = () => {
      if (details.open && !details.querySelector('.sw-pack-library') && main.contains(details)) {
        const packs = sharedAuthor ? ctx.packNode() : (() => {
          const content = authorView();
          content.setAttribute('data-mode', 'packs');
          void authorPanel.ensureLoaded();
          return content;
        })();
        details.append(node('section', { class: 'sw-pack-library', 'aria-label': '已收录故事包' }, packs));
      }
    };
    details.addEventListener('toggle', show);
    main.append(details);
    show();
  }

  function freeLogEntry(entry) {
    const lines = list(entry.actions).length ? entry.actions : [{ who: entry.who || entry.from || '你', say: entry.say }];
    return node('li', { class: 'sw-turn' },
      lines.filter(({ say }) => say).map(({ who, say }) => {
        const name = text(who) || '同行者';
        const side = name === '你' ? 'player' : name === '鱼' ? 'fish' : 'party';
        return node('div', { class: `sw-free-say sw-say-${side}` }, node('strong', {}, name), node('p', {}, text(say)));
      }),
      entry.narration ? node('div', { class: 'sw-narration' }, node('span', { class: 'sw-kicker' }, '旁白'), node('p', { class: 'sw-prose' }, text(entry.narration))) : null,
      entry.unstructured ? note('本回合由纯文本接住。') : null);
  }

  function stillCurrent(current) {
    if (disposed) return false;
    if (matchesScene({ tripId: current.id, stamp: current.stamp }, controller.state.snapshot?.trip)) return true;
    localError = '行程或进度已变化，请重新核对后再操作。';
    render();
    return false;
  }

  function play(state) {
    const current = state.snapshot?.trip;
    if (!current && state.snapshot?.encounter) return currentStory(state.snapshot);
    if (!current && (notebooks.latestUnfinished() || state.snapshot?.recentNotebook)) return notebookEntry(state);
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
    const dialogue = isFreeStory(current);
    const free = current.free ?? {};
    const turnsLeft = free.turnsLeft ?? Math.max(0, (free.maxTurns ?? 0) - (free.turn ?? 0));
    const capped = !free.ended && turnsLeft === 0;
    const place = [...new Set([current.placeName, current.areaName || current.area].filter(Boolean))].join(' · ');
    const progress = dialogue
      ? free.ended ? '已收尾' : `第 ${text(free.segment, 1)} 段 · ${capped ? '这段说完了' : `还剩 ${turnsLeft} 回合`}`
      : `${list(current.events).length} 个片段 · ${list(current.choices).length} 次选择`;
    const blocked = current.blocked || current.step === 'blocked' ? node('div', { class: 'sw-notice sw-notice-error', role: 'alert' },
      icon('info'), node('p', {}, text(current.blocked) || '这一步暂时没有可用的动作。')) : null;
    const action = dialogue ? freeComposer(state, current, free, capped) : choiceAction(state, current);
    const picture = readingPicture(current);
    const reading = readingPane(current, dialogue);
    const mode = dialogue ? 'sw-dialogue' : 'sw-novel';
    if (immersive) {
      const toolbar = node('div', { class: 'sw-imm-bar' },
        node('div', { class: 'sw-imm-place', title: current.title }, icon('pin'), node('span', {}, place || current.title || '当前故事')),
        drawer ? null : takeover(state),
        readerButton('回看', 'book', 'imm-history', () => setDrawer('history')),
        readerButton('更多', 'more', 'imm-more', () => setDrawer('more')),
        readerButton('退出沉浸', 'shrink', 'immersive', toggleImmersion));
      const flow = node('div', { class: 'sw-imm-flow', 'data-progress': playKey(current), 'data-focus': 'imm-flow', tabindex: '0' },
        reading, action);
      const stage = node('div', { class: 'sw-imm-stage', inert: drawer ? '' : undefined }, toolbar, blocked, flow);
      return node('article', { class: `sw-play sw-play-main sw-imm ${mode}`, 'aria-label': text(current.title) || '当前故事' },
        picture, stage, drawer ? readerDrawer(state, current, dialogue, progress) : null);
    }
    const article = node('article', { class: 'sw-card sw-play-main' },
      node('div', { class: 'sw-play-head' },
        node('div', {}, node('div', { class: 'sw-kicker' }, dialogue ? '自由故事' : '选项式故事', place ? `  ·  ${place}` : ''),
          node('h2', {}, text(current.title) || text(current.placeName) || '当前故事')),
        node('div', { class: dialogue ? 'sw-free-mode' : 'sw-choice-mode' },
          node('span', {}, '鱼自己玩'), autoplaySwitch(state, dialogue ? 'free' : 'choice'))),
      node('div', { class: 'sw-play-context' }, progress, playStatus(state, current)),
      picture, reading, blocked, action,
      playFooter(state, current, dialogue));
    return node('div', { class: `sw-play ${mode}` }, article, advancedPlay(state, current, dialogue));
  }

  function readerButton(label, glyph, key, handler) {
    return node('button', { type: 'button', class: 'sw-imm-tool', 'data-focus': key, title: label, 'aria-label': label, onclick: handler },
      icon(glyph), node('span', { class: 'sw-sr-only' }, label));
  }

  function takeover(state) {
    if (!state.autoplay && !state.snapshot.autonomy.enabled && !state.autoRunning) return null;
    const stopping = state.busy === '正在关闭自主游玩';
    return button(stopping ? '接管中' : '接管', () => controller.setMode(false),
      { key: 'imm-takeover', icon: 'pause', small: true, disabled: stopping, ariaLabel: '关闭鱼自己玩，立即接管' });
  }

  /** 当前这一步谁在行动、选项能不能点、点了走哪条路——两种排版权衡都只从这里取。 */
  function pendingPicker(state, current, cls) {
    const pending = current.pending;
    const isDraft = current.state === 'draft';
    const manually = canAct(state) && !state.snapshot.autonomy.enabled && !current.blocked;
    // 共同决定能不能点只看服务端给的 trip.joint.canVote：空票面两席都能先投，只剩一席时
    // 只有那一席能投，异票时两席都能改自己那一票。面板不再自己比对票面。
    const joint = pending?.actor === 'joint' ? current.joint : null;
    const ownerTurn = manually && (pending.actor === 'joint' ? joint?.canVote?.owner === true : current.actor !== 'fish');
    // 共同决定不代投：鱼那一票只能鱼自己投，额度用完也不开放「替鱼选」。
    const canSubstitute = pending.actor !== 'joint' && !isDraft && current.step === 'choose' && canAct(state) && !current.blocked && state.snapshot.autonomy.canSubstitute === true;
    const pick = async (option) => {
      if (!canSubstitute) return controller.mutate('choose', { choiceId: pending.id, optionId: option.id });
      const label = text(option.label, option.id);
      const confirmed = ctx.ui?.confirm
        ? await ctx.ui.confirm({ title: `替鱼选「${label}」？`, body: '鱼这一步没法自己决定（额度用完，或者两次都没给出有效选项）。选了会记为「由你替选」，进度照常推进。' })
        : globalThis.confirm?.(`替鱼选「${label}」？会记为「由你替选」。`);
      if (confirmed && stillCurrent(current)) await controller.substitute(option.id);
    };
    const block = node('div', { class: cls }, list(pending.options).map((option, index) =>
      node('button', { type: 'button', class: 'sw-choice', disabled: !(ownerTurn || canSubstitute) || isDraft || current.step !== 'choose', 'data-focus': `option-${option.id}`,
        onclick: () => { void pick(option); } },
      node('span', { class: 'sw-choice-index', 'aria-hidden': 'true' }, String(index + 1).padStart(2, '0')), node('span', {}, text(option.label, option.id)), icon('arrow'))));
    return { block, canSubstitute, ownerTurn };
  }

  function optionsHint(state, current, canSubstitute) {
    if (current.state === 'draft') return '先继续行程，再选择下一步。';
    if (state.autoAuthorized) return '鱼正在考虑选项。关掉「鱼自己玩」即可接管。';
    if (current.pending?.actor === 'joint' && current.joint?.hint) return current.joint.hint;
    if (canSubstitute) return '鱼这一步没法自己决定。你可以替她选一个，点下去会先问你确认。';
    if (current.actor === 'fish') return '等鱼提交，你可以在聊天里请她选择。';
    return '';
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
    if (current.step === 'close') return button(state.snapshot.returnTo ? '收好故事，继续逛' : '回家，收好这段回忆', () => controller.mutate('close'), { primary: true, icon: 'home', disabled: !manually, key: 'close-complete', block: opts.block });
    return null;
  }

  function closeEarlyButton(state, opts = {}) {
    const manually = canAct(state) && !state.snapshot.autonomy.enabled;
    const returnTo = state.snapshot.returnTo;
    return button(returnTo ? '结束故事，继续逛' : opts.free ? '提前结束' : '先回家', async () => {
      const { id: tripId, stamp } = state.snapshot.trip;
      const title = returnTo ? `结束故事，回到「${returnTo}」吗？` : '现在先回家吗？';
      const body = '按已经发生的片段结束这一趟。未走到的结局不会记入回忆。';
      const confirmed = ctx.ui?.confirm
        ? await ctx.ui.confirm({ title, body })
        : globalThis.confirm?.(`${title}\n${body}`);
      if (confirmed && !disposed) {
        const latest = controller.state.snapshot?.trip;
        if (!latest || latest.id !== tripId || latest.stamp !== stamp) {
          localError = '行程或进度已变化，请重新核对后再结束。';
          render();
          return;
        }
        await controller.mutate('close');
      }
    }, { quiet: opts.quiet ?? true, small: opts.small, disabled: !manually, key: opts.free ? 'free-close-early' : 'close-early' });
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
      disabled: busy || (!checked && (!state.snapshot.autonomy.available || trip?.state === 'draft' || trip?.step === 'blocked' || Boolean(trip?.blocked) || !state.ready || state.loading || state.recovering || Boolean(state.busy))),
      'data-focus': 'trip-mode', onclick: () => controller.setMode(!checked) });
  }

  function playStatus(state, current) {
    const autonomy = state.snapshot.autonomy;
    if (current.blocked || current.step === 'blocked') return badge('暂时受阻', true);
    if (current.step === 'close') return badge('等待收尾');
    if (autonomy.stop) return badge('自演已暂停', true);
    if (state.autoAuthorized) return badge('鱼自己游玩中');
    if (current.actor === 'fish') return badge('等鱼提交', true);
    if (state.autoplay && current.actor === 'owner') return badge('等你选择');
    if (state.snapshot.autoplayUndelivered) return badge('主对话未收到请求', true);
    if (state.autoplay && autonomy.driver === 'main-chat') return badge('主对话自演中');
    return null;
  }

  function autoImageSwitch(snapshot) {
    const images = snapshot?.images ?? {};
    const masterOn = images.masterOn === true;
    const hasTrip = snapshot?.trip?.state === 'active';
    const direct = images.sourceKind === 'comfyui';
    const unavailable = images.sourceKind === 'invalid' || images.state === 'unavailable';
    const allowed = masterOn && hasTrip && !direct && !unavailable;
    const checked = allowed && images.auto === true;
    const reason = !masterOn ? t.settingsAutoImageMasterOff : direct ? t.settingsAutoImageDirect
      : unavailable ? t.settingsAutoImageUnavailable : !hasTrip ? t.settingsAutoImageNoTrip : t.settingsAutoImageHint;
    const delivery = { pending: t.settingsAutoImagePending, delivered: t.settingsAutoImageDelivered,
      fallback: t.settingsAutoImageFallback, shown: t.settingsAutoImageShown }[images.delivery];
    const noteText = !allowed ? reason : autoImageNotice === t.settingsAutoImageFailed ? autoImageNotice
      : checked ? delivery || t.settingsAutoImageOn : t.settingsAutoImageOff;
    return node('div', { class: 'sw-top-switch-wrap', title: reason },
      node('span', { class: 'sw-top-switch-label' }, t.settingsAutoImage),
      node('button', { type: 'button', class: 'sw-switch sw-top-switch', role: 'switch',
        'aria-checked': String(checked), 'aria-label': t.settingsAutoImage, title: reason,
        'data-focus': 'auto-images', disabled: autoImageBusy || !allowed,
        onclick: () => void toggleAutoImages(!images.auto) }),
      node('span', { class: `sw-top-switch-note${!allowed && !direct && !unavailable && view !== 'settings' ? ' sw-sr-only' : ''}`, role: 'status', 'aria-live': 'polite' }, noteText));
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
      await controller.refresh();
    } catch {
      images.auto = previous;
      autoImageNotice = t.settingsAutoImageFailed;
    } finally {
      autoImageBusy = false;
      if (!disposed) render();
    }
  }

  function readerDrawer(state, current, dialogue, progress) {
    const body = node('div', { class: 'sw-drawer-body', tabindex: '0', 'data-focus': 'imm-drawer-body' });
    const events = list(current.events);
    const choices = list(current.choices);
    const log = list(current.free?.log);
    const more = drawer === 'more';
    if (more) {
      body.append(node('h2', {}, text(current.title) || '当前故事'),
        node('div', { class: 'sw-play-context' }, progress, playStatus(state, current)),
        actionRow(node('span', {}, '鱼自己玩'), autoplaySwitch(state, dialogue ? 'free' : 'choice'), fontControl(),
          button('刷新进度', () => controller.refresh(), { small: true, key: 'refresh', icon: 'refresh',
            disabled: state.loading || Boolean(state.busy) || state.recovering })));
      if (state.snapshot.autonomy.reason) body.append(note(state.snapshot.autonomy.reason));
      if (dialogue && current.free?.turn > 0) body.append(rewindButton(state, current));
      body.append(playFooter(state, current, dialogue));
    } else if (dialogue) {
      if (current.opening) body.append(node('p', { class: 'sw-prose' }, text(current.opening)));
      if (current.free?.summary) body.append(note(`前情 · ${current.free.summary}`));
      body.append(node('ol', { class: 'sw-free-log' }, log.map(freeLogEntry)));
    } else if (events.length) body.append(novelText(events));
    else body.append(note('还没有发生的片段。'));
    if (!more) {
      if (choices.length) body.append(...choiceRecords(choices));
      for (const reference of list(current.references)) body.append(note(reference));
    }
    return node('div', { class: `sw-drawer${more ? ' sw-more' : ''}`, role: 'dialog', 'aria-label': more ? '更多操作' : '这一趟的回看' },
      node('div', { class: 'sw-drawer-head' },
        node('strong', {}, more ? '更多操作' : dialogue ? `回看 · 最近 ${log.length} 回合` : `回看 · ${events.length} 个片段 · ${choices.length} 次选择`),
        takeover(state),
        button('回到此刻', () => setDrawer(''), { small: true, key: 'imm-drawer-close' })),
      body);
  }

  function playFooter(state, current, dialogue) {
    const auto = state.autoplay || state.snapshot.autonomy.enabled;
    const leave = async () => {
      if (auto) {
        await controller.setMode(false);
        if (disposed || view !== 'play' || state.error || state.autoplay || state.snapshot?.autonomy.enabled || state.snapshot?.trip?.id !== current.id) return;
      }
      navigate('stories');
    };
    const complete = current.step === 'close' || (dialogue && current.free?.ended);
    const status = state.busy || (state.loading || state.recovering ? '正在核对进度' : state.ready ? '进度已同步' : '请刷新核对进度');
    return node('div', { class: 'sw-play-foot' },
      node('div', { class: 'sw-status', role: 'status' }, icon(state.busy || state.loading ? 'clock' : state.ready ? 'check' : 'info'), status),
      actionRow(
        button(auto ? '关闭自演并返回作品库' : '返回作品库', leave,
          { small: true, key: 'play-back', disabled: state.loading || state.recovering || Boolean(state.busy && !state.autoRunning) }),
        complete ? null : closeEarlyButton(state, { small: true, free: dialogue })));
  }

  function freeComposer(state, current, free, capped) {
    const blocked = Boolean(current.blocked) || current.step === 'blocked';
    const finished = Boolean(free.ended) || current.step === 'close';
    const unavailable = blocked || !canAct(state);
    const disabled = unavailable || finished || capped || current.step !== 'say';
    const input = node('textarea', { class: 'sw-free-input', rows: '2', maxlength: '1500', 'data-focus': 'free-input',
      placeholder: blocked ? '暂时无法推进' : finished || capped ? '可填写替代上一回合的内容' : '说一句话，或写下你想做的事…',
      'aria-label': '这一回合做什么', disabled: blocked || Boolean(state.busy) || state.autoAuthorized || state.recovering });
    input.value = freeDraft?.value ?? '';
    input.addEventListener('input', () => { freeDraft = { tripId: current.id, turn: free.turn, value: input.value }; });
    const send = async (redo) => {
      const say = input.value.trim();
      if (!say || unavailable || (!redo && disabled)) return;
      if (redo && !await askConfirm('补充并重跑？', '主持成功后，这份新输入会替代上一回合。已经花掉的模型调用不退。')) return;
      if (!stillCurrent(current) || !canAct(state)) return;
      const submitted = freeDraft;
      await controller.mutate('say', redo ? { intent: 'redo', say } : { say });
      const latest = state.snapshot?.trip;
      if (!disposed && !state.error && submitted && freeDraft === submitted && latest?.id === current.id && latest.stamp !== current.stamp) {
        freeDraft = null;
        render();
      }
    };
    const redo = free.turn > 0 ? button('补充并重跑', () => send(true), { small: true, key: 'free-redo', disabled: unavailable }) : null;
    const segment = free.canContinue && !finished ? button(`再来一段（自由）· 还能 ${text(free.segmentsLeft, 0)} 段`, () => controller.continueSegment(),
      { primary: true, icon: 'arrow', key: 'free-segment', disabled: unavailable }) : null;
    if (capped || finished) {
      return node('div', { class: 'sw-play-action sw-free-compose' },
        note(finished ? '这一段已收尾，收起后可在故事足迹中回看。' : free.canContinue ? '本段回合已用完，可以再来一段。' : '本段回合已用完，可以结束并收好已有片段。'),
        segment,
        finished ? button(state.snapshot.returnTo ? '收好故事，继续逛' : '收起这一段', () => controller.mutate('close'), { primary: true, icon: 'home', disabled: !canAct(state), key: 'free-close' }) : null,
        redo ? trackedDetails('free-rewrite', node('summary', {}, '改写上一回合'), input, actionRow(redo)) : null);
    }
    return node('div', { class: 'sw-play-action sw-free-compose' },
      state.snapshot.narrationMode === 'none' ? note('请开启「文字通道也能玩故事」并检查 Coo 能否聊天，或在设置中选择外接主持。')
        : state.snapshot.narrationMode === 'main-chat' ? note('鱼通过 Coo 主对话接写，剧情可能影响日常聊天和记忆。')
          : !free.turn ? note(state.snapshot.narrationMode === 'external' || state.snapshot.dm?.enabled
            ? '外接主持会收到剧情和输入，可能收费。失败时可能改用 Coo 专用旁白接口，不会自动转交主对话。'
            : '鱼通过 Coo 主持，剧情可能影响日常聊天和记忆。插件无法保证隔离。') : null,
      quickReplies(input, disabled), input,
      actionRow(redo, button('说这一句', () => send(false), { primary: true, key: 'free-say', disabled })), segment);
  }

  function rewindButton(state, current) {
    return button('退回上一回合', async () => {
      const confirmed = await askConfirm('退回上一回合？', '这一回合发生的事会撤回，已经花掉的模型调用不退。');
      if (confirmed && stillCurrent(current)) await controller.mutate('rewind');
    }, { small: true, disabled: !canAct(state) || Boolean(current.blocked), key: 'free-rewind' });
  }

  function freeExtras(state, current) {
    const free = current.free ?? {};
    const chips = node('div', { class: 'sw-story-meta' });
    for (const [id, value] of Object.entries(free.facts ?? {})) chips.append(badge(`${id} · ${text(value)}`, true));
    for (const [id, value] of Object.entries(free.flags ?? {})) if (value) chips.append(badge(id, true));
    for (const [id, value] of Object.entries(free.counters ?? {})) chips.append(badge(`${id} ${text(value)}`, true));
    return node('div', { class: 'sw-stack' },
      free.turn > 0 ? actionRow(rewindButton(state, current)) : null,
      list(current.party).length ? note(`本局小队 · ${current.party.map(({ who, tag }) => tag ? `${who}（${tag}）` : who).join('、')}`) : null,
      chips.childNodes.length ? node('div', { class: 'sw-free-state' }, node('strong', {}, '故事状态'), chips) : null,
      list(current.ends).length ? trackedDetails(`ends-${current.id}`, node('summary', {}, '可能的收尾（含剧透）'),
        list(current.ends).map((end) => note(text(end.text)))) : null);
  }

  function novelText(events) {
    return node('div', { class: 'sw-chapter' }, events.map((event) => node('p', { class: 'sw-prose' }, text(event))));
  }

  function scrollableReading(current) {
    const reading = node('div', { class: 'sw-reading', 'data-focus': 'play-reading', 'data-progress': playKey(current),
      tabindex: '0', role: 'region', 'aria-label': '故事正文' });
    const returnToBottom = button('回到底部', () => {
      reading.scrollTop = Number(reading.scrollHeight) || 0;
      returnToBottom.hidden = true;
      playScroll = { key: playKey(current), top: Number(reading.scrollTop) || 0, atBottom: true };
    }, { small: true, key: 'play-return-bottom' });
    returnToBottom.classList.add('sw-return-bottom');
    returnToBottom.hidden = playScroll.key !== playKey(current) || playScroll.atBottom;
    reading.addEventListener('scroll', () => {
      const top = Number(reading.scrollTop) || 0;
      const atBottom = top + (Number(reading.clientHeight) || 0) >= (Number(reading.scrollHeight) || 0) - 24;
      playScroll = { key: playKey(current), top, atBottom };
      returnToBottom.hidden = atBottom;
    });
    reading.append(returnToBottom);
    return reading;
  }

  function readingPane(current, dialogue) {
    const reading = immersive ? node('div', { class: 'sw-imm-body', 'aria-label': '当前一幕', role: 'region' },
      node('div', { class: 'sw-imm-divider', 'aria-hidden': 'true' }, icon('fish')),
      !dialogue || !current.free?.log?.length ? node('span', { class: 'sw-imm-speaker' }, '旁白') : null) : scrollableReading(current);
    if (dialogue) {
      const free = current.free ?? {};
      const log = list(free.log);
      const earlier = log.slice(0, -6);
      if (!immersive && (free.summary || earlier.length || (log.length && current.opening))) {
        reading.append(trackedDetails('free-earlier', node('summary', {}, earlier.length ? `前情与更早的 ${earlier.length} 回合` : '查看前情'),
          current.opening ? node('p', { class: 'sw-prose' }, text(current.opening)) : null,
          free.summary ? note(text(free.summary)) : null,
          earlier.length ? node('ol', { class: 'sw-free-log' }, earlier.map(freeLogEntry)) : null));
      }
      if (log.length) reading.append(node('ol', { class: 'sw-free-log' }, log.slice(immersive ? -1 : -6).map(freeLogEntry)));
      else reading.append(node('p', { class: 'sw-prose' }, text(current.opening) || '说一句想做的事，故事就会往下走。'));
      return reading;
    }
    const events = list(current.events);
    const choices = list(current.choices);
    if (!immersive && choices.length) reading.append(trackedDetails('play-choices', node('summary', {}, `这趟的 ${choices.length} 次选择`), ...choiceRecords(choices)));
    if (events.length) {
      const earlier = events.slice(0, -3);
      if (!immersive && earlier.length) reading.append(trackedDetails('play-earlier', node('summary', {}, `更早的 ${earlier.length} 条片段`), novelText(earlier)));
      reading.append(novelText(events.slice(immersive ? -1 : -3)));
    } else reading.append(novelText([current.pending?.event || current.opening || (current.step === 'move'
      ? '路就在眼前。走近一点，看看会遇见什么。' : '这一趟的故事，将随着你的行动在这里展开。')]));
    if (!immersive) for (const reference of list(current.references)) reading.append(note(reference));
    return reading;
  }

  function choiceAction(state, current) {
    const { pending } = current;
    const { autonomy, dm } = state.snapshot;
    const joint = pending?.actor === 'joint' ? current.joint : null;
    const action = node('div', { class: 'sw-play-action', 'aria-label': '当前这一步' });
    if (pending) {
      const { block, canSubstitute, ownerTurn } = pendingPicker(state, current, immersive ? 'sw-imm-choices' : 'sw-choices');
      const heading = pending.actor === 'joint' ? joint?.headline || '请刷新核对两席进度'
        : canSubstitute ? '可替鱼选择' : current.actor === 'fish' || state.autoAuthorized ? '现在轮到鱼' : '现在轮到你了';
      if (!immersive || pending.actor === 'joint' || canSubstitute || !ownerTurn) action.append(node('div', { class: 'sw-kicker' }, heading));
      if (pending.prompt) action.append(node('p', { class: 'sw-prose' }, text(pending.prompt)));
      if (joint) action.append(jointBoard(joint), note(`当前行动者：${joint.seat === 'fish' ? '鱼' : '你'} · ${joint.resolutionNote || joint.note}`));
      const hint = optionsHint(state, current, canSubstitute);
      action.append(block);
      if (hint) action.append(note(hint));
      if (dm?.enabled && (state.dmBusy || dm.pending || dm.proposal)) action.append(hostProposal(state, current, ownerTurn));
      if (joint?.seat === 'fish' && canAct(state)) {
        action.append(actionRow(button('刷新，看鱼投了没', () => { void controller.refresh(); },
          { small: true, quiet: true, key: 'joint-refresh', disabled: Boolean(state.busy) })));
      }
    } else {
      const advance = advanceButton(state, current, { block: true });
      if (current.complete) action.append(note('故事已经走到结尾。确认回家后，会按实际发生的内容收进回忆。'));
      if (advance) action.append(advance);
    }
    if (autonomy.canContinue) {
      action.append(button(`再来一段（选项）· 还能 ${autonomy.segmentsLeft} 段`, () => controller.continueSegment(),
        { small: true, primary: true, key: 'segment', disabled: !autonomy.available || !canAct(state) || Boolean(current.blocked) }));
    }
    return action;
  }

  function hostProposal(state, current, ownerTurn) {
    const { dm } = state.snapshot;
    const proposal = dm.proposal;
    const label = current.pending.options.find((option) => option.id === proposal?.optionId)?.label ?? proposal?.optionId;
    return node('div', { class: 'sw-reason' },
      node('div', { class: 'sw-kicker' }, proposal ? '主持提议 · 尚未发生' : '主持正在提议…'),
      proposal ? node('p', {}, proposal.narration) : null,
      proposal ? node('p', {}, `建议选项：${label}`) : null,
      proposal?.receipt?.message ? node('p', { class: 'sw-note sw-dm-receipt', role: 'status' }, proposal.receipt.message) : null,
      actionRow(proposal ? button('明确采用这个选项', () => controller.applyDM(), { small: true, primary: true,
        disabled: !ownerTurn || state.dmBusy || current.step !== 'choose' || proposal.stamp !== current.stamp, key: 'dm-apply' }) : null,
      button('取消主持提议', () => controller.cancelDM(), { small: true, quiet: true, key: 'dm-cancel' })));
  }

  function advancedPlay(state, current, dialogue) {
    const { dm, autonomy } = state.snapshot;
    const controls = node('div', { class: 'sw-stack sw-advanced' }, authorNoteEditor(state, current),
      node('section', {},
        node('strong', {}, '批量自演与预算'), batchControls(state),
        note(autonomy.driver === 'main-chat' ? '打开「鱼自己玩」后由 Coo 主对话推进，关闭即可接管。' : '鱼会在轮到你时等你选择，关闭「鱼自己玩」即可接管。'),
        autonomy.reason ? note(autonomy.reason) : null,
        autonomy.remaining !== undefined ? node('div', { class: 'sw-budget' }, node('span', {}, '本段剩余预算'),
          node('b', {}, `${text(autonomy.remaining)} 步${Number.isInteger(autonomy.remainingCalls) ? ` · ${autonomy.remainingCalls} 次决定` : ''}${Number.isInteger(autonomy.segment) ? ` · 第 ${autonomy.segment} 段` : ''}`)) : null),
      state.reason ? node('div', { class: 'sw-reason' }, node('div', { class: 'sw-kicker' }, '鱼此刻的想法'), node('p', {}, state.reason)) : null,
      dialogue ? freeExtras(state, current) : null);
    if (!dialogue && dm) {
      const dmCard = node('section', { class: 'sw-card sw-card-pad' },
        node('div', { class: 'sw-side-title' }, icon('book'), '可选文本主持'),
        note(dm.message), note('主持文字是待确认的提议。鱼的偏好与用户选择各自提交；自由聊天不改变进度。'));
      if (dm.enabled) {
        dmCard.append(node('div', { class: 'sw-budget' }, node('span', {}, '本趟主持额度'), node('b', {}, `${dm.remainingCalls} 次剩余`)),
          note(`已发起 ${dm.budget?.calls ?? 0} 次 · 已报告 ${dm.budget?.totalTokens ?? 0} token · ${dm.budget?.unknownUsageCalls ?? 0} 次用量未知`),
          actionRow(button(state.dmBusy ? '主持正在提议…' : '请主持提议', () => controller.proposeDM(),
            { small: true, disabled: !canAct(state) || !dm.available || current.step !== 'choose' || Boolean(current.blocked) || state.dmBusy || dm.pending || autonomy.enabled || dm.remainingCalls <= 0, key: 'dm-propose' })));
      }
      controls.append(dmCard);
    }
    if (!dialogue && list(current.timeline).length) controls.append(trackedDetails('play-timeline', node('summary', {}, '这一趟的足迹'), timeline(current.timeline)));
    return node('aside', { class: 'sw-aside', 'aria-label': '故事控制' },
      trackedDetails(dialogue ? 'free-batch' : 'choice-batch', node('summary', {}, '高级操作'), controls));
  }

  async function askConfirm(title, body) {
    if (ctx.ui?.confirm) return Boolean(await ctx.ui.confirm({ title, body }));
    if (typeof globalThis.confirm === 'function') return Boolean(globalThis.confirm(body));
    return true;
  }
  async function removeMemory(memory) {
    if (!(await askConfirm('移到回收站？', `把《${text(memory.title, '这条回忆')}》移到回收站？这趟行程会从回忆和纪念册里消失，可以在回收站恢复。`))) return;
    try {
      const res = await ownCall('deleteMemory', { memoryId: memory.id });
      if (res && res.ok === false) throw new Error(res.error || '删除失败，请重试。');
      localNotice = '已移到回收站，可以在那里恢复。'; localError = '';
      await controller.refresh({ initial: true });
    } catch (error) { localError = error?.message ?? '删除失败，请重试。'; localNotice = ''; render(); }
  }
  async function restoreTrash(entry) {
    try {
      const res = await ownCall('restoreMemory', { trashId: entry.id });
      if (res && res.ok === false) throw new Error(res.error || '恢复失败，请重试。');
      localNotice = '这条回忆已经放回纪念册。'; localError = '';
      await controller.refresh({ initial: true });
    } catch (error) { localError = error?.message ?? '恢复失败，请重试。'; localNotice = ''; render(); }
  }
  async function purgeTrash(entry) {
    if (!(await askConfirm('彻底删除？', `《${text(entry.title, '这条回忆')}》会从回收站里彻底删掉，不能恢复。`))) return;
    try {
      const res = await ownCall('purgeMemory', { trashId: entry.id });
      if (res && res.ok === false) throw new Error(res.error || '删除失败，请重试。');
      localNotice = '已彻底删除。'; localError = '';
      await controller.refresh({ initial: true });
    } catch (error) { localError = error?.message ?? '删除失败，请重试。'; localNotice = ''; render(); }
  }
  async function emptyTrash() {
    if (!(await askConfirm('清空回收站？', '回收站里的回忆会全部彻底删除，不能恢复。'))) return;
    try {
      const res = await ownCall('emptyTrash');
      if (res && res.ok === false) throw new Error(res.error || '清空失败，请重试。');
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
    const branchesByPack = new Map();
    for (const memory of items) {
      if (memoryFilter && Boolean(memory.complete) !== (memoryFilter === 'complete')) continue;
      if (query && ![memory.title, memory.placeName, memory.summary].some((value) => text(value).toLocaleLowerCase().includes(query))) continue;
      const key = memory.packId || memory;
      if (!branchesByPack.has(key)) branchesByPack.set(key, []);
      branchesByPack.get(key).push(memory);
    }
    const fragment = node('div', {}, node('div', { class: 'sw-lead' }, node('h2', {}, '走过的路，都有回声'), node('p', {}, '只收录真实发生的片段。每次出发，都会留下自己的一页。')),
      node('label', { class: 'sw-search-field', 'aria-label': '搜索故事标题、地点或事实摘要' }, node('span', {}, '搜索足迹'),
        (() => {
          const input = node('input', { type: 'search', class: 'sw-search-input', 'aria-label': '搜索故事标题、地点或事实摘要', 'data-focus': 'memory-search', placeholder: '故事、地点或事实摘要' });
          input.value = memorySearch;
          input.addEventListener('input', () => { memorySearch = input.value; render(); });
          return input;
        })()),
      node('div', { class: 'sw-filter', role: 'group', 'aria-label': '按完成情况筛选，再次点击取消' },
        [['complete', '完整故事'], ['partial', '中途回家']].map(([id, title]) =>
          button(title, () => { memoryFilter = memoryFilter === id ? null : id; render(); }, { small: true, pressed: memoryFilter === id, key: `filter-${id}` }))));
    const saved = notebooks.cards().filter((item) => item.turn > 0 && (!memoryFilter || item.finished === (memoryFilter === 'complete'))
      && (!query || item.title.toLocaleLowerCase().includes(query)));
    for (const item of saved) fragment.append(node('article', { class: 'nb-row nb-sheet' },
      node('div', {}, node('small', {}, `自由故事 · ${item.finished ? '已完结' : '未完'} · ${item.turn} 回合`),
        node('h3', {}, item.title), note(date(item.updated))),
      button(item.finished ? '回看' : '继续阅读', () => openNotebook(item.id), { key: `memory-nb-${item.id}`, disabled: Boolean(notebookBlockedReason(state)) })));
    if (!branchesByPack.size && !saved.length) {
      const hasFilters = Boolean(query || memoryFilter);
      fragment.append(empty(items.length ? '这里暂时没有这样的回忆' : '纪念册的第一页，留给下一次出发', items.length ? '换一个筛选条件看看。' : '完成一趟短短的旅程，或中途回家，已经发生的片段都会留在这里。',
        hasFilters ? button('重置筛选', () => { memorySearch = ''; memoryFilter = null; render(); }, { key: 'memory-filter-reset' })
          : button('看看故事', () => navigate('stories'), { icon: 'arrow', primary: true, key: 'memories-start' })));
      fragment.append(trashSection(trash));
      return fragment;
    }
    fragment.append(node('div', { class: 'sw-memory-grid' }, [...branchesByPack.values()].map((branches) => {
      const selected = selectedBranches.get(branches[0].packId);
      const memory = branches.find((item) => item.id === selected) ?? branches.find((item) => item.complete) ?? branches[0];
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
      return node('article', { class: 'sw-card sw-memory' }, node('div', { class: 'sw-card-pad' }, branchBar(memory, branches),
        node('h3', {}, text(memory.title, '这一趟的回忆')), node('div', { class: 'sw-memory-place' }, text(memory.placeName)),
        node('p', { class: 'sw-memory-preview' }, memoryPreview(memory)),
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
    const switches = [
      ['encounters', '日常偶遇故事', '出游时发现故事，鱼能自己决定是否参加。故事结束后回到原行程。'],
      ['direct', '直接解锁全部故事', '跳过发现和前置要求。选择、结局和双人权限仍然有效。'],
    ].map(([key, label, hint]) => {
      const item = { key, saved: true, value: true };
      item.control = node('button', { type: 'button', class: 'sw-switch', role: 'switch', 'aria-label': label,
        'data-focus': `settings-${key}`, onclick: () => {
          if (!model.loaded || model.busy) return;
          item.value = !item.value;
          ++model.revision;
          paint();
        } });
      item.row = node('div', { class: 'sw-mode' }, node('div', {}, node('strong', {}, label), node('small', {}, hint)), item.control);
      return item;
    });
    const save = button(t.settingsSave, async () => {
      if (model.busy) return;
      const args = {};
      for (const item of switches) if (item.value !== item.saved) args[item.key] = item.value;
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
        if (Object.hasOwn(args, 'imageMode') || switches.some(({ key }) => Object.hasOwn(args, key))) await controller.refresh();
        if (revision === model.revision) error.textContent = '';
      } catch { if (!disposed) error.textContent = t.settingsFailure; }
      finally { if (!disposed) { model.busy = ''; paint(); repaintKey(); } }
    }, { primary: true, key: 'settings-save' });
    const cancel = button(t.settingsCancel, () => {
      for (const item of switches) item.value = item.saved;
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
      for (const item of switches) {
        if (typeof result[item.key] !== 'boolean') continue;
        if (item.value === item.saved || model.busy === 'save') item.value = result[item.key];
        item.saved = result[item.key];
      }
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
      for (const item of switches) {
        item.control.setAttribute('aria-checked', String(item.value));
        item.control.disabled = Boolean(model.busy) || !model.loaded;
      }
      const dirty = switches.some((item) => item.value !== item.saved) || model.dmModeTouched || model.dmUrlTouched || model.dmModelTouched || model.imageModeTouched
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
      if (imageFieldsMounted !== model.imageMode) {
        imageFieldsMount.replaceChildren(...(model.imageMode === 'comfyui' ? [imageDirectCard]
          : model.imageMode === 'delegate' ? [note(t.settingsImageDelegateHint)] : []));
        imageFieldsMounted = model.imageMode;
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
    let imageFieldsMounted = '';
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
      note('鱼通过 Coo 参与。外接主持会接收本篇所需的剧情和输入，可能产生费用。密钥在本机加密保存。'),
      node('label', { class: 'sw-setting-field' }, t.settingsDmMode, dmMode), dmFieldsMount);
    const imageModeCard = node('section', { class: 'sw-card sw-card-pad' },
      node('label', { class: 'sw-setting-field' }, t.settingsImageMode, imageMode), imageFieldsMount);
    const saveBar = node('div', { class: 'sw-settings-actions' }, actionRow(save, cancel, reload));
    const entryCard = node('section', { class: 'sw-card sw-card-pad' }, node('h3', {}, '怎样遇到故事'),
      switches.map((item) => item.row),
      node('p', { class: 'sw-notice', role: 'note' }, '鱼通过 Coo 主对话参与或兼任主持时，剧情可能影响日常聊天和记忆。插件无法保证隔离。'));
    const container = node('div', { class: 'sw-settings-stack sw-private-settings' }, entryCard, dmModeCard, imageModeCard, saveBar, status, error);
    paint();
    return { node: container, load, clear: clearPrivate, setImageState };
  }

  async function requestImage() {
    if (imageBusy) return;
    const requested = controller.state.snapshot?.trip;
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
        const previousReading = readingImage;
        const received = { ...result.sceneRef, dataUrl: read.image.dataUrl };
        if (matchesScene(received, requested) && matchesScene(received, controller.state.snapshot?.trip)) readingImage = received;
        picture.addEventListener('error', () => {
          picture.remove();
          if (readingImage === received) readingImage = previousReading;
          show(t.storyImageFailed);
        }, { once: true });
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
    const activeTrip = controller?.state.snapshot?.trip;
    const canRead = view === 'play' && activeTrip?.state === 'active';
    if (!canRead || activeTrip.id !== readingTripId) immersive = false;
    if (!immersive) drawer = '';
    readingTripId = activeTrip?.id;
    if (readingImage && !matchesScene(readingImage, activeTrip)) readingImage = null;
    if (freeDraft && (freeDraft.tripId !== activeTrip?.id || freeDraft.turn !== activeTrip?.free?.turn)) freeDraft = null;
    const independent = view === 'notebooks';
    shell.className = immersive ? 'fun-ui sw sw-reader' : 'fun-ui sw';
    top.hidden = nav.hidden = footer.hidden = independent || immersive;
    feedback.hidden = independent;
    if (independent) {
      if (!main.contains(notebooks.root)) main.replaceChildren(notebooks.root);
      main.setAttribute('aria-busy', 'false');
      return;
    }
    const state = controller?.state;
    const snapshot = state?.snapshot;
    const focused = root.ownerDocument?.activeElement;
    const focusKey = shell.contains(focused) ? focused?.getAttribute?.('data-focus') : null;
    const previousFlow = main.querySelector('.sw-imm-flow');
    const flowTop = previousFlow?.getAttribute('data-progress') === playKey(activeTrip) ? previousFlow.scrollTop : 0;
    const drawerTop = main.querySelector('.sw-drawer-body')?.scrollTop ?? 0;
    // Details are retained through live status renders, without storing progress.
    for (const detail of shell.querySelectorAll('details[data-details]')) {
      if (detail.open) openDetails.add(detail.getAttribute('data-details')); else openDetails.delete(detail.getAttribute('data-details'));
    }
    // 重建 DOM 会把滚动位置清零：先记下来，重建后再放回去（用户正在往上翻历史时不抢）。
    const scroller = main.querySelector('[data-focus="play-reading"]');
    if (scroller) {
      const top = Number(scroller.scrollTop) || 0;
      const height = Number(scroller.clientHeight) || 0;
      const total = Number(scroller.scrollHeight) || 0;
      playScroll = { key: scroller.getAttribute('data-progress'), top, atBottom: top + height >= total - 24 };
    } else if (view !== 'play') {
      playScroll = { key: '', top: 0, atBottom: true };
    }
    if (immersive) {
      top.replaceChildren();
      nav.replaceChildren();
    } else {
      const status = activityStatus(snapshot);
      const tools = trackedDetails('reader-tools', node('summary', { 'data-focus': 'reader-tools', title: '配图与刷新' }, icon('more'), node('span', { class: 'sw-sr-only' }, '配图与刷新')),
        node('div', { class: 'sw-utility-content' }, autoImageSwitch(snapshot),
          button('刷新', () => controller?.refresh(), { quiet: true, small: true, icon: 'refresh', disabled: !state || state.loading || Boolean(state.busy) || state.recovering, key: 'refresh' })));
      top.replaceChildren(node('div', { class: 'sw-brand' }, journalLogo(), node('strong', {}, t.storyTitle)),
        ...(status ? [node('span', { class: `sw-status${view === 'stories' && activeTrip ? ' sw-sr-only' : ''}` }, node('span', { class: 'sw-dot' }), status)] : []),
        node('div', { class: 'sw-top-actions' }, canRead ? fontControl() : null,
          canRead ? button('沉浸', toggleImmersion,
            { quiet: true, small: true, key: 'immersive', pressed: false, ariaLabel: '切换沉浸模式，一屏一幕' }) : null,
          node('button', { type: 'button', class: 'sw-settings-button', 'aria-current': view === 'settings' ? 'page' : undefined, title: t.settingsTab,
            'aria-label': t.settingsTab, 'data-focus': 'nav-settings', onclick: () => navigate('settings') }, icon('settings'), node('span', { class: 'sw-sr-only' }, t.settingsTab)), tools));
      const tabDefs = [['stories', '作品库', 'leaf'], ['play', '当前故事', 'pin'], ['memories', '故事足迹', 'book'], ['author', t.storyWrite, 'book']];
      nav.replaceChildren(...tabDefs.map(([id, title, glyph]) =>
        node('button', { type: 'button', class: 'sw-tab', 'aria-current': view === id ? 'page' : undefined, 'aria-controls': 'story-panel-content', 'data-focus': `nav-${id}`, onclick: () => navigate(id) }, icon(glyph), title,
          id === 'memories' && list(snapshot?.memories).length ? node('span', { class: 'sw-count' }, list(snapshot.memories).length) : null)));
    }
    const notices = [];
    if (state?.loading || state?.recovering) notices.push(node('div', { class: 'sw-loader', role: 'progressbar', 'aria-label': state.recovering ? '正在核对实际进度' : '正在读取故事状态' }));
    for (const [message, error] of [[state?.error, true], [localError, true], [view === 'play' || (view === 'stories' && snapshot?.encounter) ? '' : conflict(snapshot), false], [localNotice || state?.notice, false]]) {
      if (!message) continue;
      notices.push(node('div', { class: `sw-notice${error ? ' sw-notice-error' : ''}`, role: error ? 'alert' : 'status' }, icon('info'), node('p', {}, message),
        error ? button('读取最新进度', () => controller?.refresh(), { small: true, disabled: state?.loading || Boolean(state?.busy) || state?.recovering, key: 'retry-status' }) : null));
    }
    feedback.replaceChildren(...notices);
    if (view === 'author') {
      const content = sharedAuthor ? ctx.authorNode() : authorView();
      content.setAttribute('data-mode', 'author');
      if (main.childNodes.length !== 1 || main.childNodes[0] !== content) main.replaceChildren(content);
    }
    else if (view === 'settings') main.replaceChildren(settings(state));
    else {
      const content = !snapshot
        ? node('div', { class: 'sw-stack' }, view === 'stories' && state?.error ? notebookEntry(state) : null,
          empty(state?.loading ? '正在打开故事世界' : '暂时没有读到故事状态', state?.loading ? '从实际记录中，找回这一刻。' : '请检查故事调用适配器或服务连接，再读取最新进度。'))
        : ({ stories, play, memories }[view] ?? stories)(state);
      main.replaceChildren(content);
      if (view === 'stories') packManagement();
    }
    main.setAttribute('aria-busy', String(Boolean(state?.loading || state?.recovering)));
    if (immersive) {
      if (flowTop) main.querySelector('.sw-imm-flow').scrollTop = flowTop;
      if (drawerTop && drawer) main.querySelector('.sw-drawer-body').scrollTop = drawerTop;
    }
    const nextScroller = main.querySelector('[data-focus="play-reading"]');
    if (nextScroller) {
      const key = playKey(snapshot?.trip);
      const fresh = key !== playScroll.key;
      if (fresh || playScroll.atBottom) {
        nextScroller.scrollTop = Number(nextScroller.scrollHeight) || 0;
        const chapter = [...nextScroller.querySelectorAll('.sw-chapter')].at(-1);
        const last = chapter?.lastElementChild;
        if (fresh && last && last.offsetHeight > nextScroller.clientHeight - 40) {
          nextScroller.scrollTop += last.getBoundingClientRect().top - nextScroller.getBoundingClientRect().top - 16;
        }
      } else nextScroller.scrollTop = playScroll.top;
      const offset = Number(nextScroller.scrollTop) || 0;
      playScroll = { key, top: offset, atBottom: offset + nextScroller.clientHeight >= nextScroller.scrollHeight - 24 };
      nextScroller.querySelector('.sw-return-bottom').hidden = playScroll.atBottom;
    }
    if (focusKey) {
      const scope = drawer ? main.querySelector('.sw-drawer') : shell;
      const candidate = [...scope.querySelectorAll('[data-focus]')].find((element) => element.getAttribute('data-focus') === focusKey && !element.disabled);
      const fallback = immersive ? scope.querySelector(drawer ? '[data-focus="imm-drawer-close"]' : '[data-focus="immersive"]') : null;
      (candidate ?? fallback)?.focus({ preventScroll: true });
    }
  }
  controller = createStoryController(ctx, render, { canResume: () => view !== 'notebooks' });
  render();
  function dispose() {
    if (disposed) return;
    advancedSettings?.clear();
    authorPanel?.dispose();
    ctx.disposeAuthor?.();
    notebooks.dispose();
    navigation += 1;
    controller.dispose(); disposed = true;
    ctx.signal?.removeEventListener('abort', dispose);
    if (shell.parentNode === root) shell.remove();
  }
  ctx.signal?.addEventListener('abort', dispose, { once: true });
  return { dispose, refresh: () => controller.refresh(), goAuthor: () => navigate('author'),
    notebookSaveStart: () => navigation, notebookSaved: acceptNotebook,
    notebookCreate: (story) => ownCall('notebookCreate', story) };
}
