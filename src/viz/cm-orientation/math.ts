/**
 * 可定向流形与带边区域 · 纯数学
 *
 * 三块内容，全部不碰 DOM：
 *
 * ① 参数化带子。一个矩形 $[0,2\pi]\times[-w,w]$ 卷成一条带子；
 *    唯一的差别是「接缝怎么粘」——
 *      · 圆柱面 $(u,v)\mapsto(R\cos u, R\sin u, v)$
 *      · 莫比乌斯带 $(u,v)\mapsto((R+v\cos\frac{u}{2})\cos u,\ (R+v\cos\frac{u}{2})\sin u,\ v\sin\frac{u}{2})$
 *    莫比乌斯带的粘贴映射翻转了 v：$u=2\pi$ 处的点等于 $u=0$ 处纵坐标取反的点。
 *
 * ② 沿中线走一圈，3D 法向 $\partial_u\times\partial_v$ 的相对转角。
 *    我们把 $t=0$ 处的法向沿中线**平行搬运**（在三维里保持不动），
 *    再看它和真实法向的夹角。走到一圈时：
 *      · 圆柱面夹角回 0 —— 法向没翻转；
 *      · 莫比乌斯带夹角变成 $\pi$ —— 法向正好反向，同一点上给出两个相反的「正面」。
 *    这就是「不可定向」的图像。更一般的说法：两个定向沿一圈能否相容，
 *    取决于过渡函数 $\rho(u,v)=+\cos\frac{u}{2}$（莫比乌斯带）与 $+1$（圆柱面）的符号能否连成一体。
 *
 * ③ 边界诱导定向。带边区域的定向，是边界上「先取外法向、再取正切」的次序。
 *    用一个可数值验证的平面模型把它算死：多边形区域取其边界的正向，
 *    面积公式的边界积分与区域面积同号，反向则变号。
 */
export type V3 = readonly [number, number, number];

// ── ① 参数化带子 ────────────────────────────────────────────

export type BandKind = 'cylinder' | 'mobius';

/** 带子中线半径 R */
export const BAND_R = 1;
/** 半宽 w：接缝错位 $2w$ */
export const BAND_W = 0.34;

/** 点 (u, v) 在三维中的位置。u ∈ [0, 2π] 绕一圈，v ∈ [-w, w] 横跨带子 */
export function bandPoint(kind: BandKind, u: number, v: number): V3 {
  const half = kind === 'mobius' ? u / 2 : 0;
  const r = BAND_R + v * Math.cos(half);
  return [r * Math.cos(u), r * Math.sin(u), v * Math.sin(half)];
}

/** 中线上的点 */
export function centerPoint(kind: BandKind, u: number): V3 {
  return bandPoint(kind, u, 0);
}

/**
 * 粘贴映射：$u=2\pi$ 处的 (u, v) 与 $u=0$ 处的哪个点重合。
 * 圆柱面保持 v，莫比乌斯带把 v 取反。
 */
export function glueMap(kind: BandKind, v: number): number {
  return kind === 'mobius' ? -v : v;
}

/**
 * 过渡函数的符号：$\rho = +\cos(u/2)$ 在莫比乌斯带上，
 * 恒为 $+1$ 在圆柱面上。写成分量好让页面直接显示。
 */
export function transitionSign(kind: BandKind, u: number): number {
  return kind === 'mobius' ? Math.cos(u / 2) : 1;
}

/** 对 u、v 的偏导（中心差分，够精确也够简单） */
export function partials(kind: BandKind, u: number, v: number): { du: V3; dv: V3 } {
  const h = 1e-4;
  const a = bandPoint(kind, u + h, v);
  const b = bandPoint(kind, u - h, v);
  const c = bandPoint(kind, u, v + h);
  const d = bandPoint(kind, u, v - h);
  return {
    du: [(a[0] - b[0]) / (2 * h), (a[1] - b[1]) / (2 * h), (a[2] - b[2]) / (2 * h)],
    dv: [(c[0] - d[0]) / (2 * h), (c[1] - d[1]) / (2 * h), (c[2] - d[2]) / (2 * h)],
  };
}

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scaleV = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a: V3): number => Math.sqrt(dot(a, a));

export function cross(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function unit(a: V3): V3 {
  const n = norm(a);
  return n < 1e-12 ? [0, 0, 0] : [a[0] / n, a[1] / n, a[2] / n];
}

/** 参数化的 3D 法向 $\partial_u\times\partial_v$（未单位化） */
export function normalRaw(kind: BandKind, u: number, v: number): V3 {
  const { du, dv } = partials(kind, u, v);
  return cross(du, dv);
}

/** 单位法向 */
export function normalAt(kind: BandKind, u: number, v: number): V3 {
  return unit(normalRaw(kind, u, v));
}

// ── ② 沿中线走一圈：法向的平行搬运 ──────────────────────────

/**
 * 把 $t=0$ 处的法向「保持不动」地搬到 $\phi$ 处，再与真实法向比夹角。
 * 返回 [搬运后的向量, 真实法向, 夹角弧度 ∈ [0, π]]。
 *
 * u 从 0 走到 φ，法向在莫比乌斯带上连续转动，到 φ = 2π 时正好转过 π。
 */
export function transportedFrame(kind: BandKind, phi: number): {
  carried: V3;
  actual: V3;
  angle: number;
} {
  const actual = normalAt(kind, phi, 0);
  const carried = normalAt(kind, 0, 0);
  const c = Math.max(-1, Math.min(1, dot(carried, actual)));
  return { carried, actual, angle: Math.acos(c) };
}

/** 沿中线采样一圈，得到法向角随 u 的变化（画底部曲线用） */
export function turnProfile(kind: BandKind, steps = 120): { u: number; angle: number }[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const u = (2 * Math.PI * i) / steps;
    return { u, angle: transportedFrame(kind, u).angle };
  });
}

/**
 * 把「两条定向能否相接」数值化：
 * 沿中线走一圈后，起始法内向与终点法向的点积。
 * 圆柱面是 $+1$，莫比乌斯带是 $-1$。这就是「法向翻没翻」的一位数证据。
 */
export function loopSign(kind: BandKind): number {
  const a = normalAt(kind, 0, 0);
  const b = normalAt(kind, 2 * Math.PI, 0);
  return dot(a, b);
}

// ── ③ 边界诱导定向的可数值验证模型 ──────────────────────────

export type P2 = readonly [number, number];

/** 平面区域的「边界定向 + 外法向」是否相容：给一条闭合折线，返回它的有向面积 */
export function polygonArea(points: readonly P2[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum / 2;
}

/** 沿边界的积分 $\tfrac12\oint (x\,dy - y\,dx)$，用折线逐段精确求和 */
export function boundaryIntegral(points: readonly P2[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    // 参数化线段、代入并积分，结果是这一段的贡献
    sum += (a[0] * b[1] - b[0] * a[1]) / 2;
  }
  return sum;
}

/**
 * 「形状的绕行方向」：按当前顶点次序看，多边形是逆时针（+1）还是顺时针（−1）。
 *
 * 取叉积和 $\sum(x_i y_{i+1}-x_{i+1}y_i)$ 的符号 —— 翻转取向会把整体变号。
 * 区域的外法向属于**形状**，边界走向属于**边界**；$(n,\tau)$ 的次序是否相容，
 * 就是这两者是否一致 —— 这正是本页要读者动手验证的东西。
 */
export function shapeSide(points: readonly P2[]): number {
  let sum = 0;
  let abs = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const c = a[0] * b[1] - b[0] * a[1];
    sum += c;
    abs += Math.abs(c);
  }
  if (abs < 1e-9) return 1;
  return sum >= 0 ? 1 : -1;
}

/**
 * 有向闭曲线第 i 条边的单位切向（沿当前取向）。
 */
export function edgeTangent(points: readonly P2[], i: number): P2 {
  const a = points[i];
  const b = points[(i + 1) % points.length];
  const t: P2 = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(t[0], t[1]) || 1;
  return [t[0] / len, t[1] / len];
}

/**
 * 区域的单位外法向：几何上「谁都看得见」的一侧，与边界取向无关。
 *
 * 外法向属于**区域**，边界走向属于**边界**。$(n,\tau)$ 的次序才是诱导定向：
 * 把切向顺时针转 90° 恰好指向区域外，就说明这条边界的方向与 $n$ 相容。
 * 这一步是本页要数值验证的东西 —— 所以外法向必须是最朴素的那个，
 * 不能偷偷拿「当前取向的左右手」去定义。
 */
export function edgeNormal(points: readonly P2[], i: number): P2 {
  const [tx, ty] = edgeTangent(points, i);
  const side = shapeSide(points);
  // 顶点次序「形正」时，切向顺时针转 90° 指向外侧：(ty, -tx)
  return side >= 0 ? [ty, -tx] : [-ty, tx];
}

/**
 * 把一条折线按当前取向拆成「每一段的切向 + 外法向」，
 * 供页面画边界的定向箭头（切向）与外法向箭头。
 */
export function boundaryFrame(points: readonly P2[]): {
  from: P2;
  to: P2;
  tangent: P2;
  outward: P2;
}[] {
  return points.map((a, i) => {
    const b = points[(i + 1) % points.length];
    return { from: a, to: b, tangent: edgeTangent(points, i), outward: edgeNormal(points, i) };
  });
}

/** 反向：倒转边界取向 */
export function reverseLoop(points: readonly P2[]): P2[] {
  return [...points].reverse();
}

// ── 显示用的格式化（纯函数，无 DOM） ────────────────────────

export const fmt2 = (v: number): string => {
  if (Math.abs(v) < 5e-3) return '0';
  return v.toFixed(2);
};

export const fmt1 = (v: number): string => (Math.abs(v) < 5e-2 ? '0.0' : v.toFixed(1));

export const degOf = (rad: number): number => (rad * 180) / Math.PI;
