/**
 * 辐角原理与零点分布（纯数学，不碰 DOM）
 *
 * 设 f 在简单闭曲线 C 内部除有限个极点外解析，C 上没有零点或极点，则
 *     N − P = (1/2π) Δ_C arg f(z)
 * 其中 N 是 C 内部零点个数（计重数），P 是内部极点个数，Δ_C arg f 是 f 的像绕原点
 * 转过的总角度。直观上：图像绕原点转几圈，就数出「零点 − 极点」几个。
 *
 * 示例：f(z) = (z−a)(z−b)/(z−c)
 *   b = −1/2，c = 2（恒在围道 |z|=1 外），a 可拖。
 *   a 在圆内时：N=2，P=0 → 像绕原点 2 圈；
 *   a 在圆外时：N=1，P=0 → 像绕原点 1 圈。
 */
export type Point = readonly [number, number];

/** 复乘 */
function mul(a: Point, b: Point): Point {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

/** 复除 */
function div(a: Point, b: Point): Point {
  const d = b[0] * b[0] + b[1] * b[1];
  if (d < 1e-14) return [0, 0];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
}

export interface ArgState {
  /** 零点 a 的位置（实轴） */
  a: number;
  /** 固定零点 b */
  b: Point;
  /** 固定极点 c（在圆外） */
  c: Point;
}

export const DEFAULT_STATE: ArgState = { a: 0.55, b: [-0.5, 0], c: [2, 0] };

/** f(z) = (z−a)(z−b)/(z−c) */
export function fArg(z: Point, st: ArgState): Point {
  const za: Point = [z[0] - st.a, z[1]];
  const zb: Point = [z[0] - st.b[0], z[1] - st.b[1]];
  const zc: Point = [z[0] - st.c[0], z[1] - st.c[1]];
  return div(mul(za, zb), zc);
}

/**
 * f 沿圆 |z|=R 的像绕原点转过的角度（2π 的整数倍）。
 *
 * 用逐点累加未卷绕的辐角增量：相邻两点相位差归到 (−π, π]，累加后除以 2π。
 */
export function windingNumber(st: ArgState, radius: number, samples = 720): number {
  const phis: number[] = [];
  for (let k = 0; k < samples; k += 1) {
    const t = (2 * Math.PI * k) / samples;
    const z: Point = [radius * Math.cos(t), radius * Math.sin(t)];
    const v = fArg(z, st);
    phis.push(Math.atan2(v[1], v[0]));
  }
  let total = 0;
  for (let k = 1; k < phis.length; k += 1) {
    let d = phis[k] - phis[k - 1];
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    total += d;
  }
  // 补上最后一段回到起点
  let dLast = phis[0] - phis[phis.length - 1];
  while (dLast > Math.PI) dLast -= 2 * Math.PI;
  while (dLast < -Math.PI) dLast += 2 * Math.PI;
  total += dLast;
  return total / (2 * Math.PI);
}

/** 圆 |z|=R 内零点/极点计数 */
export function countInside(st: ArgState, radius: number): { zeros: number; poles: number } {
  const inCircle = (x: number, y: number): boolean => x * x + y * y < radius * radius;
  const zeros = (inCircle(st.a, 0) ? 1 : 0) + (inCircle(st.b[0], st.b[1]) ? 1 : 0);
  const poles = inCircle(st.c[0], st.c[1]) ? 1 : 0;
  return { zeros, poles };
}

/** 圆 |z|=R 上采样点 */
export function circlePoints(radius: number, count = 200): Point[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / count;
    return [radius * Math.cos(t), radius * Math.sin(t)] as Point;
  });
}

/** f 沿 |z|=R 的像 */
export function imagePoints(st: ArgState, radius: number, count = 300): Point[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / count;
    return fArg([radius * Math.cos(t), radius * Math.sin(t)], st);
  });
}