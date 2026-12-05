/**
 * 方向场与积分曲线 · 纯数学（不碰 DOM）
 *
 * 方程：y' = x + y。
 * 通解：y = C e^{x} − x − 1（验：y' = C e^{x} − 1 = x + (C e^{x} − x − 1) ✓）。
 * 特解：y = −x − 1（C = 0），它是一条直线 —— 积分曲线之一。
 *
 * 方向场：在每一点 (x, y) 画一小段斜率为 f(x, y) = x + y 的线。
 * 积分曲线在每一点都与该点的方向场相切，这正是「解」的几何含义。
 */

/** 斜率场 f(x, y) = x + y */
export function slope(x: number, y: number): number {
  return x + y;
}

/** 通解：y = C e^{x} − x − 1 */
export function solution(c: number, x: number): number {
  return c * Math.exp(x) - x - 1;
}

/** 由初值定 C：y0 = C e^{x0} − x0 − 1 → C = (y0 + x0 + 1) e^{−x0} */
export function constantFrom(x0: number, y0: number): number {
  return (y0 + x0 + 1) * Math.exp(-x0);
}

/** 过初值点的解 */
export function through(x0: number, y0: number, x: number): number {
  return solution(constantFrom(x0, y0), x);
}

/**
 * 用欧拉法从初值出发数值积分，供「顺着方向场走」的演示。
 * 步长取负号可以从初值往左走。
 */
export function eulerPath(
  x0: number,
  y0: number,
  step: number,
  count: number,
): Array<readonly [number, number]> {
  const points: Array<readonly [number, number]> = [[x0, y0]];
  let x = x0;
  let y = y0;
  for (let i = 0; i < count; i += 1) {
    y += step * slope(x, y);
    x += step;
    if (!Number.isFinite(y) || Math.abs(y) > 1e4) break;
    points.push([x, y] as const);
  }
  return points;
}

/** 一条积分曲线在窗口内的若干段（出窗断开） */
export function splitPath(
  points: ReadonlyArray<readonly [number, number]>,
  xFrom: number,
  xTo: number,
  yLimit: number,
): Array<Array<readonly [number, number]>> {
  const out: Array<Array<readonly [number, number]>> = [];
  let cur: Array<readonly [number, number]> = [];
  for (const [x, y] of points) {
    const inside = x >= xFrom && x <= xTo && Number.isFinite(y) && Math.abs(y) <= yLimit;
    if (inside) cur.push([x, y] as const);
    else {
      if (cur.length > 1) out.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

/** 方向场里一段小线段的两端：以 (x, y) 为中心、屏幕上固定像素长度 */
export function fieldTick(
  x: number,
  y: number,
  pixels: number,
  toScreenX: (v: number) => number,
  toScreenY: (v: number) => number,
): { from: readonly [number, number]; to: readonly [number, number] } {
  const k = slope(x, y);
  if (!Number.isFinite(k)) return { from: [x, y] as const, to: [x, y] as const };
  const kx = toScreenX(1) - toScreenX(0);
  const ky = toScreenY(1) - toScreenY(0);
  let dx = kx;
  let dy = ky * k;
  const len = Math.hypot(dx, dy);
  if (len < 1e-9) return { from: [x, y] as const, to: [x, y] as const };
  dx = (dx / len) * pixels;
  dy = (dy / len) * pixels;
  const wx = dx / kx;
  const wy = dy / ky;
  return { from: [x - wx, y - wy] as const, to: [x + wx, y + wy] as const };
}
