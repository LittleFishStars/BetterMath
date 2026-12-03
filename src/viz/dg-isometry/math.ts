/**
 * 等距变换与内蕴几何 —— 纯数学（不碰 DOM）
 *
 * 一张平面纸条按弧长卷成柱面：
 *
 *   (s, v) ↦ ( sin(κs)/κ, v, (1 − cos κs)/κ )
 *
 * 对 s 求导得 (cos κs, 0, sin κs)，长度恒为 1；对 v 求导得 (0, 1, 0)，长度也是 1，
 * 两者点积为 0。所以对任何 κ，第一基本形式都是
 *
 *   E = 1,  F = 0,  G = 1
 *
 * 与平面一字不差 —— 这就是「等距」：纸上的一切长度、夹角、面积在弯折后都不变。
 *
 * 变的只是它在空间里的样子。两个固定点之间的**空间直线**（弦）会缩短：
 * 沿 s 方向相距 L 的两点，弦长 = 2 sin(κL/2)/κ = L·sinc(κL/2)。
 * 曲面上的居民量不到这个量，因为他只能沿着曲面走。
 */

export type Vec3 = readonly [number, number, number];

/** 纸条在参数平面上的半宽：s ∈ [−0.85, 0.85]、v ∈ [−0.6, 0.6] */
export const PAPER = { halfS: 0.85, halfV: 0.6 } as const;

/** 纸上画的圆：半径 0.5，周长 2π·0.5 = 3.1416 */
export const CIRCLE_R = 0.5;

/** 两个定点：沿 s 方向相距 2 × 0.7 = 1.4 */
export const CHORD_HALF = 0.7;

/** 最大弯曲：κ = 2.4 时纸条卷过 2.4 × 1.7 ≈ 2.04 弧度 */
export const KAPPA_MAX = 2.4;

const TAU = Math.PI * 2;

/** 把纸条上的点 (s, v) 弯到空间里。κ = 0 时就是平面本身。 */
export function bendPoint(s: number, v: number, kappa: number): Vec3 {
  if (Math.abs(kappa) < 1e-9) return [s, v, 0];
  const x = kappa * s;
  // 小角度时 1 − cos 会损失精度，用级数：z = κs²/2 − κ³s⁴/24
  if (Math.abs(x) < 1e-2) {
    const k2 = kappa * kappa;
    return [
      s - (k2 * s * s * s) / 6 + (k2 * k2 * s * s * s * s * s) / 120,
      v,
      (kappa * s * s) / 2 - (kappa * k2 * s * s * s * s) / 24,
    ];
  }
  return [Math.sin(x) / kappa, v, (1 - Math.cos(x)) / kappa];
}

/** 纸上以原点为心、半径 r 的圆（参数平面里的采样点） */
export function paperCircle(radius = CIRCLE_R, count = 140): Array<readonly [number, number]> {
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = (TAU * i) / count;
    return [radius * Math.cos(a), radius * Math.sin(a)] as const;
  });
}

/** 把纸上的圆弯到曲面上 */
export function circleOnSurface(kappa: number, radius = CIRCLE_R, count = 140): Vec3[] {
  return paperCircle(radius, count).map(([s, v]) => bendPoint(s, v, kappa));
}

/** 折线总长（闭合时补上最后一段） */
export function polylineLength(points: readonly Vec3[], closed = false): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    total += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  if (closed && points.length > 1) {
    const a = points[points.length - 1];
    const b = points[0];
    total += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return total;
}

/** 两点在纸上的距离（沿 s 方向），也就是贴在曲面上的弧长 */
export const PAPER_SPAN = CHORD_HALF * 2;

/**
 * 同一对点在空间里的直线距离。
 * 沿 s 方向相距 L = 2h 的两点，弦长 = 2 sin(κh)/κ；κ → 0 时退回 L。
 */
export function chordLength(kappa: number, half = CHORD_HALF): number {
  const L = half * 2;
  if (Math.abs(kappa) < 1e-9) return L;
  return (2 * Math.sin(kappa * half)) / kappa;
}

/** sin x / x，x = 0 处取 1 */
export function sinc(x: number): number {
  if (Math.abs(x) < 1e-9) return 1;
  return Math.sin(x) / x;
}

/** 弦长 / 弧长 = sinc(κL/2) = sinc(θ/2)，θ 是这段纸卷过的总转角 */
export function shrinkRatio(totalTurn: number): number {
  return sinc(totalTurn / 2);
}

/** 蝴蝶结：由两点处的弯曲折角换算回 κ（θ = κL） */
export function kappaOfTurn(totalTurn: number): number {
  return totalTurn / PAPER_SPAN;
}

/** 弦对应的总转角（θ = κL） */
export function turnOf(kappa: number): number {
  return kappa * PAPER_SPAN;
}
