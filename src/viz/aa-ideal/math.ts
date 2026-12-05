/**
 * 理想与商环（纯数学，不碰 DOM）
 *
 * 只用到 $\mathbb{Z}$ 的主理想 mZ 与商环 Z/nZ。
 */

export function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

/** r 乘理想 mZ 的元素，结果仍在 mZ 里（吸收性） */
export function absorb(m: number, r: number, ks: readonly number[]): number[] {
  return ks.map((k) => r * m * k);
}

/** 吸收性检验：r·(m·k) 对 m 取模恒为 0 */
export function absorbsAll(m: number, r: number, ks: readonly number[]): boolean {
  return absorb(m, r, ks).every((v) => mod(v, m) === 0);
}

/** 主理想 (m) 的前若干个元素，含负数 */
export function idealElements(m: number, radius: number): number[] {
  const out: number[] = [];
  for (let k = -radius; k <= radius; k += 1) out.push(m * k);
  return out;
}

/** 商环 Z/nZ 的乘法表 */
export function quotientMul(n: number): number[][] {
  return Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, b) => mod(a * b, n)),
  );
}

/** Z/nZ 是否有非零零因子 */
export function hasZeroDivisor(n: number): boolean {
  const table = quotientMul(n);
  for (let a = 1; a < n; a += 1) {
    for (let b = 1; b < n; b += 1) {
      if ((table[a] ?? [])[b] === 0) return true;
    }
  }
  return false;
}

/** Z/nZ 是不是域：n 为素数 */
export function isFieldZn(n: number): boolean {
  return n >= 2 && !hasZeroDivisor(n);
}

/** 在 Z 中：(n) 是素理想 ⇔ n 是素数（含零理想） */
export function isPrimeIdealZ(n: number): boolean {
  if (n === 0) return true;
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d += 1) {
    if (n % d === 0) return false;
  }
  return true;
}

/** 在 Z 中：(n) 是最大理想 ⇔ n 是素数 */
export function isMaximalIdealZ(n: number): boolean {
  return isFieldZn(n);
}
