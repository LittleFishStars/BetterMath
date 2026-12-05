/**
 * 复积分与 Cauchy 定理 · 纯数学
 *
 * ∫_C f dz = lim Σ f(ζ_k)(z_k − z_{k−1})，参数化后就是 ∫ f(γ(t)) γ'(t) dt。
 *
 * ① f(z) = 1/z 绕 |z| = 1 一圈：∮ dz/z = ∫₀^{2π} i dt = 2πi。
 *    圆不含原点时，1/z 在圆内全纯，积分变成 0 —— 起作用的是那个奇点。
 * ② f(z) = z² 绕任何闭曲线：原函数 z³/3 存在，端点相同，积分为 0。
 * ③ f(z) = z̄ 绕单位圆：∫ e^{−iθ}·i e^{iθ} dθ = 2πi，但它不解析 ——
 *    Cauchy 定理要的是「全纯」，不是「积分恰好为 0」。
 *
 * 数值积分用梯形法（闭曲线上周期函数，精度足够）。
 *
 * 不碰 DOM。
 */

import type { C } from '../ca-mobius/math';
import { absC, add, argC, cplx, div, mul, scaleC, sub } from '../ca-mobius/math';

export interface Fn {
  readonly key: 'inv' | 'square' | 'conj';
  readonly label: string;
  readonly tex: string;
  /** 是否在（去掉奇点后的）区域内全纯 */
  readonly holomorphic: boolean;
  readonly f: (z: C) => C;
}

/** f(z) = 1/z，在 0 处有奇点 */
export const inv: Fn = {
  key: 'inv',
  label: '倒数',
  tex: '\\dfrac{1}{z}',
  holomorphic: false,
  f: (z) => (absC(z) < 1e-12 ? cplx(Number.NaN) : div(cplx(1), z)),
};

/** f(z) = z²，整函数 */
export const square: Fn = {
  key: 'square',
  label: '平方',
  tex: 'z^2',
  holomorphic: true,
  f: (z) => ({ re: z.re * z.re - z.im * z.im, im: 2 * z.re * z.im }),
};

/** f(z) = z̄，处处不解析 */
export const conj: Fn = {
  key: 'conj',
  label: '共轭',
  tex: '\\bar z',
  holomorphic: false,
  f: (z) => ({ re: z.re, im: -z.im }),
};

export const FUNCTIONS: readonly Fn[] = [inv, square, conj];
export const byKey = (key: Fn['key']): Fn =>
  key === 'square' ? square : key === 'conj' ? conj : inv;

/** 圆围道：圆心 center、半径 radius */
export interface Contour {
  readonly center: C;
  readonly radius: number;
}

export const pointAt = (contour: Contour, theta: number): C =>
  add(contour.center, scaleC(cplx(Math.cos(theta), Math.sin(theta)), contour.radius));

/** 圆围道上的采样点 */
export function contourPoints(contour: Contour, steps = 200): C[] {
  return Array.from({ length: steps + 1 }, (_, i) => pointAt(contour, (i / steps) * Math.PI * 2));
}

/**
 * ∮_C f dz，梯形法。
 * γ(θ) = center + r e^{iθ}，γ'(θ) = i·r e^{iθ}。
 */
export function contourIntegral(contour: Contour, fn: Fn, steps = 720): C {
  let sumRe = 0;
  let sumIm = 0;
  for (let i = 0; i < steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const z = pointAt(contour, theta);
    const dz = mul(cplx(0, 1), sub(z, contour.center));
    const value = fn.f(z);
    if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) continue;
    const term = mul(value, dz);
    sumRe += term.re;
    sumIm += term.im;
  }
  const dt = (Math.PI * 2) / steps;
  return cplx(sumRe * dt, sumIm * dt);
}

/** 1/z 绕原点一圈的理论值 */
export const RESIDUE_AT_ORIGIN = cplx(0, 2 * Math.PI);

/** 圆是否围住点 */
export const encloses = (contour: Contour, point: C): boolean =>
  absC(sub(point, contour.center)) < contour.radius - 1e-9;

/** 1/z 的围道积分理论值：围住原点则 2πi，否则 0 */
export function expectedInv(contour: Contour): C {
  return encloses(contour, cplx(0)) ? RESIDUE_AT_ORIGIN : cplx(0);
}

/** 把围道切成 n 段，返回每段的贡献 f(中点)·Δz */
export interface Piece {
  readonly from: C;
  readonly to: C;
  readonly mid: C;
  readonly contribution: C;
}

export function riemannPieces(contour: Contour, fn: Fn, count: number): Piece[] {
  const pieces: Piece[] = [];
  for (let k = 0; k < count; k += 1) {
    const t0 = (k / count) * Math.PI * 2;
    const t1 = ((k + 1) / count) * Math.PI * 2;
    const from = pointAt(contour, t0);
    const to = pointAt(contour, t1);
    const mid = pointAt(contour, (t0 + t1) / 2);
    const value = fn.f(mid);
    const contribution =
      Number.isFinite(value.re) && Number.isFinite(value.im)
        ? mul(value, sub(to, from))
        : cplx(0);
    pieces.push({ from, to, mid, contribution });
  }
  return pieces;
}

export function sumPieces(pieces: readonly Piece[]): C {
  return pieces.reduce((acc, p) => add(acc, p.contribution), cplx(0));
}

/** 被积函数沿围道的模长分布 */
export function magnitudeAlong(contour: Contour, fn: Fn, samples = 120): number[] {
  return Array.from({ length: samples }, (_, i) => {
    const z = pointAt(contour, (i / samples) * Math.PI * 2);
    const v = fn.f(z);
    return Number.isFinite(v.re) && Number.isFinite(v.im) ? absC(v) : 0;
  });
}

export const fmtComplex = (z: C, digits = 2): string => {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const re = Number(z.re.toFixed(digits));
  const im = Number(z.im.toFixed(digits));
  if (Math.abs(im) < 1e-9) return `${re}`;
  const sign = im < 0 ? '−' : '+';
  return `${re} ${sign} ${Math.abs(im)}i`;
};

export const angleOf = (z: C): number => argC(z);
