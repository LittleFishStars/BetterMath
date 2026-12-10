/**
 * 中心极限定理 · 纯数学
 *
 * 一句话：独立同分布的 U(0,1) 之和标准化后，密度与中央概率都收敛到标准正态。
 * S_n = ΣX_i，E S_n = n/2，Var S_n = n/12；Z_n = (S_n - n/2)/√(n/12)。
 */
import type { ExplorePart } from '../kit/explore';

/** 组合数 C(n,k)，连乘避免阶乘溢出 */
function choose(n: number, k: number): number {
  const kk = Math.min(k, n - k);
  let out = 1;
  for (let i = 1; i <= kk; i += 1) out = (out * (n - kk + i)) / i;
  return out;
}

/** 小整数阶乘 */
function factorial(n: number): number {
  let out = 1;
  for (let i = 2; i <= n; i += 1) out *= i;
  return out;
}

/** 标准正态密度 φ(x) */
export function normalPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

/** 标准正态分布函数 Φ(x)，Abramowitz–Stegun 7.1.26，误差 < 1e-7 */
function normalCdf(x: number): number {
  if (x < 0) return 1 - normalCdf(-x);
  const t = 1 / (1 + 0.2316419 * x);
  const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return 1 - normalPdf(x) * poly;
}

/** 标准化后的均值恒为 0 */
export function cltMean(n: number): number {
  void n;
  return 0;
}

/** 标准化后的方差恒为 1 */
export function cltVar(n: number): number {
  void n;
  return 1;
}

/**
 * 标准化和 Z_n 的密度：Irwin–Hall 密度换元并乘雅可比 √(n/12)。
 * n > 12 时交错求和的有效位损失明显，按中心极限定理改用正态近似。
 */
export function irwinHallPdf(z: number, n: number): number {
  const nn = Math.max(1, Math.round(n));
  if (nn > 12) return normalPdf(z); // n 大：正态近似（CLT）
  const scale = Math.sqrt(nn / 12);
  const s = nn / 2 + z * scale;
  if (s <= 0 || s >= nn) return 0;
  let sum = 0;
  const top = Math.floor(s);
  for (let k = 0; k <= top; k += 1) {
    sum += (k % 2 === 0 ? 1 : -1) * choose(nn, k) * (s - k) ** (nn - 1);
  }
  return (sum / factorial(nn - 1)) * scale;
}

/** 标准化和的分布函数 F_n(z)；n > 12 同样退回正态近似 */
function irwinHallCdf(z: number, n: number): number {
  const nn = Math.max(1, Math.round(n));
  if (nn > 12) return normalCdf(z);
  const scale = Math.sqrt(nn / 12);
  const s = nn / 2 + z * scale;
  if (s <= 0) return 0;
  if (s >= nn) return 1;
  let sum = 0;
  const top = Math.floor(s);
  for (let k = 0; k <= top; k += 1) {
    sum += (k % 2 === 0 ? 1 : -1) * choose(nn, k) * (s - k) ** nn;
  }
  return sum / factorial(nn);
}

/** 实际中央概率 P(|Z_n| < k) */
function centralIrwinHall(k: number, n: number): number {
  return irwinHallCdf(k, n) - irwinHallCdf(-k, n);
}

/** 正态中央概率 2Φ(k) − 1 */
function centralNormal(k: number): number {
  return 2 * normalCdf(k) - 1;
}

/** 在 [a,b] 上取 count 个点；两条曲线合计不超过 200 点 */
function sample(a: number, b: number, count: number, fn: (t: number) => number): Array<readonly [number, number]> {
  const out: Array<readonly [number, number]> = [];
  for (let i = 0; i < count; i += 1) {
    const x = a + ((b - a) * i) / (count - 1);
    out.push([x, fn(x)]);
  }
  return out;
}

const C = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
};

/** 第一节：标准化和的密度贴向钟形 */
export const partA: ExplorePart = {
  title: '标准化和逼近钟形',
  intro: '把 n 个 U(0,1) 相加再标准化，密度会从平顶一步步贴向钟形。',
  seconds: [2.6, 3.4, 3.0],
  captions: [
    '$n=1$ 时 $Z_1$ 是一段平顶，离钟形还很远。',
    '变量一多，中间拱起、两边收拢，开始像 $N(0,1)$。',
    '最大偏差越来越小：独立同分布之和标准化后依分布收敛。',
  ],
  pauseAtSegments: [0],
  xDomain: [-4, 4],
  yDomain: [0, 0.5],
  xLabel: '标准化和 z',
  yLabel: '密度',
  param: { label: '变量个数 n', min: 1, max: 12, step: 1, value: 1, format: (v) => String(Math.round(v)) },
  auto: (index, local) => {
    if (index <= 0) return 1;
    if (index === 1) return Math.round(1 + 4 * local);
    return Math.round(5 + 7 * local);
  },
  frame: (u) => {
    const n = Math.max(1, Math.min(12, Math.round(u)));
    const actual = sample(-4, 4, 97, (z) => irwinHallPdf(z, n));
    const normal = sample(-4, 4, 97, normalPdf);
    let maxDev = 0;
    for (let i = 0; i < actual.length; i += 1) {
      maxDev = Math.max(maxDev, Math.abs(actual[i][1] - normal[i][1]));
    }
    return {
      curves: [
        { fn: actual, color: C.line, width: 3 },
        { fn: normal, color: C.outline, width: 2.4, dash: '6 4' },
      ],
      segments: [{ a: [0, 0], b: [0, 0.46], color: C.dot, width: 1.2, dash: '3 4' }],
      notes: [{ x: 0, y: 0.48, text: 'z = 0', color: C.dot, anchor: 'middle' }],
      values: {
        '变量个数 n': String(n),
        '均值': cltMean(n).toFixed(2),
        '方差': cltVar(n).toFixed(2),
        '与正态最大偏差': maxDev.toFixed(4),
      },
    };
  },
  card: {
    title: '中心极限定理',
    formula: 'Z_n=\\frac{\\sum_{i=1}^n X_i-n/2}{\\sqrt{n/12}}\\;\\xrightarrow{d}\\;N(0,1),\\quad X_i\\sim U(0,1)',
    body: '独立同分布且方差有限时，标准化和依分布收敛到标准正态。',
  },
  hint: '拖 $n$，看锯齿密度贴向虚线钟形、最大偏差变小。',
  legend: [
    { color: C.line, label: '标准化和密度' },
    { color: C.outline, label: '标准正态 φ(z)' },
  ],
};

/** 第二节：固定 n，中央概率随标准差倍数收敛 */
export const partB: ExplorePart = {
  title: '尾部概率与 68.3%',
  intro: '固定 n=12，换个角度看收敛：离均值 k 个标准差内的概率。',
  seconds: [2.6, 3.4],
  captions: [
    '标准正态在 $k=1$ 内有 $2\\Phi(1)-1\\approx0.683$ 的概率。',
    '标准化和的真实中央概率几乎贴着它走，这就是依分布收敛。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 3],
  yDomain: [0, 1],
  xLabel: '标准差倍数 k',
  yLabel: 'P(|Z| < k)',
  param: { label: '标准差倍数 k', min: 0.5, max: 3, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: (index, local) => (index <= 0 ? 1 : 1 + 1.4 * local),
  frame: (k) => {
    const n = 12;
    const actual = sample(0.5, 3, 97, (kk) => centralIrwinHall(kk, n));
    const normal = sample(0.5, 3, 97, centralNormal);
    const a = centralIrwinHall(k, n);
    const g = centralNormal(k);
    return {
      curves: [
        { fn: actual, color: C.line, width: 3 },
        { fn: normal, color: C.outline, width: 2.4, dash: '6 4' },
      ],
      segments: [{ a: [k, 0], b: [k, Math.max(a, g)], color: C.dot, width: 1.4, dash: '3 4' }],
      dots: [
        { x: k, y: a, color: C.line, r: 5 },
        { x: k, y: g, color: C.outline, r: 4 },
      ],
      notes: [{ x: k, y: Math.min(0.94, Math.max(a, g) + 0.06), text: `k=${k.toFixed(2)}`, color: C.dot, anchor: 'middle' }],
      values: {
        'k（标准差倍数）': k.toFixed(2),
        '正态 P(|Z|<k)': g.toFixed(3),
        '实际 P(|Z|<k)': a.toFixed(3),
        '正态 P(|Z|<1)': centralNormal(1).toFixed(3),
      },
    };
  },
  card: {
    title: '中央概率的收敛',
    formula: 'P(|Z_n|<k)\\longrightarrow 2\\Phi(k)-1,\\qquad 2\\Phi(1)-1\\approx0.683',
    body: '固定 n=12；两条曲线几乎重合，k=1 处正态读数约 0.683。',
  },
  hint: '拖 $k$，看实际中央概率贴着正态曲线走。',
  legend: [
    { color: C.line, label: '标准化和 P(|Z|<k)' },
    { color: C.outline, label: '标准正态 2Φ(k)−1' },
  ],
};
