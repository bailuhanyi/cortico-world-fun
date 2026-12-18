import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '..');
const checking = process.argv.includes('--check');
const journal = process.argv.includes('--journal');
const output = join(root, '.tmp', journal
  ? checking ? 'journal-check.html' : '肥鱼大冒险-插画手账试玩.html'
  : checking ? 'group-check.html' : '肥鱼大冒险-群友试玩.html');
const memory = join(root, 'tools', 'adventure-memory.js');
const bundle = await build({
  absWorkingDir: root, entryPoints: ['tools/adventure-browser.js'], bundle: true, write: false,
  format: 'iife', platform: 'browser', target: 'es2022', charset: 'utf8', minify: true,
  inject: [memory], define: { 'import.meta.url': '"file:///preview/world.js"', 'process.platform': '"preview"', PREVIEW_CHECK: String(checking) },
  plugins: [{ name: 'preview-memory', setup(builder) {
    builder.onResolve({ filter: /^node:/ }, () => ({ path: memory }));
  } }],
});
const html = `<!doctype html>
<html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'">
<title>从0开始的肥鱼大冒险 · ${journal ? '插画手账试玩' : '群友试玩'}</title>
<style>
:root{--color-scheme:light dark;color-scheme:var(--color-scheme);
  --background:light-dark(#f3f3ec,#151c1e);--surface:light-dark(#fffefa,#222d30);
  --foreground:light-dark(#193833,#f0f6f4);--muted-foreground:light-dark(#485f5a,#c0d2cf);
  --border:light-dark(#c7d4cd,#52676a);--accent:light-dark(#206b57,#79dfbc);
  --accent-foreground:light-dark(#ffffff,#0c3026);--destructive:light-dark(#a82722,#ffb4ab)}
*{box-sizing:border-box}body{background:var(--background);color:var(--foreground);margin:0 auto;padding:14px 10px;max-width:920px;font:15px/1.55 system-ui,"Microsoft YaHei",sans-serif}
body.narrow{max-width:360px}.bar{padding:16px 18px;border-radius:18px;background:#173f3b;color:#f6f5e8;margin-bottom:14px}.bar h1{font:600 20px/1.5 Georgia,serif;margin:0}.bar p{margin:5px 0 10px}.bar small{display:block;color:#c2ddd1;margin-top:9px}.bar nav{display:flex;flex-wrap:wrap;gap:7px}
.bar button{font:inherit;font-size:14px;background:transparent;border:1px solid #72958b;color:white;padding:6px 12px;border-radius:20px;cursor:pointer}.bar button[aria-pressed=true]{background:#fcfbf1;color:#173f3b}.bar button:first-child{background:#f8d392;border-color:#f8d392;color:#503911}
#app:has(.sw-reader){height:88vh;display:flex;flex-direction:column}#message{overflow-wrap:anywhere}
${journal ? `
body{padding-top:8px}
.bar{color:var(--foreground);background:none;padding:0 0 8px;border-bottom:1px solid var(--border);border-radius:0;margin-bottom:6px}
.bar nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.bar button,.bar summary{color:inherit;font-size:14px;min-height:36px;padding:5px 3px;border:0;border-radius:10px}
.bar nav button:first-child{background:none;color:inherit}
.bar nav button[aria-pressed=true]{background:var(--accent);color:var(--accent-foreground)}
.bar details{font-size:13px}.bar summary{cursor:pointer;color:var(--muted-foreground);font-size:13px;min-height:28px}
.bar details button{padding:6px 10px;border:1px solid var(--border);margin:3px 0}
.bar p{margin:4px 0 0;font-size:13px;color:var(--muted-foreground)}
.bar #tour{background:var(--surface);color:var(--foreground);padding:4px 9px;border:1px solid var(--border);min-height:32px;margin-right:7px;font-size:13px}
.preview-row{display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:space-between;margin-top:6px}
.preview-row details[open]{flex:1 0 100%}
` : ''}
</style>
${journal ? `<header class="bar"><nav aria-label="切换试玩面板"><button data-panel="story">故事手账</button><button data-panel="outing">自己去逛</button><button data-panel="journal">回忆手账</button></nav>
<div class="preview-row"><button id="tour">去临展偶遇</button><details><summary>离线试玩 · 刷新清空 · 更多</summary>
<button id="theme">切换深浅色</button> <button id="size">切换窄屏</button> <button id="reset">重置试玩</button>
<p>鱼的回应为预写模拟，不联网、不调用模型。请勿填写密钥。刷新或关闭会清空试玩进度，喜欢的作品请先导出。</p></details></div>
<p id="message" role="status">正在打开试玩…</p></header>` : `<header class="bar"><h1>从0开始的肥鱼大冒险</h1>
<p id="message" role="status">正在打开试玩…</p>
<nav><button id="tour">去临展偶遇</button><button data-panel="story">故事手账</button><button data-panel="outing">自己去逛</button><button data-panel="journal">回忆手账</button>
<button id="theme">切换深浅色</button><button id="size">切换窄屏</button><button id="reset">重置试玩</button></nav>
<small>群友离线试玩 · 鱼的回应为预写模拟 · 不联网、不调用模型，请勿填写密钥。刷新或关闭会清空试玩进度，喜欢的作品请先导出。</small></header>`}
<main id="app" class="fun-ui"></main>
<script>${bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></html>`;
await mkdir(join(root, '.tmp'), { recursive: true });
await writeFile(output, html, 'utf8');
console.log(`已生成 ${output}（${Buffer.byteLength(html)} 字节）`);
