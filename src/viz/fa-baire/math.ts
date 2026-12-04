/**
 * Baire 纲与三大推论的「素材」（纯数学，不碰 DOM）
 *
 * [0,1] ∩ ℚ 按分母从小到大枚举：每个单点集都是无处稠密的，
 * 可数个这样的集合仍然盖不住 [0,1] —— 因为 [0,1] 完备，而 ℚ 不完备。
 */

export interface Rational {
  /** 分母，用来排序与计数 */
  den: number;
  /** 值，落在 [0,1] */
  value: number;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** 分母 ≤ maxDen 的有理数，按分母从大到小出现在 [0,1] 上（去掉重复） */
export function rationalsUpTo(maxDen: number): Rational[] {
  const seen = new Set<string>();
  const out: Rational[] = [];
  for (let den = 1; den <= maxDen; den += 1) {
    for (let num = 0; num <= den; num += 1) {
      if (gcd(num, den) !== 1) continue;
      const key = `${num}/${den}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ den, value: num / den });
    }
  }
  return out;
}

/** 三个无理数探针：它们永远点不亮，是「漏掉的那一片」的证据 */
export const IRRATIONAL_PROBES: readonly number[] = [
  Math.SQRT2 - 1, // ≈ 0.4142
  Math.PI / 4, // ≈ 0.7854
  1 / Math.sqrt(3), // ≈ 0.5774
];

/** 分母 ≤ maxDen 的有理数个数（欧拉函数求和，用于读数）
 *
 * 精确个数是 $1+\sum_{d=2}^{D}\varphi(d)$：分母 1 时只有 0 一个，
 * 分母 d≥2 时是 $0/1,\dots$ 去掉公因子后落在 $[0,1]$ 里的既约分数，共 $\varphi(d)$ 个
 * （$d\ge2$ 时 $\varphi(d)$ 正好是不超过 $d$ 且与 $d$ 互素的整数个数，
 * 端点 0 与 1 在既约形式下算作 $0/1$ 与 $1/1$，各算一次）。
 */
export function rationalCount(maxDen: number): number {
  let total = 2; // 分母 1 时有两个既约分数：0/1 与 1/1
  for (let den = 2; den <= maxDen; den += 1) {
    let phi = den;
    let n = den;
    for (let p = 2; p * p <= n; p += 1) {
      if (n % p !== 0) continue;
      while (n % p === 0) n /= p;
      phi -= phi / p;
    }
    if (n > 1) phi -= phi / n;
    total += phi;
  }
  return total;
}
