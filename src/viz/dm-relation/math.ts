/**
 * 关系及其闭包的纯数学部分。
 * 不碰 DOM。
 *
 * 用「邻接矩阵」表示集合 {0,1,2} 上的二元关系，
 * 闭包 = 在保持原关系前提下，为满足某个性质补上最少元素。
 */

/** n×n 的布尔矩阵，Rel[i][j]=1 表示 iRj */
export type Matrix = boolean[][];

/** n×n 全零矩阵 */
export function zeroMatrix(n: number): Matrix {
  return Array.from({ length: n }, () => Array<boolean>(n).fill(false));
}

/** 单位矩阵（对角线为真） */
export function identityMatrix(n: number): Matrix {
  const m = zeroMatrix(n);
  for (let i = 0; i < n; i += 1) m[i][i] = true;
  return m;
}

/** 矩阵的集合并（逐元素或） */
export function orMatrices(a: Matrix, b: Matrix): Matrix {
  const n = a.length;
  const out = zeroMatrix(n);
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1) out[i][j] = a[i][j] || b[i][j];
  return out;
}

/** 复合并集 I ∪ R ∪ R² ∪ … ∪ Rⁿ（做布尔可达闭包） */
export function reachabilityClosure(r: Matrix): Matrix {
  const n = r.length;
  let acc = identityMatrix(n); // I
  let power = r; // R
  let result = orMatrices(acc, power); // I ∪ R
  // 最多 n 步以内即可达到所有可达关系
  for (let k = 1; k < n; k += 1) {
    power = booleanPower(power, r);
    result = orMatrices(result, power);
  }
  return result;
}

/** 布尔矩阵乘法 */
function booleanPower(a: Matrix, b: Matrix): Matrix {
  const n = a.length;
  const out = zeroMatrix(n);
  for (let i = 0; i < n; i += 1)
    for (let k = 0; k < n; k += 1)
      if (a[i][k])
        for (let j = 0; j < n; j += 1) if (b[k][j]) out[i][j] = true;
  return out;
}

/** 自反闭包：r ∪ I */
export function reflexiveClosure(r: Matrix): Matrix {
  return orMatrices(r, identityMatrix(r.length));
}

/** 对称闭包：r ∪ rᵀ */
export function symmetricClosure(r: Matrix): Matrix {
  const n = r.length;
  const out = zeroMatrix(n);
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1) out[i][j] = r[i][j] || r[j][i];
  return out;
}

/** 是否自反：对角线全真 */
export function isReflexive(r: Matrix): boolean {
  return r.every((row, i) => row[i]);
}

/** 是否对称：r[i][j] === r[j][i] */
export function isSymmetric(r: Matrix): boolean {
  const n = r.length;
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1)
      if (r[i][j] !== r[j][i]) return false;
  return true;
}

/** 是否传递：若 iRj 且 jRk 则 iRk */
export function isTransitive(r: Matrix): boolean {
  const n = r.length;
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1)
      if (r[i][j])
        for (let k = 0; k < n; k += 1) if (r[j][k] && !r[i][k]) return false;
  return true;
}

/** 检查一列布尔值是否相同（用于每步差集） */
export function countTrue(row: readonly boolean[]): number {
  return row.reduce((sum, v) => sum + (v ? 1 : 0), 0);
}