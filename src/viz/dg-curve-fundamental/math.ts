/**
 * 曲线论基本定理（纯数学，不碰 DOM）
 *
 * 定理：给定连续的 κ(s) > 0 与 τ(s)，存在唯一的曲线（差一个刚体运动），
 * 使它的曲率、挠率恰好是这两个函数。
 *
 * 构造方式就是解一组线性 ODE（Frenet 公式）：
 *
 *   dP/ds = T
 *   dT/ds = κ N
 *   dN/ds = −κ T + τ B
 *   dB/ds = −τ N
 *
 * 初值取 P=0、T=e₁、N=e₂、B=e₃（一个右手正交标架），用四阶 Runge–Kutta 积分。
 * 因为 (T,N,B) 始终是正交阵的解，数值解不会漂出正交性 —— 这道 ODE 的
 * 右端是反对称的，天然保长度。
 */
export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export interface Profile {
  /** 曲率常数项 */
  k0: number;
  /** 曲率波动幅度 */
  kAmp: number;
  /** 曲率波动频率 */
  kFreq: number;
  /** 挠率常数项 */
  tau0: number;
  /** 挠率波动幅度 */
  tauAmp: number;
}

/** κ(s) = k0 + kAmp·sin(kFreq·s)，并夹在正数上（曲率不能为负） */
export const kappaAt = (p: Profile, s: number): number =>
  Math.max(0.05, p.k0 + p.kAmp * Math.sin(p.kFreq * s));

/** τ(s) = tau0 + tauAmp·cos(0.8·s + 0.4) */
export const tauAt = (p: Profile, s: number): number =>
  p.tau0 + p.tauAmp * Math.cos(0.8 * s + 0.4);

export interface FrameState {
  p: [number, number, number];
  t: [number, number, number];
  n: [number, number, number];
  b: [number, number, number];
}

export interface Reconstruction {
  points: V3[];
  /** 采样步长 */
  step: number;
  end: FrameState;
}

const ORIGIN_FRAME = (): FrameState => ({
  p: [0, 0, 0],
  t: [1, 0, 0],
  n: [0, 1, 0],
  b: [0, 0, 1],
});

/** Frenet 公式的右端：12 维向量场的第 i 个分量 */
function rhs(p: Profile, s: number, y: Float64Array, out: Float64Array): void {
  const k = kappaAt(p, s);
  const tau = tauAt(p, s);

  out[0] = y[3];
  out[1] = y[4];
  out[2] = y[5];

  out[3] = k * y[6];
  out[4] = k * y[7];
  out[5] = k * y[8];

  out[6] = -k * y[3] + tau * y[9];
  out[7] = -k * y[4] + tau * y[10];
  out[8] = -k * y[5] + tau * y[11];

  out[9] = -tau * y[6];
  out[10] = -tau * y[7];
  out[11] = -tau * y[8];
}

/**
 * 从 s = 0 积到 sMax，返回折线点与终点标架。
 *
 * 步数固定，所以同一组参数每帧得到完全相同的结果 —— 拖动进度条不会抖。
 */
export function reconstruct(p: Profile, sMax: number, steps = 240): Reconstruction {
  const h = sMax / steps;
  const y = new Float64Array(12);
  const start = ORIGIN_FRAME();
  y.set([...start.p, ...start.t, ...start.n, ...start.b]);

  const k1 = new Float64Array(12);
  const k2 = new Float64Array(12);
  const k3 = new Float64Array(12);
  const k4 = new Float64Array(12);
  const tmp = new Float64Array(12);

  const points: V3[] = [[y[0], y[1], y[2]]];

  for (let i = 0; i < steps; i += 1) {
    const s = i * h;
    rhs(p, s, y, k1);

    for (let j = 0; j < 12; j += 1) tmp[j] = y[j] + (h / 2) * k1[j];
    rhs(p, s + h / 2, tmp, k2);

    for (let j = 0; j < 12; j += 1) tmp[j] = y[j] + (h / 2) * k2[j];
    rhs(p, s + h / 2, tmp, k3);

    for (let j = 0; j < 12; j += 1) tmp[j] = y[j] + h * k3[j];
    rhs(p, s + h, tmp, k4);

    for (let j = 0; j < 12; j += 1) {
      y[j] += (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
    }
    points.push([y[0], y[1], y[2]]);
  }

  return {
    points,
    step: h,
    end: {
      p: [y[0], y[1], y[2]],
      t: [y[3], y[4], y[5]],
      n: [y[6], y[7], y[8]],
      b: [y[9], y[10], y[11]],
    },
  };
}

/**
 * 常数 κ、τ 时的解析螺旋线，已经摆到与数值解的初值一致：
 * 起点在原点、T=e₁、N=e₂、B=e₃。
 *
 * 用它叠在数值解上，两条线重合到像素级 —— 这就是「积分真的算对了」的证据。
 */
export function alignedHelix(kappa: number, tau: number, sMax: number, count = 240): V3[] {
  const a = kappa / (kappa * kappa + tau * tau);
  const b = tau / (kappa * kappa + tau * tau);
  const rate = Math.sqrt(kappa * kappa + tau * tau);

  // 解析螺旋线在 u = 0 处的标架
  const t0: V3 = [0, a / Math.hypot(a, b), b / Math.hypot(a, b)];
  const n0: V3 = [-1, 0, 0];
  const b0: V3 = [0, -b / Math.hypot(a, b), a / Math.hypot(a, b)];

  // 旋转矩阵的行就是 t0、n0、b0：它把 t0 送到 e₁、n0 送到 e₂、b0 送到 e₃
  const rotate = (v: V3): V3 => [
    t0[0] * v[0] + t0[1] * v[1] + t0[2] * v[2],
    n0[0] * v[0] + n0[1] * v[1] + n0[2] * v[2],
    b0[0] * v[0] + b0[1] * v[1] + b0[2] * v[2],
  ];

  return Array.from({ length: count + 1 }, (_, i) => {
    const s = (sMax * i) / count;
    const u = s * rate;
    // 解析螺旋线本身，再减掉起点 (a, 0, 0)，最后转正
    const local: V3 = [a * Math.cos(u) - a, a * Math.sin(u), b * u];
    return rotate(local);
  });
}

/** 绕 z 轴旋转 + 平移：刚体运动的副本 */
export function rigidCopy(points: readonly V3[], angle: number, shift: V3): V3[] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return points.map(([x, y, z]) => [
    x * c - y * s + shift[0],
    x * s + y * c + shift[1],
    z + shift[2],
  ]);
}

/** 曲率与挠率的取值范围（用于面板读数） */
export function rangesOf(p: Profile, sMax: number, steps = 60): { kMin: number; kMax: number; tMin: number; tMax: number } {
  let kMin = Infinity;
  let kMax = -Infinity;
  let tMin = Infinity;
  let tMax = -Infinity;
  for (let i = 0; i <= steps; i += 1) {
    const s = (sMax * i) / steps;
    const k = kappaAt(p, s);
    const tau = tauAt(p, s);
    kMin = Math.min(kMin, k);
    kMax = Math.max(kMax, k);
    tMin = Math.min(tMin, tau);
    tMax = Math.max(tMax, tau);
  }
  return { kMin, kMax, tMin, tMax };
}
