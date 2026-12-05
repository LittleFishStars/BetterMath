/**
 * 三角函数：y = A sin(ωx + φ) 的纯数学部分。
 * 不含 DOM / 渲染代码，可被单独测试。
 */

export const TAU = Math.PI * 2;

/** y = A sin(ωx + φ) 在 x 处的值 */
export function sinValue(A: number, omega: number, phi: number, x: number): number {
  return A * Math.sin(omega * x + phi);
}

/** 周期 T = 2π / |ω| */
export function periodOf(omega: number): number {
  return TAU / Math.abs(omega);
}

/** 相位平移量（把 sin(ωx) 向右/左移多少）：φ = -ω·s，即 s = -φ/ω */
export function phaseShiftOf(phi: number, omega: number): number {
  return -phi / omega;
}

/** 三分量组合成显示字符串（供读数用） */
export function describe(A: number, omega: number, phi: number): string {
  const amp = Math.abs(A) < 1e-9 ? 0 : A;
  const omg = omega;
  const ph = Math.abs(phi) < 1e-9 ? 0 : phi;
  const ampStr = Math.abs(amp - 1) < 1e-9 ? (amp < 0 ? '-' : '') : `${Math.round(amp * 10) / 10}·`;
  const omgStr = Math.abs(omg - 1) < 1e-9 ? '' : `${Math.round(omg * 10) / 10}·`;
  const phiStr = ph === 0 ? '' : ph > 0 ? `+${Math.round(ph * 100) / 100}` : `${Math.round(ph * 100) / 100}`;
  return `${ampStr}sin(${omgStr}x${phiStr})`;
}