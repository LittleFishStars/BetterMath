/**
 * 依测度收敛 · 纯数学（不碰 DOM）
 *
 * 两个模型：
 *   ① f_n(x) = x^n：坏点集 {x : x^n ≥ ε} 是区间 [ε^(1/n), 1]，
 *      测度 1 − ε^(1/n) → 0。
 *   ② 打字机序列：第 k 组把 [0,1] 等分成 k 段，逐段亮起；
 *      每个函数的「坏点集」长度只有 1/k → 0，
 *      可在每一点上取值都在 0、1 之间来回跳。
 */

/** f_n(x) = x^n，n ≥ 1，x ∈ [0, 1]。区间 [0,1] 上单调递增 */
export const powSeq = (n: number, x: number): number => Math.pow(x, Math.max(n, 1e-9));

/**
 * 坏点集 {x : x^n ≥ ε} ∩ [0,1] 的左端点。
 *
 * x^n 在 [0,1] 上单调增，所以坏点集就是一个右端闭区间 [ε^(1/n), 1]。
 * ε ≤ 0 时坏点集是整段（测度 1）；ε ≥ 1 时只剩 x = 1（测度 0）。
 */
export function badLeft(n: number, eps: number): number {
  if (eps <= 0) return 0;
  if (eps >= 1) return 1;
  return Math.pow(eps, 1 / Math.max(n, 1e-9));
}

/** 坏点集的勒贝格测度：1 − ε^(1/n)。n 越大越接近 0 */
export const badMeasure = (n: number, eps: number): number => 1 - badLeft(n, eps);

/** 打字机序列第 k 组第 j 段（1 ≤ j ≤ k）的区间 */
export const blockInterval = (k: number, j: number): readonly [number, number] => [
  (j - 1) / k,
  j / k,
];

/**
 * 序列第 n 项（n 从 1 起）落在第 k 组的第 j 段。
 *
 * 第 k 组占用 k 个位置，前面 k−1 组一共占 k(k−1)/2 个，
 * 所以由 n 反解 k：k = ⌈(√(8n+1) − 1)/2⌉。
 */
export function blockOfIndex(n: number): { k: number; j: number } {
  const index = Math.max(1, Math.round(n));
  const k = Math.ceil((Math.sqrt(8 * index + 1) - 1) / 2);
  return { k, j: index - (k * (k - 1)) / 2 };
}

/** 前 k 组一共多少个函数 */
export const totalFunctions = (k: number): number => (k * (k + 1)) / 2;

/** 前 limit 个函数里，在 x0 处取值为 1 的次数（区间左闭右开） */
export function hitsUpTo(x0: number, limit: number): number {
  let hits = 0;
  for (let n = 1; n <= limit; n += 1) {
    const { k, j } = blockOfIndex(n);
    const [a, b] = blockInterval(k, j);
    if (x0 >= a && x0 < b) hits += 1;
  }
  return hits;
}