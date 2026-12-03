/**
 * 有理函数积分 · 纯数学
 *
 * 页面处理的是最标准的一种真分式：
 *
 *   R(x) = (a x + b) / ((x − p)(x − q)),   p ≠ q
 *
 * 部分分式拆解之后：
 *
 *   R(x) = A/(x − p) + B/(x − q)
 *   A = (a p + b)/(p − q),  B = (a q + b)/(q − p)
 *
 * 每个极点只对应一项，积分也就只多出一个对数：
 *
 *   ∫R dx = A ln|x − p| + B ln|x − q| + C
 *
 * 这里没有采样近似：A、B 是闭式解，残差是浮点误差量级。
 */

export interface Rational {
  /** 分子的一次项系数 */
  a: number;
  /** 分子的常数项 */
  b: number;
  /** 第一个极点 */
  p: number;
  /** 第二个极点 */
  q: number;
}

export type Point = [number, number];

export function numeratorAt(r: Rational, x: number): number {
  return r.a * x + r.b;
}

export function valueAt(r: Rational, x: number): number {
  return numeratorAt(r, x) / ((x - r.p) * (x - r.q));
}

/** 两个极点前的系数（部分分式拆解的结果） */
export function residues(r: Rational): { A: number; B: number } {
  const d = r.p - r.q;
  return { A: (r.a * r.p + r.b) / d, B: (r.a * r.q + r.b) / -d };
}

/** 拆开之后的第 0 项（守 x = p）或第 1 项（守 x = q） */
export function termAt(r: Rational, index: 0 | 1, x: number): number {
  const { A, B } = residues(r);
  return index === 0 ? A / (x - r.p) : B / (x - r.q);
}

/** 原函数（每个极点贡献一个对数） */
export function antiderivativeAt(r: Rational, x: number): number {
  const { A, B } = residues(r);
  return A * Math.log(Math.abs(x - r.p)) + B * Math.log(Math.abs(x - r.q));
}

/**
 * 在 [from, to] 上采样一条函数曲线，遇到极点或超出量程就断开。
 *
 * 有理函数在极点两侧跑到 ±∞，一条连通的 polyline 会横穿整个画面 ——
 * 必须切成几支分别画。
 */
export function sampleBranches(
  fn: (x: number) => number,
  from: number,
  to: number,
  poles: readonly number[],
  steps = 240,
  clip = 6.4,
): Point[][] {
  const eps = 0.006;
  const inner = [...poles].filter((pole) => pole > from && pole < to).sort((u, v) => u - v);

  const bounds: number[] = [from];
  for (const pole of inner) bounds.push(pole - eps, pole + eps);
  bounds.push(to);

  const out: Point[][] = [];
  for (let i = 0; i + 1 < bounds.length; i += 2) {
    const x0 = bounds[i];
    const x1 = bounds[i + 1];
    if (!(x1 > x0)) continue;

    let seg: Point[] = [];
    for (let k = 0; k <= steps; k += 1) {
      const x = x0 + (x1 - x0) * (k / steps);
      const y = fn(x);
      if (!Number.isFinite(y) || Math.abs(y) > clip) {
        if (seg.length > 1) out.push(seg);
        seg = [];
      } else {
        seg.push([x, y]);
      }
    }
    if (seg.length > 1) out.push(seg);
  }
  return out;
}

/** 拆解是否精确：在避开极点的采样点上取最大偏差 */
export function maxSplitError(r: Rational, from: number, to: number, steps = 400): number {
  const { A, B } = residues(r);
  let worst = 0;
  for (let i = 0; i <= steps; i += 1) {
    const x = from + ((to - from) * i) / steps;
    if (Math.abs(x - r.p) < 0.02 || Math.abs(x - r.q) < 0.02) continue;
    const direct = valueAt(r, x);
    const split = A / (x - r.p) + B / (x - r.q);
    const err = Math.abs(direct - split) / Math.max(1, Math.abs(direct));
    if (err > worst) worst = err;
  }
  return worst;
}