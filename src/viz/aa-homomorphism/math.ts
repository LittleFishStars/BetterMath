/**
 * 群同态与第一同构定理 —— 纯数学
 *
 * 取同态 φ : Z_12 → Z_3，φ(n) = n mod 3。
 *   · ker φ = {0, 3, 6, 9}（4 阶），是 Z_12 的正规子群
 *   · im φ  = Z_3 = {0, 1, 2}（3 阶）
 *   · 核的陪集 = Z_12/ker φ 有 4 个元素，每个是一整条「纤维」{n, n+3, n+6, n+9}
 * 第一同构定理：Z_12 / ker φ ≅ im φ，且 |Z_12| = |ker φ| · |im φ|，即 12 = 4 × 3。
 */

export const G: readonly number[] = Array.from({ length: 12 }, (_, i) => i);

export const COD: readonly number[] = [0, 1, 2]; // 陪域 Z_3

/** 同态 φ(n) = n mod 3 */
export function phi(n: number): number {
  return ((n % 3) + 3) % 3;
}

/** 核 ker φ = {n ∈ Z_12 : φ(n) = 0} */
export const KERNEL: readonly number[] = G.filter((n) => phi(n) === 0);

/** 像 im φ */
export const IMAGE: readonly number[] = [...new Set(G.map(phi))].sort((a, b) => a - b);

/** 一条纤维（核的陪集）：{n ∈ G : φ(n) = y} */
export function fiber(y: number): readonly number[] {
  return G.filter((n) => phi(n) === y);
}

/** 全部纤维，按像值排序：FIBERS[y] = φ⁻¹(y) */
export const FIBERS: readonly (readonly number[])[] = [0, 1, 2].map((y) => fiber(y));

/** 自检：φ 是同态，且纤维划分 G，|G| = |ker| · |im| */
export function verify(): boolean {
  // 同态：φ(a+b) = φ(a)+φ(b)
  for (const a of G) {
    for (const b of G) {
      if (phi((a + b) % 12) !== (phi(a) + phi(b)) % 3) return false;
    }
  }
  // 纤维划分
  const flat = FIBERS.flat();
  if (new Set(flat).size !== G.length) return false;
  // 第一同构定理的数值：12 = 4 × 3
  if (KERNEL.length * IMAGE.length !== G.length) return false;
  return true;
}
