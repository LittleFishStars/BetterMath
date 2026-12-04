/**
 * 拉回映射 —— 纯数学
 *
 * 主角：f : R²(u,v) → R²(x,y)，f(u,v) = (u², uv)（拉回，从目标空间回到源空间）。
 *
 * 1-形式 ω 是「量向量的线性尺子」。要把它搬到 (u,v) 平面上量东西，只有一个
 * 自然的办法：先把向量送过去，再在那边量。
 *
 *     (f*ω)_p (W) = ω_{f(p)} ( df_p W )
 *
 * f 的 Jacobian 是 [[∂x/∂u, ∂x/∂v], [∂y/∂u, ∂y/∂v]] = [[2u, 0], [v, u]]，
 * 于是 dx 拉回成 df 的第一分量、dy 拉回成第二分量：
 *
 *     f*(dx) = 2u du,             f*(dy) = v du + u dv
 *
 * 注意 f*(dx) 里没有 dv 那一项：x = u² 不依赖 v，所以 dx 拉回来只在 du 上有分量。
 * 对具体形式 ω = x dy 有
 *
 *     f*ω = u²(v du + u dv) = u²v du + u³ dv = u² d(uv)
 *
 * ω = x dy 的「核方向」是水平方向（沿水平向量读 0），源空间里对应的核曲线
 * 正是 uv = 常数 —— 因为 y = uv，目标的水平线 y = c 拉回来就是 uv = c。
 *
 * 2-形式同理：dx∧dy 量的是「像里平行四边形的有向面积」，
 * 而 df 把源里的面积按 Jacobian 行列式放大：
 *
 *     f*(dx∧dy) = det(df) du∧dv = 2u² du∧dv
 *
 * 最后，外微分与拉回可交换 —— 两边都只是在「量一量、抵消一下」：
 *
 *     d(f*ω) = f*(dω)
 */

export type V2 = readonly [number, number];

/** 映射 f(u, v) = (u², uv) */
export const mapPoint = (u: number, v: number): V2 => [u * u, u * v];

/**
 * df_p 作用在源空间向量 W 上。
 *   ∂f/∂u = (2u, v),  ∂f/∂v = (0, u)
 */
export const push = (u: number, v: number, w: V2): V2 => [
  2 * u * w[0],
  v * w[0] + u * w[1],
];

/** 偏导 ∂f/∂u 与 ∂f/∂v（按点给出，画箭头用） */
export const dfdu = (u: number, v: number): V2 => [2 * u, v];
export const dfdv = (u: number, _v: number): V2 => [0, u];

/**
 * Jacobian 行列式 det(df) = 2u²。
 * 它恰好在 u = 0 那条线上归零 —— 映射在那里把面积压成 0（源空间被压到一条轴上）。
 */
export const jacobian = (u: number, _v: number): number => 2 * u * u;

/** 退化点：det(df) = 0，即 u = 0 */
export const isDegenerate = (u: number, v: number): boolean =>
  Math.abs(jacobian(u, v)) < 1e-12;

// ── 1-形式 ────────────────────────────────────────────────

export interface OneForm {
  a: number;
  b: number;
}

/** 主角：ω = x dy，即 a = 0、b = x */
export const omegaXdy = (x: number, _y: number): OneForm => ({ a: 0, b: x });

/** 形式吃一个向量 */
export const evaluate = (form: OneForm, w: V2): number => form.a * w[0] + form.b * w[1];

/**
 * 拉回的真谛所在：先把 W 推过去，再在那边量。
 * 这样算出来的东西与「直接代公式」永远一致 —— 它正是定义。
 */
export const pullbackValue = (
  form: (x: number, y: number) => OneForm,
  u: number,
  v: number,
  w: V2,
): number => {
  const [x, y] = mapPoint(u, v);
  return evaluate(form(x, y), push(u, v, w));
};

/** 拉回后的系数 (α, β)：f*ω = α du + β dv */
export interface OneFormCoeffs {
  alpha: number;
  beta: number;
}

/**
 * 拉回：把 ω = a(x,y) dx + b(x,y) dy 换算成 uvi 平面上的系数。
 *
 * 推导只用一条：f*(dx)(W) = d(x∘f)(W) = ∂x/∂u·du + ∂x/∂v·dv。
 *   f*(dx) = 2u du              （x = u²，与 v 无关）
 *   f*(dy) = v du + u dv        （y = uv）
 *
 * 对 ω = x dy（a = 0，b = x = u²）：
 *   f*ω = u²(v du + u dv) = u²v du + u³ dv
 */
export const pullback = (
  form: (x: number, y: number) => OneForm,
  u: number,
  v: number,
): OneFormCoeffs => {
  const [x, y] = mapPoint(u, v);
  const { a, b } = form(x, y);
  const xu = 2 * u;
  const xv = 0; // x = u² 与 v 无关
  const yu = v;
  const yv = u;
  return { alpha: a * xu + b * yu, beta: a * xv + b * yv };
};

/** 主角拉回后的系数：f*ω = u²v du + u³ dv = u² d(uv) */
export const pulledOmega = (u: number, v: number): OneFormCoeffs => ({
  alpha: u * u * v,
  beta: u * u * u,
});

/**
 * 核方向：读数为 0 的方向，即 (β, −α)。
 * 用的是坐标基本身（不依赖任何度量），形式退化时返回零向量。
 */
export const kernelDir = (c: OneFormCoeffs): V2 => {
  const n = Math.hypot(c.alpha, c.beta);
  if (n < 1e-12) return [0, 0];
  return [c.beta / n, -c.alpha / n];
};

// ── 2-形式 ────────────────────────────────────────────────

/** 有向面积：det(v, w) = dx∧dy(v, w) */
export const wedge = (v1: V2, v2: V2): number => v1[0] * v2[1] - v1[1] * v2[0];

/**
 * f*(dx∧dy)(W₁, W₂) = dx∧dy(df W₁, df W₂) = det(df)·du∧dv(W₁, W₂)
 */
export const pullArea = (u: number, v: number, w1: V2, w2: V2): number =>
  jacobian(u, v) * wedge(w1, w2);

/** 直接把两个推前向量叉乘 —— 与上面恒等，用来做「两边都算一遍」的验证 */
export const pushArea = (u: number, v: number, w1: V2, w2: V2): number => {
  const [a, b] = push(u, v, w1);
  const [c, d] = push(u, v, w2);
  return a * d - b * c;
};

// ── 与 d 可交换 ───────────────────────────────────────────

/**
 * 2-形式版本的交换性：d(f*ω) 与 f*(dω) 必须给出同一个 du∧dv 系数。
 *   路线 A：d(α du + β dv) = (∂β/∂u − ∂α/∂v) du∧dv，偏导手算
 *   路线 B：f*(dx∧dy) = det(df) du∧dv
 */
export interface AreaCheck {
  /** 路线 A：d(f*ω) 的 du∧dv 系数 */
  a: number;
  /** 路线 B：f*(dω) 的 du∧dv 系数 */
  b: number;
  /** 两者之差，应为 0 */
  gap: number;
}

export const areaCommuteCheck = (u: number, v: number): AreaCheck => {
  // 路线 A：d(α du + β dv) = (∂β/∂u − ∂α/∂v) du∧dv
  //   α = u²v → ∂α/∂v = u²
  //   β = u³  → ∂β/∂u = 3u²
  //   ⇒ 系数 = 3u² − u² = 2u²
  const alphaV = u * u;
  const betaU = 3 * u * u;
  const a = betaU - alphaV;
  // 路线 B：f*(dω) = f*(dx∧dy) = det(df) du∧dv = 2u² du∧dv
  const b = jacobian(u, v);
  return { a, b, gap: Math.abs(a - b) };
};
// ── 0-形式的交换性（d(f*g) = f*(dg)）─────────────────────

/** 主角的 0-形式：g(x, y) = x + y² */
export const g = (x: number, y: number): number => x + y * y;

/** 它在源空间的拉回：f*g(u, v) = g(f(u, v)) = u² + u²v² */
export const pullF0 = (u: number, v: number): number => {
  const [x, y] = mapPoint(u, v);
  return g(x, y);
};

export interface CommuteCheck {
  /** 路线 A：d(f*g) 的系数 */
  a: OneFormCoeffs;
  /** 路线 B：f*(dg) 的系数 */
  b: OneFormCoeffs;
  /** 两个系数各自之差的最大值，应恒为 0 */
  gap: number;
}

/**
 * 0-形式版本的交换性：两条路线都要算出的 1-形式 f*(dg)。
 *   路线 A：先在源空间求 d(f*g)，直接偏导
 *   路线 B：先在目标空间求 dg = dx + 2y dy，再拉回
 * 两者相等就是 d(f*ω) = f*(dω)。
 */
export const commuteCheck = (u: number, v: number): CommuteCheck => {
  // 路线 A：f*g = u² + u²v²，手算偏导
  const a: OneFormCoeffs = { alpha: 2 * u + 2 * u * v * v, beta: 2 * u * u * v };
  // 路线 B：dg = 1·dx + 2y·dy，再套拉回
  const b = pullback((_x, y) => ({ a: 1, b: 2 * y }), u, v);
  return { a, b, gap: Math.max(Math.abs(a.alpha - b.alpha), Math.abs(a.beta - b.beta)) };
};

// ── 画图用的几何 ──────────────────────────────────────────

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** 把直线 p0 + t·d 裁到矩形框里，返回那一段 */
export function clipLine(p0: V2, d: V2, box: Box): { from: V2; to: V2 } | null {
  let lo = -Infinity;
  let hi = Infinity;

  const cut = (p: number, dd: number, min: number, max: number): boolean => {
    if (Math.abs(dd) < 1e-9) return p >= min && p <= max;
    let t1 = (min - p) / dd;
    let t2 = (max - p) / dd;
    if (t1 > t2) [t1, t2] = [t2, t1];
    lo = Math.max(lo, t1);
    hi = Math.min(hi, t2);
    return lo <= hi;
  };

  if (!cut(p0[0], d[0], box.x0, box.x1)) return null;
  if (!cut(p0[1], d[1], box.y0, box.y1)) return null;
  if (!(hi > lo)) return null;
  return {
    from: [p0[0] + d[0] * lo, p0[1] + d[1] * lo],
    to: [p0[0] + d[0] * hi, p0[1] + d[1] * hi],
  };
}

/**
 * 源平面上读数为 0 的那些曲线（核曲线）。
 *
 * 因为 f*ω = u² d(uv)，核方向积分出来正是 uv = 常数 ——
 * 也就是「像里的水平线 y = c 拉回源空间」的样子（y = uv）。
 * c = 0 时零值集是两条坐标轴。
 *
 * uv = c 在框里可能被截成好几段（u 靠近 0 时 |v| 超出框），所以要按连续段输出，
 * 不能连成一条横跨 u = 0 的折线。
 */
export function kernelCurves(c: number, box: Box, steps = 160): V2[][] {
  if (Math.abs(c) < 1e-12) {
    // uv = 0：两条坐标轴
    return [
      [
        [box.x0, 0],
        [box.x1, 0],
      ],
      [
        [0, box.y0],
        [0, box.y1],
      ],
    ];
  }

  const out: V2[][] = [];
  // u 从 0 往两边走；u 靠近 0 时 |v| = |c/u| 会冲出框，于是自然断成几段
  const branches: readonly (readonly [number, number])[] = [
    [0, box.x1],
    [0, box.x0],
  ];
  for (const [from, to] of branches) {
    let run: V2[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = from + ((to - from) * i) / steps;
      if (Math.abs(u) < 1e-9) continue;
      const v = c / u;
      if (v < box.y0 - 1e-9 || v > box.y1 + 1e-9) {
        if (run.length > 1) out.push(run);
        run = [];
        continue;
      }
      run.push([u, v]);
    }
    if (run.length > 1) out.push(run);
  }
  return out;
}

/** 平行四边形的四个角：base + 0, a, a+b, b */
export const parallelogram = (base: V2, a: V2, b: V2): V2[] => [
  base,
  [base[0] + a[0], base[1] + a[1]],
  [base[0] + a[0] + b[0], base[1] + a[1] + b[1]],
  [base[0] + b[0], base[1] + b[1]],
];

/** 演示 2-形式拉回的两个向量（源空间里的面积元） */
export const AREA_W1: V2 = [0.9, 0.2];
export const AREA_W2: V2 = [-0.3, 0.8];

export interface AreaFigure {
  /** 源空间里以 p 为基点的平行四边形四角 */
  source: V2[];
  /** 目标空间里以 f(p) 为基点的像 */
  target: V2[];
  /** 源空间里的有向面积 du∧dv */
  sourceArea: number;
  /** 目标空间里的有向面积 dx∧dy */
  targetArea: number;
  /** 两者之比，应等于 det(df) */
  ratio: number;
}

/** 面积元的「源 / 像」对照：df 把面积按 det(df) 放大 */
export const areaFigure = (u: number, v: number): AreaFigure => {
  const base: V2 = [u, v];
  const q = mapPoint(u, v);
  const d1 = push(u, v, AREA_W1);
  const d2 = push(u, v, AREA_W2);
  return {
    source: parallelogram(base, AREA_W1, AREA_W2),
    target: parallelogram(q, d1, d2),
    sourceArea: wedge(AREA_W1, AREA_W2),
    targetArea: wedge(d1, d2),
    ratio: jacobian(u, v),
  };
};

/** 数字格式化（读数用）：去掉多余的 0 */
export const fmt = (value: number, digits = 2): string => {
  if (!Number.isFinite(value)) return '—';
  const text = value.toFixed(digits);
  return text.includes('.') ? text.replace(/\.?0+$/, '') || '0' : text;
};
