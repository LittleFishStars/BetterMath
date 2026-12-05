/**
 * 复变函数与极限连续 · 纯数学
 *
 * 映射 w = f(z) 的几何：把 z 平面上的点和曲线映到 w 平面。
 * 这里用幂函数 f(z) = z^n（n 为整数）作例子：
 *   · 极坐标下 z = r e^{iθ} ⟹ w = r^n e^{i n θ}：
 *     模变成 n 次幂，辐角放大 n 倍。
 *   · 圆 |z| = ρ 映成圆 |w| = ρ^n。
 *   · 从原点出发的射线 θ = const 映成射线 nθ = const。
 *
 * 连续：|z − z₀| 小 ⟹ |f(z) − f(z₀)| 小；映射把邻近点仍送到邻近点，
 * 网格在像平面里不会撕开（本页用「小圆映成小圆」演示）。
 */

export interface C {
  re: number;
  im: number;
}

export const cplx = (re: number, im: number): C => ({ re, im });

/** 复数乘法 */
export function mul(a: C, b: C): C {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

/** 复数加法 */
export function add(a: C, b: C): C {
  return { re: a.re + b.re, im: a.im + b.im };
}

/** 模 */
export const absC = (z: C): number => Math.hypot(z.re, z.im);

/**
 * 幂函数 z^n（n 为非负整数）。用 De Moivre：r^n(cos nθ + i sin nθ)，
 * 比反复乘法稳定，且整数幂没有分支问题。
 */
export function powC(z: C, n: number): C {
  const r = Math.hypot(z.re, z.im);
  const θ = Math.atan2(z.im, z.re);
  const rn = r ** n;
  return { re: rn * Math.cos(n * θ), im: rn * Math.sin(n * θ) };
}

/** 单位圆上角度 θ 的点 */
export const onCircle = (θ: number, radius = 1): C => ({
  re: radius * Math.cos(θ),
  im: radius * Math.sin(θ),
});

/** 采样圆 |z| = radius 的边界（闭合，首尾点相同） */
export function sampleCircle(radius: number, steps = 96): C[] {
  const out: C[] = [];
  for (let i = 0; i <= steps; i += 1) {
    out.push(onCircle((2 * Math.PI * i) / steps, radius));
  }
  return out;
}

/** 采样从原点出发、角度 θ 的射线（半径 0..rMax） */
export function sampleRay(θ: number, rMax: number, steps = 40): C[] {
  const out: C[] = [];
  for (let i = 0; i <= steps; i += 1) {
    out.push(onCircle(θ, (rMax * i) / steps));
  }
  return out;
}

/** 把一串点过映射 f */
export function mapPoints(points: readonly C[], f: (z: C) => C): C[] {
  return points.map(f);
}

/** z 平面里一小段位移经过映射后的放大率（局部伸缩），用于「连续」幕 */
export function localScale(z: C, n: number): number {
  return n * Math.max(Math.hypot(z.re, z.im) ** (n - 1), 0);
}
