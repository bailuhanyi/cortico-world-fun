# PROJECT_STATE · cortico-world-fun（v0.11.0 · 普通出游精细探索）

- **本版范围**　`v0.11.0` 包含「选一处」「只记收获」、通知开关反馈与主对话拍照提醒。上一正式版 `v0.10.0` 于 2026-12-14 发布，提交为 `51ec10c`。
- **项目目录**：`E:\deep seek\fun-world`
- **本机与后续**　本机 Coo 保留第一小批「选一处」和通知、拍照提示补修。第二小批「只记收获」已通过自动化验证，未在本机 Coo 安装或实机验收。用户暂停原探索路线，下一阶段方向待定。下文保留各阶段当时的记录。
- **记录规则**：严格区分「👤 用户已拍板决策」与「🔧 工人/实现备注」；明确确认的目标和验收结论放在前者，实现细节、自查与命令结果放在后者，不把实现推断写成用户决策。

## 👤 用户已拍板决策

1. 发布准备版本升为 `0.9.2`，更新 `CHANGELOG.md` 与 `PROJECT_STATE.md`，并自跑 `npm.cmd run build:webui`、`npm.cmd test`、`npm.cmd run verify`（已完成）。
2. 跨 World 联动默认关闭：`funShareAfter`（含兼容别名 `funAskReport`）与 `funTasteFromFeast` 默认均为 `false`，不向未安装「鱼的每一天」的用户默认推荐其外部工具。
3. `fun_go` 进门与 `fun_home` 回家回执严格受 `funShareAfter` 控制；已安装联动插件的用户可在设置中按需手动开启。
4. （0.9.3）新增桌宠工具 `fun_place_save`：仅允许新建和编辑用户自建地点（`user-*`），禁止修改内置 20 处预设，不开放删除；支持可选 `setHome: true` 将该地点设为住所。
5. （0.9.3）WebUI 地点册体验优化三项全部实施：支持粘贴 JSON / 地点草稿快速导入（可直接导入或填入新建表单微调）、新建地点勾选「顺便设为住所」、地点详情支持「导出 JSON」。
6. 记录规则：严格区分「👤 用户已拍板决策」与「🔧 工人/实现备注」，不将实现推断写成用户决策。
7. （0.9.4）故事手账 WebUI 全盘体验升级（全部 5 项纳入）：作品库/首页检索与筛选、出游矮屏适配与回底按钮、故事足迹检索与正史筛选、创作区一键模板与导入编辑/预览双页签、样式去重与统一；尚未升版/发包，待验收拍板。
8. （0.9.5）状态机自包含报错改造（故事手账、出门逛街、2D 房间、纪念册与自建地点）+ `ENV_PROMPT.md` 与工具 Schema 减负：保留 `sourceRef` 联动契约并修正归属至 `feast_life_play`，为 `fun_story_act` 补齐可选 `as` 参数，同步更新 `describe.json`。

9. （2026-12-13）重构独立「家」面板的 2D 房间玩法，让鱼自己按时段在家具间活动，人可以随时加入。故事手账首页不在这次改动范围内。
10. （2026-12-13）认可轻量 2.5D 小屋方向，搭配立体房间、独立家具和已有的 2D 鱼立绘。
11. （2026-12-13）改进小屋比例和摆放、家具造型、鱼与家具的接触姿势。先用本机 ComfyUI 试画一张新立绘看效果。
12. （2026-12-13）重新划分职责。「鱼的每一天」负责生活节律、饮食、鱼的家和居家陪伴。「大冒险」保留探索、场所、自定义地点、互动故事、共同决定、旅行手账与收藏。两个 World 独立安装运行，不接入对方私有数据或面板，不解析回执同步，不建立后台服务。可选联动维持默认关闭。
13. （2026-12-13）本窗口只改 fun-world。先做依赖审查和解耦，优先复用现有手账展示收藏。保留 fun_home、住所、未完行程、故事、旧收藏、配置和备份能力，不虚构历史。待另一端接入、具备迁移能力且用户验收并明确确认后，才可移除重复居家功能、资源与依赖。未经授权不提交、不发布、不升版。
14. （2026-12-13）按「探索与故事」方案先实施第一批，完善普通出游完整流程、统一行程恢复入口、修复双人故事跨天收尾权限。鱼的家保持原样，暂不改面板名称。执行构建、测试和 verify，更新本文件，不提交、不发布、不升版。
15. （2026-12-14）用户确认「鱼的每一天」已验收通过，授权正式移除大冒险里的鱼的家，执行第三阶段瘦身。保留旧存档兼容、备份导出和 fun_home，保障出游、故事与收藏。执行构建、测试、verify 与包体对比，更新本文件，不提交、不发布、不升版。

16. （2026-12-14）在本机 Coopanion 安装验收后，用户确认可以升版、提交并准备发布。此次授权范围止于发布准备。
17. （2026-12-14）继续《探索与故事》P1-A 第一小批。在「自己去逛」内查看可选区域，明确选择下一处，可同时买纪念品、记拍照点、记场所支持的吃喝、填备注，查看本次真实事件与收获。确认一次只推进一处。保留随便逛、批量续逛、行程恢复、回家结算、查看和珍藏。
18. （2026-12-14）只改 fun-world。保留现有面板名、聊天工具与 `fun_home`、双人故事权限和旧存档保护。暂不做零移动收获、P1-B、P1-C 或 P2。不操作真实存档，不安装、提交、推送、打标签、升版或发布，后续等用户验收决定。
19. （2026-12-14）用户随后授权将 P1-A 第一小批安装到本机 Coo，由用户实机验收。仅解除第 18 条中的本机安装限制。
20. （2026-12-14）用户反馈「通知她聊一聊」点击后圆圈没有明显变化，难以判断开关是否生效。
21. （2026-12-14）普通出游选择拍照点后，应把生图提示发给主对话，由主对话选择是否生图。不要让主对话以为普通出游面板接管了绘图任务。
22. （2026-12-14）用户在第一小批验收补修后确认「可以了，继续下一批」。
23. （2026-12-14）用户要求先写交接文档，打算换一个开发方向。随后明确要求先将当前成果升版、提交并发布。

## 🔧 工人/实现备注

- **v0.11.0 版本记录（2026-12-14）**
  - 以 `v0.10.0` 为基线，将两批普通出游功能合并到同一小版本。同步包版本、锁文件、更新日志、使用手册和发布说明。发布目标为 GitHub `main`、标签 `v0.11.0` 和 npm `cortico-world-fun@0.11.0`。不随本次发布修改本机 Coo 或用户存档。
  - 升版后重新构建并完成 965/965 项测试，0 失败、0 跳过。`verify`、`verify-tarball`、检查点专项 3/3 和存档专项 9/9 全部通过。
  - `check:publish` 26 项通过、0 失败，唯一警告为未提供市场截图。`npm pack` 预览和实际压缩包摘要一致，54 个文件，压缩后 586,279 字节，展开 1,569,392 字节。实际压缩包的安装形态验证通过。SHA-256 为 `E3A5F51941328CAFF49B043547A39BC2E7BDA8CE38F14B773D35313264DB617C`。

- **普通出游精细探索 · P1-A 第二小批（2026-12-14，未安装，待实机验收）**
  - 按《探索与故事》第 05、09 节的顺序，将「下一批」落实为普通出游独立记录收获。没有启动 P1-B、P1-C 或 P2。下述交互和接口为本轮实现选择。
  - 「自己去逛 → 此刻去逛」进门后可点「只记收获」，至少选一项纪念品、拍照点或场所提供的吃喝。当前营业且有可选项时，即使已逛完所有区域也能记录。确认不会移动、抽取事件或占用下一步。取消不落盘，保存失败保留选择，旧进度失效可重新选择。游逛备注仍随区域保存。
  - 新增普通出游面板方法 `outingCollect`。与 `outingStep` 共用行程、进度、时段、地点版本及整组收获校验，按同趟同类同名去重。拒绝空请求和混传移动、备注或批量参数。串行保存成功后才按偏好通知一次，步数为 0。拍照提示交给主对话自行决定是否生图。聊天 `fun_wander` 省略区域仍可能自动推进，`fun_home` 和故事权限不变。
  - 沿用现有存档字段和容量，未建立新关联。独立收获的时间线保留实际时间，区域和事件留空，回看列在「途中记录（区域未记）」下。回家时纪念品结算一次。分别从 `v0.9.6`、`v0.10.0` 标签取出旧代码，用临时存档验证旧版进门、本版独立拍照和购买、旧版回家、本版重读。直接回家和先后续逛两种路径共 4/4 通过，收藏次数、区域和时间线一致。未操作真实用户存档。
  - 构建通过，`dist/webui.js` 为 367,063 字节。完整测试 965/965（858 项 Node、106 项面板、1 项工具契约），0 失败、0 跳过。覆盖重复提交、并发、聊天抢先记录、保存失败重试、损坏档保护、地点改删、容量上限、故事和跨天恢复。`verify`、`verify-tarball`、`review-checkpoints.mjs` 3/3、`review-state.mjs` 9/9 和 `git diff --check` 通过。
  - 无头 Edge 以 320、375、720 像素宽度加载构建产物，检查海洋馆空表单禁用确认、两项预览、取消焦点返回，均无横向溢出。Coo 内主对话通知尚待实机验证。验收建议先只进门，单独记录水母缸前和鲸鱼挂件，核对 0 处且仍可去水母缸，再选水母缸走 1 处，回家查看时间线和珍藏柜。

- **普通出游精细探索 · P1-A 第一小批（2026-12-14，已安装，用户已确认继续）**
  - 拍照补修已安装，备份为 `E:\Coopanion\data\extensions\vendor\cortico-world-fun.bak-20261214-165208`。本机仅更新 5 个文件，54 个文件哈希均与工作区一致。构建通过，面板 365,498 字节，完整测试 959/959（855 项 Node、103 项面板、1 项契约），verify、模拟组包、存档专项 3/3 和 9/9、差异检查通过。从安装入口用隔离存档与模拟宿主验证水母缸拍照只通知一次，精简游逛和回家均有参数。未重启用户的 Coo，主对话实际收取与自主选择仍待验收。
  - 拍照点保存成功后，随一次 `fun_outing_panel` 通知提供真实拍照点的 `prompt`、场景正名和穿搭。面板区分通知已发送、已关闭和未投递，回家不补发。聊天 `fun_wander` 新增拍照点时直接给主对话参数，`fun_home` 用最后一个拍照点作参考并提示避免重画。精简回执保留完整参数，固定样本的行程正文和新增提示分开测长度。普通出游不发起绘图调用，不新增任务或存档字段。故事手账保留原有独立配图设置。
  - 验收补修「通知她聊一聊」的勾号与「已开启／已关闭」文字，保持原通知时机和配置不变。Edge 在 320、720 像素宽度下按圆圈、标签和状态文字位置点击后，勾号、文字与复选框同步，刷新保留选择。重建后 365,159 字节，完整测试 956/956，verify、模拟组包、存档专项 3/3 和 9/9、差异检查通过。仅替换本机插件的 `dist/webui.js`，旧文件备份在 `E:\Coopanion\data\extensions\vendor\cortico-world-fun.webui-20261214-162845.bak`。已校验新旧哈希和三个面板入口，未重启 Coo，待重启后复验。
  - 本机安装时 Coo 主程序已退出，原插件备份为 `E:\Coopanion\data\extensions\vendor\cortico-world-fun.bak-20261214-160602`。保留原目录联接和配置，从 `node_modules` 入口核对全部 54 个文件的 SHA-256，均与工作区一致。已安装的三个面板入口加载通过，临时存档验证海洋馆选水母缸、触发事件、拒绝重复提交、回家结算单件鲸鱼挂件及单个拍照点、珍藏通过。未操作真实存档。
  - 「自己去逛 → 此刻去逛」分开显示本趟已去数量和现在可选的区域。点区域只展开选择，确认按钮列出目的地与选中的收获。清单来自当前场所，拍照仅记录拍照点，不生成图片，不按名称推断区域绑定。取消选择即可回到随便逛与批量续逛。
  - 面板新增 `outingStep`，复用 `list` 和 `outingPlan` 的只读数据。串行写入时重新核对普通行程、`tripId`、进度戳、地点 ID、日期、时段、营业状态、场所版本、可选区域与全部附带项。缺区域或任一项失效时整步拒绝。`outingGo` 和 `goOuting` 仍拒绝混传单步字段，聊天 `fun_wander` 保留原语义。
  - 在独立的待保存状态上复用游逛、收获、事件筛选与时间线逻辑，原子保存后才替换当前状态，释放串行锁后按通知偏好唤醒主会话。失败保留选择，进度或清单失效时要求重新选择，迟到回执不带到另一趟。沿用单趟同名去重、旧档容量和回家入账规则。每趟最多 30 处、纪念品和拍照点各 12 项、吃喝 20 项，游逛备注限 120 字。未新增存档字段或迁移。
  - `npm.cmd run build:webui` 通过，`dist/webui.js` 为 364,094 字节。`npm.cmd test` 共 955 项通过（853 项 Node、101 项面板、1 项工具契约，较发布基线增加 12 项），0 失败、0 跳过。`npm.cmd run verify` 通过，46 个源文件隔离检查、15 个声明工具、默认 14 个、0 个事件，`describe.json` 一致。`node tools/verify-tarball.mjs` 通过，白名单模拟组包 54 个文件，展开 1525.6 KB。`git diff --check` 通过。
  - 临时存档独立专项 `review-checkpoints.mjs` 3/3、`review-state.mjs` 9/9。分别从 `v0.9.6`、`v0.10.0` 标签提取旧版代码，实测旧版进门和游逛、本版选水母缸并记录拍照点和鲸鱼挂件、旧版重启续逛并回家、本版再次回读，两组均通过。覆盖损坏档原字节保护、保存失败重试、重复与并发、聊天抢先操作、时段切换、地点改删、双人故事及跨天恢复。未读取真实用户存档。
  - 无头 Edge 在 320、375、720 像素宽容器中加载构建产物，长地点名和长收获名称没有造成横向溢出，选择区域后焦点保留。Coo 宿主内的实际布局、键盘操作及主会话通知仍待验收。建议海洋馆营业时段只进门，选择水母缸、鲸鱼挂件和水母缸前，再确认回家、查看并珍藏，重启后核对手账和珍藏柜。吃喝可在咖啡店另测。

- **v0.10.0 正式发布补记（2026-12-14）**
  - 据用户确认和发布后交接，GitHub `main` 与远程标签 `v0.10.0` 已指向 `51ec10c044a29c24135e45d236ef971cc55e6d50`，npm `latest` 当时为 `0.10.0`，`dist.shasum` 为 `b8a1ec7f4014555fb249a08ddc12478f01f2c5b9`。本轮核对本地 `HEAD`、`origin/main` 和标签提交一致。下方发布准备记录仅反映发布前的状态。

- **v0.10.0 发布准备（2026-12-14）**
  - 本次移除独立小屋并调整出游、故事和手账流程，开发侧选择次版本 `0.10.0`。同步包元数据、锁文件、更新日志、README、用户手册与发布说明。自由故事自然收尾的既有改动按验收时原文单独提交于 `116c011`。
  - 本机 Coopanion 仍为原先安装的 v0.9.6 标记验收包。对比两份 tgz 的解包文件，差异仅为 `package.json`、`README.md`、`CHANGELOG.md`、`PUBLISHING.md`。源码、三个面板的构建产物、素材和工具声明逐文件一致。此次未改动宿主或真实存档。
  - `npm run build:webui`、`npm test`（846 项 Node 测试、96 项面板检查、1 项工具契约检查，共 943 项，0 失败、0 跳过）、`npm run verify` 和 `node tools/verify-tarball.mjs` 通过。检查点 3/3 与存档保护 9/9 均在源码和实际解包代码上通过。
  - `npm run check:publish` 返回 26 项通过、0 项失败、1 项警告（未配置市场截图）。npm 查询确认 `0.10.0` 尚未占用。实际发布前应再核对版本占用情况。
  - `npm pack` 与 dry-run 的完整性摘要一致。`cortico-world-fun-0.10.0.tgz` 含 54 个文件，压缩 580,938 字节，展开 1,554,078 字节。`node tools/verify-published.mjs --file` 通过，涵盖 22 处预设地点、工具声明与默认开关、出门到回家、纪念品、三个面板的取数与加载。
  - 升级时保留 `fun/`。旧房间备份仅含图片引用，需一并保留 `fun/home/art/` 原图。`fun_home` 仍负责结束出游，两个 World 独立运行。

- **故事检查点与触发记录补修（2026-12-14，开发实现与自查）**
  - `src/state.js` 在读取故事和检查点时共用导演备注处理。分支只继承所选检查点当时的备注，后续修改或清空不影响旧检查点。旧档若已丢失某一步的备注，不用当前备注回填。
  - `src/story-packs.js` 增加存档进度检查，当前及未完行程、历史记录和检查点共用。旧档可缺少 `triggered`，空数组可正常读取。值为非数组或含无效节点 ID 时报告具体字段路径，进入现有只读保护。验证了查询、写入、清空与退出均保留损坏档原字节，旧房间备份仍可独立导出。
  - 自定义故事的节点上限可调，读取触发记录时去掉固定 16 项的截断。用 18 节点故事逐步序列化再读取，修复前只留下 16 项，修复后保留全部 18 项并能解锁第 17 个节点对应的资料。已被旧版本截掉的记录无法凭空恢复。
  - `test/story-panel.test.mjs`、`test/state.test.mjs` 与 `test/world.test.mjs` 新增 5 项回归。先复现失败，修复后定向测试分别通过 32、59、117 项。两组外部专项 `review-checkpoints.mjs` 3/3、`review-state.mjs` 9/9，另以实际 tgz 解包后的代码复跑通过，检查点样本使用仓库内测试夹具。
  - 构建、npm test（846 项 Node 测试、96 项面板检查、1 项工具契约检查，共 943 项，0 失败、0 跳过）、verify、verify-tarball 和 git diff --check 通过。本地 npm pack 与 dry-run 完整性摘要一致。54 个文件，压缩 580,174 字节（比补修前增加 345 字节），展开 1,552,230 字节。WebUI 构建产物为 360,744 字节，哈希未变。未在 Coopanion 宿主中实机验证。

- **探索与故事 · 第四阶段复核补修（2026-12-14，开发实现与自查，待实机验收）**
  - **Step 1（TDD 回归测试）**：按复核文档 `第四阶段复核-存档保护补修.md` 与 `review-state.mjs`（修复前基线 3/9 通过、6/9 失败），在 4 个测试文件补齐 37 项正式用例（含损坏子字段与合法对照）：
    - `test/story-text.test.mjs`：双人故事 `session.storyRun.participation` 损坏（`42`）不降级为 solo 归档，原档字节不变 + 合法 `"duo"` 对照。
    - `test/story-panel.test.mjs`：真实 fork 支线 `trips[].storyRun.canonical` 损坏（`"false"`）不污染 `storyCanon` 且原档字节不变 + 合法 `false` 对照。
    - `test/state.test.mjs`：26 项子字段损坏用例（含精确字段路径断言）与合法旧档缺省 / `null` 时间戳 / 30 天过期 `storyReceipts` 对照。
    - `test/world.test.mjs`：5 项端到端损坏子字段用例（含有效旧房间 `exportRoom` 独立成功）与过期 `storyReceipts` + 跨天 `session→draft` 合法对照。
  - **Step 2（`src/state.js` 的 `inspectStateFile` 增量补强，保持 `normalizeState` 内存容错不变）**：
    - 补齐 `notices`、`storyRun`（`participation`/`canonical`/`seq`/`freeCalls`/`autoplay`/`budget`/`dmBudget`/`authorNote`/`forkToken`/字符串字段与 `checkpoints[i]` 含 `progress`/`events`/`visited`/`choices`/`timeline`/`budget`/`pendingChoice`/`seq`/`at`）、`free`（`turn`/`turnBase`/`segment`/`redo`/`facts`/`flags`/`counters`/`summary`/`ended` 与 `log[i]` 含 `actions`）、`trip`（`enteredAt`/`leftAt`/`lastAt`/`pausedMs`/`sequence`/`visitCount`/`routeOrder`/`favorite`/`auto`/`timelineTruncated`/`leftDay`/字符串字段、`visited`/`ate`/`choices`/`timeline`/`pendingChoice`）、`collection[i]`（`times`/时间戳/日期/字符串）、`exploration[i]`（`visits`/`lastSequence`/日期/`areaCounts` 键值）、`route`/`routes[i]`、`wishes[i]`、`trash[i]`、`party[i].tag` 与 `storyReceipts[i]`（严格校验结构，不检查 7 天过期以放行正常过期裁剪）全部 12 组子字段校验，损坏统一进入既有 `#stateError` 只读保护并报精确字段路径、不覆写原档字节。
    - 放行旧版合法缺字段、`timeline[i].at === null`、`route.startedAt === null`、`pendingChoice.jointResolution === null`、空串日期/`completedAt`、超 7 天但结构合法的 `storyReceipts` 与跨天 `session→draft`。
  - **Step 3（最终复验结果，工作区 `E:\deep seek\fun-world`，维持 `v0.9.6`，未提交/未发布/未升版）**：
    - **外部 9 项独立复核脚本（单独统计，不与项目内置测试混计）**：`node "C:\Users\asus\Documents\Codex\2026-12-13\e-deep-seek-fun-world-project\outputs\review-state.mjs"`：**9/9 通过（0 失败、0 跳过，退出码 0）**（修复前 3/9 通过、6/9 失败）。
    - **`npm.cmd run build:webui`**：退出码 0，`dist/webui.js` 为 `360,744` 字节（较补修前 `360,744` 字节持平，较第三阶段基线 `355,387` 字节 `+5,357` 字节）。
    - **`npm.cmd test`**（全部 41 个测试脚本，含 `pretest` 2 个 + `test` 39 个）：共 **938 项通过（841 项 Node 测试 + 96 项面板检查 + 1 项工具契约检查），0 失败、0 跳过**（较首轮 901 项净增 +37 项）。注：沙箱内全量 `npm.cmd test` 在末条跑完后出现壳进程驻留，单独直跑 `node test/compat-0.8.test.mjs` 退出码 `0`（3/3 通过）；另定向单跑 `state.test.mjs`（57/57）、`world.test.mjs`（115/115）、`story-text.test.mjs`（49/49）、`story-panel.test.mjs`（31/31）全部 0 失败。
    - **`npm.cmd run verify`**：退出码 0（`check-webui`、`fix-ps1-bom`、`check-prompt`、`check-isolation` 46 个源文件、`smoke`、`make-describe --check` 全部通过；15 个工具声明、默认 14 个、0 事件、`describe.json` 一致）。
    - **`node tools/verify-tarball.mjs`**：退出码 0（54 个文件、解包 1515.2 KB、安装形态加载、三面板挂载、14 个默认可见工具、空目录启动全通过）。
    - **`npm.cmd pack --dry-run --ignore-scripts --json --cache "E:\deep seek\.npm-cache"`**：退出码 0，54 个文件，压缩 `579,829` 字节（较首轮 `575,963` 字节 `+3,866` 字节，较第三阶段基线 `571,073` 字节 `+8,756` 字节），展开 `1,551,560` 字节（较首轮 `1,534,558` 字节 `+17,002` 字节，较第三阶段基线 `1,511,371` 字节）。
    - **`git diff --check`**：退出码 0；保护边界核对通过：`src/story-free.js` SHA-256 = `25A3B8259D4E01E101D4BAE11405983EA58CA6FC23796F0A77BFD1F552D84A35`、`test/story-free.test.mjs` SHA-256 = `F517B81E64D94877632CA18985A8B90AE9790301BFF5054DEBE1F9746F0B2E88` 均未改动；未跟踪文件 `src/outing-summary.js`、`src/room-compat.js`、`webui/room-backup.js`、`test/room-compat.test.mjs` 与 3 个 `fun-world-story-*` 目录均原样保留。
  - **仍待实机验收**：自动化仅使用临时隔离存档与 DOM 测试桩，仍需在真实 Coopanion 宿主中实测三面板窄屏与键盘切换、页签切换刷新与草稿保护、普通出游行程唤醒、旧房间备份下载落盘与独立复制 JSON、以及外部模型/生图服务联调。

- **探索与故事 · 第四阶段回归修复（2026-12-14，开发实现与自查，待实机验收）**
  - **P1 数据保护与清空说明**：
    - `src/state.js` 新增纯函数 `inspectStateFile(raw)`，区分合法旧档缺省字段（v0.1–v0.8 缺失新字段、旧普通岔路 `pendingChoice`、`exploration.places` 等）与已存在但类型错误/会被归一化静默丢弃的关键字段（缺 `placeId` 的行程、非数组 `collection`、损坏的 `keepsakeTrips`/`exploration`/`storyCanon`/`wishes`/`trash`/`session`/`draft`/`route`/`routes`/`party`/`storyReceipts`/`storyProgress`/`storyRun`）。
    - `src/world.js` 与 `src/story-runtime.js` 接入只读保护：部分损坏的 `state.json` 在加载时进入 `#stateError`（给出具体损坏字段并保留原文件），启动、查询（`fun_journal`、`fun_story_current`、`fun_story_recap`、`journal`/`book`/`shelf` 面板、`places/history`、`story/status`）、工具/面板写入、存储 `clear()` 与 `stop()` 均不覆盖原文件字节；`journal/exportRoom` 旧房间独立导出继续可用。
    - `src/config.js`（中英文 `storage.note`）、`用户手册.md`（§15/§17）与 `README.md` 统一清空告知，保留既有清空范围，列明会重置整份 `state.json`（进行中/未完行程、近期与珍藏行程、长期收藏账本、探索记录、故事进度/正史/足迹、回忆回收站、小队名单与旧心愿）以及保留的独立文件（`venues.json`、`stories.json`、`story-secrets.json`、`story-images/`、`home/`），并注明完整备份 `fun/` 目录方法与旧房间 JSON 无法恢复行程/收藏。
  - **P2 面板、旧房间备份、工具与联动开关**：
    - `webui/story/panel.js` 首页与顶栏统一按 `snapshot.current` 区分普通出游进行中/未完、故事进行中/暂停、旧联程待续与空闲在家；保留 `home-day` 住所插画，不再在普通出游中误报「此刻 · 在家」或邀请出发。
    - `webui/webui.js` 与 `webui/places/webui.js` 为合并面板页签切换增加按需被动刷新（`mergedPanel` 保留子页句柄与 `refresh`），地点册刷新保护新建/编辑/封面/设置/迁入与粘贴草稿及筛选条件；行程手账与珍藏柜补充手动刷新按钮、60 秒后台轮询、单调序列防串读与筛选/展开状态保持。
    - `src/room-compat.js` 用严格深比较 `sameRoomValue` 替代键序敏感的 `JSON.stringify` 比对，忽略 JSON 对象键顺序同时保持未知版本、多余/缺失字段、有损值和数组顺序的严格拒绝，并保持 `artRefs` 规范顺序。
    - `webui/room-backup.js` 保留「导出房间备份」下载按钮并新增独立「显示／复制 JSON」入口，即使宿主静默拦截下载也可查看并复制 format 1 JSON。
    - `src/outing-service.js` 在 `fun_wander` 入口拒绝已下线的 `choiceId`/`optionId` 参数且不推进行程、不落盘；`src/world.js` `#selfGoBlock()` 独立判断 `funAutoOuting` 与 `funShareAfter`，仅两者均开启时才附加 `feast_life_play` 提醒。
  - **P3 摘要去重、文档核对与安装脚本**：
    - `src/journal-service.js` 对跨天草稿的 `已有记录：` 去重，保留 `tripId`/`draftId` 操作提示。
    - 核对并更新 `用户手册.md`、`README.md` 与 `src/config.js`：移除旧 `fun_wander({choiceId,optionId})` 示例、补齐 `fun_place_save`、`fun_journal` 珍藏参数（`id`+`keep`）与 `fun_story_act` 的 `intent:"auto"`、列出全部内置 9 篇故事（4 篇选项 + 5 篇自由）、修正真实入口路径（「故事手账 → 编写故事」「故事手账 → 故事足迹」）、修正 `funOn` 动态提示词说明、区分自动配图默认 `segment` 与 `step` 节奏，并在 `README.md` 标注 npm 包不含手册与仓库获取入口。
    - `install.ps1` 排除名单补充 `fun-world-story-*` 测试临时目录（保留工作区已有 3 个目录未删），已核验 UTF-8 BOM。
  - **最终验证结果（工作区 `E:\deep seek\fun-world`，版本维持 `0.9.6`，未提交/未发布/未升版）**：
    - `npm.cmd run build:webui`：通过，`dist/webui.js` 为 `360,744` 字节（基线 `355,387` 字节，+5,357 字节）。
    - `npm.cmd test`：全部 41 个测试脚本（含 `pretest` 与 `test`，含 `compat-0.8.test.mjs` 3/3 历史回退）共 **901 项通过（804 项 Node 测试 + 96 项面板检查 + 1 项工具契约检查），0 失败、0 跳过**（对比基线 852 项，净增 +49 项回归测试）。注：沙箱内 `npm.cmd test` 在末条测试全部通过后出现 npm 进程退出驻留，单独直跑 `node test/compat-0.8.test.mjs` 退出码 0（3/3 通过）。
    - `npm.cmd run verify`（`check-webui`、`fix-ps1-bom`、`check-prompt`、`check-isolation`、`smoke`、`make-describe --check`）：全部通过，15 个工具声明（默认 14 个）、0 事件、`describe.json` 一致。
    - `node tools/verify-tarball.mjs`：通过（54 个文件、安装形态加载、三面板挂载、旧房间按需加载与空目录启动均通过）。
    - `npm.cmd pack --dry-run --ignore-scripts --json --cache "E:\deep seek\.npm-cache"`：54 个文件，压缩 `575,963` 字节（基线 `571,073` 字节，+4,890 字节），展开 `1,534,558` 字节（基线 `1,511,371` 字节）。
    - `git diff --check` 通过；`src/story-free.js` 与 `test/story-free.test.mjs` 的 SHA-256 与接手前一致；未跟踪文件 `src/outing-summary.js`、`src/room-compat.js`、`webui/room-backup.js`、`test/room-compat.test.mjs` 及 3 个 `fun-world-story-*` 目录均原样保留。
  - **仍待实机验收**：自动化仅使用临时隔离数据与 DOM 测试桩，仍需在真实 Coopanion 宿主中实测三面板窄屏与键盘切换、页签切换刷新与草稿保护、普通出游行程唤醒、旧房间备份下载落盘与独立复制 JSON、以及外部模型/生图服务联调。

- **探索与故事 · 第三阶段瘦身（2026-12-14，开发实现与自查）**
  - 面板保留「自己去逛」「故事手账」「回忆手账」，名称不变。移除家面板、独立作息、娱乐与家具运行逻辑、房间工具 fun_home_room、相关设置和提示词、背景与立绘、生成脚本及 Three.js 依赖。工具声明共 15 项，默认可见 14 项。保留住所地点、故事场景 home-day、fun_home、行程恢复、手账与珍藏柜。新出游不再读写旧房间心愿，已有心愿记录和历史明信片继续保留。
  - 「回忆手账 → 旧房间备份 → 导出房间备份」按需加载 src/room-compat.js。仅读取 v1–v4 旧档，沿用 format 1 导出可读快照与图片引用，原图需连同 fun/home/art/ 单独保存。坏房档拒绝导出并保留原件，缺图或快照不可读会提示。无房档和快照时返回 NO_ROOM，不创建房间。未写入用户存档，未建立跨 World 依赖。
  - 使用改动前源码在临时目录生成带图片和快照的 v3、v4 样本，核对新旧导出内容一致，配合原图交给旧版导入器均可恢复。另测 v1、v2、仅快照、坏档和缺图。src/story-free.js 与 test/story-free.test.mjs 的 SHA-256 与本轮开始时一致。
  - 在本轮修改前后的工作区分别运行 npm.cmd pack --dry-run --ignore-scripts --json。基线包含未提交的立体小屋，未取线上包。压缩包 2,119,040 → 571,073 字节（减少 73.05%），展开 3,609,994 → 1,511,371 字节（减少 58.13%），文件 68 → 54 个。dist/webui.js 从 1,206,662 降至 355,387 字节（减少 70.55%）。
  - 本机 Node 独立进程交替加载新旧 WebUI 单文件各 9 次，加载耗时中位数 76.83 → 25.69 毫秒，GC 后堆占用增量中位数 6,455 → 2,499 KiB。此项只测模块加载，未在 Coopanion 实机测首屏和交互。
  - 最终验证通过。npm.cmd run build:webui、npm.cmd test（758 项 Node 测试、93 项面板检查及 1 项工具契约检查，共 852 项）、npm.cmd run verify、node tools/verify-tarball.mjs、git diff --check 均通过。安装形态验证覆盖三面板挂载、旧房间导出按需加载、工具声明与空目录启动。

- **探索与故事 · 第一批（2026-12-13，开发实现，待用户体验验收）**
  - 「自己去逛 → 此刻去逛」的顶部与详情按钮显示实际步数。1 步只进门，2–8 步进门并批量逛，续逛 1–8 处。普通行程可在面板确认回家，未完行程可恢复或按已有记录收好。结算卡从回忆手账读取已归档 ID 对应的详情，可直接回看时间线和珍藏。保留聊天 fun_home 和原有心愿处理。面板结算不发送聊天或图片委派请求。
  - 新增 `src/outing-summary.js`，从现有行程、未完记录和旧联程生成只读指引，供出游、故事与行程手账使用。保留跨日且超时才暂停的判定。跨面板使用现有名称指路，未假设宿主提供直接跳转。未建第二份状态，未改变存档结构。
  - 普通面板收尾和恢复在串行队列中校验类型、行程 ID 与面板传来的进度戳。普通入口及旧别名拒绝处理故事。故事在「故事手账 → 出游」显式恢复，覆盖已有待选项、两席投票和自由模式。未完双人故事拒绝普通出游、fun_home、文字 close 和鱼代收尾。用户可在故事面板确认提前结束。保留进行中故事既有的文字确认与轮次规则。
  - 本批没有修改「家」的实现、素材、依赖或面板名。保留工作区原有修改，`src/story-free.js` 与 `test/story-free.test.mjs` 哈希未变。同步更新用户手册与 dist/webui.js。指定区域、单独购买或拍照等面板操作仍属后续批次。
  - **开发验证** `npm.cmd run build:webui`、`npm.cmd test`（898 + 95 + 1 共 994 项）、`npm.cmd run verify` 均通过。四面板单文件加载、提示词、隔离、smoke 和 describe 校验通过，16 个工具、0 个事件。测试覆盖普通进门与续逛、确认与取消、结算珍藏、空行程与写失败、并发与过期请求、双人选项投票跨天保留、显式结束不补票、自由故事恢复。使用临时数据与面板测试环境，未在 Coopanion 真机宿主中验收。

- **探索与故事 · 迁移准备（2026-12-13）**
  - 见 [功能归属表与迁移影响清单](docs/鱼的家迁移影响清单-20261213.md)。11 月同步提案仅作历史参考。未接入分层预览，未修改另一项目。保留现有四面板、十张立绘、Three.js、原版导入导出和快照。启动前已有的 `src/story-free.js`、`test/story-free.test.mjs` 经哈希比对保持不变。
  - `src/room-compat.js` 提供小心愿与房间导出。出游和故事结算共用 `OutingService.homeTool`。先保存行程，再按心愿读取时的 revision 清除，写失败不会把已结算行程报成失败。补齐房间面板 setWish、setKeepsakeSlots 写方法。旧 wishes[] 保留。
  - 手账、工具和摆件共用长期账本。无账本时合并近期和珍藏行程，按 ID 去重并排除非正史。回忆手账的珍藏柜新增名称、地点、故事搜索与实际购买时间展示。未增加藏品图片、描述或单件星标字段。房间内摆件不产生收藏。
  - 手账底部和「家」共用 format 1 导出，提示缺图与读不了的快照。保留 artRefs 和快照图片引用，不含图片字节。禁止用覆盖导入替换损坏房档或损坏快照。已更新用户手册的导航、收藏、心愿、联动和备份说明。
  - **开发验证** 首轮全量测试暴露 HomeService 独立构造缺少房间实例，已补回 getDataDir 兼容路径。专项 179/179，重跑 `npm.cmd run build:webui`、`npm.cmd test`（896 + 90 + 1 共 987 项）、`npm.cmd run verify` 和 `git diff --check` 通过。提示词、隔离、smoke 与 describe 一致性通过，16 个工具声明、默认 15 个、0 事件。包体 dry-run 压缩 2,116,044 字节、解包 3,601,261 字节，67 个文件。
  - **兼容验证** 使用 Git 标签 v0.9.6 的房间代码和临时数据，验证 v3 房间、图片和快照从新手账导出后由新旧版本还原。v4 在当前工作区往返验证。模拟房间面板与心愿写入异常，回家结算一次，房间原文件不变。
  - **仍待验收** 未在 Coo 宿主中实测交互和下载，未验证另一端接收能力。移除面板、作息、模型、资源、提示词与依赖及其后的运行性能复测均未执行。

- **鱼的家 · 家具和姿势调整（2026-12-13）**
  - 修改初始摆放和窗户位置，保留原有占地、旋转规则与 v4 存档。鱼按家具朝向寻找操作侧，目标被挡时改走附近可达位置。调整书柜层板、床品、坐垫、窗帘、茶几和料理台。窗边、床上和沙发分别有不同站位或姿势，睡觉时被子盖在立绘前面。移动仍沿用 2D 立绘。
  - 本机 ComfyUI 使用 Anima Turbo GGUF 和种子 761250 试画捧杯立绘。仅在独立试玩页的 08:00 窗边提供对比，未替换内置角色图，插件没有新增生图依赖。
  - 房间专项测试 119/119。原项目构建、全量测试和 verify 通过。浏览器检查了六个时段、窄屏、家具旋转保存、看云互动和立绘对比。未在 Coo 宿主实机验收，未发版。

- **鱼的家 · 立体小屋初版（2026-12-13）**
  - `webui/home/house-art.js` 用几何体生成七件可移动家具、窗外海景和分时光线。`diorama.js` 控制镜头、立绘遮挡、移动与资源释放。`house-panel.js` 支持点击家具固定活动、点击鱼加入、拖动和旋转家具。镜头仅在小屋开口一侧转动，移动沿用现有立绘，没有新增逐帧步行动画。
  - `src/home-layout.js` 提供家具占地、布局校验和网格寻路。通过 `saveFurniture` 和房间 revision 保存。查看场景不升级旧档，保存自定义布局才写 v4。导入导出、快照均带布局。回退旧版前应先备份，再保存初始家具布局。
  - Three.js 0.180.0 是构建依赖，许可证随单文件面板内嵌。无 WebGL 2 时使用平面房间。已有自定义场景、站位或摆件的房间优先保留平面视图。两种视图共用活动、立绘和陪伴互动，原背景、画架、热点和纪念品在平面房间查看。
  - 浏览器试玩核对了宽窄视图、家具拖放与旋转、昼夜、遮挡、点击共读、镜头和视图切换。未在 Coo 宿主实机验收。
  - 最终原项目执行 `npm.cmd run build:webui`、`npm.cmd test`、`npm.cmd run verify`、`git diff --check` 全部通过。房间专项测试 118/118。对构建完成的产物执行 `npm.cmd pack --dry-run --ignore-scripts --json`，压缩包 2,107,197 字节，解包 3,576,389 字节。相较本轮立体化前增加 116,987 字节。

- **鱼的家 · 日常陪伴第一版（2026-12-13）**
  - `src/home-room.js` 和 `src/home-service.js` 沿用原有六段作息，按宿主时区返回当前活动与下一站。面板每分钟检查一次，同步立绘、位置和光线。新增 `followRoutine` 单独解除手动固定，保留布置、备注、计划、心愿和图片。
  - `webui/home/together.js` 负责十种活动的分支对话、猜拳和抽牌。`companion.js` 负责房间标签和陪伴操作。点鱼、标签或邀请按钮即可加入。回合只放在面板内存里，换活动、外出或关闭面板即结束，不推进故事或写入行程。
  - `webui/home/layout.js` 调整内置房间宽窄站位。家具仍是背景插画的一部分，按时段切换站位。自定义背景或当前活动有自定站位时隐藏预设标签。同步更新 `用户手册.md` 与 `dist/webui.js`。
  - **自查** 在原项目执行 `npm.cmd run build:webui`、`npm.cmd test`、`npm.cmd run verify` 和 `git diff --check`，均通过。房间面板测试 68/68，含新增 4 项。用离线试玩页检查了宽窄布局、点击加入、猜拳计分及恢复随时段。尚未在 Coo 宿主中实机验收。

- **0.9.5 状态机自包含报错与减负（2026-12-06）**：
  - [src/ENV_PROMPT.md](file:///E:/deep%20seek/fun-world/src/ENV_PROMPT.md)、[src/world-decls.js](file:///E:/deep%20seek/fun-world/src/world-decls.js)、[describe.json](file:///E:/deep%20seek/fun-world/describe.json)：`ENV_PROMPT.md` 从 996 字符降至 661 字符（减负 ~34%），保留全部契约守卫锚点并将 `sourceRef` 明确归位至 `feast_life_play`；`fun_home_room` 10 种活动收口至 `activity.enum`，`fun_wander.consume` 改为中立描述，`fun_story_act` 补齐可选 `as: 'owner' | 'fish'` 并移除 `stamp` 中“变了重读，别猜”。
  - [src/story-runtime.js](file:///E:/deep%20seek/fun-world/src/story-runtime.js)、[src/story-panel.js](file:///E:/deep%20seek/fun-world/src/story-panel.js)、[src/world.js](file:///E:/deep%20seek/fun-world/src/world.js)：打通 `commitStoryAction`、文字入口、面板自由模式 `say` 与 `world.js` 四层错误包装；所有故事拒绝/过期/冲突回执在 `text` JSON 中附带白名单裁剪的 `current`（禁用 `autoImage` 副作用）与 `nextActions`（严格区分聊天工具/面板操作/需用户确认）。
  - [src/outing-service.js](file:///E:/deep%20seek/fun-world/src/outing-service.js)、[src/home-service.js](file:///E:/deep seek/fun-world/src/home-service.js)、[src/journal-service.js](file:///E:/deep%20seek/fun-world/src/journal-service.js)、[src/place-service.js](file:///E:/deep%20seek/fun-world/src/place-service.js)：`fun_home_room` 清除 3 处残留的 `fun_home_state` 幽灵工具名；`fun_go` / `fun_wander` / `fun_home` / `fun_journal` / `fun_place_save` 报错附带当前真实位置/进度/合法选项与下一步参数（不改正常成功回执）。
  - **独立集成验收（2026-12-06，对齐 `test/world.test.mjs:566` 断言后）**：`npm.cmd run verify`（`check-webui`、`fix-ps1-bom`、`check-prompt`、`check-isolation`、`smoke`、`make-describe --check`）全部通过；`npm.cmd test` 链跑至末尾 `compat-0.8.test.mjs`（3/3）零失败通过。

- **0.9.4 故事手账面板（`webui/story/`）**：
  - [webui/story/panel.js](file:///E:/deep%20seek/fun-world/webui/story/panel.js)：新增作品库关键词搜索与「选项式 / 自由叙事 / 可立即游玩」筛选胶囊、明确作品库与已收录故事包分区、首页优先展示可游玩故事；出游页补充历史区「回到底部」快捷按钮、非出游页隐藏「沉浸」按钮；故事足迹新增关键词搜索与「仅正史」筛选，并区分「鱼选择 / 你选择」徽章。
  - [webui/story/styles.js](file:///E:/deep%20seek/fun-world/webui/story/styles.js)：修复 `max-height:860px` 下 `.sw-play-strip` 直接隐藏的问题（改为 `48px` 紧凑矮条并保留 `.sw-play-context`），并清理重复的 `.sw-settings-*` CSS 规则。
  - [webui/story/webui.test.mjs](file:///E:/deep%20seek/fun-world/webui/story/webui.test.mjs)：补充 5 项新交互单测，63 项全部通过。
- **0.9.4 故事创作与作品包（`webui/stories.js`）**：
  - [webui/stories.js](file:///E:/deep%20seek/fun-world/webui/stories.js)：新增「单人选项短篇」「双人共决小品」「自由叙事模板」一键填入（含脏表单 `confirm` 保护）、字段实时字数统计与绑定地点行内提示、JSON 导入区「编辑 / 预览」双页签（解析标题/模式/节点数/地点匹配状态），并对齐 `.sw` 纸张视觉变量。
  - [test/panels.test.mjs](file:///E:/deep%20seek/fun-world/test/panels.test.mjs)：新增创作区模板、字数统计与导入预览单测，88/88 通过。
- **独立集成验收（2026-12-05）**：`npm.cmd run build:webui`（`dist/webui.js 797.3kb`）、`node webui/story/webui.test.mjs`（63/63）、`node test/panels.test.mjs`（88/88）、`npm.cmd run verify` 均通过；`npm test` 链跑至末尾 `compat-0.8.test.mjs`（3/3）均通过。

- **0.9.3 后端（`fun_place_save`）**：
  - [src/world-decls.js](file:///E:/deep%20seek/fun-world/src/world-decls.js) 与 [describe.json](file:///E:/deep%20seek/fun-world/describe.json) 新增 `fun_place_save` 声明（共 16 个声明、默认 15 个运行时工具）。
  - [src/place-service.js](file:///E:/deep%20seek/fun-world/src/place-service.js) 新增 `savePlaceTool(args)`，[src/world.js](file:///E:/deep%20seek/fun-world/src/world.js) 接入路由：仅允许新建 `user-*` 与编辑已有自建地点，拒绝预设 ID、删除及越界字段，复用 `PlaceLibrary` / `place-transfer` 校验与 `bumpCache()`，支持 `setHome: true`；[src/ENV_PROMPT.md](file:///E:/deep%20seek/fun-world/src/ENV_PROMPT.md) 已补充一行为界说明。
  - [tools/smoke.mjs](file:///E:/deep%20seek/fun-world/tools/smoke.mjs) 同步默认工具数断言（14→15，关文字通道 8→9）。
- **0.9.3 前端（地点册体验优化）**：
  - [webui/places/webui.js](file:///E:/deep%20seek/fun-world/webui/places/webui.js) 与 [webui/places/styles.js](file:///E:/deep%20seek/fun-world/webui/places/styles.js) 新增「粘贴导入」面板（兼容 `little-world` 地点卡 JSON、单个地点或 `{ place }`，支持直接导入或填入新建表单微调）、新建表单「顺便设为住所」复选框、详情页「导出 JSON」按钮。
- **0.9.3 体验反馈修复（3 项）**：
  - [src/outing-service.js](file:///E:/deep%20seek/fun-world/src/outing-service.js#L104-L115)：`fun_places` 详细推荐行新增当前时段首句样子摘要（去地名前缀，限 60 字），`fun_places now` 保持精简。
  - [src/venues.js](file:///E:/deep%20seek/fun-world/src/venues.js#L147-L152)：漫展（`con`）补齐 `food: { verb: '喝', label: '展馆餐饮区', items: ['瓶装水', '冰美式', '热奶茶', '运动饮料'] }`，支持原地饮用、不写味道、不依赖其他 World。
  - [src/outing-service.js](file:///E:/deep%20seek/fun-world/src/outing-service.js#L619-L625)：`fun_home` 非精简回执在买回纪念品后补齐收尾去向说明（收进纪念册，`fun_journal view:"shelf"` 查看或「鱼的家」摆件槽位展示）。
- **0.9.3 七项功能与 UI 优化**：
  - [src/venues.js](file:///E:/deep%20seek/fun-world/src/venues.js)：补齐 `amusement`、`templefair`、`cinema`、`zoo`、`catcafe` 的 `food` 品类（不含味道词）；同步更新 [test/fixtures/outing-receipts.json](file:///E:/deep%20seek/fun-world/test/fixtures/outing-receipts.json) 中游乐场进门回执夹具。
  - [src/place-service.js](file:///E:/deep%20seek/fun-world/src/place-service.js)：`decoratePlaces()` 为被覆盖预设附加轻量 `overrideDiff`（字段、原值、覆盖值）。
  - [webui/places/helpers.js](file:///E:/deep%20seek/fun-world/webui/places/helpers.js)、[webui/places/webui.js](file:///E:/deep%20seek/fun-world/webui/places/webui.js)、[webui/places/styles.js](file:///E:/deep%20seek/fun-world/webui/places/styles.js)：新增新建「地点模板」（居家小屋/街角小店/户外去处）、详情折叠「查看改动（Diff）」、粘贴导入「编辑 / 预览」双页签、工具栏 4 个快捷筛选胶囊、以及 `name`/`desc`/`style` 实时字数与方向词行内校验。
  - [webui/home/webui.js](file:///E:/deep%20seek/fun-world/webui/home/webui.js)、[webui/home/styles.js](file:///E:/deep%20seek/fun-world/webui/home/styles.js)：`.fhm-hud` 联动展示 `snapshot.place` 当前住所名与宿主哈希跳转链接。
- **独立验收结果（2026-12-05，工作目录 `E:\deep seek\fun-world`）**：
  - `npm.cmd run build:webui`：通过（`dist/webui.js 783.1kb`）。
  - `npm.cmd run verify`：通过（`check-webui`、`fix-ps1-bom`、`check-prompt`、`check-isolation`、`smoke`、`make-describe --check` 全部通过）。
  - `node test/world.test.mjs`：100/100；`node test/venues.test.mjs`：15/15；`node test/place-library.test.mjs`：16/16；`node webui/places/webui.test.mjs`：26/26；`node webui/home/webui.test.mjs`：64/64；`node test/frontend-home-usability.test.mjs`：37/37。
  - 尚未修改 `package.json` 版本号/写 `0.9.3` `CHANGELOG.md`，也未提交 git 或打包发布，待用户验收拍板。

## 验证命令（在 `E:\deep seek\fun-world`）

- `npm.cmd run build:webui`
- `npm.cmd test`
- `npm.cmd run verify`

历史执行结果（2026-12-04，工作目录 `E:\deep seek\fun-world`）：

| 命令 | 真实结果 |
| --- | --- |
| `npm.cmd run build:webui` | 通过，退出码 `0`；房间宽窄背景与单文件嵌入资源一致，生成 `dist/webui.js`（`767.1kb`）。 |
| `npm.cmd test` | 通过，退出码 `0`；包含 `pretest`（构建、导入竞态、家面板可用性、WebUI 测试）及完整测试脚本，默认关闭态联动隔离回归校验通过。 |
| `npm.cmd run verify` | 通过，退出码 `0`；面板单文件加载、PowerShell BOM、提示词、隔离审计、smoke 与 `describe.json` 一致性检查均通过。 |
