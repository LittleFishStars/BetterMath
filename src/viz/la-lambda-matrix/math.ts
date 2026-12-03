/**
 * λ-矩阵与初等因子（纯数学，不碰 DOM）
 *
 * 把 λI − A 用初等行/列变换化成 Smith 标准形 diag(d₁, …, dₙ)，
 * 其中 d₁ | d₂ | … | dₙ。每个非常数 dᵢ 分解成素幂，就是初等因子；
 * 每个 (λ − r)^m 对应一个 m 阶 Jordan 块 J_m(r)。
 *
 * 这里用「所有 k 阶子式的最大公因式」求不变因子：
 *   Δ₀ = 1, Δ_k = gcd{所有 k 阶子式}, d_k = Δ_k / Δ_{k−1}。
 * 系数用 BigInt 分数，保证整除是精确的。
 */
export interface Frac {
  n: bigint;
  d: bigint;
}

export type Poly = Frac[];

function bigGcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function bigLcm(a: bigint, b: bigint): bigint {
  return (a / bigGcd(a, b)) * b;
}

export function frac(n: number | bigint, d: number | bigint = 1n): Frac {
  let num = BigInt(n);
  let den = BigInt(d);
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = bigGcd(num, den) || 1n;
  return { n: num / g, d: den / g };
}

export const fZero = (): Frac => frac(0);
export const fOne = (): Frac => frac(1);
export const fIsZero = (a: Frac): boolean => a.n === 0n;
export const fNeg = (a: Frac): Frac => ({ n: -a.n, d: a.d });
export const fAbs = (a: Frac): Frac => ({ n: a.n < 0n ? -a.n : a.n, d: a.d });

export const fAdd = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const fSub = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const fMul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);

export function fDiv(a: Frac, b: Frac): Frac {
  if (fIsZero(b)) throw new Error('除以零多项式');
  return frac(a.n * b.d, a.d * b.n);
}

export function fEquals(a: Frac, b: Frac): boolean {
  return a.n === b.n && a.d === b.d;
}

/** 由升幂系数构造多项式 */
export function poly(...coeffs: Array<number | bigint>): Poly {
  const out = coeffs.map((c) => frac(c));
  while (out.length > 0 && fIsZero(out[out.length - 1])) out.pop();
  return out;
}

export const pZero = (): Poly => [];
export const pOne = (): Poly => [fOne()];
export const pVar = (): Poly => [fZero(), fOne()];

export const pDeg = (p: Poly): number => p.length - 1;
export const pIsZero = (p: Poly): boolean => p.every(fIsZero);

function pTrim(p: Poly): Poly {
  const out = [...p];
  while (out.length > 0 && fIsZero(out[out.length - 1])) out.pop();
  return out;
}

export function pAdd(a: Poly, b: Poly): Poly {
  const out: Poly = [];
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i += 1) out.push(fAdd(a[i] ?? fZero(), b[i] ?? fZero()));
  return pTrim(out);
}

export function pSub(a: Poly, b: Poly): Poly {
  const out: Poly = [];
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i += 1) out.push(fSub(a[i] ?? fZero(), b[i] ?? fZero()));
  return pTrim(out);
}

export function pNeg(a: Poly): Poly {
  return pTrim(a.map(fNeg));
}

export function pScale(a: Poly, k: Frac): Poly {
  return pTrim(a.map((c) => fMul(c, k)));
}

export function pMul(a: Poly, b: Poly): Poly {
  if (a.length === 0 || b.length === 0) return [];
  const out: Poly = Array.from({ length: a.length + b.length - 1 }, () => fZero());
  for (let i = 0; i < a.length; i += 1) {
    for (let j = 0; j < b.length; j += 1) {
      out[i + j] = fAdd(out[i + j], fMul(a[i], b[j]));
    }
  }
  return pTrim(out);
}

/** 带余除法：a = q b + r，deg r < deg b */
export function pDivMod(a: Poly, b: Poly): [Poly, Poly] {
  if (b.length === 0) throw new Error('除以零多项式');
  const q: Poly = Array.from({ length: Math.max(0, a.length - b.length + 1) }, () => fZero());
  const r: Poly = [...a];
  const lead = b[b.length - 1];
  const bDeg = b.length - 1;
  let deg = r.length - 1;
  while (deg >= bDeg) {
    if (fIsZero(r[deg])) {
      deg -= 1;
      continue;
    }
    const k = fDiv(r[deg], lead);
    q[deg - bDeg] = k;
    for (let j = 0; j < b.length; j += 1) {
      r[deg - bDeg + j] = fSub(r[deg - bDeg + j], fMul(k, b[j]));
    }
    while (r.length > 0 && fIsZero(r[r.length - 1])) r.pop();
    deg = r.length - 1;
  }
  return [pTrim(q), pTrim(r)];
}

/** 首一化 */
export function pMonic(p: Poly): Poly {
  if (p.length === 0) return [];
  return pScale(p, fDiv(fOne(), p[p.length - 1]));
}

/** 首一最大公因式 */
export function pGcd(a: Poly, b: Poly): Poly {
  let x = pTrim(a);
  let y = pTrim(b);
  while (y.length > 0) {
    const [, r] = pDivMod(x, y);
    x = y;
    y = r;
  }
  return x.length === 0 ? [] : pMonic(x);
}

export function pEval(p: Poly, x: Frac): Frac {
  let acc = fZero();
  for (let i = p.length - 1; i >= 0; i -= 1) acc = fAdd(fMul(acc, x), p[i]);
  return acc;
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

export function sup(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUP[Number(c)] ?? c)
    .join('');
}

export function sub(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUB[Number(c)] ?? c)
    .join('');
}

export function fracToString(a: Frac): string {
  const sign = a.n < 0n ? '−' : '';
  const abs = a.n < 0n ? -a.n : a.n;
  return a.d === 1n ? `${sign}${abs}` : `${sign}${abs}/${a.d}`;
}

/** 多项式展开式：λ² − 2λ + 1 */
export function pToString(p: Poly): string {
  if (p.length === 0) return '0';
  const parts: string[] = [];
  for (let i = p.length - 1; i >= 0; i -= 1) {
    const c = p[i];
    if (fIsZero(c)) continue;
    const abs = fAbs(c);
    const coef = abs.d === 1n ? String(abs.n) : `${abs.n}/${abs.d}`;
    const omit = abs.n === 1n && abs.d === 1n && i > 0;
    const body = i === 0 ? coef : i === 1 ? `${omit ? '' : coef}λ` : `${omit ? '' : coef}λ${sup(i)}`;
    if (parts.length === 0) parts.push(c.n < 0n ? `−${body}` : body);
    else parts.push(c.n < 0n ? ` − ${body}` : ` + ${body}`);
  }
  return parts.join('');
}

/** λ − r 的可读形式（r = 0 时就是 λ） */
export function lambdaMinus(r: Frac): string {
  if (fIsZero(r)) return 'λ';
  if (r.n < 0n) return `λ + ${fracToString(fNeg(r))}`;
  return `λ − ${fracToString(r)}`;
}

export interface Factor {
  root: Frac | null;
  poly: Poly;
  mult: number;
}

function divisors(n: bigint): bigint[] {
  const out: bigint[] = [];
  for (let i = 1n; i * i <= n; i += 1n) {
    if (n % i === 0n) {
      out.push(i);
      if (i * i !== n) out.push(n / i);
    }
  }
  return out;
}

/** 有理根（重数更高时由调用者反复除） */
function rationalRoots(p: Poly): Frac[] {
  if (p.length <= 1) return [];
  const den = p.reduce((acc, c) => bigLcm(acc, c.d), 1n);
  const ints = p.map((c) => c.n * (den / c.d));
  const constant = ints[0];
  const lead = ints[ints.length - 1];
  if (constant === 0n) return [frac(0)];
  const roots: Frac[] = [];
  const seen = new Set<string>();
  for (const pp of divisors(constant < 0n ? -constant : constant)) {
    for (const qq of divisors(lead < 0n ? -lead : lead)) {
      for (const sign of [1n, -1n]) {
        const r = frac(sign * pp, qq);
        const key = `${r.n}/${r.d}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (fIsZero(pEval(p, r))) roots.push(r);
      }
    }
  }
  return roots;
}

/**
 * 分解成一次因式与一个「无有理根」的剩余部分。
 * 剩余部分次数 ≤ 3 时它在 Q 上不可约；本页的例子都只有一次因式。
 */
export function factorize(p: Poly): Factor[] {
  let rest = pMonic(p);
  const out: Factor[] = [];
  if (pDeg(rest) < 1) return out;

  // 先抽出 λ^m
  let zeroMult = 0;
  while (pDeg(rest) >= 1 && fIsZero(pEval(rest, fZero()))) {
    rest = pDivMod(rest, pVar())[0];
    zeroMult += 1;
  }
  if (zeroMult > 0) out.push({ root: fZero(), poly: pVar(), mult: zeroMult });

  for (const root of rationalRoots(rest)) {
    const linear: Poly = [fNeg(root), fOne()];
    let mult = 0;
    for (;;) {
      const [q, r] = pDivMod(rest, linear);
      if (!pIsZero(r)) break;
      rest = q;
      mult += 1;
      if (pDeg(rest) < 1) break;
    }
    if (mult > 0) out.push({ root, poly: linear, mult });
  }

  if (pDeg(rest) >= 1) out.push({ root: null, poly: rest, mult: 1 });
  return out;
}

/** 因式分解形式：优先给 (λ−1)²、λ(λ−2) 这类紧凑写法 */
export function pLabel(p: Poly): string {
  if (p.length === 0) return '0';
  if (pDeg(p) === 0) return pToString(p);
  const factors = factorize(p);
  if (factors.length > 0 && factors.every((f) => f.root !== null)) {
    const lead = p[p.length - 1];
    const prefix =
      lead.n === 1n && lead.d === 1n ? '' : lead.n === -1n && lead.d === 1n ? '−' : pToString([lead]);
    return (
      prefix +
      factors
        .map((f) => `(${lambdaMinus(f.root as Frac)})${f.mult > 1 ? sup(f.mult) : ''}`)
        .join('')
    );
  }
  return pToString(p);
}

// ── 矩阵与 Smith 标准形 ────────────────────────────────────
export type PolyMat = Poly[][];

export function determinant(m: PolyMat): Poly {
  const n = m.length;
  if (n === 0) return pOne();
  if (n === 1) return [...m[0][0]];
  let det: Poly = pZero();
  for (let j = 0; j < n; j += 1) {
    if (m[0][j].length === 0) continue;
    const minor = m.slice(1).map((row) => row.filter((_, c) => c !== j));
    const term = pMul(m[0][j], determinant(minor));
    det = j % 2 === 0 ? pAdd(det, term) : pSub(det, term);
  }
  return det;
}

function combinations(n: number, k: number): number[][] {
  const out: number[][] = [];
  const pick = (start: number, current: number[]): void => {
    if (current.length === k) {
      out.push([...current]);
      return;
    }
    for (let i = start; i < n; i += 1) {
      current.push(i);
      pick(i + 1, current);
      current.pop();
    }
  };
  pick(0, []);
  return out;
}

/** 不变因子 d₁ | d₂ | … | dₙ */
export function invariantFactors(m: PolyMat): Poly[] {
  const n = m.length;
  const deltas: Poly[] = [pOne()];
  for (let k = 1; k <= n; k += 1) {
    let g: Poly = pZero();
    for (const rows of combinations(n, k)) {
      for (const cols of combinations(n, k)) {
        const minor = rows.map((r) => cols.map((c) => m[r][c]));
        g = pGcd(g, determinant(minor));
      }
    }
    deltas.push(pMonic(g));
  }
  const out: Poly[] = [];
  for (let k = 1; k <= n; k += 1) {
    out.push(pDivMod(deltas[k], deltas[k - 1])[0]);
  }
  return out;
}

export interface SmithResult {
  lambdaIA: PolyMat;
  smith: PolyMat;
  invariants: Poly[];
}

/** 输入数字矩阵 A，返回 λI − A 与它的 Smith 标准形 */
export function smithForm(a: number[][]): SmithResult {
  const n = a.length;
  const lambdaIA: PolyMat = a.map((row, i) =>
    row.map((value, j) => (i === j ? pSub(pVar(), [frac(value)]) : pNeg([frac(value)]))),
  );
  const invariants = invariantFactors(lambdaIA);
  const smith: PolyMat = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? [...invariants[i]] : [])),
  );
  return { lambdaIA, smith, invariants };
}

/** 初等因子：每个不变因子的素幂分解 */
export function elementaryDivisors(invariants: Poly[]): string[] {
  const out: string[] = [];
  for (const d of invariants) {
    if (pDeg(d) < 1) continue;
    for (const factor of factorize(d)) {
      if (factor.root === null) out.push(pToString(factor.poly));
      else {
        const power = factor.mult > 1 ? sup(factor.mult) : '';
        out.push(`(${lambdaMinus(factor.root)})${power}`);
      }
    }
  }
  return out;
}

export interface JordanBlock {
  lambda: string;
  size: number;
  label: string;
}

/** 从初等因子读回 Jordan 块 */
export function jordanBlocks(invariants: Poly[]): JordanBlock[] {
  const out: JordanBlock[] = [];
  for (const d of invariants) {
    if (pDeg(d) < 1) continue;
    for (const factor of factorize(d)) {
      if (factor.root === null) continue;
      const lambda = fracToString(factor.root);
      out.push({ lambda, size: factor.mult, label: `J${sub(factor.mult)}(${lambda})` });
    }
  }
  return out;
}

/** 把 A = [[1,1],[0,1]] 的化 Smith 过程逐帧写出来 */
const lam1: Poly = poly(-1, 1);
const lam1sq: Poly = poly(1, -2, 1);
const neg1: Poly = poly(-1);
const zero: Poly = poly();

export const REDUCTION: PolyMat[] = [
  [
    [lam1, neg1],
    [zero, lam1],
  ],
  [
    [zero, neg1],
    [lam1sq, lam1],
  ],
  [
    [neg1, zero],
    [zero, lam1sq],
  ],
  [
    [poly(1), zero],
    [zero, lam1sq],
  ],
];

export const REDUCTION_LABELS: readonly string[] = [
  'λI − A',
  'C₁ ← C₁ + (λ−1)C₂',
  '交换两列，再用 R₂ 消去 (2,1)',
  'R₁ ← −R₁：得到 diag(1, (λ−1)²)',
];

export interface Example {
  name: string;
  matrix: number[][];
}

export const EXAMPLES: readonly Example[] = [
  { name: 'J₂(1)', matrix: [[1, 1], [0, 1]] },
  { name: 'diag(1, 2)', matrix: [[1, 0], [0, 2]] },
  {
    name: 'J₂(1) ⊕ (1)',
    matrix: [
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  },
];
