# PROJECT_STATE · cortico-world-fun

- **当前发布候选**：`0.8.17`，基于已打 tag 的 `v0.8.16`；npm registry 查询显示 latest 为 `0.8.16`，`0.8.17` 尚未发布。
- **项目目录**：`E:\deep seek\fun-world`
- **候选包**：`E:\deep seek\fun-world-release-0.8.17\cortico-world-fun-0.8.17.tgz`（58 个文件，1,939,863 B；SHA-256 `0E6DE39C6A8D585B32C6CD2EAA28A264F97A95BBDA1976605E46B6FD2EF782E7`）
- **发布边界**：已生成并验证本地候选包；本轮不执行 `npm publish`、不安装到 Coo、不操作市场。

## 用户已拍板决策
1. 0.8.16 的后端/契约加固与四大面板 UI/UX 改造由其他 agent 实现；用户本机 Coo 验收过 0.8.16。
2. 家面板外出态隐藏角色，仅留空房间与门牌提示「去某处逛着了」。
3. 家面板备份可在任意状态下导入，但覆盖必须二次确认；损坏文件只读保护与安全校验保留。
4. 面板出游、故事委派配图可通过 `host.pushEvent` 唤醒主会话；本期新增相应节流/开关。
5. 截图不补，市场详情页保持「图标 + 文字」。
6. Token 降耗二期确认默认值后跳过本机 Coo 覆盖安装，准备直接发版；`npm publish` 仍需用户人工确认。

## 0.8.17 候选范围
- `fun_go` 新增 `autoHome` / `homeNote`，安全完成后自动归档回家；遇到选择、未完成故事、失败或双人故事时不自动结束。
- 新增 `funPanelNotifyOnGo`（默认 `true`）与「通知她聊一聊」单次开关；关闭通知不影响行程保存。
- 新增 `funStoryAutoImageCadence`（默认 `segment`；支持 `step`）；手动配图不受自动节流影响。
- 压缩 `src/ENV_PROMPT.md`，保留硬性提示与联动契约；新增静态跨插件契约检查和回归测试，并将测试加入 `npm test`。
- `funTerseReceipts` 仍默认关闭；没有数据迁移。

## 本轮验证记录（2026-12-01，Asia/Shanghai）
- 通过：`npm run build:webui`、`node tools/make-describe.mjs --check`、`npm run verify`。
- 通过：线上 `npm run check:publish`，26 项通过、0 失败；1 项截图提示是已拍板不补市场截图。
- 通过：新 `test/linkage-contract.test.mjs` 11/11；其 CLI 测试使用 `stdio: 'ignore'`，避免沙箱对子进程管道的限制。
- 通过：`npm pack` 生成 58 文件候选包；`node tools/verify-published.mjs --file ...` 从本地包解包、加载并走通安装形态，面板 bundle 与服务端声明匹配。
- `npm test` 最终退出码为 0，无失败或跳过。真实 Windows DPAPI 用例在受限环境首次失败，放开子进程限制后通过；历史存档回退用例也通过，实际使用 0.7.7 作为回退基线。
- **发布后续**：由用户人工发布上述已验包的 tarball；发布后运行 `node tools/verify-published.mjs 0.8.17`。
