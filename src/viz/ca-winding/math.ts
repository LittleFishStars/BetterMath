/**
 * 辐角变化与卷绕数 · 纯数学
 *
 * 沿一条不经过原点的曲线 γ(t)，逐段累加辐角的主值跳变（ΔArg ∈ (−π, π]），
 * 走完一圈回到起点时，累计角 ΔArg 是 2π 的整数倍：
 *
 *   Ind_γ(0) = ΔArg / (2π) ∈ ℤ      —— 曲线绕原点的卷绕数（逆时针为正）。
 *
 * 例子：γ(t) = a + r e^{i t}，t ∈ [0, 2π]（绕原点转一圈的圆）：
 *   · |a| < r  原点在圆内 ⟹ ΔArg = 2π ⟹ 卷绕数 = 1；
 *   · |a| > r  原点在圆外 ⟹ ΔArg = 0  ⟹ 卷绕数 = 0。
 * 把圆心的横坐标 a 从 < r 拖到 > r，卷绕数从 1 跳到 0。
 */

export interface C {
  re: number;
  im: number;
}

export const cplx = (re: number, im: number): C => ({ re, im });

/** 辐角主值 ∈ (−π, π] */
export function argC(z: C): number {
  const θ = Math.atan2(z.im, z.re);
  return θ <= -Math.PI + 1e-12 ? Math.PI : θ;
}

/** 曲线参数 t∈[0,1] → 点；圆心 (a, 0)，半径 r */
export function circlePath(a: number, r: number): (t: number) => C {
  return (t: number): C => ({
    re: a + r * Math.cos(2 * Math.PI * t),
    im: r * Math.sin(2 * Math.PI * t),
  });
}

/** 采样曲线为点列（闭合：含首尾点） */
export function samplePath(path: (t: number) => C, steps = 240): C[] {
  const out: C[] = [];
  for (let i = 0; i <= steps; i += 1) out.push(path(i / steps));
  return out;
}

/**
 * 沿点列逐段累加辐角变化。每段取后一点辐角减前一点辐角的主值差，
 * 再折到 (−π, π]，避免跨分支时被误判成跳了近 2π。
 * 返回 { total, unwrapped }：累计总角（弧度）与每个采样点的连续辐角。
 */
export function accumulateArg(points: readonly C[]): { total: number; unwrapped: number[] } {
  if (points.length === 0) return { total: 0, unwrapped: [] };
  const unwrapped: number[] = [argC(points[0])];
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const prev = unwrapped[i - 1];
    const raw = argC(points[i]);
    let delta = raw - prev;
    // 把相邻辐角差折到 (−π, π]，跨分支时不会误判成跳了近 2π
    while (delta <= -Math.PI) delta += 2 * Math.PI;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    unwrapped.push(prev + delta);
  }
  return { total, unwrapped };
}

/** 卷绕数 = 累计辐角 / 2π，四舍五入成整数 */
export function windingNumber(points: readonly C[]): number {
  const { total } = accumulateArg(points);
  return Math.round(total / (2 * Math.PI));
}

/** 格式化角度为「几π」 */
export function fmtAnglePi(θ: number): string {
  const k = θ / Math.PI;
  if (Math.abs(k - Math.round(k)) < 0.02) {
    const m = Math.round(k);
    if (m === 0) return '0';
    if (m === 1) return 'π';
    if (m === -1) return '−π';
    return `${m}π`;
  }
  return `${k.toFixed(2)}π`;
}
