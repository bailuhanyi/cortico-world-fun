# 从0开始的肥鱼大冒险 0.8.16 发布准备说明

2026-11-30。上一份发布说明是 `PUBLISHING-0.8.14.md`；`PUBLISHING.md` 顶部已写明当前工作版本为 0.8.16。
范围：**0.8.14 之后的全部改动**——家面板视觉改版、省 token 的批量出游/自演，以及未单独发布的 0.8.15（市场简介重写、《山雾彼端的灯火》每段 20 → 40 回合）。

## 本版内容

- **家面板视觉改版**：内置暖色插画房间的宽、窄两种构图，保留原有十张 Q 版角色；状态留在画面里，活动入口横向排列，管理收进「布置与回忆」。角色增加柔和接触阴影与轻微呼吸，支持减少动态效果；自传背景、站位与原有房间功能继续可用，状态与 API 契约不变。
- **省 token：出门与故事自演都能一次走多步**：`fun_go` 新增 `steps`（1–8，默认 1，同地点连续逛 N 处只回一条汇总）；`fun_story_act` 新增 `intent:"auto"` 与 `batch`（1–10，90 秒上限）；面板同步新增「让她去逛 / 再逛 N 处」与「批量自演 N 步」。
- **新增「精简出游回执」开关**（`funTerseReceipts`，默认关闭）：三条回执从 387/124/237 字符压到 97/55/72 字符；关着时与旧版逐字节一致。
- **0.8.15 一并带出**：市场简介按四条线重写（中英同步）；《山雾彼端的灯火》包 `release` 1.1.0 → 1.2.0、`maxTurns` 20 → 40，规则仍是「包写得更小就按更小的来」。

## 数据与安全

- **没有数据迁移**：`state.json` / `stories.json` / `venues.json` / `config.json` 的字段与语义未变；`funTerseReceipts` 是新配置项，默认关闭，旧配置读不到时按默认处理。
- 房间导入仍保留「坏档只读 + 安全校验」，覆盖需二次确认；导出只含布局、快照和图片引用，不含图片字节。
- 外接主持远端必须 HTTPS，HTTP 仅限本机回环；API Key 只存本机 DPAPI 密文。
- `dist/webui.js` 由 `npm run build:webui` 生成，`pretest` / `prepack` 会自动重建。

## 本机验证（2026-11-30）

| 检查 | 结果 |
|---|---|
| `npm test` | 沙箱内 `test/story-config` 的「real DPAPI key survives restart」失败；**放宽权限单跑该文件 12/12 通过**，其余套件全绿 |
| `npm run verify` | 全绿；describe 仍 15 个工具、0 个事件 |
| `node tools/publish-check.mjs --online` | 26 项通过、0 失败、1 警告（缺 screenshots，本版按决定不补） |
| `npm pack` | 58 个文件、1,938,112 B |
| `node tools/verify-published.mjs --file …` | 通过：面板 bundle 可单文件加载、22 处预设场所、四个面板对得上服务端 |
| npm 线上状态 | latest = 0.8.14；**0.8.15 未发布**，0.8.16 未被占用 |
| 本机 Coo | 已装 0.8.16 并验收通过；`dist/webui.js` 与源码树同为 `649474E4…F0DE`（721,241 B） |

## 本地压缩包

```
E:\deep seek\fun-world-release-0.8.16\cortico-world-fun-0.8.16.tgz
58 文件 · 1,938,112 B · SHA-256 7E20E0A7D0163093DA21C2F6482400EBEF9D338FCA1B0AA306EC0C99041480F9
```

源码已提交并打轻量标签 `v0.8.16`。

## 发布步骤（人工、交互终端）

账号 `bailuhanyi2` 开了 2FA，`npm publish` 会要动态码。npm 默认缓存目录在当前沙箱下不可写，先指到仓库内。

```powershell
cd "E:\deep seek\fun-world"
$env:npm_config_cache = (Resolve-Path .tmp\npm-cache).Path

npm publish          # 会重跑 prepublishOnly（全量测试 + verify + publish-check），再输一次 OTP
npm view cortico-world-fun dist-tags          # 确认 latest 指向 0.8.16
node tools/verify-published.mjs 0.8.16        # 下载 npm 上那份，按安装形态跑
```

注意：`prepublishOnly` 里的全量测试包含 DPAPI 用例，**必须在不受限的权限下发布**，否则会因沙箱环境性失败中止。

发布后：市场 Action 每 30 分钟搜一次带 `cortico-world` 的包，同步后详情页会显示 `## 0.8.16`。
本机 Coo 已经是 0.8.16，npm 发布不改变本机；要换市场来源重装时再走 `install.ps1`。

## 已知边界

- **0.8.15 从未发布**：本次直接发 0.8.16，0.8.15 的改动随包带出，但市场「历史版本」里不会有 0.8.15 这一段。
- **没有市场截图**：详情页只有图标和文字（与 0.8.14 相同）。
- 135 格浏览器回归、412 窄屏 / 暗色 / reduce-motion 的实机矩阵未在发布前复跑。
- 只测过 Node 24（本机 `24.14.1`）；`engines` 写的 `>=22` 未逐一实测。

## 回滚

- 插件：npm 72 小时内可 `npm unpublish cortico-world-fun@0.8.16`（有配额），过期后只能 `npm deprecate` 并尽快发修复版。
- 本机安装：用 `E:\deep seek\.tmp\coo-fun-install-20261130-224315\` 里的 `package.json.before` / `pnpm-lock.yaml.before` 还原后重启 Coo。
- 数据：本版无迁移，回退插件版本即可。