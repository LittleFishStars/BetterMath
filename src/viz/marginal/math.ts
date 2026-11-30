/**
 * 边缘分布的纯数学（不碰 DOM）
 *
 * 演示用一支**二维高斯**：两轴都是标准正态、相关系数 ρ。
 * 它有一个漂亮的闭式：把 x 积掉之后，剩下的就是标准正态 φ(y)，
 *
 *   f_Y(y) = ∫_{-∞}^{∞} f_{X,Y}(x, y) dx = φ(y)
 *
 * 于是「切片面积」与「边缘密度」是同一个数 —— 这正是这一页要演的事：
 *   在 y = y_i 处切一刀，截面曲线下的面积就是 f_Y(y_i)；
 *   把这些面积按高度画成一条线段、顶点连起来，得到的正是 f_Y 的曲线。
 *
 * 注意 ρ 只改变切片的**形状**（沿 x 的斜率、峰的位置），
 * 不影响任何一片的面积 —— 所以边缘分布与 ρ 无关。
 * 这一点可以直接从 sliceArea 与 marginalY 的数值对上验证。
 */

/** 相关系数。0.55 时切片有明显的倾斜，又不会缩成一条线 */
export const RHO = 0.55;

/** 两轴都取 ±SPAN */
export const SPAN = 3;

const ONE_MINUS_RHO2 = 1 - RHO * RHO;
const NORM = 1 / (2 * Math.PI * Math.sqrt(ONE_MINUS_RHO2));

/** 联合密度 f_{X,Y}(x, y) */
export function jointDensity(x: number, y: number): number {
  const q = (x * x - 2 * RHO * x * y + y * y) / ONE_MINUS_RHO2;
  return NORM * Math.exp(-q / 2);
}

/** 联合密度的峰值（原点），曲面与切片共用这个纵向刻度 */
export const JOINT_MAX = jointDensity(0, 0);

/** 边缘密度 f_Y(y)：把 x 积掉，剩下一支标准正态 */
export function marginalY(y: number): number {
  return Math.exp(-(y * y) / 2) / Math.sqrt(2 * Math.PI);
}

/** 边缘密度的峰值 = 1/√(2π)，第二幕的线长与第三幕的曲线共用这个标尺 */
export const MARGINAL_MAX = marginalY(0);

/**
 * 切片覆盖的 y 范围：±1.8。
 *
 * 不取到 ±3 以外：那儿 φ 已经小到画不出线，画面只会多出几个看不见的点。
 * 具体切几刀由界面上的滑块决定（3~9 刀等距分布在这一段上）。
 */
export const SLICE_HIGH = 1.8;

/**
 * 截面曲线下的面积 ∫ f_{X,Y}(x, y₀) dx（数值积分，梯形法）。
 *
 * 理论上恒等于 f_Y(y₀)，界面上显示实测值 —— 顺便当成一个自查：
 * 第二幕的线长与第三幕的曲线高度必须由同一个数算出来。
 */
export function sliceArea(y0: number, steps = 400): number {
  const lo = -SPAN * 1.5;
  const hi = SPAN * 1.5;
  const dx = (hi - lo) / steps;
  let sum = 0;
  for (let i = 0; i <= steps; i += 1) {
    const x = lo + i * dx;
    const w = i === 0 || i === steps ? 0.5 : 1;
    sum += w * jointDensity(x, y0);
  }
  return sum * dx;
}
