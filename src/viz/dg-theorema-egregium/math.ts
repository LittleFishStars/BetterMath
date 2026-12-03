/**
 * Gauss 绝妙定理 —— 纯数学（不碰 DOM）
 *
 * 环面 r(u, v) = ((R + r cos u) cos v, (R + r cos u) sin v, r sin u)：
 *
 *   E = r²,  F = 0,  G = (R + r cos u)²
 *   k₁ = 1/r（管子自身的弯曲，恒定）
 *   k₂ = cos u / (R + r cos u)（沿纬向，过腰线时变号）
 *   K  = k₁k₂ = cos u / (r (R + r cos u))
 *
 * 另一笔账：只拿 E、F、G 按正交坐标下的公式算
 *
 *   K = −1/(2√(EG)) · ∂/∂u ( G_u / √(EG) )
 *
 * 两笔账给出同一个数 —— 这就是绝妙定理：K 由第一基本形式完全决定。
 * 把纸条卷成柱面时，切向的曲率从 0 变成 κ，另一个方向始终是 0，乘积始终是 0。
 */

export type Vec3 = readonly [number, number, number];

export const TAU = Math.PI * 2;
export const DEG = 180 / Math.PI;
export const RAD = Math.PI / 180;

/** 环面：大半径 1，管半径 0.45（管半径小于大半径才不会自交） */
export const TUBE = { R: 1, r: 0.45 } as const;

/** 纸条（与「等距变换」一页同一族弯曲）最大曲率 */
export const KAPPA_MAX = 2.4;

export function torusPoint(u: number, v: number): Vec3 {
  const f = TUBE.R + TUBE.r * Math.cos(u);
  return [f * Math.cos(v), f * Math.sin(v), TUBE.r * Math.sin(u)];
}

/** 沿管子（经线方向）的单位切向 */
export function torusDirU(u: number, v: number): Vec3 {
  return [-Math.sin(u) * Math.cos(v), -Math.sin(u) * Math.sin(v), Math.cos(u)];
}

/** 沿大圆（纬线方向）的单位切向 */
export function torusDirV(v: number): Vec3 {
  return [-Math.sin(v), Math.cos(v), 0];
}

/** 外法向 */
export function torusNormal(u: number, v: number): Vec3 {
  return [Math.cos(u) * Math.cos(v), Math.cos(u) * Math.sin(v), Math.sin(u)];
}

/** 第一基本形式：E = r²、F = 0、G = (R + r cos u)² */
export function metric(u: number): { E: number; F: number; G: number } {
  const r = TUBE.r;
  const f = TUBE.R + r * Math.cos(u);
  return { E: r * r, F: 0, G: f * f };
}

/** 两个主曲率（外法向约定） */
export function principal(u: number): { k1: number; k2: number; k: number } {
  const r = TUBE.r;
  const f = TUBE.R + r * Math.cos(u);
  const k1 = 1 / r;
  const k2 = Math.cos(u) / f;
  return { k1, k2, k: k1 * k2 };
}

/**
 * 只从第一基本形式算 Gauss 曲率（正交坐标）：
 *   K = −1/(2√(EG)) · ∂_u ( G_u / √(EG) )
 * 用中心差分，代码里真的只碰 E、G，不碰第二基本形式。
 */
export function gaussFromMetric(u: number, d = 1e-4): number {
  const sqrtG = (t: number): number => Math.sqrt(Math.max(metric(t).E * metric(t).G, 1e-12));
  const gAt = (t: number): number =>
    (metric(t + d).G - metric(t - d).G) / (2 * d);
  const inner = (t: number): number => gAt(t) / sqrtG(t);
  const dInner = (inner(u + d) - inner(u - d)) / (2 * d);
  return -dInner / (2 * sqrtG(u));
}

/** 纸条：平面按弧长卷成柱面（曲率 κ） */
export function stripPoint(s: number, v: number, kappa: number): Vec3 {
  if (Math.abs(kappa) < 1e-9) return [s, v, 0];
  return [Math.sin(kappa * s) / kappa, v, (1 - Math.cos(kappa * s)) / kappa];
}

/** 纸条的两个主曲率：沿 s 是 κ，沿 v 始终是 0，于是 K 恒为 0 */
export function stripPrincipal(kappa: number): { k1: number; k2: number; k: number } {
  return { k1: kappa, k2: 0, k: 0 };
}

/** 纸条的第一基本形式（E = 1、F = 0、G = 1，与 κ 无关） */
export const STRIP_METRIC = { E: 1, F: 0, G: 1 } as const;

/** 纸条沿 s 的单位切向 */
export function stripDirS(s: number, kappa: number): Vec3 {
  return [Math.cos(kappa * s), 0, Math.sin(kappa * s)];
}

/** 纸条沿 v 的单位切向 */
export const STRIP_DIR_V: Vec3 = [0, 1, 0];

/** 纸条的法向：指向弯曲的外侧 */
export function stripNormal(s: number, kappa: number): Vec3 {
  return [-Math.sin(kappa * s), 0, Math.cos(kappa * s)];
}
