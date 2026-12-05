/**
 * 电势与等势面 · 纯数学
 *
 * 两个等量正点电荷，归一化 kq = 1，位置 (-1,0)、(1,0)。
 *   V(x,y) = Σ_i kq/r_i
 *   E = −∇V
 * 等势线用 marching squares 从标量场直接抽取；电场线用欧拉法沿 E 方向积分。
 * 沿任意路径的电位差 ΔV = V_B − V_A = −∫_A^B E·dl，与路径无关。
 * 全部为数值计算，不碰 DOM。
 */

export interface Charge {
  readonly x: number;
  readonly y: number;
  readonly q: number;
}

/** 两个等量正电荷 */
export const CHARGES: readonly Charge[] = [
  { x: -1, y: 0, q: 1 },
  { x: 1, y: 0, q: 1 },
];

/** 软化半径，避开电荷处的奇点（只影响作图，不影响远场结论） */
const SOFT = 0.02;

/** 标量电势 V = Σ kq/r */
export function potential(x: number, y: number, charges: readonly Charge[] = CHARGES): number {
  let v = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    v += (c.q * 1) / Math.sqrt(dx * dx + dy * dy + SOFT);
  }
  return v;
}

/** 电场矢量 E = −∇V（解析梯度，数值更稳） */
export function field(x: number, y: number, charges: readonly Charge[] = CHARGES): [number, number] {
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const denom = (dx * dx + dy * dy + SOFT) ** 1.5;
    ex += (c.q * dx) / denom;
    ey += (c.q * dy) / denom;
  }
  return [ex, ey];
}

export interface Segment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

/**
 * Marching squares：抽取 f(x,y)=level 的等值线段。
 * domain = [[xmin,xmax],[ymin,ymax]]，nx×ny 个网格单元。
 */
export function contours(
  level: number,
  domain: readonly [readonly [number, number], readonly [number, number]],
  nx: number,
  ny: number,
  charges: readonly Charge[] = CHARGES,
): Segment[] {
  const [[x0, x1], [y0, y1]] = domain;
  const dx = (x1 - x0) / nx;
  const dy = (y1 - y0) / ny;
  const out: Segment[] = [];
  const cross = (va: number, vb: number): number => {
    const d = vb - va;
    return Math.abs(d) < 1e-12 ? 0.5 : (level - va) / d;
  };

  for (let i = 0; i < nx; i += 1) {
    for (let j = 0; j < ny; j += 1) {
      const xa = x0 + dx * i;
      const xb = xa + dx;
      const ya = y0 + dy * j;
      const yb = ya + dy;
      const v00 = potential(xa, ya, charges);
      const v10 = potential(xb, ya, charges);
      const v11 = potential(xb, yb, charges);
      const v01 = potential(xa, yb, charges);
      const pts: Array<readonly [number, number]> = [];
      if ((v00 < level) !== (v10 < level)) pts.push([xa + dx * cross(v00, v10), ya]);
      if ((v10 < level) !== (v11 < level)) pts.push([xb, ya + dy * cross(v10, v11)]);
      if ((v01 < level) !== (v11 < level)) pts.push([xa + dx * cross(v01, v11), yb]);
      if ((v00 < level) !== (v01 < level)) pts.push([xa, ya + dy * cross(v00, v01)]);
      for (let k = 0; k + 1 < pts.length; k += 2) {
        out.push({ x1: pts[k][0], y1: pts[k][1], x2: pts[k + 1][0], y2: pts[k + 1][1] });
      }
    }
  }
  return out;
}

/** 从起点沿 E 方向积分一条电场线 */
export function fieldLine(
  start: readonly [number, number],
  charges: readonly Charge[] = CHARGES,
  step = 0.055,
  count = 110,
): Array<readonly [number, number]> {
  let [x, y] = start;
  const out: Array<readonly [number, number]> = [[x, y]];
  for (let n = 0; n < count; n += 1) {
    const [ex, ey] = field(x, y, charges);
    const m = Math.hypot(ex, ey);
    if (m < 1e-9) break;
    x += (step * ex) / m;
    y += (step * ey) / m;
    out.push([x, y]);
    if (Math.abs(x) > 4.2 || Math.abs(y) > 4.2) break;
  }
  return out;
}

/** 一组电场线的起点：绕每个电荷均匀撒点 */
export function fieldLines(charges: readonly Charge[] = CHARGES, perCharge = 12): Array<Array<readonly [number, number]>> {
  const lines: Array<Array<readonly [number, number]>> = [];
  for (const c of charges) {
    for (let i = 0; i < perCharge; i += 1) {
      const a = (i / perCharge) * Math.PI * 2 + 0.12;
      lines.push(fieldLine([c.x + 0.14 * Math.cos(a), c.y + 0.14 * Math.sin(a)], charges));
    }
  }
  return lines;
}

/** 折线路径上的 −∫E·dl（应等于 V_B − V_A） */
export function lineIntegral(path: readonly (readonly [number, number])[], charges: readonly Charge[] = CHARGES): number {
  let sum = 0;
  for (let i = 0; i + 1 < path.length; i += 1) {
    const [x1, y1] = path[i];
    const [x2, y2] = path[i + 1];
    const [ex, ey] = field((x1 + x2) / 2, (y1 + y2) / 2, charges);
    sum -= ex * (x2 - x1) + ey * (y2 - y1);
  }
  return sum;
}

/** 直线路径 */
/** 直线路径 */
export function straightPath(a: readonly [number, number], b: readonly [number, number], steps = 240): Array<readonly [number, number]> {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const p = i / steps;
    return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p] as const;
  });
}

/** 绕行的折线路径：先从 A 升到中间高度，再水平走到 B 的 x，最后落到 B */
export function detourPath(a: readonly [number, number], b: readonly [number, number]): Array<readonly [number, number]> {
  const midY = 2.4;
  const out: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 240; i += 1) {
    const p = i / 240;
    out.push([a[0] + (b[0] - a[0]) * p, a[1] + (midY - a[1]) * p] as const);
  }
  for (let i = 1; i <= 240; i += 1) {
    const p = i / 240;
    out.push([b[0], midY + (b[1] - midY) * p] as const);
  }
  return out;
}

/**
 * 给定 x，二分求上半平面里使 V(x,y)=level 的 y。
 * 用来把探针约束在同一条等势线上：沿它移动时 V 必须不变。
 */
export function onEquipotentialY(x: number, level: number, charges: readonly Charge[] = CHARGES): number {
  let lo = 0;
  let hi = 5;
  for (let i = 0; i < 48; i += 1) {
    const mid = (lo + hi) / 2;
    if (potential(x, mid, charges) > level) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
