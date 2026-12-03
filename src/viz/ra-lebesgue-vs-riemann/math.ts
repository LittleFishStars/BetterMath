/**
 * 黎曼积分与勒贝格积分 · 纯数学（不碰 DOM）
 *
 * 对象是 [0,1] 上的 Dirichlet 函数 D = 1_ℚ：
 *
 *   黎曼：任何一个小区间里都既有有理点（D = 1）又有无理点（D = 0），
 *   所以每段的上确界恒为 1、下确界恒为 0。上和 ≡ 1、下和 ≡ 0，
 *   夹层永远是 1，分得再细也不会变小 —— 黎曼不可积。
 *
 *   勒贝格：按值分堆。E₁ = ℚ∩[0,1] 至多可数，测度为 0；
 *   E₀ 的测度是 1。于是 ∫D = 1·m(E₁) + 0·m(E₀) = 1·0 + 0·1 = 0。
 */

/** 最大公约数 */
function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y > 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

/**
 * (0,1) 里分母不超过 Q 的既约分数，按大小排序。
 * 只用来在图上画点：它们稠密，但数得过来。
 */
export function rationals(Q: number): number[] {
  const values: number[] = [];
  for (let q = 2; q <= Q; q += 1) {
    for (let p = 1; p < q; p += 1) {
      if (gcd(p, q) === 1) values.push(p / q);
    }
  }
  return values.sort((a, b) => a - b);
}

/** 每个小区间上的上确界：有理点稠密，恒为 1 */
export const upperSum = (_segments: number): number => 1;

/** 每个小区间上的下确界：无理点稠密，恒为 0 */
export const lowerSum = (_segments: number): number => 0;

/** 上和 − 下和：不管切多少段都是 1 */
export const riemannGap = (segments: number): number => upperSum(segments) - lowerSum(segments);

/** 勒贝格积分：1·m(E₁) + 0·m(E₀) */
export const lebesgueValue = (): number => 0;

/** m(ℚ∩[0,1])：至多可数集，测度为 0 */
export const measureOfRationals = (): number => 0;

/**
 * 盖住前 k 个有理数所需的区间总长：第 j 个盖 ε/2^j。
 * 全部加起来是 ε(1 − 2^(−k))，永远小于 ε。
 */
export function coverTotal(eps: number, k: number): number {
  return eps * (1 - Math.pow(2, -k));
}

/** 第 j 段覆盖区间的长度（j 从 1 起） */
export const coverLength = (eps: number, j: number): number => eps / Math.pow(2, j);