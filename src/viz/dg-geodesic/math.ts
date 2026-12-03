/**
 * 测地线 —— 纯数学（不碰 DOM）
 *
 * 一、两点之间哪条最短。
 *
 * 球面上固定两点 A、B（球心角 σ），所有「过 A、B 的圆」由平面法向的一个转角 α 编号：
 *
 *   平面法向 n(α) = cos α · n₀ + sin α · m̂,   n₀ = normalize(A×B),  m̂ = normalize(A+B)
 *   圆心 c = (n·mid) n,  半径 r = √(1 − h²),  h = |n·mid|
 *   弧长 L(α) = r · |Δu|
 *
 * α = 0 是过 A、B 的大圆，弧长恰好等于球心角 σ；α 增大时弧往外鼓，L 单调变大，
 * 到 α = α∥ 时正好是「同纬度那条纬线」。整个家族里 L 的最小值只出现在 α = 0。
 *
 * 二、从一点向各方向发射的测地线在球面上会重新汇聚 —— 走 π 之后全部过对径点。
 */

export type Vec3 = readonly [number, number, number];

export const TAU = Math.PI * 2;
export const DEG = 180 / Math.PI;
export const RAD = Math.PI / 180;

/** 两个观测点的纬度与经度（度）。选在 70°N，纬线与大圆的长度差才够明显 */
export const SITE = { lat: 70, lon: 70 } as const;

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const norm = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
const unit = (a: Vec3): Vec3 => mul(a, 1 / (norm(a) || 1));

/** 纬度、经度（度）→ 单位球上的点 */
export function pointAt(latDeg: number, lonDeg: number): Vec3 {
  const lat = latDeg * RAD;
  const lon = lonDeg * RAD;
  const cl = Math.cos(lat);
  return [cl * Math.cos(lon), cl * Math.sin(lon), Math.sin(lat)];
}

/** 球心角（两点间的测地距离） */
export const angularDistance = (a: Vec3, b: Vec3): number =>
  Math.acos(Math.min(1, Math.max(-1, dot(a, b))));

/** 大圆弧：在 A、B 张成的平面里直接插值 */
export function greatCircleArc(a: Vec3, b: Vec3, count = 120): Vec3[] {
  const sigma = angularDistance(a, b);
  if (sigma < 1e-9) return [a];
  const s = Math.sin(sigma);
  return Array.from({ length: count + 1 }, (_, i) => {
    const u = (i / count) * sigma;
    const w1 = Math.sin(sigma - u) / s;
    const w2 = Math.sin(u) / s;
    return add(mul(a, w1), mul(b, w2));
  });
}

/** 同纬度的那条纬线（两点在同一纬度上时才有意义） */
export function parallelArc(latDeg: number, lonFromDeg: number, lonToDeg: number, count = 120): Vec3[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const lon = lonFromDeg + ((lonToDeg - lonFromDeg) * i) / count;
    return pointAt(latDeg, lon);
  });
}

/** 过 A、B 的圆族的平面法向：α = 0 是大圆，α = α∥ 是纬线 */
function planeNormal(a: Vec3, b: Vec3, alpha: number): Vec3 {
  const n0 = unit(cross(a, b));
  const m = unit(add(a, b));
  return add(mul(n0, Math.cos(alpha)), mul(m, Math.sin(alpha)));
}

/** 纬线在家族里的参数 α∥ */
export function alphaOfParallel(a: Vec3, b: Vec3): number {
  const n0 = unit(cross(a, b));
  const m = unit(add(a, b));
  return Math.atan2(m[2], n0[2]);
}

export interface ArcInfo {
  points: Vec3[];
  length: number;
  radius: number;
  height: number;
}

/** 家族里第 α 条过 A、B 的圆弧 */
export function familyArc(a: Vec3, b: Vec3, alpha: number, count = 140): ArcInfo {
  const n = planeNormal(a, b, alpha);
  const mid = mul(add(a, b), 0.5);
  const h = dot(n, mid);
  const center = mul(n, h);
  const radius = Math.sqrt(Math.max(1e-9, 1 - h * h));
  const e1 = unit(sub(b, a));
  const e2 = cross(n, e1);

  const angleOf = (p: Vec3): number =>
    Math.atan2(dot(sub(p, center), e2), dot(sub(p, center), e1));
  const ua = angleOf(a);
  let delta = angleOf(b) - ua;
  while (delta > Math.PI) delta -= TAU;
  while (delta < -Math.PI) delta += TAU;

  const points = Array.from({ length: count + 1 }, (_, i) => {
    const u = ua + (delta * i) / count;
    return add(center, add(mul(e1, radius * Math.cos(u)), mul(e2, radius * Math.sin(u))));
  });
  return { points, length: radius * Math.abs(delta), radius, height: h };
}

/** 从 p 出发、初始切向 v 的测地线，走弧长 s */
export function geodesicAt(p: Vec3, v: Vec3, s: number): Vec3 {
  const tv = unit(sub(v, mul(p, dot(v, p))));
  return add(mul(p, Math.cos(s)), mul(tv, Math.sin(s)));
}

/** 从极点出发、方位角 beta 的一整条大圆（走 s ∈ [0, 2π]） */
export function polarGeodesic(beta: number, s: number): Vec3 {
  return [Math.sin(s) * Math.cos(beta), Math.sin(s) * Math.sin(beta), Math.cos(s)];
}

/** 北极点 */
export const NORTH: Vec3 = [0, 0, 1];
export const SOUTH: Vec3 = [0, 0, -1];
