/**
 * 一阶方程的特征线法 · 纯数学
 *
 * 一、线性：u_x + u_y = 0，u(x,0) = φ(x)。
 *   沿直线 (x,y) = (s + τ, τ) 有 du/dτ = u_x + u_y = 0，所以
 *   u(s + τ, τ) = φ(s) —— 初始剖面向左上平移，形状一点不变。
 *   特征线是斜率 1 的直线族 y = x − s。
 *
 * 二、拟线性：u_t + u u_x = 0，u(x,0) = φ(x) = 1.3·e^{−x²} − 0.2。
 *   特征线是直线 x = ξ + φ(ξ)t，速度就是 u 本身（高处跑得快、低处倒着走）。
 *   两条特征线相遇的时刻 t* = −1/φ'(ξ)，最早相遇在 φ' 的最小值处：
 *   激波时间 t_s = −1/min φ'(ξ)。
 *   解沿特征线不变：u(x,t) = φ(ξ)，x = ξ + φ(ξ)t（隐式）。
 *   激波位置按等面积（Oleinik）条件：∫_{ξ_a}^{ξ_s} φ = ∫_{ξ_s}^{ξ_b} φ。
 */

/** 线性方程的初值：一座小丘加一道浅坑 */
export function linearInitial(x: number): number {
  const hump = Math.exp(-((x - 0.2) ** 2) / 0.06);
  const dip = 0.55 * Math.exp(-((x - 0.7) ** 2) / 0.02);
  return hump - dip;
}

/** 线性方程的精确解：u(x,y) = φ(x − y)；远处不受扰动，取 0 */
export function linearSolution(x: number, y: number): number {
  const s = x - y;
  if (s < -1.7 || s > 1.7) return 0;
  return linearInitial(s);
}

/** 拟线性方程的初值 */
export function initialProfile(x: number): number {
  return 1.3 * Math.exp(-x * x) - 0.2;
}

export function initialProfileSlope(x: number): number {
  return -2 * x * 1.3 * Math.exp(-x * x);
}

/**
 * 激波时间：t_s = −1 / min φ'(ξ)。
 * φ' = −2.6 ξ e^{−ξ²}，在 ξ = 1/√2 取最小值 −2.6/√2·e^{−1/2} ≈ −1.116，
 * 所以 t_s ≈ 0.896。
 */
export function shockTime(samples = 4000): number {
  let minSlope = 0;
  for (let i = 0; i <= samples; i += 1) {
    const xi = -3 + (6 * i) / samples;
    minSlope = Math.min(minSlope, initialProfileSlope(xi));
  }
  return minSlope < 0 ? -1 / minSlope : Infinity;
}

export const SHOCK_TIME = shockTime();

/**
 * 沿特征线求值：解出 ξ 使 x = ξ + φ(ξ)t。
 * t < t_s 时映射单调，二分可解；t ≥ t_s 时区间里已折叠，返回 null。
 */
export function implicitCharacteristic(x: number, t: number): number | null {
  if (t <= 0) return x;
  let lo = -4;
  let hi = 4;
  const f = (xi: number): number => xi + initialProfile(xi) * t - x;
  const flo = f(lo);
  const fhi = f(hi);
  if (flo > 0 || fhi < 0) return null;
  let prev = flo;
  for (let i = 1; i <= 80; i += 1) {
    const xi = lo + ((hi - lo) * i) / 80;
    const cur = f(xi);
    if (cur < prev - 1e-9) return null; // 折叠：不再单调
    prev = cur;
  }
  for (let i = 0; i < 64; i += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/** 特征线在时刻 t 的位置：x = ξ + φ(ξ)t */
export function characteristicPosition(xi: number, t: number): number {
  return xi + initialProfile(xi) * t;
}

/** 解（沿特征线不变）；已折叠时返回 null */
export function nonlinearSolution(x: number, t: number): number | null {
  const xi = implicitCharacteristic(x, t);
  return xi === null ? null : initialProfile(xi);
}

/**
 * 激波位置 ξ_s(t)：由等面积条件
 *   ∫_{ξ_min}^{ξ_s} φ = ∫_{ξ_s}^{ξ_max} φ
 * 逐帧二分。返回 null 表示还没到激波时间。
 */
export function shockPosition(t: number): number | null {
  if (t < SHOCK_TIME) return null;
  const a = -1.6;
  const b = 1.6;
  const integ = (from: number, to: number): number => {
    const n = 160;
    let sum = 0;
    for (let i = 0; i < n; i += 1) {
      const xi = from + ((to - from) * (i + 0.5)) / n;
      sum += initialProfile(xi) * ((to - from) / n);
    }
    return sum;
  };
  let lo = a;
  let hi = b;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (integ(a, mid) > integ(mid, b)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 激波强度：两侧值之差 */
export function shockJump(t: number): number {
  const pos = shockPosition(t);
  if (pos === null) return 0;
  const left = nonlinearSolution(pos - 0.02, t);
  const right = nonlinearSolution(pos + 0.02, t);
  if (left === null || right === null) return 0;
  return left - right;
}
