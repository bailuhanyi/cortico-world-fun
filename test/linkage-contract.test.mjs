import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLinkageContract } from '../tools/check-linkage-contract.mjs';
import { DEFAULTS } from '../src/config.js';
import { FunWorld } from '../src/world.js';
import { cleanup } from './tmp.mjs';

const checker = new URL('../tools/check-linkage-contract.mjs', import.meta.url);
const funNames = ['fun_go', 'fun_home', 'fun_story_current'];
const feastNames = ['feast_menu', 'feast_eat', 'feast_life_play'];

function registry(prefix, names, sourceRef = true) {
  const entries = names.map((name) => ({
    name,
    description: '字符串中的 }、[、//、/* 不是声明边界',
    parameters: { type: 'object', properties: name === 'feast_life_play' && sourceRef ? { sourceRef: { type: 'string' } } : {} },
  }));
  return `throw new Error('静态检查不得执行插件');\nexport const ${prefix.toUpperCase()}_TOOL_DECLS = ${JSON.stringify(entries, null, 2)};\n`;
}

async function fixture(t, { feed = true, sourceRef = true, mention = true } = {}) {
  const base = await mkdtemp(join(tmpdir(), 'fun-linkage-'));
  cleanup(t, base);
  const root = join(base, 'fun-world');
  const sibling = join(base, 'feed-world');
  await mkdir(join(root, 'src'), { recursive: true });
  await mkdir(join(root, 'tools'));
  await writeFile(join(root, 'tools/check-linkage-contract.mjs'), await readFile(checker));
  const put = (file, source) => writeFile(join(base, file), source);
  for (const [directory, prefix, names] of [
    ['fun-world', 'fun', funNames], ...(feed ? [['feed-world', 'feast', feastNames]] : []),
  ]) {
    await mkdir(join(base, directory, 'src'), { recursive: true });
    await put(`${directory}/src/definition.js`, `import { ${prefix.toUpperCase()}_TOOL_DECLS } from './world.js';
export const ${prefix}Definition = { describe: { tools: describeTools(${prefix.toUpperCase()}_TOOL_DECLS) } };`);
    await put(`${directory}/src/world.js`, registry(prefix, names, sourceRef));
  }
  await put('fun-world/src/ENV_PROMPT.md', `feast_menu → feast_eat；feast_life_play${mention ? ' sourceRef' : ''}`);
  await put('fun-world/src/config.js', 'feast_* 只表示工具族');
  if (feed) {
    await mkdir(join(sibling, 'src/life'));
    await put('feed-world/src/life/storylink.js', 'fun_story_current');
    await put('feed-world/src/life/funlink.js', 'fun_go fun_home fun_* fun_story_* /fun_[a-z]+/');
  }
  return { root, put, run: () => {
    const lines = [];
    const status = checkLinkageContract(root, (line) => lines.push(line));
    return { status, output: lines.join('\n') };
  } };
}

test('跨仓校验：双向工具和 sourceRef 均有效，只读取源码而不执行插件', async (t) => {
  const sample = await fixture(t);
  const result = sample.run();
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /sourceRef 已声明/);
  assert.match(result.output, /仅静态读源码/);
});

test('跨仓校验 CLI：没有同级仓库时成功跳过，路径不受 cwd 影响', async (t) => {
  const sample = await fixture(t, { feed: false });
  const direct = sample.run();
  assert.equal(direct.status, 0, direct.output);
  assert.match(direct.output, /SKIP.*独立安装/);
  const cli = spawnSync(process.execPath, [join(sample.root, 'tools/check-linkage-contract.mjs')], { cwd: tmpdir(), stdio: 'ignore' });
  assert.equal(cli.status, 0);
});

test('跨仓校验 CLI：从其他 cwd 仍能找到脚本所在仓库和同级仓库', async (t) => {
  const sample = await fixture(t);
  const cli = spawnSync(process.execPath, [join(sample.root, 'tools/check-linkage-contract.mjs')], { cwd: tmpdir(), stdio: 'ignore' });
  assert.equal(cli.status, 0);
});

test('跨仓校验：storylink 与 funlink 中的失效工具分别报错，摘要不能冒充注册', async (t) => {
  const sample = await fixture(t);
  await sample.put('feed-world/src/life/storylink.js', 'fun_story_removed');
  await sample.put('feed-world/src/life/funlink.js', 'fun_outing_removed');
  await sample.put('fun-world/src/definition.js', `import { FUN_TOOL_DECLS } from './world.js';
const TOOL_SUMMARIES = { fun_story_removed: {}, fun_outing_removed: {} };
export const funDefinition = { describe: { tools: describeTools(FUN_TOOL_DECLS) } };`);
  const result = sample.run();
  assert.equal(result.status, 1);
  assert.match(result.output, /storylink\.js.*未注册：fun_story_removed/);
  assert.match(result.output, /funlink\.js.*未注册：fun_outing_removed/);
});

test('跨仓校验：提示、配置、回执中的 feast 工具全部核对', async (t) => {
  const sample = await fixture(t);
  await sample.put('fun-world/src/ENV_PROMPT.md', 'feast_prompt_missing');
  await sample.put('fun-world/src/config.js', 'feast_config_missing');
  await sample.put('fun-world/src/world.js', registry('fun', funNames) + '\n// feast_receipt_missing');
  const result = sample.run();
  assert.equal(result.status, 1);
  for (const name of ['feast_prompt_missing', 'feast_config_missing', 'feast_receipt_missing']) assert.ok(result.output.includes(`未注册：${name}`));
});

test('跨仓校验：sourceRef 必须在 feast_life_play 的直接参数中声明', async (t) => {
  const sample = await fixture(t, { sourceRef: false });
  const entries = [
    { name: 'feast_menu', parameters: { properties: { sourceRef: { type: 'string' } } } },
    { name: 'feast_eat', parameters: { properties: {} } },
    { name: 'feast_life_play', description: '支持 sourceRef？', parameters: { properties: {
      note: { type: 'object', properties: { sourceRef: { type: 'string' } } },
    } } },
  ];
  await sample.put('feed-world/src/world.js', `export const FEAST_TOOL_DECLS = ${JSON.stringify(entries)};`);
  const result = sample.run();
  assert.equal(result.status, 1);
  assert.match(result.output, /feast_life_play\.parameters\.properties\.sourceRef 未声明/);
});

test('跨仓校验：未提 sourceRef 时不额外要求它', async (t) => {
  const sample = await fixture(t, { sourceRef: false, mention: false });
  const result = sample.run();
  assert.equal(result.status, 0, result.output);
});

test('跨仓校验：同级仓库存在但缺文件时不能当作独立安装跳过', async (t) => {
  const sample = await fixture(t);
  await unlink(join(sample.root, '../feed-world/src/definition.js'));
  const result = sample.run();
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.output, /SKIP/);
});

test('跨仓校验：definition 未实际引用注册表时失败', async (t) => {
  const sample = await fixture(t);
  await sample.put('fun-world/src/definition.js', 'export const funDefinition = { describe: { tools: [] } };');
  const result = sample.run();
  assert.equal(result.status, 1);
  assert.match(result.output, /注册列表为空/);
});

test('联动配置：旧字段与默认值冲突时仍迁移，热改任一别名都双写，重复读取不重写', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'fun-linkage-alias-'));
  const cfg = { ...DEFAULTS, enabled: true, funHomeAutoGo: true, funAskReport: true };
  const writes = [];
  const world = new FunWorld({ dataDir: directory, cfg, persist: (patch) => writes.push({ ...patch }) });
  cleanup(t, directory, world);
  await world.start({ log: { info() {}, warn() {} } });
  assert.equal(cfg.funAutoOuting, true);
  assert.equal(cfg.funShareAfter, true);
  for (const [primary, legacy] of [['funAutoOuting', 'funHomeAutoGo'], ['funShareAfter', 'funAskReport']]) {
    const read = primary === 'funAutoOuting' ? () => world.envPromptVars()
      : () => world.webUi('zh').invoke('places', 'list', []);
    for (const key of [primary, legacy]) {
      const value = !cfg[key];
      cfg[key] = value;
      await read();
      assert.equal(cfg[primary], value);
      assert.equal(cfg[legacy], value);
      assert.deepEqual(writes.at(-1), { [primary]: value, [legacy]: value });
      const count = writes.length;
      await read();
      assert.equal(writes.length, count);
    }
  }
});

test('联动提示：默认关闭不提示外部工具，明确可选同步与行程防重，回家不自动同步房间或调用其他工具', async (t) => {
  for (const terse of [false, true]) {
    const directory = await mkdtemp(join(tmpdir(), 'fun-linkage-home-'));
    const world = new FunWorld({ dataDir: directory, cfg: { enabled: true, funTerseReceipts: terse }, now: () => Date.parse('2026-12-01T14:00:00+08:00') });
    cleanup(t, directory, world);
    await world.start({ log: { info() {}, warn() {} }, cognition: { request() { assert.fail('回家不得调用外部模型或插件'); } } });
    const call = (name, args = {}) => world.tools().find((tool) => tool.name === name).handler(args);
    assert.equal(world.tools().some(({ name }) => name === 'fun_home_room'), false);
    const roomFile = join(directory, 'fun/home/room.json');
    await mkdir(join(directory, 'fun/home'), { recursive: true });
    await writeFile(roomFile, '旧房档即使损坏也不可覆盖');
    const roomBefore = await readFile(roomFile);
    const go = await call('fun_go', { place: '奶茶店' });
    const wander = await call('fun_wander', { consume: '珍珠奶茶' });
    const result = await call('fun_home');
    const saved = JSON.parse(await readFile(world.stateFile(), 'utf8'));
    assert.equal(saved.trips.length, 1);
    assert.match(wander.text, /喝了：珍珠奶茶/);
    assert.match(result.text, /喝了珍珠奶茶/);
    for (const [phase, receipt] of [['进门', go], ['吃喝', wander], ['回家', result]]) {
      await t.test(`默认关闭（精简回执 ${terse}）：${phase}不提示 feast 工具`, () => {
        assert.doesNotMatch(receipt.text, /feast_life_adjust|feast_life_play|feast_menu|feast_eat/);
      });
    }
    assert.deepEqual(await readFile(roomFile), roomBefore);
  }
  const prompt = await readFile(fileURLToPath(new URL('../src/ENV_PROMPT.md', import.meta.url)), 'utf8');
  assert.match(prompt, /只记品类，不等于「鱼的每一天」的吃饭记账/);
  assert.match(prompt, /开启联动且实际用 `feast_menu` → `feast_eat`/);
  assert.match(prompt, /id\/runId 作 `sourceRef` 防重/);
  assert.doesNotMatch(prompt, /fun_home_room|同步姿势/);
  assert.match(prompt, /不自动互写/);
});

test('联动开关独立矩阵：funAutoOuting × funShareAfter × funTasteFromFeast 互不串扰', async (t) => {
  const combinations = [];
  for (const funAutoOuting of [false, true]) {
    for (const funShareAfter of [false, true]) {
      for (const funTasteFromFeast of [false, true]) {
        combinations.push({ funAutoOuting, funShareAfter, funTasteFromFeast });
      }
    }
  }
  for (const combo of combinations) {
    const { funAutoOuting, funShareAfter, funTasteFromFeast } = combo;
    const label = `auto=${funAutoOuting} share=${funShareAfter} taste=${funTasteFromFeast}`;
    await t.test(label, async (st) => {
      const directory = await mkdtemp(join(tmpdir(), 'fun-linkage-matrix-'));
      const cfg = {
        ...DEFAULTS,
        enabled: true,
        funAutoOuting,
        funHomeAutoGo: funAutoOuting,
        funShareAfter,
        funAskReport: funShareAfter,
        funTasteFromFeast,
      };
      const world = new FunWorld({ dataDir: directory, cfg, now: () => Date.parse('2026-12-01T14:00:00+08:00') });
      cleanup(st, directory, world);
      await world.start({ log: { info() {}, warn() {} } });
      const call = (name, args = {}) => world.tools().find((tool) => tool.name === name).handler(args);

      // 1) envPromptVars().fun_places_block：自动出门段受 funAutoOuting 控制，末句 feast_life_play 仅随 funShareAfter 开关
      const block = world.envPromptVars().fun_places_block;
      if (funAutoOuting) {
        assert.match(block, /主人允许你自己出门/);
        assert.match(block, /feast_life_now/);
        assert.match(block, /feast_life_adjust/);
        assert.doesNotMatch(block, /feast_menu|feast_eat/);
        if (funShareAfter) assert.match(block, /回来用 feast_life_play 记一笔。/);
        else assert.doesNotMatch(block, /feast_life_play/);
      } else {
        assert.equal(block, '');
      }

      // 2) fun_go：日程/记账提示仅随 funShareAfter
      const go = await call('fun_go', { place: '奶茶店' });
      assert.doesNotMatch(go.text, /feast_life_now|feast_menu|feast_eat/);
      if (funShareAfter) {
        assert.match(go.text, /feast_life_adjust/);
        assert.match(go.text, /feast_life_play/);
      } else {
        assert.doesNotMatch(go.text, /feast_life_adjust|feast_life_play/);
      }

      // 3) fun_wander（吃喝）：味道工具提示仅随 funTasteFromFeast
      const wander = await call('fun_wander', { area: '点单的档口', consume: '珍珠奶茶' });
      assert.doesNotMatch(wander.text, /feast_life_now|feast_life_adjust|feast_life_play/);
      if (funTasteFromFeast) {
        assert.match(wander.text, /feast_menu/);
        assert.match(wander.text, /feast_eat/);
      } else {
        assert.doesNotMatch(wander.text, /feast_menu|feast_eat|九维|味道别自己编/);
      }

      // 4) fun_home：回家记账/汇报提示仅随 funShareAfter
      const home = await call('fun_home', {});
      assert.doesNotMatch(home.text, /feast_life_now|feast_life_adjust|feast_menu|feast_eat/);
      if (funShareAfter) {
        assert.match(home.text, /feast_life_play/);
        assert.match(home.text, /跟主人说一句/);
      } else {
        assert.doesNotMatch(home.text, /feast_life_play|跟主人说一句/);
      }
    });
  }

  // 热切换 funShareAfter 时，funAutoOuting 的提示词段同步增删 feast_life_play
  const directory = await mkdtemp(join(tmpdir(), 'fun-linkage-hot-'));
  const cfg = { ...DEFAULTS, enabled: true, funAutoOuting: true, funHomeAutoGo: true, funShareAfter: false, funAskReport: false };
  const world = new FunWorld({ dataDir: directory, cfg, now: () => Date.parse('2026-12-01T14:00:00+08:00') });
  cleanup(t, directory, world);
  await world.start({ log: { info() {}, warn() {} } });
  assert.doesNotMatch(world.envPromptVars().fun_places_block, /feast_life_play/);
  cfg.funShareAfter = true;
  assert.match(world.envPromptVars().fun_places_block, /回来用 feast_life_play 记一笔。/);
  cfg.funShareAfter = false;
  assert.doesNotMatch(world.envPromptVars().fun_places_block, /feast_life_play/);
});
