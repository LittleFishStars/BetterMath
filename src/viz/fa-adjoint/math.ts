/**
 * 自伴算子与酉算子的纯数学（不碰 DOM）
 *
 * 2×2 实矩阵：伴随就是转置。自伴 ⇔ A = Aᵀ ⇔ ⟨Ax,y⟩ = ⟨x,Ay⟩；
 * 酉（正交）⇔ AᵀA = I ⇔ 保长度、保内积。对角元用 ⟨Aeⱼ, eᵢ⟩ 读出来。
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

export const apply = (m: Mat2, v: Vec2): Vec2 => ({
  x: m.a * v.x + m.b * v.y,
  y: m.c * v.x + m.d * v.y,
});

export const transpose = (m: Mat2): Mat2 => mat(m.a, m.c, m.b, m.d);

export const dot = (u: Vec2, v: Vec2): number => u.x * v.x + u.y * v.y;
export const norm = (v: Vec2): number => Math.hypot(v.x, v.y);

/** ⟨Ax, y⟩ */
export const bilinear = (m: Mat2, x: Vec2, y: Vec2): number => dot(apply(m, x), y);

/** AᵀA 与单位阵的 Frobenius 距离：酉性的偏差 */
export function unitaryDefect(m: Mat2): number {
  const m1 = mat(
    m.a * m.a + m.c * m.c,
    m.a * m.b + m.c * m.d,
    m.a * m.b + m.c * m.d,
    m.b * m.b + m.d * m.d,
  );
  return Math.hypot(m1.a - 1, m1.b, m1.c, m1.d - 1);
}

/** 对称 2×2 的特征值（保证实） */
export function eigenSym(p: number, q: number, r: number): { l1: number; l2: number } {
  const tr = p + r;
  const det = p * r - q * q;
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  return { l1: tr / 2 + disc, l2: tr / 2 - disc };
}

/** 奇异值 = AᵀA 的特征值的平方根（决定单位圆像的轴长） */
export function singularValues(m: Mat2): { s1: number; s2: number } {
  const { l1, l2 } = eigenSym(
    m.a * m.a + m.c * m.c,
    m.a * m.b + m.c * m.d,
    m.b * m.b + m.d * m.d,
  );
  return { s1: Math.sqrt(Math.max(0, l1)), s2: Math.sqrt(Math.max(0, l2)) };
}
