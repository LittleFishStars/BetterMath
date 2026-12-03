/**
 * 活动标架法与曲面论 —— 纯数学，不碰 DOM。
 *
 * 活动标架法的起点：沿一条曲线，每个弧长参数 s 处都立着一个正交标架
 * {T, N, B}（切向、主法向、副法向）。标架随 s 的变化由反对称的联络矩阵
 * Ω(s) 描述 —— 这就是「把几何编码进运动方程」的含义：
 *
 *   d/ds [T N B] = [T N B] · Ω(s),   Ω(s) 反对称。
 *
 * 曲面论里这套办法推广成 Darboux 标架与 Cartan 结构方程；这里用空间
 * 曲线（螺旋线，κ、τ 为常数）作为最直观的实例。
 */

export type V3 = readonly [number, number, number];

/** 螺旋线的几何参数：半径 a、螺距系数 b */
export const A = 1.0;
export const B = 0.6;
/** 弧长归一化因子 c = sqrt(a² + b²)，保证 |r'(s)| = 1 */
const C = Math.hypot(A, B);

/** 曲率 κ = a / (a² + b²)，挠率 τ = b / (a² + b²) */
export const KAPPA = A / (C * C);
export const TAU = B / (C * C);

/** 螺旋线上弧长 s 处的位置 r(s) */
export function helixPoint(s: number): V3 {
  const t = s / C;
  return [A * Math.cos(t), A * Math.sin(t), B * t];
}

export interface Frame {
  /** 标架原点 r(s) */
  origin: V3;
  /** 切向 T = r'(s) */
  tangent: V3;
  /** 主法向 N */
  normal: V3;
  /** 副法向 B = T × N */
  binormal: V3;
  kappa: number;
  tau: number;
}

/** 三阶列向量相加（本模块内部用） */
function add(a: V3, b: V3): V3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/** 数乘 */
function scale(a: V3, k: number): V3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

/** 叉积 a × b */
function cross(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** 弧长 s 处的 Frenet 标架（解析闭式，保证数学正确） */
export function frenetFrame(s: number): Frame {
  const t = s / C;
  const origin: V3 = [A * Math.cos(t), A * Math.sin(t), B * t];

  // T = r'(s) = (−a/c sin, a/c cos, b/c)
  const tangent: V3 = [(-A / C) * Math.sin(t), (A / C) * Math.cos(t), B / C];

  // N = (−cos, −sin, 0)（主法向指向轴心）
  const normal: V3 = [-Math.cos(t), -Math.sin(t), 0];

  // B = T × N
  const binormal = cross(tangent, normal);

  return { origin, tangent, normal, binormal, kappa: KAPPA, tau: TAU };
}

/** 沿螺旋线采样一条轨道（从 from 到 to 弧长） */
export function helixPath(from: number, to: number, steps = 200): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= steps; i += 1) {
    out.push(helixPoint(from + ((to - from) * i) / steps));
  }
  return out;
}

/**
 * Frenet-Serret 结构方程的数值核验：
 *   T' = κ N,  N' = −κ T + τ B,  B' = −τ N。
 * 用中心差分估计 T' 并与 κN 比较，返回相对误差（应为浮点量级）。
 */
export function serretError(s: number, h = 1e-4): number {
  const f0 = frenetFrame(s - h);
  const f1 = frenetFrame(s + h);
  const tPrime = scale(add(f1.tangent, scale(f0.tangent, -1)), 1 / (2 * h));
  const expected = scale(f0.normal, KAPPA);
  const err = Math.hypot(tPrime[0] - expected[0], tPrime[1] - expected[1], tPrime[2] - expected[2]);
  return err / (Math.hypot(expected[0], expected[1], expected[2]) || 1);
}

/** 把标架箭头端点算出来：origin + dir * len */
export function tip(origin: V3, dir: V3, len: number): V3 {
  return add(origin, scale(dir, len));
}
