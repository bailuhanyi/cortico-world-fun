import panels from '../webui/webui.js';
import { STYLES } from '../webui/story/styles.js';
import { previewCall } from './notebook-preview-adapter.js';

const places = [
  { id: 'demo-aquarium', name: '海洋馆', areas: ['入口大厅', '海底隧道', '水母缸'] },
  { id: 'demo-riverside', name: '江边', areas: ['步道', '下到水边的台阶', '桥底下'] },
  { id: 'demo-cafe', name: '咖啡店', areas: ['窗边卡座', '吧台', '露台'] },
];
const packs = new Map();
let nextPack = 1;
const freeSynopsis = '一段离线自由场景包草稿。';

const choiceSample = {
  version: 2,
  id: 'demo-echo-bridge',
  title: '桥底下的回声',
  description: '桥洞里传来熟悉的回声，沿着线索做出选择。',
  placeId: 'demo-riverside',
  start: 'start',
  metadata: { author: '离线示例', release: '1.0.0', genre: '轻冒险', synopsis: '桥洞里传来熟悉的回声，沿着线索做出选择。', participation: 'solo' },
  nodes: [
    { id: 'start', area: '步道', event: '桥影落在水面，一声回响从桥底传来。', prompt: '先沿着声音走，还是先看看脚边的纸条？', choices: [
      { id: 'a', label: '沿着声音走', result: '你们顺着回声走到了桥底。', next: 'end-a' },
      { id: 'b', label: '先看纸条', result: '纸条上画着通往桥底的箭头。', next: 'end-b' },
    ] },
    { id: 'end-a', area: '桥底下', event: '回声在桥墩间散开，留下一个熟悉的口哨声。' },
    { id: 'end-b', area: '下到水边的台阶', event: '你们沿着纸条上的箭头，找到了水边的一盏小灯。' },
  ],
};
const freeSample = {
  version: 3,
  id: 'demo-moon-pier',
  title: '月亮歇脚的码头',
  description: '在江边和月亮聊聊今晚要去的方向。',
  placeId: 'demo-riverside',
  metadata: { mode: 'free', author: '离线示例', release: '1.0.0', genre: '自由叙事', synopsis: '在江边和月亮聊聊今晚要去的方向。', participation: 'solo', maxTurns: 20 },
  setting: {
    premise: '雨后的江边留着一盏没熄的旧灯。',
    canon: ['这盏灯只在退潮后亮起。', '守灯人从不主动搭话。', '天亮前雾会散去。'],
    cast: [{ id: 'keeper', name: '阿汐', role: '守灯人', secret: '正在等一封旧回信' }],
    locations: [{ id: 'pier', name: '旧码头', desc: '木板还带着潮气。' }],
    opening: '风吹过栈桥，铜铃轻轻响了一声。',
    flags: [{ id: 'progress', label: '关键进展', initial: false }],
    counters: [{ id: 'trust', label: '信任', initial: 0, min: 0, max: 5 }],
    facts: [{ id: 'state', label: '现状', initial: '灯还亮着' }],
    goals: [{ id: 'finish', text: '问出旧灯的来历', when: { all: [{ flag: 'progress' }] } }],
    ends: [{ id: 'wrap', text: '把故事收进夜色里', when: { all: [{ flag: 'progress' }, { counter: 'trust', gte: 2 }] } }],
  },
};
const card = (pack, details) => ({ ...pack, ...details, formatVersion: pack.version, nodeCount: pack.nodes?.length || 1 });
const samplePacks = [
  card(choiceSample, { placeName: places[1].name, mode: 'choice', enabled: true, builtin: true, revision: '内置' }),
  card(freeSample, { placeName: places[1].name, mode: 'free', enabled: true, builtin: true, revision: '内置' }),
];
for (const pack of samplePacks) packs.set(pack.id, pack);

const notebook = previewCall({ simulateCompanion: true });
notebook('notebookCreate', {
  title: '海风寄来的明信片',
  premise: '海边的咖啡店收到一张没有署名的明信片，背面只写着一个潮汐时间。',
  opening: '鱼把明信片举到窗边看了看：“我们是先去海边找找，还是问问店主？”',
  rules: '离线短篇可自己接写，不调用模型。',
});
let activeNotebook = null;
const toCard = (pack) => ({ ...pack, available: true, warnings: [] });
const jsonPack = (json) => {
  try { return JSON.parse(json); } catch { return null; }
};
const packJson = (pack) => {
  const { placeName, formatVersion, nodeCount, mode, enabled, builtin, revision, available, warnings, problem, ...content } = pack;
  return JSON.stringify(content, null, 2);
};
const mockStory = (method, input = {}) => {
  if (['notebooks', 'notebookCreate', 'notebookTurn', 'notebookFinish'].includes(method)) {
    const result = notebook(method, input);
    if (result?.ok && result.story && method !== 'notebooks') activeNotebook = result.story.id;
    return result;
  }
  if (method === 'status') return {
    ok: true, trip: null, current: null, conflict: undefined, catalog: samplePacks.map(toCard),
    memories: [], trash: [], party: [], savedParty: [], autoplay: false, showFreeDefault: false,
    dm: { available: false, remainingCalls: 0 },
    autonomy: { available: false, enabled: false, driver: 'host', reason: '离线试玩不连接模型。', canSubstitute: false },
  };
  if (method === 'list' || method === 'authorList') return {
    ok: true, places, packs: [...packs.values()].map(toCard),
  };
  if (method === 'template' || method === 'authorTemplate') {
    const place = places.find((item) => item.id === input.placeId) ?? places[0];
    const id = `user-demo-${nextPack}`;
    if (input.mode === 'free') {
      const draft = { ...freeSample, id, title: '新的自由场景', description: freeSynopsis, placeId: place.id,
        metadata: { ...freeSample.metadata, synopsis: freeSynopsis } };
      return { ok: true, json: JSON.stringify(draft, null, 2) };
    }
    const description = '一段离线试玩故事包草稿。';
    const [area, nextArea = area] = place.areas;
    const draft = {
      version: 2, id, title: '新的选项故事', description, placeId: place.id, start: 'start',
      metadata: { author: '离线示例', release: '1.0.0', genre: '日常', synopsis: description, participation: 'solo' },
      nodes: [
        { id: 'start', area, event: '灯影落在桌角，一张折叠便笺露出半边。', prompt: '先看便笺，还是先问问鱼？', choices: [
          { id: 'a', label: '先看便笺', result: '纸上画着小小的箭头。', next: 'end-a' },
          { id: 'b', label: '先问问鱼', result: '鱼凑过来一起读完了第一行。', next: 'end-b' },
        ] },
        { id: 'end-a', area: nextArea, event: '箭头指向窗外亮起的一盏小灯。' },
        { id: 'end-b', area, event: '你们决定沿着纸上的记号慢慢走。' },
      ],
    };
    return { ok: true, json: JSON.stringify(draft, null, 2) };
  }
  if (['validate', 'authorValidate', 'preview', 'authorPreview', 'playtest', 'authorPlaytest'].includes(method)) {
    const pack = input.json !== undefined ? jsonPack(input.json) : packs.get(input.id);
    if (!pack || typeof pack.title !== 'string' || !pack.title.trim()) return { ok: false, error: 'JSON 无法解析，或缺少故事标题。' };
    if (method === 'preview' || method === 'authorPreview') {
      const result = { ok: true, eligible: true, title: pack.title };
      if (pack.version !== 3) return { ...result, nodes: pack.nodes ?? [] };
      const setting = {
        premise: pack.setting?.premise,
        opening: pack.setting?.opening,
        canon: pack.setting?.canon ?? [],
        cast: (pack.setting?.cast ?? []).map((item) => item.name || item),
        ends: (pack.setting?.ends ?? []).map((item) => item.text || item),
      };
      const summary = [setting.premise, setting.opening, ...setting.canon,
        setting.cast.length && `人物：${setting.cast.join('、')}`,
        setting.ends.length && `可能的收尾：${setting.ends.join('、')}`].filter(Boolean).join(' ');
      return { ...result, free: true, setting, nodes: [{ id: '自由场景设定', event: summary }] };
    }
    if (method === 'playtest' || method === 'authorPlaytest') {
      if (pack.version === 3) return { ok: true, free: true, path: [{ event: pack.setting?.opening || '（开场）' }] };
      const byId = new Map((pack.nodes ?? []).map((node) => [node.id, node]));
      let node = byId.get(pack.start);
      for (const choiceId of Array.isArray(input.path) ? input.path : []) {
        const choice = node?.choices?.find((item) => item.id === choiceId);
        if (!choice) return { ok: false, error: '试玩选项与当前节点不匹配，请从当前节点重新开始。' };
        node = byId.get(choice.next);
      }
      return { ok: true, complete: !node?.choices?.length,
        current: node ? { event: node.event, prompt: node.prompt, options: (node.choices ?? []).map(({ id, label }) => ({ id, label })) } : null };
    }
    return { ok: true, pack: { ...pack, nodes: pack.nodes || [] }, graph: pack.nodes || [], placeMissing: false };
  }
  if (method === 'export' || method === 'authorExport') {
    const pack = packs.get(input.id);
    return pack ? { ok: true, json: packJson(pack) } : { ok: false, error: '没有找到故事包。' };
  }
  if (method === 'import' || method === 'authorImport') {
    const parsed = jsonPack(input.json);
    if (!parsed || typeof parsed.title !== 'string' || !parsed.title.trim()) return { ok: false, error: 'JSON 无法解析，或缺少故事标题。' };
    const id = parsed.id || `user-demo-${nextPack}`;
    if (packs.has(id) && !input.replace) return { ok: false, error: '同编号作品已存在，请勾选覆盖。' };
    const place = places.find((item) => item.id === parsed.placeId);
    packs.set(id, card({ ...parsed, id }, { placeName: place?.name || '', enabled: true, builtin: false, revision: '试玩草稿' }));
    if (id === `user-demo-${nextPack}`) nextPack += 1;
    return { ok: true, id };
  }
  if (method === 'enable' || method === 'authorEnable' || method === 'disable' || method === 'authorDisable') {
    const pack = packs.get(input.id);
    if (pack) pack.enabled = method.toLowerCase().endsWith('enable');
    return pack ? { ok: true } : { ok: false, error: '没有找到故事包。' };
  }
  if (method === 'remove' || method === 'authorRemove') return packs.delete(input.id) ? { ok: true } : { ok: false, error: '没有找到故事包。' };
  if (method === 'rebind' || method === 'authorRebind') {
    const pack = packs.get(input.id);
    const place = places.find((item) => item.id === input.placeId);
    if (!pack || !place) return { ok: false, error: '没有找到作品或模拟地点。' };
    pack.placeId = place.id; pack.placeName = place.name;
    return { ok: true, message: `已绑定到${place.name}。` };
  }
  if (method === 'pause') return { ok: true, trip: null, autonomy: { available: false, enabled: false } };
  if (method === 'resume') return { ok: true, trip: null, autonomy: { available: false, enabled: false } };
  return { ok: false, error: '此离线演示不支持该操作。' };
};

const style = document.createElement('style');
style.textContent = STYLES;
document.head.appendChild(style);
const root = document.getElementById('app');
panels.panels.story.mount({ root, preview: true, invoke: (method, args = []) => mockStory(method, args[0] || {}) });

const shortcutTabs = document.querySelectorAll('[data-view]');
const control = (key) => root.querySelector(`[data-focus="${key}"]`);
const inNotebooks = () => Boolean(root.querySelector('.sw-main > .nb'));
const activeTab = (key) => control(key)?.getAttribute('aria-current') === 'page';
async function go(view) {
  if (view === 'notebooks') {
    if (inNotebooks()) return;
    if (!activeTab('nav-stories')) control('nav-stories')?.click();
    control('nb-enter')?.click();
    return;
  }
  if (inNotebooks()) {
    if (control('nb-pause')) {
      control('nb-pause').click();
      await Promise.resolve();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    if (control('nb-cancel')) control('nb-cancel').click();
    control('nb-exit')?.click();
  }
  if (view === 'author') control('nav-author')?.click();
  else if (!activeTab('nav-stories')) control('nav-stories')?.click();
}
function syncQuickBar() {
  const active = inNotebooks() ? 'notebooks' : activeTab('nav-author') ? 'author' : activeTab('nav-stories') ? 'library' : '';
  shortcutTabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.view === active)));
}
shortcutTabs.forEach((button) => button.addEventListener('click', () => go(button.dataset.view)));
new MutationObserver(syncQuickBar).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current'] });
document.querySelector('[data-action="width"]').addEventListener('click', (event) => {
  const narrow = document.body.classList.toggle('preview-narrow');
  event.currentTarget.setAttribute('aria-pressed', String(narrow));
});
document.querySelector('[data-action="reset"]').addEventListener('click', () => location.reload());

go('author');
syncQuickBar();
