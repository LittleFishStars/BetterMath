/**
 * 方程基本概念 · 纯数学（不碰 DOM）
 *
 * 方程：y' = x − y。
 * 通解：y = C e^{−x} + x − 1（验：y' = −C e^{−x} + 1，y' + y = x ✓）。
 * 初值 y(x0) = y0 解出 C = (y0 − x0 + 1) e^{x0}，所以初值唯一确定一条曲线。
 *
 * 另一族简单例子 y' = y（指数族）在方向场页会用到，这里只保留本页所需。
 */

/** 通解在参数 C 下的曲线：y = C e^{−x} + x − 1 */
export function generalSolution(c: number, x: number): number {
  return c * Math.exp(-x) + x - 1;
}

/** 由初值 (x0, y0) 反解常数 C */
export function constantFromInitial(x0: number, y0: number): number {
  return (y0 - x0 + 1) * Math.exp(x0);
}

/** 过初值点的解：先由初值定 C，再在 x 处取值 */
export function solutionThrough(x0: number, y0: number, x: number): number {
  return generalSolution(constantFromInitial(x0, y0), x);
}

/** 斜率场：f(x, y) = x − y */
export function slope(x: number, y: number): number {
  return x - y;
}

/** 把整条曲线按「出窗就断开」切成若干段，供逐段描线 */
export function splitVisible(
  xFrom: number,
  xTo: number,
  yLimit: number,
  valueAt: (x: number) => number,
  steps = 240,
): Array<Array<readonly [number, number]>> {
  const runs: Array<Array<readonly [number, number]>> = [];
  let current: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = xFrom + ((xTo - xFrom) * i) / steps;
    const y = valueAt(x);
    if (Number.isFinite(y) && Math.abs(y) <= yLimit) {
      current.push([x, y] as const);
    } else if (current.length > 1) {
      runs.push(current);
      current = [];
    } else {
      current = [];
    }
  }
  if (current.length > 1) runs.push(current);
  return runs;
}

/** 通解族用的常数取值：对称分布在 0 两侧，画面左右均衡 */
export const FAMILY_CONSTANTS: readonly number[] = [-2.6, -1.9, -1.3, -0.8, -0.4, 0, 0.4, 0.8, 1.3, 1.9, 2.6];
