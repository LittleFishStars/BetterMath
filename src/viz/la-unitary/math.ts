/**
 * 复数与 ℂ² 上的 Hermite 内积（纯数学，不碰 DOM）
 *
 * 约定：内积对**第一个**变量共轭线性，
 *   ⟨u, v⟩ = ū·v = conj(u) · v
 * 于是 ⟨v, u⟩ = conj(⟨u, v⟩)，而 ⟨v, v⟩ = |v|² 是正实数。
 */

export interface C {
  re: number;
  im: number;
}

/** z = (z₁, z₂) ∈ ℂ² */
export interface C2 {
  z1: C;
  z2: C;
}

export const c = (re: number, im = 0): C => ({ re, im });

export const add = (a: C, b: C): C => ({ re: a.re + b.re, im: a.im + b.im });

export const scale = (a: C, k: number): C => ({ re: a.re * k, im: a.im * k });

export const mul = (a: C, b: C): C => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});

export const conj = (a: C): C => ({ re: a.re, im: -a.im });

export const abs = (a: C): number => Math.hypot(a.re, a.im);

export const abs2 = (a: C): number => a.re * a.re + a.im * a.im;

export const arg = (a: C): number => Math.atan2(a.im, a.re);

/** ⟨u, v⟩ = ū·v */
export const hermite = (u: C, v: C): C => mul(conj(u), v);

/** ℂ² 上的内积：⟨z, w⟩ = z̄₁w₁ + z̄₂w₂ */
export function innerC2(z: C2, w: C2): C {
  return add(hermite(z.z1, w.z1), hermite(z.z2, w.z2));
}

/** ‖z‖² = ⟨z, z⟩，一定是非负实数 */
export const norm2 = (z: C2): number => abs2(z.z1) + abs2(z.z2);

/** 2×2 复矩阵，按行存放 */
export type Mat2C = readonly [readonly [C, C], readonly [C, C]];

/**
 * 酉矩阵
 *
 *   U(θ, φ) = [[ cosθ,      −e^{−iφ} sinθ ],
 *              [ e^{iφ}sinθ,      cosθ     ]]
 *
 * 两列在复内积下标准正交：⟨col₁, col₂⟩ = −cosθ·e^{iφ}sinθ + e^{−iφ}sinθ·cosθ = 0，
 * 各自长度为 1，所以 U*U = I。
 */
export function rotation(theta: number, phi: number): Mat2C {
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  return [
    [c(ct), c(-st * cp, st * sp)],
    [c(st * cp, st * sp), c(ct)],
  ];
}

export function applyMat(m: Mat2C, z: C2): C2 {
  return {
    z1: add(mul(m[0][0], z.z1), mul(m[0][1], z.z2)),
    z2: add(mul(m[1][0], z.z1), mul(m[1][1], z.z2)),
  };
}

/** U 的第 j 列（j = 0, 1）—— 用来展示「列是标准正交的」 */
export function column(m: Mat2C, j: 0 | 1): C2 {
  return { z1: m[0][j], z2: m[1][j] };
}
