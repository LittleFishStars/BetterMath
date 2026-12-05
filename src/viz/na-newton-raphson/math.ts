/**
 * Newton-Raphson 法 —— 纯数学（不碰 DOM）
 *
 * 以 f(x)=x²-2 为例，唯一正根 x*=√2≈1.4142135624。
 * Newton 迭代 x_{n+1}=x_n-f(x_n)/f'(x_n)=x_n-(x_n²-2)/(2x_n)。
 * 从 x0=2 出发：2 → 1.5 → 1.4166667 → 1.4142157 → 1.4142136，
 * 误差 e_n=|x_n-x*| 依次约 5.86e-1、8.58e-2、2.45e-3、2.23e-6，
 * 比值 e_{n+1}/e_n² 趋于 f''(x*)/(2f'(x*))=1/(2√2)≈0.3536 —— 二次收敛。
 */

/** f(x)=x²-2 */
export const f = (x: number): number => x * x - 2;

/** f'(x)=2x */
export const df = (x: number): number => 2 * x;

/** 精确正根 √2 */
export const ROOT = Math.SQRT2;

/** 一步 Newton 迭代：x_{n+1}=x_n-f(x_n)/f'(x_n) */
export function newtonStep(x: number): number {
  return x - f(x) / df(x);
}

/** 曲线在 x 处的切线：y=f(x)+f'(x)(t-x) */
export function tangentAt(x: number): (t: number) => number {
  const slope = df(x);
  const y0 = f(x);
  return (t: number) => y0 + slope * (t - x);
}

/** 切线与 x 轴的交点，即下一步迭代值 */
export function tangentRoot(x: number): number {
  const slope = df(x);
  return x - f(x) / slope;
}

export interface NewtonStep {
  /** 迭代序号，从 1 起 */
  n: number;
  /** 迭代值 x_n */
  x: number;
  /** 误差 e_n=|x_n-√2| */
  err: number;
  /** e_n / e_{n-1}²，渐近为常数 1/(2√2) */
  ratio: number;
}

/** 从 x0 起迭代 count 步（不含 x0 自身） */
export function newtonSteps(x0: number, count: number): NewtonStep[] {
  const out: NewtonStep[] = [];
  let x = x0;
  let prevErr = Math.abs(x - ROOT);
  for (let n = 1; n <= count; n += 1) {
    x = newtonStep(x);
    const err = Math.abs(x - ROOT);
    out.push({
      n,
      x,
      err,
      ratio: prevErr > 0 ? err / (prevErr * prevErr) : 0,
    });
    prevErr = err;
  }
  return out;
}

/** 渐近误差常数 f''(x*)/(2f'(x*))=1/(2√2) */
export const ERROR_CONSTANT = 1 / (2 * Math.SQRT2);
