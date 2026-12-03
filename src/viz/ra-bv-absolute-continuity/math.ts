/**
 * 有界变差与绝对连续的数值素材（纯数学，不碰 DOM）
 *
 * F(x) = x + 0.18·sin(6πx)：非单调，但在 [0,1] 上有界变差；
 * 它的总变差 = ∫|F′|，是分割加密后变差的上确界。
 * F = P − N，其中 P、N 是由总变差 V 拆出来的两个增函数。
 */

export const zigzag = (x: number): number => x + 0.18 * Math.sin(6 * Math.PI * x);

/** 单调增样本：导数 1 + 0.48cos(6x) 恒正，用作「变差 = 总增量」的对照组 */
export const monotone = (x: number): number => x + 0.08 * Math.sin(6 * x);

/** n 等分、取分点上的变差 Σ|f(xᵢ) − f(xᵢ₋₁)| */
export function variation(fn: (x: number) => number, n: number, from = 0, to = 1): number {
  if (n < 1) return 0;
  let sum = 0;
  let prev = fn(from);
  for (let i = 1; i <= n; i += 1) {
    const x = from + ((to - from) * i) / n;
    const value = fn(x);
    sum += Math.abs(value - prev);
    prev = value;
  }
  return sum;
}

/** 累计变差 V(x) 的折线（采样 samples 段） */
export function variationCurve(
  fn: (x: number) => number,
  samples = 400,
): Array<readonly [number, number]> {
  const out: Array<readonly [number, number]> = [[0, 0]];
  let total = 0;
  let prev = fn(0);
  for (let i = 1; i <= samples; i += 1) {
    const x = i / samples;
    const value = fn(x);
    total += Math.abs(value - prev);
    prev = value;
    out.push([x, total]);
  }
  return out;
}

/** 总变差（细分割的上确界近似） */
export const totalVariation = (fn: (x: number) => number): number => variation(fn, 4000);

/**
 * Cantor 函数：连续、单调不减、几乎处处导数为 0，但 C(1) − C(0) = 1。
 * 它连续且有界变差，却不绝对连续 —— 所以牛顿-莱布尼茨公式失效。
 */
export function cantor(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let y = 0;
  let scale = 0.5;
  let value = x;
  for (let k = 0; k < 40 && value > 0; k += 1) {
    value *= 3;
    const digit = Math.floor(value);
    value -= digit;
    if (digit === 1) {
      y += scale;
      break;
    }
    if (digit === 2) y += scale;
    scale /= 2;
  }
  return y;
}
