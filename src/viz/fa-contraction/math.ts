/**
 * 压缩映射原理（纯数学，不碰 DOM）
 *
 * 用一条「轻微弯曲」的压缩映射做具体例子：
 *
 *   f(x) = q·x + (1−q)·x* + ε·sin(2π(x − x*))
 *
 * 取 x* = 0.716、ε = 0.02：
 *   · f(x*) = x*，不动点是精确的；
 *   · |f'(x)| ≤ q + 2πε，q ≤ 0.8 时严格小于 1，所以 f 是压缩的；
 *   · f 把 [0,1] 映回 [0,1]（q ≤ 0.8 时，见 compressing 的实际采样）。
 *
 * 于是「区间一再压小」与「迭代收敛」是同一件事的两种画法。
 */

/** 不动点：f(x*) = x* 由构造保证，求 f 的零点不需要数值搜索 */
export const X_STAR = 0.716;

/** 弯曲幅度，让 f 不是一条直线；代价是 Lipschitz 常数多出 2πε */
export const EPS = 0.02;

/** 压缩映射本体 */
export function contraction(x: number, q: number): number {
  return q * x + (1 - q) * X_STAR + EPS * Math.sin(2 * Math.PI * (x - X_STAR));
}

/** Lipschitz 常数的一个上界：q 加上正弦项贡献的 2πε */
export function lipschitzConstant(q: number): number {
  return q + 2 * Math.PI * EPS;
}

/** 从 x0 出发迭代 steps 次，返回整条轨道（含 x0） */
export function iterate(x0: number, q: number, steps: number): number[] {
  const out: number[] = [x0];
  for (let k = 0; k < steps; k += 1) out.push(contraction(out[k], q));
  return out;
}

/**
 * f([a,b]) 的像区间。
 *
 * f 是光滑的，采样足够密就能拿到极值；区间端点取采样结果即可，
 * 不做解析求解 —— 这一页要的是画面，不是符号运算。
 */
export function imageInterval(q: number, a: number, b: number): [number, number] {
  const samples = 512;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= samples; i += 1) {
    const x = a + ((b - a) * i) / samples;
    const y = contraction(x, q);
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  return [lo, hi];
}

/** f^k([0,1]) 的前 steps+1 个区间：一层套一层 */
export function nestedIntervals(q: number, steps: number): Array<[number, number]> {
  const out: Array<[number, number]> = [[0, 1]];
  for (let k = 0; k < steps; k += 1) {
    const [a, b] = out[out.length - 1];
    out.push(imageInterval(q, a, b));
  }
  return out;
}

/** 斐波那契式的收窄比，用来在读数里说明「每层缩到几成」 */
export function shrinkRatio(a: [number, number], b: [number, number]): number {
  const before = a[1] - a[0];
  return before > 0 ? (b[1] - b[0]) / before : 0;
}
