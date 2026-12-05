/**
 * 环同态与同构（纯数学，不碰 DOM）
 *
 * 标准例子：f: Z → Z/nZ，x ↦ x mod n。
 *   · 核 ker f = nZ —— 折到 0 的那一串整数；
 *   · 像 im f = Z/nZ —— 环上全部 n 个位置；
 *   · 基本定理：Z/ker f ≅ im f，这里就是 Z/nZ ≅ Z/nZ。
 *
 * 再看一个不满射的例子：把定义域缩到 2Z（没有单位元的环），
 * 像只剩偶数 {0,2,4,…}，它是 Z/nZ 的真子环 —— 同态不必满射。
 */

/** 把整数归约到 [0, n)，n ≥ 1 */
export const mod = (x: number, n: number): number => ((x % n) + n) % n;

/** 同态本身：f(x) = x mod n */
export const hom = (x: number, n: number): number => mod(x, n);

/** 核：被送到 0 的那些整数 */
export function kernel(xs: readonly number[], n: number): number[] {
  return xs.filter((x) => mod(x, n) === 0);
}

/** 像：所有 f(x) 构成的集合（升序、去重） */
export function image(xs: readonly number[], n: number): number[] {
  return [...new Set(xs.map((x) => mod(x, n)))].sort((a, b) => a - b);
}

/**
 * 逐条验证同态公理（在给定样本上）：
 *   f(a+b) = f(a) + f(b)、f(ab) = f(a) f(b)、f(1) = 1。
 */
export function isRingHomomorphism(xs: readonly number[], n: number): boolean {
  for (const a of xs) {
    for (const b of xs) {
      if (mod(a + b, n) !== mod(mod(a, n) + mod(b, n), n)) return false;
      if (mod(a * b, n) !== mod(mod(a, n) * mod(b, n), n)) return false;
    }
  }
  return mod(1, n) === 1;
}

/** 某个集合对加法、乘法封闭，且含 0 —— 子环 */
export function isSubring(set: readonly number[], n: number): boolean {
  if (!set.includes(0)) return false;
  for (const a of set) {
    for (const b of set) {
      if (!set.includes(mod(a + b, n))) return false;
      if (!set.includes(mod(a * b, n))) return false;
    }
  }
  return true;
}

/** 第 k 个余类在环上的角度：从正上方顺时针排开 */
export function ringAngle(k: number, n: number): number {
  return -Math.PI / 2 + (k * 2 * Math.PI) / n;
}

/** 第 k 个余类在环上的位置 */
export function ringPoint(
  k: number,
  n: number,
  cx: number,
  cy: number,
  r: number,
): { x: number; y: number } {
  const angle = ringAngle(k, n);
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

/**
 * 余类的蓝色深浅：色相固定在 212°，只改亮度。
 *
 * 全站只用蓝色系，所以「区分 n 个余类」不能靠换色相 ——
 * 用同一色相的明暗阶梯，深→浅正好对应 0 → n−1。
 */
export function residueColor(c: number, n: number): string {
  const p = n <= 1 ? 0 : c / (n - 1);
  const lightness = 34 + p * 42;
  return `hsl(212 72% ${lightness.toFixed(1)}%)`;
}
