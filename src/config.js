/**
 * 从0开始的肥鱼大冒险的配置段与文案。
 *
 * 段名是 `config.json` 的 `worlds.fun`。WebUI 热改就地写这个对象，
 * World 每次用时现读，所以这里只有默认值与 schema，不持有副本。
 *
 * 目前用户可配的：funOn / funAutoOuting / funShareAfter，
 * 加上 0.7.3 归位的故事长度、主持地址与模型、剧情图片来源。
 * **API Key 与自定义工作流不在配置里**：前者只存本机 DPAPI 密文，后者是 32 KB
 * JSON（宿主 string 只渲染单行输入），入口都在「出游 → 设置 → 高级」。
 *
 * 她什么时候出门：`funHomeAutoGo` 是「主人允许她自己出门」的许可，本身不带时段。
 * 几点算她自己的时间由「鱼的每一天」的「她自己的时间」决定；那边叫醒她时，
 * 空着的时段就是她可以出门的许可。去不去、去哪儿、去几次仍由她和主对话定。
 * 本 World 不读「鱼的每一天」的日程、不挑地方、不替她出门，也不再注册自己的叫醒。
 */

export const ID = 'fun';
export const LABEL = '从0开始的肥鱼大冒险';

/** `worlds.fun` 段的默认值；`enabled` 由框架的 World 开关管理。 */
export const DEFAULTS = Object.freeze({
  enabled: false,
  /** 总开关。关掉=不注入动态提示块（自主出门许可与剧情配图委派），工具与面板还在（想现在去随时能去）。 */
  funOn: true,
  /** 新配置名；旧名 funHomeAutoGo 在读取与迁移时兼容。 */
  funAutoOuting: false,
  /** 默认关闭；若已安装「鱼的每一天」可按需开启。旧名 funAskReport 在读取与迁移时兼容。 */
  funShareAfter: false,
  /** 一次出游挂多久自动回家（分钟）。到点不催，只是不再算「正在逛」。 */
  funSessionTTLMin: 90,
  funTerseReceipts: false,
  funPanelNotifyOnGo: true,
  /** funShareAfter 的兼容别名，默认关闭；若已安装「鱼的每一天」可按需开启回家记账提醒。 */
  funAskReport: false,
  /**
   * 吃喝的味道去不去「鱼的每一天」拿。
   *
   * **这不是自动探测**：World 不能去探测别的扩展装没装（那本身就是一种依赖，
   * 认证要查）。所以这是用户手动拨的一个意愿开关：
   *
   *   true  → 吃喝的回执会写「用 feast_menu / feast_eat 去点一道真的，那里才有九维口感」
   *   false → 只写「你在这儿喝了什么」，一个字都不提味道
   *
   * 默认关闭；若已安装「鱼的每一天」可按需开启。未开启时不提示外部吃喝工具。
   */
  funTasteFromFeast: false,
  /**
   * 「家」的「允许她自己出门」：默认关；只是许可，不带自己的叫醒时段。
   * 时段跟着「鱼的每一天」的「她自己的时间」走——本 World 不读它的日程、不挑地方。
   */
  funHomeAutoGo: false,
  /** 剧情图片独立开关；来源在故事面板设置，默认回执委派，显式本地URL可选直连。 */
  funStoryImages: false,
  /**
   * 不用点按钮：每一处新的场景都自动准备一份「委派参数」递给她，画不画由她定。
   * 只对委派型来源生效（直连 ComfyUI 要花算力，仍然只由面板按钮触发）。
   */
  funStoryAutoImages: true,
  funStoryAutoImageCadence: 'segment',
  /** 可选文本主持；默认沿用宿主，面板可配置本机加密的独立接口。 */
  funStoryDM: false,
  /**
   * 文字通道（QQ/控制台聊天）能不能开局和推进故事；面板永远可玩。
   *
   * 默认开：2026-11-23 群友反馈「聊天里玩不了故事」比省 schema 更重要。
   * 关掉仍有效——关着时聊天里只留 candidates / detail，省 6 个工具的开销。
   */
  funStoryTextOn: true,
  funStoryEncounters: true,
  funStoryDirect: true,
  /**
   * 聊天里也能用作者工具 `fun_story`。
   *
   * 默认关：它 1.1k 字符的 schema 是每轮固定开销，而写故事主要在面板里做
   * （面板走 `#invoke`，不依赖这个工具）。要在聊天里让她建/停/导入故事再打开。
   */
  funStoryAuthorInChat: false,
  /** 自由模式（version 3 场景包）：作者写设定，DM 即兴演。 */
  funStoryFree: true,
  /** 自由模式单趟回合上限（1 回合 = 1 次模型调用）。 */
  funStoryFreeTurns: 200,
  /** 鱼自主游玩：每段最多几步（走一步 = 一次真实推进，含不花模型的那一步）。 */
  funAutoSteps: 20,
  /** 鱼自主游玩：每段最多几次「鱼自己决定」（每一次都是一次真实模型请求）。 */
  funAutoCalls: 6,
  /**
   * 故事长度：新建/导入故事最多几个节点。0 = 不限。
   *
   * 0.7.3 从 `fun/story-node-limit.json` 搬进配置（旧文件启动时一次性迁移），
   * 面板不再有输入框。改小不会删掉或阻断已有故事。
   */
  funStoryNodeLimit: 16,
  /**
   * 文本主持的接口地址（OpenAI 兼容）。留空沿用宿主 cognition.request。
   *
   * 0.7.3 从 `fun/story-secrets.json` 的密文里搬出来（地址不是秘密）；
   * **API Key 仍在 story-secrets.json（DPAPI）**，绝不进普通配置。
   */
  funStoryDmUrl: '',
  /** 文本主持的模型名；留空由接口用自己的默认模型。同样搬自 story-secrets。 */
  funStoryDmModel: '',
  /**
   * 剧情图片来源。留空 = 委派「鱼的生图包」；loopback URL = 直连 ComfyUI；
   * 其他文本 = 交给指定插件。0.7.3 从 `fun/story-images/settings.json` 搬进配置，
   * 那个文件只留自定义工作流。
   */
  funStoryImageSource: '',
});

const ZH = {
  label: '从0开始的肥鱼大冒险',
  lamp: '从0开始的肥鱼大冒险',
  stopped: '未启动',
  badgeSession: '正在逛',
  badgePlaces: '能去哪儿',
  prompt: '从0开始的肥鱼大冒险 World 的环境说明：她可以真去逛二十处地方——游乐场、海洋馆、庙会、漫展、电影院、动物园、公园、电玩城、KTV、博物馆、猫咖、爬山、咖啡店、奶茶店、餐厅、图书馆、夜市、澡堂、旧货市场、江边。还能在面板上自己加地方、改预设。进门、逛摊位、买纪念品、拍照、回家；回家回执把这一趟收成一句话，交给她记进自己的日程。本插件自己不调用其他 World 的工具、也不读别人的私有状态；她要在家里点吃喝、查日程或配图，仍可以自己调 feast_* / imggen_draw。',
  config: {
    title: '从0开始的肥鱼大冒险',
    advancedPrefix: '高级 · ',
    funOn: '开着',
    funOnDesc: '总开关。关掉后不再往提示词里注入动态提示块（自主出门许可与剧情配图委派）；工具和面板照旧可用，想逛随时能逛。',
    funShareAfter: '回家说一声',
    funShareAfterDesc: '默认关闭；若已安装「鱼的每一天」可按需开启。开启时，回家回执会提醒她把「今天逛了什么」用 feast_life_play 记进自己的日程，再跟主人说一句。关掉就只给这段文字，不提记账。',
    funAutoOuting: '允许她自己出门',
    funAutoOutingDesc: '打开后，她自己出门的许可跟着「鱼的每一天」的「她自己的时间」走：那边叫醒她时，先看当天日程（feast_life_now），自由就出门、写着上班睡觉就不出门。本插件不再单独设「自己出门的时段」，也不读对方的日程、不挑地方、不会自己把她送出门。默认关闭。',
    funSessionTTLMin: '一趟逛多久',
    funSessionTTLMinDesc: '一次出游最多挂多少分钟，过了这段时间就不再算「正在逛」。不会催她回家，也不会替她记一笔；下一次游逛时会提醒她这趟已经挂了很久。',
    funTerseReceipts: '精简出游回执',
    funPanelNotifyOnGo: '面板出游唤醒主会话',
    funPanelNotifyOnGoDesc: '默认开启。「自己去逛」面板进门或续逛后唤醒主会话；关闭后仍正常保存行程。单次 outingGo 可用布尔值 notify 覆盖。',
    funStoryAutoImageCadence: '故事自动配图节奏',
    funStoryAutoImageCadenceDesc: '选项式故事走到新画面才请求配图。自由故事默认 segment，在开场、段尾、暂停或结局时请求，选 step 则每个新画面都请求。同一趟相同画面只提醒一次。手动配图不受限制。',
    funTerseReceiptsDesc: '默认关闭。开启后缩短进门、游逛和回家的描写，保留可逛项目、纪念品、拍照点、吃喝品类和实际收获。拍照参数交给主对话，由她决定是否生图。',
    funAskReport: '回家说一声',
    funAskReportDesc: '默认关闭；若已安装「鱼的每一天」可按需开启。开启时，回家回执会提醒她把「今天逛了什么」用 feast_life_play 记进自己的日程，再跟主人说一句。关掉就只给这段文字，不提记账。',
    funTasteFromFeast: '吃喝的味道去「鱼的每一天」拿',
    funTasteFromFeastDesc: '默认关闭；若已安装「鱼的每一天」可按需开启。开启时，咖啡店/奶茶店/餐厅/夜市的回执会让她用 feast_menu → feast_eat 去「鱼的每一天」点一道真的，那里才有九维口感、香气和余韵。关掉就只说「在这儿喝了什么」，一个字都不提味道。\n\n注意：这不是自动检测——本插件不会去探测别的扩展装没装（World 契约不允许互相依赖），需要你手动选择是否开启。',
    funStoryDM: '可选文本主持',
    funStoryDMDesc: '自由故事优先用 Coo 的专用旁白接口。没有该接口时，开启「文字通道也能玩故事」并确认后，可由主对话接写，无需另装补丁或填写密钥。剧情可能影响日常聊天和记忆。外接密钥仅在本机加密保存。外接失败时可回退到专用接口一次，不自动转发到主对话。选项式主持只提议合法选项，每趟最多 6 次、每步最多 2 次，当前行动者确认后才执行。',
    funStoryNodeLimit: '故事长度（节点上限）',
    funStoryNodeLimitDesc: '新建或导入故事最多几个节点，0 = 不限。单篇 JSON 仍最多 32 KB；改小不会删除或阻断已有故事。',
    funStoryDmUrl: '文本主持接口地址',
    funStoryDmUrlDesc: '留空沿用宿主。填 OpenAI 兼容地址（http/https，不能带账号、查询或片段）。API Key 在「故事手账 → 设置 → 高级主持设置」填写，只存本机密文。',
    funStoryDmModel: '文本主持模型名',
    funStoryDmModelDesc: '留空由接口用自己的默认模型；最长 200 字，不能含控制字符。密钥不进配置。',
    funStoryImageSource: '剧情图片来源',
    funStoryImageSourceDesc: '留空委派「鱼的生图包」。本机回环地址直连 ComfyUI，其他文本交给指定插件。自定义工作流在「故事手账 → 设置」的直连出图区。',
    funStoryTextOn: '文字通道也能玩故事',
    funStoryEncounters: '日常偶遇故事',
    funStoryEncountersDesc: '出游时可以发现冒险，鱼可自行决定是否参加。故事结束后接着逛。主对话参与的剧情可能影响日常聊天和记忆。',
    funStoryDirect: '直接解锁全部故事',
    funStoryDirectDesc: '在作品库跳过发现和前置要求。故事里的分支、结局和双人权限照常生效。',
    funStoryTextOnDesc: '默认开启。可在 QQ 或控制台聊天里开始和推进故事，也可让主对话给自由故事接写旁白。关闭后聊天里只保留 fun_story_candidates 和 fun_story_detail 两个查询，主对话无法交回旁白。选项故事、专用旁白接口和外接主持仍可在面板使用。这个开关对所有文字通道生效。',
    funStoryAuthorInChat: '聊天里也能管故事',
    funStoryAuthorInChatDesc: '默认关闭。开启后，聊天里会多一个作者工具 fun_story（模板、校验、预览、导入导出、启停、删除）；关着时它不出现——这能省下它每轮约 1.1k 字符的固定开销。面板里的「故事工坊」不靠这个工具，任何时候都能写、能管。',
    funStoryFree: '自由模式（场景包）',
    funStoryFreeDesc: '默认开启。可以使用 version 3「场景包」：作者只写大方向、正史、人物和结局条件，具体怎么演交给主持即兴。主持只能修改作者登记过的状态，结局由程序按条件判定；旧的选项式故事完全不受影响，两种模式可以同时存在。',
    funStoryFreeTurns: '自由模式一段走多少回合',
    funStoryFreeTurnsDesc: '一段最多多少回合（1 回合 = 1 次模型调用）。场景包自己写了更小的 maxTurns 就按更小的来。用完后这一段的输入框会收起：可以点「再来一段」接着走（一趟最多三段，要你亲手点），也可以收起进回忆；不会自动续。',
    funAutoSteps: '鱼自己玩：每段最多几步',
    funAutoStepsDesc: '「鱼自己游玩」每一段最多自动走几步，默认 20，最多 200。走动、选选项、在自由模式里自己说一句都算一步。用满后这一段停下，轮到你；你可以点「再来一段」把步数和决定次数都重置，一趟最多三段（要你亲手点，不自动续）。这个数只影响鱼自己玩，不影响你手动点。',
    funAutoCalls: '鱼自己玩：每段最多几次决定',
    funAutoCallsDesc: '「鱼自己游玩」每一段最多让鱼自己决定几次，默认 6，最多 120。选项式里每选一次算一次；自由模式里她自己说的每一句算一次（那一句和随后的主持各是一次真实模型请求，所以自由模式一句话花两次调用）。用满后仍然算「走不动」：可以点「再来一段」，也可以你自己接着说（自由模式），或替她选这一步（选项式，会记为「由你替选」）。旧版的 20 步 / 6 次就是这个默认值。',
    storyDmApiUrl: '接口地址', storyDmApiKey: 'API Key', storyDmModel: '模型名（可留空）', storyDmApiSaved: '已保存 / 未设置', storyDmApiClear: '清除密钥',
    storyDmApiInvalid: '接口地址与密钥必须成对设置或成对清空；不支持的加密环境不会保存。',
    storyDmApiHint: '请到「故事手账 → 设置 → 高级主持设置」填写。密钥只在本机通过 DPAPI 加密保存，保存后只显示掩码。模型名按你的服务商填，留空则不发送 model。',
    funStoryImages: '剧情图片生成',    funStoryImagesDesc: '高级设置里的「剧情图片来源」可选关闭、委派或本机 ComfyUI 直连；只有选直连时才显示 loopback 地址和工作流。委派可由主对话调用生图工作室；不会调用其他 World 工具。直连继续使用现有 30 秒与 8 MiB/格式校验。',
    funStoryAutoImages: '自动请鱼配图', funStoryAutoImagesDesc: '默认开启，需先启用剧情图片并选择委派。故事手账向 Coo 主对话发送配图请求，由鱼调用生图工具。未送达时，45 分钟内最多在聊天提示里补一次。手账无法确认是否出图。本机 ComfyUI 只在手动点击时运行。',
    storyImageSource: '图片来源（留空为鱼的生图包）',
    storyImageSourceHint: '留空由主对话调用 imggen_draw；本机 URL 由本插件直连 ComfyUI；其他文本交主对话委派。不会调用其他 World 的工具或读取其私有状态。',
    storyImageDelegated: '已生成委派说明，等待主对话或指定插件执行。', storyImageDirect: '显式本机 URL：由本插件直连 ComfyUI。',
    storyImageNoPlugin: '未安装鱼的生图包；跳过图片，文字故事照常继续。', storyImageUnavailable: '图片暂不可用，继续使用本地插画。',
    storyEditorExpand: '展开', storyEditorCollapse: '收起', storyEditorDirty: '有未保存修改',
    storyEmptyTitle: '还没有故事', storyEmptyBody: '还没有故事，点「创作与导入」开启第一篇。',
  },
  storage: {
    label: '出游记录',
    note: '清空会重置整份 state.json：正在进行或暂停的行程、近期与珍藏行程、长期纪念品收藏账本、探索记录、故事进度/正史/足迹、回忆回收站、群聊参与者名单以及旧心愿都会一并清除。独立文件保留不动：地点库（venues.json）、故事包与启停设置（stories.json）、文本主持密钥（story-secrets.json）、直连图片与自定义工作流（story-images/）以及旧房间文件（home/）。清空前请先备份整个 fun/ 目录（并另留配置与浏览器本地插画）；旧房间备份 JSON 无法恢复行程、收藏账本或故事进度。',
  },
};

const EN = {
  label: 'Adventures of Fat Fish from Scratch',
  lamp: 'Adventures of Fat Fish from Scratch',
  stopped: 'not running',
  badgeSession: 'Out',
  badgePlaces: 'Places',
  prompt: 'Adventures of Fat Fish from Scratch: she can actually go out — amusement park, aquarium, temple fair, fan convention. Walk in, wander the stalls, buy a souvenir, take a photo; the closing receipt turns the trip into one line she can log into her own day, and image generation draws the scene and outfit she actually wore.',
  config: {
    title: 'Adventures of Fat Fish from Scratch',
    advancedPrefix: 'Advanced · ',
    funOn: 'Enabled',
    funOnDesc: 'Master switch. Off: dynamic prompt blocks (auto-outing permission and story image delegation) are not injected; tools and panels still work and she can go any time.',
    funShareAfter: 'Say something at the end',
    funShareAfterDesc: 'Off by default; enable as needed if Fish Every Day is installed. When on, the closing receipt reminds her to log the trip with feast_life_play and tell the owner one sentence.',
    funAutoOuting: 'Let her go out on her own',
    funAutoOutingDesc: 'On: her permission to head out follows "her own time" in Fish Every Day. When that wake-up arrives she checks the day\'s schedule (feast_life_now) first — go out if the stretch is free, stay in if it says work or sleep. This plugin no longer keeps its own time slots, does not read the other world\'s schedule, never picks a place and never sends her out by itself. Off by default.',
    funSessionTTLMin: 'A trip lasts',
    funSessionTTLMinDesc: 'How many minutes an outing stays open. Past this it no longer counts as in progress — she is never nagged to wrap up and nothing is logged for her; the next fun_wander just mentions the trip should close.',
    funTerseReceipts: 'Compact outing receipts',
    funPanelNotifyOnGo: 'Wake the main conversation after panel outings',
    funPanelNotifyOnGoDesc: 'On by default. Wake the main conversation after entering or continuing from the Outing panel. Turning this off still saves progress. A boolean outingGo notify overrides this for one request.',
    funStoryAutoImageCadence: 'Automatic story image cadence',
    funStoryAutoImageCadenceDesc: 'Choice stories request artwork on arrival at a new scene. For free stories, segment covers openings, segment ends, pauses and endings. Use step for each new scene. Identical scenes are requested once per trip. Manual requests are independent.',
    funTerseReceiptsDesc: 'Off by default. Shorten arrival, wandering and home receipts while keeping areas, souvenirs, photo spots, food categories and actual results. The main conversation receives photo details and decides whether to generate an image.',
    funAskReport: 'Say something at the end',
    funAskReportDesc: 'Off by default; enable as needed if Fish Every Day is installed. When on, the closing receipt reminds her to log the trip with feast_life_play and tell the owner one sentence.',
    funTasteFromFeast: 'Get tastes from Fish Every Day',
    funTasteFromFeastDesc: 'Off by default; enable as needed if Fish Every Day is installed. On: receipts at the coffee shop, tea stand, restaurant and night market tell her to order something real via feast_menu → feast_eat in Fish Every Day, where the nine-axis flavour profile lives. Off: she only says what she had, and never describes a taste.\n\nNote: this is not auto-detection — a World must not probe whether another extension is installed (the contract forbids interdependence). Choose whether to enable it yourself.',
    funStoryDM: 'Optional text DM',
    funStoryDMDesc: 'Free stories prefer the dedicated Coo narrator. If unavailable, enable text stories and confirm to use main chat without a patch or extra key. Story content may affect chat and memory. External keys stay encrypted locally. A failed external request may fall back once to a dedicated host narrator, never automatically to main chat. Choice proposals require confirmation and allow 6 calls per trip and 2 per step.',
    funStoryNodeLimit: 'Story length (node limit)',
    funStoryNodeLimitDesc: 'Maximum nodes when creating or importing a story; 0 = unlimited. Each story JSON is still capped at 32 KB, and lowering this never deletes or blocks existing stories.',
    funStoryDmUrl: 'Text DM endpoint',
    funStoryDmUrlDesc: 'Blank uses the host. Enter an OpenAI-compatible URL (http/https, no credentials, query or fragment). The API key is entered in Outing → Settings → Advanced and stored only as local ciphertext.',
    funStoryDmModel: 'Text DM model name',
    funStoryDmModelDesc: 'Blank lets the endpoint use its own default; at most 200 characters and no control characters. The key never enters configuration.',
    funStoryImageSource: 'Story image source',
    funStoryImageSourceDesc: 'Blank delegates to Fish Image Studio; a loopback URL connects directly to ComfyUI; other text goes to the named plugin. The custom workflow still lives in Outing → Settings → Advanced.',
    funStoryTextOn: 'Play stories from text',
    funStoryEncounters: 'Discover stories on outings',
    funStoryEncountersDesc: 'Fish can join an adventure and return to the outing. Story content may affect regular chat and memory.',
    funStoryDirect: 'Unlock all stories directly',
    funStoryDirectDesc: 'Skip discovery and prerequisites in the library. Story choices, endings and duo permissions still apply.',
    funStoryTextOnDesc: 'On by default. Chat can start and advance stories and send narration back to the panel. Turning this off keeps only fun_story_candidates and fun_story_detail in chat. The panel can still use dedicated and external narration. This switch covers all text channels.',
    funStoryAuthorInChat: 'Manage stories from chat',
    funStoryAuthorInChatDesc: 'Off by default. On: chat gains the author tool fun_story (template, validate, preview, import/export, enable/disable/remove). Off: it is not offered, saving about 1.1k characters of fixed schema on every turn. The Story Workshop panel does not use this tool and keeps working either way.',
    funStoryFree: 'Free mode (scene packs)',
    funStoryFreeDesc: 'On by default. Version 3 scene packs become playable. The author writes only the premise, canon, cast and ending conditions; the host DM improvises. The DM may change only registered state, and endings are decided by the program. Option-based stories are untouched; both modes can coexist.',
    funStoryFreeTurns: 'Free-mode turns per run',
    funStoryFreeTurnsDesc: 'Maximum turns in one run (one turn = one model call). A pack that declares a smaller maxTurns wins. When the segment is spent the input closes: start another segment (at most three per run, always by an explicit click) or wrap the run up. It never continues on its own.',
    funAutoSteps: 'Fish autoplay: steps per segment',
    funAutoStepsDesc: 'How many steps the fish may take on its own in one segment. Default 20, maximum 200. Walking, choosing, and a self-played line in free mode all count. When spent, the segment stops and it is your turn; you can start another segment (steps and decisions reset, at most three per run, always by an explicit click). This only limits the fish; your own clicks are not counted.',
    funAutoCalls: 'Fish autoplay: decisions per segment',
    funAutoCallsDesc: 'How many times the fish may decide on its own in one segment. Default 6, maximum 120. In option stories each choice counts; in free mode each line she says counts (that line and the narration that follows are two real model requests). When spent the fish is blocked: start another segment, keep going yourself (free mode), or pick for her (option stories, recorded as your substitution). These defaults are the old 20 steps / 6 decisions.',
    storyDmApiUrl: 'API URL', storyDmApiKey: 'API Key', storyDmModel: 'Model name (optional)', storyDmApiSaved: 'Saved / Not set', storyDmApiClear: 'Clear key',
    storyDmApiInvalid: 'Set or clear the URL and key together. Unsupported encryption environments cannot save credentials.',
    storyDmApiHint: 'Use Fish Story World settings. Only local DPAPI ciphertext is stored; the model name is plain and optional (blank sends no model). No credentials enter ordinary configuration or story exports, and saved fields show masks only.',
    funStoryImages: 'Story image generation',
    funStoryImagesDesc: 'Choose off, delegation, or direct local ComfyUI in Advanced settings. The loopback URL and workflow appear only in direct mode. Delegation may use Fish Image Studio through the main conversation; this World never calls another World’s tools. Direct mode keeps its 30-second timeout and 8 MiB/format checks.',
    funStoryAutoImages: 'Ask Fish for artwork automatically',
    funStoryAutoImagesDesc: 'On by default for delegated artwork when story images are enabled. Coo’s main chat receives drawing requests and needs an image tool to draw. Failed deliveries can appear once in the chat prompt within 45 minutes. The journal cannot verify image creation. Local ComfyUI requires a manual click.',
    storyImageSource: 'Image source (blank: Fish Image Studio)',
    storyImageSourceHint: 'Blank delegates imggen_draw to the main conversation; a local URL connects this plugin to ComfyUI; other text delegates to the named plugin. No tools or private state of other Worlds are accessed.',
    storyImageDelegated: 'Drawing instructions are ready for the main conversation or selected plugin.', storyImageDirect: 'Explicit local URL: this plugin connects to ComfyUI.',
    storyImageNoPlugin: 'Fish Image Studio is not installed; skip images and continue the text story.', storyImageUnavailable: 'Images are unavailable; keep local artwork.',
    storyEditorExpand: 'Expand', storyEditorCollapse: 'Collapse', storyEditorDirty: 'Unsaved changes',
    storyEmptyTitle: 'No stories yet', storyEmptyBody: 'Choose Create & import to start your first story.',
  },
  storage: {
    label: 'Outing records',
    note: 'Clearing resets the entire state.json, erasing active or paused trips, recent and keepsake trips, the long-term souvenir collection ledger, exploration records, story progress/canon/footprints, the memory recycle bin, the party list, and legacy wishes. Independent files are kept: the place library (venues.json), story packs and enable settings (stories.json), text DM secrets (story-secrets.json), direct image files and custom workflow (story-images/), and legacy room files (home/). Back up the entire fun/ directory (plus configuration and browser local artwork) before clearing; the legacy room backup JSON cannot restore trips, collections, or story progress.',
  },
};

export function text(language = 'zh') {
  return language === 'en' ? EN : ZH;
}

/**
 * 面板自己的文案。
 *
 * 客户端产物（`dist/webui.js`）不 import 服务端模块，所以面板标题和说明
 * 这里给一份、bundle 里另存一份——改文案时两处一起改（feast 也是这么做的）。
 */
export function panelText(language = 'zh') {
  if (language === 'en') {
    return {
      places: {
        title: 'Where to go',
        description: 'The twenty places (plus any you add or edit), whether each is open right now, and the trip she is on.',
      },
      book: {
        title: 'Trip book',
        description: 'Every trip she has taken: where she went, what she wandered and bought.',
      },
      shelf: {
        title: 'Shelf',
        description: 'Everything the trips have gathered, grouped by place: what came from where and when, how many times she has been, and what is still left to wander at each place.',
      },
    };
  }
  return {
    places: {
      title: '去哪儿',
      description: '二十处地方（还有你自己加的、改过的）这会儿开没开、人多不多，以及她正在逛的那一趟。',
    },
    book: {
      title: '纪念册',
      description: '她去过的每一趟：逛了什么、买了什么、在哪儿拍了照。',
    },
    shelf: {
      title: '纪念品架',
      description: '这些趟攒下来的东西，按地方归着：哪件是在哪儿哪天拿到的、去过几次、每一处还差什么没逛。',
    },
  };
}

/** WebUI 的配置组；路径必须落在 `worlds.fun.` 段内。 */
export function configGroup(language = 'zh') {
  const t = text(language).config;
  const K = `worlds.${ID}`;
  const advanced = (key) => `${t.advancedPrefix}${t[key]}`;
  return {
    id: `world:${ID}`,
    owner: `world:${ID}`,
    schema: {
      type: 'object',
      title: t.title,
      properties: {
        [`${K}.funOn`]: {
          type: 'boolean',
          title: t.funOn,
          description: t.funOnDesc,
        },
        [`${K}.funAutoOuting`]: {
          type: 'boolean', title: t.funAutoOuting, description: t.funAutoOutingDesc,
        },
        [`${K}.funShareAfter`]: {
          type: 'boolean', title: t.funShareAfter, description: t.funShareAfterDesc,
        },
        [`${K}.funSessionTTLMin`]: {
          type: 'integer', title: advanced('funSessionTTLMin'), description: t.funSessionTTLMinDesc,
          minimum: 15, maximum: 480, 'x-suffix': ' 分钟',
        },
        [`${K}.funTerseReceipts`]: {
          type: 'boolean', title: advanced('funTerseReceipts'), description: t.funTerseReceiptsDesc,
        },
        [`${K}.funPanelNotifyOnGo`]: {
          type: 'boolean', title: advanced('funPanelNotifyOnGo'), description: t.funPanelNotifyOnGoDesc,
        },
        [`${K}.funTasteFromFeast`]: {
          type: 'boolean', title: advanced('funTasteFromFeast'), description: t.funTasteFromFeastDesc,
        },
        [`${K}.funStoryNodeLimit`]: {
          type: 'integer', title: advanced('funStoryNodeLimit'), description: t.funStoryNodeLimitDesc,
          minimum: 0, maximum: Number.MAX_SAFE_INTEGER, 'x-suffix': ' 个节点',
        },
        // 主持方式、接口地址与模型名不在这里出现：它们和 API Key 一起放在
        // 「故事手账 → 设置 → 高级设置」，一处配完。DEFAULTS 里仍保留这三个键，
        // 面板保存走 #saveStorySettings 写回 cfg。
        [`${K}.funStoryImages`]: {
          type: 'boolean', title: advanced('funStoryImages'), description: t.funStoryImagesDesc,
        },
        [`${K}.funStoryAutoImages`]: {
          type: 'boolean', title: advanced('funStoryAutoImages'), description: t.funStoryAutoImagesDesc,
        },
        [`${K}.funStoryAutoImageCadence`]: {
          type: 'string', enum: ['segment', 'step'], title: advanced('funStoryAutoImageCadence'), description: t.funStoryAutoImageCadenceDesc,
        },
        [`${K}.funStoryImageSource`]: {
          type: 'string', title: advanced('funStoryImageSource'), description: t.funStoryImageSourceDesc,
        },
        [`${K}.funStoryTextOn`]: {
          type: 'boolean', title: advanced('funStoryTextOn'), description: t.funStoryTextOnDesc,
          'x-hot': false,
        },
        [`${K}.funStoryAuthorInChat`]: {
          type: 'boolean', title: advanced('funStoryAuthorInChat'), description: t.funStoryAuthorInChatDesc,
          'x-hot': false,
        },
        [`${K}.funStoryEncounters`]: {
          type: 'boolean', title: advanced('funStoryEncounters'), description: t.funStoryEncountersDesc,
        },
        [`${K}.funStoryDirect`]: {
          type: 'boolean', title: advanced('funStoryDirect'), description: t.funStoryDirectDesc,
        },
        [`${K}.funStoryFree`]: {
          type: 'boolean', title: advanced('funStoryFree'), description: t.funStoryFreeDesc,
        },
        [`${K}.funStoryFreeTurns`]: {
          type: 'integer', title: advanced('funStoryFreeTurns'), description: t.funStoryFreeTurnsDesc,
          minimum: 5, maximum: 200, 'x-suffix': ' 回合',
        },
        [`${K}.funAutoSteps`]: {
          type: 'integer', title: advanced('funAutoSteps'), description: t.funAutoStepsDesc,
          minimum: 1, maximum: 200, 'x-suffix': ' 步',
        },
        [`${K}.funAutoCalls`]: {
          type: 'integer', title: advanced('funAutoCalls'), description: t.funAutoCallsDesc,
          minimum: 1, maximum: 120, 'x-suffix': ' 次',
        },
      },
    },
  };
}
