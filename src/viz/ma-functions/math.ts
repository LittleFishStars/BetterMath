/**
 * 函数与初等变换 · 纯数学
 *
 * 基底 f(x) = x³/4（ℝ 上严格递增，所以每个变换后的函数都可逆）。
 * 一般形式 g(x) = a·f(b(x − h)) + k：
 *   · a —— 纵向伸缩，a < 0 关于 x 轴翻折；
 *   · b —— 横向伸缩，b < 0 关于 y 轴翻折；
 *   · h —— 右移，k —— 上移。
 * 反函数交换 x 与 y：解 a·f(b(x−h)) + k = y 得 x = h + f⁻¹((y−k)/a)/b。
 */

export interface Transform {
  /** 纵向伸缩（负 = 关于 x 轴翻折） */
  a: number;
  /** 横向伸缩（负 = 关于 y 轴翻折） */
  b: number;
  /** 右移量 */
  h: number;
  /** 上移量 */
  k: number;
}

/** 恒等变换：曲线原样 */
export const IDENTITY: Transform = { a: 1, b: 1, h: 0, k: 0 };

/** 基底函数 x³/4 */
export function base(x: number): number {
  return (x ** 3) / 4;
}

/** 基底函数的反函数：∛(4y) */
export function baseInverse(y: number): number {
  return Math.cbrt(4 * y);
}

/** 变换后的函数值 g(x) */
export function transform(tr: Transform, x: number): number {
  return tr.a * base(tr.b * (x - tr.h)) + tr.k;
}

/** 反函数在 y 处的取值：g⁻¹(y) = h + ∛(4(y−k)/a) / b */
export function inverseAt(tr: Transform, y: number): number {
  return tr.h + baseInverse((y - tr.k) / tr.a) / tr.b;
}

export type Sample = readonly [number, number];

/** 按 x 采样，得到折线的顶点 */
export function samples(
  tr: Transform,
  from: number,
  to: number,
  steps: number,
): Sample[] {
  const count = Math.max(2, Math.floor(steps));
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / count;
    return [x, transform(tr, x)] as const;
  });
}

/**
 * 反函数曲线：按 y 采样再交换坐标。
 * 交换坐标就是「关于 y = x 翻折」，画出来自然与 g 对称。
/**
 * 反函数曲线：按 y 采样再交换坐标。
 * 交换坐标就是「关于 y = x 翻折」，画出来自然与 g 对称。
 */
export function inverseSamples(
  tr: Transform,
  from: number,
  to: number,
  steps: number,
): Sample[] {
  const count = Math.max(2, Math.floor(steps));
  return Array.from({ length: count + 1 }, (_, i) => {
    const y = from + ((to - from) * i) / count;
    return [inverseAt(tr, y), y] as const;
  });
}

/**
 * 把折线按矩形框切成若干段。
 *
 * 三次函数一出框就是几百像素，而 `.viz__plot` 是 `overflow: visible` ——
 * 不切的话线会直接画到页头上去。切完只留框内的连续段。
 */
export function clipRuns(
  points: readonly Sample[],
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): Sample[][] {
  const runs: Sample[][] = [];
  let current: Sample[] = [];
  for (const point of points) {
    const [x, y] = point;
    const inside = x >= xMin && x <= xMax && y >= yMin && y <= yMax;
    if (inside) {
      current.push(point);
    } else if (current.length > 0) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length > 0) runs.push(current);
  return runs;
}