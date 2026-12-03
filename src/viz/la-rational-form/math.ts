/**
 * 有理标准形 —— 纯数学
 *
 * 每个方阵相似于一个「分块对角」矩阵，每块是一个伴侣矩阵（companion matrix），
 * 对应一个不变因子 d_k。不变因子按整除关系排成一条链 d_1 | d_2 | … | d_s，
 * 且 d_1·d_2·…·d_s = 特征多项式。
 *
 * 本页用 3 维例子：特征多项式 (x−1)²(x−2)，不变因子 d₁=x−1、d₂=(x−1)(x−2)。
 */

/** 多项式表示：系数从高次到低次，如 x²−3x+2 → [1, −3, 2] */
export type Poly = readonly number[];

export interface InvariantFactor {
  /** 显示名，如 d₁ = x − 1 */
  name: string;
  /** 系数（降幂） */
  poly: Poly;
  /** 不可约因子分解的展示字符串 */
  factors: string;
  /** 这个不变因子对应的伴侣矩阵块 */
  block: number[][];
}

/** 一次多项式 x − a 的伴侣矩阵（1×1，就是 [a]） */
export function linearCompanion(a: number): number[][] {
  return [[a]];
}

/**
 * 二次首一多项式 x² + p x + q 的伴侣矩阵
 *   C = [[0, −q], [1, −p]]
 * 其特征多项式正好是 x² + p x + q。
 */
export function quadraticCompanion(p: number, q: number): number[][] {
  return [
    [0, -q],
    [1, -p],
  ];
}

/** 多项式字符串（用于展示，降幂，系数为 1 或 −1 时省略） */
export function polyText(poly: Poly, variable = 'x'): string {
  const parts: string[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i += 1) {
    const c = poly[i];
    if (Math.abs(c) < 1e-9) continue;
    const power = n - 1 - i;
    let body: string;
    if (power === 0) body = String(c);
    else {
      const abs = Math.abs(c);
      const coeff = Math.abs(abs - 1) < 1e-9 ? '' : String(abs);
      body = `${coeff}${variable}${power === 1 ? '' : superscript(power)}`;
    }
    const sign = c < 0 ? '−' : parts.length === 0 ? '' : '+';
    parts.push(`${sign}${body}`);
  }
  return parts.join(' ') || '0';
}

/** 把次数转成上标（≤9 用 Unicode，超出用 ^） */
function superscript(power: number): string {
  const map: Record<string, string> = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return map[String(power)] ?? `^${power}`;
}

/** 多项式相乘（降幂系数卷积） */
export function multiplyPoly(a: Poly, b: Poly): Poly {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i += 1) {
    for (let j = 0; j < b.length; j += 1) {
      out[i + j] += a[i] * b[j];
    }
  }
  return out;
}

/** 特征多项式 = 各不变因子的乘积 */
export function characteristicProduct(factors: readonly InvariantFactor[]): Poly {
  return factors.reduce<Poly>((acc, f) => multiplyPoly(acc, f.poly), [1]);
}

/**
 * 一组不变因子对应的有理标准形（分块对角矩阵）。
 * 按 d_s, d_{s−1}, …, d₁ 的顺序沿对角线排列（大的块在前）。
 */
export function rationalForm(factors: readonly InvariantFactor[]): number[][] {
  // 不变因子链 d_1 | d_2 | … | d_s，块沿对角线从左上到右下放 d_s … d_1
  const ordered = [...factors].reverse();
  return assembleBlockDiagonal(ordered.map((f) => f.block));
}

/** 把若干方阵块沿对角线拼成一个大矩阵 */
function assembleBlockDiagonal(blocks: readonly number[][][]): number[][] {
  const sizes = blocks.map((b) => b.length);
  const dim = sizes.reduce((sum, s) => sum + s, 0);
  const out = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));

  let offset = 0;
  blocks.forEach((block, bi) => {
    const s = sizes[bi];
    for (let i = 0; i < s; i += 1) {
      for (let j = 0; j < s; j += 1) {
        out[offset + i][offset + j] = block[i][j];
      }
    }
    offset += s;
  });
  return out;
}

/** 把矩阵转成 LaTeX pmatrix 字符串（整数直接输出，不搞花哨） */
export function matrixTex(m: readonly number[][]): string {
  const rows = m.map((row) => row.map((v) => (Object.is(v, -0) ? 0 : v)).join(' & '));
  return `\\begin{pmatrix}${rows.join('\\\\')}\\end{pmatrix}`;
}
