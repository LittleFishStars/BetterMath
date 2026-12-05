/**
 * 解析函数与 Cauchy-Riemann · 纯数学
 *
 * f(z) = u(x, y) + i v(x, y) 在某点可微 ⇔ u, v 在该点可微且满足 CR 方程
 *   u_x = v_y,   u_y = −v_x
 * 若偏导连续且 CR 成立，则 f 在该邻域解析。
 *
 * 两个例子：
 *   · f(z) = z² = (x²−y²) + i(2xy)：
 *     u_x = 2x, v_y = 2x；u_y = −2y, v_x = 2y —— CR 处处成立，解析。
 *     z² 把水平线与垂直线映成两族互相正交的抛物线（保角）。
 *   · f(z) = z̄ = x − i y：
 *     u_x = 1, v_y = −1 —— CR 处处不成立，处处不解析。
 *
 * 数值偏导用中心差分，便于在面板上「亲眼验算」CR。
 */

export interface C {
  re: number;
  im: number;
}

export const cplx = (re: number, im: number): C => ({ re, im });

export type FnId = 'z2' | 'conj';

/** 复函数 f(z) = u + iv */
export function apply(f: FnId, z: C): C {
  const { re: x, im: y } = z;
  if (f === 'z2') return { re: x * x - y * y, im: 2 * x * y };
  return { re: x, im: -y }; // z̄
}

/** 解析的偏导（解析式），用于和数值差分对照 */
export function derivatives(f: FnId, z: C) {
  const { re: x, im: y } = z;
  if (f === 'z2') {
    return { ux: 2 * x, uy: -2 * y, vx: 2 * y, vy: 2 * x };
  }
  return { ux: 1, uy: 0, vx: 0, vy: -1 };
}

/** 中心差分算 u 对 x 的偏导 */
function diffUx(f: FnId, z: C, h = 1e-4): number {
  const p = apply(f, { re: z.re + h, im: z.im });
  const m = apply(f, { re: z.re - h, im: z.im });
  return (p.re - m.re) / (2 * h);
}
function diffUy(f: FnId, z: C, h = 1e-4): number {
  const p = apply(f, { re: z.re, im: z.im + h });
  const m = apply(f, { re: z.re, im: z.im - h });
  return (p.re - m.re) / (2 * h);
}
function diffVx(f: FnId, z: C, h = 1e-4): number {
  const p = apply(f, { re: z.re + h, im: z.im });
  const m = apply(f, { re: z.re - h, im: z.im });
  return (p.im - m.im) / (2 * h);
}
function diffVy(f: FnId, z: C, h = 1e-4): number {
  const p = apply(f, { re: z.re, im: z.im + h });
  const m = apply(f, { re: z.re, im: z.im - h });
  return (p.im - m.im) / (2 * h);
}

/** 数值偏导 */
export function numericDerivatives(f: FnId, z: C) {
  return { ux: diffUx(f, z), uy: diffUy(f, z), vx: diffVx(f, z), vy: diffVy(f, z) };
}

/** CR 残差：|u_x − v_y| + |u_y + v_x|。解析处应为 0 */
export function crResidual(f: FnId, z: C): number {
  const d = numericDerivatives(f, z);
  return Math.abs(d.ux - d.vy) + Math.abs(d.uy + d.vx);
}

/** 采样 z 平面里的一条竖线 x = c（y ∈ [−L, L]） */
export function sampleVertical(c: number, L = 1.2, steps = 80): C[] {
  const out: C[] = [];
  for (let i = 0; i <= steps; i += 1) {
    out.push({ re: c, im: -L + (2 * L * i) / steps });
  }
  return out;
}

/** 采样 z 平面里的一条横线 y = c（x ∈ [−L, L]） */
export function sampleHorizontal(c: number, L = 1.2, steps = 80): C[] {
  const out: C[] = [];
  for (let i = 0; i <= steps; i += 1) {
    out.push({ re: -L + (2 * L * i) / steps, im: c });
  }
  return out;
}

/** z² 在原点以外保角（放大角 2 倍，保持正交） */
export function isConformal(z: C): boolean {
  return Math.hypot(z.re, z.im) > 1e-9;
}
