/**
 * 电磁感应与 Faraday 定律 · 纯数学
 *
 *   Φ = B·A·cosθ（单匝线圈，θ 为法向与 B 的夹角）
 *   ε = −dΦ/dt —— 负号就是楞次定律：感应电流总反抗磁通的变化。
 * 磁铁靠近线圈时距离 d 减小、场强增大、Φ 增大，感应电流方向反转。
 * 归一化线圈面积 A = 1，磁铁场 B(d) = 2/(d²+0.8)。
 * 本文件只做计算，不碰 DOM。
 */

/** 线圈面积（归一化） */
export const AREA = 1;

/** 磁通量 Φ = B A cosθ */
export function flux(B: number, theta: number, area = AREA): number {
  return B * area * Math.cos(theta);
}

/** 磁铁在距离 d 处在线圈中心的场强（归一化） */
export function magnetField(d: number): number {
  return 2 / (d * d + 0.8);
}

/** 平均感应电动势 ε = −ΔΦ/Δt */
export function emf(phi0: number, phi1: number, dt: number): number {
  return dt > 0 ? -(phi1 - phi0) / dt : 0;
}

/**
 * 楞次定律：感应电流的方向（+1 / −1）。
 * Φ 增大时感应场反向（sign = −1），Φ 减小时同向（+1）。
 */
export function lenzSign(dPhi: number): number {
  return dPhi > 0 ? -1 : 1;
}

/** 线圈法向 θ 随时间变化的磁通序列（供绘图） */
export function fluxSeries(B: number, thetaFrom: number, thetaTo: number, steps = 120): Array<readonly [number, number]> {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = thetaFrom + ((thetaTo - thetaFrom) * i) / steps;
    return [theta, flux(B, theta)] as const;
  });
}
