/**
 * 牛顿运动定律 · 受力分析（纯数学）
 *
 * 物块置于夹角为 θ 的斜面上，受
 *   重力 G = mg（竖直向下）
 *   支持力 N（垂直斜面向上）
 *   静摩擦 f（沿斜面向上，抵抗下滑）
 * 沿斜面方向投影：
 *   G 的下滑分量  = mg·sinθ
 *   垂直斜面分量  = mg·cosθ
 *   N = mg·cosθ（垂直方向平衡）
 *   f = μ·N = μ·mg·cosθ
 * 沿斜面的合力  F_net = mg·sinθ - μ·mg·cosθ  （无外加推力，物块自由下滑时）
 * 加速度 a = F_net / m。
 *
 * 数值例子（g=9.8, m=2kg, θ=30°, μ=0.2）：
 *   sin30=0.5 → G_slant = 2·9.8·0.5 = 9.8 N
 *   cos30≈0.866 → N = 2·9.8·0.866 ≈ 17.0 N，f = 0.2·17.0 ≈ 3.39 N
 *   F_net = 9.8 - 3.39 ≈ 6.41 N，a ≈ 3.2 m/s²
 */

export const GRAVITY = 9.8;

/** 下滑沿斜面的角度分量 */
export const sin = (rad: number): number => Math.sin(rad);
export const cos = (rad: number): number => Math.cos(rad);

/** 重力下滑分量（N） */
export const gSlant = (m: number, rad: number): number =>
  m * GRAVITY * Math.sin(rad);

/** 垂直斜面分量（N） */
export const gNormal = (m: number, rad: number): number =>
  m * GRAVITY * Math.cos(rad);

/** 支持力（N）：与垂直分量平衡 */
export const normalForce = (m: number, rad: number): number =>
  gNormal(m, rad);

/** 最大静摩擦（N） */
export const friction = (m: number, rad: number, mu: number): number =>
  mu * gNormal(m, rad);

/**
 * 是否滑动：下滑分量超过最大静摩擦才动。
 * 返回 { sliding, accel, fNet }：
 *   accel > 0 向下加速，=0 静止。
 */
export function analyze(
  m: number,
  rad: number,
  mu: number,
): { sliding: boolean; accel: number; fNet: number; gs: number; fs: number; fr: number } {
  const gs = gSlant(m, rad);
  const fsMax = friction(m, rad, mu);
  // 静阶段：f 取到刚好抵消下滑分量
  if (gs <= fsMax + 1e-9) {
    return { sliding: false, accel: 0, fNet: 0, gs, fs: gs, fr: fsMax };
  }
  // 滑动阶段：动摩擦 = μN
  const fr = fsMax;
  const fNet = gs - fr;
  return { sliding: true, accel: fNet / m, fNet, gs, fs: fr, fr };
}

/** 角度转弧度 */
export const radOf = (deg: number): number => (deg * Math.PI) / 180;
export const degOf = (rad: number): number => (rad * 180) / Math.PI;

/** 自由体图里的尺度系数：让力箭头在 200 像素框内可见 */
export const SCALE = 6.5; // 1 N → 若干屏幕单位