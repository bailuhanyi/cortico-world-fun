import { createHash, randomUUID } from 'node:crypto';
import { copyFile, lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { KIND_LABEL, VENUES, allPlaces } from './venues.js';
import { cleanOverride, cleanUserVenue, idFromName, inspectVenueFile, isPresetId, isUserPlaceId, mergeVenues, OVERRIDABLE, parseVenueFile, stringifyVenueFile } from './user-venues.js';
import { storyFailure } from './story-panel.js';
import { markVenueMigration, markPromotedVenueMigration, migratePromotedVenues, migrateSampleVenue, VENUE_PENDING_COMMIT_SUFFIX, writePromotedOverridesBackup } from './story-venue-migration.js';
import { PlaceLibrary } from './place-library.js';
import { BASIC_FIELDS, editableFields, isObject, text } from './place-transfer.js';
import { msg } from './world-utils.js';

const venueDigest = (bytes) => createHash('sha256').update(bytes).digest('hex');

const OVERRIDE_LABELS = {
  name: '名字', aliases: '别名', tags: '标签', desc: '描述', hours: '开放时段',
  recommendedOutfit: '推荐穿搭', crowd: '人多不多', areas: '能逛的', souvenirs: '纪念品',
  photoSpots: '拍照点', randomEvents: '可能碰上的小事', food: '能吃能喝',
};

const formatOverrideValue = (field, value) => {
  if (field === 'food') {
    const food = value ?? null;
    if (!food || typeof food !== 'object' || !['吃', '喝'].includes(food.verb)
      || !Array.isArray(food.items) || !food.items.length) return '没有';
    return `${food.verb}：${food.items.join('、')}`;
  }
  if (field === 'hours') {
    const hours = value && typeof value === 'object' ? value : {};
    const open = hours.open ?? '';
    const close = hours.close ?? '';
    return open || close ? `${open}–${close}` : '';
  }
  if (Array.isArray(value)) return value.join('、');
  return value == null ? '' : String(value);
};

/** 地点目录、迁移及面板操作；不依赖 World 类或其他领域服务。 */
export class PlaceService {
  #ctx;
  /** 用户自填的地点（从 venues.json 读进内存；同步工具回执要即时用）。 */
  #userVenues = null;
  /** B 阶段：预设覆盖层 `{ [presetId]: {字段: 值} }`，稀疏、只存改过的字段。 */
  #overrides = {};
  #locationLibrary;
  #venueMigrationError;
  #venueFileError = null;
  #savedVenueDigest = null;
  #pendingCommitActive = false;
  #pendingRollbackError = null;

  #venueWriteError() {
    return this.#venueMigrationError ?? this.#venueFileError ?? null;
  }

  #pendingCommitFile() { return `${this.#ctx.venuesFile()}${VENUE_PENDING_COMMIT_SUFFIX}`; }

  async #inspectPendingCommitFile() {
    try {
      await lstat(this.#pendingCommitFile());
    } catch (err) {
      if (err?.code === 'ENOENT') return null;
    }
    return '检测到上次地点提交未完成（存在 venues.json.pending-commit.json，可能发生过保存与回滚双重失败或异常中断）。当前仅允许查看，暂不允许保存地点，也不会覆盖独立恢复副本。请先完全退出 Coo 并另存整个 fun/ 目录，核对 venues.json、venues.json.promoted-overrides.bak.json 及 venues.json.pending-commit.json 中的修改前快照，确认无误后删除 venues.json.pending-commit.json 再重启解锁。';
  }

  async #readVenueBytes() {
    try {
      return await readFile(this.#ctx.venuesFile());
    } catch (error) {
      if (error?.code === 'ENOENT') return null;
      throw error;
    }
  }

  async #checkVenueDiskIntegrity() {
    const existing = this.#venueWriteError();
    if (existing) return existing;
    if (!this.#pendingCommitActive) {
      const pending = await this.#inspectPendingCommitFile();
      if (pending) {
        this.#venueFileError = pending;
        return pending;
      }
    }
    let current;
    try {
      current = await this.#readVenueBytes();
    } catch (error) {
      this.#venueFileError = `自建地点文件无法读取（${error?.code || msg(error)}），原文件未改动，暂不允许保存地点。`;
      return this.#venueFileError;
    }
    const currentDigest = current === null ? null : venueDigest(current);
    if (currentDigest === this.#savedVenueDigest) return null;
    let detail;
    if (current === null) {
      detail = '磁盘文件已丢失';
    } else {
      let reason = '';
      try {
        const parsed = JSON.parse(current.toString('utf8'));
        reason = inspectVenueFile(parsed) || '';
      } catch (error) {
        reason = msg(error);
      }
      if (reason) detail = `磁盘文件已损坏：${reason}`;
      else detail = this.#savedVenueDigest === null ? '检测到外部新建文件' : '检测到外部修改';
    }
    this.#venueFileError = `自建地点文件在运行期间发生变化（${detail}），原文件未改动，暂不允许保存地点，请核对后重启。`;
    return this.#venueFileError;
  }

  /**
   * @param {Object} context
   * @param {Function} context.bumpCache
   * @param {Function} context.ensureStarted
   * @param {() => string} context.getDataDir
   * @param {() => Object|null} context.getHost
   * @param {(task: Function) => Promise<any>} context.serial
   * @param {Function} context.storyCatalog
   * @param {Function} context.venuesFile
   */
  constructor(context) {
    this.#ctx = context;
    this.#locationLibrary = new PlaceLibrary({
      dataDir: this.#ctx.getDataDir(),
      venues: () => this.allPlaces(),
      saveVenue: (raw) => this.saveVenue(raw, { deferPromotedBackup: true }),
      removeVenue: (id) => this.removeVenue(id, { deferPromotedBackup: true }),
      captureVenues: () => this.#captureVenueState(),
      restoreVenues: (snap) => this.#restoreVenueState(snap),
    });
  }

  #captureVenueState() {
    return {
      userVenues: structuredClone(this.#userVenues ?? []),
      overrides: structuredClone(this.#overrides ?? {}),
      existed: this.#savedVenueDigest !== null,
    };
  }

  async #restoreVenueState(snap) {
    try {
      if (!snap) return;
      if (snap.existed === false && this.#savedVenueDigest !== null) {
        const error = await this.#checkVenueDiskIntegrity();
        if (error) throw new Error(error);
        await unlink(this.#ctx.venuesFile());
        this.#savedVenueDigest = null;
        this.#userVenues = [];
        this.#overrides = {};
        this.#ctx.bumpCache();
        return;
      }
      await this.saveVenueFile(snap.userVenues, snap.overrides);
    } catch (err) {
      this.#pendingRollbackError = err;
      this.#venueFileError = `地点回滚失败（${msg(err)}），原文件可能与内存不一致，请核对 venues.json 与备份后重启，暂不允许继续保存地点。`;
      throw err;
    }
  }

  async #withPendingVenueCommit(operation, run) {
    const error = await this.#checkVenueDiskIntegrity();
    if (error) throw new Error(error);

    const pendingFile = this.#pendingCommitFile();
    const id = randomUUID();
    const tmp = `${pendingFile}.${id}.tmp`;
    try {
      const before = this.#captureVenueState();
      const payload = {
        version: 1,
        id,
        operation,
        startedAt: new Date().toISOString(),
        beforeExisted: before.existed,
        beforeDigest: this.#savedVenueDigest,
        before: { venues: before.userVenues, overrides: before.overrides },
        note: '上次地点提交未完成。请先完全退出 Coo 并另存整个 fun/ 目录，核对 venues.json 与备份后，删除本文件再重启解锁。',
      };
      await mkdir(dirname(pendingFile), { recursive: true });
      await writeFile(tmp, `${JSON.stringify(payload, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
      await rename(tmp, pendingFile);
    } catch (err) {
      await unlink(tmp).catch(() => {});
      this.#ctx.getHost()?.log?.warn?.('无法建立地点提交保护记录，原文件未改动，暂不允许保存地点。', { operation, error: msg(err), pendingFile });
      throw new Error('无法建立地点提交保护记录，原文件未改动，暂不允许保存地点。');
    }

    this.#pendingCommitActive = true;
    this.#pendingRollbackError = null;
    try {
      let result;
      let err;
      let threw = false;
      try {
        result = await run();
      } catch (failure) {
        threw = true;
        err = failure;
      }

      if (threw || result?.ok === false) {
        const rollbackErr = this.#pendingRollbackError
          ?? (Array.isArray(err?.rollbackErrors) && err.rollbackErrors.length ? err.rollbackErrors[0] : null);
        if (rollbackErr != null) {
          const origError = msg(threw ? err : result.error);
          const combined = `${origError}；且回滚原地点文件也失败（${msg(rollbackErr)}）。请勿直接重试，请先完全退出 Coo 并另存整个 fun/ 目录，核对 venues.json、venues.json.promoted-overrides.bak.json 与 venues.json.pending-commit.json 后，删除 venues.json.pending-commit.json 再重启解锁。`;
          this.#venueFileError = `地点回滚失败。${combined}`;
          this.#ctx.getHost()?.log?.warn?.('从0开始的肥鱼大冒险：地点提交失败且回滚也失败，已保留未完成操作标记并阻断后续写入。', { operation, error: origError, rollbackError: msg(rollbackErr), pendingFile });
          if (threw) throw new Error(combined);
          return { ok: false, error: combined };
        }
      }

      try {
        await unlink(pendingFile);
      } catch (cleanupError) {
        if (cleanupError?.code !== 'ENOENT') {
          this.#venueFileError = '无法清除地点提交保护记录 venues.json.pending-commit.json，暂不允许继续保存地点。请先退出 Coo 并另存整个 fun/ 目录，核对文件后删除保护记录再重启。';
          this.#ctx.getHost()?.log?.warn?.(this.#venueFileError, { operation, error: msg(cleanupError), pendingFile });
        }
      }
      if (threw) throw err;
      return result;
    } finally {
      this.#pendingCommitActive = false;
    }
  }

  /**
   * 地点表：预设 20 处（可带覆盖层）+ 用户自己的（含从旧地点库迁来的不可玩地点）。
   *
   * **永远返回数组，永远不抛错**——场所表读不出来时退回纯预设，
   * 这个 World 照常能逛（降级是第一公民）。
   *
   * 合并规则见 `user-venues.js`：用户改动优先，预设升级照常生效。
   * 这个方法是同步的（工具回执要即时算），所以用户数据在 `#load` 时读进内存。
   */
  allPlaces() {
    try {
      const users = Array.isArray(this.#userVenues) ? this.#userVenues : [];
      return mergeVenues(VENUES, users, this.#overrides);
    } catch (err) {
      this.#ctx.getHost()?.log?.warn?.('从0开始的肥鱼大冒险：场所合并失败，退回预设', { err: msg(err) });
      return [...VENUES];
    }
  }

  /**
   * 能逛的场所：玩法只看这一份。
   *
   * C 版把地点库并进 venues 之后，`#allPlaces()` 里也会有「只是地图上一个点」
   * 的不可玩地点（`playable:false` / 没有能逛的）。出去玩、推荐、行程校验
   * 一律用这里，语义和重构前完全一样。
   */
  places() {
    return this.allPlaces().filter((v) => v.playable !== false && Array.isArray(v.areas) && v.areas.length > 0);
  }

  /**
   * 读 venues.json（坏文件、目录不存在一律当空，不抛）。
   * 兼容 A 阶段旧格式：顶层数组或只有 `{ venues: [...] }`。
   */
  async loadVenueFile() {
    const empty = { venues: [], overrides: {}, digest: null };
    let bytes;
    try {
      bytes = await this.#readVenueBytes();
    } catch (error) {
      return { ...empty, error: `自建地点文件无法读取（${msg(error)}），原文件未改动，暂不允许保存地点。` };
    }
    if (bytes === null) return { ...empty, error: null };
    let raw;
    try {
      raw = JSON.parse(bytes.toString('utf8'));
    } catch {
      return { ...empty, error: '自建地点文件解析失败，原文件未改动，暂不允许保存地点。' };
    }
    const reason = inspectVenueFile(raw);
    if (reason) return { ...empty, error: `自建地点文件损坏（${reason}），原文件未改动，暂不允许保存地点。` };
    return { ...parseVenueFile(raw), digest: venueDigest(bytes), error: null };
  }

  /** 写 venues.json（tmp → rename 原子写）；覆盖层与自填地点一起落盘。 */
  async saveVenueFile(venues, overrides, { backupTag = null } = {}) {
    const error = await this.#checkVenueDiskIntegrity();
    if (error) throw new Error(error);
    const file = this.#ctx.venuesFile();
    await mkdir(dirname(file), { recursive: true });
    if (backupTag) {
      const existing = await this.#readVenueBytes();
      if (existing) await writeFile(`${file}.${backupTag}-${randomUUID()}.bak`, existing, { flag: 'wx' });
    }
    await markVenueMigration(file);
    await markPromotedVenueMigration(file);
    const tmp = `${file}.tmp`;
    const serialized = Buffer.from(stringifyVenueFile({ venues, overrides }), 'utf8');
    try {
      await writeFile(tmp, serialized);
      await rename(tmp, file);
    } catch (err) {
      await unlink(tmp).catch(() => {});
      throw err;
    }
    this.#savedVenueDigest = venueDigest(serialized);
    this.#userVenues = venues;
    this.#overrides = overrides;
    // 地点名/别名/开放时段都进了 `fun_story_places` 与候选卡，写完必须让缓存重取。
    this.#ctx.bumpCache();
  }

  /**
   * 仅在整次地点操作（含 venues.json 与 library.json）全部提交成功后发布独立可恢复副本。
   * 若主档不含两处故事地点覆盖，不删改已有副本；若副本写盘失败，保留主档成功并返回提示，不触发重试。
   */
  async #syncPromotedOverridesBackup() {
    const error = this.#venueWriteError();
    if (error) return error;
    try {
      await writePromotedOverridesBackup(this.#ctx.venuesFile(), this.#overrides);
      return null;
    } catch (err) {
      this.#ctx.getHost()?.log?.warn?.('从0开始的肥鱼大冒险：内置故事地点覆盖层可恢复副本写入失败', { err: msg(err) });
      return '注意：折潮港/折角巷的独立可恢复副本未能更新；如需回退旧版，请先手工备份整个 fun/ 目录（本次保存已生效，无需重复提交）。';
    }
  }

  /**
   * C 版迁移：把旧地点库 `data.places` 里的「基础地点」搬进 venues.json。
   *
   * 为什么必须保留原 id：relations / homeId / 故事绑定 / 历史行程里存的都是
   * `place-<uuid>`，换 id 等于把这些关系全断掉。
   *
   * 安全线：动任何东西之前先留 `venues.json` 与 `library.json` 的备份；
   * 任何一步失败就回滚 library.json、把错误记到 `#venueMigrationError`
   * （之后 `#saveVenueFile` 一律拒绝，宁可不能存也不要用半套数据覆盖）。
   */
  async migrateLegacyPlaces() {
    if (await this.#checkVenueDiskIntegrity()) return;
    const library = this.#locationLibrary;
    let taken;
    try {
      taken = await library.takeLegacyPlaces();
    } catch (err) {
      this.#venueMigrationError = this.#venueMigrationError
        ?? `旧地点库迁移失败；已保留原文件，暂不允许保存地点。（${msg(err)}）`;
      return;
    }
    const legacy = Array.isArray(taken?.places) ? taken.places : [];
    if (!legacy.length) return;

    const byId = new Map((this.#userVenues ?? []).map((venue) => [venue.id, venue]));
    const extras = [];
    for (const row of legacy) {
      if (!row || typeof row !== 'object' || !row.id) continue;
      const { venue, problems } = cleanUserVenue({
        id: row.id, kind: row.kind, name: row.name, desc: row.desc,
        aliases: row.aliases, tags: row.tags, scene: row.scene,
        playable: false, hours: { open: '00:00', close: '23:59' },
      }, { requireId: true });
      if (!venue) {
        this.#ctx.getHost()?.log?.warn?.('从0开始的肥鱼大冒险：旧地点没法迁移，先跳过', { id: row.id, problems });
        continue;
      }
      // 迁移来的地点是「地图上的一个点」，不是能逛的场所。
      venue.playable = false;
      byId.set(venue.id, venue);
      extras.push({ id: venue.id, style: row.style, relations: row.relations, cover: row.cover, coverFocus: row.coverFocus });
    }

    const restoreLibrary = async () => {
      if (taken?.backup) await copyFile(taken.backup, library.file).catch(() => {});
    };
    // venues.json 也留一份备份（不存在就跳过）。
    try {
      const file = this.#ctx.venuesFile();
      const bytes = await readFile(file).catch((err) => {
        if (err?.code === 'ENOENT') return null;
        throw err;
      });
      if (bytes) await writeFile(`${file}.bak-c-${Date.now()}`, bytes, { flag: 'wx' });
    } catch (err) {
      await restoreLibrary();
      this.#venueMigrationError = this.#venueMigrationError
        ?? `地点表备份失败；已保留原文件，暂不允许保存地点。（${msg(err)}）`;
      return;
    }
    try {
      await this.saveVenueFile([...byId.values()], this.#overrides ?? {});
    } catch (err) {
      await restoreLibrary();
      this.#venueMigrationError = this.#venueMigrationError
        ?? `旧地点迁移写入失败；已从备份恢复地点库，暂不允许保存地点。（${msg(err)}）`;
      return;
    }
    for (const item of extras) {
      try {
        await library.adoptExtras(item.id, item);
      } catch (err) {
        await restoreLibrary();
        this.#venueMigrationError = this.#venueMigrationError
          ?? `旧地点的画风/关联/封面迁移失败；已从备份恢复地点库，暂不允许保存地点。（${msg(err)}）`;
        return;
      }
    }
    await this.#syncPromotedOverridesBackup();
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：旧地点库已并进地点表', { migrated: extras.length });
  }

  async savePlaceTool(args) {
    const fail = (code, error) => ({ ok: false, code, error });
    const writeError = await this.#checkVenueDiskIntegrity();
    if (writeError) return fail('VENUE_FILE_BLOCKED', writeError);
    const editableHint = () => {
      const places = this.allPlaces().filter((venue) => !isPresetId(VENUES, venue.id)).slice(0, 8);
      return places.length
        ? `\n当前自建地点（最多 8 个）：${places.map(({ id, name }) => `${id}：${name}`).join(' / ')}。\n编辑示例：fun_place_save(${JSON.stringify({ id: places[0].id, name: places[0].name })})。`
        : '\n暂无自建地点；省略 id 新建，例如 fun_place_save({ name: "小花园", desc: "有花坛和长椅的小花园" })。';
    };
    const fields = ['name', 'desc', 'aliases', 'tags', 'kind', 'hours', 'crowd', 'recommendedOutfit',
      'areas', 'souvenirs', 'photoSpots', 'randomEvents', 'food', 'style'];
    if (!isObject(args) || Object.keys(args).some((key) => !['id', 'setHome', ...fields].includes(key))) {
      return fail('INVALID_INPUT', '只接受地点编辑字段，不支持删除或其他操作。');
    }
    if (Object.hasOwn(args, 'setHome') && typeof args.setHome !== 'boolean') {
      return fail('INVALID_INPUT', 'setHome 必须是布尔值。');
    }
    const editing = args.id !== undefined;
    const library = this.#locationLibrary;
    try {
      if (editing) {
        if (isPresetId(VENUES, args.id) || !isUserPlaceId(args.id)) {
          return fail('INVALID_PLACE', `只能修改用户自建地点，不可修改内置预设。${editableHint()}`);
        }
        if (!await library.get(args.id)) return fail('NOT_FOUND', `找不到这个自建地点，请确认 id。${editableHint()}`);
      }
      const input = Object.fromEntries(fields.filter((key) => Object.hasOwn(args, key)).map((key) => [key, args[key]]));
      const basic = editableFields(input, args.id ?? '', { fields: BASIC_FIELDS });
      Object.assign(input, basic);
      for (const key of ['desc', 'style']) {
        if (Object.hasOwn(input, key)) input[key] = text(input[key], key === 'desc' ? 400 : 160, key, { descriptive: true });
      }
      if (!editing && (!input.name || !input.desc)) return fail('INVALID_INPUT', '新建地点必须填写非空的 name 和 desc。');
      const id = await this.#withPendingVenueCommit('savePlaceTool', async () => {
        let id = args.id;
        if (editing) {
          const { style, ...venue } = input;
          await library.updatePlace(id, {
            venue: Object.keys(venue).length ? venue : null,
            supplement: Object.hasOwn(input, 'style') ? { style } : null,
          });
        } else {
          ({ id } = await library.create(input));
        }
        if (args.setHome === true) await library.setHome(id);
        return id;
      });
      this.#ctx.bumpCache();
      const warning = await this.#syncPromotedOverridesBackup();
      const snapshot = await library.snapshot();
      return {
        ok: true,
        place: snapshot.places.find((place) => place.id === id),
        homeId: snapshot.homeId,
        revision: snapshot.revision,
        ...(warning ? { warning } : {}),
      };
    } catch (error) {
      return fail(error?.code ?? 'INVALID_INPUT', msg(error));
    }
  }

  async invokeLocations(method, payload) {
    return this.#ctx.serial(async () => {
      this.#ctx.ensureStarted();
      const writeMethods = ['create', 'update', 'remove', 'reset', 'resetAll', 'commitImport', 'restoreImport', 'setHome', 'setDefaultStyle', 'setCover', 'clearCover'];
      if (writeMethods.includes(method)) {
        const error = await this.#checkVenueDiskIntegrity();
        if (error) return { ok: false, error };
      }
      const library = this.#locationLibrary;
      const snapshot = async () => ({ ok: true, ...this.decoratePlaces(await library.snapshot()) });
      if (method === 'list' && payload?.view === 'storyPlaces') {
        const packs = this.#ctx.storyCatalog().map(({ pack, enabled }) => {
          const free = pack.version === 3;
          const locations = free
            ? pack.setting.locations.map(({ name, desc }) => ({ name, desc }))
            : [...new Set(pack.nodes.map((node) => node.area))].map((name) => ({ name }));
          return { id: pack.id, title: pack.title, enabled, mode: free ? 'free' : 'choice', locations };
        });
        return { ok: true, packs };
      }
      if (method === 'list') return snapshot();
      if (method === 'get') {
        const place = await library.get(payload.id);
        return { ok: true, place: place ? this.decoratePlaces({ places: [place] }).places[0] : null };
      }
      if (method === 'cover') return { ok: true, image: await library.readCover(payload.id) };
      if (method === 'previewImport') return { ok: true, ...await library.previewImport(payload.bundle, {
        sourceId: payload.sourceId, defaultStyle: payload.defaultStyle, mappings: payload.mappings, useImportedHome: payload.useImportedHome,
      }) };
      if (method === 'commitImport') {
        const res = await this.#withPendingVenueCommit(method, () => library.commitImport(payload, { requireReview: true }));
        this.#ctx.bumpCache();
        const warning = await this.#syncPromotedOverridesBackup();
        return {
          ok: true,
          ...res,
          ...(warning ? { warning, warnings: [...(Array.isArray(res?.warnings) ? res.warnings : []), warning] } : {}),
        };
      }
      if (payload.revision !== (await library.snapshot()).revision) return { ok: false, code: 'STALE_LOCATION', error: '地点册已变更，请刷新后再提交。' };
      let backupWarning = null;
      let shouldSyncPromotedBackup = false;
      switch (method) {
        case 'create': {
          const place = await this.#withPendingVenueCommit(method, () => library.create(payload.input));
          this.#ctx.bumpCache();
          const warning = await this.#syncPromotedOverridesBackup();
          return { ...await snapshot(), place, ...(warning ? { warning } : {}) };
        }
        case 'update': {
          // C 版：地点册是唯一编辑器。整组先校验场所与补充字段，再统一落盘，失败全回滚。
          const patch = payload.patch ?? {};
          const venue = patch.venue && typeof patch.venue === 'object' && Object.keys(patch.venue).length ? patch.venue : null;
          const supplement = {};
          for (const key of ['style', 'relations', 'coverFocus']) if (key in patch) supplement[key] = patch[key];
          const update = () => library.updatePlace(payload.id, {
            venue,
            supplement: Object.keys(supplement).length ? supplement : null,
          });
          if (venue) await this.#withPendingVenueCommit(method, update);
          else await update();
          shouldSyncPromotedBackup = Boolean(venue);
          break;
        }
        case 'remove': {
          const row = await library.get(payload.id);
          if (!row) return { ok: false, error: '这处地点已找不到，刷新后再试。' };
          if (row.playable) {
            // 可玩场所的「删除」= 删场所本身（地点册里才能做），预设只能恢复。
            if (isPresetId(VENUES, row.id)) return { ok: false, error: '预设地点删不掉；想还原就用「恢复预设」。' };
            const result = await this.#withPendingVenueCommit(method, async () => {
              const before = this.#captureVenueState();
              const removed = await this.removeVenue(row.id, { deferPromotedBackup: true });
              if (!removed.ok) return { ok: false, error: removed.error };
              try {
                await library.forget(row.id);
              } catch (err) {
                await this.#restoreVenueState(before).catch(() => {});
                throw err;
              }
              return removed;
            });
            if (!result.ok) return result;
          } else {
            await this.#withPendingVenueCommit(method, () => library.remove(payload.id));
          }
          shouldSyncPromotedBackup = true;
          break;
        }
        case 'setHome': await library.setHome(payload.id); break;
        case 'setDefaultStyle': await library.setDefaultStyle(payload.style); break;
        case 'setCover': await library.setCover(payload.id, { dataUrl: payload.dataUrl, coverFocus: payload.coverFocus }); break;
        case 'clearCover': await library.clearCover(payload.id); break;
        case 'reset': {
          const result = await this.resetVenue(payload.id);
          if (!result.ok) return { ok: false, error: result.error };
          backupWarning = result.warning ?? null;
          break;
        }
        case 'resetAll': {
          const result = await this.resetAllVenues();
          if (!result.ok) return { ok: false, error: result.error };
          backupWarning = result.warning ?? null;
          break;
        }
        case 'restoreImport':
          await this.#withPendingVenueCommit(method, () => library.restoreImport(payload.recoveryId));
          shouldSyncPromotedBackup = true;
          break;
        default: return storyFailure('不支持的地点操作。');
      }
      if (['commitImport', 'setHome', 'update', 'remove', 'reset', 'resetAll', 'setDefaultStyle', 'setCover', 'clearCover', 'restoreImport'].includes(method)) this.#ctx.bumpCache();
      if (shouldSyncPromotedBackup) backupWarning = await this.#syncPromotedOverridesBackup();
      const out = await snapshot();
      return backupWarning ? { ...out, warning: backupWarning } : out;
    });
  }

  /** 地点册的展示字段：中文分类、故事绑定状态和是否自填，供图鉴筛选使用。 */
  decoratePlaces(snapshot) {
    const builtin = new Set();
    const custom = new Set();
    for (const { pack, builtin: isBuiltin } of this.#ctx.storyCatalog()) {
      if (!pack?.placeId) continue;
      (isBuiltin ? builtin : custom).add(pack.placeId);
    }
    const mergedById = new Map(this.allPlaces().map((venue) => [venue.id, venue]));
    const places = snapshot.places.map((place) => {
      const preset = VENUES.find((venue) => venue.id === place.id);
      const legacyCopy = preset ? (this.#userVenues ?? []).find((venue) => venue.id === place.id) : null;
      const storedOverride = preset ? (this.#overrides?.[place.id] ?? null) : null;
      const override = preset && (legacyCopy || storedOverride)
        ? (legacyCopy
          ? cleanOverride(mergedById.get(place.id) ?? place, preset).fields
          : storedOverride)
        : null;
      const overridden = Boolean(override && Object.keys(override).length);
      const decorated = {
        ...place,
        kindLabel: KIND_LABEL[place.kind] ?? '',
        storyBound: builtin.has(place.id) || custom.has(place.id),
        builtinStoryBound: builtin.has(place.id),
        customStoryBound: custom.has(place.id),
        userPlace: place.playable ? !isPresetId(VENUES, place.id) : true,
        preset: Boolean(preset),
        overridden,
      };
      if (overridden && preset) {
        decorated.overrideDiff = OVERRIDABLE
          .filter((field) => Object.hasOwn(override, field))
          .map((field) => ({
            field,
            label: OVERRIDE_LABELS[field] ?? field,
            before: formatOverrideValue(field, field === 'food' ? (preset[field] ?? null) : preset[field]),
            after: formatOverrideValue(field, field === 'food' ? (override[field] ?? null) : override[field]),
          }));
      }
      return decorated;
    });
    return { ...snapshot, places };
  }

  async storyLocations(result) {
    if (!result.ok || !Array.isArray(result.catalog)) return result;
    let places;
    try { ({ places } = await this.#locationLibrary.snapshot()); }
    catch { return { ...result, locationWarning: '地点册暂不可读，仍可使用文字场景。' }; }
    const index = new Map(places.map((place) => [place.id, place]));
    const artwork = (place) => place && ({ id: place.id, cover: place.cover, coverFocus: place.coverFocus });
    const enrich = (card) => {
      const place = index.get(card.placeId);
      return { ...card, style: place?.effectiveStyle || card.style, locationArt: artwork(place) };
    };
    const home = places.find((place) => place.isHome);
    const entry = result.trip && result.catalog.find((card) => card.id === result.trip.packId && card.revision === result.trip.revision);
    return { ...result, home: home ? { ...artwork(home), name: home.name, desc: home.desc, style: home.effectiveStyle } : null,
      catalog: result.catalog.map(enrich),
      trip: result.trip && { ...result.trip, locationArt: artwork(index.get(result.trip.placeId) ?? index.get(entry?.placeId)) } };
  }

  /**
   * 保存一个地点：预设写覆盖层，自填写完整场所（B 阶段）。
   *
   * 两条路共用 `cleanUserVenue` 的校验，但落盘形状不同：
   *   - 预设 id → `cleanOverride` 压成稀疏差异存进 overrides（预设升级照常生效）；
   *   - `user-` 前缀 → 完整场所存进 venues（A 阶段原样）；
   *   - 没有 id → 新建自填地点（按名字生成 id）。
   *
   * 预设**不能删**，所以这里不接受「删除预设」；要恢复用 reset / resetAll。
   * 新建自填仍不能撞预设的正名（否则按名字找会二义）；编辑预设时保留正名是合法的。
   */
  async saveVenue(raw, { deferPromotedBackup = false } = {}) {
    const error = await this.#checkVenueDiskIntegrity();
    if (error) return { ok: false, error };
    const list = Array.isArray(this.#userVenues) ? [...this.#userVenues] : [];
    const overrides = { ...(this.#overrides ?? {}) };
    const editingId = typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
    const presetHit = VENUES.find((v) => v.id === editingId);

    if (presetHit) {
      // B 阶段：编辑预设 → 稀疏覆盖层。名字/别名撞别的预设仍要拦（按名字找会二义）。
      // 面板可能只提交改动过的字段，所以先叠在当前有效值上再压差异；
      // 否则没提交的字段会被当成「用户清空了」。
      const current = this.allPlaces().find((v) => v.id === editingId) ?? presetHit;
      const merged = { ...current, ...raw, id: editingId };
      const name = typeof merged.name === 'string' ? merged.name.trim() : '';
      const nameClash = VENUES.find((v) => v.id !== editingId && v.name === name);
      if (nameClash) {
        return { ok: false, error: `「${nameClash.name}」是另一处预设的名字，换一个吧——不然按名字找会撞。` };
      }
      // 兼容旧覆盖层（如旧版庙会默认带「夜市」别名）遗留的历史冲突别名：编辑时自动剥离旧冲突，但继续阻止新添冲突名。
      const legacyCopy = list.find((v) => v.id === editingId);
      const inheritedAliases = new Set([
        ...(Array.isArray(this.#overrides?.[editingId]?.aliases) ? this.#overrides[editingId].aliases : []),
        ...(Array.isArray(legacyCopy?.aliases) ? legacyCopy.aliases : []),
      ].map((a) => String(a).trim()));
      if (Array.isArray(merged.aliases)) {
        const otherPresetNames = new Set(VENUES.filter((v) => v.id !== editingId).map((v) => v.name));
        const cleanedAliases = [];
        for (const alias of merged.aliases) {
          const trimmed = String(alias).trim();
          if (otherPresetNames.has(trimmed)) {
            if (inheritedAliases.has(trimmed)) continue;
            return { ok: false, error: `「${trimmed}」是另一处预设的名字，换一个吧——不然按名字找会撞。` };
          }
          cleanedAliases.push(alias);
        }
        merged.aliases = cleanedAliases;
      }
      const { fields, problems } = cleanOverride(merged, presetHit);
      if (problems.length) return { ok: false, error: problems.join('；') || '这条改动存不下来' };
      if (Object.keys(fields).length) overrides[editingId] = fields;
      else delete overrides[editingId]; // 跟预设一模一样 = 没有覆盖层
      // 若旧档 venues[] 里还留有该内置化预设的历史副本，首次合并并移除前先留逐字节备份，避免旧副本残留或原件不可恢复。
      const nextList = list.filter((v) => v.id !== editingId);
      const removedLegacy = nextList.length !== list.length;
      await this.saveVenueFile(nextList, overrides, removedLegacy ? { backupTag: 'legacy-merge' } : {});
      const warning = deferPromotedBackup ? null : await this.#syncPromotedOverridesBackup();
      this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：改了预设场所（覆盖层）', { id: editingId, fields: Object.keys(fields) });
      return { ok: true, venue: this.allPlaces().find((v) => v.id === editingId), places: this.places().length, ...(warning ? { warning } : {}) };
    }

    // 自己的地点：`user-` 新建 / 编辑，`place-` 是从旧地点库迁进来的。
    if (editingId && !isUserPlaceId(editingId)) {
      return { ok: false, error: `不认识的 id「${editingId}」：既不是预设，也不是自己加的地方。` };
    }
    const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
    if (name && VENUES.some((v) => v.name === name)) {
      return { ok: false, error: `「${name}」是预设里的名字，换一个吧——不然按名字找会撞。` };
    }

    const existingIds = [...VENUES.map((v) => v.id), ...list.map((v) => v.id)];
    const id = editingId || idFromName(name, existingIds);
    const existing = list.find((v) => v.id === id) ?? null;
    // 部分提交（只改一两个字段）不能把没提交的字段清空：先叠在旧值上。
    // 这次带了 areas 就以 areas 重新判断可玩——清空「能逛的」= 退回不可玩地点。
    const merged = existing ? { ...existing, ...raw, id } : { ...raw, id };
    if (existing && Object.hasOwn(raw ?? {}, 'areas') && !Object.hasOwn(raw ?? {}, 'playable')) delete merged.playable;
    const { venue, problems } = cleanUserVenue(merged, { requireId: true });
    if (!venue) return { ok: false, error: problems.join('；') || '这条地点存不下来' };

    const at = list.findIndex((v) => v.id === venue.id);
    if (at >= 0) list[at] = venue;
    else list.push(venue);

    await this.saveVenueFile(list, overrides);
    const warning = deferPromotedBackup ? null : await this.#syncPromotedOverridesBackup();
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：保存了自填地点', { id: venue.id, name: venue.name, editing: at >= 0 });
    return { ok: true, venue, places: this.places().length, ...(warning ? { warning } : {}) };
  }

  /** 删掉一个用户自己的地点。预设一律拒绝（想还原用 reset）。 */
  async removeVenue(id, { deferPromotedBackup = false } = {}) {
    const error = await this.#checkVenueDiskIntegrity();
    if (error) return { ok: false, error };
    const target = typeof id === 'string' ? id.trim() : '';
    if (!target) return { ok: false, error: '没给 id' };
    if (isPresetId(VENUES, target)) {
      return { ok: false, error: '预设里的地方删不掉；想还原就在编辑表单里点「恢复预设」。' };
    }
    if (!isUserPlaceId(target)) {
      return { ok: false, error: '只能删自己加的地方。' };
    }
    const list = (this.#userVenues ?? []).filter((v) => v.id !== target);
    if (list.length === (this.#userVenues ?? []).length) {
      return { ok: false, error: '没找到这个自填地点' };
    }
    await this.saveVenueFile(list, this.#overrides ?? {});
    const warning = deferPromotedBackup ? null : await this.#syncPromotedOverridesBackup();
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：删掉自填地点', { id: target });
    return { ok: true, places: this.places().length, ...(warning ? { warning } : {}) };
  }

  /** 恢复一处预设：抹掉它的覆盖层（B 阶段「一键恢复」的单处版）。 */
  async resetVenue(id) {
    const error = await this.#checkVenueDiskIntegrity();
    if (error) return { ok: false, error };
    const target = typeof id === 'string' ? id.trim() : '';
    if (!target) return { ok: false, error: '没给 id' };
    if (!isPresetId(VENUES, target)) {
      return { ok: false, error: '只能恢复预设里的地方。' };
    }
    const overrides = { ...(this.#overrides ?? {}) };
    const list = Array.isArray(this.#userVenues) ? this.#userVenues : [];
    const hasLegacyCopy = list.some((v) => v.id === target);
    if (!(target in overrides) && !hasLegacyCopy) return { ok: true, places: this.places().length, changed: false };
    const before = this.#captureVenueState();
    delete overrides[target];
    const nextList = hasLegacyCopy ? list.filter((v) => v.id !== target) : list;
    const result = await this.#withPendingVenueCommit('reset', async () => {
      await this.saveVenueFile(nextList, overrides, hasLegacyCopy ? { backupTag: 'legacy-reset' } : {});
      try {
        await this.#locationLibrary.bumpRevision();
      } catch (err) {
        await this.#restoreVenueState(before).catch(() => {});
        return { ok: false, error: msg(err) };
      }
    });
    if (result?.ok === false) return result;
    const warning = await this.#syncPromotedOverridesBackup();
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：恢复了一处预设', { id: target });
    return { ok: true, places: this.places().length, changed: true, ...(warning ? { warning } : {}) };
  }

  /** 一键恢复全部预设：清空整个覆盖层（自填地点不动）。 */
  async resetAllVenues() {
    const error = await this.#checkVenueDiskIntegrity();
    if (error) return { ok: false, error };
    const list = Array.isArray(this.#userVenues) ? this.#userVenues : [];
    const legacyPresetIds = new Set(list.filter((v) => isPresetId(VENUES, v.id)).map((v) => v.id));
    const count = new Set([...Object.keys(this.#overrides ?? {}), ...legacyPresetIds]).size;
    if (!count) return { ok: true, places: this.places().length, cleared: 0, changed: false };
    const before = this.#captureVenueState();
    const nextList = legacyPresetIds.size ? list.filter((v) => !legacyPresetIds.has(v.id)) : list;
    const result = await this.#withPendingVenueCommit('resetAll', async () => {
      await this.saveVenueFile(nextList, {}, legacyPresetIds.size ? { backupTag: 'legacy-reset' } : {});
      try {
        await this.#locationLibrary.bumpRevision();
      } catch (err) {
        await this.#restoreVenueState(before).catch(() => {});
        return { ok: false, error: msg(err) };
      }
    });
    if (result?.ok === false) return result;
    const warning = await this.#syncPromotedOverridesBackup();
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：恢复了全部预设', { cleared: count });
    return { ok: true, places: this.places().length, cleared: count, changed: true, ...(warning ? { warning } : {}) };
  }

  getOverrides() { return this.#overrides; }

  getVenueMigrationError() { return this.#venueWriteError(); }

  userVenueCount() { return this.#userVenues.length; }

  overriddenCount() { return Object.keys(this.#overrides).length; }

  async load() {
    const pendingError = await this.#inspectPendingCommitFile();
    this.#venueMigrationError = null;
    if (!pendingError) {
      const venueMigration = await migrateSampleVenue(this.#ctx.venuesFile());
      this.#venueMigrationError = venueMigration.ok ? null : venueMigration.error;
      const promoted = await migratePromotedVenues(this.#ctx.venuesFile(), VENUES);
      if (!promoted.ok) this.#venueMigrationError = this.#venueMigrationError ?? promoted.error;
    }
    const venueFile = await this.loadVenueFile();
    this.#venueFileError = pendingError ?? venueFile.error;
    this.#savedVenueDigest = venueFile.error ? null : venueFile.digest;
    this.#userVenues = venueFile.venues;
    this.#overrides = venueFile.overrides;
    if (!this.#venueWriteError()) await this.migrateLegacyPlaces();
    const error = this.#venueWriteError();
    if (error) this.#ctx.getHost()?.log?.warn?.('地点文件异常，暂不允许保存地点。', { error });
  }

  locationsSnapshot() { return this.#locationLibrary.snapshot(); }
}
