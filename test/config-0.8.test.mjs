import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FunWorld } from '../src/world.js';
import { DEFAULTS, configGroup, text } from '../src/config.js';

function fakeSecrets() {
  let saved = false;
  let loaded = false;
  const store = {
    get status() { return { saved, supported: true, available: saved, apiUrlMask: saved ? '••••••••' : '', apiKeyMask: saved ? '••••••••' : '', model: '' }; },
    async load() { loaded = true; return { ok: true, dm: store.status }; },
    async legacyEndpoint() { return { apiUrl: '', model: '' }; },
    async rewriteKeyOnly() { return { ok: true, dm: store.status }; },
    async cognition(host) { await store.load(); return saved ? { storyDmDirect: true, request: async () => ({ text: 'OK' }) } : host; },
    async testConnection() { return saved ? { ok: true, message: '连接成功。' } : { ok: false, error: '请先保存 API Key。' }; },
    async save() { saved = true; return { ok: true, dm: store.status }; },
    async clear() { saved = false; return { ok: true, dm: store.status }; },
    get loaded() { return loaded; },
  };
  return store;
}

async function boot(t, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'fun-config-08-'));
  const world = new FunWorld({ dataDir: dir, cfg: options.cfg ?? {}, persist: options.persist,
    ...(options.storySecretsFactory ? { storySecretsFactory: options.storySecretsFactory } : {}) });
  await world.start({ cognition: { request: async () => ({ text: 'host' }) }, log: { info() {}, warn() {} } });
  t.after(async () => { await world.stop(); await rm(dir, { recursive: true, force: true }); });
  return { dir, world, call: (method, payload = {}) => world.webUi().invoke('story', method, [payload]) };
}

test('宿主保留三项日常设置和十七项高级设置，偶遇与直接解锁默认开启', () => {
  assert.equal(DEFAULTS.funStoryFree, true);
  assert.equal(DEFAULTS.funStoryFreeTurns, 200);
  assert.equal(DEFAULTS.funAutoOuting, false);
  assert.equal(DEFAULTS.funShareAfter, false);
  assert.equal(DEFAULTS.funAskReport, false);
  assert.equal(DEFAULTS.funTasteFromFeast, false);
  const schema = configGroup().schema.properties;
  // 主持方式、接口地址与模型名只在「故事手账 → 设置」出现，配置页不再平铺这三项；
  // 三个键仍留在 DEFAULTS 里，面板保存照旧写回 cfg。
  for (const key of ['funStoryDM', 'funStoryDmUrl', 'funStoryDmModel']) {
    assert.equal(schema['worlds.fun.' + key], undefined, key + ' must not appear in host configuration');
    assert.ok(Object.hasOwn(DEFAULTS, key), key + ' must remain a persisted default');
  }
  assert.equal(DEFAULTS.funTerseReceipts, false);
  assert.equal(DEFAULTS.funPanelNotifyOnGo, true);
  assert.equal(DEFAULTS.funStoryAutoImageCadence, 'segment');
  assert.equal(Object.keys(schema).length, 20);
  for (const key of ['funStoryEncounters', 'funStoryDirect']) {
    assert.equal(DEFAULTS[key], true);
    assert.equal(schema[`worlds.fun.${key}`].type, 'boolean');
  }
  for (const language of ['zh', 'en']) {
    const terse = configGroup(language).schema.properties['worlds.fun.funTerseReceipts'];
    assert.equal(terse.type, 'boolean');
    assert.ok(terse.title && terse.description);
  }
  const regular = Object.entries(schema).filter(([, value]) => !String(value.title).startsWith('高级 · '));
  assert.deepEqual(regular.map(([key]) => key), ['worlds.fun.funOn', 'worlds.fun.funAutoOuting', 'worlds.fun.funShareAfter']);
  const restartRequired = ['worlds.fun.funStoryTextOn', 'worlds.fun.funStoryAuthorInChat'];
  assert.deepEqual(Object.entries(schema).filter(([, value]) => value['x-hot'] === false).map(([key]) => key), restartRequired);
  assert.deepEqual(Object.entries(schema).filter(([, value]) => value['x-hot'] === true), []);
  for (const key of restartRequired) assert.doesNotMatch(schema[key].description, /重启|restart/i);
  assert.equal(schema['worlds.fun.funStoryFreeTurns'].default, undefined);
  assert.equal(schema['worlds.fun.funStoryFreeTurns'].maximum, 200);
});

test('legacy outing/report keys migrate to the new names and writes keep both aliases synchronized', async (t) => {
  for (const report of [false, true]) {
    const cfg = { funHomeAutoGo: true, funAskReport: report };
    const writes = [];
    const r = await boot(t, { cfg, persist: (patch) => { writes.push({ ...patch }); Object.assign(cfg, patch); } });
    assert.equal(cfg.funAutoOuting, true);
    assert.equal(cfg.funHomeAutoGo, true);
    assert.equal(cfg.funShareAfter, report);
    assert.equal(cfg.funAskReport, report);
    assert.ok(writes.some((patch) => patch.funAutoOuting === true && patch.funHomeAutoGo === true));
    assert.ok(writes.some((patch) => patch.funShareAfter === report && patch.funAskReport === report));
    cfg.funAutoOuting = false;
    r.world.envPromptVars();
    assert.equal(cfg.funHomeAutoGo, false);
  }
});

test('explicit cross-world opt-ins survive default backfill and synchronize the report alias', async (t) => {
  const cfg = { funShareAfter: true, funTasteFromFeast: true };
  const writes = [];
  await boot(t, { cfg, persist: (patch) => { writes.push({ ...patch }); Object.assign(cfg, patch); } });
  assert.equal(cfg.funShareAfter, true);
  assert.equal(cfg.funAskReport, true);
  assert.equal(cfg.funTasteFromFeast, true);
  assert.ok(writes.some((patch) => patch.funShareAfter === true && patch.funAskReport === true));
  assert.ok(writes.every((patch) => !Object.hasOwn(patch, 'funTasteFromFeast')));
});

test('host-default mode never constructs or reads the DPAPI store, including settings and test RPC', async (t) => {
  let constructed = 0;
  const r = await boot(t, { storySecretsFactory: () => { constructed += 1; return fakeSecrets(); } });
  assert.equal(constructed, 0);
  const settings = await r.call('storySettings');
  assert.equal(settings.dmEnabled, false);
  assert.equal(constructed, 0);
  const tested = await r.call('testStoryDm');
  assert.equal(tested.ok, false);
  assert.equal(constructed, 0);
});

test('external DM selector is hot, persists configuration, and exposes a safe connection test', async (t) => {
  const cfg = {};
  let store;
  const r = await boot(t, { cfg, persist: (patch) => Object.assign(cfg, patch),
    storySecretsFactory: () => { store = fakeSecrets(); return store; } });
  const saved = await r.call('saveStorySettings', { dmEnabled: true, apiUrl: 'https://example.test/v1', model: 'test-model' });
  assert.equal(saved.ok, true, saved.error);
  assert.equal(cfg.funStoryDM, true);
  assert.equal(cfg.funStoryDmUrl, 'https://example.test/v1');
  assert.equal(cfg.funStoryDmModel, 'test-model');
  assert.ok(store?.loaded);
  await r.call('saveStorySettings', { apiKey: 'offline-test-key' });
  const tested = await r.call('testStoryDm');
  assert.deepEqual(tested, { ok: true, message: '连接成功。' });
});

test('image selector maps off, delegation, and direct modes without losing loopback validation', async (t) => {
  const cfg = {};
  const r = await boot(t, { cfg, persist: (patch) => Object.assign(cfg, patch) });
  assert.equal((await r.call('saveStorySettings', { imageMode: 'off' })).ok, true);
  assert.equal(cfg.funStoryImages, false);
  assert.equal((await r.call('saveStorySettings', { imageMode: 'delegate' })).ok, true);
  assert.equal(cfg.funStoryImages, true);
  assert.equal(cfg.funStoryImageSource, '');
  const invalid = await r.call('saveStorySettings', { imageMode: 'comfyui', imageSource: 'https://example.test' });
  assert.equal(invalid.ok, false);
  const direct = await r.call('saveStorySettings', { imageMode: 'comfyui', imageSource: 'http://127.0.0.1:8188' });
  assert.equal(direct.ok, true, direct.error);
  assert.equal(cfg.funStoryImages, true);
  assert.equal(cfg.funStoryImageSource, 'http://127.0.0.1:8188');
});

test('storage clear disclosure and funOn descriptions match actual clear and prompt scopes in zh and en', () => {
  const zhNote = text('zh').storage.note;
  assert.doesNotMatch(zhNote, /一概不动/);
  for (const token of ['state.json', '行程', '珍藏', '收藏账本', '探索', '故事进度', '正史', '足迹', '回收站', '名单', '旧心愿', 'venues.json', 'stories.json', 'story-secrets.json', 'story-images/', 'home/', 'fun/', '旧房间备份 JSON', '无法恢复']) {
    assert.ok(zhNote.includes(token), `zh storage.note missing ${token}`);
  }

  const enNote = text('en').storage.note;
  assert.doesNotMatch(enNote, /nothing else is touched/i);
  for (const pattern of [/state\.json/, /active or paused trips/i, /keepsake/i, /collection ledger/i, /exploration/i, /story progress/i, /canon/i, /footprints/i, /recycle bin/i, /party list/i, /wishes/i, /venues\.json/, /stories\.json/, /story-secrets\.json/, /story-images\//, /home\//, /fun\//, /legacy room backup JSON cannot restore/i]) {
    assert.match(enNote, pattern, `en storage.note missing ${pattern}`);
  }

  const zhFunOn = configGroup('zh').schema.properties['worlds.fun.funOn'].description;
  const enFunOn = configGroup('en').schema.properties['worlds.fun.funOn'].description;
  assert.doesNotMatch(zhFunOn, /场所清单|地点清单/);
  assert.doesNotMatch(enFunOn, /venue list/i);
  assert.match(zhFunOn, /动态提示块/);
  assert.match(enFunOn, /dynamic prompt blocks/i);
});
