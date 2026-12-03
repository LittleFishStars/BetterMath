/**
 * 对称多项式与韦达定理（纯数学，不碰 DOM）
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

/** ∏(x − r)，按顺序一路乘下去 —— 顺序不同，结果一样 */
export function fromRoots(roots: readonly number[]): number[] {
  let out: number[] = [1];
  for (const root of roots) {
    const next = new Array<number>(out.length + 1).fill(0);
    for (let k = 0; k < out.length; k += 1) {
      next[k] += (out[k] ?? 0) * -root;
      next[k + 1] += out[k] ?? 0;
    }
    out = next;
  }
  return out;
}

/**
 * 基本对称多项式 e_k：所有 k 元乘积之和。
 *
 * e_0 = 1，e_1 = Σrᵢ，e_2 = Σ rᵢrⱼ，e_3 = r₁r₂r₃ …
 * 它们跟根的顺序无关 —— 这正是「对称」两个字的含义。
 */
export function elementary(roots: readonly number[]): number[] {
  const out = new Array<number>(roots.length + 1).fill(0);
  out[0] = 1;
  for (const root of roots) {
    for (let k = roots.length; k >= 1; k -= 1) out[k] = (out[k] ?? 0) + (out[k - 1] ?? 0) * root;
  }
  return out;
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

/** 采样区间里的上下界，给纵轴取景用 */
export function bounds(p: Poly, from: number, to: number, samples = 260): { min: number; max: number } {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let i = 0; i <= samples; i += 1) {
    const x = from + ((to - from) * i) / samples;
    const y = evaluate(p, x);
    if (y < min) min = y;
    if (y > max) max = y;
  }
  return { min, max };
}

/** 把 1.5 写成 3/2；整数就写成整数 */
export function fracText(value: number): string {
  if (Math.abs(value - Math.round(value)) < 1e-9) return String(Math.round(value));
  for (const q of [2, 3, 4, 5, 6]) {
    const p = value * q;
    if (Math.abs(p - Math.round(p)) < 1e-9) return `${Math.round(p)}/${q}`;
  }
  return value.toFixed(1);
}