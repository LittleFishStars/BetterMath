/**
 * Gauss 求积 —— 纯数学（不碰 DOM）
 *
 * $n$ 点 Gauss-Legendre 求积在 $[-1,1]$ 上：
 *   $\int_{-1}^{1}f(x)\,\mathrm{d}x\approx\sum_{i=1}^{n}w_if(x_i)$。
 *
 *   节点 $x_i$ 是 $n$ 次 Legendre 多项式 $P_n$ 的 $n$ 个根；
 *   权重 $w_i=\dfrac{2}{(1-x_i^2)\bigl[P_n'(x_i)\bigr]^2}$。
 *
 *   代数精度 $2n-1$：对次数 $\le 2n-1$ 的多项式，求积结果**精确**。
 *
 * 验算：
 *   2 点：$x_{1,2}=\pm1/\sqrt3$，$w_1=w_2=1$。对 $x^3$ 精确：
 *     $\int_{-1}^{1}x^3\,\mathrm{d}x=0$，Gauss 值 $1\cdot(-1/\sqrt3)^3+1\cdot(1/\sqrt3)^3=0$。
 *     对 $x^4$ 不精确：$\int_{-1}^{1}x^4\,\mathrm{d}x=2/5=0.4$，
 *     Gauss 值 $1/9+1/9=2/9\approx0.2222$。
 *   3 点：根 $0,\pm\sqrt{3/5}$，权重 $8/9,5/9,5/9$，代数精度 $5$。
 */

/** Legendre 多项式 $P_n(x)$ 与其导数 $P_n'(x)$ */
export function legendreDeriv(n: number, x: number): [number, number] {
  if (n === 0) return [1, 0];
  let p0 = 1;
  let p1 = x;
  for (let k = 1; k < n; k += 1) {
    const p2 = ((2 * k + 1) * x * p1 - k * p0) / (k + 1);
    p0 = p1;
    p1 = p2;
  }
  const p = p1;
  const dp = n * (p0 - x * p1) / (1 - x * x);
  return [p, dp];
}

export interface GaussNode {
  x: number;
  w: number;
}

/**
 * $n$ 点 Gauss-Legendre 的节点与权重。
 *
 * 用 Newton 迭代求 $P_n$ 的根（初值取 $\cos\frac{(i+3/4)\pi}{n+1/2}$），
 * 再由权重公式算 $w_i$。
 */
export function gaussLegendre(n: number): GaussNode[] {
  const roots: number[] = [];
  for (let i = 0; i < n; i += 1) {
    let x = Math.cos(((i + 0.75) * Math.PI) / (n + 0.5));
    for (let it = 0; it < 80; it += 1) {
      const [p, dp] = legendreDeriv(n, x);
      if (Math.abs(dp) < 1e-300) break;
      const next = x - p / dp;
      if (Math.abs(next - x) < 1e-15) {
        x = next;
        break;
      }
      x = next;
    }
    roots.push(x);
  }
  roots.sort((a, b) => a - b);
  return roots.map((x) => {
    const [, dp] = legendreDeriv(n, x);
    const w = 2 / ((1 - x * x) * dp * dp);
    return { x, w };
  });
}

/** 用给定节点做 Gauss 求积 */
export function gaussIntegral(nodes: readonly GaussNode[], f: (x: number) => number): number {
  return nodes.reduce((sum, node) => sum + node.w * f(node.x), 0);
}

/** $\int_{-1}^{1}x^m\\,dx$ 的精确值：奇次为 0，偶次为 $2/(m+1)$ */
export function exactMonomial(m: number): number {
  return m % 2 === 1 ? 0 : 2 / (m + 1);
}

/** 代数精度：$n$ 点 Gauss 对次数 $\le 2n-1$ 的多项式精确 */
export const algebraicDegree = (n: number): number => 2 * n - 1;
