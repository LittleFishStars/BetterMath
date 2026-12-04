/**
 * 外测度（纯数学，不碰 DOM）
 *
 * 定义：m*(A) = inf { Σ|I_k| : A ⊂ ⋃I_k，每个 I_k 是开区间 }。
 *
 * 这一页只需要两套具体数字：
 *   · 可数集：[0,1]∩ℚ 的第 k 个点配一个长 ε/2^k 的区间，总长 ε(1−2^(−n)) < ε；
 *   · 区间：三个互相重叠的开区间覆盖 [0,1]，总长 1.40 —— 消掉重叠才降到 1。
 */

export interface Span {
  a: number;
  b: number;
}

/** 最简分数判重 */
function reduced(p: number, q: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const g = gcd(p, q) || 1;
  return `${p / g}/${q / g}`;
}

/**
 * [0,1] 里的前 count 个有理数（按 p+q 分层，重复的分数跳过）。
 *
 * 这个顺序就是「把有理数排成一列」的顺序；第 k 个点分到的区间长度由 k 决定，
 * 所以顺序不能随便换。
 */
export function rationals(count: number): number[] {
  const out: number[] = [];
  const seen = new Set<string>();
  for (let layer = 1; out.length < count && layer < 400; layer += 1) {
    for (let p = 0; p <= layer; p += 1) {
      const q = layer - p;
      if (q < 1 || p > q) continue;
      const key = reduced(p, q);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(p / q);
      if (out.length >= count) break;
    }
  }
  return out;
}

/** 第 k 个区间（k 从 1 数）的长度 ε/2^k */
export function lengthOf(k: number, epsilon: number): number {
  return epsilon / 2 ** k;
}

/** 用 ε/2^k 的区间覆盖前 count 个有理点 */
export function rationalCover(epsilon: number, count: number): Span[] {
  return rationals(count).map((value, i) => {
    const half = lengthOf(i + 1, epsilon) / 2;
    return { a: value - half, b: value + half };
  });
}

/** 这些区间的长度和 */
export function totalLength(spans: readonly Span[]): number {
  return spans.reduce((sum, span) => sum + (span.b - span.a), 0);
}

/** 几何级数：Σ_{k=1..n} ε/2^k = ε(1 − 2^{−n}) */
export function geometricSum(epsilon: number, count: number): number {
  return epsilon * (1 - 2 ** -count);
}

/** 三个互相重叠的开区间，合起来盖住 [0,1]，长度和 1.40 */
export const LOOSE_COVER: readonly Span[] = [
  { a: 0, b: 0.55 },
  { a: 0.35, b: 0.8 },
  { a: 0.6, b: 1 },
];

/** 消掉重叠之后的同一个覆盖：把 [0,1] 均分为三段，长度和正好 1 */
export const TIGHT_COVER: readonly Span[] = [
  { a: 0, b: 0.5 },
  { a: 0.5, b: 0.9 },
  { a: 0.9, b: 1 },
];

/** 把第 i 个区间从 from 连续挪到 to（p ∈ [0,1]） */
export function blendSpan(from: Span, to: Span, p: number): Span {
  return { a: from.a + (to.a - from.a) * p, b: from.b + (to.b - from.b) * p };
}
