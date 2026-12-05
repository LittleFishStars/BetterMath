/**
 * 机械波与干涉 · 纯数学（不碰 DOM）
 *
 * 行波：  y(x,t) = A cos(kx - ωt)，λ = 2π/k，T = 2π/ω。
 * 两列同频相干波，程差 Δ：
 *   y₁ = A cos(kx - ωt)，y₂ = A cos(k(x-Δ) - ωt)
 *   y = y₁ + y₂ = 2A cos(kΔ/2) cos(kx - ωt - kΔ/2)
 * 合振幅 Aᵣ = 2A |cos(kΔ/2)|：Δ=0 加强，Δ=λ/2 抵消。
 */
const TWO_PI = Math.PI * 2;

/** 演示用的波长与周期（都取 1 个屏幕单位） */
export const WAVE = { A: 1, lambda: 1, period: 1 } as const;
export const K = TWO_PI / WAVE.lambda;
export const OMEGA = TWO_PI / WAVE.period;

/** 单列行波在 x、t 处的位移 */
export function wave(x: number, t: number): number {
  return WAVE.A * Math.cos(K * x - OMEGA * t);
}

/** 第二列波：相对第一列向 +x 方向错开程差 delta */
export function waveShifted(x: number, t: number, delta: number): number {
  return WAVE.A * Math.cos(K * (x - delta) - OMEGA * t);
}

/** 叠加后的位移，逐点相加 */
export function superpose(x: number, t: number, delta: number): number {
  return wave(x, t) + waveShifted(x, t, delta);
}

/** 合振幅：2A|cos(kΔ/2)| */
export function resultantAmplitude(delta: number): number {
  return Math.abs(2 * WAVE.A * Math.cos((K * delta) / 2));
}

/** 叠加后的相位中心，用于画包络线 */
export function resultantPhase(delta: number): number {
  return (K * delta) / 2;
}

/** 验算：Δ=0 → 2A；Δ=λ/2 → 0；Δ=λ → 2A */
export const EXAMPLE = {
  delta: 0.25, // 演示初值：λ/4，合振幅 √2 A
  xRange: [-2, 2],
} as const;
