/**
 * 抛物线焦点性质 · 纯数学（不碰 DOM）
 *
 * 标准式 y² = 2px（p>0，开口向右）：
 *   焦点 F(p/2, 0)，准线 x = -p/2
 *   抛物线上任一点 P 满足 |PF| = 点 P 到准线的距离
 *   离心率 e = 1（这是抛物线区别于椭圆、双曲线的地方）
 */

/** 抛物线上给定纵坐标 y 对应的横坐标：x = y²/(2p) */
export function xOf(p: number, y: number): number {
  return (y * y) / (2 * p);
}

/** 焦点横坐标 p/2 */
export function focusX(p: number): number {
  return p / 2;
}

/** 准线横坐标 -p/2 */
export function directrixX(p: number): number {
  return -p / 2;
}

/** 点 P=(xOf(p,y), y) 到焦点 F(p/2,0) 的距离 */
export function distToFocus(p: number, y: number): number {
  const dx = xOf(p, y) - focusX(p);
  return Math.hypot(dx, y);
}

/** 点 P 到准线 x=-p/2 的距离（水平距离） */
export function distToDirectrix(p: number, y: number): number {
  return xOf(p, y) - directrixX(p);
}

/**
 * 焦点—准线定义的验证：两者相等，且都等于 x + p/2。
 * 恒等式 |PF|² = (x−p/2)² + y² = (x+p/2)²（因为 y²=2px）。
 */
export function focusProperty(p: number, y: number): {
  point: [number, number];
  toFocus: number;
  toDirectrix: number;
  equal: boolean;
} {
  const point: [number, number] = [xOf(p, y), y];
  const toFocus = distToFocus(p, y);
  const toDirectrix = distToDirectrix(p, y);
  return {
    point,
    toFocus,
    toDirectrix,
    equal: Math.abs(toFocus - toDirectrix) < 1e-9,
  };
}

/** 采样右开口抛物线的上下两支（x 从 0 到 xMax） */
export function parabolaArms(p: number, xMax: number, steps = 120): {
  upper: Array<[number, number]>;
  lower: Array<[number, number]>;
} {
  const yMax = Math.sqrt(2 * p * xMax);
  const upper: Array<[number, number]> = [];
  const lower: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const y = (yMax * i) / steps;
    upper.push([xOf(p, y), y]);
    lower.push([xOf(p, y), -y]);
  }
  return { upper, lower };
}
