import { outingSummary } from './outing-summary.js';
import { findVenue } from './venues.js';
import { dayPhrase, historyFor } from './memories.js';
import { collectSouvenirs, progressFor, progressLine } from './keepsakes.js';
import { explorationFor } from './exploration.js';
import { timelineFor } from './journeys.js';
import { memoryEndingId, splitPostcardEvents, storyFailure } from './story-panel.js';
import { MAX_TRASH_TRIPS, MAX_TRIPS, dayIn, favoriteTrip, hmIn, newState, outingMinutes, tripDay, tripSummary } from './state.js';
import { clampInt } from './world-utils.js';

/** 行程、珍藏与回收站；共用协调器的存储和串行锁。 */
export class JournalService {
  #ctx;

  /**
   * @param {Object} context
   * @param {Function} context.commitState
   * @param {Function} context.draftHint
   * @param {Function} context.ensureStarted
   * @param {() => Object|null} context.getState
   * @param {() => string} context.getTimezone
   * @param {Function} context.normalizeState
   * @param {() => number} context.now
   * @param {Function} context.outings
   * @param {Function} context.places
   * @param {Function} context.save
   * @param {(task: Function) => Promise<any>} context.serial
   * @param {(state: Object|null) => void} context.setState
   * @param {Function} context.storyChoiceHint
   * @param {Function} context.storyStatus
   */
  constructor(context) {
    this.#ctx = context;
  }

  queryTrips(args = {}) {
    const value = (v) => typeof v === 'string' ? v.trim().toLocaleLowerCase() : '';
    const query = value(args.query), company = value(args.company), place = value(args.place);
    const venue = place ? findVenue(this.#ctx.places(), args.place) : null;
    return this.savedTrips().filter((t) => {
      if (args.id && t.id !== args.id || args.placeId && t.placeId !== args.placeId) return false;
      if (args.kept && !(this.#ctx.getState().keepsakeTrips ?? []).some((k) => k.id === t.id)) return false;
      if (place && (venue ? t.placeId !== venue.id : !value(t.placeName).includes(place))) return false;
      if (company && !value(t.company).includes(company)) return false;
      const day = tripDay(t, this.#ctx.getTimezone());
      if (args.from && (!day || day < args.from) || args.to && (!day || day > args.to)) return false;
      if (query && !value([t.placeName, t.company, t.note, ...(t.visited ?? []).map((v) => v.area + ' ' + v.note), ...(t.events ?? []), ...(t.souvenirs ?? []), ...(t.photos ?? []), ...(t.choices ?? []).map((c) => c.result)].join(' ')).includes(query)) return false;
      return true;
    });
  }

  tripLookup(args = {}, requireId = false) {
    if (requireId && (typeof args.id !== 'string' || !args.id)) return { ok: false, error: '缺少行程 ID。' };
    const matched = this.queryTrips(args);
    if (requireId && !matched.length) return { ok: false, error: '详细行程已不在近期或珍藏记录中。' };
    const st = this.#ctx.getState();
    const tz = this.#ctx.getTimezone();
    const recentIds = new Set((st?.trips ?? []).map((t) => t.id));
    const keptIds = new Set((st?.keepsakeTrips ?? []).map((t) => t.id));
    const trips = matched.map((t) => this.#formatBookTrip(t, { tz, recentIds, keptIds }));
    return { ok: true, trips };
  }

  history(placeId, today = dayIn(this.#ctx.getTimezone(), this.#ctx.now())) {
    const recent = historyFor(this.savedTrips(), placeId, today, this.#ctx.getTimezone());
    const permanent = explorationFor(this.#ctx.getState().exploration, placeId);
    if (!permanent) return recent;
    const items = (this.#ctx.getState().collection ?? []).filter((x) => x.placeId === placeId);
    return { ...recent, visitCount: permanent.visits, firstDay: permanent.firstDay,
      lastDay: permanent.lastDay, lastDayPhrase: dayPhrase(permanent.lastDay, today),
      areas: permanent.areas.map((area) => ({ area, times: permanent.areaCounts[area] || 1 })).sort((a,b) => b.times - a.times),
      photos: permanent.photos.map((spot) => ({ spot, times: 1 })),
      souvenirs: items.map((x) => ({ item: x.name, times: x.times })), ate: recent?.ate ?? [],
      events: [...new Set([...permanent.events, ...(recent?.events ?? [])])], phases: permanent.phases,
    };
  }

  savedTrips() {
    const kept = new Map((this.#ctx.getState()?.keepsakeTrips ?? []).map((t) => [t.id, t]));
    const all = [...(this.#ctx.getState()?.trips ?? []), ...kept.values()];
    return [...new Map(all.map((t) => [t.id, kept.get(t.id) ?? t])).values()].sort((a, b) => b.leftAt - a.leftAt);
  }

  #favoriteNotice(result) {
    if (!result?.ok || !result.trip) return '';
    const placeName = result.trip.placeName;
    if (result.kept) return `已珍藏「${placeName}」这一趟，之后仍可在纪念册查看。`;
    if (result.movedToTrash) return `已取消珍藏「${placeName}」这一趟；因近期纪念册已满 ${MAX_TRIPS} 趟，唯一副本已暂移至「故事手账 → 故事足迹 → 回收站」以免丢失，随时可恢复。`;
    if (result.movedToRecent) return `已取消珍藏「${placeName}」这一趟；已移回近期行程手账保留。`;
    return `已取消珍藏「${placeName}」这一趟；近期行程手账中的记录不受影响。`;
  }

  async favorite(id, keep = true) {
    return this.#ctx.serial(async () => {
      const previous = this.#ctx.getState() ? structuredClone(this.#ctx.getState()) : null;
      const result = favoriteTrip(this.#ctx.getState(), id, keep, this.#ctx.now?.() ?? Date.now());
      if (result.ok) {
        try { await this.#ctx.save(); }
        catch (error) { this.#ctx.setState(previous); throw error; }
        return { ...result, notice: this.#favoriteNotice(result) };
      }
      return result;
    });
  }

  trashView(catalog) {
    return (this.#ctx.getState()?.trash ?? []).map(({ id, from, deletedAt, trip }) => ({
      id, from, deletedAt, tripId: trip.id,
      title: trip.storyRun?.title ?? trip.placeName,
      placeName: trip.placeName, endedAt: trip.leftAt,
      complete: Boolean(memoryEndingId(trip, catalog)),
      mode: trip.storyRun?.free ? 'free' : 'static',
    }));
  }

  /** 删除 = 从纪念册挪进回收站；纪念品架是独立账本，已经带回家的东西不跟着消失。 */
  deleteMemory(payload) {
    return this.#ctx.serial(async () => {
      this.#ctx.ensureStarted();
      const memoryId = typeof payload?.memoryId === 'string' ? payload.memoryId : '';
      if (!memoryId) return storyFailure('缺少要删除的回忆 ID。');
      const state = this.#ctx.normalizeState();
      if (state.trash.some((entry) => entry.trip.id === memoryId)) return storyFailure('这条回忆已经在回收站里了。');
      const inRecent = state.trips.findIndex((trip) => trip.id === memoryId);
      const inKept = state.keepsakeTrips.findIndex((trip) => trip.id === memoryId);
      if (inRecent < 0 && inKept < 0) return storyFailure('没有找到这条回忆；可能已经删掉了。');
      if (state.trash.length >= MAX_TRASH_TRIPS) {
        return storyFailure(`回收站已满 ${MAX_TRASH_TRIPS} 条，继续移入会永久挤掉最早的回收站回忆；请先在回收站中恢复或彻底删除至少一条后再试。`);
      }
      const trip = inKept >= 0 ? state.keepsakeTrips[inKept] : state.trips[inRecent];
      const from = inKept >= 0 ? 'keepsakeTrips' : 'trips';
      const sources = [
        ...(inRecent >= 0 ? ['trips'] : []),
        ...(inKept >= 0 ? ['keepsakeTrips'] : []),
      ];
      if (inRecent >= 0) state.trips.splice(inRecent, 1);
      if (inKept >= 0) state.keepsakeTrips.splice(inKept, 1);
      state.trash = [...state.trash, {
        id: `trash-${trip.id}-${this.#ctx.now()}`, from, sources, deletedAt: this.#ctx.now(), trip: structuredClone(trip),
      }];
      await this.#ctx.commitState(state);
      return this.#ctx.storyStatus();
    });
  }

  restoreMemory(payload) {
    return this.#ctx.serial(async () => {
      this.#ctx.ensureStarted();
      const trashId = typeof payload?.trashId === 'string' ? payload.trashId : '';
      const state = this.#ctx.normalizeState();
      const index = state.trash.findIndex((entry) => entry.id === trashId);
      if (index < 0) return storyFailure('回收站里没有这一条；可能已经恢复或彻底删除了。');
      const entry = state.trash[index];
      if (state.trips.some((trip) => trip.id === entry.trip.id) || state.keepsakeTrips.some((trip) => trip.id === entry.trip.id)) {
        return storyFailure('这条行程已经在纪念册里了。');
      }
      const hasExplicitSources = Array.isArray(entry.sources) && entry.sources.length > 0;
      const legacyKept = !hasExplicitSources && (entry.from === 'keepsakeTrips' || entry.trip.favorite === true);
      const wantKept = hasExplicitSources ? entry.sources.includes('keepsakeTrips') : legacyKept;
      const wantRecent = hasExplicitSources ? entry.sources.includes('trips') : true;
      const recentFull = state.trips.length >= MAX_TRIPS;
      if (wantRecent && !wantKept && recentFull) {
        return storyFailure(`近期纪念册已满 ${MAX_TRIPS} 趟，恢复会丢失唯一副本或挤掉其他近期行程；条目已保留在回收站中，请先整理近期记录后再恢复。`);
      }
      const dedupeSorted = (list) => [...new Map(list.map((t) => [t.id, t])).values()].sort((a, b) => b.leftAt - a.leftAt);
      const restoreToKept = wantKept;
      const restoreToRecent = wantRecent && !recentFull;
      const restoredTrip = structuredClone(entry.trip);
      restoredTrip.favorite = restoreToKept;
      if (restoreToKept) {
        state.keepsakeTrips = dedupeSorted([...state.keepsakeTrips, structuredClone(restoredTrip)]);
      }
      if (restoreToRecent) {
        state.trips = dedupeSorted([...state.trips, structuredClone(restoredTrip)]);
      }
      state.trash.splice(index, 1);
      await this.#ctx.commitState(state);
      return this.#ctx.storyStatus();
    });
  }

  purgeMemory(payload) {
    return this.#ctx.serial(async () => {
      this.#ctx.ensureStarted();
      const trashId = typeof payload?.trashId === 'string' ? payload.trashId : '';
      const state = this.#ctx.normalizeState();
      const index = state.trash.findIndex((entry) => entry.id === trashId);
      if (index < 0) return storyFailure('回收站里没有这一条。');
      state.trash.splice(index, 1);
      await this.#ctx.commitState(state);
      return this.#ctx.storyStatus();
    });
  }

  emptyTrash() {
    return this.#ctx.serial(async () => {
      this.#ctx.ensureStarted();
      const state = this.#ctx.normalizeState();
      if (!state.trash.length) return this.#ctx.storyStatus();
      state.trash = [];
      await this.#ctx.commitState(state);
      return this.#ctx.storyStatus();
    });
  }

  viewTool(args) {
    const count = clampInt(args?.count, 1, 20, 5);
    const trips = this.queryTrips(args).slice(0, count);
    const { session, draft } = this.#ctx.outings();
    if (!trips.length && !session && !draft) {
      return { text: this.savedTrips().length ? '没有找到符合条件的行程。' : '纪念册还是空的——还没收过摊。想出门就用 fun_places 看看。' };
    }
    const lines = [];
    if (session) {
      lines.push(`正在逛：${tripSummary(session)}。`);
      if (session.pendingChoice) lines.push(this.#ctx.storyChoiceHint(session.pendingChoice));
    }
    if (draft) {
      const hint = this.#ctx.draftHint(draft);
      const summary = `已有记录：${tripSummary(draft)}。`;
      lines.push(hint);
      if (!hint.includes(summary)) lines.push(summary);
      if (draft.pendingChoice) lines.push(this.#ctx.storyChoiceHint(draft.pendingChoice));
    }
    if (trips.length) {
      lines.push('去过的地方：');
      for (const t of trips) {
        const when = tripDay(t, this.#ctx.getTimezone());
        const kept = (this.#ctx.getState().keepsakeTrips ?? []).some((k) => k.id === t.id);
        const archived = !(this.#ctx.getState().trips ?? []).some((x) => x.id === t.id);
        lines.push(`- ${when} ${tripSummary(t)}${kept ? '（已珍藏）' : ''}${archived && !kept ? '（近期行程已归档）' : ''}`);
        lines.push(`  行程 ID：${t.id}`);
        if (t.note) lines.push(`  （你记的：${t.note}）`);
      }
    }
    return { text: lines.join('\n') };
  }

  /**
   * 纪念品架：这些趟攒下来的东西，按地方归着。
   *
   * 数据全部来自 `state.trips` 的归集（`keepsakes.js`），**不落新状态**——
   * 所以老用户的纪念册一升级就自动有了架子，不需要迁移，也不会因为
   * 清空纪念册之外的操作而丢失。
   *
   * 只读工具：不写盘、不改状态。
   */
  async keepsakeTool(args) {
    this.#ctx.setState(this.#ctx.normalizeState());
    const previous = this.#ctx.getState() ? structuredClone(this.#ctx.getState()) : null;
    const id = typeof args?.id === 'string' ? args.id.trim() : '';
    const fail = (reason) => {
      const trips = this.savedTrips().slice(0, 3);
      const recent = trips.length ? ['最近行程：', ...trips.map((trip) => `- id: ${trip.id}；placeName: ${trip.placeName}；日期：${tripDay(trip, this.#ctx.getTimezone()) || '未知'}`),
        `下一步：fun_journal(${JSON.stringify({ view: 'keepsake', id: trips[0].id, keep: true })})（id 可替换为上述行程）。`]
        : ['暂无可珍藏的行程；可用 fun_go({ place: "公园" }) 开始一趟，fun_home({}) 回家后再珍藏。'];
      return { text: [reason, ...recent].join('\n'), failed: true };
    };
    if (!id) return fail('要珍藏哪一趟？请填写行程 id。');
    const result = favoriteTrip(this.#ctx.getState(), id, args?.keep !== false, this.#ctx.now?.() ?? Date.now());
    if (!result.ok) return fail(result.error);
    try {
      await this.#ctx.save();
    } catch (error) {
      this.#ctx.setState(previous);
      throw error;
    }
    return { text: this.#favoriteNotice(result) };
  }

  /** 珍藏柜和工具共用长期收藏账本。 */
  souvenirRack(trips = this.savedTrips()) {
    return collectSouvenirs(trips, this.#ctx.getTimezone(), this.#ctx.getState()?.collection);
  }

  shelfTool(args) {
    const places = this.#ctx.places();
    const want = typeof args?.place === 'string' ? args.place.trim() : '';
    let only = null;
    if (want) {
      only = findVenue(places, want);
      if (!only) {
        const names = places.map((v) => v.name).join(' / ');
        return {
          text: `没听说过「${want}」这处。能看的是：${names}。\n（不填 place 就看全部。）`,
          failed: true,
        };
      }
    }

    const trips = this.savedTrips();
    const rack = this.souvenirRack(trips);
    const target = only ? rack.byPlace.find((p) => p.placeId === only.id) : null;

    const lines = [];
    if (only) {
      const prog = progressFor(only, trips, this.#ctx.getState().collection, this.#ctx.getState().exploration);
      lines.push('进度按当前场所清单统计；移除或改名的旧项目仍保留在回忆中。');
      const group = target;
      lines.push(`${only.name}的架子（去过 ${prog.visits} 次）：`);
      if (group?.items?.length) {
        for (const it of group.items) {
          const when = it.firstDay ? `${it.firstDay} 记录中最早拿到` : '';
          const times = it.times > 1 ? `，一共 ${it.times} 件` : '';
          lines.push(`- ${it.name}${when ? `（${when}${times}）` : (times ? `（${times.replace('，', '')}）` : '')}`);
          for (const m of it.memories) {
            lines.push(`  ${m.day || '日期不详'}：${m.summary}${m.note ? `；你记的：${m.note}` : ''}`);
          }
          if (it.archivedCount) {
            lines.push(`  另有 ${it.archivedCount} 次更早获得记录已归档；累计数量仍保留。`);
          }
        }
      } else {
        lines.push('（这处还什么都没买过。）');
      }
      // 三条进度：项目 / 纪念品 / 拍照点。说得具体，不报百分比。
      const bits = [];
      bits.push(`逛过 ${prog.areas.done}/${prog.areas.total} 处`);
      if (prog.souvenirs.total) bits.push(`纪念品 ${prog.souvenirs.done}/${prog.souvenirs.total}`);
      if (prog.photos.total) bits.push(`拍过 ${prog.photos.done}/${prog.photos.total} 个点`);
      lines.push(bits.join('，') + '。');
      const leftLine = progressLine(prog, 5);
      if (leftLine) lines.push(leftLine);
      return { text: lines.join('\n') };
    }

    if (!rack.items.length) {
      return { text: '架子上还什么都没有——还没买过纪念品。想逛就用 fun_places 看看。' };
    }

    lines.push(`长期收藏账本里一共 ${rack.items.length} 样东西（${rack.total} 件），来自 ${rack.uniquePlaces} 处地方；详细行程保留最近 40 趟及已珍藏的行程：`);
    for (const group of rack.byPlace) {
      const bits = group.items.map((it) => (it.times > 1 ? `${it.name}×${it.times}` : it.name));
      const when = group.firstDay ? `（最早 ${group.firstDay}）` : '';
      lines.push(`- ${group.placeName}${when}：${bits.join('、')}`);
    }
    // 哪几处快集齐了：这是「再去一次把它补完」的钩子，比总数有用。
    const close = places
      .map((v) => ({ v, p: progressFor(v, trips, this.#ctx.getState().collection, this.#ctx.getState().exploration) }))
      .filter((x) => x.p.visits > 0 && x.p.areas.total > 0)
      .sort((a, b) => b.p.percent - a.p.percent || b.p.visits - a.p.visits)
      .slice(0, 3);
    if (close.length) {
      lines.push('快逛遍的：');
      for (const { v, p } of close) {
        const left = p.areas.left.length;
        lines.push(`- ${v.name}：逛过 ${p.areas.done}/${p.areas.total}${left ? `，还差${p.areas.left.slice(0, 3).join('、')}` : '，已经逛遍'}。`);
      }
    }
    return { text: lines.join('\n') };
  }

  #formatBookTrip(t, { tz, recentIds, keptIds }) {
    const split = splitPostcardEvents(t.events);
    return {
      id: t.id,
      kept: keptIds.has(t.id) || t.favorite === true,
      timeline: timelineFor(t, tz),
      timelineTruncated: t.timelineTruncated === true,
      archived: !recentIds.has(t.id),
      placeId: t.placeId,
      placeName: t.placeName,
      scene: t.scene,
      outfit: t.outfit,
      company: t.company || '',
      auto: t.auto === true,
      // 用 trip 里存下的本地日期，别拿 leftAt 去反算（UTC 会把早上 8 点前的摊算成前一天）。
      day: tripDay(t, tz),
      enteredHm: t.enteredAt ? hmIn(tz, t.enteredAt) : '',
      leftHm: t.leftAt ? hmIn(tz, t.leftAt) : '',
      stayedMin: t.leftAt && t.enteredAt ? outingMinutes(t, t.leftAt) : 0,
      note: t.note || '',
      visited: t.visited.map((v) => v.area),
      souvenirs: t.souvenirs,
      photos: t.photos,
      ate: (t.ate ?? []).map((x) => ({ item: x.item, verb: x.verb })),
      events: split.events,
      postcard: split.postcard,
      wishCompleted: split.wishCompleted,
      choices: t.choices ?? [],
      summary: tripSummary(t),
    };
  }

  /**
   * 「纪念册」面板：去过的每一趟 + 汇总。
   *
   * 只读。`trips` 已经在 state 里裁到 MAX_TRIPS 条，这里不再二次截断，
   * 否则面板上看到的总趟数和实际记得的对不上。
   */
  bookData() {
    const tz = this.#ctx.getTimezone();
    const now = this.#ctx.now();
    const st = this.#ctx.getState() ?? newState(dayIn(tz, now));
    const { session, draft } = this.#ctx.outings(now);
    const recentIds = new Set((st.trips ?? []).map((t) => t.id));
    const keptIds = new Set((st.keepsakeTrips ?? []).map((t) => t.id));
    const trips = this.savedTrips().map((t) => this.#formatBookTrip(t, { tz, recentIds, keptIds }));
    // 按地方汇总：哪几处去得最多（面板上的「常去」）。
    const byPlace = new Map();
    for (const t of trips) {
      const cur = byPlace.get(t.placeName) ?? { name: t.placeName, times: 0, lastDay: '' };
      cur.times += 1;
      if (!cur.lastDay || t.day > cur.lastDay) cur.lastDay = t.day;
      byPlace.set(t.placeName, cur);
    }
    const mostVisited = [...byPlace.values()].sort((a, b) => b.times - a.times || (a.lastDay < b.lastDay ? 1 : -1));
    return {
      ok: true,
      total: trips.length,
      totalRecent: st.trips?.length ?? 0,
      totalKept: keptIds.size,
      keepsakeCount: keptIds.size,
      souvenirCount: st.collection?.reduce((n, x) => n + (Number(x.times) || 0), 0) ?? trips.reduce((n, t) => n + t.souvenirs.length, 0),
      photoCount: trips.reduce((n, t) => n + t.photos.length, 0),
      visitedAreaCount: trips.reduce((n, t) => n + t.visited.length, 0),
      mostVisited,
      trips,
      current: outingSummary({ session, draft, route: st.route }),
      session: session ? { placeName: session.placeName, summary: tripSummary(session) } : null,
      draft: draft ? { placeName: draft.placeName, summary: tripSummary(draft) } : null,
    };
  }

  postcardOf(trip) {
    return splitPostcardEvents(trip.events).postcard;
  }

  /**
   * 「纪念品架」面板：跨趟归集的收藏 + 每处的集齐进度。
   *
   * 只读。账本保留累计数量，详细回忆仅关联仍保留的行程。
   */
  shelfData() {
    const now = this.#ctx.now();
    const st = this.#ctx.getState() ?? newState(dayIn(this.#ctx.getTimezone(), now));
    const trips = this.savedTrips();
    const rack = this.souvenirRack(trips);
    const places = this.#ctx.places();

    // 每一处都给进度：面板上按「去过但没逛遍」排前面，没去过的排最后。
    const progress = places.map((v) => {
      const p = progressFor(v, trips, st.collection, st.exploration);
      return {
        placeId: v.id,
        placeName: v.name,
        scene: v.scene,
        visits: p.visits,
        phases: explorationFor(st.exploration, v.id)?.phases ?? [],
        percent: p.percent,
        areas: { done: p.areas.done, total: p.areas.total, left: p.areas.left, complete: p.areas.complete },
        souvenirs: { done: p.souvenirs.done, total: p.souvenirs.total, left: p.souvenirs.left, complete: p.souvenirs.complete },
        photos: { done: p.photos.done, total: p.photos.total, left: p.photos.left, complete: p.photos.complete },
        items: rack.byPlace.find((g) => g.placeId === v.id)?.items ?? [],
      };
    });
    // 去过 > 没逛遍 > 逛遍了，同级按完成度降序。
    const rank = (x) => {
      if (!x.visits) return 2;
      const allDone = x.areas.complete && (x.souvenirs.total === 0 || x.souvenirs.complete)
        && (x.photos.total === 0 || x.photos.complete);
      return allDone ? 1 : 0;
    };
    progress.sort((a, b) => rank(a) - rank(b) || b.percent - a.percent || b.visits - a.visits);

    return {
      ok: true,
      total: rack.items.length,
      pieces: rack.total,
      places: rack.uniquePlaces,
      visitedPlaces: progress.filter((x) => x.visits > 0).length,
      completePlaces: progress.filter((x) => rank(x) === 1).length,
      items: rack.items,
      byPlace: rack.byPlace,
      progress,
    };
  }
}
