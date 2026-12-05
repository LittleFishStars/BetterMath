/**
 * 复幂级数与收敛半径 · 纯数学
 *
 * Σ a_n z^n 的收敛半径 R = 1 / limsup |a_n|^{1/n}。
 *
 * ① a_n = 1：R = 1，|z| < 1 时和为 1/(1 − z)。
 * ② a_n = 1/n!：|a_n|^{1/n} → 0，R = ∞，整函数。
 * ③ a_n = n!：|a_n|^{1/n} → ∞，R = 0，只在 z = 0 收敛。
 * ④ a_n = 2^{−n}：|a_n|^{1/n} = 1/2，R = 2。
 * ⑤ a_n = 1/n²：|a_n|^{1/n} → 1，R = 1。
 *
 * 收敛圆内处处绝对收敛，圆外处处发散 —— 圆上的点不说明问题。
 *
 * 不碰 DOM。
 */

import type { C } from '../ca-mobius/math';
import { absC, cplx, scaleC } from '../ca-mobius/math';

export interface Series {
  readonly key: string;
  readonly label: string;
  /** 通项的 TeX */
  readonly tex: string;
  /** 第 n 项系数 a_n（n 从 0 起） */
  readonly coefficient: (n: number) => number;
  /** 收敛半径；Infinity 表示整函数，0 表示只在原点收敛 */
  readonly radius: number;
  readonly note: string;
}

const factorial = (n: number): number => {
  let out = 1;
  for (let i = 2; i <= n; i += 1) out *= i;
  return out;
};

export const SERIES: readonly Series[] = [
  {
    key: 'geometric',
    label: '等比级数',
    tex: '\\sum z^n',
    coefficient: () => 1,
    radius: 1,
    note: '和是 $\\dfrac{1}{1-z}$',
  },
  {
    key: 'invSquare',
    label: '倒数平方',
    tex: '\\sum \\dfrac{z^n}{n^2}',
    coefficient: (n) => (n === 0 ? 1 : 1 / (n * n)),
    radius: 1,
    note: '收敛半径同样是 1',
  },
  {
    key: 'half',
    label: '公比一半',
    tex: '\\sum \\dfrac{z^n}{2^n}',
    coefficient: (n) => 1 / 2 ** n,
    radius: 2,
    note: '圆更大：$R = 2$',
  },
  {
    key: 'exp',
    label: '指数级数',
    tex: '\\sum \\dfrac{z^n}{n!}',
    coefficient: (n) => 1 / factorial(n),
    radius: Number.POSITIVE_INFINITY,
    note: '收敛半径无穷：整函数 $e^z$',
  },
  {
    key: 'factorial',
    label: '阶乘级数',
    tex: '\\sum n!\\,z^n',
    coefficient: (n) => factorial(n),
    radius: 0,
    note: '收敛半径为零：只在 $z=0$ 收敛',
  },
];

export const byKey = (key: string): Series => SERIES.find((s) => s.key === key) ?? SERIES[0];

/** 第 N 项部分和 S_N(z) = Σ_{n<N} a_n z^n */
export function partialSum(series: Series, z: C, terms: number): C {
  let re = 0;
  let im = 0;
  let pr = 1;
  let pi = 0;
  for (let n = 0; n < terms; n += 1) {
    const a = series.coefficient(n);
    if (!Number.isFinite(a)) break;
    re += a * pr;
    im += a * pi;
    const nr = pr * z.re - pi * z.im;
    const ni = pr * z.im + pi * z.re;
    pr = nr;
    pi = ni;
    if (Math.hypot(pr, pi) > 1e12) break;
  }
  return cplx(re, im);
}

/** 部分和在圆周 |z| = r 上取最大模 */
export function maxModulusOnCircle(series: Series, r: number, terms: number, samples = 48): number {
  let best = 0;
  for (let k = 0; k < samples; k += 1) {
    const theta = (k / samples) * Math.PI * 2;
    const z = scaleC(cplx(Math.cos(theta), Math.sin(theta)), r);
    const value = absC(partialSum(series, z, terms));
    if (Number.isFinite(value) && value > best) best = value;
  }
  return best;
}

/** 最后一项的模 |a_{N−1} z^{N−1}|，用来看「还差多少」 */
export function lastTermModulus(series: Series, z: C, terms: number): number {
  const n = Math.max(0, terms - 1);
  const a = Math.abs(series.coefficient(n));
  if (!Number.isFinite(a)) return Number.POSITIVE_INFINITY;
  return a * absC(z) ** n;
}

/** 通项是否趋于 0 */
export function termsGoToZero(series: Series, z: C, terms = 60): boolean {
  const last = lastTermModulus(series, z, terms);
  return Number.isFinite(last) && last < 1e-6;
}

/** limsup |a_n|^{1/n} 的数值近似 */
export function limsupEstimate(series: Series, terms = 40): number {
  let best = 0;
  for (let n = 1; n < terms; n += 1) {
    const a = Math.abs(series.coefficient(n));
    if (!Number.isFinite(a) || a <= 0) continue;
    const root = a ** (1 / n);
    if (root > best) best = root;
  }
  return best;
}

/** 收敛圆盘内的一点 */
export const pointAt = (r: number, theta: number): C =>
  scaleC(cplx(Math.cos(theta), Math.sin(theta)), r);

/** 半径的显示文本 */
export function radiusLabel(radius: number): string {
  if (!Number.isFinite(radius)) return '∞';
  if (radius === 0) return '0';
  return String(Number(radius.toFixed(2)));
}

export const fmtComplex = (z: C, digits = 2): string => {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const re = Number(z.re.toFixed(digits));
  const im = Number(z.im.toFixed(digits));
  if (Math.abs(im) < 1e-9) return `${re}`;
  const sign = im < 0 ? '−' : '+';
  return `${re} ${sign} ${Math.abs(im)}i`;
};
