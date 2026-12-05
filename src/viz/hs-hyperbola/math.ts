/**
 * 双曲线与渐近线 · 纯数学（不碰 DOM）
 *
 * 标准式 x²/a² − y²/b² = 1（焦点在 x 轴）：
 *   c² = a² + b²，焦点 (±c, 0)
 *   渐近线 y = ±(b/a)x
 *   离心率 e = c/a = √(a²+b²)/a > 1
 */

export interface HyperbolaParams {
  a: number;
  b: number;
}

/** 半焦距 c = √(a²+b²) */
export function focalDistance(a: number, b: number): number {
  return Math.hypot(a, b);
}

/** 离心率 e = √(a²+b²)/a，双曲线恒 > 1 */
export function eccentricity(a: number, b: number): number {
  return focalDistance(a, b) / a;
}

/** 渐近线斜率 b/a */
export function asymptoteSlope(a: number, b: number): number {
  return b / a;
}

/** 右支上半的 y = b·√(x²/a² − 1)；x < a 时无定义返回 NaN */
export function branchY(a: number, b: number, x: number): number {
  const inner = (x * x) / (a * a) - 1;
  return inner < 0 ? NaN : b * Math.sqrt(inner);
}

/** 从顶点 x=a 采样到右端 xMax 的上半支点列 */
export function branchPoints(a: number, b: number, xMax: number, steps = 160): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = a + ((xMax - a) * i) / steps;
    points.push([x, branchY(a, b, x)]);
  }
  return points;
}

/** 右支上一点到两焦点的距离，差恒为 2a（用于面板验证） */
export function focusDistances(a: number, b: number, x: number): { toLeft: number; toRight: number; diff: number } {
  const c = focalDistance(a, b);
  const y = branchY(a, b, x);
  const toLeft = Math.hypot(x + c, y);
  const toRight = Math.hypot(x - c, y);
  return { toLeft, toRight, diff: Math.abs(toLeft - toRight) };
}
