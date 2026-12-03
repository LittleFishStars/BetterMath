/**
 * 张量积的数学（纯数学，不碰 DOM）
 *
 * V = W = ℝ²，基 e₁,e₂ 与 f₁,f₂。取单位向量
 *   v = (cos α, sin α) = (a, b)，w = (cos β, sin β) = (c, d)。
 * 纯张量 v⊗w 的四个分量就是 v_i·w_j：
 *
 *   v⊗w = ⎡ a c  a d ⎤
 *         ⎣ b c  b d ⎦
 *
 * 它的行列式恒为 0（秩 ≤ 1）—— 所以「纯张量」在一共 4 维的空间里只占 3 维：
 * 一个方程 det = 0 就把它切了出来。
 *
 * 相加才补上第 4 维。取 T(λ) = (1−λ)·v⊗w + λ·w⊗v，两个纯张量都秩 1，
 * 但相加之后一般不再是纯的：
 *   det T(λ) = −λ(1−λ)·(ad − bc)²，
 * 只有 λ ∈ {0,1} 或 v ∥ w 时才退回 0。λ = 1/2 时 |det| 最大，(ad−bc)²/4。
 *
 * 记号：分量矩阵 M_ij 与张量 Σ M_ij e_i ⊗ f_j 一一对应，所以 4 个分量 = 4 维。
 */

export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export type V2 = readonly [number, number];

export function unit(phi: number): V2 {
  return [Math.cos(phi), Math.sin(phi)];
}

/** 纯张量 v⊗w 的分量矩阵：M_ij = v_i w_j */
export function pureTensor(v: V2, w: V2): Mat2 {
  return { a: v[0] * w[0], b: v[0] * w[1], c: v[1] * w[0], d: v[1] * w[1] };
}

/** 两个张量按权重相加：(1−λ)P + λQ */
export function blendTensor(p: Mat2, q: Mat2, lambda: number): Mat2 {
  return {
    a: (1 - lambda) * p.a + lambda * q.a,
    b: (1 - lambda) * p.b + lambda * q.b,
    c: (1 - lambda) * p.c + lambda * q.c,
    d: (1 - lambda) * p.d + lambda * q.d,
  };
}

export function det(m: Mat2): number {
  return m.a * m.d - m.b * m.c;
}

/** det T(λ) 的解析式：−λ(1−λ)(ad − bc)² */
export function blendDet(v: V2, w: V2, lambda: number): number {
  const cross = v[0] * w[1] - v[1] * w[0];
  return -lambda * (1 - lambda) * cross * cross;
}

/** 2×2 张量 → 按行展开的四个分量 */
export function entries(m: Mat2): [number, number, number, number] {
  return [m.a, m.b, m.c, m.d];
}