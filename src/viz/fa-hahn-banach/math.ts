/**
 * Hahn-Banach 延拓定理的纯数学（不碰 DOM）
 *
 * 平面版：单位球是闭圆盘时，M 上的泛函 f(x,0)=x 的延拓 F(x,y)=x+by 满足
 * ‖F‖ = √(1+b²)；等值线 x+by=1 到原点的距离是 1/‖F‖，
 * 所以「不穿过单位球内部」⇔ ‖F‖ ≤ 1 ⇔ b=0（切线）。
 *
 * 换成 ℓ∞ 范数（单位球是正方形）时，M = span{(1,1)} 上 f(t,t)=t 的延拓
 * F(x,y)=a x+(1−a) y 对任意 a∈[0,1] 都满足 ‖F‖=1 —— 延拓存在但不唯一。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export const norm = (v: Vec2): number => Math.hypot(v.x, v.y);

/** 欧氏情形：F(x,y)=x+by 的范数 */
export const euclidNorm = (b: number): number => Math.hypot(1, b);

/** 等值线 {x+by=1} 落在单位圆内的弦（没有弦时 half=0、inside=false） */
export function chordInside(b: number): {
  from: Vec2;
  to: Vec2;
  measure: number;
  inside: boolean;
} {
  const len = Math.hypot(1, b);
  const dist = 1 / len;
  const half = Math.sqrt(Math.max(0, 1 - dist * dist));
  const foot = { x: 1 / (len * len), y: b / (len * len) };
  const dir = { x: -b / len, y: 1 / len };
  return {
    from: { x: foot.x - dir.x * half, y: foot.y - dir.y * half },
    to: { x: foot.x + dir.x * half, y: foot.y + dir.y * half },
    measure: half,
    inside: half > 1e-6,
  };
}

/** ℓ∞ 情形：F(x,y)=a x+b y 的范数（正方形单位球上的最大值） */
export const supNorm = (a: number, b: number): number => Math.abs(a) + Math.abs(b);

/** 取 a 与 b=1−a 的同号分解，保证 F 在 (1,1) 处达到 1 */
export const splitExtension = (a: number): { a: number; b: number } => ({ a, b: 1 - a });
