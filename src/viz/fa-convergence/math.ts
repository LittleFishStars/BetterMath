/**
 * 强收敛、弱收敛与一致收敛的纯数学（不碰 DOM）
 *
 * 全程在 ℓ² 里：范数 ‖x‖ = √(Σ x_k²)；测试泛函就是 ℓ² 中的向量 y，
 * 它把 x 读成一个标量 ⟨y,x⟩ = Σ y_k x_k —— Hilbert 空间里有界线性泛函
 * 全都是这个形状，所以「对所有 y 检验」就等于「对所有连续线性泛函检验」。
 *
 *   · 坐标逐点收敛：每个固定的 k 上，x_n(k) → x(k)；
 *   · 弱收敛：每个测试泛函 y 下，⟨y, x_n⟩ → ⟨y, x⟩；
 *   · 强（范数）收敛：‖x_n − x‖ → 0；
 *   · 一致收敛（C[0,1] 上）：sup_t |f_n(t) − f(t)| → 0，即 sup 范数下的强收敛。
 *
 * 强度关系：一致收敛 ⟹ 强收敛 ⟹ 弱收敛 ⟹ 坐标逐点收敛，反向都不成立。
 * 本页用三个能数值验证的序列：
 *   e_n（标准基）        —— 坐标收敛、弱收敛，但不强收敛（‖e_n‖ ≡ 1）
 *   x_n = x 的前 n 项    —— 强收敛，误差有闭式
 *   t^n（C[0,1]）        —— 逐点收敛，但不一致收敛（sup 差距恒为 1）
 */

/** ℓ² 范数 ‖x‖ = √(Σ x_k²) */
export function l2Norm(x: readonly number[]): number {
  return Math.sqrt(x.reduce((sum, v) => sum + v * v, 0));
}

/** 内积 ⟨y, x⟩ = Σ y_k x_k —— 测试泛函把向量读成一个数 */
export function inner(y: readonly number[], x: readonly number[]): number {
  return x.reduce((sum, v, i) => sum + v * (y[i] ?? 0), 0);
}

/** 标准基向量 e_n（下标从 1 起）：只有第 n 个分量是 1，其余为 0 */
export function unitVec(index: number, len: number): number[] {
  const out = new Array<number>(len).fill(0);
  if (index >= 1 && index <= len) out[index - 1] = 1;
  return out;
}

/**
 * ⟨y, e_n⟩ 只会取出 y 的第 n 个分量 —— 弱收敛的读数就是它。
 * 换言之：拿标准基去检验弱收敛，测到的正是「坐标逐点收敛」这个最弱的性质。
 */
export function unitReadout(y: readonly number[], index: number): number {
  return y[index - 1] ?? 0;
}

/** 强收敛的极限向量 x：x_k = 2^{-k}（属于 ℓ²，‖x‖ = 1/√3 ≈ 0.577） */
export function geometricLimit(len: number): number[] {
  const out: number[] = [];
  for (let k = 1; k <= len; k += 1) out.push(2 ** -k);
  return out;
}

/** 强收敛序列：x_n 取 x 的前 n 项，之后补 0（第 n 项之后全是 0） */
export function geometricPrefix(n: number, len: number): number[] {
  return geometricLimit(len).map((v, i) => (i < n ? v : 0));
}

/**
 * ‖x_n − x‖ 的闭式：Σ_{k>n} 4^{-k} = (4/3)·4^{-(n+1)}。
 *
 * 这里用闭式而不是「截到第 N 项求和」，读数才和无限维的定义一致 ——
 * 截断会把窗口外的尾巴悄悄丢掉，图形与数字就对不上了。
 */
export function prefixError(n: number): number {
  return Math.sqrt((4 / 3) * 4 ** (-(n + 1)));
}

/** 测试泛函 y_k = 1/k^p；p > 1/2 时 y 属于 ℓ² */
export function testFunctional(p: number, len: number): number[] {
  const out: number[] = [];
  for (let k = 1; k <= len; k += 1) out.push(k ** -p);
  return out;
}

/**
 * ‖y‖（y_k = 1/k^p）：先加到 20000 项，再用积分补尾。
 *
 * 直接截断会让 p 靠近 1/2 时读数明显偏小（那一支衰减最慢）。
 */
export function testNorm(p: number): number {
  const n = 20000;
  let sum = 0;
  for (let k = 1; k <= n; k += 1) sum += k ** (-2 * p);
  sum += n ** (1 - 2 * p) / (2 * p - 1);
  return Math.sqrt(sum);
}

/** 函数序列 f_n(t) = t^n，在 [0,1] 上考察 */
export function uniformPower(n: number, t: number): number {
  return t ** n;
}

/** 逐点极限：t < 1 时是 0，t = 1 时恒为 1（极限函数因此不连续） */
export function powerLimit(t: number): number {
  return t >= 1 ? 1 : 0;
}

/**
 * 一致收敛的差距 sup_t |f_n(t) − f(t)|。
 *
 * 在 t→1⁻ 处 f_n(t)→1 而 f(t)=0，所以上确界恒为 1（在 t=1 处取不到），
 * 与 n 无关 —— 这条差距永远到不了 0，逐点收敛就不是一致收敛。
 */
export function uniformGap(): number {
  return 1;
}
