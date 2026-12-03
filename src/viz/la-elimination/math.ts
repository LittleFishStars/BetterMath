/**
 * 高斯消元（纯数学，不碰 DOM）
 *
 * 把增广矩阵逐列消成行阶梯形，并记下每一步的行变换，
 * 供可视化逐帧播放：before → after 之间可以线性插值。
 */

export type Matrix = number[][];

export interface RowOp {
  kind: 'swap' | 'eliminate';
  /** 被修改 / 被换到的行（0 起） */
  target: number;
  /** 主元所在行，或交换的另一行 */
  source: number;
  /** 消元时的倍数：target ← target − multiplier · source */
  multiplier: number;
  /** 这一步处理的列（0 起） */
  col: number;
  before: Matrix;
  after: Matrix;
}

export interface Elimination {
  steps: RowOp[];
  /** states[0] 是初始矩阵，states[k] 是第 k 步之后 */
  states: Matrix[];
  /** 主元所在的列（0 起） */
  pivotCols: number[];
  rank: number;
  swapped: boolean;
}

function clone(m: Matrix): Matrix {
  return m.map((row) => [...row]);
}

/**
 * 消元。pivot='first' 只在主元为 0 时向下找非零行；
 * pivot='max' 取该列绝对值最大的行（部分主元法）。
 */
export function eliminate(
  a: Matrix,
  b: readonly number[],
  pivot: 'first' | 'max' = 'first',
): Elimination {
  const rows = a.length;
  const cols = a[0].length;
  const m = a.map((row, i) => [...row, b[i] ?? 0]);

  const steps: RowOp[] = [];
  const states: Matrix[] = [clone(m)];
  const pivotCols: number[] = [];
  let swapped = false;
  let pivotRow = 0;

  for (let col = 0; col < cols && pivotRow < rows; col += 1) {
    let best = pivotRow;
    if (pivot === 'max') {
      for (let r = pivotRow + 1; r < rows; r += 1) {
        if (Math.abs(m[r][col]) > Math.abs(m[best][col]) + 1e-12) best = r;
      }
    } else if (Math.abs(m[pivotRow][col]) < 1e-12) {
      for (let r = pivotRow + 1; r < rows; r += 1) {
        if (Math.abs(m[r][col]) > 1e-12) {
          best = r;
          break;
        }
      }
    }

    if (Math.abs(m[best][col]) < 1e-9) continue;

    if (best !== pivotRow) {
      const before = clone(m);
      const temp = m[pivotRow];
      m[pivotRow] = m[best];
      m[best] = temp;
      steps.push({ kind: 'swap', target: pivotRow, source: best, multiplier: 1, col, before, after: clone(m) });
      states.push(clone(m));
      swapped = true;
    }

    pivotCols.push(col);
    const pivotValue = m[pivotRow][col];
    for (let r = pivotRow + 1; r < rows; r += 1) {
      const factor = m[r][col] / pivotValue;
      if (Math.abs(factor) < 1e-12) {
        m[r][col] = 0;
        continue;
      }
      const before = clone(m);
      for (let c = 0; c <= cols; c += 1) m[r][c] -= factor * m[pivotRow][c];
      m[r][col] = 0;
      steps.push({
        kind: 'eliminate',
        target: r,
        source: pivotRow,
        multiplier: factor,
        col,
        before,
        after: clone(m),
      });
      states.push(clone(m));
    }
    pivotRow += 1;
  }

  return { steps, states, pivotCols, rank: pivotCols.length, swapped };
}

/** 上三角（每个对角元都非零）回代，返回 [x₁, …, xₙ] */
export function solveUpper(m: Matrix): number[] | null {
  const n = m.length;
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let sum = m[i][n];
    for (let j = i + 1; j < n; j += 1) sum -= m[i][j] * x[j];
    if (Math.abs(m[i][i]) < 1e-9) return null;
    x[i] = sum / m[i][i];
  }
  return x;
}

/** 3 阶行列式 */
export function det3(m: Matrix): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

/** 两个矩阵按 p 逐元素插值 */
export function blendMatrix(from: Matrix, to: Matrix, p: number): Matrix {
  return from.map((row, r) => row.map((value, c) => value + ((to[r]?.[c] ?? value) - value) * p));
}

/** 行变换的写法：R₂ ← R₂ − 2R₁ */
export function opLabel(op: RowOp): string {
  if (op.kind === 'swap') return `R${op.target + 1} ↔ R${op.source + 1}`;
  const sign = op.multiplier >= 0 ? '−' : '+';
  const magnitude = Number(Math.abs(op.multiplier).toFixed(2));
  return `R${op.target + 1} ← R${op.target + 1} ${sign} ${magnitude}R${op.source + 1}`;
}
