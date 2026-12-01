#!/usr/bin/env node
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function tokenize(source) {
  const pattern = /\/\*[\s\S]*?\*\/|\/\/[^\r\n]*|'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"|`(?:\\[\s\S]|[^`\\])*`|[A-Za-z_$][\w$]*|[^\s]/g;
  return [...source.matchAll(pattern)].filter(([raw]) => !raw.startsWith('//') && !raw.startsWith('/*'))
    .map(([raw]) => ({ value: /^["'`]/.test(raw) ? raw.slice(1, -1) : raw, literal: /^["'`]/.test(raw) }));
}

function block(tokens, start = 0) {
  const opening = tokens[start]?.value;
  const closing = { '{': '}', '[': ']' }[opening];
  if (!closing || tokens[start].literal) throw new Error('工具声明须为静态对象或数组');
  let depth = 0;
  for (let index = start; index < tokens.length; index += 1) {
    if (tokens[index].literal) continue;
    if (tokens[index].value === opening) depth += 1;
    if (tokens[index].value === closing && --depth === 0) return tokens.slice(start, index + 1);
  }
  throw new Error('工具声明未闭合');
}

function property(object, name) {
  let depth = 0;
  for (let index = 1; index < object.length - 1; index += 1) {
    const token = object[index];
    if (depth === 0 && token.value === name && object[index + 1]?.value === ':') return object.slice(index + 2);
    if (token.literal) continue;
    if (['{', '[', '('].includes(token.value)) depth += 1;
    if (['}', ']', ')'].includes(token.value)) depth -= 1;
  }
  return [];
}

function initializer(tokens, name) {
  const index = tokens.findIndex((token, position) => !token.literal && token.value === 'const'
    && tokens[position + 1]?.value === name && tokens[position + 2]?.value === '=');
  if (index < 0) throw new Error(`找不到静态声明 ${name}`);
  return block(tokens, index + 3);
}

function declarations(root, prefix) {
  const definition = tokenize(readFileSync(join(root, 'src/definition.js'), 'utf8'));
  const describe = block(property(initializer(definition, `${prefix}Definition`), 'describe'));
  const tools = property(describe, 'tools');
  let list;
  if (tools[0]?.value === '[' && !tools[0].literal) list = block(tools);
  else {
    const name = `${prefix.toUpperCase()}_TOOL_DECLS`;
    if (tools[0]?.value !== 'describeTools' || tools[1]?.value !== '(' || tools[2]?.value !== name) {
      throw new Error(`${prefix}Definition.describe.tools 未引用 ${name}`);
    }
    const imported = definition.some((token, index) => {
      if (token.literal || token.value !== 'import' || definition[index + 1]?.value !== '{') return false;
      const names = block(definition, index + 1);
      return names.some((entry) => !entry.literal && entry.value === name)
        && definition[index + names.length + 1]?.value === 'from'
        && definition[index + names.length + 2]?.value === './world.js';
    });
    if (!imported) throw new Error(`${name} 未从 ./world.js 注册`);
    list = initializer(tokenize(readFileSync(join(root, 'src/world.js'), 'utf8')), name);
  }
  const result = new Map();
  for (let index = 1; index < list.length - 1; index += 1) {
    if (list[index].value === ',') continue;
    const entry = block(list, index);
    const name = property(entry, 'name')[0];
    if (!name?.literal || !name.value.startsWith(`${prefix}_`)) throw new Error(`无效的 ${prefix} 工具声明`);
    if (result.has(name.value)) throw new Error(`重复工具名 ${name.value}`);
    result.set(name.value, entry);
    index += entry.length - 1;
  }
  if (!result.size) throw new Error(`${prefix} 工具注册列表为空`);
  return result;
}

export function checkLinkageContract(root = ROOT, log = console.log) {
  try {
    const feedRoot = resolve(root, '../feed-world');
    try { statSync(feedRoot); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      log('SKIP 跨仓契约检查：未找到同级 ../feed-world，独立安装无需检查。');
      return 0;
    }
    const funTools = declarations(root, 'fun');
    const feastTools = declarations(feedRoot, 'feast');
    let failures = 0;
    let sourceRef = false;
    for (const [base, files, prefix, registered] of [
      [feedRoot, ['src/life/storylink.js', 'src/life/funlink.js'], 'fun', funTools],
      [root, ['src/ENV_PROMPT.md', 'src/config.js', 'src/world.js'], 'feast', feastTools],
    ]) {
      for (const file of files) {
        const source = readFileSync(join(base, file), 'utf8');
        if (base === root && /\bsourceRef\b/.test(source)) sourceRef = true;
        const mentioned = new Set(source.match(new RegExp(`\\b${prefix}_[a-z][a-z0-9_]*\\b(?!\\*)`, 'g')) ?? []);
        const missing = [...mentioned].filter((name) => !registered.has(name));
        log(`${missing.length ? 'FAIL' : 'ok'} ${base === root ? 'fun-world' : 'feed-world'}/${file}：${mentioned.size} 个 ${prefix}_* 工具${missing.length ? `，未注册：${missing.join(', ')}` : '均已注册'}`);
        failures += missing.length;
      }
    }
    if (sourceRef) {
      const play = feastTools.get('feast_life_play');
      const parameters = play ? property(play, 'parameters') : [];
      const properties = parameters.length ? property(block(parameters), 'properties') : [];
      const declared = properties.length > 0 && property(block(properties), 'sourceRef').length > 0;
      log(`${declared ? 'ok' : 'FAIL'} feed-world feast_life_play.parameters.properties.sourceRef${declared ? ' 已声明' : ' 未声明（fun-world 提示已提到 sourceRef）'}`);
      if (!declared) failures += 1;
    }
    log(failures ? `跨仓契约检查失败：${failures} 项。` : '跨仓契约检查通过（仅静态读源码，不加载插件、不读业务数据）。');
    return failures ? 1 : 0;
  } catch (error) {
    log(`FAIL 跨仓契约检查：${error.message}`);
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  process.exitCode = checkLinkageContract();
}
