# 从0开始的肥鱼大冒险 0.9.0 发布准备说明

2026-12-02。上一份发布说明是 `PUBLISHING-0.8.16.md`；`PUBLISHING.md` 顶部已写明当前工作版本为 0.9.0。
范围：**0.8.17 之后的全部改动**——四个面板整体翻新、家面板恢复三个固定摆件槽位与一条小心愿、出游心愿/熟客度/明信片、故事包世界书/导演备注/快捷动作/重演与分支、PNG 故事卡与地点卡、鱼自己玩改走主对话，以及 `world.js` 拆分。

## 本版内容

- **四个面板整体翻新**：家 / 自己去逛 / 故事手账 / 回忆手账统一主题与卡片语言；去掉顶部「新手快速开始」横幅，空状态改在面板内引导；窄屏与「减少动态效果」各有对应布局。
- **家：摆件与小心愿回来**：窗台、书桌、矮柜三个固定槽位摆已收集的纪念品（不支持拖动），下面写一条 40 字小心愿；去对应地点逛完回家会自动达成。房间布局导出/导入、姿势、背景、画架照旧。
- **出游：心愿快捷出发、熟客度、明信片**：「自己去逛」提示她此刻想去的地方，开放时可顺势出发；地点卡按到访次数显示初来乍到/常客/熟门熟路；回家把这趟收成一张明信片。
- **回忆手账**：每趟行程有明信片，珍藏柜新增全地点探索进度与纪念品总数；行程详情可生成并复制本地配图提示（剪贴板不可用时给只读文本框）。
- **故事手账**：故事包可带最多 24 条 `lorebook`（关键词随轮注入，每轮最多 2 条）、1 行 `authorNote`、快捷动作胶囊；节点可「从此重演 / 开新分支」，回看里可在主线与分支间切换；故事卡与地点卡可导出 PNG 再导入。
- **鱼自己玩**：宿主未注入 `host.cognition` 时，由 Coo 主对话通过 `host.pushEvent`（`fun_story_autoplay`）接 `fun_story_act` 连续演到结束，不走外部接口。
- **内部重构**：`world.js` 4,185 → 807 行，拆出 outing / journal / story / place / home 服务；前端新增 `webui/shared/`。工具仍是 15 个、事件 0 个。

## 数据与安全

- **没有数据迁移**：`state.json` / `stories.json` / `venues.json` / `config.json` 的字段与语义未变；家档案在写入摆件/心愿时升到 v3，旧 v1/v2 仍可读，读取不写盘。
- 房间导入仍保留「坏档只读 + 安全校验」，覆盖需二次确认；导出只含布局、快照和图片引用，不含图片字节。
- 外接主持远端必须 HTTPS，HTTP 仅限本机回环；API Key 只存本机 DPAPI 密文（`story-secrets.js` 未改动）。
- `dist/webui.js` 由 `npm run build:webui` 生成，`pretest` / `prepack` 会自动重建。

## 本机验证（2026-12-02）

| 检查 | 结果 |
|---|---|
| `npm test`（完整权限） | **41 个测试文件、810/810 通过、0 失败 0 跳过** |
| 沙箱内同一条 `npm test` | `test/story-config` 的「real DPAPI key survives restart」环境性失败；**放宽权限单跑该文件 12/12 通过**，与 0.8.16 的已知现象一致 |
| `npm run verify` | 全绿；`describe --check` 已改为 CRLF 容忍（`core.autocrlf=true` 的检出不再误判），describe 仍 15 个工具、0 个事件 |
| `node tools/publish-check.mjs --online` | 26 项通过、0 失败、1 警告（缺 screenshots，本版按决定不补） |
| `npm pack` | 65 个文件、1,960,063 B |
| `node tools/verify-published.mjs --file …` | 通过：面板 bundle 可单文件加载、22 处预设场所、四个面板对得上服务端 |
| npm 线上状态 | latest = 0.8.17；**0.9.0 未占用，可用于发布** |
| 本机 Coo | 已装 0.9.0 本地包并验收；源码 `dist/webui.js` 773,545 B |

## 本地压缩包

```
E:\deep seek\fun-world-release-0.9.0\cortico-world-fun-0.9.0.tgz
65 文件 · 1,960,303 B · SHA-256 105D1D64783383D47CC21A2D348FE62F4D1559DB6D9A3E98BCB3933C5032AB9F
```

源码已提交并打标签 `v0.9.0`；`main` 已快进合并到 0.9.0。

## 发布步骤（人工、交互终端）

账号 `bailuhanyi2` 开了 2FA，`npm publish` 会要动态码。npm 默认缓存目录在当前沙箱下不可写，先指到仓库内。

```powershell
cd "E:\deep seek\fun-world"
$env:npm_config_cache = (Resolve-Path .tmp\npm-cache).Path

npm publish          # 会重跑 prepublishOnly（全量测试 + verify + publish-check），再输一次 OTP
npm view cortico-world-fun dist-tags          # 确认 latest 指向 0.9.0
node tools/verify-published.mjs 0.9.0         # 下载 npm 上那份，按安装形态跑
```

注意：`prepublishOnly` 里的全量测试包含 DPAPI 用例，**必须在不受限的权限下发布**，否则会因沙箱环境性失败中止。

发布后：市场 Action 每 30 分钟搜一次带 `cortico-world` 的包，同步后详情页会显示 `## 0.9.0`。
本机 Coo 已经是 0.9.0，npm 发布不改变本机；要换市场来源重装时再走 `install.ps1`。

## 已知边界

- **没有市场截图**：详情页只有图标和文字（与 0.8.14 起各版相同）。
- 135 格浏览器回归、412 窄屏 / 暗色 / reduce-motion 的完整实机矩阵未在发布前复跑；本机 0.9.0 的四个面板做过人工验收。
- 只测过 Node 24（本机 `24.14.1`）；`engines` 写的 `>=22` 未逐一实测。
- 0.9.0 的复盘只覆盖发布链路；市场同步延迟与历史版本展示以 Action 实际结果为准。

## 回滚

- 插件：npm 72 小时内可 `npm unpublish cortico-world-fun@0.9.0`（有配额），过期后只能 `npm deprecate` 并尽快发修复版。
- 本机安装：用 `E:\deep seek\.tmp\coo-fun-install-20261202-160547\` 里的 `package.json.before` / `pnpm-lock.yaml.before` 还原后重启 Coo。
- 数据：本版无迁移，回退插件版本即可。