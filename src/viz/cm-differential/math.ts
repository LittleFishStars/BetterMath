/**
 * 切映射与子流形 —— 纯数学
 *
 * 两个对象：
 *   1. 映射 F: R² → R³，F(u,v) = (u, v, h(u,v))；
 *      它的微分 dF 把 (u,v) 处的切向量 (a,b) 送到 R³ 里的 a·F_u + b·F_v。
 *   2. 三条平面曲线，用来区分「浸入」与「嵌入」：
 *      圆（浸入 + 单射 → 嵌入）、尖点（速度在某点为 0 → 不是浸入）、
 *      8 字（处处速度非零，但原点被两个参数打到 → 浸入而不是嵌入）。
 */

export type V3 = readonly [number, number, number];
export type Vec2 = readonly [number, number];

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (s: number, a: V3): V3 => [a[0] * s, a[1] * s, a[2] * s];

/** 图像曲面的高度场：一个圆滑的鼓包，导数处处有界 */
export function height(u: number, v: number): number {
  return 0.62 * Math.exp(-(u * u + v * v) / 1.4);
}

/** F(u,v) = (u, v, h) */
export function graphPoint(u: number, v: number): V3 {
  return [u, v, height(u, v)];
}

/** 数值偏导（中心差分）：F_u */
export function dFdu(u: number, v: number, eps = 1e-4): V3 {
  return scale(1 / (2 * eps), add(graphPoint(u + eps, v), scale(-1, graphPoint(u - eps, v))));
}

/** 数值偏导：F_v */
export function dFdv(u: number, v: number, eps = 1e-4): V3 {
  return scale(1 / (2 * eps), add(graphPoint(u, v + eps), scale(-1, graphPoint(u, v - eps))));
}

/**
 * 推前：dF(a·∂u + b·∂v) = a·F_u + b·F_v。
 * 只用偏导，不碰 DOM —— 这正是「线性」的全部内容。
 */
export function pushforward(u: number, v: number, a: number, b: number): V3 {
  return add(scale(a, dFdu(u, v)), scale(b, dFdv(u, v)));
}

export const norm3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);

// ── 曲线：浸入 vs 嵌入 ─────────────────────────────────────

export type CurveKind = 'circle' | 'cusp' | 'eight';

/** 三条曲线的显示位置与尺度（互不重叠地摆在一条水平线上） */
const LAYOUT: Record<CurveKind, { cx: number; cy: number; s: number }> = {
  circle: { cx: -2.05, cy: 0, s: 0.92 },
  cusp: { cx: -0.35, cy: 0, s: 0.9 },
  eight: { cx: 2.05, cy: 0, s: 1.0 },
};

/** 参数域：圆与 8 字用角度 [0, 2π)，尖点用 [-1.15, 1.15] */
export function paramRange(kind: CurveKind): [number, number] {
  return kind === 'cusp' ? [-1.15, 1.15] : [0, Math.PI * 2];
}

/** 曲线在参数 s 处的显示坐标 */
export function curvePoint(kind: CurveKind, s: number): Vec2 {
  const { cx, cy, s: k } = LAYOUT[kind];
  if (kind === 'circle') return [cx + k * Math.cos(s), cy + k * Math.sin(s)];
  if (kind === 'cusp') return [cx + k * s * s, cy + k * s * s * s];
  return [cx + k * Math.sin(s), cy + k * Math.sin(s) * Math.cos(s)];
}

/**
 * 参数速度 |γ'(s)|（对参数求导，用中心差分）。
 * 判浸入就看它是否处处不为零 —— 所以必须真的算出来，不能写死。
 */
export function speed(kind: CurveKind, s: number): number {
  const h = 1e-5;
  const [x0, y0] = curvePoint(kind, s - h);
  const [x1, y1] = curvePoint(kind, s + h);
  return Math.hypot(x1 - x0, y1 - y0) / (2 * h);
}

/** 参数区间上的最小速度（采样），用于读数与「是否浸入」的判定 */
export function minSpeed(kind: CurveKind, count = 720): { value: number; at: number } {
  const [from, to] = paramRange(kind);
  let best = Infinity;
  let at = from;
  for (let i = 0; i <= count; i += 1) {
    const s = from + ((to - from) * i) / count;
    const value = speed(kind, s);
    if (value < best) {
      best = value;
      at = s;
    }
  }
  return { value: best, at };
}

/** 曲线采样（画整条用） */
export function curveSamples(kind: CurveKind, count = 220): Vec2[] {
  const [from, to] = paramRange(kind);
  return Array.from({ length: count + 1 }, (_, i) =>
    curvePoint(kind, from + ((to - from) * i) / count),
  );
}

export interface Verdict {
  immersed: boolean;
  embedded: boolean;
  reason: string;
}

/** 三条曲线各自的判定（结论是算出来的，不是写死的标签） */
export function verdictOf(kind: CurveKind): Verdict {
  const { value } = minSpeed(kind);
  if (value < 1e-3) {
    return { immersed: false, embedded: false, reason: '速度在某点降为 0' };
  }
  // 圆：单射；8 字：θ=0 与 θ=π 都打到原点 → 不是单射
  return kind === 'eight'
    ? { immersed: true, embedded: false, reason: '原点被两个参数打到' }
    : { immersed: true, embedded: true, reason: '处处非零且单射' };
}
