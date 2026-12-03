/**
 * 多项式的因式分解与重因式（纯数学，不碰 DOM）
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

export function evaluate(p: Poly, x: number): number {
  let sum = 0;
  for (let k = p.length - 1; k >= 0; k -= 1) sum = sum * x + (p[k] ?? 0);
  return sum;
}

/** 逐项求导：导数与 f 有公共根，就是重根的判据 */
export function derivative(p: Poly): number[] {
  const top = degree(p);
  if (top < 1) return [0];
  const out = new Array<number>(top).fill(0);
  for (let k = 1; k <= top; k += 1) out[k - 1] = (p[k] ?? 0) * k;
  return out;
}

/**
 * 由「根 + 重数」展开成系数。
 *
 *   (x − r)^m 乘起来，次数就是各重数之和 —— 这正是「因式次数叠加」。
 */
export function fromFactors(factors: ReadonlyArray<{ root: number; mult: number }>): number[] {
  let out: number[] = [1];
  for (const { root, mult } of factors) {
    for (let i = 0; i < mult; i += 1) {
      const next = new Array<number>(out.length + 1).fill(0);
      for (let k = 0; k < out.length; k += 1) {
        next[k] += (out[k] ?? 0) * -root;
        next[k + 1] += out[k] ?? 0;
      }
      out = next;
    }
  }
  return out;
}

/** 除以 (x − a)，返回商与余数（余数就是 f(a)） */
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

/** 一个因式的写法：(x − 1)² */
export function factorText(root: number, mult: number): string {
  const inner = root === 0 ? 'x' : `${root > 0 ? 'x − ' : 'x + '}${num(Math.abs(root))}`;
  return `(${inner})${mult > 1 ? (SUP[mult] ?? `^${mult}`) : ''}`;
}

/** 采样区间内的最大绝对值，给纵轴自动取景用 */
export function maxAbs(p: Poly, from: number, to: number, samples = 240): number {
  let peak = 0;
  for (let i = 0; i <= samples; i += 1) {
    const x = from + ((to - from) * i) / samples;
    peak = Math.max(peak, Math.abs(evaluate(p, x)));
  }
  return peak;
}