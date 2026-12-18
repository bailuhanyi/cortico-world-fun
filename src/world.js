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
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULTS, ID, configGroup, panelText, text } from './config.js';
import { KIND_LABEL, VENUES, hoursState } from './venues.js';
import { areasNow, phaseLabelAt } from './phases.js';
import { blankVenue } from './user-venues.js';
import { storyResultText } from './story-library.js';
import { STORY_ACTIONS, describePack, storyFailure } from './story-panel.js';
import { dayIn, hmIn, inspectStateFile, minutesIn, newState, normalizeState, visitedText } from './state.js';
import { msg, clampInt } from './world-utils.js';
import { OutingService } from './outing-service.js';
import { JournalService } from './journal-service.js';
import { StoryRuntime } from './story-runtime.js';
import { StoryNotebooks } from './story-notebooks.js';
import { isNarratorReply } from './story-chat.js';
import { FUN_TOOL_DECLS, STORY_TEXT_ONLY } from './world-decls.js';
export { FUN_TOOL_DECLS } from './world-decls.js';
import { PlaceService } from './place-service.js';

const ENV_PROMPT = fileURLToPath(new URL('./ENV_PROMPT.md', import.meta.url));
const stateDigest = (bytes) => createHash('sha256').update(bytes).digest('hex');
/** 六个只读故事查询的记忆化窗口：同一参数 10 分钟内只回一条「没变化」。 */
const STORY_READ_TTL_MS = 10 * 60 * 1000;
/** 只读查询里唯一允许穿透缓存、强制重取的参数。 */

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
  #stateError;
  #savedDigest = null;
  /** 只读故事查询的记忆化：键 = 工具 + 参数，值 = 上一次的完整回执。 */
  #readCache = new Map();
  /** 任何写操作（工具或面板）都 +1；缓存条目的 epoch 对不上就作废。 */
  #cacheEpoch = 0;
  #outing;
  #journal;
  #story;
  #notebooks;
  #locations;

  constructor(opts = {}) {
    this.id = ID;
    this.#rawCfg = opts.cfg ?? {};
    this.dataDir = opts.dataDir ?? process.cwd();
    this.language = 'zh';
    this.timezone = opts.timezone || 'Asia/Shanghai';
    this.#now = typeof opts.now === 'function' ? opts.now : () => Date.now();
    this.#random = typeof opts.random === 'function' ? opts.random : Math.random;
    this.#persist = typeof opts.persist === 'function' ? opts.persist : null;
    this.#outing = new OutingService({
      allPlaces: (...args) => this.#locations.allPlaces(...args),
      askReport: (...args) => this.#askReport(...args),
      autoImageHint: (...args) => this.#story.autoImageHint(...args),
      commitState: (...args) => this.#commitState(...args),
      completedStoryIds: (...args) => this.#story.completedStoryIds(...args),
      generateImage: (...args) => this.#story.generateImage(...args),
      getConfig: () => this.cfg,
      getId: () => this.id,
      getLanguage: () => this.language,
      getOverrides: (...args) => this.#locations.getOverrides(...args),
      getState: () => this.#state,
      getStateError: () => this.#stateError,
      getTimezone: () => this.timezone,
      history: (...args) => this.#journal.history(...args),
      imageStatus: (...args) => this.#story.imageStatus(...args),
      normalizeState: (...args) => this.#normalizeState(...args),
      now: () => this.#now(),
      on: (...args) => this.#on(...args),
      places: (...args) => this.#locations.places(...args),
      pushPanelEvent: (...args) => this.#pushPanelEvent(...args),
      random: () => this.#random(),
      save: (...args) => this.#save(...args),
      serial: (...args) => this.#serial(...args),
      setState: (state) => { this.#state = state; },
      settleStoryBeforeClose: (outing) => this.#story?.settleFreeEndingBeforeClose(outing),
      storyCatalog: (...args) => this.#story.storyCatalog(...args),
      encounterView: () => this.#story.encounterView(),
      storyChoiceHint: (...args) => this.#story.storyChoiceHint(...args),
      storyStatus: (...args) => this.#story.storyStatus(...args),
      tasteFromFeast: (...args) => this.#tasteFromFeast(...args),
      ttlMin: (...args) => this.#ttlMin(...args),
    });
    this.#journal = new JournalService({
      commitState: (...args) => this.#commitState(...args),
      draftHint: (...args) => this.#outing.draftHint(...args),
      ensureStarted: (...args) => this.#ensureStarted(...args),
      getState: () => this.#state,
      getTimezone: () => this.timezone,
      normalizeState: (...args) => this.#normalizeState(...args),
      now: () => this.#now(),
      outings: (...args) => this.#outing.outings(...args),
      places: (...args) => this.#locations.places(...args),
      save: (...args) => this.#save(...args),
      serial: (...args) => this.#serial(...args),
      setState: (state) => { this.#state = state; },
      storyChoiceHint: (...args) => this.#story.storyChoiceHint(...args),
      storyStatus: (...args) => this.#story.storyStatus(...args),
    });
    this.#story = new StoryRuntime({
      allPlaces: (...args) => this.#locations.allPlaces(...args),
      bumpCache: (...args) => this.#bumpCache(...args),
      commitState: (...args) => this.#commitState(...args),
      deleteMemory: (...args) => this.#journal.deleteMemory(...args),
      draftHint: (...args) => this.#outing.draftHint(...args),
      emptyTrash: (...args) => this.#journal.emptyTrash(...args),
      ensureStarted: (...args) => this.#ensureStarted(...args),
      getConfig: () => this.cfg,
      getDataDir: () => this.dataDir,
      getHost: () => this.#host,
      getId: () => this.id,
      getLanguage: () => this.language,
      getRawConfig: () => this.#rawCfg,
      getState: () => this.#state,
      getStateError: () => this.#stateError,
      getTimezone: () => this.timezone,
      getVenueMigrationError: (...args) => this.#locations.getVenueMigrationError(...args),
      goTool: (...args) => this.#outing.goTool(...args),
      history: (...args) => this.#journal.history(...args),
      homeTool: (...args) => this.#outing.homeTool(...args),
      isStarted: () => this.#started,
      locationsSnapshot: (...args) => this.#locations.locationsSnapshot(...args),
      normalizeState: (...args) => this.#normalizeState(...args),
      now: () => this.#now(),
      persist: this.#persist ? (patch) => this.#persist(patch) : null,
      places: (...args) => this.#locations.places(...args),
      purgeMemory: (...args) => this.#journal.purgeMemory(...args),
      pushPanelEvent: (...args) => this.#pushPanelEvent(...args),
      restoreMemory: (...args) => this.#journal.restoreMemory(...args),
      resumeTool: (...args) => this.#outing.resumeTool(...args),
      savedTrips: (...args) => this.#journal.savedTrips(...args),
      serial: (...args) => this.#serial(...args),
      setRawConfig: (config) => (this.#rawCfg = config),
      setState: (state) => { this.#state = state; },
      storiesFile: () => this.storiesFile(),
      trashView: (...args) => this.#journal.trashView(...args),
      wanderTool: (...args) => this.#outing.wanderTool(...args),
      whenIdle: () => this.#queue,
      writeConfigPatch: (...args) => this.#writeConfigPatch(...args),
      storySecretsFactory: typeof opts.storySecretsFactory === 'function' ? opts.storySecretsFactory.bind(this) : null,
    });
    this.#notebooks = new StoryNotebooks({
      dataDir: this.dataDir,
      config: () => this.cfg,
      now: this.#now,
      serial: (task) => this.#serial(task),
      ensureStarted: () => this.#ensureStarted(),
      narrator: () => this.#story.nativeNarrator(),
      chat: this.#story.chat,
      markNarratorUnsupported: () => this.#story.markNarratorUnsupported(),
      role: () => {
        const cognition = this.#host?.cognition;
        return cognition?.storyRoleIsolation === 'persona-only-v1' && typeof cognition.request === 'function'
          && cognition.storyDmDirect !== true ? cognition : null;
      },
      externalReady: () => this.#story.secrets().status.available === true,
      external: async () => {
        const secrets = await this.#story.prepareStorySecrets();
        return secrets?.status?.available ? secrets.cognition(null) : null;
      },
    });
    this.#locations = new PlaceService({
      bumpCache: (...args) => this.#bumpCache(...args),
      ensureStarted: (...args) => this.#ensureStarted(...args),
      getDataDir: () => this.dataDir,
      getHost: () => this.#host,
      serial: (...args) => this.#serial(...args),
      storyCatalog: (...args) => this.#story.storyCatalog(...args),
      venuesFile: () => this.venuesFile(),
    });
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
  // 提示词
  // -------------------------------------------------------------------------

  /** This World adds no dynamic venue list to the always-present prompt. */
  envPromptVars() {
    if (!this.#on()) return { fun_places_block: '' };
    return { fun_places_block: this.#story.imageDelegationBlock() + this.#selfGoBlock() };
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
      + '几点、去哪儿、去几次都由你和主对话定，我不会替你挑地方，也不会自己把你送出门。'
      + (this.#askReport() ? '回来用 feast_life_play 记一笔。' : '');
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
    return `${name}\u0000${this.language}\u0000${JSON.stringify([this.cfg?.funStoryFree, this.cfg?.funStoryFreeTurns, this.cfg?.funStoryDirect, this.cfg?.funStoryEncounters, keys.map((key) => [key, rest[key]])])}`;
  }

  /** 随时间推移但无写操作时仍可能变化的维度（跨天、营业状态、时段、故事开场窗口）。 */
  #readCacheTimeKey(name, args, now) {
    const day = dayIn(this.timezone, now);
    const nowMin = minutesIn(this.timezone, now);
    if (name === 'fun_story_places') {
      const places = this.#locations.places();
      if (args?.id) {
        const venue = places.find((item) => item.id === args.id);
        return JSON.stringify([day, venue ? [hoursState(venue, nowMin), phaseLabelAt(venue, nowMin), areasNow(venue, nowMin)] : null]);
      }
      return JSON.stringify([day, places.map((venue) => [venue.id, hoursState(venue, nowMin)])]);
    }
    if (name === 'fun_story_candidates' || name === 'fun_story_detail' || name === 'fun_story_schedule') {
      const allPlaces = this.#locations.places();
      const completed = this.#story.completedStoryIds();
      const options = this.#story.entryOptions();
      const catalog = this.#story.storyCatalog();
      const rows = args?.id ? catalog.filter((row) => row.pack.id === args.id) : catalog;
      return JSON.stringify([day, rows.map((row) => {
        const venue = allPlaces.find((item) => item.id === row.pack.placeId);
        const visits = this.#journal.history(row.pack.placeId, day)?.visitCount ?? 0;
        const view = describePack(row, venue, nowMin, visits, completed, options);
        return [row.pack.id, view.available, view.problem ?? ''];
      })]);
    }
    if (name === 'fun_story_current') {
      const { session, draft } = this.#outing.outings(now);
      const active = session ?? draft;
      const venue = active ? this.#locations.places().find((item) => item.id === active.placeId) : null;
      const encounter = session?.encounter ? this.#story.encounterView() : null;
      return JSON.stringify([day, session?.id ?? null, draft?.id ?? null, encounter?.startStamp, this.#story.mainChatActive(session?.id, now),
        venue ? [hoursState(venue, nowMin), phaseLabelAt(venue, nowMin)] : null]);
    }
    return '';
  }

  /**
   * 命中就回一条短回执：`{ok, unchanged:true, since, hint}`。
   *
   * 只读工具的大头是 `fun_story_places` / `fun_story_candidates`（各约 1.8k 字符）；
   * 同一份东西一天问六次就是一万字符。`full:true` 是逃生门，绕过记忆化重取。
   */
  #readCacheGet(name, args) {
    if (args?.full === true) return null;
    const key = this.#readCacheKey(name, args);
    const hit = this.#readCache.get(key);
    if (!hit || hit.epoch !== this.#cacheEpoch) return null;
    const now = this.#now();
    const age = now - hit.at;
    if (!(age >= 0 && age <= STORY_READ_TTL_MS)) {
      this.#readCache.delete(key);
      return null;
    }
    if (hit.timeKey !== this.#readCacheTimeKey(name, args, now)) {
      this.#readCache.delete(key);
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
    const at = Number(result?.queryAt) || this.#now();
    this.#readCache.set(this.#readCacheKey(name, args), {
      epoch,
      at,
      timeKey: this.#readCacheTimeKey(name, args, at),
      since: hmIn(this.timezone, at),
    });
  }

  #runTool(name, args) {
    if (name === 'fun_story_act' && isNarratorReply(args)) return this.#story.chat.accept(args);
    if (name === 'fun_story_act' && args?.intent === 'auto') {
      return this.#story.storyAutoBatch(args).then((result) => {
        const trip = result.trip;
        const payload = { ok: result.ok, tripId: trip?.id ?? null, stamp: trip?.stamp ?? null,
          state: trip?.state ?? null, step: trip?.step ?? null, actor: trip?.actor ?? null,
          pending: trip?.pending ?? null, nextArea: trip?.nextArea ?? null, budget: trip?.budget ?? null,
          batch: result.batch ?? null, ...(result.error ? { error: result.error } : {}),
          ...(result.code ? { code: result.code } : {}), ...this.#story.storyErrorContext(args.token) };
        return { ...payload, text: JSON.stringify(payload), ...(result.ok ? {} : { failed: true }) };
      }).catch((error) => this.#story.storyTextFailure({ error: `自主批量操作失败或超时：${msg(error)}`, code: error?.code }, args.token));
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
        .catch((error) => this.#story.storyTextFailure({ error: `[${name} 失败或超时] ${msg(error)}`, code: error?.code }, args.token));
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
        if (['fun_story_start', 'fun_story_act'].includes(name)) return this.#story.storyTextFailure({ error: `[${name} 失败] ${msg(err)}`, code: err?.code }, args.token);
        return { text: `[${name} 失败] ${msg(err)}`, failed: true };
      }
    });
  }

  async #tool(name, args) {
    this.#ensureStarted();
    if (this.#stateError && ['fun_go', 'fun_wander', 'fun_home', 'fun_journal'].includes(name)) {
      return { ok: false, error: this.#stateError, text: `[${name} 失败] ${this.#stateError}`, failed: true };
    }
    switch (name) {
      case 'fun_places': return args?.now === true ? this.#outing.startTool() : this.#outing.placesTool(args);
      case 'fun_place_save': {
        const result = await this.#locations.savePlaceTool(args);
        return { ...result, text: JSON.stringify(result), ...(result.ok ? {} : { failed: true }) };
      }
      case 'fun_go': return this.#outing.goOuting(args);
      case 'fun_wander': return await this.#outing.wanderTool(args, this.#state.session?.storyRun?.participation === 'duo' ? 'fish' : undefined);
      case 'fun_home': {
        if ((this.#state.session ?? this.#state.draft)?.storyRun?.participation === 'duo') return this.#story.storyTextFailure({ error: '双人故事由用户在故事面板明确结束，鱼不能代替用户回家。' });
        return await this.#outing.homeTool(args);
      }
      case 'fun_journal': {
        this.#state = this.#normalizeState();
        if (args.view === 'trips') return this.#journal.viewTool({ id: args.id });
        if (args.view === 'shelf') return this.#journal.shelfTool({});
        if (args.view === 'keepsake') {
          if (args.id) return await this.#journal.keepsakeTool({ id: args.id, keep: args.keep });
          return this.#journal.viewTool({ kept: true });
        }
        const failure = { ok: false, error: 'view 只能是 trips、shelf 或 keepsake。',
          nextActions: ['trips', 'shelf', 'keepsake'].map((view) => ({ channel: 'tool', tool: 'fun_journal', params: { view } })) };
        return { ...failure, text: JSON.stringify(failure), failed: true };
      }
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
        try { result = await this.#story.storyRead(name, args); }
        catch (error) { result = { ok: false, code: 'QUERY_FAILED', error: msg(error) }; }
        const receipt = { ...result, text: JSON.stringify(result), ...(result.ok ? {} : { failed: true }) };
        if (result.ok) this.#readCacheSet(name, args, result, epoch);
        // The host model consumes text; keep typed fields for direct local callers.
        return receipt;
      }
      case 'fun_story': {
        const result = await this.#story.actLibrary(args);
        return { text: storyResultText(result), ...(result.ok ? {} : { failed: true }) };
      }
      case 'fun_story_start': return this.#story.storyTextStart(args);
      case 'fun_story_act': return this.#story.storyTextAct(args);
      default: return { text: `[${name} 失败] 不认识这个工具。`, failed: true };
    }
  }

  // -------------------------------------------------------------------------
  // 回收站：删掉的回忆先放这里，能恢复，也能彻底删
  // -------------------------------------------------------------------------

  // -------------------------------------------------------------------------
  // 正文小工具
  // -------------------------------------------------------------------------

  // -------------------------------------------------------------------------
  // 存取
  // -------------------------------------------------------------------------

  async #readStateFile() {
    try {
      return await readFile(this.stateFile());
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  }

  async #load() {
    const day = dayIn(this.timezone, this.#now());
    this.#stateError = undefined;
    this.#savedDigest = null;
    try {
      const bytes = await this.#readStateFile();
      if (bytes === null) return newState(day);
      const raw = JSON.parse(bytes.toString('utf8'));
      const reason = inspectStateFile(raw);
      if (reason) {
        this.#stateError = `出游存档部分字段损坏（${reason}），原文件未改动。请从备份恢复后重启从0开始的肥鱼大冒险。`;
        this.#host?.log?.warn?.(this.#stateError);
        return newState(day);
      }
      this.#savedDigest = stateDigest(bytes);
      return normalizeState(raw, day, this.#now(), this.#ttlMin(), this.timezone);
    } catch (error) {
      this.#stateError = '出游存档无法读取，原文件未改动。请从备份恢复后重启从0开始的肥鱼大冒险。';
      this.#host?.log?.warn?.(this.#stateError);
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
  #normalizeState(now = this.#now()) {
    return normalizeState(this.#state, dayIn(this.timezone, now), now, this.#ttlMin(), this.timezone);
  }

  async #save(state = this.#state) {
    if (!state) return;
    if (this.#stateError) throw new Error(this.#stateError);
    let current;
    try {
      current = await this.#readStateFile();
    } catch (error) {
      this.#stateError = `出游存档在运行期间无法读取（${error?.code || msg(error)}），已暂停写入并保留磁盘上的现状。请核对存档后重启。`;
      throw new Error(this.#stateError);
    }
    if ((current === null ? null : stateDigest(current)) !== this.#savedDigest) {
      let reason = '';
      if (current === null) {
        reason = '磁盘文件已丢失';
      } else {
        try {
          const parsed = JSON.parse(current.toString('utf8'));
          reason = inspectStateFile(parsed) || '';
        } catch (error) {
          reason = msg(error);
        }
        if (reason) reason = `磁盘文件已损坏：${reason}`;
        else reason = '检测到外部修改';
      }
      this.#stateError = reason === '检测到外部修改'
        ? '出游存档在运行期间发生变化（检测到外部修改），已暂停写入并保留磁盘上的文件。请核对存档后重启。'
        : reason === '磁盘文件已丢失'
          ? '出游存档在运行期间发生变化（磁盘文件已丢失），已暂停写入并保留磁盘现状。请核对存档后重启。'
          : `出游存档在运行期间发生变化（${reason}），已暂停写入并保留磁盘上的文件。请核对存档后重启。`;
      throw new Error(this.#stateError);
    }
    this.#story.beforeSave(state);
    const file = this.stateFile();
    await mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    const bytes = Buffer.from(JSON.stringify(state, null, 2), 'utf8');
    try {
      await writeFile(tmp, bytes);
      await rename(tmp, file);
    } catch (error) {
      await unlink(tmp).catch(() => {});
      throw error;
    }
    this.#savedDigest = stateDigest(bytes);
    this.#bumpCache();
  }

  async #commitState(next) {
    await this.#save(next);
    this.#story.cancelImages();
    this.#state = next;
    this.#story.checkNarration(next);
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
    const { session, draft } = this.#outing.outings(now);
    const nowMin = minutesIn(this.timezone, now);
    const places = this.#locations.places();
    const openCount = places.filter((v) => hoursState(v, nowMin) !== 'closed').length;
    const badges = [
      {
        label: t.badgePlaces,
        value: `${openCount}/${places.length}`,
        tone: openCount > 0 ? 'plain' : 'off',
      },
    ];
    if (session) {
      const venue = this.#locations.allPlaces().find((v) => v.id === session.placeId);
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
          id: 'outing', title: this.language === 'en' ? 'Go explore' : '自己去逛',
          description: this.language === 'en' ? 'Explore places and manage the place library.' : '推荐并管理能去逛的地方。',
          getMethods: ['list', 'blank', 'history', 'outingPlan'],
          methods: ['outingGo', 'outingStep', 'outingCollect', 'joinEncounter', 'closeOuting', 'keepTrip', 'save', 'remove', 'reset', 'resetAll', 'resume', 'closeDraft', 'get', 'cover', 'create', 'update', 'setHome', 'setDefaultStyle', 'setCover', 'clearCover', 'previewImport', 'commitImport', 'restoreImport'],
        },
        {
          id: 'story', title: this.language === 'en' ? 'Story Journal' : '故事手账',
          description: this.language === 'en' ? 'Play free stories and manage story packs.' : '开启自由故事、推进剧情并管理故事包。',
          getMethods: ['status', 'notebooks', 'storySettings', 'storyImageRead', 'authorList', 'authorTemplate', 'authorValidate', 'authorPreview', 'authorPlaytest', 'authorExport', 'list', 'template', 'validate', 'preview', 'playtest', 'export'],
          methods: [...STORY_ACTIONS, 'notebookCreate', 'notebookTurn', 'notebookFinish', 'say', 'improvise', 'rewind', 'saveParty', 'ackFreeDefault', 'locationCover', 'saveStorySettings', 'saveStoryAutoImages', 'testStoryDm', 'clearStoryKey', 'storyImage', 'authorImport', 'authorRebind', 'authorEnable', 'authorDisable', 'authorRemove', 'import', 'rebind', 'enable', 'disable', 'remove'],
        },
        { id: 'journal', title: this.language === 'en' ? 'Memory Journal' : '回忆手账', description: this.language === 'en' ? 'Browse trips and keepsakes.' : '回看行程并整理珍藏。', getMethods: ['list', 'trip', 'exportRoom'], methods: ['favorite', 'keep'] },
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
          if (this.#stateError) return this.#stateError;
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
  // 文字通道（QQ / 控制台聊天）：开局与推进
  // -------------------------------------------------------------------------

  async #pushPanelEvent(event) {
    try {
      if (typeof this.#host?.pushEvent !== 'function') throw new Error('宿主未提供 pushEvent');
      const result = await this.#host.pushEvent(event, { deliver: true, trigger: 'flush' });
      if (result === false || result?.ok === false || result?.contextDelivery === 'archive-only') throw new Error('宿主未投递事件');
      return true;
    } catch (error) {
      this.#host?.log?.warn?.('从0开始的肥鱼大冒险：未能唤醒主会话，已保存的状态不受影响', { type: event.type, err: msg(error) });
      return false;
    }
  }

  // -------------------------------------------------------------------------
  // 面板路由及旧版入口
  // -------------------------------------------------------------------------

  async #invoke(panel, method, args) {
    try {
      this.#ensureStarted();
      const payload = args?.[0] ?? {};
      if (panel === 'journal' && method === 'exportRoom') {
        const { exportLegacyRoom } = await import('./room-compat.js');
        return await exportLegacyRoom(this.dataDir, () => this.#now());
      }
      if (panel === 'outing' && method === 'outingPlan') return this.#outing.outingPlan();
      if (panel === 'outing' && method === 'joinEncounter') {
        return await this.#serial(async () => {
          const offer = this.#story.encounterView();
          if (!offer || offer.startStamp !== payload.startStamp || offer.packId !== payload.packId || offer.revision !== payload.revision) {
            return storyFailure('这次偶遇已经变化，请刷新后再试。');
          }
          const result = await this.#story.runStoryAction('start', offer);
          return result.ok ? { ok: true, title: offer.title } : result;
        });
      }
      if (panel === 'outing' && method === 'keepTrip') {
        if (this.#stateError) return storyFailure(this.#stateError);
        const result = await this.#journal.favorite(payload.id, true);
        return result.ok ? { ok: true, kept: true } : result;
      }
      if (panel === 'outing' && ['outingGo', 'outingStep', 'outingCollect'].includes(method)) {
        if (this.#stateError) return storyFailure(this.#stateError);
        return await this.#outing[method](payload);
      }
      if (panel === 'outing' && ['locationList', 'locationGet', 'locationCover', 'locationPreviewImport', 'locationCommitImport', 'locationCreate', 'locationUpdate', 'locationRemove', 'locationReset', 'locationResetAll', 'locationSetHome', 'locationSetDefaultStyle', 'locationSetCover', 'locationClearCover', 'locationRestoreImport'].includes(method)) {
        const locationMethod = method.slice('location'.length);
        return await this.#locations.invokeLocations(locationMethod[0].toLowerCase() + locationMethod.slice(1), payload);
      }
      if (panel === 'outing' && method.startsWith('place')) {
        const placeMethod = method.slice('place'.length);
        method = placeMethod[0].toLowerCase() + placeMethod.slice(1);
        panel = 'places';
      }
      if (panel === 'outing' && ['get', 'cover', 'create', 'update', 'setHome', 'setDefaultStyle', 'setCover', 'clearCover', 'previewImport', 'commitImport', 'restoreImport'].includes(method)) return await this.#locations.invokeLocations(method, payload);
      if (panel === 'outing' && ['list', 'remove', 'reset', 'resetAll'].includes(method) && args?.at(-1)?.__panelSource === 'locations') return await this.#locations.invokeLocations(method, payload);
      if (panel === 'outing' && ['list', 'remove', 'reset', 'resetAll', 'blank', 'history', 'resume', 'closeDraft', 'closeOuting', 'save'].includes(method)) panel = 'places';
      if (panel === 'locations') return await this.#locations.invokeLocations(method, payload);
      if (panel === 'story') {
        if (['notebooks', 'notebookCreate', 'notebookTurn', 'notebookFinish'].includes(method)) return await this.#notebooks.invoke(method, payload);
        if (['list', 'template', 'validate', 'preview', 'playtest', 'export', 'import', 'rebind', 'enable', 'disable', 'remove'].includes(method)) {
          const reads = ['list', 'template', 'validate', 'preview', 'playtest', 'export'];
          const payload = { ...(args?.[0] ?? {}), action: method };
          if (reads.includes(method)) return await this.#story.actLibrary(payload);
          return await this.#serial(() => this.#story.actLibrary(payload));
        }
        if (method === 'locationCover') return await this.#locations.invokeLocations('cover', payload);
        const result = await this.#locations.storyLocations(await this.#story.invokeStory(method, payload));
        if (method === 'status' && result.ok) {
          const recent = await this.#notebooks.recent();
          if (recent) return { ...result, recentNotebook: recent };
        }
        return result;
      }
      if (this.#stateError && (['journal', 'book', 'shelf'].includes(panel) || (panel === 'places' && method === 'history'))) {
        return storyFailure(this.#stateError);
      }
      if (panel === 'journal') {
        const source = args?.at(-1)?.__panelSource;
        if (method === 'list') return source === 'shelf' ? this.#journal.shelfData() : this.#journal.bookData();
        if (method === 'trip') return this.#journal.tripLookup({ id: payload.id }, true);
        if (method === 'favorite' || method === 'keep') return await this.#journal.favorite(payload.id, payload.keep !== false);
        throw new Error('journal does not support method ' + method);
      }
      if (panel === 'stories') {
        const reads = ['list', 'template', 'validate', 'preview', 'playtest', 'export'];
        const writes = ['import', 'rebind', 'enable', 'disable', 'remove'];
        const payload = { ...(args?.[0] ?? {}), action: method };
        if (reads.includes(method)) return await this.#story.actLibrary(payload);
        if (writes.includes(method)) {
          return await this.#serial(() => this.#story.actLibrary(payload));
        }
        throw new Error('不支持的剧情包操作');
      }
      if (panel === 'places') {
        switch (method) {
          case 'list': return this.#outing.placesData();
          case 'history': return typeof args?.[0]?.placeId === 'string' ? this.#journal.tripLookup({ placeId: args[0].placeId }) : { ok: false, error: '缺少地点 ID。' };
          case 'resume':
          case 'closeOuting':
          case 'closeDraft':
            return await this.#serial(async () => {
              const result = await this.#outing.panelAction(method, payload);
              if (!result.ok || method === 'resume') return result;
              const saved = this.#journal.tripLookup({ id: result.savedId }, true);
              return { ...result, trip: saved.trips?.[0] ?? null };
            });
          // 写方法：只动用户的 venues.json，绝不动预设常量。
          case 'save': return await this.#serial(() => this.#locations.saveVenue(args?.[0] ?? args ?? {}));
          case 'remove': return await this.#serial(() => this.#locations.removeVenue(args?.[0]?.id ?? args?.id));
          // B 阶段：恢复预设（抹掉这一处 / 全部覆盖层）。
          case 'reset': return await this.#serial(() => this.#locations.resetVenue(args?.[0]?.id ?? args?.id));
          case 'resetAll': return await this.#serial(() => this.#locations.resetAllVenues());
          case 'blank': return { ok: true, venue: blankVenue(), feast: this.#tasteFromFeast() };
          default: throw new Error(`places 没有 ${method} 这个方法`);
        }
      }
      if (panel === 'book') {
        switch (method) {
          case 'list': return this.#journal.bookData();
          case 'favorite': return await this.#journal.favorite(args?.[0]?.id, args?.[0]?.keep !== false);
          default: throw new Error(`book 没有 ${method} 这个方法`);
        }
      }
      if (panel === 'shelf') {
        switch (method) {
          case 'list': return this.#journal.shelfData();
          case 'trip': return this.#journal.tripLookup({ id: args?.[0]?.id }, true);
          default: throw new Error(`shelf 没有 ${method} 这个方法`);
        }
      }
      throw new Error(`不认识的面板：${panel}`);
    } catch (err) {
      return { ok: false, error: msg(err), ...((panel === 'locations' || panel === 'outing' || (panel === 'journal' && method === 'exportRoom')) && typeof err?.code === 'string' ? { code: err.code } : {}) };
    }
  }

  /** 清空她的出游记录（存储页「清掉」）。只清 state 这一份，不碰别的 World。 */
  async #clearState() {
    if (this.#stateError) throw new Error(this.#stateError);
    return this.#serial(async () => {
      if (this.#stateError) throw new Error(this.#stateError);
      await this.#commitState(newState(dayIn(this.timezone, this.#now())));
      this.#story.reset();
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
    await this.#locations.load();
    await this.#story.load();
    this.#ensureConfigSection();
    if (this.cfg?.funStoryDM === true) await this.#story.prepareStorySecrets();
    this.#started = true;
    // 出门许可不注册自己的定时器：「她自己的时间」由「鱼的每一天」叫醒，不在这里重复一套。
    this.#host?.log?.info?.('从0开始的肥鱼大冒险已启动', {
      places: this.#locations.places().length,
      userVenues: this.#locations.userVenueCount(),
      overridden: this.#locations.overriddenCount(),
      session: this.#state.session?.placeName ?? null,
      trips: this.#state.trips.length,
    });
  }

  async stop() {
    this.#started = false;
    this.#notebooks.stop();
    this.#story.cancelImages();
    this.#story.reset();
    await this.#serial(async () => {
      if (!this.#stateError) {
        try { await this.#save(); } catch { /* 停的时候存不上就算了 */ }
      }
      this.#host = null;
    });
  }
}

/** 给面板/测试用的场所名清单（正名 + 别名一起）。可传合并后的表。 */
export function venueNames(venues = VENUES) {
  return venues.flatMap((v) => [v.name, ...v.aliases]);
}

export { KIND_LABEL, VENUES };
