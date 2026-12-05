/**
 * 初等复变函数 · 纯数学
 *
 * · 指数：e^z = e^x (cos y + i sin y)，以 2πi 为周期：e^{z+2πi} = e^z。
 *   竖直线 x=c 映成圆 |w| = e^c；水平线 y=c 映成射线 arg w = c。
 * · 对数（多值）：log z = ln|z| + i(Arg z + 2πk)，k ∈ ℤ。
 *   主值 Log z = ln|z| + i Arg z，Arg z ∈ (−π, π]，负实轴是割线。
 * · 幂（多值）：z^a = exp(a log z)，主支用主值 Log。
 */

export interface C {
  re: number;
  im: number;
}

/** 指数 e^z = e^x(cos y + i sin y) */
export function expC(z: C): C {
  const e = Math.exp(z.re);
  return { re: e * Math.cos(z.im), im: e * Math.sin(z.im) };
}

/** 辐角主值 ∈ (−π, π] */
export function argC(z: C): number {
  const θ = Math.atan2(z.im, z.re);
  return θ <= -Math.PI + 1e-12 ? Math.PI : θ;
}

/** 模 */
export const absC = (z: C): number => Math.hypot(z.re, z.im);

/** 对数主值 Log z = ln|z| + i Arg z */
export function logPrincipal(z: C): C {
  return { re: Math.log(Math.hypot(z.re, z.im)), im: argC(z) };
}

/** 第 k 个对数值：Log z + 2πki */
export function logBranch(z: C, k: number): C {
  const L = logPrincipal(z);
  return { re: L.re, im: L.im + 2 * Math.PI * k };
}

/** 幂主值 z^a = exp(a Log z)（a 为实数） */
export function powPrincipal(z: C, a: number): C {
  const L = logPrincipal(z);
  return expC({ re: a * L.re, im: a * L.im });
}

/** 竖直线 x = c 的参数点（y 从 -π 到 π） */
export function verticalLine(c: number, steps = 96): C[] {
  const out: C[] = [];
  for (let i = 0; i <= steps; i += 1) {
    out.push({ re: c, im: -Math.PI + (2 * Math.PI * i) / steps });
  }
  return out;
}

/** 水平线 y = c 的参数点（x 从 xMin 到 xMax） */
export function horizontalLine(c: number, xMin = -1, xMax = 1, steps = 80): C[] {
  const out: C[] = [];
  for (let i = 0; i <= steps; i += 1) {
    out.push({ re: xMin + ((xMax - xMin) * i) / steps, im: c });
  }
  return out;
}

/** 采样一个圆 |z| = r（负实轴处留一个断点用于画割线） */
export function sampleCircle(r: number, steps = 160): C[] {
  const out: C[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const θ = -Math.PI + (2 * Math.PI * i) / steps;
    out.push({ re: r * Math.cos(θ), im: r * Math.sin(θ) });
  }
  return out;
}

/** 把一串点过映射 */
export function mapPoints(points: readonly C[], f: (z: C) => C): C[] {
  return points.map(f);
}
