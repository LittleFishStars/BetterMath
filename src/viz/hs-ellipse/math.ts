/**
 * 椭圆 x²/a² + y²/b² = 1 的纯数学部分。
 * 不含 DOM / 渲染代码，可被单独测试。约定 a > b > 0。
 */

/** 焦半距：c² = a² - b² */
export function focalDistance(a: number, b: number): number {
  return Math.sqrt(Math.max(0, a * a - b * b));
}

/** 离心率 e = c/a */
export function eccentricity(a: number, b: number): number {
  return focalDistance(a, b) / a;
}

/** 右准线 x = a/e = a²/c */
export function directrixX(a: number, b: number): number {
  const c = focalDistance(a, b);
  return c > 1e-9 ? (a * a) / c : Infinity;
}

/** 椭圆上参数 θ 处的点 (a cosθ, b sinθ) */
export function pointAt(a: number, b: number, theta: number): readonly [number, number] {
  return [a * Math.cos(theta), b * Math.sin(theta)];
}

/** 两个焦点 (±c, 0) */
export function foci(a: number, b: number): readonly [number, number][] {
  const c = focalDistance(a, b);
  return [[-c, 0], [c, 0]];
}

/** 点到两焦点的距离，返回 [r1, r2]，恒有 r1 + r2 = 2a */
export function focalRadii(a: number, b: number, theta: number): readonly [number, number] {
  const [x, y] = pointAt(a, b, theta);
  const c = focalDistance(a, b);
  const r1 = Math.hypot(x + c, y);
  const r2 = Math.hypot(x - c, y);
  return [r1, r2];
}

/** 到右准线的距离（点 P 到 x = a/e 的水平距离） */
export function distanceToDirectrix(a: number, b: number, theta: number): number {
  const [x] = pointAt(a, b, theta);
  return directrixX(a, b) - x;
}

/** 焦点—准线定义给出的比值 r2 / d，恒等于 e */
export function focusDirectrixRatio(a: number, b: number, theta: number): number {
  const [, r2] = focalRadii(a, b, theta);
  return r2 / distanceToDirectrix(a, b, theta);
}