/**
 * 柱面、锥面与旋转面 · 纯数学
 *
 * ① 旋转面：xOz 平面里的母线记作 (r(v), v)，绕 z 轴转过方位角 az 后
 *    得到 P(az, v) = (r(v)cos az, r(v)sin az, v)。柱面、锥面、球面、
 *    单叶双曲面都是这条式子，只是母线形状不同。
 *
 * ② 柱面与锥面：准线固定，母线要么互相平行（柱面），要么交于顶点（锥面）。
 *    用一个参数 k 把两者连成同一条连续路径，柱面因此连续变形为锥面。
 *
 * 这里只算几何与方程，不碰 DOM。
 */

export type V3 = readonly [number, number, number];

export const TAU = Math.PI * 2;

/* ─────────────────────── ① 旋转面：母线 ─────────────────────── */

export type ProfileId = 'cylinder' | 'cone' | 'sphere' | 'boloid';

export interface Profile {
  id: ProfileId;
  label: string;
  /** 母线两端的高度 */
  vmin: number;
  vmax: number;
  /** 母线上高度 v 处到 z 轴的距离 */
  r: (v: number) => number;
  /** 曲面方程（TeX，不带 $） */
  tex: string;
  /** 一句话注解 */
  note: string;
}

export const PROFILES: readonly Profile[] = [
  {
    id: 'cylinder',
    label: '柱面',
    vmin: -1.2,
    vmax: 1.2,
    r: () => 0.9,
    tex: 'x^2+y^2=R^2',
    note: '直母线绕与其平行的轴旋转',
  },
  {
    id: 'cone',
    label: '锥面',
    vmin: 0,
    vmax: 1.25,
    r: (v) => 0.8 * v,
    tex: 'x^2+y^2=k^2 z^2',
    note: '过定点的直母线绕轴旋转',
  },
  {
    id: 'sphere',
    label: '球面',
    vmin: -1.15,
    vmax: 1.15,
    r: (v) => Math.sqrt(Math.max(0, 1.15 ** 2 - v * v)),
    tex: 'x^2+y^2+z^2=R^2',
    note: '半圆绕直径旋转',
  },
  {
    id: 'boloid',
    label: '单叶双曲面',
    vmin: -1.2,
    vmax: 1.2,
    r: (v) => Math.sqrt(0.42 + 0.36 * v * v),
    tex: 'x^2+y^2-k^2 z^2=1',
    note: '双曲线绕轴旋转',
  },
];

export function profileById(id: ProfileId): Profile {
  return PROFILES.find((item) => item.id === id) ?? PROFILES[0];
}

/** 母线绕 z 轴转 az 角后的点 */
export function revolvePoint(az: number, v: number, profile: Profile): V3 {
  const r = profile.r(v);
  return [r * Math.cos(az), r * Math.sin(az), v];
}

/** 母线上的点列（当前转到 az） */
export function profileCurveAt(id: ProfileId, az: number, steps = 64): V3[] {
  const profile = profileById(id);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const v = profile.vmin + ((profile.vmax - profile.vmin) * i) / steps;
    return revolvePoint(az, v, profile);
  });
}

/** 高度 c 处水平截线的半径；母线在该高度没有点时返回 null */
export function profileRadiusAt(id: ProfileId, c: number): number | null {
  const profile = profileById(id);
  if (c < profile.vmin - 1e-9 || c > profile.vmax + 1e-9) return null;
  return Math.max(0, profile.r(c));
}

/** 高度 z 处、半径 r 的水平圆 */
export function circleAt(z: number, r: number, steps = 76): V3[] {
  return Array.from(
    { length: steps + 1 },
    (_, i) => [r * Math.cos((i / steps) * TAU), r * Math.sin((i / steps) * TAU), z] as const,
  );
}

/* ─────────────────────── ② 柱面 ↔ 锥面 ─────────────────────── */

/** 准线圆半径、准线所在高度、顶点高度 */
export const RAIL_R = 1;
export const SWEEP_H = 1.25;
export const APEX: V3 = [0, 0, SWEEP_H];

/** 准线圆（z = 0 平面内）上方位角 theta 处的点 */
export function railPoint(theta: number): V3 {
  return [RAIL_R * Math.cos(theta), RAIL_R * Math.sin(theta), 0];
}

/**
 * 柱面与锥面的连续插值曲面。
 *
 * k = 0：所有母线竖直向上、互相平行 —— 柱面。
 * k = 1：所有母线从准线指向顶点、彼此共点 —— 锥面。
 * 中间 k 让母线既不完全平行也不交于一点，曲面连续变形。
 *
 * 沿母线参数 s ∈ [0,1]，高度恒为 z = s·SWEEP_H。
 */
export function morphPoint(theta: number, s: number, k: number): V3 {
  const rail = railPoint(theta);
  // k = 0 时整条竖直母线；k = 1 时从准线点线性收拢到顶点
  const radial = (1 - k) + k * (1 - s);
  return [rail[0] * radial, rail[1] * radial, s * SWEEP_H];
}

/** 高度 z 处水平截线的半径：柱面恒为 RAIL_R，锥面线性收缩到 0 */
export function morphRadius(z: number, k: number): number | null {
  if (z < -1e-9 || z > SWEEP_H + 1e-9) return null;
  return Math.max(0, RAIL_R * (1 - k * (z / SWEEP_H)));
}

/** 一条母线上的点列 */
export function morphGeneratrix(theta: number, k: number, steps = 18): V3[] {
  return Array.from({ length: steps + 1 }, (_, i) => morphPoint(theta, i / steps, k));
}
