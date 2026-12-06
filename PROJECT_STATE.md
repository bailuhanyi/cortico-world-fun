# PROJECT_STATE · cortico-world-fun (0.9.5 发布基线)

- **当前版本**：`0.9.5`
- **项目目录**：`E:\deep seek\fun-world`
- **当前状态**：已完成 `0.9.5` 状态机自包含报错改造与 `ENV_PROMPT.md` / 工具描述减负、更新市场简介并提交打标签 `v0.9.5`。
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

## 🔧 工人/实现备注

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

本轮实际执行结果（2026-12-04，工作目录 `E:\deep seek\fun-world`）：

| 命令 | 真实结果 |
| --- | --- |
| `npm.cmd run build:webui` | 通过，退出码 `0`；房间宽窄背景与单文件嵌入资源一致，生成 `dist/webui.js`（`767.1kb`）。 |
| `npm.cmd test` | 通过，退出码 `0`；包含 `pretest`（构建、导入竞态、家面板可用性、WebUI 测试）及完整测试脚本，默认关闭态联动隔离回归校验通过。 |
| `npm.cmd run verify` | 通过，退出码 `0`；面板单文件加载、PowerShell BOM、提示词、隔离审计、smoke 与 `describe.json` 一致性检查均通过。 |
