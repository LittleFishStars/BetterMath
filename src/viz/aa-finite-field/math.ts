/**
 * 有限域（纯数学，不碰 DOM）
 *
 * 构造：GF(pⁿ) = F_p[x]/(m(x))，m 是 F_p 上次数 n 的不可约多项式。
 * 元素写成 p 进制位掩码（这里只做 p = 2 的情形），
 *   · 加法 = 逐位异或（特征 2 时 a + a = 0）；
 *   · 乘法 = 多项式相乘再对 m 取余。
 *
 * 三条要验证的性质：
 *   1. GF(pⁿ) 是域 —— 每个非零元都有逆；
 *   2. 元素个数正好 pⁿ —— 它作为 F_p 上的空间维数是 n；
 *   3. Frobenius x ↦ xᵖ 是域自同构，不动点恰好是 F_p（素域）。
 *
 * 乘法群 GF(pⁿ)* 是循环群：阶为 pⁿ−1。
 */

export interface FiniteField {
  /** 特征 p（这里固定 2） */
  readonly p: number;
  /** 扩张次数 n */
  readonly n: number;
  /** 元素个数 pⁿ */
  readonly q: number;
  /** 模多项式 m(x) 的位掩码：第 i 位是 xⁱ 的系数 */
  readonly mod: number;
  /** 记法，如 GF(8) */
  readonly label: string;
  /** 模多项式的文字形式，如 x³+x+1 */
  readonly modulus: string;
}

/** 把一个非负整数展开成二进制系数（低位是 x⁰） */
export function bits(mask: number): number[] {
  const out: number[] = [];
  let rest = mask;
  while (rest > 0) {
    out.push(rest & 1);
    rest >>= 1;
  }
  return out.length > 0 ? out : [0];
}

const maskOf = (coeffs: readonly number[]): number =>
  coeffs.reduce((sum, c, i) => sum + (c & 1) * 2 ** i, 0);

function polyMulBits(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i += 1) {
    if (!a[i]) continue;
    for (let j = 0; j < b.length; j += 1) out[i + j] ^= b[j];
  }
  return out;
}

function polyModBits(a: number[], mod: readonly number[]): number[] {
  const work = [...a];
  const degree = mod.length - 1;
  while (work.length > mod.length || (work.length === mod.length && work.length > 1)) {
    if (work[work.length - 1]) {
      const shift = work.length - mod.length;
      for (let i = 0; i < mod.length; i += 1) work[i + shift] ^= mod[i];
    }
    work.pop();
  }
  void degree;
  return work.length > 0 ? work : [0];
}

/** GF(2ⁿ) 里的加法：逐位异或 */
export const gfAdd = (a: number, b: number): number => a ^ b;

/** GF(2ⁿ) 里的乘法：多项式相乘再模 m */
export function gfMul(a: number, b: number, field: FiniteField): number {
  const product = polyMulBits(bits(a), bits(b));
  return maskOf(polyModBits(product, bits(field.mod)));
}

/** 快速幂 */
export function gfPow(a: number, e: number, field: FiniteField): number {
  let result = 1;
  let base = a;
  let exp = e;
  while (exp > 0) {
    if (exp & 1) result = gfMul(result, base, field);
    base = gfMul(base, base, field);
    exp >>= 1;
  }
  return result;
}

/** 全部元素 */
export const elements = (field: FiniteField): number[] =>
  Array.from({ length: field.q }, (_, i) => i);

/** a 在乘法群里的阶（a = 0 时返回 0） */
export function multiplicativeOrder(a: number, field: FiniteField): number {
  if (a === 0) return 0;
  let value = a;
  let order = 1;
  while (value !== 1 && order <= field.q) {
    value = gfMul(value, a, field);
    order += 1;
  }
  return value === 1 ? order : 0;
}

/** 乘法群的一个生成元（不存在则返回 0） */
export function primitiveElement(field: FiniteField): number {
  for (const a of elements(field)) {
    if (a !== 0 && multiplicativeOrder(a, field) === field.q - 1) return a;
  }
  return 0;
}

/** 每个非零元都有逆元 —— 域的第一条硬指标 */
export function everyElementInvertible(field: FiniteField): boolean {
  for (const a of elements(field)) {
    if (a === 0) continue;
    let found = false;
    for (const b of elements(field)) {
      if (gfMul(a, b, field) === 1) {
        found = true;
        break;
      }
    }
    if (!found) return false;
  }
  return true;
}

/** Frobenius：x ↦ xᵖ */
export const frobenius = (x: number, field: FiniteField): number => gfPow(x, field.p, field);

/** Frobenius 的轨道：x, xᵖ, xᵖ², … 回到 x 为止 */
export function frobeniusOrbit(x: number, field: FiniteField): number[] {
  const orbit: number[] = [];
  let value = x;
  while (!orbit.includes(value)) {
    orbit.push(value);
    value = frobenius(value, field);
  }
  return orbit;
}

/** 全部轨道（按首次出现的元素排序） */
export function frobeniusOrbits(field: FiniteField): number[][] {
  const seen = new Set<number>();
  const orbits: number[][] = [];
  for (const x of elements(field)) {
    if (seen.has(x)) continue;
    const orbit = frobeniusOrbit(x, field);
    for (const v of orbit) seen.add(v);
    orbits.push(orbit);
  }
  return orbits;
}

/** Frobenius 的不动点：xᵖ = x，正好是素域 F_p */
export function fixedPoints(field: FiniteField): number[] {
  return elements(field).filter((x) => frobenius(x, field) === x);
}

/** 元素的多项式记法：0, 1, α, α+1, α², …（只对 p = 2） */
export function elementLabel(x: number): string {
  if (x === 0) return '0';
  const coeffs = bits(x);
  const powers = ['1', 'α', 'α²', 'α³', 'α⁴'];
  const terms: string[] = [];
  for (let i = coeffs.length - 1; i >= 0; i -= 1) {
    if (coeffs[i]) terms.push(powers[i] ?? `α^${i}`);
  }
  return terms.join('+');
}

/** 常用的两个小域 */
export const GF4: FiniteField = {
  p: 2,
  n: 2,
  q: 4,
  mod: 0b111,
  label: 'GF(4)',
  modulus: 'x²+x+1',
};

export const GF8: FiniteField = {
  p: 2,
  n: 3,
  q: 8,
  mod: 0b1011,
  label: 'GF(8)',
  modulus: 'x³+x+1',
};

export const GF16: FiniteField = {
  p: 2,
  n: 4,
  q: 16,
  mod: 0b10011,
  label: 'GF(16)',
  modulus: 'x⁴+x+1',
};
