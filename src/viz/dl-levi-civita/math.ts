/**
 * Levi-Civita 联络 · 纯数学
 *
 * 用最朴素的例子：平面上的极坐标。度量还是欧氏的（曲率恒为 0），但坐标基
 * ∂r、∂θ 自己在转，于是联络不为零 —— Γ^r_{θθ} = −r、Γ^θ_{rθ} = 1/r。
 * 这正是「联络 ≠ 曲率」最干净的展示。
 *
 * 所有分量都从度量 g = dr² + r²dθ² 算出来，再用沿圆周的平行移动数值验证：
 * 绕一圈分量原样返回（平直），转角 0。
 */

export type V2 = readonly [number, number];

export const TAU = Math.PI * 2;

/** 极坐标 → 直角坐标 */
export function toCart(r: number, theta: number): readonly [number, number] {
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

/** 坐标基 ∂r（单位长） */
export function basisR(theta: number): readonly [number, number] {
  return [Math.cos(theta), Math.sin(theta)];
}

/** 坐标基 ∂θ（长度是 r，不是 1） */
export function basisTh(r: number, theta: number): readonly [number, number] {
  return [-r * Math.sin(theta), r * Math.cos(theta)];
}

/** 度量分量：g_rr = 1，g_θθ = r²，g_rθ = 0 */
export function metric(r: number): readonly [number, number, number] {
  return [1, r * r, 0];
}

/**
 * 非零的 Christoffel 符号（平面 + 极坐标）。
 * 其余分量（Γ^r_{rr}、Γ^r_{rθ}、Γ^θ_{rr}、Γ^θ_{θθ}）都是 0。
 */
export function christoffel(r: number): {
  rThTh: number;
  thRTh: number;
} {
  return { rThTh: -r, thRTh: 1 / r };
}

/**
 * Koszul 公式（X = Y = ∂θ，Z = ∂r）的三项。
 *
 * 坐标基的两两括号都是 0，所以公式退化成
 *   2⟨∇_X Y, Z⟩ = X⟨Y, Z⟩ + Y⟨Z, X⟩ − Z⟨X, Y⟩
 * 三项依次是 0、0、−∂r(r²) = −2r，和是 −2r，于是 ⟨∇_X Y, Z⟩ = −r。
 */
export function koszulTerms(r: number): {
  xYz: number;
  yZx: number;
  zXy: number;
  twice: number;
  half: number;
} {
  const xYz = 0;
  const yZx = 0;
  const zXy = -2 * r;
  const twice = xYz + yZx + zXy;
  return { xYz, yZx, zXy, twice, half: twice / 2 };
}

/**
 * 沿半径 r 的圆周平行移动，分量满足
 *   a′ =  b·r
 *   b′ = −a / r
 * （对 θ 求导）。解是 a = sinθ、b = cosθ/r —— 走完 2π 原样返回。
 */
export function transportAroundCircle(
  r: number,
  v0: V2,
  from: number,
  to: number,
  steps = 240,
): V2[] {
  const h = (to - from) / steps;
  const deriv = (v: V2): V2 => [v[1] * r, -v[0] / r];
  let v: V2 = [v0[0], v0[1]];
  const out: V2[] = [v];
  for (let i = 0; i < steps; i += 1) {
    const k1 = deriv(v);
    const k2 = deriv([v[0] + (h / 2) * k1[0], v[1] + (h / 2) * k1[1]]);
    const k3 = deriv([v[0] + (h / 2) * k2[0], v[1] + (h / 2) * k2[1]]);
    const k4 = deriv([v[0] + h * k3[0], v[1] + h * k3[1]]);
    v = [
      v[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
      v[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    ];
    out.push(v);
  }
  return out;
}

/** 绕圆一圈后两类分量的偏差（都该是 0） */
export function circleHolonomy(r: number): number {
  const v = transportAroundCircle(r, [0, 1 / r], 0, TAU, 720);
  const last = v[v.length - 1];
  // 换回直角坐标比较真正回到原位没有
  const cart = (a: number, b: number, theta: number): readonly [number, number] => {
    const er = basisR(theta);
    const et = basisTh(r, theta);
    return [a * er[0] + b * et[0], a * er[1] + b * et[1]];
  };
  const start = cart(0, 1 / r, 0);
  const end = cart(last[0], last[1], TAU);
  return Math.hypot(end[0] - start[0], end[1] - start[1]);
}
