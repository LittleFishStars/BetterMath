/**
 * 逆矩阵与初等变换（纯数学，不碰 DOM）
 *
 * 把 [A | I] 一起做行变换：每一步都是左乘一个初等矩阵 E_k。
 * 做完之后 E_k⋯E_1 A = I，于是 E_k⋯E_1 = A⁻¹ —— 右边那块就是记录下来的乘积。
 *
 * 这里实现 2×2 的高斯-若尔当消元，返回每一行变换与两边矩阵的状态，
 * 页面只负责把这些状态插值画出来。
 */

export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export const IDENTITY: Mat2 = { a: 1, b: 0, c: 0, d: 1 };

export const det2 = (m: Mat2): number => m.a * m.d - m.b * m.c;

export const mul2 = (p: Mat2, q: Mat2): Mat2 => ({
  a: p.a * q.a + p.b * q.c,
  b: p.a * q.b + p.b * q.d,
  c: p.c * q.a + p.d * q.c,
  d: p.c * q.b + p.d * q.d,
});

/** 逆矩阵；奇异时返回 null */
export function inverse2(m: Mat2): Mat2 | null {
  const d = det2(m);
  if (Math.abs(d) < 1e-12) return null;
  return {
    a: m.d / d,
    b: -m.b / d,
    c: -m.c / d,
    d: m.a / d,
  };
}

export type RowOp =
  | { kind: 'scale'; row: 0 | 1; factor: number }
  | { kind: 'eliminate'; row: 0 | 1; source: 0 | 1; factor: number };

export interface ElimStep {
  /** 这一步做完之后，左边（A 所在的一侧） */
  left: Mat2;
  /** 这一步做完之后，右边（I 所在的一侧，即已累积的 E） */
  right: Mat2;
  op: RowOp;
}

const scaleRow = (m: Mat2, i: 0 | 1, k: number): Mat2 =>
  i === 0
    ? { a: m.a * k, b: m.b * k, c: m.c, d: m.d }
    : { a: m.a, b: m.b, c: m.c * k, d: m.d * k };

/** target ← target + k · source */
const addRow = (m: Mat2, target: 0 | 1, source: 0 | 1, k: number): Mat2 => {
  if (target === 1 && source === 0) {
    return { a: m.a, b: m.b, c: m.c + k * m.a, d: m.d + k * m.b };
  }
  if (target === 0 && source === 1) {
    return { a: m.a + k * m.c, b: m.b + k * m.d, c: m.c, d: m.d };
  }
  return m;
};

const EPS = 1e-9;

/**
 * 高斯-若尔当消元：把 A 化成 I，同时记录右边的乘积。
 *
 * steps 按发生顺序排列；每一步的 left/right 是**做完之后**的状态，
 * 页面用上一步的状态到这一步的状态做插值。
 */
export function reduceToIdentity(A: Mat2): { steps: ElimStep[]; inverse: Mat2 | null } {
  const steps: ElimStep[] = [];
  let left: Mat2 = { ...A };
  let right: Mat2 = { ...IDENTITY };

  // 第一列：把左上角化成 1
  if (Math.abs(left.a) < EPS) {
    if (Math.abs(left.c) < EPS) return { steps, inverse: null };
    // 交换两行，等价于 target ← target + source 之类的组合，这里单独处理
    left = { a: left.c, b: left.d, c: left.a, d: left.b };
    right = { a: right.c, b: right.d, c: right.a, d: right.b };
    steps.push({ left, right, op: { kind: 'scale', row: 0, factor: 1 } });
  }
  if (Math.abs(left.a - 1) > EPS) {
    const k = 1 / left.a;
    left = scaleRow(left, 0, k);
    right = scaleRow(right, 0, k);
    steps.push({ left, right, op: { kind: 'scale', row: 0, factor: k } });
  }

  // 消掉左下角
  if (Math.abs(left.c) > EPS) {
    const k = -left.c;
    left = addRow(left, 1, 0, k);
    right = addRow(right, 1, 0, k);
    steps.push({ left, right, op: { kind: 'eliminate', row: 1, source: 0, factor: k } });
  }

  // 第二列：把右下角化成 1
  if (Math.abs(left.d) < EPS) return { steps, inverse: null };
  if (Math.abs(left.d - 1) > EPS) {
    const k = 1 / left.d;
    left = scaleRow(left, 1, k);
    right = scaleRow(right, 1, k);
    steps.push({ left, right, op: { kind: 'scale', row: 1, factor: k } });
  }

  // 回代消掉右上角
  if (Math.abs(left.b) > EPS) {
    const k = -left.b;
    left = addRow(left, 0, 1, k);
    right = addRow(right, 0, 1, k);
    steps.push({ left, right, op: { kind: 'eliminate', row: 0, source: 1, factor: k } });
  }

  return { steps, inverse: right };
}

/** 数值的短写法：0.5 写成 ½，其余保留两位 */
export function factorText(k: number): string {
  const abs = Math.abs(k);
  if (Math.abs(abs - 0.5) < 1e-9) return '½';
  return String(Number(abs.toFixed(2)));
}
