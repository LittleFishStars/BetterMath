/** 二次曲面的 trace（截线）法 · 纯数学，取 a=b=c=1 */
export type V3 = readonly [number, number, number];
export type QuadricKind = 'ellipsoid' | 'one-sheet' | 'two-sheet';

export const TAU = Math.PI * 2;

export interface Trace {
  /** 水平截线是椭圆；无实截线时为空 */
  readonly kind: 'ellipse' | 'none';
  /** 椭圆半轴（a=b=1 时两个半轴相等） */
  readonly radius: number;
}

/**
 * 水平面 z=z₀ 的截线（x²+y² 的取值即截线半径的平方）：
 * 椭球   x²+y²+z²=1        → x²+y² = 1-z₀²
 * 单叶   x²+y²-z²=1        → x²+y² = 1+z₀²
 * 双叶   z²-x²-y²=1        → x²+y² = z₀²-1，|z₀|<1 时无实截线
 */
export function traceAt(kind: QuadricKind, z0: number): Trace {
  const factor =
    kind === 'ellipsoid' ? 1 - z0 * z0
      : kind === 'one-sheet' ? 1 + z0 * z0
        : z0 * z0 - 1;
  if (factor < -1e-9) return { kind: 'none', radius: 0 };
  return { kind: 'ellipse', radius: Math.sqrt(Math.max(0, factor)) };
}

/** 截线上的采样点，z 恒为 z₀ */
export function tracePoints(z0: number, radius: number, steps = 96): V3[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const az = (i / steps) * TAU;
    return [radius * Math.cos(az), radius * Math.sin(az), z0];
  });
}

/** 椭球面参数化 */
export function ellipsoidPoint(az: number, pol: number): V3 {
  return [Math.sin(pol) * Math.cos(az), Math.sin(pol) * Math.sin(az), Math.cos(pol)];
}

/** 单叶双曲面：喉圆半径 1，随 |z| 增大 */
export function oneSheetPoint(az: number, z: number): V3 {
  const r = Math.sqrt(1 + z * z);
  return [r * Math.cos(az), r * Math.sin(az), z];
}

/** 双叶双曲面的一叶：z ≥ 1，r = √(z²-1) */
export function twoSheetPoint(az: number, z: number): V3 {
  const r = Math.sqrt(Math.max(0, z * z - 1));
  return [r * Math.cos(az), r * Math.sin(az), z];
}
