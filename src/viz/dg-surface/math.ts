/**
 * 曲面与第一基本形式（纯数学，不碰 DOM）
 *
 * 一张参数曲面 r(u,v) 的第一基本形式
 *
 *   E = r_u·r_u,  F = r_u·r_v,  G = r_v·r_v
 *
 * 是参数平面到曲面「真实长度」的换算表：曲线 u(t),v(t) 的长度是
 *
 *   ∫√(E u'² + 2F u'v' + G v'²) dt，
 *
 * 面积元是 √(EG−F²) du dv，两条坐标曲线的夹角满足 cos θ = F/√(EG)。
 *
 * 两个例子：
 *   · 球面（球坐标）—— E = 1、G = sin²θ，越靠极点纬线越短；
 *   · 马鞍面 z = a·u·v —— E、F、G 都随位置变，F 只在原点为零。
 */
export type V3 = readonly [number, number, number];

export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ── 球面：r(θ,φ) = (sinθ cosφ, sinθ sinφ, cosθ) ─────────────────

export const spherePoint = (theta: number, phi: number): V3 => [
  Math.sin(theta) * Math.cos(phi),
  Math.sin(theta) * Math.sin(phi),
  Math.cos(theta),
];

/**
 * 参数域的平铺网格 → 球面的插值。
 *
 * p = 0 是一张 2.2 × 1.9 的平面网格（参数域本身），p = 1 是单位球面。
 * 两端都是同一组 (θ, φ)，中间态是它们之间的连续形变。
 */
export function morphPoint(theta: number, phi: number, p: number): V3 {
  const flatX = (phi - Math.PI) * 0.35;
  const flatY = (theta - Math.PI / 2) * 0.605;
  const [sx, sy, sz] = spherePoint(theta, phi);
  return [flatX + (sx - flatX) * p, flatY + (sy - flatY) * p, sz * p];
}

/** 球面的第一基本形式：E = 1、F = 0、G = sin²θ */
export const sphereMetric = (theta: number): { E: number; F: number; G: number } => ({
  E: 1,
  F: 0,
  G: Math.sin(theta) ** 2,
});

/** 纬线 θ = const 的长度：2π sinθ */
export const latitudeLength = (theta: number): number => 2 * Math.PI * Math.abs(Math.sin(theta));

/** 一条纬线（整圈）的采样点 */
export function latitudeRing(theta: number, count = 96): V3[] {
  return Array.from({ length: count + 1 }, (_, i) =>
    spherePoint(theta, (Math.PI * 2 * i) / count),
  );
}

/** 参数网格上一块小格子（四条角点），用来标出「同样一片参数」 */
export function spherePatch(
  theta0: number,
  theta1: number,
  phi0: number,
  phi1: number,
  p: number,
): V3[] {
  return [
    morphPoint(theta0, phi0, p),
    morphPoint(theta0, phi1, p),
    morphPoint(theta1, phi1, p),
    morphPoint(theta1, phi0, p),
  ];
}

// ── 马鞍面：r(u,v) = (u, v, a u v)，u,v ∈ [−1, 1] ────────────────

export interface Saddle {
  a: number;
}

export const SADDLE: Saddle = { a: 1.6 };

export const saddlePoint = (s: Saddle, u: number, v: number): V3 => [u, v, s.a * u * v];

/** r_u = (1, 0, a v) */
export const saddleTangentU = (s: Saddle, v: number): V3 => [1, 0, s.a * v];

/** r_v = (0, 1, a u) */
export const saddleTangentV = (s: Saddle, u: number): V3 => [0, 1, s.a * u];

/**
 * E = 1 + a²v²，F = a²uv，G = 1 + a²u²。
 *
 * 原点处 E = G = 1、F = 0（正交），越往四个角越偏离；
 * 这也说明第一基本形式是「位置的函数」，不是曲面的常数。
 */
export const saddleMetric = (
  s: Saddle,
  u: number,
  v: number,
): { E: number; F: number; G: number } => ({
  E: 1 + (s.a * v) ** 2,
  F: s.a * s.a * u * v,
  G: 1 + (s.a * u) ** 2,
});

/** 两条坐标曲线的夹角：cos θ = F/√(EG) */
export function coordAngle(s: Saddle, u: number, v: number): number {
  const { E, F, G } = saddleMetric(s, u, v);
  const denom = Math.sqrt(E * G) || 1;
  return Math.acos(Math.min(1, Math.max(-1, F / denom)));
}

/** 面积元 √(EG − F²) —— 由拉格朗日恒等式 |r_u×r_v|² = EG − F² */
export function areaElement(s: Saddle, u: number, v: number): number {
  const { E, F, G } = saddleMetric(s, u, v);
  return Math.sqrt(Math.max(0, E * G - F * F));
}