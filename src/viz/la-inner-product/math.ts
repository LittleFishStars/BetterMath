/**
 * 内积与 Gram–Schmidt 正交化 —— 纯数学
 *
 * 给定一组线性无关向量，逐次「减去已得向量上的投影分量」，
 * 得到两两正交的基，再归一化成标准正交基。
 */
export interface Vec2 {
  x: number;
  y: number;
}

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: Vec2, s: number): Vec2 => ({ x: a.x * s, y: a.y * s });

export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const norm = (a: Vec2): number => Math.hypot(a.x, a.y);

/** 单位化 */
export function normalize(a: Vec2): Vec2 {
  const n = norm(a) || 1;
  return { x: a.x / n, y: a.y / n };
}

/** a 在 b 方向上的正交投影向量（b 不必是单位向量） */
export function project(a: Vec2, b: Vec2): Vec2 {
  const bb = dot(b, b);
  if (Math.abs(bb) < 1e-12) return { x: 0, y: 0 };
  const k = dot(a, b) / bb;
  return mul(b, k);
}

/** 投影系数（标量）：a 在 b 上的分量长度，k = ⟨a,b⟩/⟨b,b⟩ */
export function projectionCoeff(a: Vec2, b: Vec2): number {
  const bb = dot(b, b);
  return Math.abs(bb) < 1e-12 ? 0 : dot(a, b) / bb;
}

/**
 * Gram–Schmidt：把一组向量正交化（不归一）。
 * 返回正交向量 q[i] 及每步的投影系数矩阵（用于动画展示）。
 */
export interface GsStep {
  /** 原始向量 */
  u: Vec2;
  /** 减去投影后得到的正交向量 */
  q: Vec2;
  /** 这一步减去的各个投影（q[j] 上的分量） */
  projections: Vec2[];
  /** 投影系数 ⟨u, q[j]⟩ / ⟨q[j], q[j]⟩ */
  coeffs: number[];
}

export function gramSchmidt(vectors: readonly Vec2[]): GsStep[] {
  const q: Vec2[] = [];
  const steps: GsStep[] = [];
  for (const u of vectors) {
    let acc = { x: u.x, y: u.y };
    const projections: Vec2[] = [];
    const coeffs: number[] = [];
    for (const qj of q) {
      const p = project(u, qj);
      projections.push(p);
      coeffs.push(projectionCoeff(u, qj));
      acc = sub(acc, p);
    }
    q.push(acc);
    steps.push({ u: { x: u.x, y: u.y }, q: { x: acc.x, y: acc.y }, projections, coeffs });
  }
  return steps;
}

/** 检查两个向量是否（近似）正交 */
export function isOrthogonal(a: Vec2, b: Vec2): boolean {
  return Math.abs(dot(a, b)) < 1e-9 * Math.max(1, norm(a) * norm(b));
}

/** 求两向量夹角（弧度），用于展示角度是否变化 */
export function angleBetween(a: Vec2, b: Vec2): number {
  const denom = norm(a) * norm(b);
  if (denom < 1e-12) return 0;
  const c = Math.min(1, Math.max(-1, dot(a, b) / denom));
  return Math.acos(c);
}
