/**
 * 二次曲面主轴化 · 纯数学
 *
 * 二次型 Q(x,y) = a x² + 2b xy + c y²，对称矩阵 A = [[a, b], [b, c]]。
 * 正交对角化：取主轴角 θ = ½·atan2(2b, a−c)，在新坐标 (u, v) 下
 *   Q = λ₁ u² + λ₂ v²，交叉项消失；
 * λ₁, λ₂ 是 A 的特征值，特征向量 (cosθ, sinθ) 给出第一条主轴方向。
 *
 * 这里只算几何，不碰 DOM。
 */

export type V2 = readonly [number, number];

export interface Eigen2 {
  l1: number;
  l2: number;
  /** 主轴角：第一条主轴与 x 轴的夹角 */
  theta: number;
}

/** 2×2 对称矩阵的特征值与主轴角 */
export function eigen2x2(a: number, b: number, c: number): Eigen2 {
  const tr = a + c;
  const disc = Math.sqrt(Math.max(0, (a - c) ** 2 + 4 * b * b));
  return {
    l1: (tr + disc) / 2,
    l2: (tr - disc) / 2,
    theta: 0.5 * Math.atan2(2 * b, a - c),
  };
}

/**
 * 新坐标系（绕原点转 θ）下的交叉项系数：
 *   cross = (c − a)·sinθ·cosθ + b·(cos²θ − sin²θ)
 * θ = 主轴角时它为 0。
 */
export function crossTerm(a: number, b: number, c: number, theta: number): number {
  return (
    (c - a) * Math.sin(theta) * Math.cos(theta) +
    b * (Math.cos(theta) ** 2 - Math.sin(theta) ** 2)
  );
}

export type CurveKind = 'ellipse' | 'hyperbola' | 'degenerate';

/** 曲线类型：λ₁λ₂ > 0 椭圆；< 0 双曲线；否则退化 */
export function curveKind(a: number, b: number, c: number): CurveKind {
  const { l1, l2 } = eigen2x2(a, b, c);
  if (l1 > 1e-9 && l2 > 1e-9) return 'ellipse';
  if (l1 * l2 < -1e-9) return 'hyperbola';
  return 'degenerate';
}

/** 采样时超出这个半径的段会被裁掉，避免曲线跑出视野 */
const VIEW_R = 2.5;

/**
 * 采样二次曲线 Q(x, y) = 1（按当前矩阵）。
 *
 * 椭圆：t ∈ [0, 2π] 匀速；双曲线 λ₁>0>λ₂：u = ±cosh s/√λ₁，v = sinh s/√(−λ₂)，
 * s ∈ [−2.4, 2.4]。超出 VIEW_R 的参数段被裁掉，返回若干条落在视野内的折线。
 */
export function quadricCurves(a: number, b: number, c: number): V2[][] {
  const { l1, l2, theta } = eigen2x2(a, b, c);
  const ca = Math.cos(theta);
  const sa = Math.sin(theta);
  const toXY = (u: number, v: number): V2 => [ca * u - sa * v, sa * u + ca * v];

  const out: V2[][] = [];

  if (l1 > 1e-9 && l2 > 1e-9) {
    // 椭圆：一整圈，按视野切成若干段
    const N = 160;
    let seg: V2[] = [];
    for (let i = 0; i <= N; i += 1) {
      const t = (i / N) * Math.PI * 2;
      const p = toXY(Math.cos(t) / Math.sqrt(l1), Math.sin(t) / Math.sqrt(l2));
      if (Math.hypot(p[0], p[1]) <= VIEW_R) {
        seg.push(p);
      } else if (seg.length > 1) {
        out.push(seg);
        seg = [];
      } else {
        seg = [];
      }
    }
    if (seg.length > 1) out.push(seg);
    return out;
  }

  if (l1 > 1e-9 && l2 < -1e-9) {
    // 双曲线：左右两支
    for (const sign of [1, -1]) {
      let seg: V2[] = [];
      const S = 2.4;
      const N = 120;
      for (let i = 0; i <= N; i += 1) {
        const s = -S + (2 * S * i) / N;
        const u = (sign * Math.cosh(s)) / Math.sqrt(l1);
        const v = Math.sinh(s) / Math.sqrt(-l2);
        const p = toXY(u, v);
        if (Math.hypot(p[0], p[1]) <= VIEW_R) {
          seg.push(p);
        } else if (seg.length > 1) {
          out.push(seg);
          seg = [];
        } else {
          seg = [];
        }
      }
      if (seg.length > 1) out.push(seg);
    }
    return out;
  }

  return out;
}
