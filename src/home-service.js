import { text } from './config.js';
import { collectSouvenirs } from './keepsakes.js';
import { dayIn, hmIn, minutesIn } from './state.js';
import { ACTIVITIES, ACTIVITY_HINTS, ACTIVITY_LABELS, HomeRoom, defaultActivityAt, phaseAtHour, souvenirCategory } from './home-room.js';
import { msg } from './world-utils.js';

/** 家面板及房间工具；房间存储独立于出游状态。 */
export class HomeService {
  #ctx;
  /** 第七个面板「家」的 2D 房间状态：只写 `fun/home/`，不碰 `state.json`。 */
  #home;

  /**
   * @param {Object} context
   * @param {Function} context.allPlaces
   * @param {() => string} context.getDataDir
   * @param {() => Object|null} context.getState
   * @param {() => string|undefined} context.getStateError
   * @param {() => string} context.getTimezone
   * @param {Function} context.locationsSnapshot
   * @param {() => number} context.now
   * @param {Function} context.outings
   * @param {Function} context.resumeTool
   * @param {Function} context.savedTrips
   * @param {(task: Function) => Promise<any>} context.serial
   */
  constructor(context) {
    this.#ctx = context;
    this.#home = new HomeRoom({ dataDir: this.#ctx.getDataDir(), now: () => this.#ctx.now() });
  }

  /**
   * 「家」的展示面：房间状态 + 当前住所 + 在不在外面。
   *
   * 只读：不写盘、不推进任何行程。`trip` 只是把本 World 自己的 `state.json`
   * 翻译成「出门中 / 还没逛完 / 在家」三种展示，**不会**因为看面板就改变行程。
   */
  async homeState({ lightweight = false } = {}) {
    const snapshot = await this.#home.snapshot();
    let home = null;
    let libraryWarning = '';
    try {
      if (!lightweight) {
        home = (await this.#ctx.locationsSnapshot()).places.find((place) => place.isHome) ?? null;
      }
    } catch {
      libraryWarning = '地点册暂不可读，房间照常显示。';
    }
    const { session, draft } = this.#ctx.outings(this.#ctx.now());
    const outing = session ?? draft;
    let trip = { mode: 'home', placeName: '', visited: 0, total: 0 };
    if (outing) {
      const venue = this.#ctx.allPlaces().find((item) => item.id === outing.placeId);
      trip = {
        mode: session ? 'out' : 'draft',
        placeName: outing.placeName ?? '',
        visited: Array.isArray(outing.visited) ? outing.visited.length : 0,
        total: venue?.areas?.length ?? 0,
        auto: outing.auto === true,
      };
    }
    // 未完行程票笺：只给「继续」，不提供「替她回家」。
    const resume = draft
      ? { id: draft.id, placeName: draft.placeName ?? '', visited: trip.visited, total: trip.total }
      : null;
    // 纪念品选项仅来自本 World 已收藏的物品；玩家自行分配三个固定槽位。
    const keepsakes = lightweight ? [] : collectSouvenirs(this.#ctx.savedTrips(), this.#ctx.getTimezone(), this.#ctx.getState()?.collection)
      .items
      .map((item) => ({
        name: item.name,
        placeName: item.placeName,
        day: item.lastDay,
        category: souvenirCategory(item.name),
      }));
    const keepsakeSlots = snapshot.keepsakeSlots ?? {};
    const warnings = [snapshot.warning, libraryWarning, this.#ctx.getStateError() ? '行程档案损坏，暂时看不到出门状态。' : '']
      .filter(Boolean);
    // 时段默认：source 还是 default 时，活动由服务端按此刻的小时算，**不写盘**。
    // 用户点一下（source 变 panel）之后才固定成文件里的活动。
    const defaultActivity = defaultActivityAt(Math.floor(minutesIn(this.#ctx.getTimezone(), this.#ctx.now()) / 60));
    const phase = phaseAtHour(Math.floor(minutesIn(this.#ctx.getTimezone(), this.#ctx.now()) / 60));
    const byDefault = snapshot.room.source === 'default';
    const activity = byDefault ? defaultActivity : snapshot.room.activity;
    const room = {
      ...snapshot.room,
      activity,
      label: ACTIVITY_LABELS[activity],
      hint: ACTIVITY_HINTS[activity],
      since: byDefault ? null : snapshot.room.since,
      elapsedMinutes: byDefault ? null : snapshot.room.elapsedMinutes,
      defaultActivity,
    };
    if (lightweight) return { room: { activity: room.activity, label: room.label, note: room.note }, trip,
      ...(snapshot.damaged ? {} : { revision: snapshot.revision }) };
    const pendingLine = this.pendingLine(room, trip);
    return {
      ok: true,
      revision: snapshot.revision,
      room,
      art: snapshot.art,
      damaged: snapshot.damaged,
      warning: warnings.join(' '),
      place: home
        ? { id: home.id, name: home.name, desc: home.desc ?? '', hasCover: Boolean(home.cover), style: home.effectiveStyle ?? '' }
        : null,
      trip,
      resume,
      keepsakes,
      keepsakeSlots,
      wish: snapshot.wish ?? '',
      pendingLine,
      phase,
      placements: snapshot.placements ?? {},
      activities: ACTIVITIES.map((id) => ({ id, label: ACTIVITY_LABELS[id], hint: ACTIVITY_HINTS[id] })),
    };
  }

  async completeWish(placeName) {
    const current = await this.#home.snapshot();
    if (current.damaged || !current.wish || current.wish !== placeName) return false;
    await this.#home.setWish('', current.revision);
    return true;
  }

  async hasWish(placeName) {
    const current = await this.#home.snapshot();
    return !current.damaged && Boolean(current.wish) && current.wish === placeName;
  }

  async currentWish() {
    const current = await this.#home.snapshot();
    return current.damaged ? '' : (current.wish ?? '');
  }

  /**
   * 「待记一条」：房间这一刻的可复制文本，**不是经历**。
   * 有备注才加最后一段；在外面就写地点和进度。日期时间按 World 自己的时区算。
   */
  pendingLine(room, trip) {
    const now = this.#ctx.now();
    const day = dayIn(this.#ctx.getTimezone(), now);
    const [, month, date] = day.split('-');
    const where = trip.mode === 'home'
      ? `在家${room.label}`
      : `在${trip.placeName}${trip.total ? `（逛了 ${trip.visited}/${trip.total}）` : ''}`;
    return `${Number(month)} 月 ${Number(date)} 日 ${hmIn(this.#ctx.getTimezone(), now)} · ${where}${room.note ? ` · ${room.note}` : ''}`;
  }

  /** 模型只读面：房间状态 + 待记一条；不返回图片字节，也不写盘。 */
  async homeStateTool() {
    const state = await this.homeState();
    const lines = [`在家：${state.room.label}（${state.room.source === 'default' ? '随时段变' : '已固定'}）`];
    if (state.room.note) lines.push(`备注：${state.room.note}`);
    if (state.room.plan) lines.push(`今天想做什么：${state.room.plan}`);
    if (state.place?.name) lines.push(`住所：${state.place.name}`);
    if (state.trip.mode === 'out') lines.push(`现在在外面：${state.trip.placeName}（逛了 ${state.trip.visited}/${state.trip.total}）`);
    else if (state.trip.mode === 'draft') lines.push(`还留着一趟：${state.trip.placeName}（逛了 ${state.trip.visited}/${state.trip.total}）`);
    else lines.push('现在在家，没有进行中的行程。');
    lines.push(`待记一条：${state.pendingLine}`);
    lines.push('（房间状态是画面，不是经历；要不要记由用户和主会话决定。）');
    return { text: lines.join('\n'), pendingLine: state.pendingLine, revision: state.revision, room: state.room, trip: state.trip };
  }

  async homeErrorContext() {
    try {
      const state = await this.homeState({ lightweight: true });
      const { room, trip, revision } = state;
      const current = { room, trip, ...(Number.isSafeInteger(revision) ? { revision } : {}) };
      return `\n当前房间：${JSON.stringify(current)}\n合法活动 id：${ACTIVITIES.join(' / ')}。\n下一步：fun_home_room(${JSON.stringify({ activity: room.activity })})；切换活动时将 activity 替换为上述合法 id，备注 note 可省略。`;
    } catch {
      return '';
    }
  }

  /** 模型写面：只切姿态/写备注，改的是 `fun/home/room.json`，不写生活记录。 */
  async homeActivityTool(args) {
    const fail = async (reason) => ({ failed: true, text: `[fun_home_room 失败] ${reason}${await this.homeErrorContext()}` });
    const expectedRevision = args?.expectedRevision;
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      return fail('expectedRevision 必须是 fun_home_room 返回的非负整数；公开调用由工具自动读取版本。');
    }
    try {
      await this.#home.setActivity(args?.activity, { note: args?.note, revision: expectedRevision });
      const state = await this.homeState();
      return {
        text: `换成「${state.room.label}」了。\n待记一条：${state.pendingLine}\n（切姿势不写生活记录，也不推进行程。）`,
        pendingLine: state.pendingLine, revision: state.revision,
      };
    } catch (error) {
      if (error?.code === 'STALE_ROOM') {
        return fail('房间刚被改过（revision 已不是最新的）；没有自动重试，可用 fun_home_room 按当前状态重新提交。');
      }
      if (error?.code === 'INVALID_ACTIVITY') {
        return fail(`不认识这个活动；只有十个固定 id：${ACTIVITIES.join(' / ')}。例如 fun_home_room({ activity: "reading" })。`);
      }
      return fail(msg(error));
    }
  }

  async invokeHome(method, payload) {
    if (method === 'state') return await this.homeState();
    if (method === 'snapshotList') {
      const list = await this.#home.listSnapshots();
      return { ok: true, items: list.items.map(({ data, ...rest }) => rest) };
    }
    if (method === 'exportRoom') {
      const data = await this.#home.exportRoom();
      return { ok: true, ...data };
    }
    if (method === 'art') {
      const allowed = ['background', 'foreground', 'painting', 'character'];
      const slot = allowed.includes(payload?.slot) ? payload.slot : 'character';
      const image = await this.#home.readArt(slot, payload?.activity ?? 'idle');
      return { ok: true, image };
    }
    return this.#ctx.serial(async () => {
      switch (method) {
        case 'setActivity':
          await this.#home.setActivity(payload.activity, { note: payload.note, since: payload.since, revision: payload.revision });
          break;
        case 'setNote': await this.#home.setNote(payload.note, payload.revision); break;
        case 'setPlan': await this.#home.setPlan(payload.plan, payload.revision); break;
        case 'resume': {
          const result = await this.#ctx.resumeTool(payload?.id);
          if (result.failed) return { ok: false, error: result.text };
          break;
        }
        case 'setBackground': await this.#home.setBackground(payload.dataUrl, payload.revision); break;
        case 'clearBackground': await this.#home.clearBackground(payload.revision); break;
        case 'setForeground': await this.#home.setForeground(payload.dataUrl, payload.revision); break;
        case 'clearForeground': await this.#home.clearForeground(payload.revision); break;
        case 'setCharacter': await this.#home.setCharacter(payload.activity, payload.dataUrl, payload.revision); break;
        case 'clearCharacter': await this.#home.clearCharacter(payload.activity, payload.revision); break;
        case 'saveHotspots': await this.#home.saveHotspots(payload.hotspots, payload.revision); break;
        case 'savePlacements': await this.#home.savePlacements(payload.placements, payload.revision); break;
        case 'setKeepsakeSlots': {
          const slots = payload.slots ?? {};
          const owned = new Set(this.#ctx.savedTrips().flatMap((trip) => (trip.souvenirs ?? []).map((name) => `${name}\u0000${trip.placeName}`)));
          for (const item of Object.values(slots)) {
            if (!owned.has(`${item?.name}\u0000${item?.placeName}`)) return { ok: false, error: '只能摆放已经获得的纪念品。' };
          }
          await this.#home.setKeepsakeSlots(slots, payload.revision);
          break;
        }
        case 'setWish': await this.#home.setWish(payload.wish, payload.revision); break;
        case 'setPainting': await this.#home.attachPainting(payload.path, payload.revision); break;
        case 'clearPainting': await this.#home.clearPainting(payload.revision); break;
        case 'snapshotSave': {
          const state = await this.homeState();
          await this.#home.saveSnapshot({
            phase: state.phase,
            room: { activity: state.room.activity, label: state.room.label, note: state.room.note, plan: state.room.plan },
            art: {
              background: state.art.background,
              characters: state.art.characters,
              hotspots: state.art.hotspots,
              foreground: state.art.foreground,
              painting: state.art.painting,
            },
            placements: state.placements,
            keepsakes: state.keepsakes,
          });
          break;
        }
        case 'snapshotRemove': await this.#home.removeSnapshot(payload.id); break;
        case 'importRoom': await this.#home.importRoom(payload.data ?? payload, { replace: payload.replace === true }); break;
        case 'resetRoom': await this.#home.resetRoom(payload.revision); break;
        default: return { ok: false, error: `home 没有 ${method} 这个方法` };
      }
      return await this.homeState();
    });
  }
}
