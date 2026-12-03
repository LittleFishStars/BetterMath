/**
 * 度量、乘积与商空间 · 纯数学
 *
 * 环面 = 矩形 [0,1]² 的两组对边同向粘合。这里的几何是一条连续形变：
 *
 *   ① 平面矩形先把 u 方向卷成圆柱（σ: 0 → 1）
 *   ② 再把轴线方向弯成一个整圆（τ: 0 → 2π），圆柱闭合成环面
 *
 * 两个阶段的接缝处给出**完全相同**的坐标，所以整段形变每一帧都是光滑的：
 *   σ = 1、τ = 0 时，两套公式都退回「半径 R₂、轴长 2πR₁ 的圆柱」。
 *
 * 另外给出商空间 S¹ = [0,1]/{0~1} 上，点 [0] 的 ε-邻域在基本域里裂成两段的事实。
 * 不碰 DOM。
 */

export type V3 = readonly [number, number, number];

/** 大圆半径（环面的主半径） */
export const R1 = 0.95;
/** 管半径 */
export const R2 = 0.5;
/** 轴线方向的总弧长：弯成 2π 后正好是个半径 R1 的圆 */
export const L = 2 * Math.PI * R1;

const TWO_PI = Math.PI * 2;

/**
 * 形变曲面。
 *
 * @param u 绕管一圈的参数 [0,1]
 * @param v 沿轴线（最后绕主圆一圈）的参数 [0,1]
 * @param sigma 0 = 平面矩形，1 = 圆柱
 * @param tau 0 = 直的圆柱，2π = 闭合环面
 */
export function surfacePoint(u: number, v: number, sigma: number, tau: number): V3 {
  const ang = TWO_PI * u;
  const cosA = Math.cos(ang);
  const sinA = Math.sin(ang);

  if (tau < 1e-6) {
    // 还没开始弯：平面矩形 → 圆柱
    return [
      L * (v - 0.5),
      (1 - sigma) * TWO_PI * R2 * (u - 0.5) + sigma * R2 * cosA,
      sigma * R2 * sinA,
    ];
  }

  // 圆柱弯成环面：把轴线（长 L）弯成半径 L/τ 的圆弧
  const radius = L / tau;
  const psi = (v - 0.5) * tau;
  const cosP = Math.cos(psi);
  const sinP = Math.sin(psi);
  return [
    radius * sinP + R2 * cosA * sinP,
    radius * cosP - radius + R2 * cosA * cosP,
    R2 * sinA,
  ];
}

/** 一段弧上的采样点，方便画接缝 */
export function edgeCurve(
  fixed: 'u' | 'v',
  at: number,
  sigma: number,
  tau: number,
  steps = 72,
): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const s = i / steps;
    out.push(fixed === 'u' ? surfacePoint(at, s, sigma, tau) : surfacePoint(s, at, sigma, tau));
  }
  return out;
}

/** 环面上的网格线：u = k/n 或 v = k/n */
export function gridCurves(
  sigma: number,
  tau: number,
  count: number,
): Array<{ fixed: 'u' | 'v'; at: number; points: V3[] }> {
  const out: Array<{ fixed: 'u' | 'v'; at: number; points: V3[] }> = [];
  for (let k = 0; k < count; k += 1) {
    const t = k / count;
    out.push({ fixed: 'u', at: t, points: edgeCurve('u', t, sigma, tau, 56) });
    out.push({ fixed: 'v', at: t, points: edgeCurve('v', t, sigma, tau, 56) });
  }
  return out;
}

/**
 * 商空间 S¹ = [0,1]/{0~1} 上，点 [0] 的 ε-邻域。
 *
 * 圆上是一段弧（连着的），但它的原像在基本域里是 [0,ε) ∪ (1−ε,1] 两段 ——
 * 这就是「商拓扑」与「基本域里的形状」最不一样的地方。
 */
export interface Neighbourhood {
  /** 基本域里的两段：[0, ε] 与 [1−ε, 1] */
  readonly left: readonly [number, number];
  readonly right: readonly [number, number];
  /** 圆上的弧所对的角度区间（s = 0 在正上方，弧关于它对称） */
  readonly arcFrom: number;
  readonly arcTo: number;
}

export function seamNeighbourhood(eps: number): Neighbourhood {
  const e = Math.min(0.499, Math.max(0.001, eps));
  return {
    left: [0, e],
    right: [1 - e, 1],
    arcFrom: -Math.PI / 2 - TWO_PI * e,
    arcTo: -Math.PI / 2 + TWO_PI * e,
  };
}

/** 基本域里的点 s 落在圆上的角度（s = 0 在正上方） */
export const angleOf = (s: number): number => TWO_PI * s - Math.PI / 2;