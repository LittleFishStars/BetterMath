/**
 * 椭圆抛物面上的形状算子、主方向与欧拉公式（纯数学，不碰 DOM）。
 *
 * 主曲率不是「参数方向上的最大最小」：$r_u$ 与 $r_v$ 一般不垂直（$F\neq0$），
 * 所以先把形状算子写在**正交**基 $(e_1,e_2)$ 的矩阵里，再对角化。
 * 对角线化算出的 $k_1,k_2$ 与 $K=\frac{LN-M^2}{EG-F^2}$、$H$ 的解析式
 * 在一般点上也逐个比对过（见仓库 .tmp 的校验脚本）。
 */
export type V3 = readonly [number, number, number];

export interface Parab {
  /** z = (a u² + b v²)/2 的两个系数 */
  a: number;
  b: number;
}

/** 正交基上的形状算子矩阵（对称） */
export interface Shape {
  h11: number;
  h12: number;
  h22: number;
}

export interface PrincipalFrame {
  k1: number;
  k2: number;
  /** 第一个主方向在切平面里的极角（从 e1 量起） */
  theta: number;
  K: number;
  H: number;
  e1: V3;
  e2: V3;
  n: V3;
}

export const dot = (p: V3, q: V3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

export const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];

export const scale = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];

export const cross = (p: V3, q: V3): V3 => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];

export const unit = (p: V3): V3 => {
  const length = Math.hypot(p[0], p[1], p[2]) || 1;
  return scale(p, 1 / length);
};

export const point = (P: Parab, u: number, v: number): V3 => [
  u,
  v,
  (P.a * u * u + P.b * v * v) / 2,
];

export const normalAt = (P: Parab, u: number, v: number): V3 =>
  unit([-P.a * u, -P.b * v, 1]);

const metricAt = (P: Parab, u: number, v: number): { E: number; F: number; G: number } => ({
  E: 1 + P.a * P.a * u * u,
  F: P.a * P.b * u * v,
  G: 1 + P.b * P.b * v * v,
});

/** 切平面里的一组正交基：e1 沿 u 线，e2 = n × e1 */
export const tangentBasis = (
  P: Parab,
  u: number,
  v: number,
): { e1: V3; e2: V3; n: V3 } => {
  const n = normalAt(P, u, v);
  const e1 = unit([1, 0, P.a * u]);
  const e2 = unit(cross(n, e1));
  return { e1, e2, n };
};

/** 把切向量写成 $A\,r_u+B\,r_v$ 的系数（用 Gram 矩阵求逆） */
const uvCoefficients = (
  P: Parab,
  u: number,
  v: number,
  w: V3,
): { A: number; B: number } => {
  const { E, F, G } = metricAt(P, u, v);
  const b1 = dot(w, [1, 0, P.a * u]);
  const b2 = dot(w, [0, 1, P.b * v]);
  const det = E * G - F * F;
  return { A: (G * b1 - F * b2) / det, B: (-F * b1 + E * b2) / det };
};

/** 形状算子：$h_{ij}=II(e_i,e_j)$，在正交基里因此就是 $k_n$ 的二阶张量 */
export const shapeOperator = (P: Parab, u: number, v: number): Shape => {
  const { e1, e2 } = tangentBasis(P, u, v);
  const c1 = uvCoefficients(P, u, v, e1);
  const c2 = uvCoefficients(P, u, v, e2);
  const w = Math.sqrt(1 + P.a * P.a * u * u + P.b * P.b * v * v);
  const L = P.a / w;
  const M = 0;
  const N = P.b / w;
  const h = (A: number, B: number, C: number, D: number): number =>
    L * A * C + M * (A * D + B * C) + N * B * D;
  return {
    h11: h(c1.A, c1.B, c1.A, c1.B),
    h12: h(c1.A, c1.B, c2.A, c2.B),
    h22: h(c2.A, c2.B, c2.A, c2.B),
  };
};

/** 对角化形状算子，得到两个主曲率、两个主方向与 K、H */
export const principalFrame = (P: Parab, u: number, v: number): PrincipalFrame => {
  const { e1, e2, n } = tangentBasis(P, u, v);
  const { h11, h12, h22 } = shapeOperator(P, u, v);
  const trace = h11 + h22;
  const det = h11 * h22 - h12 * h12;
  const disc = Math.sqrt(Math.max(0, (trace * trace) / 4 - det));
  const k1 = trace / 2 + disc;
  const k2 = trace / 2 - disc;
  // 对称 2×2 的主方向：2θ = atan2(2h12, h11−h22)
  const theta = (h11 === h22 && h12 === 0) ? 0 : 0.5 * Math.atan2(2 * h12, h11 - h22);
  return { k1, k2, theta, K: det, H: trace / 2, e1, e2, n };
};

/** 欧拉公式：$k_n(\theta)=k_1\cos^2(\theta-\theta_0)+k_2\sin^2(\theta-\theta_0)$ */
export const eulerKn = (k1: number, k2: number, theta0: number, theta: number): number => {
  const d = theta - theta0;
  const c = Math.cos(d);
  const s = Math.sin(d);
  return k1 * c * c + k2 * s * s;
};

/** 切平面里、沿极角 θ 的单位向量 */
export const tangentAt = (
  frame: { e1: V3; e2: V3 },
  theta: number,
): V3 => {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return unit(add(scale(frame.e1, c), scale(frame.e2, s)));
};

/**
 * 「法曲率玫瑰」：在切平面上，每个方向画一条长度正比于 $k_n(\theta)$ 的射线，
 * 端点连成的闭曲线。椭球点是一团胖嘟嘟的闭曲线，鞍点会穿过原点分成四瓣。
 */
export const roseCurve = (
  P: Parab,
  u: number,
  v: number,
  steps = 160,
): { points: V3[]; frame: PrincipalFrame; radius: number } => {
  const frame = principalFrame(P, u, v);
  const base = point(P, u, v);
  const radius = Math.max(Math.abs(frame.k1), Math.abs(frame.k2), 1e-3);
  const scaleTo = 0.82 / radius;
  const points: V3[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = (2 * Math.PI * i) / steps;
    const kn = eulerKn(frame.k1, frame.k2, frame.theta, theta);
    const dir = tangentAt(frame, theta);
    points.push(add(base, scale(dir, kn * scaleTo)));
  }
  return { points, frame, radius };
};
