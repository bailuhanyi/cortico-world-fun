import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '..');
const output = join(root, '.tmp', '编写故事试玩.html');
const bundle = await build({
  absWorkingDir: root,
  entryPoints: ['tools/author-browser.js'],
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  charset: 'utf8',
  minify: true,
});
const html = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>编写故事试玩</title>
<style>:root{--color-scheme:light;color-scheme:light}body{margin:0;padding:clamp(8px,3vw,28px) 8px;background:var(--background,#f2f5ee)}body .sw{box-sizing:border-box;max-width:900px}</style>
<header class="preview-bar">
  <nav aria-label="试玩快捷入口">
    <button type="button" data-view="author" aria-pressed="true">编写故事</button>
    <button type="button" data-view="notebooks" aria-pressed="false">独立故事</button>
    <button type="button" data-view="library" aria-pressed="false">作品库</button>
    <button type="button" data-action="width" aria-pressed="false">宽屏 / 窄屏 360px</button>
    <button type="button" data-action="reset">重置试玩</button>
  </nav>
  <small>离线试玩 · 模拟数据，不调用模型 · 刷新重置</small>
</header>
<main id="app" class="fun-ui"></main>
<style>
.preview-bar{max-width:900px;margin:0 auto 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;color:#536961;font:14px/1.5 system-ui,"Microsoft YaHei",sans-serif}
.preview-bar nav{display:flex;gap:6px;flex-wrap:wrap}.preview-bar button{font:inherit;font-weight:600;border:1px solid #d5e0d8;border-radius:20px;background:#fffefa;color:#243b38;padding:7px 13px;cursor:pointer}.preview-bar button[aria-pressed=true]{background:#397568;border-color:#397568;color:white}
body.preview-narrow{box-sizing:border-box;max-width:360px;margin:0 auto;padding-left:4px;padding-right:4px}body.preview-narrow .sw{max-width:360px}.preview-bar small{width:100%}
</style>
<script>${bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>
</html>`;
await mkdir(join(root, '.tmp'), { recursive: true });
await writeFile(output, html, 'utf8');
console.log(`已生成 .tmp/编写故事试玩.html（${Buffer.byteLength(html, 'utf8')} 字节）`);
