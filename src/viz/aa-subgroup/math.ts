/**
 * 子群与陪集 —— 纯数学
 *
 * 取 G = Z_12（模 12 加法群），子群 H = ⟨4⟩ = {0, 4, 8}（3 阶）。
 * 左陪集（加法群里就是 g + H）把 G 划成 4 个大小为 3 的块：
 *   0+H = {0,4,8}, 1+H = {1,5,9}, 2+H = {2,6,10}, 3+H = {3,7,11}
 * Lagrange：|G| = |H| · [G:H]，即 12 = 3 × 4。
 */

/** G = Z_12 的元素：0..11 */
export const G: readonly number[] = Array.from({ length: 12 }, (_, i) => i);

/** 子群 H = ⟨4⟩ 的元素 */
export const H: readonly number[] = [0, 4, 8];

/** 模 12 加法 */
export function add(a: number, b: number): number {
  return (a + b) % 12;
}

/** g + H：一个陪集（结果按数值升序） */
export function coset(g: number): readonly number[] {
  return H.map((h) => add(g, h)).sort((a, b) => a - b);
}

/** 每个元素所属的陪集代表（0,1,2,3 中唯一的那个） */
export function cosetRepresentative(g: number): number {
  return ((g % 4) + 4) % 4;
}

/** 全部 4 个陪集：COSETS[c] = c + H */
export const COSETS: readonly (readonly number[])[] = [0, 1, 2, 3].map((c) => coset(c));

/** 陪集数量（指数 [G:H]） */
export const INDEX = COSETS.length;

/** 是否属于 H（子群判定） */
export function inH(g: number): boolean {
  return H.includes(g);
}

/** 自检：陪集确实构成 G 的一个划分（不相交、并集为 G），且每个陪集大小 = |H| */
export function verifyPartition(): boolean {
  const flat = COSETS.flat();
  // 并集 = G（12 个元素、无重复）
  const unique = new Set(flat);
  if (unique.size !== G.length) return false;
  for (const x of G) if (!unique.has(x)) return false;
  // 每个陪集大小 = |H|
  if (!COSETS.every((c) => c.length === H.length)) return false;
  // 两两不相交
  for (let i = 0; i < COSETS.length; i += 1) {
    for (let j = i + 1; j < COSETS.length; j += 1) {
      if (COSETS[i].some((x) => COSETS[j].includes(x))) return false;
    }
  }
  return true;
}

/**
 * 反例：说明「|H| 整除 |G|」只是必要条件，不是任意子群都存在。
 * 这里给出的是 A4（12 阶交错群）没有 6 阶子群这一经典事实的说明性数据，
 * 供结论幕标注「不是随便什么大小都行」。
 */
export const LAGRANGE_NOTE = 'A4 有 12 阶，但没有 6 阶子群：整除只是必要条件';
