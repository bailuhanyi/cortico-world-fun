/** 领域服务共用的错误文本与整数边界；不读取状态或配置。 */
export const msg = (err) => (err instanceof Error ? err.message : String(err));

export function clampInt(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}
