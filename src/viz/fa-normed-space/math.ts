/**
 * 赋范空间与巴拿赫空间（纯数学，不碰 DOM）
 *
 * 三件事：
 *   ① 范数诱导度量：d(x,y) = ‖x−y‖；
 *   ② p-范数的单位球：{|x|^p + |y|^p = 1}，p=1 是菱形，p=2 是圆，
 *      p→∞ 趋于正方形；
 *   ③ 同一个空间换个范数，完备性会变。
 *
 * 完备性的例子用 C[0,1] 上的「斜坡函数」：
 *
 *   f_n(x) = 0                       x ≤ 1/2
 *          = n(x − 1/2)              1/2 ≤ x ≤ 1/2 + 1/n
 *          = 1                       x ≥ 1/2 + 1/n
 *
 * 它在 ‖·‖₁ 下是柯西列（距离 = |1/n − 1/m|/2 → 0），极限却是阶跃函数，
 * 不在 C[0,1] 里；而在 ‖·‖∞ 下，f_n 与 f_{2n} 的距离恒为 1/2，根本不是柯西列。
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** x 的 p-范数（p = Infinity 时取最大坐标） */
export function pNorm(v: Vec2, p: number): number {
  if (!Number.isFinite(p)) return Math.max(Math.abs(v.x), Math.abs(v.y));
  return (Math.abs(v.x) ** p + Math.abs(v.y) ** p) ** (1 / p);
}

/**
 * p-范数单位球上的点：|x|^p + |y|^p = 1。
 *
 * 参数化 x = sign(cos t)|cos t|^{2/p}，y = sign(sin t)|sin t|^{2/p}；
 * p = 1 时退化成菱形（四个尖角），p → ∞ 时趋于方形。p 用 8 近似无穷。
 */
export function unitBall(p: number, count = 240): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const q = Number.isFinite(p) ? 2 / p : 0;
  for (let i = 0; i <= count; i += 1) {
    const t = (i / count) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const x = Math.sign(c) * Math.abs(c) ** q;
    const y = Math.sign(s) * Math.abs(s) ** q;
    out.push([x, y]);
  }
  return out;
}

/** 斜坡函数 f_n */
export function ramp(x: number, n: number): number {
  if (x <= 0.5) return 0;
  if (x >= 0.5 + 1 / n) return 1;
  return n * (x - 0.5);
}

/** ‖f_n − f_m‖₁ = |1/n − 1/m| / 2（两块三角形的面积差，可直接验证） */
export function l1Distance(n: number, m: number): number {
  return Math.abs(1 / n - 1 / m) / 2;
}

/** ‖f_n − f_m‖∞ = 1 − min(n,m)/max(n,m) */
export function supDistance(n: number, m: number): number {
  const lo = Math.min(n, m);
  const hi = Math.max(n, m);
  return 1 - lo / hi;
}
