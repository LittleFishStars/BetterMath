/**
 * 极小曲面的稳定性（纯数学，不碰 DOM）。
 *
 * 一张图 z = f(x,y) 的面积是 A[f] = ∫∫ √(1 + f_x² + f_y²) dx dy。
 * 极小曲面是面积的驻点（一阶变分为 0）。对法向扰动 u·n，第二变分是
 *   δ²A = ∫∫ ( |∇u|² − 2K u² ) dA
 * 其中 K 是 Gauss 曲率（H=0 时 |S|² = −2K）。
 *
 * 平面 K≡0：δ²A = ∫∫|∇u|² ≥ 0，是严格极小，稳定。
 * 这里用高斯钟形扰动 φ = exp(−(x²+y²)/(2σ²)) 数值验证：
 *   A(ε) = ∫∫ √(1 + ε²|∇φ|²) dx dy ≥ A(0)，且在 ε=0 处取极小。
 */
export type V3 = readonly [number, number, number];

/** 高斯钟形扰动（光滑且快速衰减，但并非紧支） */
export function bump(x: number, y: number, sigma: number): number {
  return Math.exp(-(x * x + y * y) / (2 * sigma * sigma));
}

/** |∇φ|² = (φ_x)² + (φ_y)² */
export function bumpGradSq(x: number, y: number, sigma: number): number {
  const r2 = x * x + y * y;
  const phi = bump(x, y, sigma);
  return (r2 / (sigma * sigma * sigma * sigma)) * phi * phi;
}

/** 扰动图 z = ε·φ(x,y) 在 (x,y) 处的高度 */
export function perturbedHeight(x: number, y: number, eps: number, sigma: number): number {
  return eps * bump(x, y, sigma);
}

/**
 * 扰动图的面积（精确数值积分，中点法）。
 * f(x,y)=ε·φ，面积 = ∫∫ √(1 + ε²|∇φ|²) dx dy。
 */
export function area(eps: number, sigma: number, half: number, n = 220): number {
  const h = (2 * half) / n;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const x = -half + (i + 0.5) * h;
    for (let j = 0; j < n; j += 1) {
      const y = -half + (j + 0.5) * h;
      const g = bumpGradSq(x, y, sigma);
      sum += Math.sqrt(1 + eps * eps * g);
    }
  }
  return sum * h * h;
}

/** 平面（未扰动）的面积 = 正方形的面积 */
export function baseArea(half: number): number {
  return 4 * half * half;
}

/** 第二变分（K=0 平面）：δ²A = ∫∫|∇φ|² dx dy */
/** 第二变分（K=0 平面）：δ²A = ∫∫|∇φ|² dx dy */
export function secondVariation(sigma: number, half: number, n = 220): number {
  const h = (2 * half) / n;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const x = -half + (i + 0.5) * h;
    for (let j = 0; j < n; j += 1) {
      const y = -half + (j + 0.5) * h;
      sum += bumpGradSq(x, y, sigma);
    }
  }
  return sum * h * h;
}

/** 预采样 |∇φ|² 网格（与 ε 无关），拖动滑杆时只做累加 */
export function precomputeGradSq(
  sigma: number,
  half: number,
  n = 140,
): { g: Float64Array; h: number } {
  const h = (2 * half) / n;
  const g = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) {
    const x = -half + (i + 0.5) * h;
    for (let j = 0; j < n; j += 1) {
      const y = -half + (j + 0.5) * h;
      g[i * n + j] = bumpGradSq(x, y, sigma);
    }
  }
  return { g, h };
}

/** 由预采样的 |∇φ|² 网格计算 A(ε) = Σ √(1+ε²g) ΔxΔy */
export function areaFromGrid(g: Float64Array, eps: number, h: number): number {
  let sum = 0;
  for (let k = 0; k < g.length; k += 1) {
    sum += Math.sqrt(1 + eps * eps * g[k]);
  }
  return sum * h * h;
}
