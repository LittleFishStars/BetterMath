/**
 * 留数定理（纯数学，不碰 DOM）
 *
 * 若 f 在简单闭曲线 C 内部除有限个孤立奇点 z_1..z_n 外解析，且 C 不经过奇点，则
 *     ∮_C f(z) dz = 2πi Σ_{k=1}^{n} Res(f, z_k)
 *
 * 每个奇点只看 1/(z-z_k) 的系数，也就是 Laurent 展式的 a_{-1}。
 * 一阶极点的留数：Res(f, z_k) = lim_{z→z_k} (z-z_k) f(z)。
 *
 * 示例函数：f(z) = (z+1) / ((z-1)(z+2))
 *   z = 1  :  Res = (1+1)/(1+2) = 2/3
 *   z = −2 :  Res = (−2+1)/(−2−1) = 1/3
 * 两者之和 = 1，所以围道 |z| > 2 绕住全部极点时 ∮ = 2πi·1 = 2πi。
 * 半径 R 从 0 增大到 2.5：
 *   R < 1      → 没有极点被围 → ∮ = 0
 *   1 < R < 2  → 只围住 z=1 → ∮ = 2πi·(2/3) = 4πi/3 ≈ 4.189i
 *   R > 2      → 两个都围住   → ∮ = 2πi
 */
export type Point = readonly [number, number];

/** 复数乘法 */
function mul(a: Point, b: Point): Point {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

/** 复数加法 */
function add(a: Point, b: Point): Point {
  return [a[0] + b[0], a[1] + b[1]];
}

export interface Pole {
  /** 极点位置 */
  pos: Point;
  /** 留数（本页面里都是实数） */
  residue: Point;
  /** 显示名 */
  label: string;
}

export const POLES: ReadonlyArray<Pole> = [
  { pos: [1, 0], residue: [2 / 3, 0], label: 'z = 1' },
  { pos: [-2, 0], residue: [1 / 3, 0], label: 'z = −2' },
];

/** f(z) = (z+1) / ((z-1)(z+2)) */
export function fZ(z: Point): Point {
  const nr = z[0] + 1;
  const ni = z[1];
  const dr = z[0] - 1;
  const er = z[0] + 2;
  const br = dr * er - z[1] * z[1];
  const bi = dr * z[1] + z[1] * er;
  const d = br * br + bi * bi;
  if (d < 1e-12) return [0, 0];
  return [(nr * br + ni * bi) / d, (ni * br - nr * bi) / d];
}

/** 点 z 是否在圆 |z| < R 内 */
export function insideCircle(z: Point, radius: number): boolean {
  return z[0] * z[0] + z[1] * z[1] < radius * radius;
}

/** 被圆 |z|<R 围住的极点 */
export function trappedPoles(radius: number): Pole[] {
  return POLES.filter((p) => insideCircle(p.pos, radius));
}

/** Σ 被围极点留数 */
export function trappedResidueSum(radius: number): Point {
  let sum: Point = [0, 0];
  for (const p of trappedPoles(radius)) sum = add(sum, p.residue);
  return sum;
}

/** ∮_C f dz = 2πi Σ Res（按给定圆半径） */
export function contourValue(radius: number): Point {
  return mul([0, 2 * Math.PI], trappedResidueSum(radius));
}

/** 复数格式化成文本 */
export function fmtComplex(z: Point, digits = 2): string {
  const re = Number(z[0].toFixed(digits));
  const im = Number(z[1].toFixed(digits));
  if (Math.abs(im) < 1e-9) return `${re}`;
  if (Math.abs(re) < 1e-9) return `${im}i`;
  return `${re} ${im >= 0 ? '+' : '-'} ${Math.abs(im)}i`;
}

/** 圆 |z|=R 上的采样点 */
export function circlePoints(radius: number, count = 160): Point[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / count;
    return [radius * Math.cos(a), radius * Math.sin(a)] as Point;
  });
}