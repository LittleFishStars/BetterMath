/**
 * 测度论 · 可测集与卡拉西奥多里条件（纯数学，不碰 DOM）
 *
 * 全部算在 $[0,1]$ 上，集合一律表示成「有限个闭区间的并」——
 * 这样的集合可测，测度就是区间长度之和。于是页面上的每个数字都是
 * 精确算出来的，不是估的：
 *
 *   · `intersect` / `subtract` 给出 $A\cap E$、$A\setminus E$
 *   · `lengthOf` 给出它们的测度
 *   · 卡拉西奥多里判据要求 $|A\cap E|+|A\setminus E|=|A|$ 对**每个** $A$ 成立
 *
 * 页面里的「不可测」那一幕不参与数值计算：Vitali 集的测度根本不存在，
 * 那里只用一条老实的不等式 $N a \le 1$（$N$ 个互不相交、都躺在 $[0,1)$
 * 里的同测度副本）。
 */

export type Interval = readonly [number, number];
export type IntervalUnion = readonly Interval[];

/** 页面固定的被切集合 $A$：三段，总长 0.64 */
export const A_SET: IntervalUnion = [
  [0.06, 0.22],
  [0.30, 0.46],
  [0.58, 0.9],
];

/** 切刀 $E$ 的总测度 */
export const E_MEASURE = 0.35;

/** 排序 + 合并重叠与相接的区间 */
export function normalize(parts: IntervalUnion): Interval[] {
  const sorted = [...parts]
    .filter(([a, b]) => b > a)
    .sort((p, q) => p[0] - q[0]);
  const out: Interval[] = [];
  for (const [a, b] of sorted) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 1e-12) {
      if (b > last[1]) out[out.length - 1] = [last[0], b];
    } else {
      out.push([a, b]);
    }
  }
  return out;
}

/** 总长度（= 测度） */
export function lengthOf(parts: IntervalUnion): number {
  return normalize(parts).reduce((sum, [a, b]) => sum + (b - a), 0);
}

/** 交集 */
export function intersect(x: IntervalUnion, y: IntervalUnion): Interval[] {
  const a = normalize(x);
  const b = normalize(y);
  const out: Interval[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const lo = Math.max(a[i][0], b[j][0]);
    const hi = Math.min(a[i][1], b[j][1]);
    if (hi > lo) out.push([lo, hi]);
    if (a[i][1] < b[j][1]) i += 1;
    else j += 1;
  }
  return out;
}

/** 差集 $x \setminus y$ */
export function subtract(x: IntervalUnion, y: IntervalUnion): Interval[] {
  let current = normalize(x);
  for (const [c, d] of normalize(y)) {
    const next: Interval[] = [];
    for (const [a, b] of current) {
      if (d <= a || c >= b) {
        next.push([a, b]);
        continue;
      }
      if (c > a) next.push([a, c]);
      if (d < b) next.push([d, b]);
    }
    current = next;
  }
  return current;
}

/** 平移到 $[0,1]$ 里并截断 */
export function shiftIntoUnit(parts: IntervalUnion, dx: number): Interval[] {
  return normalize(
    parts
      .map(([a, b]) => [a + dx, b + dx] as Interval)
      .map(([a, b]) => [Math.max(0, a), Math.min(1, b)] as Interval),
  );
}

/**
 * 把总长 `total` 的集合切成 `n` 段，均匀摊在 $[0,1]$ 上。
 *
 * 第 $i$ 段落在第 $i$ 个格子里，格内位置由黄金比错开 —— 确定性的，
 * 拖进度条时不会抖（`Math.random` 会让每帧重算的图形乱跳）。
 */
export function fragment(total: number, n: number): Interval[] {
  const count = Math.max(1, Math.round(n));
  const cell = 1 / count;
  const piece = Math.min(total, 1) / count;
  const out: Interval[] = [];
  for (let i = 0; i < count; i += 1) {
    const jitter = (i * 0.6180339887 + 0.137) % 1;
    const left = i * cell + (cell - piece) * jitter;
    out.push([left, left + piece]);
  }
  return out;
}

export interface Cut {
  /** $A\cap E$ */
  inside: Interval[];
  /** $A\setminus E$ */
  outside: Interval[];
  insideMeasure: number;
  outsideMeasure: number;
  /** $|A|$ */
  total: number;
  /** $|A\cap E|+|A\setminus E|-|A|$，可测时恒为 0 */
  gap: number;
}

/** 拿 $E$ 去切 $A$，把三块测度都算出来 */
export function cutBy(a: IntervalUnion, e: IntervalUnion): Cut {
  const inside = intersect(a, e);
  const outside = subtract(a, e);
  const insideMeasure = lengthOf(inside);
  const outsideMeasure = lengthOf(outside);
  const total = lengthOf(a);
  return {
    inside,
    outside,
    insideMeasure,
    outsideMeasure,
    total,
    gap: insideMeasure + outsideMeasure - total,
  };
}

/** 容量：$N$ 个长 $a$ 的副本，最多能塞进多长的容器 */
export function capacity(container: number, a: number, count: number): number {
  return Math.min(container, a * count);
}
