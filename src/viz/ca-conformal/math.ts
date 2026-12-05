/**
 * 保角映射 · 纯数学
 *
 * f 在 z₀ 解析且 f'(z₀) ≠ 0 ⇔ f 在 z₀ 保角（把任意两条曲线的夹角原样搬过去）。
 *
 * ① f(z) = z²：f'(z) = 2z。除原点外处处保角；原点把角翻倍
 *    （z = re^{iθ} ↦ r²e^{2iθ}）—— 这正是「导数等于零处不保角」的直观证据。
 * ② f(z) = e^z：f'(z) = e^z 处处非零，所以处处保角；竖线映成圆、横线映成射线。
 *
 * 判据：f'(z₀) = |f'|e^{iφ} 是一次「旋转 + 伸缩」，
 * 两条切向量的夹角 arg(f'v₁) − arg(f'v₂) = arg v₁ − arg v₂，与 φ 无关。
 *
 * 不碰 DOM。
 */

import type { C } from '../ca-mobius/math';
import { absC, add, argC, cplx, mul, scaleC, sub } from '../ca-mobius/math';

export interface Fn {
  readonly key: 'square' | 'exp';
  readonly label: string;
  readonly tex: string;
  /** 导数是否处处非零 */
  readonly entire: boolean;
  readonly f: (z: C) => C;
  readonly df: (z: C) => C;
}

/** f(z) = z²，(x+iy)² = (x²−y²) + 2ixy */
export const square: Fn = {
  key: 'square',
  label: '平方',
  tex: 'z^2',
  entire: false,
  f: (z) => ({ re: z.re * z.re - z.im * z.im, im: 2 * z.re * z.im }),
  df: (z) => ({ re: 2 * z.re, im: 2 * z.im }),
};

/** f(z) = e^z = e^x(cos y + i sin y) */
export const exp: Fn = {
  key: 'exp',
  label: '指数',
  tex: 'e^z',
  entire: true,
  f: (z) => {
    const r = Math.exp(z.re);
    return { re: r * Math.cos(z.im), im: r * Math.sin(z.im) };
  },
  df: (z) => {
    const r = Math.exp(z.re);
    return { re: r * Math.cos(z.im), im: r * Math.sin(z.im) };
  },
};

export const FUNCTIONS: readonly Fn[] = [square, exp];
export const byKey = (key: Fn['key']): Fn => (key === 'exp' ? exp : square);

/** 竖直线 Re z = a 的参数点 */
export const verticalLine = (a: number, from: number, to: number, steps = 60): C[] =>
  Array.from({ length: steps + 1 }, (_, i) => cplx(a, from + ((to - from) * i) / steps));

/** 水平线 Im z = b 的参数点 */
export const horizontalLine = (b: number, from: number, to: number, steps = 60): C[] =>
  Array.from({ length: steps + 1 }, (_, i) => cplx(from + ((to - from) * i) / steps, b));

/** 把曲线映过去；模过大或非有限时断开 */
export function mapCurve(fn: Fn, points: readonly C[]): Array<C | null> {
  return points.map((z) => {
    const w = fn.f(z);
    if (!Number.isFinite(w.re) || !Number.isFinite(w.im) || absC(w) > 40) return null;
    return w;
  });
}

/** 两条切向量的夹角（弧度，∈ [0, π/2]） */
export function angleBetween(v1: C, v2: C): number {
  const dot = v1.re * v2.re + v1.im * v2.im;
  const n1 = absC(v1);
  const n2 = absC(v2);
  if (n1 < 1e-12 || n2 < 1e-12) return 0;
  return Math.acos(Math.min(1, Math.max(-1, dot / (n1 * n2))));
}

/**
 * 在 p 处取沿实轴、沿虚轴的两个方向，映射前后的夹角对照。
 * scale 是局部伸缩倍数 |f'(p)|。
 */
export function gridAngles(fn: Fn, p: C): { before: number; after: number; scale: number } {
  const v1 = cplx(1, 0);
  const v2 = cplx(0, 1);
  const d = fn.df(p);
  return {
    before: angleBetween(v1, v2),
    after: angleBetween(mul(d, v1), mul(d, v2)),
    scale: absC(d),
  };
}

/** 交点处「角度被放大几倍」：z² 在原点为 2，其余为 1 */
export function angleMultiplier(fn: Fn, p: C): number {
  return absC(p) < 1e-9 && fn.key === 'square' ? 2 : 1;
}

/** 网格线族的像：竖线 x = a_i 与横线 y = b_j */
export function gridImages(
  fn: Fn,
  xs: readonly number[],
  ys: readonly number[],
  from: number,
  to: number,
): { verticals: Array<Array<C | null>>; horizontals: Array<Array<C | null>> } {
  return {
    verticals: xs.map((a) => mapCurve(fn, verticalLine(a, from, to))),
    horizontals: ys.map((b) => mapCurve(fn, horizontalLine(b, from, to))),
  };
}

/** 保角判据的读数：f'(p) 的模与辐角 */
export function derivativeInfo(fn: Fn, p: C): { modulus: number; argument: number } {
  const d = fn.df(p);
  return { modulus: absC(d), argument: argC(d) };
}

/** 极坐标下 z² 的角度：arg(z²) = 2 arg z */
export const doubledAngle = (theta: number): number => 2 * theta;

/** 两点是否足够接近 */
export const near = (a: C, b: C, eps = 1e-6): boolean => absC(sub(a, b)) < eps;

/** 点集的中心（图形层定位用） */
export const centerOf = (points: readonly C[]): C => {
  if (points.length === 0) return cplx(0);
  return scaleC(points.reduce((acc, p) => add(acc, p), cplx(0)), 1 / points.length);
};

/** 单位圆盘在 z² 下的像半径 */
export const squaredDiskRadius = (r: number): number => r * r;
