/**
 * 黎曼度量 · 纯数学
 *
 * 度量就是一个「随点变化的内积」。它把坐标增量翻译成实际长度、夹角与面积，
 * 所以全部计算都归结为：给定 g 的两个分量，算 g(v,v)、g(v,w)、√det g。
 *
 * 这里只放公式，不碰 DOM。
 */

export type Vec2 = { x: number; y: number };

/** 一组坐标下的对称正定度量：g = [[a, b], [b, d]] */
export interface Mat2 {
  a: number;
  b: number;
  d: number;
}

export type V3 = readonly [number, number, number];

export const mat2 = (a: number, b: number, d: number): Mat2 => ({ a, b, d });

/** 行列式：正定要求 ad − b² > 0 */
export const det2 = (g: Mat2): number => g.a * g.d - g.b * g.b;

/** 内积 g(v, w) */
export function gDot(g: Mat2, v: Vec2, w: Vec2): number {
  return g.a * v.x * w.x + g.b * (v.x * w.y + v.y * w.x) + g.d * v.y * w.y;
}

/** 长度 |v|_g = √g(v,v) */
export const gNorm = (g: Mat2, v: Vec2): number => Math.sqrt(Math.max(0, gDot(g, v, v)));

/** 两个向量的 g-夹角（弧度）；有一方为零向量时返回 NaN */
export function gAngle(g: Mat2, v: Vec2, w: Vec2): number {
  const denom = gNorm(g, v) * gNorm(g, w);
  if (!(denom > 0)) return Number.NaN;
  return Math.acos(Math.min(1, Math.max(-1, gDot(g, v, w) / denom)));
}

/** 面积元 √det g：坐标面积 → 实际面积的倍率 */
export const areaScale = (g: Mat2): number => Math.sqrt(Math.max(0, det2(g)));

export interface Eig2 {
  l1: number;
  l2: number;
  /** 对应 l1 的单位特征向量（欧氏归一） */
  u1: Vec2;
  u2: Vec2;
}

/** 对称正定 2×2 的特征分解（用于画 g-单位圆） */
export function eig2(g: Mat2): Eig2 {
  const tr = g.a + g.d;
  const det = det2(g);
  const disc = Math.sqrt(Math.max(0, (tr / 2) ** 2 - det));
  const l1 = tr / 2 + disc;
  const l2 = tr / 2 - disc;

  let u1: Vec2;
  if (Math.abs(g.b) > 1e-12) {
    const n = Math.hypot(g.b, l1 - g.a) || 1;
    u1 = { x: g.b / n, y: (l1 - g.a) / n };
  } else {
    u1 = g.a >= g.d ? { x: 1, y: 0 } : { x: 0, y: 1 };
  }
  return { l1, l2, u1, u2: { x: -u1.y, y: u1.x } };
}

/**
 * g-单位圆上的参数点。
 *
 * g(v,v)=1 的集合是以特征向量为轴、半轴 1/√λ 的椭圆；
 * s 是椭圆自身的参数角，不是 g-角。
 */
export function ellipsePoint(g: Mat2, s: number): Vec2 {
  const { l1, l2, u1, u2 } = eig2(g);
  const s1 = Math.cos(s) / Math.sqrt(Math.max(1e-9, l1));
  const s2 = Math.sin(s) / Math.sqrt(Math.max(1e-9, l2));
  return { x: s1 * u1.x + s2 * u2.x, y: s1 * u1.y + s2 * u2.y };
}

/** g-单位圆的采样点（闭合） */
export function ellipsePoints(g: Mat2, count = 180): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= count; i += 1) {
    const p = ellipsePoint(g, (2 * Math.PI * i) / count);
    out.push([p.x, p.y]);
  }
  return out;
}

/** 半轴长度：短轴 1/√λ1，长轴 1/√λ2 */
export function semiAxes(g: Mat2): { minor: number; major: number } {
  const { l1, l2 } = eig2(g);
  return { minor: 1 / Math.sqrt(Math.max(1e-9, l1)), major: 1 / Math.sqrt(Math.max(1e-9, l2)) };
}

/**
 * Cholesky 因子 L（g = L Lᵀ）。
 *
 * 它的几何意义正是「面积元」：单位坐标正方形 [0,1]² 被 L 送成平行四边形，
 * 面积 = det L = √det g。第二节第三幕就画这个平行四边形。
 */
export function cholesky(g: Mat2): { e1: Vec2; e2: Vec2 } {
  const a = Math.sqrt(Math.max(0, g.a));
  const safeA = a > 1e-9 ? a : 1e-9;
  return {
    e1: { x: safeA, y: 0 },
    e2: { x: g.b / safeA, y: Math.sqrt(Math.max(0, det2(g))) / safeA },
  };
}

// ── 球面 S² ────────────────────────────────────────────────
// 球坐标：θ 是余纬（从北极量），φ 是经度。单位球面诱导的度量是
//   ds² = dθ² + sin²θ dφ²，即 g = diag(1, sin²θ)，√det g = sinθ。

export const spherePoint = (theta: number, phi: number): V3 => [
  Math.sin(theta) * Math.cos(phi),
  Math.sin(theta) * Math.sin(phi),
  Math.cos(theta),
];

/** 球面在 (θ, φ) 处的度量分量与面积元 */
export function sphereMetric(theta: number): { g11: number; g22: number; sqrtDet: number } {
  const s = Math.sin(theta);
  return { g11: 1, g22: s * s, sqrtDet: Math.abs(s) };
}

/** 沿纬线走 |Δφ| 的实际长度 */
export const latLength = (theta: number, dphi: number): number =>
  Math.abs(Math.sin(theta) * dphi);

/** 一条纬线弧（θ 固定） */
export function latArc(theta: number, phi0: number, phi1: number, count = 64): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= count; i += 1) {
    out.push(spherePoint(theta, phi0 + ((phi1 - phi0) * i) / count));
  }
  return out;
}

/** 一条经线弧（φ 固定） */
export function meridianArc(
  theta0: number,
  theta1: number,
  phi: number,
  count = 64,
): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= count; i += 1) {
    out.push(spherePoint(theta0 + ((theta1 - theta0) * i) / count, phi));
  }
  return out;
}

/**
 * 坐标矩形 [θ0, θ1] × [φ0, φ1] 在球面上的精确面积。
 *
 * ∫∫ sinθ dθ dφ = (cosθ0 − cosθ1)(φ1 − φ0)；坐标面积是 (θ1−θ0)(φ1−φ0)，
 * 两者之比在矩形收缩时趋于 sinθ —— 这就是面积元。
 */
export const patchArea = (
  theta0: number,
  theta1: number,
  phi0: number,
  phi1: number,
): number => Math.abs(Math.cos(theta0) - Math.cos(theta1)) * Math.abs(phi1 - phi0);
