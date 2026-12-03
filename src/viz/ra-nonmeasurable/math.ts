/**
 * 不可测集 · Vitali 构造（纯数学，不碰 DOM）
 *
 * 用的全是「周长 1 的圆」上的量：
 *
 *   · 平移不变 —— 副本 $V+q$ 与 $V$ 一样长，所以每个副本都长 $a$
 *   · 互不相交 —— $q$ 取遍有理数，副本两两不交
 *   · 合起来是整圆 —— 周长 1
 *
 * 于是对**任意** $N$：前 $N$ 个副本都在圆里、互不相交，故 $Na\le 1$。
 * 取 $N$ 任意大，逼出 $a=0$；可整圆是这些副本的并，可数可加又要求 $1=\sum a=0$。
 * 矛盾 —— 所以 $V$ 不可测。
 */

/** 铺满一周所需的单个副本长度（要刚好无重叠地铺满） */
export const requiredLength = (n: number): number => 1 / n;

/**
 * 长 `a` 的副本最少要几个就再也放不进单位圆。
 *
 * 只要 $a>0$，这个数总是有限的 —— 这就是矛盾的来源。
 */
export const overflowCount = (a: number): number =>
  a > 0 ? Math.max(1, Math.floor(1 / a + 1e-12) + 1) : Number.POSITIVE_INFINITY;

/** 前 `n` 个副本总共占多长 */
export const coveredLength = (a: number, n: number): number => a * n;

export type Tiling = 'gap' | 'exact' | 'over';

/** $Na$ 与周长 1 的关系 */
export function tilingState(a: number, n: number): Tiling {
  const total = a * n;
  if (Math.abs(total - 1) < 1e-9) return 'exact';
  return total < 1 ? 'gap' : 'over';
}

/**
 * 等价类的示意布局。
 *
 * 真实的 $\mathbb{R}/\mathbb{Q}$ 每个类都可数、且在整条线上稠密；
 * 画面用 `classes` 行、每行 `perClass` 个点来示意「每一行都铺满整条线」。
 * 第 `c` 行的点彼此错开一点，免得看上去像等距栅格。
 */
export function classLayout(
  classes: number,
  perClass: number,
): { cls: number; at: number; chosen: boolean }[] {
  const dots: { cls: number; at: number; chosen: boolean }[] = [];
  for (let c = 0; c < classes; c += 1) {
    const offset = ((c * 0.6180339887) % 1) * 0.8;
    // 每行挑一个代表：代表落在不同的列上，凑出来的 V 就显得「哪儿都有」
    const pick = (c * 5 + 3) % perClass;
    for (let j = 0; j < perClass; j += 1) {
      const at = Math.min(0.985, (j + 0.1 + offset) / perClass);
      dots.push({ cls: c, at, chosen: j === pick });
    }
  }
  return dots;
}
