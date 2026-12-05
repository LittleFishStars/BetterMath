/**
 * 单应（射影映射）与四点决定：纯数学。
 * 用 h33 = 1 的归一化，把四组对应点写成 8 个线性方程解出其余 8 个系数。
 */
export interface Vec2 {
  x: number;
  y: number;
}

/** 行优先 3×3 矩阵，最后一个系数固定为 1 */
export type Mat3 = number[];

export const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** 单位正方形的四个顶点（按逆时针） */
export const SQUARE: readonly Vec2[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

function solveLinear(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  const rows = matrix.map((r, i) => [...r, rhs[i]]);
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    }
    if (Math.abs(rows[pivot][col]) < 1e-10) return null;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    const div = rows[col][col];
    for (let j = col; j <= n; j += 1) rows[col][j] /= div;
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = rows[r][col];
      for (let j = col; j <= n; j += 1) rows[r][j] -= factor * rows[col][j];
    }
  }
  return rows.map((r) => r[n]);
}

/** 源正方形 → 目标四边形 的单应矩阵；退化时返回 null */
export function homographyFromQuad(dst: readonly Vec2[]): Mat3 | null {
  if (dst.length !== 4 || !isGeneral(dst)) return null;
  const matrix: number[][] = [];
  const rhs: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const [u, v] = [SQUARE[i].x, SQUARE[i].y];
    const { x, y } = dst[i];
    matrix.push([u, v, 1, 0, 0, 0, -x * u, -x * v]);
    rhs.push(x);
    matrix.push([0, 0, 0, u, v, 1, -y * u, -y * v]);
    rhs.push(y);
  }
  const h = solveLinear(matrix, rhs);
  return h ? [...h, 1] : null;
}

/** 作用到仿射点；落在无穷远时返回 null */
export function applyHomography(m: Mat3, p: Vec2): Vec2 | null {
  const w = m[6] * p.x + m[7] * p.y + m[8];
  if (Math.abs(w) < 1e-10) return null;
  return {
    x: (m[0] * p.x + m[1] * p.y + m[2]) / w,
    y: (m[3] * p.x + m[4] * p.y + m[5]) / w,
  };
}

/** 两矩阵的线性插值，用来做「从恒等变到单应」的动画 */
export function blendMat(a: Mat3, b: Mat3, p: number): Mat3 {
  return a.map((value, i) => value + (b[i] - value) * p);
}

/** 三点共线的判据（面积的两倍） */
export function cross2(a: Vec2, b: Vec2, c: Vec2): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** 无三点共线（四点决定单应的条件） */
export function isGeneral(points: readonly Vec2[]): boolean {
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      for (let k = j + 1; k < points.length; k += 1) {
        if (Math.abs(cross2(points[i], points[j], points[k])) < 1e-4) return false;
      }
    }
  }
  return true;
}

/** 行列式（用来显示映射是否退化） */
export function determinant(m: Mat3): number {
  return (
    m[0] * (m[4] * m[8] - m[5] * m[7]) -
    m[1] * (m[3] * m[8] - m[5] * m[6]) +
    m[2] * (m[3] * m[7] - m[4] * m[6])
  );
}
