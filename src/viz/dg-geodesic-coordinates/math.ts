/**
 * 测地坐标与局部 Gauss–Bonnet —— 纯数学（不碰 DOM）
 *
 * 以北极 p 为原点、r 为「沿曲面量的距离」、θ 为方位角，得到测地极坐标：
 *
 *   p(r, θ) = (sin r cos θ, sin r sin θ, cos r)
 *   第一基本形式：dr² + sin²r · dθ²      （E = 1, F = 0, G = sin²r）
 *   半径 r 的测地圆周长：C(r) = 2π sin r
 *   球冠面积：A(r) = 2π(1 − cos r)
 *
 * 单位球面上 K ≡ 1，于是绕曲面量出来的周长比平面的 2πr 短：
 *
 *   C(r) = 2πr (1 − Kr²/6 + …)  ⟹  K ≈ 6(2πr − C(r)) / (2π r³)
 *
 * 局部 Gauss–Bonnet：测地三角形的内角和比 π 多出的那一块，正好是它的面积。
 */

export type Vec3 = readonly [number, number, number];

export const TAU = Math.PI * 2;
export const DEG = 180 / Math.PI;
export const RAD = Math.PI / 180;

/** 测地极坐标：r 是从北极沿曲面量的距离，theta 是方位角 */
export function polarPoint(r: number, theta: number): Vec3 {
  const sr = Math.sin(r);
  return [sr * Math.cos(theta), sr * Math.sin(theta), Math.cos(r)];
}

/** 半径 r 的测地圆（球面上就是那条纬线） */
export function geodesicCircle(r: number, count = 140): Vec3[] {
  return Array.from({ length: count + 1 }, (_, i) => polarPoint(r, (TAU * i) / count));
}

/** 从北极出发的一条测地线（经线） */
export function meridian(theta: number, r: number, count = 40): Vec3[] {
  return Array.from({ length: count + 1 }, (_, i) => polarPoint((r * i) / count, theta));
}

/** 测地圆周长 C(r) = 2π sin r */
export const circleLength = (r: number): number => TAU * Math.sin(r);

/** 平面上的圆周长 2πr —— 用来对比 */
export const flatLength = (r: number): number => TAU * r;

/** 球冠面积 A(r) = 2π(1 − cos r) */
export const capArea = (r: number): number => TAU * (1 - Math.cos(r));

/** 由周长差反推 K：K ≈ 6(2πr − C) / (2π r³) */
export function estimatedK(r: number): number {
  if (r < 1e-6) return 1;
  return (6 * (flatLength(r) - circleLength(r))) / (TAU * r * r * r);
}

/** G = sin²r，测地坐标下的第二个基本量 */
export const metricG = (r: number): number => Math.sin(r) ** 2;

// ── 局部 Gauss–Bonnet：等边球面三角形 ──────────────────

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** 三个顶点：同一极距 r、经度相差 120° */
export function triangleVertices(r: number): [Vec3, Vec3, Vec3] {
  return [polarPoint(r, 0), polarPoint(r, (TAU * 2) / 3), polarPoint(r, (TAU * 4) / 3)];
}

/** 边长（球心角）：cos s = cos²r + sin²r · cos120° */
export function triangleSide(r: number): number {
  const c = Math.cos(r);
  return Math.acos(Math.min(1, Math.max(-1, c * c - 0.5 * Math.sin(r) ** 2)));
}

/** 由球面余弦定理，对称三角形的每个内角：cos A = cos s / (1 + cos s) */
export function triangleAngle(r: number): number {
  const cs = Math.cos(triangleSide(r));
  return Math.acos(Math.min(1, Math.max(-1, cs / (1 + cs))));
}

/** 内角和 − π，也就是角盈 */
export const angleExcess = (r: number): number => 3 * triangleAngle(r) - Math.PI;

/**
 * 球面三角形的面积（Van Oosterom–Strackee 立体角公式）：
 *   Ω = 2 atan2(|a·(b×c)|, 1 + a·b + b·c + c·a)
 * 这条公式不经过「角盈」，所以它能独立地验证 Gauss–Bonnet。
 */
export function sphericalTriangleArea(a: Vec3, b: Vec3, c: Vec3): number {
  const det = Math.abs(dot(a, cross(b, c)));
  const den = 1 + dot(a, b) + dot(b, c) + dot(c, a);
  return 2 * Math.atan2(det, den);
}

/** 大圆弧（单位速度插值） */
export function geodesicArc(a: Vec3, b: Vec3, count = 48): Vec3[] {
  const sigma = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
  if (sigma < 1e-9) return [a, b];
  const s = Math.sin(sigma);
  return Array.from({ length: count + 1 }, (_, i) => {
    const u = (sigma * i) / count;
    const w1 = Math.sin(sigma - u) / s;
    const w2 = Math.sin(u) / s;
    return [
      a[0] * w1 + b[0] * w2,
      a[1] * w1 + b[1] * w2,
      a[2] * w1 + b[2] * w2,
    ] as Vec3;
  });
}

/** 球面三角形的三角扇：用重心把三条边连起来，铺满内部 */
export function triangleFan(r: number, steps = 16): Vec3[][] {
  const [a, b, c] = triangleVertices(r);
  const g: Vec3 = [
    (a[0] + b[0] + c[0]) / 3,
    (a[1] + b[1] + c[1]) / 3,
    (a[2] + b[2] + c[2]) / 3,
  ];
  const n = Math.hypot(g[0], g[1], g[2]) || 1;
  const center: Vec3 = [g[0] / n, g[1] / n, g[2] / n];

  const cells: Vec3[][] = [];
  for (const [p, q] of [
    [a, b],
    [b, c],
    [c, a],
  ] as const) {
    const arc = geodesicArc(p, q, steps);
    for (let i = 0; i < arc.length - 1; i += 1) {
      cells.push([center, arc[i], arc[i + 1]]);
    }
  }
  return cells;
}
