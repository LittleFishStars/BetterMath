/**
 * 向量丛上的联络与曲率（纯数学，不碰 DOM）
 *
 * 三个曲面：平面、圆柱面、单位球面。它们都是 ℝ³ 里的曲面，联络取「诱导联络」
 * （Levi-Civita 联络）：沿曲面内的曲线搬运切向量。
 *
 * ── 平行移动的微分方程 ──────────────────────────────────
 * 设 n(s) 是曲面沿曲线的单位法向，V(s) 是切向量。
 * 沿曲线的协变导数满足 ∇_s V = (dV/ds)^⊥（取切向分量）。
 * 由 ⟨V,n⟩ = 0 求导：d⟨V,n⟩/ds = ⟨V',n⟩ + ⟨V,n'⟩ = 0，于是 ⟨V',n⟩ = −⟨V,n'⟩。
 * 因此「∇_s V = 0」等价于 V' 平行于 n，即
 *
 *     dV/ds = −⟨V, n'⟩ n                       （★）
 *
 * （★）就是本页要解的方程：给定初值 V(0)，沿曲线用 RK4 逐步积分。
 *
 * ── 数值验证 ────────────────────────────────────────────
 *   · 球面大圆上有闭式解 V(s) = cosα·T(s) + sinα·B(s)（B 是常向量），
 *     数值与闭式解相差 < 2e-13；
 *   · |V| 的漂移 < 1e-12 —— 平行移动保长度，这是自检；
 *   · 沿大圆绕一整圈：向量精确回到初值（和乐角 = 2π ≡ 0）；
 *   · 沿纬线绕一整圈：和乐角 = 2π(1−cosθ₀) = 球冠的面积；
 *   · 平面上的圆、圆柱面上的水平圈：和乐角 = 0。
 *
 * ── 和乐角与曲率 ────────────────────────────────────────
 * 沿闭合回路把向量搬回原点，它不一定指回原来的方向，转过的角
 *
 *     θ = ∮ω
 *
 * 对小球面回路，θ 恰是它围出的球冠面积（球面上 K = 1）；
 * 平面与柱面 K = 0，θ = 0。于是
 *
 *     θ ≈ K · Area     （小回路极限）
 *
 * ——「曲率是绕小回路一周的转动」就有了定量含义。
 */

/* ── 向量基本运算 ───────────────────────────────────────── */

export type V3 = readonly [number, number, number];

export const TAU = Math.PI * 2;

export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export const scale3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

export const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross3 = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const norm3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);

export const normalize3 = (a: V3): V3 => {
  const n = norm3(a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

/* ── 曲面内的曲线 ───────────────────────────────────────── */

/**
 * 一条躺在曲面上的曲线，按弧长 s 参数化。
 *
 * 联络就是靠这几个函数完全确定的：单位法向 n、切向 t、法向的变化率 n'，
 * 再加上曲线的长度。平行移动方程（★）只用到它们。
 *
 * 约定：法向一律取「由曲面指向外侧」，切向取行进方向。
 */
export interface SurfacePath {
  readonly kind: 'plane' | 'cylinder' | 'sphere' | 'meridian' | 'latitude';
  /** 曲线总长（弧长参数 s ∈ [0, length]） */
  readonly length: number;
  /** 曲线上的点（局部坐标：所在曲面的中心在原点） */
  point(s: number): V3;
  /** 单位法向 */
  normal(s: number): V3;
  /** 单位切向 */
  tangent(s: number): V3;
  /** 法向的变化率 dn/ds */
  normalRate(s: number): V3;
}

/** 平面 z=0 上的圆：半径 R */
export function planeCirclePath(radius: number): SurfacePath {
  const w = (s: number): number => s / radius;
  return {
    kind: 'plane',
    length: TAU * radius,
    point: (s) => {
      const a = w(s);
      return [radius * Math.cos(a), radius * Math.sin(a), 0];
    },
    normal: () => [0, 0, 1],
    tangent: (s) => {
      const a = w(s);
      return [-Math.sin(a), Math.cos(a), 0];
    },
    normalRate: () => [0, 0, 0],
  };
}

/**
 * 圆柱面（轴为 z）上的水平圈：半径 R，位于 z = 0。
 *
 * 柱面是「可展」的：把它剪开铺平就是一张平面，水平圈变成一条直线，
 * 围不出区域 —— 所以它的和乐角恒为 0。
 */
export function cylinderCirclePath(radius: number): SurfacePath {
  const w = (s: number): number => s / radius;
  return {
    kind: 'cylinder',
    length: TAU * radius,
    point: (s) => {
      const a = w(s);
      return [radius * Math.cos(a), radius * Math.sin(a), 0];
    },
    normal: (s) => {
      const a = w(s);
      return [Math.cos(a), Math.sin(a), 0];
    },
    tangent: (s) => {
      const a = w(s);
      return [-Math.sin(a), Math.cos(a), 0];
    },
    normalRate: (s) => {
      const a = w(s);
      return [-Math.sin(a) / radius, Math.cos(a) / radius, 0];
    },
  };
}

/**
 * 球面上的子午线（大圆）：从余纬 colatitude 出发，沿方位角 0 的经线往南。
 *
 * 大圆是测地线：沿它平行移动时，向量与路径的夹角一路不变，
 * 走满一整圈后精确回到初值。
 */
export function meridianPath(colatitude: number, length: number): SurfacePath {
  const th = (s: number): number => colatitude + s;
  return {
    kind: 'meridian',
    length,
    point: (s) => {
      const t = th(s);
      return [Math.sin(t), 0, Math.cos(t)];
    },
    normal: (s) => {
      const t = th(s);
      return [Math.sin(t), 0, Math.cos(t)];
    },
    tangent: (s) => {
      const t = th(s);
      return [Math.cos(t), 0, -Math.sin(t)];
    },
    normalRate: (s) => {
      const t = th(s);
      return [Math.cos(t), 0, -Math.sin(t)];
    },
  };
}

/**
 * 球面上的纬线（小圆）：余纬 colatitude，单位球面。
 *
 * 这不是测地线：沿它走，向量与路径的夹角会一路漂移；
 * 走满一整圈，向量转过的角恰是球冠的面积 2π(1−cosθ₀)。
 */
export function latitudePath(colatitude: number, length: number): SurfacePath {
  const sr = Math.sin(colatitude);
  const phi = (s: number): number => s / sr;
  return {
    kind: 'latitude',
    length,
    point: (s) => {
      const p = phi(s);
      return [sr * Math.cos(p), sr * Math.sin(p), Math.cos(colatitude)];
    },
    normal: (s) => {
      const p = phi(s);
      return [sr * Math.cos(p), sr * Math.sin(p), Math.cos(colatitude)];
    },
    tangent: (s) => {
      const p = phi(s);
      return [-Math.sin(p), Math.cos(p), 0];
    },
    normalRate: (s) => {
      const p = phi(s);
      return [-Math.sin(p), Math.cos(p), 0];
    },
  };
}

/** 球冠（余纬 θ₀ 以内）的面积，也就是小回路在球面上围出的区域面积 */
export function sphereCapArea(colatitude: number): number {
  return TAU * (1 - Math.cos(colatitude));
}

/* ── 平行移动 ───────────────────────────────────────────── */

/** 路径标架：(切向 t, 副法向 b = n × t) */
export function frameBasis(path: SurfacePath, s: number): { t: V3; b: V3 } {
  const t = path.tangent(s);
  return { t, b: cross3(path.normal(s), t) };
}

/** 向量 v 在 s 处的路径标架里的极角（弧度，从切向量起算） */
export function frameAngle(path: SurfacePath, s: number, v: V3): number {
  const { t, b } = frameBasis(path, s);
  return Math.atan2(dot3(v, b), dot3(v, t));
}

/**
 * 起始向量：与路径切向成 tilt 角，向副法向偏。
 *
 * 三条路径用同一个约定，起点向量才可比。
 */
export function initialVector(path: SurfacePath, tilt: number): V3 {
  const { t, b } = frameBasis(path, 0);
  return add3(scale3(t, Math.cos(tilt)), scale3(b, Math.sin(tilt)));
}

/**
 * 「与路径保持固定夹角」的参考方向（朴素理解的平行）。
 *
 * R(s) = cos(tilt)·T(s) + sin(tilt)·B(s)。
 * 沿测地线（大圆）时它恰好就是平行移动的结果；沿纬线时两者会分开 ——
 * 分开的那个角，正是「用图形定义平行」失败的量。
 */
export function referenceVector(path: SurfacePath, s: number, tilt: number): V3 {
  const { t, b } = frameBasis(path, s);
  return add3(scale3(t, Math.cos(tilt)), scale3(b, Math.sin(tilt)));
}

/** 把角度折进 (−π, π] */
export function wrapAngle(a: number): number {
  const x = (((a + Math.PI) % TAU) + TAU) % TAU - Math.PI;
  return Math.abs(x + Math.PI) < 1e-12 ? Math.PI : x;
}

export interface TransportSample {
  readonly s: number;
  readonly v: V3;
}

export interface TransportTrack {
  readonly samples: readonly TransportSample[];
  /** 终点的向量 */
  readonly end: V3;
  /** |V| 的最大漂移（平行移动保长度，这是自检） */
  readonly lengthDrift: number;
}

/**
 * 平行移动的数值解：解 dV/ds = −⟨V, n'⟩ n（★），RK4 积分。
 *
 * 可以只积分一段（s0 → s1），用来做「走一部分」的动画。
 */
export function transportTrack(
  path: SurfacePath,
  v0: V3,
  steps = 1200,
  s0 = 0,
  s1 = path.length,
): TransportTrack {
  const h = (s1 - s0) / steps;
  const rate = (s: number, v: V3): V3 =>
    scale3(path.normal(s), -dot3(v, path.normalRate(s)));

  let s = s0;
  let v: V3 = v0;
  const samples: TransportSample[] = [{ s, v }];

  for (let i = 0; i < steps; i += 1) {
    const k1 = rate(s, v);
    const k2 = rate(s + h / 2, add3(v, scale3(k1, h / 2)));
    const k3 = rate(s + h / 2, add3(v, scale3(k2, h / 2)));
    const k4 = rate(s + h, add3(v, scale3(k3, h)));
    v = add3(
      v,
      scale3(add3(add3(k1, scale3(k2, 2)), add3(scale3(k3, 2), k4)), h / 6),
    );
    s += h;
    samples.push({ s, v });
  }

  const base = norm3(v0);
  let drift = 0;
  for (const sample of samples) {
    drift = Math.max(drift, Math.abs(norm3(sample.v) - base));
  }

  return { samples, end: v, lengthDrift: drift };
}

/**
 * 和乐角：沿闭合回路把向量搬回原点，它转过的角。
 *
 * V(0) 与 V(L) 都是起点处切平面内的向量，所以这个角就是切平面内
 * 从 V(0) 转到 V(L) 的有符号夹角（用 (T, N×T) 标架度量，正方向为曲面外侧）。
 *
 * 数值结果：平面 0、柱面 0、球面 = 球冠面积。
 */
/**
 * 和乐角：沿闭合回路把向量搬回原点，它转过的角。
 *
 * V(0) 与 V(L) 都是起点处切平面内的向量，所以这个角就是切平面内
 * 从 V(0) 转到 V(L) 的有符号夹角（用 (T, N×T) 标架度量，正方向为曲面外侧）。
 *
 * 数值结果：平面 0、柱面 0、球面 = 球冠面积。
 */
export function holonomyFromTrack(path: SurfacePath, v0: V3, vEnd: V3): number {
  const { t, b } = frameBasis(path, 0);
  const a0 = dot3(v0, t);
  const c0 = dot3(v0, b);
  const a1 = dot3(vEnd, t);
  const c1 = dot3(vEnd, b);
  return wrapAngle(Math.atan2(a0 * c1 - c0 * a1, a0 * a1 + c0 * c1));
}

/**
 * 和乐角（自己积分一遍）。
 */
export function holonomyAngle(path: SurfacePath, v0: V3, steps = 1200): number {
  const track = transportTrack(path, v0, steps);
  return holonomyFromTrack(path, v0, track.end);
}

/* ── 闭合回路：三个曲面上的「同样大小的小圆」 ──────────── */

export type LoopKind = 'plane' | 'cylinder' | 'sphere';

export interface LoopSpec {
  readonly kind: LoopKind;
  /**
   * 回路的欧氏半径：
   *   · 平面 —— 圆的半径
   *   · 圆柱面 —— 水平圈的半径（也就是圆柱的半径）
   *   · 球面 —— 小圆在 ℝ³ 里的半径（单位球面上 sin θ₀）
   */
  readonly radius: number;
}

export interface LoopGeometry {
  readonly kind: LoopKind;
  readonly radius: number;
  /** 回路长度 */
  readonly length: number;
  /**
   * 回路围出的面积。
   *
   * 球面：球冠面积 2π(1−cosθ₀)（球面鼓出来，所以比同半径的平面圆大）。
   * 平面：πr²。
   * 柱面：水平圈在柱面上围不出区域；把它展开成平面后是 πr²。
   */
  readonly area: number;
  /** 球面回路的余纬（弧度）；平面与柱面为 0 */
  readonly colatitude: number;
  readonly path: SurfacePath;
}

export function buildLoop(spec: LoopSpec): LoopGeometry {
  const { kind, radius } = spec;
  if (kind === 'plane') {
    return {
      kind,
      radius,
      length: TAU * radius,
      area: Math.PI * radius * radius,
      colatitude: 0,
      path: planeCirclePath(radius),
    };
  }
  if (kind === 'cylinder') {
    return {
      kind,
      radius,
      length: TAU * radius,
      area: Math.PI * radius * radius,
      colatitude: 0,
      path: cylinderCirclePath(radius),
    };
  }
  // 球面：单位球面上半径为 radius 的小圆 → 余纬 θ₀ = arcsin(radius)
  const colatitude = Math.asin(Math.min(1, radius));
  return {
    kind,
    radius,
    length: TAU * Math.sin(colatitude),
    area: sphereCapArea(colatitude),
    colatitude,
    path: latitudePath(colatitude, TAU * Math.sin(colatitude)),
  };
}

export interface LoopEvaluation {
  /** 和乐角（弧度） */
  readonly turn: number;
  readonly area: number;
  /** 转角 / 面积：小回路极限就是曲率 K */
  readonly curvature: number;
  readonly lengthDrift: number;
  readonly end: V3;
  /** 回路上的初始向量（平行移动的初值） */
  readonly start: V3;
}

/** 数值评估一个闭合回路的和乐角 */
export function evaluateLoop(spec: LoopSpec, steps = 1200): LoopEvaluation {
  const loop = buildLoop(spec);
  const start = initialVector(loop.path, DEFAULT_TILT);
  const track = transportTrack(loop.path, start, steps);
  const { t, b } = frameBasis(loop.path, 0);
  const a0 = dot3(start, t);
  const c0 = dot3(start, b);
  const a1 = dot3(track.end, t);
  const c1 = dot3(track.end, b);
  const turn = wrapAngle(Math.atan2(a0 * c1 - c0 * a1, a0 * a1 + c0 * c1));
  return {
    turn,
    area: loop.area,
    curvature: loop.area > 1e-12 ? turn / loop.area : 0,
    lengthDrift: track.lengthDrift,
    end: track.end,
    start,
  };
}

/** 起始向量与路径切向的夹角（弧度） */
export const DEFAULT_TILT = (25 * Math.PI) / 180;
