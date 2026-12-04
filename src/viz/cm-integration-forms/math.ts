/**
 * 外微分式的积分 —— 纯数学
 *
 * 两件事：
 *   1. 拉回：流形 M 上没有天生坐标。取坐标卡 φ: D=[0,1]² → M，
 *      定义 ∫_M ω := ∫_D φ*ω —— 右边是普通二重积分。
 *      对 2-形式 ω = dx∧dy，φ*ω = J·du∧dv，J = ∂(x,y)/∂(u,v) 是雅可比行列式。
 *   2. 定向：J 的符号就是 φ 带的定向。把定向翻转（等价于交换坐标次序），
 *      积分变号：∫_{−M} ω = −∫_M ω —— 定向决定符号，不改变大小。
 *
 * 数值验证全页共用同一组具体对象：
 *   坐标卡  φ(u,v) = (u(1+0.5v) + 0.08·v·sin(πu), v)
 *     J = 1 + v·(0.5 + 0.08π·cos πu) ∈ [1, 1.751]，在 D 上恒正（φ 保持定向）。
 *   解析值  ∫_M dx∧dy = ∬_D J du dv = 5/4
 *     （0.5v 项给 1/4；sin 与 cos 在 [0,1] 上的积分都是零。）
 *   1-形式 ω = x² dy − y² dx，沿单位正方形边界逆时针积分 = +2（逐边可查：
 *     底 0、右 +1、顶 +1、左 0），顺时针 = −2。
 *   2-形式 η = dω = 2(x+y) dx∧dy，在 D 上积分 = +2，反向 = −2。
 *     于是「沿边界的 1-形式积分 = 区域上 2-形式的积分」—— Green/Stokes 的预告。
 */

export type V2 = readonly [number, number];

/** 二元函数（形式的系数） */
export type ScalarField = (x: number, y: number) => number;

// ── 坐标卡与雅可比 ──────────────────────────────────────────

/** 坐标卡 φ: D=[0,1]² → M ⊂ ℝ²（示意图的排版位移在 definition.ts 里做） */
export const chart = (u: number, v: number): V2 => [
  u * (1 + 0.5 * v) + 0.08 * v * Math.sin(Math.PI * u),
  v,
];

/** 雅可比行列式 J = ∂(x,y)/∂(u,v)，D 上恒正 */
export const jacobian = (u: number, v: number): number =>
  1 + v * (0.5 + 0.08 * Math.PI * Math.cos(Math.PI * u));

/** J 的取值范围（着色归一用）：J = 1 + v·(0.5 ± 0.08π) */
export const J_MIN = 1;
export const J_MAX = 1.5 + 0.08 * Math.PI;

/** 解析值：∫_M dx∧dy = ∬_D J du dv = 5/4 */
export const EXACT_PULLBACK = 1.25;

export interface PullbackCell {
  /** 左下角取样点 */
  u: number;
  v: number;
  /** 格子边长 Δu = Δv */
  du: number;
  /** 该格的 J 值 */
  j: number;
}

/** D 的 n×n 剖分，左下角取样 —— 故意不取中点，让「越切越准」看得见 */
export function pullbackCells(n: number): PullbackCell[] {
  const du = 1 / n;
  const out: PullbackCell[] = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      out.push({ u: i * du, v: j * du, du, j: jacobian(i * du, j * du) });
    }
  }
  return out;
}

/** 数值和 Sₙ = Σ J·ΔuΔv（左下角采样），n → ∞ 贴住 5/4 */
export function pullbackSum(n: number): number {
  let sum = 0;
  for (const c of pullbackCells(n)) sum += c.j * c.du * c.du;
  return sum;
}

// ── 平面正方形上的定向验证 ──────────────────────────────────

/** 1-形式 ω = x² dy − y² dx 的分量 */
export const OMEGA_P: ScalarField = (_x, y) => -y * y;
export const OMEGA_Q: ScalarField = (x, _y) => x * x;

/** 2-形式 η = dω = 2(x+y) dx∧dy 的系数 */
export const ETA_R: ScalarField = (x, y) => 2 * (x + y);

/** [0,1] 上的复合辛普森 */
function simpson01(f: (t: number) => number, steps = 64): number {
  const h = 1 / steps;
  let sum = f(0) + f(1);
  for (let i = 1; i < steps; i += 1) sum += f(i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

export interface BoundaryEdge {
  /** 底 / 右 / 顶 / 左 */
  name: string;
  from: V2;
  to: V2;
  /** ω 在这条有向边上的积分 */
  value: number;
}

export interface BoundaryResult {
  edges: BoundaryEdge[];
  total: number;
}

/**
 * 单位正方形边界 ∂D 的诱导定向（dir = 1 逆时针，−1 顺时针），
 * 与 ω 在每条有向边上的积分。
 */
export function boundaryEdges(dir: 1 | -1): BoundaryResult {
  const spec: Array<{ name: string; from: V2; to: V2 }> =
    dir === 1
      ? [
          { name: '底', from: [0, 0], to: [1, 0] },
          { name: '右', from: [1, 0], to: [1, 1] },
          { name: '顶', from: [1, 1], to: [0, 1] },
          { name: '左', from: [0, 1], to: [0, 0] },
        ]
      : [
          { name: '左', from: [0, 0], to: [0, 1] },
          { name: '顶', from: [0, 1], to: [1, 1] },
          { name: '右', from: [1, 1], to: [1, 0] },
          { name: '底', from: [1, 0], to: [0, 0] },
        ];

  const edges = spec.map(({ name, from, to }) => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const value = simpson01((t) => {
      const x = from[0] + dx * t;
      const y = from[1] + dy * t;
      return OMEGA_P(x, y) * dx + OMEGA_Q(x, y) * dy;
    });
    return { name, from, to, value };
  });

  return { edges, total: edges.reduce((sum, e) => sum + e.value, 0) };
}

export interface RegionCell {
  /** 格子中点 */
  x: number;
  y: number;
  dx: number;
  /** 该格的 η 系数 2(x+y) */
  r: number;
}

/** 区域上的 n×n 中点剖分 */
export function regionCells(n: number): RegionCell[] {
  const dx = 1 / n;
  const out: RegionCell[] = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const x = (i + 0.5) * dx;
      const y = (j + 0.5) * dx;
      out.push({ x, y, dx, r: ETA_R(x, y) });
    }
  }
  return out;
}

/** 区域数值和：符号由定向给出（中点求和在这里对每个 n 都恰好等于 ±2） */
export function regionSum(n: number, dir: 1 | -1): number {
  let sum = 0;
  for (const c of regionCells(n)) sum += c.r * c.dx * c.dx;
  return dir * sum;
}
