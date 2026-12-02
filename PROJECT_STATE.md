# PROJECT_STATE · cortico-world-fun (0.9.0 已结项)

- **当前分支**：`0.9.0`（最新提交 `e7559fc`，基于 `main` / `0.8.17` 基线 `56fc592`）
- **项目目录**：`E:\deep seek\fun-world`
- **当前状态**：`0.9.0` 整体优化与功能翻新已结项（用户确认结项），发布资料已补齐（CHANGELOG / README / 用户手册 / 市场简介 / PUBLISHING-0.9.0），全量 810 项测试、`verify`、`publish-check --online` 通过，已打包 `fun-world-release-0.9.0` 并装入本机 `E:\Coopanion`；**已合并 `main` 并打 `v0.9.0` 标签，npm 尚未发布**。
- **大屏项目 ID**：`fun-world-0.9.0`（状态 `ended`）

## 👤 用户已拍板决策
1. 开设 `0.9.0` 大翻新分支，按 **C（架构重构）→ A（四大面板视觉与交互重做）→ B（核心玩法加料）** 顺序推进并完成。
2. 四大面板（家 / 自己去逛 / 故事手账 / 回忆手账）全部翻新，去掉顶部「新手快速开始」横幅，保留面板内空状态引导，兼顾日常体验与市场新用户开箱即用。
3. 「家」的纪念品摆件与心愿单采用**极简轻量版**（3 个固定展示槽位 + 1 条当前小心愿，出游对应地点回家后自动达成）。
4. 故事手账默认优先引导「宿主直接带玩 / 选项式即开即玩」，外部文本主持收进折叠高级设置，并**严格保留独立面板的 DPAPI 加密密钥（`story-secrets.js`）机制**。
5. 融合 SillyTavern 五大特性：故事包动态世界书 `lorebook`、1 行导演备注 `authorNote`、快捷动作胶囊、节点重演/平行分支切换 UI、PNG 故事卡/地点卡导入导出。
6. 「鱼自己玩」在宿主未注入 `host.cognition` 时，改由纯 Coo 主对话通过 `host.pushEvent`（`fun_story_autoplay`）+ `fun_story_act` 连续演到结束，不走外部接口；「鱼的家」姿势同步通过 `ENV_PROMPT.md` 与 `fun_home_room` 描述引导主会话按需同步，保持跨插件隔离。

## 🔧 工人/实现备注
- 后端 `src/world.js` 已从 4,185 行拆解到 807 行（拆出 `world-decls.js`、`outing-service.js`、`journal-service.js`、`story-runtime.js`、`place-service.js`、`home-service.js`、`world-utils.js`）。
- 前端新增 `webui/shared/`（`styles.js`、`components.js`、`png-card.js`）。
- 本机 Coo 已安装：`E:\Coopanion\data\extensions\vendor\cortico-world-fun-0.9.0-local.20261202-210745.tgz`（回滚备份在 `E:\deep seek\.tmp\coo-fun-install-20261202-160547\`）。

## 验证命令（在 `E:\deep seek\fun-world`）
- `npm run build:webui`
- `npm run verify`
- `npm test`
