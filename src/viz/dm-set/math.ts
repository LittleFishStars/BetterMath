/**
 * 集合运算与容斥的纯数学部分。
 * 不碰 DOM。
 */

/** 两集合并集：容斥原理 */
export function unionTwo(a: number, b: number, ab: number): number {
  return a + b - ab;
}

/** 集合 A 中不属于 B 的元素数 */
export function aOnly(a: number, ab: number): number {
  return a - ab;
}

/** 集合 B 中不属于 A 的元素数 */
export function bOnly(b: number, ab: number): number {
  return b - ab;
}

/** 三集合并集：容斥原理 */
export function unionThree(
  a: number,
  b: number,
  c: number,
  ab: number,
  ac: number,
  bc: number,
  abc: number,
): number {
  return a + b + c - ab - ac - bc + abc;
}

/** 三集合容斥的各项（用于面板展示） */
export interface ThreeTerms {
  a: number;
  b: number;
  c: number;
  ab: number;
  ac: number;
  bc: number;
  abc: number;
}

/** 计算并返回三集合容斥的分步过程：先和、再减、再加 */
export function inclusionExclusionThree(terms: ThreeTerms): {
  sum: number;
  subtract: number;
  total: number;
} {
  const sum = terms.a + terms.b + terms.c;
  const subtract = terms.ab + terms.ac + terms.bc;
  return {
    sum,
    subtract,
    total: sum - subtract + terms.abc,
  };
}

/** 校验两集合容斥是否合法：交集不能超过任一集合 */
export function validTwo(a: number, b: number, ab: number): boolean {
  return a >= 0 && b >= 0 && ab >= 0 && ab <= a && ab <= b;
}