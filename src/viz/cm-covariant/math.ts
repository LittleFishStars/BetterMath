/**
 * 协变微分与 Christoffel 符号 · 纯数学
 *
 * 一句话：在弯曲的曲面，「向量平行」不能用「分量不变」来定义 ——
 * 基向量自己在转，于是分量不变反而让向量转了起来。
 * 正确的定义是协变导数 $\nabla_{\dot\gamma}V=0$，写成坐标分量就是一个 ODE：
 *
 *   dV^k/dφ = −Γ^k_{ij} V^i (dγ^j/dφ)
 *
 * 球面（$ds^2=d\theta^2+\sin^2\theta\,d\varphi^2$）只有两个非零符号：
 *   Γ^θ_{φφ} = −sinθcosθ,  Γ^φ_{θφ} = Γ^φ_{φθ} = cotθ
 * 沿纬线 φ ↦ (θ₀, φ) 解这个 ODE 走满一圈，向量会转
 *   ψ = 2π(1−cosθ₀)（模 2π）—— 正好是它绕出的球冠面积。
 *
 * 只放公式，不碰 DOM。
 */

export type V3 = readonly [number, number, number];

export const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subV = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mulV = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dotV = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const crossV = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const lenV = (a: V3): number => Math.sqrt(dotV(a, a));
export function unitV(a: V3): V3 {
  const n = lenV(a);
  return n > 1e-12 ? mulV(a, 1 / n) : [0, 0, 1];
}

export const spherePoint = (theta: number, phi: number): V3 => [
  Math.sin(theta) * Math.cos(phi),
  Math.sin(theta) * Math.sin(phi),
  Math.cos(theta),
];

/** 单位切向量 ∂_θ = (cosθcosφ, cosθsinφ, −sinθ) */
export const eTheta = (theta: number, phi: number): V3 => [
  Math.cos(theta) * Math.cos(phi),
  Math.cos(theta) * Math.sin(phi),
  -Math.sin(theta),
];

/** 单位切向量 ∂_φ 的单位化：∂_φ/|∂_φ| = (−sinφ, cosφ, 0) */
export const ePhi = (phi: number): V3 => [-Math.sin(phi), Math.cos(phi), 0];

/** 球面上非零的两个 Christoffel 符号 */
export const christoffel = (theta: number): { thetaPP: number; phiTP: number } => ({
  thetaPP: -Math.sin(theta) * Math.cos(theta),
  phiTP: Math.cos(theta) / Math.sin(theta),
});

export interface Sample {
  /** 走到第几个 φ */
  phi: number;
  /** 坐标分量 V = a·∂_θ + b·∂_φ */
  a: number;
  b: number;
}

/**
 * 沿纬线解平行移动方程（RK4）。
 *
 *   da/dφ = −Γ^θ_{φφ}·b = sinθcosθ·b
 *   db/dφ = −Γ^φ_{θφ}·a = −cotθ·a
 *
 * 解析解是 a=cos(cosθ·φ)、b=−sin(cosθ·φ)/sinθ，两者可以互相校对 ——
 * 页面上的读数就是数值解，和球冠面积公式对照。
 */
export function transportSamples(
  theta: number,
  phi0: number,
  phi1: number,
  count: number,
  coarse = 24,
): Sample[] {
  const { thetaPP, phiTP } = christoffel(theta);
  const rhs = (a: number, b: number): [number, number] => [-thetaPP * b, -phiTP * a];

  let a = 1;
  let b = 0;
  const out: Sample[] = [{ phi: phi0, a, b }];
  const step = (phi1 - phi0) / count;
  for (let i = 0; i < count; i += 1) {
    const h = step / coarse;
    for (let k = 0; k < coarse; k += 1) {
      // RK4
      const [k1a, k1b] = rhs(a, b);
      const [k2a, k2b] = rhs(a + (h / 2) * k1a, b + (h / 2) * k1b);
      const [k3a, k3b] = rhs(a + (h / 2) * k2a, b + (h / 2) * k2b);
      const [k4a, k4b] = rhs(a + h * k3a, b + h * k3b);
      a += (h / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
      b += (h / 6) * (k1b + 2 * k2b + 2 * k3b + k4b);
    }
    out.push({ phi: phi0 + (i + 1) * step, a, b });
  }
  return out;
}

/** 坐标分量 → 三维向量（切平面内） */
export const toVector = (theta: number, phi: number, a: number, b: number): V3 =>
  addV(mulV(eTheta(theta, phi), a), mulV(ePhi(phi), b * Math.sin(theta)));

/** 单位正交标架里的分量：(a, b·sinθ) */
export const frameComponents = (theta: number, s: Sample): [number, number] => [
  s.a,
  s.b * Math.sin(theta),
];

/** 球冠面积 = 2π(1−cosθ) */
export const capArea = (theta: number): number => 2 * Math.PI * (1 - Math.cos(theta));

/** 把角度压到 (−π, π]，方便显示 */
export function reduceAngle(x: number): number {
  let v = x % (2 * Math.PI);
  if (v > Math.PI) v -= 2 * Math.PI;
  if (v <= -Math.PI) v += 2 * Math.PI;
  return v;
}

/** 切平面内从 u 转到 v 的有符号角（n 是曲面法向，决定正方向） */
export function signedAngle(u: V3, v: V3, n: V3): number {
  return Math.atan2(dotV(n, crossV(u, v)), dotV(u, v));
}

/**
 * 「笨办法」：把向量在三维里保持不动，再投影回切平面。
 *
 * 每个切平面都不同，所以它每走一步都要被「压平」一次 —— 结果越走越歪。
 * 法向分量太大时（几乎垂直于切平面）返回 null。
 */
export function naiveProjection(v0: V3, n: V3): V3 | null {
  const along = dotV(v0, n);
  const projected = subV(v0, mulV(n, along));
  return lenV(projected) > 1e-6 ? unitV(projected) : null;
}

// ── 平面极坐标：Christoffel 不为零，但曲率为零 ─────────────
// g = diag(1, r²)：Γ^r_{φφ} = −r，Γ^φ_{rφ} = Γ^φ_{φr} = 1/r。
// 沿圆 r=r₀ 平移一圈，分量 (a,b) 会跟着 ê_r、ê_φ 转动，但几何上没转。

export const polarChristoffel = (r: number): { rPP: number; phiRP: number } => ({
  rPP: -r,
  phiRP: 1 / r,
});

/** 沿圆周（半径 r0、角度 φ）把常向量 (1,0) 拆成极坐标分量 */
export function polarComponents(phi: number, r0: number): { vr: number; vphi: number } {
  // V = ê_x = cosφ·ê_r − sinφ·ê_φ，而 ∂_φ = r·ê_φ
  return { vr: Math.cos(phi), vphi: -Math.sin(phi) / r0 };
}
