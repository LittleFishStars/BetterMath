/**
 * 线性方程组的解的结构 · 纯数学（不碰 DOM）
 *
 * n 阶线性齐次方程
 *   y^(n) + p_{n-1}(x) y^(n-1) + … + p_0(x) y = 0
 * 的所有解构成一个 **n 维**线性空间：
 *   · 叠加原理：两解之和、常数倍仍是解（线性）；
 *   · 取一组 n 个线性无关的基解 y_1,…,y_n，通解 y = c_1 y_1 + … + c_n y_n；
 *   · 初值 (y(x_0), y'(x_0), …, y^(n-1)(x_0)) 是 n 个数，恰好唯一确定 c_1,…,c_n。
 *
 * 本页取 n = 2 的 y'' + y = 0：
 *   基解 cos x、sin x，通解 y = c_1 cos x + c_2 sin x，
 *   而 c_1 = y(0)、c_2 = y'(0) —— 参数个数 = 初始条件个数 = 解空间维数。
 */

/** 二参数解 y = c1·cos x + c2·sin x */
export function combo(c1: number, c2: number, x: number): number {
  return c1 * Math.cos(x) + c2 * Math.sin(x);
}

/** 一阶导 y' = −c1·sin x + c2·cos x */
export function comboDerivative(c1: number, c2: number, x: number): number {
  return -c1 * Math.sin(x) + c2 * Math.cos(x);
}

/** 验证初值：y(0) = c1，y'(0) = c2 */
export function initialData(c1: number, c2: number): { y0: number; dy0: number } {
  return { y0: c1, dy0: c2 };
}

/**
 * 由初值 (y0, y0') 解出系数 c1、c2。
 * 依据：y = c1 cos x + c2 sin x，整数在 0 处 y(0)=c1、y'(0)=c2。
 */
export function coefficientsFromInitial(y0: number, dy0: number): { c1: number; c2: number } {
  return { c1: y0, c2: dy0 };
}

/** 二阶齐次线性方程的判别：两解线性无关 ⇔ Wronskian W(x)=y1 y2' − y1' y2 ≠ 0 */
export function wronskian(x: number): number {
  // y1 = cos, y2 = sin：W = cos·cos − (−sin)·sin = cos² + sin² = 1
  void x;
  return Math.cos(x) ** 2 + Math.sin(x) ** 2;
}

/** 一组通解族的系数网格，供画「一族解」 */
export function coefficientGrid(steps = 5, span = 1.6): Array<{ c1: number; c2: number }> {
  const out: Array<{ c1: number; c2: number }> = [];
  for (let i = 0; i < steps; i += 1) {
    for (let j = 0; j < steps; j += 1) {
      const c1 = -span + (2 * span * i) / (steps - 1);
      const c2 = -span + (2 * span * j) / (steps - 1);
      out.push({ c1, c2 });
    }
  }
  return out;
}

/** 高阶示例：y''' = 0 的基解 1, x, x²（3 维） */
export function cubicZeroSolution(a: number, b: number, c: number, x: number): number {
  return a + b * x + c * x * x;
}
