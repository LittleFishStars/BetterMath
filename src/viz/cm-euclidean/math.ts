/**
 * 欧氏空间与连续映射 · 纯数学
 *
 * 这里只有两件事：
 *   ① 开球：到 p 的距离严格小于 ε 的点集。球内每一点的「余量」δ = ε − |q − p| > 0，
 *      这正是内点的定义 —— 所以开球是开集，而含边界的圆盘不是。
 *   ② 原像：给定值域里的开区间 V = (lo, hi)，求出 {x : f(x) ∈ V} 的每一段，
 *      并判断端点本身是否属于它。连续映射的端点一定「不含」，
 *      跳变处则可能含 —— 这就是连续 ⇔ 开集原像开的全部内容。
 *
 * 不碰 DOM。
 */

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** 点 q 到球边界还能走多远：> 0 当且仅当 q 是内点 */
export function innerMargin(center: Point, epsilon: number, q: Point): number {
  return epsilon - distance(center, q);
}

/** q 是否落在开球 B(p, ε) 里 */
export function inOpenBall(center: Point, epsilon: number, q: Point): boolean {
  return distance(center, q) < epsilon;
}

/** 闭圆盘的最大内点余量：取边界上一点时余量为 0，不是内点 */
export function boundaryMargin(center: Point, radius: number, q: Point): number {
  return radius - distance(center, q);
}

/**
 * 连续但很陡的函数：x + 1/(1 + e^{-5x})。
 *
 * 它处处连续，所以开区间 (lo, hi) 的原像必是开区间 —— 两端都不含。
 */
export const steepContinuous = (x: number): number => x + 1 / (1 + Math.exp(-5 * x));

/**
 * 在 0 处跳变的函数。
 *
 *   f(x) = x        (x < 0)
 *   f(x) = x + 1    (x ≥ 0)
 *
 * 左支的值域是 (−∞, 0)，右支是 [1, ∞)，中间那段 (0, 1) 是空的。
 * 取 V = (lo, hi)（0 < lo < 1 < hi），原像是 [0, hi − 1)：含左端点，不含右端点。
 */
export const jumpAtZero = (x: number): number => (x < 0 ? x : x + 1);

/** 原像的一段：a..b 之间的点都在 V 里，端点是否属于本段由 aIn/bIn 指出 */
export interface PreimagePiece {
  readonly a: number;
  readonly b: number;
  /** 左端点本身是否属于原像（true = 闭端，画成实心点） */
  readonly aIn: boolean;
  readonly bIn: boolean;
}

const insideTest =
  (f: (x: number) => number, lo: number, hi: number) =>
  (x: number): boolean => {
    const y = f(x);
    return y > lo && y < hi;
  };

/**
 * 求 {x ∈ [xmin, xmax] : lo < f(x) < hi} 的每一段。
 *
 * 边界坐标用二分定位到浮点精度；端点是否含，看 f 在边界处是否「正好等于某个水平」——
 * 连续穿越意味着端点不在 V 里（空心），跳变则意味着 f 在端点上的取值说了算（实心）。
 */
export function preimagePieces(
  f: (x: number) => number,
  lo: number,
  hi: number,
  xmin: number,
  xmax: number,
  samples = 1600,
): PreimagePiece[] {
  const inside = insideTest(f, lo, hi);
  const step = (xmax - xmin) / samples;
  const xs = Array.from({ length: samples + 1 }, (_, i) => xmin + step * i);
  const flags = xs.map(inside);
  const tol = Math.max(1e-9, (hi - lo) * 1e-3);

  /** 在「外 → 内」这一对之间二分，返回边界坐标与端点是否含 */
  const edge = (xOut: number, xIn: number): { x: number; included: boolean } => {
    let out = xOut;
    let inn = xIn;
    for (let i = 0; i < 60; i += 1) {
      const mid = (out + inn) / 2;
      if (inside(mid)) inn = mid;
      else out = mid;
    }
    // 连续穿越：f 在边界上恰好等于 lo 或 hi，端点不含；跳变：端点值本身在 V 里
    const y = f(inn);
    const crossing = Math.abs(y - lo) <= tol || Math.abs(y - hi) <= tol;
    return { x: (out + inn) / 2, included: !crossing };
  };

  const pieces: PreimagePiece[] = [];
  let i = 0;
  while (i <= samples) {
    if (!flags[i]) {
      i += 1;
      continue;
    }
    const start = i;
    while (i <= samples && flags[i]) i += 1;
    const end = i - 1;

    const left =
      start === 0 ? { x: xs[0], included: inside(xs[0]) } : edge(xs[start - 1], xs[start]);
    // 二分要求「先外后内」：右端的样本顺序是反的，交换一下
    const right =
      end === samples
        ? { x: xs[samples], included: inside(xs[samples]) }
        : edge(xs[end + 1], xs[end]);

    pieces.push({ a: left.x, b: right.x, aIn: left.included, bIn: right.included });
  }
  return pieces;
}

/** 把一段原像写成区间记号：半开半闭一目了然 */
export function formatPiece(piece: PreimagePiece, digits = 2): string {
  const f = (v: number): string => {
    const text = v.toFixed(digits);
    return text === `-${(0).toFixed(digits)}` ? (0).toFixed(digits) : text;
  };
  return `${piece.aIn ? '[' : '('}${f(piece.a)}, ${f(piece.b)}${piece.bIn ? ']' : ')'}`;
}

/** 原像是否是个开集：每段的两端都不含 */
export const isOpenSet = (pieces: readonly PreimagePiece[]): boolean =>
  pieces.every((piece) => !piece.aIn && !piece.bIn);

/** 两个圆（大圆 A(p, R) 与小圆 B(q, r)）交出的「月牙」是否非空 */
export function circlesOverlap(p: Point, bigR: number, q: Point, r: number): boolean {
  const d = distance(p, q);
  return d < bigR + r && d + r > bigR;
}