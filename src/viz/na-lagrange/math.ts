/**
 * Lagrange 插值 —— 纯数学
 *
 * 给 n+1 个节点 (xᵢ, yᵢ)，构造次数不超过 n 的多项式
 *   P(x) = Σᵢ yᵢ · Lᵢ(x)，Lᵢ(x) = ∏_{j≠i} (x − xⱼ) / (xᵢ − xⱼ)
 * 基函数 Lᵢ 在 xᵢ 处为 1、在其余节点处为 0，因此 P(xᵢ) = yᵢ。
 *
 * 误差：f 足够光滑时
 *   f(x) − P(x) = f⁽ⁿ⁾(ξ) / n! · ∏ᵢ (x − xᵢ)
 */

/** 基函数 Lᵢ 在 x 处的值 */
export function basisValue(nodes: readonly number[], i: number, x: number): number {
  let out = 1;
  for (let j = 0; j < nodes.length; j += 1) {
    if (j === i) continue;
    out *= (x - nodes[j]) / (nodes[i] - nodes[j]);
  }
  return out;
}

/** 构造基函数曲线采样点 */
export function basisSamples(
  nodes: readonly number[],
  i: number,
  from: number,
  to: number,
  steps: number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const x = from + ((to - from) * k) / steps;
    out.push([x, basisValue(nodes, i, x)]);
  }
  return out;
}

/** Lagrange 插值多项式在 x 处的值 */
export function lagrangeValue(
  nodes: readonly number[],
  values: readonly number[],
  x: number,
): number {
  let out = 0;
  for (let i = 0; i < nodes.length; i += 1) {
    out += values[i] * basisValue(nodes, i, x);
  }
  return out;
}

/** 插值多项式采样点 */
export function lagrangeSamples(
  nodes: readonly number[],
  values: readonly number[],
  from: number,
  to: number,
  steps: number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const x = from + ((to - from) * k) / steps;
    out.push([x, lagrangeValue(nodes, values, x)]);
  }
  return out;
}

/** 每个基函数贡献的绝对误差项 |yᵢ|·|Lᵢ(x)|，用于显示误差分解 */
export function termContributions(
  nodes: readonly number[],
  values: readonly number[],
  x: number,
): number[] {
  return values.map((y, i) => Math.abs(y * basisValue(nodes, i, x)));
}

/** 插值误差的余项：f⁽ⁿ⁾(ξ)/n! · ∏(x−xᵢ)。
 *
 * 只依赖解析函数 f 的 n+1 阶导数在区间内的上界（不含 ξ 的精确位置），
 * 用它当误差上界，是 Lagrange 插值最常被引用的公式。
 */
export function interpolationError(
  nodes: readonly number[],
  x: number,
  maxDerivative: number,
): number {
  let product = 1;
  for (const node of nodes) product *= x - node;
  const factorial = factorialOf(nodes.length - 1);
  return (maxDerivative / factorial) * product;
}

function factorialOf(n: number): number {
  let out = 1;
  for (let k = 2; k <= n; k += 1) out *= k;
  return out;
}
