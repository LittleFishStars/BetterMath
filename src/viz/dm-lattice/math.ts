/**
 * 格与布尔代数（纯数学，不碰 DOM）
 *
 * 格 $(L,\wedge,\vee)$：任意两个元素都有**上确界**（并，记 $\vee$）与
 * **下确界**（交，记 $\wedge$）。偏序里，$a\vee b$ 是最小的公共上界，
 * $a\wedge b$ 是最大的公共下界。
 *
 * 分配格：还满足分配律
 *   $a\wedge(b\vee c)=(a\wedge b)\vee(a\wedge c)$。
 *
 * 布尔代数：是**有补的分配格**——每个元素 $a$ 有补 $a'$，满足
 *   $a\vee a'=1,\quad a\wedge a'=0$。
 *
 * 两个演示用格：
 *   · $D_6$：6 的因子格 $\{1,2,3,6\}$，按整除排序。join = lcm，meet = gcd，是分配格；
 *   · $M_3$：钻石格 $\{0,a,b,c,1\}$，是经典的**非分配格**。
 */

/** 6 的因子格：按整除排序，1 < 2 < 6，1 < 3 < 6 */
export const D6 = ['1', '2', '3', '6'] as const;

/** $M_3$ 钻石格的五个元素 */
export const M3 = ['0', 'a', 'b', 'c', '1'] as const;

/** 布尔代数 $B_2$：两位二进制串，共 4 个元素 */
export const B2 = ['00', '01', '10', '11'] as const;

/* ── D₆：整除格 ── */

/** 两个因子的最小公倍数（join） */
export function lcmOf(a: number, b: number): number {
  const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
  return (a * b) / gcd(a, b);
}

/** 两个因子的最大公因数（meet） */
export function gcdOf(a: number, b: number): number {
  return (b === 0 ? a : gcdOf(b, a % b));
}

/** $D_6$ 的 join（上确界） */
export function d6Join(a: string, b: string): string {
  return String(lcmOf(Number(a), Number(b)));
}

/** $D_6$ 的 meet（下确界） */
export function d6Meet(a: string, b: string): string {
  return String(gcdOf(Number(a), Number(b)));
}

/** 检查 $D_6$ 的分配律是否全部成立 */
export function d6Distributive(): boolean {
  for (const a of D6) {
    for (const b of D6) {
      for (const c of D6) {
        const lhs = d6Meet(a, d6Join(b, c));
        const rhs = d6Join(d6Meet(a, b), d6Meet(a, c));
        if (lhs !== rhs) return false;
      }
    }
  }
  return true;
}

/* ── M₃：钻石格 ── */

/** $M_3$ 的偏序关系（覆盖关系，用于画 Hasse 图） */
export const M3_COVERS: ReadonlyArray<[string, string]> = [
  ['0', 'a'],
  ['0', 'b'],
  ['0', 'c'],
  ['a', '1'],
  ['b', '1'],
  ['c', '1'],
];

/** $M_3$ 的 join（上确界） */
export function m3Join(a: string, b: string): string {
  if (a === '0') return b;
  if (b === '0') return a;
  if (a === '1' || b === '1') return '1';
  if (a === b) return a;
  return '1'; // a,b,c 两两不可比，公共上界最小就是 1
}

/** $M_3$ 的 meet（下确界） */
export function m3Meet(a: string, b: string): string {
  if (a === '1') return b;
  if (b === '1') return a;
  if (a === '0' || b === '0') return '0';
  if (a === b) return a;
  return '0'; // a,b,c 两两不可比，公共下界最大就是 0
}

/** 检查 $M_3$ 是否满足分配律（返回反例，全满足则 null） */
export function m3DistributiveViolation(): [string, string, string] | null {
  for (const a of M3) {
    for (const b of M3) {
      for (const c of M3) {
        const lhs = m3Meet(a, m3Join(b, c));
        const rhs = m3Join(m3Meet(a, b), m3Meet(a, c));
        if (lhs !== rhs) return [a, b, c];
      }
    }
  }
  return null;
}

/* ── B₂：布尔代数 ── */

/** 两位二进制串按位或（join） */
export function b2Join(a: string, b: string): string {
  return (parseInt(a, 2) | parseInt(b, 2)).toString(2).padStart(2, '0');
}

/** 两位二进制串按位与（meet） */
export function b2Meet(a: string, b: string): string {
  return (parseInt(a, 2) & parseInt(b, 2)).toString(2).padStart(2, '0');
}

/** 两位二进制串按位取反（补） */
export function b2Complement(a: string): string {
  return (3 - parseInt(a, 2)).toString(2).padStart(2, '0');
}

/** 检查 $B_2$ 是否满足补律与分配律 */
export function b2IsBoolean(): boolean {
  for (const a of B2) {
    if (b2Join(a, b2Complement(a)) !== '11') return false;
    if (b2Meet(a, b2Complement(a)) !== '00') return false;
  }
  for (const a of B2) {
    for (const b of B2) {
      for (const c of B2) {
        if (b2Meet(a, b2Join(b, c)) !== b2Join(b2Meet(a, b), b2Meet(a, c))) return false;
      }
    }
  }
  return true;
}

/* ── 统一的格接口，便于绘制时切换 ── */

export type LatticeKind = 'd6' | 'm3';

export interface LatticeOps {
  join: (a: string, b: string) => string;
  meet: (a: string, b: string) => string;
  elements: readonly string[];
  /** 偏序覆盖关系（Hasse 图的边） */
  covers: ReadonlyArray<[string, string]>;
  /** 该格是否满足分配律 */
  distributive: boolean;
}

export function getLattice(kind: LatticeKind): LatticeOps {
  if (kind === 'd6') {
    return {
      join: d6Join,
      meet: d6Meet,
      elements: D6,
      covers: [
        ['1', '2'],
        ['1', '3'],
        ['2', '6'],
        ['3', '6'],
      ],
      distributive: d6Distributive(),
    };
  }
  return {
    join: m3Join,
    meet: m3Meet,
    elements: M3,
    covers: M3_COVERS,
    distributive: m3DistributiveViolation() === null,
  };
}

/** 画 Hasse 图用的层级：返回每个元素所在的层（层号越大越靠上） */
export function latticeLevels(ops: LatticeOps): Map<string, number> {
  const levels = new Map<string, number>();
  const start = new Set(ops.elements);
  for (const el of ops.elements) {
    const below = ops.covers.filter(([_, up]) => up === el).map(([down]) => down);
    if (below.length === 0) levels.set(el, 0);
  }
  // 简单起见：按「有多少元素在它下面」分层
  for (const el of ops.elements) {
    let count = 0;
    for (const other of ops.elements) {
      if (other === el) continue;
      // 若 other 能通过覆盖链到达 el，算一个下层
      if (isBelow(ops, other, el)) count += 1;
    }
    levels.set(el, count);
  }
  void start;
  return levels;
}

/** other 是否在 el 的下方（偏序 other ≤ el） */
export function isBelow(ops: LatticeOps, other: string, el: string): boolean {
  if (other === el) return true;
  // 用 meet 判定：other ≤ el 当且仅当 other ∧ el = other
  return ops.meet(other, el) === other;
}
