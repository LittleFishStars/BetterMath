/**
 * Newton 插值 —— 纯数学
 *
 * 差商（divided difference）按阶递归定义：
 *   f[x_i]           = f(x_i)                零阶差商
 *   f[x_i, x_{i+1}] = (f[x_{i+1}] − f[x_i]) / (x_{i+1} − x_i)      一阶
 *   f[x_i, …, x_{i+k}] = (f[x_{i+1}, …, x_{i+k}] − f[x_i, …, x_{i+k−1}]) / (x_{i+k} − x_i)
 *
 * Newton 插值多项式
 *   P(x) = f[x_0] + f[x_0,x_1](x − x_0)
 *        + f[x_0,x_1,x_2](x − x_0)(x − x_1) + … + f[x_0,…,x_n]∏_{i<n}(x − x_i)
 *
 * n 次多项式由 n+1 个节点唯一确定。
 */

/** 递归算差商 f[x_i..x_j]，返回值域与定义域两个数组 */
export function dividedDifference(
  xs: readonly number[],
  ys: readonly number[],
  i: number,
  j: number,
): number {
  if (i === j) return ys[i];
  return (
    dividedDifference(xs, ys, i + 1, j) - dividedDifference(xs, ys, i, j - 1)
  ) / (xs[j] - xs[i]);
}

/** 完整差商表：table[k][i] 是 f[x_i, …, x_{i+k}]，k 为阶数 */
export function dividedDifferenceTable(
  xs: readonly number[],
  ys: readonly number[],
): number[][] {
  const n = xs.length;
  const table: number[][] = [ys.slice()];
  for (let k = 1; k < n; k += 1) {
    const row: number[] = [];
    for (let i = 0; i <= n - k - 1; i += 1) {
      row.push(dividedDifference(xs, ys, i, i + k));
    }
    table.push(row);
  }
  return table;
}

/** Newton 插值多项式的系数：第 k 项是差商 f[x_0..x_k] */
export function newtonCoefficients(
  xs: readonly number[],
  ys: readonly number[],
): number[] {
  const table = dividedDifferenceTable(xs, ys);
  return table.map((row) => row[0]);
}

/** Newton 多项式在 x 处的值（用连乘增量式） */
export function newtonValue(
  xs: readonly number[],
  ys: readonly number[],
  x: number,
): number {
  const coeffs = newtonCoefficients(xs, ys);
  let out = coeffs[0];
  let product = 1;
  for (let k = 1; k < coeffs.length; k += 1) {
    product *= x - xs[k - 1];
    out += coeffs[k] * product;
  }
  return out;
}

/** Newton 多项式采样点 */
export function newtonSamples(
  xs: readonly number[],
  ys: readonly number[],
  from: number,
  to: number,
  steps: number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const x = from + ((to - from) * k) / steps;
    out.push([x, newtonValue(xs, ys, x)]);
  }
  return out;
}

/** 每阶差商代表的「增量项」在 x 处的值，用于显示每一项的贡献 */
export function termValues(
  xs: readonly number[],
  ys: readonly number[],
  x: number,
): number[] {
  const coeffs = newtonCoefficients(xs, ys);
  const out: number[] = [];
  let product = 1;
  for (let k = 0; k < coeffs.length; k += 1) {
    if (k > 0) product *= x - xs[k - 1];
    out.push(coeffs[k] * product);
  }
  return out;
}
