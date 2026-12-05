/**
 * 一阶方程组与矩阵指数（纯数学，不碰 DOM）
 *
 * 线性自治方程组 x' = A x，初值 x(0) = x₀ 的解是
 *
 *     x(t) = e^{At} x₀,
 *
 * 其中矩阵指数按幂级数定义，和标量一样收敛：
 *
 *     e^{At} = I + At + (At)²/2! + …
 *
 * 本页用「一阶方程组 ↔ 二阶方程」这一对来展示三件事：
 *
 *   ① 二阶方程 y'' + p y' + q y = 0 化成一阶方程组
 *        x₁ = y, x₂ = y',  x' = A x,  A = [[0, 1], [−q, −p]]
 *      两个矩阵 A、B 的 e^{At} 给出同一条解曲线 —— 矩阵指数不是新东西，
 *      只是把「解方程」写成了「乘一个矩阵」。
 *
 *   ② 级数逐项累加。取 A = [[0,−1],[1,0]]（旋转矩阵的生成元），部分和
 *
 *        S_N(t) = Σ_{k≤N} (At)^k/k!  →  [[cos t, −sin t], [sin t, cos t]]
 *
 *      偶数项落在对角线上（cos 的泰勒级数），奇数项落在反对角线上（sin），
 *      这是「实矩阵却转出圆」的原因：特征值 ±i。
 *
 *   ③ 特征值决定形态：
 *        实且异号（−1, 2）  鞍点，两个方向一个放大一个收缩；
 *        实且同号负（−1, −2）节点，两条方向都收回原点；
 *        共轭纯虚（±2i）     中心，轨道是闭合的椭圆；
 *        共轭带实部（−0.4±2i）焦点，一边转一边缩进原点。
 *
 * 所有数值都写成解析式，不依赖数值积分 —— 拖动进度条时每帧结果一致。
 */

export type Vec = readonly [number, number];

/** 2×2 矩阵，行优先 */
export type Mat = readonly [readonly [number, number], readonly [number, number]];

/** A x */
export function apply(m: Mat, v: Vec): Vec {
  return [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
}

/** 两个二阶方程对应的矩阵：y'' + p y' + q y = 0 → [[0,1],[−q,−p]] */
export function companionMatrix(p: number, q: number): Mat {
  return [
    [0, 1],
    [-q, -p],
  ];
}

/**
 * 二阶常系数方程 y'' + p y' + q y = 0 的基本解（判别式 Δ = p² − 4q）。
 *
 *   Δ > 0：两个相异实根 r± = (−p ± √Δ)/2，
 *          y = C₁e^{r₁t} + C₂e^{r₂t}，C₁ = (v₀ − r₂y₀)/(r₁ − r₂)，C₂ = (r₁y₀ − v₀)/(r₁ − r₂)
 *   Δ = 0：重根 r = −p/2，y = e^{rt}(y₀ + (v₀ − r y₀) t)
 *   Δ < 0：α = −p/2，ω = √(−Δ)/2，
 *          y = e^{αt}(y₀ cos ωt + ((v₀ − α y₀)/ω) sin ωt)
 */
export function secondOrderSolution(
  p: number,
  q: number,
  t: number,
  y0: number,
  v0: number,
): { y: number; v: number } {
  const disc = p * p - 4 * q;
  if (disc > 1e-12) {
    const root = Math.sqrt(disc);
    const r1 = (-p + root) / 2;
    const r2 = (-p - root) / 2;
    const e1 = Math.exp(r1 * t);
    const e2 = Math.exp(r2 * t);
    // y(t) = C₁ e^{r₁t} + C₂ e^{r₂t}，由 y(0)=y₀、y'(0)=v₀ 定系数：
    //   C₁ = (v₀ − r₂ y₀)/(r₁ − r₂)，  C₂ = (r₁ y₀ − v₀)/(r₁ − r₂)
    const k1 = 1 / (r1 - r2);
    const c1 = (v0 - r2 * y0) * k1;
    const c2 = (r1 * y0 - v0) * k1;
    const y = c1 * e1 + c2 * e2;
    const v = r1 * c1 * e1 + r2 * c2 * e2;
    return { y, v };
  }
  if (Math.abs(disc) <= 1e-12) {
    const r = -p / 2;
    const e = Math.exp(r * t);
    const c = v0 - r * y0;
    return { y: e * (y0 + c * t), v: e * (c + r * (y0 + c * t)) };
  }
  const alpha = -p / 2;
  const omega = Math.sqrt(-disc) / 2;
  const e = Math.exp(alpha * t);
  const c = (v0 - alpha * y0) / omega;
  const y = e * (y0 * Math.cos(omega * t) + c * Math.sin(omega * t));
  const v =
    alpha * e * (y0 * Math.cos(omega * t) + c * Math.sin(omega * t)) +
    e * (-y0 * omega * Math.sin(omega * t) + c * omega * Math.cos(omega * t));
  return { y, v };
}

/** e^{At} 的解析式（只用本页用到的四种标准型） */
export function matrixExponential(m: Mat, t: number): Mat {
  const [a, b] = m[0];
  const [c, d] = m[1];
  const tr = a + d;
  const det = a * d - b * c;
  const disc = tr * tr - 4 * det;

  if (disc > 1e-12) {
    const root = Math.sqrt(disc);
    const r1 = (tr + root) / 2;
    const r2 = (tr - root) / 2;
    const e1 = Math.exp(r1 * t);
    const e2 = Math.exp(r2 * t);
    // 投影分解：A = r₁P₁ + r₂P₂，e^{At} = e^{r₁t}P₁ + e^{r₂t}P₂
    //   P₁ = (A − r₂I)/(r₁ − r₂)，  P₂ = (A − r₁I)/(r₂ − r₁)
    const k1 = 1 / (r1 - r2);
    const k2 = -k1;
    return [
      [e1 * k1 * (a - r2) + e2 * k2 * (a - r1), e1 * k1 * b + e2 * k2 * b],
      [e1 * k1 * c + e2 * k2 * c, e1 * k1 * (d - r2) + e2 * k2 * (d - r1)],
    ];
  }

  if (Math.abs(disc) <= 1e-12) {
    const r = tr / 2;
    const e = Math.exp(r * t);
    const n = [
      [a - r, b],
      [c, d - r],
    ] as const;
    return [
      [e * (1 + n[0][0] * t), e * n[0][1] * t],
      [e * n[1][0] * t, e * (1 + n[1][1] * t)],
    ];
  }

  // 复特征值：tr = 2α，ω² = det − α²
  const alpha = tr / 2;
  const omega = Math.sqrt(det - alpha * alpha);
  const e = Math.exp(alpha * t);
  const cs = Math.cos(omega * t);
  const sn = Math.sin(omega * t);
  // e^{At} = e^{αt}( cos ωt · I + (sin ωt / ω)(A − αI) )
  const k = sn / omega;
  const n = [
    [a - alpha, b],
    [c, d - alpha],
  ] as const;
  return [
    [e * (cs + k * n[0][0]), e * k * n[0][1]],
    [e * k * n[1][0], e * (cs + k * n[1][1])],
  ];
}

/** 幂级数的第 k 项 (At)^k / k! */
export function seriesTerm(m: Mat, t: number, k: number): Mat {
  let power: Mat = [
    [1, 0],
    [0, 1],
  ];
  for (let i = 0; i < k; i += 1) power = multiply(power, m);
  let scale = 1;
  for (let i = 2; i <= k; i += 1) scale *= i;
  const f = t ** k / scale;
  return [
    [power[0][0] * f, power[0][1] * f],
    [power[1][0] * f, power[1][1] * f],
  ];
}

export function multiply(a: Mat, b: Mat): Mat {
  return [
    [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
    [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
  ];
}

/** 前 n 项部分和（k = 0 … n） */
export function partialSum(m: Mat, t: number, n: number): Mat {
  let acc: Mat = [
    [0, 0],
    [0, 0],
  ];
  for (let k = 0; k <= n; k += 1) {
    const term = seriesTerm(m, t, k);
    acc = [
      [acc[0][0] + term[0][0], acc[0][1] + term[0][1]],
      [acc[1][0] + term[1][0], acc[1][1] + term[1][1]],
    ];
  }
  return acc;
}

/** 旋转型矩阵 A = [[0,−ω],[ω,0]]，它的 e^{At} 是旋转 ωt */
export function rotationMatrix(omega: number): Mat {
  return [
    [0, -omega],
    [omega, 0],
  ];
}

/** 部分和与真值的最大偏差（误差，面板上用暖色显示） */
export function seriesError(m: Mat, t: number, n: number): number {
  const exact = matrixExponential(m, t);
  const approx = partialSum(m, t, n);
  let worst = 0;
  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      worst = Math.max(worst, Math.abs(exact[i][j] - approx[i][j]));
    }
  }
  return worst;
}

/* ───────────────────── 特征值 → 相图形态 ───────────────────── */

export type ShapeKind = 'saddle' | 'node' | 'center' | 'focus';

export interface ShapeSpec {
  key: ShapeKind;
  name: string;
  /** 两个特征值（实根写死两个数；复根写成 α ± ωi） */
  eigen: string;
  /** 矩阵 */
  matrix: Mat;
  /** 一句话说明 */
  note: string;
}

export const SHAPES: readonly ShapeSpec[] = [
  {
    key: 'saddle',
    name: '鞍点',
    eigen: 'λ = 2, −1',
    matrix: [
      [2, 0],
      [0, -1],
    ],
    note: '一个方向放大、一个方向收缩',
  },
  {
    key: 'node',
    name: '稳定节点',
    eigen: 'λ = −1, −2',
    matrix: [
      [-1, 0],
      [0, -2],
    ],
    note: '两条主方向都收进原点',
  },
  {
    key: 'center',
    name: '中心',
    eigen: 'λ = ±2i',
    matrix: [
      [0, -2],
      [2, 0],
    ],
    note: '轨道是闭合椭圆，不散也不收',
  },
  {
    key: 'focus',
    name: '稳定焦点',
    eigen: 'λ = −0.4 ± 2i',
    matrix: [
      [-0.4, -2],
      [2, -0.4],
    ],
    note: '一边转圈一边螺旋收进原点',
  },
];

/** 从初值出发的解析轨道（上面四种矩阵都恰好落在四种标准型里） */
export function orbit(m: Mat, t: number, x0: Vec): Vec {
  return apply(matrixExponential(m, t), x0);
}

/** 采样整条轨道 */
export function orbitPoints(m: Mat, x0: Vec, tMax: number, steps: number): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i <= steps; i += 1) out.push(orbit(m, (tMax * i) / steps, x0));
  return out;
}
