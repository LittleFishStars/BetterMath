/**
 * 极点与极线 · 配极关系的纯数学（不碰 DOM）
 *
 * 二次曲线 x²/a² + y²/b² = 1 的配极矩阵 C = diag(1/a², 1/b², −1)：
 *   · 点 P → 极线 p：p = C·P，即 xx₀/a² + yy₀/b² = 1
 *   · 直线 l → 极点：p = C⁻¹·l（仿射版：把直线归一化到 C = −1）
 *
 * 核心恒等式（互反性的代数根源）：
 *   「Q 到 P 的极线的残差」与「P 到 Q 的极线的残差」只差一个正因子：
 *     onLine(polar(P), Q) · |∇(P)| = B(P, Q) = onLine(polar(Q), P) · |∇(Q)|
 *   其中 B 对 P、Q 对称，所以两者同时为零 ⇔ Q 在 p 上 ⇔ P 在 q 上。
 *
 * 切点弦（幕 0 → 幕 1 的机制）：
 *   过椭圆外点 P 的两条切线的切点 A、B 都落在 P 的极线上；
 *   反之极线与椭圆的交点就是切点 —— 所以「切点弦 = 极线」。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Conic {
  a: number;
  b: number;
}

/** 直线 A x + B y + C = 0 */
export interface Line {
  A: number;
  B: number;
  C: number;
}

/** 默认椭圆：a = 2.5，b = 1.5 */
export const ELLIPSE: Conic = { a: 2.5, b: 1.5 };

/** 焦点半焦距 c = √(a² − b²) */
export function focus(c: Conic): number {
  return Math.sqrt(c.a * c.a - c.b * c.b);
}

/** 右准线 x = a²/c：椭圆的准线恰是右焦点的极线 */
export function directrix(c: Conic): number {
  return (c.a * c.a) / focus(c);
}

/** 点 P 的极线：p = C·P，即 xx₀/a² + yy₀/b² = 1 */
export function polar(c: Conic, p: Vec2): Line {
  return { A: p.x / (c.a * c.a), B: p.y / (c.b * c.b), C: -1 };
}

/**
 * 直线 l 的极点：C⁻¹·l。
 * 仿射版要求直线不平行于 y 轴（C ≠ 0）；平行时极点在无穷远，返回 null。
 */
export function pole(c: Conic, line: Line): Vec2 | null {
  if (Math.abs(line.C) < 1e-12) return null;
  const k = -1 / line.C;
  return { x: line.A * k * c.a * c.a, y: line.B * k * c.b * c.b };
}

/** 配极二次型 B(P, Q) = PₓQₓ/a² + P_yQ_y/b² − 1：对 P、Q 对称 */
export function bilinear(c: Conic, p: Vec2, q: Vec2): number {
  return (p.x * q.x) / (c.a * c.a) + (p.y * q.y) / (c.b * c.b) - 1;
}

/** 配极梯度 ∇(P) = (Pₓ/a², P_y/b²)：极线 {x: ∇·x = 1} 的法向 */
export function polarGrad(c: Conic, p: Vec2): Vec2 {
  return { x: p.x / (c.a * c.a), y: p.y / (c.b * c.b) };
}

/** 点在直线上的残差（归一化到法向量长度 1）；带符号，0 表示在线上 */
export function onLine(line: Line, p: Vec2): number {
  const norm = Math.hypot(line.A, line.B) || 1;
  return (line.A * p.x + line.B * p.y + line.C) / norm;
}

/**
 * 互反恒等式的「桥」：onLine(polar(P), Q) · |∇(P)| = bilinear(P, Q)。
 * 证明：polar(P) = (∇, −1)，所以
 *   onLine·|∇| = (∇·Q − 1)/|∇| · |∇| = ∇·Q − 1 = bilinear(P, Q)。∎
 * bilinear 对两个参数对称：P、Q 互换后右端不变，
 * 所以「Q 在 P 的极线上」与「P 在 Q 的极线上」等价。
 */
export function residualBridge(c: Conic, p: Vec2, q: Vec2): number {
  return onLine(polar(c, p), q) * Math.hypot(polarGrad(c, p).x, polarGrad(c, p).y);
}

/** 椭圆参数采样（theta 从 0 到 2π） */
export function ellipsePoints(c: Conic, steps = 180): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (i / steps) * Math.PI * 2;
    return { x: c.a * Math.cos(theta), y: c.b * Math.sin(theta) };
  });
}

/**
 * 过点 p、方向角 theta 的直线与二次曲线的交点（弦）。
 * 把 p + s·d 代入曲线方程解一元二次方程；无实根返回 null。
 */
export function chordOf(c: Conic, p: Vec2, theta: number): [Vec2, Vec2] | null {
  const dx = Math.cos(theta);
  const dy = Math.sin(theta);
  const qa = (dx * dx) / (c.a * c.a) + (dy * dy) / (c.b * c.b);
  const qb = (p.x * dx) / (c.a * c.a) + (p.y * dy) / (c.b * c.b);
  const qc = (p.x * p.x) / (c.a * c.a) + (p.y * p.y) / (c.b * c.b) - 1;
  const disc = qb * qb - qa * qc;
  if (disc <= 1e-12) return null;
  const root = Math.sqrt(disc);
  const s1 = (-qb + root) / qa;
  const s2 = (-qb - root) / qa;
  return [
    { x: p.x + s1 * dx, y: p.y + s1 * dy },
    { x: p.x + s2 * dx, y: p.y + s2 * dy },
  ];
}

/**
 * 切点弦：过椭圆外点 p 的两条切线的切点连线。
 * 切点就是 p 的极线与椭圆的交点（极线 = 切点弦）。
 * p 在椭圆内（无极线交点）时返回 null。
 */
export function tangentChord(c: Conic, p: Vec2): [Vec2, Vec2] | null {
  const line = polar(c, p);
  // 极线与椭圆的交点：参数化 x = a cosθ, y = b sinθ，解 A a cosθ + B b sinθ = 1
  const u = line.A * c.a;
  const v = line.B * c.b;
  const amp = Math.hypot(u, v);
  if (amp < 1e-12 || Math.abs(1 / amp) > 1 + 1e-9) return null;
  const phi = Math.atan2(v, u);
  const delta = Math.acos(1 / amp);
  const th1 = phi + delta;
  const th2 = phi - delta;
  return [
    { x: c.a * Math.cos(th1), y: c.b * Math.sin(th1) },
    { x: c.a * Math.cos(th2), y: c.b * Math.sin(th2) },
  ];
}

/** 直线与矩形窗口的交点；平行于窗口任一边或不相交时返回 null */
export function clipLine(
  line: Line,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): [Vec2, Vec2] | null {
  const hits: Vec2[] = [];
  const add = (pt: Vec2): void => {
    if (pt.x < xMin - 1e-9 || pt.x > xMax + 1e-9 || pt.y < yMin - 1e-9 || pt.y > yMax + 1e-9) return;
    if (hits.some((q) => Math.hypot(q.x - pt.x, q.y - pt.y) < 1e-6)) return;
    hits.push(pt);
  };
  if (Math.abs(line.B) > 1e-12) {
    for (const x of [xMin, xMax]) add({ x, y: (-line.A * x - line.C) / line.B });
  }
  if (Math.abs(line.A) > 1e-12) {
    for (const y of [yMin, yMax]) add({ x: (-line.B * y - line.C) / line.A, y });
  }
  return hits.length >= 2 ? [hits[0], hits[hits.length - 1]] : null;
}