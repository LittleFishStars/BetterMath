/**
 * 线性空间、基与维数（纯数学，不碰 DOM）
 *
 * 平面上的两个向量 b₁、b₂ 张成 span{b₁, b₂}：
 *   · 行列式不为 0 → 它们是一组基，平面上每个向量都能**唯一**地写成 c₁b₁ + c₂b₂；
 *   · 行列式为 0 → 张成退化成一维直线，坐标不再唯一（多数向量根本没有坐标）。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Basis {
  b1: Vec2;
  b2: Vec2;
}

/** 判定「线性相关」的阈值：旋转到快平行时，数值上已经是 0 了 */
export const EPS = 1e-6;

export function vec(x: number, y: number): Vec2 {
  return { x, y };
}

export function normalize(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / length, y: v.y / length };
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function scaleVec(v: Vec2, k: number): Vec2 {
  return { x: v.x * k, y: v.y * k };
}

/** 行列式：两个向量构成的平行四边形面积（带符号） */
export function det2(b: Basis): number {
  return b.b1.x * b.b2.y - b.b1.y * b.b2.x;
}

export function isBasis(b: Basis): boolean {
  return Math.abs(det2(b)) > EPS;
}

/** 张成空间的维数：0（零空间）、1（一条线）、2（整个平面） */
export function spanDimension(b: Basis): 0 | 1 | 2 {
  if (Math.abs(det2(b)) > EPS) return 2;
  const longest = Math.max(Math.hypot(b.b1.x, b.b1.y), Math.hypot(b.b2.x, b.b2.y));
  return longest > EPS ? 1 : 0;
}

/**
 * 求坐标：解 c₁b₁ + c₂b₂ = v。
 * 行列式为 0 时方程组要么无解、要么有无穷多解 —— 一律返回 null。
 */
export function coordinates(b: Basis, v: Vec2): Vec2 | null {
  const det = det2(b);
  if (Math.abs(det) <= EPS) return null;
  return {
    x: (v.x * b.b2.y - b.b2.x * v.y) / det,
    y: (b.b1.x * v.y - v.x * b.b1.y) / det,
  };
}

/** 由坐标拼回向量：c₁b₁ + c₂b₂ */
export function combine(b: Basis, c: Vec2): Vec2 {
  return {
    x: c.x * b.b1.x + c.y * b.b2.x,
    y: c.x * b.b1.y + c.y * b.b2.y,
  };
}

export function lerpVec(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function lerpBasis(p: Basis, q: Basis, t: number): Basis {
  return { b1: lerpVec(p.b1, q.b1, t), b2: lerpVec(p.b2, q.b2, t) };
}

/**
 * 基的「坐标网格」：整数组合 k·b₁ + l·b₂ 画出来的斜网格。
 * 返回线段数组 [起点, 终点]。
 */
export function latticeLines(b: Basis, count: number): Array<[Vec2, Vec2]> {
  const lines: Array<[Vec2, Vec2]> = [];
  const reach = count * 1.05;
  for (let k = -count; k <= count; k += 1) {
    // 沿 b₁ 走、偏移 k·b₂
    const origin = scaleVec(b.b2, k);
    lines.push([add(origin, scaleVec(b.b1, -reach)), add(origin, scaleVec(b.b1, reach))]);
    // 沿 b₂ 走、偏移 k·b₁
    const origin2 = scaleVec(b.b1, k);
    lines.push([add(origin2, scaleVec(b.b2, -reach)), add(origin2, scaleVec(b.b2, reach))]);
  }
  return lines;
}

/**
 * 退化时的一维张成空间：取较长的那个基向量当方向，返回一条贯穿画面中心的线段。
 * 两个向量都是 0 时返回 null（张成空间只有原点）。
 */
export function spanLine(b: Basis, extent: number): [Vec2, Vec2] | null {
  const dim = spanDimension(b);
  if (dim === 0) return null;
  const dir =
    Math.hypot(b.b1.x, b.b1.y) >= Math.hypot(b.b2.x, b.b2.y) ? b.b1 : b.b2;
  const unit = normalize(dir);
  return [scaleVec(unit, -extent), scaleVec(unit, extent)];
}