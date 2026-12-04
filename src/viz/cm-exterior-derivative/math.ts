/**
 * 外微分与 d²=0 —— 纯数学
 *
 * 主角是平面上的三样东西（k = 0, 1, 2）：
 *   0-形式  f                 —— 一个函数
 *   1-形式  P dx + Q dy       —— 两个函数 P、Q
 *   2-形式  R dx∧dy           —— 一个函数 R
 *
 * 外微分 d 把阶数加一，坐标公式是：
 *   d f = f_x dx + f_y dy
 *   d ω = (Q_x − P_y) dx∧dy
 *   d η = 0                       （平面上再往上没有位置）
 *
 * 而 d(d f) 的系数是 Q_x − P_y = f_{yx} − f_{xy} —— 混合偏导可交换，
 * 所以恒等于 0。这就是 d² = 0 在平面上的全部内容，
 * 也是「边界的边界为空」在微积分里的版本。
 *
 * 全页只用一个多项式做数值验证，图上画的与面板读的是同一组函数：
 *   f      = 2x²y + xy − y²
 *   d f    = (4xy + y) dx + (2x² + x − 2y) dy
 *   d d f  = (4x + 1 − 4x − 1) dx∧dy = 0
 */

export type V2 = readonly [number, number];

/** 0-形式：一个二元函数 */
export type ZeroForm = (x: number, y: number) => number;

/** 1-形式：ω = P dx + Q dy，P、Q 是函数 */
export interface OneForm {
  readonly P: ZeroForm;
  readonly Q: ZeroForm;
  /**
   * 可选的解析偏导。给了就用它算 dω 的系数，不给就退到中心差分。
   *
   * 为什么需要这条快捷路：数值差分会把 Q_x − P_y 算成 1e-11 量级的噪声，
   * 而这两项本来就是同一个函数 —— d² = 0 应当精确成立，不该靠四舍五入。
   */
  readonly dQdx?: ZeroForm;
  readonly dPdy?: ZeroForm;
}

/** 2-形式：η = R dx∧dy，R 是一个函数 */
export interface TwoForm {
  readonly R: ZeroForm;
}

/** 主角：f(x, y) = 2x²y + xy − y² */
export const F: ZeroForm = (x, y) => 2 * x * x * y + x * y - y * y;

/** f 的偏导 f_x = 4xy + y */
export const F_X: ZeroForm = (x, y) => 4 * x * y + y;

/** f 的偏导 f_y = 2x² + x − 2y */
export const F_Y: ZeroForm = (x, y) => 2 * x * x + x - 2 * y;

/** f_xy = f_yx = 4x + 1（两个混合偏导其实是同一个函数，与 y 无关） */
export const F_XY: ZeroForm = (x) => 4 * x + 1;

/** 数值求偏导用的步长 */
const H = 1e-5;

/** 沿 x 方向的中心差分 */
export const dx = (g: ZeroForm, x: number, y: number): number => (g(x + H, y) - g(x - H, y)) / (2 * H);

/** 沿 y 方向的中心差分 */
export const dy = (g: ZeroForm, x: number, y: number): number => (g(x, y + H) - g(x, y - H)) / (2 * H);

/** d：0-形式 → 1-形式。坐标公式 d f = f_x dx + f_y dy */
export const dZero = (f: ZeroForm): OneForm => ({
  P: (x, y) => dx(f, x, y),
  Q: (x, y) => dy(f, x, y),
});

/**
 * 主角的 1-形式：df = (4xy+y) dx + (2x²+x−2y) dy。
 *
 * 系数与偏导都写成解析式：Q_x = P_y = 4x+1，于是 dω 的系数在浮点数下
 * 也**恰好**是 0，不是「大约 0」。
 */
export const DF: OneForm = {
  P: F_X,
  Q: F_Y,
  dQdx: F_XY,
  dPdy: F_XY,
};

/**
 * d：1-形式 → 2-形式。坐标公式 d ω = (Q_x − P_y) dx∧dy。
 *
 * 有解析偏导就用解析的（主角 DF 就是这种情形，结果精确为 0）；
 * 否则退回中心差分。
 */
export const dOne = (w: OneForm): TwoForm => ({
  R:
    w.dQdx && w.dPdy
      ? (x, y) => w.dQdx!(x, y) - w.dPdy!(x, y)
      : (x, y) => dx(w.Q, x, y) - dy(w.P, x, y),
});

/** 主角的 2-形式：d(df) = 0 · dx∧dy */
export const DDF: TwoForm = dOne(DF);

/** 任意 0-形式的 d²（测试用：应当处处为 0） */
export const dSquared = (f: ZeroForm): TwoForm => dOne(dZero(f));

/** 在一点处把 1-形式吃成一个数：ω(v) = P v_x + Q v_y */
export const evalOne = (w: OneForm, x: number, y: number, v: V2): number =>
  w.P(x, y) * v[0] + w.Q(x, y) * v[1];

/** 在一点处把 2-形式吃成有向面积：η(v, u) = R·det(v, u) */
export const evalTwo = (eta: TwoForm, x: number, y: number, v: V2, u: V2): number =>
  eta.R(x, y) * (v[0] * u[1] - v[1] * u[0]);

/** 有向面积 det(v, w) */
export const det = (v: V2, w: V2): number => v[0] * w[1] - v[1] * w[0];

/** 平面区域 */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** 画面用的矩形区域 */
export const BOX: Box = { x0: -2.2, x1: 2.2, y0: -1.8, y1: 1.8 };

/** 采样网格 */
export interface Grid {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  cols: number;
  rows: number;
}

/** 网格顶点的坐标 */
export function gridPoint(grid: Grid, c: number, r: number): V2 {
  return [
    grid.x0 + ((grid.x1 - grid.x0) * c) / grid.cols,
    grid.y0 + ((grid.y1 - grid.y0) * r) / grid.rows,
  ];
}

/** 把网格上的取值拍平成一维数组（行优先，第 r 行第 c 列） */
export function sampleGrid(f: ZeroForm, grid: Grid): number[] {
  const out: number[] = [];
  for (let r = 0; r <= grid.rows; r += 1) {
    for (let c = 0; c <= grid.cols; c += 1) {
      const [x, y] = gridPoint(grid, c, r);
      out.push(f(x, y));
    }
  }
  return out;
}

/** 网格值的范围 */
export function valueRange(values: readonly number[]): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!Number.isFinite(min)) return { min: 0, max: 1 };
  return { min, max };
}

/** 把值归一化到 0..1；恒定场返回 0.5 */
export const normalize = (v: number, min: number, max: number): number =>
  max - min < 1e-9 ? 0.5 : (v - min) / (max - min);

/**
 * 等高线 f = c 在网格上的线段（marching squares）。
 *
 * 为什么不直接拉直线：$f$ 是二次的，等值线是双曲线弧，取「中心处梯度方向」
 * 拉一条直线只是切线，和对角会比真等高线差出好几个像素 ——
 * 画错等高线比不画更糟。这里逐格求交点再连段，几何上是准的。
 */
export function contourSegments(f: ZeroForm, c: number, grid: Grid): Array<readonly [V2, V2]> {
  const out: Array<readonly [V2, V2]> = [];
  const v: number[] = [0, 0, 0, 0];
  for (let r = 0; r < grid.rows; r += 1) {
    for (let col = 0; col < grid.cols; col += 1) {
      const p00 = gridPoint(grid, col, r);
      const p10 = gridPoint(grid, col + 1, r);
      const p11 = gridPoint(grid, col + 1, r + 1);
      const p01 = gridPoint(grid, col, r + 1);
      v[0] = f(p00[0], p00[1]) - c;
      v[1] = f(p10[0], p10[1]) - c;
      v[2] = f(p11[0], p11[1]) - c;
      v[3] = f(p01[0], p01[1]) - c;

      const corners: readonly V2[] = [p00, p10, p11, p01];
      const hits: V2[] = [];
      for (let i = 0; i < 4; i += 1) {
        const j = (i + 1) % 4;
        const a = v[i];
        const b = v[j];
        if (a === 0 && b === 0) continue;
        if (a * b > 0) continue;
        const t = Math.abs(a - b) < 1e-12 ? 0.5 : a / (a - b);
        const pa = corners[i];
        const pb = corners[j];
        hits.push([pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t]);
      }
      // 两个交点连一段；四个交点（鞍点）按相邻两两连，视觉上足够
      for (let i = 0; i + 1 < hits.length; i += 2) out.push([hits[i], hits[i + 1]]);
    }
  }
  return out;
}

/** 一族等值线 */
export function contours(f: ZeroForm, grid: Grid, step: number, count: number): Array<Array<readonly [V2, V2]>> {
  const out: Array<Array<readonly [V2, V2]>> = [];
  for (let k = -count; k <= count; k += 1) out.push(contourSegments(f, k * step, grid));
  return out;
}

/** 取整到 digits 位小数，去掉 −0 */
export const round = (v: number, digits = 2): number => {
  const k = 10 ** digits;
  const r = Math.round(v * k) / k;
  return Object.is(r, -0) ? 0 : r;
};

/** 显示用：小量直接写 0，免得出现 1e-11 这类噪声 */
export const show = (v: number, digits = 2): string =>
  Math.abs(v) < 10 ** -(digits + 1) ? '0' : round(v, digits).toFixed(digits);

/** 1-形式两个系数的解析式（图上标注与面板都用它） */
export const DF_P = '4xy+y';
export const DF_Q = '2x²+x−2y';

/** 面板里做数值核对的探针点 */
export const PROBE: V2 = [0.7, -0.5];

/** 一条 f → df → d²f 的数值链 */
export interface ChainValues {
  f: number;
  fx: number;
  fy: number;
  qx: number;
  py: number;
  ddf: number;
}

/** 在一点处把整条链算一遍 */
export function chainAt(x: number, y: number): ChainValues {
  return {
    f: F(x, y),
    fx: F_X(x, y),
    fy: F_Y(x, y),
    qx: F_XY(x, y),
    py: F_XY(x, y),
    ddf: DDF.R(x, y),
  };
}
