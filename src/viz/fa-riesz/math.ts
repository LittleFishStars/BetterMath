/**
 * 里斯表示定理的纯数学（不碰 DOM）
 *
 * 平面上的连续线性泛函都是 f(x) = ⟨x, a⟩，代表向量 a 垂直于每条等值线，
 * 且 ‖f‖ = ‖a‖（单位圆上的最大值取在 x = a/‖a‖ 处）。
 * 无限维的具体例子：L²[0,1] 上 f(g)=∫ t g(t)dt 的代表向量 h(t)=t，‖h‖=1/√3。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const norm = (a: Vec2): number => Math.hypot(a.x, a.y);
export const scale = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k });

/** 泛函 f(x) = ⟨x, a⟩ 在单位球上的最大值，等于 ‖a‖ */
export function functionalNorm(a: Vec2): number {
  return norm(a);
}

/** 单位球上取到最大值的位置 a/‖a‖ */
export function maximizer(a: Vec2): Vec2 {
  const n = norm(a) || 1;
  return scale(a, 1 / n);
}

/**
 * 等值线 {x : ⟨x, a⟩ = c} 的一段：法向 a，过点 c·a/‖a‖²。
 * 返回方向（与 a 垂直）上的两个端点，half 是半长。
 */
export function levelLine(
  a: Vec2,
  c: number,
  half = 4,
): { from: Vec2; to: Vec2; anchor: Vec2 } {
  const aa = dot(a, a) || 1;
  const anchor = scale(a, c / aa);
  const dir = { x: -a.y / Math.sqrt(aa), y: a.x / Math.sqrt(aa) };
  return {
    from: { x: anchor.x - dir.x * half, y: anchor.y - dir.y * half },
    to: { x: anchor.x + dir.x * half, y: anchor.y + dir.y * half },
    anchor,
  };
}

/** L²[0,1] 例子：h(t)=t 的范数 1/√3，与泛函范数相同 */
export const L2_NORM = 1 / Math.sqrt(3);
