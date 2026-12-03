/**
 * 曲线、弧长与 Frenet 标架（纯数学，不碰 DOM）
 *
 * 两条曲线各司其职：
 *   · curve —— 椭圆加一点上升，速率从头到尾都在变，用来讲「参数 t 不是弧长 s」；
 *   · helix —— 速率恒定，T/N/B 有闭式表达，用来看标架怎么跟着点走。
 */

export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (a: V3): number => Math.sqrt(dot(a, a));

export function unit(a: V3): V3 {
  const n = norm(a);
  return n < 1e-12 ? [0, 0, 0] : scale(a, 1 / n);
}

/**
 * 定步长复合 Simpson 积分。
 *
 * 弧长 s(t) = ∫|r'| 没有初等闭式，但被积函数光滑，
 * Simpson 在 400 段上已精确到 1e-10 —— 拖进度条也不会抖。
 */
export function integrate(f: (x: number) => number, a: number, b: number, steps = 400): number {
  if (b === a) return 0;
  const n = Math.max(2, Math.round(steps / 2) * 2);
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i += 1) {
    sum += f(a + i * h) * (i % 2 === 0 ? 2 : 4);
  }
  return (sum * h) / 3;
}

// ── 变速曲线：r(t) = (a cos t, b sin t, c t) ─────────────────────
//
// 椭圆本身就让速率不均匀（长轴端快、短轴端慢），再叠一点上升，
// 等参数步长与等弧长步长的差别一眼就看得出来。

export interface PlanarCurve {
  a: number;
  b: number;
  c: number;
  /** 参数上限 */
  tMax: number;
}

export const CURVE: PlanarCurve = { a: 2.1, b: 0.78, c: 0.42, tMax: 4.6 };

export const curvePoint = (p: PlanarCurve, t: number): V3 => [
  p.a * Math.cos(t),
  p.b * Math.sin(t),
  p.c * t,
];

export const curveVelocity = (p: PlanarCurve, t: number): V3 => [
  -p.a * Math.sin(t),
  p.b * Math.cos(t),
  p.c,
];

/** 速率 |r'(t)| —— 它在 t = 0 处最小、t = π/2 处最大，所以等参数点一头密一头疏 */
export const curveSpeed = (p: PlanarCurve, t: number): number => norm(curveVelocity(p, t));

/** 从 0 到 t 的弧长 */
export const curveArc = (p: PlanarCurve, t: number): number =>
  integrate((x) => curveSpeed(p, x), 0, t, 400);

export const curveTotal = (p: PlanarCurve): number => curveArc(p, p.tMax);

/**
 * 弧长反函数：给定弧长 s，找到参数 t。
 *
 * 弧长严格单调（速率始终 > 0），二分 40 步的分辨率远小于一个像素。
 */
export function curveParamAt(p: PlanarCurve, arc: number, total: number): number {
  const target = Math.min(Math.max(arc, 0), total);
  let lo = 0;
  let hi = p.tMax;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (curveArc(p, mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 沿曲线均匀采样（按参数） */
export function curveSamples(p: PlanarCurve, count = 260): V3[] {
  return Array.from({ length: count + 1 }, (_, i) => curvePoint(p, (p.tMax * i) / count));
}

// ── 螺旋线：紧标架有闭式解 ───────────────────────────────────────

export interface Helix {
  a: number;
  b: number;
  /** 参数区间 */
  from: number;
  to: number;
}

export const HELIX: Helix = { a: 1.15, b: 0.42, from: 0, to: 5.6 };

export const helixPoint = (h: Helix, u: number): V3 => [
  h.a * Math.cos(u),
  h.a * Math.sin(u),
  h.b * u,
];

/** 速率 |r'| = √(a² + b²)，与 u 无关 —— 螺旋线的参数是弧长的线性函数 */
export const helixSpeed = (h: Helix): number => Math.hypot(h.a, h.b);

export const helixTangent = (h: Helix, u: number): V3 => [
  (-h.a * Math.sin(u)) / helixSpeed(h),
  (h.a * Math.cos(u)) / helixSpeed(h),
  h.b / helixSpeed(h),
];

export const helixNormal = (u: number): V3 => [-Math.cos(u), -Math.sin(u), 0];

export const helixBinormal = (h: Helix, u: number): V3 => [
  (h.b * Math.sin(u)) / helixSpeed(h),
  (-h.b * Math.cos(u)) / helixSpeed(h),
  h.a / helixSpeed(h),
];

/** κ = a / (a² + b²) */
export const helixCurvature = (h: Helix): number => h.a / (h.a * h.a + h.b * h.b);

/** τ = b / (a² + b²) */
export const helixTorsion = (h: Helix): number => h.b / (h.a * h.a + h.b * h.b);

export function helixSamples(h: Helix, count = 240): V3[] {
  return Array.from({ length: count + 1 }, (_, i) =>
    helixPoint(h, h.from + ((h.to - h.from) * i) / count),
  );
}

/**
 * 密切圆（曲率圆）的一段弧：在 P 点与曲线二阶相切。
 *
 * 圆心 = P + N/κ，半径 = 1/κ，整段落在 T、N 张成的密切平面里。
 * 参数式 P + (1/κ)[(1−cos φ)N + sin φ T]，φ=0 处正好回到 P。
 * 默认只画半圈 —— 画满一整圈会盖住曲线本身。
 */
export function osculatingArc(h: Helix, u: number, span = Math.PI, count = 48): V3[] {
  const k = helixCurvature(h);
  const r = 1 / k;
  const p = helixPoint(h, u);
  const t = helixTangent(h, u);
  const n = helixNormal(u);
  return Array.from({ length: count + 1 }, (_, i) => {
    const phi = (span * i) / count;
    const along = r * (1 - Math.cos(phi));
    const turn = r * Math.sin(phi);
    return add(p, add(scale(n, along), scale(t, turn)));
  });
}

/** 密切平面上的一个正方形片，四条角点在 P ± L·T ± L·N */
export function frameSquare(p: V3, t: V3, n: V3, half: number): V3[] {
  const a = add(scale(t, half), scale(n, half));
  const b = add(scale(t, -half), scale(n, half));
  const c = add(scale(t, -half), scale(n, -half));
  const d = add(scale(t, half), scale(n, -half));
  return [add(p, a), add(p, b), add(p, c), add(p, d)];
}