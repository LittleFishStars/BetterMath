/**
 * 仿射联络与平行移动 · 纯数学
 *
 * 场景全部放在单位球面上：Christoffel 符号、平行移动方程、和乐角、测地曲率
 * 都有闭式解，再用数值积分独立算一遍 —— 两条路给出同一个数，才敢往画面上写。
 *
 * 记号：θ 是从北极算起的余纬，φ 是经度。切向量用**正交标架** (e_θ, e_φ) 的分量
 * 表示，不是坐标基 —— 坐标基 ∂φ 的长度是 sinθ，拿它算会和画面对不上。
 */

export type V3 = readonly [number, number, number];
/** 切向量在正交标架 (e_θ, e_φ) 下的分量 */
export type V2 = readonly [number, number];

export const TAU = Math.PI * 2;

/** 球面坐标 → 世界坐标（z 轴朝上，北极在 +z） */
export function spherePoint(theta: number, phi: number): V3 {
  const st = Math.sin(theta);
  return [st * Math.cos(phi), st * Math.sin(phi), Math.cos(theta)];
}

/** e_θ：沿经线朝南（θ 增大方向）的单位切向量 */
export function basisTheta(theta: number, phi: number): V3 {
  const ct = Math.cos(theta);
  return [ct * Math.cos(phi), ct * Math.sin(phi), -Math.sin(theta)];
}

/** e_φ：沿纬线朝东的单位切向量 */
export function basisPhi(_theta: number, phi: number): V3 {
  return [-Math.sin(phi), Math.cos(phi), 0];
}

/** a e_θ + b e_φ 在 ℝ³ 里的方向（单位长） */
export function tangentDir(theta: number, phi: number, v: V2): V3 {
  const et = basisTheta(theta, phi);
  const ep = basisPhi(theta, phi);
  return [
    et[0] * v[0] + ep[0] * v[1],
    et[1] * v[0] + ep[1] * v[1],
    et[2] * v[0] + ep[2] * v[1],
  ];
}

export function add3(a: V3, b: V3): V3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function scale3(a: V3, k: number): V3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

/** 从球面上的点沿切方向量出 len 得到的末端（画箭头用） */
export function tipOf(theta: number, phi: number, v: V2, len: number): V3 {
  return add3(spherePoint(theta, phi), scale3(tangentDir(theta, phi, v), len));
}

/** 纬线圈 θ = const 上从 φ = from 到 to 的一段 */
export function parallelArc(theta: number, from: number, to: number, n = 96): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => spherePoint(theta, from + ((to - from) * i) / n));
}

/** 经线 φ = const 上 θ 从 from 到 to 的一段 */
export function meridianArc(phi: number, from: number, to: number, n = 64): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => spherePoint(from + ((to - from) * i) / n, phi));
}

/** 切平面上的小方块（画「这一点的切平面」用） */
export function tangentPatch(theta: number, phi: number, r = 0.34): V3[] {
  const p = spherePoint(theta, phi);
  const et = basisTheta(theta, phi);
  const ep = basisPhi(theta, phi);
  const corners: V2[] = [
    [-r, -r],
    [r, -r],
    [r, r],
    [-r, r],
  ];
  return corners.map(([a, b]) => add3(p, add3(scale3(et, a), scale3(ep, b))));
}

/** 过球面点 p、切方向为 v 的大圆（测地线）上弧长 s 处的点 */
export function greatCirclePoint(theta: number, phi: number, v: V2, s: number): V3 {
  const p = spherePoint(theta, phi);
  const d = tangentDir(theta, phi, v);
  return add3(scale3(p, Math.cos(s)), scale3(d, Math.sin(s)));
}

/**
 * 沿纬线 θ = const 的平行移动，返回每个采样点上的分量。
 *
 * 正交标架下 ∇_{e_φ} e_θ = cotθ e_φ、∇_{e_φ} e_φ = −cotθ e_θ（切向部分），
 * 于是 ∇_{∂φ} v = 0 就是
 *     a′ =  b·cosθ
 *     b′ = −a·cosθ
 * 角速度恒为 cosθ：绕一圈转 2π·cosθ。赤道上 cosθ = 0，所以完全不转。
 *
 * 用 RK4 积分，是为了让「读数」和「闭式解」能互相验证。
 */
export function transportAlongParallel(
  theta: number,
  v0: V2,
  from: number,
  to: number,
  steps = 240,
): V2[] {
  const c = Math.cos(theta);
  const h = (to - from) / steps;
  const deriv = (v: V2): V2 => [v[1] * c, -v[0] * c];
  let v: V2 = [v0[0], v0[1]];
  const out: V2[] = [v];
  for (let i = 0; i < steps; i += 1) {
    const k1 = deriv(v);
    const k2 = deriv([v[0] + (h / 2) * k1[0], v[1] + (h / 2) * k1[1]]);
    const k3 = deriv([v[0] + (h / 2) * k2[0], v[1] + (h / 2) * k2[1]]);
    const k4 = deriv([v[0] + h * k3[0], v[1] + h * k3[1]]);
    v = [
      v[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
      v[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    ];
    const len = Math.hypot(v[0], v[1]) || 1;
    v = [v[0] / len, v[1] / len];
    out.push(v);
  }
  return out;
}

/** 把角度折进 (−π, π] */
export function wrapAngle(a: number): number {
  const x = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return Math.abs(x + Math.PI) < 1e-12 ? Math.PI : x;
}

export function rotateV2(v: V2, angle: number): V2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
}

export function unitV2(angle: number): V2 {
  return [Math.cos(angle), Math.sin(angle)];
}

/** 从 v0 转到 v1 的角（弧度，右手正方向为正） */
export function turnAngle(v0: V2, v1: V2): number {
  return Math.atan2(v0[0] * v1[1] - v0[1] * v1[0], v0[0] * v1[0] + v0[1] * v1[1]);
}

/**
 * 绕纬线一整圈的转角：数值积分测得，再折进 (−π, π]。
 *
 * 闭式解是 2π·cosθ；等价地，转角的绝对值等于球冠的立体角 2π(1−cosθ)（模 2π）。
 */
export function holonomyAngle(theta: number): number {
  const v = transportAlongParallel(theta, [1, 0], 0, TAU, 1440);
  const last = v[v.length - 1];
  // 起点是 (1, 0)：转角 ψ 满足 (a, b) = (cosψ, −sinψ)
  return wrapAngle(Math.atan2(-last[1], last[0]));
}

/** 球冠（余纬 ≤ θ）的立体角，也就是它的面积（单位球面） */
export function capArea(theta: number): number {
  return TAU * (1 - Math.cos(theta));
}

/**
 * 纬圈的测地曲率：κ_g = cotθ。
 * 赤道上为零（测地线），越靠近极点越大 —— 小圈拐得急。
 */
export function geodesicCurvature(theta: number): number {
  return 1 / Math.tan(theta);
}

/**
 * 沿纬线以单位速度走的协变加速度（切向部分）。
 * ∇_{e_φ} e_φ = −cotθ e_θ（再加一个法向分量，投影回切平面就只剩这一项）。
 */
export function covariantAcceleration(theta: number): V2 {
  return [-1 / Math.tan(theta), 0];
}

/** 一段「先经线、后纬线」或「先纬线、后经线」的路径上逐点的 (位置, 分量) */
export interface Frame {
  readonly p: V3;
  /** 分量，用于读数 */
  readonly v: V2;
  /** 同一向量在 ℝ³ 里的方向，用于画箭头 */
  readonly dir: V3;
}

export interface Leg {
  readonly kind: 'meridian' | 'parallel';
  /** 经线的 φ，或纬线的 θ */
  readonly fixed: number;
  readonly from: number;
  readonly to: number;
}

/** 沿一条由经线/纬线段拼成的路径搬运 v0，返回采样帧 */
export function transportAlongLegs(legs: readonly Leg[], v0: V2, perLeg = 48): Frame[] {
  const out: Frame[] = [];
  let v = v0;
  for (const leg of legs) {
    if (leg.kind === 'meridian') {
      // 经线是测地线：e_θ、e_φ 沿 θ 方向都是平行的，分量一点不变
      for (let i = out.length === 0 ? 0 : 1; i <= perLeg; i += 1) {
        const th = leg.from + ((leg.to - leg.from) * i) / perLeg;
        out.push({ p: spherePoint(th, leg.fixed), v, dir: tangentDir(th, leg.fixed, v) });
      }
    } else {
      const vs = transportAlongParallel(leg.fixed, v, leg.from, leg.to, perLeg * 4);
      for (let i = out.length === 0 ? 0 : 1; i <= perLeg; i += 1) {
        const phi = leg.from + ((leg.to - leg.from) * i) / perLeg;
        out.push({ p: spherePoint(leg.fixed, phi), v: vs[i * 4], dir: tangentDir(leg.fixed, phi, vs[i * 4]) });
      }
      v = vs[vs.length - 1];
    }
  }
  return out;
}
