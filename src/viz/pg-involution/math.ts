/**
 * 射影直线上的分式线性变换与对合（纯数学，不碰 DOM）
 *
 * 变换写成矩阵 M = [[a, b], [c, d]]，作用在齐次坐标 [t : 1] 上：
 *   f(t) = (a t + b) / (c t + d)
 * 矩阵乘任意非零常数不改变 f，所以 M² ∝ I 就等价于 f(f(t)) = t。
 *
 * 对合族（本页主角）：f(t) = (a t + b) / (t − a)，矩阵 [[a, b], [1, −a]]。
 * 直接计算 M² = (a² + b) I：只要 a² + b ≠ 0，任意 b 都是对合。
 * 不动点满足 t² − 2a t − b = 0，判别式 4(a² + b)：
 *   a² + b > 0 两个实不动点；= 0 一个（抛物型）；< 0 无实不动点。
 * 极点 t = a 映到无穷远，无穷远再映回 t = a（射影意义下往返）。
 */

export interface Mobius {
  a: number;
  b: number;
  c: number;
  d: number;
}

/** 作用一次；分母为 0（射影意义下的无穷远点）返回 null */
export function apply(m: Mobius, t: number): number | null {
  const den = m.c * t + m.d;
  if (Math.abs(den) < 1e-12) return null;
  return (m.a * t + m.b) / den;
}

/** 复合：先做 inner，再做 outer */
export function compose(outer: Mobius, inner: Mobius): Mobius {
  return {
    a: outer.a * inner.a + outer.b * inner.c,
    b: outer.a * inner.b + outer.b * inner.d,
    c: outer.c * inner.a + outer.d * inner.c,
    d: outer.c * inner.b + outer.d * inner.d,
  };
}

/** M² 是否与非零单位阵成比例 */
export function isInvolution(m: Mobius, eps = 1e-9): boolean {
  const s = compose(m, m);
  if (s.a * s.d - s.b * s.c <= 0) return false;
  const scale = (s.a + s.d) / 2;
  return (
    Math.abs(scale) > eps &&
    Math.abs(s.a - s.d) < eps &&
    Math.abs(s.b) < eps &&
    Math.abs(s.c) < eps
  );
}

/** 平移 t ↦ t + step：不是对合（除非 step = 0） */
export function translation(step: number): Mobius {
  return { a: 1, b: step, c: 0, d: 1 };
}

/**
 * 对合族 f(t) = (a t + b) / (t − a)，矩阵 [[a, b], [1, −a]]。
 * M² = (a² + b) I，故对任意 a² + b ≠ 0 都是对合。
 * 默认 a = 4、b = −12：极点 t = 4 在视窗 [−4.5, 4.5] 边缘之外一点，
 * 不动点 t = 2、6。
 */
export function involution(a: number, b: number): Mobius {
  return { a, b, c: 1, d: -a };
}

/**
 * 不动点：t = f(t) ⇔ t² − 2a t − b = 0。
 * 判别式 4(a² + b)；a² + b < 0 时无实不动点，返回 null。
 */
export function fixedPoints(a: number, b: number): [number, number] | null {
  const disc = a * a + b;
  if (disc < 0) return null;
  const root = Math.sqrt(disc);
  return [a - root, a + root];
}

/** 连做两次的偏差；对合应恒为 0 */
export function returnError(m: Mobius, t: number): number {
  const once = apply(m, t);
  if (once === null) return Number.NaN;
  const twice = apply(m, once);
  if (twice === null) return Number.NaN;
  return twice - t;
}

/**
 * 对合的「往返对」结构：f 把 t 送到 f(t)，再把 f(t) 送回 t。
 * 本页用来标注图上的成对箭头。
 */
export function pairOf(m: Mobius, t: number): [number, number] | null {
  const once = apply(m, t);
  if (once === null) return null;
  const twice = apply(m, once);
  if (twice === null) return null;
  return [t, twice];
}