/**
 * 拓扑空间与拓扑基 · 纯数学
 *
 * 只做三件事：
 *   ① 在有限集 X = {a, b, c} 上，用一个「子集族」当拓扑，逐条核对三条公理；
 *   ② 数一数某个点的邻域族 —— 拓扑的粗细就是「谁和谁能被分开」；
 *   ③ 标准基（所有开区间）生成拓扑：任一开区间 U 都是基元素的并，
 *      每一代把边上的余量减半，余量趋于 0 而并起来恰好是 U。
 *
 * 不碰 DOM。
 */

export const POINT_NAMES = ['a', 'b', 'c'] as const;
export const POINT_COUNT = 3;
/** 全集 X 的位掩码 */
export const ALL_POINTS = (1 << POINT_COUNT) - 1;

/** 8 个子集，按「大小 → 位掩码」排：∅, {a}, {b}, {c}, {ab}, {ac}, {bc}, X */
export const SUBSETS: readonly number[] = [0, 1, 2, 4, 3, 5, 6, 7];

export const members = (mask: number): number[] =>
  Array.from({ length: POINT_COUNT }, (_, i) => i).filter((i) => (mask & (1 << i)) !== 0);

/** {a} / {a,b} / ∅ 这样的写法 */
export function setName(mask: number): string {
  const list = members(mask);
  if (list.length === 0) return '∅';
  if (mask === ALL_POINTS) return 'X';
  return `{${list.map((i) => POINT_NAMES[i]).join(',')}}`;
}

export interface FamilyCheck {
  readonly ok: boolean;
  readonly issues: string[];
}

/**
 * 核对三条公理：∅ 与 X 在族里、任意并封闭、有限交封闭。
 *
 * 有限集上「任意并」就是所有两两并（再归纳到任意有限个），
 * 所以枚举 64 对就查完了。
 */
export function checkTopology(family: readonly number[]): FamilyCheck {
  const set = new Set(family);
  const issues: string[] = [];
  if (!set.has(0)) issues.push('缺少 ∅');
  if (!set.has(ALL_POINTS)) issues.push('缺少 X');

  for (const a of family) {
    for (const b of family) {
      if (!set.has(a | b) && issues.length < 3) {
        issues.push(`${setName(a)} ∪ ${setName(b)} = ${setName(a | b)} 不在族里`);
      }
      if (!set.has(a & b) && issues.length < 3) {
        issues.push(`${setName(a)} ∩ ${setName(b)} = ${setName(a & b)} 不在族里`);
      }
    }
  }
  return { ok: issues.length === 0, issues };
}

/** 点 p 的邻域族：所有含 p 的开集 */
export const neighborhoods = (family: readonly number[], p: number): number[] =>
  family.filter((mask) => (mask & (1 << p)) !== 0);

/** 单点邻域存在（= 离散拓扑才算），说明 p 与其他点被完全分开 */
export const isIsolated = (family: readonly number[], p: number): boolean =>
  family.includes(1 << p);

/** 四个候选子集族：一个反例 + 三个真拓扑 */
export const FAMILIES = {
  /** 不是拓扑：{a} ∪ {b} = {a,b} 不在族里 */
  broken: [0, 1, 2, 7],
  /** 平庸拓扑：只有 ∅ 和 X */
  trivial: [0, 7],
  /** 离散拓扑：所有子集都是开集 */
  discrete: [0, 1, 2, 3, 4, 5, 6, 7],
  /** Sierpiński 型：含 b 的开集必含 a —— a、b 分不开，c 却是孤立的 */
  sierpinski: [0, 1, 3, 7],
} as const;

export interface BasisBlock {
  readonly a: number;
  readonly b: number;
  /** 第几代：0 最粗，越大越贴近 U 的边界 */
  readonly gen: number;
}

/**
 * 用基元素（开区间）铺满 U = (lo, hi)。
 *
 * 第 g 代：边距 m = |U| / 2^(g+2)，块宽 |U| / 2^(g+1)。
 * 于是每块都严格落在 U 里，而 g 增大时边距 m → 0 ——
 * 「有限个基元素」总还差一条缝，把整族（无穷多个）并起来才等于 U。
 */
export function basisGenerations(lo: number, hi: number, generations: number): BasisBlock[] {
  const length = hi - lo;
  if (!(length > 0)) return [];
  const blocks: BasisBlock[] = [];
  for (let g = 0; g < generations; g += 1) {
    const margin = length / 2 ** (g + 2);
    const width = length / 2 ** (g + 1);
    let start = lo + margin;
    // 0.02 的相对余量，避免浮点误差多铺一格
    while (start + width <= hi - margin + width * 1e-6) {
      blocks.push({ a: start, b: start + width, gen: g });
      start += width * 0.92; // 轻微重叠：开区间重叠才连成一片
    }
  }
  return blocks;
}

/** 第 g 代的边距：读数用 */
export const basisMargin = (lo: number, hi: number, gen: number): number =>
  (hi - lo) / 2 ** (gen + 2);

/** 不是基的反例：两条开区间的交里，找不到含某点的基元素 */
export const BAD_FAMILY: ReadonlyArray<readonly [number, number]> = [
  [-1, 1],
  [0, 2],
];

/** 两条开区间的交 */
export const intersection = (
  a: readonly [number, number],
  b: readonly [number, number],
): [number, number] => [Math.max(a[0], b[0]), Math.min(a[1], b[1])];