/**
 * 散度与 Laplace–Beltrami · 纯数学
 *
 * 一句话：散度不是「通量」，是通量**密度**。而密度里有一半来自 $\sqrt g$：
 *   散度 = (1/√g)·∂ᵢ(√g Xⁱ) = ∂ᵢXⁱ + Xⁱ·∂ᵢln√g
 * 第一项是分量的变化，第二项是「坐标格在散开」——漏掉它只算对了一半。
 *
 * 第二节把 $\Delta=\mathrm{div}\,\mathrm{grad}$ 落到球面上：
 *   Δf = (1/sinθ)∂_θ(sinθ·∂_θf) + (1/sin²θ)∂²_φ f，
 *   取 f=cosθ 得 Δf=−2cosθ=−2f —— 这就是球面特征函数（ℓ=1）的样子。
 *
 * 只放公式，不碰 DOM。
 */

export type V3 = readonly [number, number, number];

// ── 平面上的径向场 X = r·e_r ─────────────────────────────
// 极坐标 g = diag(1, r²)，√g = r。于是
//   (1/√g)∂ᵣ(√g Xʳ) = (1/r)∂ᵣ(r·r) = 2，
// 而只写 ∂ᵣXʳ 只得 1 —— 差的那一项正是 Xʳ·∂ᵣln√g = 1。

/** 半径 R 的圆上的通量：周长 2πR 乘上法向分量 R */
export const flux = (R: number): number => 2 * Math.PI * R * R;

/** 圆盘面积 */
export const diskArea = (R: number): number => Math.PI * R * R;

/** 通量密度：flux / area，恒等于 2 */
export const fluxDensity = (R: number): number => flux(R) / diskArea(R);

/** 只写分量导数的那一半：∂ᵣXʳ = 1 */
export const coordinatePart = (): number => 1;

/** 来自 √g 的那一半：Xʳ·∂ᵣln√g = 1 */
export const basisPart = (): number => 1;

/** 完整散度 (1/r)∂ᵣ(r·Xʳ) = 2 */
export const fullDivergence = (): number => 2;

// ── 球面 ─────────────────────────────────────────────────
// g = diag(1, sin²θ)，√g = sinθ。
// ∇f = g^{θθ}∂_θf·∂_θ，所以 f=cosθ 时 ∇f = −sinθ·∂_θ，|∇f| = sinθ。

export const spherePoint = (theta: number, phi: number): V3 => [
  Math.sin(theta) * Math.cos(phi),
  Math.sin(theta) * Math.sin(phi),
  Math.cos(theta),
];

/** 单位切向量 ∂_θ（指向南） */
export const eTheta = (theta: number, phi: number): V3 => [
  Math.cos(theta) * Math.cos(phi),
  Math.cos(theta) * Math.sin(phi),
  -Math.sin(theta),
];

/** f = cosθ（高度） */
export const fHeight = (theta: number): number => Math.cos(theta);

/** ∇f = −sinθ·∂_θ，即朝北、长度 sinθ */
export const gradHeight = (theta: number, phi: number): V3 => {
  const e = eTheta(theta, phi);
  return [-e[0] * Math.sin(theta), -e[1] * Math.sin(theta), -e[2] * Math.sin(theta)];
};

/** 球面上 ∇f 的散度：−2cosθ */
export const divGrad = (theta: number): number => -2 * Math.cos(theta);

/**
 * 直接用 Laplace–Beltrami 公式算 Δf（θ 方向的一维有限差分）。
 *
 *   Δf = (1/sinθ)·d/dθ( sinθ·f'(θ) )
 *
 * 与 −2cosθ 对照：两个数必须一致，否则就是公式写错了。
 */
export function laplacianRadial(theta: number, f: (t: number) => number, h = 1e-5): number {
  const inner = (t: number): number =>
    Math.sin(t) * ((f(t + h) - f(t - h)) / (2 * h));
  return (inner(theta + h) - inner(theta - h)) / (2 * h) / Math.sin(theta);
}

/** 球面上 f = cosθ 的 Laplace–Beltrami（公式值） */
export const laplacianHeight = (theta: number): number => laplacianRadial(theta, fHeight);
