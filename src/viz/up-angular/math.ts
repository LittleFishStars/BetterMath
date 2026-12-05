/**
 * 角动量与转动 · 纯数学
 *
 * 圆盘（质量 m、半径 R）绕中心垂直轴转动，I = ½mR²。
 * 在半径 r 处施加切向力 F，力矩大小：
 *   τ = |r × F| = r·F（r 与 F 垂直，方向按右手定则垂直于盘面）
 * 转动定律：τ = Iα → α = τ/I
 * 从静止出发：ω(t) = α·t，角位移 φ(t) = ½α t²
 * 角动量：L = Iω
 * 转动动能：Ek = ½Iω²
 *
 * 数值例子（m=2kg, R=0.5m → I=0.25 kg·m²；F=4N, r=0.4m）：
 *   τ = 0.4·4 = 1.6 N·m
 *   α = 1.6 / 0.25 = 6.4 rad/s²
 *   t = 1s → ω = 6.4 rad/s，L = 0.25·6.4 = 1.6 kg·m²/s
 *   Ek = ½·0.25·6.4² = 5.12 J
 */

/** 圆盘绕中心轴的转动惯量 I = ½mR² */
export const inertiaDisk = (m: number, R: number): number =>
  0.5 * m * R * R;

/** 力矩大小（r 与 F 垂直）τ = rF */
export const torque = (r: number, F: number): number => r * F;

/** 角加速度 α = τ / I */
export const angularAccel = (tau: number, I: number): number => tau / I;

/** 角速度 ω = α t（从静止） */
export const angularVelocity = (alpha: number, t: number): number => alpha * t;

/** 角位移 φ = ½ α t²（从静止） */
export const angle = (alpha: number, t: number): number =>
  0.5 * alpha * t * t;

/** 角动量 L = Iω */
export const angularMomentum = (I: number, omega: number): number => I * omega;

/** 转动动能 Ek = ½Iω² */
export const rotationalKinetic = (I: number, omega: number): number =>
  0.5 * I * omega * omega;

/** 一小段时间后的角度序列（画旋转辐条用） */
export function spokeAngles(baseAngles: readonly number[], phi: number): number[] {
  return baseAngles.map((a) => a + phi);
}
