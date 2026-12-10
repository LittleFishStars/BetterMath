/**
 * 二重积分 · 纯数学
 *
 * 一句话：∬_D f dA 就是「把底域切成小方块，每块用高度 f 立一根柱子，再把体积加起来」。
 *
 * 这里取 D=[0,a]×[0,1]、f(x,y)=x²+y：
 *   先对 y 积掉 —— 每条竖条的高度是 g(x)=∫₀¹(x²+y)dy = x²+1/2
 *   再对 x 积   —— V(a)=∫₀^a (x²+1/2)dx = a³/3 + a/2
 *
 * 取 f 带二次项（而不是 x+y）是为了让「中点法 ≠ 精确值」：误差看得见，
 * 加细竖条时才会真的变小。线性函数用中点法恰好精确，学生反而看不到收敛。
 */
import type { ExploreBar, ExplorePart } from '../kit/explore';
import { CHART } from '../kit/tokens';

const { line: L, dot: D, outline: O, gap: G, muted: M } = CHART;

/** 被积函数 */
export function f(x: number, y: number): number {
  return x * x + y;
}

/** 竖条高度：先对 y 积掉 */
export function g(x: number): number {
  return x * x + 0.5;
}

/** 精确体积 V(a)=a³/3+a/2 */
export function volume(a: number): number {
  return (a * a * a) / 3 + a / 2;
}

/** 中点法：把 [0,a] 等分成 n 条竖条，每条取中点的高度 */
export function midpointVolume(a: number, n: number): number {
  const dx = a / n;
  let sum = 0;
  for (let i = 0; i < n; i += 1) sum += g((i + 0.5) * dx);
  return sum * dx;
}

/** 第一节：把竖条立起来，看阶梯怎么贴住曲线 */
export const partA: ExplorePart = {
  title: '① 先对 y 积掉：每条竖条有多高',
  intro:
    '二重积分看着像两个积分叠在一起。其实它可以一句话说完：把底域切成竖条，每条竖条先算出「高度」，再把所有竖条的面积加起来。',
  seconds: [4.2, 5.6, 4.2],
  captions: [
    '底域是 [0,3]×[0,1]。沿 x 切成 6 条竖条，每条里把 y 从 0 积到 1，得到高度 g(x)=x²+1/2。',
    '竖条越切越细：阶梯一步步贴住曲线 g(x)，柱子总面积逼近曲线下的面积。',
    '所以 ∬ = 先对 y 积、再对 x 积：竖条面积加起来，就是曲顶柱体的体积。',
  ],
  pauseAtSegments: [0, 1],
  xDomain: [0, 3.3],
  // g(3)=9.5：视野必须盖住曲线最高点，否则柱子顶端被裁掉
  yDomain: [0, 10.4],
  xLabel: 'x',
  yLabel: '竖条高度 g(x)',
  param: {
    label: '竖条条数 n',
    min: 2,
    max: 36,
    step: 1,
    value: 6,
    format: (v) => String(Math.round(v)),
  },
  auto: (index, local) => {
    if (index === 0) return 6;
    if (index === 1) return 4 + Math.round(28 * local);
    return 36;
  },
  frame: (a) => {
    const n = Math.max(2, Math.round(a));
    const width = 3;
    const dx = width / n;
    const bars: ExploreBar[] = [];
    for (let i = 0; i < n; i += 1) {
      const cx = (i + 0.5) * dx;
      bars.push({ x: cx, y: g(cx), w: dx * 0.92, color: L, opacity: 0.28 });
    }

    const exact = volume(width);
    const approx = midpointVolume(width, n);
    return {
      areas: [
        { fn: g, from: 0, to: width, baseline: 0, color: L, opacity: 0.1 },
      ],
      curves: [
        { fn: g, from: 0, to: width, color: L, width: 2.8 },
      ],
      bars,
      segments: [{ a: [0, 0], b: [width, 0], color: O, width: 1.4, opacity: 0.8 }],
      notes: [
        { x: 0.12, y: 9.9, text: `n = ${n} 条竖条`, color: M, anchor: 'start' },
        { x: 0.12, y: 9.2, text: '柱高 = 这一条上 ∫f dy', color: M, anchor: 'start' },
      ],
      values: {
        '竖条条数 n': String(n),
        '柱面积之和': approx.toFixed(3),
        '精确体积': exact.toFixed(3),
        '差': (exact - approx).toFixed(4),
      },
    };
  },
  card: {
    title: '化二重为累次',
    body: '先沿竖条把 $y$ 积掉，得到高度 $g(x)$；再把竖条面积加起来。',
    formula: 'V=\\int_0^a\\!\\int_0^1 (x^2+y)\\,dy\\,dx=\\int_0^a\\Big(x^2+\\tfrac12\\Big)dx',
  },
  hint: '把竖条调到最细，看「差」掉到多少 —— 这就是积分在做的极限。',
  legend: [
    { color: L, label: '竖条与 g(x)' },
    { color: O, label: '底域边界' },
  ],
};

/** 第二节：体积随上限 a 变化的曲线 */
export const partB: ExplorePart = {
  title: '② 体积随上限 a 增长',
  intro: '把上限 a 当变量，体积 V(a) 是一条三次曲线 —— 因为 g(x) 里带 x²。',
  seconds: [3.4, 4.6, 3.6],
  captions: [
    '蓝线是精确体积 V(a)=a³/3+a/2；虚线是 36 条竖条的中点法。',
    '两条线几乎重合，只是 a 越大缝隙越明显 —— 曲率大的地方，中点法差得多。',
    '拖 a：红点沿曲线滑动，读数给出这一刻的体积与误差。',
  ],
  pauseAtSegments: [1],
  xDomain: [0, 3.2],
  yDomain: [0, 10.5],
  xLabel: '上限 a',
  yLabel: '体积 V(a)',
  param: {
    label: '上限 a',
    min: 0.2,
    max: 3,
    step: 0.01,
    value: 1.2,
    format: (v) => v.toFixed(2),
  },
  frame: (a) => ({
    curves: [
      { fn: (x) => volume(x), from: 0, to: 3, color: L, width: 2.8 },
      { fn: (x) => midpointVolume(x, 36), from: 0.05, to: 3, color: O, width: 2, dash: '6 4' },
    ],
    segments: [
      { a: [a, 0], b: [a, volume(a)], color: G, width: 1.6, dash: '4 3' },
      { a: [0, volume(a)], b: [a, volume(a)], color: O, width: 1.6, dash: '4 3' },
    ],
    dots: [{ x: a, y: volume(a), color: D, label: 'V(a)', r: 5 }],
    notes: [{ x: 1.7, y: 1.2, text: 'V(a)=a³/3+a/2', color: M, anchor: 'start' }],
    values: {
      a: a.toFixed(2),
      精确体积: volume(a).toFixed(3),
      '中点法(36 条)': midpointVolume(a, 36).toFixed(3),
      误差: (volume(a) - midpointVolume(a, 36)).toFixed(4),
    },
  }),
  card: {
    title: '体积函数',
    formula: 'V(a)=\\frac{a^3}{3}+\\frac a2,\\qquad V(2)=\\frac{11}{3}\\approx3.667',
  },
  hint: '拖 a，看误差随曲率变大 —— 竖条再细也消不掉的那部分就是误差。',
  legend: [
    { color: L, label: '精确体积 V(a)' },
    { color: O, label: '中点法' },
    { color: D, label: '当前 a' },
  ],
};
