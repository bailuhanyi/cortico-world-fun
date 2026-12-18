import { NOTEBOOK_LIMITS, SAMPLE_STORY, sampleActions, notebookCard } from '../../src/notebook-story.js';
import { createNotebookEditor } from './notebook-editor.js';
import { notebookSharing } from './sharing.js';

export function createNotebooks({ node, button, actionRow, note, date, call, exit, preview, onCreate, fontControl }) {
  const root = node('section', { class: 'nb', 'aria-label': '独立故事' });
  const drafts = new Map();
  const savedCards = new Map();
  let navigation = 0;
  let disposed = false;
  let page = 'list';
  let immersive = false;
  let data = {};
  let busy = false;
  let error = '';
  const editor = createNotebookEditor({
    create: (story) => call('notebookCreate', story), preview,
    onSaveStart: () => navigation,
    onSaved: (result, started) => acceptCreated(result, {
      open: !disposed && started === navigation && page === 'create' && root.isConnected !== false,
    }),
  });

  function itemsWithSaved(items = []) {
    const merged = new Map(items.map((item) => [item.id, item]));
    for (const [id, card] of savedCards) {
      if (!merged.has(id) || merged.get(id).updated < card.updated) merged.set(id, card);
    }
    return [...merged.values()].sort((left, right) => right.updated - left.updated);
  }

  // Creation returns everything needed to play; caching it never needs another RPC.
  function acceptCreated(result, { open = false } = {}) {
    if (!result?.ok || !result.story) return false;
    savedCards.set(result.story.id, notebookCard(result.story));
    const items = itemsWithSaved(data.items);
    if (open && !disposed) {
      navigation += 1;
      data = { ...data, ...result, items };
      page = 'play';
      error = '';
      render();
      return true;
    }
    const uninitialized = !data.story && !Object.hasOwn(data, 'enabled') && !Array.isArray(data.items);
    data = uninitialized && typeof result.enabled === 'boolean'
      ? { ...data, enabled: result.enabled, items }
      : { ...data, items };
    if (!disposed && page === 'list') render();
    return false;
  }

  const asText = (value) => (typeof value === 'string' ? value : '');
  const isFinished = (story) => story.sample ? !sampleActions(story).length : story.finished === true;
  const finishedCard = (item) => item.finished === true || (item.sample === true && item.turn >= 3);
  const latestUnfinished = () => data.enabled && data.items?.find((item) => !finishedCard(item));
  const cards = () => itemsWithSaved(data.items);

  async function loadCards() {
    const started = navigation;
    const result = await call('notebooks', {});
    if (disposed || started !== navigation || !result?.ok || !Array.isArray(result.items)) return;
    data = { ...data, enabled: result.enabled, items: itemsWithSaved(result.items) };
  }

  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !immersive || event.isComposing || event.defaultPrevented) return;
    event.preventDefault();
    immersive = false;
    render();
  });

  function hasValidCompanion(state) {
    const info = state?.companion;
    return Boolean(info)
      && typeof info === 'object'
      && info.available === true
      && typeof info.simulated === 'boolean'
      && info.simulated === (preview === true);
  }

  function isCompanionAllowed(state, story) {
    return hasValidCompanion(state)
      && state?.enabled === true
      && story?.sample === false
      && Array.isArray(story.turns)
      && Number.isSafeInteger(state.limit)
      && story.turns.length < state.limit;
  }

  function go(next) {
    navigation += 1;
    page = next;
    error = '';
    render();
  }

  async function load(method = 'notebooks', input = {}) {
    if (busy) return;
    const started = ++navigation;
    busy = true;
    error = '';
    render();
    try {
      const result = await call(method, input);
      if (!result?.ok) {
        if (result && typeof result === 'object') {
          const next = { ...data };
          let changed = false;
          for (const key of ['external', 'enabled', 'fish', 'mainChat']) {
            if (typeof result[key] === 'boolean') {
              next[key] = result[key];
              changed = true;
            }
          }
          if (Object.prototype.hasOwnProperty.call(result, 'companion') && result.companion !== undefined) {
            next.companion = result.companion;
            changed = true;
          }
          if (changed) data = next;
        }
        throw new Error(result?.error || '没有读到进度。');
      }
      if (method === 'notebookTurn') drafts.set(input.id, { mode: input.mode, acceptChatRisk: input.mode === 'fish' });
      if (disposed || started !== navigation) return;
      if (result.story) savedCards.set(result.story.id, notebookCard(result.story));
      if (Array.isArray(result.items)) {
        for (const item of result.items) savedCards.delete(item.id);
      }
      data = { ...result, items: itemsWithSaved(result.items ?? data.items) };
      page = data.story ? 'play' : 'list';
    } catch (reason) {
      error = reason.message || '暂时无法连接。请重新读取进度。';
    } finally {
      busy = false;
      if (!disposed) render();
    }
  }

  function field(draft, key, label, placeholder, rows = 1) {
    const control = node(rows === 1 ? 'input' : 'textarea', {
      'data-focus': `nb-${key}`, 'aria-label': label, maxlength: NOTEBOOK_LIMITS[key], placeholder,
      ...(rows === 1 ? { type: 'text' } : { rows }), disabled: busy,
      oninput: () => { draft[key] = control.value; },
    });
    control.value = draft[key] ?? '';
    return node('label', { class: 'nb-field' }, label, control);
  }

  function library() {
    const items = data.items ?? [];
    const featured = preview === true && hasValidCompanion(data) && items.find((item) => item.id === data.featuredId);
    const saved = items.filter((item) => item !== featured).sort((left, right) => Number(finishedCard(left)) - Number(finishedCard(right)));
    const disabled = busy || !data.enabled;
    return [
      featured ? node('article', { class: 'nb-sheet nb-demo' },
        node('small', {}, '双角色演示 · 3 回合'),
        node('h2', {}, featured.title),
        node('p', {}, '打开故事，选「鱼独立回应」，写一句话。看看鱼怎么回答，再读旁白。'),
        button(featured.turn ? '继续演示' : '开始演示', () => load('notebooks', { id: featured.id }),
          { key: `nb-open-${featured.id}`, primary: true, disabled })) : null,
      node('article', { class: 'nb-cover' },
        node('small', {}, '雨夜特快　/　离线短篇 · 3 回合'),
        node('h2', {}, SAMPLE_STORY.title),
        node('p', {}, '末班车开到了海上。下车前，你和鱼只有一分钟。'),
        button('上车试玩', () => load('notebookCreate', { sample: true }), { key: 'nb-sample', disabled })),
      node('div', { class: 'nb-row nb-sheet' }, node('div', {}, node('h3', {}, '写自己的故事'),
        note('填好名称、背景和开场白就能开始，无需绑定地点。')),
      button('新建故事', () => {
        if (onCreate) onCreate();
        else { go('create'); editor.focus(); }
      }, { key: 'nb-new', primary: true, disabled })),
      data.enabled === false ? note('自由模式已关闭，已保存的故事仍可阅读。') : null,
      node('div', { class: 'nb-row' }, node('h3', {}, `我的存档 · ${saved.length}`),
        button('刷新', () => load(), { key: 'nb-refresh', quiet: true, small: true, disabled: busy })),
      data.unreadable ? node('p', { role: 'alert' }, `有 ${data.unreadable} 份存档无法读取，已保留原文件。`) : null,
      saved.map((item) => {
        const finished = finishedCard(item);
        const progress = finished ? (item.sample ? '已读完' : '已完结') : `第 ${item.turn} 回合`;
        return node('article', { class: 'nb-row nb-sheet' }, node('div', {}, node('strong', {}, item.title),
          note(`${progress} · ${date(item.updated)}`)),
        button(finished ? '回看' : '继续', () => load('notebooks', { id: item.id }),
          { key: `nb-open-${item.id}`, ariaLabel: `打开${item.title}`, disabled: busy }));
      }),
      !saved.length && !busy && !error ? note('新建的故事会出现在这里。随时离开，下次从上次那句话继续。') : null,
    ];
  }

  function play(story) {
    const { id, title, premise, opening, rules, sample, turns } = story;
    const companionAllowed = isCompanionAllowed(data, story);
    const demoTurns = preview === true && companionAllowed ? turns.filter((turn) => turn.mode === 'companion').length : null;
    const availableModes = sample ? [] : [
      ...(data.fish === true ? [{ id: 'fish', label: '鱼兼任主持', key: 'nb-mode-fish' }] : []),
      { id: 'manual', label: '自己接写', key: 'nb-mode-manual' },
      ...(data.external === true ? [{ id: 'external', label: '外接主持演绎鱼', key: 'nb-mode-external' }] : []),
      ...(companionAllowed ? [{ id: 'companion', label: '鱼独立回应', key: 'nb-mode-companion' }] : []),
    ];
    const defaultMode = data.external === true && ((!turns.length && !companionAllowed) || turns.at(-1)?.mode === 'external') ? 'external' : 'manual';
    const draft = drafts.get(id) ?? { mode: defaultMode };
    if (!sample && !draft.mode) draft.mode = defaultMode;
    drafts.set(id, draft);
    const actions = sampleActions(story);
    const finished = isFinished(story);
    const changeEnding = () => load('notebookFinish', { id, stamp: data.stamp, finished: !finished });
    let activeMode = sample ? 'sample' : draft.mode;
    let modeLost = null;
    if (!sample) {
      if (draft.mode === 'companion' && !companionAllowed) {
        activeMode = null;
        modeLost = 'companion';
      } else if (draft.mode === 'external' && data.external !== true) {
        activeMode = null;
        modeLost = 'external';
      } else if (draft.mode === 'fish' && data.fish !== true) {
        activeMode = null;
        modeLost = 'fish';
      } else if (!['manual', 'external', 'companion', 'fish'].includes(draft.mode)) {
        activeMode = 'manual';
        draft.mode = 'manual';
      }
    }
    const demoFinished = activeMode === 'companion' && demoTurns >= 3;
    const canSendMode = (mode) => {
      if (!mode) return false;
      if (mode === 'sample') return Boolean(sample && actions.length && data.enabled === true && !(turns.length >= data.limit));
      if (mode === 'manual') return Boolean(!sample && data.enabled === true && !(turns.length >= data.limit));
      if (mode === 'fish') return !sample && data.enabled === true && data.fish === true && draft.acceptChatRisk === true && turns.length < data.limit;
      if (mode === 'external') return Boolean(!sample && data.external === true && data.enabled === true && !(turns.length >= data.limit));
      if (mode === 'companion') return !demoFinished && isCompanionAllowed(data, story);
      return false;
    };
    const send = (say) => {
      if (busy || data.story !== story || finished || !activeMode || !canSendMode(activeMode)) return;
      if (activeMode === 'companion') {
        return load('notebookTurn', { id, stamp: data.stamp, mode: 'companion', say: say ?? '' });
      }
      const payload = { id, stamp: data.stamp, mode: activeMode, say };
      if (activeMode === 'fish') payload.acceptChatRisk = true;
      if (activeMode === 'manual') payload.narration = draft.narration;
      return load('notebookTurn', payload);
    };
    const renderTurn = (turn) => {
      if (turn?.mode === 'companion') {
        return node('div', { class: 'nb-turn nb-turn-companion' },
          node('div', { class: 'nb-player' }, node('span', { class: 'nb-speaker' }, '你'), node('p', {}, asText(turn.say))),
          node('div', { class: 'nb-fish' }, node('span', { class: 'nb-speaker' }, '鱼'), node('p', {}, asText(turn.fishSay))),
          node('div', { class: 'nb-narration' }, node('span', { class: 'nb-speaker' }, '旁白'), node('p', {}, asText(turn.narration))));
      }
      return [
        node('p', { class: 'nb-player' }, asText(turn?.say)),
        node('p', {}, asText(turn?.narration)),
      ];
    };
    const reading = node('div', { class: 'nb-reading', role: 'log', tabindex: '0', 'aria-label': '故事正文' },
      node('p', {}, opening),
      turns.map(renderTurn));
    const modeBar = !sample && (availableModes.length > 1 || modeLost)
      ? node('div', { class: 'nb-modes', role: 'group', 'aria-label': '续写方式' },
        availableModes.map((item) => {
          const modeButton = button(item.label, () => {
            draft.mode = item.id;
            render();
          }, { key: item.key, small: true, pressed: activeMode === item.id, disabled: busy });
          modeButton.classList.add('nb-mode-btn');
          return modeButton;
        }))
      : null;
    const modeAlert = modeLost
      ? node('p', { class: 'nb-mode-alert', role: 'status' },
        `「${modeLost === 'companion' ? '鱼独立回应' : modeLost === 'fish' ? '鱼兼任主持' : '外接主持演绎鱼'}」当前不可用，不会自动切换渠道。请重新选择续写方式后再发送。`)
      : null;
    const companionNotice = activeMode === 'companion' && !data.companion?.simulated
      ? note('鱼先回应。当前故事的公开内容、规则和鱼的公开回应会交给外接主持。最多两次模型请求，可能收费。')
      : null;
    const sendLabel = busy ? '稍候…'
      : !activeMode ? '请先选择方式'
        : activeMode === 'fish' ? '让鱼接着讲'
        : activeMode === 'manual' ? '记下这一回合'
          : activeMode === 'external' ? '发送给外接主持'
            : activeMode === 'companion' ? (data.companion?.simulated ? '发给鱼（离线模拟）' : '让鱼独立回应')
              : '发送';
    const rowLead = !sample && data.external === true && !Object.hasOwn(data, 'companion') && !modeLost
      ? button(activeMode === 'manual' ? '切换到外接主持' : '切换到自己接写',
        () => { draft.mode = activeMode === 'manual' ? 'external' : 'manual'; render(); },
        { key: 'nb-toggle', quiet: true, disabled: busy })
      : note(sample ? '预写回应 · 不调用模型'
        : !activeMode ? '请先选择续写方式'
          : activeMode === 'fish' ? (preview ? '鱼兼任主持 · 离线模拟，不调用模型' : data.mainChat ? '鱼兼任主持 · Coo 主对话' : '鱼兼任主持 · Coo')
          : activeMode === 'companion' ? (data.companion?.simulated ? '本地预写 · 可体验 3 轮' : '鱼独立回应 · 最多两次模型请求')
            : activeMode === 'external' ? '外接主持 · 可能收费'
              : '自己接写 · 不调用模型');
    const composer = node('div', { class: 'nb-stack nb-sheet' }, modeBar, modeAlert,
      activeMode === 'fish' ? node('div', { class: 'nb-mode-alert', role: 'status' },
        node('strong', {}, preview ? '本页用预写台词模拟鱼的回应，不连接 Coo。' : '鱼会通过 Coo 的模型回应并讲述剧情。'),
        node('p', {}, 'Coo 没有专用旁白接口时，将由主对话接写。故事内容可能影响日常聊天和记忆，插件无法保证隔离。发送会消耗模型额度。'),
        !draft.acceptChatRisk ? button('我知道了，使用鱼主持', () => { draft.acceptChatRisk = true; render(); },
          { key: 'nb-accept-chat', small: true, disabled: busy }) : null) : null,
      demoFinished ? node('p', { role: 'status' }, '本篇的 3 轮离线模拟演示已结束。可选「自己接写」继续，或刷新页面重新体验。') : null,
      sample ? actionRow(actions.map((line, index) => button(line, () => send(line), { key: `nb-choice-${index}`, disabled: busy }))) : null,
      field(draft, 'say', '你想说什么，或做什么？', sample ? '也可以自己写一句，短篇会按关键词回应。' : '写一句话或一个动作…', 2),
      activeMode === 'manual' ? field(draft, 'narration', '接下来发生了什么？', '自己写下鱼的回应和接下来的场景。', 2) : null,
      activeMode === 'external' ? note('外接主持演绎鱼。发送会把设定、开场、最近四轮节选和本句交给已配置的服务，调用一次，可能收费。') : null,
      companionNotice,
      !sample && !data.external && !data.fish && !companionAllowed && !preview && !modeLost ? note('若要让鱼主持，请开启「文字通道也能玩故事」并检查 Coo 能否聊天。也可自己接写或配置外接主持。') : null,
      node('div', { class: 'nb-row' }, demoFinished ? note('切换到「自己接写」会保留输入。') : rowLead,
        button(demoFinished ? '演示已结束' : sendLabel, () => send(draft.say), { key: 'nb-send', disabled: busy || !canSendMode(activeMode), primary: true })));
    return [
      node('div', { class: 'nb-row' }, node('h2', {}, title), node('small', {}, activeMode === 'companion' && demoTurns !== null
        ? `离线模拟 ${demoTurns} / 3 回合` : `已保存 ${turns.length} / ${sample ? 3 : data.limit} 回合`),
      !sample && !finished && data.enabled ? button('标为完结', changeEnding, { key: 'nb-finish', small: true, quiet: true, disabled: busy }) : null),
      !immersive ? node('details', { class: 'nb-details' }, node('summary', {}, '查看故事背景和规则'), node('p', {}, premise), rules ? node('p', {}, rules) : null) : null,
      !immersive && !sample ? notebookSharing(story, button) : null,
      reading,
      finished && !sample ? node('div', { class: 'nb-row nb-sheet' },
        node('div', {}, node('strong', {}, '故事已完结'),
          draft.say || draft.narration ? note('未发送的草稿暂留在本页，恢复接写后可见。') : null),
        data.enabled ? button('恢复接写', changeEnding, { key: 'nb-reopen', disabled: busy }) : null)
        : finished ? node('div', { class: 'nb-row nb-sheet' }, node('strong', {}, '这一站，到啦。'),
        button('再坐一趟', () => load('notebookCreate', { sample: true }), { key: 'nb-replay', disabled: busy || !data.enabled }))
        : !data.enabled ? note('自由模式已关闭。') : turns.length >= data.limit ? note('已到试玩回合上限，仍可回看全文。') : composer,
    ];
  }

  function render() {
    if (page !== 'play') immersive = false;
    root.className = immersive ? 'nb nb-immersive' : 'nb';
    const back = page === 'play' ? button(isFinished(data.story) || !data.enabled ? '返回存档' : '暂停并返回', () => load(), { key: 'nb-pause', disabled: busy })
      : page === 'create' ? button('返回存档', () => go('list'), { key: 'nb-cancel', disabled: busy })
        : exit ? button('返回作品库', exit, { key: 'nb-exit', disabled: busy, quiet: true }) : null;
    const topNote = preview === true && data.companion?.available === true && data.companion?.simulated === true
      ? '离线模拟 · 预写回应 · 不调用模型 · 本页临时保存，刷新或关闭页面后清空。'
      : preview ? '离线试玩 · 本页临时保存，刷新或关闭页面后清空。'
        : '每回合单独保存，不占用日常行程。鱼参与时，剧情可能影响日常聊天和记忆。';
    root.setAttribute('aria-busy', String(busy));
    root.replaceChildren(node('div', { class: 'nb-row' }, node('h2', {}, '自由故事'),
      actionRow(page === 'play' ? fontControl?.() : null, page === 'play' ? button(immersive ? '退出沉浸' : '沉浸', () => {
        immersive = !immersive;
        render();
        root.querySelector('[data-focus="nb-immersive"]')?.focus();
      }, { key: 'nb-immersive', small: true, pressed: immersive }) : null, back)),
      ...(!immersive ? [note(topNote)] : []),
      ...(error ? [node('div', { class: 'nb-row sw-notice sw-notice-error', role: 'alert' }, node('p', {}, error),
        button('重新读取', () => load('notebooks', page === 'play' ? { id: data.story.id } : {}), { key: 'nb-reload', small: true }))] : []),
      ...[page === 'create' ? editor.node : page === 'play' ? play(data.story) : library()].flat(Infinity).filter(Boolean));
    const reading = root.querySelector('.nb-reading');
    if (reading && data.story.turns.length) {
      const fish = reading.lastElementChild?.querySelector('.nb-fish');
      reading.scrollTop = fish ? fish.getBoundingClientRect().top - reading.getBoundingClientRect().top - 12 : reading.scrollHeight;
    }
  }

  return { root, acceptCreated, dispose: () => { disposed = true; navigation += 1; }, open: (id) => load('notebooks', id ? { id } : {}), latestUnfinished, cards, loadCards };
}
