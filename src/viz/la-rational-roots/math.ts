/**
 * 有理根候选与 Eisenstein 判别（纯数学，不碰 DOM）
 */

export type Poly = readonly number[];

const EPS = 1e-12;
const SUP = ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

export function degree(p: Poly): number {
  for (let k = p.length - 1; k >= 0; k -= 1) {
    if (Math.abs(p[k] ?? 0) > EPS) return k;
  }
  return -1;
}

export function evaluate(p: Poly, x: number): number {
  let sum = 0;
  for (let k = p.length - 1; k >= 0; k -= 1) sum = sum * x + (p[k] ?? 0);
  return sum;
}

function num(value: number): string {
  const abs = Math.abs(value);
  if (Math.abs(abs - Math.round(abs)) < 1e-9) return String(Math.round(abs));
  return String(Number(abs.toFixed(2)));
}

function body(value: number, k: number): string {
  const abs = Math.abs(value);
  if (k === 0) return num(abs);
  const head = Math.abs(abs - 1) < 1e-9 ? '' : num(abs);
  return `${head}${k === 1 ? 'x' : `x${SUP[k] ?? `^${k}`}`}`;
}

/** 降幂书写，跳过零系数项 */
export function polyText(p: Poly): string {
  const top = degree(p);
  if (top < 0) return '0';
  let out = '';
  for (let k = top; k >= 0; k -= 1) {
    const coeff = p[k] ?? 0;
    if (Math.abs(coeff) < EPS) continue;
    out += out === '' ? `${coeff < 0 ? '−' : ''}${body(coeff, k)}` : ` ${coeff < 0 ? '−' : '+'}${body(coeff, k)}`;
  }
  return out;
}

/** 整数 n 的正因子（n 取绝对值；n = 0 时按「任意整数」处理，返回空） */
export function divisors(n: number): number[] {
  const value = Math.abs(Math.round(n));
  if (value === 0) return [];
  const out: number[] = [];
  for (let d = 1; d <= value; d += 1) {
    if (value % d === 0) out.push(d);
  }
  return out;
}

/**
 * 有理根候选 p/q：分子整除常数项，分母整除首项系数。
 *
 * 去重后升序返回 —— 这就是「候选有限」的全部底气。
 */
export function rationalCandidates(lead: number, constant: number): number[] {
  const tops = divisors(constant);
  const bottoms = divisors(lead);
  if (tops.length === 0 || bottoms.length === 0) return [];
  const seen = new Set<string>();
  const out: number[] = [];
  for (const q of bottoms) {
    for (const p of tops) {
      for (const sign of [1, -1]) {
        const value = (sign * p) / q;
        const key = value.toFixed(6);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(value);
      }
    }
  }
  return out.sort((a, b) => a - b);
}

/** p 在整数 value 里的指数；value = 0 时是无穷（0 被任何 p^k 整除） */
export function valuation(value: number, p: number): number {
  let v = Math.abs(Math.round(value));
  if (v === 0) return Number.POSITIVE_INFINITY;
  let k = 0;
  while (v % p === 0) {
    v /= p;
    k += 1;
  }
  return k;
}

export interface EisensteinResult {
  p: number;
  /** 首项不被 p 整除 */
  leadingFree: boolean;
  /** 中间各项都被 p 整除 */
  middlesOk: boolean;
  /** 常数项被 p 整除、但不被 p² 整除 */
  constantOk: boolean;
  holds: boolean;
  /** 第一处不满足的说明 */
  reason: string;
}

/**
 * Eisenstein 判别：f = aₙxⁿ + … + a₀，若存在素数 p 使
 *   p ∤ aₙ，p | aᵢ（0 ≤ i < n），p² ∤ a₀，
 * 则 f 在有理数域上不可约。
 */
export function eisenstein(coeffs: Poly, p: number): EisensteinResult {
  const top = degree(coeffs);
  const lead = coeffs[top] ?? 0;
  const constant = coeffs[0] ?? 0;
  const leadingFree = valuation(lead, p) === 0;
  const constantV = valuation(constant, p);
  const constantOk = constantV === 1;

  let middlesOk = true;
  let firstBad = -1;
  for (let k = 1; k < top; k += 1) {
    if (valuation(coeffs[k] ?? 0, p) < 1) {
      middlesOk = false;
      firstBad = k;
      break;
    }
  }

  let reason = '三条都满足';
  if (!leadingFree) reason = `首项系数被 ${p} 整除`;
  else if (!middlesOk) reason = `x${SUP[firstBad] ?? firstBad} 的系数没被 ${p} 整除`;
  else if (!constantOk) {
    reason =
      constantV === 0 ? `常数项没被 ${p} 整除` : `常数项能被 ${p * p} 整除（要的是恰好 ${p} 的倍数）`;
  }

  return { p, leadingFree, middlesOk, constantOk, holds: leadingFree && middlesOk && constantOk, reason };
}

/** 把 1.5 写成 3/2；整数就写成整数 */
export function fracText(value: number): string {
  if (Math.abs(value - Math.round(value)) < 1e-9) return String(Math.round(value));
  for (const q of [2, 3, 4, 5, 6]) {
    const p = value * q;
    if (Math.abs(p - Math.round(p)) < 1e-9) return `${Math.round(p)}/${q}`;
  }
  return value.toFixed(2);
}