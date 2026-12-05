/**
 * 环与子环（纯数学，不碰 DOM）
 *
 * Z/nZ 的元素用 0..n-1 的整数表示；n 不一定是素数。
 */

export function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

/** 模 n 的加法表 */
export function addTable(n: number): number[][] {
  return Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, b) => mod(a + b, n)),
  );
}

/** 模 n 的乘法表 */
export function mulTable(n: number): number[][] {
  return Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, b) => mod(a * b, n)),
  );
}

/** 零因子：非零的 a, b 相乘得 0 */
export function zeroDivisors(n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const table = mulTable(n);
  for (let a = 1; a < n; a += 1) {
    for (let b = 1; b < n; b += 1) {
      if ((table[a] ?? [])[b] === 0) out.push([a, b]);
    }
  }
  return out;
}

/** n 个剩余类中有没有非零零因子 */
export function hasZeroDivisor(n: number): boolean {
  return zeroDivisors(n).length > 0;
}

/** Z 的子集 mZ 是否是子环：对加减乘封闭 */
export function isSubringZ(m: number): boolean {
  return Number.isInteger(m) && m >= 0;
}

/** 整环：交换含 1、无零因子；对 Z/nZ 即 n 为素数 */
export function isDomainZn(n: number): boolean {
  return n >= 2 && !hasZeroDivisor(n);
}

/** 分配律的三个数验证：a(b+c) = ab+ac (mod n) */
export function distribute(a: number, b: number, c: number, n: number): {
  lhs: number;
  rhs: number;
  holds: boolean;
} {
  const lhs = mod(a * mod(b + c, n), n);
  const rhs = mod(mod(a * b, n) + mod(a * c, n), n);
  return { lhs, rhs, holds: lhs === rhs };
}
