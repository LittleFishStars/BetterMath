/**
 * 完备性与 Hopf-Rinow · 纯数学（不含任何 DOM）
 *
 * 反例取「挖掉原点的平面」ℝ²\{0}：
 *   · 度量不完备 —— 点列 (1/n, 0) 是 Cauchy 列，但在 ℝ²\{0} 里没有极限；
 *   · 测地不完备 —— 测地线 γ(t) = (1 − t, 0) 走到 t = 1 就冲出流形；
 *   · 没有最短测地线 —— (1,0) 到 (−1,0) 的距离下确界是 2，却取不到。
 *
 * 正例取单位球面 S²：它紧、完备，任意两点之间总有一条最短大圆弧，
 * 两条候选路长分别为 θ 与 2π − θ，最短的那条 ≤ π，在对径点处打平。
 */

export type Vec3 = readonly [number, number, number];

/** ℝ²\{0} 里 (1,0) 与 (−1,0) 的下确界距离：只能逼近，取不到 */
export const PUNCTURED_GAP = 2;

/**
 * 绕行折线 (1,0) → (0,h) → (−1,0) 的长度。
 *
 * h → 0 时长度 → 2，但 h = 0 那条直线正好穿过被挖掉的原点，不许走。
 */
export const detourLength = (h: number): number => 2 * Math.sqrt(1 + h * h);

/** Cauchy 点列 1/n：在 ℝ²\{0} 里越挤越紧，却没有极限点 */
export const cauchyPoint = (n: number): readonly [number, number] => [1 / n, 0];

/** 测地线 γ(t) = (1 − t, 0)：t = 1 处落在被挖掉的点上 */
export const brokenGeodesic = (t: number): readonly [number, number] => [1 - t, 0];

/** 单位球面赤道上的点，θ 从 p = (1,0,0) 起算 */
export const equatorPoint = (theta: number): Vec3 => [Math.cos(theta), Math.sin(theta), 0];

/** 两条大圆弧的长度：正向 θ、反向 2π − θ */
export const arcLengths = (theta: number): readonly [number, number] => [theta, 2 * Math.PI - theta];

/** 最短的那条（对径点处两条一样长，所以取 ≤ π） */
export const shortestArc = (theta: number): number => Math.min(theta, 2 * Math.PI - theta);

const clampUnit = (value: number): number => Math.min(1, Math.max(-1, value));

/**
 * 单位球面上从 a 到 b 的大圆弧。
 *
 * sign = 1 走短的那侧，sign = −1 走长的那侧（绕 2π − angle）。
 * 参数化在 a、b 张成的平面里做：c(s) = cos s · a + sin s · u，u ⟂ a，
 * 这样每个采样点都在单位球面上。
 */
export function greatArc(a: Vec3, b: Vec3, steps: number, sign: 1 | -1 = 1): Vec3[] {
  const dot = clampUnit(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const angle = Math.acos(dot);

  // 与 a 正交、落在 a-b 平面里的方向
  let ux = b[0] - dot * a[0];
  let uy = b[1] - dot * a[1];
  let uz = b[2] - dot * a[2];
  let length = Math.hypot(ux, uy, uz);
  if (length < 1e-9) {
    // a 与 b 平行或对径：随便取一个与 a 正交的方向
    const [x, y, z] = a;
    ux = Math.abs(z) < 0.9 ? -y : 0;
    uy = Math.abs(z) < 0.9 ? x : -z;
    uz = Math.abs(z) < 0.9 ? 0 : y;
    length = Math.hypot(ux, uy, uz) || 1;
  }
  ux /= length;
  uy /= length;
  uz /= length;

  // 长的那侧是「往反方向走 2π − angle」：s 取负，终点才还是 b
  const total = sign > 0 ? angle : 2 * Math.PI - angle;
  const out: Vec3[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const s = (sign * total * i) / steps;
    const c = Math.cos(s);
    const sn = Math.sin(s);
    out.push([a[0] * c + ux * sn, a[1] * c + uy * sn, a[2] * c + uz * sn]);
  }
  return out;
}
