/**
 * 奇偶性与对称性 · 纯数学
 *
 * 一句话：把 $x$ 换成 $-x$，函数值不变就是偶函数（关于 y 轴对称）；
 * 变成相反数就是奇函数（关于原点对称）。
 *
 * 偶函数例：$g(x)=x^2-1$，$g(-x)=g(x)$；
 * 奇函数例：$h(x)=x^3/4-x$，$h(-x)=-h(x)$。
 * 对称轴/对称中心是「点成对出现」的整体性质，不是个别点的巧合。
 */

/** 偶函数 g(x)=x²−1 */
export function even(x: number): number {
  return x * x - 1;
}

/** 奇函数 h(x)=x³/4−x */
export function odd(x: number): number {
  return (x * x * x) / 4 - x;
}

export interface SymmetryCheck {
  /** f(-x) 的值 */
  mirrored: number;
  /** f(-x) − f(x)：偶函数应恒为 0 */
  diffEven: number;
  /** f(-x) + f(x)：奇函数应恒为 0 */
  sumOdd: number;
  /** 判断 f(-x) 与 f(x) 的关系 */
  kind: 'even' | 'odd' | 'neither';
}

/**
 * 在一点 x 上验证对称性：把 x 换成 −x，看函数值怎么变。
 * f(-x)=f(x) → 偶；f(-x)=-f(x) → 奇。
 */
export function checkSymmetry(f: (x: number) => number, x: number): SymmetryCheck {
  const original = f(x);
  const mirrored = f(-x);
  const diffEven = mirrored - original;
  const sumOdd = mirrored + original;
  const scale = Math.max(1, Math.abs(original), Math.abs(mirrored));
  const kind =
    Math.abs(diffEven) < 1e-6 * scale
      ? 'even'
      : Math.abs(sumOdd) < 1e-6 * scale
        ? 'odd'
        : 'neither';
  return { mirrored, diffEven, sumOdd, kind };
}

/**
 * 生成一对对称点：
 *   · 偶函数：(x, y) 与 (-x, y) —— 关于 y 轴（x=0）对称；
 *   · 奇函数：(x, y) 与 (-x, -y) —— 关于原点 (0,0) 对称。
 */
export function mirrorPoint(
  kind: 'even' | 'odd',
  x: number,
  y: number,
): { px: number; py: number; qx: number; qy: number } {
  return kind === 'even'
    ? { px: x, py: y, qx: -x, qy: y }
    : { px: x, py: y, qx: -x, qy: -y };
}

/** 按 x 采样函数，用于画曲线 */
export function samples(
  f: (x: number) => number,
  from: number,
  to: number,
  steps = 300,
): Array<readonly [number, number]> {
  const count = Math.max(2, Math.floor(steps));
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / count;
    return [x, f(x)] as const;
  });
}
