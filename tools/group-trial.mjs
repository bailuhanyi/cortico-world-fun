import { copyFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { examples, guides, writingPrompt } from '../webui/story/creation.js';
import './adventure-preview.mjs';

const root = resolve(import.meta.dirname, '..');
const folder = await mkdtemp(join(root, '.tmp', '群友试玩包-'));
const page = '肥鱼大冒险-群友试玩.html';
await copyFile(join(root, '.tmp', page), join(folder, page));
await copyFile(join(root, 'docs', '群友试玩说明.md'), join(folder, '先读我.txt'));
for (const name of ['示例', '编写规则']) await mkdir(join(folder, name));
for (const [index, [key, kind]] of guides.entries()) {
  const example = examples[key];
  const number = String(index + 1).padStart(2, '0');
  const title = example.title ?? example.name;
  await writeFile(join(folder, '示例', `${number}-${title}.json`), JSON.stringify(example, null, 2), 'utf8');
  await writeFile(join(folder, '编写规则', `${number}-${kind}.txt`), writingPrompt(key), 'utf8');
}
console.log(folder);
