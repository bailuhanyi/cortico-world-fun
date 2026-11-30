import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../webui/home/', import.meta.url);
const assets = [
  ['COZY_BACKGROUND_WIDE', 'room-cozy-wide.webp'],
  ['COZY_BACKGROUND_NARROW', 'room-cozy-narrow.webp'],
];
const exports = await Promise.all(assets.map(async ([name, filename]) => {
  const bytes = await readFile(new URL(filename, root));
  return `export const ${name} = ${JSON.stringify(`data:image/webp;base64,${bytes.toString('base64')}`)};`;
}));
const text = `${exports.join('\n')}\n`;
const target = new URL('room-art.js', root);
if (process.argv.includes('--check')) {
  if (await readFile(target, 'utf8') !== text) throw new Error('内置房间图片有变化，请运行 node tools/make-home-art.mjs。');
  console.log('内置房间宽窄背景与单文件嵌入资源一致。');
} else {
  await writeFile(target, text);
  console.log(`已生成 ${target.pathname}，${Buffer.byteLength(text)} 字节。`);
}
