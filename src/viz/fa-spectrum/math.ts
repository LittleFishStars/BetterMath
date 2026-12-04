/**
 * 谱与预解集的纯数学（不碰 DOM）
 *
 * 一句话：λ ∈ 谱 σ(T) ⟺ λI−T 不可逆；λ ∈ 预解集 ρ(T) ⟺ λI−T 有界可逆。
 *
 * 有限维（第一节）：A = [[2,1],[1,2]]，对称，特征值 1 与 3。
 *   · det(λI−A) = (λ−1)(λ−3) —— 行列式为 0 的时刻就是不可逆的时刻；
 *   · λI−A 把单位圆变成椭圆，两条半轴是 |λ−1| 与 |λ−3|，
 *     面积 π|det(λI−A)|，λ→1 或 3 时面积塌成 0；
 *   · 预解范数 ‖(λI−A)⁻¹‖ = 1 / min(|λ−1|,|λ−3|) = 1/dist(λ,σ(A))。
 *     最后这条与无限维的公式是同一个 —— 谱是「逆算子范数发散」的位置。
 *
 * 无限维（第二节）：L²[0,1] 上的乘法算子 (Tf)(t) = t·f(t)。
 *   · 谱是整个区间 [0,1]：λ 在区间内时 1/(λ−t) 无界，λI−T 不可逆；
 *   · 但一个特征函数都没有：(T−λI)f = 0 逐点给出 (t−λ)f(t) = 0，
 *     而 t−λ 只在单点为零，于是 f = 0（几乎处处）；
 *   · 谱内每一点仍是「近似特征值」：窄方波 f_ε（宽 2ε、高 1/√(2ε)）
 *     满足 ‖f_ε‖ = 1，而 ‖(T−λ)f_ε‖ = ε/√3 → 0。有单位向量逼近核，
 *     却没有单位向量落在核里 —— 这正是连续谱与特征值的分界；
 *   · 预解范数 ‖(λI−T)⁻¹‖ = 1/dist(λ, [0,1])，从区间外逼近时发散。
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** 页面上用的对称矩阵 A = [[2,1],[1,2]] */
export const A = { a: 2, b: 1, c: 1, d: 2 } as const;

/** A 的两个特征值（= 有限维的谱） */
export const FINITE_SPECTRUM = [1, 3] as const;

/** (λI−A)p —— det(λI−A) = (λ−2)² − 1 */
export function applyShift(lambda: number, p: Vec2): Vec2 {
  const s = lambda - A.a;
  return { x: s * p.x - A.b * p.y, y: -A.c * p.x + s * p.y };
}

/** det(λI−A) = (λ−1)(λ−3) */
export const detShift = (lambda: number): number => (lambda - 1) * (lambda - 3);

/** λI−A 是否可逆：有限维里就是行列式非零 */
export const invertible = (lambda: number): boolean => Math.abs(detShift(lambda)) > 1e-9;

/** λ 到最近特征值的距离；为 0 表示 λ 本身是特征值 */
export const distanceToFiniteSpectrum = (lambda: number): number =>
  Math.min(...FINITE_SPECTRUM.map((e) => Math.abs(lambda - e)));

/**
 * ‖(λI−A)⁻¹‖ = 1 / dist(λ, σ(A))。
 *
 * A 对称 ⇒ λI−A 正规，逆的谱范数就是 1/最小奇异值，而奇异值是 |λ−λᵢ|。
 * λ 落在谱上时逆不存在，返回 Infinity。
 */
export function resolventNormFinite(lambda: number): number {
  const distance = distanceToFiniteSpectrum(lambda);
  return distance <= 1e-9 ? Infinity : 1 / distance;
}

/** 单位圆的像的面积：π|det(λI−A)|，矩阵退化时塌成 0 */
export const imageArea = (lambda: number): number => Math.PI * Math.abs(detShift(lambda));

/** 单位圆在 λI−A 作用下的像（按角度采样，用于画椭圆） */
export function imageOfCircle(lambda: number, steps = 180): Vec2[] {
  return Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    return applyShift(lambda, { x: Math.cos(angle), y: Math.sin(angle) });
  });
}

/** 离 λ 最近的特征值对应的单位特征向量；λ 离所有特征值都远时返回 null */
export function kernelDirection(lambda: number, tol = 0.4): Vec2 | null {
  const r = Math.SQRT1_2;
  if (Math.abs(lambda - 1) <= tol) return { x: r, y: -r };
  if (Math.abs(lambda - 3) <= tol) return { x: r, y: r };
  return null;
}

/* ───────────── 无限维：乘法算子 (Tf)(t) = t·f(t) ───────────── */

/** 乘法算子的谱：整个闭区间 */
export const CONTINUOUS_SPECTRUM = [0, 1] as const;

export const inContinuousSpectrum = (lambda: number): boolean =>
  lambda >= CONTINUOUS_SPECTRUM[0] && lambda <= CONTINUOUS_SPECTRUM[1];

/** λ 到谱区间 [0,1] 的距离（区间内为 0） */
export function distanceToSpectrum(lambda: number): number {
  if (inContinuousSpectrum(lambda)) return 0;
  return lambda < 0 ? -lambda : lambda - 1;
}

/**
 * 预解算子的范数 ‖(λI−T)⁻¹‖ = 1/dist(λ, σ(T))，与有限维同一个公式。
 * λ 落在谱内时预解算子不存在，返回 Infinity。
 */
export function resolventNorm(lambda: number): number {
  const distance = distanceToSpectrum(lambda);
  return distance <= 1e-9 ? Infinity : 1 / distance;
}

/**
 * 谱内每个 λ 的特征函数个数：0。
 * (T−λI)f = 0 逐点给出 (t−λ)f(t) = 0，而 t−λ 只在单点为零，
 * 于是 f = 0（几乎处处）—— 谱点全是连续谱，不是特征值。
 */
export const EIGENFUNCTION_COUNT = 0;

/**
 * 近似特征函数 f_ε：在 [λ−ε, λ+ε] 上取常值 1/√(2ε)，其余为 0。
 *
 * 归一化让 ‖f_ε‖ = 1 —— 它是单位向量，却随 ε→0 越来越像「核里的东西」。
 * 窗口要留在 [0,1] 内，所以调用方得把 λ 夹到 [ε, 1−ε]。
 */
export const testBumpValue = (lambda: number, eps: number, t: number): number =>
  Math.abs(t - lambda) <= eps ? 1 / Math.sqrt(2 * eps) : 0;

/**
 * ‖(T−λ)f_ε‖ = ε/√3。
 *
 * 推导：∫(t−λ)²·(1/(2ε)) dt 在 [λ−ε, λ+ε] 上 = (1/(2ε))·(2ε³/3) = ε²/3。
 * ε→0 时残差趋于 0，但 f_ε 在 L² 里没有极限（它往一个点上塌）。
 */
export const nearEigenResidual = (eps: number): number => eps / Math.sqrt(3);
