/**
 * 条件分布的纯数学（不碰 DOM）
 *
 * 演示用一支**二维高斯**：两轴都是标准正态、相关系数 ρ。
 * 切片取 y = y₀：截面曲线是 f_{X,Y}(x, y₀)，它不是概率密度 ——
 * 它下面的面积是边缘密度 f_Y(y₀)，一般不等于 1。
 * 除以 f_Y(y₀) 才是条件密度 f_{X|Y}(x | y₀)。
 *
 * 选高斯的理由：条件分布有闭式，而且正好是「整体平移、形状不变」——
 *   均值 ρy₀、方差 1 − ρ²，与 y₀ 无关。
 * 于是第三栏的曲线在任何 y₀ 下形状一致、面积恒为 1，
 * 而第二栏会随 |y₀| 变大整体变矮：归一化前后一眼能对比。
 *
 * 注意：界面上的公式刻意写成**抽象形式**，不出现这里的 ρ 与具体表达式 ——
 * 这套图形只是示意，推导对任何联合密度都成立。
 */

/** 相关系数。0.6 时二维密度既有明显的倾斜，又不会缩成一条线 */
export const RHO = 0.6;

/** 两轴都取 ±SPAN */
export const SPAN = 3;

const ONE_MINUS_RHO2 = 1 - RHO * RHO;
const NORM = 1 / (2 * Math.PI * Math.sqrt(ONE_MINUS_RHO2));

/** 联合密度 f_{X,Y}(x, y) */
export function jointDensity(x: number, y: number): number {
  const q = (x * x - 2 * RHO * x * y + y * y) / ONE_MINUS_RHO2;
  return NORM * Math.exp(-q / 2);
}

/** 边缘密度 f_Y(y₀)：把 x 积掉，剩下标准正态 */
export function marginalY(y0: number): number {
  return Math.exp(-(y0 * y0) / 2) / Math.sqrt(2 * Math.PI);
}

/** 条件密度 f_{X|Y}(x | y₀) = f_{X,Y}(x, y₀) / f_Y(y₀) */
export function conditionalX(x: number, y0: number): number {
  return jointDensity(x, y0) / marginalY(y0);
}

/** 联合密度的峰值（原点），3D 曲面与第二栏共用这个纵向刻度 */
export const JOINT_MAX = jointDensity(0, 0);

/** 条件密度的峰值：任何 y₀ 下都一样，是 N(ρy₀, 1−ρ²) 的峰 */
export const CONDITIONAL_MAX = 1 / Math.sqrt(2 * Math.PI * ONE_MINUS_RHO2);

/**
 * 截面曲线下的面积（数值积分，梯形法）。
 *
 * 理论上恒等于 f_Y(y₀)；界面上显示实测值，顺便当成一个自查 ——
 * 归一化后这一栏的面积必须变成 1。
 */
export function sliceArea(y0: number, steps = 600): number {
  const lo = -SPAN * 1.6;
  const hi = SPAN * 1.6;
  const dx = (hi - lo) / steps;
  let sum = 0;
  for (let i = 0; i <= steps; i += 1) {
    const x = lo + i * dx;
    const w = i === 0 || i === steps ? 0.5 : 1;
    sum += w * jointDensity(x, y0);
  }
  return sum * dx;
}

/** 把函数采样成 [x, y] 点列，供 SVG 画路径用 */
export function samplePath(
  from: number,
  to: number,
  steps: number,
  fn: (t: number) => number,
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = from + ((to - from) * i) / steps;
    points.push([t, fn(t)]);
  }
  return points;
}
