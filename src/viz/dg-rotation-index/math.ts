/**
 * 旋转指标与四顶点定理（纯数学，不碰 DOM）
 *
 * 一条闭曲线 γ 的单位切向量 T 沿曲线走一圈，T 转过的总角度是 2π 的整数倍，
 * 这个整数就是「旋转指标」（turning number）。简单闭凸曲线的旋转指标恒为 ±1
 * （Hopf 的 Umlaufsatz）。
 *
 * 四顶点定理：任何简单闭凸曲线的曲率函数至少有四个极值点（顶点）。
 * 椭圆 x = a cosθ, y = b sinθ 恰好有四个顶点，是定理的极小例子：
 *
 *     κ(θ) = ab / (a² sin²θ + b² cos²θ)^{3/2}
 *
 * 取 a=2、b=1：κ_max = a/b² = 2（θ=0, π，x 轴端点），
 * κ_min = b/a² = 0.25（θ=π/2, 3π/2，y 轴端点）—— 两个极大、两个极小，共四个。
 */

export type P = readonly [number, number];

/** 椭圆 r(θ) = (a cosθ, b sinθ) */
export function ellipsePoint(a: number, b: number, theta: number): P {
  return [a * Math.cos(theta), b * Math.sin(theta)];
}

/** 单位切向量 T(θ) = r'(θ)/|r'(θ)|（未归一的 r' 是 (−a sinθ, b cosθ)） */
export function tangentUnit(a: number, b: number, theta: number): P {
  const tx = -a * Math.sin(theta);
  const ty = b * Math.cos(theta);
  const len = Math.hypot(tx, ty) || 1;
  return [tx / len, ty / len];
}

/**
 * 切向量的累计转角（连续，不跳变）。
 *
 * 用 atan2 逐点差并 unwrap：从 θ=0 积分到 θ=theta，
 * 对椭圆 a、b>0 它是单调增加的，转一整圈恰好 +2π。
 */
export function cumulativeTurn(a: number, b: number, theta: number, steps = 512): number {
  let angle = Math.atan2(tangentUnit(a, b, 0)[1], tangentUnit(a, b, 0)[0]);
  let prev = angle;
  for (let i = 1; i <= steps; i += 1) {
    const t = (theta * i) / steps;
    const [tx, ty] = tangentUnit(a, b, t);
    const cur = Math.atan2(ty, tx);
    // 把跳变修正到 (−π, π] 内的增量
    let delta = cur - prev;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    angle += delta;
    prev = cur;
  }
  return angle;
}

/** 曲率 κ(θ) = ab/(a²sin²θ + b²cos²θ)^{3/2} */
export function curvature(a: number, b: number, theta: number): number {
  const denom = a * a * Math.sin(theta) ** 2 + b * b * Math.cos(theta) ** 2;
  return (a * b) / denom ** 1.5;
}

/** 椭圆的四个顶点角度（曲率极值点）：0, π/2, π, 3π/2 */
export function vertexAngles(): number[] {
  return [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
}
