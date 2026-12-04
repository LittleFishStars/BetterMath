/**
 * 紧算子与 Fredholm 二择一的纯数学（不碰 DOM、不出现颜色）
 *
 * 一维模型：$X=\ell^2$，$T=\operatorname{diag}(1,1/2,1/3,\dots)$，即
 * $x=(x_n)\mapsto (x_n/n)$。
 *
 *   · $T$ 是紧算子：$x$ 取遍单位球时，$Tx$ 的第 $n$ 个坐标 $|y_n|\le 1/n$，
 *     尾部被 $1/(m+1)$ 一致压住 —— 于是 $T$ 是一列有限秩算子的范数极限。
 *   · $T$ 把有界集压成相对紧集：第 $n$ 个坐标 $|y_n|\le 1/n$，
 *     尾部被 $1/(m+1)$ 一致压住 —— 这是紧性的可计算版本。
 *     注意本例中 $TB$ 的首坐标上确界 1 由 $x=e_1$ 取到；不能拿「取不到」当论证。
 *   · 谱：$Tx=\lambda x \Rightarrow x_n/n=\lambda x_n \Rightarrow \lambda=1/n$，
 *     于是 $\lambda_k=1/k$ 两两不同、只有 0 一处聚点；0 不是特征值，属于连续谱。
 *
 * 换成 $\lambda_0 I-T$（$\lambda_0=2/3$）：$2/3\ne 1/n$ 时它可逆、逆算子有界，
 * $\lambda_0=1/2$ 时零空间由 $e_2$ 张成 —— 这就是 Fredholm 二择一的两个分支。
 */

/** 展示/计算用的截断维数 */
export const DIM = 12;

/** 演示用的固定位移 λ₀（2/3 不是任何 1/n） */
export const SHIFT_LAMBDA = 2 / 3;

/** 单位球里取样点的条数（确定性采样，避免拖动时抖动） */
export const SPHERE_SAMPLES = 60;

/**
 * 确定性伪随机（LCG）。随机采样不能用 Math.random ——
 * 进度条每拖一格就重新算一次，图形会抖。
 */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** T 的第 n 个特征值 1/n（n 从 1 起） */
export const eigenvalue = (n: number): number => 1 / n;

/** 截断矩阵 diag(1,1/2,…,1/m) 的前 m 个对角元 */
export const truncatedDiag = (m: number): number[] =>
  Array.from({ length: Math.max(0, m) }, (_, i) => eigenvalue(i + 1));

/**
 * 截断像集在 (y₁,y₂) 平面上的真实半轴（j 从 0 起）。
 *
 * 点 $y$ 在像里当且仅当 $\sum (y_j\cdot(j+1))^2\le 1$，所以第 j 根轴上
 * 只能到 $1/(j+1)$。画那圈虚线椭圆用的就是它 —— 像是真的被压扁了，
 * 而不是「画的时候缩了一下」。
 */
export const imageAxisRadius = (j: number): number => 1 / (j + 1);

/**
 * 单位球（前 m 个坐标）里的一组采样点。
 *
 * 前两个坐标按「圆盘上均匀」取（半径 √u），这样投影到 (y₁,y₂) 平面时
 * 看到的是分布的**边缘**，点会铺满圆盘而不是挤在边界上；
 * 其余坐标补足剩下的范数，随机方向用固定种子。
 */
export function unitSphereSamples(m: number, count = SPHERE_SAMPLES): number[][] {
  const rand = seeded(0x5eed + m * 7919);
  const out: number[][] = [];
  for (let i = 0; i < count; i += 1) {
    const radius = Math.sqrt(rand());
    const theta = (2 * Math.PI * i) / count + 0.11 * rand();
    const rest = Array.from({ length: Math.max(0, m - 2) }, () => rand() * 2 - 1);
    const restSq = rest.reduce((sum, v) => sum + v * v, 0);
    // 把剩余范数 √(1−r²) 均摊到其余坐标上：整体仍是单位向量
    const room = Math.sqrt(Math.max(0, 1 - radius * radius));
    const scale = restSq > 1e-12 ? room / Math.sqrt(restSq) : 0;
    out.push([radius * Math.cos(theta), radius * Math.sin(theta), ...rest.map((v) => v * scale)]);
  }
  return out;
}

/**
 * 尾部一致界：从第 N 项起（N 从 1 起），$T$ 的残余范数不超过 1/N。
 *
 * 也就是 $\|(I-P_{N-1})T\|=1/N$ —— 有限秩近似误差，紧性的可计算版本。
 */
export const tailBound = (n: number): number => 1 / Math.max(1, n);

/**
 * (λ₀I − T) 在截断维数 m 下的零空间维数。
 * λ₀ = 1/k 时恰是 1 维（由 e_k 张成），否则是 0。
 */
export function nullity(m: number, lambda: number): number {
  if (lambda <= 0) return 0;
  const k = Math.round(1 / lambda);
  const isEigen = k >= 1 && k <= m && Math.abs(1 / k - lambda) < 1e-9;
  return isEigen ? 1 : 0;
}

/** λ₀I − T 在截断维数下是否可逆 */
export function isInvertible(m: number, lambda: number): boolean {
  return nullity(m, lambda) === 0;
}

/**
 * (λ₀I − T)⁻¹ 的范数（截断维数 m 下）：
 * 对角元是 λ₀ − 1/n，范数取绝对值最大的那个；当 λ₀ 撞上某个 1/n 时是 ∞。
 */
export function inverseNorm(m: number, lambda: number): number {
  let worst = 0;
  for (let j = 0; j < m; j += 1) {
    const gap = Math.abs(lambda - 1 / (j + 1));
    if (gap < 1e-9) return Number.POSITIVE_INFINITY;
    worst = Math.max(worst, 1 / gap);
  }
  return worst;
}
