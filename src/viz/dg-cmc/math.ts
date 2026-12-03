/**
 * 常平均曲率与 Hopf 微分（纯数学，不碰 DOM）。
 *
 * 旋转曲面 r(x,θ) = (x, f(x)cosθ, f(x)sinθ) 的主曲率有闭式：
 *   子午线（母线）曲率  k₁ = -f″ / (1+f′²)^{3/2}   （取负号使凸面为正）
 *   纬线曲率            k₂ = 1 / (f·√(1+f′²))
 * 平均曲率 H = (k₁+k₂)/2，Gauss 曲率 K = k₁k₂。
 *
 * 三个标准例子：
 *   球面   f = √(R²−x²)   → k₁=k₂=1/R，H=1/R（处处脐点）
 *   圆柱   f = R          → k₁=0, k₂=1/R，H=1/(2R)（CMC，非脐点）
 *   鼓肚   f = R + a·sin²(x/ℓ) → H 随 x 变化（非 CMC）
 *
 * 脐点 k₁=k₂ 当且仅当 Hopf 微分 Q≡0；紧致嵌入 CMC 曲面 → Q 全纯 → Q≡0 → 球面。
 */
export type V3 = readonly [number, number, number];

/** 旋转曲面：母线 y=f(x) 绕 x 轴 */
export function revolve(f: (x: number) => number, x: number, theta: number): V3 {
  const r = f(x);
  return [x, r * Math.cos(theta), r * Math.sin(theta)];
}

function deriv1(f: (x: number) => number, x: number, h = 1e-4): number {
  return (f(x + h) - f(x - h)) / (2 * h);
}

function deriv2(f: (x: number) => number, x: number, h = 1e-4): number {
  return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
}

/** 两个主曲率 [k₁, k₂]（凸面为正） */
export function principalCurvatures(f: (x: number) => number, x: number): [number, number] {
  const fp = deriv1(f, x);
  const fpp = deriv2(f, x);
  const fx = f(x);
  const k1 = -fpp / Math.pow(1 + fp * fp, 1.5);
  const k2 = 1 / (fx * Math.sqrt(1 + fp * fp));
  return [k1, k2];
}

export function meanCurvature(f: (x: number) => number, x: number): number {
  const [k1, k2] = principalCurvatures(f, x);
  return (k1 + k2) / 2;
}

export function gaussCurvature(f: (x: number) => number, x: number): number {
  const [k1, k2] = principalCurvatures(f, x);
  return k1 * k2;
}

/** 是不是脐点（k₁≈k₂） */
export function isUmbilic(f: (x: number) => number, x: number, tol = 1e-6): boolean {
  const [k1, k2] = principalCurvatures(f, x);
  return Math.abs(k1 - k2) < tol;
}

// ── 三个标准母线 ─────────────────────────────────────────
export const SPHERE_R = 1.5;
export const CYL_R = 1.3;

/** 球面母线（绕 x 轴，x ∈ (−R, R)） */
export const sphereProfile = (x: number): number => Math.sqrt(SPHERE_R * SPHERE_R - x * x);

/** 圆柱母线 */
export const cylinderProfile = (_x: number): number => CYL_R;

/** 鼓肚：H 随 x 变化，展示非 CMC */
export const bulgeProfile = (x: number): number =>
  CYL_R + 0.55 * Math.sin(x / 1.15) ** 2;

/** 三个例子的参数范围（x 的上下界） */
export const PROFILES: readonly {
  id: string;
  label: string;
  f: (x: number) => number;
  xMin: number;
  xMax: number;
  cmc: boolean;
  umbilic: boolean;
}[] = [
  { id: 'bulge', label: '鼓肚', f: bulgeProfile, xMin: -2.4, xMax: 2.4, cmc: false, umbilic: false },
  { id: 'cylinder', label: '圆柱', f: cylinderProfile, xMin: -2.2, xMax: 2.2, cmc: true, umbilic: false },
  { id: 'sphere', label: '球面', f: sphereProfile, xMin: -1.35, xMax: 1.35, cmc: true, umbilic: true },
];
