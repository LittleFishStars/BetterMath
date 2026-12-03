/**
 * Gauss 映射的面积比、以及 Weingarten 变换（纯数学，不碰 DOM）。
 *
 * 球面的 Gauss 映射就是「缩放 $1/R$」，所以像的面积与原面积之比恒为 $1/R^{2}$，
 * 而它恰好等于 Gauss 曲率 $K=1/R^{2}$ —— 这一层关系在球面上是逐点精确的。
 *
 * Weingarten 变换：$\\mathrm{d}N=-S$，$S$ 是形状算子。在顶点处
 * $S\\binom{w_1}{w_2}=\\binom{a w_1}{b w_2}$，两个特征值正是主曲率。
 */
export type V3 = readonly [number, number, number];

export interface Parab {
  a: number;
  b: number;
}

export const dot = (p: V3, q: V3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

export const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];

export const scale = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];

export const unit = (p: V3): V3 => {
  const length = Math.hypot(p[0], p[1], p[2]) || 1;
  return scale(p, 1 / length);
};

/** 半径为 R 的球面上，余纬 θ、经度 φ 处的点 */
export const spherePoint = (R: number, theta: number, phi: number): V3 => [
  R * Math.sin(theta) * Math.cos(phi),
  R * Math.sin(theta) * Math.sin(phi),
  R * Math.cos(theta),
];

/** 球面片 θ∈[θ1,θ2]、φ∈[φ1,φ2] 的面积：$R^{2}(\cos\\theta_1-\cos\\theta_2)(\\phi_2-\\phi_1)$ */
export const spherePatchArea = (
  R: number,
  theta1: number,
  theta2: number,
  phi1: number,
  phi2: number,
): number => {
  const R2 = R * R;
  return Math.abs((Math.cos(theta1) - Math.cos(theta2)) * (phi2 - phi1)) * R2;
};

/** 同一片的单位球像面积（$\\phi_1,\\phi_2$ 换到球面上后同形，只是 $R=1$） */
export const unitSphereImageArea = (
  theta1: number,
  theta2: number,
  phi1: number,
  phi2: number,
): number =>
  Math.abs((Math.cos(theta1) - Math.cos(theta2)) * (phi2 - phi1));

/** 椭圆抛物面 $z=(au^2+bv^2)/2$ 上的点 */
export const parabPoint = (P: Parab, u: number, v: number): V3 => [
  u,
  v,
  (P.a * u * u + P.b * v * v) / 2,
];

/** 单位法向量（朝上） */
export const parabNormal = (P: Parab, u: number, v: number): V3 =>
  unit([-P.a * u, -P.b * v, 1]);

/** 顶点处的法向量：$(0,0,1)$ */
export const vertexNormal: V3 = [0, 0, 1];

/**
 * 顶点处的 Weingarten：$\\mathrm{d}N(w)=-S(w)=(-a w_1,-b w_2,0)$。
 *
 * $w$ 以 $(w_1,w_2)$ 为参数分量（$w_1=\cos\\theta$、$w_2=\sin\\theta$），
 * 返回方向向量与法向的变化方向。
 */
export const weingartenAt = (
  P: Parab,
  w: { x: number; y: number },
): { shape: V3; derivative: V3 } => {
  const shape: V3 = [P.a * w.x, P.b * w.y, 0];
  const derivative: V3 = [-shape[0], -shape[1], 0];
  return { shape, derivative };
};

/** 方向角 θ 的参数分量 */
export const directionOf = (theta: number): { x: number; y: number } => ({
  x: Math.cos(theta),
  y: Math.sin(theta),
});
