/**
 * 度量空间与开集（纯数学，不碰 DOM）
 *
 * 只做两件事：算距离、画单位球。
 *   · 欧氏度量 d₂：球是圆；
 *   · 最大度量 d∞：球是正方形 —— 同一个集合，在两种度量下「开球」长得不一样。
 */

export type Metric = 'euclid' | 'max';

export interface Vec {
  x: number;
  y: number;
}

/** 到原点的距离 */
export function radiusOf(p: Vec, metric: Metric): number {
  return metric === 'euclid'
    ? Math.hypot(p.x, p.y)
    : Math.max(Math.abs(p.x), Math.abs(p.y));
}

/** 两点间的距离（两种度量都满足三角不等式） */
export function distance(a: Vec, b: Vec, metric: Metric): number {
  return radiusOf({ x: a.x - b.x, y: a.y - b.y }, metric);
}

/** 单位球的轮廓（世界坐标）；d∞ 时返回正方形的四个角 */
export function unitBallOutline(
  center: Vec,
  radius: number,
  metric: Metric,
  steps = 96,
): Vec[] {
  if (metric === 'max') {
    const r = radius;
    return [
      { x: center.x - r, y: center.y - r },
      { x: center.x + r, y: center.y - r },
      { x: center.x + r, y: center.y + r },
      { x: center.x - r, y: center.y + r },
    ];
  }
  return Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) };
  });
}

export type PointKind = 'interior' | 'boundary' | 'exterior';

/** 相对单位球 {d(P,O) < 1} 的分类 */
export function classify(d: number): PointKind {
  if (Math.abs(d - 1) < 1e-9) return 'boundary';
  return d < 1 ? 'interior' : 'exterior';
}

/** 半径 r 的球能不能整个落在 S = {d<1} 里 */
export function ballFits(r: number, d: number): boolean {
  return r < 1 - d - 1e-9;
}

/**
 * 把点吸附到单位球面上。
 *
 * 边界是零测的，手工拖很难正好落上去；离得够近就投到球面上，
 * 读者才点得到「边界点」这一档。
 */
export function snapToSphere(p: Vec, metric: Metric, tolerance = 0.025): Vec {
  const d = radiusOf(p, metric);
  if (d < 1e-6) return p;
  if (Math.abs(d - 1) > tolerance) return p;
  return { x: p.x / d, y: p.y / d };
}
