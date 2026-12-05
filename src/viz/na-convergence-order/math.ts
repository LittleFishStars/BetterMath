/**
 * 收敛阶与加速 —— 纯数学（不碰 DOM）
 *
 * 收敛阶的定义：若 e_{n+1}≈C·e_n^p（C>0），则 p 是收敛阶。
 * p=1 且 C<1 是线性收敛；p=2 是二次收敛，有效位数约每次翻倍。
 * 取 e0=0.5、C=0.6：
 *   p=1：0.5 → 0.3 → 0.18 → 0.108 → 0.0648 → 0.03888
 *   p=2：0.5 → 0.15 → 0.0135 → 1.215e-4 → 8.85e-9
 * 在 log e_{n+1} 对 log e_n 图上，斜率就是 p，截距是 log C。
 */

export interface ErrorStep {
  /** 迭代序号，从 0 起 */
  n: number;
  /** 误差 e_n */
  e: number;
}

/** 起始误差 */
export const E0 = 0.5;
/** 示例中的比例常数 */
export const C0 = 0.6;

/** 一步：e_{n+1}=C·e_n^p */
export function nextError(e: number, p: number, c: number): number {
  return c * Math.pow(Math.max(e, 1e-15), p);
}

/** 从 e0 起生成 count+1 个误差（含 e0） */
export function errorSequence(e0: number, p: number, c: number, count: number): ErrorStep[] {
  const out: ErrorStep[] = [{ n: 0, e: e0 }];
  let e = e0;
  for (let n = 1; n <= count; n += 1) {
    e = nextError(e, p, c);
    out.push({ n, e });
  }
  return out;
}

/** 安全 log10：误差趋近机器精度时不返回 -Infinity */
export const log10Error = (e: number): number => Math.log10(Math.max(e, 1e-15));

/** log-log 图上的点 (log e_n, log e_{n+1}) */
export function logLogPoints(seq: readonly ErrorStep[]): Array<readonly [number, number]> {
  const out: Array<readonly [number, number]> = [];
  for (let i = 0; i + 1 < seq.length; i += 1) {
    out.push([log10Error(seq[i].e), log10Error(seq[i + 1].e)] as const);
  }
  return out;
}
