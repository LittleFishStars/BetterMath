/**
 * 上极限与下极限 · 纯数学
 *
 * 页面用的是一族确定的振荡数列：
 *
 *   x_n = c + r·(−1)^n + 1/n,   n = 1, 2, 3, …
 *
 * 偶数项落在 c + r + 1/n 上，奇数项落在 c − r + 1/n 上 ——
 * 同一奇偶性的项严格单调递减，所以「尾部上确界」一定在
 * 该奇偶性的第一项取到，可以**精确**写出，不必采样近似。
 *
 * 于是 limsup = c + |r|，liminf = c − |r|：
 * 两者相等当且仅当 r = 0（此时 x_n = c + 1/n，确实收敛到 c）。
 */

export interface OscParams {
  /** 中心位置 c */
  center: number;
  /** 振幅 r（页面滑杆给非负值，函数本身对负值也成立） */
  amp: number;
}

/** 第 n 项，n ≥ 1 */
export function term(n: number, p: OscParams): number {
  const sign = n % 2 === 0 ? 1 : -1;
  return p.center + sign * p.amp + 1 / n;
}

/** 前 count 项，下标从 1 开始，返回数组第 i 项对应 n = i + 1 */
export function terms(count: number, p: OscParams): number[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => term(i + 1, p));
}

/** 奇偶性为 parity 的项里，第一个 ≥ n 的下标 */
function firstOfParity(n: number, parity: 0 | 1): number {
  return n % 2 === parity ? n : n + 1;
}

/**
 * 尾部上确界 sup_{n≥N} x_n。
 *
 * 同奇偶性的项严格单调，所以每种奇偶性只需看第一项，取两者较大者。
 * N < 1 时无定义，返回 NaN。
 */
export function tailSup(n: number, p: OscParams): number {
  if (n < 1) return Number.NaN;
  return Math.max(term(firstOfParity(n, 0), p), term(firstOfParity(n, 1), p));
}

/**
 * 尾部下确界 inf_{n≥N} x_n。
 *
 * 注意与上确界不同：两个子列都严格**递减**，所以尾部的下确界不是首项，
 * 而是它们的极限 —— 奇数项一路降向 c − r，偶数项降向 c + r，
 * 于是 inf = c − |r|，与 N 无关（这个值不被任何一项取到）。
 * N < 1 时无定义，返回 NaN。
 */
export function tailInf(n: number, p: OscParams): number {
  if (n < 1) return Number.NaN;
  return p.center - Math.abs(p.amp);
}

/** 上极限 c + |r| */
export function limsup(p: OscParams): number {
  return p.center + Math.abs(p.amp);
}

/** 下极限 c − |r| */
export function liminf(p: OscParams): number {
  return p.center - Math.abs(p.amp);
}

/** 两者的间距：为 0 时数列收敛 */
export function envelopeGap(p: OscParams): number {
  return 2 * Math.abs(p.amp);
}