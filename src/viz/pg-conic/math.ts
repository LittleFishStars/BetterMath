/**
 * 椭圆（实射影平面中的非退化二次曲线）的配极计算，纯数学不碰 DOM。
 *
 * 取仿射坐标下的椭圆 x²/a² + y²/b² = 1，其齐次矩阵
 *   C = diag(1/a², 1/b², -1)
 * 点 P=(x₀,y₀) 的极线 p = C·P 即 (x₀/a²)x + (y₀/b²)y - 1 = 0。
 * P 在曲线上时极线即 P 处切线；P 在曲线外时极线是两个切点的连线。
 */

export interface Conic {
  a: number;
  b: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

/** 直线 A x + B y + C = 0 */
export interface Line {
  A: number;
  B: number;
  C: number;
}

export const ELLIPSE: Conic = { a: 2.5, b: 1.5 };

/** 椭圆采样点（参数是离心角） */
export function ellipsePoints(c: Conic, steps = 180): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (i / steps) * Math.PI * 2;
    return { x: c.a * Math.cos(theta), y: c.b * Math.sin(theta) };
  });
}

/** 点 P 的极线：p = C·P */
export function polar(c: Conic, p: Vec2): Line {
  return { A: p.x / (c.a * c.a), B: p.y / (c.b * c.b), C: -1 };
}

/** P 对二次曲线的幂：>0 外部，=0 曲线上，<0 内部 */
export function power(c: Conic, p: Vec2): number {
  return (p.x / c.a) ** 2 + (p.y / c.b) ** 2 - 1;
}

/** 极线与直线族联立求切点；点在内部时无实切点 */
export function contactPoints(c: Conic, p: Vec2): [Vec2, Vec2] | null {
  const pow = power(c, p);
  if (pow < 1e-10) return null;
  const u = p.x / c.a;
  const v = p.y / c.b;
  const rho = Math.hypot(u, v);
  const phi = Math.atan2(v, u);
  const delta = Math.acos(Math.min(1, 1 / rho));
  const at = (angle: number): Vec2 => ({
    x: c.a * Math.cos(angle),
    y: c.b * Math.sin(angle),
  });
  return [at(phi - delta), at(phi + delta)];
}

/** 极线上一点：先给 x 求 y；B≈0 时是竖直线 */
export function lineYAt(line: Line, x: number): number {
  return (-line.A * x - line.C) / line.B;
}

/** 把直线裁到矩形视窗，返回两个端点；不相交返回 null */
export function clipLine(
  line: Line,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): [Vec2, Vec2] | null {
  const hits: Vec2[] = [];
  const add = (p: Vec2): void => {
    if (p.x < xMin - 1e-9 || p.x > xMax + 1e-9) return;
    if (p.y < yMin - 1e-9 || p.y > yMax + 1e-9) return;
    if (hits.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-6)) return;
    hits.push(p);
  };
  if (Math.abs(line.B) > 1e-12) {
    add({ x: xMin, y: lineYAt(line, xMin) });
    add({ x: xMax, y: lineYAt(line, xMax) });
  }
  if (Math.abs(line.A) > 1e-12) {
    const yAt = (y: number): number => (-line.B * y - line.C) / line.A;
    add({ x: yAt(yMin), y: yMin });
    add({ x: yAt(yMax), y: yMax });
  }
  return hits.length >= 2 ? [hits[0], hits[hits.length - 1]] : null;
}

/** 极线的法向量（齐次矩阵 C 作用在 P 的前两个分量） */
export function polarNormal(c: Conic, p: Vec2): Vec2 {
  return { x: p.x / (c.a * c.a), y: p.y / (c.b * c.b) };
}
