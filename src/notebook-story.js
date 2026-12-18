export const NOTEBOOK_LIMITS = { title: 60, premise: 1200, opening: 1000, rules: 500, say: 500, fishSay: 300, narration: 1500 };
export const SAMPLE_STORY = {
  title: '只停一分钟的海',
  premise: '一趟只在雨夜出现的末班车。每人可以带一件东西下车，天亮后它会变成一段声音。',
  opening: '窗玻璃上的雨忽然往上飘。鱼用袖口擦出一个小圆，看见深蓝的海贴着铁轨铺开。\n\n“这一站只停一分钟。”她摊开手，一枚白贝壳、一把黄铜钥匙。“你挑一个，剩下那个归我。快呀！”',
  rules: '',
};

export function sampleActions(story) {
  return [
    ['把贝壳放在耳边', '拿起那把钥匙'],
    ['牵着鱼跑下车', '留在车上，打开窗'],
    ['把笑声带回去', '我想记住海浪声'],
  ][story.turns.length] ?? [];
}

function sampleReply(story, say) {
  const [first, second] = story.turns;
  if (!first) {
    const choice = /钥匙|黄铜/.test(say) ? '鱼把贝壳贴在你手里的钥匙上。咔哒，窗外的海像一扇门，开了一条缝。'
      : /贝|听/.test(say) ? '贝壳里传来报站声，念的竟是你的名字。鱼把钥匙往口袋里一塞，眼睛亮了。'
        : '“好，那咱俩先一起拿着。”鱼把钥匙搁进贝壳里，小小的壳忽然响起报站声。';
    return `${choice}\n\n车门滑开，海水停在脚尖前。“还有四十秒。要下去吗？我有一点点怕，可我也想知道海底的月亮是什么样子。”`;
  }
  if (!second) {
    const scene = /留|窗|不下|车上/.test(say) ? '鱼趴上窗沿。海面升到窗边，一轮月亮摇摇晃晃，竟然游进了车厢。'
      : /下车|跑|牵|走/.test(say) ? '鱼攥紧你的手，迈上了海面。脚下那轮月亮被踩成了碎银，溅了她一鼻尖。'
        : '鱼朝你靠近了一点。一轮月亮从水底浮上来，在车门口打了个响亮的喷嚏。';
    return `${scene}\n\n她没忍住，噗地笑出了声。铃响了两下。“最后十秒！明早醒来，你最想听见什么？”`;
  }
  const sound = /笑/.test(say) ? '她那声没忍住的笑' : /海|浪|潮/.test(say) ? '海浪轻轻拍着车窗的声音' : `你说的那句“${say.slice(0, 60)}”`;
  return `“那我就负责记住另外一种。”鱼合拢手心。车门关上时，雨又开始往下落。\n\n清晨，枕边传来${sound}。紧接着，另一个小小的声音从隔壁被窝里冒出来。“再听一遍，好不好？”`;
}

export function notebookText(key, value) {
  const cleaned = typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
  if (!cleaned && key !== 'rules') throw new Error('请先填好必填内容。');
  if (cleaned.length > NOTEBOOK_LIMITS[key]) throw new Error(`这段文字请控制在 ${NOTEBOOK_LIMITS[key]} 字以内。`);
  return cleaned;
}

export function createNotebook(input, id, now) {
  const sample = input.sample === true;
  const source = sample ? SAMPLE_STORY : input;
  const fields = Object.fromEntries(['title', 'premise', 'opening', 'rules'].map((key) => [key, notebookText(key, source[key])]));
  return { version: 1, id, ...fields, sample, updated: now, turns: [] };
}

export function notebookCard({ id, title, updated, turns, sample, finished }) {
  return { id, title, updated, turn: turns.length, sample, finished: sample ? turns.length >= 3 : finished === true };
}

export function setNotebookFinished(story, finished, now) {
  if (story.sample || typeof finished !== 'boolean' || finished === (story.finished === true)) {
    throw new Error('这篇故事的状态无法这样更改，请重新读取。');
  }
  const next = { ...story, updated: Math.max(now, story.updated + 1) };
  if (finished) next.finished = true;
  else delete next.finished;
  return next;
}

export function checkNotebookTurn(story, input, limit, allowCompanion = false) {
  if (story.finished) throw new Error('这篇故事已完结，恢复接写后才能继续。');
  if (story.turns.length >= limit) throw new Error('这篇已到本次试玩的回合上限，仍可回看全文。');
  const companion = input.mode === 'companion' && allowCompanion === true;
  const fish = input.mode === 'fish' && input.acceptChatRisk === true;
  if (story.sample ? input.mode !== 'sample' || !sampleActions(story).length : !companion && !fish && !['manual', 'external'].includes(input.mode)) {
    throw new Error('请重新打开故事，选择可用的续写方式。');
  }
  if (fish && Object.keys(input).some((key) => !['id', 'stamp', 'mode', 'say', 'acceptChatRisk'].includes(key))) {
    throw new Error('请只填写你这一回合的话或动作。');
  }
  if (companion && Object.keys(input).some((key) => !['id', 'stamp', 'mode', 'say'].includes(key))) {
    throw new Error('鱼独立回应只需要你这回合的一句话或动作。');
  }
  return notebookText('say', input.say);
}

export function appendNotebookTurn(story, mode, say, reply, now, fishSay) {
  const narration = notebookText('narration', story.sample ? sampleReply(story, say) : reply);
  const turn = { say, narration, mode };
  if (mode === 'companion') turn.fishSay = notebookText('fishSay', fishSay);
  return { ...story, updated: now, turns: [...story.turns, turn] };
}
