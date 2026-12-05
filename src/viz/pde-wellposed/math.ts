/**
 * 适定性与适定问题 · 纯数学
 *
 * 一维热方程（Dirichlet 零边值）：
 *   u_t = u_xx,  u(0,t)=u(1,t)=0,  u(x,0)=φ(x)
 *   分离变量：u(x,t) = Σ b_n sin(nπx) e^{−n²π²t}
 *   取 φ(x) = sin(πx) + a·sin(kπx)（a 是扰动幅度，k 是扰动频率），则
 *   u(x,t) = sin(πx) e^{−π²t} + a sin(kπx) e^{−k²π²t}
 *
 *   · 存在：每一项都是光滑的，级数在这里有限项，解显式给出
 *   · 唯一：两解相减仍是热方程的解，能量 E(t) = ½∫u² 单调下降、初值为 0 ⇒ 恒为 0
 *   · 连续依赖：t>0 时扰动被 e^{−k²π²t} 压下去，初值差 a 的解差 ≤ a
 *
 * Hadamard 反例（反向热方程）：
 *   v(x,t) = sin(kπx)·cosh(kπt) / k 满足 v_t = −v_xx，v(0)=v(1)=0。
 *   初值最大是 1/k，而 v(½, t) = cosh(kπt)/k 随 k 指数暴涨 ——
 *   初值差 1/k → 0，解却在 t>0 处无限大：解不连续依赖初值。
 */

/** 热方程解析解：φ = sin(πx) + amp·sin(kπx) */
export function heatSolution(
  x: number,
  t: number,
  amp: number,
  k: number,
): number {
  return (
    Math.sin(Math.PI * x) * Math.exp(-(Math.PI ** 2) * t) +
    amp * Math.sin(k * Math.PI * x) * Math.exp(-((k * Math.PI) ** 2) * t)
  );
}

/** 初值（t = 0） */
export function heatInitial(x: number, amp: number, k: number): number {
  return Math.sin(Math.PI * x) + amp * Math.sin(k * Math.PI * x);
}

/** 两个初值之间差的最大值（在网格上取样）：sup|φ − ψ| = |amp| */
export function initialGap(amp: number): number {
  return Math.abs(amp);
}

/** 时刻 t 两个解差的最大值：amp·e^{−k²π²t} */
export function solutionGap(t: number, amp: number, k: number): number {
  return Math.abs(amp) * Math.exp(-((k * Math.PI) ** 2) * t);
}

/** 能量 E(t) = ½∫₀¹ u² dx（取 φ = sin(πx) 单模态时有闭式 E = ¼e^{−2π²t}） */
export function energy(t: number, amp = 0, k = 1): number {
  const single = 0.25 * Math.exp(-2 * (Math.PI ** 2) * t);
  const extra = (amp * amp) / 4 * Math.exp(-2 * ((k * Math.PI) ** 2) * t);
  return single + extra;
}

/** 反向热方程的爆炸解 v(x,t) = sin(kπx)cosh(kπt)/k */
export function backwardSolution(x: number, t: number, k: number): number {
  return (Math.sin(k * Math.PI * x) * Math.cosh(k * Math.PI * t)) / k;
}

/** 反向热方程初值的大小 sup|v(·,0)| = 1/k */
export function backwardInitialSize(k: number): number {
  return 1 / k;
}

/** 反向热方程在 x = ½ 处的值 cosh(kπt)/k */
export function backwardAmplitude(t: number, k: number): number {
  return Math.cosh(k * Math.PI * t) / k;
}

/** 给定幅度上限，反解「这个 k 在多大时刻就撑破画面」：cosh(kπt)/k = limit */
export function blowUpTime(limit: number, k: number): number | null {
  const target = Math.acosh(Math.max(1, limit * k));
  if (!Number.isFinite(target)) return null;
  return target / (k * Math.PI);
}
