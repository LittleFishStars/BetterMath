/**
 * 量子初步与光电效应 · 纯数学（不碰 DOM）
 *
 * 单个光子的能量 E=hν；电子逃出金属要花逸出功 W；
 * 最大初动能 K_max = hν - W（若 hν<W 则没有光电子）。
 * 这里 ν 以 10^15 Hz 为单位，h=4.1357 eV·(10^15 Hz)⁻¹，
 * 所以 E 与 W、K 都直接用 eV。
 */
export const PLANCK = 4.1357; // eV / (10^15 Hz)

/** 光子能量（eV），nu 单位 10^15 Hz */
export function photonEnergy(nu: number): number {
  return PLANCK * nu;
}

/** 光电子最大初动能（eV），非负 */
export function maxKinetic(nu: number, work: number): number {
  return Math.max(0, photonEnergy(nu) - work);
}

/** 截止频率（单位 10^15 Hz） */
export function thresholdFrequency(work: number): number {
  return work / PLANCK;
}

/** 能量守恒式，验证用：E = W + K */
export function energyBalance(nu: number, work: number): number {
  return work + maxKinetic(nu, work);
}

/** 验算：ν=0.9×10^15 Hz、W=2.3 eV → E≈3.722 eV，K≈1.422 eV，ν0≈0.556 */
export const EXAMPLE = {
  nu: 0.9,
  work: 2.3, // 钠
  nuMin: 0.2,
  nuMax: 1.5,
  workMin: 1.5,
  workMax: 5,
} as const;
