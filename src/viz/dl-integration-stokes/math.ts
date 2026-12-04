/**
 * 外微分式的积分与 Stokes 公式 —— 纯数学（不碰 DOM）
 *
 * 一句话：1-形式在链上积分、2-形式在区域上积分，
 * 而外微分 d 与边界算子 ∂ 互为对偶，所以这两个积分永远相等。
 *
 * 主角（都在 ℝ² 上）：
 *   ω = ½[x²(1+y) − y²] dx + ½(x² + y³) dy
 *   dω = (x − x²/2 + y) dx ∧ dy
 * 区域 c = [0,w] × [0,h]，逆时针定向；∂c 是它的闭合链（四条边首尾相接）。
 *
 * 边界项（逐边解析积分后再相加）：
 *   底边 ∫₀ʷ x²/2 dx   = w³/6
 *   右边 ∫₀ʰ (w²+y³)/2 dy = w²h/2 + h⁴/8
 *   顶边 ∫ʷ⁰ P(x,h) dx = −(1+h)w³/6 + h²w/2
 *   左边 ∫ₕ⁰ y³/2 dy   = −h⁴/8
 * 区域项（重积分）：
 *   ∫₀ʷ∫₀ʰ (x − x²/2 + y) dy dx = w²h/2 − w³h/6 + wh²/2
 * 两式恒等 —— 这就是 Green 公式，也是 ℝ² 上的 Stokes 公式。
 *
 * 选这组 ω 的理由：
 *   · 底边与顶边的密度不互为平移（顶边多了 x²y/4），所以「把链切碎
 *     再求和」是真的在逼近，误差随细分变细而缩小，不会被对消掉；
 *   · dω 的密度含 −x²/2，所以在区域上分格累加同样是一个逼近过程；
 *   · 两边的解析值都干净，相减恒为 0。
 */

export type Vec2 = readonly [number, number];

/** 一阶形式：ω = P(x,y) dx + Q(x,y) dy */
export interface Form1 {
  readonly P: (x: number, y: number) => number;
  readonly Q: (x: number, y: number) => number;
}

/** 二阶形式：σ = g(x,y) dx ∧ dy（面积密度） */
export interface Form2 {
  readonly g: (x: number, y: number) => number;
}

/** 主角：ω = ½[x²(1+y) − y²] dx + ½(x² + y³) dy */
export const OMEGA: Form1 = {
  P: (x, y) => (x * x * (1 + y) - y * y) / 2,
  Q: (x, y) => (x * x + y * y * y) / 2,
};

/** dω = (x − x²/2 + y) dx ∧ dy */
export const D_OMEGA: Form2 = {
  g: (x, y) => x - (x * x) / 2 + y,
};

/** ω 作用在一个切向量 (dx, dy) 上 */
export function omegaOnVector(form: Form1, x: number, y: number, dx: number, dy: number): number {
  return form.P(x, y) * dx + form.Q(x, y) * dy;
}

/** 链上的一段（一条有向线段） */
export interface ChainEdge {
  readonly from: Vec2;
  readonly to: Vec2;
  /** 中文名：底边 / 右边 / 顶边 / 左边 */
  readonly name: string;
}

/** 矩形的边界链：逆时针，四条边首尾相接 */
export function rectChain(w: number, h: number): ChainEdge[] {
  return [
    { from: [0, 0], to: [w, 0], name: '底边' },
    { from: [w, 0], to: [w, h], name: '右边' },
    { from: [w, h], to: [0, h], name: '顶边' },
    { from: [0, h], to: [0, 0], name: '左边' },
  ];
}

/** 链被切碎后的一个小段 */
export interface ChainPiece {
  /** 属于第几条边（0 起） */
  readonly edge: number;
  /** 全链序号（0 起），累加顺序就是它 */
  readonly index: number;
  readonly from: Vec2;
  readonly to: Vec2;
  readonly mid: Vec2;
  /** 该段的切向量 to − from */
  readonly delta: Vec2;
  /** 该段的贡献：ω(中点) · 切向量（中点法则） */
  readonly value: number;
}

/**
 * 把链按弧长比例切碎成小段。
 *
 * 每条边分到的段数与它的长度成正比（至少 1 段），所以底边与顶边虽然等长，
 * 但中点法则的误差不会被对消 —— 细分越多，总和越接近真值。
 */
export function subdivideChain(chain: readonly ChainEdge[], n: number, form: Form1): ChainPiece[] {
  const lengths = chain.map((edge) => Math.hypot(edge.to[0] - edge.from[0], edge.to[1] - edge.from[1]));
  const total = lengths.reduce((sum, value) => sum + value, 0) || 1;

  const pieces: ChainPiece[] = [];
  let index = 0;

  chain.forEach((edge, edgeIndex) => {
    const count = Math.max(1, Math.round((n * lengths[edgeIndex]) / total));
    for (let k = 0; k < count; k += 1) {
      const t0 = k / count;
      const t1 = (k + 1) / count;
      const from: Vec2 = [
        edge.from[0] + (edge.to[0] - edge.from[0]) * t0,
        edge.from[1] + (edge.to[1] - edge.from[1]) * t0,
      ];
      const to: Vec2 = [
        edge.from[0] + (edge.to[0] - edge.from[0]) * t1,
        edge.from[1] + (edge.to[1] - edge.from[1]) * t1,
      ];
      const mid: Vec2 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      const delta: Vec2 = [to[0] - from[0], to[1] - from[1]];
      pieces.push({
        edge: edgeIndex,
        index,
        from,
        to,
        mid,
        delta,
        value: omegaOnVector(form, mid[0], mid[1], delta[0], delta[1]),
      });
      index += 1;
    }
  });

  return pieces;
}

/** 前 upto 段贡献之和（upto 省略时是全链） */
export function chainSum(pieces: readonly ChainPiece[], upto = pieces.length): number {
  let sum = 0;
  const limit = Math.min(upto, pieces.length);
  for (let i = 0; i < limit; i += 1) sum += pieces[i].value;
  return sum;
}

/** 四条边各自的精确积分：底边、右边、顶边、左边 */
export function edgeIntegrals(w: number, h: number): number[] {
  const bottom = (w * w * w) / 6;
  const right = (w * w * h) / 2 + (h * h * h * h) / 8;
  const top = -((1 + h) * w * w * w) / 6 + (h * h * w) / 2;
  const left = -(h * h * h * h) / 8;
  return [bottom, right, top, left];
}

/** 边界项的精确值：∫_{∂c} ω（四条边逐边解析后相加） */
export function exactBoundaryIntegral(w: number, h: number): number {
  return edgeIntegrals(w, h).reduce((sum, value) => sum + value, 0);
}

/** 区域项的精确值：∫_c dω = ∫₀ʷ∫₀ʰ (x − x²/2 + y) dy dx */
export function exactAreaIntegral(w: number, h: number): number {
  return (w * w * h) / 2 - (w * w * w * h) / 6 + (w * h * h) / 2;
}

/** 区域被分格后的一小块 */
export interface Cell {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly cx: number;
  readonly cy: number;
  readonly area: number;
  /** 该格中心处的密度 g */
  readonly density: number;
}

/** 把矩形分成 nx × ny 小格，按「从下到上、每行从左到右」编号 */
export function cellGrid(w: number, h: number, nx: number, ny: number, form: Form2): Cell[] {
  const dx = w / nx;
  const dy = h / ny;
  const cells: Cell[] = [];

  for (let j = 0; j < ny; j += 1) {
    for (let i = 0; i < nx; i += 1) {
      const x0 = i * dx;
      const y0 = j * dy;
      const x1 = x0 + dx;
      const y1 = y0 + dy;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      cells.push({
        x0,
        y0,
        x1,
        y1,
        cx,
        cy,
        area: dx * dy,
        density: form.g(cx, cy),
      });
    }
  }

  return cells;
}

/** 前 upto 格的「密度 × 面积」之和 */
export function areaSum(cells: readonly Cell[], upto = cells.length): number {
  let sum = 0;
  const limit = Math.min(upto, cells.length);
  for (let i = 0; i < limit; i += 1) sum += cells[i].density * cells[i].area;
  return sum;
}

/** 区域里密度的最大值（用来给格子配色定标） */
export function maxDensity(w: number, h: number, form: Form2): number {
  let max = 0;
  const steps = 24;
  for (let i = 0; i <= steps; i += 1) {
    for (let j = 0; j <= steps; j += 1) {
      const value = form.g((i / steps) * w, (j / steps) * h);
      if (value > max) max = value;
    }
  }
  return max || 1;
}
