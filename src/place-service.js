import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { KIND_LABEL, VENUES, allPlaces } from './venues.js';
import { cleanOverride, cleanUserVenue, idFromName, isPresetId, isUserPlaceId, mergeVenues, OVERRIDABLE, parseVenueFile, stringifyVenueFile } from './user-venues.js';
import { storyFailure } from './story-panel.js';
import { markVenueMigration, markPromotedVenueMigration, migratePromotedVenues, migrateSampleVenue } from './story-venue-migration.js';
import { PlaceLibrary } from './place-library.js';
import { BASIC_FIELDS, editableFields, isObject, text } from './place-transfer.js';
import { msg } from './world-utils.js';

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
      saveVenue: (raw) => this.saveVenue(raw),
      removeVenue: (id) => this.removeVenue(id),
    });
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
    try {
      const raw = JSON.parse(await readFile(this.#ctx.venuesFile(), 'utf8'));
      return parseVenueFile(raw);
    } catch {
      return { venues: [], overrides: {} };
    }
  }

  /** 写 venues.json（tmp → rename 原子写）；覆盖层与自填地点一起落盘。 */
  async saveVenueFile(venues, overrides) {
    if (this.#venueMigrationError) throw new Error(this.#venueMigrationError);
    const file = this.#ctx.venuesFile();
    await mkdir(dirname(file), { recursive: true });
    await markVenueMigration(file);
    await markPromotedVenueMigration(file);
    const tmp = `${file}.tmp`;
    await writeFile(tmp, stringifyVenueFile({ venues, overrides }), 'utf8');
    await rename(tmp, file);
    this.#userVenues = venues;
    this.#overrides = overrides;
    // 地点名/别名/开放时段都进了 `fun_story_places` 与候选卡，写完必须让缓存重取。
    this.#ctx.bumpCache();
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
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：旧地点库已并进地点表', { migrated: extras.length });
  }

  async savePlaceTool(args) {
    const fail = (code, error) => ({ ok: false, code, error });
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
      let id = args.id;
      if (editing) {
        const { style, ...venue } = input;
        if (Object.keys(venue).length) await library.updateVenue(id, venue);
        if (Object.hasOwn(input, 'style')) await library.update(id, { style });
      } else {
        ({ id } = await library.create(input));
      }
      if (args.setHome === true) await library.setHome(id);
      this.#ctx.bumpCache();
      const snapshot = await library.snapshot();
      return { ok: true, place: snapshot.places.find((place) => place.id === id), homeId: snapshot.homeId, revision: snapshot.revision };
    } catch (error) {
      return fail(error?.code ?? 'INVALID_INPUT', msg(error));
    }
  }

  async invokeLocations(method, payload) {
    return this.#ctx.serial(async () => {
      this.#ctx.ensureStarted();
      const library = this.#locationLibrary;
      const snapshot = async () => ({ ok: true, ...this.decoratePlaces(await library.snapshot()) });
      if (method === 'list') return snapshot();
      if (method === 'get') {
        const place = await library.get(payload.id);
        return { ok: true, place: place ? this.decoratePlaces({ places: [place] }).places[0] : null };
      }
      if (method === 'cover') return { ok: true, image: await library.readCover(payload.id) };
      if (method === 'previewImport') return { ok: true, ...await library.previewImport(payload.bundle, {
        sourceId: payload.sourceId, defaultStyle: payload.defaultStyle, mappings: payload.mappings, useImportedHome: payload.useImportedHome,
      }) };
      if (method === 'commitImport') return { ok: true, ...await library.commitImport(payload, { requireReview: true }) };
      if (payload.revision !== (await library.snapshot()).revision) return { ok: false, code: 'STALE_LOCATION', error: '地点册已变更，请刷新后再提交。' };
      switch (method) {
        case 'create': {
          const place = await library.create(payload.input);
          return { ...await snapshot(), place };
        }
        case 'update': {
          // C 版：地点册是唯一编辑器。场所字段写 venues.json，画风/关联写 extras。
          const patch = payload.patch ?? {};
          const venue = patch.venue && typeof patch.venue === 'object' ? patch.venue : null;
          if (venue && Object.keys(venue).length) await library.updateVenue(payload.id, venue);
          const supplement = {};
          for (const key of ['style', 'relations', 'coverFocus']) if (key in patch) supplement[key] = patch[key];
          if (Object.keys(supplement).length) await library.update(payload.id, supplement);
          break;
        }
        case 'remove': {
          const row = await library.get(payload.id);
          if (!row) return { ok: false, error: '这处地点已找不到，刷新后再试。' };
          if (row.playable) {
            // 可玩场所的「删除」= 删场所本身（地点册里才能做），预设只能恢复。
            if (isPresetId(VENUES, row.id)) return { ok: false, error: '预设地点删不掉；想还原就用「恢复预设」。' };
            const removed = await this.removeVenue(row.id);
            if (!removed.ok) return { ok: false, error: removed.error };
            await library.forget(row.id);
          } else {
            await library.remove(payload.id);
          }
          break;
        }
        case 'setHome': await library.setHome(payload.id); break;
        case 'setDefaultStyle': await library.setDefaultStyle(payload.style); break;
        case 'setCover': await library.setCover(payload.id, { dataUrl: payload.dataUrl, coverFocus: payload.coverFocus }); break;
        case 'clearCover': await library.clearCover(payload.id); break;
        case 'reset': {
          const result = await this.resetVenue(payload.id);
          if (!result.ok) return { ok: false, error: result.error };
          break;
        }
        case 'resetAll': await this.resetAllVenues(); break;
        case 'restoreImport': await library.restoreImport(payload.recoveryId); break;
        default: return storyFailure('不支持的地点操作。');
      }
      if (['commitImport', 'setHome', 'update', 'remove', 'setDefaultStyle', 'setCover', 'clearCover', 'restoreImport'].includes(method)) this.#ctx.bumpCache();
      return snapshot();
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
    const places = snapshot.places.map((place) => {
      const preset = VENUES.find((venue) => venue.id === place.id);
      const override = this.#overrides?.[place.id];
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
    return { ...result, home: home ? { ...artwork(home), name: home.name, desc: home.desc, style: home.effectiveStyle } : null,
      catalog: result.catalog.map(enrich),
      trip: result.trip && { ...result.trip, locationArt: artwork(index.get(result.trip.placeId)) } };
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
  async saveVenue(raw) {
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
      const clash = VENUES.find((v) => v.id !== editingId
        && (v.name === name || (Array.isArray(merged.aliases)
          && merged.aliases.some((a) => String(a).trim() === v.name))));
      if (clash) {
        return { ok: false, error: `「${clash.name}」是另一处预设的名字，换一个吧——不然按名字找会撞。` };
      }
      const { fields, problems } = cleanOverride(merged, presetHit);
      if (problems.length) return { ok: false, error: problems.join('；') || '这条改动存不下来' };
      if (Object.keys(fields).length) overrides[editingId] = fields;
      else delete overrides[editingId]; // 跟预设一模一样 = 没有覆盖层
      await this.saveVenueFile(list, overrides);
      this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：改了预设场所（覆盖层）', { id: editingId, fields: Object.keys(fields) });
      return { ok: true, venue: this.allPlaces().find((v) => v.id === editingId), places: this.places().length };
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
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：保存了自填地点', { id: venue.id, name: venue.name, editing: at >= 0 });
    return { ok: true, venue, places: this.places().length };
  }

  /** 删掉一个用户自己的地点。预设一律拒绝（想还原用 reset）。 */
  async removeVenue(id) {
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
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：删掉自填地点', { id: target });
    return { ok: true, places: this.places().length };
  }

  /** 恢复一处预设：抹掉它的覆盖层（B 阶段「一键恢复」的单处版）。 */
  async resetVenue(id) {
    const target = typeof id === 'string' ? id.trim() : '';
    if (!target) return { ok: false, error: '没给 id' };
    if (!isPresetId(VENUES, target)) {
      return { ok: false, error: '只能恢复预设里的地方。' };
    }
    const overrides = { ...(this.#overrides ?? {}) };
    if (!(target in overrides)) return { ok: true, places: this.places().length };
    delete overrides[target];
    await this.saveVenueFile(this.#userVenues ?? [], overrides);
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：恢复了一处预设', { id: target });
    return { ok: true, places: this.places().length };
  }

  /** 一键恢复全部预设：清空整个覆盖层（自填地点不动）。 */
  async resetAllVenues() {
    const count = Object.keys(this.#overrides ?? {}).length;
    if (!count) return { ok: true, places: this.places().length, cleared: 0 };
    await this.saveVenueFile(this.#userVenues ?? [], {});
    this.#ctx.getHost()?.log?.info?.('从0开始的肥鱼大冒险：恢复了全部预设', { cleared: count });
    return { ok: true, places: this.places().length, cleared: count };
  }

  getOverrides() { return this.#overrides; }

  getVenueMigrationError() { return this.#venueMigrationError; }

  userVenueCount() { return this.#userVenues.length; }

  overriddenCount() { return Object.keys(this.#overrides).length; }

  async load() {
    const venueMigration = await migrateSampleVenue(this.#ctx.venuesFile());
    this.#venueMigrationError = venueMigration.ok ? null : venueMigration.error;
    const promoted = await migratePromotedVenues(this.#ctx.venuesFile(), VENUES);
    if (!promoted.ok) this.#venueMigrationError = this.#venueMigrationError ?? promoted.error;
    const venueFile = await this.loadVenueFile();
    this.#userVenues = venueFile.venues;
    this.#overrides = venueFile.overrides;
    await this.migrateLegacyPlaces();
  }

  locationsSnapshot() { return this.#locationLibrary.snapshot(); }
}
