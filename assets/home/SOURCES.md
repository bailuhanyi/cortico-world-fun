# 家面板房间插画

`webui/home/room-cozy-wide.webp`（1672 × 941）和 `webui/home/room-cozy-narrow.webp`（1086 × 1448）是本次改版于 2026-11-30 用 OpenAI ImageGen 生成的插画，原图转为 WebP 后嵌入单文件前端分发，源码图片不重复打包。未使用外部项目的代码或素材，也不将这两张图标作第三方 CC0 素材。现有 `assets/home/chibi-*.webp` 未修改。

宽图沿用选定参考的家具：左侧拱窗和束起的帘子、矮茶几、右侧蓝紫扶手椅和鲸鱼抱枕、暖木地板。窄图另做竖向构图保留两侧家具，而不直接裁宽图。两张图均不带人物、文字、导航或 UI，中央留出角色活动空间。

替换背景 WebP 后，从项目根目录运行 `node tools/make-home-art.mjs` 更新 `room-art.js` 中的内嵌资源，然后运行 `npm run build:webui` 更新单文件前端产物。
