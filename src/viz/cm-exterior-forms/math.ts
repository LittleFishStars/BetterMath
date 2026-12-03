/**
 * 对偶空间与外形式 —— 纯数学
 *
 * 1-形式是余向量：吃一个向量，吐一个数。
 *   ω = a·dx + b·dy,  ω(v) = a·v_x + b·v_y
 * 把它写成 df（f = a x + b y）之后，等高线 f = 整数 就是「等距的一族线」，
 * 而 ω(v) 恰好是 v 在这族线上跨过的条数 —— 这就是「1-形式 = 等高线密度」。
 *
 * 2-形式量有向面积：
 *   dx∧dy(v, w) = v_x·w_y − v_y·w_x = det(v, w)
 * 交换两个向量变号，共线时为零。
 */

export type V2 = readonly [number, number];

export interface OneForm {
  a: number;
  b: number;
}

/** 主角：ω = dx + 0.65 dy */
export const OMEGA: OneForm = { a: 1, b: 0.65 };

/** 余向量的模长 */
export const formNorm = (f: OneForm): number => Math.hypot(f.a, f.b);

/** 作用：ω(v) */
export const apply = (f: OneForm, v: V2): number => f.a * v[0] + f.b * v[1];

/** 由角度造单位向量 */
export const dir = (theta: number): V2 => [Math.cos(theta), Math.sin(theta)];

/** 核方向：ω 在它上面读数为 0（把 (a,b) 转 90°） */
export const kernelDir = (f: OneForm): V2 => {
  const n = formNorm(f) || 1;
  return [f.b / n, -f.a / n];
};

/** 余向量方向：读数取到最大值 |ω| 的方向 */
export const covectorDir = (f: OneForm): V2 => {
  const n = formNorm(f) || 1;
  return [f.a / n, f.b / n];
};

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * 把直线 p0 + t·d 裁到矩形框里，返回参数区间。
 * 用来画等高线：线是无限长的，画出来的只能是框内那一段。
 */
export function clipLine(
  p0: V2,
  d: V2,
  box: Box,
): { from: V2; to: V2 } | null {
  let lo = -Infinity;
  let hi = Infinity;

  const cut = (p: number, dd: number, min: number, max: number): boolean => {
    if (Math.abs(dd) < 1e-9) return p >= min && p <= max;
    let t1 = (min - p) / dd;
    let t2 = (max - p) / dd;
    if (t1 > t2) [t1, t2] = [t2, t1];
    lo = Math.max(lo, t1);
    hi = Math.min(hi, t2);
    return lo <= hi;
  };

  if (!cut(p0[0], d[0], box.x0, box.x1)) return null;
  if (!cut(p0[1], d[1], box.y0, box.y1)) return null;
  if (!(hi > lo)) return null;
  return {
    from: [p0[0] + d[0] * lo, p0[1] + d[1] * lo],
    to: [p0[0] + d[0] * hi, p0[1] + d[1] * hi],
  };
}

/**
 * 等高线族：f = a x + b y = k，k 取整数。
 * 相邻两条线的间距是 1/|ω| —— 模长越大的形式，线越密。
 */
export function levelSegments(
  f: OneForm,
  box: Box,
  kFrom: number,
  kTo: number,
): Array<{ k: number; from: V2; to: V2 }> {
  const n2 = f.a * f.a + f.b * f.b;
  if (n2 < 1e-9) return [];
  const n = Math.sqrt(n2);
  const d: V2 = [f.b / n, -f.a / n];
  const out: Array<{ k: number; from: V2; to: V2 }> = [];
  for (let k = kFrom; k <= kTo; k += 1) {
    const p0: V2 = [(f.a * k) / n2, (f.b * k) / n2];
    const seg = clipLine(p0, d, box);
    if (seg) out.push({ k, from: seg.from, to: seg.to });
  }
  return out;
}

/**
 * 向量 v 跨过的那几条线（从原点出发）。
 * 因为 f(t·v) = t·ω(v)，所以跨过 k 级的地方就是 t = k / ω(v)。
 * 返回落在 [0,1] 内的那些交点。
 */
export function crossings(f: OneForm, v: V2): Array<{ k: number; at: V2 }> {
  const value = apply(f, v);
  if (Math.abs(value) < 1e-6) return [];
  const out: Array<{ k: number; at: V2 }> = [];
  const lo = Math.min(0, value);
  const hi = Math.max(0, value);
  for (let k = Math.ceil(lo); k <= Math.floor(hi); k += 1) {
    if (k === 0) continue;
    const t = k / value;
    out.push({ k, at: [v[0] * t, v[1] * t] });
  }
  return out;
}

/** 有向面积：det(v, w) = dx∧dy(v, w) */
export const wedge = (v: V2, w: V2): number => v[0] * w[1] - v[1] * w[0];

/** 无向面积（平行四边形的实际面积） */
export const areaOf = (v: V2, w: V2): number => Math.abs(wedge(v, w));

/** 夹角（弧度，0..π） */
export function angleBetween(v: V2, w: V2): number {
  const lv = Math.hypot(v[0], v[1]);
  const lw = Math.hypot(w[0], w[1]);
  if (lv < 1e-9 || lw < 1e-9) return 0;
  const c = (v[0] * w[0] + v[1] * w[1]) / (lv * lw);
  return Math.acos(Math.max(-1, Math.min(1, c)));
}
