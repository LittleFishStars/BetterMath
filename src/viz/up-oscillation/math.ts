/**
 * 简谐振动与能量 · 纯数学
 *
 *   x(t) = A cos(ωt + φ)，v(t) = −Aω sin(ωt + φ)
 *   E_k = ½mv²，E_p = ½kx²，ω² = k/m
 * 总能量 E = ½kA² 守恒：动能与势能此消彼长。
 * 归一化 m = 1，k = 4（ω = 2）。
 * 本文件只做计算，不碰 DOM。
 */

/** 质量与劲度系数（归一化，ω = sqrt(k/m) = 2） */
export const MASS = 1;
export const SPRING = 4;
export const OMEGA = Math.sqrt(SPRING / MASS);

/** 位移 x(t) = A cos(ωt + φ) */
export function displacement(A: number, omega: number, t: number, phi = 0): number {
  return A * Math.cos(omega * t + phi);
}

/** 速度 v(t) = −Aω sin(ωt + φ) */
export function velocity(A: number, omega: number, t: number, phi = 0): number {
  return -A * omega * Math.sin(omega * t + phi);
}

/** 动能 E_k = ½mv² */
export function kinetic(m: number, v: number): number {
  return 0.5 * m * v * v;
}

/** 弹性势能 E_p = ½kx² */
export function potentialE(k: number, x: number): number {
  return 0.5 * k * x * x;
}

/** 总能量 E = ½kA²（守恒量） */
export function total(k: number, A: number): number {
  return 0.5 * k * A * A;
}

/** 周期 T = 2π/ω */
export function period(omega: number): number {
  return (2 * Math.PI) / omega;
}

/** 一个周期内的位移曲线采样（供绘图） */
export function wavePath(A: number, omega: number, turns = 2, steps = 240): Array<readonly [number, number]> {
  const T = period(omega);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * turns * T;
    return [t, displacement(A, omega, t)] as const;
  });
}
