/**
 * Hodge 星与拉普拉斯 · 纯数学
 *
 * 一句话：星算子 $\\star$ 把 $k$-形式送到 $n-k$-形式，它把「垂直于 $v$ 的密度」
 * 换成「平行于 $v$ 的量」，于是 $\\omega\\wedge\\star\\omega=|\\omega|^2\\,\\mathrm{vol}$；
 * 而 $\\delta=-\\star d\\star$ 是 $d$ 的伴随，$d$ 与 $\\delta$ 拼出拉普拉斯
 * $\\Delta=d\\delta+\delta d$。
 *
 * 第一节（平面 $n=2$）：$\\star\\omega$ 就是 $\\omega$ 转 $90°$；
 * 两维是特殊情形：$k=1$ 时 $n-k=k$，星算子把它送回自己，而且 $\\star\\star=-1$。
 *
 * 第二节（环面 $T^2$）：环面上本征函数 $\\sin(mu)\sin(nv)$ 满足
 * $\\Delta_H f=\\lambda f$，$\\lambda=m^2/R^2+n^2/r^2$ —— 本征值只由整数 $m,n$ 决定。
 *
 * 只放公式，不碰 DOM。
 */

// ── 平面上的 1-形式 ────────────────────────────────────────
// ω = a dx + b dy。平面 n=2，定向取 dx∧dy。

export interface OneForm {
  a: number;
  b: number;
}

/** 星：⋆(a dx + b dy) = −b dx + a dy，即 (a,b) 绕原点转 +90° */
export const star = (w: OneForm): OneForm => ({ a: -w.b, b: w.a });

/** 星两次：(a,b) → (−b,a) → (−a,−b) */
export const starStar = (w: OneForm): OneForm => ({ a: -w.a, b: -w.b });

/** ω∧⋆ω = |ω|² dx∧dy 的系数 */
export const wedgeCoefficient = (w: OneForm): number => w.a * w.a + w.b * w.b;

/** 1-形式的长度 |ω| = √(a²+b²) */
export const norm = (w: OneForm): number => Math.hypot(w.a, w.b);

/** 等值线间距：势函数 f=ax+by 的等值线每隔 1/|ω| 一条 */
export const levelSpacing = (w: OneForm): number => 1 / Math.hypot(w.a, w.b);

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * 等值线 a·x + b·y = c 落在方框内的那一段。
 *
 * 法向 n=(a,b)/|ω|，方向 t̂=(−b,a)/|ω|；线是「距原点 d=c/|ω|、法向为 n 的直线」。
 * 用四个边约束求 t 的范围，取端点连成线段；没有交点时返回 null。
 */
export function levelSegment(
  w: OneForm,
  c: number,
  box: Box,
): [[number, number], [number, number]] | null {
  const s = norm(w);
  if (!(s > 1e-9)) return null;
  const nx = w.a / s;
  const ny = w.b / s;
  const tx = -w.b / s;
  const ty = w.a / s;
  const d = c / s;

  let tMin = -Infinity;
  let tMax = Infinity;
  const clamp = (lo: number, hi: number): void => {
    if (tMin < lo) tMin = lo;
    if (tMax > hi) tMax = hi;
  };

  if (Math.abs(tx) > 1e-12) {
    const lo = (box.x0 - d * nx) / tx;
    const hi = (box.x1 - d * nx) / tx;
    clamp(Math.min(lo, hi), Math.max(lo, hi));
  }
  if (Math.abs(ty) > 1e-12) {
    const lo = (box.y0 - d * ny) / ty;
    const hi = (box.y1 - d * ny) / ty;
    clamp(Math.min(lo, hi), Math.max(lo, hi));
  }
  if (!(tMin < tMax)) return null;
  const p0: [number, number] = [d * nx + tMin * tx, d * ny + tMin * ty];
  const p1: [number, number] = [d * nx + tMax * tx, d * ny + tMax * ty];
  return [p0, p1];
}

// ── 环面 T² ───────────────────────────────────────────────
// 参数化：((R + r cos v) cos u, (R + r cos v) sin u, r sin v)。
// 诱导度量是 R²du² + r²dv²，所以 Laplace–Beltrami 是 (1/R²)∂²_u + (1/r²)∂²_v。

export const torusPoint = (u: number, v: number, R: number, r: number): V3 => [
  (R + r * Math.cos(v)) * Math.cos(u),
  (R + r * Math.cos(v)) * Math.sin(u),
  r * Math.sin(v),
];

export type V3 = readonly [number, number, number];

/** 本征函数 f = sin(mu)·sin(nv)，其中 m,n 是整数、α 是相位 */
export const eigenFunction = (
  m: number,
  n: number,
  u: number,
  v: number,
  alpha = 0,
): number => Math.sin(m * u + alpha) * Math.sin(n * v);

/** 本征值 λ = m²/R² + n²/r² */
export const eigenvalue = (m: number, n: number, R: number, r: number): number =>
  (m * m) / (R * R) + (n * n) / (r * r);

/**
 * 环面上的 Laplace–Beltrami（数值，中心差分）。
 *
 * Δf = (1/R²)·∂²_u f + (1/r²)·∂²_v f；对本征函数应等于 −λ·f，
 * 于是 $\\Delta_H=d\\delta+\delta d$ 给出 $\\lambda f$（本征值取正）。
 */
export function torusLaplacian(
  f: (u: number, v: number) => number,
  u: number,
  v: number,
  R: number,
  r: number,
  h = 1e-4,
): number {
  const uu = (f(u + h, v) - 2 * f(u, v) + f(u - h, v)) / (h * h);
  const vv = (f(u, v + h) - 2 * f(u, v) + f(u, v - h)) / (h * h);
  return uu / (R * R) + vv / (r * r);
}

/** sin(mu) = 0 的位置：u = kπ/m，k=0..2m−1（k=0 与 k=2m 重合） */
export function nodalU(m: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < 2 * m; k += 1) out.push((Math.PI * k) / m);
  return out;
}

/** sin(nv) = 0 的位置 */
export function nodalV(n: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < 2 * n; k += 1) out.push((Math.PI * k) / n);
  return out;
}

/** 固定 u 的那条圈：u 方向不动，v 从 0 走到 2π */
export function lineOnTorus(u: number, R: number, r: number, count = 96): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= count; i += 1) out.push(torusPoint(u, (2 * Math.PI * i) / count, R, r));
  return out;
}

/** 固定 v 的那条圈：v 方向不动，u 从 0 走到 2π */
export function ringOnTorus(v: number, R: number, r: number, count = 120): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= count; i += 1) out.push(torusPoint((2 * Math.PI * i) / count, v, R, r));
  return out;
}
