/**
 * 齐次坐标与圆盘模型：纯数学，不碰 DOM。
 *
 * 射影点 [x:y:z] 是过原点的射线；取 z ≥ 0 的半球，再正交投影到单位圆盘，
 * 圆盘内部对应普通仿射点 (x/z, y/z)，边界 z = 0 就是无穷远点。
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

/** 仿射点 (x, y) 的标准齐次写法 */
export function lift(x: number, y: number): Homog {
  return { x, y, z: 1 };
}

/** [x:y:z] → 单位圆盘的坐标；取 z ≥ 0 的那个代表 */
export function toDisk(p: Homog): Vec2 {
  const sign = p.z < 0 ? -1 : 1;
  const norm = Math.hypot(p.x, p.y, p.z) || 1;
  return { x: (sign * p.x) / norm, y: (sign * p.y) / norm };
}

/** z 分量（归一化后），0 表示落在圆盘边界，也就是无穷远 */
export function diskDepth(p: Homog): number {
  const sign = p.z < 0 ? -1 : 1;
  const norm = Math.hypot(p.x, p.y, p.z) || 1;
  return (sign * p.z) / norm;
}

/** 水平线 y = h 上参数为 s 的点 [s : h : 1] */
export function pointOnLine(s: number, h: number): Homog {
  return lift(s, h);
}

/** 这条水平线的无穷远点：方向 (1, 0)，与截距 h 无关 */
export function infinityPoint(): Vec2 {
  return { x: 1, y: 0 };
}

/** 水平线 y = h 在圆盘中的像（一条经过边界两端 ±(1,0) 的弧） */
export function lineArc(h: number, count = 72): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i <= count; i += 1) {
    // 用 tan 取样，让两端自然逼近无穷远
    const theta = -1.552 + (3.104 * i) / count;
    out.push(toDisk(lift(Math.tan(theta), h)));
  }
  return out;
}

/** 可读性友好的齐次坐标字符串 */
export function homogText(p: Homog, digits = 2): string {
  const f = (v: number): string => v.toFixed(digits).replace(/\.?0+$/, '') || '0';
  return `[${f(p.x)} : ${f(p.y)} : ${f(p.z)}]`;
}
