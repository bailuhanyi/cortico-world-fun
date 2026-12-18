import * as fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { dirname } from 'node:path';
import { RETIRED_SAMPLE_VENUE_ID } from './creek-letter.js';
import { OVERRIDABLE, inspectVenueFile } from './user-venues.js';

export { RETIRED_SAMPLE_VENUE_ID };
/** Places that shipped as user-written copies but are now built into the plugin.
 * They are only removed when the stored copy is byte-equivalent to the built-in definition,
 * so a place the user has since edited (or rebuilt later) is never touched. */
export const PROMOTED_VENUE_IDS = Object.freeze(['user-ezfvd', 'user-f3u9p']);
export const VENUE_MIGRATION_SUFFIX = '.presets-033.json';
export const PROMOTED_VENUE_MIGRATION_SUFFIX = '.promoted-033.json';
export const PROMOTED_OVERRIDES_BACKUP_SUFFIX = '.promoted-overrides.bak.json';
export const VENUE_PENDING_COMMIT_SUFFIX = '.pending-commit.json';

/** 为折潮港 / 折角巷的预设覆盖层留一份独立只读副本；若回退到 v0.9.6–v0.11.0 并编辑地点导致旧版过滤 user-* 覆盖，可手工恢复，启动时绝不自动回写。 */
export async function writePromotedOverridesBackup(file, overrides, io = fs) {
  const kept = {};
  for (const id of PROMOTED_VENUE_IDS) {
    if (overrides && typeof overrides === 'object' && Object.hasOwn(overrides, id) && overrides[id] && typeof overrides[id] === 'object') {
      kept[id] = overrides[id];
    }
  }
  if (!Object.keys(kept).length) return null;
  const backupFile = `${file}${PROMOTED_OVERRIDES_BACKUP_SUFFIX}`;
  const temp = `${backupFile}.${randomUUID()}.tmp`;
  const payload = `${JSON.stringify({
    version: 1,
    note: '内置化故事地点（折潮港 user-ezfvd / 折角巷 user-f3u9p）覆盖层可恢复副本。若回退到 v0.9.6–v0.11.0 并写入地点册导致这两处覆盖被旧版过滤，可先退出 Coo 并备份 fun/ 后，手工将此处 overrides 合并回 venues.json；程序不会自动还原此文件。',
    overrides: kept,
  }, null, 2)}\n`;
  try {
    await io.writeFile(temp, payload, 'utf8');
    await io.rename(temp, backupFile);
  } catch (error) {
    await io.rm(temp, { force: true }).catch(() => {});
    throw error;
  }
  return backupFile;
}

/** A separate marker survives ordinary venue edits without changing the old venue format. */
export async function markVenueMigration(file, io = fs) {
  await io.mkdir(dirname(file), { recursive: true });
  const marker = `${file}${VENUE_MIGRATION_SUFFIX}`;
  try { await io.writeFile(marker, '{"removeSampleVenue033":true}\n', { encoding: 'utf8', flag: 'wx' }); }
  catch (error) { if (error?.code !== 'EEXIST') throw error; }
}

export async function markPromotedVenueMigration(file, io = fs) {
  await io.mkdir(dirname(file), { recursive: true });
  const marker = `${file}${PROMOTED_VENUE_MIGRATION_SUFFIX}`;
  try { await io.writeFile(marker, '{"promoteSelectedVenues033":true}\n', { encoding: 'utf8', flag: 'wx' }); }
  catch (error) { if (error?.code !== 'EEXIST') throw error; }
}

const normFood = (food) => {
  if (food == null) return null;
  if (typeof food !== 'object' || Array.isArray(food)) return { invalid: food };
  const verb = food.verb === '喝' ? '喝' : (food.verb === '吃' ? '吃' : '');
  const items = Array.isArray(food.items) ? food.items : null;
  if (!verb || !items || !items.length) return { invalid: food };
  return { verb, items };
};

const sameVenue = (stored, builtin) => {
  if (!stored || typeof stored !== 'object' || stored.id !== builtin.id) return false;
  if ((stored.playable !== false) !== (builtin.playable !== false)) return false;
  const norm = (value) => JSON.stringify(value ?? null);
  if (norm(stored.scene ?? '') !== norm(builtin.scene ?? '')) return false;
  return OVERRIDABLE.every((key) => {
    if (key === 'hours') {
      return norm(stored.hours?.open) === norm(builtin.hours?.open)
        && norm(stored.hours?.close) === norm(builtin.hours?.close);
    }
    if (key === 'food') return norm(normFood(stored.food)) === norm(normFood(builtin.food));
    return norm(stored[key]) === norm(builtin[key]);
  });
};

/** Remove only the built-in-equivalent copies of the two promoted places; edited versions survive. */
export async function migratePromotedVenues(file, builtins, io = fs) {
  try {
    try {
      const marker = JSON.parse(await io.readFile(`${file}${PROMOTED_VENUE_MIGRATION_SUFFIX}`, 'utf8'));
      if (marker?.promoteSelectedVenues033 === true) return { ok: true, migrated: false };
      return { ok: false, error: '内置地点迁移标记无效；已保留原文件，暂不允许保存地点。' };
    } catch (error) { if (error?.code !== 'ENOENT') return { ok: false, error: '内置地点迁移标记不可读；已保留原文件，暂不允许保存地点。' }; }
    let original;
    try { original = await io.readFile(file); }
    catch (error) {
      // Nothing stored yet: nothing to promote, and creating files here would make a
      // read-only start write to disk. The next real save writes the marker.
      if (error?.code === 'ENOENT') return { ok: true, migrated: false };
      throw error;
    }
    const raw = JSON.parse(original.toString('utf8'));
    const reason = inspectVenueFile(raw, builtins);
    if (reason) return { ok: false, error: `自建地点文件损坏（${reason}），原文件未改动，暂不允许保存地点。` };
    const venues = Array.isArray(raw) ? raw : (raw.venues ?? []);
    const byId = new Map(builtins.map((venue) => [venue.id, venue]));
    const filtered = venues.filter((venue) => {
      const builtin = byId.get(venue?.id);
      return !builtin || !sameVenue(venue, builtin);
    });
    let backup;
    if (filtered.length !== venues.length) {
      backup = `${file}.promoted-033-${randomUUID()}.bak`;
      await io.writeFile(backup, original, { flag: 'wx' });
      const next = Array.isArray(raw) ? filtered : { ...raw, venues: filtered };
      const temp = `${file}.promoted-033-${randomUUID()}.tmp`;
      try {
        await io.writeFile(temp, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
        await io.rename(temp, file);
      } catch (error) { await io.rm(temp, { force: true }).catch(() => {}); throw error; }
    }
    await markPromotedVenueMigration(file, io);
    return { ok: true, migrated: Boolean(backup), ...(backup ? { backup } : {}) };
  } catch {
    return { ok: false, error: '内置地点备份或迁移失败；已保留可恢复副本，暂不允许保存地点。' };
  }
}

/** Only the retired fixed ID is removed; the exact original bytes are backed up first. */
export async function migrateSampleVenue(file, io = fs) {
  try {
    try {
      const marker = JSON.parse(await io.readFile(`${file}${VENUE_MIGRATION_SUFFIX}`, 'utf8'));
      if (marker?.removeSampleVenue033 === true) return { ok: true, migrated: false };
      return { ok: false, error: '样章场所迁移标记无效；已保留原文件，暂不允许保存地点。' };
    } catch (error) { if (error?.code !== 'ENOENT') return { ok: false, error: '样章场所迁移标记不可读；已保留原文件，暂不允许保存地点。' }; }
    let original;
    try { original = await io.readFile(file); }
    catch (error) {
      if (error?.code === 'ENOENT') return { ok: true, migrated: false };
      throw error;
    }
    const raw = JSON.parse(original.toString('utf8'));
    const reason = inspectVenueFile(raw);
    if (reason) return { ok: false, error: `自建地点文件损坏（${reason}），原文件未改动，暂不允许保存地点。` };
    const venues = Array.isArray(raw) ? raw : (raw.venues ?? []);
    const filtered = venues.filter((venue) => venue?.id !== RETIRED_SAMPLE_VENUE_ID);
    let backup;
    if (filtered.length !== venues.length) {
      backup = `${file}.presets-033-${randomUUID()}.bak`;
      await io.writeFile(backup, original, { flag: 'wx' });
      const next = Array.isArray(raw) ? filtered : { ...raw, venues: filtered };
      const temp = `${file}.presets-033-${randomUUID()}.tmp`;
      try {
        await io.writeFile(temp, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
        await io.rename(temp, file);
      } catch (error) { await io.rm(temp, { force: true }).catch(() => {}); throw error; }
    }
    await markVenueMigration(file, io);
    return { ok: true, migrated: Boolean(backup), ...(backup ? { backup } : {}) };
  } catch {
    return { ok: false, error: '样章场所备份或迁移失败；已保留可恢复副本，暂不允许保存地点。' };
  }
}
