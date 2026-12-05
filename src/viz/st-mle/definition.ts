/**
 * 极大似然估计（数理统计 · 第二章 参数估计）
 *
 * 一句话：在所有 θ 里挑一个，让「已经观测到的这组数据」出现得最可能。
 *
 * 两节：
 *   ① 什么是似然 —— 同一组样本，换一个 λ，连乘出来的概率差很多；
 *   ② 取对数、求导 —— 把连乘变成求和，求导解出的点就是曲线最高处。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, legend, readout, slider } from '../kit/panel';
import {
  bernoulliLogLikelihood,
  bernoulliMle,
  curve,
  expLikelihood,
  expLogLikelihood,
  expMle,
  goldenMax,
  mean,
  normalLogLikelihoodMu,
  normalMleMu,
  sampleBernoulli,
  sampleExponential,
  sampleNormal,
  shiftToPeak,
  successCount,
} from './math';

const T_LIKE = timing([3.0, 4.4, 3.6]);

export function createViz() {
  // ── 第一节：什么是似然 ──────────────────────────────────
  let likePlot: Plot | null = null;
  let nLike = 8;
  let seedLike = 4;
  let lambdaUser: number | null = null;
  let lastLikeT = 0;
  let readN: ReturnType<typeof readout> | null = null;
  let readSum: ReturnType<typeof readout> | null = null;
  let readL: ReturnType<typeof readout> | null = null;
  let readBest: ReturnType<typeof readout> | null = null;
  let sliderLambda: ReturnType<typeof slider> | null = null;

  /** λ 的自动推进：从 0.3 到 4，跨过最优值 */
  const autoLambda = (index: number, local: number): number => {
    if (index <= 0) return 0.4;
    if (index === 1) return 0.4 + 1.6 * smoothstep(0.05, 0.95, local);
    return 2.0 + 2.0 * smoothstep(0.05, 0.95, local);
  };

  const drawLikelihood = (t: number): void => {
    const p = likePlot;
    if (!p) return;
    lastLikeT = t;

    const { index, local } = phaseOf(t, T_LIKE.ends);
    const lambda = lambdaUser ?? autoLambda(index, local);
    const xs = sampleExponential(seedLike, nLike, 1.5);
    const sum = xs.reduce((a, b) => a + b, 0);
    const best = expMle(xs);
    const L = expLikelihood(lambda, xs);

    p.clear();
    p.setDomain([0, 5], [0, 0.34]);
    p.axes({ xLabel: 'λ', yLabel: 'L(λ)', xTicks: 5, yTicks: 4 });

    // 似然曲线：连乘出来的数会很小，这里按最大值归一到 1
    const pts = curve((l) => expLikelihood(l, xs) / expLikelihood(best, xs), 0.02, 5, 220);
    p.curve(pts, { color: 'var(--bm-chart-line)', width: 2.8 });

    // 最优 λ̂
    p.segment([best, 0], [best, 1], {
      color: 'var(--bm-chart-dot)',
      width: 1.4,
      dash: '4 4',
    });
    p.dot(best, 1, { r: 5, fill: 'var(--bm-chart-dot)', label: 'λ̂', labelAt: 'top' });

    // 当前 λ：用户拖的那一根
    const curY = expLikelihood(lambda, xs) / expLikelihood(best, xs);
    p.segment([lambda, 0], [lambda, curY], {
      color: 'var(--bm-chart-gap)',
      width: 2,
      opacity: 0.9,
    });
    p.dot(lambda, curY, { r: 5, fill: 'var(--bm-chart-gap)' });

    // 「离最优还差多少」用暖色缝表示
    p.segment([lambda, curY], [best, curY], {
      color: 'var(--bm-chart-gap)',
      width: 1.2,
      dash: '3 3',
      opacity: 0.7,
    });

    p.text(0.1, 0.3, `n = ${nLike}，Σxᵢ = ${sum.toFixed(2)}`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    readN?.set(String(nLike));
    readSum?.set(sum.toFixed(3));
    readL?.set(L.toExponential(3));
    readBest?.set(best.toFixed(3));
    sliderLambda?.set(lambda);
  };

  // ── 第二节：对数似然与求导 ──────────────────────────────
  let derivPlot: Plot | null = null;
  let mode: 'exponential' | 'normal' | 'bernoulli' = 'exponential';
  let nDeriv = 20;
  let seedDeriv = 6;
  let lastDerivT = 0;
  let readTheta: ReturnType<typeof readout> | null = null;
  let readScore: ReturnType<typeof readout> | null = null;
  let readNum: ReturnType<typeof readout> | null = null;
  let sliderN: ReturnType<typeof slider> | null = null;

  const drawDeriv = (t: number): void => {
    const p = derivPlot;
    if (!p) return;
    lastDerivT = t;

    p.clear();

    if (mode === 'exponential') {
      const xs = sampleExponential(seedDeriv, nDeriv, 1.5);
      const answer = expMle(xs);
      const lo = 0.2;
      const hi = 4.2;
      const raw = curve((l) => expLogLikelihood(l, xs), lo, hi, 240);
      const pts = shiftToPeak(raw);
      const peakY = Math.max(...pts.map(([, y]) => y)) || 1;

      p.setDomain([lo, hi], [peakY * 1.25, peakY * 0.12]);
      p.axes({ xLabel: 'λ', yLabel: 'ℓ(λ) − ℓ(λ̂)', xTicks: 5, yTicks: 4 });
      p.curve(pts, { color: 'var(--bm-chart-line)', width: 2.8 });
      p.segment([answer, peakY * 1.25], [answer, peakY * 0.12], {
        color: 'var(--bm-chart-dot)',
        width: 1.4,
        dash: '4 4',
      });
      p.dot(answer, 0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'λ̂', labelAt: 'bottom' });
      p.text(lo + 0.1, peakY * 1.12, 'ℓ(λ)=n·lnλ − λΣxᵢ', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      readTheta?.set(answer.toFixed(4));
      readScore?.set('0.00');
      readNum?.set(goldenMax((l) => expLogLikelihood(l, xs), lo, hi).toFixed(4));
    } else if (mode === 'normal') {
      const xs = sampleNormal(seedDeriv, nDeriv, 1, 2);
      const muHat = normalMleMu(xs);
      const lo = -4;
      const hi = 6;
      const raw = curve((m) => normalLogLikelihoodMu(m, 2, xs), lo, hi, 240);
      const pts = shiftToPeak(raw);
      const peakY = Math.max(...pts.map(([, y]) => y)) || 1;

      p.setDomain([lo, hi], [peakY * 1.25, peakY * 0.12]);
      p.axes({ xLabel: 'μ', yLabel: 'ℓ(μ) − ℓ(μ̂)', xTicks: 5, yTicks: 4 });
      p.curve(pts, { color: 'var(--bm-chart-line)', width: 2.8 });
      p.segment([muHat, peakY * 1.25], [muHat, peakY * 0.12], {
        color: 'var(--bm-chart-dot)',
        width: 1.4,
        dash: '4 4',
      });
      p.dot(muHat, 0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'μ̂', labelAt: 'bottom' });
      p.text(lo + 0.2, peakY * 1.12, 'ℓ(μ) = −½Σ(xᵢ−μ)² / σ² + C', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      readTheta?.set(muHat.toFixed(4));
      readScore?.set((mean(xs) - muHat).toFixed(6));
      readNum?.set(goldenMax((m) => normalLogLikelihoodMu(m, 2, xs), lo, hi).toFixed(4));
    } else {
      const xs = sampleBernoulli(seedDeriv, nDeriv, 0.4);
      const pHat = bernoulliMle(xs);
      const k = successCount(xs);
      const lo = 0.01;
      const hi = 0.99;
      const raw = curve((q) => bernoulliLogLikelihood(q, xs), lo, hi, 240);
      const pts = shiftToPeak(raw);
      const peakY = Math.max(...pts.map(([, y]) => y)) || 1;

      p.setDomain([lo, hi], [peakY * 1.25, peakY * 0.12]);
      p.axes({ xLabel: 'p', yLabel: 'ℓ(p) − ℓ(p̂)', xTicks: 5, yTicks: 4 });
      p.curve(pts, { color: 'var(--bm-chart-line)', width: 2.8 });
      p.segment([pHat, peakY * 1.25], [pHat, peakY * 0.12], {
        color: 'var(--bm-chart-dot)',
        width: 1.4,
        dash: '4 4',
      });
      p.dot(pHat, 0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'p̂', labelAt: 'bottom' });
      p.text(lo + 0.02, peakY * 1.12, `ℓ(p)=${k}ln p+${nDeriv - k}ln(1−p)`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      readTheta?.set(pHat.toFixed(4));
      readScore?.set('0.00');
      readNum?.set(goldenMax((q) => bernoulliLogLikelihood(q, xs), lo, hi).toFixed(4));
    }

    sliderN?.set(nDeriv);
  };

  return lesson(
    {
      title: '什么是似然',
      intro: '给定一组样本，问「哪个参数最可能把这些数据生出来」。',
      seconds: [3.0, 4.4, 3.6],
      captions: [
        '把每个样本点的密度连乘，得到似然 $L(\\lambda)$。',
        '拖动 $\\lambda$，曲线上那根竖线就是这组数据的可能性。',
        '连乘会下溢；先取对数，最大值的位置不变。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        likePlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [0, 5],
          yDomain: [0, 0.34],
        });
        drawLikelihood(0);
      },
      mountPanel(host) {
        readN = readout(host, { label: '样本容量 n', value: '—' });
        readSum = readout(host, { label: 'Σxᵢ', value: '—' });
        readL = readout(host, { label: '当前 L(λ)', value: '—' });
        readBest = readout(host, { label: '最大似然 λ̂', value: '—' });
        sliderLambda = slider(host, {
          label: '试一个 λ',
          min: 0.2,
          max: 4.5,
          step: 0.05,
          value: 0.4,
          format: (v) => v.toFixed(2),
          onInput(value) {
            lambdaUser = value;
            drawLikelihood(lastLikeT);
          },
        });
        slider(host, {
          label: '样本容量 n',
          min: 2,
          max: 30,
          step: 1,
          value: nLike,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nLike = Math.round(value);
            drawLikelihood(lastLikeT);
          },
        });
        hint(host, '$L(\\lambda)=\\prod_{i=1}^n \\lambda e^{-\\lambda x_i}=\\lambda^n e^{-\\lambda\\sum x_i}$。');
        legend(host, [
          { color: 'var(--bm-chart-line)', label: '似然 L(λ)' },
          { color: 'var(--bm-chart-dot)', label: '最大点 λ̂' },
          { color: 'var(--bm-chart-gap)', label: '当前 λ 与它的差距' },
        ]);
      },
      update(t) {
        if (t <= 1e-9) lambdaUser = null;
        drawLikelihood(t);
      },
    },
    {
      title: '取对数，求导',
      intro: '把连乘改成求和，再用一阶导数等于零定位最大值。',
      seconds: [3.2, 4.4, 3.6],
      captions: [
        '$\\ell=\\ln L$ 把连乘变成求和，曲线形状不变。',
        '令 $\\ell^{\\prime}(\\theta)=0$，解出的点就是最高的那一个。',
        '解析解与数值搜索落在同一处：$\\hat\\lambda=1/\\bar x$。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        derivPlot = new Plot(host, {
          width: 640,
          height: 400,
        });
        drawDeriv(0);
      },
      mountPanel(host) {
        readTheta = readout(host, { label: '解析解 θ̂', value: '—' });
        readScore = readout(host, { label: "ℓ'(θ̂)", value: '—' });
        readNum = readout(host, { label: '数值最大值位置', value: '—' });
        drawDeriv(0);

        const bar = document.createElement('div');
        bar.className = 'kit-legend';
        const labels: Array<[typeof mode, string]> = [
          ['exponential', '指数 λ'],
          ['normal', '正态 μ'],
          ['bernoulli', '伯努利 p'],
        ];
        for (const [key, label] of labels) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kit-toggle';
          b.textContent = label;
          b.setAttribute('aria-pressed', String(key === mode));
          b.addEventListener('click', () => {
            mode = key;
            drawDeriv(lastDerivT);
            for (const sibling of bar.querySelectorAll('button')) {
              sibling.setAttribute('aria-pressed', String(sibling === b));
            }
          });
          bar.append(b);
        }
        host.append(bar);

        sliderN = slider(host, {
          label: '样本容量 n',
          min: 4,
          max: 80,
          step: 1,
          value: nDeriv,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nDeriv = Math.round(value);
            drawDeriv(lastDerivT);
          },
        });
        hint(host, '最大值点由解析解给出；数值搜索只用来验证它真的是最高点。');
        card(host, {
          title: '指数分布',
          body: '一阶导数为零直接给出 $\\hat\\lambda=1/\\bar x$。',
          formula: '\\ell(\\lambda)=n\\ln\\lambda-\\lambda\\sum x_i,\\\\;\\ell\'=0\\Rightarrow\\hat\\lambda=\\tfrac1{\\bar x}',
        });
        legend(host, [
          { color: 'var(--bm-chart-line)', label: '对数似然（平移到峰顶为 0）' },
          { color: 'var(--bm-chart-dot)', label: '解析解' },
        ]);
      },
      update(t) {
        drawDeriv(t);
      },
    },
  );
}
