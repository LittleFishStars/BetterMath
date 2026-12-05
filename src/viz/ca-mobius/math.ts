/**
 * 分式线性变换 · 纯数学
 *
 * w = (az + b) / (cz + d)，且 ad − bc ≠ 0。
 *
 * ① 三点定变换：给定 z₁,z₂,z₃ 与它们的像 w₁,w₂,w₃，变换唯一。
 *    由交比不变性
 *      (w−w₁)(w₂−w₃) / ((w−w₃)(w₂−w₁)) = (z−z₁)(z₂−z₃) / ((z−z₃)(z₂−z₁))
 *    解出 w = (az+b)/(cz+d)，系数见 mobiusFromTriples。
 *
 * ② 圆映圆：广义圆（圆或直线）在 Möbius 下仍是广义圆。
 *    取圆上三点求像、再用三点定圆；三点近似共线时像退化成直线。
 *
 * ③ 保角：w' = (ad − bc)/(cz + d)²，arg w' 只依赖 z、不依赖方向，
 *    所以两条曲线在交点处的夹角被原样搬过去（ad − bc ≠ 0 保证 w' ≠ 0）。
 *
 * 不碰 DOM。
 */

export interface C {
  readonly re: number;
  readonly im: number;
}

export const cplx = (re: number, im = 0): C => ({ re, im });
export const add = (a: C, b: C): C => ({ re: a.re + b.re, im: a.im + b.im });
export const sub = (a: C, b: C): C => ({ re: a.re - b.re, im: a.im - b.im });
export const mul = (a: C, b: C): C => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const scaleC = (a: C, k: number): C => ({ re: a.re * k, im: a.im * k });
export const conj = (a: C): C => ({ re: a.re, im: -a.im });

export function div(a: C, b: C): C {
  const d = b.re * b.re + b.im * b.im;
  if (d < 1e-18) return { re: Number.NaN, im: Number.NaN };
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}

export const absC = (a: C): number => Math.hypot(a.re, a.im);
export const argC = (a: C): number => Math.atan2(a.im, a.re);
export const expi = (theta: number): C => ({ re: Math.cos(theta), im: Math.sin(theta) });

/** 分式线性变换的系数 */
export interface Mobius {
  readonly a: C;
  readonly b: C;
  readonly c: C;
  readonly d: C;
}

export const det = (m: Mobius): C => sub(mul(m.a, m.d), mul(m.b, m.c));

/** w = (az + b)/(cz + d)；极点上返回 NaN（调用方负责跳过） */
export function applyMobius(m: Mobius, z: C): C {
  const den = add(mul(m.c, z), m.d);
  if (absC(den) < 1e-9) return { re: Number.NaN, im: Number.NaN };
  return div(add(mul(m.a, z), m.b), den);
}

/** 导数 w' = (ad − bc)/(cz + d)² */
export function mobiusDerivative(m: Mobius, z: C): C {
  const den = add(mul(m.c, z), m.d);
  return div(det(m), mul(den, den));
}

export const IDENTITY: Mobius = { a: cplx(1), b: cplx(0), c: cplx(0), d: cplx(1) };

/**
 * 三点定变换。任一组三点重合（退化）时返回恒等变换。
 *
 * 令 α(z)=(z−z₁)(z₂−z₃)=α₁z+α₀、β(z)=(z−z₃)(z₂−z₁)=β₁z+β₀、M=(w₂−w₃)/(w₂−w₁)，
 * 由交比不变得 (w−w₁)M/(w−w₃) = α/β，于是 w = (w₁Mβ − w₃α)/(Mβ − α)。
 */
export function mobiusFromTriples(
  z1: C,
  z2: C,
  z3: C,
  w1: C,
  w2: C,
  w3: C,
): Mobius {
  const z12 = sub(z2, z1);
  const z23 = sub(z2, z3);
  const w21 = sub(w2, w1);
  const w23 = sub(w2, w3);
  if (absC(z12) < 1e-9 || absC(z23) < 1e-9 || absC(w21) < 1e-9 || absC(w23) < 1e-9) {
    return IDENTITY;
  }

  // α(z) = (z₂−z₃)(z − z₁)，β(z) = (z₂−z₁)(z − z₃)
  const alphaCoeff = z23;
  const alphaConst = mul(scaleC(z23, -1), z1);
  const betaCoeff = z12;
  const betaConst = mul(scaleC(z12, -1), z3);

  const M = div(w23, w21);

  const a = sub(mul(mul(w1, M), betaCoeff), mul(w3, alphaCoeff));
  const b = sub(mul(mul(w1, M), betaConst), mul(w3, alphaConst));
  const c = sub(mul(M, betaCoeff), alphaCoeff);
  const d = sub(mul(M, betaConst), alphaConst);

  const m: Mobius = { a, b, c, d };
  return absC(det(m)) < 1e-12 ? IDENTITY : m;
}

/** 广义圆：圆或直线 */
export type GenCircle =
  | { readonly kind: 'circle'; readonly center: C; readonly radius: number }
  | { readonly kind: 'line'; readonly through: C; readonly dir: C };

/** 三点定圆；近似共线时返回直线 */
export function circleFromThree(p1: C, p2: C, p3: C): GenCircle {
  const ax = p1.re;
  const ay = p1.im;
  const bx = p2.re;
  const by = p2.im;
  const cx = p3.re;
  const cy = p3.im;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  const scaleRef = Math.max(absC(p1), absC(p2), absC(p3), 1e-6);
  if (Math.abs(d) < 1e-7 * scaleRef * scaleRef) {
    return { kind: 'line', through: p1, dir: sub(p3, p1) };
  }
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  const center = cplx(ux, uy);
  return { kind: 'circle', center, radius: absC(sub(p1, center)) };
}

/**
 * 圆 |z − center| = radius 在 m 下的像。
 * 采样三点（避开极点）后拟合，数值稳定，对「像退化成直线」同样成立。
 */
export function imageOfCircle(m: Mobius, center: C, radius: number): GenCircle | null {
  const samples: C[] = [];
  for (let k = 0; k < 36 && samples.length < 3; k += 1) {
    const theta = (k / 36) * Math.PI * 2;
    const z = add(center, scaleC(expi(theta), radius));
    const w = applyMobius(m, z);
    if (Number.isFinite(w.re) && Number.isFinite(w.im)) samples.push(w);
  }
  if (samples.length < 3) return null;
  return circleFromThree(samples[0], samples[1], samples[2]);
}

/** 圆上的采样点（屏幕绘制用） */
export function sampleCircle(center: C, radius: number, steps = 160): C[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (i / steps) * Math.PI * 2;
    return add(center, scaleC(expi(theta), radius));
  });
}

/** 直线的采样点（屏幕绘制用） */
export function sampleLine(through: C, dir: C, halfLength = 8, steps = 80): C[] {
  const len = absC(dir) || 1;
  const unit = scaleC(dir, 1 / len);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const s = -halfLength + (2 * halfLength * i) / steps;
    return add(through, scaleC(unit, s));
  });
}

/** 把曲线上的点映过去（跳过极点，用 null 断开折线） */
export function mapPoints(m: Mobius, points: readonly C[]): Array<C | null> {
  return points.map((z) => {
    const w = applyMobius(m, z);
    return Number.isFinite(w.re) && Number.isFinite(w.im) && absC(w) < 80 ? w : null;
  });
}

/** 两条切向量的夹角（弧度，∈ [0, π/2]） */
export function angleBetween(v1: C, v2: C): number {
  const dot = v1.re * v2.re + v1.im * v2.im;
  const n1 = absC(v1);
  const n2 = absC(v2);
  if (n1 < 1e-12 || n2 < 1e-12) return 0;
  const cos = Math.min(1, Math.max(-1, dot / (n1 * n2)));
  return Math.acos(cos);
}

/** 保角验证：p 处的两条切向量，映射前后夹角是否相同 */
export function conformalCheck(
  m: Mobius,
  p: C,
  v1: C,
  v2: C,
): { before: number; after: number } {
  const dw = mobiusDerivative(m, p);
  return {
    before: angleBetween(v1, v2),
    after: angleBetween(mul(dw, v1), mul(dw, v2)),
  };
}

/** 经典变换 w = (z − 1)/(z + 1)：把右半平面送到单位圆盘 */
export const halfPlaneToDisk: Mobius = {
  a: cplx(1),
  b: cplx(-1),
  c: cplx(1),
  d: cplx(1),
};

export const fmtC = (z: C, digits = 2): string => {
  const re = Number(z.re.toFixed(digits));
  const im = Number(z.im.toFixed(digits));
  const sign = im < 0 ? '−' : '+';
  return `${re} ${sign} ${Math.abs(im)}i`;
};
