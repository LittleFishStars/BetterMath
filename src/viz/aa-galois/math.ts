/**
 * 伽罗瓦理论导引（纯数学，不碰 DOM）
 *
 * 例子：K = Q(√2, √3) / Q。
 *   次数：Q ⊂ Q(√2) ⊂ K 是一层一层的 2 次扩张，[K:Q] = 4。
 *   自同构：√2 与 √3 各自可以换号，共 2×2 = 4 个：
 *     id、σ（√2 ↦ −√2）、τ（√3 ↦ −√3）、στ（两者都换号）。
 *   每个非恒等元都是 2 阶，所以群 ≅ Z/2 × Z/2。
 *
 * 伽罗瓦对应（中间域 ↔ 子群，两者互为反序）：
 *   Q(√2,√3) ↔ {id}      Q(√3) ↔ {id, σ}
 *   Q(√6)     ↔ {id, στ}  Q(√2) ↔ {id, τ}
 *   Q         ↔ 整个群
 * 每个中间域的次数 × 它固定子群的阶 = 4。
 */

export type Sign = 1 | -1;

export interface Automorphism {
  readonly id: string;
  /** 显示名 */
  readonly name: string;
  /** σ(√2) = s2 · √2 */
  readonly s2: Sign;
  /** σ(√3) = s3 · √3 */
  readonly s3: Sign;
  /** 一句话说明它做了什么 */
  readonly action: string;
}

export const ID: Automorphism = { id: 'id', name: 'id', s2: 1, s3: 1, action: '什么都不动' };
export const SIGMA: Automorphism = {
  id: 'sigma',
  name: 'σ',
  s2: -1,
  s3: 1,
  action: '√2 ↦ −√2',
};
export const TAU: Automorphism = { id: 'tau', name: 'τ', s2: 1, s3: -1, action: '√3 ↦ −√3' };
export const SIGMA_TAU: Automorphism = {
  id: 'sigma-tau',
  name: 'στ',
  s2: -1,
  s3: -1,
  action: '√2、√3 都换号',
};

/** 群 G = Gal(K/Q)，四个元素 */
export const GROUP: readonly Automorphism[] = [ID, SIGMA, TAU, SIGMA_TAU];

/** 复合：先 a 后 b */
export function compose(a: Automorphism, b: Automorphism): Automorphism {
  const s2 = (a.s2 * b.s2) as Sign;
  const s3 = (a.s3 * b.s3) as Sign;
  return GROUP.find((g) => g.s2 === s2 && g.s3 === s3) ?? ID;
}

/** 逆元：这里每个元的阶都是 2，所以逆元就是自身 */
export const inverse = (a: Automorphism): Automorphism => a;

export interface IntermediateField {
  readonly id: string;
  readonly label: string;
  /** [K : Q] */
  readonly degree: number;
  /** 生成元，写在 Q(√2,√3) 里 */
  readonly generators: readonly string[];
}

export const FIELDS: readonly IntermediateField[] = [
  { id: 'Q', label: 'ℚ', degree: 1, generators: [] },
  { id: 'Q(sqrt2)', label: 'ℚ(√2)', degree: 2, generators: ['√2'] },
  { id: 'Q(sqrt3)', label: 'ℚ(√3)', degree: 2, generators: ['√3'] },
  { id: 'Q(sqrt6)', label: 'ℚ(√6)', degree: 2, generators: ['√6'] },
  { id: 'K', label: 'ℚ(√2,√3)', degree: 4, generators: ['√2', '√3'] },
];

/**
 * 自同构固定了哪个中间域。
 *
 * 固定的基向量越多，固定域越大；这里直接按「固定 √3 / √2 / √6」判定。
 */
export function fixedFieldOf(a: Automorphism): string {
  if (a.s2 === 1 && a.s3 === 1) return 'K';
  if (a.s2 === -1 && a.s3 === 1) return 'Q(sqrt3)';
  if (a.s2 === 1 && a.s3 === -1) return 'Q(sqrt2)';
  return 'Q(sqrt6)';
}

/** 固定某个中间域的子群（阶 = 4 / 次数） */
export function fixedSubgroupOf(fieldId: string): Automorphism[] {
  if (fieldId === 'K') return [ID];
  if (fieldId === 'Q') return [...GROUP];
  return [ID, ...GROUP.filter((a) => fixedFieldOf(a) === fieldId)];
}

/** 中间域的次数 × 固定子群的阶 = 群阶（伽罗瓦对应的基本定理） */
export function galoisIndex(fieldId: string): number {
  const field = FIELDS.find((f) => f.id === fieldId);
  if (!field) return 0;
  return field.degree * fixedSubgroupOf(fieldId).length;
}

/** 群阶 */
export const groupOrder = GROUP.length;
