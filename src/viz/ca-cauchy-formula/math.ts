/**
 * Cauchy 积分公式 · 纯数学
 *
 * f(a) = (1/2πi) ∮_C f(z)/(z − a) dz，a 在 C 内部。
 *
 * 直觉：围道上的每一个 f(z) 都按 1/(z − a) 加权投票，
 * 权重恰好让它们平均成 a 处的那一个值 —— 内部的值是被边界「传进来」的。
 *
 * ① f(z) = z² + 1 取 a = 0.5 + 0.5i：f(a) = (0.5+0.5i)² + 1 = 1 + 0.5i。
 *    数值 ∮ f/(z−a) dz 应给出 2πi·f(a)。
 * ② a 移到围道外：被积函数在围道内全纯，积分为 0。
 * ③ 高阶：∮ f(z)/(z−a)² dz = 2πi·f'(a)。
 *
 * 不碰 DOM。
 */

import type { C } from '../ca-mobius/math';
import { absC, add, cplx, div, mul, scaleC, sub } from '../ca-mobius/math';

export interface Fn {
  readonly key: 'poly' | 'exp';
  readonly label: string;
  readonly tex: string;
  readonly f: (z: C) => C;
  readonly df: (z: C) => C;
}

/** f(z) = z² + 1 */
export const poly: Fn = {
  key: 'poly',
  label: '平方加一',
  tex: 'z^2 + 1',
  f: (z) => ({ re: z.re * z.re - z.im * z.im + 1, im: 2 * z.re * z.im }),
  df: (z) => ({ re: 2 * z.re, im: 2 * z.im }),
};

/** f(z) = e^z */
export const exp: Fn = {
  key: 'exp',
  label: '指数',
  tex: 'e^z',
  f: (z) => {
    const r = Math.exp(z.re);
    return { re: r * Math.cos(z.im), im: r * Math.sin(z.im) };
  },
  df: (z) => {
    const r = Math.exp(z.re);
    return { re: r * Math.cos(z.im), im: r * Math.sin(z.im) };
  },
};

export const FUNCTIONS: readonly Fn[] = [poly, exp];
export const byKey = (key: Fn['key']): Fn => (key === 'exp' ? exp : poly);

export interface Contour {
  readonly center: C;
  readonly radius: number;
}

export const onContour = (contour: Contour, theta: number): C =>
  add(contour.center, scaleC(cplx(Math.cos(theta), Math.sin(theta)), contour.radius));

export function contourSamples(contour: Contour, steps = 200): C[] {
  return Array.from({ length: steps + 1 }, (_, i) => onContour(contour, (i / steps) * Math.PI * 2));
}

export const inside = (contour: Contour, a: C): boolean =>
  absC(sub(a, contour.center)) < contour.radius - 1e-9;

/** ∮ f(z)/(z − a) dz 的数值值（梯形法） */
export function cauchyIntegral(contour: Contour, fn: Fn, a: C, steps = 720): C {
  let sumRe = 0;
  let sumIm = 0;
  for (let i = 0; i < steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const z = onContour(contour, theta);
    const dz = mul(cplx(0, 1), sub(z, contour.center));
    const den = sub(z, a);
    if (absC(den) < 1e-9) return cplx(Number.NaN);
    const value = fn.f(z);
    if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) return cplx(Number.NaN);
    const term = mul(div(value, den), dz);
    sumRe += term.re;
    sumIm += term.im;
  }
  const dt = (Math.PI * 2) / steps;
  return cplx(sumRe * dt, sumIm * dt);
}

/** 公式给出的值：围道内为 f(a)，围道外为 0 */
export function formulaValue(contour: Contour, fn: Fn, a: C): C {
  return inside(contour, a) ? fn.f(a) : cplx(0);
}

/** 未除 2πi 的原始围道积分 2πi·f(a) */
export function rawIntegral(contour: Contour, fn: Fn, a: C): C {
  return inside(contour, a) ? mul(cplx(0, 2 * Math.PI), fn.f(a)) : cplx(0);
}

/** 把 a 夹在围道内（拖拽时用，留边距避免落在围道上） */
export function clampInside(contour: Contour, a: C, margin = 0.08): C {
  const offset = sub(a, contour.center);
  const dist = absC(offset);
  const limit = contour.radius * (1 - margin);
  if (dist <= limit) return a;
  return add(contour.center, scaleC(offset, limit / (dist || 1)));
}

/** 围道上按 1/|z − a| 的权重，用来说明「谁说了算」 */
export function weightAlong(contour: Contour, a: C, samples = 120): number[] {
  return Array.from({ length: samples }, (_, i) => {
    const z = onContour(contour, (i / samples) * Math.PI * 2);
    const d = absC(sub(z, a));
    return d < 1e-9 ? 1 : 1 / d;
  });
}

/** 加权平均 Σ w_k f(z_k)/Σ w_k，逼近 f(a) */
export function weightedAverage(contour: Contour, fn: Fn, a: C, steps = 720): C {
  let num = cplx(0);
  let den = 0;
  for (let i = 0; i < steps; i += 1) {
    const z = onContour(contour, (i / steps) * Math.PI * 2);
    const d = absC(sub(z, a));
    if (d < 1e-6) continue;
    const w = 1 / d;
    num = add(num, scaleC(fn.f(z), w));
    den += w;
  }
  return den > 0 ? scaleC(num, 1 / den) : cplx(Number.NaN);
}

export const fmtComplex = (z: C, digits = 2): string => {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const re = Number(z.re.toFixed(digits));
  const im = Number(z.im.toFixed(digits));
  if (Math.abs(im) < 1e-9) return `${re}`;
  const sign = im < 0 ? '−' : '+';
  return `${re} ${sign} ${Math.abs(im)}i`;
};
