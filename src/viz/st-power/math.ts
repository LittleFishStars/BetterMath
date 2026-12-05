/**
 * 功效与样本量 —— 纯数学
 *
 * 单样本 z 检验（方差已知）：检验 H0: μ = μ0 与 H1: μ = μ0 + δ，
 * 显著性水平 α，样本量 n，标准差 σ。
 *
 * 第一类错误：H0 真却拒绝，概率恰为 α。
 * 第二类错误：H1 真却接受，把「拒绝域」搬到 H1 的世界里量一量——
 *   拒绝域是 x̄ > μ0 + z_{1−α} σ/√n，而 x̄ ~ N(μ0 + δ, σ²/n)，
 *   于是漏检概率
 *     β = Φ( z_{1−α} − δ√n / σ )，  功效 1 − β = 1 − Φ(z_{1−α} − λ)，λ = δ√n/σ。
 *
 * 效应量 δ/σ 固定时，λ 随 √n 增长：样本量翻四倍，λ 翻倍，功效才明显上去。
 */

/** 标准正态密度 */
export function normalPdf(x: number, mean = 0, sd = 1): number {
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

/** 标准正态分布函数 Φ(z)：用 erfc 近似，绝对误差 < 1.2e-7（Numerical Recipes） */
export function normalCdf(z: number): number {
  return 0.5 * erfc(-z / Math.SQRT2);
}

/** 互补误差函数 */
function erfc(x: number): number {
  const t = 1 / (1 + 0.5 * Math.abs(x));
  const y =
    t *
    Math.exp(
      -x * x -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t *
                      (-0.18628806 +
                        t *
                          (0.27886807 +
                            t *
                              (-1.13520398 +
                                t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? y : 2 - y;
}

/**
 * 标准正态分位数 z_p（p ∈ (0, 1)），二分法反解 Φ，
 * 精度 1e-12，比查表更稳且不引依赖。
 */
export function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  let lo = -8;
  let hi = 8;
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2;
    if (normalCdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface PowerParams {
  /** 备择假设下的均值偏移 δ（与 σ 同单位） */
  delta: number;
  /** 标准差 σ */
  sigma: number;
  /** 显著性水平 α */
  alpha: number;
  /** 样本量 n */
  n: number;
}

/** 非中心参数 λ = δ√n/σ */
export function noncentrality(p: PowerParams): number {
  return (p.delta * Math.sqrt(p.n)) / p.sigma;
}

/** 拒绝域阈值（以 μ0 为原点，标准化后就是 z_{1−α}） */
export function criticalZ(alpha: number): number {
  return normalQuantile(1 - alpha);
}

/** 第二类错误 β = Φ(z_{1−α} − λ) */
export function typeTwoError(p: PowerParams): number {
  return normalCdf(criticalZ(p.alpha) - noncentrality(p));
}

/** 功效 1 − β */
export function power(p: PowerParams): number {
  return 1 - typeTwoError(p);
}

/**
 * 反解样本量：给定 α、功效 1−β、效应量 δ/σ，
 *   n ≈ ( (z_{1−α} + z_{1−β}) σ / δ )²，向上取整。
 */
export function requiredSampleSize(alpha: number, targetPower: number, effect: number): number {
  if (!(effect > 0)) return Infinity;
  const z = normalQuantile(1 - alpha) + normalQuantile(targetPower);
  return Math.ceil((z / effect) ** 2);
}
