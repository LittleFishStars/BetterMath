/**
 * 李氏变换群（单参数变换群）—— 纯数学，不碰 DOM。
 *
 * 单参数变换群是一族微分同胚 φ_t: M → M，满足
 *   φ_0 = id，φ_{s+t} = φ_s ∘ φ_t。
 * 它在每点给出一个速度（无穷小生成元 X），沿 X 的积分曲线就是轨道。
 *
 * 本模块给出平面上的几个标准例子：平移、旋转、缩放、双曲，以及
 * 流函数 flow(t, p, kind)、速度场 X(p, kind) 与群性质的数值核验。
 */

export type Vec2 = readonly [number, number];

/** 单参数群的种类 */
export type FlowKind = 'translate' | 'rotate' | 'scale' | 'hyperbolic';

export interface FlowMeta {
  id: FlowKind;
  name: string;
  /** 生成元（无穷小生成元）向量场的显示名 */
  generator: string;
  /** 一句中文解释 */
  hint: string;
}

export const FLOWS: readonly FlowMeta[] = [
  {
    id: 'translate',
    name: '平移',
    generator: 'X = (1, 0)',
    hint: '每个点都向右匀速走，速度处处相同。',
  },
  {
    id: 'rotate',
    name: '旋转',
    generator: 'X = (−y, x)',
    hint: '绕原点转，速度与到原点的距离成正比。',
  },
  {
    id: 'scale',
    name: '缩放',
    generator: 'X = (x, y)',
    hint: '沿径向推出，速度随位置线性放大。',
  },
  {
    id: 'hyperbolic',
    name: '双曲',
    generator: 'X = (x, −y)',
    hint: '一个方向膨胀、另一个方向收缩，面积不变。',
  },
];

/**
 * 单参数群 φ_t 在点 p 上的作用。
 * 每种都是显式闭式解，保证 φ_{s+t} = φ_s ∘ φ_t 精确成立。
 */
export function flow(t: number, p: Vec2, kind: FlowKind): Vec2 {
  const [x, y] = p;
  switch (kind) {
    case 'translate':
      return [x + t, y];
    case 'rotate': {
      const c = Math.cos(t);
      const s = Math.sin(t);
      return [x * c - y * s, x * s + y * c];
    }
    case 'scale': {
      const e = Math.exp(t);
      return [x * e, y * e];
    }
    case 'hyperbolic': {
      const e = Math.exp(t);
      return [x * e, y / e];
    }
  }
}

/** 无穷小生成元向量场 X(p)（在 p 处算速度）。 */
export function generator(p: Vec2, kind: FlowKind): Vec2 {
  const [x, y] = p;
  switch (kind) {
    case 'translate':
      return [1, 0];
    case 'rotate':
      return [-y, x];
    case 'scale':
      return [x, y];
    case 'hyperbolic':
      return [x, -y];
  }
}

/**
 * 在 p 处生成元与轨道切向是否一致（数值核验「X 是速度」）：
 * 用中心差分估计 φ_t 对 t 的导数，与 X(p) 比较，返回相对误差。
 */
export function generatorMatch(p: Vec2, kind: FlowKind, h = 1e-4): number {
  const g = generator(p, kind);
  const plus = flow(h, p, kind);
  const minus = flow(-h, p, kind);
  const num: Vec2 = [(plus[0] - minus[0]) / (2 * h), (plus[1] - minus[1]) / (2 * h)];
  const norm = Math.hypot(g[0], g[1]) || 1;
  const err = Math.hypot(num[0] - g[0], num[1] - g[1]) / norm;
  return err;
}

/**
 * 群性质核验：对给定 s、t，比较 φ_{s+t}(p) 与 φ_s(φ_t(p))，返回两点距离。
 * 精确的群作用应得到 0。
 */
export function groupLawError(s: number, t: number, p: Vec2, kind: FlowKind): number {
  const direct = flow(s + t, p, kind);
  const composed = flow(s, flow(t, p, kind), kind);
  return Math.hypot(direct[0] - composed[0], direct[1] - composed[1]);
}

/** 一条轨道（积分曲线）：固定起点，t 扫过 [from, to] 采样。 */
export function orbit(p: Vec2, kind: FlowKind, from: number, to: number, steps = 160): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = from + ((to - from) * i) / steps;
    out.push(flow(t, p, kind));
  }
  return out;
}
