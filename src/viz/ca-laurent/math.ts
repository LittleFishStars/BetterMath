/**
 * Laurent 级数与孤立奇点（纯数学，不碰 DOM）
 *
 * 在环域 R1 < |z-z0| < R2 上解析的函数 f 有唯一 Laurent 展式
 *     f(z) = Σ_{n=-∞}^{∞} a_n (z-z0)^n
 * 主部 = Σ_{n<0} a_n (z-z0)^n，正则部分 = Σ_{n>=0} a_n (z-z0)^n。
 * 留数 = a_{-1}，即 1/(z-z0) 的系数。
 *
 * 孤立奇点 z0 按主部行为分类：
 *   · 可去奇点：主部为 0（极限有限，如 sin z / z）
 *   · 极点：主部有限多项（极限为 ∞，如 1/z）
 *   · 本性奇点：主部无穷多项（如 e^{1/z}）
 */

export type Point = readonly [number, number];

export type SingularityKind = 'removable' | 'pole' | 'essential';

/** 复数的模 */
export function modulus(z: Point): number {
  return Math.hypot(z[0], z[1]);
}

/** (zr + i·zi)^n，n 可为负整数 */
export function powC(c: Point, n: number): Point {
  if (n === 0) return [1, 0];
  const base = Math.hypot(c[0], c[1]);
  const ang = Math.atan2(c[1], c[0]);
  const mag = base ** n;
  const a = ang * n;
  return [mag * Math.cos(a), mag * Math.sin(a)];
}

/** 复值 f(z) 在点 z 处求值（三类代表函数的像点） */
export function evalF(kind: SingularityKind, zr: number, zi: number): Point {
  const r2 = zr * zr + zi * zi;
  switch (kind) {
    // sin z / z = 1 - z²/3! + z⁴/5! - ...，z=0 可去（极限 1）
    case 'removable': {
      if (r2 < 1e-9) return [1, 0];
      // sin z = sin xr cosh yi + i cos xr sinh yi = fr + i·fi
      // sin z / z = (fr + i·fi)(xr − i·yi) / |z|²
      const fr = Math.sin(zr) * Math.cosh(zi);
      const fi = Math.cos(zr) * Math.sinh(zi);
      return [(fr * zr + fi * zi) / r2, (fi * zr - fr * zi) / r2];
    }
    // 1 / z，z=0 为一阶极点
    case 'pole': {
      if (r2 < 1e-9) return [40, 0];
      return [zr / r2, -zi / r2];
    }
    // e^{1/z}，z=0 为本性奇点
    case 'essential': {
      if (r2 < 1e-9) return [0, 0];
      const u = zr / r2;
      const v = -zi / r2;
      const ex = Math.exp(u);
      return [ex * Math.cos(v), ex * Math.sin(v)];
    }
  }
}

/**
 * 单变量 Laurent 部分和函数族。
 *
 * 给定一组系数系数序列（index 可为负），对某点 z 计算从 from 到 to 的部分和。
 */
export type CoeffSeq = (i: number) => number;

/** 有限和 Σ_{i=from}^{to} coeff(i) * z^i */
export function seriesSum(
  z: Point,
  coeff: CoeffSeq,
  from: number,
  to: number,
): Point {
  let r = 0;
  let im = 0;
  for (let i = from; i <= to; i += 1) {
    const c = coeff(i);
    const p = powC(z, i);
    r += c * p[0];
    im += c * p[1];
  }
  return [r, im];
}

/** 1 / z 的展式：只有一项 a_{-1}=1 */
export function poleCoeff(i: number): number {
  return i === -1 ? 1 : 0;
}

/** sin z / z 的展式：a_{2k} = (-1)^k / (2k+1)!，其余为 0 */
export function removableCoeff(i: number): number {
  if (i < 0 || i % 2 !== 0) return 0;
  const k = i / 2;
  let fact = 1;
  const m = 2 * k + 1;
  for (let j = 2; j <= m; j += 1) fact *= j;
  return ((k % 2 === 0 ? 1 : -1) * 1) / fact;
}

/** e^{1/z} 的展式：a_{-k} = 1/k! (k>=1)，a_0 = 1，a_n = 0 (n>0) */
export function essentialCoeff(i: number): number {
  if (i > 0) return 0;
  if (i === 0) return 1;
  const k = -i;
  let fact = 1;
  for (let j = 2; j <= k; j += 1) fact *= j;
  return 1 / fact;
}