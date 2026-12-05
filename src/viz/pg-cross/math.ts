/**
 * 交比与调和共轭：纯数学。
 * 交比用直线上仿射坐标的有向距离定义；中心投影只做射影变换，交比不变。
 */
export interface Vec2 {
  x: number;
  y: number;
}

/** (A,B;C,D) = (AC/BC) / (AD/BD)，距离为有向距离 */
export function crossRatio(a: number, b: number, c: number, d: number): number {
  const left = (c - a) / (c - b);
  const right = (d - a) / (d - b);
  if (!Number.isFinite(left) || !Number.isFinite(right) || Math.abs(right) < 1e-12) return NaN;
  return left / right;
}

/** 已知 A,B,C，求使 (A,B;C,D) = −1 的 D */
export function harmonicConjugate(a: number, b: number, c: number): number {
  const u = (c - a) / (c - b);
  if (Math.abs(1 + u) < 1e-12) return NaN;
  return (a + u * b) / (1 + u);
}

/** 从中心 O 把直线 y=0 上坐标为 t 的点投到竖线 x=wallX，返回投影点的 y */
export function projectToWall(t: number, center: Vec2, wallX: number): number {
  const denom = t - center.x;
  if (Math.abs(denom) < 1e-12) return NaN;
  const s = (wallX - center.x) / denom;
  return center.y * (1 - s);
}

/** 读数格式化 */
export function crText(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(3).replace(/\.?0+$/, '') || '0';
}
