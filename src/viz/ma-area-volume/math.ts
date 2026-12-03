/**
 * 面积与旋转体体积 —— 纯数学（不碰 DOM）
 *
 * 母线 f(x) = 0.9 + 0.45·sin(1.4x) + 0.1x，在 [0, 3] 上恒正（最小 0.8078 > 0）。
 *
 *   绕 x 轴（圆盘法）：V = π∫₀³ f² dx ≈ 14.198737
 *   绕 y 轴（壳层法）：V = 2π∫₀³ x·f(x) dx ≈ 32.814845
 *
 * 两个积分都用复合 Simpson（n=20000）算，误差远小于 1e-9；
 * 圆盘阶梯 V_n = π·Σ f(xᵢ)²Δx 的误差随 n 单调下降：n=3 时 4.85%，n=48 时 0.12%。
 */

export const A = 0;
export const B = 3;

/** 母线（离轴的距离，也就是圆盘半径） */
export const f = (x: number): number => 0.9 + 0.45 * Math.sin(1.4 * x) + 0.1 * x;

/** 复合 Simpson */
export function simpson(fn: (x: number) => number, a: number, b: number, n = 20000): number {
  const m = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / m;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < m; i += 1) sum += fn(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

/** 圆盘法的精确体积 π∫f² */
export const VOLUME = Math.PI * simpson((x) => f(x) * f(x), A, B);

/** 壳层法的精确体积 2π∫x·f */
export const SHELL_VOLUME = 2 * Math.PI * simpson((x) => x * f(x), A, B);

/** 用 n 个圆盘逼近：每个圆盘取右端点的高度，体积 π·f(xᵢ)²·Δx */
export function diskVolume(n: number): number {
  const dx = (B - A) / n;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const x = A + (i + 1) * dx;
    sum += f(x) * f(x) * dx;
  }
  return Math.PI * sum;
}

/** 圆盘体积的相对误差（以精确值为分母） */
export const diskRelError = (n: number): number => Math.abs(diskVolume(n) - VOLUME) / VOLUME;

/** 第 i 个圆盘的台阶高度：取该小区间右端点 */
export const stepHeight = (i: number, n: number): number => f(A + ((i + 1) * (B - A)) / n);