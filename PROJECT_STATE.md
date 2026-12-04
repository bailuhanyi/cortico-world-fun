# PROJECT_STATE · cortico-world-fun (0.9.2 发布准备基线)

- **当前版本**：`0.9.2`
- **项目目录**：`E:\deep seek\fun-world`
- **当前状态**：跨 World 联动默认关闭整改已纳入 `0.9.2` 发布准备基线；本轮更新版本号、更新日志与本状态文档。工作区已有实现、文档和测试改动；尚未提交 git、合并 `main` 或发布 npm。
- **记录规则**：严格区分「👤 用户已拍板决策」与「🔧 工人/实现备注」；明确确认的目标和验收结论放在前者，实现细节、自查与命令结果放在后者，不把实现推断写成用户决策。

## 👤 用户已拍板决策

1. 发布准备版本升为 `0.9.2`，更新 `CHANGELOG.md` 与 `PROJECT_STATE.md`，并自跑 `npm.cmd run build:webui`、`npm.cmd test`、`npm.cmd run verify`。
2. 跨 World 联动默认关闭：`funShareAfter`（含兼容别名 `funAskReport`）与 `funTasteFromFeast` 默认均为 `false`，不向未安装「鱼的每一天」的用户默认推荐其外部工具。
3. `fun_go` 进门与 `fun_home` 回家回执严格受 `funShareAfter` 控制；已安装联动插件的用户可在设置中按需手动开启。
4. 记录规则：严格区分「👤 用户已拍板决策」与「🔧 工人/实现备注」，不将实现推断写成用户决策。

## 🔧 工人/实现备注

- 配置默认值与兼容别名、回执开关门控、安装脚本默认键、配置说明、用户手册及默认关闭态回归校验已在工作区修改；本工单文档收尾仅改 `package.json`、`CHANGELOG.md` 与 `PROJECT_STATE.md`。
- 本轮构建、全量测试与验证均通过；未执行 git 提交、合并或 npm 发布。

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
