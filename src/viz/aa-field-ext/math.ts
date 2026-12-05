/**
 * 域扩张与单扩域（纯数学，不碰 DOM）
 *
 * 一句话：F(α) 里的每个元素都是 α 的多项式，最小多项式 u(x) 的次数
 * 就是这些多项式最多需要几个系数 —— 也就是 [F(α):F]。
 *
 * 两个标准例子：
 *   α = √2：u(x) = x² − 2，次数 2，元素写成 a + b√2；
 *   α = ∛2：u(x) = x³ − 2，次数 3，元素写成 a + b∛2 + c∛8。
 *
 * 不可约性用有理根定理判定（次数 ≤ 3 时，无有理根 ⇔ 不可约）。
 */

/** 系数按升幂排列：coeffs[0] + coeffs[1]·x + coeffs[2]·x² + … */
export type Poly = readonly number[];

/** 有理数的最简分数 */
interface Fraction {
  readonly p: number;
  readonly q: number;
}

const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x || 1;
};

const reduce = (p: number, q: number): Fraction => {
  const g = gcd(p, q);
  return { p: p / g, q: q / g };
};

const divisors = (n: number): number[] => {
  const value = Math.abs(Math.round(n)) || 1;
  const out: number[] = [];
  for (let d = 1; d <= value; d += 1) if (value % d === 0) out.push(d);
  return out;
};

/** 有理根定理给出的全部候选根 ±p/q */
export function rationalRootCandidates(coeffs: Poly): Fraction[] {
  const leading = coeffs[coeffs.length - 1] || 1;
  const constant = coeffs[0];
  const out: Fraction[] = [];
  if (constant === 0) return [{ p: 0, q: 1 }];
  for (const p of divisors(constant)) {
    for (const q of divisors(leading)) {
      for (const sign of [1, -1]) {
        const root = reduce(sign * p, q);
        if (!out.some((f) => f.p === root.p && f.q === root.q)) out.push(root);
      }
    }
  }
  return out;
}

/** 多项式在 x 处的值（Horner） */
export function evalPoly(coeffs: Poly, x: number): number {
  let acc = 0;
  for (let i = coeffs.length - 1; i >= 0; i -= 1) acc = acc * x + coeffs[i];
  return acc;
}

/** 在有理点上求值：返回精确分数 */
function evalAtFraction(coeffs: Poly, f: Fraction): Fraction {
  let acc = { p: 0, q: 1 };
  for (let i = coeffs.length - 1; i >= 0; i -= 1) {
    acc = { p: acc.p * f.p + coeffs[i] * f.q * acc.q, q: acc.q * f.q };
    const g = gcd(acc.p, acc.q);
    acc = { p: acc.p / g, q: acc.q / g };
  }
  return acc;
}

/** 是否有有理根 */
export function hasRationalRoot(coeffs: Poly): boolean {
  return rationalRootCandidates(coeffs).some((f) => evalAtFraction(coeffs, f).p === 0);
}

/**
 * 在 Q 上不可约（只对次数 ≤ 3 用有理根判定；更高次这里不保证）。
 * 次数 1 恒不可约（按定义视为素多项式）。
 */
export function irreducibleOverQ(coeffs: Poly): boolean {
  const degree = coeffs.length - 1;
  if (degree <= 1) return true;
  if (degree > 3) return false;
  return !hasRationalRoot(coeffs);
}

/** xⁿ − c 的系数（升幂） */
export function xPowMinus(n: number, c: number): Poly {
  const out = new Array<number>(n + 1).fill(0);
  out[0] = -c;
  out[n] = 1;
  return out;
}

/** 正实数 c 的 n 次方根 */
export const nthRoot = (c: number, n: number): number => c ** (1 / n);

/** 元素 a₀ + a₁α + a₂α² + … 的数值 */
export function elementValue(coeffs: readonly number[], alpha: number): number {
  let acc = 0;
  let power = 1;
  for (const c of coeffs) {
    acc += c * power;
    power *= alpha;
  }
  return acc;
}

/**
 * 次数为 degree 的格点：每个系数取 0..max。
 * 这就是 F(α) 里「系数有界」的那一部分元素。
 */
export function gridPoints(degree: number, max: number): number[][] {
  const out: number[][] = [];
  const walk = (prefix: number[]): void => {
    if (prefix.length === degree) {
      out.push([...prefix]);
      return;
    }
    for (let i = 0; i <= max; i += 1) walk([...prefix, i]);
  };
  walk([]);
  return out;
}

/** 描述一个单扩域：α 的数值、最小多项式、次数 */
export interface SimpleExtension {
  /** 记法，如 ∛2 */
  readonly label: string;
  /** α 的数值 */
  readonly alpha: number;
  /** 最小多项式（升幂系数） */
  readonly minPoly: Poly;
  /** 次数 = [F(α):F] */
  readonly degree: number;
}

/** 构造 Q(n√c) 这个单扩域 */
export function radicalExtension(c: number, n: number, label: string): SimpleExtension {
  const minPoly = xPowMinus(n, c);
  return { label, alpha: nthRoot(c, n), minPoly, degree: minPoly.length - 1 };
}
