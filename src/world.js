/**
 * 从0开始的肥鱼大冒险 World。
 *
 * 她一直「有地方可去，但没有真的去成」：发动态、刷视频、逛客厅都是零碎的，
 * 没有一趟**有头有尾**的出门。这个 World 补的就是这一趟：
 *
 *   - `fun_places` 看今天哪几处开着、人多不多；
 *   - `fun_go` 进门，回执给当下的描写和能逛什么；
 *   - `fun_wander` 一处一处地逛：过山车、鲸豚湾、捞金鱼、同人展台；
 *   - 买纪念品、拍照点各有一个小口子（在 `fun_wander` 回执里递到嘴边）；
 *   - `fun_home` 回家，回执把这一趟收成一句话，交给她 `feast_life_play` 记一笔。
 *
 * **出门许可跟随「她自己的时间」**：`funHomeAutoGo` 只是主人的许可，不再自带
 * 叫醒时段——几点算她自己的时间由「鱼的每一天」的「她自己的时间」决定。
 * 本 World **不读**「鱼的每一天」的日程、不挑地方、不替她出门、也不注册自己的
 * 叫醒定时器；没有别人的叫醒时，这条许可只在提示词里等她主动用。
 *
 * 状态是纯 JSON，落在 `<dataDir>/fun/state.json`；历史保留，跨天超时的行程等待续逛或回家。
 *
 * 红线（World 契约）：不调别的 World 的工具、不读别人的状态或日程文件、
 * `envPromptVars()` 永不抛错、`create()` 保持纯。
 */
import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { DEFAULTS, ID, configGroup, panelText, text } from './config.js';
import {
  CROWD_LABEL, KIND_LABEL, VENUES, allPlaces, findVenue, hasFood, hasScene, hoursState, suggestPlaces,
} from './venues.js';
import {
  areasNow, descNow, eventPool, eventsNow, phaseLabelAt, rareEventsNow,
} from './phases.js';
import {
  cameEarlierToday, dayPhrase, filterRepeatedEvents, historyFor, memoryLine, pickEvent,
  regularLine, untriedAreas,
} from './memories.js';
import {
  blankVenue, cleanOverride, cleanUserVenue, idFromName, isPresetId,
  isUserPlaceId, mergeVenues, parseVenueFile, stringifyVenueFile,
} from './user-venues.js';
import { collectSouvenirs, progressFor, progressLine } from './keepsakes.js';
import { resolveName } from './names.js';
import { filterEventsForArea } from './events.js';
import { explorationFor } from './exploration.js';
import { addMoment, timelineFor, storeRoute, routeText } from './journeys.js';
import { recommendVenue } from './recommendations.js';
import { StoryLibrary, storyResultText } from './story-library.js';
import { readStoryQuery } from './story-read.js';
import { randomUUID } from 'node:crypto';
import { pickStory, advanceStoryChoice, normalizeStoryProgress, storyReferences } from './story-packs.js';
import { describeMemory, describePack, describeStoryTrip, freeStoryStamp, requestStoryDecision, STORY_ACTIONS, storyFailure, storyStamp, StoryAutonomy } from './story-panel.js';
import { jointActor, jointCanVote, jointDecision, jointView } from './joint.js';
import {
  continueFreeSegment, effectiveMaxTurns, freeCanContinue, freeCallsLimit, freeLinePayload, freePromptPayload, freeSummaryText, freeTurn, freeTurnsLeft,
  isFreePack, newFreeState, normalizeFreeActions, normalizeFreeState, normalizeStoryParty, requestFreeLine, requestFreeTurn,
} from './story-free.js';
import { StorySecrets, validateStoryDmSettings } from './story-secrets.js';
import { DEFAULT_STORY_NODE_LIMIT, MAX_STORY_NODE_LIMIT, StoryNodeLimit } from './story-node-limit.js';
import { StoryImages, validateStoryImageSource, validateStoryWorkflow } from './story-images.js';
import { markVenueMigration, markPromotedVenueMigration, migratePromotedVenues, migrateSampleVenue } from './story-venue-migration.js';
import {
  MAX_TRASH_TRIPS, MAX_TRIPS, buySouvenir, closeSession, dayIn, enterVenue, favoriteTrip, hmIn, isStale, minutesIn,
  newState, normalizeState, outingMinutes, outingStatus, recentPlaceIds, recordConsume,
  takePhoto, tripDay, tripSummary, visitedText, wanderOnce,
} from './state.js';

import { autoLimits, budgetStop, normalizeStoryReceipts, publicStoryReceipt, storyBudget, storyFreeRequestKey, storyRequestKey } from './story-reliability.js';
import { StoryDM, addDmUsage, dmBudget } from './story-dm.js';
import { PlaceLibrary } from './place-library.js';
import { ACTIVITIES, ACTIVITY_HINTS, ACTIVITY_LABELS, HomeRoom, defaultActivityAt, phaseAtHour, souvenirCategory } from './home-room.js';
const ENV_PROMPT = fileURLToPath(new URL('./ENV_PROMPT.md', import.meta.url));
/** 面板委派出去的配图请求，在她的提示词里保留多久。 */
const IMAGE_DELEGATION_TTL_MS = 45 * 60 * 1000;
/** 六个只读故事查询的记忆化窗口：同一参数 10 分钟内只回一条「没变化」。 */
const STORY_READ_TTL_MS = 10 * 60 * 1000;
const STORY_AUTO_BATCH_MAX = 10;
const STORY_AUTO_BATCH_MS = 90_000;
const plainStoryReport = (value) => String(value ?? '').replace(/```[\s\S]*?```/g, ' ')
  .replace(/[{}\[\]]/g, ' ').replace(/(?:^|[\s,;])(?:report|narration|turn|stamp|recorded)\s*[:：]/gi, ' ')
  .replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 400);
/** 只读查询里唯一允许穿透缓存、强制重取的参数。 */
const FULL_QUERY = { type: 'boolean', description: '跳过 10 分钟记忆化，重取完整结果。' };
/**
 * 文字通道关着时不暴露的故事工具：`start/act` 调了也只会报「未开启」，
 * `places/current/recap/schedule` 是文字通道在推进时才会用的查询。
 * 保留 `candidates` / `detail` 两个，应对聊天里问「有什么故事」。
 */
const STORY_TEXT_ONLY = [
  'fun_story_start', 'fun_story_act', 'fun_story_places', 'fun_story_current', 'fun_story_recap', 'fun_story_schedule',
];

const msg = (err) => (err instanceof Error ? err.message : String(err));

function clampInt(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

const STATE_LABEL = {
  open: '开着',
  closingSoon: '快关了',
  closed: '已经关了',
};

/** 排序用：开着的 0、快关的 1、关着的 2。 */
const rankOf = (state) => (state === 'open' ? 0 : (state === 'closingSoon' ? 1 : 2));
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
  { name: 'fun_home_room', tags: ['read', 'write', 'snapshot'], description: '读取房间状态；可切换活动并写备注或今天计划，不会写入出游经历。', parameters: { type: 'object', properties: { activity: { type: 'string', description: '可选：idle / reading / watching / cards / gaming / painting / cooking / looking_outside / sleeping / chatting。' }, note: { type: 'string', description: '可选房间备注。' }, pose: { type: 'string', description: 'activity 的兼容别名。' } }, additionalProperties: false } },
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

export class FunWorld {
  #host = null;
  #state = null;
  #started = false;
  #queue = Promise.resolve();
  #now;
  #random;
  #persist = null;
  #rawCfg = null;
  #configAliasSnapshot = {};
  /** 用户自填的地点（从 venues.json 读进内存；同步工具回执要即时用）。 */
  #userVenues = null;
  /** B 阶段：预设覆盖层 `{ [presetId]: {字段: 值} }`，稀疏、只存改过的字段。 */
  #overrides = {};
  #storyLibrary;
  #autonomy = new StoryAutonomy();
  #dm = new StoryDM();
  #storyEpoch = randomUUID();
  #storyCommit;
  /** 文字通道里"待确认"的选项提议（只在内存里，5 分钟或进度变化就失效）。 */
  #textProposal = null;
  #stateError;
  #locationLibrary;
  /** 第七个面板「家」的 2D 房间状态：只写 `fun/home/`，不碰 `state.json`。 */
  #home;
  #storySecrets;
  #storySecretsFactory;
  #storySecretsReady = false;
  #storySecretsPromise = null;
  #storyNodeLimit;
  #storyImages;
  /** 主人在面板上点过「给你画一张」的委派参数（只在内存里，45 分钟或下一次委派就换掉）。 */
  #imageDelegation = null;
  /** 自动配图：上一次准备过参数的进度戳，同一个戳不重复准备。 */
  #autoImageStamp = '';
  #autoImageSegment = null;
  #venueMigrationError;
  /** 只读故事查询的记忆化：键 = 工具 + 参数，值 = 上一次的完整回执。 */
  #readCache = new Map();
  /** 任何写操作（工具或面板）都 +1；缓存条目的 epoch 对不上就作废。 */
  #cacheEpoch = 0;

  constructor(opts = {}) {
    this.id = ID;
    this.#rawCfg = opts.cfg ?? {};
    this.dataDir = opts.dataDir ?? process.cwd();
    this.language = 'zh';
    this.timezone = opts.timezone || 'Asia/Shanghai';
    this.#now = typeof opts.now === 'function' ? opts.now : () => Date.now();
    this.#random = typeof opts.random === 'function' ? opts.random : Math.random;
    this.#persist = typeof opts.persist === 'function' ? opts.persist : null;
    this.#storySecretsFactory = typeof opts.storySecretsFactory === 'function' ? opts.storySecretsFactory
      : () => new StorySecrets({ dataDir: this.dataDir, onInvalidate: () => this.#dm.cancel(),
        url: () => this.cfg?.funStoryDmUrl, model: () => this.cfg?.funStoryDmModel });
    this.#storyNodeLimit = new StoryNodeLimit({ dataDir: this.dataDir });
    this.#storyImages = new StoryImages({ dataDir: this.dataDir, source: () => this.cfg?.funStoryImageSource });
    this.#locationLibrary = new PlaceLibrary({
      dataDir: this.dataDir,
      venues: () => this.#allPlaces(),
      saveVenue: (raw) => this.#saveVenue(raw),
      removeVenue: (id) => this.#removeVenue(id),
    });
    this.#home = new HomeRoom({ dataDir: this.dataDir, now: () => this.#now() });
    this.#storyLibrary = new StoryLibrary({ file: this.storiesFile(), venues: () => this.#places(), visits: (id) => this.#state ? this.#history(id)?.visitCount ?? 0 : 0, nowMin: () => minutesIn(this.timezone, this.#now()), nodeLimit: () => this.#storyNodeLimitValue(), onCommit: () => this.#bumpCache() });
  }

  get cfg() { return { ...DEFAULTS, ...(this.#rawCfg ?? {}) }; }

  // -------------------------------------------------------------------------
  // 配置（热改：每次用时现读）
  // -------------------------------------------------------------------------

  #on() {
    const v = this.cfg?.funOn;
    return v === undefined || v === null ? Boolean(DEFAULTS.funOn) : Boolean(v);
  }

  #ttlMin() {
    return clampInt(this.cfg?.funSessionTTLMin, 15, 480, Number(DEFAULTS.funSessionTTLMin));
  }

  #askReport() {
    return this.#readConfigAlias('funShareAfter', 'funAskReport', DEFAULTS.funShareAfter);
  }

  #autoOuting() {
    return this.#readConfigAlias('funAutoOuting', 'funHomeAutoGo', DEFAULTS.funAutoOuting);
  }

  #writeConfigPatch(patch) {
    if (!patch || !Object.keys(patch).length) return true;
    try {
      this.#persist?.(patch);
      Object.assign(this.#rawCfg ?? (this.#rawCfg = {}), patch);
      return true;
    } catch (err) {
      this.#host?.log?.warn?.('从0开始的肥鱼大冒险：配置没写进去', { err: msg(err), keys: Object.keys(patch) });
      return false;
    }
  }

  #configAliasValue(primary, legacy, fallback) {
    const raw = this.#rawCfg ?? {};
    const primarySet = raw[primary] !== undefined && raw[primary] !== null;
    const legacySet = raw[legacy] !== undefined && raw[legacy] !== null;
    const primaryValue = primarySet ? Boolean(raw[primary]) : undefined;
    const legacyValue = legacySet ? Boolean(raw[legacy]) : undefined;
    const previous = this.#configAliasSnapshot[primary];
    const primaryChanged = previous !== undefined && primarySet && primaryValue !== previous;
    const legacyChanged = previous !== undefined && legacySet && legacyValue !== previous;
    return primaryChanged && !legacyChanged ? primaryValue
      : legacyChanged && !primaryChanged ? legacyValue
        : primarySet && legacySet && primaryValue !== legacyValue && primaryValue === Boolean(fallback)
          ? legacyValue : primarySet ? primaryValue : legacySet ? legacyValue : Boolean(fallback);
  }

  #readConfigAlias(primary, legacy, fallback) {
    const raw = this.#rawCfg ?? {};
    const value = this.#configAliasValue(primary, legacy, fallback);
    if ((raw[primary] !== value || raw[legacy] !== value)
      && !this.#writeConfigPatch({ [primary]: value, [legacy]: value })) return value;
    this.#configAliasSnapshot[primary] = value;
    return value;
  }

  #syncConfigAliases(patch = {}) {
    const raw = this.#rawCfg ?? {};
    for (const [primary, legacy] of [['funAutoOuting', 'funHomeAutoGo'], ['funShareAfter', 'funAskReport']]) {
      const value = this.#configAliasValue(primary, legacy, DEFAULTS[primary]);
      if (raw[primary] !== value || raw[legacy] !== value) {
        patch[primary] = value;
        patch[legacy] = value;
      }
    }
    return patch;
  }

  #secrets() {
    if (!this.#storySecrets) this.#storySecrets = this.#storySecretsFactory();
    return this.#storySecrets;
  }

  async #prepareStorySecrets() {
    if (this.cfg?.funStoryDM !== true) return null;
    if (!this.#storySecretsPromise) {
      this.#storySecretsPromise = (async () => {
        const secrets = this.#secrets();
        if (!this.#storySecretsReady) {
          await this.#migrateLegacyStoryDm(secrets);
          await secrets.load();
          this.#storySecretsReady = true;
        }
        return secrets;
      })().catch((error) => {
        this.#storySecretsPromise = null;
        throw error;
      });
    }
    return this.#storySecretsPromise;
  }

  async #storyCognition() {
    if (this.cfg?.funStoryDM !== true) return this.#host?.cognition;
    const secrets = await this.#prepareStorySecrets();
    return secrets.cognition(this.#host?.cognition);
  }

  /**
   * 吃喝的味道去不去「鱼的每一天」拿。
   *
   * 这是**用户意愿开关**，不是自动探测：World 不能去探测别的扩展装没装
   * （那本身就是一种依赖，认证要查）。拨关就一个字都不提味道。
   */
  #tasteFromFeast() {
    const v = this.cfg?.funTasteFromFeast;
    return v === undefined || v === null ? Boolean(DEFAULTS.funTasteFromFeast) : Boolean(v);
  }

  /**
   * 把 `worlds.fun` 段里缺的键补成默认值（启动时做一次）。
   *
   * 宿主的 `/api/config` 拿落盘的段**直接**渲染，不合并 defaults：
   *   boolean 缺 → 界面显示 false，而 World 自己按 true 在跑。
   * 只补缺的键，不覆盖用户已有的值；没有 persist 就跳过；绝不抛错。
   */
  #ensureConfigSection() {
    if (!this.#persist) return;
    try {
      const raw = this.#rawCfg ?? {};
      const patch = {};
      this.#syncConfigAliases(patch);
      for (const [key, value] of Object.entries(DEFAULTS)) {
        if (key === 'enabled') continue;
        if (key in raw || key in patch) continue;
        patch[key] = value;
      }
      if (!Object.keys(patch).length) return;
      this.#persist(patch);
      Object.assign(raw, patch);
      for (const primary of ['funAutoOuting', 'funShareAfter']) this.#configAliasSnapshot[primary] = Boolean(raw[primary]);
      this.#host?.log?.info?.('从0开始的肥鱼大冒险：配置段补齐了缺失的键', { keys: Object.keys(patch) });
    } catch (err) {
      this.#host?.log?.warn?.('从0开始的肥鱼大冒险：配置段没补齐（界面可能显示和实际不一致）', { err: msg(err) });
    }
  }

  stateFile() {
    return join(this.dataDir, 'fun', 'state.json');
  }

  /** 用户自填地点的文件。和 state.json 分开放：一个是「她逛到哪」，一个是「主人配了什么」。 */
  venuesFile() {
    return join(this.dataDir, 'fun', 'venues.json');
  }

  storiesFile() { return join(this.dataDir, 'fun', 'stories.json'); }

  // -------------------------------------------------------------------------
  // 场所：预设 + 用户自填
  // -------------------------------------------------------------------------

  /**
   * 地点表：预设 20 处（可带覆盖层）+ 用户自己的（含从旧地点库迁来的不可玩地点）。
   *
   * **永远返回数组，永远不抛错**——场所表读不出来时退回纯预设，
   * 这个 World 照常能逛（降级是第一公民）。
   *
   * 合并规则见 `user-venues.js`：用户改动优先，预设升级照常生效。
   * 这个方法是同步的（工具回执要即时算），所以用户数据在 `#load` 时读进内存。
   */
  #allPlaces() {
    try {
      const users = Array.isArray(this.#userVenues) ? this.#userVenues : [];
      return mergeVenues(VENUES, users, this.#overrides);
    } catch (err) {
      this.#host?.log?.warn?.('从0开始的肥鱼大冒险：场所合并失败，退回预设', { err: msg(err) });
      return [...VENUES];
    }
  }

  /**
   * 能逛的场所：玩法只看这一份。
   *
   * C 版把地点库并进 venues 之后，`#allPlaces()` 里也会有「只是地图上一个点」
   * 的不可玩地点（`playable:false` / 没有能逛的）。出去玩、推荐、行程校验
   * 一律用这里，语义和重构前完全一样。
   */
  #places() {
    return this.#allPlaces().filter((v) => v.playable !== false && Array.isArray(v.areas) && v.areas.length > 0);
  }

  /**
   * 读 venues.json（坏文件、目录不存在一律当空，不抛）。
   * 兼容 A 阶段旧格式：顶层数组或只有 `{ venues: [...] }`。
   */
  async #loadVenueFile() {
    try {
      const raw = JSON.parse(await readFile(this.venuesFile(), 'utf8'));
      return parseVenueFile(raw);
    } catch {
      return { venues: [], overrides: {} };
    }
  }

  /** 写 venues.json（tmp → rename 原子写）；覆盖层与自填地点一起落盘。 */
  async #saveVenueFile(venues, overrides) {
    if (this.#venueMigrationError) throw new Error(this.#venueMigrationError);
    const file = this.venuesFile();
    await mkdir(dirname(file), { recursive: true });
    await markVenueMigration(file);
    await markPromotedVenueMigration(file);
    const tmp = `${file}.tmp`;
    await writeFile(tmp, stringifyVenueFile({ venues, overrides }), 'utf8');
    await rename(tmp, file);
    this.#userVenues = venues;
    this.#overrides = overrides;
    // 地点名/别名/开放时段都进了 `fun_story_places` 与候选卡，写完必须让缓存重取。
    this.#bumpCache();
  }

  /**
   * C 版迁移：把旧地点库 `data.places` 里的「基础地点」搬进 venues.json。
   *
   * 为什么必须保留原 id：relations / homeId / 故事绑定 / 历史行程里存的都是
   * `place-<uuid>`，换 id 等于把这些关系全断掉。
   *
   * 安全线：动任何东西之前先留 `venues.json` 与 `library.json` 的备份；
   * 任何一步失败就回滚 library.json、把错误记到 `#venueMigrationError`
   * （之后 `#saveVenueFile` 一律拒绝，宁可不能存也不要用半套数据覆盖）。
   */
  async #migrateLegacyPlaces() {
    const library = this.#locationLibrary;
    let taken;
    try {
      taken = await library.takeLegacyPlaces();
    } catch (err) {
      this.#venueMigrationError = this.#venueMigrationError
        ?? `旧地点库迁移失败；已保留原文件，暂不允许保存地点。（${msg(err)}）`;
      return;
    }
    const legacy = Array.isArray(taken?.places) ? taken.places : [];
    if (!legacy.length) return;

    const byId = new Map((this.#userVenues ?? []).map((venue) => [venue.id, venue]));
    const extras = [];
    for (const row of legacy) {
      if (!row || typeof row !== 'object' || !row.id) continue;
      const { venue, problems } = cleanUserVenue({
        id: row.id, kind: row.kind, name: row.name, desc: row.desc,
        aliases: row.aliases, tags: row.tags, scene: row.scene,
        playable: false, hours: { open: '00:00', close: '23:59' },
      }, { requireId: true });
      if (!venue) {
        this.#host?.log?.warn?.('从0开始的肥鱼大冒险：旧地点没法迁移，先跳过', { id: row.id, problems });
        continue;
      }
      // 迁移来的地点是「地图上的一个点」，不是能逛的场所。
      venue.playable = false;
      byId.set(venue.id, venue);
      extras.push({ id: venue.id, style: row.style, relations: row.relations, cover: row.cover, coverFocus: row.coverFocus });
    }

    const restoreLibrary = async () => {
      if (taken?.backup) await copyFile(taken.backup, library.file).catch(() => {});
    };
    // venues.json 也留一份备份（不存在就跳过）。
    try {
      const file = this.venuesFile();
      const bytes = await readFile(file).catch((err) => {
        if (err?.code === 'ENOENT') return null;
        throw err;
      });
      if (bytes) await writeFile(`${file}.bak-c-${Date.now()}`, bytes, { flag: 'wx' });
    } catch (err) {
      await restoreLibrary();
      this.#venueMigrationError = this.#venueMigrationError
        ?? `地点表备份失败；已保留原文件，暂不允许保存地点。（${msg(err)}）`;
      return;
    }
    try {
      await this.#saveVenueFile([...byId.values()], this.#overrides ?? {});
    } catch (err) {
      await restoreLibrary();
      this.#venueMigrationError = this.#venueMigrationError
        ?? `旧地点迁移写入失败；已从备份恢复地点库，暂不允许保存地点。（${msg(err)}）`;
      return;
    }
    for (const item of extras) {
      try {
        await library.adoptExtras(item.id, item);
      } catch (err) {
        await restoreLibrary();
        this.#venueMigrationError = this.#venueMigrationError
          ?? `旧地点的画风/关联/封面迁移失败；已从备份恢复地点库，暂不允许保存地点。（${msg(err)}）`;
        return;
      }
    }
    this.#host?.log?.info?.('从0开始的肥鱼大冒险：旧地点库已并进地点表', { migrated: extras.length });
  }

  // -------------------------------------------------------------------------
  // 提示词
  // -------------------------------------------------------------------------

  /** This World adds no dynamic venue list to the always-present prompt. */
  envPromptVars() {
    if (!this.#on()) return { fun_places_block: '' };
    return { fun_places_block: this.#imageDelegationBlock() + this.#selfGoBlock() };
  }

  /**
   * 主人允许她自己出门时，加一句许可：不限次数，但要落在她当天的日程里。
   * 时段不归本插件管——「她自己的时间」由「鱼的每一天」决定，那边叫醒她时，
   * 这一段许可让她可以把空着的时段当成出门的许可；本插件不叫醒、不挑地方。
   */
  #selfGoBlock() {
    if (!this.#autoOuting()) return '';
    return '\n\n### 主人允许你自己出门（不限次数）\n'
      + '想出去就出去，不用等主人开口。出门的时间跟着「鱼的每一天」的「她自己的时间」走：'
      + '那边叫醒你时，先用 feast_life_now 看这会儿本来安排了什么——日程空着，就把这一趟当成你自己的出门；'
      + '写着上班、通勤或睡觉就不出门。要改计划就用 feast_life_adjust 把这一段改成出门；'
      + '几点、去哪儿、去几次都由你和主对话定，我不会替你挑地方，也不会自己把你送出门。回来用 feast_life_play 记一笔。';
  }

  /**
   * 面板只生成"委派参数"，真正画图的是主对话（也就是她）。参数如果只留在面板上，
   * 她永远不知道主人点过这一下——所以把还没过期的那一份递进提示词里，让"想不想画"有据可依。
   */
  #imageDelegationBlock() {
    const pending = this.#imageDelegation;
    if (!pending) return '';
    const age = this.#now() - pending.at;
    if (!(age >= 0 && age <= IMAGE_DELEGATION_TTL_MS)) { this.#imageDelegation = null; return ''; }
    const scene = pending.scene ? `scene 填「${pending.scene}」` : 'scene 不用填';
    const outfits = pending.outfits ? `outfits 填「${pending.outfits}」` : 'outfits 按当时的样子';
    const when = age < 60_000 ? '刚刚' : `${Math.round(age / 60000)} 分钟前`;
    const title = pending.by === 'auto'
      ? `### 这一处可以配一张图（${when}自动准备的参数）`
      : `### 主人刚在面板上给你点了一张图（${when}）`;
    if (pending.by === 'auto') return `\n\n${title}\n`
      + `这是刚推进到的故事画面，请调用 imggen_draw 按以下参数配一张图：${scene}，${outfits}，prompt 用「${pending.prompt}」。\n`
      + '画完后别反复重画同一幕。这条 45 分钟后自己消失，不要反复提。';
    return `\n\n${title}\n`
      + `用 imggen_draw 画的话：${scene}，${outfits}，prompt 用「${pending.prompt}」。\n`
      + '想画就画；不想画、或者已经画过了就不用管。这条 45 分钟后自己消失，不要反复提。';
  }

  // -------------------------------------------------------------------------
  // 工具
  // -------------------------------------------------------------------------

  tools() {
    // 工具面按开关收窄，schema 是每轮都要带的固定开销：
    //   · 文字通道关着 → 只留 candidates / detail，应付聊天里「有什么故事」；
    //   · 作者工具默认不挂（面板走 #invoke，不靠工具写故事）。
    // 宿主每轮会重新取一次 tools()，改开关立即生效。
    const textOn = this.cfg?.funStoryTextOn === true;
    const authorOn = this.cfg?.funStoryAuthorInChat === true;
    const hidden = new Set();
    if (!textOn) for (const name of STORY_TEXT_ONLY) hidden.add(name);
    if (!authorOn) hidden.add('fun_story');
    return FUN_TOOL_DECLS
      .filter((decl) => !hidden.has(decl.name))
      .map((decl) => ({
        ...decl,
        handler: (args) => this.#runTool(decl.name, args ?? {}),
      }));
  }

  /** 写操作把整张只读缓存清掉；读操作不动。 */
  #bumpCache() {
    this.#cacheEpoch += 1;
    if (this.#readCache.size) this.#readCache.clear();
  }

  /** 缓存键：参数按键名排序，`full` 不参与（它只是穿透，不是另一个查询）。 */
  #readCacheKey(name, args) {
    const { full: _full, ...rest } = args ?? {};
    const keys = Object.keys(rest).sort();
    return `${name}\u0000${this.language}\u0000${JSON.stringify([this.cfg?.funStoryFree, this.cfg?.funStoryFreeTurns, keys.map((key) => [key, rest[key]])])}`;
  }

  /**
   * 命中就回一条短回执：`{ok, unchanged:true, since, hint}`。
   *
   * 只读工具的大头是 `fun_story_places` / `fun_story_candidates`（各约 1.8k 字符）；
   * 同一份东西一天问六次就是一万字符。`full:true` 是逃生门，绕过记忆化重取。
   */
  #readCacheGet(name, args) {
    if (args?.full === true) return null;
    const hit = this.#readCache.get(this.#readCacheKey(name, args));
    if (!hit || hit.epoch !== this.#cacheEpoch) return null;
    const age = this.#now() - hit.at;
    if (!(age >= 0 && age <= STORY_READ_TTL_MS)) {
      this.#readCache.delete(this.#readCacheKey(name, args));
      return null;
    }
    const short = {
      ok: true, unchanged: true, since: hit.since, tool: name,
      hint: '同一查询 10 分钟内结果没变；上下文里已有完整内容就别再问。被截断了再加 full:true 重取一次。',
    };
    return { ...short, text: JSON.stringify(short) };
  }

  /** 只在成功时记；失败不缓存，免得把一次临时错误钉住 10 分钟。 */
  #readCacheSet(name, args, result, epoch) {
    // A write may have committed while this snapshot was being read. Never certify it
    // with the new epoch or replace a newer cache entry with this late result.
    if (epoch !== this.#cacheEpoch) return;
    this.#readCache.set(this.#readCacheKey(name, args), {
      epoch,
      at: this.#now(),
      since: hmIn(this.timezone, Number(result?.queryAt) || this.#now()),
    });
  }

  #runTool(name, args) {
    if (name === 'fun_story_act' && args?.intent === 'auto') {
      return this.#storyAutoBatch(args).then((result) => {
        const trip = result.trip;
        const payload = { ok: result.ok, tripId: trip?.id ?? args.tripId, stamp: trip?.stamp ?? args.stamp,
          state: trip?.state ?? null, step: trip?.step ?? null, actor: trip?.actor ?? null,
          pending: trip?.pending ?? null, nextArea: trip?.nextArea ?? null, budget: trip?.budget ?? null,
          batch: result.batch ?? null, ...(result.error ? { error: result.error } : {}) };
        return { ...payload, text: JSON.stringify(payload), ...(result.ok ? {} : { failed: true }) };
      });
    }
    const decl = FUN_TOOL_DECLS.find((item) => item.name === name);
    if (name === 'fun_story_act' && ['say', 'redo'].includes(args?.intent)) {
      return this.#serial(async () => {
        this.#bumpCache();
        if ((this.#state?.session ?? this.#state?.draft)?.storyRun?.free) {
          return { pending: this.#tool(name, args) };
        }
        return { result: await this.#tool(name, args) };
      }).then(({ pending, result }) => pending ?? result)
        .catch((error) => ({ text: `[${name} 失败] ${msg(error)}`, failed: true }));
    }
    if (['fun_story_candidates', 'fun_story_detail', 'fun_story_schedule'].includes(name)) {
      // Start catalog reads after preceding writes, but wait outside the queue so a
      // pending catalog cannot block a later import. Other reads retain their full
      // serialized lifetime, including the asynchronous place-library snapshot.
      return this.#serial(() => ({ pending: this.#tool(name, args) }))
        .then(({ pending }) => pending)
        .catch((err) => ({ text: `[${name} 失败] ${msg(err)}`, failed: true }));
    }
    return this.#serial(async () => {
      // Story-library writes invalidate only after a successful save (including author aliases).
      if (name !== 'fun_story' && decl?.tags?.includes('write')) this.#bumpCache();
      const previous = this.#state ? structuredClone(this.#state) : null;
      try {
        return await this.#tool(name, args);
      } catch (err) {
        this.#state = previous;
        return { text: `[${name} 失败] ${msg(err)}`, failed: true };
      }
    });
  }

  async #tool(name, args) {
    this.#ensureStarted();
    switch (name) {
      case 'fun_places': return args?.now === true ? this.#startTool() : this.#placesTool(args);
      case 'fun_go': return this.#goOuting(args);
      case 'fun_wander': return await this.#wanderTool(args, this.#state.session?.storyRun?.participation === 'duo' ? 'fish' : undefined);
      case 'fun_home': {
        if ((this.#state.session ?? this.#state.draft)?.storyRun?.participation === 'duo') return { failed: true, text: '双人故事由用户在故事面板明确结束，鱼不能代替用户回家。' };
        return await this.#homeTool(args);
      }
      case 'fun_home_room': { if (!args?.activity && !args?.pose && !args?.note) return await this.#homeStateTool(); const state = await this.#homeState(); return await this.#homeActivityTool({ activity: args.activity ?? args.pose ?? state.room.activity, note: args.note, expectedRevision: state.revision }); }
      case 'fun_journal': { this.#state = this.#normalizeState(); if (args.view === 'trips') return this.#viewTool({ id: args.id }); if (args.view === 'shelf') return this.#shelfTool({}); if (args.view === 'keepsake') { if (args.id) return await this.#keepsakeTool({ id: args.id, keep: args.keep }); return this.#viewTool({ kept: true }); } return { text: 'view 只能是 trips、shelf 或 keepsake。', failed: true }; }
      case 'fun_story_places':
      case 'fun_story_candidates':
      case 'fun_story_detail':
      case 'fun_story_current':
      case 'fun_story_recap':
      case 'fun_story_schedule': {
        const cached = this.#readCacheGet(name, args);
        if (cached) return cached;
        const epoch = this.#cacheEpoch;
        let result;
        try { result = await this.#storyRead(name, args); }
        catch (error) { result = { ok: false, code: 'QUERY_FAILED', error: msg(error) }; }
        const receipt = { ...result, text: JSON.stringify(result), ...(result.ok ? {} : { failed: true }) };
        if (result.ok) this.#readCacheSet(name, args, result, epoch);
        // The host model consumes text; keep typed fields for direct local callers.
        return receipt;
      }
      case 'fun_story': {
        const result = await this.#storyLibrary.act(args);
        return { text: storyResultText(result), ...(result.ok ? {} : { failed: true }) };
      }
      case 'fun_story_start': return this.#storyTextStart(args);
      case 'fun_story_act': return this.#storyTextAct(args);
      default: return { text: `[${name} 失败] 不认识这个工具。`, failed: true };
    }
  }

  #queryTrips(args = {}) {
    const value = (v) => typeof v === 'string' ? v.trim().toLocaleLowerCase() : '';
    const query = value(args.query), company = value(args.company), place = value(args.place);
    const venue = place ? findVenue(this.#places(), args.place) : null;
    return this.#savedTrips().filter((t) => {
      if (args.id && t.id !== args.id || args.placeId && t.placeId !== args.placeId) return false;
      if (args.kept && !(this.#state.keepsakeTrips ?? []).some((k) => k.id === t.id)) return false;
      if (place && (venue ? t.placeId !== venue.id : !value(t.placeName).includes(place))) return false;
      if (company && !value(t.company).includes(company)) return false;
      const day = tripDay(t, this.timezone);
      if (args.from && (!day || day < args.from) || args.to && (!day || day > args.to)) return false;
      if (query && !value([t.placeName, t.company, t.note, ...(t.visited ?? []).map((v) => v.area + ' ' + v.note), ...(t.events ?? []), ...(t.souvenirs ?? []), ...(t.photos ?? []), ...(t.choices ?? []).map((c) => c.result)].join(' ')).includes(query)) return false;
      return true;
    });
  }

  #tripLookup(args = {}, requireId = false) {
    if (requireId && (typeof args.id !== 'string' || !args.id)) return { ok: false, error: '缺少行程 ID。' };
    const ids = new Set(this.#queryTrips(args).map((t) => t.id));
    const trips = this.#bookData().trips.filter((t) => ids.has(t.id));
    if (requireId && !trips.length) return { ok: false, error: '详细行程已不在近期或珍藏记录中。' };
    return { ok: true, trips };
  }

  #outings(now = this.#now()) {
    return outingStatus(this.#state, dayIn(this.timezone, now), now, this.#ttlMin(), this.timezone);
  }

  #draftHint(draft) {
    return `「${draft.placeName}」还有一趟未逛完（ID：${draft.id}）。用 fun_go 填 tripId 继续，或用 fun_home 填 draftId 按已有记录回家。`;
  }

  #storyChoiceHint(choice) {
    return [
      `选项式故事待选（${choice.event}）：${choice.prompt}`,
      [...choice.options.map((o) => `${o.id}：${o.label}`), 'skip：略过'].join(' / '),
      '请在故事手账里选择；聊天里用 fun_story_act 按当前故事进度提交。',
    ].join('\n');
  }

  async #resumeTool(id) {
    const next = this.#normalizeState();
    const draft = next.draft;
    if (!draft || id !== draft.id || next.session) {
      return { text: '找不到可继续的这趟行程，请用 fun_journal 查看近期行程。', failed: true };
    }
    if (!this.#places().some((v) => v.id === draft.placeId)) {
      return { text: `「${draft.placeName}」已不在地点清单。可用 fun_home 填 draftId 按已有记录回家。`, failed: true };
    }
    const now = this.#now();
    draft.pausedMs += Math.max(0, now - draft.lastAt);
    draft.lastAt = now;
    next.session = draft;
    next.draft = null;
    await this.#commitState(next);
    return { text: [`接着逛「${draft.placeName}」。${visitedText(draft)}。`,
      draft.pendingChoice ? this.#storyChoiceHint(draft.pendingChoice) : '接着用 fun_wander 逛下一处。',
    ].join('\n') };
  }

  async #storyChoiceTool(args, actor, reason) {
    const next = this.#normalizeState();
    if (next.draft) return { text: this.#draftHint(next.draft), failed: true };
    const session = next.session;
    if (!session?.storyRun || !session.pendingChoice) return { text: '当前没有选项式故事待选项。', failed: true };
    const choice = session.pendingChoice;
    const waiting = session.storyProgress.find((entry) => entry.waitingChoiceId === choice.id
      && entry.packId === session.storyRun.packId && entry.revision === session.storyRun.revision);
    if (!waiting) return { text: '当前待选项不属于正在进行的故事，已停止提交以保护存档。', failed: true };
    if (args?.choiceId !== choice.id) return { text: this.#storyChoiceHint(choice), failed: true };
    let submitter = actor ?? 'owner';
    let optionId = args?.optionId;
    let jointVotes;
    let substituted = false;
    if (choice.actor === 'owner' && submitter !== 'owner') return { text: '当前是用户回合，鱼不能代替用户提交。', failed: true };
    if (choice.actor === 'fish' && submitter !== 'fish') {
      // 「我替她选」只在鱼这一步真的没法自己决定时才成立：认知接口不可用，
      // 或者这一趟的决定次数/本步重试已经用满。否则鱼的回合仍由鱼自己提交。
      if (!(submitter === 'owner' && args?.substitute === true && this.#fishCannotDecide(args?.stamp))) {
        return { text: '当前是鱼的回合，用户不能替鱼提交。', failed: true };
      }
      substituted = true;
    }
    if (choice.actor === 'joint') {
      // 规则、权限与文案都从 src/joint.js 取：空票面两席都能先投；只剩一席没投时只有那一席
      // 能投；异票时两席都能改自己那一票，只写自己这一席。世界不再自己比对票面。
      const optionLabel = (id) => choice.options.find(({ id: value }) => value === id)?.label ?? id;
      const before = jointView(choice, optionLabel, this.language);
      if (!['owner', 'fish'].includes(submitter)) return { text: before.invalidText, failed: true };
      if (args?.substitute === true) return { text: before.substituteText, failed: true };
      if (!jointCanVote(choice, submitter)) return { text: before.blocked[submitter] ?? before.invalidText, failed: true };
      if (optionId === 'skip') return { text: before.skipText, failed: true };
      if (!choice.options.some(({ id }) => id === optionId)) return { text: this.#storyChoiceHint(choice), failed: true };
      const votes = { ...(choice.votes ?? {}), [submitter]: optionId };
      const after = jointView({ ...choice, votes }, optionLabel, this.language);
      const decision = jointDecision({ ...choice, votes });
      if (!decision.advance) {
        // 异票不清任何一席：两票都留在票面上，谁都可以改自己那一票，两边一致才前进。
        // （此前是「只保留后投的那一票」，会静默吞掉对方刚投的票，两个人只能互相清票。）
        session.pendingChoice = { ...choice, votes };
        session.lastAt = this.#now();
        await this.#commitState(next);
        return { text: decision.stage === 'disagree' ? after.hint : after.saved[submitter] };
      }
      optionId = decision.optionId;
      jointVotes = [{ actor: 'owner', option: votes.owner }, { actor: 'fish', option: votes.fish }];
      submitter = 'joint';
    }
    const skip = optionId === 'skip';
    const option = skip ? null : choice.options.find((item) => item.id === optionId);
    if (!skip && !option) return { text: `没有这个选项。\n${this.#storyChoiceHint(choice)}`, failed: true };
    const now = this.#now();
    const resultText = skip ? '略过了这次选择' : option.result;
    const source = submitter ? { actor: submitter, label: option?.label ?? '略过', ...(reason ? { reason } : {}), ...(jointVotes ? { votes: jointVotes } : {}), ...(substituted ? { substituted: true } : {}) } : {};
    session.choices.push({ event: choice.event, option: optionId, result: resultText, at: now, ...source });
    addMoment(session, 'choice', resultText, now, choice.area, choice.event);
    const before = waiting;
    session.storyProgress = advanceStoryChoice(session.storyProgress, choice.id, optionId);
    if (!skip && before?.packId === session.storyRun?.packId && before && !before.options.find(({ id }) => id === optionId)?.next) {
      session.storyRun.endingNodeId = before.nodeId;
    }
    session.pendingChoice = null;
    session.lastAt = now;
    await this.#commitState(next);
    return { text: skip ? '略过了这次选择，可以接着逛。' : `${substituted ? '你替鱼选了' : '选择已确认：'}${option.label}。${option.result}。` };
  }

  /** 鱼在这一步还有没有可能自己决定：接口不可用、决定次数用满、或本步两次尝试都失败。 */
  #fishCannotDecide(stamp) {
    if (typeof this.#host?.cognition?.request !== 'function') return true;
    const budget = storyBudget(this.#state?.session?.storyRun?.budget);
    return budgetStop(budget, this.#autoLimits(), { step: 'choose', stamp }) !== null;
  }

  #history(placeId, today = dayIn(this.timezone, this.#now())) {
    const recent = historyFor(this.#savedTrips(), placeId, today, this.timezone);
    const permanent = explorationFor(this.#state.exploration, placeId);
    if (!permanent) return recent;
    const items = (this.#state.collection ?? []).filter((x) => x.placeId === placeId);
    return { ...recent, visitCount: permanent.visits, firstDay: permanent.firstDay,
      lastDay: permanent.lastDay, lastDayPhrase: dayPhrase(permanent.lastDay, today),
      areas: permanent.areas.map((area) => ({ area, times: permanent.areaCounts[area] || 1 })).sort((a,b) => b.times - a.times),
      photos: permanent.photos.map((spot) => ({ spot, times: 1 })),
      souvenirs: items.map((x) => ({ item: x.name, times: x.times })), ate: recent?.ate ?? [],
      events: [...new Set([...permanent.events, ...(recent?.events ?? [])])], phases: permanent.phases,
    };
  }

  #recommendations(picks, nowMin, now) {
    const day = dayIn(this.timezone, now);
    return picks.map((p) => ({
      ...p,
      ...recommendVenue(p.venue, nowMin, [], this.#history(p.venue.id, day)),
    })).sort((a, b) => rankOf(a.state) - rankOf(b.state));
  }

  #recommendationLine(pick, detailed = false) {
    const { venue, state, phase, areas, revisitReason } = pick;
    const bits = [`${venue.name}（${[STATE_LABEL[state], phase, CROWD_LABEL[venue.crowd] || '人不少'].filter(Boolean).join('，')}）`];
    if (detailed) bits.push(`${venue.hours.open}–${venue.hours.close}`);
    if (areas.length && detailed) bits.push(`现在能逛：${areas.slice(0, 5).join('、')}`);
    if (revisitReason) bits.push(revisitReason);
    return `- ${bits.join('；')}`;
  }

  #placesTool(args) {
    const now = this.#now();
    const nowMin = minutesIn(this.timezone, now);
    const places = this.#places();
    const all = args?.all === true;
    const count = clampInt(args?.count, 1, 8, 4);
    const avoid = recentPlaceIds(this.#state, 2);

    // kind 三档都认：某种体验（室内 / 户外 / 夜 / 排队，走 tags）、
    // 某个大类（吃饭喝东西 / 户外，走 KIND_LABEL）、某一处正名或别名。
    // 以前只查 tags + KIND_LABEL，于是「咖啡」这种细类词筛不到咖啡店——现在 tags 补全了。
    const kindFilter = typeof args?.kind === 'string' ? args.kind.trim() : '';
    let picks;
    if (kindFilter) {
      const byName = findVenue(places, kindFilter);
      // 「吃饭喝东西」按 hasFood 判，不只看 kind：夜市是 market 大类，但它也能吃。
      // 这样以后再加能吃喝的地方不用回来改筛选逻辑。
      const wantsFood = kindFilter === KIND_LABEL.food;
      const matched = byName
        ? [byName]
        : places.filter((v) => (wantsFood ? hasFood(v) : false)
          || v.tags.includes(kindFilter)
          || KIND_LABEL[v.kind] === kindFilter
          || v.kind === kindFilter);
      if (!matched.length) {
        const kinds = [...new Set(Object.values(KIND_LABEL))].join(' / ');
        const tagHints = '室内 / 户外 / 夜 / 排队 / 安静';
        return { text: `没有「${kindFilter}」这一类。能填的是：${kinds}；或者感受类的 ${tagHints}；或者某一处的正名（咖啡店 / 猫咖 …）。` };
      }
      picks = matched
        .map((venue) => ({ venue, state: hoursState(venue, nowMin) }))
        .sort((a, b) => rankOf(a.state) - rankOf(b.state));
    } else {
      picks = allPlaces(nowMin, avoid, places);
    }
    picks = this.#recommendations(picks, nowMin, now);
    if (!all && !kindFilter) picks = picks.slice(0, count);

    const lines = [`这会儿 ${hmIn(this.timezone, now)}，能去逛的：`];
    lines.push(...picks.map((p) => this.#recommendationLine(p, true)));
    const { session, draft } = this.#outings(now);
    if (session) lines.push(`（你正在「${session.placeName}」逛着，${visitedText(session)}；要换地方先 fun_home 收个摊。）`);
    if (draft) lines.push(this.#draftHint(draft));
    if (!all && !kindFilter && places.length > picks.length) {
      lines.push(`（一共 ${places.length} 处，这里只排了 ${picks.length} 处；想看全的就 all 填 true，只想看室内/户外/夜就填 kind。）`);
    }
    if (!draft) lines.push('定了就用 fun_go（place 填地方名）进门。');
    return { text: lines.join('\n') };
  }

  #venueOffers(venue, nowMin) {
    return [
      `能逛的：${areasNow(venue, nowMin).join('、')}。`,
      ...(venue.souvenirs?.length ? [`纪念品：${venue.souvenirs.join('、')}。`] : []),
      ...(venue.photoSpots?.length ? [`拍照点：${venue.photoSpots.join('、')}。`] : []),
      ...(hasFood(venue) ? [`可${venue.food.verb}：${venue.food.items.join('、')}。`] : []),
    ];
  }

  async #goOuting(args = {}, { continueSession = false } = {}) {
    const requested = args.steps === undefined ? 1 : args.steps;
    const reject = (text) => ({ failed: true, text: args.autoHome === true ? `${text}\n未自动回家：本次逛行未执行。` : text });
    if (!Number.isSafeInteger(requested) || requested < 1 || requested > 8) return reject('steps 必须是 1–8 的整数；默认 1 只进门。');
    if (requested >= 1 && ['area', 'note', 'buy', 'photo', 'consume'].some((key) => Object.hasOwn(args, key))) {
      return reject('steps>1 不接受 area/note/buy/photo/consume；本次未执行，请另用 fun_wander 在一处记录真实收获。');
    }
    const beforeEntry = structuredClone(this.#state);
    let entered;
    try {
      entered = continueSession ? { text: '继续当前行程。' }
        : args.tripId ? await this.#resumeTool(args.tripId) : await this.#goTool(args);
    } catch (error) {
      this.#state = beforeEntry;
      throw error;
    }
    const alreadyBlocked = entered.already && !continueSession
      && (requested === 1 || findVenue(this.#places(), args.place)?.id !== this.#state.session?.placeId);
    if (args.autoHome === true && (alreadyBlocked || entered.failed)) {
      const current = this.#state.session;
      const reason = current?.pendingChoice ? this.#storyChoiceHint(current.pendingChoice)
        : current?.storyRun ? '故事尚未结束，请用 fun_story_act 继续。'
          : entered.text;
      return { ...entered, text: `${entered.text}\n未自动回家：${reason}` };
    }
    if (alreadyBlocked) return entered;
    const tripId = this.#state.session?.id;
    const finish = async (result, stop = 'requested', reason = '') => {
      if (args.autoHome !== true) return result;
      const current = this.#state.session;
      const blocked = !current || current.id !== tripId ? '当前行程已变化。'
        : current.storyRun?.participation === 'duo' ? '双人故事需要双方明确操作。'
          : ['choice', 'story', 'failed', 'blocked', 'changed'].includes(stop) ? reason
            : current.pendingChoice ? this.#storyChoiceHint(current.pendingChoice)
              : current.storyRun && !current.storyRun.endingNodeId ? '故事尚未结束，请用 fun_story_act 继续。' : '';
      if (blocked) return { ...result, text: `${result.text}\n未自动回家：${blocked}` };
      const note = typeof args.homeNote === 'string' ? args.homeNote.trim().slice(0, 120) : '';
      try {
        const home = await this.#homeTool(note ? { note } : {});
        return { ...result, tripId, text: `${result.text}\n${home.failed ? '未自动回家：' : ''}${home.text}`,
          ...(home.failed ? { failed: true } : { autoHomed: true }) };
      } catch (error) {
        return { ...result, failed: true, text: `${result.text}\n未自动回家：${msg(error)}` };
      }
    };
    if ((requested === 1 && !continueSession) || entered.failed) return finish(entered);
    const session = this.#state.session;
    const venue = this.#places().find(({ id }) => id === session?.placeId);
    if (!session || !venue || (!args.tripId && findVenue(this.#places(), args.place)?.id !== venue.id)) return entered;
    const visits = [];
    let lastSession = session;
    let stop = 'requested';
    let reason = '已完成请求步数。';
    for (let index = 0; index < requested; index++) {
      const current = this.#state.session;
      if (!current || current.id !== session.id) { stop = 'changed'; reason = '当前行程已变化。'; break; }
      if (current.pendingChoice) { stop = 'choice'; reason = this.#storyChoiceHint(current.pendingChoice); break; }
      if (current.storyRun) { stop = 'story'; reason = '故事须用 fun_story_act 按回合身份和进度戳提交。'; break; }
      const liveAreas = areasNow(venue, minutesIn(this.timezone, this.#now()));
      if (!liveAreas.some((area) => !current.visited.some((entry) => entry.area === area))) {
        stop = 'exhausted'; reason = '当前时段的项目已经逛完。'; break;
      }
      const previous = structuredClone(this.#state);
      try {
        const result = await this.#wanderTool({});
        const updated = this.#state.session;
        if (result.failed || updated?.visited.length !== current.visited.length + 1) {
          stop = 'blocked'; reason = result.text; break;
        }
        visits.push({ area: updated.visited.at(-1).area,
          event: updated.events.length > current.events.length ? updated.events.at(-1) : '' });
        lastSession = updated;
      } catch (error) {
        this.#state = previous;
        stop = 'failed'; reason = msg(error); break;
      }
    }
    const current = this.#state.session?.id === session.id ? this.#state.session : lastSession;
    const nowMin = minutesIn(this.timezone, this.#now());
    const nextArea = areasNow(venue, nowMin).find((area) => !current.visited.some((entry) => entry.area === area)) ?? null;
    const story = current.storyRun ? this.#storyStatus().trip : null;
    const gains = { buy: [...current.souvenirs], photo: [...current.photos], consume: current.ate.map((entry) => ({ ...entry })) };
    const batch = { requested, completed: visits.length, remaining: requested - visits.length, stop, reason, visits, gains, nextArea };
    const lines = [`${venue.name}批量逛：${batch.completed}/${requested}，剩 ${batch.remaining} 步。行程 ID：${current.id}。`];
    if (story) lines.push(`stamp：${story.stamp}。`);
    if (this.cfg?.funTerseReceipts !== true) lines.push(descNow(venue, nowMin));
    lines.push(...visits.map(({ area, event }) => `${area}：${event ? event.split(/[。！？\n]/u)[0].slice(0, 60) : '已逛过'}。`));
    lines.push(`累计收获：${tripSummary(current)}。`, ...this.#venueOffers(venue, nowMin));
    lines.push(`停下原因：${reason}`, nextArea ? `下一处：${nextArea}；可用 fun_wander 继续。` : '下一处：无；可用 fun_home 回家。');
    return finish({ text: lines.join('\n'), tripId: current.id, ...(story ? { stamp: story.stamp } : {}), batch,
      ...(stop === 'failed' ? { failed: true } : {}) }, stop, reason);
  }

  async #goTool(args, storyRun) {
    const now = this.#now();
    const day = dayIn(this.timezone, now);
    this.#state = this.#normalizeState();
    if (this.#state.draft) return { text: this.#draftHint(this.#state.draft), failed: true };
    if (this.#state.session && !storyRun) return { text: `你已经在「${this.#state.session.placeName}」逛着；请用 fun_wander 继续当前地点，或用 fun_home 回家。`, already: true };

    const places = this.#places();
    const venue = storyRun ? places.find(({ id }) => id === storyRun.placeId) : findVenue(places, args?.place);
    if (!venue) {
      const names = places.map((v) => v.name).join(' / ');
      return { text: `没听说过「${args?.place ?? ''}」这处。现在能去的是：${names}。\n（拿不准就 fun_places 看看，或者 all 填 true 列全部。）`, failed: true };
    }

    const savedRoute = this.#state.route;
    const route = savedRoute && ['planned', 'between'].includes(savedRoute.status) ? savedRoute : null;
    const expectedStop = route?.stops?.[route.nextIndex];
    const routeMatches = Boolean(route && expectedStop?.placeId === venue.id);
    const routeAbandoned = Boolean(route && !routeMatches);
    const state = hoursState(venue, minutesIn(this.timezone, now));
    const company = typeof args?.company === 'string' ? args.company.trim() : '';
    const { session, already } = enterVenue(this.#state, venue, now, this.#random, company);
    if (already) {
      return {
        text: `你已经在「${this.#state.session.placeName}」逛着了（${visitedText(this.#state.session)}）。\n要么接着 fun_wander，要么 fun_home 回家后再换地方。`,
      };
    }
    if (storyRun) {
      const { packId, revision, title } = storyRun;
      session.id = randomUUID();
      const resourceVersion = storyStamp([venue.id, venue.name, venue.desc, venue.areas, venue.scene ?? '', venue.coverId ?? '']);
      const free = storyRun.mode === 'free' && storyRun.setting ? newFreeState(storyRun.setting) : null;
      session.storyRun = { packId, revision, title, endingNodeId: null, runId: session.id,
        participation: storyRun.participation === 'duo' ? 'duo' : 'solo', canonical: storyRun.canonical !== false && !this.#completedStoryIds().has(packId),
        party: normalizeStoryParty(storyRun.party),
        ...(free ? { free } : {}),
        sourceRunId: typeof storyRun.sourceRunId === 'string' ? storyRun.sourceRunId : null,
        sourceMemoryId: typeof storyRun.sourceMemoryId === 'string' ? storyRun.sourceMemoryId : null,
        resourceVersion, checkpoints: [] };
    }
    const enteredPhase = phaseLabelAt(venue, minutesIn(this.timezone, now));
    session.phases = enteredPhase ? [enteredPhase] : [];
    addMoment(session, 'enter', '进了' + venue.name, now);
    if (routeMatches) {
      session.routeId = route.id;
      session.routeOrder = route.nextIndex + 1;
      route.status = 'active';
      storeRoute(this.#state, route);
    }
    if (routeAbandoned) {
      route.status = 'cancelled';
      storeRoute(this.#state, route);
    }
    await this.#save();

    // 时段气氛：江边清早和夜里不是一回事，所以描写和可逛的项目都按此刻取。
    const nowMin = minutesIn(this.timezone, now);
    const label = phaseLabelAt(venue, nowMin);

    const terse = this.cfg?.funTerseReceipts === true;
    const lines = [`进了${venue.name}${label ? `（${label}）` : ''}。`];
    if (!terse) lines.push(descNow(venue, nowMin));
    if (routeMatches) lines.push(routeText(route) + ' · 第' + session.routeOrder + '站。');
    if (routeAbandoned) lines.push('这次改去另一处，旧联程已停止继续，原记录保留。');
    if (args?.company) lines.push(`跟${String(args.company).slice(0, 40)}一起。`);
    if (state === 'closingSoon') lines.push(`（快到打烊时间了，${venue.hours.close} 就关，别排太长的队。）`);
    if (state === 'closed') lines.push(`（其实这会儿已经过了开放时段（${venue.hours.open}–${venue.hours.close}），当它开着逛也行，只是别写外头太亮。）`);
    lines.push(...this.#venueOffers(venue, nowMin));
    if (terse) return { text: lines.join('\n') };
    // 有分时段的场所，提醒一句「换个时间来是另一副样子」——这是这个世界最耐玩的地方。
    const phaseCount = Array.isArray(venue.phases) ? venue.phases.length : 0;
    if (phaseCount > 1) {
      const others = venue.phases.map((p) => p.label).join(' / ');
      lines.push(`（这里不同时段不一样：${others}。换个时间来是另一副样子。）`);
    }

    // 去过的痕迹：只讲记得住的、只讲这一处的。没来过就一个字都不提。
    const history = this.#history(venue.id, day);
    if (history) {
      const memory = memoryLine(history, day);
      const bits = [];
      if (cameEarlierToday(history, day)) bits.push('今天你已经来过一次了。');
      if (memory) bits.push(memory);
      if (bits.length) lines.push(`（${bits.join('')}）`);

      // 常来的地方换一种口气：这是「这处是我的」和「一个场所库」的区别。
      // 只在够格时出现（5 趟起），且和上面那句分开放，免得事实和关系糊成一团。
      const regular = regularLine(history, venue.name);
      if (regular) lines.push(regular);
      const prog = progressFor(venue, this.#state.trips, this.#state.collection, this.#state.exploration);
      if (prog.areas.left.length) {
        lines.push(`还没去过：${prog.areas.left.slice(0, 4).join('、')}${prog.areas.left.length > 4 ? ` 等 ${prog.areas.left.length} 处` : ''}。`);
      }

    }

    lines.push('把这一趟落进你今天的日程：feast_life_adjust 把这一段改成出门（已经写在计划里就不用改）；回来再用 feast_life_play 记一笔。没有这些工具就跳过这句。');
    lines.push('一处一处来：用 fun_wander 逛一处（不填 area 就自动挑一个没逛过的），也可以记下纪念品、拍照点或吃喝；选项式故事在故事手账里继续。');
    return { text: lines.join('\n') };
  }

  async #wanderTool(args, actor = 'owner') {
    const now = this.#now();
    const day = dayIn(this.timezone, now);
    this.#state = this.#normalizeState();
    const session = this.#state.session;
    if (this.#state.draft) return { text: this.#draftHint(this.#state.draft), failed: true };
    if (session?.pendingChoice) return { text: this.#storyChoiceHint(session.pendingChoice) };
    if (!session) {
      return { text: '你还没进门呢。先用 fun_places 选地点，再用 fun_go 进门。' };
    }
    const places = this.#places();
    // venueById 只认预设；自填地点要在这份合并表里按 id 查，否则用户加的地方
    // 进门第一趟正常、第二趟 fun_wander 就找不到它了。
    const venue = places.find((v) => v.id === session.placeId)
      ?? findVenue(places, session.placeName);
    if (!venue) {
      return { text: `找不到「${session.placeName}」这处了（场所库改过？）。fun_home 先回家吧。` };
    }

    // 挂太久的判断要在这一趟「动过之前」做：逛一次就会刷新 lastAt，
    // 事后判等于永远判不出来。上次动的时刻也先存下来，正文要用。
    const idleSince = session.lastAt;
    const staleBefore = isStale(session, now, this.#ttlMin());

    // 时段气氛：此刻能逛的项目和会碰到的小事件都跟着时段走。
    // 夜市刚开摊时只有几家摆好，快收的时候只剩最后几家——这些差异在这里生效。
    const nowMin = minutesIn(this.timezone, now);
    const phaseName = phaseLabelAt(venue, nowMin);
    const liveAreas = areasNow(venue, nowMin);
    // 小事件里要滤掉「她以前真做过」那些，否则去过几次就成了复读机
    // （上次买了吧唧，这次又抽到「吧唧挑了半天」——那件事这次没发生）。
    const pastHistory = this.#history(venue.id, day);
    const liveEvents = filterRepeatedEvents(eventsNow(venue, nowMin), pastHistory);
    // 少见事件：来过才轮到（内容是按「熟人」写的），而且只是**有机会**。
    // 两池都先滤掉碰过的，再按 `eventPool` 决定这次从哪个池子里抽。
    const rarePool = filterRepeatedEvents(rareEventsNow(venue, nowMin), pastHistory);
    const visitsBefore = pastHistory?.visitCount ?? 0;

    // 指定了没逛过的项目就用它，否则自动挑。
    //
    // `area` 和 `buy` / `photo` / `consume` 一样**必须先判「这儿真有这处」再记**。
    // 以前这里是 `hit ?? wanted`：填一个库里没有的名字（「蹦极」）会被原样接受，
    // 回执写「海洋馆 · 蹦极」，还进了纪念册——等于替她编了一个不存在的地方。
    // 现在三档认：正名、别名式包含、或者不填让系统挑。
    const wanted = typeof args?.area === 'string' ? args.area.trim() : '';
    let pinnedStory = null;
    if (session.storyRun) {
      const rows = this.#storyLibrary.catalog().filter(({ pack }) => pack.id === session.storyRun.packId && pack.revision === session.storyRun.revision);
      if (rows.some(({ pack }) => isFreePack(pack))) {
        return { text: '这一段是自由模式，用 fun_story_act 说一句来推进；想收尾就用 intent: close。', failed: true };
      }
      const step = describeStoryTrip(session, false, rows, venue, nowMin, visitsBefore, [], this.cfg?.funStoryFreeTurns, this.language);
      if (step.step !== 'move' || (wanted && wanted !== step.nextArea)) {
        return { text: step.blocked || (step.nextArea ? `下一处是「${step.nextArea}」。` : '故事已经走完，可以回家。'), failed: true };
      }
      if (session.storyRun.participation === 'duo' && step.actor !== actor) {
        return { text: step.actor === 'fish' ? '当前是鱼的回合，请开启鱼自主模式或等待鱼明确提交。' : '当前是用户回合，请由用户提交。', failed: true };
      }
      args = { area: step.nextArea };
      pinnedStory = pickStory(rows, venue, step.nextArea, nowMin, session, visitsBefore);
    }
    const target = pinnedStory ? args.area : wanted;
    let picked = null;
    let areaMiss = '';
    if (target) {
      const hit = liveAreas.includes(target) ? target : liveAreas.find((a) => a.includes(target));
      if (!hit) {
        // 这一处**此刻**没有这处项目。可能是时段收窄了（夜市刚开摊只有几家），
        // 也可能是这处压根不存在——两种都如实说，把能逛的递给她。
        const allHere = (venue.areas || []).includes(wanted) ? '（这会儿还没开）' : '';
        areaMiss = `${venue.name}没有「${wanted}」这处${allHere}。这会儿能逛的是：${liveAreas.join('、')}。`;
      } else {
        if (!session.visited.some((v) => v.area === hit)) {
          session.visited.push({ area: hit, note: String(args?.note ?? '').slice(0, 120), at: now });
        }
        session.lastAt = now;
        picked = { area: hit, event: null };
      }
    } else {
      picked = wanderOnce(this.#state, venue, now, this.#random, liveAreas, []);
      if (!picked) {
        return { text: `${venue.name}这几处你都逛过了。${this.#homeHint()}` };
      }
      if (args?.note) {
        const last = session.visited[session.visited.length - 1];
        if (last) last.note = String(args.note).slice(0, 120);
      }
    }

    // 顺手买东西 / 拍照（同一个工具里两个小口子，少一个工具少一次往返）。
    //
    // 顺手买 / 拍照 / 吃点什么。三者都先判「这儿真有没有」再记，
    // 不然回执会先「买了：吧唧」又说「没记」。
    const buyName = typeof args?.buy === 'string' ? args.buy.trim() : '';
    const photoName = typeof args?.photo === 'string' ? args.photo.trim() : '';
    const eatName = typeof args?.consume === 'string' ? args.consume.trim() : '';
    const misfit = [];
    const resolve = (list, name, missing) => {
      const match = resolveName(list, name);
      if (match.name) return match.name;
      misfit.push(match.candidates.length > 1
        ? `「${name}」能对应多样：${match.candidates.join('、')}，请填完整名字，这次没记`
        : missing);
      return null;
    };

    let bought = null;
    if (buyName) {
      const name = resolve(venue.souvenirs, buyName, `「${buyName}」不是${venue.name}的东西，没记`);
      if (name) bought = buySouvenir(this.#state, name, now);
    }
    let shot = null;
    if (photoName) {
      const name = resolve(venue.photoSpots, photoName, `「${photoName}」不是${venue.name}的拍照点，没记`);
      if (name) shot = takePhoto(this.#state, name, now);
    }
    // 吃了/喝了什么：只记「这处地方供得出来」的品类，且**只记名字不记味道**。
    let ate = null;
    if (eatName) {
      if (!hasFood(venue)) misfit.push(`${venue.name}没有能吃能喝的，没记`);
      else {
        const name = resolve(venue.food.items, eatName, `「${eatName}」不是${venue.name}有的，没记`);
        if (name) ate = recordConsume(this.#state, venue, name, now);
      }
    }
    // 项目和已验证的收获确定后才抽事件，避免串项目或凭空获得东西。
    if (picked) {
      if (pinnedStory) {
        picked.event = pinnedStory.event;
        session.storyProgress = pinnedStory.progress;
        if (pinnedStory.choice && !session.pendingChoice) session.pendingChoice = pinnedStory.choice;
        const completed = session.storyRun && pinnedStory.progress.find(({ packId, done }) => done && packId === session.storyRun.packId);
        if (completed) session.storyRun.endingNodeId = completed.nodeId;
      } else {
        const common = filterEventsForArea(liveEvents, picked.area, venue, session);
        const rare = filterEventsForArea(rarePool, picked.area, venue, session);
        const chosenPool = eventPool(common, rare, visitsBefore, this.#random);
        picked.event = pickEvent(chosenPool, session.events, this.#random);
      }
      if (picked.event) session.events.push(picked.event);
    }
    if (picked) {
      if (phaseName && !session.phases.includes(phaseName)) session.phases.push(phaseName);
      addMoment(session, 'area', picked.area + (args?.note ? ' · ' + String(args.note).slice(0, 120) : ''), now, picked.area);
      if (picked.event) addMoment(session, 'event', picked.event, now, picked.area, picked.event);
    }
    if (bought && !bought.duplicate) addMoment(session, 'buy', '买了' + bought.item, now, picked?.area);
    if (shot && !shot.duplicate) addMoment(session, 'photo', '在' + shot.spot + '拍了照', now, picked?.area);
    if (ate && !ate.duplicate) addMoment(session, 'consume', ate.verb + '了' + ate.item, now, picked?.area);

    await this.#save();

    // 点的那处不存在：不编一个「逛了」，把能逛的如实递给她，买/拍照/吃喝照常结算
    // （她可能就是想在那儿买点东西，没必要连这个也拦掉）。
    if (areaMiss) {
      const lines = [`（${areaMiss}）`];
      if (bought) lines.push(bought.duplicate ? `（${bought.item} 你之前已经买过了。）` : `买了：${bought.item}。`);
      if (shot) lines.push(shot.duplicate ? `（${shot.spot} 已经拍过了。）` : `拍了张照：${shot.spot}。`);
      if (ate) lines.push(ate.duplicate ? `（${ate.item} 你这一趟已经${ate.verb}过了。）` : `${ate.verb}了：${ate.item}。`);
      for (const m of misfit) lines.push(`（${m}。）`);
      lines.push('这一处没记进这一趟。想接着逛就挑上面某一处，或者不填 area 让我自己挑。');
      return { text: lines.join('\n') };
    }

    const terse = this.cfg?.funTerseReceipts === true;
    const lines = [`${venue.name}${phaseName ? `（${phaseName}）` : ''} · ${picked.area}`];
    if (!terse) lines.push(this.#areaLine(venue, picked.area, nowMin));
    if (picked.event) {
      if (!terse) lines.push(`——${picked.event}`);
      if (session.pendingChoice?.event === picked.event) {
        lines.push(this.#storyChoiceHint(session.pendingChoice));
      }
    }
    const last = session.visited[session.visited.length - 1];
    if (last?.note && !terse) lines.push(`（你记的：${last.note}）`);
    if (terse && picked.event && !session.pendingChoice) lines.push(`——${picked.event.slice(0, 24)}${picked.event.length > 24 ? '…' : ''}`);

    if (bought) lines.push(bought.duplicate ? `（${bought.item} 你之前已经买过了。）` : `买了：${bought.item}。`);
    if (shot) lines.push(shot.duplicate ? `（${shot.spot} 已经拍过了。）` : `拍了张照：${shot.spot}。`);
    if (ate) lines.push(ate.duplicate ? `（${ate.item} 你这一趟已经${ate.verb}过了。）` : `${ate.verb}了：${ate.item}。`);
    for (const m of misfit) lines.push(`（${m}。）`);
    if (hasFood(venue) && ate) lines.push(terse
      ? (this.cfg?.funTasteFromFeast ? '味道用 feast_menu/feast_eat；否则只记名字。' : '只记名字，不编味道。') : this.#foodHint(venue));
    const imageOffer = this.#autoImageHint(session);
    if (imageOffer) lines.push(terse ? '[配图见面板]' : imageOffer);

    if (staleBefore) {
      lines.push(`（这一趟挂得有点久了，上一次动是 ${hmIn(this.timezone, idleSince)}。想回家就用 fun_home。）`);
    } else if (session.visited.length >= venue.areas.length) {
      lines.push('这儿差不多逛遍了。');
    }
    return { text: lines.join('\n') };
  }

  async #homeTool(args) {
    const now = this.#now();
    const next = this.#normalizeState();
    if (args?.draftId !== undefined && (!next.draft || args.draftId !== next.draft.id || next.session)) {
      return { text: '找不到要回家的未完行程，请用 fun_journal 查看近期行程。', failed: true };
    }
    if (next.draft && args?.draftId === undefined) return { text: this.#draftHint(next.draft), failed: true };
    const outing = next.session ?? next.draft;
    if (!outing) return { text: '你这会儿没在逛啊。想出门就 fun_go，先挑一处地方。' };

    const endAt = next.draft ? (outing.lastAt || outing.enteredAt || now) : now;
    if (outing.pendingChoice) {
      if (outing.storyRun?.participation === 'duo') {
        const abandoned = '共同决定未完成；行程提前结束，未将等待或超时记作同意';
        outing.events.push(abandoned);
        addMoment(outing, 'event', abandoned, endAt, outing.pendingChoice.area, outing.pendingChoice.event);
      } else {
        outing.storyProgress = advanceStoryChoice(outing.storyProgress, outing.pendingChoice.id, 'skip');
        outing.choices.push({ event: outing.pendingChoice.event, option: 'skip', result: '回家时未作选择', at: endAt });
      }
      outing.pendingChoice = null;
    }
    next.session = outing;
    next.draft = null;
    const venue = this.#allPlaces().find((v) => v.id === outing.placeId)
      ?? { name: outing.placeName, scene: outing.scene };
    const closed = closeSession(next, endAt, args?.note, dayIn(this.timezone, endAt), this.timezone);
    const route = (next.routes ?? []).find((r) => r.id === outing.routeId);
    if (route) {
      if (!route.tripIds.includes(closed.trip.id)) route.tripIds.push(closed.trip.id);
      route.nextIndex = outing.routeOrder;
      if (route.status !== 'cancelled') route.status = route.nextIndex >= 2 ? 'completed' : 'between';
      storeRoute(next, route);
    }
    await this.#commitState(next);

    const { trip, stayedMin, note } = closed;
    const summary = tripSummary(trip);
    const terse = this.cfg?.funTerseReceipts === true;
    const lines = [`回家：这一趟在${summary}。`];
    if (route) {
      const nextStop = route.stops?.[route.nextIndex];
      if (route.status === 'between' && nextStop) {
        const available = this.#places().some((place) => place.id === nextStop.placeId);
        lines.push(routeText(route) + (available
          ? `。想继续这条旧联程，请用 fun_go 的 place 前往「${nextStop.placeName}」；也可以直接选择别处，旧联程会保留为已停止。`
          : `。下一站「${nextStop.placeName}」已不在地点清单；直接选择别处出发即可，旧联程会保留为已停止。`));
      } else lines.push(routeText(route) + '。');
    }
    if (stayedMin >= 5 && !terse) lines.push(`待了大约 ${stayedMin} 分钟。`);
    if (note && !terse) lines.push(`（你记的：${note}）`);

    // 只认场所有没有 scene：trip.scene 是从 session 抄来的，两边一致；
    // 老状态文件里可能有「scene 被兜成场所名」的脏数据，所以用 venue 判定为主。
    const scene = hasScene(venue) ? venue.scene : '';
    // 这句话是联动的关键：把「该填哪个名字」递到她嘴边，替她省一次猜。
    // 素材库里没有这处场景时**一个字都不提**——点了库里没有的名字，那一项等于白填。
    if (this.cfg?.funStoryImages === true) {
      const images = this.#storyImages.status(true);
      if (images.state === 'direct') {
        lines.push(terse ? '[配图：面板手动生成]' : '剧情图片已选本机 ComfyUI；请在「出游」面板明确点击生成。回家不等待图片，也不会自动发图片请求。');
      } else {
        const image = await this.#storyImages.generate({ enabled: true, scene, outfits: trip.outfit || '', prompt: `仅画实际经历：${summary}` });
        if (terse) lines.push('[配图：委派待执行，见面板]');
        else lines.push(image.message, `图片委派参数：${JSON.stringify({ source: image.source, tool: image.tool, scene: image.scene, outfits: image.outfits, prompt: image.prompt })}`);
      }
    } else if (terse) {
      lines.push('[配图见面板]');
    } else if (scene) {
      lines.push(`要发图的时候就照这一趟画：imggen_draw 的 scene 填「${scene}」，outfits 填${trip.outfit ? `「${trip.outfit}」` : '你这一趟穿的那身'}，道具/情境按当时的样子填，别自己编地方。`);
    } else {
      lines.push(`要发图的时候，scene 不用填（素材库里没有${trip.placeName}这个场景），按当时的样子写进 prompt 就行，outfits 填${trip.outfit ? `「${trip.outfit}」` : '你这一趟穿的那身'}。`);
    }

    if (terse) {
      if (this.#askReport()) lines.push('可用 feast_life_play 记一笔，跟主人说一句。');
    } else if (this.#askReport()) {
      lines.push('这会儿顺手做两件事：');
      lines.push(`1) 用 feast_life_play 记一笔（activity 写「去${trip.placeName}逛」，note 就写上面那句话里你真有感觉的部分）；`);
      lines.push('2) 跟主人说一句你刚才去了哪儿、看到什么——一句话就够，别列清单。');
    } else {
      lines.push(`（想记进日程就用 feast_life_play，不记也没关系。）`);
    }
    return { text: lines.join('\n') };
  }

  #startTool() {
    const now = this.#now();
    const nowMin = minutesIn(this.timezone, now);
    const places = this.#places();
    const picks = this.#recommendations(allPlaces(nowMin, recentPlaceIds(this.#state, 2), places), nowMin, now);
    const lines = [`这会儿 ${hmIn(this.timezone, now)}。想现在就出门的话，能去：`];
    lines.push(...picks.slice(0, 5).map((p) => this.#recommendationLine(p)));
    lines.push(`（一共 ${places.length} 处，fun_places all 填 true 能看全，kind 填「室内」「户外」「夜」能只看一类。）`);
    const { draft } = this.#outings(now);
    lines.push(draft ? this.#draftHint(draft) : '选好后用 fun_go 进门；逛完用 fun_home 回家。');
    return { text: lines.join('\n') };
  }

  #savedTrips() {
    const kept = new Map((this.#state?.keepsakeTrips ?? []).map((t) => [t.id, t]));
    const all = [...(this.#state?.trips ?? []), ...kept.values()];
    return [...new Map(all.map((t) => [t.id, kept.get(t.id) ?? t])).values()].sort((a, b) => b.leftAt - a.leftAt);
  }

  async #favorite(id, keep = true) {
    return this.#serial(async () => {
      const previous = this.#state ? structuredClone(this.#state) : null;
      const result = favoriteTrip(this.#state, id, keep);
      if (result.ok) {
        try { await this.#save(); }
        catch (error) { this.#state = previous; throw error; }
      }
      return result;
    });
  }

  // -------------------------------------------------------------------------
  // 回收站：删掉的回忆先放这里，能恢复，也能彻底删
  // -------------------------------------------------------------------------

  #trashView() {
    return (this.#state?.trash ?? []).map(({ id, from, deletedAt, trip }) => ({
      id, from, deletedAt, tripId: trip.id,
      title: trip.storyRun?.title ?? trip.placeName,
      placeName: trip.placeName, endedAt: trip.leftAt,
      complete: Boolean(trip.storyRun?.endingNodeId ?? trip.storyRun?.free?.ended),
      mode: trip.storyRun?.free ? 'free' : 'static',
    }));
  }

  /** 删除 = 从纪念册挪进回收站；纪念品架是独立账本，已经带回家的东西不跟着消失。 */
  #deleteMemory(payload) {
    return this.#serial(async () => {
      this.#ensureStarted();
      const memoryId = typeof payload?.memoryId === 'string' ? payload.memoryId : '';
      if (!memoryId) return storyFailure('缺少要删除的回忆 ID。');
      const state = this.#normalizeState();
      if (state.trash.some((entry) => entry.trip.id === memoryId)) return storyFailure('这条回忆已经在回收站里了。');
      const inRecent = state.trips.findIndex((trip) => trip.id === memoryId);
      const inKept = state.keepsakeTrips.findIndex((trip) => trip.id === memoryId);
      if (inRecent < 0 && inKept < 0) return storyFailure('没有找到这条回忆；可能已经删掉了。');
      const trip = inKept >= 0 ? state.keepsakeTrips[inKept] : state.trips[inRecent];
      const from = inKept >= 0 ? 'keepsakeTrips' : 'trips';
      if (inRecent >= 0) state.trips.splice(inRecent, 1);
      if (inKept >= 0) state.keepsakeTrips.splice(inKept, 1);
      state.trash = [...state.trash, {
        id: `trash-${trip.id}-${this.#now()}`, from, deletedAt: this.#now(), trip: structuredClone(trip),
      }].slice(-MAX_TRASH_TRIPS);
      await this.#commitState(state);
      return this.#storyStatus();
    });
  }

  #restoreMemory(payload) {
    return this.#serial(async () => {
      this.#ensureStarted();
      const trashId = typeof payload?.trashId === 'string' ? payload.trashId : '';
      const state = this.#normalizeState();
      const index = state.trash.findIndex((entry) => entry.id === trashId);
      if (index < 0) return storyFailure('回收站里没有这一条；可能已经恢复或彻底删除了。');
      const [entry] = state.trash.splice(index, 1);
      if (state.trips.some((trip) => trip.id === entry.trip.id) || state.keepsakeTrips.some((trip) => trip.id === entry.trip.id)) {
        return storyFailure('这条行程已经在纪念册里了。');
      }
      if (entry.from === 'keepsakeTrips' || entry.trip.favorite === true) {
        state.keepsakeTrips = [...state.keepsakeTrips, entry.trip].sort((a, b) => b.leftAt - a.leftAt);
      } else {
        state.trips = [...state.trips, entry.trip].sort((a, b) => b.leftAt - a.leftAt).slice(0, MAX_TRIPS);
      }
      await this.#commitState(state);
      return this.#storyStatus();
    });
  }

  #purgeMemory(payload) {
    return this.#serial(async () => {
      this.#ensureStarted();
      const trashId = typeof payload?.trashId === 'string' ? payload.trashId : '';
      const state = this.#normalizeState();
      const index = state.trash.findIndex((entry) => entry.id === trashId);
      if (index < 0) return storyFailure('回收站里没有这一条。');
      state.trash.splice(index, 1);
      await this.#commitState(state);
      return this.#storyStatus();
    });
  }

  #emptyTrash() {
    return this.#serial(async () => {
      this.#ensureStarted();
      const state = this.#normalizeState();
      if (!state.trash.length) return this.#storyStatus();
      state.trash = [];
      await this.#commitState(state);
      return this.#storyStatus();
    });
  }

  #viewTool(args) {
    const count = clampInt(args?.count, 1, 20, 5);
    const trips = this.#queryTrips(args).slice(0, count);
    const { session, draft } = this.#outings();
    if (!trips.length && !session && !draft) {
      return { text: this.#savedTrips().length ? '没有找到符合条件的行程。' : '纪念册还是空的——还没收过摊。想出门就用 fun_places 看看。' };
    }
    const lines = [];
    if (session) {
      lines.push(`正在逛：${tripSummary(session)}。`);
      if (session.pendingChoice) lines.push(this.#storyChoiceHint(session.pendingChoice));
    }
    if (draft) { lines.push(this.#draftHint(draft), `已有记录：${tripSummary(draft)}。`); if (draft.pendingChoice) lines.push(this.#storyChoiceHint(draft.pendingChoice)); }
    if (trips.length) {
      lines.push('去过的地方：');
      for (const t of trips) {
        const when = tripDay(t, this.timezone);
        const kept = (this.#state.keepsakeTrips ?? []).some((k) => k.id === t.id);
        const archived = !(this.#state.trips ?? []).some((x) => x.id === t.id);
        lines.push(`- ${when} ${tripSummary(t)}${kept ? '（已珍藏）' : ''}${archived && !kept ? '（近期行程已归档）' : ''}`);
        lines.push(`  行程 ID：${t.id}`);
        if (t.note) lines.push(`  （你记的：${t.note}）`);
      }
    }
    return { text: lines.join('\n') };
  }

  /**
   * 纪念品架：这些趟攒下来的东西，按地方归着。
   *
   * 数据全部来自 `state.trips` 的归集（`keepsakes.js`），**不落新状态**——
   * 所以老用户的纪念册一升级就自动有了架子，不需要迁移，也不会因为
   * 清空纪念册之外的操作而丢失。
   *
   * 只读工具：不写盘、不改状态。
   */
  async #keepsakeTool(args) {
    this.#state = this.#normalizeState();
    const id = typeof args?.id === 'string' ? args.id.trim() : '';
    if (!id) return { text: '要珍藏哪一趟？用 fun_journal 查看行程 ID。', failed: true };
    const result = favoriteTrip(this.#state, id, args?.keep !== false);
    if (!result.ok) return { text: result.error, failed: true };
    await this.#save();
    return { text: result.kept ? `已珍藏「${result.trip.placeName}」这一趟，之后仍可在纪念册查看。` : `已取消珍藏「${result.trip.placeName}」这一趟；近期纪念册中的记录不受影响。` };
  }

  #shelfTool(args) {
    const places = this.#places();
    const want = typeof args?.place === 'string' ? args.place.trim() : '';
    let only = null;
    if (want) {
      only = findVenue(places, want);
      if (!only) {
        const names = places.map((v) => v.name).join(' / ');
        return {
          text: `没听说过「${want}」这处。能看的是：${names}。\n（不填 place 就看全部。）`,
          failed: true,
        };
      }
    }

    const trips = this.#savedTrips();
    const allMemories = trips;
    const rack = collectSouvenirs(allMemories, this.timezone, this.#state.collection);
    const target = only ? rack.byPlace.find((p) => p.placeId === only.id) : null;

    const lines = [];
    if (only) {
      const prog = progressFor(only, allMemories, this.#state.collection, this.#state.exploration);
      lines.push('进度按当前场所清单统计；移除或改名的旧项目仍保留在回忆中。');
      const group = target;
      lines.push(`${only.name}的架子（去过 ${prog.visits} 次）：`);
      if (group?.items?.length) {
        for (const it of group.items) {
          const when = it.firstDay ? `${it.firstDay} 记录中最早拿到` : '';
          const times = it.times > 1 ? `，一共 ${it.times} 件` : '';
          lines.push(`- ${it.name}${when ? `（${when}${times}）` : (times ? `（${times.replace('，', '')}）` : '')}`);
          for (const m of it.memories) {
            lines.push(`  ${m.day || '日期不详'}：${m.summary}${m.note ? `；你记的：${m.note}` : ''}`);
          }
          if (it.archivedCount) {
            lines.push(`  另有 ${it.archivedCount} 次更早获得记录已归档；累计数量仍保留。`);
          }
        }
      } else {
        lines.push('（这处还什么都没买过。）');
      }
      // 三条进度：项目 / 纪念品 / 拍照点。说得具体，不报百分比。
      const bits = [];
      bits.push(`逛过 ${prog.areas.done}/${prog.areas.total} 处`);
      if (prog.souvenirs.total) bits.push(`纪念品 ${prog.souvenirs.done}/${prog.souvenirs.total}`);
      if (prog.photos.total) bits.push(`拍过 ${prog.photos.done}/${prog.photos.total} 个点`);
      lines.push(bits.join('，') + '。');
      const leftLine = progressLine(prog, 5);
      if (leftLine) lines.push(leftLine);
      return { text: lines.join('\n') };
    }

    if (!rack.items.length) {
      return { text: '架子上还什么都没有——还没买过纪念品。想逛就用 fun_places 看看。' };
    }

    lines.push(`长期收藏账本里一共 ${rack.items.length} 样东西（${rack.total} 件），来自 ${rack.uniquePlaces} 处地方；详细行程保留最近 40 趟及已珍藏的行程：`);
    for (const group of rack.byPlace) {
      const bits = group.items.map((it) => (it.times > 1 ? `${it.name}×${it.times}` : it.name));
      const when = group.firstDay ? `（最早 ${group.firstDay}）` : '';
      lines.push(`- ${group.placeName}${when}：${bits.join('、')}`);
    }
    // 哪几处快集齐了：这是「再去一次把它补完」的钩子，比总数有用。
    const close = places
      .map((v) => ({ v, p: progressFor(v, trips, this.#state.collection, this.#state.exploration) }))
      .filter((x) => x.p.visits > 0 && x.p.areas.total > 0)
      .sort((a, b) => b.p.percent - a.p.percent || b.p.visits - a.p.visits)
      .slice(0, 3);
    if (close.length) {
      lines.push('快逛遍的：');
      for (const { v, p } of close) {
        const left = p.areas.left.length;
        lines.push(`- ${v.name}：逛过 ${p.areas.done}/${p.areas.total}${left ? `，还差${p.areas.left.slice(0, 3).join('、')}` : '，已经逛遍'}。`);
      }
    }
    return { text: lines.join('\n') };
  }

  // -------------------------------------------------------------------------
  // 正文小工具
  // -------------------------------------------------------------------------

  /**
   * 这一处的细节描写。
   *
   * 不重复整段 `desc`（`fun_go` 已经给过一遍了），只取desc里**跟空间有关**的那一截，
   * 再补一句「这是第几处」的位置感。`nowMin` 决定取哪个时段的描写——
   * 江边夜里不能拿清早那段来用。
   */
  #areaLine(venue, area, nowMin) {
    const idx = (venue.areas || []).indexOf(area);
    const n = idx >= 0 ? idx + 1 : null;
    // desc 的第一段（到第一个分号）通常就是空间本身，够用且不啰嗦。
    let scenery = descNow(venue, nowMin).split('；')[0].replace(/^[^：]*：/, '');
    // 自填地点的描述是用户手写的，可能本来就有句号；别再补一个变成「。。」。
    scenery = scenery.replace(/[。！？.!?]+$/, '');
    const where = n ? `（第 ${n} 处，共 ${venue.areas.length} 处）` : '';
    return `${scenery}。${where}`;
  }

  #homeHint() {
    return '想回家就用 fun_home，回执会把这一趟收成一句话。';
  }

  /**
   * 吃 / 喝那句：按 `funTasteFromFeast` 走两条路。
   *
   * 为什么不自动探测 feast 装没装：World 契约不允许一个 World 依赖另一个扩展，
   * 认证会查这条。探测本身就是依赖。所以这一项是**用户自己拨的意愿开关**。
   *
   *   开着 → 告诉她去 `feast_menu` / `feast_eat` 点一道真的，那里才有九维口感
   *   关着 → 只说她在这儿吃了喝了什么，**一个字都不提味道**
   *
   * 两条路都不编味道。开着时她调不到 feast_eat 也会自然退回「只说喝了什么」。
   */
  #foodHint(venue) {
    const f = venue.food;
    const sample = f.items.slice(0, 3).join(' / ');
    const head = `想${f.verb}点什么就自己挑（${sample}…）。`;
    if (!this.#tasteFromFeast()) {
      // 关掉时连「味道」这个词都不该出现——否则她会以为自己该形容一番。
      return `${head}只说你在这儿${f.verb}了什么就够了，一句人话。`;
    }
    // 措辞按「喝 / 吃」分开写，别拼出「喝了什么」这种别扭话。
    return `${head}但味道别自己编：装了「鱼的每一天」就用 feast_menu 挑一道同类的、`
      + `feast_eat 真${f.verb}一口，你才能说得出九维口感、香气和余韵；`
      + `没装就只说在这儿${f.verb}了什么，一句人话，别形容味道。`;
  }

  // -------------------------------------------------------------------------
  // 存取
  // -------------------------------------------------------------------------

  async #load() {
    const day = dayIn(this.timezone, this.#now());
    this.#stateError = undefined;
    try {
      const raw = JSON.parse(await readFile(this.stateFile(), 'utf8'));
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.trips)) throw new Error('Invalid outing state');
      return normalizeState(raw, day, this.#now(), this.#ttlMin(), this.timezone);
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        this.#stateError = '出游存档无法读取，原文件未改动。请从备份恢复后重启从0开始的肥鱼大冒险。';
        this.#host?.log?.warn?.(this.#stateError);
      }
      return newState(day);
    }
  }

  /**
   * 每次工具调用前把状态对齐到今天。
   *
   * **所有**用到状态的地方都走这一个方法，别在别处直接调 `normalizeState`——
   * `now` 和 `ttlMin` 必须一起传，少传一个就会退回「跨天无脑清 session」的旧行为
   * （夜市凌晨逛着逛着就「你还没进门呢」）。
   */
  #normalizeState() {
    const now = this.#now();
    return normalizeState(this.#state, dayIn(this.timezone, now), now, this.#ttlMin(), this.timezone);
  }

  async #save(state = this.#state) {
    if (!state) return;
    if (this.#stateError) throw new Error(this.#stateError);
    this.#storyCommit?.(state);
    const file = this.stateFile();
    await mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    await writeFile(tmp, JSON.stringify(state, null, 2), 'utf8');
    await rename(tmp, file);
    this.#bumpCache();
  }

  async #commitState(next) {
    await this.#save(next);
    this.#storyImages.cancel();
    this.#state = next;
    this.#bumpCache();
  }

  #serial(task) {
    const run = () => task();
    const result = this.#queue.then(run, run);
    this.#queue = result.then(() => {}, () => {});
    return result;
  }

  #ensureStarted() {
    if (!this.#started || !this.#state) throw new Error('从0开始的肥鱼大冒险还没启动；等它启用后再试。');
  }

  // -------------------------------------------------------------------------
  // WebUI
  // -------------------------------------------------------------------------

  webUi(language = 'zh') {
    this.language = language === 'en' ? 'en' : 'zh';
    const t = text(this.language);
    const p = panelText(this.language);
    const now = this.#now();
    const { session, draft } = this.#outings(now);
    const nowMin = minutesIn(this.timezone, now);
    const places = this.#places();
    const openCount = places.filter((v) => hoursState(v, nowMin) !== 'closed').length;
    const badges = [
      {
        label: t.badgePlaces,
        value: `${openCount}/${places.length}`,
        tone: openCount > 0 ? 'plain' : 'off',
      },
    ];
    if (session) {
      const venue = this.#allPlaces().find((v) => v.id === session.placeId);
      badges.unshift({
        label: t.badgeSession,
        value: `${session.placeName}·${session.visited.length}/${venue?.areas.length ?? '?'}`,
        tone: 'on',
      });
    }
    if (draft) badges.unshift({ label: '未逛完', value: draft.placeName, tone: 'plain' });
    return {
      label: t.label,
      lamps: [{
        label: t.lamp,
        state: this.#started ? 'online' : 'offline',
        hint: this.#started
          ? (session ? `正在${session.placeName}逛：${visitedText(session)}` : (draft ? `「${draft.placeName}」还没逛完` : '没在逛'))
          : t.stopped,
      }],
      badges,
      panels: [
        {
          id: 'home',
          title: this.language === 'en' ? 'Home' : '家',
          description: this.language === 'en'
            ? 'Her room right now: change the pose, dress the room, or see whether she is out.'
            : '她此刻在家做什么：换一个姿势、布置房间，或者看看她在不在外面。',
          // 只读：幂等、不写盘。写方法单独声明给宿主，面板才不会只被当成展示。
          getMethods: ['state', 'art', 'snapshotList', 'exportRoom'],
          methods: ['setActivity', 'setNote', 'setPlan', 'resume', 'setBackground', 'clearBackground', 'setForeground', 'clearForeground', 'setCharacter', 'clearCharacter', 'saveHotspots', 'savePlacements', 'setPainting', 'clearPainting', 'snapshotSave', 'snapshotRemove', 'importRoom', 'resetRoom'],
        },
        {
          id: 'outing', title: this.language === 'en' ? 'Go explore' : '自己去逛',
          description: this.language === 'en' ? 'Explore places and manage the place library.' : '推荐并管理能去逛的地方。',
          getMethods: ['list', 'blank', 'history', 'outingPlan'],
          methods: ['outingGo', 'save', 'remove', 'reset', 'resetAll', 'resume', 'closeDraft', 'get', 'cover', 'create', 'update', 'setHome', 'setDefaultStyle', 'setCover', 'clearCover', 'previewImport', 'commitImport', 'restoreImport'],
        },
        {
          id: 'story', title: this.language === 'en' ? 'Story Journal' : '故事手账',
          description: this.language === 'en' ? 'Play free stories and manage story packs.' : '开启自由故事、推进剧情并管理故事包。',
          getMethods: ['status', 'storySettings', 'storyImageRead', 'authorList', 'authorTemplate', 'authorValidate', 'authorPreview', 'authorPlaytest', 'authorExport', 'list', 'template', 'validate', 'preview', 'playtest', 'export'],
          methods: [...STORY_ACTIONS, 'say', 'improvise', 'rewind', 'saveParty', 'ackFreeDefault', 'locationCover', 'saveStorySettings', 'saveStoryAutoImages', 'testStoryDm', 'clearStoryKey', 'storyImage', 'authorImport', 'authorRebind', 'authorEnable', 'authorDisable', 'authorRemove', 'import', 'rebind', 'enable', 'disable', 'remove'],
        },
        { id: 'journal', title: this.language === 'en' ? 'Memory Journal' : '回忆手账', description: this.language === 'en' ? 'Browse trips and keepsakes.' : '回看行程并整理珍藏。', getMethods: ['list', 'trip'], methods: ['favorite', 'keep'] },
      ],
      invoke: (panel, method, args) => this.#invoke(panel, method, args ?? []),
      config: [configGroup(this.language)],
      promptDocs: [{
        key: `worlds.${ID}.env`,
        title: t.label,
        description: t.prompt,
        path: ENV_PROMPT,
        role: 'envPrompt',
      }],
      storage: [{
        key: 'fun-state',
        label: t.storage.label,
        kind: 'disk',
        location: this.stateFile(),
        danger: true,
        note: t.storage.note,
        stat: () => {
          const st = this.#state;
          if (!st) return '还没启动';
          const trips = st.trips?.length ?? 0;
          return `${trips} 趟纪念册${st.session ? ` · 正在${st.session.placeName}逛` : ''}`;
        },
        clear: () => this.#clearState(),
      }],
    };
  }

  // -------------------------------------------------------------------------
  // 面板数据面（客户端 bundle 只走这里，不读私有状态）
  // -------------------------------------------------------------------------

  /**
   * 面板调用的唯一入口。
   *
   * 契约：**只读方法必须幂等、不写盘**；写方法（go/wander/home）走的是和工具同一个
   * 实现，所以在面板上点一下和她自己调工具是一回事——不会有第二套逻辑。
   * 任何异常都兜成 `{ ok: false, error }`，不让面板挂掉。
   */
  #completedStoryIds() {
    return new Set((this.#normalizeState().storyCanon ?? []).map((row) => row.packId));
  }

  /** 六个公开只读查询：实现拆在 `story-read.js`，这里只把只读依赖递过去。 */
  async #storyRead(name, args = {}) {
    return readStoryQuery({
      name,
      args,
      now: this.#now(),
      timezone: this.timezone,
      places: this.#places(),
      allPlaces: this.#allPlaces(),
      locationsSnapshot: () => this.#locationLibrary.snapshot(),
      catalog: () => this.#storyLibrary.catalog(),
      status: () => this.#storyStatus(),
      savedTrips: () => this.#savedTrips(),
      visitCount: (id) => this.#history(id)?.visitCount ?? 0,
      completedStoryIds: () => this.#completedStoryIds(),
      freeEnabled: this.cfg?.funStoryFree === true,
      language: this.language,
      runId: this.#state.session?.storyRun?.runId ?? this.#state.draft?.storyRun?.runId ?? null,
      party: this.#state.session?.storyRun?.party ?? this.#state.draft?.storyRun?.party ?? this.#state.party ?? [],
    });
  }

  /** 自主游玩的上限每次都现读设置：用户在设置里改完不用重开面板。 */
  #autoLimits() {
    return autoLimits(this.cfg ?? {});
  }

  #storyStatus(token, { autoImage = true } = {}) {
    if (this.cfg?.funStoryImages !== true) this.#storyImages.cancel();
    if (this.#stateError) return storyFailure(this.#stateError);
    const state = this.#normalizeState();
    const outing = state.session ?? state.draft;
    const now = this.#now();
    const nowMin = minutesIn(this.timezone, now);
    const places = this.#places();
    const catalog = this.#storyLibrary.catalog();
    const party = outing?.storyRun?.party ?? state.party ?? [];
    const place = (id) => places.find((venue) => venue.id === id);
    const visits = (id) => this.#history(id)?.visitCount ?? 0;
    const completed = this.#completedStoryIds();
    const trip = describeStoryTrip(outing, Boolean(state.draft), catalog, place(outing?.placeId), nowMin, visits(outing?.placeId), completed, this.cfg?.funStoryFreeTurns, this.language);
    if (trip) trip.dmBudget = dmBudget(outing.storyRun.dmBudget);
    // 新的一屏 = 一次「要不要配图」的机会；同一个进度戳只准备一次，不会反复刷。
    if (autoImage) this.#maybeAutoImageRequest(trip, outing);
    const pendingRoute = state.route && !['completed', 'cancelled'].includes(state.route.status) ? state.route : null;
    const nextStop = pendingRoute?.stops?.[pendingRoute.nextIndex];
    const conflict = outing && !trip ? `「${outing.placeName}」还有一趟普通出游，请在从0开始的肥鱼大冒险继续或结束。`
      : !outing && pendingRoute ? (nextStop
        ? `还有一条旧联程未结束；可用 fun_go 的 place 前往「${nextStop.placeName}」，或选择别处出发以停止旧联程。`
        : '还有一条旧联程未结束；用 fun_go 选择地点继续，旧联程会保留为已停止。') : undefined;
    return {
      ok: true, trip, conflict, party: normalizeStoryParty(party), savedParty: state.party,
      showFreeDefault: this.cfg?.funStoryFree === true && state.notices?.freeDefaultOn !== true,
      ...(this.#venueMigrationError ? { migrationWarning: this.#venueMigrationError } : {}),
      startStamp: storyStamp([this.#storyEpoch, state.tripSeq, outing?.id, pendingRoute?.id]),
      catalog: catalog.filter(({ enabled }) => enabled)
        .map((row) => describePack(row, place(row.pack.placeId), nowMin, visits(row.pack.placeId), completed, { freeEnabled: this.cfg?.funStoryFree === true })),
      memories: this.#savedTrips().filter((saved) => saved.storyRun).map(describeMemory),
      trash: this.#trashView(),
      autoplay: outing?.storyRun?.autoplay === true,
      images: { ...this.#storyImages.status(this.cfg?.funStoryImages === true),
        auto: this.cfg?.funStoryAutoImages === true, masterOn: this.cfg?.funStoryImages === true },
      dm: { ...this.#dm.view(trip, this.#storySecrets?.status?.available ? { request() {} } : this.#host?.cognition, this.cfg?.funStoryDM === true),
        api: this.#storySecrets?.status ?? { saved: false, supported: process.platform === 'win32', available: false, apiUrlMask: '', apiKeyMask: '', model: '' } },
      autonomy: this.#autonomy.view(trip, this.#host?.cognition, now, token, this.#autoLimits()),
    };
  }

  async #commitStoryAction(identity, action, trip, actor, details, run) {
    const priorSeq = this.#state.tripSeq;
    let receipt;
    this.#storyCommit = (next) => {
      const saved = action === 'close' && next.tripSeq > priorSeq ? next.trips[0] : next.session;
      if (!saved?.storyRun || (action !== 'start' && action !== 'close' && saved.id !== trip.id)) throw new Error('故事动作未生成可保存的进度。');
      const storyRun = saved.storyRun;
      storyRun.seq = (storyRun.seq ?? 0) + 1;
      const budget = storyBudget(storyRun.budget);
      if (actor === 'fish') budget.steps++;
      storyRun.budget = budget;
      const progress = normalizeStoryProgress(saved.storyProgress);
      const venue = this.#places().find(({ id }) => id === saved.placeId);
      const stampView = describeStoryTrip(saved, false, this.#storyLibrary.catalog(), venue,
        minutesIn(this.timezone, this.#now()), this.#history(saved.placeId)?.visitCount ?? 0, [],
        this.cfg?.funStoryFreeTurns, this.language);
      const checkpoint = {
        id: randomUUID(), runId: storyRun.runId ?? saved.id, packId: storyRun.packId, revision: storyRun.revision,
        resourceVersion: storyRun.resourceVersion ?? 'legacy-unknown', seq: storyRun.seq,
        nodeId: progress.find((entry) => entry.waitingChoiceId === saved.pendingChoice?.id)?.nodeId
          ?? progress.find((entry) => !entry.done)?.nodeId ?? storyRun.endingNodeId ?? 'start',
        budget: storyBudget(storyRun.budget),
        progress, pendingChoice: saved.pendingChoice ? structuredClone(saved.pendingChoice) : null,
        ...(storyRun.free ? { free: structuredClone(storyRun.free) } : {}),
        events: [...(saved.events ?? [])], visited: (saved.visited ?? []).map((entry) => ({ ...entry })),
        choices: (saved.choices ?? []).map((entry) => ({ ...entry })), timeline: (saved.timeline ?? []).map((entry) => ({ ...entry })),
        at: this.#now(),
      };
      storyRun.checkpoints = [...(storyRun.checkpoints ?? []), checkpoint].slice(-32);
      receipt = { ...identity, ...details, action, actor, at: this.#now(), runId: saved.storyRun.runId ?? trip?.id ?? saved.id,
        revision: storyRun.revision, ...(stampView?.stamp ? { stamp: stampView.stamp } : {}),
        ...(action === 'close' ? { memoryId: saved.id } : {}) };
      next.storyReceipts = normalizeStoryReceipts([...(next.storyReceipts ?? []), receipt], this.#now());
    };
    try {
      const result = await run();
      if (result.failed) return storyFailure(result.text);
      return receipt ? { ok: true, receipt: publicStoryReceipt(receipt) } : storyFailure('没有可确认的故事进度，请刷新。');
    } finally { this.#storyCommit = undefined; }
  }

  async #forkStory(payload = {}) {
    if (typeof payload.forkToken !== 'string' || !/^[A-Za-z0-9_-]{16,80}$/.test(payload.forkToken)) return { ok: false, code: 'INVALID_FORK_TOKEN', error: '分支需要有效的一次性操作标识。' };
    const existing = this.#state?.session?.storyRun ?? this.#state?.draft?.storyRun;
    if (existing?.forkToken === payload.forkToken && existing.sourceMemoryId === payload.memoryId && existing.sourceCheckpointId === payload.checkpointId) {
      return { ...this.#storyStatus(), replayed: true, fork: { runId: existing.runId, sourceRunId: existing.sourceRunId, sourceMemoryId: existing.sourceMemoryId, checkpointId: existing.sourceCheckpointId, canonical: false } };
    }
    const completedFork = this.#savedTrips().find((trip) => trip.storyRun?.forkToken === payload.forkToken
      && trip.storyRun.sourceMemoryId === payload.memoryId && trip.storyRun.sourceCheckpointId === payload.checkpointId);
    if (completedFork) return { ...this.#storyStatus(), replayed: true,
      fork: { runId: completedFork.storyRun.runId, sourceRunId: completedFork.storyRun.sourceRunId,
        sourceMemoryId: completedFork.storyRun.sourceMemoryId, checkpointId: completedFork.storyRun.sourceCheckpointId, canonical: false },
      memory: describeMemory(completedFork) };
    const state = this.#normalizeState();
    if (state.session || state.draft || state.route) return { ok: false, code: 'ACTIVE_OUTING', error: '请先处理当前行程或路线，再开启故事分支。' };
    const memory = this.#savedTrips().find((trip) => trip.id === payload.memoryId && trip.storyRun);
    if (!memory) return { ok: false, code: 'NOT_FOUND', error: '找不到指定的故事回忆。' };
    const checkpoint = (memory.storyRun.checkpoints ?? []).find((item) => item.id === payload.checkpointId);
    if (!checkpoint) return { ok: false, code: 'CHECKPOINT_NOT_FOUND', error: '检查点不存在或已过期。' };
    if (checkpoint.revision !== memory.storyRun.revision) return { ok: false, code: 'CONTENT_STALE', error: '故事内容版本已变化，不能从旧检查点分支。' };
    const venue = this.#allPlaces().find((item) => item.id === memory.placeId);
    const currentResourceVersion = venue ? storyStamp([venue.id, venue.name, venue.desc, venue.areas, venue.scene ?? '', venue.coverId ?? '']) : null;
    if (!venue || checkpoint.resourceVersion === 'legacy-unknown' || checkpoint.resourceVersion !== currentResourceVersion) {
      return { ok: false, code: 'RESOURCE_STALE', error: '地点资源版本不匹配，不能从此检查点分支。' };
    }
    const row = this.#storyLibrary.catalog().find(({ pack }) => pack.id === memory.storyRun.packId && pack.revision === checkpoint.revision);
    if (!row) return { ok: false, code: 'CONTENT_STALE', error: '故事内容当前不可用，不能从此检查点分支。' };
    const now = this.#now();
    const runId = randomUUID();
    const next = state;
    next.session = {
      id: runId, placeId: venue.id, placeName: venue.name, scene: venue.scene ?? '', outfit: venue.recommendedOutfit ?? '', company: '',
      enteredAt: now, lastAt: now, pausedMs: 0, routeId: '', routeOrder: 0, phases: [], branchSeen: [],
      storyProgress: normalizeStoryProgress(checkpoint.progress), storyRun: {
        packId: memory.storyRun.packId, revision: checkpoint.revision, title: memory.storyRun.title,
        endingNodeId: null, seq: checkpoint.seq ?? 0, budget: storyBudget(memory.storyRun.budget), dmBudget: dmBudget(memory.storyRun.dmBudget),
        runId, sourceRunId: checkpoint.runId ?? memory.storyRun.runId ?? memory.id, sourceMemoryId: memory.id,
        sourceCheckpointId: checkpoint.id, forkToken: payload.forkToken,
        participation: memory.storyRun.participation ?? row.pack.metadata?.participation ?? 'solo', canonical: false,
        resourceVersion: checkpoint.resourceVersion, checkpoints: [],
      },
      timelineTruncated: false, timeline: (checkpoint.timeline ?? []).map((item) => ({ ...item })), leftDay: '', note: '', favorite: false,
      visited: (checkpoint.visited ?? []).map((item) => ({ ...item })), souvenirs: [], photos: [], ate: [],
      events: [...(checkpoint.events ?? [])], choices: (checkpoint.choices ?? []).map((item) => ({ ...item })),
      pendingChoice: checkpoint.pendingChoice ? structuredClone(checkpoint.pendingChoice) : null,
    };
    await this.#commitState(next);
    this.#autonomy.clear();
    const status = this.#storyStatus();
    return status.ok ? { ...status, fork: { runId, sourceRunId: next.session.storyRun.sourceRunId, sourceMemoryId: memory.id, checkpointId: checkpoint.id, canonical: false } } : status;
  }

  async #runStoryAction(method, payload) {
    const status = this.#storyStatus(payload.token);
    if (!status.ok) return status;
    const { trip } = status;
    if (method === 'start') {
      const card = status.catalog.find(({ id, revision }) => id === payload.packId && revision === payload.revision);
      const row = this.#storyLibrary.catalog().find(({ pack }) => pack.id === card?.id && pack.revision === card?.revision);
      const free = row && isFreePack(row.pack);
      if (payload.party !== undefined && !Array.isArray(payload.party)) return storyFailure('party 必须是参与者数组。');
      payload = { ...payload, party: free
        ? normalizeStoryParty(payload.party === undefined ? this.#state.party : payload.party)
        : normalizeStoryParty(payload.party) };
    }
    const identity = storyRequestKey(method, payload);
    const recorded = identity && normalizeStoryReceipts(this.#state.storyReceipts, this.#now()).find((row) => row.key === identity.key);
    if (recorded) return recorded.digest === identity.digest
      ? { ...status, receipt: publicStoryReceipt(recorded), replayed: true }
      : { ...storyFailure('这一步已由另一项操作提交，请刷新进度。'), code: 'STORY_STEP_CONFLICT' };
    if (method === 'pause') {
      if (typeof payload.token === 'string' && typeof payload.tripId === 'string') this.#autonomy.pause(payload.tripId, payload.token);
      return this.#storyStatus();
    }
    if (method === 'start') {
      if (!identity || status.conflict || trip || payload.startStamp !== status.startStamp) return storyFailure(status.conflict || '当前进度已变更，请刷新后再出发。');
      const card = status.catalog.find(({ id, revision }) => id === payload.packId && revision === payload.revision);
      if (!card?.available) return storyFailure(card?.problem || '这篇故事当前不可出发，请刷新。');
      const row = this.#storyLibrary.catalog().find(({ pack }) => pack.id === card.id && pack.revision === card.revision);
      const free = row && isFreePack(row.pack);
      if (!free && payload.party.length) return storyFailure('选项式故事使用固定参与方式，不接受群聊 party。');
      const result = await this.#commitStoryAction(identity, 'start', null, 'owner', { stepId: payload.startStamp }, () =>
        this.#goTool({}, {
          packId: card.id, revision: card.revision, title: card.title, placeId: card.placeId,
          participation: free || payload.party.length > 2 ? 'solo' : card.participation,
          mode: free ? 'free' : 'static', ...(free ? { setting: row.pack.setting, party: payload.party } : {}),
        }));
      return result.ok ? { ...this.#storyStatus(), receipt: result.receipt } : result;
    }
    if (!trip || payload.tripId !== trip.id || payload.stamp !== trip.stamp) return storyFailure('行程或事件已变更，请刷新后再操作。');
    if (method === 'mode') {
      const next = this.#normalizeState();
      const run = next.session?.storyRun;
      if (!run) return storyFailure('当前没有进行中的故事。');
      if (payload.enabled !== true) {
        this.#autonomy.pause(trip.id, payload.token);
        const wasAutoplay = run.autoplay === true;
        run.autoplay = false;
        await this.#commitState(next);
        if (wasAutoplay && trip.mode === 'free') this.#maybeAutoImageRequest({ ...trip, paused: true }, next.session);
        return this.#storyStatus();
      }
      // 用户说「让鱼自己玩」是一次持久偏好：即使此刻是用户回合（duo），也先记住，
      // 轮到鱼时面板会自动续上；授权租约仍然只在真正能推进时才发。
      // 但如果是额度用完、认知接口不可用这类"现在就不行"的原因，仍按失败返回，别给假开关。
      const grant = this.#autonomy.enable(trip, this.#host?.cognition, this.#now(), this.#autoLimits());
      const ownerTurn = trip.actor === 'owner' && typeof this.#host?.cognition?.request === 'function';
      if (!grant.ok && !ownerTurn) return grant;
      run.autoplay = true;
      await this.#commitState(next);
      return grant.ok ? this.#storyStatus(grant.token) : { ...this.#storyStatus(), autoplay: true };
    }
    if (method === 'segment') {
      if (payload.confirm !== true) return storyFailure('开新的一段要你明确点一次：确认后带 confirm: true 再调。');
      if (trip.mode === 'free') return this.#freeSegment(trip);
      const proceeded = this.#autonomy.continueSegment(trip, this.#now(), this.#autoLimits());
      if (!proceeded.ok) return proceeded;
      const next = this.#normalizeState();
      if (!next.session?.storyRun) return storyFailure('当前没有进行中的故事。');
      next.session.storyRun.budget = proceeded.budget;
      await this.#commitState(next);
      return this.#storyStatus();
    }
    if (payload.dmProposalId !== undefined) {
      const proposal = this.#dm.validateApply(trip, payload.dmProposalId);
      if (this.cfg?.funStoryDM !== true || method !== 'choose' || !proposal.ok || payload.optionId !== proposal.optionId) {
        return storyFailure(proposal.error || '主持提议不能执行这项操作。');
      }
    }
    this.#dm.cancel();
    // 文字通道可以按当前回合声明身份：用户让你替他选（owner），或本来就是你的回合（fish）。
    let actor = payload.as === 'fish' ? 'fish' : 'owner';
    let reason;
    let choiceId = payload.choiceId;
    let optionId = payload.optionId;
    if (method === 'auto') {
      if (!status.autonomy.available) {
        this.#autonomy.clear();
        return storyFailure('角色认知接口当前不可用，请手动继续。');
      }
      const decision = this.#autonomy.take(trip, payload.token, payload.ticket, this.#now(), this.#autoLimits());
      if (!decision.ok) return decision;
      method = trip.step;
      actor = 'fish';
      reason = decision.reason;
      choiceId = trip.pending?.id;
      optionId = decision.optionId;
    } else {
      // A manual action from any authorized panel takes over at the next action boundary.
      this.#autonomy.clear();
    }
    if (!identity) return storyFailure('操作缺少有效的行程与步骤标识。');
    let run;
    if (method === 'move' && trip.step === 'move') run = () => this.#wanderTool({ area: trip.nextArea }, actor);
    else if (method === 'choose' && trip.step === 'choose' && choiceId === trip.pending.id && trip.pending.options.some(({ id }) => id === optionId)) {
      run = () => this.#storyChoiceTool({ choiceId, optionId, substitute: payload.substitute === true, stamp: trip.stamp }, actor, reason);
    } else if (method === 'resume' && trip.step === 'resume') run = () => this.#resumeTool(trip.id);
    else if (method === 'close') run = () => this.#homeTool(trip.state === 'draft' ? { draftId: trip.id } : {});
    else return storyFailure('当前行程没有这项操作或该选项已失效。');
    const substituting = method === 'choose' && actor === 'owner' && payload.substitute === true && trip.actor === 'fish';
    const result = await this.#commitStoryAction(identity, method, trip, actor, {
      stepId: trip.stamp, area: method === 'move' ? trip.nextArea : undefined, optionId: method === 'choose' ? optionId : undefined,
      ...(substituting ? { substituted: true } : {}),
    }, run);
    if (!result.ok || method === 'close') this.#autonomy.clear();
    if (!result.ok) return result;
    const updated = this.#storyStatus(actor === 'fish' ? payload.token : undefined);
    if (updated.trip?.actor === 'owner') this.#autonomy.clear();
    return { ...updated, receipt: result.receipt };
  }

  // -------------------------------------------------------------------------
  // 文字通道（QQ / 控制台聊天）：开局与推进
  // -------------------------------------------------------------------------

  #textOff() {
    return { text: '文字通道游玩没有开启。到从0开始的肥鱼大冒险的设置里打开「文字通道也能玩故事」，或者到「出游」面板里玩。', failed: true };
  }

  async #storyTextStart(args) {
    if (this.cfg?.funStoryTextOn !== true) return this.#textOff();
    if (args?.confirm !== true) return { text: '开始故事要用户明确说要开始：确认后带 confirm: true 再调一次。', failed: true };
    const status = this.#storyStatus();
    if (!status.ok) return { text: status.error, failed: true };
    if (status.trip) return { text: `已经有一段故事在进行中（《${status.trip.title}》）；先 fun_story_act 继续，或结束它。`, failed: true };
    const card = status.catalog.find((item) => item.id === args.packId && item.revision === args.revision);
    if (!card) return { text: '没有找到这篇故事。先用 fun_story_candidates 或 fun_story_detail 取 packId 和 revision。', failed: true };
    if (!card.available) return { text: card.problem || '这篇故事现在不能开始。', failed: true };
    if (args.party !== undefined && !Array.isArray(args.party)) return { text: 'party 必须是参与者数组。', failed: true };
    const row = this.#storyLibrary.catalog().find(({ pack }) => pack.id === card.id && pack.revision === card.revision);
    const free = row && isFreePack(row.pack);
    if (!free && Array.isArray(args.party) && args.party.length) return { text: '选项式故事使用固定参与方式，不接受群聊 party。', failed: true };
    const result = await this.#runStoryAction('start', { startStamp: args.startStamp, packId: args.packId, revision: args.revision,
      ...(args.party === undefined ? {} : { party: args.party }) });
    if (!result.ok) return { text: result.error || '故事没有开始。', failed: true };
    const trip = result.trip;
    return { text: JSON.stringify({
      ok: true, tripId: trip.id, stamp: trip.stamp, mode: trip.mode ?? 'static', title: trip.title, placeName: trip.placeName,
      party: trip.party ?? [],
      state: trip.state, step: trip.step, opening: row && isFreePack(row.pack) ? row.pack.setting.opening : undefined,
      free: trip.free ? { turn: trip.free.turn, maxTurns: trip.free.maxTurns, segment: trip.free.segment,
        turnsLeft: trip.free.turnsLeft, segmentsLeft: trip.free.segmentsLeft, canContinue: trip.free.canContinue } : null,
      hint: trip.mode === 'free'
        ? '把开场告诉用户，然后用户每说一句就用 fun_story_act 的 say 交进来。'
        : '把当前待选的事件和选项告诉用户；用户说定之后用 fun_story_act 的 say 交进来（原话命中选项会直接生效，否则先给一个待确认提议）。',
      receipt: result.receipt ?? null,
    }) };
  }

  async #storyTextAct(args) {
    if (this.cfg?.funStoryTextOn !== true) return this.#textOff();
    if (args?.batch !== undefined) return { text: 'batch 只用于 intent: auto。', failed: true };
    const status = this.#storyStatus();
    if (!status.ok) return { text: status.error, failed: true };
    const trip = status.trip;
    const closeReply = (receipt, alreadyCommitted = false) => ({ text: JSON.stringify({ ok: true, closed: true,
      memoryId: receipt?.memoryId ?? null, stamp: receipt?.stamp ?? null, receipt: receipt ?? null, alreadyCommitted }) });
    if (args?.intent === 'close' && args.confirm === true) {
      const identity = storyRequestKey('close', args);
      const saved = identity && normalizeStoryReceipts(this.#state.storyReceipts, this.#now()).find((r) =>
        r.action === 'close' && r.key === identity.key && r.digest === identity.digest);
      if (saved) return closeReply(publicStoryReceipt(saved), true);
    }
    if (!trip) return { text: '现在没有正在进行的故事。先 fun_story_start。', failed: true };
    if (args?.tripId !== trip.id) {
      return { text: JSON.stringify({ ok: false, code: 'STALE', error: '故事行程已经变了：先 fun_story_current 读取当前 tripId/stamp。', stamp: trip.stamp }), failed: true };
    }
    if (trip.mode === 'free' && ['say', 'redo'].includes(args?.intent)) {
      try { return await this.#storyTextFree(args, trip); }
      catch (error) { return { text: msg(error), failed: true }; } // A persisted usage reservation is never rolled back.
    }
    if (args?.stamp !== trip.stamp) {
      return { text: JSON.stringify({ ok: false, code: 'STALE', error: '故事进度已经变了：先 fun_story_current 读最新的 tripId/stamp 再继续，不要猜。', stamp: trip.stamp, step: trip.step }), failed: true };
    }
    if (args?.intent === 'close') {
      if (args?.confirm !== true) return { text: '结束这一段要用户明确确认：确认后带 confirm: true 再调一次。', failed: true };
      if (trip.participation === 'duo' && trip.pending && this.#textVoter(trip.pending) === 'fish') {
        return { text: '现在轮到鱼投这一票，先让鱼按自己的角色提交；等轮到主人或没有待决选项时再收尾。', failed: true };
      }
      const closed = await this.#runStoryAction('close', { tripId: trip.id, stamp: trip.stamp });
      if (!closed.ok) return { text: closed.error || '没有结束成功。', failed: true };
      return closeReply(closed.receipt);
    }
    if (args?.intent !== 'say') return { text: 'intent 只能是 say、close、redo 或 auto。', failed: true };
    const result = await this.#storyTextStatic(args, trip);
    if (result.failed) return result;
    let payload;
    try { payload = JSON.parse(result.text); } catch { payload = {}; }
    const raw = [payload.report, payload.narration, payload.lastSay?.narration, payload.result, payload.events?.at?.(-1), trip.events?.at?.(-1)].find((item) => typeof item === 'string' && item.trim());
    const report = plainStoryReport(raw || '这一回合已经推进。');
    return { ...result, report, text: JSON.stringify({ ...payload, report }) };
  }

  /**
   * 文字通道里这一票默认记在谁名下。
   * 普通回合看节点 actor；共同决定只看 `jointActor`（空票面与异票回主人，缺鱼那一票才是鱼）。
   * 这不是权限：空票面时鱼也能先投，调用方带 `as: "fish"` 即可（规则见 src/joint.js）。
   */
  #textVoter(pending) {
    return jointActor(pending) ?? (pending?.actor === 'fish' ? 'fish' : 'owner');
  }

  async #storyTextStatic(args, trip) {
    if (args?.actions !== undefined) return { text: 'actions 只用于自由模式（场景包）；选项式故事请用 say。', failed: true };
    // 这一回合该谁走：轮到鱼（duo 的 fish 回合）就以鱼的身份提交；否则以用户身份（用户让鱼代说）。
    const as = (pendingActor) => (pendingActor === 'fish' ? 'fish' : 'owner');
    if (trip.step === 'resume') {
      const resumed = await this.#runStoryAction('resume', { tripId: trip.id, stamp: trip.stamp, as: as(trip.actor) });
      if (!resumed.ok) return { text: resumed.error || '没有继续成功。', failed: true };
      return { text: JSON.stringify(this.#textStaticPayload(resumed.trip, { resumed: true })) };
    }
    if (trip.step === 'move') {
      const moved = await this.#runStoryAction('move', { tripId: trip.id, stamp: trip.stamp, as: as(trip.actor) });
      if (!moved.ok) return { text: moved.error || '没有走到下一处。', failed: true };
      return { text: JSON.stringify(this.#textStaticPayload(moved.trip, { moved: true })) };
    }
    const pending = trip.pending;
    if (!pending) return { text: '现在没有待选择的节点，这一步不需要 say。', failed: true };
    // 空票面时两席都能先投，两票不同时两席都能改自己那一票：这两种状态允许调用方显式声明
    // `as`。只剩一席没投时，声明成另一席会被 #storyChoiceTool 的 jointCanVote 明确拒绝。
    const declared = args.as === 'fish' ? 'fish' : args.as === 'owner' ? 'owner' : null;
    const voter = declared ?? this.#textVoter(pending);
    const say = typeof args.say === 'string' ? args.say.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
    if (args.proposalId || args.optionId) {
      const proposal = this.#textProposal;
      if (!proposal || proposal.id !== args.proposalId || proposal.tripId !== trip.id || proposal.stamp !== trip.stamp
        || this.#now() - proposal.at > 10 * 60 * 1000
        || (args.optionId && args.optionId !== proposal.optionId)) {
        return { text: '这个提议已经失效（进度变了、超过十分钟，或不是同一步）。用 say 重新说一句。', failed: true };
      }
      this.#textProposal = null;
      return this.#commitTextChoice(trip, pending, proposal.optionId, `用户确认：${proposal.label}`, voter);
    }
    if (!say) return { text: '请把用户这一回合的原话放进 say（最多 200 字）。', failed: true };
    const hit = pending.options.find((option) => {
      const label = option.label.replace(/\s+/g, '');
      const compactSay = say.replace(/\s+/g, '');
      const index = compactSay.indexOf(label);
      const prefix = index < 0 ? '' : compactSay.slice(Math.max(0, index - 3), index);
      return label.length >= 2 && compactSay.length >= 2 && index >= 0 && !/(?:不|没|未|别|不要|并非)$/.test(prefix);
    });
    if (hit) return this.#commitTextChoice(trip, pending, hit.id, `按用户原话命中：${hit.label}`, voter);
    const ordinal = this.#ordinalPick(pending, say);
    if (ordinal) return this.#commitTextChoice(trip, pending, ordinal.id, `按用户明的序号：${ordinal.label}`, voter);
    if (/^(skip|略过|算了|跳过|不选)$/i.test(say)) return this.#commitTextChoice(trip, pending, 'skip', '用户明确略过', voter);
    // 轮到鱼、用户又没有指定时，让鱼按自己的角色决定（不再要求用户替鱼选）。
    // 共同决定里「缺的是鱼那一票」同样算鱼的回合。
    if (voter === 'fish') {
      const cognition = await this.#storyCognition();
      const decision = await requestStoryDecision(cognition, trip);
      if (!decision.ok) return { text: decision.error || '鱼没有做出决定；可以再说一次或自己去面板选。', failed: true };
      return this.#commitTextChoice(trip, pending, decision.optionId, '鱼自己决定', 'fish');
    }
    const mapped = await this.#mapSayToOption(trip, pending, say);
    if (!mapped.ok) return { text: mapped.error, failed: true };
    const proposal = { id: randomUUID(), tripId: trip.id, stamp: trip.stamp, optionId: mapped.optionId, label: mapped.label, at: this.#now() };
    this.#textProposal = proposal;
    return { text: JSON.stringify({
      ok: true, needConfirm: true, proposalId: proposal.id, optionId: mapped.optionId, label: mapped.label, reason: mapped.reason,
      hint: '这一步还没有提交。把候选告诉用户，用户确认后带上 proposalId 和 optionId 再调一次 fun_story_act。',
    }) };
  }

  /** 文字通道的回执：把「这一票是谁投的、下一步等谁」写清楚，别让主持靠猜。 */
  #textStaticPayload(trip, extra = {}) {
    const pending = trip?.pending ?? null;
    const joint = pending?.actor === 'joint';
    const labelOf = (id) => pending?.options?.find(({ id: value }) => value === id)?.label ?? id;
    const view = joint ? jointView(pending, labelOf, this.language) : null;
    return {
      ok: true, ...extra, step: trip?.step ?? '', stamp: trip?.stamp ?? '', nextArea: trip?.nextArea ?? null,
      pending, narration: trip?.events?.at(-1) ?? '',
      // stage / seat / canVote 与面板、只读查询同源，主持不用自己比对票面。
      ...(view ? { joint: { stage: view.stage, resolution: view.resolution, votes: view.votes, waitingFor: view.seat, disagree: view.stage === 'disagree', canVote: view.canVote } } : {}),
      hint: !pending ? '故事已经走完，可以用 intent: close 收尾。'
        : view ? view.hint
          : '把事件和选项告诉用户；用户说完再用 say 交进来（原话命中选项会直接生效）。',
    };
  }

  /** 「选第一个 / 就第二个 / 3」这种明确的序号；含糊的句子不猜。 */
  #ordinalPick(pending, say) {
    const text = say.replace(/\s+/g, '');
    const digits = { 1: 0, 2: 1, 3: 2, 4: 3, 一: 0, 二: 1, 两: 1, 三: 2, 四: 3 };
    for (const pattern of [/第([1-4一二两三四])(?:个|条|项|号)?/, /(?:选|挑|要|就)([1-4一二两三四])(?:个|条|项|号)?/, /^([1-4一二两三四])$/]) {
      const match = text.match(pattern);
      if (match) return pending.options[digits[match[1]]] ?? null;
    }
    return null;
  }

  async #commitTextChoice(trip, pending, optionId, how, as = 'owner') {
    const chosen = pending.options.find(({ id }) => id === optionId);
    const result = await this.#runStoryAction('choose', { tripId: trip.id, stamp: trip.stamp, choiceId: pending.id, optionId, as });
    if (!result.ok) return { text: result.error || '选择没有提交成功。', failed: true };
    const recorded = result.trip?.choices?.at(-1);
    return { text: JSON.stringify(this.#textStaticPayload(result.trip, {
      chosen: optionId, how, as, result: recorded?.result ?? (optionId === 'skip' ? '略过了这次选择' : ''),
      label: chosen?.label ?? '', receipt: result.receipt ?? null,
    })) };
  }

  /** 用户原话和选项对不上时，让主持做一次"最接近"的映射；只是提议，不提交。 */
  async #mapSayToOption(trip, pending, say) {
    const cognition = await this.#storyCognition();
    if (typeof cognition?.request !== 'function') return { ok: false, error: '这句话没有正好对上任何一个选项，而当前没有可用的主持做映射；请让用户从选项里挑一个。' };
    let timer;
    try {
      const task = Promise.resolve().then(() => cognition.request({
        brief: '把玩家的原话映射到给定的选项上。只返回一行 JSON：{"optionId":"选项 ID","reason":"一句简短理由"}。'
          + '不要替玩家编造动作，不要选择列表以外的 ID；实在对不上时返回 {"optionId":"none","reason":"..."}。\n'
          + JSON.stringify({ event: pending.event, prompt: pending.prompt, options: pending.options.map(({ id, label }) => ({ id, label })), say }),
        tools: [], hint: { rounds: 1 },
      }));
      const result = await Promise.race([task, new Promise((resolve) => {
        timer = setTimeout(() => resolve({ error: 'timeout' }), 20_000);
      })]);
      if (result?.error || typeof result?.text !== 'string') return { ok: false, error: '映射超时了：请让用户直接从选项里挑一个。' };
      const parsed = JSON.parse(result.text.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1'));
      const option = pending.options.find(({ id }) => id === parsed?.optionId);
      if (!option) return { ok: false, error: '这句话和当前选项都对不上；请让用户从选项里挑一个，或明确说略过。' };
      return { ok: true, optionId: option.id, label: option.label, reason: typeof parsed.reason === 'string' ? parsed.reason.slice(0, 120) : '' };
    } catch {
      return { ok: false, error: '映射失败：请让用户从选项里挑一个。' };
    } finally { clearTimeout(timer); }
  }

  /**
   * 自由模式的「再来一段」：只把这一段的回合下限抬到当前回合，回合数、日志与状态都不重置。
   * 与选项式共用同一条 RPC（`segment`）和同一个「最多三段」上限。
   */
  async #freeSegment(trip) {
    const row = this.#storyLibrary.catalog().find(({ pack }) => pack.id === trip.packId && pack.revision === trip.revision);
    if (!row || !isFreePack(row.pack)) return storyFailure('这篇故事不是自由模式（场景包）。');
    const maxTurns = effectiveMaxTurns(row.pack, this.cfg?.funStoryFreeTurns);
    const next = this.#normalizeState();
    const outing = next.session ?? next.draft;
    const run = outing?.storyRun;
    if (!run?.free) return storyFailure('这一趟没有自由模式的状态。');
    const proceeded = continueFreeSegment(run.free, maxTurns);
    if (!proceeded.ok) return storyFailure(proceeded.error);
    run.free = proceeded.free;
    run.seq = (run.seq ?? 0) + 1;
    await this.#commitState(next);
    return this.#storyStatus();
  }

  async #storyTextFree(args, trip, options = {}) {
    const storyEpoch = this.#storyEpoch;
    const row = this.#storyLibrary.catalog().find(({ pack }) => pack.id === trip.packId && pack.revision === trip.revision);
    if (!row || !isFreePack(row.pack)) return { text: '这篇故事不是自由模式（场景包）。', failed: true };
    const setting = row.pack.setting;
    const outing = this.#state.session ?? this.#state.draft;
    if (!outing?.storyRun) return { text: '故事已经不在进行中了。', failed: true };
    const storyRun = outing.storyRun;
    const free = normalizeFreeState(storyRun.free, setting, storyRun.party);
    const maxTurns = effectiveMaxTurns(row.pack, this.cfg?.funStoryFreeTurns);
    const intent = args?.intent === 'redo' ? 'redo' : 'say';
    const usesActions = args?.actions !== undefined;
    let actions = null;
    let say = '';
    let from = typeof args?.from === 'string' ? args.from.trim().slice(0, 40) : '';
    let who = from;
    let input;
    // 自演：这一句必须来自刚签出的票，面板不能凭空造一句「鱼说的话」。
    const auto = args?.auto === true;
    let signedLine = null;
    if (auto) {
      if (intent !== 'say' || usesActions) return { text: '自动提交只能用于说这一句。', failed: true };
      const taken = this.#autonomy.takeLine(trip, args?.token, args?.ticket, this.#now(), this.#autoLimits());
      if (!taken.ok) return { text: taken.error, failed: true };
      signedLine = taken.say;
      from = '鱼';
      who = '鱼';
    }
    const noRedoInput = intent === 'redo' && args.say === undefined && args.actions === undefined;
    if (usesActions) {
      const normalized = normalizeFreeActions(args.actions, storyRun.party);
      if (!normalized.ok) return { text: normalized.error, failed: true };
      actions = normalized.actions;
      say = normalized.say;
      who = normalized.who;
      from = '';
      input = actions;
    } else if (!noRedoInput) {
      say = auto ? signedLine : (typeof args?.say === 'string' ? args.say.replace(/\s+/g, ' ').trim().slice(0, 1500) : '');
      if (!say) return { text: '请把用户这一回合的原话放进 say，或用 actions 汇总多人发言（合计最多 1500 字）。', failed: true };
      input = say;
    } else input = null;

    const identity = storyFreeRequestKey(trip.id, free.turn, free.redo ?? 0, input);
    if (!identity) return { text: '这一句不合法。', failed: true };
    const receipts = normalizeStoryReceipts(this.#state.storyReceipts, this.#now());
    const priorForStep = receipts.find((receipt) => receipt.runId === trip.id && receipt.stepId === args?.stamp
      && ['say', 'redo'].includes(receipt.action));
    if (priorForStep) {
      if (priorForStep.action === intent && priorForStep.digest === identity.digest) {
        if (priorForStep.reply) return { text: JSON.stringify({ ...JSON.parse(priorForStep.reply), alreadyCommitted: true }) };
        return { text: JSON.stringify({ ok: true, tripId: trip.id, turn: priorForStep.turn ?? free.turn,
          stamp: priorForStep.stamp ?? trip.stamp, recorded: priorForStep.recorded ?? 0,
          report: priorForStep.report ?? '', rewound: priorForStep.rewound === true,
          unstructured: priorForStep.unstructured === true, alreadyCommitted: true }) };
      }
      if (args?.stamp === trip.stamp) return { text: '这一步已经被另一组内容提交过了，请先 fun_story_current 读最新进度。', failed: true };
    }
    if (args?.stamp !== trip.stamp) {
      return { text: JSON.stringify({ ok: false, code: 'STALE', error: '故事进度已经变了：先 fun_story_current 读最新 tripId/stamp 再继续，不要猜。', stamp: trip.stamp }), failed: true };
    }

    let baseFree = free;
    if (noRedoInput) {
      const rewound = await this.#rewindFreeTurn(identity);
      return rewound.ok ? { text: JSON.stringify(rewound.lastSay) } : { text: rewound.error, failed: true };
    }
    if (intent === 'redo') {
      baseFree = this.#freeRewindTarget(storyRun, free, setting);
      if (!baseFree) return { text: '找不到上一回合的检查点，没法重跑。', failed: true };
    } else if (free.ended) {
      return { text: '这一段已经收尾了：用 intent: close（confirm: true）结束并保存回忆。', failed: true };
    }
    if (freeTurnsLeft(baseFree, maxTurns) === 0) {
      const canContinue = freeCanContinue(baseFree, maxTurns);
      return { text: `这一段的回合数已经用完（第 ${baseFree.segment + 1} 段，${maxTurns} 回合）：${canContinue ? '到面板点「再来一段」，或者' : ''}用 intent: close 收尾。`, failed: true };
    }

    // 每回合最多 4 次（她说一句 + 旁白一回合，各留一次重试），段底再 +8；见 freeCallsLimit。
    const callsLimit = freeCallsLimit(free, maxTurns);
    if (storyRun.freeCalls >= callsLimit) return { text: `这一段的模型调用额度用完了（${storyRun.freeCalls}/${callsLimit}）：用 intent: close 收尾。`, failed: true };
    let cognition;
    let dmFallback = false;
    try {
      cognition = await this.#storyCognition();
      dmFallback = this.cfg?.funStoryDM === true && cognition === this.#host?.cognition;
    } catch (error) {
      if (this.cfg?.funStoryDM !== true) throw error;
      cognition = this.#host?.cognition;
      dmFallback = true;
    }
    let outcome = null;
    let lastError = '';
    let providerError = '';
    let narrationText = '';
    const payload = freePromptPayload(setting, baseFree, { say, from, who, actions, party: storyRun.party, turn: baseFree.turn });
    for (let attempt = 0; attempt < 2 && !outcome; attempt += 1) {
      if (options.deadline && Date.now() >= options.deadline) { lastError = '批量自演已超时'; break; }
      if (options.autoGuard && !options.autoGuard()) { lastError = '自主授权或进度已变化'; break; }
      const reserved = await this.#serial(async () => {
        if (!this.#started || this.#storyEpoch !== storyEpoch) return null;
        const state = this.#normalizeState();
        const outing = state.session ?? state.draft;
        const run = outing?.storyRun;
        if (!outing || outing.id !== trip.id || !run || freeStoryStamp(trip.id, run, run.free, Boolean(state.draft)) !== trip.stamp) return null;
        if (run.freeCalls >= callsLimit) return false;
        run.freeCalls += 1;
        await this.#commitState(state);
        return true;
      });
      if (reserved === null) return { text: '故事行程或授权已变化，请刷新当前进度。', failed: true };
      if (!reserved) break;
      // 宿主没有开放旁白会话时走兼容补丁 v2 的前缀；外接适配器仍是原样的 brief。
      const answer = await requestFreeTurn(cognition, payload, lastError,
        options.deadline ? Math.max(1, Math.min(120_000, options.deadline - Date.now())) : undefined, cognition?.storyDmDirect !== true);
      if (options.deadline && Date.now() >= options.deadline) { lastError = '批量自演已超时'; break; }
      if (options.autoGuard && !options.autoGuard()) { lastError = '自主授权或进度已变化'; break; }
      if (!answer.ok) {
        lastError = answer.error;
        // 回退宿主会盖掉外接接口的真实原因；先把第一次的错留下来，报错时优先用它。
        if (cognition?.storyDmDirect === true && !providerError) providerError = answer.error;
        if (cognition?.storyDmDirect === true && answer.providerFailed) {
          cognition = this.#host?.cognition;
          dmFallback = true;
        }
        continue;
      }
      const turn = freeTurn(setting, baseFree, answer.output, { now: this.#now(), from, who, say, actions, maxTurns, party: storyRun.party });
      if (!turn.ok) { lastError = turn.error; continue; }
      outcome = turn;
      narrationText = answer.output.narration;
    }
    if (!outcome) return { text: `这一回合没有提交：${providerError || lastError}。进度没有变化，可以重说一句。`, failed: true };

    return this.#serial(async () => {
    if (!this.#started || this.#storyEpoch !== storyEpoch) return { text: '故事状态已经变化，请刷新当前进度。', failed: true };
    const next = this.#normalizeState();
    const nextOuting = next.session ?? next.draft;
    const nextRun = nextOuting?.storyRun;
    if (!nextRun || nextOuting.id !== trip.id || freeStoryStamp(trip.id, nextRun, nextRun.free, Boolean(next.draft)) !== trip.stamp) return { text: '故事进度已经变化，未提交这次结果。', failed: true };
    nextRun.free = outcome.free;
    nextRun.seq = (nextRun.seq ?? 0) + 1;
    if (auto) {
      // 一步 = 一次成功提交；「决定次数」已经在 improvise 预留时计过了。
      const budget = storyBudget(nextRun.budget);
      nextRun.budget = { ...budget, steps: budget.steps + 1 };
    } else {
      // 你自己说了一句，就是接管：偏好关掉，不然下一次刷新会把自演自动续上。
      nextRun.autoplay = false;
    }
    const checkpoint = {
      id: randomUUID(), runId: nextRun.runId ?? trip.id, packId: nextRun.packId, revision: nextRun.revision,
      resourceVersion: nextRun.resourceVersion ?? 'legacy-unknown', seq: nextRun.seq,
      nodeId: `t${outcome.free.turn}`, budget: storyBudget(nextRun.budget), progress: [], pendingChoice: null,
      events: [...((next.session ?? next.draft)?.events ?? [])], visited: ((next.session ?? next.draft)?.visited ?? []).map((entry) => ({ ...entry })),
      choices: [...((next.session ?? next.draft)?.choices ?? [])], timeline: [...((next.session ?? next.draft)?.timeline ?? [])].map((entry) => ({ ...entry })),
      free: outcome.free, at: this.#now(),
    };
    nextRun.checkpoints = [...(nextRun.checkpoints ?? []), checkpoint].slice(-32);
    const stamp = freeStoryStamp(trip.id, nextRun, outcome.free, Boolean(next.draft));
    if (outcome.free.ended) nextRun.endingNodeId = outcome.free.ended;
    const report = plainStoryReport(narrationText) || '这一回合已经推进。';
    const recordedCount = actions ? actions.length : 1;
    const reply = {
      ok: true, narration: narrationText, ended: outcome.free.ended, endRejected: outcome.endRejected ?? null,
      tripId: trip.id, stamp, turn: outcome.free.turn, recorded: recordedCount, report, alreadyCommitted: false,
      ...(outcome.unstructured ? { unstructured: true } : {}), maxTurns, summary: freeSummaryText(setting, outcome.free),
      free: { turn: outcome.free.turn, maxTurns, segment: outcome.free.segment + 1, turnsLeft: freeTurnsLeft(outcome.free, maxTurns),
        canContinue: freeCanContinue(outcome.free, maxTurns), ended: outcome.free.ended,
        facts: outcome.free.facts, flags: outcome.free.flags, counters: outcome.free.counters },
      state: outcome.free.ended ? 'ended' : 'active',
      hint: outcome.free.ended ? '把收尾讲给用户；然后可以用 intent: close（confirm: true）结束并保存回忆。'
        : freeTurnsLeft(outcome.free, maxTurns) === 0 ? '这段有点长了，要不要收进回忆？也可以到面板点「再来一段」。' : '继续等用户下一句。',
      ...(dmFallback ? { dmFallback: true, note: '外接接口不可用，已回退宿主主持。' } : {}),
    };
    this.#recordFreeReceipt(next, trip, nextRun, identity, intent, reply, auto ? 'fish' : 'owner');
    await this.#commitState(next);
    return { text: JSON.stringify(reply) };
    });
  }

  #recordFreeReceipt(next, trip, run, identity, action, reply, actor = 'owner') {
    const { stamp, turn, recorded, report, rewound, unstructured } = reply;
    const receipt = { ...identity, at: this.#now(), action, actor, runId: run.runId ?? trip.id,
      stepId: trip.stamp, revision: run.revision, stamp, turn, recorded, report, rewound, unstructured, reply: JSON.stringify(reply) };
    next.storyReceipts = normalizeStoryReceipts([...(next.storyReceipts ?? []), receipt], this.#now());
  }

  #freeRewindTarget(run, free, setting) {
    const target = [...(run.checkpoints ?? [])].reverse().find((entry) => entry?.free && entry.free.turn === free.turn - 1);
    return target ? { ...normalizeFreeState(target.free, setting, run.party), redo: Math.min((free.redo ?? 0) + 1, 100_000) } : null;
  }

  /**
   * 退回上一回合：只回滚自由模式的状态与日志，不退还已花的调用额度。
   * 复用检查点里的 `free` 快照，写入一个新的检查点（新的 seq），原分支不丢。
   */
  async #rewindFreeTurn(identity) {
    const status = this.#storyStatus();
    if (!status.ok) return status;
    const trip = status.trip;
    if (!trip || trip.mode !== 'free') return storyFailure('只有自由模式可以退回上一回合；选项式故事请用检查点分支。');
    const run = (this.#state.session ?? this.#state.draft)?.storyRun;
    if (!run?.free) return storyFailure('现在没有可退回的自由模式进度。');
    const row = this.#storyLibrary.catalog().find(({ pack }) => pack.id === run.packId && pack.revision === run.revision);
    if (!row || !isFreePack(row.pack)) return storyFailure('这篇故事的场景包已经不在了，没法退回。');
    const setting = row.pack.setting;
    const free = normalizeFreeState(run.free, setting, run.party);
    if (free.turn < 1) return storyFailure('还没有可以退回的回合。');
    const target = this.#freeRewindTarget(run, free, setting);
    if (!target) return storyFailure('找不到上一回合的检查点，没法退回。');
    const next = this.#normalizeState();
    const nextOuting = next.session ?? next.draft;
    if (!nextOuting?.storyRun) return storyFailure('故事已经不在进行中了。');
    const nextRun = nextOuting.storyRun;
    nextRun.free = target;
    nextRun.seq = (nextRun.seq ?? 0) + 1;
    nextRun.checkpoints = [...(nextRun.checkpoints ?? []), {
      id: randomUUID(), runId: nextRun.runId ?? trip.id, packId: nextRun.packId, revision: nextRun.revision,
      resourceVersion: nextRun.resourceVersion ?? 'legacy-unknown', seq: nextRun.seq, nodeId: `t${nextRun.free.turn}`,
      budget: storyBudget(nextRun.budget), progress: [], pendingChoice: null,
      events: [...(nextOuting.events ?? [])], visited: (nextOuting.visited ?? []).map((entry) => ({ ...entry })),
      choices: [...(nextOuting.choices ?? [])], timeline: [...(nextOuting.timeline ?? [])].map((entry) => ({ ...entry })),
      free: nextRun.free, at: this.#now(),
    }].slice(-32);
    const reply = { ok: true, rewound: true, tripId: trip.id, turn: target.turn,
      stamp: freeStoryStamp(trip.id, nextRun, target, Boolean(next.draft)), recorded: 0, report: '故事已退回到上一回合。',
      alreadyCommitted: false, note: '已退回上一回合；已经花掉的模型调用不退。' };
    if (identity) this.#recordFreeReceipt(next, trip, nextRun, identity, 'redo', reply);
    await this.#commitState(next);
    return { ...this.#storyStatus(), lastSay: reply };
  }

  #modelStoryTrip(trip, audience) {
    const outing = this.#state.session ?? this.#state.draft;
    const row = this.#storyLibrary.catalog().find(({ pack, enabled }) => enabled && pack.id === trip.packId && pack.revision === trip.revision);
    return { ...trip, references: storyReferences(row?.pack, outing, audience) };
  }

  async #proposeStoryDM(payload) {
    const prepared = await this.#serial(async () => {
      this.#ensureStarted();
      const status = this.#storyStatus(payload.token);
      if (!status.ok) return status;
      const trip = status.trip;
      if (!trip || payload.tripId !== trip.id || payload.stamp !== trip.stamp) return storyFailure('行程或事件已变更，请刷新。');
      const cognition = await this.#storyCognition();
      const reservation = this.#dm.reserve(trip, cognition, this.cfg?.funStoryDM === true, payload.requestId);
      if (!reservation.ok || reservation.replayed) return reservation;
      const next = this.#normalizeState();
      next.session.storyRun.dmBudget = reservation.budget;
      try { await this.#commitState(next); }
      catch { this.#dm.cancel(); return storyFailure('主持额度未能保存；没有发起模型请求。'); }
      return { ...reservation, trip: this.#modelStoryTrip(trip, 'dm'), cognition, epoch: this.#storyEpoch };
    });
    if (!prepared.ok) return prepared;
    if (prepared.replayed) return this.#serial(() => this.#storyStatus(payload.token));
    const recordUsage = (usage) => this.#serial(async () => {
      // After stop/restart the durable reservation remains explicitly unknown.
      if (!usage || !this.#started || this.#storyEpoch !== prepared.epoch) return;
      const next = this.#normalizeState();
      const outings = [next.session, next.draft, ...(next.trips ?? []), ...(next.keepsakeTrips ?? [])];
      let changed = false;
      for (const outing of outings) {
        if (outing?.id !== prepared.trip.id || !outing.storyRun) continue;
        outing.storyRun.dmBudget = addDmUsage(outing.storyRun.dmBudget, usage);
        changed = true;
      }
      if (changed) await this.#commitState(next);
    });
    const fallback = prepared.cognition?.storyDmDirect === true ? {
      cognition: this.#host?.cognition,
      canFallback: () => {
        if (!this.#started || this.#storyEpoch !== prepared.epoch || this.cfg?.funStoryDM !== true) return false;
        const current = this.#storyStatus(payload.token);
        return current.ok && current.trip?.id === prepared.trip.id
          && current.trip.stamp === prepared.attempt.stamp && current.trip.step === 'choose';
      },
    } : null;
    const outcome = await this.#dm.generate(prepared.cognition, prepared.trip, prepared.attempt, recordUsage, undefined, fallback);
    return this.#serial(() => {
      const status = this.#started ? this.#storyStatus(payload.token) : null;
      const result = this.#dm.finish(status?.trip, prepared.attempt, outcome, this.#started && this.cfg?.funStoryDM === true);
      return result.ok ? this.#storyStatus(payload.token) : result;
    });
  }

  async #storySettings() {
    const image = this.#storyImages.status();
    const dmEnabled = this.cfg?.funStoryDM === true;
    let dm = this.#storySecrets?.status ?? { saved: false, supported: process.platform === 'win32', available: false,
      apiUrlMask: '', apiKeyMask: '', model: '' };
    if (dmEnabled) {
      try { dm = (await this.#prepareStorySecrets()).status; }
      catch { /* Keep settings readable if local encrypted storage cannot initialize. */ }
    }
    const imagesEnabled = this.cfg?.funStoryImages === true;
    return { ok: true, dm, imageSource: image.source, imageWorkflow: image.workflow,
      imageMode: !imagesEnabled ? 'off' : image.sourceKind === 'comfyui' ? 'comfyui' : 'delegate',
      imageUrl: image.sourceKind === 'comfyui' ? image.source : '',
      nodeLimit: this.#storyNodeLimitValue(), dmEnabled, dmUrl: this.cfg?.funStoryDmUrl ?? '', dmModel: this.cfg?.funStoryDmModel ?? '',
      imagesEnabled, textOn: this.cfg?.funStoryTextOn === true, freeEnabled: this.cfg?.funStoryFree === true,
      freeTurns: clampInt(this.cfg?.funStoryFreeTurns, 5, 200, 200) };
  }

  /** 故事长度现读配置（0 = 不限）；配置坏值回到默认，不抛错。 */
  #storyNodeLimitValue() {
    const raw = this.cfg?.funStoryNodeLimit;
    if (raw === undefined || raw === null || raw === '') return DEFAULT_STORY_NODE_LIMIT;
    return clampInt(raw, 0, MAX_STORY_NODE_LIMIT, DEFAULT_STORY_NODE_LIMIT);
  }

  /**
   * 0.7.3 一次性迁移：把旧文件里的故事长度与图片来源搬进配置。
   *
   * 宿主的 `ctx.cfg` 已经是「默认值 + 盘上值」合并后的对象，所以不能靠
   * `'key' in raw` 判断配置里有没有这项——那永远成立。这里改成：旧文件有值、
   * 且配置里的值仍是默认值（或没有）才搬；搬成功一次就把旧文件清掉/重写，
   * 所以第二次启动不会再写。必须在 `#ensureConfigSection()` 之前跑。
   * 每一步独立 try/catch，失败只记日志，不阻止启动。
   */
  async #migrateLegacyStorySettings() {
    if (!this.#persist) return;
    const raw = this.#rawCfg ?? {};
    const patch = {};
    const unsetOr = (key, fallback) => !(key in raw) || raw[key] === fallback;
    let clearNodeLimit = false;
    try {
      const saved = this.#storyNodeLimit;
      clearNodeLimit = saved.found;
      if (saved.found && unsetOr('funStoryNodeLimit', DEFAULT_STORY_NODE_LIMIT)) {
        patch.funStoryNodeLimit = saved.value;
      }
    } catch (err) {
      this.#host?.log?.warn?.('从0开始的肥鱼大冒险：故事长度迁移失败', { err: msg(err) });
    }
    let legacyImageSource = '';
    try {
      legacyImageSource = this.#storyImages.legacySource();
    } catch (err) {
      this.#host?.log?.warn?.('从0开始的肥鱼大冒险：图片来源迁移读取失败', { err: msg(err) });
    }
    if (legacyImageSource && unsetOr('funStoryImageSource', DEFAULTS.funStoryImageSource)) {
      patch.funStoryImageSource = legacyImageSource;
    }
    let persisted = true;
    if (Object.keys(patch).length) {
      try {
        this.#persist(patch);
        Object.assign(raw, patch);
        this.#host?.log?.info?.('从0开始的肥鱼大冒险：旧设置已搬进配置', { keys: Object.keys(patch) });
      } catch (err) {
        persisted = false;
        this.#host?.log?.warn?.('从0开始的肥鱼大冒险：旧设置迁移没写进去', { err: msg(err) });
      }
    }
    if (!persisted) return;
    // 配置写成功了才清旧文件；写失败就原样留着，下次启动再试。
    if (clearNodeLimit) await this.#storyNodeLimit.clear();
    if (legacyImageSource) {
      await this.#storyImages.configure({}).catch(() => null);
    }
  }

  /** Read legacy DPAPI data only after the user has selected external DM. */
  async #migrateLegacyStoryDm(secrets) {
    const raw = this.#rawCfg ?? (this.#rawCfg = {});
    let legacy = { apiUrl: '', model: '' };
    try { legacy = await secrets.legacyEndpoint(); }
    catch (err) { this.#host?.log?.warn?.('从0开始的肥鱼大冒险：主持设置迁移读取失败', { err: msg(err) }); }
    const migrated = Boolean(legacy.apiUrl || legacy.model);
    if (!migrated) return;
    const patch = {};
    const unsetOr = (key, fallback) => raw[key] === undefined || raw[key] === null || raw[key] === fallback;
    if (legacy.apiUrl && unsetOr('funStoryDmUrl', DEFAULTS.funStoryDmUrl)) patch.funStoryDmUrl = legacy.apiUrl;
    if (legacy.model && unsetOr('funStoryDmModel', DEFAULTS.funStoryDmModel)) patch.funStoryDmModel = legacy.model;
    if (!this.#writeConfigPatch(patch)) return;
    const result = await secrets.rewriteKeyOnly().catch(() => ({ ok: false }));
    if (!result?.ok) this.#host?.log?.warn?.('从0开始的肥鱼大冒险：主持密文清理失败，下次启用外接主持时再试');
  }

  /**
   * 出游 → 设置 → 高级：选择主持与图片来源；密钥/工作流仍保存在各自的本机安全存储。
   */
  async #saveStorySettings(payload = {}) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { ok: false, error: '设置格式无效。' };
    const configPatch = {};
    if (Object.hasOwn(payload, 'dmEnabled')) {
      if (typeof payload.dmEnabled !== 'boolean') return { ...(await this.#storySettings()), ok: false, error: '主持方式只接受宿主默认或外接接口。' };
      configPatch.funStoryDM = payload.dmEnabled;
    }
    const dmEnabled = Object.hasOwn(configPatch, 'funStoryDM') ? configPatch.funStoryDM : this.cfg?.funStoryDM === true;
    if (Object.hasOwn(payload, 'apiUrl') || Object.hasOwn(payload, 'model')) {
      const checked = validateStoryDmSettings({
        apiUrl: Object.hasOwn(payload, 'apiUrl') ? payload.apiUrl : this.cfg?.funStoryDmUrl ?? '',
        model: Object.hasOwn(payload, 'model') ? payload.model : this.cfg?.funStoryDmModel ?? '',
      });
      if (!checked.ok) return { ...(await this.#storySettings()), ...checked };
      configPatch.funStoryDmUrl = checked.apiUrl;
      configPatch.funStoryDmModel = checked.model;
    }
    if (Object.hasOwn(payload, 'imageMode')) {
      const mode = payload.imageMode;
      if (!['off', 'delegate', 'comfyui'].includes(mode)) return { ...(await this.#storySettings()), ok: false, error: '剧情图片来源无效。' };
      const current = this.#storyImages.status();
      configPatch.funStoryImages = mode !== 'off';
      if (mode === 'delegate' && current.sourceKind === 'comfyui') configPatch.funStoryImageSource = '';
      if (mode === 'comfyui') {
        const source = Object.hasOwn(payload, 'imageSource') ? payload.imageSource
          : current.sourceKind === 'comfyui' ? current.source : 'http://127.0.0.1:8188';
        const checked = validateStoryImageSource(source);
        if (!checked.ok || checked.kind !== 'comfyui') return { ...(await this.#storySettings()), ok: false,
          error: checked.error ?? '直连模式只接受本机 ComfyUI loopback 根地址。' };
        configPatch.funStoryImageSource = checked.source;
      }
    }
    const hasKey = Object.hasOwn(payload, 'apiKey');
    const hasWorkflow = Object.hasOwn(payload, 'workflow');
    if (hasKey && !dmEnabled) return { ...(await this.#storySettings()), ok: false, error: '请先选择「外接接口」，再保存主持密钥。' };
    if (hasWorkflow) {
      const checked = validateStoryWorkflow(payload.workflow);
      if (!checked.ok) return { ...(await this.#storySettings()), ...checked };
    }
    if (!this.#writeConfigPatch(configPatch)) return { ...(await this.#storySettings()), ok: false, error: '设置没保存成功；请重试。' };
    if (configPatch.funStoryDM === false) this.#dm.cancel();
    if (hasKey) {
      const store = await this.#prepareStorySecrets();
      const secrets = await store.save({ apiKey: payload.apiKey });
      if (!secrets.ok) return { ...(await this.#storySettings()), ...secrets };
    }
    if (hasWorkflow) {
      const image = await this.#storyImages.configure({ workflow: payload.workflow });
      if (!image.ok) return { ...(await this.#storySettings()), ok: false,
        ...(hasKey ? { partial: 'dm' } : {}),
        error: '自定义工作流保存失败；主持密钥的当前状态已返回，请核对后重试。' };
    }
    return this.#storySettings();
  }

  async #testStoryDm() {
    if (this.cfg?.funStoryDM !== true) return { ok: false, error: '当前选择的是宿主默认；请先选择外接接口。' };
    const secrets = await this.#prepareStorySecrets();
    return secrets.testConnection();
  }

  /** 顶栏「自动配图」开关：只改配置并落盘，不发任何图片请求。 */
  async #saveStoryAutoImages(payload = {}) {
    const auto = payload?.auto;
    if (typeof auto !== 'boolean') {
      return { ok: false, autoImages: this.cfg?.funStoryAutoImages === true, error: '自动配图开关只接受开或关。' };
    }
    if (!this.#rawCfg) this.#rawCfg = {};
    const previous = this.#rawCfg.funStoryAutoImages;
    this.#rawCfg.funStoryAutoImages = auto;
    if (this.#persist) {
      try {
        this.#persist({ funStoryAutoImages: auto });
      } catch {
        // 落盘失败就回滚内存值，面板看到的状态和盘上一致。
        if (previous === undefined) delete this.#rawCfg.funStoryAutoImages;
        else this.#rawCfg.funStoryAutoImages = previous;
        return { ok: false, autoImages: this.cfg?.funStoryAutoImages === true, error: '自动配图设置没保存成功；请重试。' };
      }
    }
    return { ok: true, autoImages: auto };
  }

  /** 当前这一屏的画面参数：面板按钮与「自动准备」共用同一份，避免两处各算一套。 */
  #imageSceneParams(outing) {
    const venue = this.#allPlaces().find((item) => item.id === outing?.placeId);
    // 自由模式没有「待选事件」：取最后一条真实发生的叙述，别拿选项式的事件去凑。
    const row = outing?.storyRun
      ? this.#storyLibrary.catalog().find(({ pack }) => pack.id === outing.storyRun.packId && pack.revision === outing.storyRun.revision)
      : null;
    const free = row && isFreePack(row.pack) ? normalizeFreeState(outing.storyRun.free, row.pack.setting, outing.storyRun.party) : null;
    const narration = free?.log?.at(-1)?.narration ?? '';
    const freePlace = free
      ? [row.pack.setting.locations?.[0]?.name, row.pack.setting.locations?.[0]?.desc].filter(Boolean).join('：')
      : '';
    const prompt = outing
      ? [`仅描绘已发生的场景：${outing.placeName}`, narration, freePlace,
        outing.pendingChoice?.area || outing.visited?.at(-1)?.area || '',
        narration ? '' : outing.pendingChoice?.event || outing.events?.at(-1) || venue?.desc || ''].filter(Boolean).join('。')
      : '';
    return { scene: hasScene(venue) ? venue.scene : (freePlace || ''), outfits: outing?.outfit || '', prompt };
  }

  /**
   * 不用点按钮：每走到新的一处就替她把这一屏的参数准备好，递进提示词。
   * 只对委派型来源生效——直连 ComfyUI 要花真实算力，仍然只由面板按钮触发。
   */
  #maybeAutoImageRequest(trip, outing) {
    if (this.cfg?.funStoryAutoImages !== true || this.cfg?.funStoryImages !== true) return;
    if (!outing || !trip || trip.state !== 'active' || trip.step === 'blocked') return;
    if (validateStoryImageSource(this.#storyImages.status().source).kind === 'comfyui') return;
    const cadence = this.cfg?.funStoryAutoImageCadence === 'step' ? 'step' : 'segment';
    let key = `${trip.id}:${trip.stamp}`;
    if (cadence === 'step') {
      if (this.#autoImageStamp === key) return;
    } else {
      if (trip.mode === 'free') {
        if (trip.endingNodeId) key = `${trip.id}:ending:${trip.endingNodeId}`;
        else if (trip.free.turnsLeft === 0 || trip.paused) key = `${trip.id}:segment:${trip.free.segment}:end`;
        else if (this.#autoImageSegment?.tripId !== trip.id) key = `${trip.id}:opening`;
        else return;
      } else {
        const run = outing.storyRun;
        const progress = outing.storyProgress.find(({ packId, revision }) => packId === run.packId && revision === run.revision);
        const nodeId = progress?.nodeId ?? this.#storyLibrary.catalog().find(({ pack }) => pack.id === run.packId && pack.revision === run.revision)?.pack.start;
        key = storyStamp([trip.id, trip.placeId, nodeId, outing.pendingChoice?.area ?? trip.area, trip.endingNodeId]);
      }
      if (this.#autoImageSegment?.key === key) return;
    }
    const params = this.#imageSceneParams(outing);
    if (!params.prompt) return;
    if (cadence === 'step') this.#autoImageStamp = key;
    else this.#autoImageSegment = { tripId: trip.id, key };
    this.#imageDelegation = { at: this.#now(), ...params, by: 'auto' };
    this.#pushImageDelegation(trip, this.#imageDelegation);
  }

  async #pushPanelEvent(event) {
    try {
      if (typeof this.#host?.pushEvent !== 'function') throw new Error('宿主未提供 pushEvent');
      const result = await this.#host.pushEvent(event, { deliver: true, trigger: 'flush' });
      if (result === false || result?.ok === false) throw new Error('宿主未接受事件');
      return true;
    } catch (error) {
      this.#host?.log?.warn?.('从0开始的肥鱼大冒险：未能唤醒主会话，已保存的状态不受影响', { type: event.type, err: msg(error) });
      return false;
    }
  }

  #pushImageDelegation(trip, { by, scene, outfits, prompt }) {
    const event = {
      type: 'fun_story_image', source: this.id, senderKey: 'fun-story-image', origin: 'internal',
      ts: new Date(this.#now()).toISOString(),
      text: `${by === 'auto' ? '这是刚推进到的故事画面' : '主人在故事手账点了配图'}，请调用 imggen_draw 配一张图。参数：${JSON.stringify({ scene, outfits, prompt })}。画完后别反复重画同一幕。`,
      meta: { tripId: trip?.id ?? null, stamp: trip?.stamp ?? null, by, scene, outfits },
    };
    void this.#queue.then(() => this.#pushPanelEvent(event)).catch((error) => {
      this.#host?.log?.warn?.('从0开始的肥鱼大冒险：故事配图唤醒失败', { err: msg(error) });
    });
  }

  /**
   * 普通出游的每一处也顺手给一份配图参数：她不用等面板点按钮。
   * 和故事那边一样，只对委派型来源生效；画不画仍由她定。
   */
  #autoImageHint(session) {
    if (this.cfg?.funStoryAutoImages !== true || this.cfg?.funStoryImages !== true) return '';
    if (validateStoryImageSource(this.#storyImages.status().source).kind === 'comfyui') return '';
    const params = this.#imageSceneParams(session);
    if (!params.prompt) return '';
    const scene = params.scene ? `scene 填「${params.scene}」` : 'scene 不用填';
    const outfits = params.outfits ? `outfits 填「${params.outfits}」` : 'outfits 按当时的样子';
    return `想给这一处配张图就自己画：imggen_draw ${scene}，${outfits}，prompt 用「${params.prompt}」。不想画就不用管。`;
  }

  async #requestStoryImage() {
    const prepared = await this.#serial(async () => {
      this.#ensureStarted();
      const outing = this.#state.session ?? this.#state.draft ?? this.#savedTrips()[0];
      const home = !outing ? (await this.#locationLibrary.snapshot()).places.find((item) => item.isHome) : null;
      const params = this.#imageSceneParams(outing);
      const prompt = outing ? params.prompt : home ? `${home.name}。${home.desc || ''}` : '鱼的家，安静的日常场景。';
      return { epoch: this.#storyEpoch, enabled: this.cfg?.funStoryImages === true, trip: this.#storyStatus(undefined, { autoImage: false }).trip, ...params, prompt };
    });
    // Network and polling never hold the story-action queue.
    const image = await this.#storyImages.generate(prepared);
    if (!this.#started || prepared.epoch !== this.#storyEpoch || (prepared.enabled && this.cfg?.funStoryImages !== true)) {
      this.#storyImages.cancel();
      return { ok: false, error: '图片请求已取消或设置已变更；文字故事仍可继续。' };
    }
    // 委派型来源：画不画由她定，但参数得送到她眼前，否则这一下点了等于没点。
    if (image?.status === 'delegated') {
      this.#imageDelegation = { at: this.#now(), scene: image.scene ?? '', outfits: image.outfits ?? '', prompt: image.prompt ?? '', by: 'owner' };
      this.#pushImageDelegation(prepared.trip, this.#imageDelegation);
    }
    return { ok: true, image };
  }

  #storyBatchStop(status, token, stamp) {
    const trip = status.trip;
    if (!status.ok || !trip) return { code: 'unavailable', reason: status.error || '当前没有进行中的故事。' };
    if (trip.stamp !== stamp) return { code: 'changed', reason: '进度已由其他操作改变，请读取最新进度。' };
    if (trip.state !== 'active' || trip.blocked) return { code: 'blocked', reason: trip.blocked || '未完行程需要用户明确续走。' };
    if (trip.step === 'close') return { code: 'confirm', reason: '需要用户明确确认 close；批量不会自动结束。' };
    if (trip.actor === 'owner' || (trip.pending?.actor === 'joint' && trip.actor !== 'fish')) {
      return { code: 'owner', reason: '当前是用户回合或共同决定等待用户；批量不会代选。' };
    }
    if (this.#textProposal?.tripId === trip.id && this.#textProposal.stamp === trip.stamp) {
      return { code: 'confirm', reason: '当前有待确认提议，请先由用户明确提交。' };
    }
    if (!status.autoplay) return { code: 'authorization', reason: 'autoplay 未开启；请由用户在面板明确授权。' };
    const stop = budgetStop(trip.budget, this.#autoLimits(), trip);
    if (stop) return { code: stop, reason: status.autonomy.reason || '这一段的自主额度已用完。' };
    if (!token || !status.autonomy.enabled) return { code: 'authorization', reason: '自主租约已暂停、失效或不属于当前窗口，请重新明确授权。' };
    if (trip.mode === 'free' && trip.free.turnsLeft === 0) return { code: 'segment', reason: '自由模式本段回合已用完；需要用户明确续段或结束。' };
    if (!['move', 'choose', 'say'].includes(trip.step)) return { code: 'blocked', reason: '当前步骤需要用户处理。' };
    return null;
  }

  async #storyAutoBatch(payload, textChannel = true) {
    const requested = payload.batch === undefined ? 1 : payload.batch;
    if (!Number.isSafeInteger(requested) || requested < 1 || requested > STORY_AUTO_BATCH_MAX) return storyFailure('batch 必须是 1–10 的整数。');
    if (['say', 'actions', 'proposalId', 'optionId', 'confirm', 'ticket'].some((key) => Object.hasOwn(payload, key))) {
      return storyFailure('批量 auto 不接受台词、选项、外部票据或 confirm；每一步由已有授权生成并核验。');
    }
    const deadline = Date.now() + STORY_AUTO_BATCH_MS;
    const summaries = [];
    let stamp = payload.stamp;
    let stopped;
    let status;
    try {
      while (summaries.length < requested) {
        status = await this.#serial(() => {
          this.#ensureStarted();
          if (textChannel && this.cfg?.funStoryTextOn !== true) return storyFailure('文字通道游玩没有开启。');
          return this.#storyStatus(payload.token);
        });
        if (!status.ok) { stopped = { code: 'unavailable', reason: status.error }; break; }
        if (status.trip?.id !== payload.tripId) { stopped = { code: 'changed', reason: '行程已变化，请读取最新 tripId/stamp。' }; break; }
        stopped = this.#storyBatchStop(status, payload.token, stamp);
        if (stopped) break;
        if (Date.now() >= deadline) { stopped = { code: 'timeout', reason: '已到达本次批量自演 90 秒时限。' }; break; }
        const trip = status.trip;
        const identity = { tripId: trip.id, stamp: trip.stamp, token: payload.token };
        const autoGuard = () => {
          if (!this.#started) return false;
          const current = this.#storyStatus(payload.token);
          return current.ok && current.trip?.id === trip.id && current.trip.stamp === trip.stamp
            && current.autoplay && current.autonomy.enabled && current.trip.actor !== 'owner'
            && storyBudget(current.trip.budget).steps < this.#autoLimits().steps;
        };
        let result;
        if (trip.mode === 'free') {
          const line = await this.#invokeStory('improvise', identity, { deadline });
          if (!line.ok) { stopped = { code: 'failed', reason: line.error }; break; }
          if (Date.now() >= deadline || !autoGuard()) {
            stopped = { code: Date.now() >= deadline ? 'timeout' : 'authorization', reason: '生成台词后已超时或授权已变化，未提交台词。' }; break;
          }
          result = await this.#invokeStory('say', { ...identity, auto: true, ticket: line.ticket }, { deadline, autoGuard });
        } else {
          let ticket;
          if (trip.step === 'choose') {
            const decision = await this.#invokeStory('decide', identity, { deadline });
            if (!decision.ok) { stopped = { code: 'failed', reason: decision.error }; break; }
            ticket = decision.ticket;
          }
          if (Date.now() >= deadline || !autoGuard()) {
            stopped = { code: Date.now() >= deadline ? 'timeout' : 'authorization', reason: '提交前已超时或自主授权已变化。' }; break;
          }
          result = await this.#invokeStory('auto', { ...identity, ...(ticket ? { ticket } : {}) });
        }
        if (!result.ok) { stopped = { code: 'failed', reason: result.error }; break; }
        const receipt = result.receipt ?? (result.lastSay ? { action: 'say', actor: 'fish', runId: trip.id,
          stepId: trip.stamp, stamp: result.lastSay.stamp, turn: result.lastSay.turn, recorded: result.lastSay.recorded } : null);
        const raw = result.lastSay?.report ?? (trip.step === 'choose'
          ? result.trip?.choices?.at(-1)?.result : result.trip?.events?.at(-1));
        summaries.push({ step: summaries.length + 1, action: trip.step,
          report: plainStoryReport(raw || `${trip.nextArea || trip.area}已推进。`).split(/[。！？\n]/u)[0].slice(0, 100),
          stamp: result.trip?.stamp ?? receipt?.stamp, ...(trip.pending ? { choiceId: trip.pending.id } : {}),
          ...(receipt?.optionId ? { optionId: receipt.optionId } : {}), receipt: receipt ?? null });
        stamp = result.trip?.stamp;
        this.#bumpCache();
      }
      status = await this.#serial(() => this.#storyStatus(payload.token));
      stopped ??= this.#storyBatchStop(status, payload.token, stamp) ?? { code: 'requested', reason: '已完成本次请求步数，继续需再次提交。' };
    } catch (error) {
      stopped = { code: 'failed', reason: msg(error) };
      status = this.#started ? this.#storyStatus(payload.token) : storyFailure('World 已停止。');
    }
    if (['failed', 'timeout', 'authorization'].includes(stopped.code)) {
      this.#autonomy.pause(payload.tripId, payload.token);
      if (this.#started) status = this.#storyStatus(payload.token);
    }
    const batch = { requested, completed: summaries.length, remaining: requested - summaries.length,
      stop: stopped.code, reason: stopped.reason, summaries };
    return { ...status, ok: !['failed', 'timeout', 'changed', 'unavailable', 'authorization'].includes(stopped.code), batch,
      ...(['failed', 'timeout', 'changed', 'unavailable', 'authorization'].includes(stopped.code) ? { error: stopped.reason } : {}) };
  }

  async #invokeStory(method, payload, options = {}) {
    if (method === 'auto' && payload.batch !== undefined) return this.#storyAutoBatch(payload, false);
    const author = { authorList: 'list', authorTemplate: 'template', authorValidate: 'validate', authorPreview: 'preview', authorPlaytest: 'playtest', authorExport: 'export', authorImport: 'import', authorRebind: 'rebind', authorEnable: 'enable', authorDisable: 'disable', authorRemove: 'remove' }[method];
    if (author) {
      const act = () => this.#storyLibrary.act({ ...payload, action: author });
      return ['import', 'rebind', 'enable', 'disable', 'remove'].includes(author) ? this.#serial(act) : act();
    }
    if (method === 'storySettings') return this.#storySettings();
    if (method === 'saveStorySettings') return this.#serial(() => this.#saveStorySettings(payload));
    if (method === 'saveStoryAutoImages') return this.#saveStoryAutoImages(payload);
    if (method === 'testStoryDm') return this.#testStoryDm();
    if (method === 'clearStoryKey') {
      if (this.cfg?.funStoryDM !== true) return { ...(await this.#storySettings()), ok: false, error: '当前选择的是宿主默认；没有加载主持密钥。' };
      this.#dm.cancel();
      const secrets = await this.#prepareStorySecrets();
      const result = await secrets.clear();
      return { ...(await this.#storySettings()), ...result };
    }
    if (method === 'storyImage') return this.#requestStoryImage();
    if (method === 'storyImageRead') {
      const result = await this.#storyImages.read(payload.id);
      return result.ok ? { ok: true, image: { dataUrl: result.dataUrl } } : result;
    }
    if (method === 'dmPropose') return this.#proposeStoryDM(payload);
    if (method === 'dmCancel') return this.#serial(() => { this.#dm.cancel(); return this.#storyStatus(payload.token); });
    // 只读：不排进 #serial。一次主持调用最长 120 秒，若 status 也跟着排队，
    // 面板打开时会以「宿主请求超时」收场——它读的只是已经提交的那份状态。
    if (method === 'status' || method === 'dmStatus') return this.#storyStatus(payload.token);
    // 暂停只清租约、不写盘：同样不该等一次主持调用跑完，否则「停」要等两分钟。
    if (method === 'pause') {
      const status = this.#storyStatus(payload.token, { autoImage: false });
      const paused = status.trip?.id === payload.tripId && status.autonomy?.enabled === true;
      if (typeof payload.token === 'string' && typeof payload.tripId === 'string') this.#autonomy.pause(payload.tripId, payload.token);
      if (paused && status.trip.mode === 'free') this.#maybeAutoImageRequest({ ...status.trip, paused: true }, this.#state.session);
      return this.#storyStatus(payload.token);
    }
    if (method === 'saveParty' || method === 'ackFreeDefault') return this.#serial(async () => {
      const next = this.#normalizeState();
      if (method === 'saveParty') {
        if (!Array.isArray(payload.party) || payload.party.length > 20) return storyFailure('小队名单最多 20 人。');
        next.party = normalizeStoryParty(payload.party);
      } else {
        if (next.notices?.freeDefaultOn === true) return { ok: true };
        next.notices = { ...next.notices, freeDefaultOn: true };
      }
      await this.#commitState(next);
      return method === 'saveParty' ? this.#storyStatus() : { ok: true };
    });
    if (method === 'improvise') {
      // 与 decide 同一套分工：先在锁内预留额度，模型调用在锁外，回来再锁内签票。
      const prepared = await this.#serial(async () => {
        this.#ensureStarted();
        const status = this.#storyStatus(payload.token);
        if (!status.ok) return status;
        const trip = status.trip;
        if (!trip || trip.mode !== 'free') return storyFailure('只有自由模式可以让她自己说这一句。');
        if (payload.tripId !== trip.id || payload.stamp !== trip.stamp) return storyFailure('行程或事件已变更，请刷新后再操作。');
        const row = this.#storyLibrary.catalog().find(({ pack }) => pack.id === trip.packId && pack.revision === trip.revision);
        if (!row || !isFreePack(row.pack)) return storyFailure('这篇故事不是自由模式（场景包）。');
        const cognition = this.#host?.cognition;
        if (typeof cognition?.request !== 'function') return storyFailure('自主游玩暂不可用：当前角色没有开放宿主认知接口。');
        const next = this.#normalizeState();
        const outing = next.session ?? next.draft;
        const run = outing?.storyRun;
        if (!run || run.packId !== trip.packId) return storyFailure('故事已经不在进行中了。');
        const free = normalizeFreeState(run.free, row.pack.setting, run.party);
        const reserved = this.#autonomy.reserveLine(trip, payload.token, this.#now(), this.#autoLimits());
        if (!reserved.ok) return reserved;
        run.budget = reserved.budget;
        try { await this.#commitState(next); }
        catch (error) {
          this.#autonomy.finishLine(trip, payload.token, this.#now(), storyFailure('预算未保存。'), reserved.attemptId);
          throw error;
        }
        return { ok: true, reserved, cognition, setting: row.pack.setting, free, party: run.party, trip };
      });
      if (!prepared.ok) return prepared;
      const line = await requestFreeLine(prepared.cognition, freeLinePayload(prepared.setting, prepared.free, { turn: prepared.free.turn, party: prepared.party }), '',
        options.deadline ? Math.max(1, Math.min(120_000, options.deadline - Date.now())) : undefined);
      return this.#serial(() => {
        const status = this.#started ? this.#storyStatus(payload.token) : null;
        const current = status?.ok && status.trip?.stamp === prepared.trip.stamp ? status.trip : null;
        const finished = this.#autonomy.finishLine(current, payload.token, this.#now(), line, prepared.reserved.attemptId);
        if (!finished.ok) return storyFailure(finished.error);
        return { ...(status ?? {}), ok: true, say: finished.say, reason: finished.reason ?? '', ticket: finished.ticket };
      });
    }
    if (method === 'say') {
      const status = await this.#serial(() => {
        this.#ensureStarted();
        const current = this.#storyStatus(payload?.auto === true ? payload?.token : undefined);
        if (!current.ok) return current;
        if (!current.trip || current.trip.mode !== 'free') return storyFailure('只有自由模式用 say；选项式故事请在面板上点选项。');
        if (payload?.tripId !== current.trip.id) return storyFailure('行程已变更，请刷新后再试。');
        return { trip: current.trip, epoch: this.#storyEpoch };
      });
      if (status?.ok === false) return status;
      const result = await this.#storyTextFree(payload, status.trip, options);
      if (payload?.auto === true) this.#autonomy.completeLine(payload.tripId, payload.token, this.#now());
      if (result.failed) {
        try { return storyFailure(JSON.parse(result.text).error || result.text); } catch { return storyFailure(result.text); }
      }
      const completed = await this.#serial(() => this.#storyEpoch === status.epoch
        ? this.#storyStatus(payload?.auto === true ? payload?.token : undefined)
        : storyFailure('故事状态已经变化，请重新读取当前进度。'));
      return completed.ok ? { ...completed, lastSay: JSON.parse(result.text) } : completed;
    }
    if (method === 'rewind') return this.#serial(() => this.#rewindFreeTurn());
    if (method === 'deleteMemory') return this.#deleteMemory(payload);
    if (method === 'restoreMemory') return this.#restoreMemory(payload);
    if (method === 'purgeMemory') return this.#purgeMemory(payload);
    if (method === 'emptyTrash') return this.#emptyTrash();
    if (!STORY_ACTIONS.includes(method)) return storyFailure('不支持的故事操作。');
    if (method === 'fork') return this.#serial(async () => { this.#ensureStarted(); return this.#forkStory(payload); });
    if (method !== 'decide') {
      return this.#serial(async () => {
        this.#ensureStarted();
        const before = this.#state;
        try {
          return await this.#runStoryAction(method, payload);
        } catch (error) {
          this.#state = before;
          this.#autonomy.clear();
          throw error;
        }
      });
    }
    const prepared = await this.#serial(async () => {
      this.#ensureStarted();
      const cognition = this.#host?.cognition;
      const status = this.#storyStatus(payload.token);
      if (!status.ok) return status;
      const trip = status.trip;
      if (!trip || payload.tripId !== trip.id || payload.stamp !== trip.stamp || !cognition) return storyFailure('当前行程或角色接口已变更。');
      const reserved = this.#autonomy.reserve(trip, payload.token, this.#now(), this.#autoLimits());
      if (!reserved.ok) return reserved;
      const next = this.#normalizeState();
      next.session.storyRun.budget = reserved.budget;
      try { await this.#commitState(next); }
      catch (error) {
        this.#autonomy.finish(trip, payload.token, this.#now(), storyFailure('预算未保存。'), reserved.attemptId);
        throw error;
      }
      return { ...reserved, cognition, trip: this.#modelStoryTrip(trip, 'fish') };
    });
    if (!prepared.ok) return storyFailure(prepared.error);
    const decision = await requestStoryDecision(prepared.cognition, prepared.trip,
      options.deadline ? Math.max(1, Math.min(120_000, options.deadline - Date.now())) : undefined);
    return this.#serial(() => {
      const trip = this.#started ? this.#storyStatus(payload.token).trip : null;
      const current = trip?.stamp === prepared.trip.stamp ? trip : null;
      const outcome = this.#autonomy.finish(current, payload.token, this.#now(), decision, prepared.attemptId);
      return outcome.ok ? { ...this.#storyStatus(payload.token), ticket: outcome.ticket, reason: outcome.reason } : outcome;
    });
  }

  async #invokeLocations(method, payload) {
    return this.#serial(async () => {
      this.#ensureStarted();
      const library = this.#locationLibrary;
      const snapshot = async () => ({ ok: true, ...this.#decoratePlaces(await library.snapshot()) });
      if (method === 'list') return snapshot();
      if (method === 'get') {
        const place = await library.get(payload.id);
        return { ok: true, place: place ? this.#decoratePlaces({ places: [place] }).places[0] : null };
      }
      if (method === 'cover') return { ok: true, image: await library.readCover(payload.id) };
      if (method === 'previewImport') return { ok: true, ...await library.previewImport(payload.bundle, {
        sourceId: payload.sourceId, defaultStyle: payload.defaultStyle, mappings: payload.mappings, useImportedHome: payload.useImportedHome,
      }) };
      if (method === 'commitImport') return { ok: true, ...await library.commitImport(payload, { requireReview: true }) };
      if (payload.revision !== (await library.snapshot()).revision) return { ok: false, code: 'STALE_LOCATION', error: '地点册已变更，请刷新后再提交。' };
      switch (method) {
        case 'create': {
          const place = await library.create(payload.input);
          return { ...await snapshot(), place };
        }
        case 'update': {
          // C 版：地点册是唯一编辑器。场所字段写 venues.json，画风/关联写 extras。
          const patch = payload.patch ?? {};
          const venue = patch.venue && typeof patch.venue === 'object' ? patch.venue : null;
          if (venue && Object.keys(venue).length) await library.updateVenue(payload.id, venue);
          const supplement = {};
          for (const key of ['style', 'relations', 'coverFocus']) if (key in patch) supplement[key] = patch[key];
          if (Object.keys(supplement).length) await library.update(payload.id, supplement);
          break;
        }
        case 'remove': {
          const row = await library.get(payload.id);
          if (!row) return { ok: false, error: '这处地点已找不到，刷新后再试。' };
          if (row.playable) {
            // 可玩场所的「删除」= 删场所本身（地点册里才能做），预设只能恢复。
            if (isPresetId(VENUES, row.id)) return { ok: false, error: '预设地点删不掉；想还原就用「恢复预设」。' };
            const removed = await this.#removeVenue(row.id);
            if (!removed.ok) return { ok: false, error: removed.error };
            await library.forget(row.id);
          } else {
            await library.remove(payload.id);
          }
          break;
        }
        case 'setHome': await library.setHome(payload.id); break;
        case 'setDefaultStyle': await library.setDefaultStyle(payload.style); break;
        case 'setCover': await library.setCover(payload.id, { dataUrl: payload.dataUrl, coverFocus: payload.coverFocus }); break;
        case 'clearCover': await library.clearCover(payload.id); break;
        case 'reset': {
          const result = await this.#resetVenue(payload.id);
          if (!result.ok) return { ok: false, error: result.error };
          break;
        }
        case 'resetAll': await this.#resetAllVenues(); break;
        case 'restoreImport': await library.restoreImport(payload.recoveryId); break;
        default: return storyFailure('不支持的地点操作。');
      }
      if (['commitImport', 'setHome', 'update', 'remove', 'setDefaultStyle', 'setCover', 'clearCover', 'restoreImport'].includes(method)) this.#bumpCache();
      return snapshot();
    });
  }

  /** 地点册的展示字段：中文分类、故事绑定状态和是否自填，供图鉴筛选使用。 */
  #decoratePlaces(snapshot) {
    const builtin = new Set();
    const custom = new Set();
    for (const { pack, builtin: isBuiltin } of this.#storyLibrary.catalog()) {
      if (!pack?.placeId) continue;
      (isBuiltin ? builtin : custom).add(pack.placeId);
    }
    const places = snapshot.places.map((place) => ({
      ...place,
      kindLabel: KIND_LABEL[place.kind] ?? '',
      storyBound: builtin.has(place.id) || custom.has(place.id),
      builtinStoryBound: builtin.has(place.id),
      customStoryBound: custom.has(place.id),
      userPlace: place.playable ? !isPresetId(VENUES, place.id) : true,
      preset: isPresetId(VENUES, place.id),
      overridden: Boolean(this.#overrides?.[place.id] && Object.keys(this.#overrides[place.id]).length),
    }));
    return { ...snapshot, places };
  }

  async #storyLocations(result) {
    if (!result.ok || !Array.isArray(result.catalog)) return result;
    let places;
    try { ({ places } = await this.#locationLibrary.snapshot()); }
    catch { return { ...result, locationWarning: '地点册暂不可读，仍可使用文字场景。' }; }
    const index = new Map(places.map((place) => [place.id, place]));
    const artwork = (place) => place && ({ id: place.id, cover: place.cover, coverFocus: place.coverFocus });
    const enrich = (card) => {
      const place = index.get(card.placeId);
      return { ...card, style: place?.effectiveStyle || card.style, locationArt: artwork(place) };
    };
    const home = places.find((place) => place.isHome);
    return { ...result, home: home ? { ...artwork(home), name: home.name, desc: home.desc, style: home.effectiveStyle } : null,
      catalog: result.catalog.map(enrich),
      trip: result.trip && { ...result.trip, locationArt: artwork(index.get(result.trip.placeId)) } };
  }

  // -------------------------------------------------------------------------
  // 第七个面板：家（2D 房间）
  // -------------------------------------------------------------------------

  /**
   * 「家」的展示面：房间状态 + 当前住所 + 在不在外面。
   *
   * 只读：不写盘、不推进任何行程。`trip` 只是把本 World 自己的 `state.json`
   * 翻译成「出门中 / 还没逛完 / 在家」三种展示，**不会**因为看面板就改变行程。
   */
  async #homeState() {
    const snapshot = await this.#home.snapshot();
    let home = null;
    let libraryWarning = '';
    try {
      home = (await this.#locationLibrary.snapshot()).places.find((place) => place.isHome) ?? null;
    } catch {
      libraryWarning = '地点册暂不可读，房间照常显示。';
    }
    const { session, draft } = this.#outings(this.#now());
    const outing = session ?? draft;
    let trip = { mode: 'home', placeName: '', visited: 0, total: 0 };
    if (outing) {
      const venue = this.#allPlaces().find((item) => item.id === outing.placeId);
      trip = {
        mode: session ? 'out' : 'draft',
        placeName: outing.placeName ?? '',
        visited: Array.isArray(outing.visited) ? outing.visited.length : 0,
        total: venue?.areas?.length ?? 0,
        auto: outing.auto === true,
      };
    }
    // 未完行程票笺：只给「继续」，不提供「替她回家」。
    const resume = draft
      ? { id: draft.id, placeName: draft.placeName ?? '', visited: trip.visited, total: trip.total }
      : null;
    // 纪念品：本 World 收藏里最新 3–5 件，按类别落固定位置；没有就不摆。
    const keepsakes = collectSouvenirs(this.#savedTrips(), this.timezone, this.#state?.collection)
      .items.slice(0, 5)
      .map((item) => ({
        name: item.name,
        placeName: item.placeName,
        day: item.lastDay,
        category: souvenirCategory(item.name),
      }));
    const warnings = [snapshot.warning, libraryWarning, this.#stateError ? '行程档案损坏，暂时看不到出门状态。' : '']
      .filter(Boolean);
    // 时段默认：source 还是 default 时，活动由服务端按此刻的小时算，**不写盘**。
    // 用户点一下（source 变 panel）之后才固定成文件里的活动。
    const defaultActivity = defaultActivityAt(Math.floor(minutesIn(this.timezone, this.#now()) / 60));
    const phase = phaseAtHour(Math.floor(minutesIn(this.timezone, this.#now()) / 60));
    const byDefault = snapshot.room.source === 'default';
    const activity = byDefault ? defaultActivity : snapshot.room.activity;
    const room = {
      ...snapshot.room,
      activity,
      label: ACTIVITY_LABELS[activity],
      hint: ACTIVITY_HINTS[activity],
      since: byDefault ? null : snapshot.room.since,
      elapsedMinutes: byDefault ? null : snapshot.room.elapsedMinutes,
      defaultActivity,
    };
    const pendingLine = this.#pendingLine(room, trip);
    return {
      ok: true,
      revision: snapshot.revision,
      room,
      art: snapshot.art,
      damaged: snapshot.damaged,
      warning: warnings.join(' '),
      place: home
        ? { id: home.id, name: home.name, desc: home.desc ?? '', hasCover: Boolean(home.cover), style: home.effectiveStyle ?? '' }
        : null,
      trip,
      resume,
      keepsakes,
      pendingLine,
      phase,
      placements: snapshot.placements ?? {},
      activities: ACTIVITIES.map((id) => ({ id, label: ACTIVITY_LABELS[id], hint: ACTIVITY_HINTS[id] })),
    };
  }

  /**
   * 「待记一条」：房间这一刻的可复制文本，**不是经历**。
   * 有备注才加最后一段；在外面就写地点和进度。日期时间按 World 自己的时区算。
   */
  #pendingLine(room, trip) {
    const now = this.#now();
    const day = dayIn(this.timezone, now);
    const [, month, date] = day.split('-');
    const where = trip.mode === 'home'
      ? `在家${room.label}`
      : `在${trip.placeName}${trip.total ? `（逛了 ${trip.visited}/${trip.total}）` : ''}`;
    return `${Number(month)} 月 ${Number(date)} 日 ${hmIn(this.timezone, now)} · ${where}${room.note ? ` · ${room.note}` : ''}`;
  }

  /** 模型只读面：房间状态 + 待记一条；不返回图片字节，也不写盘。 */
  async #homeStateTool() {
    const state = await this.#homeState();
    const lines = [`在家：${state.room.label}（${state.room.source === 'default' ? '随时段变' : '已固定'}）`];
    if (state.room.note) lines.push(`备注：${state.room.note}`);
    if (state.room.plan) lines.push(`今天想做什么：${state.room.plan}`);
    if (state.place?.name) lines.push(`住所：${state.place.name}`);
    if (state.trip.mode === 'out') lines.push(`现在在外面：${state.trip.placeName}（逛了 ${state.trip.visited}/${state.trip.total}）`);
    else if (state.trip.mode === 'draft') lines.push(`还留着一趟：${state.trip.placeName}（逛了 ${state.trip.visited}/${state.trip.total}）`);
    else lines.push('现在在家，没有进行中的行程。');
    lines.push(`待记一条：${state.pendingLine}`);
    lines.push('（房间状态是画面，不是经历；要不要记由用户和主会话决定。）');
    return { text: lines.join('\n'), pendingLine: state.pendingLine, revision: state.revision, room: state.room, trip: state.trip };
  }

  /** 模型写面：只切姿态/写备注，改的是 `fun/home/room.json`，不写生活记录。 */
  async #homeActivityTool(args) {
    const expectedRevision = args?.expectedRevision;
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      return { failed: true, text: '[fun_home_room 失败] expectedRevision 必须是 fun_home_state 返回的非负整数。' };
    }
    try {
      await this.#home.setActivity(args?.activity, { note: args?.note, revision: expectedRevision });
      const state = await this.#homeState();
      return {
        text: `换成「${state.room.label}」了。\n待记一条：${state.pendingLine}\n（切姿势不写生活记录，也不推进行程。）`,
        pendingLine: state.pendingLine, revision: state.revision,
      };
    } catch (error) {
      if (error?.code === 'STALE_ROOM') {
        return { failed: true, text: '[fun_home_room 失败] 房间刚被改过（revision 已不是最新的）。先用 fun_home_state 再看一次；没有自动重试。' };
      }
      if (error?.code === 'INVALID_ACTIVITY') {
        return { failed: true, text: '[fun_home_room 失败] 不认识这个活动；只有十个固定 id，先看 fun_home_state。' };
      }
      return { failed: true, text: `[fun_home_room 失败] ${msg(error)}` };
    }
  }

  async #invokeHome(method, payload) {
    if (method === 'state') return await this.#homeState();
    if (method === 'snapshotList') {
      const list = await this.#home.listSnapshots();
      return { ok: true, items: list.items.map(({ data, ...rest }) => rest) };
    }
    if (method === 'exportRoom') {
      const data = await this.#home.exportRoom();
      return { ok: true, ...data };
    }
    if (method === 'art') {
      const allowed = ['background', 'foreground', 'painting', 'character'];
      const slot = allowed.includes(payload?.slot) ? payload.slot : 'character';
      const image = await this.#home.readArt(slot, payload?.activity ?? 'idle');
      return { ok: true, image };
    }
    return this.#serial(async () => {
      switch (method) {
        case 'setActivity':
          await this.#home.setActivity(payload.activity, { note: payload.note, since: payload.since, revision: payload.revision });
          break;
        case 'setNote': await this.#home.setNote(payload.note, payload.revision); break;
        case 'setPlan': await this.#home.setPlan(payload.plan, payload.revision); break;
        case 'resume': {
          const result = await this.#resumeTool(payload?.id);
          if (result.failed) return { ok: false, error: result.text };
          break;
        }
        case 'setBackground': await this.#home.setBackground(payload.dataUrl, payload.revision); break;
        case 'clearBackground': await this.#home.clearBackground(payload.revision); break;
        case 'setForeground': await this.#home.setForeground(payload.dataUrl, payload.revision); break;
        case 'clearForeground': await this.#home.clearForeground(payload.revision); break;
        case 'setCharacter': await this.#home.setCharacter(payload.activity, payload.dataUrl, payload.revision); break;
        case 'clearCharacter': await this.#home.clearCharacter(payload.activity, payload.revision); break;
        case 'saveHotspots': await this.#home.saveHotspots(payload.hotspots, payload.revision); break;
        case 'savePlacements': await this.#home.savePlacements(payload.placements, payload.revision); break;
        case 'setPainting': await this.#home.attachPainting(payload.path, payload.revision); break;
        case 'clearPainting': await this.#home.clearPainting(payload.revision); break;
        case 'snapshotSave': {
          const state = await this.#homeState();
          await this.#home.saveSnapshot({
            phase: state.phase,
            room: { activity: state.room.activity, label: state.room.label, note: state.room.note, plan: state.room.plan },
            art: {
              background: state.art.background,
              characters: state.art.characters,
              hotspots: state.art.hotspots,
              foreground: state.art.foreground,
              painting: state.art.painting,
            },
            placements: state.placements,
            keepsakes: state.keepsakes,
          });
          break;
        }
        case 'snapshotRemove': await this.#home.removeSnapshot(payload.id); break;
        case 'importRoom': await this.#home.importRoom(payload.data ?? payload, { replace: payload.replace === true }); break;
        case 'resetRoom': await this.#home.resetRoom(payload.revision); break;
        default: return { ok: false, error: `home 没有 ${method} 这个方法` };
      }
      return await this.#homeState();
    });
  }

  async #invoke(panel, method, args) {
    try {
      this.#ensureStarted();
      const payload = args?.[0] ?? {};
      if (panel === 'home') return await this.#invokeHome(method, payload);
      if (panel === 'outing' && method === 'outingPlan') return this.#outingPlan();
      if (panel === 'outing' && method === 'outingGo') {
        const shouldNotify = typeof payload.notify === 'boolean' ? payload.notify : (this.cfg?.funPanelNotifyOnGo !== false);
        let event;
        const response = await this.#serial(async () => {
          const plan = this.#outingPlan();
          if (!plan.available) return { ok: false, error: plan.reason };
          if (['area', 'note', 'buy', 'photo', 'consume'].some((key) => Object.hasOwn(payload, key))) {
            return { ok: false, error: '面板出游不接受 area/note/buy/photo/consume；请从聊天或原有入口记录真实收获。' };
          }
          const venue = findVenue(this.#places(), payload.place);
          if (!venue || venue.id !== (plan.session?.placeId ?? venue.id)
            || (payload.tripId !== undefined && payload.tripId !== plan.session?.id)) {
            return { ok: false, error: '地点或当前行程已变化，请刷新后再试；换地方前请先回家。' };
          }
          if (!plan.places.some((place) => place.id === venue.id && place.state !== 'closed')) {
            return { ok: false, error: '这处此刻没有开放，请换一处或稍后再来。' };
          }
          const result = await this.#goOuting({ place: venue.id, steps: payload.steps, company: payload.company }, { continueSession: Boolean(plan.session) });
          if (!result.failed) {
            const progress = result.batch
              ? `批量逛了 ${result.batch.completed} 处：${result.batch.visits.map(({ area, event }) => `${area}${event ? `（${event}）` : ''}`).join('、') || '尚未推进'}。停下原因：${result.batch.reason}`
              : '只进门，还没开始逛。';
            event = {
              type: 'fun_outing_panel', source: this.id, senderKey: 'fun-outing', origin: 'internal',
              ts: new Date(this.#now()).toISOString(),
              text: `主人在「自己去逛」面板让你${plan.session ? '继续逛' : '去逛'}了《${venue.name}》。${progress}\n可用 fun_wander 继续，或 fun_home 回家，并按回执记账。`,
              meta: { placeId: venue.id, placeName: venue.name, tripId: result.tripId ?? plan.session?.id ?? this.#state.session?.id ?? null,
                steps: payload.steps ?? 1, continuing: Boolean(plan.session) },
            };
          }
          return { ...result, ok: !result.failed, ...(result.failed ? { error: result.text } : {}),
            continuing: Boolean(plan.session) };
        });
        if (shouldNotify && event) await this.#pushPanelEvent(event);
        return response;
      }
      if (panel === 'outing' && ['locationList', 'locationGet', 'locationCover', 'locationPreviewImport', 'locationCommitImport', 'locationCreate', 'locationUpdate', 'locationRemove', 'locationReset', 'locationResetAll', 'locationSetHome', 'locationSetDefaultStyle', 'locationSetCover', 'locationClearCover', 'locationRestoreImport'].includes(method)) {
        const locationMethod = method.slice('location'.length);
        return await this.#invokeLocations(locationMethod[0].toLowerCase() + locationMethod.slice(1), payload);
      }
      if (panel === 'outing' && method.startsWith('place')) {
        const placeMethod = method.slice('place'.length);
        method = placeMethod[0].toLowerCase() + placeMethod.slice(1);
        panel = 'places';
      }
      if (panel === 'outing' && ['get', 'cover', 'create', 'update', 'setHome', 'setDefaultStyle', 'setCover', 'clearCover', 'previewImport', 'commitImport', 'restoreImport'].includes(method)) return await this.#invokeLocations(method, payload);
      if (panel === 'outing' && ['list', 'remove', 'reset', 'resetAll'].includes(method) && args?.at(-1)?.__panelSource === 'locations') return await this.#invokeLocations(method, payload);
      if (panel === 'outing' && ['list', 'remove', 'reset', 'resetAll', 'blank', 'history', 'resume', 'closeDraft', 'save'].includes(method)) panel = 'places';
      if (panel === 'home') return await this.#invokeHome(method, payload);
      if (panel === 'locations') return await this.#invokeLocations(method, payload);
      if (panel === 'story') {
        if (['list', 'template', 'validate', 'preview', 'playtest', 'export', 'import', 'rebind', 'enable', 'disable', 'remove'].includes(method)) {
          const reads = ['list', 'template', 'validate', 'preview', 'playtest', 'export'];
          const payload = { ...(args?.[0] ?? {}), action: method };
          if (reads.includes(method)) return await this.#storyLibrary.act(payload);
          return await this.#serial(() => this.#storyLibrary.act(payload));
        }
        if (method === 'locationCover') return await this.#invokeLocations('cover', payload);
        return await this.#storyLocations(await this.#invokeStory(method, payload));
      }
      if (this.#stateError && (panel === 'journal' || (panel === 'places' && method === 'history'))) return storyFailure(this.#stateError);
      if (panel === 'journal') {
        const source = args?.at(-1)?.__panelSource;
        if (method === 'list') return source === 'shelf' ? this.#shelfData() : this.#bookData();
        if (method === 'trip') return this.#tripLookup({ id: payload.id }, true);
        if (method === 'favorite' || method === 'keep') return await this.#favorite(payload.id, payload.keep !== false);
        throw new Error('journal does not support method ' + method);
      }
      if (panel === 'stories') {
        const reads = ['list', 'template', 'validate', 'preview', 'playtest', 'export'];
        const writes = ['import', 'rebind', 'enable', 'disable', 'remove'];
        const payload = { ...(args?.[0] ?? {}), action: method };
        if (reads.includes(method)) return await this.#storyLibrary.act(payload);
        if (writes.includes(method)) {
          return await this.#serial(() => this.#storyLibrary.act(payload));
        }
        throw new Error('不支持的剧情包操作');
      }
      if (panel === 'places') {
        switch (method) {
          case 'list': return this.#placesData();
          case 'history': return typeof args?.[0]?.placeId === 'string' ? this.#tripLookup({ placeId: args[0].placeId }) : { ok: false, error: '缺少地点 ID。' };
          case 'resume':
          case 'closeDraft': {
            const id = args?.[0]?.id;
            if (typeof id !== 'string' || !id) return { ok: false, error: '缺少未完行程 ID，请刷新后重试。' };
            const result = await this.#serial(() => method === 'resume' ? this.#resumeTool(id) : this.#homeTool({ draftId: id }));
            return result.failed ? { ok: false, error: result.text } : { ok: true, text: result.text.split('\n')[0] };
          }
          // 写方法：只动用户的 venues.json，绝不动预设常量。
          case 'save': return await this.#serial(() => this.#saveVenue(args?.[0] ?? args ?? {}));
          case 'remove': return await this.#serial(() => this.#removeVenue(args?.[0]?.id ?? args?.id));
          // B 阶段：恢复预设（抹掉这一处 / 全部覆盖层）。
          case 'reset': return await this.#serial(() => this.#resetVenue(args?.[0]?.id ?? args?.id));
          case 'resetAll': return await this.#serial(() => this.#resetAllVenues());
          case 'blank': return { ok: true, venue: blankVenue(), feast: this.#tasteFromFeast() };
          default: throw new Error(`places 没有 ${method} 这个方法`);
        }
      }
      if (panel === 'book') {
        switch (method) {
          case 'list': return this.#bookData();
          case 'favorite': return await this.#favorite(args?.[0]?.id, args?.[0]?.keep !== false);
          default: throw new Error(`book 没有 ${method} 这个方法`);
        }
      }
      if (panel === 'shelf') {
        switch (method) {
          case 'list': return this.#shelfData();
          case 'trip': return this.#tripLookup({ id: args?.[0]?.id }, true);
          default: throw new Error(`shelf 没有 ${method} 这个方法`);
        }
      }
      throw new Error(`不认识的面板：${panel}`);
    } catch (err) {
      return { ok: false, error: msg(err), ...((panel === 'locations' || panel === 'outing' || panel === 'home') && typeof err?.code === 'string' ? { code: err.code } : {}) };
    }
  }

  /**
   * 保存一个地点：预设写覆盖层，自填写完整场所（B 阶段）。
   *
   * 两条路共用 `cleanUserVenue` 的校验，但落盘形状不同：
   *   - 预设 id → `cleanOverride` 压成稀疏差异存进 overrides（预设升级照常生效）；
   *   - `user-` 前缀 → 完整场所存进 venues（A 阶段原样）；
   *   - 没有 id → 新建自填地点（按名字生成 id）。
   *
   * 预设**不能删**，所以这里不接受「删除预设」；要恢复用 reset / resetAll。
   * 新建自填仍不能撞预设的正名（否则按名字找会二义）；编辑预设时保留正名是合法的。
   */
  async #saveVenue(raw) {
    const list = Array.isArray(this.#userVenues) ? [...this.#userVenues] : [];
    const overrides = { ...(this.#overrides ?? {}) };
    const editingId = typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
    const presetHit = VENUES.find((v) => v.id === editingId);

    if (presetHit) {
      // B 阶段：编辑预设 → 稀疏覆盖层。名字/别名撞别的预设仍要拦（按名字找会二义）。
      // 面板可能只提交改动过的字段，所以先叠在当前有效值上再压差异；
      // 否则没提交的字段会被当成「用户清空了」。
      const current = this.#allPlaces().find((v) => v.id === editingId) ?? presetHit;
      const merged = { ...current, ...raw, id: editingId };
      const name = typeof merged.name === 'string' ? merged.name.trim() : '';
      const clash = VENUES.find((v) => v.id !== editingId
        && (v.name === name || (Array.isArray(merged.aliases)
          && merged.aliases.some((a) => String(a).trim() === v.name))));
      if (clash) {
        return { ok: false, error: `「${clash.name}」是另一处预设的名字，换一个吧——不然按名字找会撞。` };
      }
      const { fields, problems } = cleanOverride(merged, presetHit);
      if (problems.length) return { ok: false, error: problems.join('；') || '这条改动存不下来' };
      if (Object.keys(fields).length) overrides[editingId] = fields;
      else delete overrides[editingId]; // 跟预设一模一样 = 没有覆盖层
      await this.#saveVenueFile(list, overrides);
      this.#host?.log?.info?.('从0开始的肥鱼大冒险：改了预设场所（覆盖层）', { id: editingId, fields: Object.keys(fields) });
      return { ok: true, venue: this.#allPlaces().find((v) => v.id === editingId), places: this.#places().length };
    }

    // 自己的地点：`user-` 新建 / 编辑，`place-` 是从旧地点库迁进来的。
    if (editingId && !isUserPlaceId(editingId)) {
      return { ok: false, error: `不认识的 id「${editingId}」：既不是预设，也不是自己加的地方。` };
    }
    const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
    if (name && VENUES.some((v) => v.name === name)) {
      return { ok: false, error: `「${name}」是预设里的名字，换一个吧——不然按名字找会撞。` };
    }

    const existingIds = [...VENUES.map((v) => v.id), ...list.map((v) => v.id)];
    const id = editingId || idFromName(name, existingIds);
    const existing = list.find((v) => v.id === id) ?? null;
    // 部分提交（只改一两个字段）不能把没提交的字段清空：先叠在旧值上。
    // 这次带了 areas 就以 areas 重新判断可玩——清空「能逛的」= 退回不可玩地点。
    const merged = existing ? { ...existing, ...raw, id } : { ...raw, id };
    if (existing && Object.hasOwn(raw ?? {}, 'areas') && !Object.hasOwn(raw ?? {}, 'playable')) delete merged.playable;
    const { venue, problems } = cleanUserVenue(merged, { requireId: true });
    if (!venue) return { ok: false, error: problems.join('；') || '这条地点存不下来' };

    const at = list.findIndex((v) => v.id === venue.id);
    if (at >= 0) list[at] = venue;
    else list.push(venue);

    await this.#saveVenueFile(list, overrides);
    this.#host?.log?.info?.('从0开始的肥鱼大冒险：保存了自填地点', { id: venue.id, name: venue.name, editing: at >= 0 });
    return { ok: true, venue, places: this.#places().length };
  }

  /** 删掉一个用户自己的地点。预设一律拒绝（想还原用 reset）。 */
  async #removeVenue(id) {
    const target = typeof id === 'string' ? id.trim() : '';
    if (!target) return { ok: false, error: '没给 id' };
    if (isPresetId(VENUES, target)) {
      return { ok: false, error: '预设里的地方删不掉；想还原就在编辑表单里点「恢复预设」。' };
    }
    if (!isUserPlaceId(target)) {
      return { ok: false, error: '只能删自己加的地方。' };
    }
    const list = (this.#userVenues ?? []).filter((v) => v.id !== target);
    if (list.length === (this.#userVenues ?? []).length) {
      return { ok: false, error: '没找到这个自填地点' };
    }
    await this.#saveVenueFile(list, this.#overrides ?? {});
    this.#host?.log?.info?.('从0开始的肥鱼大冒险：删掉自填地点', { id: target });
    return { ok: true, places: this.#places().length };
  }

  /** 恢复一处预设：抹掉它的覆盖层（B 阶段「一键恢复」的单处版）。 */
  async #resetVenue(id) {
    const target = typeof id === 'string' ? id.trim() : '';
    if (!target) return { ok: false, error: '没给 id' };
    if (!isPresetId(VENUES, target)) {
      return { ok: false, error: '只能恢复预设里的地方。' };
    }
    const overrides = { ...(this.#overrides ?? {}) };
    if (!(target in overrides)) return { ok: true, places: this.#places().length };
    delete overrides[target];
    await this.#saveVenueFile(this.#userVenues ?? [], overrides);
    this.#host?.log?.info?.('从0开始的肥鱼大冒险：恢复了一处预设', { id: target });
    return { ok: true, places: this.#places().length };
  }

  /** 一键恢复全部预设：清空整个覆盖层（自填地点不动）。 */
  async #resetAllVenues() {
    const count = Object.keys(this.#overrides ?? {}).length;
    if (!count) return { ok: true, places: this.#places().length, cleared: 0 };
    await this.#saveVenueFile(this.#userVenues ?? [], {});
    this.#host?.log?.info?.('从0开始的肥鱼大冒险：恢复了全部预设', { cleared: count });
    return { ok: true, places: this.#places().length, cleared: count };
  }

  /**
   * 「去哪儿」面板：全部场所 + 此刻的开放状态 + 正在逛的这一趟。
   *
   * 只读：不动状态、不写盘。`now` 由服务端给，别让面板自己算——
   * 客户端的钟可能和她的时区不一致。
   */
  #outingPlan() {
    const data = this.#placesData();
    return { ...data, ...data.outing };
  }

  #placesData() {
    const now = this.#now();
    const nowMin = minutesIn(this.timezone, now);
    const tz = this.timezone;
    const st = this.#state ?? newState(dayIn(tz, now));
    const recent = recentPlaceIds(st, 3);
    const { session, draft } = this.#outings(now);
    const recommendations = this.#recommendations(allPlaces(nowMin, recent, this.#places()), nowMin, now);
    const places = recommendations.map(({ venue: v, state, phase, areas, revisitReason }) => {
      return {
        id: v.id,
        name: v.name,
        aliases: v.aliases,
        tags: v.tags,
        // 给此刻的那段：有阶段的场所，面板上显示的该是「此刻的样子」，不是通用那段。
        desc: descNow(v, nowMin),
        descAll: v.desc,
        scene: v.scene,
        hasScene: hasScene(v),
        outfit: v.recommendedOutfit,
        crowd: v.crowd,
        crowdLabel: CROWD_LABEL[v.crowd] ?? '',
        kindLabel: KIND_LABEL[v.kind] ?? '自填',
        // 自填的地点：面板上显示「删除这处」；B 阶段起预设也能编辑。
        // 内置故事带来的地点虽然沿用了 user- 前缀（历史行程与回忆里存的就是这个 id），
        // 但它们是随版本内置的预设，删不掉，也不算「我的地点」。
        userVenue: !isPresetId(VENUES, v.id),
        // 这一处预设被改过（覆盖层非空）：面板上标一下，并提供「恢复预设」。
        overridden: Boolean(this.#overrides?.[v.id] && Object.keys(this.#overrides[v.id]).length),
        hours: v.hours,
        state,
        stateLabel: STATE_LABEL[state],
        // 编辑表单要的是场所自己的完整清单；`areas` 是「此刻能逛的」，
        // 被时段收窄过，不能直接拿去当编辑数据（那样编辑一次会丢掉半天的内容）。
        allAreas: v.areas,
        randomEvents: v.randomEvents ?? [],
        recommendedOutfit: v.recommendedOutfit,
        food: v.food ? { label: v.food.label, items: v.food.items, verb: v.food.verb } : null,
        areas: state === 'closed' ? areasNow(v, nowMin) : areas,
        revisitReason,
        areaCount: v.areas.length,
        souvenirs: v.souvenirs,
        photoSpots: v.photoSpots,
        recent: recent.includes(v.id),
        // 去过几次：面板上标「去过 3 次」比什么都不说有用。
        visitCount: this.#history(v.id, dayIn(tz, now))?.visitCount ?? 0,
        // 时段：现在处于哪一段、这一处共有哪几段（面板上做「换时间来是另一副样子」的提示）
        phase: phase || null,
        phases: Array.isArray(v.phases) ? v.phases.map((x) => ({
          key: x.key, label: x.label, from: x.from, to: x.to,
          overridesDesc: typeof x.desc === 'string' && Boolean(x.desc.trim()),
          overridesAreas: Array.isArray(x.areas) && x.areas.length > 0,
        })) : [],
        // 有吃有喝的地方：只给品类名和动词，**不给味道**（味道在鱼的每一天里）。
        food: hasFood(v) ? { label: v.food.label, items: v.food.items, verb: v.food.verb } : null,
      };
    });


    return {
      ok: true,
      outing: {
        stepsMax: 8,
        notifyOnGo: this.cfg?.funPanelNotifyOnGo !== false,
        storyActive: Boolean(session?.storyRun || draft?.storyRun || session?.pendingChoice || draft?.pendingChoice),
        available: !this.#stateError && !draft && !session?.storyRun && !session?.pendingChoice,
        reason: this.#stateError || (session?.storyRun || draft?.storyRun || session?.pendingChoice || draft?.pendingChoice
          ? '故事或待选项正在进行，请去故事手账继续。' : draft ? '请先继续未完行程，或按已有记录回家。' : ''),
      },
      nowHm: hmIn(tz, now),
      day: dayIn(tz, now),
      ttlMin: this.#ttlMin(),
      askReport: this.#askReport(),
      on: this.#on(),
      // 吃喝了去不去鱼的每一天拿味道：面板上显示成开关状态，让主人知道自己是哪种模式。
      feast: this.#tasteFromFeast(),
      userVenueCount: places.filter((x) => !isPresetId(VENUES, x.id)).length,
      overriddenCount: Object.keys(this.#overrides ?? {}).length,
      openCount: places.filter((x) => x.state !== 'closed').length,
      total: places.length,
      places,
      session: this.#outingData(session, places, now),
      draft: this.#outingData(draft, places, now, true),
      recommendationIds: recommendations.filter((p) => p.state !== 'closed').slice(0, 3).map((p) => p.venue.id),
    };
  }

  #outingData(outing, places, now, isDraft = false) {
    if (!outing) return null;
    const tz = this.timezone;
    const venue = places.find((v) => v.id === outing.placeId);
    return {
      id: outing.id,
      placeId: outing.placeId,
      placeName: outing.placeName,
      scene: outing.scene,
      outfit: outing.outfit,
      company: outing.company || '',
      enteredHm: hmIn(tz, outing.enteredAt),
      lastHm: hmIn(tz, outing.lastAt),
      lastDay: dayIn(tz, outing.lastAt),
      stayedMin: outingMinutes(outing, isDraft ? outing.lastAt : now),
      stale: isStale(outing, now, this.#ttlMin()),
      visited: outing.visited.map((v) => ({ area: v.area, note: v.note, hm: hmIn(tz, v.at) })),
      souvenirs: outing.souvenirs,
      photos: outing.photos,
      ate: (outing.ate ?? []).map((x) => ({ item: x.item, verb: x.verb, hm: hmIn(tz, x.at) })),
      events: outing.events,
      choices: outing.choices ?? [],
      venueAreaCount: venue?.areas.length ?? null,
      canResume: Boolean(venue),
    };
  }

  /**
   * 「纪念册」面板：去过的每一趟 + 汇总。
   *
   * 只读。`trips` 已经在 state 里裁到 MAX_TRIPS 条，这里不再二次截断，
   * 否则面板上看到的总趟数和实际记得的对不上。
   */
  #bookData() {
    const tz = this.timezone;
    const now = this.#now();
    const st = this.#state ?? newState(dayIn(tz, now));
    const { session, draft } = this.#outings(now);
    const recentIds = new Set((st.trips ?? []).map((t) => t.id));
    const keptIds = new Set((st.keepsakeTrips ?? []).map((t) => t.id));
    const keptTrips = new Map((st.keepsakeTrips ?? []).map((t) => [t.id, t]));
    const trips = [...(st.keepsakeTrips ?? []), ...(st.trips ?? [])]
      .map((t) => keptTrips.get(t.id) ?? t)
      .filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i)
      .sort((a, b) => b.leftAt - a.leftAt)
      .map((t) => ({
      id: t.id,
      kept: keptIds.has(t.id) || t.favorite === true,
      timeline: timelineFor(t, tz),
      timelineTruncated: t.timelineTruncated === true,
      archived: !recentIds.has(t.id),
      placeId: t.placeId,
      placeName: t.placeName,
      scene: t.scene,
      outfit: t.outfit,
      company: t.company || '',
      auto: t.auto === true,
      // 用 trip 里存下的本地日期，别拿 leftAt 去反算（UTC 会把早上 8 点前的摊算成前一天）。
      day: tripDay(t, this.timezone),
      enteredHm: t.enteredAt ? hmIn(tz, t.enteredAt) : '',
      leftHm: t.leftAt ? hmIn(tz, t.leftAt) : '',
      stayedMin: t.leftAt && t.enteredAt ? outingMinutes(t, t.leftAt) : 0,
      note: t.note || '',
      visited: t.visited.map((v) => v.area),
      souvenirs: t.souvenirs,
      photos: t.photos,
      ate: (t.ate ?? []).map((x) => ({ item: x.item, verb: x.verb })),
      events: t.events,
      choices: t.choices ?? [],
      summary: tripSummary(t),
    }));
    // 按地方汇总：哪几处去得最多（面板上的「常去」）。
    const byPlace = new Map();
    for (const t of trips) {
      const cur = byPlace.get(t.placeName) ?? { name: t.placeName, times: 0, lastDay: '' };
      cur.times += 1;
      if (!cur.lastDay || t.day > cur.lastDay) cur.lastDay = t.day;
      byPlace.set(t.placeName, cur);
    }
    const mostVisited = [...byPlace.values()].sort((a, b) => b.times - a.times || (a.lastDay < b.lastDay ? 1 : -1));
    return {
      ok: true,
      total: trips.length,
      totalRecent: st.trips?.length ?? 0,
      totalKept: keptIds.size,
      keepsakeCount: keptIds.size,
      souvenirCount: st.collection?.reduce((n, x) => n + (Number(x.times) || 0), 0) ?? trips.reduce((n, t) => n + t.souvenirs.length, 0),
      photoCount: trips.reduce((n, t) => n + t.photos.length, 0),
      visitedAreaCount: trips.reduce((n, t) => n + t.visited.length, 0),
      mostVisited,
      trips,
      session: session ? { placeName: session.placeName, summary: tripSummary(session) } : null,
      draft: draft ? { placeName: draft.placeName, summary: tripSummary(draft) } : null,
    };
  }

  /**
   * 「纪念品架」面板：跨趟归集的收藏 + 每处的集齐进度。
   *
   * 只读、幂等、不写盘（和 book / places 同一套契约）。数据全部从 `trips`
   * 现算，所以面板永远和纪念册一致，不会出现「架子上有、册子里没有」。
   */
  #shelfData() {
    const now = this.#now();
    const st = this.#state ?? newState(dayIn(this.timezone, now));
    const trips = this.#savedTrips();
    const allMemories = trips;
    const rack = collectSouvenirs(allMemories, this.timezone, st.collection);
    const detailMemories = new Map(allMemories.map((t) => [t.id, t]));
    for (const item of rack.items) {
      item.memories = (st.collection ?? []).find((x) => x.key === item.key)?.tripIds
        ?.map((id) => detailMemories.get(id)).filter(Boolean).map((t) => ({ id: t.id, day: tripDay(t, this.timezone), summary: tripSummary(t), note: t.note, company: t.company })) ?? item.memories;
      if (item.memories.length < item.times) item.archivedCount = item.times - item.memories.length;
    }
    const places = this.#places();

    // 每一处都给进度：面板上按「去过但没逛遍」排前面，没去过的排最后。
    const progress = places.map((v) => {
      const p = progressFor(v, trips, st.collection, st.exploration);
      return {
        placeId: v.id,
        placeName: v.name,
        scene: v.scene,
        visits: p.visits,
        phases: explorationFor(st.exploration, v.id)?.phases ?? [],
        percent: p.percent,
        areas: { done: p.areas.done, total: p.areas.total, left: p.areas.left, complete: p.areas.complete },
        souvenirs: { done: p.souvenirs.done, total: p.souvenirs.total, left: p.souvenirs.left, complete: p.souvenirs.complete },
        photos: { done: p.photos.done, total: p.photos.total, left: p.photos.left, complete: p.photos.complete },
        items: rack.byPlace.find((g) => g.placeId === v.id)?.items ?? [],
      };
    });
    // 去过 > 没逛遍 > 逛遍了，同级按完成度降序。
    const rank = (x) => {
      if (!x.visits) return 2;
      const allDone = x.areas.complete && (x.souvenirs.total === 0 || x.souvenirs.complete)
        && (x.photos.total === 0 || x.photos.complete);
      return allDone ? 1 : 0;
    };
    progress.sort((a, b) => rank(a) - rank(b) || b.percent - a.percent || b.visits - a.visits);

    return {
      ok: true,
      total: rack.items.length,
      pieces: rack.total,
      places: rack.uniquePlaces,
      visitedPlaces: progress.filter((x) => x.visits > 0).length,
      completePlaces: progress.filter((x) => rank(x) === 1).length,
      items: rack.items,
      byPlace: rack.byPlace,
      progress,
    };
  }

  /** 清空她的出游记录（存储页「清掉」）。只清 state 这一份，不碰别的 World。 */
  async #clearState() {
    return this.#serial(async () => {
      await this.#commitState(newState(dayIn(this.timezone, this.#now())));
      this.#storyEpoch = randomUUID();
      this.#dm.cancel();
      this.#autonomy.clear();
      this.#host?.log?.info?.('从0开始的肥鱼大冒险：出游记录已清空');
      return { ok: true };
    });
  }

  // -------------------------------------------------------------------------
  // 生命周期
  // -------------------------------------------------------------------------

  async start(host) {
    if (this.#started) return;
    this.#host = host;
    this.#state = await this.#load();
    // 用户自填地点 + 预设覆盖层：读失败就当没有，预设照常能逛。
    const venueMigration = await migrateSampleVenue(this.venuesFile());
    this.#venueMigrationError = venueMigration.ok ? null : venueMigration.error;
    // 内置故事带来的地点：只移除与内置定义完全一致的历史副本，改过的保留。
    const promoted = await migratePromotedVenues(this.venuesFile(), VENUES);
    if (!promoted.ok) this.#venueMigrationError = this.#venueMigrationError ?? promoted.error;
    const venueFile = await this.#loadVenueFile();
    this.#userVenues = venueFile.venues;
    this.#overrides = venueFile.overrides;
    // C 版：旧地点库里的基础地点并进 venues.json（保留原 id），画风/关联/封面留在 extras。
    await this.#migrateLegacyPlaces();
    await this.#storyNodeLimit.load();
    await this.#storyLibrary.load();
    await this.#storyImages.init();
    // 先搬旧文件里的值，再补默认值：顺序反了「配置里没有这个键」就永远不成立。
    await this.#migrateLegacyStorySettings();
    this.#ensureConfigSection();
    if (this.cfg?.funStoryDM === true) await this.#prepareStorySecrets();
    this.#started = true;
    // 出门许可不注册自己的定时器：「她自己的时间」由「鱼的每一天」叫醒，不在这里重复一套。
    this.#host?.log?.info?.('从0开始的肥鱼大冒险已启动', {
      places: this.#places().length,
      userVenues: this.#userVenues.length,
      overridden: Object.keys(this.#overrides).length,
      session: this.#state.session?.placeName ?? null,
      trips: this.#state.trips.length,
    });
  }

  async stop() {
    this.#started = false;
    this.#storyImages.cancel();
    this.#dm.cancel();
    this.#autonomy.clear();
    this.#storyEpoch = randomUUID();
    await this.#serial(async () => {
      try { await this.#save(); } catch { /* 停的时候存不上就算了 */ }
      this.#host = null;
    });
  }
}

/** 给面板/测试用的场所名清单（正名 + 别名一起）。可传合并后的表。 */
export function venueNames(venues = VENUES) {
  return venues.flatMap((v) => [v.name, ...v.aliases]);
}

export { KIND_LABEL, VENUES };
