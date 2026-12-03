/**
 * 高维 Gauss-Bonnet 定理 · 纯数学（不含任何 DOM）
 *
 * 二维版是 ∫_M K dA = 2π χ(M)；2n 维版把「K 乘面积元」换成「曲率形式的 Pfaffian」：
 *
 *     ∫_M Pf(Ω / 2π) = χ(M)
 *
 * 本文件给出三样能算的东西：
 *   1. 环面上 K 的分布与两个半区的积分（外套 +4π、内套 −4π，与 R、r 无关）；
 *   2. 亏格 g 曲面的 2πχ = 4π(1 − g)；
 *   3. 4×4 反对称矩阵的 Pfaffian 三项配对，以及 Pf² = det 的数值核对。
 */

export type Vec3 = readonly [number, number, number];

/** 环面：大半径 R、小半径 r 都只是尺度，曲率积分与它们无关 */
export const TORUS_R = 1.55;
export const TORUS_R_SMALL = 0.6;

/** 环面上的点 */
export function torusPoint(u: number, v: number, big = TORUS_R, small = TORUS_R_SMALL): Vec3 {
  const ring = big + small * Math.cos(v);
  return [ring * Math.cos(u), ring * Math.sin(u), small * Math.sin(v)];
}

/** 环面的 Gauss 曲率：K = cos v / (r (R + r cos v)) */
export function torusCurvature(v: number, big = TORUS_R, small = TORUS_R_SMALL): number {
  return Math.cos(v) / (small * (big + small * Math.cos(v)));
}

/**
 * 环面上 v ∈ [from, to] 这一条带的曲率积分。
 *
 * dA = r(R + r cos v) du dv，代进去 r(R + r cos v) 正好约掉，只剩
 * ∫∫ cos v du dv = 2π (sin to − sin from) —— 与 R、r 无关。
 */
export function torusStripIntegral(from: number, to: number): number {
  return 2 * Math.PI * (Math.sin(to) - Math.sin(from));
}

/** 二维 Gauss-Bonnet 的右边：∫K dA = 2πχ = 4π(1 − g) */
export function totalCurvature(genus: number): number {
  return 4 * Math.PI * (1 - genus);
}

/** Euler 示性数 */
export const eulerCharacteristic = (genus: number): number => 2 - 2 * genus;

/** 反对称矩阵的上三角六元组 → 4×4 矩阵 */
export function skew4([a12, a13, a14, a23, a24, a34]: readonly [number, number, number, number, number, number]): number[][] {
  return [
    [0, a12, a13, a14],
    [-a12, 0, a23, a24],
    [-a13, -a23, 0, a34],
    [-a14, -a24, -a34, 0],
  ];
}

/**
 * 4×4 的 Pfaffian：三种把 {1,2,3,4} 配成两对的方式，符号 + − +。
 *
 *     Pf = a12·a34 − a13·a24 + a14·a23
 */
export function pfaffian4(entries: readonly [number, number, number, number, number, number]): number {
  const [a12, a13, a14, a23, a24, a34] = entries;
  return a12 * a34 - a13 * a24 + a14 * a23;
}

/** 上三角（i < j）六个元素的位置下标 */
export const UPPER_INDEX: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];

/** 上三角某个位置在上面的六元组里的下标；下三角与对角线先转成上三角 */
export function slotOf(row: number, col: number): number {
  const [r, c] = row < col ? [row, col] : [col, row];
  return UPPER_INDEX.findIndex(([i, j]) => i === r && j === c);
}

/** 一种配对：把 {1,2,3,4} 分成两对，每对取一个矩阵元相乘 */
export interface Pairing {
  readonly name: string;
  readonly first: readonly [number, number];
  readonly second: readonly [number, number];
  readonly sign: 1 | -1;
}

/** Pf = a12·a34 − a13·a24 + a14·a23，三项对应三种配对，符号 + − + */
export const PAIRINGS: readonly Pairing[] = [
  { name: '{12|34}', first: [0, 1], second: [2, 3], sign: 1 },
  { name: '{13|24}', first: [0, 2], second: [1, 3], sign: -1 },
  { name: '{14|23}', first: [0, 3], second: [1, 2], sign: 1 },
];

/** 上三角六个元素的取值（本页的数值例子），顺序同 skew4 */
export const EXAMPLE: readonly [number, number, number, number, number, number] = [1, 2, 3, 4, 5, 6];

/** 某一种配对的贡献：符号 × 两个元素的乘积 */
export function pairingTerm(index: number, entries = EXAMPLE): number {
  const pairing = PAIRINGS[index];
  if (!pairing) return 0;
  const a = entries[slotOf(pairing.first[0], pairing.first[1])] ?? 0;
  const b = entries[slotOf(pairing.second[0], pairing.second[1])] ?? 0;
  return pairing.sign * a * b;
}

/** 通用行列式（高斯消元），用来核对 Pf² = det */
export function determinant(matrix: readonly (readonly number[])[]): number {
  const size = matrix.length;
  const a = matrix.map((row) => [...row]);
  let det = 1;
  for (let col = 0; col < size; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < size; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-12) return 0;
    if (pivot !== col) {
      [a[pivot], a[col]] = [a[col], a[pivot]];
      det = -det;
    }
    det *= a[col][col];
    for (let row = col + 1; row < size; row += 1) {
      const factor = a[row][col] / a[col][col];
      for (let k = col; k < size; k += 1) a[row][k] -= factor * a[col][k];
    }
  }
  return det;
}
