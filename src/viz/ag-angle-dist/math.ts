/** 点到平面距离 · 纯数学（平面 x + 2y + 2z = 6） */
export type V3 = readonly [number, number, number];

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** 平面法向量 (1,2,2)，模长恰为 3 */
export const NORMAL: V3 = [1, 2, 2];
export const NORMAL_LENGTH = Math.hypot(NORMAL[0], NORMAL[1], NORMAL[2]); // 3
export const PLANE_CONSTANT = -6;

/** 平面内的一点：2 + 2×1 + 2×1 = 6 */
export const PLANE_ORIGIN: V3 = [2, 1, 1];

/** 平面的一组单位正交基 */
export const E1: V3 = (() => {
  const v: V3 = [2, -1, 0];
  const n = Math.hypot(...v);
  return [v[0] / n, v[1] / n, v[2] / n];
})();
export const E2: V3 = (() => {
  const n = NORMAL.map((c) => c / NORMAL_LENGTH) as unknown as V3;
  const v = cross(n, E1);
  const len = Math.hypot(...v);
  return [v[0] / len, v[1] / len, v[2] / len];
})();

/** 动点 P₀(u) = (1, u, 2-u/2)，代入平面得 Ax₀+By₀+Cz₀+D = u-1 */
export function pointAt(u: number): V3 {
  return [1, u, 2 - 0.5 * u];
}

export function signedValue(p: V3): number {
  return NORMAL[0] * p[0] + NORMAL[1] * p[1] + NORMAL[2] * p[2] + PLANE_CONSTANT;
}

/** d = |Ax₀+By₀+Cz₀+D| / √(A²+B²+C²)，本例 = |u-1|/3 */
export function pointPlaneDistance(p: V3): number {
  return Math.abs(signedValue(p)) / NORMAL_LENGTH;
}

/** 垂足 F = P₀ - (Ax₀+By₀+Cz₀+D)/(A²+B²+C²) · n */
export function footOf(p: V3): V3 {
  const s = signedValue(p) / (NORMAL_LENGTH * NORMAL_LENGTH);
  return sub(p, mul(NORMAL, s));
}

/** 平面上的一片网格 */
export function planePatch(half: number): V3[] {
  return [
    add(add(PLANE_ORIGIN, mul(E1, -half)), mul(E2, -half)),
    add(add(PLANE_ORIGIN, mul(E1, half)), mul(E2, -half)),
    add(add(PLANE_ORIGIN, mul(E1, half)), mul(E2, half)),
    add(add(PLANE_ORIGIN, mul(E1, -half)), mul(E2, half)),
  ];
}

/** 第一幕里的「许多条斜线」的落点，围绕垂足分布 */
export function candidatePoints(foot: V3): V3[] {
  const offsets: readonly (readonly [number, number])[] = [
    [-0.7, -0.45],
    [0.65, -0.5],
    [-0.6, 0.55],
    [0.7, 0.5],
    [0, -0.85],
  ];
  return offsets.map(([a, b]) => add(add(foot, mul(E1, a)), mul(E2, b)));
}
