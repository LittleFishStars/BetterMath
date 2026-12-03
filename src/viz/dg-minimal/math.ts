/**
 * 极小曲面与 Weierstrass 表示（纯数学，不碰 DOM）。
 *
 * 极小曲面 H≡0。两个标准例子（等温参数下）：
 *   悬链面 catenoid   X(u,v) = (cosh u·cos v, cosh u·sin v, u)
 *   螺旋面 helicoid   X*(u,v) = (sinh u·sin v, −sinh u·cos v, v)
 * 悬链面主曲率 k₁=1/cosh²u、k₂=−1/cosh²u，H=(k₁+k₂)/2≡0。
 *
 * 两者互为「共轭极小曲面」：associate family
 *   X_θ = cos θ · X + sin θ · X*
 * 对任意 θ 仍满足 H≡0；θ=0 是悬链面，θ=π/2 是螺旋面。
 *
 * Weierstrass–Enneper 表示：给定全纯函数 f、亚纯函数 g，
 *   X(z) = Re ∫ ( ½f(1−g²), ½i·f(1+g²), f·g ) dz
 * 总给出极小曲面。悬链面对应 f=1, g=1/z（差一个常数），螺旋面对应 f=1, g=z。
 */
export type V3 = readonly [number, number, number];

export const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];

export const scale = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];

/** 悬链面（H≡0），u 沿悬链线方向，v 是旋转角 */
export function catenoid(u: number, v: number): V3 {
  return [Math.cosh(u) * Math.cos(v), Math.cosh(u) * Math.sin(v), u];
}

/** 螺旋面（H≡0），悬链面的共轭极小曲面 */
export function helicoid(u: number, v: number): V3 {
  return [Math.sinh(u) * Math.sin(v), -Math.sinh(u) * Math.cos(v), v];
}

/** associate family：θ=0 悬链面，θ=π/2 螺旋面，处处 H≡0 */
export function associate(u: number, v: number, theta: number): V3 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return add(scale(catenoid(u, v), c), scale(helicoid(u, v), s));
}

/** 悬链面在 (u,v) 的两个主曲率（用于读数，验证 H=0） */
export function catenoidCurvatures(u: number): [number, number] {
  const k = 1 / Math.cosh(u) ** 2;
  return [k, -k];
}

export function meanCurvatureOfCatenoid(u: number): number {
  const [k1, k2] = catenoidCurvatures(u);
  return (k1 + k2) / 2;
}

/** Enneper 曲面：由 f=1, g=z 生成（经典极小曲面），H≡0 */
export function enneper(u: number, v: number): V3 {
  const uu = u * u;
  const vv = v * v;
  return [u - uu * u / 3 + u * vv, -v + vv * v / 3 - uu * v, uu - vv];
}

/** Weierstrass 数据预设，供第三节切换展示 */
export const WEIERSTRASS: readonly {
  id: string;
  label: string;
  f: string;
  g: string;
  make: (u: number, v: number) => V3;
  u: readonly [number, number];
  v: readonly [number, number];
}[] = [
  {
    id: 'catenoid',
    label: '悬链面',
    f: 'f=1',
    g: 'g=1/z',
    make: catenoid,
    u: [-1.2, 1.2],
    v: [0, Math.PI * 2],
  },
  {
    id: 'helicoid',
    label: '螺旋面',
    f: 'f=1',
    g: 'g=z',
    make: helicoid,
    u: [-1.6, 1.6],
    v: [-2.6, 2.6],
  },
  {
    id: 'enneper',
    label: 'Enneper 曲面',
    f: 'f=1',
    g: 'g=z',
    make: enneper,
    u: [-1.5, 1.5],
    v: [-1.5, 1.5],
  },
];
