/**
 * 矩阵乘法的纯数学（不碰 DOM）
 *
 * 约定：二维向量记成 `{ x, y }`，2×2 矩阵按「列优先」记成 `{ a, b, c, d }`——
 * 第一列 `(a, b)` 是 e₁ 被送到的地方，第二列 `(c, d)` 是 e₂ 被送到的地方：
 *
 *     A = ⎡ a  c ⎤
 *         ⎣ b  d ⎦
 *
 * 于是 A·(x, y) = x·(a, b) + y·(c, d)。矩阵乘法的几何含义就是
 * 「拿坐标去线性组合两个列向量」——第一栏那条虚线平行四边形画的就是它。
 *
 * 可视化里的「新网格」是整张整数网格在 A 下的像：原网格的竖线 x = k 变成
 * 过 k·b₁、方向沿 b₂ 的直线；横线 y = k 同理。这些直线要用 clipToBox
 * 裁剪到画面正方形里，否则一条线会从屏幕外一直画到屏幕外。
 */

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface Mat2 {
  /** 第一列的第一个分量：e₁ 的像的 x */
  readonly a: number;
  /** 第一列的第二个分量：e₁ 的像的 y */
  readonly b: number;
  /** 第二列的第一个分量：e₂ 的像的 x */
  readonly c: number;
  /** 第二列的第二个分量：e₂ 的像的 y */
  readonly d: number;
}

/** 两个基向量 → 以它们为两列的矩阵 */
export function matFromColumns(b1: Vec2, b2: Vec2): Mat2 {
  return { a: b1.x, b: b1.y, c: b2.x, d: b2.y };
}

/** A·v = x·b₁ + y·b₂ */
export function applyMatrix(m: Mat2, v: Vec2): Vec2 {
  return {
    x: m.a * v.x + m.c * v.y,
    y: m.b * v.x + m.d * v.y,
  };
}

/** 行列式：新网格每个小格子的（带符号）面积倍率 */
export function determinant(m: Mat2): number {
  return m.a * m.d - m.b * m.c;
}

/** 分量各自夹到 [-limit, limit]：端点不会被拖出可读范围 */
export function clampVec(v: Vec2, limit: number): Vec2 {
  return {
    x: Math.min(limit, Math.max(-limit, v.x)),
    y: Math.min(limit, Math.max(-limit, v.y)),
  };
}

/** 分量各自吸附到 step 的整数倍：读数才不会一直是 1.7283… */
export function snapVec(v: Vec2, step: number): Vec2 {
  return { x: snap(v.x, step), y: snap(v.y, step) };
}

function snap(n: number, step: number): number {
  const value = Math.round(n / step) * step;
  // 负零会显示成「-0.00」，归一化掉
  return Object.is(value, -0) ? 0 : value;
}

/**
 * 把「过 p、方向 dir」的整条直线裁剪到矩形 [-halfX, halfX] × [-halfY, halfY]。
 *
 * 返回线段的两端点；完全在矩形外时返回 null。
 * 做法是对 x、y 两个分量各求一次可行的参数区间，再取交集 ——
 * 比逐点采样精确，也不会在斜线密集时抖。
 */
export function clipToRect(
  p: Vec2,
  dir: Vec2,
  halfX: number,
  halfY: number,
): readonly [Vec2, Vec2] | null {
  if (Math.abs(dir.x) < 1e-9 && Math.abs(dir.y) < 1e-9) return null;

  let tMin = Number.NEGATIVE_INFINITY;
  let tMax = Number.POSITIVE_INFINITY;

  const axes: ReadonlyArray<readonly [number, number, number]> = [
    [p.x, dir.x, halfX],
    [p.y, dir.y, halfY],
  ];

  for (const [origin, delta, half] of axes) {
    if (Math.abs(delta) < 1e-9) {
      // 这一维不动：落在框外就整条线不可见
      if (origin < -half || origin > half) return null;
      continue;
    }
    const t0 = (-half - origin) / delta;
    const t1 = (half - origin) / delta;
    tMin = Math.max(tMin, Math.min(t0, t1));
    tMax = Math.min(tMax, Math.max(t0, t1));
  }

  if (!(tMin < tMax)) return null;

  return [
    { x: p.x + dir.x * tMin, y: p.y + dir.y * tMin },
    { x: p.x + dir.x * tMax, y: p.y + dir.y * tMax },
  ];
}

/**
 * 保留两位小数的显示文本，负号用数学减号（U+2212）而不是连字符。
 * 末尾的「−0.00」会被收成「0.00」。
 */
export function format2(n: number): string {
  const rounded = Math.abs(n) < 0.005 ? 0 : n;
  return (rounded < 0 ? '−' : '') + Math.abs(rounded).toFixed(2);
}

/** 同一份数值给 KaTeX 用：ASCII 连字符在数学模式里就是减号 */
export function tex2(n: number): string {
  return format2(n).replace('−', '-');
}
