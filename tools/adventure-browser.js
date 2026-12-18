import { FunWorld } from '../src/world.js';
import panels from '../webui/webui.js';
import { HOST_NARRATOR_PREFIX } from '../src/story-free.js';

const app = document.getElementById('app');
const message = document.getElementById('message');
const tour = document.getElementById('tour');
const buttons = document.querySelectorAll('[data-panel]');
const guide = '试试「创作与导入」里的 AI 编写规则，或点「去临展偶遇」体验一次冒险。';
const clock = Date.now();
const world = new FunWorld({ dataDir: '/preview', timezone: 'Asia/Shanghai',
  now: () => Date.parse('2026-12-18T15:30:00+08:00') + Date.now() - clock,
  cfg: { funPanelNotifyOnGo: false, funStoryImages: false, funStoryFree: true, funStoryDM: false } });
const invoke = (panel, method, args = []) => world.webUi().invoke(panel, method, args);
const replies = [
  '鱼停了下来，歪着脑袋听了一会儿。“你听，刚才那一声，像不像有人在学我们说话？”',
  '“等等，先别往前。”鱼拉了拉你的袖口。墙上晃过一道细细的光，刚好停在你们脚边。',
  '鱼伸手去碰那道光。两个人的影子凑在一起，拼成一封信的形状。她笑起来，“是给我们的？”',
];
let line = 0;
const cognition = {
  async request({ brief }) {
    if (brief.startsWith(HOST_NARRATOR_PREFIX)) {
      if (brief.includes('wind-mail') || (brief.includes('delivered') && brief.includes('灰燕'))) {
        return { text: JSON.stringify({ narration: '灰燕收下信，展开翅膀。你和鱼看着它从钟楼飞起，信上的金色邮戳在晨光里闪了一下。', delta: { flags: { delivered: true } }, endRequest: 'dawn' }) };
      }
      return { text: JSON.stringify({ narration: replies[line++ % replies.length] }) };
    }
    if (brief.includes('"optionId"')) {
      const options = JSON.parse(brief.split('\n').at(-1)).options;
      return { text: JSON.stringify({ optionId: options[0].id, reason: '想先跟着这条线索去看看。' }) };
    }
    return { text: JSON.stringify({ say: '我走近一点，看看有没有新线索。' }) };
  },
};
const letter = {
  version: 1, id: 'cloud-letter', title: '云上来信', description: '没有日常入口的分享故事。最后一班列车即将开走，鱼收到了一封没有地址的信。',
  start: 'platform', nodes: [
    { id: 'platform', area: '天空车站', event: '鱼从云里摸出一封信。邮戳是明天，收信人写着“错过末班车的人”。',
      prompt: '“车还没开呢。”鱼看着你，“要不要再等一分钟？”', choices: [
        { id: 'wait', label: '坐下来等一等', result: '你们把脚垂在站台边，等到末班车变成一粒星星。', next: 'moon' },
        { id: 'mail', label: '带上信跳上车', result: '车门合上，车厢里只剩下一张贴着邮票的桌子。', next: 'reply' },
      ] },
    { id: 'moon', area: '云上邮局', event: '风吹开了信封。“谢谢你愿意等我。”月亮气喘吁吁地赶来，摊开一张双人车票。' },
    { id: 'reply', area: '夜班邮车', event: '鱼在信背后添了一行字，“下次坐我旁边吧。”窗外的每一盏灯，都眨了两下眼睛。' },
  ],
};
const mounted = new Map();
let current;
function show(panel) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.panel === panel));
  if (!mounted.has(panel)) {
    const root = document.createElement('div');
    app.appendChild(root);
    const handle = panels.panels[panel].mount({ root, preview: true, language: 'zh',
      async invoke(method, args = []) {
        const payload = args[0] || {};
        if (method === 'saveStorySettings' && Object.keys(payload).some((key) => !['direct', 'encounters'].includes(key))) {
          return { ok: false, error: '试玩只保存两个故事开关。请勿填写真实服务或密钥。' };
        }
        if (['testStoryDm', 'clearStoryKey', 'storyImage', 'saveStoryAutoImages'].includes(method)) return { ok: false, error: '离线试玩未连接外部服务。' };
        const result = await invoke(panel, method, args);
        if (result?.ok && method === 'joinEncounter') {
          message.textContent = '已进入故事。收尾后点「自己去逛」查看刚才的行程。';
          show('story');
          mounted.get('story').root.querySelector('[data-focus="nav-stories"]:not([aria-current="page"])')?.click();
        } else if (result?.ok && method === 'close' && result.current?.kind === 'outing') {
          message.textContent = '故事已保存，点「自己去逛」回到原地，看看刚才买的冰箱贴还在不在。';
        }
        return result;
      } });
    mounted.set(panel, { root, handle });
  } else if (current !== panel) {
    void mounted.get(panel).handle?.refresh?.();
  }
  for (const [name, view] of mounted) view.root.hidden = name !== panel;
  current = panel;
}

async function museum() {
  tour.disabled = true;
  try {
    const plan = await invoke('outing', 'list');
    if (plan.session || plan.draft) {
      message.textContent = '当前进度已保留。可以继续这一趟，或收好后再来。';
      show(plan.current?.kind === 'story' ? 'story' : 'outing');
      return;
    }
    const entered = await invoke('outing', 'outingGo', [{ place: 'museum', steps: 1, notify: false }]);
    if (!entered.ok) throw new Error(entered.error);
    const { session, step } = await invoke('outing', 'list');
    const visited = await invoke('outing', 'outingStep', [{ place: 'museum', tripId: session.id, stamp: session.stamp,
      revision: step.revision, area: '临展', buy: '一枚冰箱贴', notify: false }]);
    if (!visited.ok) throw new Error(visited.error);
    const after = await invoke('outing', 'list');
    message.textContent = after.encounter ? '逛到临展，买了一枚冰箱贴。选择「进入故事」或接着逛。'
      : '日常偶遇已关闭。这一趟可以照常逛博物馆。';
    if (current === 'outing') await mounted.get('outing').handle?.refresh?.();
    show('outing');
  } catch (error) { message.textContent = error.message; }
  finally { tour.disabled = false; }
}

async function launch() {
  tour.disabled = true;
  await world.start({ cognition });
  const result = await invoke('stories', 'import', [{ json: JSON.stringify(letter) }]);
  if (!result.ok) throw new Error(result.error);
  for (const button of buttons) button.addEventListener('click', () => show(button.dataset.panel));
  tour.addEventListener('click', museum);
  document.getElementById('theme').addEventListener('click', () => {
    const root = document.documentElement;
    const currentTheme = root.style.getPropertyValue('--color-scheme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    root.style.setProperty('--color-scheme', currentTheme === 'dark' ? 'light' : 'dark');
  });
  document.getElementById('size').addEventListener('click', (event) => {
    event.currentTarget.textContent = document.body.classList.toggle('narrow') ? '恢复宽屏' : '切换窄屏';
  });
  document.getElementById('reset').addEventListener('click', () => location.reload());
  show('story');
  tour.disabled = false;
  message.textContent = guide;
  if (PREVIEW_CHECK) await checkPreview();
}
launch().catch((error) => { message.textContent = `试玩启动失败 · ${error.message}`; });

function checkOutingColors() {
  const card = app.querySelector('.fun-live-summary').closest('.fun-live');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const paint = canvas.getContext('2d', { willReadFrequently: true });
  const luminance = () => {
    const channels = Array.from(paint.getImageData(0, 0, 1, 1).data, (channel) => channel / 255)
      .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const draw = (color) => {
    paint.fillStyle = color;
    paint.fillRect(0, 0, 1, 1);
    return luminance();
  };
  const ratios = [];
  for (const selector of ['.fun-meta', '.fun-step-options button', '.fun-outing-controls select', '.fun-outing-controls button',
    '.fun-draft-actions button', '.fun-collect button', '.fun-notify-state', '.fun-ui-badge']) {
    const controls = card.querySelectorAll(selector);
    if (!controls.length) throw new Error(`未找到 ${selector}`);
    for (const control of controls) {
      const style = getComputedStyle(control);
      draw(getComputedStyle(card).backgroundColor);
      const background = draw(style.backgroundColor);
      paint.globalAlpha = Number(style.opacity);
      const text = draw(style.webkitTextFillColor || style.color);
      paint.globalAlpha = 1;
      const ratio = (Math.max(background, text) + 0.05) / (Math.min(background, text) + 0.05);
      if (ratio < 4.5) throw new Error(`${selector} 对比度 ${ratio.toFixed(2)} · ${style.color} / ${style.backgroundColor}`);
      ratios.push(ratio);
    }
  }
  if (card.scrollWidth > card.clientWidth + 1) throw new Error('出游卡片横向溢出');
  return Math.min(...ratios).toFixed(2);
}

async function checkPreview() {
  const control = (key) => app.querySelector(`[data-focus="${key}"]:not(:disabled)`);
  const waitFor = async (read, reason) => {
    for (let index = 0; index < 40; index++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      const result = read();
      if (result) return result;
    }
    throw new Error(`${reason} · ${app.querySelector('[role="alert"]')?.textContent || message.textContent}`);
  };
  const click = async (key) => (await waitFor(() => control(key), key)).click();
  await waitFor(() => control('start-cloud-letter'), '无地点入口');
  const intake = location.hash.match(/^#(rules|import|share)-(dark|light)(-narrow)?$/);
  if (intake) {
    document.documentElement.style.setProperty('--color-scheme', intake[2]);
    if (intake[3]) document.getElementById('size').click();
    const press = async text => (await waitFor(() => [...app.querySelectorAll('button')].find(item => item.textContent === text), text)).click();
    await click('nav-author');
    await press('AI 编写规则');
    const rules = app.querySelector('.fun-story-guides select');
    if (rules.options.length !== 6) throw new Error('缺少规则');
    if (intake[1] === 'share') {
      rules.value = 'notebook';
      rules.dispatchEvent(new Event('change'));
    }
    if (intake[1] !== 'rules') {
      app.querySelector('.fun-story-guides details').open = true;
      await press('用这个示例试一试');
      if (intake[1] === 'import') {
        await press('试玩草稿');
        await press('写下明天');
        await press('把船票寄回昨天');
        await waitFor(() => app.innerText.includes('已到结局'), '草稿结局');
      } else {
        await press('确认导入');
        (await waitFor(() => control('nb-share'), '模板入口')).closest('details').open = true;
        await click('nb-share');
        const template = await waitFor(() => app.querySelector('[aria-label="即将分享的模板"]'), '分享模板');
        template.closest('details').open = true;
        if (JSON.parse(template.value).title !== '借一场雪' || template.value.includes('turns')) throw new Error('模板异常');
      }
    }
    if (document.documentElement.scrollWidth > window.innerWidth + 1 || app.scrollWidth > app.clientWidth + 1) throw new Error('页面横向溢出');
    message.textContent = `PASS · ${intake[1]} · ${intake[2]} · ${intake[3] ? '360' : '宽屏'}`;
    return;
  }
  tour.click();
  const join = await waitFor(() => app.querySelector('[aria-label="日常偶遇"] button'), '博物馆临展');
  const size = document.getElementById('size');
  const theme = document.getElementById('theme');
  const ratios = [];
  for (let index = 0; index < 2; index++) {
    ratios.push(checkOutingColors());
    size.click();
    ratios.push(checkOutingColors());
    size.click();
    theme.click();
  }
  const capture = location.hash.match(/^#(outing|restored)-(dark|light)$/);
  if (capture) document.documentElement.style.setProperty('--color-scheme', capture[2]);
  if (capture?.[1] === 'outing') return;
  const outing = mounted.get('outing').root;
  const palette = ['surface', 'foreground', 'muted-foreground', 'border', 'accent', 'accent-foreground'];
  for (const name of palette) outing.style.setProperty(`--${name}`, 'initial');
  for (const scheme of ['light', 'dark']) {
    outing.style.setProperty('--color-scheme', scheme);
    checkOutingColors();
  }
  for (const name of [...palette, 'color-scheme']) outing.style.removeProperty(`--${name}`);
  size.click();
  join.click();
  await click('stories-continue');
  await click('move');
  for (let index = 0; index < 20; index++) {
    const next = await waitFor(() => control('close-complete') || control('move') || app.querySelector('.sw-choice:not(:disabled)'), '选项');
    next.click();
    if (next.dataset.focus === 'close-complete') break;
  }
  await waitFor(() => message.textContent.includes('故事已保存'), '故事收尾');
  show('outing');
  await waitFor(() => mounted.get('outing').root.querySelector('.fun-live-summary')?.textContent.includes('博物馆'), '出游恢复');
  const restored = await invoke('outing', 'list');
  if (restored.session?.souvenirs[0] !== '一枚冰箱贴' || restored.session.visited.length !== 1) throw new Error('收获或进度缺失');
  if (capture?.[1] === 'restored') return;
  show('story');
  await click('nav-settings');
  await click('settings-direct');
  await click('settings-save');
  await waitFor(() => control('settings-direct')?.getAttribute('aria-checked') === 'false', '开关保存');
  const settings = await invoke('story', 'storySettings');
  if (settings.direct || !settings.encounters) throw new Error('开关不独立');
  await click('nav-author');
  const enter = async (key, text) => {
    const input = await waitFor(() => control(key), key);
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  await enter('nb-title', '林间小路');
  await enter('nb-premise', '两个人走进一座森林。');
  await enter('nb-opening', '林子里传来一阵熟悉的声音。');
  await click('nb-create');
  await click('nb-mode-fish');
  if (control('nb-send') || !app.innerText.includes('可能影响日常聊天和记忆')) throw new Error('缺少主对话提示或确认');
  await click('nb-accept-chat');
  await enter('nb-say', '听听是谁。');
  await click('nb-send');
  await waitFor(() => app.innerText.includes(replies[0]), '模拟回应');
  await click('nb-immersive');
  await waitFor(() => app.querySelector('.nb-immersive'), '沉浸');
  await click('nb-immersive');
  await click('nb-pause');
  await click('nb-exit');
  await click('nav-memories');
  const reopen = await waitFor(() => app.querySelector('[data-focus^="memory-nb-"]:not(:disabled)'), '自由故事足迹');
  reopen.click();
  await waitFor(() => app.innerText.includes(replies[0]), '足迹续读');
  message.textContent = `PASS · 对比度 ${ratios.join('/')} · 无地点作品、临展、选项、收尾、原行程、冰箱贴、开关、开场、主持、沉浸、续读`;
}
