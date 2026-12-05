const maxScale = (): number => 5;

/**
 * 矩估计（数理统计 · 第二章 参数估计）
 *
 * 一句话：总体矩是 θ 的函数，样本矩是能算出来的数 ——
 * 令两者相等，再把这个方程反解，就得到 θ̂。
 *
 * 两节：
 *   ① 样本矩代总体矩 —— 从正态、二项、指数三个例子看「一个方程解一个参数」；
 *   ② 两个参数怎么办 —— Γ(α,β) 联立一阶、二阶矩，消元反解出 α̂ 与 β̂。
 */
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, legend, readout, slider } from '../kit/panel';
import {
  binomialMomEstimate,
  estimatorSamples,
  exponentialMomEstimate,
  gammaMomEstimate,
  histogram,
  mean,
  momentResidual,
  normalMomEstimate,
  sampleBinomial,
  sampleExponential,
  sampleGamma,
  sampleNormal,
  sampleUniform,
  uniformMomEstimate,
} from './math';


/** 估计量抽样分布的重复次数 */
const REPS = 600;

export function createViz() {
  // ── 第一节：样本矩代总体矩 ─────────────────────────────
  let basicPlot: Plot | null = null;
  let example: 'normal' | 'uniform' | 'binomial' | 'exponential' = 'normal';
  let nBasic = 30;
  let seedBasic = 2;
  let lastBasicT = 0;
  let readTruth: ReturnType<typeof readout> | null = null;
  let readEst: ReturnType<typeof readout> | null = null;
  let readMoment: ReturnType<typeof readout> | null = null;
  let sliderN: ReturnType<typeof slider> | null = null;

  /** 四种例子的参数与估计，全部返回「总体矩 = 样本矩」的两个数 */
  function evaluate(): { theoryMoment: number; sampleMoment: number; theta: number; estimate: number; moment: string } {
    switch (example) {
      case 'normal': {
        const xs = sampleNormal(seedBasic, nBasic, 2, 1.5);
        const e = normalMomEstimate(xs);
        return { theoryMoment: 2, sampleMoment: e.mu, theta: 2, estimate: e.mu,
          moment: `E[X]=μ=2，A₁=x̄=${e.mu.toFixed(3)} ⇒ μ̂=x̄` };
      }
      case 'uniform': {
        const xs = sampleUniform(seedBasic, nBasic, 3);
        const e = uniformMomEstimate(xs);
        return { theoryMoment: 1.5, sampleMoment: mean(xs), theta: 3, estimate: e,
          moment: `E[X]=θ/2=1.5，A₁=x̄=${mean(xs).toFixed(3)} ⇒ θ̂=2x̄` };
      }
      case 'binomial': {
        const xs = sampleBinomial(seedBasic, nBasic, 10, 0.3);
        const e = binomialMomEstimate(xs, 10);
        return { theoryMoment: 3, sampleMoment: mean(xs), theta: 0.3, estimate: e,
          moment: `E[X]=10p=3，A₁=x̄=${mean(xs).toFixed(3)} ⇒ p̂=x̄/10` };
      }
      case 'exponential': {
        const xs = sampleExponential(seedBasic, nBasic, 2);
        const e = exponentialMomEstimate(xs);
        return { theoryMoment: 0.5, sampleMoment: mean(xs), theta: 2, estimate: e,
          moment: `E[X]=1/λ=0.5，A₁=x̄=${mean(xs).toFixed(3)} ⇒ λ̂=1/x̄` };
      }
    }
  }

  const drawBasic = (t: number): void => {
    const p = basicPlot;
    if (!p) return;
    lastBasicT = t;

    const { theoryMoment, sampleMoment, theta, estimate, moment } = evaluate();

    p.clear();
    p.setDomain([-0.12, 1.12], [0, 1.2]);
    p.axes({ xLabel: '', yLabel: '', xTicks: 4, yTicks: 0 });

    // 左边：总体矩（真值）—— 一条蓝色的满格
    p.rect(0.08, 0.3, 0.28, 0.32, { fill: 'var(--bm-chart-fill)', rx: 8 });
    p.text(0.22, 0.72, '总体矩', { anchor: 'middle', size: 13, color: 'var(--bm-fg-default)' });
    p.text(0.22, 0.46, theoryMoment.toFixed(2), { anchor: 'middle', size: 22, color: 'var(--bm-fg-strong)' });

    // 中间：等号
    p.text(0.5, 0.48, '=', { anchor: 'middle', size: 32, color: 'var(--bm-fg-muted)' });

    // 右边：样本矩（由样本算出）—— 用虚线轮廓表示「观测到的数」
    p.rect(0.76, 0.3, 0.28, 0.32, { fill: 'var(--bm-chart-area)', rx: 8 });
    p.text(0.9, 0.72, '样本矩', { anchor: 'middle', size: 13, color: 'var(--bm-fg-default)' });
    p.text(0.9, 0.46, sampleMoment.toFixed(2), { anchor: 'middle', size: 22, color: 'var(--bm-fg-strong)' });

    // 反解箭头
    p.segment([0.28, 0.18], [0.84, 0.18], {
      color: 'var(--bm-chart-line)',
      width: 1.8,
    });
    p.text(0.56, 0.1, '反解出 θ̂', { anchor: 'middle', size: 12, color: 'var(--bm-chart-line)' });

    // 偏差：两边数值差多少，用暖色标出来（误差语义）
    const gap = Math.abs(sampleMoment - theoryMoment) / Math.max(1, Math.abs(theoryMoment));
    p.rect(0.08, 0.12, 0.28 * Math.min(1, gap * 6), 0.025, {
      fill: 'var(--bm-chart-gap)',
      rx: 3,
    });

    p.text(0.08, 1.08, moment, { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    readTruth?.set(theta.toFixed(3));
    readEst?.set(estimate.toFixed(3));
    readMoment?.set(moment);
    sliderN?.set(nBasic);
    void t;
  };

  // ── 第二节：联立两个矩 ──────────────────────────────────
  let gammaPlot: Plot | null = null;
  let gammaHistCache: { key: string; hist: ReturnType<typeof histogram> } | null = null;
  let gammaSampleCache: { key: string; xs: number[]; a1: number; a2: number; est: ReturnType<typeof gammaMomEstimate> } | null = null;
  let nGamma = 2000;
  let seedGamma = 7;
  let lastGammaT = 0;
  let readA1: ReturnType<typeof readout> | null = null;
  let readA2: ReturnType<typeof readout> | null = null;
  let readAlpha: ReturnType<typeof readout> | null = null;
  let readBeta: ReturnType<typeof readout> | null = null;
  let sliderN2: ReturnType<typeof slider> | null = null;

  const drawGamma = (t: number): void => {
    const p = gammaPlot;
    if (!p) return;
    lastGammaT = t;

    const sampleKey = `${seedGamma}:${nGamma}`;
    if (!gammaSampleCache || gammaSampleCache.key !== sampleKey) {
      const xs = sampleGamma(seedGamma, nGamma, 2, 3);
      const a1 = mean(xs);
      const a2 = xs.reduce((s, x) => s + x * x, 0) / xs.length;
      gammaSampleCache = { key: sampleKey, xs, a1, a2, est: gammaMomEstimate(xs) };
    }
    const { a1, a2, est } = gammaSampleCache;

    p.clear();
    p.setDomain([0, 4], [0, maxScale()]);
    p.axes({ xLabel: 'α（形状参数）', yLabel: '矩方程残差', xTicks: 5, yTicks: 4 });

    // 残差曲线 h(α) = A₁²/(A₂−A₁²) − α，零点就是 α̂
    p.curve((a) => momentResidual(a, a1, a2), {
      from: 0.02,
      to: 4,
      steps: 220,
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });
    p.segment([0, 0], [4, 0], { color: 'var(--bm-chart-dot)', width: 1.4, dash: '4 4' });

    // 零点：竖线 + 点
    if (Number.isFinite(est.alpha) && est.alpha > 0 && est.alpha < 4) {
      p.segment([est.alpha, -maxScale() * 0.05], [est.alpha, maxScale() * 0.45], {
        color: 'var(--bm-chart-gap)',
        width: 1.4,
        dash: '4 4',
      });
      p.dot(est.alpha, 0, { r: 5, fill: 'var(--bm-chart-gap)', label: 'α̂', labelAt: 'top' });
    }

    // 真值 α=2
    p.segment([2, -maxScale() * 0.05], [2, maxScale() * 0.45], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '2 4',
    });
    p.text(2.04, maxScale() * 0.5, 'α = 2', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    // 抽样分布：600 次重复估计的 α̂ 直方图（缩到画布上半部）
    // 抽样分布只跟 seed 与单次样本量有关；缓存起来，拖动时间轴不会每帧重算 600 次
    const effN = Math.min(400, nGamma);
    const cacheKey = `${effN}`;
    if (!gammaHistCache || gammaHistCache.key !== cacheKey) {
      const samples = estimatorSamples(
        REPS,
        131,
        (s) => sampleGamma(s, effN, 2, 3),
        (sx) => gammaMomEstimate(sx).alpha,
      );
      gammaHistCache = { key: cacheKey, hist: histogram(samples, 1.4, 2.7, 22) };
    }
    const hs = gammaHistCache.hist;
    const w = 0.035;
    for (let i = 0; i < hs.counts.length; i += 1) {
      const d = hs.counts[i] / hs.max;
      if (d <= 0) continue;
      p.rect(0.14 + i * w, maxScale() * 0.65, w, d * maxScale() * 0.28, {
        fill: 'var(--bm-chart-fill)',
        rx: 0,
        opacity: 0.6,
      });
    }
    p.text(0.16, maxScale() * 0.96, 'α̂ 的抽样分布（600 次）', {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    readA1?.set(a1.toFixed(3));
    readA2?.set(a2.toFixed(3));
    readAlpha?.set(Number.isFinite(est.alpha) ? est.alpha.toFixed(3) : '—');
    readBeta?.set(Number.isFinite(est.beta) ? est.beta.toFixed(3) : '—');
    sliderN2?.set(nGamma);
  };

  // 切换例子按钮：用 toggle 风格的按钮组（每个例子一个 readout 式按钮）
  const setExample = (e: typeof example): void => {
    example = e;
    drawBasic(lastBasicT);
  };

  return lesson(
    {
      title: '样本矩代总体矩',
      intro: '总体矩里藏着 θ，可我们只有样本 —— 那就把样本矩代进去。',
      seconds: [3.0, 4.4, 3.4],
      captions: [
        '总体矩是参数的函数，比如 $E[X]=\\theta/2$。',
        '令总体矩等于样本矩，就得到一个关于 $\\theta$ 的方程。',
        '反解这个方程得到 $\\hat\\theta$；$n$ 越大，估得越准。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        basicPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.12, 1.12],
          yDomain: [0, 1.2],
        });
        drawBasic(0);
      },
      mountPanel(host) {
        readTruth = readout(host, { label: '真值 θ', value: '—' });
        readEst = readout(host, { label: '矩估计 θ̂', value: '—' });
        readMoment = readout(host, { label: '当前矩方程', value: '—' });

        // 用四个按钮切换例子（button 而非 div，符合无障碍要求）
        const bar = document.createElement('div');
        bar.className = 'kit-legend';
        const labels: Array<[typeof example, string]> = [
          ['normal', '正态 μ'],
          ['uniform', '均匀 θ'],
          ['binomial', '二项 p'],
          ['exponential', '指数 λ'],
        ];
        for (const [key, label] of labels) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kit-toggle';
          b.textContent = label;
          b.setAttribute('aria-pressed', String(key === example));
          b.addEventListener('click', () => {
            setExample(key);
            for (const sibling of bar.querySelectorAll('button')) {
              sibling.setAttribute('aria-pressed', String(sibling === b));
            }
          });
          bar.append(b);
        }
        host.append(bar);

        sliderN = slider(host, {
          label: '样本容量 n',
          min: 5,
          max: 400,
          step: 5,
          value: nBasic,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nBasic = Math.round(value);
            drawBasic(lastBasicT);
          },
        });
        slider(host, {
          label: '换一把样本',
          min: 1,
          max: 30,
          step: 1,
          value: seedBasic,
          format: (v) => `第 ${Math.round(v)} 把`,
          onInput(value) {
            seedBasic = Math.round(value);
            drawBasic(lastBasicT);
          },
        });
        hint(host, '样本矩 $A_k=\\frac1n\\sum X_i^k$ 能算，总体矩 $\\mu_k(\\theta)$ 含参数。');
        card(host, {
          title: '矩估计',
          body: '令 $\\mu_k(\\theta)=A_k$，反解即得 $\\hat\\theta$。',
          formula: '\\mu_k(\\hat\\theta)=A_k=\\frac{1}{n}\\sum_{i=1}^n X_i^k',
        });
      },
      update(t) {
        drawBasic(t);
      },
    },
    {
      title: '两个参数，联立两个矩',
      intro: '一个方程解一个未知数；两个参数，就取一阶和二阶矩联立。',
      seconds: [3.2, 4.6, 3.6],
      captions: [
        '$\\Gamma(\\alpha,\\beta)$ 的一阶矩 $\\alpha\\beta$ 就是样本均值。',
        '二阶矩消掉 $\\beta$，得到只含 $\\alpha$ 的方程，零点即 $\\hat\\alpha$。',
        '$\\hat\\beta=A_1/\\hat\\alpha$；估计量本身也有分布，会抖。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        gammaPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [0, 4],
          yDomain: [0, 5],
        });
        drawGamma(0);
      },
      mountPanel(host) {
        readA1 = readout(host, { label: '样本一阶矩 A₁', value: '—' });
        readA2 = readout(host, { label: '样本二阶矩 A₂', value: '—' });
        readAlpha = readout(host, { label: 'α̂（反解零点）', value: '—' });
        readBeta = readout(host, { label: 'β̂', value: '—' });
        drawGamma(0);
        sliderN2 = slider(host, {
          label: '样本容量 n',
          min: 100,
          max: 4000,
          step: 100,
          value: nGamma,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nGamma = Math.round(value);
            drawGamma(lastGammaT);
          },
        });
        hint(host, '真值 $\\alpha=2,\\beta=3$；$\\alpha$ 的估计无偏，$\\beta=A_1/\\hat\\alpha$ 略偏低。');
        card(host, {
          title: '消元反解',
          formula: '\\hat\\alpha=\\frac{A_1^2}{A_2-A_1^2},\\quad \\hat\\beta=\\frac{A_1}{\\hat\\alpha}',
        });
        legend(host, [
          { color: 'var(--bm-chart-line)', label: '矩方程残差' },
          { color: 'var(--bm-chart-gap)', label: '零点 = α̂' },
          { color: 'var(--bm-chart-fill)', label: 'α̂ 的抽样分布' },
        ]);
      },
      update(t) {
        drawGamma(t);
      },
    },
  );
}

