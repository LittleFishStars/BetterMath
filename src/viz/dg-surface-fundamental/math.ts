/**
 * 可展曲面族与「拼表」的可积性测试（纯数学，不碰 DOM）。
 *
 * 一、卷纸：$r(u,v)=(v,\\ \\sin(ku)/k,\\ (1-\\cos ku)/k)$。
 *     直接算可得 $E=G=1$、$F=0$：不管 $k$ 取多少，第一基本形式都是 $du^{2}+dv^{2}$。
 *     $k=0$ 是平面，$k>0$ 是半径 $1/k$ 的圆筒 —— 同一张纸的不同弯法。
 *
 * 二、拼表：给定 $I=du^{2}+dv^{2}$ 与 $II=k_1du^{2}+k_2dv^{2}$，沿两条路积分活动标架
 *     （沿 $u$ 再沿 $v$、沿 $v$ 再沿 $u$）。Gauss 方程要求 $K=k_1k_2$ 与 $I$ 算出的
 *     $K=0$ 相等，所以 $k_1k_2\neq0$ 时两条路走不到同一个点 —— 缺口就是矛盾的大小。
 */
export type V3 = readonly [number, number, number];

export const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];

export const scale = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];

/**
 * 卷纸曲面。k 很小时用泰勒极限（$\sin(ku)/k\to u$），避免 0/0。
 */
export const bendPoint = (k: number, u: number, v: number): V3 => {
  if (Math.abs(k) < 1e-4) return [v, u, 0];
  return [v, Math.sin(k * u) / k, (1 - Math.cos(k * u)) / k];
};

export interface Paths {
  /** 先沿 u 再沿 v */
  first: V3[];
  /** 先沿 v 再沿 u */
  second: V3[];
  endFirst: V3;
  endSecond: V3;
  /** 两个终点的距离：Gauss 方程成立时应当是 0 */
  gap: number;
}

/**
 * 从原点出发，把活动标架沿两条路各推一遍。
 *
 * 每小步是一次绕切向轴的旋转：沿 u 走时 $(e_1,n)$ 转 $k_1\\,\\mathrm{d}u$，
 * 沿 v 走时 $(e_2,n)$ 转 $k_2\\,\\mathrm{d}v$（这正是 $\\omega_{13}=k_1\\mathrm{d}u$、
 * $\\omega_{23}=k_2\\mathrm{d}v$）。位置的增量用两步的平均方向，误差更小。
 */
export const twoPaths = (k1: number, k2: number, U: number, V: number, steps = 220): Paths => {
  type State = { p: V3; e1: V3; e2: V3; n: V3 };
  const start: State = { p: [0, 0, 0], e1: [1, 0, 0], e2: [0, 1, 0], n: [0, 0, 1] };

  const stepU = (s: State, dt: number): void => {
    const c = Math.cos(k1 * dt);
    const sn = Math.sin(k1 * dt);
    const e1n: V3 = [
      c * s.e1[0] + sn * s.n[0],
      c * s.e1[1] + sn * s.n[1],
      c * s.e1[2] + sn * s.n[2],
    ];
    const nn: V3 = [
      -sn * s.e1[0] + c * s.n[0],
      -sn * s.e1[1] + c * s.n[1],
      -sn * s.e1[2] + c * s.n[2],
    ];
    const mid: V3 = [
      (s.e1[0] + e1n[0]) / 2,
      (s.e1[1] + e1n[1]) / 2,
      (s.e1[2] + e1n[2]) / 2,
    ];
    s.p = [s.p[0] + mid[0] * dt, s.p[1] + mid[1] * dt, s.p[2] + mid[2] * dt];
    s.e1 = e1n;
    s.n = nn;
  };

  const stepV = (s: State, dt: number): void => {
    const c = Math.cos(k2 * dt);
    const sn = Math.sin(k2 * dt);
    const e2n: V3 = [
      c * s.e2[0] + sn * s.n[0],
      c * s.e2[1] + sn * s.n[1],
      c * s.e2[2] + sn * s.n[2],
    ];
    const nn: V3 = [
      -sn * s.e2[0] + c * s.n[0],
      -sn * s.e2[1] + c * s.n[1],
      -sn * s.e2[2] + c * s.n[2],
    ];
    const mid: V3 = [
      (s.e2[0] + e2n[0]) / 2,
      (s.e2[1] + e2n[1]) / 2,
      (s.e2[2] + e2n[2]) / 2,
    ];
    s.p = [s.p[0] + mid[0] * dt, s.p[1] + mid[1] * dt, s.p[2] + mid[2] * dt];
    s.e2 = e2n;
    s.n = nn;
  };

  const run = (order: 'uv' | 'vu'): { points: V3[]; end: V3 } => {
    const s: State = {
      p: [...start.p] as V3,
      e1: [...start.e1] as V3,
      e2: [...start.e2] as V3,
      n: [...start.n] as V3,
    };
    const points: V3[] = [s.p];
    const walkU = (): void => {
      const dt = U / steps;
      for (let i = 0; i < steps; i += 1) {
        stepU(s, dt);
        points.push(s.p);
      }
    };
    const walkV = (): void => {
      const dt = V / steps;
      for (let i = 0; i < steps; i += 1) {
        stepV(s, dt);
        points.push(s.p);
      }
    };
    if (order === 'uv') {
      walkU();
      walkV();
    } else {
      walkV();
      walkU();
    }
    return { points, end: s.p };
  };

  const a = run('uv');
  const b = run('vu');
  const gap = Math.hypot(
    a.end[0] - b.end[0],
    a.end[1] - b.end[1],
    a.end[2] - b.end[2],
  );
  return { first: a.points, second: b.points, endFirst: a.end, endSecond: b.end, gap };
};

/** Gauss 方程给出的矛盾大小：$|k_1k_2-K_I|$，这里 $I$ 是平的，所以 $K_I=0$ */
export const gaussDefect = (k1: number, k2: number): number => Math.abs(k1 * k2);
