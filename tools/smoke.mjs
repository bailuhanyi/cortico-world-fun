#!/usr/bin/env node
/**
 * dry-mount 冒烟：按宿主的调用顺序，把扩展**真加载一遍**，看契约有没有踩线。
 *
 * 宿主加载一个 World 大致是：
 *   1. `import(包入口)` 拿 default export（必须是 WorldDefinition）
 *   2. 读 `id` / `label` / `defaults()` / `preflight()`
 *   3. `create(ctx)` 拿实例（**必须纯**：不读盘、不建目录、不起定时器）
 *   4. `start(host)` 之后才 `tools()` / `envPromptVars()` / `webUi()`
 *   5. 停的时候 `stop()`
 *
 * 这里把这套顺序跑一遍，重点验：
 *   - default export 的形状对不对（认证会查）
 *   - `create()` 纯不纯（目录里不能多出东西）
 *   - `envPromptVars()` 在我们的模板文件在/不在两种情况下都不抛错
 *   - 六个工具拿得到、`fun_go` 能进门
 *   - `webUi()` 的 config 路径都在 `worlds.fun.` 段里
 *
 * 不用 `node --test`，直接 `node tools/smoke.mjs`，退出码 0 = 全过。
 */
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import definition, { funDefinition, FUN_TOOL_DECLS, FunWorld, VENUES } from '../src/index.js';
import { DEFAULTS } from '../src/config.js';

const TZ = 'Asia/Shanghai';
let failures = 0;
const ok = (cond, what, extra = '') => {
  if (cond) {
    console.log(`  ok   ${what}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${what}${extra ? ` → ${extra}` : ''}`);
  }
};

console.log('1) 入口形状');
ok(definition === funDefinition, 'default export 就是 funDefinition');
ok(funDefinition.id === 'fun', 'id 是 fun');
ok(funDefinition.label === '从0开始的肥鱼大冒险', 'label 是 从0开始的肥鱼大冒险');
ok(typeof funDefinition.defaults === 'function', 'defaults 是函数');
ok(typeof funDefinition.preflight === 'function', 'preflight 是函数');
ok(typeof funDefinition.create === 'function', 'create 是函数');
ok(Array.isArray(funDefinition.describe?.tools), 'describe.tools 是数组');
ok(Array.isArray(funDefinition.describe?.events) && funDefinition.describe.events.length === 0, '不再声明叫醒事件：自己出门跟着「她自己的时间」');

console.log('2) defaults / preflight');
const d = funDefinition.defaults();
ok(typeof d === 'object' && d !== null, 'defaults() 返回对象');
ok(d.enabled === false, 'defaults().enabled 恒为 false（启用由部署决定）');
// 数量绑到 DEFAULTS / configGroup 本身：加配置项时这条不该红，
// 红的是「某个配置项没出现在面板上」那种真问题。
ok(Object.keys(d).length === Object.keys(DEFAULTS).length,
  `defaults 与 DEFAULTS 键数一致（实际 ${Object.keys(d).length}）`);
funDefinition.preflight({ cfg: {} });
ok(true, 'preflight 不抛');
const d2 = funDefinition.defaults();
ok(typeof d.enabled === 'boolean' && typeof Object.isFrozen === 'function' && d !== d2, 'defaults() 每次给新对象（不改共享 DEFAULTS）');

console.log('3) create() 必须是纯的');
const pureDir = await mkdtemp(join(tmpdir(), 'fun-smoke-pure-'));
const ctx = { cfg: {}, dataDir: pureDir, timezone: TZ, persist: () => { throw new Error('create 期间不该 persist'); } };
const ghost = funDefinition.create(ctx);
ok(ghost instanceof FunWorld, 'create 返回 FunWorld 实例');
ok((await readdir(pureDir)).length === 0, 'create 之后目录还是空的（不建目录）');
await rm(pureDir, { recursive: true, force: true });

console.log('4) start / tools / envPromptVars / webUi');
const dir = await mkdtemp(join(tmpdir(), 'fun-smoke-'));
const logged = [];
const host = { log: { info: (m, meta) => logged.push([m, meta]), warn: (m) => logged.push([`WARN ${m}`]), error() {} } };
const world = new FunWorld({ cfg: { enabled: true }, dataDir: dir, timezone: TZ, persist: () => {} });
await world.start(host);
ok(logged.some(([m]) => /从0开始的肥鱼大冒险已启动/.test(m)), 'start 打了启动日志');

const names = world.tools().map((t) => t.name).sort();
// 0.8.0 公共工具契约；数量由 tools-contract.test.mjs 精确钉住。
const MUST_HAVE = ['fun_go', 'fun_home', 'fun_journal', 'fun_place_save', 'fun_places', 'fun_wander'];
const missing = MUST_HAVE.filter((n) => !names.includes(n));
ok(!missing.length, `工具都在：${names.join(',')}${missing.length ? `（缺 ${missing.join(',')}）` : ''}`);
const declared = FUN_TOOL_DECLS.map((t) => t.name);
ok(names.every((n) => declared.includes(n)), 'tools() 里的每一项都在 FUN_TOOL_DECLS 里');
// 默认 14 个运行时工具；fun_story 作者工具保留声明但默认隐藏。
ok(names.length === 14 && names.length === declared.length - 1, `默认 14 个工具（${names.length}/${declared.length}）`);
const storyOff = new FunWorld({ cfg: { enabled: true, funStoryTextOn: false }, dataDir: join(dir, 'story-off'), timezone: TZ });
await storyOff.start(host);
ok(storyOff.tools().length === 8, '关掉文字通道后保留 6 个非故事工具与 2 个故事只读查询');
await storyOff.stop();
for (const t of world.tools()) {
  ok(typeof t.handler === 'function', `${t.name} 有 handler`);
  ok(typeof t.description === 'string' && t.description.length > 10, `${t.name} 有描述`);
  ok(t.parameters?.type === 'object', `${t.name} 有 parameters`);
}

// 提示词不常驻地点清单，全部预设仍可按需查询。
let vars;
try {
  vars = world.envPromptVars();
  ok(true, 'envPromptVars() 不抛');
} catch (err) {
  ok(false, 'envPromptVars() 不抛', err.message);
  vars = {};
}
ok(typeof vars.fun_places_block === 'string', 'fun_places_block 是字符串');
ok(vars.fun_places_block === '', '地点清单不常驻提示词');
const queriedPlaces = await world.tools().find((t) => t.name === 'fun_places').handler({ all: true });
for (const v of VENUES) ok(queriedPlaces.text.includes(v.name), `按需查询里有 ${v.name}`);

// 关掉 funOn：不注入
const offWorld = new FunWorld({ cfg: { enabled: true, funOn: false }, dataDir: join(dir, 'fun-off'), timezone: TZ });
await offWorld.start(host);
ok(offWorld.envPromptVars().fun_places_block === '', 'funOn 关掉后不注入场所清单');
await offWorld.stop();

const ui = world.webUi('zh');
ok(ui.label === '从0开始的肥鱼大冒险', 'webUi label');
ok(Array.isArray(ui.lamps) && ui.lamps.length === 1, 'webUi 有一盏灯');
ok(Array.isArray(ui.config) && ui.config.length === 1, 'webUi 一组配置');
ok(ui.promptDocs?.[0]?.key === 'worlds.fun.env', 'webUi 的 promptDocs key 是 worlds.fun.env');
const cfgPaths = Object.keys(ui.config[0].schema.properties);
ok(cfgPaths.every((p) => p.startsWith('worlds.fun.')), `配置路径都在 worlds.fun. 段：${cfgPaths.join(',')}`);
// Two deprecated config aliases remain in DEFAULTS for old-profile reads and
// synchronized writes, but intentionally are not shown as duplicate UI items.
// 主持方式、接口地址与模型名同理：仍在 DEFAULTS 里持久化，但只在
// 「故事手账 → 设置」出现，配置页不再平铺这三项。
const PANEL_ONLY_KEYS = ['funStoryDM', 'funStoryDmUrl', 'funStoryDmModel'];
const configKeys = Object.keys(DEFAULTS)
  .filter((key) => !['enabled', 'funAskReport', 'funHomeAutoGo', ...PANEL_ONLY_KEYS].includes(key));
ok(cfgPaths.length === configKeys.length && cfgPaths.length === 20,
  `面板配置项保持 3 个常用项 + 17 个高级项（实际 ${cfgPaths.length}）`);
const configProperties = ui.config[0].schema.properties;
const ordinaryCount = Object.values(configProperties).filter((property) => !String(property.title).startsWith('高级 · ')).length;
const advancedCount = Object.values(configProperties).filter((property) => String(property.title).startsWith('高级 · ')).length;
ok(ordinaryCount === 3 && advancedCount === 17, `普通 ${ordinaryCount} 项、高级 ${advancedCount} 项`);
for (const key of ['funStoryEncounters', 'funStoryDirect']) {
  const property = configProperties[`worlds.fun.${key}`];
  ok(property?.type === 'boolean' && property.title.startsWith('高级 · ') && DEFAULTS[key] === true,
    `${key} 是默认开启的独立高级开关`);
}
for (const key of PANEL_ONLY_KEYS) {
  ok(!cfgPaths.includes(`worlds.fun.${key}`), `${key} 只在故事手账设置里，不进配置页`);
}
for (const alias of ['funAskReport', 'funHomeAutoGo']) {
  ok(!cfgPaths.includes(`worlds.fun.${alias}`), `${alias} 仅作兼容别名，不重复显示`);
}
for (const key of configKeys) {
  ok(cfgPaths.includes(`worlds.fun.${key}`), `面板上声明了 ${key}`);
}

console.log('5) 真跑一趟');
const tool = (n) => world.tools().find((t) => t.name === n).handler;
const places = await tool('fun_places')({});
ok(/能去逛的/.test(places.text), 'fun_places 有正文');
const go = await tool('fun_go')({ place: '海洋馆' });
ok(/进了海洋馆/.test(go.text), 'fun_go 进门');
const wander = await tool('fun_wander')({ buy: '鲸鱼挂件', photo: '海底隧道正中间' });
ok(/海洋馆 · /.test(wander.text), 'fun_wander 逛了一处');
const home = await tool('fun_home')({});
ok(/回家：这一趟在海洋馆/.test(home.text), 'fun_home 回家');
ok(/scene 填「水族馆」/.test(home.text), '回家回执里的 scene 是水族馆');
ok(!/feast_life_play/.test(home.text), '默认回家回执不提 feast_life_play');
const view = await tool('fun_journal')({ view: 'trips' });
ok(/海洋馆/.test(view.text), '纪念册记得住');
const start = await tool('fun_places')({ now: true });
ok(/fun_go 进门/.test(start.text), 'fun_places now 给出此刻走法');

console.log('6) 坏输入不炸');
const bad1 = await tool('fun_go')({ place: '火星' });
ok(bad1.failed === true && /没听说过/.test(bad1.text), '报不存在的地方：failed 但不抛');
const bad2 = await tool('fun_wander')({ area: { evil: true } });
ok(typeof bad2.text === 'string', 'object 当 area：给字符串回执');
const bad3 = await tool('fun_places')({ count: 'abc' });
ok(typeof bad3.text === 'string' && !bad3.failed, 'count 坏值回落默认');

console.log('7) stop');
await world.stop();
const r = await tool('fun_places')({});
ok(r.failed === true && /失败/.test(r.text), '停之后再调工具：failed 回执，不抛');
ok(logged.every(([m]) => typeof m === 'string'), '输出是字符串');

await rm(dir, { recursive: true, force: true });

console.log('');
if (failures) {
  console.log(`X ${failures} 项没过`);
  process.exit(1);
}
console.log('全部通过');
