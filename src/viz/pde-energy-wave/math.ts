/**
 * 波动方程的能量恒等式（纯数学，不碰 DOM）
 *
 * 弦长为 1，取单模驻波 u(x,t) = A sin(nπx) cos(nπct)。
 * 能量   E(t) = ½ ∫_0^1 (u_t² + c² u_x²) dx  =  T(t) + V(t)
 * 其中  T(t) = ½∫ u_t² 是动能，V(t) = ½c²∫ u_x² 是位能。
 *
 * 对整数 n：∫_0^1 sin²(nπx) dx = ∫_0^1 cos²(nπx) dx = 1/2，于是
 *   T(t) = A² c² n² π² / 4 · sin²(nπct)
 *   V(t) = A² c² n² π² / 4 · cos²(nπct)
 *   E    = A² c² n² π² / 4   （与 t 无关）
 */

/** 动能 */
export function kineticEnergy(amp: number, n: number, c: number, t: number): number {
  const b = c * n * Math.PI;
  const scale = (amp * amp * b * b) / 4;
  return scale * Math.sin(b * t) ** 2;
}

/** 位能 */
export function potentialEnergy(amp: number, n: number, c: number, t: number): number {
  const b = c * n * Math.PI;
  const scale = (amp * amp * b * b) / 4;
  return scale * Math.cos(b * t) ** 2;
}

/** 总能量（应恒定） */
export function totalEnergy(amp: number, n: number, c: number): number {
  return (amp * amp * c * c * n * n * Math.PI ** 2) / 4;
}

/** 位移 u(x,t) 本身，供弦形图使用 */
export function displacement(amp: number, n: number, c: number, x: number, t: number): number {
  return amp * Math.sin(n * Math.PI * x) * Math.cos(n * Math.PI * c * t);
}