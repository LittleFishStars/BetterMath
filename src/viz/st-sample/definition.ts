/**
 * 总体、样本与统计量（数理统计 · 第一章 抽样分布）
 *
 * 一句话：从总体里抽一把样本、算一个统计量 —— 它本身是随机变量，
 * 但它的平均值恰好落在真值上（无偏）。
 *
 * 两节：
 *   ① 一把样本里有什么 —— 样本落进总体的密度里，均值指向 μ，标准误 σ/√n；
 *   ② 方差的两种算法 —— 用 n 做分母系统性偏低，改成 n−1 才不偏。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, legend, readout, slider } from '../kit/panel';
import {
  biasFactor,
  drawSample,
  normalPdf,
  runningMean,
  standardError,
  summarize,
  varianceExperiment,
} from './math';

const T_SAMPLE = timing([2.6, 4.2, 3.4]);
const T_VARIANCE = timing([3.2, 4.2, 3.6]);

/** 第二节的重复次数：固定值，保证读数稳定 */
const REPS = 400;

/**
 * 样本容量：自动播放时由幕推进，用户拖滑杆后以滑杆为准。
 * 回到第 0 幕起点时恢复自动（拖到最左相当于「重新开始」）。
 */
function autoSampleN(index: number, local: number): number {
  if (index <= 0) return 5;
  if (index === 1) return Math.round(5 + 15 * smoothstep(0.06, 0.94, local));
  return Math.round(20 + 40 * smoothstep(0.06, 0.94, local));
}

function autoVarianceN(index: number, local: number): number {
  if (index <= 0) return 3;
  if (index === 1) return Math.round(3 + 5 * smoothstep(0.06, 0.94, local));
  return Math.round(8 + 22 * smoothstep(0.06, 0.94, local));
}

export function createViz() {
  // ── 第一节：一把样本 ────────────────────────────────────
  let samplePlot: Plot | null = null;
  let nUser: number | null = null; // null = 跟随自动推进
  let seedUser = 3;
  let lastSampleT = 0;

  let readN: ReturnType<typeof readout> | null = null;
  let readMean: ReturnType<typeof readout> | null = null;
  let readMedian: ReturnType<typeof readout> | null = null;
  let readSe: ReturnType<typeof readout> | null = null;
  let sliderN: ReturnType<typeof slider> | null = null;

  const drawSampleScene = (t: number): void => {
    const p = samplePlot;
    if (!p) return;
    lastSampleT = t;

    const { index, local } = phaseOf(t, T_SAMPLE.ends);
    const n = nUser ?? autoSampleN(index, local);

    const xs = drawSample(n, seedUser);
    const stats = summarize(xs);
    const running = runningMean(xs);

    p.clear();
    p.setDomain([-3.8, 3.8], [-0.07, 0.58]);
    p.axes({ xLabel: 'x', yLabel: '密度', xTicks: 6, yTicks: 4 });

    // 总体：密度曲线 + 底纹
    p.area((x) => normalPdf(x), { from: -3.8, to: 3.8, steps: 240, fill: 'var(--bm-chart-area)' });
    p.curve((x) => normalPdf(x), {
      from: -3.8,
      to: 3.8,
      steps: 240,
      color: 'var(--bm-chart-line)',
      width: 2.6,
    });
    p.text(2.1, 0.36, '总体 N(0,1)', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    // 样本点：按大小排成几行落在 x 轴上，避免重叠
    const ROWS = 4;
    const rowH = 0.042;
    const appear = index === 0 ? smoothstep(0.05, 0.5, local) : 1;
    const sorted = [...xs].sort((a, b) => a - b);
    for (let i = 0; i < sorted.length; i += 1) {
      const row = i % ROWS;
      const y = 0.014 + row * rowH;
      // 逐个出现：第 i 个点在 appear 推进到 i/n 之后才亮起
      const alpha = clamp((appear - i / Math.max(1, n)) * 3, 0, 1);
      if (alpha <= 0.01) continue;
      p.dot(sorted[i], y, {
        r: 3.6,
        fill: 'var(--bm-chart-fill)',
        opacity: 0.25 + 0.6 * alpha,
      });
    }

    // 累积均值曲线：横轴是「抽到第几个」，纵轴把它映射到图的上半部分
    const linePoints: Array<readonly [number, number]> = running.map((m, i) => [
      -3.6 + (7.2 * (i + 1)) / Math.max(1, running.length),
      clamp(0.46 + m * 0.1, 0.03, 0.56),
    ]);
    p.segment([-3.6, 0.46], [3.6, 0.46], {
      color: 'var(--bm-chart-dot)',
      width: 1.2,
      dash: '2 5',
      opacity: 0.65,
    });
    p.curve(linePoints, {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      opacity: 0.9,
    });
    p.text(-3.55, 0.5, 'μ = 0（累积均值贴着它）', {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // 样本均值竖线：与 μ 重合就说明估得准
    p.segment([stats.mean, 0], [stats.mean, 0.44], {
      color: 'var(--bm-chart-dot)',
      width: 2,
      opacity: 0.95,
    });
    p.text(stats.mean, 0.44, `x̄ = ${stats.mean.toFixed(2)}`, {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-default)',
    });

    // 中位数：另一个统计量，不一定和均值重合
    p.segment([stats.median, 0], [stats.median, 0.3], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
      opacity: 0.85,
    });

    // 标准误：均值线的「抖动范围」±σ/√n，画成轴上方的一道暖色带（表示不确定性）
    const se = standardError(n);
    p.rect(stats.mean - se, 0.415, se * 2, 0.014, {
      fill: 'var(--bm-chart-gap)',
      rx: 4,
      opacity: 0.8,
    });

    readN?.set(String(n));
    readMean?.set(stats.mean.toFixed(3));
    readMedian?.set(stats.median.toFixed(3));
    readSe?.set(se.toFixed(3));
    // 滑杆与图形同源：显示的是「此刻正在用的 n」
    sliderN?.set(n);
  };

  // ── 第二节：两种方差 ────────────────────────────────────
  let varPlot: Plot | null = null;
  let nVariance: number | null = null;
  let lastVarT = 0;

  let readNB: ReturnType<typeof readout> | null = null;
  let readBias: ReturnType<typeof readout> | null = null;
  let readUnbias: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;
  let sliderVar: ReturnType<typeof slider> | null = null;

  const drawVarianceScene = (t: number): void => {
    const p = varPlot;
    if (!p) return;
    lastVarT = t;

    const { index, local } = phaseOf(t, T_VARIANCE.ends);
    const n = nVariance ?? autoVarianceN(index, local);
    const exp = varianceExperiment(n, REPS, 17);

    p.clear();
    p.setDomain([0, 2.1], [0, 1.2]);
    p.axes({ xLabel: '方差估计的平均值', yLabel: '', xTicks: 5, yTicks: 4 });

    // 真值 σ² = 1
    p.segment([1, 0], [1, 1.14], { color: 'var(--bm-chart-dot)', width: 1.6, dash: '5 4' });
    p.text(1.04, 1.15, 'σ² = 1', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    const w = 0.24;
    const xB = 0.34;
    const xU = 1.32;
    const hB = clamp(exp.meanOfBiased, 0, 1.14);
    const hU = clamp(exp.meanOfUnbiased, 0, 1.14);

    // 有偏那根：偏低的部分用暖色标出来（误差语义）
    p.rect(xB, 0, w, hB, { fill: 'var(--bm-chart-fill)', rx: 6, opacity: 0.9 });
    p.rect(xB, hB, w, Math.max(0, 1 - hB), { fill: 'var(--bm-chart-gap)', rx: 6, opacity: 0.6 });

    // 无偏那根：与真值齐平
    p.rect(xU, 0, w, hU, { fill: 'var(--bm-chart-fill)', rx: 6 });

    p.text(xB + w / 2, hB + 0.055, exp.meanOfBiased.toFixed(3), {
      anchor: 'middle',
      size: 13,
      color: 'var(--bm-fg-default)',
    });
    p.text(xU + w / 2, hU + 0.055, exp.meanOfUnbiased.toFixed(3), {
      anchor: 'middle',
      size: 13,
      color: 'var(--bm-fg-default)',
    });
    p.text(xB + w / 2, -0.065, '除以 n', { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });
    p.text(xU + w / 2, -0.065, '除以 n−1', { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });

    readNB?.set(String(n));
    readBias?.set(exp.meanOfBiased.toFixed(3));
    readUnbias?.set(exp.meanOfUnbiased.toFixed(3));
    readGap?.set(`${((1 - biasFactor(n)) * 100).toFixed(1)}%`);
    sliderVar?.set(n);
  };

  return lesson(
    {
      title: '一把样本里有什么',
      intro: '总体是一个摸不到的正态分布，能拿到的只有抽出来的这几个数。',
      seconds: [2.6, 4.2, 3.4],
      captions: [
        '样本点落进总体的密度里，均值 $\\bar x$ 已经指向 $\\mu$。',
        '样本容量 $n$ 加大，累积均值贴着 $\\mu=0$ 不再乱跑。',
        '$\\bar x$ 的抖动幅度是 $\\sigma/\\sqrt n$，$n$ 翻四倍才减半。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        samplePlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-3.8, 3.8],
          yDomain: [-0.07, 0.58],
        });
        drawSampleScene(0);
      },
      mountPanel(host) {
        readN = readout(host, { label: '样本容量 n', value: '5' });
        readMean = readout(host, { label: '样本均值', value: '—' });
        readMedian = readout(host, { label: '样本中位数', value: '—' });
        readSe = readout(host, { label: '标准误 σ/√n', value: '—' });
        sliderN = slider(host, {
          label: '样本容量 n',
          min: 2,
          max: 60,
          step: 1,
          value: 5,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nUser = Math.round(value);
            drawSampleScene(lastSampleT);
          },
        });
        slider(host, {
          label: '换一把样本',
          min: 1,
          max: 40,
          step: 1,
          value: seedUser,
          format: (v) => `第 ${Math.round(v)} 把`,
          onInput(value) {
            seedUser = Math.round(value);
            drawSampleScene(lastSampleT);
          },
        });
        hint(host, '同一个统计量，每抽一次都不同 —— 它本身就是随机变量。');
        legend(host, [
          { color: 'var(--bm-chart-fill)', label: '样本点' },
          { color: 'var(--bm-chart-dot)', label: '样本均值' },
          { color: 'var(--bm-chart-outline)', label: '累积均值' },
          { color: 'var(--bm-chart-gap)', label: '±σ/√n' },
        ]);
      },
      update(t) {
        // 回到第 0 幕起点时交还给自动推进
        if (t <= T_SAMPLE.starts[0] + 1e-9) nUser = null;
        drawSampleScene(t);
      },
    },
    {
      title: '方差的两种算法',
      intro: '同样的样本，分母用 $n$ 还是 $n-1$，算出来的方差平均下来并不一样。',
      seconds: [3.2, 4.2, 3.6],
      captions: [
        '分母用 $n$，估计平均只有 $\\frac{n-1}{n}\\sigma^2$：系统性偏低。',
        '$n$ 变大，偏差比例 $\\frac1n$ 在缩小，却一直存在。',
        '换成 $n-1$，平均恰好落在 $\\sigma^2$：这就是无偏。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        varPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [0, 2.1],
          yDomain: [0, 1.2],
        });
        drawVarianceScene(0);
      },
      mountPanel(host) {
        readNB = readout(host, { label: '样本容量 n', value: '3' });
        readBias = readout(host, { label: 'E[σ̂²]（除以 n）', value: '—' });
        readUnbias = readout(host, { label: 'E[s²]（除以 n−1）', value: '—' });
        readGap = readout(host, { label: '偏低的比例 1/n', value: '—' });
        // shell 只对当前 part 调 update：挂载时重绘一次，让读数立刻有值
        drawVarianceScene(T_VARIANCE.ends[2]);
        sliderVar = slider(host, {
          label: '样本容量 n',
          min: 2,
          max: 40,
          step: 1,
          value: 3,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nVariance = Math.round(value);
            drawVarianceScene(lastVarT);
          },
        });
        hint(host, `每根柱是 ${REPS} 次独立抽样的平均，真值 $\\sigma^2=1$。`);
        card(host, {
          title: '无偏性',
          body: '$s^2$ 的期望等于真值，$\\hat\\sigma^2$ 平均低 $\\frac1n$。',
          formula: 'E[s^2]=\\sigma^2,\\quad E[\\hat\\sigma^2]=\\tfrac{n-1}{n}\\sigma^2',
        });
        legend(host, [
          { color: 'var(--bm-chart-gap)', label: '偏低的部分' },
          { color: 'var(--bm-chart-fill)', label: '估计的平均值' },
        ]);
      },
      update(t) {
        if (t <= T_VARIANCE.starts[0] + 1e-9) nVariance = null;
        drawVarianceScene(t);
      },
    },
  );
}
