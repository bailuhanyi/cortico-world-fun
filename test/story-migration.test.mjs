import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { StoryLibrary, ADDITIONAL_STORY_IDS, ADDITIONAL_STORY_MIGRATION, PROMOTED_STORY_IDS, PROMOTED_STORY_MIGRATION, RETIRED_STORY_IDS, STORY_PRESET_MIGRATION, migratePromotedStoryCopies, migrateStoryPresets } from '../src/story-library.js';
import { BUILTIN_STORY_PACKS, SAMPLE_STORY, storyFixtureJson } from './fixtures/story-presets.mjs';
import { BUILTIN_STORY_PACKS as SHIPPED_STORY_PACKS } from '../src/story-examples.js';
import { pickStory, validateStoryPack } from '../src/story-packs.js';
import { VENUES } from '../src/venues.js';
import { cleanup } from './tmp.mjs';

const plain = (pack) => JSON.parse(storyFixtureJson(pack));
const minimal = (id, title = id) => ({ ...plain(BUILTIN_STORY_PACKS[0]), id, title });
const makeRaw = () => ({ version: 1,
  packs: [...RETIRED_STORY_IDS.map((id) => minimal(id)), minimal('my-original-story'), minimal('not-a-retired-id', '作者新作品')],
  disabledIds: [...RETIRED_STORY_IDS, 'my-original-story'],
  authorExtension: { preserve: ['unknown fields', 17] },
});

const aquarium = VENUES.find(({ id }) => id === 'aquarium');
const longPlace = { ...aquarium, id: 'place-' + 'a'.repeat(58) };
const libraryLimit = 20 * 32768 * 2 + 64 * 1024;

async function storyLibrary(context) {
  const dir = await mkdtemp(join(tmpdir(), 'fun-story-bytes-'));
  cleanup(context, dir);
  return new StoryLibrary({ file: join(dir, 'stories.json'), venues: () => [aquarium, longPlace] });
}

function jellyfishPack(number, legacy = false) {
  const suffix = String(number).padStart(2, '0');
  return {
    version: 1, id: `jellyfish-${suffix}`, title: `水母缸里的海洋之旅${suffix}`, placeId: 'aquarium', start: 'n0',
    nodes: Array.from({ length: 16 }, (_, index) => ({
      id: `n${index}`, area: '水母缸', event: '一群小水母慢慢游过玻璃缸。',
      ...(index < 7 ? { prompt: '往哪里走？' } : {}),
      ...(index >= 14 ? { when: { from: '09:00', to: '21:00' } } : {}),
      choices: Array.from({ length: 4 }, (_, option) => ({
        id: `c${index}-${option}`, label: '看看水母',
        result: '海'.repeat(legacy ? 140 : index === 0 && option === 0 ? 110 : 114),
        ...(index < 15 ? { next: `n${index + 1}` } : {}),
      })),
    })),
  };
}

test('oversized formatted or compact UTF-8 input over 32 KB is rejected, while <=32 KB compact stories export compactly and reimport', async (context) => {
  const library = await storyLibrary(context);
  const pack = jellyfishPack(0, true);
  const compactJson = JSON.stringify(pack);
  const formattedJson = JSON.stringify(pack, null, 2);
  assert.equal(Buffer.byteLength(compactJson), 32658);
  assert.equal(Buffer.byteLength(formattedJson), 37772);
  // 超过 32 KB 的原始格式化字符串输入仍被拒收
  assert.equal(validateStoryPack(formattedJson).ok, false);
  for (const action of ['validate', 'import']) {
    const result = await library.act({ action, json: formattedJson });
    assert.equal(result.ok, false);
    assert.match(result.error, /32 KB/);
  }
  assert.deepEqual(library.data.packs, []);
  // 紧凑 UTF-8 <= 32 KB 可正常导入，并在导出时自动使用紧凑 JSON 保持可重导
  assert.equal((await library.act({ action: 'import', json: compactJson })).ok, true);
  const exported = await library.act({ action: 'export', id: pack.id });
  assert.equal(exported.ok, true);
  assert.equal(exported.json, compactJson);
});

test('a 32768-byte formatted export round trips, and a 32768-byte compact pack cannot be pushed over 32 KB by binding', async (context) => {
  const library = await storyLibrary(context);
  const pack = jellyfishPack(0);
  const json = JSON.stringify(pack, null, 2);
  assert.equal(Buffer.byteLength(json), 32768);
  assert.equal(validateStoryPack(json + ' ').ok, false);
  assert.equal(library.parse(json + ' ').ok, false);
  assert.equal((await library.act({ action: 'import', json })).ok, true);
  const exported = await library.act({ action: 'export', id: pack.id });
  assert.equal(exported.json, json);
  assert.equal((await library.act({ action: 'validate', json: exported.json })).ok, true);
  assert.equal((await library.act({ action: 'import', json: exported.json, replace: true })).ok, true);

  // 紧凑边界 32768 字节包：改绑更长 placeId 超过 32 KB 时必须拒绝并保留原文件
  const tight = jellyfishPack(1, true);
  let remain = 32768 - Buffer.byteLength(JSON.stringify(tight), 'utf8');
  for (const node of tight.nodes) {
    if (remain <= 0) break;
    const add = Math.min(remain, 100);
    node.event += 'x'.repeat(add);
    remain -= add;
  }
  assert.equal(Buffer.byteLength(JSON.stringify(tight), 'utf8'), 32768);
  assert.equal((await library.act({ action: 'import', json: JSON.stringify(tight) })).ok, true);
  const before = await readFile(library.file);
  const rebound = await library.act({ action: 'rebind', id: tight.id, placeId: longPlace.id });
  assert.equal(rebound.ok, false);
  assert.match(rebound.error, /32 KB/);
  const missing = JSON.stringify({ ...tight, placeId: 'absent' });
  const bound = await library.act({ action: 'import', json: missing, bindPlaceId: longPlace.id, replace: true });
  assert.equal(bound.ok, false);
  assert.match(bound.error, /32 KB/);
  assert.equal(library.data.packs.find((p) => p.id === tight.id).placeId, 'aquarium');
  assert.deepEqual(await readFile(library.file), before);
});

test('twenty boundary stories survive restart and each formatted export can be reimported', async (context) => {
  const library = await storyLibrary(context);
  const packs = Array.from({ length: 20 }, (_, index) => jellyfishPack(index));
  for (const pack of packs) {
    assert.equal((await library.act({ action: 'import', json: JSON.stringify(pack) })).ok, true);
  }
  assert.match((await library.act({ action: 'import', json: JSON.stringify(jellyfishPack(20)) })).error, /最多保存 20/);
  const restarted = new StoryLibrary({ file: library.file, venues: library.venues });
  await restarted.load();
  assert.equal(restarted.data.packs.length, 20);
  assert.deepEqual(restarted.warnings, []);
  for (const pack of packs) {
    const { json } = await restarted.act({ action: 'export', id: pack.id });
    assert.equal(Buffer.byteLength(json), 32768);
    assert.deepEqual(JSON.parse(json), pack);
    assert.equal((await restarted.act({ action: 'validate', json })).ok, true);
    assert.equal((await restarted.act({ action: 'import', json, replace: true })).ok, true);
  }
});

test('a 797062-byte legacy library loads all twenty stories intact and remains playable', async (context) => {
  const library = await storyLibrary(context);
  const packs = Array.from({ length: 20 }, (_, index) => jellyfishPack(index, true));
  const disabledIds = packs.slice(0, 5).map(({ id }) => id);
  const source = JSON.stringify({ ...library.data, packs, disabledIds }, null, 2);
  assert.equal(Buffer.byteLength(source), 797062);
  await writeFile(library.file, source);
  await library.load();
  assert.equal(library.data.packs.length, 20);
  assert.deepEqual(library.warnings, []);
  assert.deepEqual(library.data.disabledIds, disabledIds);
  assert.deepEqual(library.data.packs.map(({ revision, ...content }) => content), packs);
  assert.equal(await readFile(library.file, 'utf8'), source);
  const custom = library.catalog().filter(({ builtin }) => !builtin);
  assert.equal(pickStory(custom, aquarium, '水母缸', 720, {}, 0)?.progress[0].packId, packs[5].id);
  const exported = await library.act({ action: 'export', id: packs[0].id });
  assert.equal(exported.ok, true);
  assert.equal(Buffer.byteLength(exported.json, 'utf8'), 32658);
  for (const action of ['validate', 'import']) {
    assert.equal((await library.act({ action, id: packs[0].id, replace: true })).ok, true);
  }
});

test('oversized libraries block every write until the source is restored and reloaded', async (context) => {
  const library = await storyLibrary(context);
  const source = Buffer.from(JSON.stringify({ ...library.data, extra: '海'.repeat(Math.ceil(libraryLimit / 3)) }));
  await writeFile(library.file, source);
  await library.load();
  assert.match(library.warnings.join(' '), /超限.*原件已保留.*暂不允许覆盖写入/);
  const id = SHIPPED_STORY_PACKS[0].id;
  const json = JSON.stringify(jellyfishPack(0));
  for (const action of ['import', 'disable', 'enable', 'remove', 'rebind']) {
    const result = await library.act({ action, id, json, placeId: longPlace.id });
    assert.equal(result.ok, false);
    assert.match(result.error, /暂不允许覆盖写入/);
  }
  await assert.rejects(library.save(library.data), /暂不允许覆盖写入/);
  assert.deepEqual(await readFile(library.file), source);
  await writeFile(library.file, JSON.stringify(library.data));
  await library.load();
  assert.equal((await library.act({ action: 'import', json })).ok, true);
});

test('save checks formatted library bytes before publishing to disk or memory', async (context) => {
  const library = await storyLibrary(context);
  await library.save(library.data);
  const current = library.data;
  const before = await readFile(library.file);
  const next = { ...current, migrations: { ...current.migrations, note: '' } };
  const available = libraryLimit - Buffer.byteLength(JSON.stringify(next, null, 2));
  next.migrations.note = '海'.repeat(Math.floor(available / 3)) + 'x'.repeat(available % 3 + 1);
  assert.equal(Buffer.byteLength(JSON.stringify(next, null, 2)), libraryLimit + 1);
  await assert.rejects(library.save(next), /超限/);
  assert.equal(library.data, current);
  assert.deepEqual(await readFile(library.file), before);
});

test('migration removes exactly five fixed IDs, preserves the original backup and unrelated fields', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'fun-r4-migration-'));
  cleanup(t, dir);
  const file = join(dir, 'stories.json');
  const raw = makeRaw();
  const source = JSON.stringify(raw, null, 2) + '\n';
  await writeFile(file, source, 'utf8');
  const migrated = await migrateStoryPresets(file, raw, source);
  assert.deepEqual(migrated.raw.packs.map(({ id }) => id), ['my-original-story', 'not-a-retired-id']);
  assert.deepEqual(migrated.raw.disabledIds, ['my-original-story']);
  assert.deepEqual(migrated.raw.authorExtension, raw.authorExtension);
  assert.equal(migrated.raw.migrations[STORY_PRESET_MIGRATION], true);
  assert.equal(await readFile(migrated.backupFile, 'utf8'), source);
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), migrated.raw);
  assert.equal((await readdir(dir)).filter((name) => name.endsWith('.bak')).length, 1);
});

test('completed migration never removes a later user story reusing a retired ID', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'fun-r4-once-'));
  cleanup(t, dir);
  const file = join(dir, 'stories.json');
  const raw = { version: 1, packs: [minimal('my-original-story')], disabledIds: [], migrations: { [STORY_PRESET_MIGRATION]: true } };
  const source = JSON.stringify(raw, null, 2);
  await writeFile(file, source, 'utf8');
  const userPack = minimal(RETIRED_STORY_IDS[0], '后来创作的同 ID 故事');
  const next = { ...raw, packs: [userPack] };
  const nextSource = JSON.stringify(next, null, 2);
  await writeFile(file, nextSource, 'utf8');
  const result = await migrateStoryPresets(file, next, nextSource);
  assert.equal(result.backupFile, null);
  assert.equal(result.raw.packs[0].title, '后来创作的同 ID 故事');
  assert.equal(await readFile(file, 'utf8'), nextSource);
  assert.deepEqual((await readdir(dir)).filter((name) => name.endsWith('.bak')), []);
});

test('backup failure leaves source byte-for-byte intact and blocks StoryLibrary writes', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'fun-r4-fail-'));
  cleanup(t, dir);
  const file = join(dir, 'stories.json');
  const source = JSON.stringify(makeRaw(), null, 2);
  await writeFile(file, source, 'utf8');
  const raw = JSON.parse(source);
  await assert.rejects(migrateStoryPresets(file, raw, source, {
    writeFile: async () => { throw new Error('simulated backup failure'); },
    rename: async () => { throw new Error('must not rename'); },
  }));
  const library = new StoryLibrary({ file, venues: () => [], migrationIo: {
    writeFile: async () => { throw new Error('simulated backup failure'); },
    rename: async () => { throw new Error('must not rename'); },
  } });
  await library.load();
  const listing = library.list();
  assert.equal(listing.migration.complete, false);
  assert.match(listing.migration.error, /备份或写入失败/);
  assert.ok(listing.warnings.some((warning) => warning === listing.migration.error));
  assert.deepEqual(listing.packs.filter(({ builtin }) => !builtin).map(({ id }) => id), [...RETIRED_STORY_IDS, 'my-original-story', 'not-a-retired-id']);
  await assert.rejects(library.save({ ...library.data, packs: [] }), /备份或写入失败/);
  assert.equal(await readFile(file, 'utf8'), source);
  assert.deepEqual((await readdir(dir)).filter((name) => name.endsWith('.bak')), []);
});

test('replacement failure retains the exact backup and original without leaving a migration temp file', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'fun-r4-rename-fail-'));
  cleanup(t, dir);
  const file = join(dir, 'stories.json');
  const raw = makeRaw();
  const source = JSON.stringify(raw) + '\r\n';
  await writeFile(file, source);
  await assert.rejects(migrateStoryPresets(file, raw, source, { writeFile, rename: async () => { throw new Error('simulated rename failure'); } }));
  assert.equal(await readFile(file, 'utf8'), source);
  const files = await readdir(dir);
  assert.equal(files.some((name) => name.endsWith('.tmp')), false);
  const backup = files.find((name) => name.endsWith('.bak'));
  assert.equal(await readFile(join(dir, backup), 'utf8'), source);
});

test('new built-in promotion backs up and removes only exact copies of the two newly added stories', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'fun-new-builtins-'));
  cleanup(t, dir);
  const file = join(dir, 'stories.json');
  const withoutRevision = (pack) => { const copy = structuredClone(pack); delete copy.revision; return copy; };
  const bridge = withoutRevision(SHIPPED_STORY_PACKS.find(({ id }) => id === ADDITIONAL_STORY_IDS[0]));
  const changedPlaque = withoutRevision(SHIPPED_STORY_PACKS.find(({ id }) => id === ADDITIONAL_STORY_IDS[1]));
  changedPlaque.description += '（用户已作个人修改）';
  const raw = { version: 1, packs: [bridge, changedPlaque], disabledIds: [...ADDITIONAL_STORY_IDS],
    migrations: { [STORY_PRESET_MIGRATION]: true, [PROMOTED_STORY_MIGRATION]: true } };
  const source = JSON.stringify(raw, null, 2) + '\n';
  await writeFile(file, source, 'utf8');

  const migrated = await migratePromotedStoryCopies(file, raw, source, undefined,
    { migrationKey: ADDITIONAL_STORY_MIGRATION, storyIds: ADDITIONAL_STORY_IDS });
  assert.deepEqual(migrated.removedIds, [ADDITIONAL_STORY_IDS[0]]);
  assert.deepEqual(migrated.raw.packs, [changedPlaque]);
  assert.deepEqual(migrated.raw.disabledIds, [...ADDITIONAL_STORY_IDS], 'preserve story enable/disable choices');
  assert.equal(migrated.raw.migrations[ADDITIONAL_STORY_MIGRATION], true);
  assert.equal(await readFile(migrated.backupFile, 'utf8'), source);
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), migrated.raw);
  const repeated = await migratePromotedStoryCopies(file, migrated.raw, JSON.stringify(migrated.raw), undefined,
    { migrationKey: ADDITIONAL_STORY_MIGRATION, storyIds: ADDITIONAL_STORY_IDS });
  assert.equal(repeated.backupFile, null, 'migration is one-time');
});

test('StoryLibrary upgrade after the 0.3.3 migration also promotes the two newly built-in stories', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'fun-new-builtins-upgrade-'));
  cleanup(t, dir);
  const file = join(dir, 'stories.json');
  const withoutRevision = (pack) => { const copy = structuredClone(pack); delete copy.revision; return copy; };
  const bridge = withoutRevision(SHIPPED_STORY_PACKS.find(({ id }) => id === ADDITIONAL_STORY_IDS[0]));
  const plaque = withoutRevision(SHIPPED_STORY_PACKS.find(({ id }) => id === ADDITIONAL_STORY_IDS[1]));
  const raw = { version: 1, packs: [bridge, plaque, minimal('user-work', '用户自己的故事')], disabledIds: [],
    migrations: { [STORY_PRESET_MIGRATION]: true, [PROMOTED_STORY_MIGRATION]: true } };
  await writeFile(file, JSON.stringify(raw, null, 2), 'utf8');
  const library = new StoryLibrary({ file, venues: () => [] });
  await library.load();
  assert.equal(library.migration.complete, true);
  assert.equal(library.migration.backupFiles.length, 1);
  assert.deepEqual(library.data.packs.map(({ id }) => id), ['user-work']);
  assert.deepEqual(library.data.migrations, { ...raw.migrations, [ADDITIONAL_STORY_MIGRATION]: true });
  assert.equal(await readFile(library.migration.backupFile, 'utf8'), JSON.stringify(raw, null, 2));
  assert.ok(library.list().packs.some(({ id, builtin }) => id === ADDITIONAL_STORY_IDS[0] && builtin));
  assert.ok(library.list().packs.some(({ id, builtin }) => id === ADDITIONAL_STORY_IDS[1] && builtin));
});

test('new installations ship the four approved built-in stories and no retired sample', () => {
  assert.deepEqual(SHIPPED_STORY_PACKS.filter(({ version }) => version < 3).map((pack) => pack.id), [
    'foldtide-reply-lite', 'drizzled-list', 'bridge-echo-solo', 'swapped-plaque-riddle',
  ]);
  assert.deepEqual([...PROMOTED_STORY_IDS], ['foldtide-reply-lite', 'drizzled-list']);
  assert.equal(SHIPPED_STORY_PACKS.filter(({ version }) => version === 3).length, 5);
  assert.ok(SHIPPED_STORY_PACKS.some(({ id, version }) => id === 'mist-lantern' && version === 3), '山雾彼端的灯火内置为自由故事');
  assert.equal(SAMPLE_STORY.id, 'creek-drift-letter');
});

test('B：运行中 stories.json 损坏、外部修改、删除、目录占位或外建时全部写操作与 save 拒写，不覆写也不产生 .bak', async (t) => {
  const builtinId = SHIPPED_STORY_PACKS[0].id;
  for (const mode of ['corrupt', 'external-edit', 'external-delete', 'external-dir']) {
    const dir = await mkdtemp(join(tmpdir(), `fun-story-rt-${mode}-`));
    cleanup(t, dir);
    const file = join(dir, 'stories.json');
    let commits = 0;
    const library = new StoryLibrary({ file, venues: () => [aquarium, longPlace], onCommit: () => { commits += 1; } });
    await library.load();
    const initial = jellyfishPack(0);
    assert.equal((await library.act({ action: 'import', json: JSON.stringify(initial) })).ok, true);
    const commitsAfterImport = commits;
    const savedBefore = JSON.parse(await readFile(file, 'utf8'));

    let expectedBytes = null;
    if (mode === 'corrupt') {
      expectedBytes = Buffer.from('{broken', 'utf8');
      await writeFile(file, expectedBytes);
    } else if (mode === 'external-edit') {
      const edited = structuredClone(savedBefore);
      edited.packs[0].title = '外部改过的故事标题';
      expectedBytes = Buffer.from(JSON.stringify(edited, null, 2), 'utf8');
      await writeFile(file, expectedBytes);
    } else if (mode === 'external-delete') {
      await rm(file);
    } else if (mode === 'external-dir') {
      await rm(file);
      await mkdir(file);
    }

    const anotherJson = JSON.stringify(jellyfishPack(1));
    const actions = [
      { action: 'disable', id: builtinId },
      { action: 'enable', id: builtinId },
      { action: 'import', json: anotherJson },
      { action: 'rebind', id: initial.id, placeId: longPlace.id },
      { action: 'remove', id: initial.id },
    ];
    for (const payload of actions) {
      const res = await library.act(payload);
      assert.equal(res.ok, false, `${mode}/${payload.action} 应拒写`);
    }
    await assert.rejects(library.save(library.data), /暂不允许|变化|原件|损坏|无法读取/);
    assert.equal(commits, commitsAfterImport, `${mode} 冲突时不得触发 onCommit`);
    const baks = (await readdir(dir)).filter((name) => name.endsWith('.bak'));
    assert.deepEqual(baks, [], `${mode} 冲突拒写不应生成 .bak`);

    if (expectedBytes) {
      assert.deepEqual(await readFile(file), expectedBytes, `${mode} 必须保留磁盘原件字节`);
    } else if (mode === 'external-delete') {
      await assert.rejects(readFile(file), { code: 'ENOENT' });
    } else if (mode === 'external-dir') {
      assert.equal((await stat(file)).isDirectory(), true);
    }
  }

  // 初始空库，运行期间外部新建 stories.json，随后写入应拒写并保留外部原件
  {
    const dir = await mkdtemp(join(tmpdir(), 'fun-story-rt-extcreate-'));
    cleanup(t, dir);
    const file = join(dir, 'stories.json');
    const library = new StoryLibrary({ file, venues: () => [aquarium] });
    await library.load();
    const extBytes = Buffer.from(JSON.stringify({
      version: 1, packs: [jellyfishPack(0)], disabledIds: [],
      migrations: { [STORY_PRESET_MIGRATION]: true, [PROMOTED_STORY_MIGRATION]: true, [ADDITIONAL_STORY_MIGRATION]: true },
    }, null, 2), 'utf8');
    await writeFile(file, extBytes);
    assert.equal((await library.act({ action: 'disable', id: builtinId })).ok, false);
    assert.deepEqual(await readFile(file), extBytes);
  }
});

test('B：启动时 stories.json 截断、读错或含部分损坏条目时保留原件且可用故事仍可读，显式恢复重启后恢复可写', async (t) => {
  const builtinId = SHIPPED_STORY_PACKS[0].id;
  // 1) 启动即 {broken
  {
    const dir = await mkdtemp(join(tmpdir(), 'fun-story-boot-broken-'));
    cleanup(t, dir);
    const file = join(dir, 'stories.json');
    const brokenBytes = Buffer.from('{broken', 'utf8');
    await writeFile(file, brokenBytes);
    const library = new StoryLibrary({ file, venues: () => [aquarium] });
    await library.load();
    assert.ok(library.warnings.length > 0);
    assert.ok(library.list().packs.some((p) => p.id === builtinId && p.builtin), '内置故事仍应可读');
    for (const payload of [
      { action: 'disable', id: builtinId },
      { action: 'enable', id: builtinId },
      { action: 'import', json: JSON.stringify(jellyfishPack(0)) },
    ]) {
      assert.equal((await library.act(payload)).ok, false, `启动坏档时 ${payload.action} 必须拒写`);
    }
    await assert.rejects(library.save(library.data));
    assert.deepEqual(await readFile(file), brokenBytes, '原路径 {broken 不得被替换');
    assert.deepEqual((await readdir(dir)).filter((n) => n.endsWith('.bak')), [], '未明确恢复前不自动替换原文件');
    // 显式手工备份并清理坏档后重装加载即可恢复可写
    await writeFile(`${file}.manual.bak`, await readFile(file));
    await rm(file);
    await library.load();
    assert.equal(await readFile(`${file}.manual.bak`, 'utf8'), '{broken');
    assert.equal((await library.act({ action: 'disable', id: builtinId })).ok, true);
  }

  // 2) 部分故事损坏（1 条有效 + 1 条不可解析），不自动迁移覆写，有效故事仍可读，所有写操作拦截
  {
    const dir = await mkdtemp(join(tmpdir(), 'fun-story-boot-partial-'));
    cleanup(t, dir);
    const file = join(dir, 'stories.json');
    const validPack = jellyfishPack(0);
    const partialRaw = {
      version: 1,
      packs: [validPack, { version: 1, id: 'corrupt-pack', title: '缺节点坏包' }],
      disabledIds: [],
    };
    const partialBytes = Buffer.from(JSON.stringify(partialRaw, null, 2), 'utf8');
    await writeFile(file, partialBytes);
    const library = new StoryLibrary({ file, venues: () => [aquarium, longPlace] });
    await library.load();
    assert.ok(library.warnings.length > 0);
    assert.ok(library.list().packs.some((p) => p.id === validPack.id && !p.builtin), '有效用户故事应仍可安全读取');
    assert.deepEqual(await readFile(file), partialBytes, '部分损坏时自动迁移不得覆盖原文件');
    for (const payload of [
      { action: 'disable', id: builtinId },
      { action: 'enable', id: builtinId },
      { action: 'import', json: JSON.stringify(jellyfishPack(1)) },
      { action: 'rebind', id: validPack.id, placeId: longPlace.id },
      { action: 'remove', id: validPack.id },
    ]) {
      assert.equal((await library.act(payload)).ok, false, `部分损坏时 ${payload.action} 应拒写`);
    }
    await assert.rejects(library.save(library.data));
    assert.deepEqual(await readFile(file), partialBytes);
    assert.deepEqual((await readdir(dir)).filter((n) => n.endsWith('.bak')), []);
  }
});

test('E：历史大故事 jellyfishPack(0, true) 导出后可直接校验并无损重导至另一空库，节点、版本指纹与重启均一致', async (t) => {
  const sourceLib = await storyLibrary(t);
  const legacyPack = jellyfishPack(0, true);
  const compactJson = JSON.stringify(legacyPack);
  assert.equal(Buffer.byteLength(compactJson, 'utf8'), 32658);
  assert.equal(Buffer.byteLength(JSON.stringify(legacyPack, null, 2), 'utf8'), 37772);
  const initialRaw = { ...sourceLib.data, packs: [legacyPack] };
  await writeFile(sourceLib.file, JSON.stringify(initialRaw, null, 2), 'utf8');
  await sourceLib.load();
  assert.equal(sourceLib.data.packs.length, 1);
  const loadedRevision = sourceLib.data.packs[0].revision;

  const exported = await sourceLib.act({ action: 'export', id: legacyPack.id });
  assert.equal(exported.ok, true, exported.error);
  assert.ok(Buffer.byteLength(exported.json, 'utf8') <= 32768, `导出体积应 <= 32768，实际 ${Buffer.byteLength(exported.json, 'utf8')}`);
  assert.equal(exported.json, compactJson);

  // 在另一独立空库校验、导入、比对节点与版本指纹并重启核验
  const targetLib = await storyLibrary(t);
  await targetLib.load();
  const checked = await targetLib.act({ action: 'validate', json: exported.json });
  assert.equal(checked.ok, true, checked.error);
  const imported = await targetLib.act({ action: 'import', json: exported.json });
  assert.equal(imported.ok, true, imported.error);
  assert.equal(targetLib.data.packs[0].revision, loadedRevision);
  assert.deepEqual(targetLib.data.packs[0].nodes, legacyPack.nodes);

  const restarted = new StoryLibrary({ file: targetLib.file, venues: targetLib.venues });
  await restarted.load();
  assert.equal(restarted.warnings.length, 0);
  assert.equal(restarted.data.packs.length, 1);
  assert.equal(restarted.data.packs[0].revision, loadedRevision);
  assert.deepEqual(restarted.data.packs[0].nodes, legacyPack.nodes);

  // 原始超 32 KB 的格式化字符串输入仍被拒收；紧凑表示本身超 32 KB（或改绑后超 32 KB）仍被拒收
  const tooBigFormatted = JSON.stringify(legacyPack, null, 2);
  assert.equal((await targetLib.act({ action: 'validate', json: tooBigFormatted })).ok, false);
  const compactAtLimit = structuredClone(legacyPack);
  compactAtLimit.id = 'compact-bound';
  let remain = 32768 - Buffer.byteLength(JSON.stringify(compactAtLimit), 'utf8');
  for (const node of compactAtLimit.nodes) {
    if (remain <= 0) break;
    const add = Math.min(remain, 100);
    node.event += 'x'.repeat(add);
    remain -= add;
  }
  assert.equal(Buffer.byteLength(JSON.stringify(compactAtLimit), 'utf8'), 32768);
  assert.equal((await targetLib.act({ action: 'import', json: JSON.stringify(compactAtLimit) })).ok, true);
  assert.equal((await targetLib.act({ action: 'rebind', id: compactAtLimit.id, placeId: longPlace.id })).ok, false);
  const overCompact = structuredClone(compactAtLimit);
  overCompact.id = 'compact-over';
  overCompact.nodes[2].event += 'x'.repeat(5);
  assert.ok(Buffer.byteLength(JSON.stringify(overCompact), 'utf8') > 32768);
  assert.equal((await targetLib.act({ action: 'import', json: JSON.stringify(overCompact) })).ok, false);
});

test('H：缺少迁移标记且待淘汰条目损坏时只读保留原件不迁移；合法历史预设样本仍正常迁移', async (t) => {
  const builtinId = SHIPPED_STORY_PACKS[0].id;
  // 1) 缺迁移标记 + 损坏的待淘汰 ID 条目：禁止迁移改写、保留原字节、有效作品可读、所有写操作拦截
  {
    const dir = await mkdtemp(join(tmpdir(), 'fun-story-h-damaged-retired-'));
    cleanup(t, dir);
    const file = join(dir, 'stories.json');
    const validPack = jellyfishPack(0);
    const raw = {
      version: 1,
      migrations: {},
      packs: [validPack, { id: RETIRED_STORY_IDS[0], title: '损坏内容待保留', nodes: 'broken' }],
      disabledIds: [],
    };
    const originalBytes = Buffer.from(JSON.stringify(raw, null, 2), 'utf8');
    await writeFile(file, originalBytes);

    let renames = 0;
    const library = new StoryLibrary({
      file,
      venues: () => [aquarium],
      migrationIo: {
        writeFile,
        rename: async (from, to) => { renames += 1; return rename(from, to); },
      },
    });
    await library.load();
    assert.equal(renames, 0, '待淘汰条目损坏时不得执行迁移替换');
    assert.deepEqual(await readFile(file), originalBytes, '原路径字节必须保持原样');
    assert.deepEqual((await readdir(dir)).filter((n) => n.endsWith('.bak')), [], '不得生成迁移备份替换原件');
    assert.ok(library.warnings.length > 0);
    assert.ok(library.list().packs.some((p) => p.id === validPack.id && !p.builtin), '有效用户故事仍可读');
    assert.equal((await library.act({ action: 'disable', id: builtinId })).ok, false, '损坏库不得允许停用写盘');
    await assert.rejects(library.save(library.data));
    assert.deepEqual(await readFile(file), originalBytes);
  }

  // 2) 对照：合法历史 v1 淘汰预设 + 正常用户作品，缺少迁移标记时照常完成迁移并留原字节备份
  {
    const dir = await mkdtemp(join(tmpdir(), 'fun-story-h-valid-legacy-'));
    cleanup(t, dir);
    const file = join(dir, 'stories.json');
    const validUser = jellyfishPack(0);
    const raw = {
      version: 1,
      migrations: {},
      packs: [...BUILTIN_STORY_PACKS.map(plain), plain(SAMPLE_STORY), validUser],
      disabledIds: [RETIRED_STORY_IDS[0], validUser.id],
    };
    const originalBytes = Buffer.from(JSON.stringify(raw, null, 2), 'utf8');
    await writeFile(file, originalBytes);

    const library = new StoryLibrary({ file, venues: () => [aquarium] });
    await library.load();
    assert.equal(library.migration.complete, true);
    assert.equal(library.migration.error, null);
    assert.ok(library.migration.backupFiles.length >= 1);
    assert.deepEqual(await readFile(library.migration.backupFiles[0]), originalBytes, '首份迁移备份必须保留精确原字节');
    assert.deepEqual(library.data.packs.map((p) => p.id), [validUser.id]);
    assert.deepEqual(library.data.disabledIds, [validUser.id]);
    assert.equal((await library.act({ action: 'disable', id: builtinId })).ok, true, '正常迁移后应恢复可写');
  }
});

test('H：迁移过程中磁盘文件发生外部损坏、合法外部修改或删除时立即停止迁移且不建立可信摘要', async (t) => {
  const builtinId = SHIPPED_STORY_PACKS[0].id;
  const userPack = jellyfishPack(0);

  // 1) migrations:{} 首次 rename 完成后分别注入截断损坏、合法外部修改、删除
  for (const mode of ['corrupt', 'valid-edit', 'delete']) {
    const dir = await mkdtemp(join(tmpdir(), `fun-story-h-mid-${mode}-`));
    cleanup(t, dir);
    const file = join(dir, 'stories.json');
    const initialRaw = { version: 1, migrations: {}, packs: [userPack], disabledIds: [] };
    const initialBytes = Buffer.from(JSON.stringify(initialRaw, null, 2), 'utf8');
    await writeFile(file, initialBytes);

    let renames = 0;
    const externalEditBytes = Buffer.from(JSON.stringify({
      version: 1,
      migrations: { [STORY_PRESET_MIGRATION]: true, [PROMOTED_STORY_MIGRATION]: true, [ADDITIONAL_STORY_MIGRATION]: true },
      packs: [{ ...userPack, title: '迁移途中外部改过的标题' }],
      disabledIds: [],
    }, null, 2), 'utf8');
    const corruptBytes = Buffer.from('{broken-after-rename', 'utf8');

    const library = new StoryLibrary({
      file,
      venues: () => [aquarium],
      migrationIo: {
        writeFile,
        rename: async (from, to) => {
          renames += 1;
          await rename(from, to);
          if (renames === 1) {
            if (mode === 'corrupt') await writeFile(file, corruptBytes);
            else if (mode === 'valid-edit') await writeFile(file, externalEditBytes);
            else if (mode === 'delete') await rm(file);
          }
        },
      },
    });
    await library.load();
    assert.equal(renames, 1, `${mode}: 首次替换后文件已变化，不得继续后续迁移替换`);
    assert.equal(library.migration.complete, false, `${mode}: migration.complete 应为 false`);
    assert.ok(library.migration.error, `${mode}: 应记录迁移错误`);
    assert.equal(library.migration.backupFiles.length, 1, `${mode}: 应保留首份备份`);
    assert.deepEqual(await readFile(library.migration.backupFiles[0]), initialBytes);

    assert.equal((await library.act({ action: 'disable', id: builtinId })).ok, false, `${mode}: 迁移异常后禁止停用写盘`);
    await assert.rejects(library.save(library.data));

    if (mode === 'corrupt') assert.deepEqual(await readFile(file), corruptBytes);
    else if (mode === 'valid-edit') assert.deepEqual(await readFile(file), externalEditBytes);
    else await assert.rejects(readFile(file), { code: 'ENOENT' });
  }

  // 2) 仅剩最后一道迁移时，最后一次 rename 刚完成就被改为 {broken-after-rename：不得用坏档建立可信 savedDigest
  {
    const dir = await mkdtemp(join(tmpdir(), 'fun-story-h-last-rename-'));
    cleanup(t, dir);
    const file = join(dir, 'stories.json');
    const initialRaw = {
      version: 1,
      migrations: { [STORY_PRESET_MIGRATION]: true, [PROMOTED_STORY_MIGRATION]: true },
      packs: [userPack],
      disabledIds: [],
    };
    const initialBytes = Buffer.from(JSON.stringify(initialRaw, null, 2), 'utf8');
    await writeFile(file, initialBytes);

    let renames = 0;
    const corruptBytes = Buffer.from('{broken-after-rename', 'utf8');
    const library = new StoryLibrary({
      file,
      venues: () => [aquarium],
      migrationIo: {
        writeFile,
        rename: async (from, to) => {
          renames += 1;
          await rename(from, to);
          await writeFile(file, corruptBytes);
        },
      },
    });
    await library.load();
    assert.equal(renames, 1);
    assert.equal(library.migration.complete, false, '末道迁移后磁盘校验失配，migration.complete 必须为 false');
    assert.ok(library.migration.error);
    assert.deepEqual(await readFile(file), corruptBytes, '不得覆盖 {broken-after-rename');
    assert.equal((await library.act({ action: 'disable', id: builtinId })).ok, false, '随后停用故事必须拒写，不得覆盖坏档');
    await assert.rejects(library.save(library.data));
    assert.deepEqual(await readFile(file), corruptBytes);
  }
});
