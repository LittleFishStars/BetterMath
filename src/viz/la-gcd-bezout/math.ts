/**
 * 多项式的最大公因式与裴蜀等式（纯数学，不碰 DOM）
 *
 * 多项式用「次数由低到高」的系数数组表示：p[k] 是 x^k 的系数。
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

/** 0 系数归零、去掉高位尾部，保证同一个式子只有一种表示 */
export function trim(p: Poly): number[] {
  const out = p.map((v) => (Math.abs(v) < EPS ? 0 : v));
  while (out.length > 0 && out[out.length - 1] === 0) out.pop();
  return out;
}

export function add(a: Poly, b: Poly): number[] {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n).fill(0);
  for (let k = 0; k < n; k += 1) out[k] = (a[k] ?? 0) + (b[k] ?? 0);
  return trim(out);
}

export function sub(a: Poly, b: Poly): number[] {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n).fill(0);
  for (let k = 0; k < n; k += 1) out[k] = (a[k] ?? 0) - (b[k] ?? 0);
  return trim(out);
}

export function scale(p: Poly, factor: number): number[] {
  return trim(p.map((v) => v * factor));
}

export function multiply(a: Poly, b: Poly): number[] {
  if (degree(a) < 0 || degree(b) < 0) return [];
  const out = new Array<number>(degree(a) + degree(b) + 1).fill(0);
  for (let i = 0; i <= degree(a); i += 1) {
    for (let j = 0; j <= degree(b); j += 1) out[i + j] += (a[i] ?? 0) * (b[j] ?? 0);
  }
  return trim(out);
}

/** 化成首一多项式（首项系数为 1） */
export function monic(p: Poly): number[] {
  const d = degree(p);
  if (d < 0) return [];
  return scale(p, 1 / (p[d] ?? 1));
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

/** 降幂书写的多项式，例如 x³ − 2x² + 3 */
export function polyText(p: Poly): string {
  const top = degree(p);
  if (top < 0) return '0';
  let out = '';
  for (let k = top; k >= 0; k -= 1) {
    const coeff = p[k] ?? 0;
    if (Math.abs(coeff) < EPS) continue;
    const sign = coeff < 0 ? '−' : '+';
    out += out === '' ? `${coeff < 0 ? '−' : ''}${body(coeff, k)}` : ` ${sign}${body(coeff, k)}`;
  }
  return out;
}

/** 除法算式里用的因子：一次以上套括号 */
export function factorText(p: Poly): string {
  const text = polyText(p);
  return degree(p) >= 1 ? `(${text})` : text;
}

export interface Division {
  q: number[];
  r: number[];
}

/** 带余除法 a = b·q + r，deg r < deg b */
export function longDivision(a: Poly, b: Poly): Division {
  const db = degree(b);
  if (db < 0) throw new Error('除式不能是零多项式');
  const lead = b[db] ?? 0;
  let rest = [...a];
  const q = new Array<number>(Math.max(0, degree(a) - db + 1)).fill(0);

  for (let guard = 0; guard < 64; guard += 1) {
    const dr = degree(rest);
    if (dr < db) break;
    const coeff = (rest[dr] ?? 0) / lead;
    const shift = dr - db;
    q[shift] = coeff;
    const product = new Array<number>(dr + 1).fill(0);
    for (let k = 0; k <= db; k += 1) product[k + shift] = (b[k] ?? 0) * coeff;
    rest = trim(rest.map((v, i) => v - (product[i] ?? 0)));
  }
  return { q: trim(q), r: rest };
}

export interface EuclidStep {
  /** 被除式 */
  a: number[];
  /** 除式 */
  b: number[];
  /** 商 */
  q: number[];
  /** 余式 */
  r: number[];
}

export interface EuclidResult {
  steps: EuclidStep[];
  /** 最后一个非零余式（未必首一） */
  gcd: number[];
  /** gcd = u·A + v·B */
  u: number[];
  v: number[];
}

/**
 * 辗转相除，同时把裴蜀系数一起滚出来。
 *
 * 维护「每个余式都是 A、B 的组合」这件事：
 *   r_{k+1} = r_{k−1} − q_k·r_k
 * 所以系数也按同一条递推走，最后一步剩下的就是 gcd 的组合。
 */
export function euclid(A: Poly, B: Poly): EuclidResult {
  let rPrev = trim(A);
  let rCur = trim(B);
  let uPrev: number[] = [1];
  let vPrev: number[] = [0];
  let uCur: number[] = [0];
  let vCur: number[] = [1];
  const steps: EuclidStep[] = [];

  for (let guard = 0; guard < 16; guard += 1) {
    const { q, r } = longDivision(rPrev, rCur);
    steps.push({ a: rPrev, b: rCur, q, r });
    if (degree(r) < 0) break;
    const uNext = sub(uPrev, multiply(q, uCur));
    const vNext = sub(vPrev, multiply(q, vCur));
    rPrev = rCur;
    rCur = r;
    uPrev = uCur;
    uCur = uNext;
    vPrev = vCur;
    vCur = vNext;
  }

  return { steps, gcd: rCur, u: uCur, v: vCur };
}
