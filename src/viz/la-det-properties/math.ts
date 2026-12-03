/**
 * 行列式的余子式展开（纯数学，不碰 DOM）
 *
 *   det A = Σ_j a_{ij} C_{ij},   C_{ij} = (−1)^{i+j} M_{ij}
 *
 * M_{ij} 是划掉第 i 行、第 j 列后剩下的 (n−1) 阶行列式。
 */

export type Matrix = number[][];

/** 2 阶行列式 */
export function det2(m: Matrix): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}

/** 3 阶行列式（萨吕斯展开，作为独立校验） */
export function det3(m: Matrix): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

/** 划掉第 row 行、第 col 列后剩下的矩阵（0 起） */
export function minorOf(m: Matrix, row: number, col: number): Matrix {
  return m
    .filter((_, r) => r !== row)
    .map((line) => line.filter((_, c) => c !== col));
}

export interface ExpansionTerm {
  /** 展开所用的行（0 起） */
  row: number;
  /** 第几列（0 起） */
  col: number;
  /** 该行该列的元素 a_{ij} */
  entry: number;
  /** 余子式 M_{ij} 剩下的矩阵 */
  minor: Matrix;
  minorDet: number;
  /** 代数余子式 C_{ij} = (−1)^{i+j} M_{ij} */
  cofactor: number;
  /** a_{ij} C_{ij} */
  contribution: number;
}

/** 沿第 row 行展开的三项 */
export function expansion(m: Matrix, row: number): ExpansionTerm[] {
  return [0, 1, 2].map((col) => {
    const minor = minorOf(m, row, col);
    const minorDet = det2(minor);
    const cofactor = (row + col) % 2 === 0 ? minorDet : -minorDet;
    const entry = m[row][col];
    return { row, col, entry, minor, minorDet, cofactor, contribution: entry * cofactor };
  });
}

/** 沿某一行展开得到的三阶行列式 */
export function detByExpansion(m: Matrix, row: number): number {
  return expansion(m, row).reduce((sum, term) => sum + term.contribution, 0);
}
