/**
 * 排列组合与二项式 · 纯数学（不碰 DOM）
 *
 *   阶乘 n!
 *   排列 A(n,k) = n!/(n−k)!（讲顺序）
 *   组合 C(n,k) = A(n,k)/k!（不讲顺序）
 *   杨辉三角第 n 行 = (a+b)^n 的展开系数 = C(n,0)…C(n,n)
 *   分步乘法原理：各步方法数之积
 */

export function factorial(n: number): number {
  let out = 1;
  for (let i = 2; i <= n; i += 1) out *= i;
  return out;
}

/** 排列数 A(n,k) = n!/(n−k)! */
export function permutation(n: number, k: number): number {
  return factorial(n) / factorial(n - k);
}

/** 组合数 C(n,k) = A(n,k)/k! */
export function combination(n: number, k: number): number {
  return permutation(n, k) / factorial(k);
}

/** 杨辉三角第 n 行：C(n,0)…C(n,n) */
export function pascalRow(n: number): number[] {
  return Array.from({ length: n + 1 }, (_, k) => combination(n, k));
}

/** 杨辉三角第 0 到第 n 行 */
export function pascalRows(n: number): number[][] {
  return Array.from({ length: n + 1 }, (_, r) => pascalRow(r));
}

/** 分步乘法原理：各步方法数之积 */
export function pathCount(stages: readonly number[]): number {
  return stages.reduce((acc, s) => acc * s, 1);
}

/** 从 pool 中有序地取 k 个（互不相同），返回全部排列 */
export function orderedSelections<T>(pool: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  const walk = (chosen: T[], rest: T[]): void => {
    if (chosen.length === k) {
      out.push(chosen);
      return;
    }
    for (let i = 0; i < rest.length; i += 1) {
      walk([...chosen, rest[i]], rest.filter((_, j) => j !== i));
    }
  };
  walk([], [...pool]);
  return out;
}

/** 从 pool 中无序地取 k 个，返回全部组合（字典序） */
export function selectionsOfSize<T>(pool: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  const walk = (start: number, chosen: T[]): void => {
    if (chosen.length === k) {
      out.push(chosen);
      return;
    }
    for (let i = start; i < pool.length; i += 1) {
      walk(i + 1, [...chosen, pool[i]]);
    }
  };
  walk(0, []);
  return out;
}
