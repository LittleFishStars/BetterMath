/**
 * 矩阵运算与分块（纯数学，不碰 DOM）
 *
 * 三件事：
 *   ① 加法是逐点相加：(A+B)v = Av + Bv，对每个 v 都成立 —— 不是复合；
 *   ② 乘法的每一列都是 A 各列的组合：AB 的第 j 列 = Σ b_kj · a_k；
 *   ③ 分块乘法：把 4×4 切成 2×2 的块，C_ij = Σ_k A_ik B_kj 与逐元素乘法一致。
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export const IDENTITY: Mat2 = { a: 1, b: 0, c: 0, d: 1 };

export function mat(a: number, b: number, c: number, d: number): Mat2 {
  return { a, b, c, d };
}

export const apply = (m: Mat2, v: Vec2): Vec2 => ({
  x: m.a * v.x + m.b * v.y,
  y: m.c * v.x + m.d * v.y,
});

export const addMat = (p: Mat2, q: Mat2): Mat2 => ({
  a: p.a + q.a,
  b: p.b + q.b,
  c: p.c + q.c,
  d: p.d + q.d,
});

/** 复合：先 q 后 p */
export const mulMat = (p: Mat2, q: Mat2): Mat2 => ({
  a: p.a * q.a + p.b * q.c,
  b: p.a * q.b + p.b * q.d,
  c: p.c * q.a + p.d * q.c,
  d: p.c * q.b + p.d * q.d,
});

export const det = (m: Mat2): number => m.a * m.d - m.b * m.c;

/** 第 j 列（j 取 0 或 1） */
export const column = (m: Mat2, j: 0 | 1): Vec2 =>
  j === 0 ? { x: m.a, y: m.c } : { x: m.b, y: m.d };

/** 第 i 行 */
export const row = (m: Mat2, i: 0 | 1): Vec2 =>
  i === 0 ? { x: m.a, y: m.b } : { x: m.c, y: m.d };

/** 单位圆采样，用来画「圆被送成椭圆」 */
export function circlePoints(segments = 160): Vec2[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = (i / segments) * Math.PI * 2;
    return { x: Math.cos(t), y: Math.sin(t) };
  });
}

/** 线性组合 c1·v1 + c2·v2 */
export const combine = (c1: number, v1: Vec2, c2: number, v2: Vec2): Vec2 => ({
  x: c1 * v1.x + c2 * v2.x,
  y: c1 * v1.y + c2 * v2.y,
});

/* ── 4×4 与 2×2 分块 ─────────────────────────────────── */

/** 方阵，行优先 */
export type Square = number[][];
/** 2×2 的块 */
export type Block = number[][];

export function blockOf(m: Square, bi: number, bj: number): Block {
  const half = m.length / 2;
  return [0, 1].map((r) => [0, 1].map((c) => m[bi * half + r][bj * half + c]));
}

export function blocksOf(m: Square): Block[][] {
  const size = m.length / 2;
  return Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => blockOf(m, i, j)),
  );
}

export function fromBlocks(blocks: Block[][]): Square {
  const size = blocks.length;
  const half = blocks[0][0].length;
  const out: Square = Array.from({ length: size * half }, () =>
    Array.from({ length: size * half }, () => 0),
  );
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      for (let r = 0; r < half; r += 1) {
        for (let c = 0; c < half; c += 1) {
          out[i * half + r][j * half + c] = blocks[i][j][r][c];
        }
      }
    }
  }
  return out;
}

/** 2×2 块乘法 */
export function mulBlock(p: Block, q: Block): Block {
  const out: Block = [
    [0, 0],
    [0, 0],
  ];
  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      out[i][j] = p[i][0] * q[0][j] + p[i][1] * q[1][j];
    }
  }
  return out;
}

export function addBlock(p: Block, q: Block): Block {
  return [0, 1].map((i) => [0, 1].map((j) => p[i][j] + q[i][j]));
}

/** 逐元素乘法，用来核对分块结果 */
export function mulSquare(p: Square, q: Square): Square {
  const n = p.length;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) =>
      Array.from({ length: n }, (_, k) => p[i][k] * q[k][j]).reduce((s, v) => s + v, 0),
    ),
  );
}

/**
 * 分块乘法：C_ij = Σ_k A_ik B_kj。
 *
 * 返回每一块的加项，页面要同时展示「两个乘积」与「相加的结果」。
 */
export function blockProduct(
  a: Square,
  b: Square,
  i: number,
  j: number,
): { terms: Block[]; sum: Block } {
  const ab = blocksOf(a);
  const bb = blocksOf(b);
  const terms = ab[i].map((_, k) => mulBlock(ab[i][k], bb[k][j]));
  const sum = terms.reduce((acc, term) => (acc ? addBlock(acc, term) : term));
  return { terms, sum };
}
