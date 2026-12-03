/**
 * 导数：纯数学（不碰 DOM）
 */

export type Kind = 'square' | 'cubic';

export const square = (x: number): number => x * x;

export const cubic = (x: number): number => x * x * x - 3 * x;

/** 在 ±1 处折一下的曲线：x=1 是尖点，左右切线斜率异号 */
export const absSquare = (x: number): number => Math.abs(x * x - 1);

export const FN: Record<Kind, (x: number) => number> = { square, cubic };

/** 割线斜率 (f(x₀+h) − f(x₀)) / h */
export function secantSlope(f: (x: number) => number, x0: number, h: number): number {
  if (h === 0) return Number.POSITIVE_INFINITY;
  return (f(x0 + h) - f(x0)) / h;
}

/** 解析导数，画切线用 */
export function tangentSlope(kind: Kind, x: number): number {
  return kind === 'square' ? 2 * x : 3 * x * x - 3;
}

/** 左右差商（尖点处用） */
export function oneSided(f: (x: number) => number, x0: number, h: number): { left: number; right: number } {
  return {
    right: (f(x0 + h) - f(x0)) / h,
    left: (f(x0 - h) - f(x0)) / -h,
  };
}

/** 把直线 y=y₀+m(x−x₀) 裁到矩形 [xlo,xhi]×[ylo,yhi] 内，给 SVG 用 */
export function clipLine(
  x0: number,
  y0: number,
  slope: number,
  xlo: number,
  xhi: number,
  ylo: number,
  yhi: number,
): readonly [readonly [number, number], readonly [number, number]] | null {
  const xAt = (y: number): number => x0 + (y - y0) / slope;
  if (Math.abs(slope) < 1e-9) {
    if (y0 < ylo || y0 > yhi) return null;
    return [
      [xlo, y0],
      [xhi, y0],
    ];
  }
  const a = xAt(ylo);
  const b = xAt(yhi);
  const lo = Math.max(xlo, Math.min(a, b));
  const hi = Math.min(xhi, Math.max(a, b));
  if (lo > hi) return null;
  return [
    [lo, y0 + slope * (lo - x0)],
    [hi, y0 + slope * (hi - x0)],
  ];
}
