/**
 * 紧性、连通性与局部紧 · 纯数学
 *
 * ① 开覆盖：U_n = (1/n, 1) 这一族能盖住 (0,1)，但任何有限个都漏掉 (0, 1/N]。
 *    补上 [0, 1/2) 之后，同一个族只要两个成员就盖住 [0,1] —— 这就是「抽出有限子覆盖」。
 * ② 序列：1/n 在 (0,1) 里，极限 0 不在 (0,1) 里；在 [0,1] 里极限留了下来。
 * ③ 连续映射：定义域紧，像才紧。(0,1] 上 1/x 的像是 [1, ∞)，无界；
 *    跳变映射把区间撕成两块 —— 连通性在跳变处断掉。
 *
 * 不碰 DOM。
 */

/** 覆盖用的开区间族：U_n = (1/n, 1)，n = from..to */
export interface CoverMember {
  readonly n: number;
  readonly a: number;
  readonly b: number;
}

export const nestedCover = (from: number, to: number): CoverMember[] => {
  const out: CoverMember[] = [];
  for (let n = from; n <= to; n += 1) out.push({ n, a: 1 / n, b: 1 });
  return out;
};

/** 这一族的并：(1/N, 1) —— 左端永远差出 (0, 1/N] */
export const unionLeftEnd = (to: number): number => 1 / to;

/** 空隙宽度 */
export const gapWidth = (to: number): number => 1 / to;

/**
 * [0,1] 的有限子覆盖：U_0 = [0, 1/2) 加上 U_3 = (1/3, 1]。
 *
 * 因为 1/3 < 1/2，两块重叠在 (1/3, 1/2)，所以并起来就是整个 [0,1]。
 * 一般地，只要 n 满足 1/n < 1/2（即 n ≥ 3），U_0 ∪ U_n 就够了。
 */
export interface FiniteSubcover {
  readonly left: { readonly a: number; readonly b: number };
  readonly right: { readonly a: number; readonly b: number };
  readonly overlap: readonly [number, number];
}

export function finiteSubcover(n: number): FiniteSubcover {
  const left = { a: 0, b: 0.5 };
  const right = { a: 1 / n, b: 1 };
  return {
    left,
    right,
    overlap: [Math.max(left.a, right.a), Math.min(left.b, right.b)],
  };
}

/** 两块是否真的盖住 [0,1]：左块的右端要越过右块的左端 */
export const coversUnit = (n: number): boolean => 1 / n < 0.5;

/** 序列 1/n（n = 1..count），用来演示极限跑出集合 */
export const harmonicSequence = (count: number): number[] =>
  Array.from({ length: count }, (_, i) => 1 / (i + 1));

/** 连续映射的例子：有界的振荡，像是一段闭区间 */
export const waveMap = (x: number): number => 1.2 + 0.8 * Math.sin(9 * x);

/** waveMap 在 [0,1] 上的像 */
export const waveImage = (): { lo: number; hi: number } => {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 2000; i += 1) {
    const y = waveMap(i / 2000);
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  return { lo, hi };
};

/** 1/x：把 (0,1] 映到 [1, ∞)，无界 */
export const reciprocal = (x: number): number => 1 / x;

/** 跳变映射：0 与 1 两个值，像分裂成两块 */
export const jumpMap = (x: number): number => (x < 0.5 ? 0.4 : 1.7);