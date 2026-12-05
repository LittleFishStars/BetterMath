/**
 * 留数算实积分（纯数学，不碰 DOM）
 *
 * 两类最常见的「把实积分转成围道积分」：
 *
 * ① 三角积分  ∫_0^{2π} R(cosθ, sinθ) dθ
 *    令 z = e^{iθ}，cosθ=(z+z⁻¹)/2，sinθ=(z−z⁻¹)/(2i)，dθ = dz/(iz)，
 *    积分变成单位圆 |z|=1 上的围道积分，取圆内极点留数。
 *
 *    例子：∫_0^{2π} dθ/(a+cosθ) = 2π/√(a²−1)，a>1。
 *    代入得 ∮ (2/i)·dz/(z²+2az+1)，两根 z± = −a ± √(a²−1)，互为倒数，
 *    只有 z₊ = −a+√(a²−1) 落在单位圆内。于是
 *    ∫ = 2πi·(2/i)·Res = 2πi·(2/i)·1/(2√(a²−1)) = 2π/√(a²−1)。
 *
 * ② 无穷积分  ∫_{-∞}^{∞} P(x)/Q(x) dx（deg Q ≥ deg P + 2，Q 在实轴无零点）
 *    取围道 = 实轴 [−R, R] + 上半大圆弧，弧上积分 → 0，于是
 *    ∫ = 2πi · Σ（上半平面内的留数）。
 *
 *    例子：∫_{-∞}^{∞} dx/(1+x⁴) = π/√2。
 *    1+z⁴ 的四个根在 e^{iπ/4}, e^{3iπ/4}, e^{5iπ/4}, e^{7iπ/4}；
 *    上半平面两个各留数 −z_k/4（因 z_k⁴=−1 ⇒ z_k³=−1/z_k，1/(4z_k³)=−z_k/4），
 *    Σ = −(e^{iπ/4}+e^{3iπ/4})/4 = −i√2/4，乘 2πi 得 π√2/2 = π/√2。
 */
export type Point = readonly [number, number];

/** 点 z 是否在单位圆内 */
export function insideUnit(z: Point): boolean {
  return z[0] * z[0] + z[1] * z[1] < 1;
}

// ── ① 三角积分 ─────────────────────────────────────────
/** ∫_0^{2π} dθ/(a+cosθ) 的闭式 = 2π/√(a²−1) */
export function trigIntegral(a: number): number {
  const d = a * a - 1;
  return d > 0 ? (2 * Math.PI) / Math.sqrt(d) : Number.POSITIVE_INFINITY;
}

/** 三角被积函数真值（用于核对：∫₀^{2π} dθ/(a+cosθ) 的数值积分） */
export function trigIntegrand(a: number, theta: number): number {
  return 1 / (a + Math.cos(theta));
}

/** 数值黎曼和，单位：θ∈[0,2π] */
export function trigNumeric(a: number, steps = 4000): number {
  let s = 0;
  for (let k = 0; k < steps; k += 1) {
    const t0 = (2 * Math.PI * k) / steps;
    const t1 = (2 * Math.PI * (k + 1)) / steps;
    s += (trigIntegrand(a, t0) + trigIntegrand(a, t1)) / 2;
  }
  return (s * 2 * Math.PI) / steps;
}

/** z² + 2a z + 1 = 0 的两根：z± = −a ± √(a²−1) */
export function trigPoles(a: number): { inside: number; outside: number } {
  const s = Math.sqrt(Math.max(0, a * a - 1));
  const p1 = -a + s;
  const p2 = -a - s;
  // 互为倒数，|p1|<1<|p2|
  return Math.abs(p1) < Math.abs(p2)
    ? { inside: p1, outside: p2 }
    : { inside: p2, outside: p1 };
}

// ── ② 无穷积分 ∫ dx/(1+x⁴) = π/√2 ───────────────────────
export const QUARTIC_POLES: ReadonlyArray<Point> = [
  [Math.SQRT1_2, Math.SQRT1_2], // e^{iπ/4}
  [-Math.SQRT1_2, Math.SQRT1_2], // e^{3iπ/4}
  [-Math.SQRT1_2, -Math.SQRT1_2], // e^{5iπ/4}
  [Math.SQRT1_2, -Math.SQRT1_2], // e^{7iπ/4}
];

/** ∫_{-∞}^{∞} dx/(1+x⁴) 的闭式 = π/√2 */
export const QUARTIC_VALUE = Math.PI / Math.SQRT2;

/** 上半平面（Im>0）的极点 */
export function upperPoles(): Point[] {
  return QUARTIC_POLES.filter((p) => p[1] > 1e-9);
}

/** 解 1+z⁴=0 的上半平面留数：−z_k/4 */
export function quarticResidue(z: Point): Point {
  return [-z[0] / 4, -z[1] / 4];
}

/** 上半平面留数之和（复数） */
export function upperResidueSum(): Point {
  let r = 0;
  let i = 0;
  for (const z of upperPoles()) {
    const res = quarticResidue(z);
    r += res[0];
    i += res[1];
  }
  return [r, i];
}

/** 2πi × 上半留数和（应为实数值 π/√2） */
export function quarticContourValue(): number {
  const s = upperResidueSum();
  // 2πi·(r + i·i) = 2π(i r − i) = −2π s.im 为实部
  return -2 * Math.PI * s[1];
}

/** 数值 ∫_{-∞}^{∞} dx/(1+x⁴) */
export function quarticNumeric(half = 40, steps = 8000): number {
  let s = 0;
  const dx = (2 * half) / steps;
  for (let k = 0; k < steps; k += 1) {
    const x = -half + dx * (k + 0.5);
    s += 1 / (1 + x ** 4);
  }
  return s * dx;
}