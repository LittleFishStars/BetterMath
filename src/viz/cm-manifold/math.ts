/**
 * 微分流形与坐标卡 · 纯数学
 *
 * 球面 S² 用两张球极投影盖住：
 *   北卡 U_N = S² − {N}，坐标 (u, v) = (x, y)/(1 − z)；
 *   南卡 U_S = S² − {S}，坐标 (u', v') = (x, y)/(1 + z)。
 * 在重叠处 u' = u / (u² + v²)，v' = v / (u² + v²) —— 一个反演，光滑（只要 u²+v² ≠ 0）。
 *
 * 切空间：p 处的切平面由 ∂/∂ψ 与 ∂/∂φ 张成。
 * 向量场：X(p) = (−y, x, 0)（绕 z 轴转），Y(p) = (0, −z, y)（绕 x 轴转），
 * 两者都切于球面。它们的括号
 *   [X, Y] = DY·X − DX·Y = (−z, 0, x)
 * 仍然切于球面 —— 切向量场对括号封闭。
 *
 * 不碰 DOM。
 */

export type V3 = readonly [number, number, number];

const TAU = Math.PI * 2;

export const spherePoint = (psi: number, phi: number): V3 => [
  Math.cos(psi) * Math.cos(phi),
  Math.cos(psi) * Math.sin(phi),
  Math.sin(psi),
];

/** p 的切平面基：沿纬度方向与沿经度方向（都是单位向量） */
export function tangentBasis(psi: number, phi: number): { dPsi: V3; dPhi: V3 } {
  return {
    dPsi: [-Math.sin(psi) * Math.cos(phi), -Math.sin(psi) * Math.sin(phi), Math.cos(psi)],
    dPhi: [-Math.sin(phi), Math.cos(phi), 0],
  };
}

export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scaleV = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

/** 绕 z 轴的转动场：在两极消失 */
export const fieldX = (p: V3): V3 => [-p[1], p[0], 0];
/** 绕 x 轴的转动场：在 ±x 两点消失 */
export const fieldY = (p: V3): V3 => [0, -p[2], p[1]];
/** 括号 [X, Y] = (−z, 0, x) —— 又是一条转动场 */
export const bracketXY = (p: V3): V3 => [-p[2], 0, p[0]];

/** 北卡的球极投影坐标：p 越靠近北极，坐标越大 */
export function northChart(p: V3): { u: number; v: number } {
  const denom = 1 - p[2];
  if (denom < 1e-9) return { u: Number.POSITIVE_INFINITY, v: Number.POSITIVE_INFINITY };
  return { u: p[0] / denom, v: p[1] / denom };
}

/** 南卡的球极投影坐标 */
export function southChart(p: V3): { u: number; v: number } {
  const denom = 1 + p[2];
  if (denom < 1e-9) return { u: Number.POSITIVE_INFINITY, v: Number.POSITIVE_INFINITY };
  return { u: p[0] / denom, v: p[1] / denom };
}

/** 过渡映射：把北卡的坐标换成南卡的 —— 一个反演 */
export function transition(u: number, v: number): { u: number; v: number } {
  const r2 = u * u + v * v;
  if (r2 < 1e-12) return { u: Number.POSITIVE_INFINITY, v: Number.POSITIVE_INFINITY };
  return { u: u / r2, v: v / r2 };
}

/**
 * 从极点 pole=(0,0,±1) 穿过 p 的射线，落在 z = planeZ 平面上的位置。
 * 极点本身没有像（射线与球面相切不到），返回 null。
 */
export function projection(p: V3, planeZ: number): V3 | null {
  const denom = planeZ < 0 ? 1 - p[2] : 1 + p[2];
  if (denom < 1e-6) return null;
  const t = planeZ < 0 ? (1 - planeZ) / denom : (planeZ - -1) / denom;
  return [t * p[0], t * p[1], planeZ];
}

/** 沿向量场走一步再落回球面（把 p + h·V 归一化） */
const step = (p: V3, field: (q: V3) => V3, h: number): V3 => unit(addV(p, scaleV(field(p), h)));

export interface CommutatorLoop {
  /** 四步回路的顶点：p → X → Y → −X → −Y */
  readonly path: V3[];
  /** 回到的终点与起点的差 */
  readonly gap: V3;
  /** 括号向量（未归一化） */
  readonly bracket: V3;
  /** 缺口方向与括号方向的夹角余弦 */
  readonly alignment: number;
}

/**
 * 沿 X、Y、−X、−Y 各走 ε 步的回路。
 *
 * 因为向量场的流一般不对易，这个「正方形」回不到起点，
 * 缺口 ≈ ε²·[X, Y]（数值上 |缺口| / ε² 收敛到 |[X,Y]|）。
 */
export function commutatorLoop(p: V3, eps: number): CommutatorLoop {
  const a = step(p, fieldX, eps);
  const b = step(a, fieldY, eps);
  const c = step(b, fieldX, -eps);
  const d = step(c, fieldY, -eps);
  const gap: V3 = [d[0] - p[0], d[1] - p[1], d[2] - p[2]];
  const bracket = bracketXY(p);
  const gl = len(gap);
  const bl = len(bracket);
  const alignment = gl > 1e-12 && bl > 1e-12 ? dot(gap, bracket) / (gl * bl) : 1;
  return { path: [p, a, b, c, d], gap, bracket, alignment };
}

/**
 * 单位分解：两张卡上各给一个函数，和为 1，各自支集落在对应的卡里。
 *
 *   ψ_S(a) = smoothstep(0.25, 0.75, a)，ψ_N = 1 − ψ_S，其中 a = (z + 1)/2 ∈ [0,1]。
 *
 * 于是 ψ_N 在 a ≥ 0.75（靠近北极）处为 0 —— 支集不含北极，落在 U_N 里；
 * ψ_S 在 a ≤ 0.25（靠近南极）处为 0 —— 支集不含南极，落在 U_S 里。
 */
export function partition(z: number): { psiNorth: number; psiSouth: number } {
  const a = Math.min(1, Math.max(0, (z + 1) / 2));
  const p = Math.min(1, Math.max(0, (a - 0.25) / 0.5));
  const s = p * p * (3 - 2 * p);
  return { psiNorth: 1 - s, psiSouth: s };
}

/** 弧长/角度换算用 */
export const TAU_CONST = TAU;