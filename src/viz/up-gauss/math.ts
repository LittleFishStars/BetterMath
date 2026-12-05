/**
 * Gauss 定理与静电场 · 纯数学
 *
 * 归一化：令 kQ = 1（k = 1/(4πε₀)），于是点电荷场 E(r) = 1/r²，
 * 闭合球面上的通量 ∮E·dS = 4πkQ = Q/ε₀ ≡ 4π ≈ 12.566。
 *
 * 球冠（半顶角 α）上的通量：dS 上 E 与法向同向，
 *   Φ_cap = E(R)·S_cap = (kQ/R²)·2πR²(1−cosα) = 2πkQ(1−cosα)。
 * α → π 时正好是整个球的 4πkQ —— 面积随 R² 增长、场随 1/R² 衰减，恰好抵消。
 *
 * 电荷在闭合面外时，穿入与穿出的场线成对抵消，净通量为 0。
 * 本文件只做数值与几何计算，不碰 DOM。
 */

/** 归一化的 kQ（k=1/(4πε₀)，Q=1） */
export const KQ = 1;

/** ε₀ 取 1/(4π)，使 Q/ε₀ = 4π 与 ∮E·dS 一致 */
export const EPSILON = 1 / (4 * Math.PI);

/** 点电荷在距离 r 处的场强大小 */
export function fieldMagnitude(r: number): number {
  return r > 0 ? KQ / (r * r) : Infinity;
}

/** 半径 R 的球面面积 */
export function sphereArea(R: number): number {
  return 4 * Math.PI * R * R;
}

/** 半顶角 alpha 的球冠面积 */
export function capArea(R: number, alpha: number): number {
  return 2 * Math.PI * R * R * (1 - Math.cos(alpha));
}

/** 球冠上的电通量：与 R 无关 */
export function capFlux(alpha: number): number {
  return 2 * Math.PI * KQ * (1 - Math.cos(alpha));
}

/** 整球通量（面内电荷） */
export const FULL_FLUX = 4 * Math.PI * KQ;

/** 电荷到球心距离 d、球半径 R 时的净通量：面内 4πkQ，面外 0 */
export function sphereFlux(d: number, R: number): number {
  return d < R ? FULL_FLUX : 0;
}

/** 面内电荷数（0 或 1） */
export function enclosed(d: number, R: number): number {
  return d < R ? 1 : 0;
}

/** 一条从电荷出发的射线与球面（截面圆）的交点及其穿出/穿入方向 */
export interface Crossing {
  readonly x: number;
  readonly y: number;
  /** +1 = 穿出（E·n>0），-1 = 穿入 */
  readonly sign: number;
}

/** 电荷在 (d,0)、球心在原点时，nRays 条均匀射线与半径 R 的截圆的全部交点 */
export function crossings(d: number, R: number, nRays = 18): Crossing[] {
  const out: Crossing[] = [];
  for (let i = 0; i < nRays; i += 1) {
    const a = (i / nRays) * Math.PI * 2 + 0.13;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const disc = d * d * ux * ux - d * d + R * R;
    if (disc < 0) continue;
    const sq = Math.sqrt(disc);
    for (const t of [-d * ux - sq, -d * ux + sq]) {
      if (t <= 1e-6) continue;
      const px = d + t * ux;
      const py = t * uy;
      const sign = (ux * px + uy * py) / R >= 0 ? 1 : -1;
      out.push({ x: px, y: py, sign });
    }
  }
  return out;
}

/** 点电荷在 (cx,cy) 时，场点 (px,py) 处的场矢量（归一化） */
export function fieldAt(px: number, py: number, cx: number, cy: number): [number, number] {
  const dx = px - cx;
  const dy = py - cy;
  const r2 = dx * dx + dy * dy;
  if (r2 < 1e-8) return [0, 0];
  const k = KQ / (r2 * Math.sqrt(r2));
  return [dx * k, dy * k];
}
