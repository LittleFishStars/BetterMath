/**
 * 正规子群与商群 —— 纯数学
 *
 * 在 S3 里比较两个 3 阶、2 阶子群：
 *   · N = A3 = {e, r, r²}（交错群，3 阶）—— 正规：对所有 g，gNg⁻¹ = N
 *   · K = ⟨s⟩ = {e, s}（2 阶）—— 非正规：存在 g 使 gKg⁻¹ ≠ K
 * 正规性的几何含义是「共轭不变」；正规子群的陪集才能再组成商群 S3/N（2 阶循环）。
 *
 * 置换仍用 0-based 数组，复合「先右后左」。
 */

export type Perm = readonly number[];

export const ELEMENTS: readonly Perm[] = [
  [0, 1, 2], // e
  [1, 2, 0], // r   = (123)
  [2, 0, 1], // r²  = (132)
  [1, 0, 2], // s   = (12)
  [0, 2, 1], // sr  = (23)
  [2, 1, 0], // sr² = (13)
];

export const NAMES: readonly string[] = ['e', 'r', 'r²', 's', 'sr', 'sr²'];

export function compose(a: Perm, b: Perm): Perm {
  return a.map((_, i) => a[b[i]]);
}

export function equals(a: Perm, b: Perm): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export function inverse(a: Perm): Perm {
  const out: number[] = new Array(a.length);
  a.forEach((v, i) => {
    out[v] = i;
  });
  return out;
}

export function indexOf(p: Perm): number {
  return ELEMENTS.findIndex((e) => equals(e, p));
}

/** 共轭：g x g⁻¹ */
export function conjugate(g: Perm, x: Perm): Perm {
  return compose(compose(g, x), inverse(g));
}

/** 正规子群 N = A3 = {e, r, r²}（下标 0,1,2） */
export const NORMAL_SUBGROUP: readonly number[] = [0, 1, 2];

/** 非正规子群 K = ⟨s⟩ = {e, s}（下标 0,3） */
export const NON_NORMAL_SUBGROUP: readonly number[] = [0, 3];

/** 判断一个子群（用下标数组表示）是否正规 */
export function isNormal(subgroup: readonly number[]): boolean {
  for (const g of ELEMENTS) {
    for (const xi of subgroup) {
      const conj = conjugate(g, ELEMENTS[xi]);
      if (!subgroup.some((si) => equals(ELEMENTS[si], conj))) return false;
    }
  }
  return true;
}

/**
 * 找一个非正规的见证：返回 { gIndex, xIndex, conjIndex }，
 * 其中 conj = g·x·g⁻¹ 不在子群里。若正规则返回 null。
 */
export function nonNormalWitness(subgroup: readonly number[]): {
  gIndex: number;
  xIndex: number;
  conjIndex: number;
} | null {
  for (let gi = 0; gi < ELEMENTS.length; gi += 1) {
    for (const xi of subgroup) {
      const conj = conjugate(ELEMENTS[gi], ELEMENTS[xi]);
      if (!subgroup.some((si) => equals(ELEMENTS[si], conj))) {
        return { gIndex: gi, xIndex: xi, conjIndex: indexOf(conj) };
      }
    }
  }
  return null;
}

/** 商群 S3/N 的两个陪集：N 与 sN */
export const QUOTIENT: readonly (readonly number[])[] = [
  NORMAL_SUBGROUP, // N  = {e, r, r²}
  NORMAL_SUBGROUP.map((xi) => indexOf(compose(ELEMENTS[3], ELEMENTS[xi]))), // sN = {s, sr, sr²}
];

/** 自检：N 正规、K 非正规，且商群 S3/N 是 2 阶群 */
export function verify(): boolean {
  if (!isNormal(NORMAL_SUBGROUP)) return false;
  if (isNormal(NON_NORMAL_SUBGROUP)) return false;
  // 商群两个陪集不交、并集为 S3
  const flat = QUOTIENT.flat();
  if (new Set(flat).size !== 6) return false;
  return true;
}
