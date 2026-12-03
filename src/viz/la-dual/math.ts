/**
 * 对偶空间（ℝ² 版本）的线性函数与对偶基（纯数学，不碰 DOM）
 *
 * 线性函数 f(x, y) = ax + by 把平面压成一族平行等高线；
 * 对偶基 f¹, f² 与原基 e₁, e₂ 配对：f^i(e_j) = δ_ij。
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** 线性函数 f(x, y) = ax + by */
export interface Functional {
  a: number;
  b: number;
}

export const dot = (f: Functional, v: Vec2): number => f.a * v.x + f.b * v.y;

export const norm2 = (f: Functional): number => f.a * f.a + f.b * f.b;

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });

export const scale = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k });

/**
 * v 在基 (e₁, e₂) 下的坐标。
 *
 *   M = [[e₁x, e₂x], [e₁y, e₂y]]，坐标 = M⁻¹ v，
 *   所以 f^i(v) 就是第 i 个坐标（f^i 见 `dualBasis`）。
 */
export function coords(e1: Vec2, e2: Vec2, v: Vec2): { det: number; x1: number; x2: number } {
  const det = e1.x * e2.y - e2.x * e1.y;
  return {
    det,
    x1: (e2.y * v.x - e2.x * v.y) / det,
    x2: (-e1.y * v.x + e1.x * v.y) / det,
  };
}

/** 对偶基：f^i(e_j) = δ_ij */
export function dualBasis(e1: Vec2, e2: Vec2): { f1: Functional; f2: Functional } {
  const det = e1.x * e2.y - e2.x * e1.y;
  return {
    f1: { a: e2.y / det, b: -e2.x / det },
    f2: { a: -e1.y / det, b: e1.x / det },
  };
}

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * 等高线 f(v) = k 与方框相交的那一段。
 *
 * 方向取梯度 (a, b) 的垂线 (−b, a)，点取 k·(a, b)/‖(a, b)‖²，
 * 用 Liang–Barsky 裁到方框里；无交点返回 null。
 */
export function levelLine(f: Functional, k: number, box: Box): [Vec2, Vec2] | null {
  const n = norm2(f);
  if (!(n > 0)) return null;
  const dir: Vec2 = { x: -f.b, y: f.a };
  const p0: Vec2 = { x: (f.a * k) / n, y: (f.b * k) / n };

  const checks: Array<[number, number]> = [
    [-dir.x, p0.x - box.x0],
    [dir.x, box.x1 - p0.x],
    [-dir.y, p0.y - box.y0],
    [dir.y, box.y1 - p0.y],
  ];

  let tMin = -Infinity;
  let tMax = Infinity;
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) tMin = Math.max(tMin, t);
    else tMax = Math.min(tMax, t);
  }
  if (!(tMin <= tMax)) return null;

  return [
    { x: p0.x + dir.x * tMin, y: p0.y + dir.y * tMin },
    { x: p0.x + dir.x * tMax, y: p0.y + dir.y * tMax },
  ];
}

/** 平面上的单位向量 */
export function unit(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / length, y: v.y / length };
}
