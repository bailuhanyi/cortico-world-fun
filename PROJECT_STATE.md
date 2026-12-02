# PROJECT_STATE · cortico-world-fun (0.9.0)

- **当前分支**：`0.9.0`（基于 `main` / `0.8.17` 候选基线 `56fc592`）
- **项目目录**：`E:\deep seek\fun-world`
- **当前阶段**：Phase 2（四大面板 UI 视觉与交互重做）
- **大屏项目 ID**：`fun-world-0.9.0`

## 👤 用户已拍板决策
1. 开设 `0.9.0` 大翻新分支，按 **C（架构重构）→ A（四大面板视觉与交互重做）→ B（核心玩法加料）** 顺序推进。
2. 四大面板（家 / 自己去逛 / 故事手账 / 回忆手账）全部翻新，兼顾本机日常体验与插件市场新用户开箱即用。
3. 「家」的纪念品摆件与心愿单按**极简轻量版**重启（固定槽位摆纪念品 + 1 条当前小心愿，不影响旧布局导入）。
4. 故事手账默认优先引导「宿主直接带玩 / 选项式即开即玩」，将外部文本主持收进次级/高级入口；**但因配置页面会明码显示，外部文本主持必须保留现行独立面板加密密钥（DPAPI）机制**，严禁改为明文配置项。
5. 由主控按 Phase 1 → Phase 2 → Phase 3 逐段派单给梦之队 Codex 改代码与自审自查，主控每阶段验收通过后推进下一阶段，全部完成后统一汇报。

## 🔧 工人/实现备注
- Phase 1A（后端重构）：`src/world.js` 从 4,185 行拆解到 807 行，按领域拆出 `world-decls.js`、`outing-service.js`、`journal-service.js`、`story-runtime.js`、`place-service.js`、`home-service.js`、`world-utils.js`；`story-secrets.js` 保持未动，DPAPI 加密逻辑完整保留。
- Phase 1B（前端底座）：新增 `webui/shared/`（主题 Token、通用样式与 5 类组件工厂），四大面板已接入公共样式并保持既有 DOM 选择器与全部测试通过。

## 验证命令（在 `E:\deep seek\fun-world`）
- `npm run build:webui`
- `npm run verify`
- `npm test`
