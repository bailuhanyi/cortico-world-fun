import { STORY_AUTO_BATCH_MAX } from './story-runtime.js';

const FULL_QUERY = { type: 'boolean', description: '跳过 10 分钟记忆化，重取完整结果。' };
/**
 * 文字通道关着时不暴露的故事工具：`start/act` 调了也只会报「未开启」，
 * `places/current/recap/schedule` 是文字通道在推进时才会用的查询。
 * 保留 `candidates` / `detail` 两个，应对聊天里问「有什么故事」。
 */
export const STORY_TEXT_ONLY = [
  'fun_story_start', 'fun_story_act', 'fun_story_places', 'fun_story_current', 'fun_story_recap', 'fun_story_schedule',
];

/** 工具声明（不含 handler）；describe 与 tools() 共用。 */
export const FUN_TOOL_DECLS = [
{
    name: 'fun_places',
    tags: ['read', 'snapshot'],
    description: '查询地点、当前开放状态与可逛项目。',
    parameters: {
      type: 'object',
      properties: {
        count: { type: 'integer', description: '看几个，默认 4。', minimum: 1, maximum: 8 },
        kind: {
          type: 'string',
          description: '筛一类：大类（「户外」）、感受（「室内」「夜」「免费」）或某处正名（「猫咖」）。',
        },
        all: { type: 'boolean', description: 'true = 列全部地点，忽略 count。' },
        now: { type: 'boolean', description: 'true = 查看此刻推荐的五处地点。' },
      },
      additionalProperties: false,
    },
  },
{
    name: 'fun_place_save',
    tags: ['write'],
    description: '新建或修改用户自建地点，不可修改内置预设，不支持删除。新建不传 id，name、desc 必填且不可重名；编辑须传已有自建地点 id，仅更新所传字段。areas 为可逛项目；可用 setHome:true 设为住所。描写只写场景，不写路线、坐标或方向。',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '编辑时填已有自建地点 ID；新建省略。' },
        name: { type: 'string', maxLength: 40, description: '地点名，新建必填。' },
        desc: { type: 'string', maxLength: 400, description: '地点描写，新建必填。' },
        aliases: { type: 'array', maxItems: 8, items: { type: 'string', maxLength: 40 } },
        tags: { type: 'array', maxItems: 8, items: { type: 'string', maxLength: 20 } },
        kind: { type: 'string', maxLength: 40 },
        hours: { type: 'object', properties: { open: { type: 'string' }, close: { type: 'string' } }, required: ['open', 'close'], additionalProperties: false },
        crowd: { type: 'string', enum: ['quiet', 'normal', 'packed'] },
        recommendedOutfit: { type: 'string', maxLength: 40 },
        areas: { type: 'array', maxItems: 30, items: { type: 'string', maxLength: 40 }, description: '可逛项目；非空时成为可玩场所，空数组清空项目。' },
        souvenirs: { type: 'array', maxItems: 20, items: { type: 'string', maxLength: 40 } },
        photoSpots: { type: 'array', maxItems: 20, items: { type: 'string', maxLength: 60 } },
        randomEvents: { type: 'array', maxItems: 20, items: { type: 'string', maxLength: 120 } },
        food: { anyOf: [
          { type: 'object', properties: { verb: { type: 'string', enum: ['吃', '喝'] }, items: { type: 'array', maxItems: 20, items: { type: 'string', maxLength: 30 } } }, required: ['verb', 'items'], additionalProperties: false },
          { type: 'null' },
        ] },
        style: { type: 'string', maxLength: 160 },
        setHome: { type: 'boolean', description: 'true = 保存成功后将该地点设为当前住所。' },
      },
      additionalProperties: false,
    },
  },
{
    name: 'fun_go',
    tags: ['write'],
    description: '开始一趟出游，返回当下描写与可逛项目；续走未完行程时改填 tripId。steps>1 在同一地点批量逛，遇待选项或故事即停；不接受 area/note/buy/photo/consume，收获另用 fun_wander 记录。place 用 fun_places 给的地点名或别名。',
    parameters: {
      type: 'object',
      properties: {
        place: { type: 'string', description: '去哪儿，如「海洋馆」。' },
        company: { type: 'string', description: '同行人，可选；一个人不填。' },
        tripId: { type: 'string', description: '继续这趟未完行程时填 fun_journal 返回的行程 ID。' },
        steps: { type: 'integer', minimum: 1, maximum: 8, description: '默认 1 只进门；2–8 表示进门后在当前地点连续逛几处，遇待选项即停并汇总。' },
        autoHome: { type: 'boolean', description: '可选，默认 false。设为 true 时，逛完请求步数后若未遇待选项、故事或失败，自动回家并合并回家回执。' },
        homeNote: { type: 'string', description: '可选，仅 autoHome 为 true 时传给回家备注（最多 120 字）。' },
      },
      additionalProperties: false,
    },
  },
{
    name: 'fun_wander',
    tags: ['write'],
    description: '在当前地点逛一处；可记录本次真实收获。选项式故事的待选项请在故事手账里处理。',
    parameters: {
      type: 'object',
      properties: {
        area: { type: 'string', description: '逛哪儿，如「过山车」；不填自动挑一处没逛过的。' },
        note: { type: 'string', description: '一句话，可选。' },
        buy: { type: 'string', description: '买了什么，填 souvenir 名。' },
        photo: { type: 'string', description: '在哪儿拍照，填 photoSpot 名。' },
        consume: { type: 'string', description: '只填这处真有的品类。只记名字不记味道——味道用 feast_menu/feast_eat 去「鱼的每一天」点。' },
      },
      additionalProperties: false,
    },
  },
{
    name: 'fun_home',
    tags: ['write'],
    description: '回家，把已发生的经历记入纪念册。',
    parameters: {
      type: 'object',
      properties: {
        note: { type: 'string', description: '一句话，可选。' },
        draftId: { type: 'string', description: '按已有记录结束未完行程时填 fun_journal 返回的行程 ID；结束正在逛的不填。' },
      },
      additionalProperties: false,
    },
  },
  { name: 'fun_home_room', tags: ['read', 'write', 'snapshot'], description: '读取房间状态；主对话开启或切换日常活动时，顺手调用本工具同步姿势与备注：sleeping 睡觉休息、reading 看书学习、watching 看剧看片、gaming 打游戏、painting 画画、cooking 做饭泡茶、cards 玩牌桌游、chatting 聊天、looking_outside 看窗外、idle 发呆放空。仅同步活动开启或切换，不因同一活动延续而重复调用，也不会写入出游经历。', parameters: { type: 'object', properties: { activity: { type: 'string', description: '可选：idle / reading / watching / cards / gaming / painting / cooking / looking_outside / sleeping / chatting。' }, note: { type: 'string', description: '可选房间备注。' }, pose: { type: 'string', description: 'activity 的兼容别名。' } }, additionalProperties: false } },
{
    name: 'fun_story',
    tags: ['write'],
    description: '管理本地故事工坊：校验/预览只读，导入、改绑地点、启停、删除要指定 action。需打开「聊天里也能管故事」才挂。',
    parameters: { type: 'object', properties: {
      action: { type: 'string', enum: ['list', 'template', 'validate', 'preview', 'playtest', 'export', 'import', 'rebind', 'enable', 'disable', 'remove'] },
      id: { type: 'string', description: '已有包 ID（list 取）。' },
      json: { type: 'string', description: '完整包 JSON，≤32 KB；validate/preview 不保存。' },
      placeId: { type: 'string', description: 'template 绑定的地点 ID；rebind 要绑到的新地点 ID（list 可查）。' },
      bindPlaceId: { type: 'string', description: 'import 时把包里不存在的地点改绑到这处已有地点。' },
      mode: { type: 'string', enum: ['static', 'free'], description: 'template 类型：static 选项式（默认）/ free 场景包。' },
      area: { type: 'string', description: 'preview 的项目，默认起始项目。' },
      time: { type: 'string', description: 'preview 的测试时刻 HH:MM，默认现在。' },
      path: { type: 'array', maxItems: 16, items: { type: 'string', maxLength: 24 }, description: 'playtest 已选的路径，只用临时状态。' },
      replace: { type: 'boolean', description: 'import 覆盖同 ID 包时设 true。' },
    }, required: ['action'], additionalProperties: false },
  },
{
    name: 'fun_story_places', tags: ['read', 'snapshot'],
    description: '查询故事地点索引或单个地点详情；只读，不开始出游。',
    parameters: { type: 'object', properties: { id: { type: 'string', description: '地点 ID；不填返回索引。' }, full: FULL_QUERY }, additionalProperties: false },
  },
{
    name: 'fun_story_candidates', tags: ['read', 'snapshot'],
    description: '查询可用故事候选和公开简介（不含未来分支）；只读。',
    parameters: { type: 'object', properties: { full: FULL_QUERY }, additionalProperties: false },
  },
{
    name: 'fun_story_detail', tags: ['read', 'snapshot'],
    description: '查询一篇故事的公开资料与可用原因，不含节点全文。',
    parameters: { type: 'object', properties: { id: { type: 'string', description: '故事 ID。' }, full: FULL_QUERY }, required: ['id'], additionalProperties: false },
  },
{
    name: 'fun_story_current', tags: ['read', 'snapshot'],
    description: '查询当前故事的状态、已发生片段与待选项；不推进。',
    parameters: { type: 'object', properties: { full: FULL_QUERY }, additionalProperties: false },
  },
{
    name: 'fun_story_recap', tags: ['read', 'snapshot'],
    description: '查询已结束故事的事实回顾，只含实际发生。',
    parameters: { type: 'object', properties: { id: { type: 'string', description: '回忆 ID；不填取最近。' }, full: FULL_QUERY }, additionalProperties: false },
  },
{
    name: 'fun_story_schedule', tags: ['read', 'snapshot'],
    description: '生成候选的可复制短文本；复制不写日程、不出发。',
    parameters: { type: 'object', properties: { id: { type: 'string', description: '候选 ID，可选。' }, full: FULL_QUERY }, additionalProperties: false },
  },
  { name: 'fun_journal', tags: ['read', 'write', 'snapshot'], description: '查看行程、纪念品或珍藏；也可珍藏或取消珍藏行程。故事回顾请用 fun_story_recap。', parameters: { type: 'object', properties: { view: { type: 'string', enum: ['trips', 'shelf', 'keepsake'], description: '查看行程、纪念品展示柜或珍藏列表。' }, id: { type: 'string', description: '行程 ID。' }, keep: { type: 'boolean', description: '配合 id 珍藏或取消珍藏。' } }, required: ['view'], additionalProperties: false } },
{
    name: 'fun_story_start', tags: ['write'],
    description: '在聊天里开始一段故事（需开「文字通道也能玩故事」）。先从 fun_story_candidates / detail 取 packId、revision，从 fun_story_current 取 startStamp；开始前会重校验。自由故事可传 party 群聊名单；选项式故事不接受 party。用户明确说要开始才填 confirm:true。',
    parameters: {
      type: 'object',
      properties: {
        packId: { type: 'string', description: '候选里的故事 ID。' },
        revision: { type: 'string', description: '候选里的版本。' },
        startStamp: { type: 'string', description: 'fun_story_current 的 startStamp。' },
        confirm: { type: 'boolean', description: '用户明确说要开始时填 true。' },
        party: { type: 'array', maxItems: 20, description: '自由故事群聊参与者；省略时沿用常驻名单。', items: { type: 'object', properties: { who: { type: 'string', maxLength: 40 }, tag: { type: 'string', maxLength: 100 } }, required: ['who'], additionalProperties: false } },
      },
      required: ['packId', 'revision', 'startStamp', 'confirm'],
      additionalProperties: false,
    },
  },
{
    name: 'fun_story_act', tags: ['write'],
    description: '在聊天里推进当前故事。自由故事可用 say（≤1500 字）或 actions 一次汇总多人发言（每人≤500 字、合计≤1500 字），一组只推进一回合；早提交用 redo 重跑。选项式按回合身份提交：用户回合记 owner，鱼回合由鱼决定；原话对不上先返回 proposalId，确认后再带 proposalId+optionId。close 需 confirm:true。auto 携面板 mode 授权的 token，可用 batch:1–10 批量自演；须已开 autoplay，逐步验票计费，用户回合、待确认与 close 立即停。',
    parameters: {
      type: 'object',
      properties: {
        tripId: { type: 'string', description: 'fun_story_current 的行程 ID。' },
        stamp: { type: 'string', description: 'fun_story_current 的进度戳；变了重读，别猜。' },
        intent: { type: 'string', enum: ['say', 'close', 'redo', 'auto'], description: 'say 推进；close 结束；redo 重跑当前回合；auto 仅执行已授权的鱼回合。' },
        batch: { type: 'integer', minimum: 1, maximum: STORY_AUTO_BATCH_MAX, description: '仅 auto 可用，默认 1；每次最多 10 步、90 秒，不自动续段或结束。' },
        token: { type: 'string', description: 'auto 必填：面板开启鱼自主模式时返回的有效租约 token。不会凭空开启自主模式。' },
        say: { type: 'string', description: '用户原话。' },
        actions: { type: 'array', maxItems: 20, description: '多人动作一次性汇总提交；每条 say ≤500 字，合计 ≤1500 字。', items: { type: 'object', properties: { who: { type: 'string', maxLength: 40 }, say: { type: 'string', maxLength: 500 } }, required: ['who', 'say'], additionalProperties: false } },
        proposalId: { type: 'string', description: '上次返回的提议 ID。' },
        optionId: { type: 'string', description: '确认提交的选项 ID。' },
        from: { type: 'string', description: 'QQ 昵称，仅日志归属，可选。' },
        confirm: { type: 'boolean', description: 'intent 为 close 时填 true。' },
      },
      required: ['tripId', 'stamp', 'intent'],
      additionalProperties: false,
    },
  }
];
