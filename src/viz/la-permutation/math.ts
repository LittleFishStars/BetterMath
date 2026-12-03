/**
 * 排列、逆序数与三阶行列式（纯数学，不碰 DOM）
 *
 * 行列式的排列定义：
 *   det A = Σ_{σ} sgn(σ) · a_{1,σ(1)} a_{2,σ(2)} a_{3,σ(3)}
 * 其中 sgn(σ) = (−1)^{N(σ)}，N(σ) 是逆序数。
 */

export type Matrix = number[][];

export interface PermTerm {
  /** σ = [σ(1), σ(2), σ(3)]，每一项取 1..3 */
  perm: number[];
  /** 逆序数 N(σ) */
  inversions: number;
  /** sgn(σ) = (−1)^N */
  sign: 1 | -1;
  /** 划出的三个元素 a_{i,σ(i)} */
  entries: number[];
  /** 三个元素之积 */
  product: number;
  /** 带符号的项 sgn(σ)·积 */
  contribution: number;
}

/** 3 个元素的全排列，按字典序 */
export const PERMUTATIONS: readonly number[][] = [
  [1, 2, 3],
  [1, 3, 2],
  [2, 1, 3],
  [2, 3, 1],
  [3, 1, 2],
  [3, 2, 1],
];

/** 逆序数：数对 i<j 且 σ(i)>σ(j) 的个数 */
export function inversions(perm: readonly number[]): number {
  let count = 0;
  for (let i = 0; i < perm.length; i += 1) {
    for (let j = i + 1; j < perm.length; j += 1) {
      if (perm[i] > perm[j]) count += 1;
    }
  }
  return count;
}

/** 排列的符号 */
export function signOf(perm: readonly number[]): 1 | -1 {
  return inversions(perm) % 2 === 0 ? 1 : -1;
}

/** 把一个排列的所有逆序对列出来，用于画弧线 */
export function inversionPairs(perm: readonly number[]): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < perm.length; i += 1) {
    for (let j = i + 1; j < perm.length; j += 1) {
      if (perm[i] > perm[j]) pairs.push([i, j]);
    }
  }
  return pairs;
}

/** 六项：每一项的排列、逆序数、符号与乘积 */
export function permutationTerms(a: Matrix): PermTerm[] {
  return PERMUTATIONS.map((perm) => {
    const entries = perm.map((col, row) => a[row][col - 1]);
    const product = entries.reduce((acc, value) => acc * value, 1);
    const sign = signOf(perm);
    return {
      perm: [...perm],
      inversions: inversions(perm),
      sign,
      entries,
      product,
      contribution: sign * product,
    };
  });
}

/** 按排列定义算三阶行列式（可作为几何/展开算法的对照） */
export function detByPermutation(a: Matrix): number {
  return permutationTerms(a).reduce((sum, term) => sum + term.contribution, 0);
}

/** 交换两行 */
export function swapRows(a: Matrix, i: number, j: number): Matrix {
  const out = a.map((row) => [...row]);
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** 交换两列 */
export function swapCols(a: Matrix, i: number, j: number): Matrix {
  return a.map((row) => {
    const next = [...row];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
}

/** a₁₁a₂₂a₃₃ 这样的乘积写法，下标用 Unicode 数字 */
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅'];

export function productLabel(perm: readonly number[]): string {
  return perm.map((col, row) => `a${SUB[row + 1]}${SUB[col]}`).join('');
}

/** σ = (2, 3, 1) */
export function permLabel(perm: readonly number[]): string {
  return `(${perm.join(', ')})`;
}
