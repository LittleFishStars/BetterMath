/**
 * 共轭空间与对偶的纯数学（不碰 DOM）
 *
 * 一句话：连续线性泛函全体构成对偶空间 $X^*$。$C[a,b]$ 的对偶是测度
 * （Riesz 表示），$L^p$ 的对偶是 $L^q$（$1/p+1/q=1$）。
 *
 * 本页把「对偶元素」统一写成配对 $\Phi_y(x)=\langle y,x\rangle$，落到两个
 * 可以手算核对的有限维截面上：
 *
 *   1. ℓ^p 的有限维截面 —— 配对、Hölder 不等式、等号构造（$y_i=\operatorname{sgn}(x_i)|x_i|^{p-1}$），
 *      以及几组能手算的具体向量。
 *   2. C[0,1] 的二维截面 span{1,x} —— 配对是一个积分，Riesz 表示说它就是
 *      对某个测度积分。两个具体泛函给出两种测度：绝对连续（$6t\,dt$）与
 *      奇异（Dirac 测度），它们以 1、x 为检验函数时数值完全分不出来，
 *      只有换一个更细的检验函数才分得开。
 */

/** 共轭指数 $q=p/(p-1)$；$p=1$ 时返回 $+\infty$（对偶是 ℓ^∞） */
export function conjugate(p: number): number {
  if (p <= 1) return Infinity;
  return p / (p - 1);
}

/** 把有限的 p 夹到 $[1, 6]$：$q$ 在这个区间的读数才好看 */
export function clampP(p: number): number {
  return Math.min(6, Math.max(1, p));
}

/** ℓ^p 范数（有限维直接点；p=∞ 退化成最大值） */
export function lpNorm(x: readonly number[], p: number): number {
  if (x.length === 0) return 0;
  if (!Number.isFinite(p)) return Math.max(...x.map((v) => Math.abs(v)));
  if (p === 1) return x.reduce((sum, v) => sum + Math.abs(v), 0);
  const sum = x.reduce((acc, v) => acc + Math.abs(v) ** p, 0);
  return sum ** (1 / p);
}

/** 配对 $\langle y,x\rangle=\sum_i y_i x_i$：泛函 $y$ 作用在向量 $x$ 上 */
export function dualPairing(y: readonly number[], x: readonly number[]): number {
  return x.reduce((sum, v, i) => sum + v * (y[i] ?? 0), 0);
}

/**
 * Hölder 比：$|\langle y,x\rangle|\,/\,(\|x\|_p\|y\|_q)\in[0,1]$。
 * 等于 1 就是等号成立；分母为 0（有一边是零）时返回 0。
 */
export function holderRatio(x: readonly number[], y: readonly number[], p: number): number {
  const bound = lpNorm(x, p) * lpNorm(y, conjugate(p));
  if (!(bound > 1e-12)) return 0;
  return Math.min(1, Math.abs(dualPairing(y, x)) / bound);
}
/**
 * Hölder 等号的构造：$y_i=\operatorname{sgn}(x_i)\lvert x_i\rvert^{p-1}\cdot t$。
 *
 * 对任意 $t>0$ 都有 $|\langle y,x\rangle|=\|x\|_p\,\|y\|_q$ ——
 * 比值与 $t$ 无关（$t=1$ 时方向、$t$ 很小时大小），所以这一族泛函
 * 全部落在 ℓ^q 单位球的一个点（$t=1$）沿射线的方向上。
 */
export function holderExtremal(x: readonly number[], p: number, scale = 1): number[] {
  return x.map((v) => (v === 0 ? 0 : Math.sign(v) * Math.abs(v) ** (p - 1) * scale));
}

/* ───────────── ℓ^p 几族具体向量（数都能手算核对） ───────────── */

export type FamilyId = 'basic' | 'repeat' | 'small';

export interface VectorFamily {
  id: FamilyId;
  /** 滑杆上的名字 */
  label: string;
  /** 三维向量；分量写成具体数字，便于手算 */
  x: readonly [number, number, number];
}

export const FAMILIES: readonly VectorFamily[] = [
  { id: 'basic', label: '(1, 1, 1)', x: [1, 1, 1] },
  { id: 'repeat', label: '(1, 2, 4)', x: [1, 2, 4] },
  { id: 'small', label: '(1, ½, ¼)', x: [1, 0.5, 0.25] },
];

export function familyById(id: FamilyId): VectorFamily {
  return FAMILIES.find((f) => f.id === id) ?? FAMILIES[0];
}

/* ───────── C[0,1] 的二维截面 span{1, x} ───────── */

/** 一个二维泛函：对 $f=c_0+c_1x$ 做配对，返回 $a c_0+b c_1$ */
export interface BoundedFunctional {
  id: 'smooth' | 'dirac';
  label: string;
  a: number;
  b: number;
  /** Riesz 表示里的那个测度，写成给人看的 TeX */
  measure: string;
  /** 测度的全变差，也就是这个泛函在 sup 范数下的范数 */
  totalVariation: number;
}

/**
 * 两个测度，在 $1$ 与 $x$ 上读数完全相同，却不是一个测度：
 *
 *   A：$6t\,dt$ —— 绝对连续。$\int_0^1 6t\cdot1\,dt=3$，$\int_0^1 6t\cdot t\,dt=2$，
 *      所以它作用在 $f=c_0+c_1x$ 上是 $3c_0+2c_1$；全变差 $\int_0^1|6|\,dt=6$。
 *   B：$\delta_0+2\,\delta_1$ —— 奇异，全部质量压在两个点。它作用在同一个 $f$ 上
 *      同样是 $3c_0+2c_1$；全变差 $1+2=3$。
 *
 * 两者在 span{1,x} 上逐点相同（这是 Riesz 表示里「同一个泛函可以有不同代表」
 * 的有限版本），一换成不在这个二维截面里的 $x^2$ 就分开：
 *   A 给 $\int_0^1 6t\cdot t^2\,dt=1.5$，B 只给 $2\cdot1=2$（两个点质量里只有 $t=1$ 有贡献）。
 */
export const FUNCTIONALS: readonly BoundedFunctional[] = [
  {
    id: 'smooth',
    label: 'A：6t dt（绝对连续）',
    a: 3,
    b: 2,
    measure: '6t\\,dt',
    totalVariation: 6,
  },
  {
    id: 'dirac',
    label: 'B：δ₀ + 2δ₁（奇异）',
    a: 3,
    b: 2,
    measure: '\\delta_0+2\\,\\delta_1',
    totalVariation: 3,
  },
];

export function functionalById(id: 'smooth' | 'dirac'): BoundedFunctional {
  return FUNCTIONALS.find((f) => f.id === id) ?? FUNCTIONALS[0];
}

/** 泛函作用在 $f=c_0+c_1x$ 上 */
export function applyFunctional(f: BoundedFunctional, c0: number, c1: number): number {
  return f.a * c0 + f.b * c1;
}

/** 作用在 $x^2$ 上：两个测度第一次分道扬镳的地方（1.5 对 2） */
export function applyToSquare(f: BoundedFunctional): number {
  // A：∫₀¹ 6t·t² dt = 6/4 = 1.5；B：δ₀(x²) + 2δ₁(x²) = 0 + 2·1 = 2
  return f.id === 'smooth' ? 6 / 4 : 2 * 1;
}

/** sup 范数：在 $[0,1]$ 上取最大值（$c_0+c_1x$ 是直线，端点取最大） */
export function supNormOnLine(c0: number, c1: number): number {
  return Math.max(Math.abs(c0), Math.abs(c0 + c1));
}

/** $f=c_0+c_1x$ 在 [0,1] 的相对读数 $f(t)$ */
export function lineValue(c0: number, c1: number, t: number): number {
  return c0 + c1 * t;
}

/** 测度的点质量清单：奇异那一个在 0 与 1 处，各 $1$ 与 $2$ */
export const ATOM_MASSES: readonly { at: number; mass: number }[] = [
  { at: 0, mass: 1 },
  { at: 1, mass: 2 },
];

/** 测度密度：绝对连续的 $6t$；奇异测度处处为 0（质量在 $\mathrm{ATOM\_MASSES}$ 里） */
export function densityOf(f: BoundedFunctional, t: number): number {
  return f.id === 'smooth' ? 6 * t : 0;
}

/* ───────── 对偶对照表 ───────── */

export interface DualRow {
  /** 空间 $X$ 的 TeX */
  space: string;
  /** 对偶 $X^*$ 的 TeX */
  dual: string;
  /** 完整配对式的 TeX（右栏卡片里排版显示） */
  pairingTex: string;
  /** 一句话说明 */
  note: string;
}

export const DUAL_TABLE: readonly DualRow[] = [
  {
    space: 'c_0',
    dual: '\\ell^1',
    pairingTex: '\\langle y,x\\rangle=\\sum_k y_kx_k',
    note: '消失的坐标 ⇒ 泛函被一个绝对可和的序列代表',
  },
  {
    space: '\\ell^1',
    dual: '\\ell^\\infty',
    pairingTex: '\\langle y,x\\rangle=\\sum_k y_kx_k',
    note: '对偶里有多余的元素：ℓ¹ 的对偶比 ℓ¹ 大得多',
  },
  {
    space: '\\ell^p\\ (1<p<\\infty)',
    dual: '\\ell^q',
    pairingTex: '\\langle y,x\\rangle=\\sum_k y_kx_k',
    note: '自反；Hölder 等号说明对偶范数恰好是 q 范数',
  },
  {
    space: '\\ell^2',
    dual: '\\ell^2',
    pairingTex: '\\langle y,x\\rangle=\\sum_k y_kx_k',
    note: '希尔伯特空间：对偶回到自己（Riesz 表示）',
  },
  {
    space: 'L^p[a,b]\\ (1\\le p<\\infty)',
    dual: 'L^q[a,b]',
    pairingTex: '\\langle g,f\\rangle=\\int_a^b g(t)f(t)\\,dt',
    note: 'p=1 时对偶是 L^∞：在这里 ℓ¹ 的图像是错的',
  },
  {
    space: 'L^\\infty',
    dual: '\\ne L^1',
    pairingTex: '\\langle g,f\\rangle=\\int_a^b g\\,d\\mu',
    note: '只包含「绝对连续」的那一块，是 L¹ 的真子空间',
  },
  {
    space: 'C[a,b]',
    dual: 'M[a,b]\\ (有界变差函数)',
    pairingTex: '\\langle g,f\\rangle=\\int_a^b f(t)\\,dg(t)',
    note: 'Riesz 表示：连续泛函都被一个测度代表',
  },
  {
    space: 'H\\ (希尔伯特)',
    dual: 'H',
    pairingTex: '\\langle y,x\\rangle',
    note: '自反：对偶与自己是等距同构的',
  },
];

