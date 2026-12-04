/**
 * 实数完备性的等价刻画 · 纯数学（不碰 DOM）
 *
 * 五个彼此等价的命题，每一个都从不同侧面说「实数没有洞」。
 * 这里给出构造性的数值例子，供可视化画图：
 *   · 区间套：夹逼 √2 的闭区间逐步收缩
 *   · 聚点：有界无穷点列必有收敛子列（Bolzano–Weierstrass）
 *   · 有限覆盖：闭区间被开覆盖必有有限子覆盖
 *   · 柯西：柯西列必收敛
 *   · 确界：非空有上界的集合有上确界
 */

export const SQRT2 = Math.SQRT2;

/** 区间套：用十进小数逼近 √2，第 n 个区间长度 10^{-n} */
export function nestedInterval(n: number): { lo: number; hi: number } {
  const step = 10 ** -n;
  const lo = Math.floor(SQRT2 / step) * step;
  return { lo, hi: lo + step };
}

/** 一个趋于 √2 的柯西列：x_{n+1} = (x_n + 2/x_n)/2（就是牛顿列） */
export function cauchySeq(n: number): number[] {
  const out: number[] = [1];
  let x = 1;
  for (let i = 1; i <= n; i += 1) {
    x = (x + 2 / x) / 2;
    out.push(x);
  }
  return out;
}

/** 有界无穷点列：偶数号子列单调收敛到 0.5，奇数号子列在 [0.05, 0.25] 内无序震荡 */
export function boundedSeq(n: number): number[] {
  return Array.from({ length: n }, (_, i) =>
    i % 2 === 0 ? 0.5 + 0.15 * 2 ** (-(i / 2 + 1)) : 0.05 + 0.2 * Math.abs(Math.sin(i * 1.7)),
  );
}

/** 覆盖 [a,b] 的开区间族（等宽、略微重叠），演示有限覆盖 */
export function openCover(a: number, b: number, count: number): { lo: number; hi: number }[] {
  const span = b - a;
  const width = (span * 1.6) / count;
  const out: { lo: number; hi: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    const lo = a + (span / count) * i - width * 0.15;
    out.push({ lo, hi: lo + width });
  }
  return out;
}
