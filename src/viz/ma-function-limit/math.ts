/**
 * ε-δ 定义的数值模型（纯数学，不碰 DOM）
 *
 * 取 f(x) = x²、x₀ = 2、L = 4：
 *
 *   |f(x) − L| < ε  ⇔  √(4−ε) < x < √(4+ε)     （0 < ε < 4）
 *
 * 所以「δ 能取到多大」由两条边界各自到 2 的距离决定：
 *
 *   δ_max(ε) = min{ 2 − √(4−ε),  √(4+ε) − 2 }
 *
 * 小 ε 时 √(4+ε) − 2 = ε/4 − ε²/64 + …，所以 δ_max ≈ ε / 4 ——
 * 也就是 ε 除以 |f′(2)| = 4。这是图上那条虚线斜率为 1 的原因。
 */

/** 极限点 */
export const X0 = 2;
/** 极限值 */
export const LIMIT = 4;

/** 被考察的函数 */
export const f = (x: number): number => x * x;

/** 在 0 < |x − x₀| < δ 上，|f(x) − L| 的最大值 */
export function maxDeviation(delta: number): number {
  return Math.max(
    Math.abs(f(X0 + delta) - LIMIT),
    Math.abs(f(X0 - delta) - LIMIT),
  );
}

/** 使 implication 成立的最大 δ（ε 在 (0, 1] 内取值） */
export function deltaMax(eps: number): number {
  const right = Math.sqrt(LIMIT + eps) - X0;
  const left = X0 - Math.sqrt(Math.max(0, LIMIT - eps));
  return Math.min(right, left);
}

/** 违反 implication 的见证点：去心 δ 邻域里偏差最大的那个 x */
export function witness(delta: number): { x: number; deviation: number } {
  const right = { x: X0 + delta, deviation: Math.abs(f(X0 + delta) - LIMIT) };
  const left = { x: X0 - delta, deviation: Math.abs(f(X0 - delta) - LIMIT) };
  return right.deviation >= left.deviation ? right : left;
}

/**
 * δ 窗口里「跑出 ε 带」的那几段 x 区间（0 到 2 段，按 x 升序）。
 *
 * 右段是 f(x) > L + ε（x > √(L+ε)），左段是 f(x) < L − ε（x < √(L−ε)）。
 * 没有越界时返回空数组 —— 这时 implication 成立。
 */
export function violationSpans(delta: number, eps: number): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  const leftEnd = Math.min(X0, Math.sqrt(Math.max(0, LIMIT - eps)));
  const leftStart = X0 - delta;
  if (leftEnd - leftStart > 1e-9) spans.push([leftStart, leftEnd]);

  const rightStart = Math.max(X0, Math.sqrt(LIMIT + eps));
  const rightEnd = X0 + delta;
  if (rightEnd - rightStart > 1e-9) spans.push([rightStart, rightEnd]);

  return spans;
}
