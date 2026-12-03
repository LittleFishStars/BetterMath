/**
 * 切向量场与 Poisson 括号 —— 纯数学
 *
 * 一对具体的场：
 *   X = ∂x,  Y = x·∂y
 * 它们的流都能写出闭式：
 *   Φ^X_ε(x, y) = (x + ε, y)
 *   Φ^Y_ε(x, y) = (x, y + x·ε)
 *
 * 从 p 出发交替走 ε 再走回来，终点与起点的差**恰好**是 (0, ε²)，
 * 而 Poisson 括号 [X, Y] = ∂y = (0, 1)，于是
 *   缺口 = ε²·[X,Y]
 * 是精确等式，不是「近似」。换成交换的 X = ∂x, Y = ∂y，缺口直接是 0。
 */

export type V2 = readonly [number, number];

export interface FieldPair {
  /** 显示用的名字 */
  label: string;
  /** 第一个场在某点的值 */
  x(p: V2): V2;
  /** 第二个场在某点的值 */
  y(p: V2): V2;
  /** 沿第一个场走 ε */
  flowX(p: V2, e: number): V2;
  /** 沿第二个场走 ε */
  flowY(p: V2, e: number): V2;
  /** 括号的闭式（解析结果） */
  bracket: V2;
  /** 括号的说明 */
  note: string;
}

/** 主角：两个不交换的场，交替流动回不到起点 */
export const TWIST: FieldPair = {
  label: 'X = ∂x，Y = x∂y',
  x: () => [1, 0],
  y: (p) => [0, p[0]],
  flowX: (p, e) => [p[0] + e, p[1]],
  flowY: (p, e) => [p[0], p[1] + p[0] * e],
  bracket: [0, 1],
  note: '[X,Y] = ∂y',
};

/** 对照组：两个交换的场，缺口为零 */
export const COMMUTE: FieldPair = {
  label: 'X = ∂x，Y = ∂y',
  x: () => [1, 0],
  y: () => [0, 1],
  flowX: (p, e) => [p[0] + e, p[1]],
  flowY: (p, e) => [p[0], p[1] + e],
  bracket: [0, 0],
  note: '[X,Y] = 0',
};

export const addV = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]];
export const scaleV = (s: number, a: V2): V2 => [a[0] * s, a[1] * s];
export const subV = (a: V2, b: V2): V2 => [a[0] - b[0], a[1] - b[1]];
export const lenV = (a: V2): number => Math.hypot(a[0], a[1]);

/**
 * 四段交替流动：X(+ε) → Y(+ε) → X(−ε) → Y(−ε)。
 * 返回五个点（起点 + 四次落点），画路径与算缺口都用它。
 */
export function loopPoints(pair: FieldPair, p: V2, e: number): V2[] {
  const p1 = pair.flowX(p, e);
  const p2 = pair.flowY(p1, e);
  const p3 = pair.flowX(p2, -e);
  const p4 = pair.flowY(p3, -e);
  return [p, p1, p2, p3, p4];
}

/** 缺口 = 终点 − 起点 */
export function loopGap(pair: FieldPair, p: V2, e: number): V2 {
  const pts = loopPoints(pair, p, e);
  return subV(pts[pts.length - 1], pts[0]);
}

/**
 * 数值括号：缺口 / ε²。
 * 页面上的读数走这条路径 —— 结论必须是算出来的，不能只写在公式里。
 */
export function numericBracket(pair: FieldPair, p: V2, e = 1e-4): V2 {
  const gap = loopGap(pair, p, e);
  return [gap[0] / (e * e), gap[1] / (e * e)];
}

/** 沿折线取参数 u ∈ [0, 4]，返回所在点（u 是「走过几条边」） */
export function alongLoop(points: readonly V2[], u: number): V2 {
  const clamped = Math.max(0, Math.min(points.length - 1, u));
  const i = Math.min(points.length - 2, Math.floor(clamped));
  const f = clamped - i;
  const a = points[i];
  const b = points[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** 网格上的箭头采样点（含端点，保证左右对称） */
export function gridPoints(min: number, max: number, count: number): V2[] {
  const out: V2[] = [];
  for (let i = 0; i <= count; i += 1) {
    for (let j = 0; j <= count; j += 1) {
      out.push([min + ((max - min) * i) / count, min + ((max - min) * j) / count]);
    }
  }
  return out;
}
