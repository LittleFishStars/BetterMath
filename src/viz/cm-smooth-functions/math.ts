/**
 * 光滑函数与单位分解 —— 纯数学
 *
 * 整页只依赖一个事实：标准 bump 函数
 *   ρ(s) = exp(-1/(1-s²)),  |s| < 1;  否则 0
 * 在 s = ±1 处**所有阶**导数都为 0（平坦），所以它的累积函数
 *   H(s) = ∫_{-1}^{s} ρ / ∫_{-1}^{1} ρ
 * 是从 0 到 1 的光滑台阶，支集恰好落在 [-1, 1]。
 * 把 s 换成 (x-a)/w，台阶就落在 [a-w, a+w] 上，宽度任人调。
 *
 * 单位分解就长在这上面：取 φ₁ = 1 - H((x-a)/w)、φ₂ = H((x-a)/w)，
 * 两者相加**恒等于 1**（不是近似），而各自的支集落在自己的开集里。
 */

/** 标准 bump；支撑在 (-1, 1) */
export function bump(s: number): number {
  const d = 1 - s * s;
  return d > 0 ? Math.exp(-1 / d) : 0;
}

/** 累积积分的查表长度（2 的幂，便于插值） */
const TABLE_N = 4096;
/** 建表时的细网格：每个表项由 4 个梯形拼接 */
const FINE = 16384;

/**
 * 归一化累积积分：TABLE[i] = H(-1 + 2i/TABLE_N)，落点在 [0, 1]，H(1) = 1。
 * 只算一次；之后每帧插值，避免每帧做两万点积分。
 */
const TABLE: readonly number[] = (() => {
  const dx = 2 / FINE;
  const out = new Array<number>(TABLE_N + 1).fill(0);
  let acc = 0;
  let prev = bump(-1);
  for (let i = 1; i <= FINE; i += 1) {
    const cur = bump(-1 + i * dx);
    acc += 0.5 * (prev + cur) * dx;
    prev = cur;
    if (i % (FINE / TABLE_N) === 0) out[i / (FINE / TABLE_N)] = acc;
  }
  const total = out[TABLE_N] || 1;
  return out.map((v) => v / total);
})();

/**
 * 光滑台阶 H(x/w)：x ≤ -w 时为 0，x ≥ w 时为 1，中间无穷次可微。
 * w 是支集半径。
 */
export function ramp(x: number, w: number): number {
  const width = Math.max(1e-6, w);
  const s = x / width;
  if (s <= -1) return 0;
  if (s >= 1) return 1;
  const pos = ((s + 1) / 2) * TABLE_N;
  const i = Math.floor(pos);
  const f = pos - i;
  const a = TABLE[Math.min(TABLE_N, i)];
  const b = TABLE[Math.min(TABLE_N, i + 1)];
  return a + (b - a) * f;
}

export interface Weights {
  /** 归给 U₁ = (-∞, a+w) 的权重 */
  phi1: number;
  /** 归给 U₂ = (a-w, +∞) 的权重 */
  phi2: number;
}

/** 单位分解：两个权重，按定义相加为 1 */
export function weights(x: number, a: number, w: number): Weights {
  const phi2 = ramp(x - a, w);
  return { phi1: 1 - phi2, phi2 };
}

/** 两块开集的重叠区间 */
export function overlap(a: number, w: number): [number, number] {
  return [a - w, a + w];
}

/**
 * 两块「局部数据」。
 *
 * f₁ 定义在 U₁ 上、f₂ 定义在 U₂ 上，并且**在重叠区间上取值相同** ——
 * 这时才有资格谈「拼成一个整体函数」。
 * 左段给 f₁ 加一点、右段给 f₂ 加一点，中间重叠处两边都退回基准曲线。
 */
const base = (x: number): number => 0.54 + 0.28 * Math.sin(1.15 * x);

export function localData(
  x: number,
  a: number,
  w: number,
): { f1: number; f2: number } {
  // x 远在重叠区左侧时 left = 1；进入 a-w 之后变成 0
  const left = 1 - ramp(x - (a - w - 0.95), 0.475);
  // x 远在重叠区右侧时 right = 1；a+w 之前一直是 0
  const right = ramp(x - (a + w + 0.02), 0.475);
  return { f1: base(x) + 0.34 * left, f2: base(x) + 0.3 * right };
}

/**
 * 拼贴结果 (φ₁f₁ + φ₂f₂)。
 *
 * 重叠区里 f₁ = f₂，权重和为 1，所以结果就是那个公共值；
 * 出了重叠区只剩一个权重非零，于是结果跟着那一块走。
 */
export function glued(x: number, a: number, w: number): number {
  const { phi1, phi2 } = weights(x, a, w);
  const { f1, f2 } = localData(x, a, w);
  return phi1 * f1 + phi2 * f2;
}

/** 在 [x0, x1] 上等距采样一条曲线 */
export function sample(
  x0: number,
  x1: number,
  count: number,
  f: (x: number) => number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= count; i += 1) {
    const x = x0 + ((x1 - x0) * i) / count;
    out.push([x, f(x)]);
  }
  return out;
}

/** 截断后的 f：支集落在 [-w, w] 里，外面恒为 0 */
export function truncated(x: number, w: number, f: (x: number) => number): number {
  return Math.abs(x) <= w ? f(x) : 0;
}
