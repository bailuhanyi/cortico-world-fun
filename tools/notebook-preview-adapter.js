import { appendNotebookTurn, checkNotebookTurn, createNotebook, notebookCard, setNotebookFinished } from '../src/notebook-story.js';

const CLOUD_POST_ID = 'cloud-post';
const CLOUD_POST_SEED = {
  title: '云上邮局',
  premise: '我们和鱼在云层边缘经营一间小邮局，专门收寄给明天的信。',
  opening: '午后的云被风吹得低低的，窗台忽然落下一封带着雨气的牛皮纸信封。鱼踮脚看了一眼邮戳，小声嘀咕：“奇怪，寄信日期居然写着明天……而且信封正面写着你的名字。”',
  rules: '寄给明天的信可以拆开，也可以先收进铜邮筒里等天晴。',
};
const DEMO_FINISHED_ERROR = '本篇的 3 轮离线模拟演示已结束，不再重复最后一段。可切回「自己接写」继续编写，或新建故事 / 刷新页面重新体验。';

function classifyCloudPostBranch(say) {
  if (/(?:不|别|不要|暂缓)(?:急着|想|再|去|要)?(?:拆|打开|撕|读|看里面)|先等|等一等|收起来|放进|邮筒|留到|放着/.test(say)) return 'wait';
  if (/拆|打开|撕|看里面|读/.test(say)) return 'open';
  if (/天晴/.test(say)) return 'wait';
  return 'other';
}

function simulateCloudPostReply(companionTurns, say) {
  const step = companionTurns.length;
  if (step === 0) {
    const branch = classifyCloudPostBranch(say);
    if (branch === 'open') {
      return {
        fishSay: '等一下嘛，我有点拿不准……万一拆开以后，明天的雨就提前下下来了怎么办？不过你要是真想看，我也不拦着——咱们只掀开一角，好不好？',
        narration: '木桌上的小铜铃轻轻晃了一下。信封封口的蜡印在微潮的空气里发软，隐约透出一行淡蓝色的字迹，窗外的云层慢慢压低了一些。',
      };
    }
    if (branch === 'wait') {
      return {
        fishSay: '嘿嘿，我就知道你会这么稳妥。我也觉得先别急着拆，不如先把它靠在温热的茶壶旁边烘干一点，或者放进铜邮筒里记个号，你选哪边？',
        narration: '雨气顺着窗缝退回去半寸，邮局屋檐下挂着的风铃发出一声清脆的叮当。桌角那只铜邮筒的门半掩着，信封边缘的水渍正一点点变淡。',
      };
    }
    return {
      fishSay: '哇，我本来还在纠结拆不拆呢，你这么一说反倒提醒我了。不过这封信湿漉漉的，我先把干净毛巾铺在桌子上，剩下的交给你来拿主意，行吗？',
      narration: '一片薄云从邮局窗外慢悠悠漂过，把桌面照得亮了一瞬。牛皮纸信封静静躺在毛巾上，邮戳上的数字在微光里显得格外清楚。',
    };
  }
  if (step === 1) {
    const firstBranch = classifyCloudPostBranch(companionTurns[0].say);
    if (firstBranch === 'open') {
      if (/读|念|看|字|写|抽出来/.test(say)) {
        return {
          fishSay: '我凑近了一点又赶紧退回来半步——信纸上只露出一半句子，像是写给明天傍晚的提醒。我不太敢替你往下念，要不你决定是全部抽出来，还是先夹回封套里？',
          narration: '掀开的那一角飘出一点晒过太阳的纸香。窗外远处响起一声很轻的雷鸣，邮局柜台上的沙漏不知什么时候开始缓缓往下漏。',
        };
      }
      return {
        fishSay: '嗯，我也觉得刚才只看一角刚刚好。你看信封背面还贴着半张云朵形状的回执贴纸，像是在等我们回一句什么，但现在留白也挺有意思的。',
        narration: '微风推开半扇百叶窗，信封边角轻轻翻动了一下。天边透出一道淡金色的云隙，照在柜台一排尚未盖章的明信片上。',
      };
    }
    if (firstBranch === 'wait') {
      if (classifyCloudPostBranch(say) === 'open') {
        return {
          fishSay: '既然晾得差不多了，现在拆开也稳妥多啦。我帮你按住信封边，你来抽信纸——咦，里面夹着一张印着小云朵的回邮票，像是写给明天傍晚的约会提醒。',
          narration: '微潮的封口顺着指尖轻轻分开，带出一点晒过阳光的旧纸香。窗外的云雾散开一条缝，微弱的金光照在邮局木桌上。',
        };
      }
      if (/烘干|茶|擦|暖|吹/.test(say)) {
        return {
          fishSay: '好主意，我把信封离茶壶远一点放着，免得烤卷了边。烘干以后邮戳边上多出了一枚小小的鱼尾巴印记——肯定不是我偷偷盖的！',
          narration: '壶口冒出细细一缕白气，信封上的湿痕渐渐消散。柜台上的铜铃无风自响了一声，窗外的云雾散开一小块，露出浅蓝的天空。',
        };
      }
      return {
        fishSay: '那就先听你的，把它稳稳收好。我顺手在记事簿上写下收件时间，免得明天太阳一出来我们就忘了这封信。',
        narration: '铜邮筒的盖子轻轻合上，发出一声沉稳的咔哒。窗外漂过一朵圆滚滚的云，邮局屋顶的雨滴声渐渐稀落下来。',
      };
    }
    return {
      fishSay: '你总能想到我没想过的办法。我把邮戳拓了一张小样留底，这样不管待会儿决定拆还是寄，咱们都有个凭证，怎么样？',
      narration: '毛巾吸走了信封上的水汽，桌上的蓝墨水瓶映出窗外流动的云影。远处的云梯尽头传来一声悠长的汽笛，提醒傍晚的班次快到了。',
    };
  }
  const fishSay = /寄|回信|写|留/.test(say)
    ? '好呀，那今天这封来自明天的信就算正式在云上邮局落档啦。我把备用邮票和铅笔都摆在手边，剩下的故事留给咱们慢慢接着写。'
    : '呼，这一趟忙下来还挺安心的。不管明天这封信会带来什么消息，我都陪你守着柜台，下一段怎么发展由你来定。';
  return {
    fishSay,
    narration: '夕阳把云上邮局的窗框染成了暖橙色，风铃停在半空轻轻摇晃。桌面上的信封与记事簿安静地并排躺着，等待下一次翻开。\n\n【离线模拟提示】本篇 3 轮离线模拟演示已完成（全部为本地预写回应，未调用真实模型）。你可以切回「自己接写」继续编写，或刷新页面体验其他分支。',
  };
}

function simulateCustomReply(story, companionTurns, say) {
  const step = companionTurns.length;
  const title = story.title;
  if (step === 0) {
    if (/等|停|退|先不|观望|冷静/.test(say)) {
      return {
        fishSay: '我赞成先稳一稳。刚才我也觉得这里有点新鲜又有点摸不清规律，咱们先多看两眼再动手，不吃亏。',
        narration: `围绕着「${title}」的空气安静了一拍，光线从侧面缓缓移过，露出刚才没注意到的细小痕迹。`,
      };
    }
    if (/看|查|问|走近|打开|摸|拿/.test(say)) {
      return {
        fishSay: '等等我呀，你动作也太快了！不过既然已经走近了，我就替你在旁边盯着动静，有什么不对我马上喊你。',
        narration: `随着你的动作，「${title}」眼前的景象微微起了变化，一阵轻风掠过，带来新的声音与线索。`,
      };
    }
    return {
      fishSay: '咦，这个思路挺有意思的。我先记下你的提议，不过具体往哪边走，我还是想听听你下一步的打算。',
      narration: `周围的节奏跟着放慢了些许，「${title}」里的细节在静默中一点点浮现出来。`,
    };
  }
  if (step === 1) {
    const cautious = /等|停|退|先不|观望|冷静/.test(companionTurns[0].say);
    return {
      fishSay: cautious
        ? '看来刚才先等一等是对的，现在看得清楚多了。我把能用到的东西都理到一边，接下来怎么试由你拍板。'
        : '接上刚才那一幕，事情好像真的顺着咱们的步子动起来了。我不太敢替你做决定，你打算收尾还是再探一步？',
      narration: '四周的光影又往前挪了一小段，方才留下的动静渐渐回响出回应，场中的气氛变得愈发清晰。',
    };
  }
  return {
    fishSay: '好啦，这三轮跟着你走下来挺过瘾的。剩下的篇幅我就不抢答啦，交给你慢慢往下写。',
    narration: `「${title}」暂告一段落，四周恢复了平静，只留下方才一起走过的痕迹。\n\n【离线模拟提示】本篇 3 轮离线模拟演示已完成（全部为本地预写回应，未调用真实模型）。你可以切回「自己接写」继续编写，或新建故事 / 刷新页面重新体验。`,
  };
}

export function previewCall(config = {}) {
  const simulateCompanion = config?.simulateCompanion === true;
  const stories = new Map();
  const revisions = new Map();
  const options = simulateCompanion
    ? { ok: true, enabled: true, external: false, limit: 200, companion: { available: true, simulated: true } }
    : { ok: true, enabled: true, external: false, limit: 200 };
  let nextId = 1;
  if (simulateCompanion) {
    const seed = createNotebook(CLOUD_POST_SEED, CLOUD_POST_ID, Date.now());
    stories.set(seed.id, seed);
  }
  return (method, input) => {
    let story = stories.get(input.id);
    if (method === 'notebooks' && !input.id) {
      const items = Array.from(stories.values(), notebookCard).sort((left, right) => right.updated - left.updated);
      return { ...options, items, ...(simulateCompanion ? { featuredId: CLOUD_POST_ID } : {}) };
    }
    if (method === 'notebookCreate') {
      const id = simulateCompanion ? String(nextId++) : String(stories.size + 1);
      story = createNotebook(input, id, Date.now());
    }
    const updating = method === 'notebookTurn' || method === 'notebookFinish';
    if (updating) {
      if (!story) return { ok: false, error: '没有找到这篇故事。' };
      if (input.stamp !== (revisions.get(story.id) ?? 0)) return { ok: false, error: '进度已更新，请重新读取后再发送。' };
    }
    if (method === 'notebookFinish') story = setNotebookFinished(story, input.finished, Date.now());
    if (method === 'notebookTurn') {
      if (simulateCompanion && input.mode === 'companion') {
        if (story.sample) return { ok: false, error: '离线短篇不支持鱼独立回应，请使用短篇方式继续。' };
        if (story.turns.length >= options.limit) return { ok: false, error: '这篇已到本次试玩的回合上限，仍可回看全文。' };
        let say;
        try {
          say = checkNotebookTurn(story, input, options.limit, true);
        } catch (reason) {
          return { ok: false, error: reason.message || '请先填好必填内容。' };
        }
        const companionTurns = story.turns.filter((turn) => turn.mode === 'companion');
        if (companionTurns.length >= 3) return { ok: false, error: DEMO_FINISHED_ERROR };
        const generated = story.id === CLOUD_POST_ID
          ? simulateCloudPostReply(companionTurns, say)
          : simulateCustomReply(story, companionTurns, say);
        story = appendNotebookTurn(story, input.mode, say, generated.narration, Date.now(), generated.fishSay);
      } else {
        const say = checkNotebookTurn(story, input, options.limit);
        story = appendNotebookTurn(story, input.mode, say, input.narration, Date.now());
      }
    }
    if (!story) return { ok: false, error: '没有找到这篇故事。' };
    if (updating) revisions.set(story.id, input.stamp + 1);
    stories.set(story.id, story);
    return { ...options, story: structuredClone(story), stamp: revisions.get(story.id) ?? 0 };
  };
}
