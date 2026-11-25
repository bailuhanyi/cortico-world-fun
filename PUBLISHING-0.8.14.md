# 从0开始的肥鱼大冒险 0.8.14 发布准备说明

2026-11-25。上一份发布说明是 `PUBLISHING.md`（停在 0.4.3），本文只覆盖这一版。
范围：**宿主主持旁白（兼容补丁 v2）+ 每段旁白额度 88 + 发布工具 BOM 容忍**。

## 本版内容

- **宿主主持旁白**：角色兼容补丁升到 v2，给 Coopanion 再注册一个临时会话 `fun-story-narrator`。`funStoryDM=false`（宿主默认）时，自由故事的主持走这条通道：brief 以「请主持这段虚构故事：」开头、单轮、无工具、≤2500 字。不外接、不需要 API Key。
- **外接失败回退宿主这次真的可用**：旧版回退发的是「你在主持…」开头的 brief，过不了宿主闸门，等于第二次失败；v2 之后回退走旁白通道，能接住这一回合。没装补丁的实例会明确提示「需要兼容补丁 v2」，不再静默超时。
- **每段旁白额度 44 → 88**：新口径 `freeCallsLimit(free, maxTurns) = (segment+1) × (maxTurns×4 + 8)`，20 回合的包 = 88/段。旧口径在「回合没走完、额度先用完」时只剩收尾一条路；新口径给每回合 4 次（她说一句 + 旁白一回合，各留一次重试）+ 段底 8。
- **宿主主持的资料压缩**：`fitNarratePayload()` 把 payload 压到 1650 字（brief ≤2400），先压最近回合与摘要，再压玩家发言与配角，**canon 永远保留**；压不下就明确报错，不静默截断。
- **发布工具容忍 BOM**：`tools/publish-check.mjs`、`tools/verify-published.mjs`、`tools/verify-tarball.mjs` 直接 `JSON.parse` 仓库里带 UTF-8 BOM 的 `package.json` 会抛错（`prepublishOnly` 第一步就会挂），三处都加了 `replace(/^\uFEFF/, '')`。

## 数据与安全

- **没有数据迁移**：`state.json` / `stories.json` / `venues.json` / `config.json` 的字段与语义未变。
- `storyRun.freeCalls` 只放宽了存档夹紧（`AUTO_SEGMENTS × (FREE_TURN_CAP×4+8)`），旧值原样保留；卡在 `44/44` 的存档升级后可以继续。
- **外接主持的行为逐字不变**：新增的旁白前缀与压缩只在「宿主 cognition」那条路上生效；外接适配器收到的 brief 与 0.8.13 完全一致。
- 宿主主持依赖本地兼容补丁；**市场包不会修改 Coopanion 本体**。本机已应用 v2，原件与补丁副本见 `story-world/artifacts/coo-backup-20261125/`（`persona.original.ts` / `persona.patched-v2.ts`，哈希 `E47BA538…32F0`）。Coo 本体升级可能覆盖该文件，升级后需重打补丁。
- DPAPI 密钥（`fun/story-secrets.json`）与图片来源（`fun/story-images/`）未改动；本版不读写它们。

## 本机验证（2026-11-25）

| 检查 | 结果 |
|---|---|
| `npm test`（全量 40 个套件，含新增 4 条） | 全绿 |
| `npm run verify` | 全绿；describe 仍 15 个工具、0 个事件 |
| `node tools/publish-check.mjs --online` | 26 项通过、0 失败、1 警告（缺 screenshots） |
| `npm pack --dry-run` | 57 个文件、1.7 MB；`dist/webui.js`、`describe.json`、图标、CHANGELOG 都在包里 |
| `node tools/verify-published.mjs --file …` | 通过：面板 bundle 可单文件加载、22 处预设场所、故事面板对得上服务端 |
| `npm publish --dry-run` | 全流程通过（prepublishOnly 全部跑完） |
| npm 线上状态 | latest = 0.8.8；0.8.14 未被占用 |

## 本地压缩包

```
.tmp/release-0.8.14/cortico-world-fun-0.8.14.tgz
大小 1.7 MB · 57 个文件
SHA256 1BE931E06D16528B2BD8610BF469D32710452E3223CB29A1F053F67BA30544C7
```

## 发布结果（已发布）

- 时间：2026-11-25 09:34:39（+08:00）
- `cortico-world-fun@0.8.14`，`dist-tags.latest = 0.8.14`
- 发布包 shasum `1811a05b2ac370565689f4066183e26d3eacf532`，integrity `sha512-4Ohdqb67dv9Z3/ZDIuYW1QDJUPmpoF4SyM3eIsvWfWBoFaFdl8+NHrbraFKW9E4F6w/I3a1lENCVQnwv2wqSPQ==`，解包 2,720,522 字节
- `node tools/verify-published.mjs 0.8.14` **通过**：面板 bundle 在包里、22 处预设场所、四个面板都能对上线上的服务端
- 与本文上面那个本地预备包相比：57 个文件里 **56 个逐字节一致**，只有 `PUBLISHING.md` 不同（多了指向本文的一行指针，打包时工作区已含该改动），所以 shasum 不是 `1BE931E0…`。代码与 `dist/webui.js` 完全一致。
- 已知小瑕疵：`PUBLISHING.md` 里指向本文的链接在 npm 包里是死链（本文不在 `files` 白名单里）。下一版要么把本文加进 `files`，要么把指针去掉。

## 发布步骤（人工、交互终端）

账号 `bailuhanyi2` 开了 2FA，`npm publish` 会要动态码；当前 `npm whoami` 返回 401，旧 token 已失效，先重新登录。

```powershell
cd "E:\deep seek\fun-world"
$env:npm_config_cache = (Resolve-Path .tmp/npm-cache).Path

npm login          # 交互，浏览器/OTP
npm publish        # 会重跑 prepublishOnly（全量测试 + verify + publish-check），再输一次 OTP

node tools/verify-published.mjs 0.8.14   # 下载 npm 上那份，按安装形态跑
```

发布后：市场 Action 每 30 分钟搜一次带 `cortico-world` 的包，同步后详情页会显示 `## 0.8.14`。
`npm publish` 后用 `npm view cortico-world-fun dist-tags` 确认 latest 已指向 0.8.14。

## 发布后仍未完成

- **真机端到端没跑**：宿主主持旁白只有代码与闸门级验证，还没在真实 Coo 里跑完一回合。
- **本机 Coo 还是 0.8.13**：npm 发布不改变本机；要完全退出 Coo 后跑 `install.ps1 -CooRoot E:\Coopanion`，再启动，`persona.ts` v2 也才生效。
- 市场重装、412 窄屏 / 暗色 / reduce-motion 的实机核对都未做。

## 回滚

- 插件：npm 72 小时内可 `npm unpublish cortico-world-fun@0.8.14`（有配额），过期后只能 `npm deprecate` 并尽快发 0.8.15。
- 宿主：把 `story-world/artifacts/coo-backup-20261125/persona.original.ts` 复制回 `E:\Coopanion\resources\app\core\persona.ts`，重启 Coo。
- 数据：本版无迁移，回退插件版本即可；已放宽的 `freeCalls` 数值不会被旧版拒绝。