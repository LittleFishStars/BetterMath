/**
 * 张量的分量与张量场（纯数学，不碰 DOM）
 *
 * 一个 (0,2) 型张量 g = ⎡1  0.5⎤（对称、正定）。
 *                        ⎣0.5 1 ⎦
 * 坐标轴转 θ 之后 e′₁=(cosθ,sinθ)、e′₂=(−sinθ,cosθ)，分量变成
 *   g′₁₁ = g(e′₁,e′₁) = 1 + ½sin2θ
 *   g′₁₂ = g(e′₁,e′₂) = ½cos2θ
 *   g′₂₂ = g(e′₂,e′₂) = 1 − ½sin2θ
 * 迹恒为 2、行列式恒为 0.75、椭圆 Q(v)=g(v,v)=1 一动不动 ——
 * 变的只有「用哪组轴去读它」。
 *
 * 张量场把 g 变成位置的函数：
 *   g(x,y) = ⎡1+εx   εy ⎤，要求 1 − ε²(x²+y²) > 0 才正定。
 *            ⎣ εy   1−εx⎦
 * 每点画一条 g(d,d)=k² 的等值线（小椭圆），长短轴之比就是两个主伸缩比。
 */

export type Vec2 = readonly [number, number];

/** 常量张量的三个独立分量 a, b, d（矩阵 [[a,b],[b,d]]） */
export const G_A = 1;
export const G_B = 0.5;
export const G_D = 1;

/** 转过 θ 的坐标基 */
export function frameBasis(theta: number): [Vec2, Vec2] {
  return [
    [Math.cos(theta), Math.sin(theta)],
    [-Math.sin(theta), Math.cos(theta)],
  ];
}

/** 双线性型 g(u,w) = a u₁w₁ + b(u₁w₂+u₂w₁) + d u₂w₂ */
export function quadForm(a: number, b: number, d: number, v: Vec2): number {
  return a * v[0] * v[0] + 2 * b * v[0] * v[1] + d * v[1] * v[1];
}

export interface Components {
  a: number;
  b: number;
  c: number;
  d: number;
}

/** 转过 θ 之后的分量 g′ᵢⱼ = g(e′ᵢ, e′ⱼ) */
export function components(theta: number): Components {
  const [e1, e2] = frameBasis(theta);
  const g11 = quadForm(G_A, G_B, G_D, e1);
  const g12 = G_A * e1[0] * e2[0] + G_B * (e1[0] * e2[1] + e1[1] * e2[0]) + G_D * e1[1] * e2[1];
  const g22 = quadForm(G_A, G_B, G_D, e2);
  return { a: g11, b: g12, c: g12, d: g22 };
}

/** Q(unit φ) 的倒数开方：等值线 g(d,d)=1 在方向 φ 上的半径 */
export function radiusAt(a: number, b: number, d: number, phi: number): number {
  const q = a * Math.cos(phi) ** 2 + 2 * b * Math.cos(phi) * Math.sin(phi) + d * Math.sin(phi) ** 2;
  return q <= 0 ? 0 : 1 / Math.sqrt(q);
}

/** 等值线 g(d,d)=1 缩放 k 倍后的采样点 */
export function ellipsePoints(a: number, b: number, d: number, k: number, count: number): Vec2[] {
  return Array.from({ length: count }, (_, i) => {
    const phi = (i / count) * Math.PI * 2;
    const r = radiusAt(a, b, d, phi) * k;
    return [Math.cos(phi) * r, Math.sin(phi) * r];
  });
}

/** 两个半轴：sqrt(1/λ₊) 与 sqrt(1/λ₋) */
export function semiaxes(a: number, b: number, d: number): [number, number] {
  const mid = (a + d) / 2;
  const disc = Math.sqrt(((a - d) / 2) ** 2 + b * b);
  const lMax = mid + disc;
  const lMin = mid - disc;
  const big = lMax > 0 ? 1 / Math.sqrt(lMax) : 0;
  const small = lMin > 0 ? 1 / Math.sqrt(lMin) : 0;
  return [Math.max(big, small), Math.min(big, small)];
}

/** 张量场：g(x,y) = [[1+εx, εy],[εy, 1−εx]] */
export function fieldTensor(p: Vec2, eps: number): [number, number, number] {
  return [1 + eps * p[0], eps * p[1], 1 - eps * p[0]];
}