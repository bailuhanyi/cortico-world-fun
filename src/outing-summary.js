/** 仅按已经判定好时限的行程指路，不读取故事目录、触发配图或写状态。 */
export function outingSummary({ session, draft, route }) {
  const trip = session ?? draft;
  if (!trip) {
    if (!['planned', 'between'].includes(route?.status)) return null;
    const stop = route.stops?.[route.nextIndex];
    return { kind: 'route', id: route.id, placeId: stop?.placeId, placeName: stop?.placeName,
      hint: (stop ? `旧联程下一站是「${stop.placeName}」。` : '还有一条旧联程。')
        + '请在「自己去逛 → 此刻去逛」选择地点。改去别处会停止旧联程，保留已有记录。' };
  }
  const story = Boolean(trip.storyRun || trip.pendingChoice);
  const paused = !session;
  const duo = trip.storyRun?.participation === 'duo';
  const title = trip.storyRun?.title || '';
  const label = paused ? '未完' : '进行中';
  const hint = story
    ? `${duo ? '双人' : ''}故事${title ? `《${title}》` : ''}${label}，请去故事手账 → 当前故事${paused ? '恢复' : '继续'}。${duo && paused ? '提前结束须由你在故事面板确认。' : ''}`
    : `「${trip.placeName}」有一趟${paused ? '未完的' : '进行中的'}普通出游，请在「自己去逛 → 此刻去逛」${paused ? '恢复' : '继续'}或回家收好。`;
  return { id: trip.id, kind: story ? 'story' : 'outing', paused, duo, title, placeName: trip.placeName, hint };
}
