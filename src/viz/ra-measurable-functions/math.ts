/**
 * 可测函数（纯数学，不碰 DOM）
 *
 * 页面上只有一个函数，取它是因为它的水平集**是两段**，
 * 这样「水平集可测」不会退化成「单调函数当然可测」：
 *
 *   $f(x)=0.18+0.55\sin^2(\pi x)$，$x\in[0,1]$，值域 $[0.18,\,0.73]$。
 *
 * 解 $\{f<c\}$ 时令 $s=(c-0.18)/0.55$，则
 *   $f(x)<c \iff \sin(\pi x)<\sqrt{s} \iff x<\alpha$ 或 $x>1-\alpha$，
 * 其中 $\alpha=\arcsin(\sqrt{s})/\pi$。测度就是 $2\alpha$ —— 精确值，不是估的。
 */

export const F_MIN = 0.18;
export const F_MAX = 0.73;

/** 被画的那个函数 */
export const f = (x: number): number => F_MIN + (F_MAX - F_MIN) * Math.sin(Math.PI * x) ** 2;

/** $f(x)<c$ 的分界点（离两端各多远）。空集给 0，整个 $[0,1]$ 给 0.5 */
export function alphaOf(c: number): number {
  const s = (c - F_MIN) / (F_MAX - F_MIN);
  if (!(s > 0)) return 0;
  if (s >= 1) return 0.5;
  return Math.asin(Math.sqrt(s)) / Math.PI;
}

export type Interval = readonly [number, number];

/** $\{x: f(x)<c\}$：两段（或空、或整段） */
export function levelSet(c: number): Interval[] {
  const s = (c - F_MIN) / (F_MAX - F_MIN);
  if (!(s > 0)) return [];
  if (s >= 1) return [[0, 1]];
  const a = alphaOf(c);
  return [
    [0, a],
    [1 - a, 1],
  ];
}

/** 水平集的测度 $=2\alpha$ */
export function levelMeasure(c: number): number {
  const s = (c - F_MIN) / (F_MAX - F_MIN);
  if (!(s > 0)) return 0;
  if (s >= 1) return 1;
  return 2 * alphaOf(c);
}

/**
 * 第 $k$ 级台阶的原像 $\{k/2^n \le f < (k+1)/2^n\}$。
 *
 * 每个台阶对应一个水平集（两个水平集之差），可测性就是从这里来的。
 */
export function bandPreimage(k: number, n: number): Interval[] {
  const step = 1 / 2 ** n;
  const a1 = alphaOf(k * step);
  const a2 = alphaOf((k + 1) * step);
  const out: Interval[] = [];
  if (a2 - a1 > 1e-9) out.push([a1, a2]);
  if (a2 - a1 > 1e-9) out.push([1 - a2, 1 - a1]);
  return out;
}

/** 简单函数：把值压到 $1/2^n$ 的格子上，从下方逼近 */
export function stairAt(x: number, n: number): number {
  const step = 1 / 2 ** n;
  return Math.floor(f(x) / step + 1e-12) * step;
}

/** 最大缝隙：每个 $x$ 的偏差都小于 $2^{-n}$，而且能取到 */
export const maxGap = (n: number): number => 1 / 2 ** n;

/** $\int_0^1 f = 0.18+0.55/2$ */
export const AREA_F = F_MIN + (F_MAX - F_MIN) / 2;

/** $\int_0^1 (f-\varphi_n)$，按 512 个中点采样算 */
export function gapArea(n: number): number {
  const samples = 512;
  let sum = 0;
  for (let i = 0; i < samples; i += 1) {
    const x = (i + 0.5) / samples;
    sum += f(x) - stairAt(x, n);
  }
  return sum / samples;
}

/** $\int_0^1 \varphi_n$ */
export const stairArea = (n: number): number => AREA_F - gapArea(n);
