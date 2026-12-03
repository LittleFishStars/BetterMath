/**
 * Laplace 算子（纯数学，不碰 DOM）
 *
 * 在 R² 上，Laplace 算子 Δf = f_xx + f_yy 度量「中心值偏离邻域平均」的程度。
 * 对光滑函数 f，在点 p 取半径 r 的圆盘 B(p, r)，圆盘上的平均值满足
 *
 *     f̄_r(p) − f(p) = (r²/8) Δf(p) + O(r³)
 *
 * 于是
 *
 *     Δf(p) = lim_{r→0} (8/r²) ( f̄_r(p) − f(p) )
 *
 * 二次型的泰勒展开是精确推导：线性项 ∇f·(q−p) 在对称圆盘上积分为 0，
 * 二次项 ∫ ½(x²f_xx + 2xy f_xy + y² f_yy) dA = (πr⁴/8)(f_xx + f_yy)。
 *
 * 取二次型 f(x,y) = a x² + b y²，则 Δf = 2(a+b) 为常数，
 * f̄_r − f(0) = (r²/4)(a+b)，与 r² 成正比 —— 数值可直接核对。
 */

export interface Params {
  a: number;
  b: number;
}

/** f(x,y) = a x² + b y² */
export function f(params: Params, x: number, y: number): number {
  return params.a * x * x + params.b * y * y;
}

/** Laplace：Δf = 2(a + b)（对二次型处处为常数） */
export function laplacian(params: Params): number {
  return 2 * (params.a + params.b);
}

/**
 * 半径为 r 的圆盘上的平均值减去中心值。
 * 精确值 = (r²/4)(a+b)；用离散采样近似，验证收敛到 Δf 的 r²/8 倍。
 */
export function diskMeanExcess(params: Params, r: number, samples: number): number {
  let sum = 0;
  for (let i = 0; i < samples; i += 1) {
    const theta = (Math.PI * 2 * i) / samples;
    // 圆盘内按面积均匀采样：半径取 r√u
    const rr = r * Math.sqrt((i + 0.5) / samples);
    sum += f(params, rr * Math.cos(theta), rr * Math.sin(theta));
  }
  const mean = sum / samples;
  return mean - f(params, 0, 0);
}

/** 精确值：f̄_r − f(0) = (r²/4)(a+b) */
export function diskMeanExcessExact(params: Params, r: number): number {
  return (r * r / 4) * (params.a + params.b);
}

/** 由圆盘均值反推 Δf：Δf ≈ 8(f̄_r − f(0))/r² */
export function laplacianFromDisk(params: Params, r: number, samples: number): number {
  const excess = diskMeanExcess(params, r, samples);
  return (8 * excess) / (r * r);
}
