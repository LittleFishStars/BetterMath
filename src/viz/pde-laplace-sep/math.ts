/**
 * 调和函数与分离变量（极坐标）· 纯数学（不碰 DOM）
 *
 * 调和方程 Δu = 0。极坐标下
 *   Δu = u_rr + (1/r)u_r + (1/r²)u_θθ = 0。
 * 令 u = R(r)Θ(θ) 分离：
 *   Θ'' + n²Θ = 0            →  Θ = a cos nθ + b sin nθ
 *   r²R'' + rR' − n²R = 0     →  R = A r^n + B r^{-n}（n≠0），n=0 时为 A + B ln r。
 *
 * 于是圆环 a<r<b 上的通解：
 *   u(r,θ) = Σ_n (A_n r^n + B_n r^{-n}) cos(nθ) + (C_n r^n + D_n r^{-n}) sin(nθ)。
 * 圆盘（不含 r=0 的奇点）只保留 r^n 项；圆环外部区域只保留 r^{-n} 项。
 */

/** 第 n 个径向基：r^n（圆盘内部型，n=0 恒为 1） */
export function radialInner(n: number, r: number): number {
  return n === 0 ? 1 : r ** n;
}

/** 第 n 个径向基：r^{-n}（圆环外部型，n=0 时为 ln r） */
export function radialOuter(n: number, r: number): number {
  if (n === 0) return Math.log(r);
  return r ** -n;
}

/** 第 n 个角向基：cos(nθ) */
export function angular(n: number, theta: number): number {
  return Math.cos(n * theta);
}

/** 圆盘上一个纯 n 次调和多项式：u_n(r,θ) = r^n cos(nθ) */
export function harmonicMode(n: number, r: number, theta: number): number {
  return radialInner(n, r) * angular(n, theta);
}

/**
 * 极坐标玫瑰的半径：r(θ) = |cos(nθ)|，花瓣数 = 2n（n 奇）或 n（n 偶）。
 * 只用于把角向因子画成极坐标图形。
 */
export function roseRadius(n: number, theta: number): number {
  return Math.abs(Math.cos(n * theta));
}

/**
 * 圆环上的径向通解 R_n(r) = A r^n + B r^{-n}。
 * 由内边界 R(a)=ua、外边界 R(b)=ub 定出 A、B（n≠0）。
 */
export function solveAnnulus(n: number, a: number, b: number, ua: number, ub: number): {
  A: number;
  B: number;
} {
  // A a^n + B a^{-n} = ua ;  A b^n + B b^{-n} = ub
  const a1 = a ** n;
  const a2 = a ** -n;
  const b1 = b ** n;
  const b2 = b ** -n;
  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-12) return { A: 0, B: 0 };
  const A = (ua * b2 - ub * a2) / det;
  const B = (a1 * ub - b1 * ua) / det;
  return { A, B };
}