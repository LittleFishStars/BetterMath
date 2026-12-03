/**
 * 切空间与切映射的数学（纯数学，不碰 DOM）
 *
 * 第一部分：S² 上的点 p=(sin α,0,cos α)，α=π/3。
 *   两条完全不同的曲线都从 p 出发、速度都是 v=(0,1,0)：
 *     c₁(s) = 把 p 绕 x 轴转 −2s 得到的大圆（参数化不同）
 *     c₂(s) = (p + s·v + s²·w)/|p + s·v + s²·w|，w = p × v
 *   因为 p、v、w 两两正交，n(s)=|p+sv+s²w|=√(1+s²+s⁴)，n(0)=1、n′(0)=0，
 *   所以 c₂′(0) = v 恰好成立。
 *
 * 第二部分：F(x,y) = (x + 0.3y², y + 0.2x²)，在 p=(1,2) 处的雅可比
 *   J = [[1, 0.6y], [0.4x, 1]] = [[1, 1.2], [0.4, 1]]，det = 0.52 ≠ 0。
 */

export type V3 = readonly [number, number, number];
export type V2 = readonly [number, number];

export function dot3(a: V3, b: V3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross3(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function norm3(a: V3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

export function add3(a: V3, b: V3): V3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function scale3(a: V3, k: number): V3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

export function normalize3(a: V3): V3 {
  const n = norm3(a);
  return n === 0 ? [0, 0, 0] : [a[0] / n, a[1] / n, a[2] / n];
}

const ALPHA = Math.PI / 3;

/** 球面上那个点 p */
export const P0: V3 = [Math.sin(ALPHA), 0, Math.cos(ALPHA)];
/** 两条曲线共同的速度 */
export const V0: V3 = [0, 1, 0];
/** 切平面里的第二个方向，与 p、v 都正交 */
export const W0: V3 = cross3(P0, V0);

/** 大圆：绕 x 轴转 −2s，速度恰为 v */
export function greatCircle(s: number): V3 {
  return [P0[0], P0[2] * Math.sin(2 * s), P0[2] * Math.cos(2 * s)];
}

/** 贴着球面走的另一条曲线：把 p + s·v + s²·w 归一化 */
export function pushCurve(s: number): V3 {
  const raw: V3 = [
    P0[0] + s * V0[0] + s * s * W0[0],
    P0[1] + s * V0[1] + s * s * W0[1],
    P0[2] + s * V0[2] + s * s * W0[2],
  ];
  return normalize3(raw);
}

/** 球面的参数化 */
export function sphereAt(a: number, b: number): V3 {
  return [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)];
}

/** 切平面的一组正交基：相对 v 转 45°，这样 v 不是基向量，读起来不打架 */
export const E1: V3 = normalize3(add3(V0, W0));
export const E2: V3 = normalize3(add3(scale3(W0, 1), scale3(V0, -1)));

/** 切平面的四个角，半边长 h */
export function tangentPatch(h: number): V3[] {
  const e1 = E1;
  const e2 = E2;
  const corner = (a: number, b: number): V3 => [
    P0[0] + a * h * e1[0] + b * h * e2[0],
    P0[1] + a * h * e1[1] + b * h * e2[1],
    P0[2] + a * h * e1[2] + b * h * e2[2],
  ];
  return [corner(1, 1), corner(-1, 1), corner(-1, -1), corner(1, -1)];
}

/** 切平面里的单位方向：cos φ · e₁ + sin φ · e₂ */
export function tangentDir(phi: number): V3 {
  return add3(scale3(E1, Math.cos(phi)), scale3(E2, Math.sin(phi)));
}

/** 从 p 出发、沿 φ 方向长 L 的箭头终点 */
export function tangentTip(phi: number, length: number): V3 {
  return add3(P0, scale3(tangentDir(phi), length));
}

// ── 第二部分：R² 上的推前 ─────────────────────────────────

export const P2_POINT: V2 = [1, 2];

/** F(x,y) = (x + 0.3y², y + 0.2x²) */
export function mapF(p: V2): V2 {
  return [p[0] + 0.3 * p[1] * p[1], p[1] + 0.2 * p[0] * p[0]];
}

export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

/** J = [[1, 0.6y], [0.4x, 1]] */
export function jacobian(p: V2): Mat2 {
  return { a: 1, b: 0.6 * p[1], c: 0.4 * p[0], d: 1 };
}

/** 2×2 矩阵乘向量 */
export function applyJ(m: Mat2, v: V2): V2 {
  return [m.a * v[0] + m.b * v[1], m.c * v[0] + m.d * v[1]];
}

/** 单位方向 */
export function unitDir(phi: number): V2 {
  return [Math.cos(phi), Math.sin(phi)];
}

/** 沿方向 v、以 p 为中心的像曲线 F(p + s·v) */
export function imageCurve(s: number, phi: number): V2 {
  const v = unitDir(phi);
  return mapF([P2_POINT[0] + s * v[0], P2_POINT[1] + s * v[1]]);
}

/** 像平面上相对 F(p) 的偏移 */
export function imageOffset(s: number, phi: number): V2 {
  const q = imageCurve(s, phi);
  const base = mapF(P2_POINT);
  return [q[0] - base[0], q[1] - base[1]];
}