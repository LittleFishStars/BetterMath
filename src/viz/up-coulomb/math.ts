/**
 * 库仑定律与电场 · 纯数学
 *
 * 两个点电荷 q₁、q₂ 相距 r：
 *   F = k·q₁q₂ / r²   （k = 8.99×10⁹ N·m²/C²）
 *   同号相斥、异号相吸，力沿两点连线。
 *   电场 E = F / q₀，即单位正电荷受的力，E = k·q / r²（径向）。
 *
 * 电场线：从正电荷发出、终止于负电荷；线上每一点的切线方向 = 该点 E 的方向。
 * 用 RK（中点法）沿 E 数值积分即可画出。这里 k 取 1（只影响方向，不影响形状）。
 *
 * 数值例子（q₁=q₂=2μC, r=0.5m）：
 *   F = 8.99e9 · (2e-6)² / 0.25 = 0.1438 N
 */
export const K = 8.99e9;

/** 库仑力大小（N）。q 用库仑，r 用米 */
export const coulombForce = (q1: number, q2: number, r: number): number =>
  (K * Math.abs(q1 * q2)) / (r * r || 1e-12);

/** 电场强度大小（N/C），q 用库仑 */
export const fieldStrength = (q: number, r: number): number =>
  (K * Math.abs(q)) / (r * r || 1e-12);

export interface Charge {
  x: number;
  y: number;
  q: number; // 相对电荷量（带符号，如 +1 / −1）
}

/** 在 (x,y) 处的电场矢量（k=1，只看方向与相对大小） */
export function fieldAt(x: number, y: number, charges: readonly Charge[]): [number, number] {
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy;
    if (r2 < 1e-6) continue;
    const r = Math.sqrt(r2);
    const scale = c.q / r2;
    ex += (dx / r) * scale;
    ey += (dy / r) * scale;
  }
  return [ex, ey];
}

/** 从正电荷表面沿 E 积分一条电场线（中点法） */
export function traceFieldLine(
  start: readonly [number, number],
  charges: readonly Charge[],
  opts: { steps?: number; step?: number; bound?: number } = {},
): Array<readonly [number, number]> {
  const { steps = 240, step = 0.045, bound = 7 } = opts;
  const pts: Array<readonly [number, number]> = [start];
  let x = start[0];
  let y = start[1];
  for (let i = 0; i < steps; i += 1) {
    const [ex, ey] = fieldAt(x, y, charges);
    const m = Math.hypot(ex, ey);
    if (m < 1e-9) break;
    // 中点法：先走半步求中点场，再整步
    const hx = x + ((ex / m) * step) / 2;
    const hy = y + ((ey / m) * step) / 2;
    const [mx, my] = fieldAt(hx, hy, charges);
    const mm = Math.hypot(mx, my) || 1;
    x += (mx / mm) * step;
    y += (my / mm) * step;
    pts.push([x, y]);
    // 出界，或撞到某个负电荷附近 → 停
    if (Math.abs(x) > bound || Math.abs(y) > bound) break;
    let hit = false;
    for (const c of charges) {
      if (c.q < 0 && Math.hypot(x - c.x, y - c.y) < 0.16) {
        hit = true;
        break;
      }
    }
    if (hit) break;
  }
  return pts;
}

/** 从每个正电荷周围均匀发出 n 条线 */
export function fieldLines(
  charges: readonly Charge[],
  n = 12,
): Array<Array<readonly [number, number]>> {
  const lines: Array<Array<readonly [number, number]>> = [];
  const r0 = 0.22;
  for (const c of charges) {
    if (c.q <= 0) continue;
    // 发出条数按电荷量成正比（至少 4 条）
    const count = Math.max(4, Math.round(n * c.q));
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * 2 * Math.PI;
      const sx = c.x + r0 * Math.cos(a);
      const sy = c.y + r0 * Math.sin(a);
      lines.push(traceFieldLine([sx, sy], charges));
    }
  }
  return lines;
}
