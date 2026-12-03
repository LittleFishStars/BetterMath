/**
 * 梯度算子 · 纯数学
 *
 * 一句话：$df$ 是光滑的 1-形式，它本身**不需要度量**；
 * 梯度是把 $df$ 用度量「竖起来」的结果 —— $\nabla f$ 是 $df$ 的 $g$-对偶，
 * 即对一切 $v$ 有 $g(\nabla f, v)=df(v)$。写成坐标：$(\nabla f)^i=g^{ij}\partial_j f$。
 *
 * 所以：同一个 $f$、不同的 $g$，梯度的方向与长度都会变，但 $df$ 不变。
 * 只放公式，不碰 DOM。
 */

export type Vec2 = { x: number; y: number };
export type V3 = readonly [number, number, number];

/** g = [[a, b], [b, d]] */
export interface Mat2 {
  a: number;
  b: number;
  d: number;
}

export const mat2 = (a: number, b: number, d: number): Mat2 => ({ a, b, d });
export const det2 = (g: Mat2): number => g.a * g.d - g.b * g.b;

export function gDot(g: Mat2, v: Vec2, w: Vec2): number {
  return g.a * v.x * w.x + g.b * (v.x * w.y + v.y * w.x) + g.d * v.y * w.y;
}

export const gNorm = (g: Mat2, v: Vec2): number => Math.sqrt(Math.max(0, gDot(g, v, v)));

/**
 * 梯度：g⁻¹ 作用在 df 上。
 *
 * g⁻¹ = (1/det)·[[d, −b], [−b, a]]，所以
 *   ∇f = ( (d·∂₁f − b·∂₂f) / det , (−b·∂₁f + a·∂₂f) / det )。
 */
export function gradient(g: Mat2, df: Vec2): Vec2 {
  const det = det2(g);
  if (!(Math.abs(det) > 1e-12)) return { x: 0, y: 0 };
  return {
    x: (g.d * df.x - g.b * df.y) / det,
    y: (-g.b * df.x + g.a * df.y) / det,
  };
}

/**
 * 余切向量的 g⁻¹-长度：|df|_{g⁻¹} = √(dfᵀ g⁻¹ df)。
 *
 * 它就是「梯度的 g-长度」，也是等值线的疏密：等值线间距 = Δf / |df|_{g⁻¹}。
 */
export function covectorNorm(g: Mat2, df: Vec2): number {
  const det = det2(g);
  if (!(Math.abs(det) > 1e-12)) return 0;
  const q = g.d * df.x * df.x - 2 * g.b * df.x * df.y + g.a * df.y * df.y;
  return Math.sqrt(Math.max(0, q / det));
}

/**
 * g-单位圆 g(v,v)=1 的采样点。
 *
 * 它是椭圆：「垂直」在屏幕上会看走眼，但只要画出这个椭圆，
 * 就能看出 g-垂直到底是什么意思 —— 第三节最后一幕用它。
 */
export function unitEllipse(g: Mat2, count = 160): Array<[number, number]> {
  const tr = g.a + g.d;
  const det = det2(g);
  const disc = Math.sqrt(Math.max(0, (tr / 2) ** 2 - det));
  const l1 = tr / 2 + disc;
  const l2 = tr / 2 - disc;

  let u1: Vec2;
  if (Math.abs(g.b) > 1e-12) {
    const n = Math.hypot(g.b, l1 - g.a) || 1;
    u1 = { x: g.b / n, y: (l1 - g.a) / n };
  } else {
    u1 = g.a >= g.d ? { x: 1, y: 0 } : { x: 0, y: 1 };
  }
  const u2: Vec2 = { x: -u1.y, y: u1.x };

  const out: Array<[number, number]> = [];
  for (let i = 0; i <= count; i += 1) {
    const s = (2 * Math.PI * i) / count;
    const s1 = Math.cos(s) / Math.sqrt(Math.max(1e-9, l1));
    const s2 = Math.sin(s) / Math.sqrt(Math.max(1e-9, l2));
    out.push([s1 * u1.x + s2 * u2.x, s1 * u1.y + s2 * u2.y]);
  }
  return out;
}

// ── 球面上的高度函数 ────────────────────────────────────────
// f = z = cosθ。df = −sinθ dθ，而 g^{θθ} = 1，
// 于是 ∇f = −sinθ·∂_θ，长度 sinθ：赤道最长，极点退化为 0。

export const spherePoint = (theta: number, phi: number): V3 => [
  Math.sin(theta) * Math.cos(phi),
  Math.sin(theta) * Math.sin(phi),
  Math.cos(theta),
];

/** 单位切向量 ∂_θ = (cosθcosφ, cosθsinφ, −sinθ)，指向南 */
export const eTheta = (theta: number, phi: number): V3 => [
  Math.cos(theta) * Math.cos(phi),
  Math.cos(theta) * Math.sin(phi),
  -Math.sin(theta),
];

/** 高度函数 f = cosθ */
export const height = (theta: number): number => Math.cos(theta);

/** |∇f| = sinθ（赤道 1，两极 0） */
export const gradNorm = (theta: number): number => Math.abs(Math.sin(theta));

/** ∇f 的三维方向：沿 −∂_θ，即朝北 */
export const gradDir = (theta: number, phi: number): V3 => {
  const e = eTheta(theta, phi);
  return [-e[0], -e[1], -e[2]];
};

/** 某条等值线 f = z 的余纬；|z| ≥ 1 时退化为极点 */
export const contourTheta = (z: number): number => Math.acos(Math.max(-1, Math.min(1, z)));

/** 等值线 f = z 上的整圈（θ 固定） */
export function contourArc(z: number, phi0: number, phi1: number, count = 72): V3[] {
  const theta = contourTheta(z);
  const out: V3[] = [];
  for (let i = 0; i <= count; i += 1) {
    out.push(spherePoint(theta, phi0 + ((phi1 - phi0) * i) / count));
  }
  return out;
}

/**
 * 相邻两条等值线（Δf 给定）之间的经线弧长。
 *
 * 精确值：θ(f) = arccos f，两点之差 Δθ = arccos(f₂) − arccos(f₁)；
 * 而局部近似是 Δf/|∇f| —— 幕里两者都说清楚，不混用。
 */
export const contourGap = (f1: number, f2: number): number =>
  Math.abs(contourTheta(f1) - contourTheta(f2));
