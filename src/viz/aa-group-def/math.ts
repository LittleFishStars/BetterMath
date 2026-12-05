/**
 * 群的定义 —— 纯数学
 *
 * 以对称群 S3（等边三角形的 6 个对称操作）为例。
 * 所有计算都在这里完成，不碰 DOM；definition.ts 只负责画。
 *
 * 约定：置换用 0-based 数组表示，作用于集合 {0, 1, 2}（对应三角形的三个顶点）。
 * 复合是「先右后左」：compose(a, b) = a∘b，即 (a∘b)(i) = a(b(i))。
 * 于是 Cayley 表第 i 行第 j 列 = a_i · a_j = compose(a_i, a_j)。
 */

/** 一个置换：长度为 n 的数组，p[i] 是 i 的像 */
export type Perm = readonly number[];

/** 三个顶点在等边三角形上的坐标（用于绘制），顺序对应 {0,1,2} */
export const VERTICES: readonly (readonly [number, number])[] = [
  [0, 1], // 顶点 0（正上方）
  [-Math.sqrt(3) / 2, -0.5], // 顶点 1（左下）
  [Math.sqrt(3) / 2, -0.5], // 顶点 2（右下）
];

/** S3 的 6 个元素 */
export const ELEMENTS: readonly Perm[] = [
  [0, 1, 2], // e   = 恒等
  [1, 2, 0], // r   = 旋转 120°
  [2, 0, 1], // r²  = 旋转 240°
  [1, 0, 2], // s   = 翻转（固定顶点 2）
  [0, 2, 1], // sr  = 翻转（固定顶点 1）
  [2, 1, 0], // sr² = 翻转（固定顶点 0）
];

/** 显示记号（+1 转成 {1,2,3} 的轮换记号） */
export const NAMES: readonly string[] = ['e', 'r', 'r²', 's', 'sr', 'sr²'];

/** 复合：compose(a, b) = a∘b，先作用 b 再作用 a */
export function compose(a: Perm, b: Perm): Perm {
  return a.map((_, i) => a[b[i]]);
}

/** 两个置换是否相等 */
export function equals(a: Perm, b: Perm): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** 置换的逆 */
export function inverse(a: Perm): Perm {
  const out: number[] = new Array(a.length);
  a.forEach((v, i) => {
    out[v] = i;
  });
  return out;
}

/** 某个元素在 ELEMENTS 里的下标 */
export function indexOf(p: Perm): number {
  return ELEMENTS.findIndex((e) => equals(e, p));
}

/** Cayley 表：table[i][j] = ELEMENTS[i] · ELEMENTS[j] 的下标 */
export const CAYLEY: readonly (readonly number[])[] = ELEMENTS.map((a) =>
  ELEMENTS.map((b) => indexOf(compose(a, b))),
);

/** 单位元下标（应为 0） */
export const IDENTITY_INDEX = 0;

/** 每个元素的逆元下标 */
export const INVERSES: readonly number[] = ELEMENTS.map((a) => indexOf(inverse(a)));

/** 每个元素的阶（最小的 n>0 使 a^n = e） */
export const ORDERS: readonly number[] = ELEMENTS.map((a) => {
  let power: Perm = [...a];
  for (let n = 1; ; n += 1) {
    if (equals(power, ELEMENTS[0])) return n;
    power = compose(power, a);
  }
});

/**
 * 自检：断言 Cayley 表满足闭包 + 拉丁方（每行每列每个元素恰一次），
 * 且结合律、单位元、逆元都成立。返回一个「是否有任何一条不成立」的布尔。
 */
export function verifyGroupAxioms(): boolean {
  const n = ELEMENTS.length;
  // 拉丁方：每行每列都是 {0..n-1} 的一个排列
  for (let i = 0; i < n; i += 1) {
    const row = CAYLEY[i].slice().sort((x, y) => x - y);
    const col = Array.from({ length: n }, (_, j) => CAYLEY[j][i]).sort((x, y) => x - y);
    for (let k = 0; k < n; k += 1) {
      if (row[k] !== k || col[k] !== k) return false;
    }
  }
  // 结合律（全部 n³ 个三元组）
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      for (let k = 0; k < n; k += 1) {
        const left = compose(compose(ELEMENTS[i], ELEMENTS[j]), ELEMENTS[k]);
        const right = compose(ELEMENTS[i], compose(ELEMENTS[j], ELEMENTS[k]));
        if (!equals(left, right)) return false;
      }
    }
  }
  // 单位元
  const e = ELEMENTS[IDENTITY_INDEX];
  for (const a of ELEMENTS) {
    if (!equals(compose(e, a), a) || !equals(compose(a, e), a)) return false;
  }
  // 逆元
  for (const a of ELEMENTS) {
    const inv = inverse(a);
    if (!equals(compose(a, inv), e) || !equals(compose(inv, a), e)) return false;
  }
  return true;
}
