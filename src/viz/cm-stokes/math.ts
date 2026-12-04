/**
 * Stokes 定理 —— 纯数学
 *
 * 一句话：区域上的「外微分积分」等于它边界上的「积分」——
 *
 *   ∫_M dω = ∮_∂M ω
 *
 * 牛顿–莱布尼茨、Green、Gauss、Stokes 全都是这一句话的特例，
 * 差别只在 M 的维数、ω 的次数，以及「边界」长什么样。
 *
 * ── 主角：一个具体的区域 + 一个具体的形式 ──────────────────────
 *
 * 区域 D = [−0.8, 0.8] × [−0.6, 0.6]（逆时针为正向）
 * 形式 ω = P dx + Q dy，其中
 *
 *   g(x) = c / (1 + a x²)
 *   P(x, y) = −y·g(x)          Q(x, y) = x·g(x)
 *
 * 于是
 *
 *   dω = (∂Q/∂x − ∂P/∂y) dx∧dy = 2c/(1 + a x²)² dx∧dy
 *
 * ρ 只依赖 x，且在 x = 0 处最大 —— 区域被故意放在原点周围，
 * 这样密度在区域里变化得很厉害，两条路的差别才看得出来。
 *
 * ── 两条路 ──────────────────────────────────────────────────────
 *
 *   · 边界路：把四条边切成 n 段，逐段求和（边中点法）→ ∮_∂D ω
 *   · 区域路（笨办法）：把区域切成 n×n 的格子，每格取中心的 ρ
 *
 * 两者采样点不同，在有限 n 下**对不上**，只有 n → ∞ 才相等。
 *
 * 区域路还有第二种算法（巧办法）：每格拿它左右、上下两条边上的
 * ω 值作差 —— 这正是 dω 的差分写法。此时内部每条边被相邻两格
 * 各记一次、符号相反，逐对相消，剩下的正好是边界上的和，
 * 于是两条路**逐格严格相等**（浮点误差量级 ~1e-16）。
 *
 * 本文件不碰 DOM，只做数学。
 */

export type V2 = readonly [number, number];

/** 矩形区域 */
export interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** 形式 ω 的参数：g(x) = c/(1 + a x²) */
export interface FormParams {
  a: number;
  c: number;
}

/** 主角区域：以原点为中心 */
export const REGION: Rect = { x0: -0.8, x1: 0.8, y0: -0.6, y1: 0.6 };

/** 默认形式参数 */
export const DEFAULT_FORM: FormParams = { a: 2, c: 1 };

/** g(x)：形式在 x 方向的「密度」 */
export const g = (x: number, a: number, c: number): number => c / (1 + a * x * x);

/** P：ω 的 dx 分量 */
export const P = (x: number, y: number, a: number, c: number): number => -y * g(x, a, c);

/** Q：ω 的 dy 分量（只依赖 x） */
export const Q = (x: number, _y: number, a: number, c: number): number => x * g(x, a, c);

/**
 * ρ = ∂Q/∂x − ∂P/∂y：dω 的密度。
 *
 * ∂Q/∂x = g + x·g′ = c(1−a x²)/(1+a x²)²，∂P/∂y = −g，
 * 两者相减恰好回到 2c/(1+a x²)² —— 一个只依赖 x 的驼峰。
 */
export const rho = (x: number, a: number, c: number): number =>
  (2 * c) / Math.pow(1 + a * x * x, 2);

/** ω 对应的向量场 F = (P, Q) */
export const field = (x: number, y: number, a: number, c: number): V2 => [
  P(x, y, a, c),
  Q(x, y, a, c),
];

/** 四条边的名字：逆时针 底 → 右 → 顶 → 左 */
export const EDGE_LABELS = ['底边', '右边', '顶边', '左边'] as const;

export type EdgeIndex = 0 | 1 | 2 | 3;

/** 边界上的一小段 */
export interface EdgeSegment {
  edge: EdgeIndex;
  from: V2;
  to: V2;
  mid: V2;
  /** 这一段对 ∮ω 的贡献 */
  value: number;
}

/**
 * 边界路：把四条边切成 n 段，用边中点法逐段求和。
 * 边界按逆时针定向（底 → 右 → 顶 → 左）。
 */
export function boundarySegments(
  n: number,
  form: FormParams,
  region: Rect,
): EdgeSegment[] {
  const { a, c } = form;
  const { x0, x1, y0, y1 } = region;
  const hx = (x1 - x0) / n;
  const hy = (y1 - y0) / n;
  const out: EdgeSegment[] = [];

  // 底边：x0 → x1，y = y0
  for (let i = 0; i < n; i += 1) {
    const xa = x0 + i * hx;
    const xb = xa + hx;
    const xm = (xa + xb) / 2;
    out.push({ edge: 0, from: [xa, y0], to: [xb, y0], mid: [xm, y0], value: P(xm, y0, a, c) * hx });
  }
  // 右边：y0 → y1，x = x1
  for (let j = 0; j < n; j += 1) {
    const ya = y0 + j * hy;
    const yb = ya + hy;
    const ym = (ya + yb) / 2;
    out.push({ edge: 1, from: [x1, ya], to: [x1, yb], mid: [x1, ym], value: Q(x1, ym, a, c) * hy });
  }
  // 顶边：x1 → x0，y = y1
  for (let i = 0; i < n; i += 1) {
    const xb = x1 - i * hx;
    const xa = xb - hx;
    const xm = (xa + xb) / 2;
    out.push({ edge: 2, from: [xb, y1], to: [xa, y1], mid: [xm, y1], value: -P(xm, y1, a, c) * hx });
  }
  // 左边：y1 → y0，x = x0
  for (let j = 0; j < n; j += 1) {
    const yb = y1 - j * hy;
    const ya = yb - hy;
    const ym = (ya + yb) / 2;
    out.push({ edge: 3, from: [x0, yb], to: [x0, ya], mid: [x0, ym], value: -Q(x0, ym, a, c) * hy });
  }
  return out;
}

/** 边界积分 ∮_∂D ω 的总值 */
export function boundarySum(
  n: number,
  form: FormParams,
  region: Rect,
): number {
  return boundarySegments(n, form, region).reduce((sum, seg) => sum + seg.value, 0);
}

/** 边界积分按四条边拆开（面板上显示「哪条边贡献了多少」） */
export function boundaryParts(
  n: number,
  form: FormParams,
  region: Rect,
): number[] {
  const parts = [0, 0, 0, 0];
  for (const seg of boundarySegments(n, form, region)) parts[seg.edge] += seg.value;
  return parts;
}

/**
 * 区域路（笨办法）：每格取中心的密度 ρ 乘格面积。
 * 与边界积分只在 n→∞ 时相等 —— 两边的采样点根本不是同一批。
 */
export function naiveRegionSum(n: number, form: FormParams, region: Rect): number {
  const { a, c } = form;
  const { x0, x1, y0, y1 } = region;
  const hx = (x1 - x0) / n;
  const hy = (y1 - y0) / n;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const xm = x0 + (i + 0.5) * hx;
    for (let j = 0; j < n; j += 1) {
      sum += rho(xm, a, c) * hx * hy;
    }
  }
  return sum;
}

/**
 * 区域路（巧办法 / 离散 Stokes）：每格取「左右两条边上的 Q 之差」与
 * 「上下两条边上的 P 之差」。
 *
 *   格(i,j) 的贡献 =
 *     [Q(x_{i+1}, y_mid) − Q(x_i,   y_mid)]·Δy
 *   − [P(x_mid, y_{j+1}) − P(x_mid, y_j  )]·Δx
 *
 * 这就是 dω = (∂Q/∂x − ∂P/∂y) dx∧dy 的差分写法。
 * 对 i、j 求和时全部望远镜消去，剩下的正好是四条边上的和 ——
 * 于是它与边界积分**逐格严格相等**（浮点误差量级 ~1e-16）。
 */
export function pairedRegionSum(n: number, form: FormParams, region: Rect): number {
  const { a, c } = form;
  const { x0, x1, y0, y1 } = region;
  const hx = (x1 - x0) / n;
  const hy = (y1 - y0) / n;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const xm = x0 + (i + 0.5) * hx;
    for (let j = 0; j < n; j += 1) {
      const ym = y0 + (j + 0.5) * hy;
      sum +=
        (Q(x0 + (i + 1) * hx, ym, a, c) - Q(x0 + i * hx, ym, a, c)) * hy -
        (P(xm, y0 + (j + 1) * hy, a, c) - P(xm, y0 + j * hy, a, c)) * hx;
    }
  }
  return sum;
}

/**
 * 解析真值：∫_D dω = (y1−y0)·[F(x1) − F(x0)]，
 * 其中 F 是 2c/(1+a x²)² 的原函数。
 */
export function exactValue(form: FormParams, region: Rect): number {
  const { a, c } = form;
  const { x0, x1, y0, y1 } = region;
  const primitive = (x: number): number =>
    a === 0 ? 2 * c * x : c * (x / (1 + a * x * x) + Math.atan(Math.sqrt(a) * x) / Math.sqrt(a));
  return (y1 - y0) * (primitive(x1) - primitive(x0));
}


/**
 * 每条网格线上的「箭头账」。
 *
 * 一个格子的环流沿四条边拆开：右边向上（+Q）、左边向下（−Q）、
 * 下边向右（+P）、上边向左（−P）。于是一条竖线会被
 *
 *   · 它左侧的格子记成「向上的箭头」，
 *   · 它右侧的格子记成「向下的箭头」，
 *
 * 两者大小相等、方向相反 —— 内部线上就相消了；
 * 只有最外两条竖线只剩一个箭头。横线同理。
 */
export interface LineFlow {
  kind: 'vertical' | 'horizontal';
  /** 竖线所在的 x / 横线所在的 y */
  at: number;
  /** 竖线：来自左侧格子的向上箭头（带符号） */
  up: number;
  /** 竖线：来自右侧格子的向下箭头（带符号） */
  down: number;
  /** 横线：来自上方格子的向右箭头（带符号） */
  right: number;
  /** 横线：来自下方格子的向左箭头（带符号） */
  left: number;
  /** 相消之后的净贡献：内部线恒为 0，只有四条外边非 0 */
  net: number;
  /** 是否落在外边界上 */
  boundary: boolean;
}

export function lineFlows(n: number, form: FormParams, region: Rect): LineFlow[] {
  const { a, c } = form;
  const { x0, x1, y0, y1 } = region;
  const hx = (x1 - x0) / n;
  const hy = (y1 - y0) / n;
  const out: LineFlow[] = [];

  for (let i = 0; i <= n; i += 1) {
    const x = x0 + i * hx;
    let s = 0;
    for (let j = 0; j < n; j += 1) {
      const ym = y0 + (j + 0.5) * hy;
      s += Q(x, ym, a, c) * hy;
    }
    const up = i > 0 ? s : 0;
    const down = i < n ? -s : 0;
    out.push({
      kind: 'vertical',
      at: x,
      up,
      down,
      right: 0,
      left: 0,
      net: up + down,
      boundary: i === 0 || i === n,
    });
  }

  for (let j = 0; j <= n; j += 1) {
    const y = y0 + j * hy;
    let s = 0;
    for (let i = 0; i < n; i += 1) {
      const xm = x0 + (i + 0.5) * hx;
      s += P(xm, y, a, c) * hx;
    }
    const right = j < n ? s : 0;
    const left = j > 0 ? -s : 0;
    out.push({
      kind: 'horizontal',
      at: y,
      up: 0,
      down: 0,
      right,
      left,
      net: right + left,
      boundary: j === 0 || j === n,
    });

  }

  return out;
}

/**
 * 每格在其四条边上的「记账」：格子 (i,j) 的环流。
 *
 *   c(i,j) = [Q(x_{i+1}, y_mid) − Q(x_i, y_mid)]·Δy
 *          − [P(x_mid, y_{j+1}) − P(x_mid, y_j  )]·Δx
 *
 * 正是沿这个格子逆时针走一圈的 $\oint\omega$。
 * 返回值下标是 [i][j]（i 沿 x，j 沿 y）。
 */
export function cellCirculations(
  n: number,
  form: FormParams,
  region: Rect,
): number[][] {
  const { a, c } = form;
  const { x0, x1, y0, y1 } = region;
  const hx = (x1 - x0) / n;
  const hy = (y1 - y0) / n;
  const grid: number[][] = [];
  for (let i = 0; i < n; i += 1) {
    const column: number[] = [];
    const xm = x0 + (i + 0.5) * hx;
    for (let j = 0; j < n; j += 1) {
      const ym = y0 + (j + 0.5) * hy;
      column.push(
        (Q(x0 + (i + 1) * hx, ym, a, c) - Q(x0 + i * hx, ym, a, c)) * hy -
          (P(xm, y0 + (j + 1) * hy, a, c) - P(xm, y0 + j * hy, a, c)) * hx,
      );
    }
    grid.push(column);
  }
  return grid;
}

/**
 * 网格每条边上的「读数 × 该边长度」。
 *
 *   vertical[i][j]   竖线 x = x_i 上第 j 段的 |Q|·Δy
 *   horizontal[j][i]  横线 y = y_j 上第 i 段的 |P|·Δx
 *
 * 内部边上，相邻两格各自记下 +v 与 −v（数值相等、符号相反）；
 * 边界边上只剩一份 —— 那正是 ∮_∂D ω 的四组项。
 */
export function edgeContributions(
  n: number,
  form: FormParams,
  region: Rect,
): { vertical: number[][]; horizontal: number[][] } {
  const { a, c } = form;
  const { x0, x1, y0, y1 } = region;
  const hx = (x1 - x0) / n;
  const hy = (y1 - y0) / n;

  const vertical: number[][] = [];
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + i * hx;
    const column: number[] = [];
    for (let j = 0; j < n; j += 1) {
      const ym = y0 + (j + 0.5) * hy;
      column.push(Math.abs(Q(x, ym, a, c)) * hy);
    }
    vertical.push(column);
  }

  const horizontal: number[][] = [];
  for (let j = 0; j <= n; j += 1) {
    const y = y0 + j * hy;
    const row: number[] = [];
    for (let i = 0; i < n; i += 1) {
      const xm = x0 + (i + 0.5) * hx;
      row.push(Math.abs(P(xm, y, a, c)) * hx);
    }
    horizontal.push(row);
  }

  return { vertical, horizontal };
}

// ── 四个特例 ────────────────────────────────────────────────────

/** 一个特例的完整信息 */
export interface SpecialCase {
  key: string;
  /** 定理名 */
  name: string;
  /** M 的维数 */
  dim: string;
  /** 区域 */
  region: string;
  /** ω 的 TeX（不含 $） */
  omega: string;
  /** dω 的 TeX（不含 $） */
  domega: string;
  /** 两路共同的值的 TeX（可含 \pi） */
  valueLabel: string;
  /** 边界积分 ∮_∂M ω */
  boundary: number;
  /** 区域积分 ∫_M dω */
  interior: number;
  /** 两者之差 */
  difference: number;
}

/** 牛顿–莱布尼茨：M = [0,1]，ω = f dx，dω = f′ dx */
function newtonLeibniz(n: number): SpecialCase {
  const a = 0;
  const b = 1;
  const f = (x: number): number => x * x + x + 1;
  const fp = (x: number): number => 2 * x + 1;
  const h = (b - a) / n;
  let interior = 0;
  for (let i = 0; i < n; i += 1) interior += fp(a + (i + 0.5) * h) * h;
  const boundary = f(b) - f(a);
  return {
    key: 'newton-leibniz',
    name: '牛顿–莱布尼茨',
    dim: '1 维区间',
    region: 'M = [0, 1]',
    omega: '\\omega=f(x)\\,dx,\\quad f=x^2+x+1',
    domega: 'd\\omega=f\'(x)\\,dx=(2x+1)\\,dx',
    valueLabel: '2',
    boundary,
    interior,
    difference: Math.abs(boundary - interior),
  };
}

/** Green：M = 单位正方形，ω = P dx + Q dy */
function green(n: number): SpecialCase {
  const p = (_x: number, y: number): number => -y;
  const q = (x: number, _y: number): number => x + 0.5 * x * x;
  const h = 1 / n;
  let boundary = 0;
  for (let i = 0; i < n; i += 1) {
    const xm = (i + 0.5) * h;
    boundary += p(xm, 0) * h; // 底
    boundary += -p(xm, 1) * h; // 顶
  }
  for (let j = 0; j < n; j += 1) {
    const ym = (j + 0.5) * h;
    boundary += q(1, ym) * h; // 右
    boundary += -q(0, ym) * h; // 左
  }
  let interior = 0;
  for (let i = 0; i < n; i += 1) {
    const xm = (i + 0.5) * h;
    for (let j = 0; j < n; j += 1) {
      const ym = (j + 0.5) * h;
      interior +=
        (q((i + 1) * h, ym) - q(i * h, ym)) * h - (p(xm, (j + 1) * h) - p(xm, j * h)) * h;
    }
  }
  return {
    key: 'green',
    name: 'Green 定理',
    dim: '2 维平面区域',
    region: 'M = [0,1]²',
    omega: '\\omega=-y\\,dx+\\left(x+\\tfrac12x^2\\right)dy',
    domega: 'd\\omega=(2+x)\\,dx\\wedge dy',
    valueLabel: '2.5',
    boundary,
    interior,
    difference: Math.abs(boundary - interior),
  };
}

/** Gauss：M = 单位立方体，β = F·(dy∧dz, dz∧dx, dx∧dy)，F = (x, y², z) */
function gauss(n: number): SpecialCase {
  const f1 = (x: number): number => x;
  const f2 = (y: number): number => y * y;
  const f3 = (z: number): number => z;
  const h = 1 / n;

  // 边界面：每面的贡献 = 该面法向分量 × 面积
  const faceArea = h * h;
  let boundary = 0;
  for (let j = 0; j < n; j += 1) {
    for (let k = 0; k < n; k += 1) {
      boundary += f1(1) * faceArea; // x = 1 面
      boundary += -f1(0) * faceArea; // x = 0 面
      boundary += f2(1) * faceArea; // y = 1 面
      boundary += -f2(0) * faceArea; // y = 0 面
      boundary += f3(1) * faceArea; // z = 1 面
      boundary += -f3(0) * faceArea; // z = 0 面
    }
  }

  // 内部：每条棱上的通量差（离散散度定理）
  const edgeArea = h * h;
  let interior = 0;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      for (let k = 0; k < n; k += 1) {
        interior +=
          (f1((i + 1) * h) - f1(i * h)) * edgeArea +
          (f2((j + 1) * h) - f2(j * h)) * edgeArea +
          (f3((k + 1) * h) - f3(k * h)) * edgeArea;
      }
    }
  }

  return {
    key: 'gauss',
    name: 'Gauss 定理',
    dim: '3 维体',
    region: 'M = [0,1]³',
    omega: '\\beta=x\\,dy\\wedge dz+y^2\\,dz\\wedge dx+z\\,dx\\wedge dy',
    domega: 'd\\beta=(2+2y)\\,dx\\wedge dy\\wedge dz',
    valueLabel: '3',
    boundary,
    interior,
    difference: Math.abs(boundary - interior),
  };
}

/** Stokes：M = 单位上半球面，ω = −y dx + x dy */
function stokes(n: number): SpecialCase {
  const dtheta = (2 * Math.PI) / n;
  let boundary = 0;
  for (let k = 0; k < n; k += 1) {
    const th = (k + 0.5) * dtheta;
    const x = Math.cos(th);
    const y = Math.sin(th);
    boundary += (-y * -Math.sin(th) + x * Math.cos(th)) * dtheta;
  }
  let interior = 0;
  for (let i = 0; i < n; i += 1) {
    const r0 = i / n;
    const r1 = (i + 1) / n;
    const sector = 0.5 * (r1 * r1 - r0 * r0) * 2 * Math.PI;
    interior += 2 * sector;
  }
  return {
    key: 'stokes',
    name: 'Stokes 定理',
    dim: '2 维曲面',
    region: 'M = {x²+y²+z²=1, z≥0}',
    omega: '\\omega=-y\\,dx+x\\,dy',
    domega: 'd\\omega=2\\,dx\\wedge dy',
    valueLabel: '2\\pi',
    boundary,
    interior,
    difference: Math.abs(boundary - interior),
  };
}

/** 四个特例：牛顿–莱布尼茨、Green、Gauss、Stokes */
export function specialCases(n = 64): SpecialCase[] {
  return [newtonLeibniz(n), green(n), gauss(n), stokes(n)];
}

/** 四个特例里最大的偏差 */
export function maxSpecialDifference(n = 64): number {
  return specialCases(n).reduce((max, item) => Math.max(max, item.difference), 0);
}
