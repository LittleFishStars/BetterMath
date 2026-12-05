/**
 * 复平面与复数几何
 *
 * 复数 z = x + iy 的两种表示：
 *   · 代数式：z = x + iy
 *   · 极坐标：z = r(cos θ + i·sin θ) = r·e^{iθ}
 *
 * 模 |z| = r，辐角 Arg z = θ，主值取在 (−π, π]。
 *
 * 单位根：z^n = 1 的 n 个解
 *   z_k = e^{2πik/n},  k = 0, 1, …, n−1
 * 恰好是单位圆上的正 n 边形顶点，相邻两个的辐角相差 2π/n。
 */

export interface C {
  re: number;
  im: number;
}

/** 由实部、虚部构造复数 */
export const cplx = (re: number, im: number): C => ({ re, im });

/** 模 */
export const absC = (z: C): number => Math.hypot(z.re, z.im);

/**
 * 辐角主值，落在 (−π, π]。
 *
 * atan2 对负实轴上的点（虚部为 −0）会返回 −π；主值约定把 −π 归到 +π，
 * 这样从上方与下方逼近负实轴时，辐角的跳变位置统一在负实轴。
 */
export const argC = (z: C): number => {
  const θ = Math.atan2(z.im, z.re);
  return θ <= -Math.PI + 1e-12 ? Math.PI : θ;
};

/** 极坐标 → 直角坐标：r·e^{iθ} */
export function polar(r: number, θ: number): C {
  return { re: r * Math.cos(θ), im: r * Math.sin(θ) };
}

/** Euler 公式：e^{iθ} = cos θ + i·sin θ */
export function euler(θ: number): C {
  return { re: Math.cos(θ), im: Math.sin(θ) };
}

/** z^n = 1 的 n 个根，按辐角从小到大排列 */
export function rootsOfUnity(n: number): C[] {
  const out: C[] = [];
  for (let k = 0; k < n; k += 1) {
    out.push(polar(1, (2 * Math.PI * k) / n));
  }
  return out;
}

/**
 * 角度格式化：接近 π 的整数倍或半整数倍时用 π 表示，否则保留两位小数。
 * 只用于读数与滑杆刻度，不参与计算。
 */
export function fmtAngle(θ: number): string {
  const unit = Math.PI / 2;
  const q = θ / unit;
  const near = (v: number): boolean => Math.abs(q - v) < 0.03;
  if (near(0)) return '0';
  if (near(0.5)) return 'π/2';
  if (near(1)) return 'π';
  if (near(1.5)) return '3π/2';
  if (near(-0.5)) return '−π/2';
  if (near(-1)) return '−π';
  return θ.toFixed(2);
}
