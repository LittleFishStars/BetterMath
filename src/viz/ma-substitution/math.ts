/**
 * 换元与分部积分 · 纯数学
 *
 * 第一节用 ∫₀^{1.2} 2x·cos(x²) dx 演示换元：
 *   令 u = x²，du = 2x dx，被积函数变成 cos u，
 *   上限从 x = 1.2 变成 u = 1.44 —— 面积一点没变。
 *
 * 每一小条的面积用「该区间上的精确增量」算：
 *   ∫_{x_i}^{x_{i+1}} 2x cos(x²) dx = sin(x_{i+1}²) − sin(x_i²)
 * 于是左右两边的条**面积严格相等**，不是靠细分割凑出来的。
 *
 * 第二节用 f(x) = ln x 演示分部积分：矩形 a·ln a 被曲线切成两块，
 * 一块是 ∫ln x dx，另一块是 ∫e^y dy，两者相加正好是矩形面积。
 */

/** 第一节的积分上限 */
export const X_LIMIT = 1.2;
/** 对应的 u 上限 */
export const U_LIMIT = X_LIMIT * X_LIMIT;

export function f(x: number): number {
  return 2 * x * Math.cos(x * x);
}

export function g(u: number): number {
  return Math.cos(u);
}

/** 精确面积 ∫₀^a 2x cos(x²) dx = sin(a²) */
export function exactArea(a: number = X_LIMIT): number {
  return Math.sin(a * a);
}

export interface Strip {
  /** x 区间 */
  x0: number;
  x1: number;
  /** 对应的 u 区间（u = x²） */
  u0: number;
  u1: number;
  /** 这一条的面积，左右完全相等 */
  area: number;
  /** 画成矩形时的高度：面积 / 宽 */
  hLeft: number;
  hRight: number;
}

/**
 * 把 x ∈ [0, a] 等分成 count 条。
 *
 * 在 x 轴上它们一样宽；映到 u = x² 之后，靠 0 的条很窄、离 0 远的条很宽 ——
 * 宽度变了，所以高度必须反过来变，面积才守得住。
 */
export function strips(a: number = X_LIMIT, count = 8): Strip[] {
  const out: Strip[] = [];
  for (let i = 0; i < count; i += 1) {
    const x0 = (a * i) / count;
    const x1 = (a * (i + 1)) / count;
    const u0 = x0 * x0;
    const u1 = x1 * x1;
    const area = Math.sin(u1) - Math.sin(u0);
    out.push({
      x0,
      x1,
      u0,
      u1,
      area,
      hLeft: area / (x1 - x0),
      hRight: area / (u1 - u0),
    });
  }
  return out;
}

/** 矩形面积 a·ln a */
export function rectangleArea(a: number): number {
  return a * Math.log(a);
}

/** 曲线下那块 ∫₁^a ln x dx = a ln a − a + 1 */
export function logArea(a: number): number {
  return a * Math.log(a) - a + 1;
}

/** 曲线左那块 ∫₀^{ln a} e^y dy = a − 1 */
export function expArea(a: number): number {
  return a - 1;
}

/** 验证分部积分的几何恒等式，返回残差（应为 0） */
export function splitResidual(a: number): number {
  return rectangleArea(a) - (logArea(a) + expArea(a));
}