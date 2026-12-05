/**
 * 二阶方程分类 · 纯数学
 *
 * 主部   A u_xx + 2B u_xy + C u_yy + … = 0
 * 判别式 Δ = B² − AC
 *
 *   Δ < 0 → 椭圆（Laplace：A=1, B=0, C=1，Δ = −1）
 *   Δ = 0 → 抛物（热方程：A=1, B=0, C=0，Δ = 0）
 *   Δ > 0 → 双曲（波动：A=1, B=0, C=−1，Δ = 1）
 *
 * 特征线：沿特征方向 (dy/dx) = (B ± √Δ)/A，主部被消掉。
 *   双曲时 √Δ 是实数，两条实特征族 dx/dy 成 X 形；
 *   抛物时两支重合，只剩一族水平线（t = const）；
 *   椭圆时 √Δ 纯虚，无实特征线 —— 走到复域里去。
 *
 * 斜率 dy/dx = λ 的直线特征：Δ = 0 时是 ±1。
 */

export type Kind = 'elliptic' | 'parabolic' | 'hyperbolic';

export interface Coeffs {
  a: number;
  b: number;
  c: number;
}

export interface Classification {
  /** B² − AC */
  disc: number;
  kind: Kind;
  /** 特征斜率 (B ± √Δ)/A；椭圆时只有实部 */
  slopes: readonly [number, number];
  /** 是否有实特征线 */
  realCharacteristics: boolean;
  /** 典型方程名 */
  example: string;
}

export function discriminant(coeffs: Coeffs): number {
  const { a, b, c } = coeffs;
  return b * b - a * c;
}

export function classify(coeffs: Coeffs): Classification {
  const disc = discriminant(coeffs);
  const { a, b } = coeffs;
  const aSafe = Math.abs(a) < 1e-9 ? 1e-9 : a;
  const tol = 1e-9;

  if (disc > tol) {
    const root = Math.sqrt(disc);
    return {
      disc,
      kind: 'hyperbolic',
      slopes: [(b + root) / aSafe, (b - root) / aSafe],
      realCharacteristics: true,
      example: '波动方程 u_tt = c² u_xx',
    };
  }
  if (disc < -tol) {
    return {
      disc,
      kind: 'elliptic',
      slopes: [b / aSafe, b / aSafe],
      realCharacteristics: false,
      example: 'Laplace 方程 Δu = 0',
    };
  }
  return {
    disc: 0,
    kind: 'parabolic',
    slopes: [b / aSafe, b / aSafe],
    realCharacteristics: true,
    example: '热方程 u_t = u_xx',
  };
}

export const KIND_LABEL: Record<Kind, string> = {
  elliptic: '椭圆型',
  parabolic: '抛物型',
  hyperbolic: '双曲型',
};

/**
 * 判别式 B² − AC 在 (A, C) 平面上沿直线 A + C = 2 的取值。
 * B 固定为 0 时 Δ = −AC，A + C = 2 ⇒ Δ = A² − 2A。
 */
export function discAlongTrace(a: number): number {
  return a * a - 2 * a;
}

/**
 * 特征线：过原点、斜率 λ 的两条直线（只用第一、三象限的射线，
 * 让画面保持稳定，不在屏幕外乱窜）。
 */
export function characteristicRay(slope: number, length: number): readonly [readonly [number, number], readonly [number, number]] {
  const norm = Math.hypot(1, slope);
  const dx = length / norm;
  const dy = slope * dx;
  return [
    [-dx, -dy],
    [dx, dy],
  ] as const;
}

/**
 * 抛物型的一条特征族：斜率无穷大（竖直）时退化成 x = const，
 * 这里统一用斜率表达，竖直情形用 slope = Infinity 的哨兵。
 */
export function isVertical(slope: number): boolean {
  return !Number.isFinite(slope) || Math.abs(slope) > 1e6;
}

/** 判别式随 B 变化的曲线：Δ(B) = B² − AC */
export function discOfB(b: number, ac: number): number {
  return b * b - ac;
}

/** 三种符号对应的「形状」提示，供面板文字使用 */
export function kindHint(kind: Kind): string {
  switch (kind) {
    case 'hyperbolic':
      return '两条实特征线交叉，扰动沿特征线传播。';
    case 'parabolic':
      return '两支特征线重合，只剩一族。';
    default:
      return '没有实特征线，扰动处处即时影响。';
  }
}
