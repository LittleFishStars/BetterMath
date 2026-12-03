/**
 * 基数与对等（纯数学，不碰 DOM）
 *
 * 三件事：
 *   ① ℕ 与 ℤ 的双射 —— 把 0, −1, 1, −2, 2 … 交错排开；
 *   ② 整数对的康托尔配对 —— 斜线枚举，p、q 两个下标换成一个序号；
 *   ③ 0/1 数列的对角线表 —— 逐位取反得到「不在表中」的新串。
 */

/** ℕ（0 起）到 ℤ 的双射：0→0，1→1，2→−1，3→2，4→−2… */
export function bijectionToZ(n: number): number {
  if (n === 0) return 0;
  const k = Math.ceil(n / 2);
  return n % 2 === 1 ? k : -k;
}

/** 三角数 T(m) = 0 + 1 + … + m */
export function triangle(m: number): number {
  return (m * (m + 1)) / 2;
}

/**
 * (p, q)（都从 1 开始）在斜线枚举里的序号（从 1 开始）。
 *
 * 按 p + q 分层，层内按 p 递增：
 *   (1,1)=1 → (1,2)=2 → (2,1)=3 → (1,3)=4 → (2,2)=5 → (3,1)=6 …
 */
export function cantorPairIndex(p: number, q: number): number {
  return triangle(p + q - 2) + p;
}

/** 康托尔配对的逆：序号 → 整数对 */
export function cantorUnpair(index: number): { p: number; q: number } {
  let layer = 0;
  while (triangle(layer + 1) < index) layer += 1;
  const offset = index - triangle(layer);
  return { p: offset, q: layer + 2 - offset };
}

/** 分数 p/q 的最简记号，用来判重 */
export function reduced(p: number, q: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const g = gcd(p, q) || 1;
  return `${p / g}/${q / g}`;
}

/**
 * [0,1] 里有理数的枚举（按 p + q 分层，重复的分数跳过）。
 *
 * 返回前 count 个不同的分数值；这就是「有理数能排成一列」的具体排法。
 */
export function enumerateRationals(count: number): number[] {
  const out: number[] = [];
  const seen = new Set<string>();
  for (let layer = 1; out.length < count && layer < 400; layer += 1) {
    for (let p = 0; p <= layer; p += 1) {
      const q = layer - p;
      if (q < 1) continue;
      if (p > q) continue;
      const key = reduced(p, q);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(p / q);
      if (out.length >= count) break;
    }
  }
  return out;
}

/** 确定性伪随机：拖动进度条时每帧重算也不能抖动 */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** n×n 的 0/1 位串表：第 j 行就是「排在第 j 个的实数」的展开 */
export function bitsTable(n: number, seed: number): boolean[][] {
  const next = seeded(seed);
  return Array.from({ length: n }, () => Array.from({ length: n }, () => next() > 0.5));
}

/** 对角线取反：第 k 位取第 k 行的第 k 位再取反 */
export function flippedDiagonal(table: readonly (readonly boolean[])[]): boolean[] {
  return table.map((row, k) => !row[k]);
}

/** 两串在第几位开始不同（找不到返回 −1） */
export function firstDiff(a: readonly boolean[], b: readonly boolean[]): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) if (a[i] !== b[i]) return i;
  return -1;
}

/** 新串与表中每一行都不同吗 —— 不同在第 k 行就是第 k 位 */
export function differsEverywhere(
  table: readonly (readonly boolean[])[],
  target: readonly boolean[],
): boolean {
  return table.every((row, k) => row[k] !== target[k]);
}
