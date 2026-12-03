/**
 * 椭圆抛物面 $z=\dfrac{1}{2}(a u^{2}+b v^{2})$ 上的两个基本形式与法截线
 * （纯数学，不碰 DOM）。
 *
 * 为什么用它：曲面是 $z=f(u,v)$ 的图，法向量永远朝上；在一般点也能
 * 直接把法截线解出来（见 `sectionCurve`），数值结果与 $L,M,N$ 的公式
 * 互相校对过（见仓库 .tmp 里的校验脚本）。
 *
 *   第一基本形式  I = E du² + 2F dudv + G dv²，E=r_u·r_u, F=r_u·r_v, G=r_v·r_v
 *   第二基本形式  II = L du² + 2M dudv + N dv²，L=r_uu·n, M=r_uv·n, N=r_vv·n
 *   法曲率        k_n = II / I（两个形式都在同一个方向 (du,dv) 上取值）
 */
export type V3 = readonly [number, number, number];

export interface Parab {
  /** z = (a u² + b v²)/2 中的两个系数 */
  a: number;
  b: number;
}

export interface FirstForm {
  E: number;
  F: number;
  G: number;
}

export interface SecondForm {
  L: number;
  M: number;
  N: number;
}

export interface Curvatures {
  k1: number;
  k2: number;
  /** Gauss 曲率 $k_1k_2$ */
  K: number;
  /** 平均曲率 $(k_1+k_2)/2$ */
  H: number;
}

export const dot = (p: V3, q: V3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

export const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];

export const sub = (p: V3, q: V3): V3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];

export const cross = (p: V3, q: V3): V3 => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];
export const scale = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];

export const unit = (p: V3): V3 => {
  const length = Math.hypot(p[0], p[1], p[2]) || 1;
  return scale(p, 1 / length);
};

/** 曲面上的点 */
export const point = (P: Parab, u: number, v: number): V3 => [
  u,
  v,
  (P.a * u * u + P.b * v * v) / 2,
];

/** 曲面在该点的单位法向量（朝上） */
export const normalAt = (P: Parab, u: number, v: number): V3 =>
  unit([-P.a * u, -P.b * v, 1]);

export const firstForm = (P: Parab, u: number, v: number): FirstForm => {
  const E = 1 + P.a * P.a * u * u;
  const F = P.a * P.b * u * v;
  const G = 1 + P.b * P.b * v * v;
  return { E, F, G };
};

export const secondForm = (P: Parab, u: number, v: number): SecondForm => {
  // r_uu=(0,0,a)，r_uv=0，r_vv=(0,0,b)，点乘单位法向量即得
  const denominator = Math.sqrt(1 + P.a * P.a * u * u + P.b * P.b * v * v);
  return { L: P.a / denominator, M: 0, N: P.b / denominator };
};

export const curvaturesAt = (P: Parab, u: number, v: number): Curvatures => {
  const { E, F, G } = firstForm(P, u, v);
  const { L, M, N } = secondForm(P, u, v);
  const denominator = E * G - F * F;
  const K = (L * N - M * M) / denominator;
  const H = (E * N - 2 * F * M + G * L) / (2 * denominator);
  const disc = Math.sqrt(Math.max(0, H * H - K));
  return { k1: H + disc, k2: H - disc, K, H };
};

/**
 * 法曲率。φ 是参数方向 (cosφ, sinφ)，不是切平面里的真实角度 ——
 * 但 k_n = II/I 对 (du,dv) 是齐次的，用 (cosφ, sinφ) 直接取值即得正确结果。
 */
export const normalCurvature = (
  P: Parab,
  u: number,
  v: number,
  phi: number,
): number => {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const { E, F, G } = firstForm(P, u, v);
  const { L, M, N } = secondForm(P, u, v);
  return (L * c * c + 2 * M * c * s + N * s * s) / (E * c * c + 2 * F * c * s + G * s * s);
};

/** 参数方向 φ 处的单位切向量（法截线所在平面的一个方向） */
export const tangentOf = (P: Parab, u: number, v: number, phi: number): V3 => {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  // r_u=(1,0,au)，r_v=(0,1,bv)
  const raw: V3 = [c, s, P.a * u * c + P.b * v * s];
  return unit(raw);
};

/**
 * 法截线：曲面与「过 P 点、含法向量 n 的平面」的交线。
 *
 * 平面里的点写成 P + t·w + s·n，曲面方程给出 s 关于 t 的二次式，
 * 用带阻尼的不动点迭代解出来（每点 40 次足够，顶点处一步即收敛）。
 */
export const sectionCurve = (
  P: Parab,
  u: number,
  v: number,
  phi: number,
  tMax: number,
  steps = 44,
): V3[] => {
  const n = normalAt(P, u, v);
  const w = tangentOf(P, u, v, phi);
  const base = point(P, u, v);
  const curve: V3[] = [];
  const offsetAt = (t: number): number => {
    let offset = 0;
    for (let k = 0; k < 40; k += 1) {
      const uu = u + t * w[0] + offset * n[0];
      const vv = v + t * w[1] + offset * n[1];
      const next =
        ((P.a * uu * uu + P.b * vv * vv) / 2 - base[2] - t * w[2]) / n[2];
      offset += (next - offset) * 0.5;
    }
    return offset;
  };
  for (let i = 0; i <= steps; i += 1) {
    const t = -tMax + (2 * tMax * i) / steps;
    const offset = offsetAt(t);
    curve.push(add(add(base, scale(w, t)), scale(n, offset)));
  }
  return curve;
};

/**
 * 密切圆：在法平面内与法截线二阶相切的圆。
 *
 * 圆心 = P + n/k_n，半径 = 1/|k_n|，在法平面内以 w 为切向。
 */
export const osculatingCircle = (
  P: Parab,
  u: number,
  v: number,
  phi: number,
  segments = 64,
): V3[] => {
  const k = normalCurvature(P, u, v, phi);
  if (!Number.isFinite(k) || Math.abs(k) < 1e-4) return [];
  const n = normalAt(P, u, v);
  const w = tangentOf(P, u, v, phi);
  const base = point(P, u, v);
  const radius = 1 / k;
  const center = add(base, scale(n, 1 / k));
  const circle: V3[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const theta = (2 * Math.PI * i) / segments;
    // ψ=0 时正好落在 P：圆心 + 半径 ·(−n) = P
    circle.push(add(center, scale(add(scale(n, -Math.cos(theta)), scale(w, Math.sin(theta))), radius)));
  }
  return circle;
};

/** P 点切平面的一组正交基（e1 沿 u 线，e2 与它垂直） */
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
