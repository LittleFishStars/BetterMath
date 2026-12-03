/**
 * 标架丛上的联络 · 纯数学
 *
 * 一条曲线上立一把尺子（正交标架）。「曲线标架」由曲线自己决定：e₁ 是切向；
 * 「平行标架」由联络决定：∇E₁ = 0。两者差一个角 θ_c，联络形式 ω 就是这个角的
 * 变化率 —— 沿一段曲线积分 ∫ω，得到的就是标架转过的角。
 *
 * 球面上一切都能算准：ω = cotθ·ds，绕球面矩形一圈的转角恰好等于它围的面积，
 * 于是 dω = K·θ¹∧θ² 有了可以数出来的版本。
 */

export type V3 = readonly [number, number, number];
/** 切向量在正交标架 (e_θ, e_φ) 下的分量 */
export type V2 = readonly [number, number];

export const TAU = Math.PI * 2;

export function spherePoint(theta: number, phi: number): V3 {
  const st = Math.sin(theta);
  return [st * Math.cos(phi), st * Math.sin(phi), Math.cos(theta)];
}

export function basisTheta(theta: number, phi: number): V3 {
  const ct = Math.cos(theta);
  return [ct * Math.cos(phi), ct * Math.sin(phi), -Math.sin(theta)];
}

export function basisPhi(_theta: number, phi: number): V3 {
  return [-Math.sin(phi), Math.cos(phi), 0];
}

export function tangentDir(theta: number, phi: number, v: V2): V3 {
  const et = basisTheta(theta, phi);
  const ep = basisPhi(theta, phi);
  return [
    et[0] * v[0] + ep[0] * v[1],
    et[1] * v[0] + ep[1] * v[1],
    et[2] * v[0] + ep[2] * v[1],
  ];
}

export function add3(a: V3, b: V3): V3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function scale3(a: V3, k: number): V3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

export function tipOf(theta: number, phi: number, v: V2, len: number): V3 {
  return add3(spherePoint(theta, phi), scale3(tangentDir(theta, phi, v), len));
}

export function parallelArc(theta: number, from: number, to: number, n = 96): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => spherePoint(theta, from + ((to - from) * i) / n));
}

export function meridianArc(phi: number, from: number, to: number, n = 64): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => spherePoint(from + ((to - from) * i) / n, phi));
}

/**
 * 曲线标架：e₁ = 纬线的切向，e₂ = 面内法向（指向北极）。
 * (e₁, e₂) 与球面的外法向配成正定向：(e₁, e₂, n) 右手。
 */
export function curveFrame(theta: number, phi: number): { e1: V3; e2: V3 } {
  const e1 = basisPhi(theta, phi);
  const et = basisTheta(theta, phi);
  const e2: V3 = [-et[0], -et[1], -et[2]];
  return { e1, e2 };
}

/** 沿纬线 θ = const 的平行移动；分量满足 a′ = b·cosθ、b′ = −a·cosθ */
export function transportAlongParallel(
  theta: number,
  v0: V2,
  from: number,
  to: number,
  steps = 240,
): V2[] {
  const c = Math.cos(theta);
  const h = (to - from) / steps;
  const deriv = (v: V2): V2 => [v[1] * c, -v[0] * c];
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
    const len = Math.hypot(v[0], v[1]) || 1;
    v = [v[0] / len, v[1] / len];
    out.push(v);
  }
  return out;
}

export function wrapAngle(a: number): number {
  const x = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return Math.abs(x + Math.PI) < 1e-12 ? Math.PI : x;
}

/** 从 a 转到 b 的角（在切平面内，正方向取 e_θ → e_φ） */
export function angleOf(v: V2): number {
  return Math.atan2(v[1], v[0]);
}

/** 平行标架的 E₁ 与曲线切向 e₁ 之间的夹角（弧度） */
export function frameAngle(v: V2): number {
  return wrapAngle(Math.PI / 2 - angleOf(v));
}

/**
 * 联络形式 ω 沿纬线（弧长参数）：ω = cotθ·ds。
 * 赤道上为 0 —— 赤道是测地线，曲线标架自己不拧。
 */
export function connectionForm(theta: number): number {
  return 1 / Math.tan(theta);
}

/** 球面矩形的面积：θ ∈ [th1, th2]，φ 跨度 span */
export function rectArea(th1: number, th2: number, span: number): number {
  return span * (Math.cos(th1) - Math.cos(th2));
}

/**
 * 沿球面矩形回路（纬线 → 经线 → 纬线 → 经线）平行移动一整圈的转角。
 *
 * 闭式解就是 −面积；这里仍然走数值积分，好在画面上和读数用同一个来源。
 */
export function rectHolonomy(th1: number, th2: number, span: number): number {
  const a = transportAlongParallel(th1, [1, 0], 0, span, 160);
  const b = transportAlongParallel(th2, a[a.length - 1], span, 0, 160);
  const last = b[b.length - 1];
  return wrapAngle(Math.atan2(-last[1], last[0]));
}

/** 球面矩形回路的四个顶点顺序（θ1 < θ2，ph0 < ph1） */
export function rectPath(th1: number, th2: number, ph0: number, ph1: number): V3[] {
  return [
    ...parallelArc(th1, ph0, ph1, 40),
    ...meridianArc(ph1, th1, th2, 30).slice(1),
    ...parallelArc(th2, ph1, ph0, 40).slice(1),
    ...meridianArc(ph0, th2, th1, 30).slice(1),
    spherePoint(th1, ph0),
  ];
}

/** 把矩形区域切成 rows × cols 块，返回每块的四个角 */
export function rectCells(
  th1: number,
  th2: number,
  ph0: number,
  ph1: number,
  rows: number,
  cols: number,
): V3[][] {
  const cells: V3[][] = [];
  for (let i = 0; i < rows; i += 1) {
    const a = th1 + ((th2 - th1) * i) / rows;
    const b = th1 + ((th2 - th1) * (i + 1)) / rows;
    for (let j = 0; j < cols; j += 1) {
      const p = ph0 + ((ph1 - ph0) * j) / cols;
      const q = ph0 + ((ph1 - ph0) * (j + 1)) / cols;
      cells.push([
        spherePoint(a, p),
        spherePoint(a, q),
        spherePoint(b, q),
        spherePoint(b, p),
      ]);
    }
  }
  return cells;
}

/** 沿回路逐点的「位置 + 平行搬过来的向量」 */
export interface PathFrame {
  readonly p: V3;
  readonly v: V2;
  readonly dir: V3;
}

/** 沿球面矩形回路一节一节地平行搬运，返回逐点帧（用于画「向量在路上」） */
export function rectFrames(
  th1: number,
  th2: number,
  ph0: number,
  ph1: number,
  perLeg = 26,
): PathFrame[] {
  const out: PathFrame[] = [];
  const push = (th: number, ph: number, v: V2): void => {
    out.push({ p: spherePoint(th, ph), v, dir: tangentDir(th, ph, v) });
  };

  // 第一段：沿 θ₁ 的纬线往东
  const a = transportAlongParallel(th1, [1, 0], ph0, ph1, perLeg);
  for (let i = 0; i <= perLeg; i += 1) {
    push(th1, ph0 + ((ph1 - ph0) * i) / perLeg, a[i]);
  }
  // 第二段：沿经线往南（分量不变）
  for (let i = 1; i <= perLeg; i += 1) {
    push(th1 + ((th2 - th1) * i) / perLeg, ph1, a[perLeg]);
  }
  // 第三段：沿 θ₂ 的纬线往西
  const b = transportAlongParallel(th2, a[perLeg], ph1, ph0, perLeg);
  for (let i = 1; i <= perLeg; i += 1) {
    push(th2, ph1 + ((ph0 - ph1) * i) / perLeg, b[i]);
  }
  // 第四段：沿经线往北（分量不变）
  for (let i = 1; i <= perLeg; i += 1) {
    push(th2 + ((th1 - th2) * i) / perLeg, ph0, b[perLeg]);
  }
  return out;
}
