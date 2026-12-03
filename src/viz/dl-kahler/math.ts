/**
 * Hermite 与 Kähler 流形 —— 纯数学，不碰 DOM。
 *
 * Kähler 度量的核心事实：局部存在一个实函数 φ（Kähler 势），
 * 度量由 g_{i\bar j} = ∂²φ / ∂z_i ∂z̄_j 给出，Kähler 形式
 * ω = i ∂∂̄φ 自动闭（dω = 0）。度量在原点一阶平坦：g(0)=1、∇g(0)=0。
 *
 * 本模块取平坦 ℂ 的势 φ = |z|² 加一个 ε 阶扰动：
 *   φ(x, y) = r² + ε r⁴,   r² = x² + y²，
 * 对应度量系数（复坐标 z = x + iy 下 g_{z z̄} = Δφ / 4）：
 *   g(x, y) = 1 + 4 ε r²。
 * ε = 0 是平坦度量；ε > 0 让度量随 |z| 增大而弯曲。
 */

export type V3 = readonly [number, number, number];

/** Kähler 势 φ(x, y) = r² + ε r⁴ */
export function kahlerPotential(x: number, y: number, eps: number): number {
  const r2 = x * x + y * y;
  return r2 + eps * r2 * r2;
}

/** 度量系数 g_{z z̄}(x, y) = 1 + 4 ε r²（= Δφ/4） */
export function metricCoeff(x: number, y: number, eps: number): number {
  return 1 + 4 * eps * (x * x + y * y);
}

/**
 * Kähler 形式闭性的数值核验：ω = i ∂∂̄φ 由势给出，解析上 dω = 0 恒成立。
 * 这里对任一点用数值差分验证 ∂∂̄φ 的对称性（等价于 g 是实函数），
 * 返回残差（浮点量级）。
 */
export function closednessCheck(x: number, y: number, eps: number, h = 1e-4): number {
  // 复 ∂∂̄φ = (Δφ / 4) 是实值；用中心差分估 Δφ，与解析值 4 + 16εr² 比较
  const lap =
    (kahlerPotential(x + h, y, eps) - 2 * kahlerPotential(x, y, eps) + kahlerPotential(x - h, y, eps)) / (h * h) +
    (kahlerPotential(x, y + h, eps) - 2 * kahlerPotential(x, y, eps) + kahlerPotential(x, y - h, eps)) / (h * h);
  const analytic = 4 + 16 * eps * (x * x + y * y);
  return Math.abs(lap - analytic) / (Math.abs(analytic) || 1);
}

/** 在方形区域上采样一个高度场（供 Scene3D.surface 用，z = f(x, y)） */
export function heightField(
  f: (x: number, y: number) => number,
  domain: number,
): (u: number, v: number) => V3 {
  return (u: number, v: number) => {
    const x = -domain + 2 * domain * u;
    const y = -domain + 2 * domain * v;
    return [x, y, f(x, y)] as const;
  };
}
