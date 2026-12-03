/**
 * Jordan 标准形（纯数学，不碰 DOM）
 *
 * 这一页只用一个 2×2 的 Jordan 块：
 *   J = [[2, 1], [0, 2]] = 2I + N,  N = [[0, 1], [0, 0]],  N² = 0
 *
 * 于是 Jⁿ = 2ⁿ I + n·2ⁿ⁻¹ N = [[2ⁿ, n·2ⁿ⁻¹], [0, 2ⁿ]]。
 * 对角线上的 2ⁿ 是整体缩放，超对角线上的 n·2ⁿ⁻¹ 才是「剪切」：
 * 它随 n 无界增长，所以任何基下都消不掉。
 *
 * 一般地，A_ε = 2I + εN：
 *   ε = 0 时 A_ε = 2I，每个方向都是特征向量，可对角化；
 *   ε ≠ 0 时只有一个特征方向 e₁，不可对角化。
 * 对角化不是闭条件 —— 这正是 Jordan 块出现的原因。
 */
export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export const mat = (a: number, b: number, c: number, d: number): Mat2 => ({ a, b, c, d });

export const IDENTITY: Mat2 = mat(1, 0, 0, 1);

export function apply(m: Mat2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

export function multiply(m: Mat2, n: Mat2): Mat2 {
  return {
    a: m.a * n.a + m.b * n.c,
    b: m.a * n.b + m.b * n.d,
    c: m.c * n.a + m.d * n.c,
    d: m.c * n.b + m.d * n.d,
  };
}

export function power(m: Mat2, n: number): Mat2 {
  let out = IDENTITY;
  for (let i = 0; i < n; i += 1) out = multiply(out, m);
  return out;
}

/** J = [[2, 1], [0, 2]] 的 n 次幂（n 可为任意实数：N² = 0） */
export function jordanPower(n: number): Mat2 {
  const scale = 2 ** n;
  return mat(scale, n * 2 ** (n - 1), 0, scale);
}

/** J_ε = [[2, ε], [0, 2]] 的 n 次幂除以 2ⁿ：只看剪切形状 */
export function normalizedPower(n: number, epsilon: number): Mat2 {
  return mat(1, (n * epsilon) / 2, 0, 1);
}

/** 剪切矩阵 [[1, s], [0, 1]] */
export const shear = (s: number): Mat2 => mat(1, s, 0, 1);

/** (λ − 2)² 的系数：λ² − 4λ + 4 */
export const CHAR_POLY: readonly [number, number, number] = [4, -4, 1];

/** 广义特征向量链：N e₂ = e₁，N e₁ = 0 */
export function chain(): { v1: Vec2; v2: Vec2 } {
  return { v1: { x: 1, y: 0 }, v2: { x: 0, y: 1 } };
}

/** ε = 0 时 A_ε = 2I 可对角化；ε ≠ 0 时只有一个特征方向 */
export function diagonalizable(epsilon: number): boolean {
  return Math.abs(epsilon) < 1e-9;
}
