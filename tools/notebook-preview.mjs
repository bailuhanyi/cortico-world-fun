import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const companionDemo = process.argv.includes('--companion-demo');
const withPlaces = process.argv.includes('--places');
if (companionDemo && withPlaces) throw new Error('请选择一种试玩页面。');
const root = resolve(import.meta.dirname, '..');
const folder = join(root, '.tmp');
const define = { __COMPANION_DEMO__: JSON.stringify(companionDemo) };
if (withPlaces) {
  const { PlaceService } = await import('../src/place-service.js');
  const { BUILTIN_STORY_PACKS } = await import('../src/story-examples.js');
  const dataDir = join(folder, `preview-${randomUUID()}`);
  const service = new PlaceService({
    getDataDir: () => dataDir, ensureStarted() {}, serial: (operation) => operation(),
    storyCatalog: () => BUILTIN_STORY_PACKS.map((pack) => ({ pack, builtin: true, enabled: true })),
  });
  const daily = await service.invokeLocations('list');
  const stories = await service.invokeLocations('list', { view: 'storyPlaces' });
  if (!daily.ok || !stories.ok) throw new Error('无法读取内置地点。');
  define.__PREVIEW_PLACES__ = JSON.stringify({ daily, stories });
}
const bundle = await build({
  absWorkingDir: root, entryPoints: [withPlaces ? 'tools/places-browser.js' : 'tools/notebook-browser.js'], bundle: true, write: false,
  format: 'iife', platform: 'browser', target: 'es2022', charset: 'utf8', minify: true,
  define,
});
const title = withPlaces ? '地点与故事试玩' : companionDemo ? '独立故事双角色演示' : '独立故事';
const fileName = withPlaces || companionDemo ? `${title}.html` : '独立故事试玩.html';
const navigation = withPlaces ? `
<header><nav aria-label="离线试玩">
<button type="button" aria-controls="places" aria-pressed="true">地点册</button>
<button type="button" aria-controls="notebooks" aria-pressed="false">独立故事</button>
</nav><small>离线试玩 · 地点仅供浏览，故事进度刷新后清空</small></header>
<div id="places" class="fun-ui"></div>` : '';
const html = `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${title} · 从0开始的肥鱼大冒险</title>
<style>body{margin:0;padding:clamp(6px,3vw,35px) 6px;background:#f2f5ee}body .sw{max-width:760px}</style>
${navigation}
<main id="notebooks" class="fun-ui sw"${withPlaces ? ' hidden' : ''}></main>
<script>${bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></html>`;
await mkdir(folder, { recursive: true });
await writeFile(join(folder, fileName), html);
