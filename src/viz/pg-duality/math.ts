/**
 * 点线对偶：纯数学。
 *
 * 齐次点 p = (x, y, z) 与齐次直线 l = (a, b, c) 的对偶就是同一组三个数：
 * p 在 l 上 ⇔ ax + by + cz = 0 ⇔ l 当作点时落在 p 当作的直线上。
 */
export interface Vec2 {
  x: number;
  y: number;
}

export interface Homog {
  x: number;
  y: number;
  z: number;
}

export interface Line {
  a: number;
  b: number;
  c: number;
}

/** 点是 (x,y,z)，它作为齐次直线的系数就是 (x,y,z) */
export function dualLine(p: Homog): Line {
  return { a: p.x, b: p.y, c: p.z };
}

/** 直线是 (a,b,c)，它作为齐次点的坐标就是 (a,b,c) */
export function dualPoint(l: Line): Homog {
  return { x: l.a, y: l.b, z: l.c };
}

/** 关联量：0 表示点在直线上（对偶后也是 0） */
export function incidence(p: Homog, l: Line): number {
  return p.x * l.a + p.y * l.b + p.z * l.c;
}

/** 齐次点 → 仿射点；z = 0 时返回 null（无穷远） */
export function affineOf(p: Homog): Vec2 | null {
  if (Math.abs(p.z) < 1e-9) return null;
  return { x: p.x / p.z, y: p.y / p.z };
}

/** 直线 ax+by+c=0 与矩形框的交点（最多两个） */
export function clipLine(
  l: Line,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): [Vec2, Vec2] | null {
  const found: Vec2[] = [];
  const add = (p: Vec2): void => {
    if (!found.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-6)) found.push(p);
  };
  if (Math.abs(l.b) > 1e-9) {
    for (const x of [xMin, xMax]) add({ x, y: -(l.a * x + l.c) / l.b });
  }
  if (Math.abs(l.a) > 1e-9) {
    for (const y of [yMin, yMax]) add({ x: -(l.b * y + l.c) / l.a, y });
  }
  if (found.length < 2) return null;
  return [found[0], found[1]];
}

/** 经过仿射点 (x0,y0)、斜率为 m 的齐次直线 (-m, 1, y0-m*x0) */
export function lineThrough(x0: number, y0: number, m: number): Line {
  return { a: -m, b: 1, c: y0 - m * x0 };
}

/** 关联量的显示文本 */
export function incidenceText(value: number): string {
  if (Math.abs(value) < 1e-9) return '0（在直线上）';
  return value.toFixed(2).replace(/\.?0+$/, '') || '0';
}
