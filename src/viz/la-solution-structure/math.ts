/**
 * 线性方程组解的结构（纯数学，不碰 DOM）
 *
 * 两个事实支撑整页：
 *   ① 齐次方程组 Ax = 0 的解集 N(A) 是过原点的子空间，维数 n − r；
 *   ② 非齐次方程组若有解，解集 = x_p + N(A)，是 N(A) 的平移，
 *      所以不过原点 —— 除非 b = 0。
 *
 * 这里只做两件通用的事：解 2 元方程组、给出平面的一组基。
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** 屏幕/世界坐标点对的元组写法，方便直接喂给 Plot */
export type Point2 = readonly [number, number];

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** ax + by = e，cx + dy = f */
export interface System2 {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export interface Solution2 {
  /** 系数矩阵的秩（0、1 或 2） */
  rank: number;
  /** 是否相容（有解） */
  consistent: boolean;
  /** 一个特解；无解时为 null */
  particular: Vec2 | null;
  /** 齐次解空间的一组基，个数 = 2 − rank */
  nullBasis: Vec2[];
}

const EPS = 1e-9;

export const scaleVec = (v: Vec2, k: number): Vec2 => ({ x: v.x * k, y: v.y * k });

export const addVec = (p: Vec2, v: Vec2): Vec2 => ({ x: p.x + v.x, y: p.y + v.y });

/** 按参数取平移后的一点：p + t·d */
export const alongLine = (p: Vec2, d: Vec2, t: number): Vec2 => ({
  x: p.x + d.x * t,
  y: p.y + d.y * t,
});

/**
 * 高斯-若尔当消元，解 2 元方程组。
 *
 * 返回秩、相容性、一个特解（自由变量取 0）与齐次解空间的一组基。
 * 边界情形（全零行、无解）不走特例，统一由消元结果读出来。
 */
export function solve2(sys: System2): Solution2 {
  const m: number[][] = [
    [sys.a, sys.b, sys.e],
    [sys.c, sys.d, sys.f],
  ];

  const pivotCols: number[] = [];
  let row = 0;
  for (let col = 0; col < 2 && row < 2; col += 1) {
    let best = row;
    for (let r = row + 1; r < 2; r += 1) {
      if (Math.abs(m[r][col]) > Math.abs(m[best][col])) best = r;
    }
    if (Math.abs(m[best][col]) < EPS) continue;

    [m[row], m[best]] = [m[best], m[row]];
    const pivot = m[row][col];
    for (let c = col; c < 3; c += 1) m[row][c] /= pivot;

    for (let r = 0; r < 2; r += 1) {
      if (r === row) continue;
      const k = m[r][col];
      if (Math.abs(k) < EPS) continue;
      for (let c = col; c < 3; c += 1) m[r][c] -= k * m[row][c];
    }

    pivotCols.push(col);
    row += 1;
  }

  // 0 = 非零 ⇒ 无解
  const zeroRow = m.find(
    ([x, y, rhs]) => Math.abs(x) < EPS && Math.abs(y) < EPS && Math.abs(rhs) > EPS,
  );
  if (zeroRow) {
    return { rank: pivotCols.length, consistent: false, particular: null, nullBasis: [] };
  }

  // 齐次解空间：每个自由变量给一支基
  const nullBasis: Vec2[] = [];
  for (let col = 0; col < 2; col += 1) {
    if (pivotCols.includes(col)) continue;
    const v: Vec2 = { x: 0, y: 0 };
    if (col === 0) v.x = 1;
    else v.y = 1;
    for (let i = 0; i < pivotCols.length; i += 1) {
      const value = -m[i][col];
      if (pivotCols[i] === 0) v.x = value;
      else v.y = value;
    }
    nullBasis.push(v);
  }

  // 特解：自由变量取 0，主元变量取对应右端
  const particular: Vec2 = { x: 0, y: 0 };
  for (let i = 0; i < pivotCols.length; i += 1) {
    const value = m[i][2];
    if (pivotCols[i] === 0) particular.x = value;
    else particular.y = value;
  }

  return { rank: pivotCols.length, consistent: true, particular, nullBasis };
}

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * 把「过 p、方向 d」的直线裁到矩形框内，返回两个端点。
 *
 * 画直线时不能直接取 p ± 大数 —— 视野一变端点就跑出画面，
 * 线宽与端点圆头也会露出来。这里用 Liang–Barsky 求参数区间。
 */
export function clipLineToBox(p: Vec2, d: Vec2, box: Box): [Point2, Point2] {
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
  const start = alongLine(p, d, tMin);
  const end = alongLine(p, d, tMax);
  return [[start.x, start.y], [end.x, end.y]];
}

/**
 * 平面 n·x = 0 的一组基。
 *
 * 取与法向最不平行的坐标轴叉乘，避免退化；再做 Gram–Schmidt 让两支正交，
 * 画出来的平面片才是规整的菱形而不是斜平行四边形。
 */
export function planeBasis(normal: Vec3): [Vec3, Vec3] {
  const n = normalize3(normal);
  const axis: Vec3 =
    Math.abs(n.x) <= Math.abs(n.y) && Math.abs(n.x) <= Math.abs(n.z)
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(n.y) <= Math.abs(n.z)
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };

  const e1 = normalize3(cross(n, axis));
  const e2 = normalize3(cross(n, e1));
  return [e1, e2];
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function normalize3(v: Vec3): Vec3 {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}

/** 齐次解空间的维数 = 未知数个数 − 秩 */
export const nullity = (variables: number, rank: number): number => variables - rank;
