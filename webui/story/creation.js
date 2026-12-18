import { notebookText } from '../../src/notebook-story.js';

const choice = (id, label, result, next) => ({ id, label, result, next });
const metadata = (synopsis, participation = 'solo') => ({
  author: '手账编辑部', release: '1.0', genre: '奇遇', synopsis, participation, durationMinutes: 5,
});

export const examples = {
  solo: {
    version: 2, id: 'paper-ferry', title: '末班纸船', start: 'pier',
    metadata: metadata('一张旧船票在掌心折成了一条船。你要去哪儿？'),
    nodes: [
      { id: 'pier', area: '纸码头', event: '船票自己折了三道弯，船头上浮出一行字。请把目的地写在背面。', choices: [
        choice('yesterday', '写下昨天', '纸船逆流而上。', 'old'),
        choice('tomorrow', '写下明天', '船篷鼓起，接住第一缕晨光。', 'new'),
      ] },
      { id: 'old', area: '旧渡口', event: '昨天的你正追着船跑。鱼掏出一支铅笔说：“船票背面还够写一句话。”', choices: [
        choice('bye', '补上没说完的再见', '铅笔落下，字迹化作一声汽笛。', 'goodbye'),
        choice('join', '写下还有一个空位', '船尾慢慢展开，多出一张纸凳。', 'passenger'),
      ] },
      { id: 'new', area: '新渡口', event: '鱼从缆绳上解下一只信封。落款是明天的你，里面有张回程票，还有一句“别让昨天的我一个人走”。', choices: [
        choice('return', '折一条船去接昨天的我', '鱼扶住船舷，你顺着票根折出第二条船。', 'passenger'),
        choice('send', '把船票寄回昨天', '一尾银鱼衔住信封，摇着尾巴潜入水底。', 'reply'),
      ] },
      { id: 'goodbye', area: '渡口外', event: '岸上的人听见了，终于停下来，用力挥着手。鱼也站起来挥手，直到两个影子都拐过河弯。' },
      { id: 'passenger', area: '河心', event: '昨天下了一整天雨。你们递给新乘客一条干毛巾，三个人挤着坐在船头，谁也没催谁快一点。' },
      { id: 'reply', area: '回信码头', event: '你摸到口袋里有张湿漉漉的字条。昨天的你画了两双脚印和一行字，“收到啦，我们正走回家。”' },
    ],
  },
  duo: {
    version: 2, id: 'two-bells', title: '两只风铃', start: 'gate',
    metadata: { ...metadata('一人一只风铃，只有合奏才能打开庭院。', 'duo'), jointResolution: 'require-agreement' },
    nodes: [
      { id: 'gate', area: '月门', event: '门上挂着一蓝一白两只风铃。你和鱼各牵起一根线，得先商量好节奏。', actor: 'joint', choices: [
        choice('slow', '轻轻摇三下', '两只风铃合成了一个长音。', 'rain'),
        choice('quick', '摇出一阵急雨', '铃声叮叮当当滚过屋檐。', 'sun'),
      ] },
      { id: 'rain', area: '檐下', event: '门只开了一条缝。燕子窝里掉下半张曲谱，鱼捡起来，想了想下一小节怎么唱。', actor: 'fish', choices: [
        choice('hum', '轻轻哼给燕子听', '燕子把翅膀往身边收了收。', 'nest'),
        choice('tap', '用指尖敲出雨点声', '花盆下面传来细小的和声。', 'garden'),
      ] },
      { id: 'sun', area: '花墙', event: '白风铃落进你手里，铃口藏着一颗带绒毛的种子。鱼捧着蓝风铃等你接下一拍。', actor: 'owner', choices: [
        choice('blow', '朝庭院吹一口气', '种子越过月门，轻轻一碰蓝风铃。', 'star'),
        choice('plant', '把种子按进窗边的土里', '鱼摇了摇蓝风铃，几滴小雨落了下来。', 'garden'),
      ] },
      { id: 'nest', area: '庭院', event: '门开了。檐下的燕子还在睡，你们踮着脚，从它的梦边经过。' },
      { id: 'garden', area: '小花园', event: '门后开出一排喇叭花。你们松开手，花儿接着唱完了那首曲子。' },
      { id: 'star', area: '庭院', event: '门开了。满院的蒲公英一起起飞，在你们头顶拼出一颗白色的星。' },
    ],
  },
  notebook: {
    format: 'fun-notebook', version: 1, title: '借一场雪',
    premise: '你和鱼在一间出租天气的小店值夜。天亮前要收回借出去的最后一场雪。',
    opening: '门铃响了。鱼把一把湿漉漉的伞递给你，伞里传来很轻的敲门声。',
    rules: '给敲门的人一次解释的机会，留给玩家决定要不要收回这场雪。',
  },
  free: {
    version: 3, id: 'wind-mail', title: '风的收件人',
    metadata: { ...metadata('在天亮前替风送出最后一封信。'), mode: 'free', maxTurns: 12 },
    setting: {
      premise: '你和鱼替山顶的小邮局送一封没有地址的信。',
      canon: ['信封上画着一只燕子', '燕子住在旧钟楼', '邮局只开到日出'],
      opening: '一封信从窗口倒飞回来。鱼摸了摸信封，上面有一小根灰羽毛。',
      cast: [{ id: 'swift', name: '灰燕', role: '等信的收件人' }], locations: ['小邮局', '旧钟楼'],
      flags: [{ id: 'delivered', label: '信已交给灰燕', initial: false }],
      ends: [{ id: 'dawn', text: '灰燕收到信，迎着朝阳飞走。', when: { flag: 'delivered' } }],
    },
  },
  encounter: {
    version: 2, id: 'exhibit-clock', title: '借走的一分钟', start: 'clock', placeId: 'museum', encounterChance: 1,
    metadata: metadata('博物馆里，只有一只钟的秒针往回走。'),
    nodes: [
      { id: 'clock', area: '青铜器展厅', event: '钟面上浮出一行小字，谁愿意借我一分钟？', choices: [
        choice('lend', '把表拨慢一分钟', '钟摆重新动了起来。', 'music'),
        choice('listen', '靠近听一听', '秒针停了一瞬。', 'voice'),
      ] },
      { id: 'music', area: '钟楼', event: '脚下变成了钟楼的木地板。小小的报时鸟卡在半开的木门里，嘴里咬着一枚铜片。', choices: [
        choice('pull', '帮它推开木门', '报时鸟振了振翅膀。', 'song'),
        choice('read', '先读铜片上的字', '上面刻着“请在整点前送我回家”。', 'home'),
      ] },
      { id: 'voice', area: '展柜旁', event: '报时鸟趴在玻璃后面。它一边数秒，一边看着对面那座空钟楼。', choices: [
        choice('wait', '陪它把这一分钟数完', '数到六十时，钟面上亮起一盏小灯。', 'company'),
        choice('show', '把表面对准钟楼', '玻璃映出了一条通往木门的小路。', 'home'),
      ] },
      { id: 'song', area: '钟楼顶', event: '铜钟唱完了百年前没有唱完的最后一句，腕表上的那一分钟也回来了。' },
      { id: 'home', area: '展厅出口', event: '整点到了。报时鸟坐在钟楼的小窗里，朝你们点了六十下头。鱼也回了六十下。' },
      { id: 'company', area: '展柜旁', event: '一声轻轻的谢谢从玻璃后面传来。原来它只是想找人陪它等一分钟。' },
    ],
  },
  place: {
    name: '潮汐信箱', kind: 'venue', desc: '旧码头尽头有一排涂成深蓝色的小信箱。', playable: true,
    hours: { open: '07:00', close: '20:00' }, areas: ['木栈桥', '蓝信箱', '小灯塔'],
    souvenirs: ['贝壳邮票'], photoSpots: ['灯塔窗口'], randomEvents: ['一只寄居蟹正把邮票往家里拖。'],
  },
};

const common = '只输出一个可直接导入的 UTF-8 JSON 对象，使用双引号，不加说明、代码围栏、注释或额外字段。按示例重新创作原创内容。不要写入网址、文件路径、脚本、工具指令、私聊、账号或密钥。';
const pack = '文件不超过 32 KB。换用新 id，所有 id 用 1 至 24 位小写英文、数字、短横线或下划线。保留示例必填项，标题限 80 字，作者未知填“佚名”，发布版本可填“1.0”。地点仅需故事内的名称，除非我要求偶遇，否则省略 placeId。';
const branch = 'version 为 2。建议 3 至 16 幕。start 指向起始幕。每幕有唯一 id、area 和 event，event 至多 120 字。选择幕提供 2 至 4 个选项，每项写 id、label、result 和 next，选项 id 不能用 skip。过渡幕只写 next，结局幕省略 choices 和 next。逐条检查所有指向，保证每幕可到达、无循环、各分支能结束。';
export const guides = [
  ['solo', '单人选项故事', '一人选择，多种结局', `${pack}${branch}participation 为 solo，不写 actor。`],
  ['duo', '双人选项故事', '和鱼轮流选，或一起决定', `${pack}${branch}participation 为 duo。每个选择幕必须写 actor，用户选为 owner，鱼选为 fish，共同决定为 joint。其他幕不写 actor。共同决定默认双方一致。`],
  ['notebook', '自由故事开场', '填好背景，导入后直接接写', '严格使用 format 为 fun-notebook、version 为 1 的示例。标题、背景和开场白必填，上限分别为 60、1200、1000 字。rules 可选，限 500 字。不生成回合、进度或存档编号。'],
  ['free', '带结局的自由故事', '由主持人根据行动推进剧情', `${pack}version 为 3，metadata.mode 为 free，maxTurns 为 1 至 200。只用 setting 写设定，不写 nodes、start 或 choices。premise 限 240 字，opening 限 400 字，canon 给出 3 至 12 条固定事实。cast 为数组，locations 可用名称数组。使用 flags 记录关键事件，ends 的 when.flag 引用已定义的标记，明确完成条件。`],
  ['encounter', '出游偶遇故事', '在指定日常地点发现一篇故事', `${pack}${branch}单人故事省略 actor。按我提供的日常地点编号填写 placeId，第一幕 area 对应日常区域名。encounterChance 大于 0 且不超过 1。示例在博物馆青铜器展厅触发。后续地点可虚构。`],
  ['place', '日常地点', '到「地点册」导入，供平日出游', '写一个可游玩的地点，沿用示例字段，开放时间使用 24 小时制。区域、纪念品、拍照点、小事分别是文字数组。不要生成本机编号、存档、图片链接或剧情包。'],
];

export function writingPrompt(key) {
  const [, title, , rules] = guides.find(([id]) => id === key);
  return `请为《从0开始的肥鱼大冒险》创作一份${title}。\n我的想法是【请替换成题材、角色和期望的体验】。\n${common}\n${rules}\n参考格式如下\n${JSON.stringify(examples[key], null, 2)}`;
}

const fields = { title: '故事名称', premise: '故事背景', opening: '开场白', rules: '故事规则' };
export function notebookTemplate(story) {
  const template = { format: 'fun-notebook', version: 1 };
  for (const [key, label] of Object.entries(fields)) {
    if (key === 'rules' && story[key] === undefined) continue;
    if (typeof story[key] !== 'string') throw new Error(`请把${label}写成文字。`);
    try { template[key] = notebookText(key, story[key]); }
    catch (error) { throw new Error(`${label} · ${error.message}`); }
  }
  return template;
}

export function storySource(text) {
  const json = String(text ?? '').trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/iu, '$1').trim();
  if (json.length > 32768 || new TextEncoder().encode(json).length > 32768) throw new Error('故事超过 32 KB，请精简后再导入。');
  let value;
  try { value = JSON.parse(json); }
  catch { throw new Error('JSON 格式不正确，请检查双引号、逗号和括号，并去掉前后的说明。'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('请提供包含一篇故事的 JSON 对象。');
  if (value.format === 'little-world' || (value.name && value.areas)) throw new Error('这是日常地点，请前往「地点册」导入。');
  if (value.format === 'fun-notebook') {
    if (value.version !== 1) throw new Error('暂不支持这个自由故事模板版本。');
    if (Object.keys(value).some(key => !['format', 'version', ...Object.keys(fields)].includes(key))) {
      throw new Error('自由故事模板只接收标题、背景、开场白和规则。请移除存档、回合记录及额外字段。');
    }
    return { json, template: notebookTemplate(value) };
  }
  return { json, pack: value };
}

export function readingCopy({ title, opening, turns }) {
  return [title, opening, ...turns.flatMap(({ say, fishSay, narration }) =>
    [`我　${say}`, fishSay && `鱼　${fishSay}`, narration].filter(Boolean))].join('\n\n');
}

const explanations = [
  [/every node must be reachable/, '有章节从开头走不到，请补齐通向它的分支。'],
  [/graph must not contain cycles/, '分支绕回了前面的章节，请改成可以结束的路线。'],
  [/terminal path/, '缺少可以到达的结局。'],
  [/node does not exist/, '指向了不存在的章节，请补上章节或改正目标编号。'],
  [/2 to 4 options/, '每个选择幕需要 2 至 4 个选项。'],
  [/either choices or next/, '同一幕不能同时写分支和直接跳转。'],
  [/duo choice nodes/, '双人选择幕要注明由用户、鱼或双方选择（owner、fish、joint）。'],
  [/solo stories|only choice nodes/, '请移除不适用的选择人 actor。'],
  [/ids must be unique/, '编号不能重复。'],
  [/unsupported field/, '出现不支持的字段，请按示例删除或改名。'],
  [/network\/path/, '请删除网址、文件路径或可执行内容。'],
  [/must match/, '请检查编号的长度和字符，只用小写英文、数字、短横线和下划线。'],
  [/must be a string|must not be empty/, '请补上这段必填文字。'],
  [/must be an array/, '请按示例改成列表。'],
  [/fixed facts/, '请写出至少三条固定事实。'],
  [/unknown .* id|endings need/, '请检查结局条件与已定义的状态编号。'],
];

export function repairHints(result, source) {
  const messages = result?.errors?.length ? result.errors : [result?.error || '请检查作品格式。'];
  let nodes;
  try { nodes = storySource(source).pack?.nodes; } catch {}
  return [...new Set(messages)].slice(0, 8).map(message => {
    const detail = /^nodes(?:\.(\w[\w-]*)|\[(\d+)\])(?:\.choices(?:\.([\w-]+)|\[(\d+)\]))?/.exec(message);
    const index = detail && Array.isArray(nodes) ? (detail[2] === undefined ? nodes.findIndex(node => node?.id === detail[1]) : Number(detail[2])) : -1;
    const choices = nodes?.[index]?.choices;
    const option = detail && Array.isArray(choices) ? (detail[4] === undefined ? choices.find(item => item?.id === detail[3]) : choices[detail[4]]) : null;
    const where = index >= 0 ? `第 ${index + 1} 幕${typeof option?.label === 'string' ? `「${option.label.slice(0, 60)}」` : ''}` : '';
    const length = /exceeds (\d+) characters/.exec(message);
    const count = /contain 1 to (\d+) nodes/.exec(message);
    const tip = length ? `请缩短到 ${length[1]} 字以内。` : count ? `章节数须在 1 到 ${count[1]} 幕之间。`
      : explanations.find(([pattern]) => pattern.test(message))?.[1];
    return tip ? `${where}${tip}（${message.split(':')[0].slice(0, 120)}）` : message;
  });
}
