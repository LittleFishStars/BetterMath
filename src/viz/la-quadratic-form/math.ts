/**
 * 二次型与配方法（纯数学，不碰 DOM）
 *
 * q(x,y) = a x² + 2b xy + c y²，对应对称矩阵 [[a,b],[b,c]]。
 *
 * · 配方：a(x + (b/a)y)² + (c − b²/a)y² —— 用的是可逆线性替换，不是正交替换，
 *   所以配方得到的系数一般不是特征值；
 * · 等值线 q = 1 的类型只看行列式 ac − b²：正定是椭圆，负是双曲线，零退化。
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** 二次型 a x² + 2b xy + c y² */
export interface Quad {
  a: number;
  b: number;
  c: number;
}

export type Point2 = readonly [number, number];

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const valueAt = (q: Quad, x: number, y: number): number =>
  q.a * x * x + 2 * q.b * x * y + q.c * y * y;

/** 行列式 ac − b² */
export const discriminant = (q: Quad): number => q.a * q.c - q.b * q.b;

export interface Eigen {
  l1: number;
  l2: number;
  v1: Vec2;
  v2: Vec2;
}

/** 实对称矩阵 [[a,b],[b,c]] 的特征分解，l1 ≥ l2 */
export function eigenOf(q: Quad): Eigen {
  const { a, b, c } = q;
  const mean = (a + c) / 2;
  const disc = Math.hypot((a - c) / 2, b);
  const l1 = mean + disc;
  const l2 = mean - disc;

  let v1: Vec2;
  if (Math.abs(b) > 1e-9) {
    v1 = normalize({ x: l1 - c, y: b });
  } else {
    v1 = a >= c ? { x: 1, y: 0 } : { x: 0, y: 1 };
  }
  const v2: Vec2 = { x: -v1.y, y: v1.x };
  return { l1, l2, v1, v2 };
}

export function normalize(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / length, y: v.y / length };
}

export interface Completed {
  /** 第一项的系数 a（平方项的系数） */
  alpha: number;
  /** 第二项的系数 c − b²/a */
  beta: number;
  /** 第一项里的平移比：x + k y */
  k: number;
}

/** 配方（要求 a ≠ 0）：q = alpha (x + k y)² + beta y² */
export function completeSquare(q: Quad): Completed {
  const alpha = q.a;
  const k = q.a === 0 ? 0 : q.b / q.a;
  return { alpha, beta: q.c - (q.a === 0 ? 0 : (q.b * q.b) / q.a), k };
}

export type QuadType = '椭圆' | '双曲' | '退化';

export function quadType(q: Quad): QuadType {
  const det = discriminant(q);
  if (Math.abs(det) < 0.02) return '退化';
  return det > 0 ? '椭圆' : '双曲';
}

/** 过 p、方向 d 的直线裁到矩形框内 */
export function clipLine(p: Vec2, d: Vec2, box: Box): [Point2, Point2] {
  let tMin = -Infinity;
  let tMax = Infinity;
  const axes: Array<[number, number, number, number]> = [
    [p.x, d.x, box.x0, box.x1],
    [p.y, d.y, box.y0, box.y1],
  ];
  for (const [origin, dir, lo, hi] of axes) {
    if (Math.abs(dir) < 1e-12) {
      if (origin < lo || origin > hi) return [[p.x, p.y], [p.x, p.y]];
      continue;
    }
    const t1 = (lo - origin) / dir;
    const t2 = (hi - origin) / dir;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
  }
  if (!Number.isFinite(tMin) || !Number.isFinite(tMax) || tMin > tMax) {
    return [[p.x, p.y], [p.x, p.y]];
  }
  return [
    [p.x + d.x * tMin, p.y + d.y * tMin],
    [p.x + d.x * tMax, p.y + d.y * tMax],
  ];
}

/** 把点列按矩形裁成若干段，丢掉框外的部分 */
function clipRuns(points: Vec2[], box: Box): Point2[][] {
  const runs: Point2[][] = [];
  let current: Point2[] = [];
  for (const point of points) {
    const inside =
      point.x >= box.x0 && point.x <= box.x1 && point.y >= box.y0 && point.y <= box.y1;
    if (inside) {
      current.push([point.x, point.y]);
    } else if (current.length > 1) {
      runs.push(current);
      current = [];
    } else {
      current = [];
    }
  }
  if (current.length > 1) runs.push(current);
  return runs;
}

/**
 * 等值线 q = level。
 *
 * 用特征分解把二次型变成 λ₁u² + λ₂v²，再按符号分三种情况参数化：
 * 椭圆、双曲线两支、以及退化时的两条平行线。
 */
export function levelSet(q: Quad, level: number, box: Box): Point2[][] {
  const { l1, l2, v1, v2 } = eigenOf(q);
  const EPS = 1e-6;
  const place = (u: number, v: number): Vec2 => ({
    x: u * v1.x + v * v2.x,
    y: u * v1.y + v * v2.y,
  });

  // 退化：只剩一个方向
  if (Math.abs(l2) < 0.02 * Math.max(1, Math.abs(l1))) {
    if (l1 <= EPS) return [];
    const u0 = Math.sqrt(level / l1);
    const lineOf = (offset: number): Point2[] => {
      const origin = place(offset, 0);
      const [p, q2] = clipLine(origin, v2, box);
      return [p, q2];
    };
    return [lineOf(u0), lineOf(-u0)].filter((run) => run.length > 1);
  }

  // 椭圆
  if (l1 > EPS && l2 > EPS) {
    const su = Math.sqrt(level / l1);
    const sv = Math.sqrt(level / l2);
    const points = Array.from({ length: 241 }, (_, i) => {
      const t = (i / 240) * Math.PI * 2;
      return place(su * Math.cos(t), sv * Math.sin(t));
    });
    return clipRuns(points, box);
  }

  // 双曲线：λ₁ > 0 > λ₂
  if (l1 > EPS && l2 < -EPS) {
    const su = Math.sqrt(level / l1);
    const sv = Math.sqrt(level / -l2);
    const branch = (sign: number): Vec2[] =>
      Array.from({ length: 161 }, (_, i) => {
        const s = -3.6 + (7.2 * i) / 160;
        return place(sign * su * Math.cosh(s), sv * Math.sinh(s));
      });
    return [...clipRuns(branch(1), box), ...clipRuns(branch(-1), box)];
  }

  // 两个特征值都非正：没有实点
  return [];
}
