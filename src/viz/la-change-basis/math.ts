/**
 * 基变换与坐标变换（纯数学，不碰 DOM）
 *
 * 同一组基向量按列排成 P = (b₁ b₂)，它就是「从坐标回到向量」的过渡矩阵：
 *   [v]_E = P · [v]_B,      [v]_B = P⁻¹ · [v]_E。
 * P 可逆 ⇔ b₁、b₂ 线性无关 ⇔ 它们真的是基。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface Basis {
  b1: Vec2;
  b2: Vec2;
}

export const EPS = 1e-6;

export function vec(x: number, y: number): Vec2 {
  return { x, y };
}

/** 把两个基向量按列排成矩阵 */
export function fromColumns(b1: Vec2, b2: Vec2): Mat2 {
  return { a: b1.x, b: b2.x, c: b1.y, d: b2.y };
}

export function fromBasis(basis: Basis): Mat2 {
  return fromColumns(basis.b1, basis.b2);
}

export function determinant(m: Mat2): number {
  return m.a * m.d - m.b * m.c;
}

export function apply(m: Mat2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

export function inverse(m: Mat2): Mat2 | null {
  const det = determinant(m);
  if (Math.abs(det) <= EPS) return null;
  return {
    a: m.d / det,
    b: -m.b / det,
    c: -m.c / det,
    d: m.a / det,
  };
}

/** [v]_E → [v]_B：左乘 P⁻¹ */
export function toCoordinates(basis: Basis, v: Vec2): Vec2 | null {
  const inv = inverse(fromBasis(basis));
  return inv ? apply(inv, v) : null;
}

/** [v]_B → [v]_E：左乘 P */
export function toWorld(basis: Basis, c: Vec2): Vec2 {
  return apply(fromBasis(basis), c);
}

/** 两个基向量张成的平行四边形面积（即 det P） */
export function basisArea(basis: Basis): number {
  return Math.abs(determinant(fromBasis(basis)));
}

export function lerpVec(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function lerpBasis(p: Basis, q: Basis, t: number): Basis {
  return { b1: lerpVec(p.b1, q.b1, t), b2: lerpVec(p.b2, q.b2, t) };
}

/** 坐标网格：整数坐标 (k, l) 围成的格子，即 P 作用在整数格上的像 */
export function latticeLines(basis: Basis, count: number): Array<[Vec2, Vec2]> {
  const lines: Array<[Vec2, Vec2]> = [];
  for (let k = -count; k <= count; k += 1) {
    const origin = { x: basis.b2.x * k, y: basis.b2.y * k };
    lines.push([
      { x: origin.x - basis.b1.x * count * 1.05, y: origin.y - basis.b1.y * count * 1.05 },
      { x: origin.x + basis.b1.x * count * 1.05, y: origin.y + basis.b1.y * count * 1.05 },
    ]);
    const origin2 = { x: basis.b1.x * k, y: basis.b1.y * k };
    lines.push([
      { x: origin2.x - basis.b2.x * count * 1.05, y: origin2.y - basis.b2.y * count * 1.05 },
      { x: origin2.x + basis.b2.x * count * 1.05, y: origin2.y + basis.b2.y * count * 1.05 },
    ]);
  }
  return lines;
}