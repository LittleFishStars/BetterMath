/**
 * 外微分 · 纯数学（不碰 DOM）
 *
 * 主角：平面 ℝ² 上的函数
 *   f(x,y) = ½xy + x + ½y = ½(x+1)(y+2) − 1
 * 它的偏导是
 *   f_x  = ½y + 1
 *   f_y  = ½x + ½
 *   f_xy = ∂(f_x)/∂y = ½
 *   f_yx = ∂(f_y)/∂x = ½      ← 两个混合偏导相等，是 d² = 0 的全部内容
 *
 * 探针点 P = (1, 2)：f(P) = 3，f_x(P) = 2，f_y(P) = 1，|∇f| = √5 ≈ 2.236。
 *
 * 等高线：f = c ⟺ (x+1)(y+2) = 2c + 2，是一族以 (−1, −2) 为中心的双曲线；
 * c = −1 时退化成两条直线 x = −1 与 y = −2（鞍点所在）。
 *
 * 坐标卡 B（讲不变性用）：p = x，q = y + c·x²，逆变换 x = p、y = q − c·p²。
 *   f_p = f_x − 2cp·f_y，   f_q = f_y
 * 向量 v = (v_x, v_y) 在 B 卡下的分量是 (v_x, 2cp·v_x + v_y)。
 * 于是
 *   df(v) = f_p·v_x + f_q·(2cp·v_x + v_y) = f_x·v_x + f_y·v_y
 * 与 c 无关 —— 这就是 d 的不变性。
 *
 * 一般 1-形式 ω = x²y dx + xy² dy：
 *   Q_x = y²，P_y = x² ⟹ dω = (Q_x − P_y) dx∧dy = (y² − x²) dx∧dy
 * 在 P 处是 4 − 1 = 3 ≠ 0。换成 ω = df，系数是 f_yx − f_xy = ½ − ½ = 0。
 *
 * 最后是 d² = 0 的「边界版」：1-形式绕矩形一圈的积分
 *   ∮ω = ∫底 P dx + ∫右 Q dy − ∫顶 P dx − ∫左 Q dy
 * 对 ω = df 恰好抵消成 0 —— 「边界的边界为空」在平面上就是这个恒等式。
 */

export type V2 = readonly [number, number];

/** 探针点 P = (1, 2) */
export const PROBE: V2 = [1, 2];

/** f(x,y) = ½xy + x + ½y */
export const F = (x: number, y: number): number => 0.5 * x * y + x + 0.5 * y;

/** f_x = ½y + 1 */
export const F_X = (_x: number, y: number): number => 0.5 * y + 1;

/** f_y = ½x + ½ */
export const F_Y = (x: number, _y: number): number => 0.5 * x + 0.5;

/** f_xy = ∂(f_x)/∂y = ½ */
export const F_XY = 0.5;

/** f_yx = ∂(f_y)/∂x = ½ */
export const F_YX = 0.5;

/** 一般 1-形式 ω = x²y dx + xy² dy 的系数 P（不是任何函数的偏导） */
export const OMEGA_P = (x: number, y: number): number => x * x * y;

/** 一般 1-形式 ω = x²y dx + xy² dy 的系数 Q */
export const OMEGA_Q = (x: number, y: number): number => x * y * y;

/** 一般 1-形式 ω 的 d 的系数：Q_x − P_y = y² − x² */
export const D_OMEGA = (x: number, y: number): number => y * y - x * x;

/** 坐标卡 B（p = x，q = y + c x²）下 df 的第一个分量：f_p = f_x − 2cp·f_y */
export const DF_P = (x: number, y: number, c: number): number =>
  F_X(x, y) - 2 * c * x * F_Y(x, y);

/** 坐标卡 B 下 df 的第二个分量：f_q = f_y */
export const DF_Q = (x: number, y: number): number => F_Y(x, y);

/** 向量 (a, b)（A 卡）在 B 卡下的分量：(a, 2c·x·a + b) */
export const VEC_B = (a: number, b: number, x: number, c: number): V2 => [
  a,
  2 * c * x * a + b,
];

/** 方向角 θ 对应的单位向量 */
export const dirOf = (theta: number): V2 => [Math.cos(theta), Math.sin(theta)];

/**
 * f = c 的等高线（分段折线）。
 *
 * f = c ⟺ (x+1)(y+2) = 2c + 2 ⟺ y = (2c+2)/(x+1) − 2。
 * c = −1 时 k = 0，退化成两条直线（x = −1 与 y = −2）。
 */
export function levelSegments(
  c: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  steps = 420,
): V2[][] {
  const k = 2 * c + 2;
  const segs: V2[][] = [];

  if (Math.abs(k) < 1e-12) {
    if (yMin <= -2 && yMax >= -2) segs.push([[xMin, -2], [xMax, -2]]);
    if (xMin <= -1 && xMax >= -1) segs.push([[-1, yMin], [-1, yMax]]);
    return segs;
  }

  let run: V2[] = [];
  const flush = (): void => {
    if (run.length > 1) segs.push(run);
    run = [];
  };
  for (let i = 0; i <= steps; i += 1) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const den = x + 1;
    if (Math.abs(den) < 1e-6) {
      flush();
      continue;
    }
    const y = k / den - 2;
    if (y >= yMin && y <= yMax) run.push([x, y]);
    else flush();
  }
  flush();
  return segs;
}

/**
 * 系数场 y² − x² = k 的等值线（双曲线）。
 *
 * y = ±√(x² + k)。k = 0 时退化成两条对角线 y = ±x —— 那是 dω 的零线。
 */
export function coefLevelSegments(
  k: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  steps = 280,
): V2[][] {
  const segs: V2[][] = [];
  const runs: V2[][] = [[], []];
  const flush = (branch: number): void => {
    if (runs[branch].length > 1) segs.push(runs[branch]);
    runs[branch] = [];
  };

  for (let i = 0; i <= steps; i += 1) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const disc = x * x + k;
    if (disc < 0) {
      flush(0);
      flush(1);
      continue;
    }
    const r = Math.sqrt(disc);
    const ys = [r, -r];
    for (let branch = 0; branch < 2; branch += 1) {
      const y = ys[branch];
      if (y >= yMin && y <= yMax) runs[branch].push([x, y]);
      else flush(branch);
    }
  }
  flush(0);
  flush(1);
  return segs;
}

/**
 * 坐标卡 B 里 q = const 的那一条：y = q − c·x²。
 *
 * c = 0 时它就是水平直线；c ≠ 0 时被「掰弯」—— 这正是换卡看得见的地方。
 */
export function parabolaSegments(
  q: number,
  c: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  steps = 200,
): V2[][] {
  const segs: V2[][] = [];
  let run: V2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const y = q - c * x * x;
    if (y >= yMin && y <= yMax) {
      run.push([x, y]);
    } else if (run.length > 1) {
      segs.push(run);
      run = [];
    } else {
      run = [];
    }
  }
  if (run.length > 1) segs.push(run);
  return segs;
}

/* ── 数值验证 ───────────────────────────────────────────── */

/** 数值差分检验用的步长 */
export const NUM_H = 0.01;

/** 增量法与差分法的步长 */
export const TINY_H = 0.001;

/**
 * 混合差分：用四点差商数值地检验混合偏导 f_xy。
 *
 * 解析值 f_xy = ½ 应当被这个数值逼出来 —— 页面上的读数就是它。
 */
export function mixedDifference(
  f: (x: number, y: number) => number,
  x: number,
  y: number,
  h: number,
): number {
  return (f(x + h, y + h) - f(x + h, y) - f(x, y + h) + f(x, y)) / (h * h);
}

/** 沿方向 v 走一小步后，f 的相对增量率：(f(P+hv) − f(P))/h → df(v) */
export function dfvByIncrement(p: V2, v: V2, h: number): number {
  return (F(p[0] + h * v[0], p[1] + h * v[1]) - F(p[0], p[1])) / h;
}

/**
 * f 在坐标卡 B 下的表达：fB(p, q) = f(p, q − c·p²)。
 *
 * 用它做**独立**的数值验证：在 B 卡里用中心差分算 f_p、f_q，
 * 再与解析值 DF_P、DF_Q 比对 —— 两条路给出同一个数，才敢写「d 不变」。
 */
export function fInB(p: number, q: number, c: number): number {
  return F(p, q - c * p * p);
}

/**
 * 在坐标卡 B 里数值地算 df(v)：中心差分求 f_p、f_q，再与 v 的 B 分量作内积。
 */
export function dfvInB(
  p: number,
  q: number,
  c: number,
  v: V2,
  h: number,
): number {
  const fp = (fInB(p + h, q, c) - fInB(p - h, q, c)) / (2 * h);
  const fq = (fInB(p, q + h, c) - fInB(p, q - h, c)) / (2 * h);
  const vb = VEC_B(v[0], v[1], p, c);
  return fp * vb[0] + fq * vb[1];
}

/** 复化 Simpson 积分：∫_{a}^{b} g(t) dt */
export function simpson(g: (t: number) => number, a: number, b: number, n = 400): number {
  const steps = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / steps;
  let sum = g(a) + g(b);
  for (let i = 1; i < steps; i += 1) {
    sum += g(a + i * h) * (i % 2 === 0 ? 2 : 4);
  }
  return (sum * h) / 3;
}

/** 一条 1-形式绕矩形一圈的四段积分与总和 */
export interface RectIntegral {
  /** 底边：沿 +x 的 ∫P dx */
  readonly bottom: number;
  /** 右边：沿 +y 的 ∫Q dy */
  readonly right: number;
  /** 顶边：沿 −x 的 −∫P dx */
  readonly top: number;
  /** 左边：沿 −y 的 −∫Q dy */
  readonly left: number;
  /** 四段之和 = ∮ω */
  readonly sum: number;
}

/**
 * 1-形式 ω = P dx + Q dy 绕矩形 [x0,x1]×[y0,y1]（逆时针）一圈的积分。
 *
 *   ∮ω = ∫底 P dx + ∫右 Q dy − ∫顶 P dx − ∫左 Q dy
 *
 * 对 ω = df（P = f_x、Q = f_y），四段恰好首尾相接抵消成 0 ——
 * 这就是 d² = 0 的「边界的边界为空」版本，也是 Stokes 定理的起点。
 */
export function rectIntegral(
  P: (x: number, y: number) => number,
  Q: (x: number, y: number) => number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  n = 400,
): RectIntegral {
  const bottom = simpson((x) => P(x, y0), x0, x1, n);
  const right = simpson((y) => Q(x1, y), y0, y1, n);
  const top = -simpson((x) => P(x, y1), x0, x1, n);
  const left = -simpson((y) => Q(x0, y), y0, y1, n);
  return { bottom, right, top, left, sum: bottom + right + top + left };
}
