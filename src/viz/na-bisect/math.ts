/**
 * 二分与不动点迭代 —— 纯数学（不碰 DOM）
 *
 * 二分法：取 $f(x)=x^3-2x-5$，它在 $[2,3]$ 上有唯一实根 $x^*=2.0945514815$。
 *   每步取中点、按 $f(m)$ 的符号丢掉一半区间。第 $n$ 步的区间长 $(b-a)/2^n$，
 *   中点误差不超过这个量（记作误差界 $(b-a)/2^n$）。
 *   实测：n=1 误差界 0.5；n=6 区间长 0.0078；n=12 到 1.2e-4；n=20 到 9.5e-7。
 *   中点序列 2.5 → 2.25 → 2.125 → 2.0625 → 2.09375 → 2.109375 → …
 *
 * 不动点迭代：取 $\varphi(x)=\cos x$，不动点 $x^*=0.7390851332$ 满足 $x^*=\varphi(x^*)$。
 *   $\varphi'(x)=-\sin x$，$\varphi'(x^*)=-0.6736$，$|\varphi'(x^*)|<1$，迭代收敛，
 *   误差每轮约乘 $0.6736$。
 *   实测：$x_0=1$ → 0.5403 → 0.8576 → 0.6543 → 0.7935 → 0.7014 → 0.7640 → …
 */

/** $f(x)=x^3-2x-5$，在 $[2,3]$ 上有唯一实根 */
export const f = (x: number): number => x ** 3 - 2 * x - 5;

/** 二分法的初始区间 */
export const A0 = 2;
export const B0 = 3;
export const INITIAL_LEN = B0 - A0;

/** 唯一实根 $x^*$（高精度，用作误差基准） */
export const ROOT = 2.0945514815423265;

/** 一步二分的结果 */
export interface BisectStep {
  /** 第几步（1 起） */
  n: number;
  /** 本轮保留下来的区间端点 */
  a: number;
  b: number;
  /** 中点 */
  mid: number;
  /** 中点处的函数值，决定丢掉哪一半 */
  fMid: number;
  /** 本轮区间长 $(b-a)/2^n$ */
  len: number;
  /** 误差上界 $(b-a)/2^n$ */
  bound: number;
}

/** 连续做 count 步二分，返回每一步的区间、中点与误差界 */
export function bisectSteps(count: number): BisectStep[] {
  const steps: BisectStep[] = [];
  let a = A0;
  let b = B0;
  for (let n = 1; n <= count; n += 1) {
    const mid = (a + b) / 2;
    const fMid = f(mid);
    steps.push({
      n,
      a,
      b,
      mid,
      fMid,
      len: b - a,
      bound: INITIAL_LEN / 2 ** n,
    });
    // f(mid) 与 f(a) 异号时根在左半，否则在右半
    a = fMid > 0 ? a : mid;
    b = fMid > 0 ? mid : b;
  }
  return steps;
}

/** 第 n 步丢掉的那一半（用于在图上标出「被舍弃的区间」） */
export function discardedHalf(steps: readonly BisectStep[], index: number): [number, number] | null {
  if (index === 0 || index >= steps.length) return null;
  const prev = steps[index - 1];
  const cur = steps[index];
  return cur.a === prev.a ? [cur.mid, prev.b] : [prev.a, cur.mid];
}

// ── 不动点迭代 ────────────────────────────────────────────

/** $\varphi(x)=\cos x$ */
export const phi = (x: number): number => Math.cos(x);

/** $\varphi'(x)=-\sin x$ */
export const phiPrime = (x: number): number => -Math.sin(x);

/** 不动点 $x^*$（$x=\cos x$ 的解） */
export const FIXED_ROOT = 0.7390851332101317;

/** 不动点处的导数 $\varphi'(x^*)\approx-0.6736$ */
export const Q = phiPrime(FIXED_ROOT);

/** 一轮不动点迭代 */
export interface FixedStep {
  n: number;
  x: number;
  /** 与不动点的距离 */
  err: number;
  /** 与上一轮误差之比（渐近为 $|\varphi'(x^*)|$） */
  ratio: number;
}

/** 从 $x_0$ 起迭代 count 轮 */
export function fixedSteps(x0: number, count: number): FixedStep[] {
  const steps: FixedStep[] = [];
  let x = x0;
  let prevErr = Math.abs(x - FIXED_ROOT);
  for (let n = 0; n < count; n += 1) {
    x = phi(x);
    const err = Math.abs(x - FIXED_ROOT);
    steps.push({
      n: n + 1,
      x,
      err,
      ratio: prevErr > 1e-300 ? err / prevErr : 0,
    });
    prevErr = err;
  }
  return steps;
}

/** 蛛网的一段：水平走或竖直走 */
export interface CobwebSegment {
  from: readonly [number, number];
  to: readonly [number, number];
  kind: 'h' | 'v';
}

/**
 * 构造蛛网图：从 $(x_0,x_0)$ 出发，
 * 先水平走到曲线 $(x_i,\varphi(x_i))$，再竖直落回对角线 $(\varphi(x_i),\varphi(x_i))$。
 */
export function cobweb(x0: number, count: number): { xs: number[]; segs: CobwebSegment[] } {
  const xs = [x0];
  for (let i = 0; i < count; i += 1) xs.push(phi(xs[xs.length - 1]));

  const segs: CobwebSegment[] = [];
  for (let i = 0; i < count; i += 1) {
    segs.push({ from: [xs[i], xs[i]], to: [xs[i], xs[i + 1]], kind: 'h' });
    segs.push({ from: [xs[i], xs[i + 1]], to: [xs[i + 1], xs[i + 1]], kind: 'v' });
  }
  return { xs, segs };
}
