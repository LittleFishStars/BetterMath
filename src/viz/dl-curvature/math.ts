/**
 * 截面曲率与 Jacobi 场 · 纯数学（不含任何 DOM）
 *
 * 沿单位速测地线 γ，法向 Jacobi 场满足 J'' + R(J, γ')γ' = 0。
 * 常曲率 K 时它退化成 J'' + K J = 0，取初值 J(0)=0、J'(0)=1：
 *
 *   K = 1  →  J(s) = sin s      （单位球面，s = π 处归零：对径点是共轭点）
 *   K = 0  →  J(s) = s          （平面，线性散开）
 *   K = -1 →  J(s) = sinh s     （双曲平面，指数散开； sinh π ≈ 11.55）
 *
 * J(s) 就是「同一点出发、夹角 ε 的两条测地线在弧长 s 处分开多少」的首阶量。
 * 本文件里同时给出三条具体模型上的**精确**间距，用来看首阶量有多准。
 */

export type Vec3 = readonly [number, number, number];

/** 两条测地线的初始夹角（弧度）：0.2 rad ≈ 11.46° */
export const EPS = 0.2;

const clampUnit = (value: number): number => Math.min(1, Math.max(-1, value));

/** 单位球面上，从北极出发、方位角 phi 的测地线（大圆）在弧长 s 处的点 */
export function geodesicPoint(phi: number, s: number): Vec3 {
  return [Math.sin(s) * Math.cos(phi), Math.sin(s) * Math.sin(phi), Math.cos(s)];
}

/**
 * 单位球面上两条大圆端点的球面距离。
 *
 * 端点内积 = sin²s·cos ε + cos²s，所以 cos d = 1 − sin²s(1 − cos ε)。
 * s = π/2 时 d = ε（本题里正好等于初始夹角），s = π 时 d = 0。
 */
export function sphereGap(s: number, eps = EPS): number {
  return Math.acos(clampUnit(Math.cos(s) ** 2 + Math.sin(s) ** 2 * Math.cos(eps)));
}

/** 平面上的间距：两条夹角 ε 的直线，ε·s 线性增大 */
export const planarGap = (s: number, eps = EPS): number => eps * s;

/** 双曲平面上的间距：cosh d = cosh²s − sinh²s·cos ε */
export function hyperbolicGap(s: number, eps = EPS): number {
  return Math.acosh(Math.max(1, Math.cosh(s) ** 2 - Math.sinh(s) ** 2 * Math.cos(eps)));
}

/** 两条单位向量之间的短程大圆弧（球面线性插值），用来画「间距」那一段 */
export function greatArc(a: Vec3, b: Vec3, steps: number): Vec3[] {
  const dot = clampUnit(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const angle = Math.acos(dot);
  if (angle < 1e-6) return [a];
  const sin = Math.sin(angle);
  const out: Vec3[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const wa = Math.sin((1 - t) * angle) / sin;
    const wb = Math.sin(t * angle) / sin;
    out.push([a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb]);
  }
  return out;
}

/**
 * J'' + K J = 0，J(0) = 0、J'(0) = 1 的解。
 *
 * |K| 很小时直接用极限 s，避免 0/0。
 */
export function jacobiJ(k: number, s: number): number {
  if (k > 1e-6) {
    const w = Math.sqrt(k);
    return Math.sin(w * s) / w;
  }
  if (k < -1e-6) {
    const w = Math.sqrt(-k);
    return Math.sinh(w * s) / w;
  }
  return s;
}

/** 第一个共轭点：K > 0 时 J 的首个正零点，s = π/√K；其余情况没有 */
export function firstConjugate(k: number): number | null {
  return k > 1e-6 ? Math.PI / Math.sqrt(k) : null;
}
