/**
 * 二次型与惯性定理（纯数学，不碰 DOM）
 *
 * 对称矩阵 A = [[a, b], [b, d]] 对应二次型
 *   q(x, y) = ax² + 2bxy + dy²。
 * 正交换轴后 q = λ₁u² + λ₂v²，所以曲线 q = 1 的形状只由两个特征值的
 * **符号**决定 —— 这就是惯性定理在 2×2 上的全部内容。
 */

export interface Sym2 {
  a: number;
  b: number;
  d: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Eigen2 {
  /** 较大的特征值 */
  l1: number;
  /** 较小的特征值 */
  l2: number;
  /** l1 对应的单位特征向量 */
  v1: Vec2;
  /** l2 对应的单位特征向量（v1 逆时针转 90°） */
  v2: Vec2;
}

export interface Signature {
  pos: number;
  neg: number;
  zero: number;
}

/** 把小于它的特征值当成 0：浮点下 0 从来不精确 */
export const EPS = 1e-7;

export function symmetric(a: number, b: number, d: number): Sym2 {
  return { a, b, d };
}

/** q(v) = vᵀAv */
export function quadratic(m: Sym2, v: Vec2): number {
  return m.a * v.x * v.x + 2 * m.b * v.x * v.y + m.d * v.y * v.y;
}

export function normalize(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / length, y: v.y / length };
}

/**
 * 对称矩阵的特征分解。
 *
 * tr = a + d，det = ad − b²，判别式 √(tr²/4 − det) = √(((a−d)/2)² + b²)。
 * b = 0 时特征方向就是坐标轴，单独处理，避免出现 (0, 0)。
 */
export function eigen(m: Sym2): Eigen2 {
  const tr = m.a + m.d;
  const det = m.a * m.d - m.b * m.b;
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const l1 = tr / 2 + disc;
  const l2 = tr / 2 - disc;

  let v1: Vec2;
  if (Math.abs(m.b) > 1e-7) {
    // (A − λ₁I) x = 0 的解取 (b, λ₁ − a)
    v1 = normalize({ x: m.b, y: l1 - m.a });
  } else if (Math.abs(m.a - m.d) <= 1e-7) {
    v1 = { x: 1, y: 0 };
  } else {
    v1 = m.a > m.d ? { x: 1, y: 0 } : { x: 0, y: 1 };
  }

  return { l1, l2, v1, v2: { x: -v1.y, y: v1.x } };
}

/** 正、负、零特征值各几个 —— 惯性指数 */
export function signature(m: Sym2): Signature {
  const { l1, l2 } = eigen(m);
  const pos = (l1 > EPS ? 1 : 0) + (l2 > EPS ? 1 : 0);
  const neg = (l1 < -EPS ? 1 : 0) + (l2 < -EPS ? 1 : 0);
  return { pos, neg, zero: 2 - pos - neg };
}

/** 顺序主子式：a 与 det A。二维时「全正」等价于正定 */
export function principalMinors(m: Sym2): { first: number; second: number } {
  return { first: m.a, second: m.a * m.d - m.b * m.b };
}

export type ConicKind = 'ellipse' | 'hyperbola' | 'parallel' | 'empty';

/** q = 1 的曲线类型（level 固定为 1） */
export function conicKind(m: Sym2): ConicKind {
  const { l1, l2 } = eigen(m);
  if (l1 > EPS && l2 > EPS) return 'ellipse';
  if (l1 > EPS && l2 < -EPS) return 'hyperbola';
  if (l1 > EPS && Math.abs(l2) <= EPS) return 'parallel';
  // 两个都负、或一个零一个负、或整个矩阵为 0：q = 1 都没有实点
  return 'empty';
}

export function kindLabel(kind: ConicKind): string {
  switch (kind) {
    case 'ellipse':
      return '椭圆';
    case 'hyperbola':
      return '双曲线';
    case 'parallel':
      return '两条平行线';
    default:
      return '无实点';
  }
}

/** 两个矩阵线性插值：t=0 取 p，t=1 取 q */
export function lerpSym(p: Sym2, q: Sym2, t: number): Sym2 {
  return {
    a: p.a + (q.a - p.a) * t,
    b: p.b + (q.b - p.b) * t,
    d: p.d + (q.d - p.d) * t,
  };
}

/** 双曲线的一对分支。alongV1 表示开口朝 v1 还是 v2 */
function hyperbolaBranches(
  at: (u: number, w: number) => Vec2,
  A: number,
  B: number,
  limit: number,
  alongV1: boolean,
): Vec2[][] {
  // 保证两条坐标都不超过 limit：cosh 管一个方向、sinh 管另一个
  const uMax = Math.max(
    0.25,
    Math.min(
      Math.acosh(Math.max(1, (limit * 1.4) / A)),
      Math.asinh((limit * 1.4) / B),
    ),
  );

  const branch = (sign: number): Vec2[] => {
    const points: Vec2[] = [];
    const steps = 90;
    for (let i = 0; i <= steps; i += 1) {
      const u = -uMax + (2 * uMax * i) / steps;
      const x = sign * A * Math.cosh(u);
      const y = B * Math.sinh(u);
      points.push(alongV1 ? at(x, y) : at(y, x));
    }
    return points;
  };

  return [branch(1), branch(-1)];
}

/**
 * 把 q = level 的曲线采样成若干条折线（世界坐标）。
 *
 * 用特征基写：λ₁u² + λ₂v² = level，即 u²/s₁ + v²/s₂ = 1，
 * s_i = level / λ_i。s 的符号决定是椭圆、双曲线还是无解。
 */
export function conicLevel(m: Sym2, level: number, limit = 3.2): Vec2[][] {
  const { l1, l2, v1, v2 } = eigen(m);
  const at = (u: number, w: number): Vec2 => ({
    x: u * v1.x + w * v2.x,
    y: u * v1.y + w * v2.y,
  });

  const has1 = Math.abs(l1) > EPS;
  const has2 = Math.abs(l2) > EPS;
  if (!has1 && !has2) return [];

  const s1 = has1 ? level / l1 : 0;
  const s2 = has2 ? level / l2 : 0;

  if (has1 && has2) {
    if (s1 > 0 && s2 > 0) {
      const A = Math.sqrt(s1);
      const B = Math.sqrt(s2);
      const points: Vec2[] = [];
      for (let i = 0; i <= 160; i += 1) {
        const th = (i / 160) * Math.PI * 2;
        points.push(at(A * Math.cos(th), B * Math.sin(th)));
      }
      return [points];
    }
    if (s1 > 0) return hyperbolaBranches(at, Math.sqrt(s1), Math.sqrt(-s2), limit, true);
    if (s2 > 0) return hyperbolaBranches(at, Math.sqrt(-s1), Math.sqrt(s2), limit, false);
    return [];
  }

  // 恰好一个特征值为 0：λu² = level，解出来是两条平行线
  const off = has1 ? level / l1 : level / l2;
  if (off <= 0) return [];
  const h = Math.sqrt(off);
  if (has1) {
    return [
      [at(h, -limit), at(h, limit)],
      [at(-h, -limit), at(-h, limit)],
    ];
  }
  return [
    [at(-limit, h), at(limit, h)],
    [at(-limit, -h), at(limit, -h)],
  ];
}