import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DEFAULTS } from '../src/config.js';
import { FunWorld } from '../src/world.js';
import { VENUES } from '../src/venues.js';
import { migrateSampleVenue, migratePromotedVenues, markVenueMigration, RETIRED_SAMPLE_VENUE_ID,
  VENUE_MIGRATION_SUFFIX, PROMOTED_VENUE_MIGRATION_SUFFIX, PROMOTED_OVERRIDES_BACKUP_SUFFIX } from '../src/story-venue-migration.js';
import { cleanup } from './tmp.mjs';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const retired = { id: RETIRED_SAMPLE_VENUE_ID, name: '旧样章场所' };

async function rig(t) {
  const dir = await fs.mkdtemp(join(tmpdir(), 'fun-venue-033-'));
  cleanup(t, dir);
  return { dir, file: join(dir, 'venues.json') };
}

test('venue migration backs up exact original bytes and removes only the retired fixed ID', async (t) => {
  const { dir, file } = await rig(t);
  const custom = { id: 'user-mine', name: '溪边的漂流信', custom: { untouched: true } };
  const raw = { venues: [retired, custom], overrides: { cafe: { desc: '我的设置' } }, future: { keep: 7 } };
  const original = '\r\n' + JSON.stringify(raw) + '\r\n';
  await fs.writeFile(file, original);
  const result = await migrateSampleVenue(file);
  assert.equal(result.ok, true);
  assert.equal(result.migrated, true);
  assert.equal(await fs.readFile(result.backup, 'utf8'), original);
  assert.deepEqual(JSON.parse(await fs.readFile(file)), { ...raw, venues: [custom] });
  assert.equal((await fs.readdir(dir)).filter((name) => name.endsWith('.bak')).length, 1);
});

test('venue migration is one-time and does not remove later user creations with the same ID', async (t) => {
  const { file } = await rig(t);
  await fs.writeFile(file, JSON.stringify([retired]));
  assert.equal((await migrateSampleVenue(file)).ok, true);
  const later = JSON.stringify([{ id: RETIRED_SAMPLE_VENUE_ID, name: '自己重建的地点' }]);
  await fs.writeFile(file, later);
  assert.equal((await migrateSampleVenue(file)).migrated, false);
  assert.equal(await fs.readFile(file, 'utf8'), later);
});

test('backup failure leaves venue bytes untouched and never attempts replacement', async (t) => {
  const { file } = await rig(t);
  const original = JSON.stringify({ venues: [retired], overrides: {} });
  await fs.writeFile(file, original);
  let replacements = 0;
  const io = { ...fs, writeFile: async (target, ...args) => {
    if (String(target).endsWith('.bak')) throw new Error('test backup failure');
    return fs.writeFile(target, ...args);
  }, rename: async (...args) => { replacements++; return fs.rename(...args); } };
  const result = await migrateSampleVenue(file, io);
  assert.equal(result.ok, false);
  assert.equal(replacements, 0);
  assert.equal(await fs.readFile(file, 'utf8'), original);
});

test('replacement failure preserves original and recovery backup and removes only its own temporary file', async (t) => {
  const { dir, file } = await rig(t);
  const original = JSON.stringify([retired, { id: 'user-keep', name: '保留的地点' }]);
  await fs.writeFile(file, original);
  const result = await migrateSampleVenue(file, { ...fs, rename: async () => { throw new Error('test rename failure'); } });
  assert.equal(result.ok, false);
  assert.equal(await fs.readFile(file, 'utf8'), original);
  const files = await fs.readdir(dir);
  assert.equal(files.some((name) => name.endsWith('.tmp')), false);
  const backup = files.find((name) => name.endsWith('.bak'));
  assert.equal(await fs.readFile(join(dir, backup), 'utf8'), original);
});

test('empty new installs remain read-only; first author save can mark migration complete before writing', async (t) => {
  const { dir, file } = await rig(t);
  assert.equal((await migrateSampleVenue(file)).ok, true);
  assert.deepEqual(await fs.readdir(dir), []);
  await markVenueMigration(file);
  const created = JSON.stringify({ venues: [{ id: RETIRED_SAMPLE_VENUE_ID, name: '作者作品地点' }] });
  await fs.writeFile(file, created);
  assert.equal((await migrateSampleVenue(file)).migrated, false);
  assert.equal(await fs.readFile(file, 'utf8'), created);
});

test('malformed venues are preserved without attempting migration', async (t) => {
  const { file } = await rig(t);
  await fs.writeFile(file, '{broken');
  assert.equal((await migrateSampleVenue(file)).ok, false);
  assert.equal(await fs.readFile(file, 'utf8'), '{broken');
});

const cases = [
  { label: '截断 JSON', bytes: () => '{"venues":[', error: /解析失败/ },
  { label: '目录占位', error: /无法读取/ },
  { label: '顶层异常', bytes: () => '{"unknown":true}', error: /损坏.*缺少 venues 或 overrides/ },
  { label: '自建条目损坏', bytes: (venues) => JSON.stringify({ venues: [...venues, { id: 'user-broken' }] }), error: /损坏.*venues\[1\]/ },
  { label: '覆盖条目损坏', bytes: (venues) => JSON.stringify({ venues, overrides: { cafe: { hours: { open: '99:00', close: '22:00' } } } }), error: /损坏.*overrides\.cafe\.hours/ },
];

async function damageVenueFile(file, scenario, venues) {
  if (scenario.bytes) {
    const original = Buffer.from(scenario.bytes(venues));
    await fs.writeFile(file, original);
    return async () => assert.deepEqual(await fs.readFile(file), original);
  }
  await fs.rm(file, { force: true });
  await fs.mkdir(file);
  const sentinel = join(file, 'original');
  const original = Buffer.from('directory sentinel');
  await fs.writeFile(sentinel, original);
  return async () => {
    assert.deepEqual(await fs.readdir(file), ['original']);
    assert.deepEqual(await fs.readFile(sentinel), original);
  };
}

for (const scenario of cases) {
  test(`无迁移标记时保护 ${scenario.label} 的 venues.json`, async (t) => {
    const { dir, file } = await rig(t);
    const promoted = VENUES.find(({ id }) => id === 'user-ezfvd');
    assert.ok(promoted);
    const assertOriginal = await damageVenueFile(file, scenario, [retired, promoted]);
    for (const migrate of [migrateSampleVenue, (target) => migratePromotedVenues(target, VENUES)]) {
      const result = await migrate(file);
      assert.equal(result.ok, false);
      assert.ok(result.error);
      await assertOriginal();
      assert.deepEqual(await fs.readdir(dir), ['venues.json']);
    }
  });
}

function makeWorld(dataDir) {
  return new FunWorld({ cfg: { ...DEFAULTS, enabled: true }, dataDir, timezone: 'Asia/Shanghai',
    now: () => Date.parse('2026-11-15T14:00:00+08:00'), persist() {} });
}

for (const scenario of cases) {
  test(`重启后保护 ${scenario.label} 的 venues.json 和待迁移地点册`, async (t) => {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const host = { log: { warn() {} } };
    const first = makeWorld(dir);
    let saved;
    try {
      await first.start(host);
      saved = await first.webUi().invoke('places', 'save', [{ name: '测试书屋', areas: ['书架'] }]);
      assert.equal(saved.ok, true);
    } finally {
      await first.stop();
    }
    for (const suffix of [VENUE_MIGRATION_SUFFIX, PROMOTED_VENUE_MIGRATION_SUFFIX]) {
      const marker = JSON.parse(await fs.readFile(`${venueFile}${suffix}`));
      assert.deepEqual(Object.values(marker), [true]);
    }
    const assertOriginal = await damageVenueFile(venueFile, scenario, [saved.venue]);
    const legacyId = 'place-pending';
    const libraryFile = join(dirname(venueFile), 'place-library', 'library.json');
    const legacyBytes = Buffer.from(`${JSON.stringify({ version: 1, revision: 3, recovery: null, data: {
      places: [{ id: legacyId, name: '待迁移地点', desc: '', kind: 'place', aliases: [], tags: [],
        style: '', scene: '', relations: [], cover: '', coverFocus: null }],
      extras: [], sources: [], homeId: legacyId, defaultStyle: '',
    } }, null, 2)}\n`);
    await fs.mkdir(dirname(libraryFile), { recursive: true });
    await fs.writeFile(libraryFile, legacyBytes);

    const world = makeWorld(dir);
    const warnings = [];
    try {
      await world.start({ log: { warn: (...args) => warnings.push(args) } });
      assert.ok(warnings.some(([, details]) => scenario.error.test(details?.error)));
      await assertOriginal();
      assert.deepEqual(await fs.readFile(libraryFile), legacyBytes);
      const ui = world.webUi();
      const before = await ui.invoke('locations', 'list', []);
      const { revision } = before;
      assert.equal(before.ok, true);
      assert.equal(revision, 3);
      assert.ok(before.places.some(({ id, preset }) => id === 'cafe' && preset));
      const placeList = await ui.invoke('places', 'list', []);
      assert.ok(placeList.places.some(({ id }) => id === 'cafe'));
      assert.ok(!placeList.places.some(({ id }) => id === saved.venue.id || id === legacyId));
      const operations = [
        ['places', 'save', { name: '新地点', areas: ['露台'] }],
        ['places', 'remove', { id: saved.venue.id }],
        ['places', 'reset', { id: 'cafe' }],
        ['places', 'resetAll', {}],
        ['locations', 'create', { revision, input: { name: '新地点', desc: '测试描述' } }],
        ['locations', 'update', { revision, id: 'cafe', patch: { style: '水彩' } }],
        ['locations', 'remove', { revision, id: legacyId }],
        ['locations', 'reset', { revision, id: 'cafe' }],
        ['locations', 'resetAll', { revision }],
        ['locations', 'commitImport', {}],
        ['locations', 'restoreImport', { revision, recoveryId: 'missing' }],
      ];
      const assertBlocked = async (result, label) => {
        assert.equal(result.ok, false, label);
        assert.match(result.error, scenario.error, label);
        assert.equal((await ui.invoke('locations', 'list', [])).revision, revision, label);
        await assertOriginal();
        assert.deepEqual(await fs.readFile(libraryFile), legacyBytes, label);
      };
      for (const [panel, method, payload] of operations) {
        await assertBlocked(await ui.invoke(panel, method, [payload]), `${panel}/${method}`);
      }
      const saveTool = world.tools().find(({ name }) => name === 'fun_place_save').handler;
      await assertBlocked(await saveTool({ name: '工具地点', desc: '测试描述' }), 'fun_place_save');
    } finally {
      await world.stop();
    }
    await assertOriginal();
    assert.deepEqual(await fs.readFile(libraryFile), legacyBytes);
  });
}

const customVenues = [{ id: 'user-old', name: '旧书屋', areas: ['书架'] }, { id: 'place-legacy', name: '旧地图点' }];
for (const [label, raw] of [
  ['旧数组', customVenues],
  ['仅 venues', { venues: customVenues }],
  ['预设覆盖层和自建地点', { venues: customVenues, overrides: { cafe: { desc: '自定义描述' } } }],
  ['仅预设覆盖层', { overrides: { cafe: { desc: '自定义描述' } } }],
]) {
  test(`正常加载并保存 ${label} 格式`, async (t) => {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    await fs.mkdir(dirname(venueFile));
    await fs.writeFile(venueFile, JSON.stringify(raw));
    const world = makeWorld(dir);
    try {
      await world.start({});
      const ui = world.webUi();
      const result = await ui.invoke('locations', 'list', []);
      const expected = Array.isArray(raw) ? raw : (raw.venues ?? []);
      for (const { id, name } of expected) assert.equal(result.places.find((entry) => entry.id === id)?.name, name);
      if (raw.overrides) assert.equal(result.places.find(({ id }) => id === 'cafe')?.desc, raw.overrides.cafe.desc);
      const saved = await ui.invoke('places', 'save', [{ name: '新书屋', areas: ['窗边'] }]);
      assert.equal(saved.ok, true);
      const persisted = JSON.parse(await fs.readFile(venueFile));
      assert.deepEqual(persisted.venues.map(({ id }) => id), [...expected.map(({ id }) => id), saved.venue.id]);
      assert.deepEqual(persisted.overrides, raw.overrides ?? {});
    } finally {
      await world.stop();
    }
  });
}

test('A：运行期间 venues.json 被改坏、外部改名、删除、外建或目录占位时拒写，不改 library.json 也不递增 revision', async (t) => {
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);

  // 场景 1 & 2：先经真实地点册路径创建「复核书屋」，再分别注入运行期损坏、外部合法改名、外部删除
  for (const mode of ['corrupt', 'external-rename', 'external-delete', 'external-dir']) {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const libraryFile = join(dir, 'fun', 'place-library', 'library.json');
    const world = makeWorld(dir);
    try {
      await world.start({ log: { info() {}, warn() {} } });
      const list0 = await invokeLoc(world, 'list');
      assert.equal(list0.ok, true);
      const created = await invokeLoc(world, 'create', {
        revision: list0.revision,
        input: { name: '复核书屋', desc: '安静的旧书屋', areas: ['书架'], souvenirs: ['书签'] },
      });
      assert.equal(created.ok, true, `${mode}: initial create should succeed`);
      const bookId = created.place.id;
      const revBefore = created.revision;
      const libBefore = await fs.readFile(libraryFile);
      const origVenues = JSON.parse(await fs.readFile(venueFile, 'utf8'));

      let expectedVenueBytes = null;
      if (mode === 'corrupt') {
        expectedVenueBytes = Buffer.from('{broken', 'utf8');
        await fs.writeFile(venueFile, expectedVenueBytes);
      } else if (mode === 'external-rename') {
        const renamed = structuredClone(origVenues);
        renamed.venues[0].name = '外部改名书屋';
        expectedVenueBytes = Buffer.from(`${JSON.stringify(renamed, null, 2)}\n`, 'utf8');
        await fs.writeFile(venueFile, expectedVenueBytes);
      } else if (mode === 'external-delete') {
        await fs.rm(venueFile);
      } else if (mode === 'external-dir') {
        await fs.rm(venueFile);
        await fs.mkdir(venueFile);
      }

      const attempts = [
        ['create', { revision: revBefore, input: { name: '第二间书屋', desc: '应被拒绝' } }],
        ['update', { revision: revBefore, id: bookId, patch: { venue: { name: '冲突改名' }, style: '水彩' } }],
        ['update', { revision: revBefore, id: bookId, patch: { style: '仅改画风也应拦' } }],
        ['remove', { revision: revBefore, id: bookId }],
        ['reset', { revision: revBefore, id: 'cafe' }],
        ['resetAll', { revision: revBefore }],
      ];
      for (const [method, payload] of attempts) {
        const res = await invokeLoc(world, method, payload);
        assert.equal(res.ok, false, `${mode}/${method} 应拒绝写入`);
        assert.equal((await invokeLoc(world, 'list')).revision, revBefore, `${mode}/${method} 不能递增 revision`);
        assert.deepEqual(await fs.readFile(libraryFile), libBefore, `${mode}/${method} 不能改动 library.json`);
      }
      const saveTool = world.tools().find(({ name }) => name === 'fun_place_save').handler;
      const toolRes = await saveTool({ name: '工具冲突书屋', desc: '应被拒绝' });
      assert.equal(toolRes.ok, false, `${mode}/fun_place_save 应拒绝写入`);
      assert.deepEqual(await fs.readFile(libraryFile), libBefore);

      if (expectedVenueBytes) {
        assert.deepEqual(await fs.readFile(venueFile), expectedVenueBytes, `${mode} 原文件字节必须保留`);
      } else if (mode === 'external-delete') {
        await assert.rejects(fs.readFile(venueFile), { code: 'ENOENT' });
      } else if (mode === 'external-dir') {
        assert.equal((await fs.stat(venueFile)).isDirectory(), true);
      }
    } finally {
      await world.stop();
    }

    if (mode === 'external-rename') {
      const restarted = makeWorld(dir);
      try {
        await restarted.start({ log: { info() {}, warn() {} } });
        const after = await invokeLoc(restarted, 'list');
        assert.ok(after.places.some((p) => p.name === '外部改名书屋'), '重启后应能读到外部改名结果');
      } finally {
        await restarted.stop();
      }
    }
  }

  // 场景 3：初始无 venues.json，运行期间外部新建 venues.json，随后写入应拒写并保留外部新建原件
  {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const world = makeWorld(dir);
    try {
      await world.start({ log: { info() {}, warn() {} } });
      const list0 = await invokeLoc(world, 'list');
      const externalBytes = Buffer.from(JSON.stringify({ venues: [{ id: 'user-ext', name: '外部新建书屋', areas: ['窗边'] }], overrides: {} }, null, 2));
      await fs.mkdir(dirname(venueFile), { recursive: true });
      await fs.writeFile(venueFile, externalBytes);
      const res = await invokeLoc(world, 'create', { revision: list0.revision, input: { name: '本地新建', desc: '不应覆盖外建文件' } });
      assert.equal(res.ok, false);
      assert.deepEqual(await fs.readFile(venueFile), externalBytes);
    } finally {
      await world.stop();
    }
  }
});

test('A：启动时自建地点字段类型损坏（如 souvenirs 为对象）拒绝写入并保留原字节，不静默清空为 []', async (t) => {
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const { dir } = await rig(t);
  const venueFile = join(dir, 'fun', 'venues.json');
  const libraryFile = join(dir, 'fun', 'place-library', 'library.json');

  const w1 = makeWorld(dir);
  try {
    await w1.start({ log: { info() {}, warn() {} } });
    const list0 = await invokeLoc(w1, 'list');
    const created = await invokeLoc(w1, 'create', {
      revision: list0.revision,
      input: { name: '复核书屋', desc: '旧书屋', areas: ['书架'], souvenirs: ['书签'] },
    });
    assert.equal(created.ok, true);
  } finally {
    await w1.stop();
  }

  const raw = JSON.parse(await fs.readFile(venueFile, 'utf8'));
  raw.venues[0].souvenirs = { items: ['书签'] };
  const damagedBytes = Buffer.from(`${JSON.stringify(raw, null, 2)}\n`, 'utf8');
  await fs.writeFile(venueFile, damagedBytes);
  const libBefore = await fs.readFile(libraryFile);

  const w2 = makeWorld(dir);
  try {
    await w2.start({ log: { info() {}, warn() {} } });
    const list1 = await invokeLoc(w2, 'list');
    const res = await invokeLoc(w2, 'create', {
      revision: list1.revision,
      input: { name: '第二间书屋', desc: '不应把第一处纪念品洗成空数组' },
    });
    assert.equal(res.ok, false);
    assert.match(res.error, /souvenirs|损坏/);
    assert.equal((await invokeLoc(w2, 'list')).revision, list1.revision);
    assert.deepEqual(await fs.readFile(venueFile), damagedBytes);
    assert.deepEqual(await fs.readFile(libraryFile), libBefore);
  } finally {
    await w2.stop();
  }
  assert.deepEqual(await fs.readFile(venueFile), damagedBytes);
});

test('G & I：全部 22 处预设地点（含折潮港、折角巷、庙会）编辑 → 重启 → 恢复 → 再重启均通过，且无关自建地点不受影响', async (t) => {
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  assert.equal(VENUES.length, 22);

  for (const preset of VENUES) {
    const { dir } = await rig(t);
    const warnings = [];
    const editedName = `${preset.name}·复核`;
    const editedDesc = `${preset.name}的新描写内容`;

    // 1. 新建无关自建地点「复核书屋」+ 编辑当前预设
    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn: (...a) => warnings.push(a) } });
      const list0 = await invokeLoc(w1, 'list');
      const book = await invokeLoc(w1, 'create', {
        revision: list0.revision,
        input: { name: '复核书屋', desc: '保留的自建书屋', areas: ['书架'], souvenirs: ['书签'] },
      });
      assert.equal(book.ok, true, `${preset.id}: create 复核书屋 failed`);

      const updated = await invokeLoc(w1, 'update', {
        revision: book.revision,
        id: preset.id,
        patch: { venue: { name: editedName, desc: editedDesc } },
      });
      assert.equal(updated.ok, true, `${preset.id} (${preset.name}) update failed: ${updated.error}`);
      const editedRow = updated.places.find((p) => p.id === preset.id);
      assert.equal(editedRow?.name, editedName, `${preset.id}: edited name mismatch`);
      assert.equal(editedRow?.desc, editedDesc, `${preset.id}: edited desc mismatch`);
      assert.equal(editedRow?.overridden, true, `${preset.id}: should mark overridden`);
    } finally {
      await w1.stop();
    }

    // 2. 重启验证：无报错、自建书屋仍在、预设编辑保留、禁用 fun_place_save/remove 删改预设，并恢复预设
    const w2 = makeWorld(dir);
    try {
      await w2.start({ log: { info() {}, warn: (...a) => warnings.push(a) } });
      assert.deepEqual(warnings, [], `${preset.id}: 重启不应报地点文件异常`);
      const list1 = await invokeLoc(w2, 'list');
      assert.ok(list1.places.some((p) => p.name === '复核书屋'), `${preset.id}: 重启后自建书屋不得消失`);
      const row1 = list1.places.find((p) => p.id === preset.id);
      assert.equal(row1?.name, editedName, `${preset.id}: 重启后改名未保留`);
      assert.equal(row1?.desc, editedDesc, `${preset.id}: 重启后描写未保留`);
      assert.equal(row1?.overridden, true, `${preset.id}: 重启后应保持 overridden`);
      assert.equal(row1?.preset, true, `${preset.id}: 重启后应保持 preset`);

      // 自建工具编辑限制与预设禁删保护不变
      const saveTool = w2.tools().find(({ name }) => name === 'fun_place_save').handler;
      assert.equal((await saveTool({ id: preset.id, desc: '不允许工具改预设' })).ok, false, `${preset.id}: fun_place_save 仍应拒绝预设`);
      assert.equal((await invokeLoc(w2, 'remove', { revision: list1.revision, id: preset.id })).ok, false, `${preset.id}: remove 仍应拒绝预设`);

      // 单处恢复预设
      const resetRes = await invokeLoc(w2, 'reset', { revision: list1.revision, id: preset.id });
      assert.equal(resetRes.ok, true, `${preset.id}: reset failed: ${resetRes.error}`);
      const restoredRow = resetRes.places.find((p) => p.id === preset.id);
      assert.equal(restoredRow?.name, preset.name);
      assert.equal(restoredRow?.desc, preset.desc);
      assert.equal(restoredRow?.overridden, false);
      assert.ok(resetRes.places.some((p) => p.name === '复核书屋'));
    } finally {
      await w2.stop();
    }

    // 3. 再次重启确认恢复生效且自建地点仍在
    const w3 = makeWorld(dir);
    try {
      await w3.start({ log: { info() {}, warn: (...a) => warnings.push(a) } });
      assert.deepEqual(warnings, [], `${preset.id}: 恢复后再次重启不应报错`);
      const list2 = await invokeLoc(w3, 'list');
      const finalRow = list2.places.find((p) => p.id === preset.id);
      assert.equal(finalRow?.name, preset.name);
      assert.equal(finalRow?.desc, preset.desc);
      assert.equal(finalRow?.overridden, false);
      assert.ok(list2.places.some((p) => p.name === '复核书屋'));
    } finally {
      await w3.stop();
    }
  }
});

test('G：折潮港与折角巷旧档直接升级、双覆盖共存、单处与全部恢复及真正非法覆盖拦截', async (t) => {
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const { dir } = await rig(t);
  const venueFile = join(dir, 'fun', 'venues.json');
  await fs.mkdir(dirname(venueFile), { recursive: true });
  const port = VENUES.find((v) => v.id === 'user-ezfvd');
  const lane = VENUES.find((v) => v.id === 'user-f3u9p');
  // 模拟旧存档：两处内置化地点以用户改过的副本留在 venues[] 中，外加一处无关自建地点
  const legacyRaw = {
    venues: [
      { ...port, desc: '旧档里自己改过的折潮港' },
      { ...lane, desc: '旧档里自己改过的折角巷' },
      { id: 'user-keepme', name: '复核书屋', desc: '保留的自建书屋', areas: ['书架'], hours: { open: '09:00', close: '21:00' } },
    ],
    overrides: {},
  };
  await fs.writeFile(venueFile, `${JSON.stringify(legacyRaw, null, 2)}\n`, 'utf8');

  const w1 = makeWorld(dir);
  try {
    await w1.start({ log: { info() {}, warn() {} } });
    const list0 = await invokeLoc(w1, 'list');
    assert.equal(list0.places.find((p) => p.id === 'user-ezfvd')?.desc, '旧档里自己改过的折潮港');
    assert.equal(list0.places.find((p) => p.id === 'user-f3u9p')?.desc, '旧档里自己改过的折角巷');
    assert.ok(list0.places.some((p) => p.id === 'user-keepme'));

    // 分别编辑两处，形成双覆盖共存并清除 venues[] 中的旧副本
    const e1 = await invokeLoc(w1, 'update', { revision: list0.revision, id: 'user-ezfvd', patch: { venue: { desc: '双覆盖·折潮港' } } });
    assert.equal(e1.ok, true, e1.error);
    const e2 = await invokeLoc(w1, 'update', { revision: e1.revision, id: 'user-f3u9p', patch: { venue: { desc: '双覆盖·折角巷' } } });
    assert.equal(e2.ok, true, e2.error);
  } finally {
    await w1.stop();
  }

  // 重启验证双覆盖共存，单处恢复折潮港后再全部恢复折角巷，无关自建地点仍在
  const w2 = makeWorld(dir);
  try {
    await w2.start({ log: { info() {}, warn() {} } });
    const list1 = await invokeLoc(w2, 'list');
    assert.equal(list1.places.find((p) => p.id === 'user-ezfvd')?.desc, '双覆盖·折潮港');
    assert.equal(list1.places.find((p) => p.id === 'user-f3u9p')?.desc, '双覆盖·折角巷');
    assert.ok(list1.places.some((p) => p.id === 'user-keepme'));

    const r1 = await invokeLoc(w2, 'reset', { revision: list1.revision, id: 'user-ezfvd' });
    assert.equal(r1.ok, true, r1.error);
    assert.equal(r1.places.find((p) => p.id === 'user-ezfvd')?.desc, port.desc);
    assert.equal(r1.places.find((p) => p.id === 'user-f3u9p')?.desc, '双覆盖·折角巷');
    assert.ok(r1.places.some((p) => p.id === 'user-keepme'));

    const rAll = await invokeLoc(w2, 'resetAll', { revision: r1.revision });
    assert.equal(rAll.ok, true, rAll.error);
    assert.equal(rAll.places.find((p) => p.id === 'user-f3u9p')?.desc, lane.desc);
    assert.ok(rAll.places.some((p) => p.id === 'user-keepme'));
  } finally {
    await w2.stop();
  }

  // 真正非法的 user-* 覆盖层（不在预设目录）仍被严格拦截并保留原字节
  const badRaw = JSON.parse(await fs.readFile(venueFile, 'utf8'));
  badRaw.overrides = { 'user-not-preset': { desc: '非法覆盖' } };
  const badBytes = Buffer.from(`${JSON.stringify(badRaw, null, 2)}\n`, 'utf8');
  await fs.writeFile(venueFile, badBytes);
  const w3 = makeWorld(dir);
  try {
    await w3.start({ log: { info() {}, warn() {} } });
    const list2 = await invokeLoc(w3, 'list');
    const blocked = await invokeLoc(w3, 'create', { revision: list2.revision, input: { name: '应被拒绝', desc: '坏覆盖阻断' } });
    assert.equal(blocked.ok, false);
    assert.deepEqual(await fs.readFile(venueFile), badBytes);
  } finally {
    await w3.stop();
  }
});

test('I：庙会旧覆盖层遗留「夜市」别名时编辑描写可保存并自动清理冲突，新添冲突别名仍被拒绝', async (t) => {
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const { dir } = await rig(t);
  const venueFile = join(dir, 'fun', 'venues.json');
  await fs.mkdir(dirname(venueFile), { recursive: true });
  await fs.writeFile(venueFile, `${JSON.stringify({
    venues: [],
    overrides: { templefair: { aliases: ['夏日祭', '夏夜祭', '逛庙会', '夜市', '灯会'] } },
  }, null, 2)}\n`, 'utf8');

  const w1 = makeWorld(dir);
  try {
    await w1.start({ log: { info() {}, warn() {} } });
    const list0 = await invokeLoc(w1, 'list');
    // 面板表单全量回传原别名 + 改描写：应自动剥离历史冲突别名「夜市」并保留自定义别名「灯会」
    const saved = await invokeLoc(w1, 'update', {
      revision: list0.revision,
      id: 'templefair',
      patch: { venue: { desc: '灯笼更亮的庙会', aliases: ['夏日祭', '夏夜祭', '逛庙会', '夜市', '灯会'] } },
    });
    assert.equal(saved.ok, true, saved.error);
    const fair = saved.places.find((p) => p.id === 'templefair');
    assert.equal(fair.desc, '灯笼更亮的庙会');
    assert.ok(fair.aliases.includes('灯会'));
    assert.ok(!fair.aliases.includes('夜市'));

    // 清理之后再试图主动新添「夜市」或「海洋馆」必须继续被拒绝
    const addNight = await invokeLoc(w1, 'update', {
      revision: saved.revision,
      id: 'templefair',
      patch: { venue: { aliases: ['夏日祭', '夜市'] } },
    });
    assert.equal(addNight.ok, false);
    assert.match(addNight.error, /夜市.*另一处预设/);

    const addAqua = await invokeLoc(w1, 'update', {
      revision: saved.revision,
      id: 'templefair',
      patch: { venue: { aliases: ['夏日祭', '海洋馆'] } },
    });
    assert.equal(addAqua.ok, false);
    assert.match(addAqua.error, /海洋馆.*另一处预设/);
  } finally {
    await w1.stop();
  }
});

test('K1：未迁移旧档仅修改折潮港与折角巷吃喝时（数组与对象格式）不得移除，重启保留；真正未改副本仍清理并原字节备份', async (t) => {
  const { inspectVenueFile } = await import('../src/user-venues.js');
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const port = VENUES.find((v) => v.id === 'user-ezfvd');
  const lane = VENUES.find((v) => v.id === 'user-f3u9p');
  const bookshop = { id: 'user-k1book', name: '旧档书屋', desc: '保留的自建书屋', areas: ['书架'], hours: { open: '09:00', close: '21:00' } };
  const teaFood = { label: '喝的', verb: '喝', items: ['旧档青梅茶'] };

  // 1. 仅改吃喝（同时测顶层数组和 { venues, overrides } 两种格式，不建 .promoted-033.json 标记）
  for (const [label, buildRaw] of [
    ['对象格式', (venues) => ({ venues, overrides: {} })],
    ['旧数组格式', (venues) => venues],
  ]) {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    await fs.mkdir(dirname(venueFile), { recursive: true });
    const raw = buildRaw([
      { ...port, food: teaFood },
      { ...lane, food: { verb: '喝', items: ['旧档青梅茶'] } },
      bookshop,
    ]);
    assert.equal(inspectVenueFile(raw), null, `${label}: inspectVenueFile 应通过`);
    const originalBytes = Buffer.from(`${JSON.stringify(raw, null, 2)}\n`, 'utf8');
    await fs.writeFile(venueFile, originalBytes);

    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      const list1 = await invokeLoc(w1, 'list');
      assert.deepEqual(list1.places.find((p) => p.id === 'user-ezfvd')?.food?.items, ['旧档青梅茶'], `${label}: 折潮港饮料不得丢失`);
      assert.equal(list1.places.find((p) => p.id === 'user-ezfvd')?.food?.verb, '喝');
      assert.deepEqual(list1.places.find((p) => p.id === 'user-f3u9p')?.food?.items, ['旧档青梅茶'], `${label}: 折角巷饮料不得丢失`);
      assert.equal(list1.places.find((p) => p.id === 'user-f3u9p')?.food?.verb, '喝');
      assert.ok(list1.places.some((p) => p.id === bookshop.id), `${label}: 无关书屋应保留`);
    } finally {
      await w1.stop();
    }
    // 未发生移除，原文件字节不变，且不应生成 .bak
    assert.deepEqual(await fs.readFile(venueFile), originalBytes, `${label}: 未移除副本时原文件字节应保持不变`);
    assert.equal((await fs.readdir(dirname(venueFile))).some((name) => name.endsWith('.bak')), false, `${label}: 未改动文件时不应生成 .bak`);

    // 重启后两处饮料与无关书屋仍完整保留
    const w2 = makeWorld(dir);
    try {
      await w2.start({ log: { info() {}, warn() {} } });
      const list2 = await invokeLoc(w2, 'list');
      assert.deepEqual(list2.places.find((p) => p.id === 'user-ezfvd')?.food?.items, ['旧档青梅茶'], `${label}: 重启后折潮港饮料应保留`);
      assert.deepEqual(list2.places.find((p) => p.id === 'user-f3u9p')?.food?.items, ['旧档青梅茶'], `${label}: 重启后折角巷饮料应保留`);
      assert.ok(list2.places.some((p) => p.id === bookshop.id), `${label}: 重启后书屋应保留`);
    } finally {
      await w2.stop();
    }
  }

  // 2. 对照组：真正未改过的旧副本（对象格式与旧数组格式）仍自动移除并原字节备份，且重启不自动还原历史 .bak
  for (const [label, buildRaw] of [
    ['对象格式', (venues) => ({ venues, overrides: {} })],
    ['旧数组格式', (venues) => venues],
  ]) {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    await fs.mkdir(dirname(venueFile), { recursive: true });
    const raw = buildRaw([{ ...port }, { ...lane }, bookshop]);
    const originalText = `\r\n${JSON.stringify(raw)}\r\n`;
    await fs.writeFile(venueFile, originalText, 'utf8');

    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      const list1 = await invokeLoc(w1, 'list');
      assert.equal(list1.places.find((p) => p.id === 'user-ezfvd')?.food, null);
      assert.equal(list1.places.find((p) => p.id === 'user-f3u9p')?.food, null);
      assert.ok(list1.places.some((p) => p.id === bookshop.id));
    } finally {
      await w1.stop();
    }
    const persisted = JSON.parse(await fs.readFile(venueFile, 'utf8'));
    const keptVenues = Array.isArray(persisted) ? persisted : persisted.venues;
    assert.deepEqual(keptVenues.map((v) => v.id), [bookshop.id], `${label}: 未改副本应被移除，仅留无关书屋`);
    const funFiles = await fs.readdir(dirname(venueFile));
    const baks = funFiles.filter((name) => name.includes('.promoted-033-') && name.endsWith('.bak'));
    assert.equal(baks.length, 1, `${label}: 移除未改副本前必须保留一份原字节备份`);
    assert.equal(await fs.readFile(join(dirname(venueFile), baks[0]), 'utf8'), originalText, `${label}: 备份必须逐字节一致`);

    // 即使手动往历史 .bak 放入饮料，重启也不得自动还原历史 .bak 覆盖现档
    const poisonedBak = JSON.stringify({ venues: [{ ...port, food: teaFood }, bookshop], overrides: {} });
    await fs.writeFile(join(dirname(venueFile), baks[0]), poisonedBak, 'utf8');
    const w2 = makeWorld(dir);
    try {
      await w2.start({ log: { info() {}, warn() {} } });
      const list2 = await invokeLoc(w2, 'list');
      assert.equal(list2.places.find((p) => p.id === 'user-ezfvd')?.food, null, `${label}: 重启不得自动还原历史 .bak`);
    } finally {
      await w2.stop();
    }
  }
});

test('K2：同 ID 旧副本与稀疏覆盖层共存时，读取合并、只改标签、同时改名、显式清空、单处/全部恢复、重启、重复ID冲突及写盘失败回滚', async (t) => {
  const { syncBuiltinESMExports } = await import('node:module');
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const port = VENUES.find((v) => v.id === 'user-ezfvd');
  const lane = VENUES.find((v) => v.id === 'user-f3u9p');
  const bookshop = { id: 'user-k2book', name: '旧档书屋', desc: '保留的自建书屋', areas: ['书架'], hours: { open: '09:00', close: '21:00' } };
  const teaFood = { label: '喝的', verb: '喝', items: ['旧档青梅茶'] };

  async function seedCoexisting(dir) {
    const venueFile = join(dir, 'fun', 'venues.json');
    await fs.mkdir(dirname(venueFile), { recursive: true });
    await fs.writeFile(`${venueFile}${PROMOTED_VENUE_MIGRATION_SUFFIX}`, '{"promoteSelectedVenues033":true}\n', 'utf8');
    const raw = {
      venues: [
        { ...port, desc: '旧档折潮港描写', aliases: ['旧港'], food: teaFood },
        { ...lane, desc: '旧档折角巷描写', aliases: ['旧巷'], food: teaFood },
        bookshop,
      ],
      overrides: {
        'user-ezfvd': { name: '折潮港·覆盖名' },
        'user-f3u9p': { name: '折角巷·覆盖名' },
      },
    };
    const originalBytes = Buffer.from(`${JSON.stringify(raw, null, 2)}\n`, 'utf8');
    await fs.writeFile(venueFile, originalBytes);
    return { venueFile, originalBytes };
  }

  // 1. Codex 精确复现路径：只改折潮港 tags，保留覆盖层 name + 旧副本 desc/aliases/food + 首次移除旧副本前原字节 .bak；再测同时改名与显式清空 + 重启
  {
    const { dir } = await rig(t);
    const { venueFile, originalBytes } = await seedCoexisting(dir);

    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      const list0 = await invokeLoc(w1, 'list');
      const p0 = list0.places.find((p) => p.id === 'user-ezfvd');
      const l0 = list0.places.find((p) => p.id === 'user-f3u9p');
      assert.equal(p0?.name, '折潮港·覆盖名');
      assert.equal(p0?.desc, '旧档折潮港描写');
      assert.deepEqual(p0?.aliases, ['旧港']);
      assert.deepEqual(p0?.food?.items, ['旧档青梅茶']);
      assert.ok(p0?.overrideDiff?.some((d) => d.field === 'name'));
      assert.ok(p0?.overrideDiff?.some((d) => d.field === 'desc'));
      assert.ok(p0?.overrideDiff?.some((d) => d.field === 'food'));
      assert.equal(l0?.name, '折角巷·覆盖名');
      assert.equal(l0?.desc, '旧档折角巷描写');
      assert.deepEqual(l0?.food?.items, ['旧档青梅茶']);

      // 仅改折潮港 tags
      const u1 = await invokeLoc(w1, 'update', {
        revision: list0.revision,
        id: 'user-ezfvd',
        patch: { venue: { tags: ['轻松'] } },
      });
      assert.equal(u1.ok, true, u1.error);
      const p1 = u1.places.find((p) => p.id === 'user-ezfvd');
      assert.equal(p1?.name, '折潮港·覆盖名');
      assert.equal(p1?.desc, '旧档折潮港描写');
      assert.deepEqual(p1?.aliases, ['旧港']);
      assert.deepEqual(p1?.food?.items, ['旧档青梅茶']);
      assert.deepEqual(p1?.tags, ['轻松']);

      // 首次合并并移除折潮港旧副本前必须生成逐字节一致的 .bak
      const mergeBaks = (await fs.readdir(dirname(venueFile))).filter((n) => n.includes('.legacy-merge-') && n.endsWith('.bak'));
      assert.equal(mergeBaks.length, 1, '首次合并移除旧副本前应留可恢复 .bak');
      assert.deepEqual(await fs.readFile(join(dirname(venueFile), mergeBaks[0])), originalBytes);

      const disk1 = JSON.parse(await fs.readFile(venueFile, 'utf8'));
      assert.deepEqual(disk1.venues.map((v) => v.id), ['user-f3u9p', bookshop.id]);
      assert.equal(disk1.overrides['user-ezfvd'].name, '折潮港·覆盖名');
      assert.equal(disk1.overrides['user-ezfvd'].desc, '旧档折潮港描写');
      assert.deepEqual(disk1.overrides['user-ezfvd'].food.items, ['旧档青梅茶']);
      assert.deepEqual(disk1.overrides['user-ezfvd'].tags, ['轻松']);

      // 对共存态的折角巷同时改名 + 显式清空 food: null & aliases: []
      const u2 = await invokeLoc(w1, 'update', {
        revision: u1.revision,
        id: 'user-f3u9p',
        patch: { venue: { name: '折角巷·新名', tags: ['雨天'], food: null, aliases: [] } },
      });
      assert.equal(u2.ok, true, u2.error);
      const l2 = u2.places.find((p) => p.id === 'user-f3u9p');
      assert.equal(l2?.name, '折角巷·新名');
      assert.equal(l2?.desc, '旧档折角巷描写');
      assert.deepEqual(l2?.tags, ['雨天']);
      assert.equal(l2?.food, null);
      assert.deepEqual(l2?.aliases, []);

      // 对折潮港再做显式清空 food: null & aliases: []
      const u3 = await invokeLoc(w1, 'update', {
        revision: u2.revision,
        id: 'user-ezfvd',
        patch: { venue: { food: null, aliases: [] } },
      });
      assert.equal(u3.ok, true, u3.error);
      const p3 = u3.places.find((p) => p.id === 'user-ezfvd');
      assert.equal(p3?.name, '折潮港·覆盖名');
      assert.equal(p3?.desc, '旧档折潮港描写');
      assert.deepEqual(p3?.tags, ['轻松']);
      assert.equal(p3?.food, null);
      assert.deepEqual(p3?.aliases, []);
    } finally {
      await w1.stop();
    }

    // 重启验证所有保留字段与显式清空均持久化，旧副本与书屋均符合预期
    const w2 = makeWorld(dir);
    try {
      await w2.start({ log: { info() {}, warn() {} } });
      const list2 = await invokeLoc(w2, 'list');
      const p = list2.places.find((x) => x.id === 'user-ezfvd');
      const l = list2.places.find((x) => x.id === 'user-f3u9p');
      assert.equal(p?.name, '折潮港·覆盖名');
      assert.equal(p?.desc, '旧档折潮港描写');
      assert.deepEqual(p?.tags, ['轻松']);
      assert.equal(p?.food, null);
      assert.deepEqual(p?.aliases, []);
      assert.equal(l?.name, '折角巷·新名');
      assert.equal(l?.desc, '旧档折角巷描写');
      assert.deepEqual(l?.tags, ['雨天']);
      assert.equal(l?.food, null);
      assert.deepEqual(l?.aliases, []);
      assert.ok(list2.places.some((x) => x.id === bookshop.id));
    } finally {
      await w2.stop();
    }
  }

  // 2. 共存态直接单处恢复与全部恢复：留 .bak、重启后旧副本不得重新盖回来、无关书屋保留
  {
    const { dir } = await rig(t);
    const { venueFile, originalBytes } = await seedCoexisting(dir);
    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      const list0 = await invokeLoc(w1, 'list');
      const r1 = await invokeLoc(w1, 'reset', { revision: list0.revision, id: 'user-ezfvd' });
      assert.equal(r1.ok, true, r1.error);
      const p1 = r1.places.find((x) => x.id === 'user-ezfvd');
      const l1 = r1.places.find((x) => x.id === 'user-f3u9p');
      assert.equal(p1?.name, port.name);
      assert.equal(p1?.desc, port.desc);
      assert.equal(p1?.food, null);
      assert.equal(p1?.overridden, false);
      assert.equal(l1?.name, '折角巷·覆盖名');
      assert.equal(l1?.desc, '旧档折角巷描写');
      assert.deepEqual(l1?.food?.items, ['旧档青梅茶']);

      const resetBaks = (await fs.readdir(dirname(venueFile))).filter((n) => n.includes('.legacy-reset-') && n.endsWith('.bak'));
      assert.equal(resetBaks.length, 1);
      assert.deepEqual(await fs.readFile(join(dirname(venueFile), resetBaks[0])), originalBytes);
    } finally {
      await w1.stop();
    }

    const w2 = makeWorld(dir);
    try {
      await w2.start({ log: { info() {}, warn() {} } });
      const list1 = await invokeLoc(w2, 'list');
      assert.equal(list1.places.find((x) => x.id === 'user-ezfvd')?.desc, port.desc, '重启后已恢复预设不得被旧副本盖回');
      assert.equal(list1.places.find((x) => x.id === 'user-ezfvd')?.food, null);
      assert.equal(list1.places.find((x) => x.id === 'user-f3u9p')?.desc, '旧档折角巷描写');

      const rAll = await invokeLoc(w2, 'resetAll', { revision: list1.revision });
      assert.equal(rAll.ok, true, rAll.error);
      assert.equal(rAll.places.find((x) => x.id === 'user-f3u9p')?.name, lane.name);
      assert.equal(rAll.places.find((x) => x.id === 'user-f3u9p')?.desc, lane.desc);
      assert.equal(rAll.places.find((x) => x.id === 'user-f3u9p')?.food, null);
      assert.ok(rAll.places.some((x) => x.id === bookshop.id));
    } finally {
      await w2.stop();
    }

    const w3 = makeWorld(dir);
    try {
      await w3.start({ log: { info() {}, warn() {} } });
      const list2 = await invokeLoc(w3, 'list');
      assert.equal(list2.places.find((x) => x.id === 'user-ezfvd')?.desc, port.desc);
      assert.equal(list2.places.find((x) => x.id === 'user-f3u9p')?.desc, lane.desc);
      assert.equal(list2.places.find((x) => x.id === 'user-f3u9p')?.food, null);
      assert.ok(list2.places.some((x) => x.id === bookshop.id));
    } finally {
      await w3.stop();
    }
  }

  // 3. 落盘失败回滚：模拟 library.json rename 失败，venues.json 必须回滚恢复旧副本与原覆盖层，revision 不变；模拟 venues.json rename 失败保留原字节与 .bak
  {
    const { dir } = await rig(t);
    const { venueFile, originalBytes } = await seedCoexisting(dir);
    const libraryFile = join(dir, 'fun', 'place-library', 'library.json');
    const { default: fsPromises } = await import('node:fs/promises');
    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      const list0 = await invokeLoc(w1, 'list');
      const revBefore = list0.revision;

      // 3a) venues.json rename 失败：原文件字节不变、无残余 .tmp、已留原字节 .bak、内存与 revision 不变
      const origRename = fsPromises.rename;
      const venueFault = Object.assign(new Error('injected venues rename failure'), { code: 'EACCES', syscall: 'rename' });
      const mockVenue = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === venueFile) throw venueFault;
        return origRename(from, to);
      });
      syncBuiltinESMExports();
      let venueFailRes;
      try {
        venueFailRes = await invokeLoc(w1, 'update', { revision: revBefore, id: 'user-ezfvd', patch: { venue: { tags: ['轻松'] } } });
      } finally {
        mockVenue.mock.restore();
        syncBuiltinESMExports();
      }
      assert.equal(venueFailRes.ok, false);
      assert.match(venueFailRes.error, /injected venues rename failure/);
      assert.deepEqual(await fs.readFile(venueFile), originalBytes, 'venues.json rename 失败必须保留原字节');
      const funAfterVenueFault = await fs.readdir(dirname(venueFile));
      assert.equal(funAfterVenueFault.some((n) => n.endsWith('.tmp')), false, '不得残留 .tmp');
      assert.equal((await invokeLoc(w1, 'list')).revision, revBefore);

      // 3b) library.json rename 失败：venues.json 必须完整回滚恢复旧副本与原覆盖层，revision 不变
      const libFault = Object.assign(new Error('injected library rename failure'), { code: 'EACCES', syscall: 'rename' });
      const mockLib = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === libraryFile) throw libFault;
        return origRename(from, to);
      });
      syncBuiltinESMExports();
      let libFailRes;
      try {
        libFailRes = await invokeLoc(w1, 'update', { revision: revBefore, id: 'user-ezfvd', patch: { venue: { tags: ['轻松'] } } });
      } finally {
        mockLib.mock.restore();
        syncBuiltinESMExports();
      }
      assert.equal(libFailRes.ok, false);
      assert.match(libFailRes.error, /injected library rename failure/);

      const listAfterFail = await invokeLoc(w1, 'list');
      assert.equal(listAfterFail.revision, revBefore, '写盘失败不得递增 revision');
      const diskAfterFail = JSON.parse(await fs.readFile(venueFile, 'utf8'));
      assert.ok(diskAfterFail.venues.some((v) => v.id === 'user-ezfvd'), '回滚后 venues[] 必须恢复折潮港旧副本');
      assert.deepEqual(diskAfterFail.overrides['user-ezfvd'], { name: '折潮港·覆盖名' }, '回滚后 overrides 必须恢复原覆盖层');
      const pAfterFail = listAfterFail.places.find((x) => x.id === 'user-ezfvd');
      assert.equal(pAfterFail?.name, '折潮港·覆盖名');
      assert.equal(pAfterFail?.desc, '旧档折潮港描写');
      assert.deepEqual(pAfterFail?.food?.items, ['旧档青梅茶']);
      assert.deepEqual(pAfterFail?.tags, port.tags);
    } finally {
      await w1.stop();
    }
  }

  // 4. 无法可靠判断的冲突（venues[] 存在重复同 ID 副本）：保留原字节、拒绝写入并给出明确提示
  {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    await fs.mkdir(dirname(venueFile), { recursive: true });
    await fs.writeFile(`${venueFile}${PROMOTED_VENUE_MIGRATION_SUFFIX}`, '{"promoteSelectedVenues033":true}\n', 'utf8');
    const dupBytes = Buffer.from(`${JSON.stringify({
      venues: [
        { ...port, desc: '冲突副本一' },
        { ...port, desc: '冲突副本二' },
        bookshop,
      ],
      overrides: { 'user-ezfvd': { name: '折潮港·覆盖名' } },
    }, null, 2)}\n`, 'utf8');
    await fs.writeFile(venueFile, dupBytes);
    const warnings = [];
    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn: (...a) => warnings.push(a) } });
      assert.ok(warnings.some(([, details]) => /重复 id/.test(details?.error)));
      const list0 = await invokeLoc(w1, 'list');
      const res = await invokeLoc(w1, 'update', { revision: list0.revision, id: 'user-ezfvd', patch: { venue: { tags: ['轻松'] } } });
      assert.equal(res.ok, false);
      assert.match(res.error, /重复 id/);
      assert.deepEqual(await fs.readFile(venueFile), dupBytes);
    } finally {
      await w1.stop();
    }
  }
});

test('K3：三代旧版（v0.9.6 / v0.10.0 / v0.11.0）回写地点会过滤 user-* 覆盖层，当前版独立可恢复副本保留两处故事地点覆盖且不自动回写', async (t) => {
  const tags = ['v0.9.6', 'v0.10.0', 'v0.11.0'];
  const hasAllTags = tags.every((tag) => spawnSync(
    'git',
    ['-c', `safe.directory=${REPO_ROOT}`, 'rev-parse', '--verify', `${tag}^{commit}`],
    { cwd: REPO_ROOT },
  ).status === 0);
  if (!hasAllTags) {
    t.skip('Git 标签 v0.9.6 / v0.10.0 / v0.11.0 不可用，跳过三代跨版本地点回退验证');
    return;
  }

  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const port = VENUES.find((v) => v.id === 'user-ezfvd');
  const lane = VENUES.find((v) => v.id === 'user-f3u9p');

  for (const tag of tags) {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const backupFile = `${venueFile}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;

    // 1. 当前版分别修改折潮港、折角巷、海洋馆描写，确认 overrides 与独立可恢复副本都落盘
    const wCur = makeWorld(dir);
    try {
      await wCur.start({ log: { info() {}, warn() {} } });
      let snap = await invokeLoc(wCur, 'list');
      for (const [id, desc] of [
        ['user-ezfvd', `${tag}前·折潮港自定义描写`],
        ['user-f3u9p', `${tag}前·折角巷自定义描写`],
        ['aquarium', `${tag}前·海洋馆自定义描写`],
      ]) {
        snap = await invokeLoc(wCur, 'update', { revision: snap.revision, id, patch: { venue: { desc } } });
        assert.equal(snap.ok, true, `${tag} 当前版编辑 ${id} 失败: ${snap.error}`);
      }
    } finally {
      await wCur.stop();
    }

    const diskAfterCur = JSON.parse(await fs.readFile(venueFile, 'utf8'));
    assert.deepEqual(Object.keys(diskAfterCur.overrides).sort(), ['aquarium', 'user-ezfvd', 'user-f3u9p'], `${tag}: 当前版应写入三处 overrides`);
    const backupSnapshot = JSON.parse(await fs.readFile(backupFile, 'utf8'));
    assert.equal(backupSnapshot.overrides['user-ezfvd']?.desc, `${tag}前·折潮港自定义描写`);
    assert.equal(backupSnapshot.overrides['user-f3u9p']?.desc, `${tag}前·折角巷自定义描写`);
    assert.equal('aquarium' in backupSnapshot.overrides, false, '独立副本仅保存内置化故事地点覆盖');

    // 2. 提取真实旧版代码并启动只读检查：旧版仅展示海洋馆覆盖，但未写盘前磁盘仍保留三处 ID
    const oldSrc = await fs.mkdtemp(join(tmpdir(), `fun-old-venues-${tag}-`));
    cleanup(t, oldSrc);
    const tarBytes = execFileSync(
      'git',
      ['-c', `safe.directory=${REPO_ROOT}`, 'archive', '--format=tar', tag, 'src', 'package.json'],
      { cwd: REPO_ROOT, maxBuffer: 8 * 1024 * 1024 },
    );
    execFileSync('tar', ['-xf', '-', '-C', oldSrc], { input: tarBytes, maxBuffer: 8 * 1024 * 1024 });
    const { FunWorld: OldWorld } = await import(pathToFileURL(join(oldSrc, 'src', 'world.js')));

    const wOld = new OldWorld({
      cfg: { ...DEFAULTS, enabled: true },
      dataDir: dir,
      timezone: 'Asia/Shanghai',
      now: () => Date.parse('2026-11-15T14:05:00+08:00'),
      persist() {},
    });
    try {
      await wOld.start({ log: { info() {}, warn() {} } });
      const oldList = await invokeLoc(wOld, 'list');
      assert.equal(oldList.places.find((p) => p.id === 'aquarium')?.desc, `${tag}前·海洋馆自定义描写`, `${tag}: 旧版应读出海洋馆覆盖`);
      assert.equal(oldList.places.find((p) => p.id === 'user-ezfvd')?.desc, port.desc, `${tag}: 旧版只读时过滤 user-ezfvd 覆盖`);
      assert.equal(oldList.places.find((p) => p.id === 'user-f3u9p')?.desc, lane.desc, `${tag}: 旧版只读时过滤 user-f3u9p 覆盖`);
      const diskBeforeOldWrite = JSON.parse(await fs.readFile(venueFile, 'utf8'));
      assert.deepEqual(Object.keys(diskBeforeOldWrite.overrides).sort(), ['aquarium', 'user-ezfvd', 'user-f3u9p'], `${tag}: 旧版未写入前磁盘三处 ID 仍在`);

      // 3. 在旧版新建无关自建地点「旧版书屋」：旧版写回 venues.json 会丢弃两处 user-* 覆盖，但不会触碰当前版的独立可恢复副本
      const created = await invokeLoc(wOld, 'create', {
        revision: oldList.revision,
        input: { name: '旧版书屋', desc: `${tag}新建的旧版书屋`, areas: ['旧书架'] },
      });
      assert.equal(created.ok, true, `${tag}: 旧版新建「旧版书屋」失败: ${created.error}`);
    } finally {
      await wOld.stop();
    }

    const diskAfterOldWrite = JSON.parse(await fs.readFile(venueFile, 'utf8'));
    assert.deepEqual(Object.keys(diskAfterOldWrite.overrides), ['aquarium'], `${tag}: 旧版回写后仅剩海洋馆覆盖`);
    assert.ok(diskAfterOldWrite.venues.some((v) => v.name === '旧版书屋'), `${tag}: 旧版书屋应已落盘`);
    const backupAfterOld = JSON.parse(await fs.readFile(backupFile, 'utf8'));
    assert.equal(backupAfterOld.overrides['user-ezfvd']?.desc, `${tag}前·折潮港自定义描写`, `${tag}: 旧版回写不得破坏可恢复副本`);
    assert.equal(backupAfterOld.overrides['user-f3u9p']?.desc, `${tag}前·折角巷自定义描写`);

    // 4. 切回当前版：正常加载海洋馆覆盖与「旧版书屋」，且绝不自动还原副本覆盖现档
    const wBack = makeWorld(dir);
    try {
      await wBack.start({ log: { info() {}, warn() {} } });
      const backList = await invokeLoc(wBack, 'list');
      assert.equal(backList.places.find((p) => p.id === 'aquarium')?.desc, `${tag}前·海洋馆自定义描写`);
      assert.ok(backList.places.some((p) => p.name === '旧版书屋'));
      assert.equal(backList.places.find((p) => p.id === 'user-ezfvd')?.desc, port.desc, `${tag}: 启动不得自动还原备份`);
      assert.equal(backList.places.find((p) => p.id === 'user-f3u9p')?.desc, lane.desc);
    } finally {
      await wBack.stop();
    }

    // 5. 按文档手工从可恢复副本合并回 venues.json 后重启当前版：两处故事地点覆盖、海洋馆与旧版书屋全部无损找回
    const recoveredRaw = JSON.parse(await fs.readFile(venueFile, 'utf8'));
    recoveredRaw.overrides = { ...recoveredRaw.overrides, ...backupAfterOld.overrides };
    await fs.writeFile(venueFile, `${JSON.stringify(recoveredRaw, null, 2)}\n`, 'utf8');

    const wRecovered = makeWorld(dir);
    try {
      await wRecovered.start({ log: { info() {}, warn() {} } });
      const recList = await invokeLoc(wRecovered, 'list');
      assert.equal(recList.places.find((p) => p.id === 'user-ezfvd')?.desc, `${tag}前·折潮港自定义描写`);
      assert.equal(recList.places.find((p) => p.id === 'user-f3u9p')?.desc, `${tag}前·折角巷自定义描写`);
      assert.equal(recList.places.find((p) => p.id === 'aquarium')?.desc, `${tag}前·海洋馆自定义描写`);
      assert.ok(recList.places.some((p) => p.name === '旧版书屋'));
    } finally {
      await wRecovered.stop();
    }
  }
});

test('L1：library.json 落盘失败后，原先无独立副本不得新留、原先有副本须逐字节不变（含回退旧版后与 reset 失败路径）', async (t) => {
  const { syncBuiltinESMExports } = await import('node:module');
  const { default: fsPromises } = await import('node:fs/promises');
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const port = VENUES.find((v) => v.id === 'user-ezfvd');

  // 1. 两组最短复现：空目录 & 仅含海洋馆覆盖的目录；update 折潮港遇 library.json rename 失败不得遗留独立副本
  for (const mode of ['empty', 'aquarium-only']) {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const backupFile = `${venueFile}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;
    const libraryFile = join(dir, 'fun', 'place-library', 'library.json');
    if (mode === 'aquarium-only') {
      await fs.mkdir(dirname(venueFile), { recursive: true });
      await fs.writeFile(venueFile, `${JSON.stringify({ venues: [], overrides: { aquarium: { desc: '初始海洋馆' } } }, null, 2)}\n`, 'utf8');
    }

    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      const list0 = await invokeLoc(w1, 'list');
      const rev0 = list0.revision;

      const origRename = fsPromises.rename;
      const fault = Object.assign(new Error('injected library rename failure'), { code: 'EACCES', syscall: 'rename' });
      const mock = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === libraryFile) throw fault;
        return origRename(from, to);
      });
      syncBuiltinESMExports();
      let failedRes;
      try {
        failedRes = await invokeLoc(w1, 'update', {
          revision: rev0,
          id: 'user-ezfvd',
          patch: { venue: { desc: 'REJECTED' } },
        });
      } finally {
        mock.mock.restore();
        syncBuiltinESMExports();
      }

      assert.equal(failedRes.ok, false, `${mode}: 写 library.json 失败必须返回 ok:false`);
      const listAfter = await invokeLoc(w1, 'list');
      assert.equal(listAfter.revision, rev0, `${mode}: revision 不得递增`);
      assert.equal(listAfter.places.find((p) => p.id === 'user-ezfvd')?.desc, port.desc);
      await assert.rejects(fs.readFile(backupFile), { code: 'ENOENT' }, `${mode}: 失败操作不得新留独立副本`);
      if (mode === 'empty') {
        await assert.rejects(fs.readFile(venueFile), { code: 'ENOENT' });
      } else {
        const disk = JSON.parse(await fs.readFile(venueFile, 'utf8'));
        assert.deepEqual(disk.overrides, { aquarium: { desc: '初始海洋馆' } });
      }
    } finally {
      await w1.stop();
    }

    // 重启后正常改一次海洋馆，仍不得出现无效副本
    const w2 = makeWorld(dir);
    try {
      await w2.start({ log: { info() {}, warn() {} } });
      const list1 = await invokeLoc(w2, 'list');
      const okAqua = await invokeLoc(w2, 'update', {
        revision: list1.revision,
        id: 'aquarium',
        patch: { venue: { desc: '重启后海洋馆' } },
      });
      assert.equal(okAqua.ok, true, okAqua.error);
      await assert.rejects(fs.readFile(backupFile), { code: 'ENOENT' }, `${mode}: 后续改海洋馆也不得产生无效副本`);
    } finally {
      await w2.stop();
    }
  }

  // 2. reset 遇 library.json bumpRevision 失败：回滚主档且已有独立副本逐字节不变
  {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const backupFile = `${venueFile}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;
    const libraryFile = join(dir, 'fun', 'place-library', 'library.json');
    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      let snap = await invokeLoc(w1, 'list');
      snap = await invokeLoc(w1, 'update', { revision: snap.revision, id: 'user-ezfvd', patch: { venue: { desc: 'Port A' } } });
      assert.equal(snap.ok, true);
      snap = await invokeLoc(w1, 'update', { revision: snap.revision, id: 'user-f3u9p', patch: { venue: { desc: 'Lane B' } } });
      assert.equal(snap.ok, true);
      const revBefore = snap.revision;
      const backupBytesBefore = await fs.readFile(backupFile);

      const origRename = fsPromises.rename;
      const fault = Object.assign(new Error('injected bumpRevision failure'), { code: 'EACCES', syscall: 'rename' });
      const mock = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === libraryFile) throw fault;
        return origRename(from, to);
      });
      syncBuiltinESMExports();
      let resetFail;
      try {
        resetFail = await invokeLoc(w1, 'reset', { revision: revBefore, id: 'user-ezfvd' });
      } finally {
        mock.mock.restore();
        syncBuiltinESMExports();
      }
      assert.equal(resetFail.ok, false);
      assert.equal((await invokeLoc(w1, 'list')).revision, revBefore);
      assert.deepEqual(await fs.readFile(backupFile), backupBytesBefore, 'reset 失败不得改写独立副本');
      const disk = JSON.parse(await fs.readFile(venueFile, 'utf8'));
      assert.equal(disk.overrides['user-ezfvd']?.desc, 'Port A');
      assert.equal(disk.overrides['user-f3u9p']?.desc, 'Lane B');
    } finally {
      await w1.stop();
    }
  }

  // 3. 真实后果闭环（三代标签 v0.9.6 / v0.10.0 / v0.11.0）：旧版回写丢两处覆盖 → 切回本版手工恢复前遇到一次失败编辑 → 原有 A/B 副本逐字节不变 → 正常改海洋馆后仍不变 → 手工恢复完整找回 A/B
  const tags = ['v0.9.6', 'v0.10.0', 'v0.11.0'];
  const hasAllTags = tags.every((tag) => spawnSync(
    'git',
    ['-c', `safe.directory=${REPO_ROOT}`, 'rev-parse', '--verify', `${tag}^{commit}`],
    { cwd: REPO_ROOT },
  ).status === 0);
  if (!hasAllTags) {
    t.skip('Git 标签 v0.9.6 / v0.10.0 / v0.11.0 不可用，跳过 L1 三代回退后续失败保护验证');
    return;
  }

  for (const tag of tags) {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const backupFile = `${venueFile}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;
    const libraryFile = join(dir, 'fun', 'place-library', 'library.json');

    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      let snap = await invokeLoc(w1, 'list');
      for (const [id, desc] of [['user-ezfvd', 'Port A'], ['user-f3u9p', 'Lane B'], ['aquarium', 'Aqua C']]) {
        snap = await invokeLoc(w1, 'update', { revision: snap.revision, id, patch: { venue: { desc } } });
        assert.equal(snap.ok, true, `${tag}: ${id} 保存失败`);
      }
    } finally {
      await w1.stop();
    }
    const backupBytesAB = await fs.readFile(backupFile);

    // 旧版新建一处书屋后退出：主档仅剩海洋馆，副本仍为 A/B
    const oldSrc = await fs.mkdtemp(join(tmpdir(), `fun-l1-old-${tag}-`));
    cleanup(t, oldSrc);
    const tarBytes = execFileSync(
      'git',
      ['-c', `safe.directory=${REPO_ROOT}`, 'archive', '--format=tar', tag, 'src', 'package.json'],
      { cwd: REPO_ROOT, maxBuffer: 8 * 1024 * 1024 },
    );
    execFileSync('tar', ['-xf', '-', '-C', oldSrc], { input: tarBytes, maxBuffer: 8 * 1024 * 1024 });
    const { FunWorld: OldWorld } = await import(pathToFileURL(join(oldSrc, 'src', 'world.js')));
    const wOld = new OldWorld({
      cfg: { ...DEFAULTS, enabled: true },
      dataDir: dir,
      timezone: 'Asia/Shanghai',
      now: () => Date.parse('2026-11-15T14:05:00+08:00'),
      persist() {},
    });
    try {
      await wOld.start({ log: { info() {}, warn() {} } });
      const oldList = await invokeLoc(wOld, 'list');
      const created = await invokeLoc(wOld, 'create', {
        revision: oldList.revision,
        input: { name: '旧版书屋', desc: '旧版新建', areas: ['旧书架'] },
      });
      assert.equal(created.ok, true);
    } finally {
      await wOld.stop();
    }
    assert.deepEqual(await fs.readFile(backupFile), backupBytesAB);

    // 切回当前版，在手工恢复前执行失败编辑：主档与副本（A/B）均必须逐字节保住
    const w2 = makeWorld(dir);
    try {
      await w2.start({ log: { info() {}, warn() {} } });
      const listBefore = await invokeLoc(w2, 'list');
      const revBefore = listBefore.revision;
      const origRename = fsPromises.rename;
      const fault = Object.assign(new Error('injected library rename failure'), { code: 'EACCES', syscall: 'rename' });
      const mock = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === libraryFile) throw fault;
        return origRename(from, to);
      });
      syncBuiltinESMExports();
      let failEdit;
      try {
        failEdit = await invokeLoc(w2, 'update', {
          revision: revBefore,
          id: 'user-ezfvd',
          patch: { venue: { desc: 'REJECTED' } },
        });
      } finally {
        mock.mock.restore();
        syncBuiltinESMExports();
      }
      assert.equal(failEdit.ok, false);
      assert.equal((await invokeLoc(w2, 'list')).revision, revBefore);
      assert.deepEqual(await fs.readFile(backupFile), backupBytesAB, `${tag}: 失败编辑不得覆盖原有 A/B 独立副本`);

      // 下一次正常编辑海洋馆，因主档无两处覆盖，不得清空或覆盖既有 A/B 独立副本
      const okAqua = await invokeLoc(w2, 'update', {
        revision: revBefore,
        id: 'aquarium',
        patch: { venue: { desc: 'Aqua C2' } },
      });
      assert.equal(okAqua.ok, true);
      assert.deepEqual(await fs.readFile(backupFile), backupBytesAB, `${tag}: 改无关海洋馆不得删改既有 A/B 独立副本`);
    } finally {
      await w2.stop();
    }

    // 手工合并副本后重启：Port A、Lane B、Aqua C2、旧版书屋全部无损找回
    const curDisk = JSON.parse(await fs.readFile(venueFile, 'utf8'));
    const bakDisk = JSON.parse(await fs.readFile(backupFile, 'utf8'));
    curDisk.overrides = { ...curDisk.overrides, ...bakDisk.overrides };
    await fs.writeFile(venueFile, `${JSON.stringify(curDisk, null, 2)}\n`, 'utf8');

    const w3 = makeWorld(dir);
    try {
      await w3.start({ log: { info() {}, warn() {} } });
      const finalList = await invokeLoc(w3, 'list');
      assert.equal(finalList.places.find((p) => p.id === 'user-ezfvd')?.desc, 'Port A');
      assert.equal(finalList.places.find((p) => p.id === 'user-f3u9p')?.desc, 'Lane B');
      assert.equal(finalList.places.find((p) => p.id === 'aquarium')?.desc, 'Aqua C2');
      assert.ok(finalList.places.some((p) => p.name === '旧版书屋'));
    } finally {
      await w3.stop();
    }
  }
});

async function withLocations(dir, run, host = {}) {
  const world = makeWorld(dir);
  try {
    await world.start(host);
    const invoke = (method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
    const list = await invoke('list');
    assert.equal(list.ok, true, list.error);
    let revision = list.revision;
    const update = async (id, venue) => {
      const result = await invoke('update', { revision, id, patch: { venue } });
      assert.equal(result.ok, true, result.error);
      assert.equal(result.revision, revision + 1);
      revision = result.revision;
      return result;
    };
    await run(list, update);
  } finally {
    await world.stop();
  }
}

for (const existing of [false, true]) {
  test(`L2：${existing ? '已有副本更新' : '首次写入副本'}失败仍提交主档并告警，下次编辑海洋馆补写副本`, async (t) => {
    const { syncBuiltinESMExports } = await import('node:module');
    const { default: fsPromises } = await import('node:fs/promises');
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const backupFile = `${venueFile}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;
    const id = 'user-ezfvd';
    const desc = existing ? 'B' : 'A';
    const warnings = [];
    let previous;
    const assertBackupUnchanged = async () => {
      if (existing) assert.deepEqual(await fs.readFile(backupFile), previous);
      else await assert.rejects(fs.readFile(backupFile), { code: 'ENOENT' });
      assert.deepEqual((await fs.readdir(dirname(backupFile))).filter((name) => name.endsWith('.tmp')), []);
    };

    await withLocations(dir, async (list, update) => {
      assert.equal(list.revision, 0);
      if (existing) {
        const first = await update(id, { desc: 'A' });
        assert.equal(first.revision, 1);
        assert.equal(Object.hasOwn(first, 'warning'), false);
        previous = await fs.readFile(backupFile);
        assert.equal(JSON.parse(previous).overrides[id].desc, 'A');
      }
      const originalRename = fsPromises.rename;
      const mock = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === backupFile) throw Object.assign(new Error('injected backup rename failure'), { code: 'EACCES' });
        return originalRename(from, to);
      });
      syncBuiltinESMExports();
      let saved;
      try {
        saved = await update(id, { desc });
      } finally {
        mock.mock.restore();
        syncBuiltinESMExports();
      }
      assert.equal(saved.revision, existing ? 2 : 1);
      assert.match(saved.warning, /副本未能?更新/);
      assert.match(saved.warning, /手工备份.*fun\//);
      assert.match(saved.warning, /无需重复提交/);
      assert.ok(warnings.some(([message, details]) => /副本写入失败/.test(message) && /injected backup rename failure/.test(details?.err)));
      assert.equal(saved.places.find((place) => place.id === id).desc, desc);
      assert.equal(JSON.parse(await fs.readFile(venueFile)).overrides[id].desc, desc);
      await assertBackupUnchanged();
    }, { log: { warn: (...args) => warnings.push(args) } });

    await withLocations(dir, async (list, update) => {
      assert.equal(list.revision, existing ? 2 : 1);
      assert.equal(list.places.find((place) => place.id === id).desc, desc);
      await assertBackupUnchanged();
      const recovered = await update('aquarium', { desc: '海洋馆新描写' });
      assert.equal(Object.hasOwn(recovered, 'warning'), false);
      assert.equal(JSON.parse(await fs.readFile(backupFile)).overrides[id].desc, desc);
    });
  });
}

test('L3：缺字段旧副本经无关编辑、只改标签和显式清空后重启，两处仍可逛且没有假覆盖', async (t) => {
  const { inspectVenueFile, parseVenueFile } = await import('../src/user-venues.js');
  const { dir } = await rig(t);
  const venueFile = join(dir, 'fun', 'venues.json');
  const copies = [
    { id: 'user-ezfvd', name: 'Old port', food: { verb: '喝', items: ['Tea'] } },
    { id: 'user-f3u9p', name: 'Old lane', food: { verb: '喝', items: ['Coffee'] } },
  ];
  const point = { id: 'user-map-only', name: '河边小亭' };
  const overrides = { 'user-ezfvd': { name: 'port name' }, 'user-f3u9p': { name: 'lane name' } };
  const tags = ['新标签'];
  await fs.mkdir(dirname(venueFile));
  await fs.writeFile(`${venueFile}${PROMOTED_VENUE_MIGRATION_SUFFIX}`, '{"promoteSelectedVenues033":true}\n');
  await fs.writeFile(venueFile, JSON.stringify({ venues: [...copies, point], overrides }));

  function checkPlaces(list, { tagged = false, cleared = false } = {}) {
    assert.equal(list.places.find((place) => place.id === point.id).playable, false);
    for (const { id, food } of copies) {
      const row = list.places.find((place) => place.id === id);
      const preset = VENUES.find((place) => place.id === id);
      assert.equal(row.playable, true, id);
      assert.equal(row.areas.length, 5);
      for (const key of ['areas', 'desc', 'souvenirs', 'photoSpots', 'randomEvents', 'hours']) {
        assert.deepEqual(row[key], preset[key], `${id} ${key}`);
      }
      assert.equal(row.name, overrides[id].name);
      assert.deepEqual(row.tags, tagged ? tags : preset.tags);
      assert.deepEqual(row.food, cleared ? null : { ...food, label: '喝的' });
      assert.deepEqual(row.aliases, cleared ? [] : preset.aliases);
    }
  }

  await withLocations(dir, async (list, update) => {
    checkPlaces(list);
    await update('aquarium', { desc: '无关编辑' });
  });
  const disk = JSON.parse(await fs.readFile(venueFile));
  assert.equal(inspectVenueFile(disk), null);
  assert.deepEqual(parseVenueFile(disk), disk);
  for (const copy of copies) {
    assert.deepEqual(disk.venues.find((entry) => entry.id === copy.id), { ...copy, food: { ...copy.food, label: '喝的' } });
    assert.deepEqual(disk.overrides[copy.id], overrides[copy.id]);
  }

  await withLocations(dir, async (list, update) => {
    checkPlaces(list);
    for (const { id } of copies) await update(id, { tags });
  });
  const tagged = JSON.parse(await fs.readFile(venueFile));
  assert.deepEqual(tagged.venues.map((entry) => entry.id), [point.id]);
  for (const { id, food } of copies) {
    assert.deepEqual(tagged.overrides[id], { name: overrides[id].name, tags, food: { ...food, label: '喝的' } });
  }
  const backups = (await fs.readdir(dirname(venueFile))).filter((name) => /^venues\.json\.legacy-merge-.*\.bak$/.test(name));
  assert.equal(backups.length, 2);

  await withLocations(dir, async (list, update) => {
    checkPlaces(list, { tagged: true });
    for (const { id } of copies) await update(id, { food: null, aliases: [] });
  });
  await withLocations(dir, async (list) => checkPlaces(list, { tagged: true, cleared: true }));
});

test('L3：首次编辑缺字段副本时显式清空旧饮料和非空别名，重启后不回填', async (t) => {
  const { dir } = await rig(t);
  const venueFile = join(dir, 'fun', 'venues.json');
  const id = 'user-ezfvd';
  const copy = { id, name: '旧港', aliases: ['旧别名'], food: { verb: '喝', items: ['Tea'] } };
  await fs.mkdir(dirname(venueFile));
  await fs.writeFile(`${venueFile}${PROMOTED_VENUE_MIGRATION_SUFFIX}`, '{"promoteSelectedVenues033":true}\n');
  await fs.writeFile(venueFile, JSON.stringify({ venues: [copy] }));
  await withLocations(dir, async (list, update) => {
    const before = list.places.find((place) => place.id === id);
    assert.deepEqual(before.aliases, copy.aliases);
    assert.deepEqual(before.food.items, copy.food.items);
    await update(id, { food: null, aliases: [] });
  });
  await withLocations(dir, async (list) => {
    const after = list.places.find((place) => place.id === id);
    assert.equal(after.food, null);
    assert.deepEqual(after.aliases, []);
    assert.equal(after.name, copy.name);
    assert.equal(after.playable, true);
    assert.equal(after.areas.length, 5);
  });
});

test('L1 补强：双重故障（library.json 写入失败且 venues.json 回滚也失败）锁死后续写入，绝不把 REJECTED 发布到独立副本', async (t) => {
  const { syncBuiltinESMExports } = await import('node:module');
  const { default: fsPromises } = await import('node:fs/promises');
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
  const { dir } = await rig(t);
  const venueFile = join(dir, 'fun', 'venues.json');
  const backupFile = `${venueFile}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;
  const libraryFile = join(dir, 'fun', 'place-library', 'library.json');

  const w = makeWorld(dir);
  try {
    await w.start({ log: { info() {}, warn() {} } });
    const list0 = await invokeLoc(w, 'list');
    const savedA = await invokeLoc(w, 'update', {
      revision: list0.revision,
      id: 'user-ezfvd',
      patch: { venue: { desc: 'Port A' } },
    });
    assert.equal(savedA.ok, true, savedA.error);
    const revA = savedA.revision;
    const backupBytesA = await fs.readFile(backupFile);

    // 注入双重故障：第一次写 venues.json（REJECTED）放行，随后 library.json rename 失败，且补偿回滚写 venues.json 也失败
    const origRename = fsPromises.rename;
    let venueRenames = 0;
    const libFault = Object.assign(new Error('injected library rename failure'), { code: 'EACCES', syscall: 'rename' });
    const rollbackFault = Object.assign(new Error('injected rollback rename failure'), { code: 'EACCES', syscall: 'rename' });
    const mock = t.mock.method(fsPromises, 'rename', async (from, to) => {
      if (to === libraryFile) throw libFault;
      if (to === venueFile) {
        venueRenames += 1;
        if (venueRenames >= 2) throw rollbackFault;
      }
      return origRename(from, to);
    });
    syncBuiltinESMExports();
    let doubleFail;
    try {
      doubleFail = await invokeLoc(w, 'update', {
        revision: revA,
        id: 'user-ezfvd',
        patch: { venue: { desc: 'REJECTED' } },
      });
    } finally {
      mock.mock.restore();
      syncBuiltinESMExports();
    }

    assert.equal(doubleFail.ok, false);
    assert.equal(venueRenames, 2, '应尝试了主写与补偿回滚两次 venues.json rename');
    assert.deepEqual(await fs.readFile(backupFile), backupBytesA, '双重故障后独立副本仍逐字节保持 Port A');

    // 故障解除后在同一实例尝试编辑海洋馆：必须被回滚阻断状态拒绝，绝不把未回滚的 REJECTED 写入独立副本
    const blocked = await invokeLoc(w, 'update', {
      revision: revA,
      id: 'aquarium',
      patch: { venue: { desc: '尝试继续写海洋馆' } },
    });
    assert.equal(blocked.ok, false);
    assert.match(blocked.error, /地点回滚失败.*重启/);
    assert.deepEqual(await fs.readFile(backupFile), backupBytesA, '阻断后续写入后独立副本仍逐字节保持 Port A');
  } finally {
    await w.stop();
  }
});

test('L1：双重故障跨进程保留现场、只读阻断并可核对后恢复（update/reset）', async (t) => {
  const child = String.raw`
import { syncBuiltinESMExports } from 'node:module';
import fs from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.argv[1];
const dir = process.argv[2];
const action = process.argv[3];
const { FunWorld } = await import(pathToFileURL(join(root, 'src/world.js')));
const { DEFAULTS } = await import(pathToFileURL(join(root, 'src/config.js')));
const world = new FunWorld({ cfg: { ...DEFAULTS, enabled: true }, dataDir: dir, timezone: 'Asia/Shanghai', now: () => Date.parse('2026-11-15T14:05:00+08:00'), persist() {} });
const warnings = [];
await world.start({ log: { info() {}, warn: (...args) => warnings.push(args) } });
const invoke = (method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);
let result;
if (action === 'fault-update' || action === 'fault-reset') {
  let snap = await invoke('list');
  for (const [id, desc] of [['user-ezfvd', 'Port A'], ['user-f3u9p', 'Lane B']]) {
    snap = await invoke('update', { revision: snap.revision, id, patch: { venue: { desc } } });
  }
  const venueFile = join(dir, 'fun', 'venues.json');
  const libraryFile = join(dir, 'fun', 'place-library', 'library.json');
  const originalRename = fs.rename;
  let venueRenames = 0;
  const libFault = Object.assign(new Error('library failure'), { code: 'EACCES' });
  const rollbackFault = Object.assign(new Error('rollback failure'), { code: 'EACCES' });
  fs.rename = async (from, to) => {
    if (to === libraryFile) throw libFault;
    if (to === venueFile && ++venueRenames === 2) throw rollbackFault;
    return originalRename(from, to);
  };
  syncBuiltinESMExports();
  try {
    result = action === 'fault-update'
      ? await invoke('update', { revision: snap.revision, id: 'user-ezfvd', patch: { venue: { desc: 'REJECTED' } } })
      : await invoke('reset', { revision: snap.revision, id: 'user-ezfvd' });
  } finally {
    fs.rename = originalRename;
    syncBuiltinESMExports();
  }
  result = { result, revision: snap.revision, warnings, venueRenames };
} else if (action === 'inspect') {
  const listed = await invoke('list');
  const outing = await invoke('update', { revision: listed.revision, id: 'aquarium', patch: { venue: { desc: 'Aqua D' } } });
  const setStyle = await invoke('setDefaultStyle', { revision: listed.revision, style: '不应写入' });
  const placesSave = await world.webUi().invoke('places', 'save', [{ id: 'aquarium', desc: '绕过尝试' }]);
  const placesReset = await world.webUi().invoke('places', 'reset', [{ id: 'user-ezfvd' }]);
  const placesResetAll = await world.webUi().invoke('places', 'resetAll', []);
  const direct = (await world.tools()).find((tool) => tool.name === 'fun_place_save').handler({ id: 'aquarium', desc: 'Aqua D' });
  const saved = await direct;
  result = { listed, outing, setStyle, placesSave, placesReset, placesResetAll, saved, warnings };
} else if (action === 'recover') {
  const listed = await invoke('list');
  const updated = await invoke('update', { revision: listed.revision, id: 'aquarium', patch: { venue: { desc: 'Aqua D' } } });
  result = { listed, updated, warnings };
}
await world.stop();
console.log(JSON.stringify(result));
`;
  const runChild = (dir, action) => {
    const processResult = spawnSync(process.execPath, ['--input-type=module', '-e', child, REPO_ROOT, dir, action], {
      cwd: REPO_ROOT, encoding: 'utf8', timeout: 30000,
    });
    assert.equal(processResult.status, 0, processResult.stderr || processResult.stdout);
    return JSON.parse(processResult.stdout.trim().split(/\r?\n/).at(-1));
  };

  for (const action of ['fault-update', 'fault-reset']) {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const pendingFile = `${venueFile}.pending-commit.json`;
    const backupFile = `${venueFile}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;
    const libraryFile = join(dir, 'fun', 'place-library', 'library.json');
    const faulted = runChild(dir, action);
    assert.equal(faulted.result.ok, false, JSON.stringify(faulted));
    assert.match(faulted.result.error, /回滚.*失败.*另存.*fun\//);
    assert.ok(faulted.warnings.length, '首次双重失败必须告警');
    assert.equal(faulted.venueRenames, 2);
    const pending = JSON.parse(await fs.readFile(pendingFile, 'utf8'));
    assert.equal(pending.beforeExisted, true);
    assert.ok(pending.beforeDigest);
    assert.equal(pending.before.overrides['user-ezfvd'].desc, 'Port A');
    assert.equal(pending.before.overrides['user-f3u9p'].desc, 'Lane B');
    const venueBytes = await fs.readFile(venueFile);
    const libraryBytes = await fs.readFile(libraryFile);
    const backupBytes = await fs.readFile(backupFile);
    assert.equal(JSON.parse(backupBytes).overrides['user-ezfvd'].desc, 'Port A');
    assert.equal(JSON.parse(backupBytes).overrides['user-f3u9p'].desc, 'Lane B');

    const restarted = runChild(dir, 'inspect');
    assert.ok(restarted.warnings.length, '重启时应告警');
    assert.equal(restarted.listed.revision, 2);
    assert.equal(restarted.outing.ok, false);
    assert.match(restarted.outing.error, /pending-commit\.json.*删除.*重启/);
    assert.equal(restarted.setStyle.ok, false);
    assert.match(restarted.setStyle.error, /pending-commit\.json/);
    assert.equal(restarted.placesSave.ok, false);
    assert.match(restarted.placesSave.error, /pending-commit\.json/);
    assert.equal(restarted.placesReset.ok, false);
    assert.match(restarted.placesReset.error, /pending-commit\.json/);
    assert.equal(restarted.placesResetAll.ok, false);
    assert.match(restarted.placesResetAll.error, /pending-commit\.json/);
    assert.equal(restarted.saved.ok, false);
    assert.match(restarted.saved.error, /pending-commit\.json/);
    assert.deepEqual(await fs.readFile(venueFile), venueBytes);
    assert.deepEqual(await fs.readFile(libraryFile), libraryBytes);
    assert.deepEqual(await fs.readFile(backupFile), backupBytes);

    const disk = JSON.parse(venueBytes);
    disk.venues = pending.before.venues;
    disk.overrides = pending.before.overrides;
    await fs.writeFile(venueFile, `${JSON.stringify(disk, null, 2)}\n`, 'utf8');
    await fs.unlink(pendingFile);
    const recovered = runChild(dir, 'recover');
    assert.deepEqual(recovered.warnings, []);
    assert.equal(recovered.updated.ok, true, recovered.updated.error);
    assert.equal(recovered.updated.revision, 3);
    assert.equal(recovered.updated.places.find((place) => place.id === 'user-ezfvd')?.desc, 'Port A');
    assert.equal(recovered.updated.places.find((place) => place.id === 'user-f3u9p')?.desc, 'Lane B');
    assert.equal(recovered.updated.places.find((place) => place.id === 'aquarium')?.desc, 'Aqua D');
    const finalBackup = JSON.parse(await fs.readFile(backupFile, 'utf8'));
    assert.equal(finalBackup.overrides['user-ezfvd'].desc, 'Port A');
    assert.equal(finalBackup.overrides['user-f3u9p'].desc, 'Lane B');
  }
});

test('第五轮对照：保护记录建不出时拒绝危险写入；单次失败、L2 副本失败与合法旧副本差异不残留标记且重启正常', async (t) => {
  const { syncBuiltinESMExports } = await import('node:module');
  const { default: fsPromises } = await import('node:fs/promises');
  const invokeLoc = (world, method, payload = {}) => world.webUi().invoke('outing', method, [payload, { __panelSource: 'locations' }]);

  // 1. pending-commit.json 无法建立时，直接拒绝且 venues.json / library.json 原字节不动、无 .tmp 残留
  {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const pendingFile = `${venueFile}.pending-commit.json`;
    const libraryFile = join(dir, 'fun', 'place-library', 'library.json');
    const w = makeWorld(dir);
    try {
      await w.start({ log: { info() {}, warn() {} } });
      let snap = await invokeLoc(w, 'list');
      snap = await invokeLoc(w, 'update', { revision: snap.revision, id: 'user-ezfvd', patch: { venue: { desc: 'Port A' } } });
      assert.equal(snap.ok, true);
      const revBefore = snap.revision;
      const venueBytesBefore = await fs.readFile(venueFile);
      const libBytesBefore = await fs.readFile(libraryFile);

      const origRename = fsPromises.rename;
      const mock = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === pendingFile) throw Object.assign(new Error('cannot create pending'), { code: 'EACCES' });
        return origRename(from, to);
      });
      syncBuiltinESMExports();
      let blocked;
      try {
        blocked = await invokeLoc(w, 'update', { revision: revBefore, id: 'user-ezfvd', patch: { venue: { desc: 'SHOULD_NOT_WRITE' } } });
      } finally {
        mock.mock.restore();
        syncBuiltinESMExports();
      }
      assert.equal(blocked.ok, false);
      assert.match(blocked.error, /保护记录/);
      assert.equal((await invokeLoc(w, 'list')).revision, revBefore);
      assert.deepEqual(await fs.readFile(venueFile), venueBytesBefore);
      assert.deepEqual(await fs.readFile(libraryFile), libBytesBefore);
      assert.equal((await fs.readdir(dirname(venueFile))).some((name) => name.endsWith('.tmp')), false);
    } finally {
      await w.stop();
    }
  }

  // 2. 单次失败（回滚成功）、L2 副本写失败、主动 reset 产生的合法主档/旧副本差异，均不残留 pending-commit.json 且重启读写正常
  {
    const { dir } = await rig(t);
    const venueFile = join(dir, 'fun', 'venues.json');
    const pendingFile = `${venueFile}.pending-commit.json`;
    const backupFile = `${venueFile}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;
    const libraryFile = join(dir, 'fun', 'place-library', 'library.json');
    const w1 = makeWorld(dir);
    try {
      await w1.start({ log: { info() {}, warn() {} } });
      let snap = await invokeLoc(w1, 'list');
      snap = await invokeLoc(w1, 'update', { revision: snap.revision, id: 'user-ezfvd', patch: { venue: { desc: 'Port A' } } });
      assert.equal(snap.ok, true);
      await assert.rejects(fs.lstat(pendingFile), { code: 'ENOENT' });

      // 单次 library 失败（回滚成功）不残留 pending-commit.json
      const origRename = fsPromises.rename;
      const mockLib = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === libraryFile) throw Object.assign(new Error('single library fault'), { code: 'EACCES' });
        return origRename(from, to);
      });
      syncBuiltinESMExports();
      let singleFail;
      try {
        singleFail = await invokeLoc(w1, 'update', { revision: snap.revision, id: 'user-ezfvd', patch: { venue: { desc: 'SINGLE_FAIL' } } });
      } finally {
        mockLib.mock.restore();
        syncBuiltinESMExports();
      }
      assert.equal(singleFail.ok, false);
      await assert.rejects(fs.lstat(pendingFile), { code: 'ENOENT' });

      // L2 副本写入失败不残留 pending-commit.json
      const mockBak = t.mock.method(fsPromises, 'rename', async (from, to) => {
        if (to === backupFile) throw Object.assign(new Error('backup fault'), { code: 'EACCES' });
        return origRename(from, to);
      });
      syncBuiltinESMExports();
      let bakWarn;
      try {
        bakWarn = await invokeLoc(w1, 'update', { revision: snap.revision, id: 'user-ezfvd', patch: { venue: { desc: 'Port B' } } });
      } finally {
        mockBak.mock.restore();
        syncBuiltinESMExports();
      }
      assert.equal(bakWarn.ok, true);
      assert.ok(bakWarn.warning);
      await assert.rejects(fs.lstat(pendingFile), { code: 'ENOENT' });
    } finally {
      await w1.stop();
    }

    // 重启后改海洋馆补写副本 B，再主动 reset 折潮港（产生合法旧副本差异）后再次重启仍可正常编辑
    const w2 = makeWorld(dir);
    const w2Warnings = [];
    try {
      await w2.start({ log: { info() {}, warn: (...a) => w2Warnings.push(a) } });
      assert.deepEqual(w2Warnings, []);
      let snap = await invokeLoc(w2, 'list');
      snap = await invokeLoc(w2, 'update', { revision: snap.revision, id: 'aquarium', patch: { venue: { desc: 'Aqua Heal' } } });
      assert.equal(snap.ok, true);
      assert.equal(JSON.parse(await fs.readFile(backupFile, 'utf8')).overrides['user-ezfvd'].desc, 'Port B');

      const resetRes = await invokeLoc(w2, 'reset', { revision: snap.revision, id: 'user-ezfvd' });
      assert.equal(resetRes.ok, true);
      await assert.rejects(fs.lstat(pendingFile), { code: 'ENOENT' });
    } finally {
      await w2.stop();
    }

    const w3 = makeWorld(dir);
    const w3Warnings = [];
    try {
      await w3.start({ log: { info() {}, warn: (...a) => w3Warnings.push(a) } });
      assert.deepEqual(w3Warnings, []);
      const snap = await invokeLoc(w3, 'list');
      const ok = await invokeLoc(w3, 'update', { revision: snap.revision, id: 'aquarium', patch: { venue: { desc: 'Aqua After Reset' } } });
      assert.equal(ok.ok, true);
    } finally {
      await w3.stop();
    }
  }
});

test('L3 补强：缺字段内置旧副本含显式空描写 desc:"" 时，仅改标签并重启后仍保持空描写且可逛', async (t) => {
  const { dir } = await rig(t);
  const venueFile = join(dir, 'fun', 'venues.json');
  const id = 'user-ezfvd';
  await fs.mkdir(dirname(venueFile), { recursive: true });
  await fs.writeFile(`${venueFile}${PROMOTED_VENUE_MIGRATION_SUFFIX}`, '{"promoteSelectedVenues033":true}\n');
  await fs.writeFile(venueFile, JSON.stringify({
    venues: [{ id, name: '旧港', desc: '', food: { verb: '喝', items: ['Tea'] } }],
    overrides: { [id]: { name: '折潮港·空描写' } },
  }));

  await withLocations(dir, async (list, update) => {
    const before = list.places.find((place) => place.id === id);
    assert.equal(before.desc, '');
    assert.equal(before.playable, true);
    assert.equal(before.areas.length, 5);
    await update(id, { tags: ['轻松'] });
  });

  await withLocations(dir, async (list) => {
    const after = list.places.find((place) => place.id === id);
    assert.equal(after.name, '折潮港·空描写');
    assert.equal(after.desc, '');
    assert.deepEqual(after.tags, ['轻松']);
    assert.deepEqual(after.food?.items, ['Tea']);
    assert.equal(after.playable, true);
    assert.equal(after.areas.length, 5);
  });
});
