/**
 * 向量组的秩与线性相关性（纯数学，不碰 DOM）
 *
 * 三维：三个向量线性无关 ⇔ 以它们为棱的平行六面体体积非零 ⇔ det ≠ 0。
 * 二维：三个向量一定线性相关；秩只能是 1（共线）或 2（张成平面），
 *       秩 2 时可以把第三个向量写成前两个的组合。
 */

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

export function det2(a: V2, b: V2): number {
  return a[0] * b[1] - a[1] * b[0];
}

export function det3(a: V3, b: V3, c: V3): number {
  return (
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    a[1] * (b[0] * c[2] - b[2] * c[0]) +
    a[2] * (b[0] * c[1] - b[1] * c[0])
  );
}

export function length2(v: V2): number {
  return Math.hypot(v[0], v[1]);
}

/** 三维场景里固定不变的两个向量 */
export const V1: V3 = [1, 0.3, 0.2];
export const V2: V3 = [0.2, 1, 0.1];

/** 第三个向量：0.8·v₁ + 0.5·v₂，再沿 z 抬升 h */
export function thirdVector(h: number): V3 {
  return [0.8 * V1[0] + 0.5 * V2[0], 0.8 * V1[1] + 0.5 * V2[1], 0.8 * V1[2] + 0.5 * V2[2] + h];
}

/** 平行六面体的 12 条棱 */
export function boxEdges(v1: V3, v2: V3, v3: V3): Array<[V3, V3]> {
  const corner = (i: number, j: number, k: number): V3 => [
    i * v1[0] + j * v2[0] + k * v3[0],
    i * v1[1] + j * v2[1] + k * v3[1],
    i * v1[2] + j * v2[2] + k * v3[2],
  ];
  const edges: Array<[V3, V3]> = [];
  for (const i of [0, 1]) {
    for (const j of [0, 1]) {
      for (const k of [0, 1]) {
        if (i === 0) edges.push([corner(i, j, k), corner(1, j, k)]);
        if (j === 0) edges.push([corner(i, j, k), corner(i, 1, k)]);
        if (k === 0) edges.push([corner(i, j, k), corner(i, j, 1)]);
      }
    }
  }
  return edges;
}

export interface PlaneRelation {
  /** 0、1、2 */
  rank: number;
  /** 秩 2 且前两个向量无关时：v₃ = alpha·v₁ + beta·v₂ */
  alpha: number | null;
  beta: number | null;
  /** 前两个向量共线时，v₂ = k·v₁（或反过来） */
  collinear: { which: 'v2' | 'v1'; k: number } | null;
}

/** 平面内三个向量的秩与关系 */
export function analysePlane(v1: V2, v2: V2, v3: V2): PlaneRelation {
  const eps = 1e-6;
  const n1 = det2(v2, v3);
  const n2 = det2(v3, v1);
  const n3 = det2(v1, v2);

  if (Math.abs(n1) > eps || Math.abs(n2) > eps || Math.abs(n3) > eps) {
    if (Math.abs(n3) > eps) {
      return { rank: 2, alpha: -n1 / n3, beta: -n2 / n3, collinear: null };
    }
    // v₁ 与 v₂ 共线，v₃ 在直线外
    if (Math.abs(n2) > eps) {
      return { rank: 2, alpha: null, beta: null, collinear: { which: 'v2', k: -n1 / n2 } };
    }
    return { rank: 2, alpha: null, beta: null, collinear: { which: 'v1', k: -n2 / n1 } };
  }

  if (length2(v1) > eps || length2(v2) > eps || length2(v3) > eps) {
    return { rank: 1, alpha: null, beta: null, collinear: null };
  }
  return { rank: 0, alpha: null, beta: null, collinear: null };
}
