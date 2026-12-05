/**
 * 「家」面板（第七个面板，页签名「家」）。
 *
 * 约定与其它面板一致：
 *   · 只往 `ctx.root` 里写 DOM，不碰 document.body；样式注入一个 `<style>`（shadow root 也吃得到）。
 *   · 数据一律走 `ctx.invoke`，不读私有状态、不算时间——「23 分钟」是服务端算好给的。
 *   · 只读接口是 `state` / `art`；写只有切活动、改备注、换图、清图、落热点、恢复默认。
 *
 * 三条产品边界写死在界面里：
 *   1. 这里显示的是**房间里的样子**，不是她真的做过这件事（底部常驻一行说明）。
 *   2. 面板不提供任何「记进生活」的入口，也不自动出发。
 *   3. 出门状态只读自本 World 的行程，切姿势不会改动行程。
 */
import { pictureData } from '../places/helpers.js';
import { elIn } from '../dom.js';
import { COZY_BACKGROUND_NARROW, COZY_BACKGROUND_WIDE } from './room-art.js';
import { HOME_LAYOUT, positionOf } from './layout.js';
import { HOME_STYLES } from './styles.js';
import { SHARED_CSS } from '../shared/styles.js';
import { createBadge, createBanner } from '../shared/components.js';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const NARROW_ROOM_WIDTH = 560;
const NARROW_ROOM_MEDIA = `(max-width: ${NARROW_ROOM_WIDTH}px)`;
const ACCEPT = 'image/png,image/jpeg,image/gif,image/webp,.png,.jpg,.jpeg,.gif,.webp';
/** 画架选图：和 attachPainting 认的 MIME 一致。 */
const PICKER_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
/** 按内容寻址的图片引用缓存：切回面板不重复拉同一张图。 */
const artCache = new Map();
const HOME_SLOTS = [
  { id: 'windowsill', label: '窗台', left: 16, top: 58, icon: '🪴' },
  { id: 'desk', label: '书桌', left: 50, top: 40, icon: '🎫' },
  { id: 'cabinet', label: '矮柜', left: 84, top: 58, icon: '🧸' },
];

function monthDay(day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day ?? ''));
  return match ? `${Number(match[2])} 月 ${Number(match[3])} 日` : '';
}

/**
 * 批量导入按文件名分拣（任务书 §4.6）：
 *   `bg-*` → 背景；`ch-idle*` → 待机；`act-<activity>*` → 对应活动；
 *   `act-outside` = `looking_outside`；`chibi-*` 与其他 → 「未使用」。
 */
export function classifyHomeFile(name) {
  const base = String(name ?? '').toLowerCase().replace(/\.[a-z0-9]+$/, '');
  if (!base) return null;
  if (base.startsWith('bg-')) return { kind: 'background' };
  if (base.startsWith('ch-idle')) return { kind: 'character', activity: 'idle' };
  if (!base.startsWith('act-')) return null;
  const rest = base.slice(4);
  const ids = Object.keys(HOME_LAYOUT).filter((id) => id !== 'idle').sort((a, b) => b.length - a.length);
  for (const id of ids) {
    if (rest === id || rest.startsWith(`${id}-`) || rest.startsWith(`${id}_`)) {
      return { kind: 'character', activity: id };
    }
  }
  if (rest === 'outside' || rest.startsWith('outside-') || rest.startsWith('outside_')) {
    return { kind: 'character', activity: 'looking_outside' };
  }
  return null;
}

/** 家面板的 `document` 是宿主注入的，所以走 `elIn`；实现见 `../dom.js`。 */
const el = elIn;

function relativeTime(minutes) {
  if (minutes === null || minutes === undefined) return '';
  if (minutes < 1) return '刚开始';
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} 小时 ${rest} 分` : `${hours} 小时`;
}

function statusOf(snapshot) {
  const trip = snapshot.trip ?? { mode: 'home' };
  if (trip.mode === 'out') {
    const walked = trip.total ? `（逛了 ${trip.visited}/${trip.total}）` : '';
    return `出门中 · ${trip.placeName}${walked}`;
  }
  if (trip.mode === 'draft') return `还没逛完 · ${trip.placeName}`;
  const label = snapshot.room?.label ?? '发呆';
  const time = relativeTime(snapshot.room?.elapsedMinutes);
  return time ? `${label} · ${time}` : label;
}

function placeOf(snapshot) {
  if (snapshot.trip?.mode === 'out') return { text: `去${snapshot.trip.placeName}逛着了`, out: true };
  return { text: '在家', out: false };
}

export function mountHome(ctx) {
  const root = ctx.root;
  const document = root.ownerDocument ?? globalThis.document;
  const section = el(document, 'section', { class: 'fun fhm', 'aria-label': '鱼的家' });
  const style = el(document, 'style');
  style.textContent = SHARED_CSS + HOME_STYLES;
  section.append(style);
  root.replaceChildren(section);

  let disposed = false;
  let busy = false;
  let snapshot = null;
  let loadError = null;
  let refreshHint = '';
  let ticker = null;
  const view = {
    editing: false, dragging: false, roomSize: null, noteDraft: null, planDraft: null, feedback: '', tone: '', batch: null, copyFallback: '',
    placements: null, hotspots: null, snapshots: [], exportText: '',
    posesOpen: false, placementsOpen: false, posesMenu: false, lightOn: false, wishOpen: false, memoOpen: false, decorateTab: '摆件与心愿',
  };
  const transientTimers = new Set();
  const live = () => !disposed && !ctx.signal?.aborted;
  const readOnly = () => Boolean(snapshot?.damaged);
  const readOnlyMessage = () => '房间数据需要修复，当前为只读；可以继续查看、用「记一笔」复制文本。仅房间档案完好时可导出备份；修复 fun/ 房间数据后再回来。';

  function explainReadOnly(container) {
    if (!readOnly()) return;
    for (const control of container.querySelectorAll('input,button,textarea,select')) {
      if (!control.disabled) continue;
      control.setAttribute('aria-describedby', 'fhm-readonly-note');
      control.setAttribute('title', readOnlyMessage());
    }
  }

  function call(method, payload) {
    return ctx.invoke(method, payload === undefined ? [] : [payload]);
  }

  function accept(result) {
    if (result?.ok === false) throw new Error(result.error || '房间状态读取失败。');
    // 有些成功写接口只返回操作结果，不会重复回传完整 state；这不应把一次成功写误报成失败。
    if (result && Array.isArray(result.activities) && result.room) {
      snapshot = result;
      return true;
    }
    return false;
  }

  function tell(text, tone = '') {
    view.feedback = text;
    view.tone = tone;
  }

  async function loadArt(slot, activity) {
    const key = slot === 'background' ? snapshot?.art?.background
      : slot === 'foreground' ? snapshot?.art?.foreground
        : slot === 'painting' ? snapshot?.art?.painting
          : (snapshot?.art?.characters?.[activity] ?? snapshot?.art?.characters?.idle);
    // 没传过角色图时服务端会回内置 Q 版：没有 key 也要去取，缓存按内置活动记。
    const builtin = snapshot?.art?.builtin ?? [];
    const useBuiltin = slot === 'character' && !key && (builtin.includes(activity) || builtin.includes('idle'));
    if (!key && !useBuiltin) return null;
    const cacheKey = key || `builtin:${activity}`;
    if (artCache.has(cacheKey)) return artCache.get(cacheKey);
    try {
      const result = await call('art', { slot, activity });
      const image = result?.image?.dataUrl ?? null;
      if (image) artCache.set(cacheKey, image);
      return image;
    } catch {
      return null;
    }
  }

  async function loadSnapshots() {
    try {
      const result = await call('snapshotList');
      if (result?.ok === true && Array.isArray(result.items)) view.snapshots = result.items;
    } catch { /* 列表短暂读不到时保留上次结果，不清空已显示的快照。 */ }
  }

  async function refresh() {
    if (disposed) return;
    try {
      const result = await call('state');
      if (!accept(result)) throw new Error('房间状态返回不完整。');
      loadError = null;
      refreshHint = '';
      tell('');
      await loadSnapshots();
    } catch (error) {
      if (snapshot) {
        // 已有可读快照时只提示轻微过期状态，不用失败响应覆盖画面。
        refreshHint = '刚才没能刷新，仍显示上次读到的房间。';
      } else {
        loadError = error;
      }
    }
    render();
  }

  async function write(method, payload, okText = '') {
    if (busy || !live()) return null;
    if (readOnly()) {
      tell(readOnlyMessage(), 'error');
      render();
      return null;
    }
    busy = true;
    section.setAttribute('aria-busy', 'true');
    try {
      const result = await call(method, payload);
      if (result?.ok === false) throw new Error(result.error || '宿主拒绝了这次修改。');
      if (result?.ok !== true) throw new Error('宿主没有返回结果。');
      if (accept(result)) refreshHint = '';
      tell(okText, okText ? 'ok' : '');
      return result;
    } catch (error) {
      tell(error?.message ?? '这次修改没成功。', 'error');
      return null;
    } finally {
      busy = false;
      section.setAttribute('aria-busy', 'false');
      if (!view.editing) render();
      else render({ keepFocus: true });
    }
  }

  async function tick() {
    if (!live() || busy || view.editing) return;
    const hadSnapshot = Boolean(snapshot);
    const wasReadOnly = readOnly();
    const previousTrip = `${snapshot?.trip?.mode}:${snapshot?.trip?.placeName}`;
    const previousResidence = snapshot?.place?.name;
    try {
      const result = await call('state');
      if (!accept(result)) throw new Error('房间状态返回不完整。');
      loadError = null;
      const hadRefreshHint = Boolean(refreshHint);
      refreshHint = '';
      if (!hadSnapshot || wasReadOnly !== readOnly() || hadRefreshHint
        || previousResidence !== snapshot.place?.name
        || previousTrip !== `${snapshot.trip?.mode}:${snapshot.trip?.placeName}`) {
        render();
        return;
      }
      if (refs.status) refs.status.textContent = statusOf(snapshot);
      if (refs.place) {
        const place = placeOf(snapshot);
        refs.place.textContent = place.text;
        refs.place.setAttribute('data-out', place.out ? '1' : '0');
      }
    } catch (error) {
      if (snapshot) refreshHint = '刚才没能刷新，仍显示上次读到的房间。';
      else loadError = error;
      render();
    }
  }

  const refs = {};

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const round3 = (value) => Math.round(value * 1000) / 1000;
  const roomSize = () => view.roomSize ?? (document.defaultView?.matchMedia?.(NARROW_ROOM_MEDIA)?.matches ? 'narrow' : 'wide');
  const baseSpot = (activity) => positionOf(activity, snapshot.art?.background ? 'custom' : 'cozy', roomSize());
  const placementOverride = (activity) => (view.placements ?? snapshot.placements ?? {})[activity];

  function syncRoomWidth(width) {
    if (!live() || !(width > 0)) return;
    const next = width <= NARROW_ROOM_WIDTH ? 'narrow' : 'wide';
    if (view.roomSize === next) return;
    view.roomSize = next;
    refs.syncStageSize?.();
    refs.syncPlacementInputs?.();
  }

  /** 当前活动实际站位：默认表 + `room.placements` 里的覆盖（有才用）。 */
  function effectiveSpot(activity) {
    const base = baseSpot(activity);
    const override = placementOverride(activity);
    return override ? { ...base, ...override } : base;
  }

  function placementDraft() {
    return { ...(view.placements ?? snapshot.placements ?? {}) };
  }

  /** 只把「和默认值不同」的活动写进 placements；改回默认就删掉这一条。 */
  function setPlacement(activity, next) {
    const base = baseSpot(activity);
    const draft = placementDraft();
    const same = Math.abs(next.x - base.x) < 0.0005 && Math.abs(next.y - base.y) < 0.0005
      && Math.abs(next.scale - base.scale) < 0.0005;
    if (same) delete draft[activity];
    else draft[activity] = { x: round3(next.x), y: round3(next.y), scale: round3(next.scale) };
    view.placements = draft;
  }

  function savePlacementsDraft() {
    if (readOnly()) return;
    void write('savePlacements', { placements: placementDraft(), revision: snapshot.revision }, '位置存好了。');
  }

  function hotspotDraft() {
    return (view.hotspots ?? snapshot.art?.hotspots ?? []).map((item) => ({ ...item }));
  }

  function saveHotspotsDraft() {
    if (readOnly()) return;
    void write('saveHotspots', { hotspots: hotspotDraft(), revision: snapshot.revision }, '热点存好了。');
  }

  function stagePoint(stage, event) {
    const rect = stage?.getBoundingClientRect?.();
    if (!rect?.width || !rect?.height) return null;
    return { x: clamp01((event.clientX - rect.left) / rect.width), y: clamp01((event.clientY - rect.top) / rect.height) };
  }

  function attachCharacterDrag(img, activity, moveCharacter) {
    let drag = null;
    img.addEventListener('pointerdown', (event) => {
      if (!view.dragging || busy || readOnly()) return;
      drag = { rect: img.parentNode?.getBoundingClientRect?.() ?? null };
      event.preventDefault?.();
    });
    const move = (event) => {
      if (!drag) return;
      const rect = drag.rect;
      if (!rect?.width || !rect?.height) return;
      const x = clamp01((event.clientX - rect.left) / rect.width);
      const y = clamp01((event.clientY - rect.top) / rect.height);
      const next = { x, y, scale: effectiveSpot(activity).scale };
      setPlacement(activity, next);
      moveCharacter(next);
    };
    const up = () => {
      if (!drag) return;
      drag = null;
      savePlacementsDraft();
    };
    img.addEventListener('pointermove', move);
    img.addEventListener('pointerup', up);
    img.addEventListener('pointercancel', up);
  }

  function attachHotspotDrag(node, id, stage) {
    let drag = null;
    node.addEventListener('pointerdown', (event) => {
      if (!view.dragging || busy || readOnly()) return;
      drag = true;
      event.preventDefault?.();
    });
    const move = (event) => {
      if (!drag) return;
      const point = stagePoint(stage, event);
      if (!point) return;
      view.hotspots = hotspotDraft().map((item) => (item.id === id
        ? { ...item, x: round3(point.x), y: round3(point.y) } : item));
      node.style.left = `${(point.x * 100).toFixed(2)}%`;
      node.style.top = `${(point.y * 100).toFixed(2)}%`;
    };
    const up = () => {
      if (!drag) return;
      drag = null;
      saveHotspotsDraft();
    };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
  }

  function cssRoom() {
    return el(document, 'div', { class: 'fhm-room' },
      el(document, 'div', { class: 'fhm-window' }),
      el(document, 'div', { class: 'fhm-baseboard' }),
      el(document, 'div', { class: 'fhm-sofa' }),
      el(document, 'div', { class: 'fhm-rug' }));
  }

  function renderStage() {
    const bgRef = snapshot.art?.background;
    const away = snapshot.trip?.mode === 'out';
    const stage = el(document, 'div', {
      class: 'fhm-stage',
      tabindex: '0',
      role: 'group',
      'aria-label': away ? `鱼的家，她去${snapshot.trip.placeName}逛着了，屋里这会儿空着` : `鱼的家，正在${snapshot.room.label}`,
      'data-scene': bgRef ? 'custom' : 'cozy',
      'data-editing': view.dragging && !readOnly() ? '1' : '0',
    });
    const liveStage = () => live() && stage.isConnected !== false;
    const artNotes = new Set();
    const artNoteNode = el(document, 'p', { class: 'fhm-art-fallback-note', role: 'status', hidden: true });
    const addArtNote = (text) => {
      artNotes.add(text);
      artNoteNode.textContent = [...artNotes].join(' ');
      artNoteNode.hidden = false;
    };
    const fallbackBackground = (art) => {
      if (!liveStage()) return;
      art.remove?.();
      stage.setAttribute('data-scene', 'fallback');
      if (!stage.querySelector('.fhm-room')) stage.insertBefore(cssRoom(), stage.firstChild);
      addArtNote('背景图暂时读不出来，先用房间示意。');
    };
    let narrowSource;
    if (bgRef) {
      const img = el(document, 'img', { class: 'fhm-bg', alt: '', decoding: 'async' });
      img.addEventListener('error', () => fallbackBackground(img), { once: true });
      stage.append(img);
      loadArt('background').then((src) => {
        if (src && liveStage()) img.setAttribute('src', src);
        else fallbackBackground(img);
      });
    } else {
      narrowSource = el(document, 'source', { srcset: COZY_BACKGROUND_NARROW });
      const img = el(document, 'img', { class: 'fhm-bg', alt: '', decoding: 'async' });
      const picture = el(document, 'picture', { class: 'fhm-default-art' }, narrowSource, img);
      img.addEventListener('error', () => fallbackBackground(picture), { once: true });
      stage.append(picture);
      img.setAttribute('src', COZY_BACKGROUND_WIDE);
    }

    const status = el(document, 'p', { class: 'fhm-status', text: statusOf(snapshot) });
    const place = placeOf(snapshot);
    const placeNode = el(document, 'p', { class: 'fhm-place', 'data-out': place.out ? '1' : '0', text: place.text });
    refs.status = status;
    refs.place = placeNode;
    const residenceText = snapshot.place?.name ? `住所：${snapshot.place.name}` : '去选一处住所';
    const residence = el(document, 'a', {
      class: 'fhm-residence',
      href: `#/provider/${encodeURIComponent(ctx.pageId || 'world:fun')}/outing`,
      text: residenceText,
      title: `${residenceText} · 前往出游 / 地点册`,
      'aria-label': `${residenceText}，前往出游 / 地点册`,
    });
    stage.append(el(document, 'div', { class: 'fhm-hud' }, el(document, 'strong', { text: '鱼的家' }), status, residence, placeNode));

    // 时段色罩：纯 CSS，不依赖素材；四段光由服务端算。
    stage.append(el(document, 'div', {
      class: 'fhm-light',
      'data-phase': snapshot.phase ?? 'day',
      'data-lamp': view.lightOn ? '1' : '0',
      'aria-hidden': 'true',
    }));
    if (snapshot.room.activity === 'sleeping' && !away) stage.append(el(document, 'span', { class: 'fhm-sleep', 'aria-hidden': 'true', text: 'zZz' }));
    if (away) stage.append(el(document, 'div', { class: 'fhm-away-note', role: 'status', text: `外出中 · 去${snapshot.trip.placeName}逛着了` }));

    // 画架/相框：固定位置、只读；图是用户自己选的本地图，复制进 art/。
    if (snapshot.art?.painting) {
      const frame = el(document, 'img', { class: 'fhm-painting', alt: '画架上的画', decoding: 'async' });
      const fallbackPainting = () => { frame.remove?.(); addArtNote('画架图片暂时读不出来。'); };
      frame.addEventListener('error', fallbackPainting, { once: true });
      stage.append(frame);
      loadArt('painting').then((src) => {
        if (src && live()) frame.setAttribute('src', src);
        else if (live()) fallbackPainting();
      });
    }

    const builtin = snapshot.art?.builtin ?? [];
    const hasCharacter = Boolean(snapshot.art?.characters?.[snapshot.room.activity]
      ?? snapshot.art?.characters?.idle)
      || builtin.includes(snapshot.room.activity) || builtin.includes('idle');
    const characterActivity = snapshot.room.activity;
    const characterLabel = snapshot.room.label;
    const placeSprite = (node, spot, extent = '') => {
      node.setAttribute('style', `left:${(spot.x * 100).toFixed(2)}%;bottom:${((1 - spot.y) * 100).toFixed(2)}%${extent}`);
    };
    let silhouette;
    let moveCharacter;
    const showSilhouette = () => {
      if (silhouette) return;
      silhouette = el(document, 'div', {
        class: 'fhm-char-fallback', role: 'img', 'aria-label': `鱼在家的样子：${characterLabel}`,
      });
      placeSprite(silhouette, effectiveSpot(characterActivity));
      stage.append(silhouette);
    };
    if (!away && hasCharacter) {
      const shadow = el(document, 'div', {
        class: 'fhm-char-shadow',
        'aria-hidden': 'true',
      });
      const char = el(document, 'img', {
        class: 'fhm-char',
        alt: `鱼在家的样子：${characterLabel}`,
        decoding: 'async',
      });
      moveCharacter = (spot) => {
        placeSprite(char, spot, `;height:${(spot.scale * 100).toFixed(2)}%`);
        placeSprite(shadow, spot, `;width:${(spot.scale * 62).toFixed(2)}%`);
      };
      const fallbackCharacter = () => {
        if (!liveStage()) return;
        char.remove?.();
        shadow.remove?.();
        moveCharacter = null;
        showSilhouette();
        addArtNote('角色插画暂时读不出来，先显示剪影。');
      };
      char.addEventListener('load', () => {
        if (!liveStage() || char.parentNode !== stage) return;
        // 接触阴影只在图片确实 load 后出现，避免图没加载时留下孤零零的黑影。
        stage.insertBefore(shadow, char);
        attachCharacterDrag(char, characterActivity, moveCharacter);
      }, { once: true });
      char.addEventListener('error', fallbackCharacter, { once: true });
      stage.append(char);
      loadArt('character', characterActivity).then((src) => {
        if (src && liveStage()) char.setAttribute('src', src);
        else fallbackCharacter();
      });
    } else if (!away) {
      showSilhouette();
    }

    // 前景层：可选图，叠在角色前面。
    if (snapshot.art?.foreground) {
      const front = el(document, 'img', { class: 'fhm-foreground', alt: '', decoding: 'async' });
      const fallbackForeground = () => { front.remove?.(); addArtNote('前景图片暂时读不出来。'); };
      front.addEventListener('error', fallbackForeground, { once: true });
      stage.append(front);
      loadArt('foreground').then((src) => {
        if (src && live()) front.setAttribute('src', src);
        else if (live()) fallbackForeground();
      });
    }

    // 热点：按钮可 Tab、Enter 打开；布置态可拖。点开是只读气泡（家具名 + 那一句）。
    const spotBubbles = [];
    for (const item of snapshot.art?.hotspots ?? []) {
      const bubble = el(document, 'span', {
        class: 'fhm-spot-bubble',
        hidden: true,
        text: `${item.label || item.id}${item.note ? `：${item.note}` : ''}`,
        style: `left:${(item.x * 100).toFixed(2)}%;top:${(item.y * 100).toFixed(2)}%`,
      });
      spotBubbles.push(bubble);
      const dot = el(document, 'button', {
        type: 'button',
        class: 'fhm-spot',
        'aria-label': `房间热点：${item.label || item.id}`,
        title: item.label || item.id,
        text: '·',
        style: `left:${(item.x * 100).toFixed(2)}%;top:${(item.y * 100).toFixed(2)}%`,
        onclick: () => {
          if (view.dragging && !readOnly()) return;
          const open = bubble.hidden;
          for (const other of spotBubbles) other.hidden = true;
          bubble.hidden = !open;
        },
      });
      stage.append(dot, bubble);
      attachHotspotDrag(dot, item.id, stage);
    }

    if (snapshot.room.note) stage.append(el(document, 'p', { class: 'fhm-note', text: snapshot.room.note }));

    // 只显示玩家已保存到固定槽位的纪念品；点击气泡仅展开只读说明。
    const bubbles = [];
    for (const slot of HOME_SLOTS) {
      const item = snapshot.keepsakeSlots?.[slot.id];
      if (!item) continue;
      const left = slot.left;
      const top = slot.top;
      const bubble = el(document, 'span', {
        class: 'fhm-keepsake-bubble',
        hidden: true,
        text: `${slot.label}：${item.name} · 来自${item.placeName}${monthDay(item.day) ? ` · ${monthDay(item.day)}` : ''}`,
        style: `left:${left}%;top:${top}%`,
      });
      bubbles.push(bubble);
      stage.append(el(document, 'button', {
        type: 'button',
        class: 'fhm-keepsake',
        'aria-label': `${slot.label}：${item.name}，来自${item.placeName}`,
        title: `${item.name} · 来自${item.placeName}`,
        text: slot.icon,
        style: `left:${left}%;top:${top}%`,
        onclick: () => {
          const open = bubble.hidden;
          for (const other of bubbles) other.hidden = true;
          bubble.hidden = !open;
        },
      }), bubble);
    }
    stage.append(renderWishSticker());
    refs.stage = stage;
    stage.addEventListener('click', (event) => {
      if (view.editing || away || ['fhm-spot', 'fhm-keepsake'].includes(event.target?.className)) return;
      const lines = { idle: ['今天慢慢来呀。', '这里好舒服。'], reading: ['这页写得真好。', '陪我看一会儿嘛。'], sleeping: ['呼……再睡五分钟。', '梦里也有你。'], painting: ['要不要看看我画的？', '颜色刚刚好。'] };
      const choices = lines[snapshot.room.activity] ?? ['你来啦。', '陪我坐一会儿吧。'];
      const bubble = el(document, 'span', { class: 'fhm-dialogue', role: 'status', text: choices[Math.floor(Math.random() * choices.length)] });
      stage.querySelector('.fhm-dialogue')?.remove(); stage.append(bubble);
      const timer = setTimeout(() => { transientTimers.delete(timer); bubble.remove(); }, 3200);
      transientTimers.add(timer);
    });
    refs.syncStageSize = () => {
      const size = roomSize();
      stage.setAttribute('data-room-size', size);
      narrowSource?.setAttribute('media', view.roomSize === null ? NARROW_ROOM_MEDIA : size === 'narrow' ? 'all' : 'not all');
      const spot = effectiveSpot(characterActivity);
      moveCharacter?.(spot);
      if (silhouette) placeSprite(silhouette, spot);
    };
    refs.syncStageSize();
    return el(document, 'div', { class: 'fhm-stage-wrap' }, stage,
      away ? el(document, 'div', { class: 'fhm-away-note' }, createBanner(
        `她去「${snapshot.trip.placeName}」逛着了，屋里这会儿空着；去「自己去逛」看看`, 'warm', document)) : null, artNoteNode);
  }

  function renderActions() {
    const row = el(document, 'div', { class: 'fhm-actions', role: 'group', 'aria-label': '房间布置工具' },
      el(document, 'button', {
        type: 'button',
        text: view.dragging ? '结束拖动微调' : '拖动微调模式',
        disabled: busy || readOnly(),
        'aria-pressed': view.dragging ? 'true' : 'false',
        onclick: () => {
          if (readOnly()) return;
          view.dragging = !view.dragging;
          view.editing = false;
          render();
        },
      }), el(document, 'span', { class: 'fhm-fine', text: '背景 · 画架 · 姿势素材' }));
    return row;
  }

  function renderDock() {
    const dock = el(document, 'nav', { class: 'fhm-dock', 'aria-label': '房间快捷操作' });
    const poses = el(document, 'div', { class: 'fhm-pose-pop', hidden: !view.posesMenu, role: 'group', 'aria-label': '选择姿势' });
    for (const activity of snapshot.activities) poses.append(el(document, 'button', {
      type: 'button', class: 'fhm-chip', 'aria-pressed': activity.id === snapshot.room.activity ? 'true' : 'false',
      disabled: readOnly() || busy,
      onclick: () => { view.posesMenu = false; if (activity.id !== snapshot.room.activity) void write('setActivity', { activity: activity.id, revision: snapshot.revision }, `换成「${activity.label}」了。`); else render(); },
    }, activity.label));
    refs.chips = poses;
    dock.append(poses,
      el(document, 'button', { type: 'button', class: 'fhm-dock-pose', disabled: readOnly() || busy, 'aria-expanded': view.posesMenu ? 'true' : 'false', onclick: () => { view.posesMenu = !view.posesMenu; render(); } }, `姿势 · ${snapshot.room.label}`),
      el(document, 'button', { type: 'button', 'aria-pressed': view.lightOn ? 'true' : 'false', onclick: () => { view.lightOn = !view.lightOn; render(); } }, view.lightOn ? '留盏暖灯' : '自然时段光'),
      el(document, 'button', { type: 'button', onclick: () => { view.memoOpen = !view.memoOpen; render(); } }, '记一笔'),
      el(document, 'button', { type: 'button', disabled: busy, 'aria-haspopup': 'dialog', 'aria-expanded': view.editing ? 'true' : 'false', 'aria-controls': 'fhm-decorate', onclick: () => { view.editing = true; view.noteDraft ??= snapshot.room.note; view.placements ??= { ...(snapshot.placements ?? {}) }; view.hotspots ??= (snapshot.art?.hotspots ?? []).map((item) => ({ ...item })); render(); refs.tools?.querySelector('button')?.focus(); } }, '装修房间'));
    return dock;
  }

  async function upload(kind, activity, input) {
    if (readOnly()) return;
    const file = input?.files?.[0];
    if (!file) return;
    input.value = '';
    try {
      const dataUrl = await pictureData(file, MAX_IMAGE_BYTES, document.defaultView?.FileReader ?? globalThis.FileReader);
      if (kind === 'background') await write('setBackground', { dataUrl, revision: snapshot.revision }, '背景换好了。');
      else if (kind === 'foreground') await write('setForeground', { dataUrl, revision: snapshot.revision }, '前景换好了。');
      else await write('setCharacter', { activity, dataUrl, revision: snapshot.revision }, '这张图换好了。');
    } catch (error) {
      tell(error?.message ?? '这张图没读出来。', 'error');
      render();
    }
  }

  /**
   * 批量导入：一次选多张，按文件名分拣，串行写（每次带最新 revision）。
   * 单张失败只跳过并汇总，不中断其余文件；认不出的进「未使用」，不上传。
   */
  async function importMany(input) {
    if (readOnly()) return;
    const files = [...(input?.files ?? [])];
    input.value = '';
    if (!files.length) return;
    const placed = [];
    const unused = [];
    const failed = [];
    for (const file of files) {
      const slot = classifyHomeFile(file.name);
      if (!slot) { unused.push(file.name); continue; }
      try {
        const dataUrl = await pictureData(file, MAX_IMAGE_BYTES, document.defaultView?.FileReader ?? globalThis.FileReader);
        const result = slot.kind === 'background'
          ? await write('setBackground', { dataUrl, revision: snapshot.revision }, '')
          : await write('setCharacter', { activity: slot.activity, dataUrl, revision: snapshot.revision }, '');
        if (result) placed.push(file.name);
        else failed.push(file.name);
      } catch {
        failed.push(file.name);
      }
    }
    view.batch = { placed, unused, failed };
    const bits = [`批量导入 ${files.length} 张：${placed.length} 张已就位`];
    if (unused.length) bits.push(`${unused.length} 张未使用（${unused.join('、')}）`);
    if (failed.length) bits.push(`${failed.length} 张失败（${failed.join('、')}）`);
    tell(bits.join('；') + '。', failed.length ? 'error' : 'ok');
    render();
  }

  async function choosePainting() {
    if (readOnly()) return;
    if (typeof ctx.pickPath !== 'function') {
      tell('这个宿主不支持选本地图片。', 'error');
      render();
      return;
    }
    try {
      // 宿主的 pickPath 必须带 kind：Coo 校验 kind 只能是 file 或 directory，缺了直接 400。
      const picked = await ctx.pickPath({ kind: 'file', title: '选一张图挂到画架', extensions: PICKER_EXTENSIONS });
      const path = typeof picked === 'string' ? picked : (picked?.path ?? picked?.filePath ?? '');
      if (!path) return;
      await write('setPainting', { path, revision: snapshot.revision }, '挂到画架上了。');
    } catch (error) {
      tell(error?.message ?? '这张图没选成。', 'error');
      render();
    }
  }

  async function saveSnapshotNow() {
    if (readOnly()) return;
    const result = await write('snapshotSave', {}, '快照存好了。');
    if (result) await loadSnapshots();
    render();
  }

  async function removeSnapshotNow(id) {
    if (readOnly()) return;
    const result = await write('snapshotRemove', { id }, '快照删掉了。');
    if (result) await loadSnapshots();
    render();
  }

  function downloadJson(data) {
    const text = JSON.stringify(data, null, 2);
    try {
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'fish-home-export.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL?.(url), 0);
      tell('备份已导出；换设备时需要重新导入图片。', 'ok');
    } catch {
      view.exportText = text;
      tell('浏览器不给下载，备份内容放进下面的文本框了。', '');
    }
    render();
  }

  async function exportBackup() {
    try {
      const result = await call('exportRoom');
      if (result?.ok !== true) throw new Error(result?.error ?? '导出失败。');
      downloadJson(result);
    } catch (error) {
      tell(error?.message ?? '导出失败。', 'error');
      render();
    }
  }

  async function importBackup(input) {
    if (readOnly() || busy || !live()) return;
    const file = input?.files?.[0];
    if (!file) return;
    input.value = '';
    try {
      const text = await new Promise((resolve, reject) => {
        const Reader = document.defaultView?.FileReader ?? globalThis.FileReader;
        if (!Reader) { reject(new Error('这个环境读不了文件。')); return; }
        const reader = new Reader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(reader.error ?? new Error('读不了这个文件。'));
        reader.readAsText(file);
      });
      let data;
      try { data = JSON.parse(text); } catch { throw new Error('这不是一份备份 JSON。'); }
      if (readOnly() || busy || !live()) return;
      const occupied = snapshot.revision > 0 || snapshot.room?.note || snapshot.room?.plan
        || snapshot.art?.background || snapshot.art?.foreground || snapshot.art?.painting
        || Object.values(snapshot.art?.characters ?? {}).some(Boolean) || snapshot.art?.hotspots?.length
        || Object.keys(snapshot.placements ?? {}).length || view.snapshots.length;
      if (occupied) {
        const confirm = document.defaultView?.confirm ?? globalThis.confirm;
        if (typeof confirm !== 'function') throw new Error('这个环境无法确认覆盖，请在支持确认弹窗的宿主中导入备份。');
        if (!confirm.call(document.defaultView, '导入备份会覆盖当前房间布局、备注与画架引用（已保存快照也会按备份替换），确定继续？')) return;
      }
      const result = await write('importRoom', { data, replace: true }, '导入完成。');
      if (result) {
        view.noteDraft = null;
        view.planDraft = null;
        view.placements = null;
        view.hotspots = null;
        if (!accept(result)) accept(await call('state'));
        await loadSnapshots();
        render();
      }
    } catch (error) {
      tell(error?.message ?? '导入失败。', 'error');
      render();
    }
  }

  function snapshotWhen(at) {
    if (!Number.isFinite(at)) return '';
    const date = new Date(at);
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getMonth() + 1} 月 ${date.getDate()} 日 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function renderSnapshots() {
    const box = el(document, 'div', { class: 'fhm-snaps' },
      el(document, 'div', { class: 'fhm-snaps-head' },
        el(document, 'span', { class: 'fhm-plan-label', text: '快照' }),
        el(document, 'button', { type: 'button', text: '存快照', disabled: readOnly() || busy, onclick: () => { void saveSnapshotNow(); } })),
      el(document, 'p', { class: 'fhm-fine', text: '只记这一刻的房间配置；换设备需重新导入图片，删快照不影响当前房间。' }));
    if (!view.snapshots.length) {
      box.append(el(document, 'p', { class: 'fhm-deps-empty', text: '还没有快照。' }));
    } else {
      for (const item of view.snapshots) {
        box.append(el(document, 'div', { class: 'fhm-snap-row' },
          el(document, 'span', { class: 'fhm-snap-main', text: `${snapshotWhen(item.at)} · ${item.label || '发呆'}${item.note ? ` · ${item.note}` : ''}` }),
          item.missing ? el(document, 'span', { class: 'fhm-snap-missing', text: '这张图不在了' }) : null,
          el(document, 'button', {
            type: 'button',
            text: '删除',
            disabled: readOnly() || busy,
            'aria-label': `删除快照 ${item.id}`,
            onclick: () => { void removeSnapshotNow(item.id); },
          })));
      }
    }
    return box;
  }

  function renderBackup() {
    const box = el(document, 'div', { class: 'fhm-dress-section fhm-backup' },
      el(document, 'h4', { text: '房间备份' }),
      el(document, 'p', { class: 'fhm-dress-note', text: '备份保存房间配置与快照；换设备需重新导入图片。' }));
    box.append(el(document, 'div', { class: 'fhm-row-actions' },
      el(document, 'button', { type: 'button', text: '导出备份', onclick: () => { void exportBackup(); } }),
      el(document, 'label', { class: 'fhm-import' }, '导入备份',
        el(document, 'input', {
          type: 'file', accept: '.json,application/json', 'aria-label': '导入房间备份', disabled: readOnly() || busy,
          onchange: (event) => { void importBackup(event.target); },
        }))));
    if (view.exportText) {
      const out = el(document, 'textarea', { readonly: '', rows: '3', 'aria-label': '导出内容' });
      out.value = view.exportText;
      box.append(out);
    }
    return box;
  }

  function renderDress() {
    if (!view.editing) return null;
    const box = el(document, 'div', { class: 'fhm-dress', id: 'fhm-dress', 'aria-disabled': readOnly() ? 'true' : null },
      el(document, 'h3', { text: '布置房间' }),
      el(document, 'p', {
        class: 'fhm-dress-note',
        text: '不上传就用内置房间和十张 Q 版立绘。自传背景推荐 1920×1080；角色图建议同一画布、底边对齐。单张不超过 8 MiB，支持 PNG / JPG / WebP / GIF。批量导入：bg-* 是背景、ch-idle* 是待机、act-<活动>* 是对应姿势；chibi-* 已内置，无需导入。',
      }));

    const bgRow = el(document, 'div', { class: 'fhm-row' },
      el(document, 'span', { class: 'fhm-row-name', text: '房间背景' }),
      el(document, 'input', { type: 'file', accept: ACCEPT, 'aria-label': '选择房间背景' , onchange: (event) => { void upload('background', '', event.target); } }),
      el(document, 'span', { class: 'fhm-row-name', text: snapshot.art?.background ? '已设置' : '内置房间' }),
      el(document, 'button', {
        type: 'button',
        text: '清空',
        disabled: !snapshot.art?.background || busy,
        'aria-label': '清空房间背景',
        onclick: () => { void write('clearBackground', { revision: snapshot.revision }, '已换回内置房间。'); },
      }));
    box.append(bgRow);

    box.append(el(document, 'div', { class: 'fhm-row' },
      el(document, 'span', { class: 'fhm-row-name', text: '前景层（可选）' }),
      el(document, 'input', {
        type: 'file', accept: ACCEPT, 'aria-label': '选择前景层图片',
        onchange: (event) => { void upload('foreground', '', event.target); },
      }),
      el(document, 'span', { class: 'fhm-row-name', text: snapshot.art?.foreground ? '已设置' : '未设置' }),
      el(document, 'button', {
        type: 'button',
        text: '清空',
        disabled: !snapshot.art?.foreground || busy,
        'aria-label': '清空前景层图片',
        onclick: () => { void write('clearForeground', { revision: snapshot.revision }, '前景清掉了。'); },
      })));

    box.append(el(document, 'div', { class: 'fhm-row' },
      el(document, 'span', { class: 'fhm-row-name', text: '画架 / 相框' }),
      el(document, 'button', {
        type: 'button', text: '选一张本地图', 'aria-label': '选一张本地图挂到画架',
        onclick: () => { void choosePainting(); },
      }),
      el(document, 'span', { class: 'fhm-row-name', text: snapshot.art?.painting ? '已设置' : '未设置' }),
      el(document, 'button', {
        type: 'button', text: '清空',
        disabled: !snapshot.art?.painting || busy,
        'aria-label': '清空画架图片',
        onclick: () => { void write('clearPainting', { revision: snapshot.revision }, '画架清空了。'); },
      })));
    box.append(el(document, 'div', { class: 'fhm-row fhm-batch' },
      el(document, 'span', { class: 'fhm-row-name', text: '批量导入' }),
      el(document, 'input', {
        type: 'file',
        multiple: '',
        accept: ACCEPT,
        'aria-label': '批量导入房间素材',
        onchange: (event) => { void importMany(event.target); },
      })));
    if (view.batch) {
      const bits = [`已就位 ${view.batch.placed.length} 张`];
      if (view.batch.unused.length) bits.push(`未使用：${view.batch.unused.join('、')}`);
      if (view.batch.failed.length) bits.push(`失败：${view.batch.failed.join('、')}`);
      box.append(el(document, 'p', { class: 'fhm-batch-result', text: bits.join('；') }));
    }

    const poses = el(document, 'details', { class: 'fhm-dress-section fhm-poses' },
      el(document, 'summary', { text: '10 个姿势上传' }));
    poses.open = view.posesOpen;
    refs.poses = poses;
    for (const activity of snapshot.activities) {
      const has = Boolean(snapshot.art?.characters?.[activity.id]);
      const usingBuiltin = !has && ((snapshot.art?.builtin ?? []).includes(activity.id)
        || (snapshot.art?.builtin ?? []).includes('idle'));
      poses.append(el(document, 'div', { class: 'fhm-row' },
        el(document, 'span', { class: 'fhm-row-name', text: activity.label }),
        el(document, 'input', {
          type: 'file',
          accept: ACCEPT,
          'aria-label': `选择「${activity.label}」的角色图`,
          onchange: (event) => { void upload('character', activity.id, event.target); },
        }),
        el(document, 'span', { class: 'fhm-row-name', text: has ? '已设置' : (usingBuiltin ? '内置 Q 版' : '未设置') }),
        el(document, 'button', {
          type: 'button',
          text: '清空',
          disabled: !has || busy,
          'aria-label': `清空「${activity.label}」的角色图`,
          onclick: () => { void write('clearCharacter', { activity: activity.id, revision: snapshot.revision }, '这张图清掉了。'); },
        })));
    }
    box.append(poses);
    return box;
  }

  function renderPositions() {
    const box = el(document, 'div', { class: 'fhm-position-tools' }, renderActions());
    const hotspotList = view.hotspots ?? snapshot.art?.hotspots ?? [];
    const spotRows = hotspotList.map((item) => {
      const label = el(document, 'input', { type: 'text', maxlength: '24', 'aria-label': '热点名称' });
      label.value = item.label ?? '';
      label.addEventListener('input', () => { item.label = label.value; });
      const noteInput = el(document, 'input', { type: 'text', maxlength: '60', 'aria-label': '热点那句话' });
      noteInput.value = item.note ?? '';
      noteInput.addEventListener('input', () => { item.note = noteInput.value; });
      return el(document, 'div', { class: 'fhm-hotspot-row' }, label, noteInput,
        el(document, 'button', {
          type: 'button',
          text: '删除',
          disabled: readOnly() || busy,
          'aria-label': `删除热点 ${item.label || item.id}`,
          onclick: () => {
            view.hotspots = hotspotList.filter((row) => row.id !== item.id);
            render();
          },
        }));
    });
    const spotSection = el(document, 'div', { class: 'fhm-dress-section' },
      el(document, 'h4', { text: '热点' }),
      el(document, 'p', { class: 'fhm-dress-note', text: '家具名 + 一句说明；点画面上的圆点能看，布置时能拖；最多 12 个。' }),
      ...spotRows,
      el(document, 'div', { class: 'fhm-row-actions' },
        el(document, 'button', {
          type: 'button',
          text: '添加热点',
          disabled: hotspotList.length >= 12 || busy,
          onclick: () => {
            const list = hotspotList;
            let n = 1;
            const ids = new Set(list.map((row) => row.id));
            while (ids.has(`spot-${n}`)) n += 1;
            view.hotspots = [...list, { id: `spot-${n}`, x: 0.5, y: 0.5, label: '新热点', note: '' }];
            render();
          },
        }),
        el(document, 'button', {
          type: 'button',
          text: '保存热点',
          disabled: readOnly() || busy,
          onclick: () => { saveHotspotsDraft(); },
        })));
    box.append(spotSection);

    // ---- 位置微调：每个活动可改 x/y/scale；只存和默认值不同的 ----
    const syncInputs = [];
    const placementRows = snapshot.activities.map((activity) => {
      const current = effectiveSpot(activity.id);
      const makeNumber = (key, value, min, max, step) => {
        const input = el(document, 'input', {
          type: 'number', min: String(min), max: String(max), step: String(step),
          'aria-label': `「${activity.label}」${key}`,
        });
        input.value = String(value);
        return input;
      };
      const x = makeNumber('x', current.x, 0, 1, 0.001);
      const y = makeNumber('y', current.y, 0, 1, 0.001);
      const scale = makeNumber('scale', current.scale, 0.1, 2, 0.001);
      syncInputs.push(() => {
        if (placementOverride(activity.id)) return;
        const next = baseSpot(activity.id);
        x.value = String(next.x);
        y.value = String(next.y);
        scale.value = String(next.scale);
      });
      const update = () => {
        const next = { x: Number(x.value), y: Number(y.value), scale: Number(scale.value) };
        if (!Number.isFinite(next.x) || !Number.isFinite(next.y) || !Number.isFinite(next.scale)) return;
        setPlacement(activity.id, next);
      };
      x.addEventListener('input', update);
      y.addEventListener('input', update);
      scale.addEventListener('input', update);
      return el(document, 'div', { class: 'fhm-place-row' },
        el(document, 'span', { class: 'fhm-row-name', text: activity.label }),
        x, y, scale,
        el(document, 'button', {
          type: 'button',
          text: '还原',
          'aria-label': `还原「${activity.label}」的位置`,
          onclick: () => {
            const draft = placementDraft();
            delete draft[activity.id];
            view.placements = draft;
            render();
          },
        }));
    });
    refs.syncPlacementInputs = () => syncInputs.forEach((sync) => sync());
    const placeSection = el(document, 'details', { class: 'fhm-dress-section fhm-placements' },
      el(document, 'summary', { text: '位置微调' }),
      el(document, 'p', { class: 'fhm-dress-note', text: 'x / y / 缩放（x、y 是 0–1，缩放 0.1–2）。也可以直接在画面上拖角色。只保存和默认站位不同的。' }),
      ...placementRows,
      el(document, 'div', { class: 'fhm-row-actions' },
        el(document, 'button', {
          type: 'button',
          text: '全部还原',
          onclick: () => { view.placements = {}; render(); },
        }),
        el(document, 'button', {
          type: 'button',
          text: '保存位置',
          disabled: readOnly() || busy,
          onclick: () => { savePlacementsDraft(); },
        })));
    placeSection.open = view.placementsOpen;
    refs.placements = placeSection;
    box.append(placeSection);
    return box;
  }

  function renderNote() {
    const note = el(document, 'textarea', {
      maxlength: '120',
      placeholder: '一句房间里的备注，比如「在沙发上翻一本旧书」',
      'aria-label': '房间备注',
    });
    note.value = view.noteDraft ?? snapshot.room.note;
    note.addEventListener('input', () => { view.noteDraft = note.value; });
    return el(document, 'div', { class: 'fhm-note-form' }, note,
      el(document, 'button', {
        type: 'button',
        text: '保存备注',
        disabled: readOnly() || busy,
        onclick: () => {
          void write('setNote', { note: note.value, revision: snapshot.revision }, '备注记下了。').then(() => {
            view.noteDraft = null;
          });
        },
      }));
  }

  function renderReset() {
    return el(document, 'button', {
        type: 'button', text: '恢复默认', disabled: readOnly() || busy,
        onclick: () => {
          if (typeof globalThis.confirm === 'function' && !globalThis.confirm('把活动、备注、热点和位置恢复默认？活动会改回「随时段变」，已上传的图片会保留。')) return;
          void write('resetRoom', { revision: snapshot.revision }, '已恢复默认。');
        },
      });
  }

  async function copyPending() {
    const text = snapshot.pendingLine;
    if (!text) return;
    try {
      const clipboard = document.defaultView?.navigator?.clipboard ?? globalThis.navigator?.clipboard;
      if (!clipboard?.writeText) throw new Error('no clipboard');
      await clipboard.writeText(text);
      view.copyFallback = '';
      tell('已复制「待记一条」。', 'ok');
    } catch {
      // 拿不到剪贴板（无权限 / 宿主没给）就退回只读文本框，不假装复制成功。
      view.copyFallback = text;
      tell('剪贴板用不了，这行可以直接选中复制。', '');
    }
    render();
  }

  function renderPending() {
    if (!snapshot.pendingLine) return null;
    const row = el(document, 'div', { class: 'fhm-pending' },
      el(document, 'span', { class: 'fhm-pending-label', text: '待记一条' }),
      el(document, 'span', { class: 'fhm-pending-text', text: snapshot.pendingLine }),
      el(document, 'button', { type: 'button', text: '记一笔', onclick: () => { void copyPending(); } }),
      el(document, 'span', { class: 'fhm-fine', text: '只复制文本，不会自动记录' }));
    if (view.copyFallback) {
      const box = el(document, 'textarea', { readonly: '', rows: '1', 'aria-label': '待记一条文本' });
      box.value = view.copyFallback;
      row.append(box);
    }
    return row;
  }

  function renderEntry() {
    const nodes = [];
    if (snapshot.resume) {
      const r = snapshot.resume;
      nodes.push(el(document, 'div', { class: 'fhm-draft' },
        el(document, 'p', {
          class: 'fhm-draft-text',
          text: `还留着一趟 · ${r.placeName}（逛了 ${r.visited}/${r.total}）`,
        }),
        el(document, 'button', {
          type: 'button',
          text: '继续',
          disabled: readOnly() || busy,
          onclick: () => { void write('resume', { id: r.id }, '接着逛这趟。'); },
        }),
        el(document, 'span', { class: 'fhm-fine', text: '只接着逛；回不回家由你决定' })));
    }
    return nodes;
  }

  function renderPlan() {
    const plan = el(document, 'textarea', {
      maxlength: '60',
      rows: '1',
      placeholder: '今天想做什么？写一句，比如「想读半小时书」',
      'aria-label': '今天想做什么',
      disabled: readOnly() || busy,
    });
    plan.value = view.planDraft ?? snapshot.room.plan ?? '';
    plan.addEventListener('input', () => { view.planDraft = plan.value; });
    return el(document, 'div', { class: 'fhm-plan' },
      el(document, 'span', { class: 'fhm-plan-label', text: '今天想做什么' }),
      plan,
      el(document, 'button', {
        type: 'button',
        text: '保存',
        disabled: readOnly() || busy,
        onclick: () => {
          void write('setPlan', { plan: plan.value, revision: snapshot.revision }).then((result) => {
            if (result) { view.planDraft = null; render(); }
          });
        },
      }),
      el(document, 'span', { class: 'fhm-fine', text: '只显示你写的，不会自动变成她做过的事' }));
  }

  function renderKeepsakes() {
    const items = snapshot.keepsakes ?? [];
    const controls = HOME_SLOTS.map((slot) => {
      const current = snapshot.keepsakeSlots?.[slot.id];
      const selected = current ? items.findIndex((item) => item.name === current.name && item.placeName === current.placeName && item.day === current.day) : -1;
      const select = el(document, 'select', { 'aria-label': `${slot.label}纪念品`, disabled: readOnly() || busy });
      select.append(el(document, 'option', { value: '', text: '先不摆' }));
      items.forEach((item, index) => select.append(el(document, 'option', {
        value: String(index), text: `${item.name} · ${item.placeName}`, selected: index === selected,
      })));
      return { slot, select };
    });
    return el(document, 'div', { class: 'fhm-plan' },
      el(document, 'span', { class: 'fhm-plan-label', text: '纪念品摆件（最多 3 件）' }),
      ...controls.map(({ slot, select }) => el(document, 'label', {}, `${slot.label} `, select)),
      el(document, 'button', {
        type: 'button', text: '保存摆放', disabled: readOnly() || busy,
        onclick: () => {
          const slots = {};
          for (const { slot, select } of controls) {
            if (select.value !== '') {
              const item = items[Number(select.value)];
              if (item) slots[slot.id] = { name: item.name, placeName: item.placeName, day: item.day ?? '' };
            }
          }
          void write('setKeepsakeSlots', { slots, revision: snapshot.revision }, '摆件放好了。');
        },
      }),
      el(document, 'span', { class: 'fhm-fine', text: '固定窗台、书桌、矮柜；可随时清空，不支持拖动。' }));
  }

  function renderWish({ closeOnSave = false } = {}) {
    const input = el(document, 'textarea', {
      maxlength: '40', rows: '1', placeholder: '写一条小心愿（最多 40 字）',
      'aria-label': '当前小心愿', disabled: readOnly() || busy,
    });
    input.value = view.wishDraft ?? snapshot.wish ?? '';
    input.addEventListener('input', () => { view.wishDraft = input.value; });
    return el(document, 'div', { class: 'fhm-plan' }, input,
      el(document, 'button', {
        type: 'button', text: '保存心愿', disabled: readOnly() || busy,
        onclick: () => void write('setWish', { wish: input.value, revision: snapshot.revision }, '小心愿记下了。').then((result) => {
          if (result) {
            view.wishDraft = null;
            if (closeOnSave) view.wishOpen = false;
            render();
            if (closeOnSave) refs.wishSticker?.focus?.();
          }
        }),
      }),
      el(document, 'button', {
        type: 'button', text: '清除', disabled: readOnly() || busy || !snapshot.wish,
        onclick: () => void write('setWish', { wish: '', revision: snapshot.revision }, '小心愿清除了。').then((result) => {
          if (result) { view.wishDraft = null; render(); }
        }),
      }));
  }

  function renderWishSticker() {
    const wish = snapshot.wish || '';
    refs.wishSticker = null;
    if (!view.wishOpen) {
      refs.wishSticker = el(document, 'button', {
        type: 'button', class: 'fhm-wish-sticker',
        'aria-label': wish ? `小心愿：${wish}，点击编辑` : '写一条小心愿',
        disabled: readOnly(),
        onclick: () => { view.wishDraft = null; view.wishOpen = true; render(); },
      }, wish || '写一条小心愿…');
      return refs.wishSticker;
    }
    const close = () => {
      view.wishDraft = null;
      view.wishOpen = false;
      render();
      refs.wishSticker?.focus?.();
    };
    return el(document, 'div', {
      class: 'fhm-wish-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': '编辑小心愿',
    }, renderWish({ closeOnSave: true }), el(document, 'button', { type: 'button', text: '取消', onclick: close }));
  }

  function renderDecorate() {
    const tools = el(document, 'section', { id: 'fhm-decorate', class: 'fhm-tools fhm-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': '装修房间', hidden: !view.editing });
    refs.tools = tools;
    if (!view.editing) return tools;
    const close = () => { view.editing = false; render(); refs.decorateButton?.focus(); };
    tools.append(el(document, 'div', { class: 'fhm-dialog-head' },
      el(document, 'h3', { text: '装修房间' }),
      el(document, 'button', { type: 'button', text: '关闭装修', onclick: close })));
    const labels = ['摆件与心愿', '换装与位置', '快照与备份'];
    const tabs = el(document, 'div', { class: 'fhm-dialog-tabs', role: 'tablist', 'aria-label': '装修分类' });
    labels.forEach((label, index) => {
      const select = () => {
        view.decorateTab = label;
        render();
        Array.from(refs.tools.querySelectorAll('button')).find((button) => button.getAttribute('role') === 'tab' && button.textContent === label)?.focus();
      };
      tabs.append(el(document, 'button', {
        type: 'button', id: `fhm-decorate-tab-${index}`, role: 'tab', text: label,
        'aria-selected': view.decorateTab === label ? 'true' : 'false',
        'aria-controls': 'fhm-decorate-panel', tabindex: view.decorateTab === label ? '0' : '-1',
        onclick: select,
        onkeydown: (event) => {
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2
            : event.key === 'ArrowRight' ? (index + 1) % 3 : event.key === 'ArrowLeft' ? (index + 2) % 3 : null;
          if (next === null) return;
          event.preventDefault();
          view.decorateTab = labels[next];
          render();
          Array.from(refs.tools.querySelectorAll('button')).find((button) => button.getAttribute('role') === 'tab' && button.textContent === labels[next])?.focus();
        },
      }));
    });
    const panel = el(document, 'div', { id: 'fhm-decorate-panel', role: 'tabpanel', 'aria-labelledby': `fhm-decorate-tab-${labels.indexOf(view.decorateTab)}` });
    if (view.decorateTab === labels[0]) panel.append(...[renderKeepsakes(), renderWish(), renderNote(), renderPlan(), renderPending()].filter(Boolean));
    else if (view.decorateTab === labels[1]) panel.append(renderDress(), renderPositions());
    else panel.append(renderSnapshots(), renderBackup(), renderReset());
    if (readOnly()) {
      for (const control of panel.querySelectorAll('input,button,textarea,select')) {
        if (control.textContent === '导出备份' || control.textContent === '记一笔' || control.getAttribute('readonly') !== null) continue;
        control.disabled = true;
        control.setAttribute('disabled', 'true');
      }
    }
    tools.append(tabs, panel);
    tools.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
    return tools;
  }

  function render() {
    if (disposed) return;
    const head = el(document, 'header', { class: 'fhm-head' },
      el(document, 'div', {},
        el(document, 'h2', { class: 'fhm-title', text: '鱼的家' }),
        el(document, 'p', { class: 'fhm-sub', text: '留一盏灯，陪她慢慢过今天。' })),
      snapshot ? createBadge(snapshot.trip?.mode === 'out' ? '出门逛逛' : '此刻的房间', 'neutral', document) : null);

    if (!snapshot) {
      const message = loadError?.message ?? '房间暂时读不出来。';
      const errorCard = el(document, 'div', { class: 'fhm-error-card', role: 'alert' },
        el(document, 'span', { class: 'fhm-error-icon', 'aria-hidden': 'true', text: '!' }),
        el(document, 'p', { text: message }),
        el(document, 'button', { type: 'button', text: '重试', disabled: busy, onclick: () => { void refresh(); } }));
      const errorState = el(document, 'div', { class: 'fhm-error-state' }, errorCard);
      section.replaceChildren(style, head, errorState);
      section.setAttribute('aria-busy', busy ? 'true' : 'false');
      return;
    }

    if (refs.poses) view.posesOpen = refs.poses.open;
    if (refs.placements) view.placementsOpen = refs.placements.open;
    const focused = section.getRootNode?.().activeElement ?? document.activeElement;
    const chipFocus = Array.from(refs.chips?.querySelectorAll('button') ?? []).indexOf(focused);
    const chipScroll = refs.chips?.scrollLeft ?? 0;
    const feedback = el(document, 'div', {
      class: 'fhm-feedback',
      role: view.tone === 'error' ? 'alert' : 'status',
      'data-tone': view.tone,
      text: snapshot.warning || view.feedback,
    });
    const nodes = [head, feedback];
    if (refreshHint) nodes.push(el(document, 'p', { class: 'fhm-refresh-hint', role: 'status', text: refreshHint }));
    if (readOnly()) nodes.push(el(document, 'p', { class: 'fhm-readonly-note', id: 'fhm-readonly-note', role: 'status', text: readOnlyMessage() }));
    refs.syncPlacementInputs = null;
    const tools = renderDecorate();
    const dock = renderDock();
    refs.decorateButton = Array.from(dock.querySelectorAll('button')).find((button) => button.textContent === '装修房间');
    nodes.push(renderStage(), dock, ...(view.memoOpen ? [renderPending(), ...renderEntry()].filter(Boolean) : []), tools,
      el(document, 'p', { class: 'fhm-foot', text: '出门在『自己去逛』，故事在『故事手账』' }),
      el(document, 'p', { class: 'fhm-foot', text: '这里显示的是房间里的样子，不是记录' }));
    section.replaceChildren(style, ...nodes);
    syncRoomWidth(refs.stage?.getBoundingClientRect?.().width);
    refs.chips.scrollLeft = chipScroll;
    refs.chips.querySelectorAll('button')[chipFocus]?.focus?.({ preventScroll: true });
    explainReadOnly(section);
    section.setAttribute('aria-busy', busy ? 'true' : 'false');
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const timer of transientTimers) clearTimeout(timer);
    transientTimers.clear();
    if (typeof ticker === 'function') ticker();
    sizeObserver?.disconnect();
    ctx.signal?.removeEventListener('abort', dispose);
  }

  const ResizeObserver = document.defaultView?.ResizeObserver ?? globalThis.ResizeObserver;
  const sizeObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(([entry]) => syncRoomWidth(entry?.contentRect.width)) : null;
  sizeObserver?.observe(section);
  ctx.signal?.addEventListener('abort', dispose, { once: true });
  if (typeof ctx.interval === 'function') {
    const handle = ctx.interval(tick, 60_000);
    if (typeof handle === 'function') ticker = handle;
    else if (handle && typeof handle.dispose === 'function') ticker = () => handle.dispose();
  }

  const ready = refresh();
  return { refresh, dispose, ready };
}
