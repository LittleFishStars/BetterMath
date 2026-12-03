/**
 * 一元多项式的带余除法（纯数学，不碰 DOM）
 *
 * 多项式一律用「次数由低到高」的系数数组表示：p[k] 是 x^k 的系数。
 * 例：[−5, 1, 0, −3, 2] 表示 2x⁴ − 3x³ + x − 5。
 */

export type Poly = readonly number[];

const EPS = 1e-12;
const SUP = ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

/** 次数；零多项式记作 −1 */
export function degree(p: Poly): number {
  for (let k = p.length - 1; k >= 0; k -= 1) {
    if (Math.abs(p[k] ?? 0) > EPS) return k;
  }
  return -1;
}

/** 取到最高次的系数（去掉末尾的 0） */
export function trim(p: Poly): number[] {
  const out = p.map((v) => (Math.abs(v) < EPS ? 0 : v));
  while (out.length > 0 && out[out.length - 1] === 0) out.pop();
  return out;
}

export const negate = (p: Poly): number[] => p.map((v) => -v);

/** 系数与次数拼成一项：「−3x³」 */
export function termText(coeff: number, k: number): string {
  const abs = Math.abs(coeff);
  const body =
    k === 0
      ? num(abs)
      : `${Math.abs(abs - 1) < 1e-9 ? '' : num(abs)}${k === 1 ? 'x' : `x${SUP[k] ?? `^${k}`}`}`;
  return `${coeff < 0 ? '−' : '+'}${body}`;
}

/** 降幂书写的多项式文本；`leadingSign` 为真时首项也带符号 */
export function polyText(p: Poly, leadingSign = false): string {
  const top = degree(p);
  if (top < 0) return '0';
  let out = '';
  for (let k = top; k >= 0; k -= 1) {
    const coeff = p[k] ?? 0;
    if (Math.abs(coeff) < EPS) continue;
    const sign = coeff < 0 ? '−' : '+';
    const abs = Math.abs(coeff);
    const body =
      k === 0
        ? num(abs)
        : `${Math.abs(abs - 1) < 1e-9 ? '' : num(abs)}${k === 1 ? 'x' : `x${SUP[k] ?? `^${k}`}`}`;
    out += out === '' ? `${sign === '−' ? '−' : leadingSign ? '+' : ''}${body}` : ` ${sign}${body}`;
  }
  return out;
}

function num(value: number): string {
  const abs = Math.abs(value);
  if (Math.abs(abs - Math.round(abs)) < 1e-9) return String(Math.round(abs));
  return String(Number(abs.toFixed(2)));
}

export function evaluate(p: Poly, x: number): number {
  let sum = 0;
  for (let k = p.length - 1; k >= 0; k -= 1) sum = sum * x + (p[k] ?? 0);
  return sum;
}

/** 长除法的一步 */
export interface DivStep {
  /** 这一步商的项：系数与次数 */
  coeff: number;
  deg: number;
  /** 商的这一项乘上除式得到的式子 */
  product: number[];
  /** 相减之后剩下的式子 */
  rest: number[];
}

export interface Division {
  q: number[];
  r: number[];
  steps: DivStep[];
}

/**
 * 带余除法：a = b·q + r，deg r < deg b。
 *
 * 每一步都把当前式子的最高次消掉 —— 所以余式的次数至少降 1，
 * 这正是算法必然停下来的原因。
 */
export function longDivision(a: Poly, b: Poly): Division {
  const db = degree(b);
  if (db < 0) throw new Error('除式不能是零多项式');
  const lead = b[db] ?? 0;

  let rest: number[] = [...a];
  const q = new Array<number>(Math.max(0, degree(a) - db + 1)).fill(0);
  const steps: DivStep[] = [];

  for (let guard = 0; guard < 64; guard += 1) {
    const dr = degree(rest);
    if (dr < db) break;
    const coeff = (rest[dr] ?? 0) / lead;
    const shift = dr - db;
    q[shift] = coeff;

    const product = new Array<number>(dr + 1).fill(0);
    for (let k = 0; k <= db; k += 1) product[k + shift] = (b[k] ?? 0) * coeff;

    const next = rest.map((v, i) => v - (product[i] ?? 0));
    while (next.length > 1 && Math.abs(next[next.length - 1] ?? 0) < EPS) next.pop();
    steps.push({ coeff, deg: shift, product, rest: next });
    rest = next;
  }

  return { q, r: rest, steps };
}

/**
 * 除以 (x − a) 的商与余数（综合除法）。
 *
 * 一次除式时余式是一个常数，而且正好等于 f(a) —— 这就是余数定理。
 */
export function divideByLinear(p: Poly, a: number): { q: number[]; r: number } {
  const n = degree(p);
  if (n <= 0) return { q: [], r: p[0] ?? 0 };
  const c = (k: number): number => p[k] ?? 0;
  const q = new Array<number>(n).fill(0);
  let carry = c(n);
  q[n - 1] = carry;
  for (let k = n - 1; k >= 1; k -= 1) {
    carry = c(k) + a * carry;
    q[k - 1] = carry;
  }
  return { q, r: c(0) + a * carry };
}