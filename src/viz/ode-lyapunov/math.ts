/**
 * Lyapunov 与极限环（纯数学，不碰 DOM）
 *
 * 第一部分：Lyapunov 判稳。
 *   系统 x' = x(−1 + k y²),  y' = −y(1 + x²)。在原点处线性化是 diag(−1, −1)，
 *   特征值 −1、−1，线性化本身说「渐近稳定」。取最顺手的 V = x² + y²：
 *
 *       V' = 2x·x(−1 + k y²) + 2y·[−y(1 + x²)]
 *          = −2(x² + y²) + 2(k−1)x²y²
 *
 *   k ≤ 1 时 V' < 0（除原点），原点渐近稳定；k > 1 时 x、y 同时大的远处
 *   V' 翻成正号。邻域内 V' 仍为负，但全局不再单调 —— 这正是 Lyapunov 判据
 *   只在「原点附近」成立的意思。
 *
 *   换成经典的 Van der Pol 能量函数：x'' − μ(1 − x²)x' + x = 0，
 *   V = (x'² + x²)/2，则
 *
 *       V' = μ(1 − x²) x'²
 *
 *   |x| < 1 时 V' > 0（能量被注入，振幅长大），|x| > 1 时 V' < 0（能量耗散，
 *   振幅缩小）。两条夹出同一个极限环 —— 这正是「能量判稳」的读法：
 *   不必解方程，只看 V 沿轨道是增还是减。
 *
 * 第二部分：Van der Pol 的极限环。
 *   用四阶 Runge–Kutta 从两条不同初值积分，一条在里面、一条在外面，
 *   都螺旋着贴上同一个闭轨。
 */

export type Vec = readonly [number, number];

const RK4_H = 0.004;

/* ───────────────── Van der Pol ───────────────── */

/** Van der Pol 向量场：x' = y，y' = μ(1 − x²)y − x */
export function vanderPol(mu: number): (p: Vec) => Vec {
  return (p) => [p[1], mu * (1 - p[0] * p[0]) * p[1] - p[0]];
}

/** 四阶 Runge–Kutta 单步 */
export function rk4Step(f: (p: Vec) => Vec, p: Vec, h: number): Vec {
  const k1 = f(p);
  const k2 = f([p[0] + (h / 2) * k1[0], p[1] + (h / 2) * k1[1]]);
  const k3 = f([p[0] + (h / 2) * k2[0], p[1] + (h / 2) * k2[1]]);
  const k4 = f([p[0] + h * k3[0], p[1] + h * k3[1]]);
  return [
    p[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    p[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
  ];
}

/** 从 x0 出发积分到 tMax，返回轨道（含起点） */
export function trajectory(
  f: (p: Vec) => Vec,
  x0: Vec,
  tMax: number,
  samples: number,
): Vec[] {
  const steps = Math.round(tMax / RK4_H);
  const stride = Math.max(1, Math.round(steps / samples));
  const out: Vec[] = [x0];
  let p = x0;
  for (let i = 1; i <= steps; i += 1) {
    p = rk4Step(f, p, RK4_H);
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) break;
    if (i % stride === 0) out.push(p);
  }
  return out;
}

/* ───────────────── 第一部分的能量例子 ───────────────── */

/** 带参数的例子：x' = x(−1 + k y²), y' = −y(1 + x²) */
export function exampleFieldK(p: Vec, k: number): Vec {
  const [x, y] = p;
  return [x * (-1 + k * y * y), -y * (1 + x * x)];
}

/** V = x² + y² */
export function exampleV(p: Vec): number {
  return p[0] * p[0] + p[1] * p[1];
}

/** V' = −2(x²+y²) + 2(k−1)x²y² */
export function exampleVdot(p: Vec, k: number): number {
  const [x, y] = p;
  const f = exampleFieldK(p, k);
  return 2 * x * f[0] + 2 * y * f[1];
}

/* ───────────────── Van der Pol 的能量 ───────────────── */

/** V = (x'² + x²)/2 */
export function energy(p: Vec): number {
  return (p[0] * p[0] + p[1] * p[1]) / 2;
}

/**
 * V' = μ(1 − x²) y²。
 *
 * 因为 x' = y，这一式恒等于 μ(1 − x²)(x')²，符号只看 |x| 是不是越过 1。
 */
export function energyRate(p: Vec, mu: number): number {
  return mu * (1 - p[0] * p[0]) * p[1] * p[1];
}

