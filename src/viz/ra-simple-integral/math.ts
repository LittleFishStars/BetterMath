/**
 * 非负可测函数的积分 · 纯数学（不碰 DOM）
 *
 * 例子：f(x) = √x 在 [0,1] 上，∫f = 2/3。
 *
 *   ① 简单函数逼近：把值域按 1/2^n 分层，
 *      φ_n(x) = k/2^n，当 f(x) ∈ [k/2^n, (k+1)/2^n)。
 *      f = √x 时第 k 层的水平集是 [(k/2^n)², ((k+1)/2^n)²) ——
 *      于是 φ_n 是一条阶梯，且 φ_n ↑ f。
 *   ② 层饼公式：∫ f dm = ∫₀^∞ m{f ≥ t} dt。
 *      f = √x 时 m{f ≥ t} = 1 − t²，所以
 *      ∫₀ᵗ m{f ≥ s} ds = t − t³/3，取 t = 1 得 2/3。
 */

/** f(x) = √x 在 [0,1] 上的积分 */
export const TARGET_INTEGRAL = 2 / 3;

/** 被逼近的函数 */
export const targetFn = (x: number): number => Math.sqrt(Math.max(x, 0));

/** 分层数：2^n 层，每层高 1/2^n */
export const levelCount = (n: number): number => 2 ** Math.max(0, Math.round(n));

/**
 * φ_n 的阶梯折线（世界坐标）。
 * 第 k 层跨越的 x 区间是 [(k/M)², ((k+1)/M)²)，高 k/M。
 */
export function stepPoints(n: number): Array<readonly [number, number]> {
  const M = levelCount(n);
  const points: Array<readonly [number, number]> = [[0, 0]];
  for (let k = 0; k < M; k += 1) {
    const right = k === M - 1 ? 1 : ((k + 1) / M) ** 2;
    points.push([(k / M) ** 2, k / M]);
    points.push([right, k / M]);
  }
  return points;
}

/**
 * ∫φ_n。第 k 层的面积是 (k/M)·(((k+1)² − k²)/M²)，
 * 求和后是 (1/M³)·Σ k(2k+1)，与 stepPoints 画出来的是同一个东西。
 */
export function integralStep(n: number): number {
  const M = levelCount(n);
  let sum = 0;
  for (let k = 0; k < M; k += 1) sum += k * (2 * k + 1);
  return sum / M ** 3;
}

/** 还差多少：∫f − ∫φ_n */
export const stepDeficit = (n: number): number => TARGET_INTEGRAL - integralStep(n);

/** 层饼：m{f ≥ t} = 1 − t² */
export const layerMeasure = (t: number): number => 1 - t * t;

/** ∫₀ᵗ m{f ≥ s} ds = t − t³/3 */
export const layerAccum = (t: number): number => t - t ** 3 / 3;