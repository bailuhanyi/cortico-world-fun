# PROJECT_STATE · cortico-world-fun

- **当前版本**：`0.8.16`（已提交并打 tag `v0.8.16`；tgz 已备好并核验，**待人工 `npm publish`**）
- **项目目录**：`E:\deep seek\fun-world`
- **发布包**：`E:\deep seek\fun-world-release-0.8.16\cortico-world-fun-0.8.16.tgz`（58 文件、1,938,112 B、SHA-256 `7E20E0A7D0163093DA21C2F6482400EBEF9D338FCA1B0AA306EC0C99041480F9`）
- **安装备份**：`E:\deep seek\.tmp\coo-fun-install-20261130-224315\`（`package.json.before`、`pnpm-lock.yaml.before`）

## 👤 用户已拍板决策
1. **三批次推进**：后端/契约加固 + 全面板 UI/UX 精修（自己去逛、回忆手账、故事手账、家）由梦之队 Codex 改代码并做自审自查。
2. **家面板外出态（Q1）**：当 `trip.mode === 'out'` 时，**直接隐藏角色只留空房间 + 门牌提示“去某处逛着了”**（不画角色与接触阴影）。
3. **家面板备份导入（Q2）**：取消“仅空房间可导入”的硬限制，**允许在任意状态下点击「导入备份」并弹出二次确认覆盖**（保留坏文件只读保护与安全校验）。
4. **面板联动唤醒**：`outingGo` 出发后及故事自动/委派生图（委派模式）主动通过 `host.pushEvent` 唤醒主会话，并去掉劝退语。
5. **验收结项**：用户已在本机 `E:\Coopanion` 验收通过；2026-11-30 决定发布 0.8.16，**由主控提交、打 tag、打包，`npm publish` 留给人工执行**。
6. **市场截图**：本版不补，详情页维持「图标 + 文字」。

## 🔧 工人/实现备注
- 批次 1~4 均由 Codex 实施，主控独立修复 `test/story-free.test.mjs:714` 异步等待竞态并核验 `npm run verify`、`node tools/make-describe.mjs --check` 及相关单测通过。
- 实装版本：`cortico-world-fun@0.8.16`（`extState: loaded`, `worldStatus: active`），`webui.js` SHA-256：`649474E4691246BC1853FA89BF0BE59C48BDC4BDB0F5F12E3B9AA040A612F0DE`。

## 📌 待办池与测试命令
- [x] 本机 Coo 实机验收并结项
- [x] 提交 git、打 `v0.8.16`、打包并核验 tgz
- [ ] **人工 `npm publish` 0.8.16**（2FA，需 6 位动态码）→ 发布后 `node tools/verify-published.mjs 0.8.16`
- 校验命令：`npm test`、`npm run verify`、`node tools/make-describe.mjs --check`