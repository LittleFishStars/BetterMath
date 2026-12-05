/**
 * Poisson 方程与 Green 函数 · 纯数学
 *
 * 一维：−u'' = f 于 (0,1)，u(0)=u(1)=0。
 *   点源 −G'' = δ_y 的解是 G(x,y) = min(x,y)(1−max(x,y))，
 *   即 G(x,y) = x(1−y)（x≤y）与 y(1−x)（x≥y）。
 *   于是 u(x) = ∫₀¹ G(x,y) f(y) dy。
 *
 * 二维圆盘：−Δu = f 于单位圆，u = 0 于圆周，取径向源 f(r)。
 *   G(r,ρ) = (1/2π)·( −ln r₊ + ln r₋ )，其中
 *     r₊ = |r−ρ|（到源点的距离），r₋ = |ρ·r − ρ/ρ|（到镜像点 ρ* = ρ/ρ² 的距离）。
 *   r₋ = r·ρ 是二维 Green 函数公式的代数化简（都取向量长度）。
 *   二维基本解满足 Δ(−ln r) = −2π δ，所以 G 满足 −ΔG = δ_ρ 且 G|_{r=1}=0。
 *
 * 一维的解析解：−u'' = 1 ⇒ u = x(1−x)/2（抛物拱）。
 */

/** 一维 Green 函数 G(x,y) = min(x,y)·(1−max(x,y)) */
export function green1d(x: number, y: number): number {
  return Math.min(x, y) * (1 - Math.max(x, y));
}

/** −u'' = 1、u(0)=u(1)=0 的解析解 */
export const solutionConstant1d = (x: number): number => (x * (1 - x)) / 2;

/** 常数源的 Green 叠加（数值积分，用来和解析解对照） */
export function convolveConstant1d(x: number, pieces = 400): number {
  const h = 1 / pieces;
  let sum = 0;
  for (let i = 0; i < pieces; i += 1) {
    const y = (i + 0.5) * h;
    sum += green1d(x, y) * 1 * h;
  }
  return sum;
}

/**
 * 单位圆盘的 Green 函数：G(x,ξ) = (1/2π)·ln( |ξ|·|x−ξ*| / |x−ξ| )，ξ* = ξ/|ξ|²。
 * 对角度做平均后，环源在半径 r 处的响应是
 *   Ḡ(r,ρ) = −ln(max(r,ρ)) / (2π)
 * （用 ∫₀^{2π} ln(A−Bcosθ)dθ/(2π) = ln[(A+√(A²−B²))/2] 化简得到）。
 * 于是 f≡1 的解 u(r) = ∫₀¹ Ḡ(r,ρ)·2πρ dρ = −∫₀¹ ρ ln max(r,ρ) dρ = (1−r²)/4 ✓
 */
export function ringKernel(r: number, rho: number): number {
  return -Math.log(Math.max(r, rho));
}

/** 圆环上 f ≡ 1 时的精确解：u(r) = (1 − r²)/4 */
export const solutionConstantDisk = (r: number): number => (1 - r * r) / 4;

/** N 个等间距同心环源的叠加（环 ρᵢ = (i−0.5)/N，每环贡献 k(r,ρᵢ)·ρᵢ/N） */
export function convolveRings(r: number, n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i += 1) {
    const rho = (i - 0.5) / n;
    sum += ringKernel(r, rho) * (rho / n);
  }
  return sum;
}

/** 给定环数，返回一个径向场供等值线求根 */
export function ringField(n: number): (r: number) => number {
  return (r: number): number => convolveRings(r, n);
}

/** N 环叠加与精确解的最大偏差 */
export function ringDeviation(n: number): number {
  let worst = 0;
  for (let i = 1; i < 80; i += 1) {
    const r = i / 80;
    worst = Math.max(worst, Math.abs(convolveRings(r, n) - solutionConstantDisk(r)));
  }
  return worst;
}

/**
 * 二维 Poisson 的零点集：u(r) = c 的圆。
 *
 * 常数源下 u(r) = (1−r²)/4 单调递减，给定水平 c ∈ (0, 1/4) 有唯一解
 * r = √(1−4c)；叠加了若干个「支集不碰圆周」的点源之后仍保持单调
 * （核是径向递减的正函数），所以扫描求根是可靠的。
 */
export function levelRadius(
  field: (r: number) => number,
  level: number,
  pieces = 400,
): number | null {
  let prevR = 0;
  let prevV = field(prevR) - level;
  for (let i = 1; i <= pieces; i += 1) {
    const r = i / pieces;
    const v = field(r) - level;
    if (prevV === 0) return prevR;
    if (prevV * v < 0) {
      // 线性插值细化
      const t = prevV / (prevV - v);
      return prevR + (r - prevR) * t;
    }
    prevR = r;
    prevV = v;
  }
  return null;
}
