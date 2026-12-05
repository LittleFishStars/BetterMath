/**
 * 无偏性、有效性、一致性 —— 估计量的三把尺子
 *
 * 一句话：好估计量的分布要「居中」（无偏）、「够窄」（有效）、
 * 并且随 $n$ 增大「挤到一点」（一致）。
 *
 *   节一 三把尺子：样本散点 → 三个估计量的采样分布 → 方差比较
 *   节二 MSE：$\\mathrm{MSE}=\\text{偏差}^2+\\text{方差}$，偏差比方差更要命
 *   节三 一致性：$P(|\\hat\\theta-\\theta|>\\varepsilon)\\to 0$，$x_1$ 永远不收敛
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, legend, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import {
  MU,
  SIGMA,
  estimateOf,
  fixedSample,
  mseOf,
  pdf,
  seOf,
  tailProb,
  type EstimatorId,
} from './math';

const TIMER_A = timing([3.4, 4.4, 4.2]);
const TIMER_B = timing([4.2, 4.6]);
const TIMER_C = timing([3.8, 4.4]);

/** 散点的纵向抖动用固定种子，拖动进度条时不会乱跳 */
const SAMPLE_FOR_DOTS = (() => {
  const rand = (() => {
    let state = 7331;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  })();
  return Array.from({ length: 64 }, () => rand());
})();

const BLUE_DEEP = 'var(--bm-chart-line)';
const BLUE_MID = 'var(--bm-chart-outline)';
const BLUE_FAINT = 'var(--bm-fg-a55)';

/** 数轴上方一条散点带、再往上堆密度曲线；估计量标记挂在数轴下方 */
const BAND_LOW = 0.04;
const BAND_HIGH = 0.3;
const DENSITY_BASE = 0.42;

const DOTS_N_MAX = 40;

export function createViz() {
  // ── 节一：三把尺子 ──────────────────────────────────────
  let plotA: Plot | null = null;
  let lastA = 0;
  let nA = 8;
  let readBias: ReturnType<typeof readout> | null = null;
  let readVar: ReturnType<typeof readout> | null = null;
  let readEst: ReturnType<typeof readout> | null = null;

  const peakOfA = (n: number): number => Math.max(
    1 / (seOf('mean', n) * Math.sqrt(2 * Math.PI)),
    1 / (seOf('median', n) * Math.sqrt(2 * Math.PI)),
  );

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const n = nA;
    const values = fixedSample(n).slice(0, Math.min(n, DOTS_N_MAX));

    const yMax = Math.max(peakOfA(n) * 1.18, 0.55);
    plot.setDomain([6.4, 13.6], [-0.46, yMax]);
    plot.clear();
    plot.axes({ grid: false, arrows: false, labels: false });

    // 数轴 + μ 的参考线
    plot.segment([6.4, 0], [13.6, 0], { color: 'var(--bm-chart-axis)', width: 1.6 });
    plot.segment([MU, 0], [MU, yMax], {
      color: 'var(--bm-chart-divider)',
      width: 1.4,
      dash: '4 5',
      opacity: 0.9,
    });
    plot.textAt(plot.sx(MU), plot.sy(0) + 16, 'μ = 10', {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    // 散点：样本落在数轴上方的带里
    const dotsAlpha = index === 0 ? smoothstep(0.02, 0.35, local) : 1;
    values.forEach((x, i) => {
      const y = BAND_LOW + (BAND_HIGH - BAND_LOW) * SAMPLE_FOR_DOTS[i % SAMPLE_FOR_DOTS.length];
      plot.dot(x, y, { r: 2.6, fill: 'var(--bm-chart-dot)', opacity: 0.55 * dotsAlpha });
    });

    // 样本均值的高亮位置（节一的第一个读数来源）
    const mean = estimateOf('mean', values);

    // 第二幕起：三个估计量的采样分布
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0.05, 0.45, local) : 1;
      const density = (id: EstimatorId) => (x: number) => DENSITY_BASE + pdf(x, MU, seOf(id, n));
      plot.area(density('first'), {
        fill: 'var(--bm-chart-area)',
        opacity: 0.55 * fade,
        from: 6.4,
        to: 13.6,
        baseline: DENSITY_BASE,
      });
      plot.curve(density('first'), { color: BLUE_FAINT, width: 1.6, opacity: fade });
      plot.curve(density('median'), { color: BLUE_MID, width: 2, dash: '6 4', opacity: fade });
      plot.curve(density('mean'), { color: BLUE_DEEP, width: 2.6, opacity: fade });

      // 第三幕：从中线量出标准差，直观比较「窄」
      if (index >= 2) {
        const seFade = smoothstep(0.1, 0.5, local);
        const ids: EstimatorId[] = ['mean', 'median', 'first'];
        ids.forEach((id) => {
          const sd = seOf(id, n);
          const base = DENSITY_BASE + 0.02;
          plot.segment([MU - sd, base], [MU + sd, base], {
            color: id === 'mean' ? BLUE_DEEP : id === 'median' ? BLUE_MID : BLUE_FAINT,
            width: 3,
            opacity: 0.55 * seFade,
          });
        });
        plot.textAt(plot.sx(MU), plot.sy(yMax) + 22, '横杠 = 各自的标准差 ±σ', {
          anchor: 'middle',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    // 估计量在数轴下方的三个标记
    const ids: EstimatorId[] = ['mean', 'median', 'first'];
    const rowY: Record<EstimatorId, number> = { mean: -0.12, median: -0.24, first: -0.36 };
    ids.forEach((id) => {
      const value = estimateOf(id, values);
      const color = id === 'mean' ? BLUE_DEEP : id === 'median' ? BLUE_MID : BLUE_FAINT;
      const mark = { color, width: id === 'mean' ? 2.4 : 1.8, opacity: 0.5 };
      plot.segment([MU, rowY[id]], [value, rowY[id]], id === 'mean' ? mark : { ...mark, dash: '3 4' });
      plot.dot(value, rowY[id], { r: 4, fill: color });
    });

    readEst?.set(
      `x̄ ${fmt(mean, 2)} · M ${fmt(estimateOf('median', values), 2)} · x₁ ${fmt(values[0] ?? MU, 2)}`,
    );
    readBias?.set(`${fmt(mean - MU, 2)}（应接近 0）`);
    readVar?.set(`x̄ ${fmt(seOf('mean', n), 2)} / M ${fmt(seOf('median', n), 2)} / x₁ ${fmt(seOf('first', n), 2)}`);
  };

  // ── 节二：MSE = 偏差² + 方差 ────────────────────────────
  let plotB: Plot | null = null;
  let lastB = 0;
  let nB = 8;
  let cB = 1;
  let readMse: ReturnType<typeof readout> | null = null;
  let readSplit: ReturnType<typeof readout> | null = null;

  const logN = (n: number): number => Math.log10(n);
  const nFromLog = (x: number): number => 10 ** x;
  const N_MIN = 1;
  const N_MAX = 100;

  const mseB = (id: EstimatorId, n: number): number => mseOf(id, n);
  const biasedMse = (n: number): number => ((cB - 1) * MU) ** 2 + (cB ** 2 * SIGMA ** 2) / n;
  const biasedBias = (): number => (cB - 1) * MU;
  const biasedVar = (n: number): number => (cB ** 2 * SIGMA ** 2) / n;

  const drawB = (t: number): void => {
    lastB = t;
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);

    plot.setDomain([logN(N_MIN), logN(N_MAX)], [0, 2.6]);
    plot.clear();
    plot.axes({ grid: true, arrows: false, labels: false });
    plot.textAt(plot.width - 36, plot.sy(0) + 18, 'n（对数轴）', {
      anchor: 'end',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    plot.textAt(26, 26, 'MSE', { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' });
    for (const n of [1, 10, 100]) {
      plot.textAt(plot.sx(logN(n)), plot.sy(0) + 18, String(n), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 三条标准曲线
    plot.curve((x) => mseB('first', nFromLog(x)), { color: BLUE_FAINT, width: 1.8, dash: '5 5' });
    plot.curve((x) => mseB('median', nFromLog(x)), { color: BLUE_MID, width: 1.8, dash: '3 0' });
    plot.curve((x) => mseB('mean', nFromLog(x)), { color: BLUE_DEEP, width: 2.8 });

    // 第二幕：偏差项与方差项分开画（有偏估计量 c·x̄）
    if (index >= 1) {
      const fade = smoothstep(0.08, 0.45, local);
      plot.curve((x) => biasedMse(nFromLog(x)), {
        color: PALETTE.warm,
        width: 2.2,
        opacity: fade,
      });
      plot.curve(() => biasedBias() ** 2, {
        color: PALETTE.warm,
        width: 1.4,
        dash: '4 4',
        opacity: 0.7 * fade,
      });
      plot.curve((x) => biasedVar(nFromLog(x)), {
        color: PALETTE.warm,
        width: 1.4,
        dash: '1 4',
        opacity: 0.7 * fade,
      });
    }

    // 当前 n 的位置：三个读数的共同来源
    const xNow = logN(nB);
    plot.segment([xNow, 0], [xNow, 2.6], {
      color: 'var(--bm-chart-divider)',
      width: 1.2,
      dash: '3 5',
      opacity: 0.8,
    });
    for (const id of ['mean', 'median', 'first'] as EstimatorId[]) {
      const y = Math.min(2.6, mseB(id, nB));
      plot.dot(nFromLog(xNow), y, {
        r: id === 'mean' ? 4.6 : 3.6,
        fill: id === 'mean' ? BLUE_DEEP : id === 'median' ? BLUE_MID : BLUE_FAINT,
      });
    }
    if (index >= 1) {
      plot.dot(nFromLog(xNow), Math.min(2.6, biasedMse(nB)), { r: 4.2, fill: PALETTE.warm });
    }

    readMse?.set(
      `x̄ ${fmt(mseB('mean', nB), 3)} · M ${fmt(mseB('median', nB), 3)} · x₁ ${fmt(mseB('first', nB), 3)}`,
    );
    readSplit?.set(
      `偏差 ${biasedBias().toFixed(2)}｜方差 ${fmt(biasedVar(nB), 3)}｜MSE ${fmt(biasedMse(nB), 3)}`,
    );
  };

  // ── 节三：一致性 ────────────────────────────────────────
  let plotC: Plot | null = null;
  let lastC = 0;
  let eps = 0.5;
  let readTail: ReturnType<typeof readout> | null = null;

  const drawC = (t: number): void => {
    lastC = t;
    const plot = plotC;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_C.ends);

    plot.setDomain([0, logN(400)], [0, 1]);
    plot.clear();
    plot.axes({ grid: true, arrows: false, labels: false });
    for (const n of [1, 10, 100, 400]) {
      plot.textAt(plot.sx(logN(n)), plot.sy(0) + 18, String(n), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
    plot.textAt(plot.width - 40, plot.sy(0) + 18, 'n', {
      anchor: 'end',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    plot.textAt(26, 26, 'P(|θ̂−θ| > ε)', { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' });

    // ε 的收窄：第二幕把容差从 0.8 收到 0.3，x₁ 的曲线抬起来、x̄ 的仍贴着 0
    const epsNow = index === 0 ? eps : lerp(eps, 0.3, smoothstep(0, 1, local));

    plot.curve((x) => tailProb('first', nFromLog(x), epsNow), {
      color: BLUE_FAINT,
      width: 2,
      dash: '6 4',
    });
    plot.curve((x) => tailProb('median', nFromLog(x), epsNow), {
      color: BLUE_MID,
      width: 1.8,
    });
    plot.curve((x) => tailProb('mean', nFromLog(x), epsNow), {
      color: BLUE_DEEP,
      width: 2.8,
    });

    plot.textAt(plot.sx(logN(300)), plot.sy(tailProb('first', 300, epsNow)) - 10, '永远不降', {
      anchor: 'end',
      size: 11,
      color: BLUE_FAINT,
    });
    plot.textAt(plot.sx(logN(300)), plot.sy(tailProb('mean', 300, epsNow)) + 22, '趋于 0', {
      anchor: 'end',
      size: 11,
      color: BLUE_DEEP,
    });

    readTail?.set(
      `x̄ ${(tailProb('mean', 100, epsNow) * 100).toFixed(1)}%｜M ${(tailProb('median', 100, epsNow) * 100).toFixed(1)}%｜x₁ ${(tailProb('first', 100, epsNow) * 100).toFixed(1)}%`,
    );
  };

  return lesson(
    {
      title: '三把尺子：无偏、有效、一致',
      intro: '把样本摊在数轴上，三个候选估计量各给出一个数 —— 谁更接近真值 μ？',
      seconds: [3.4, 4.4, 4.2],
      captions: [
        '一次抽样只给一个数：三个估计量离 $\\mu$ 都有偏差，看不出谁好。',
        '重复抽样，把每次的估计值堆起来 —— 这就是估计量的采样分布。',
        '三条分布都以 $\\mu$ 为中心（无偏），但 $x_1$ 最胖、$\\bar x$ 最窄（有效）。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 700,
          height: 430,
          padding: [26, 30, 42, 34],
        });
        drawA(0);
      },
      mountPanel(host) {
        const handle = slider(host, {
          label: '样本量 n',
          min: 2,
          max: 40,
          step: 1,
          value: nA,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nA = Math.round(value);
            drawA(lastA);
          },
        });
        handle.input.setAttribute('aria-live', 'off');
        readEst = readout(host, { label: '这一次的估计值' });
        readBias = readout(host, { label: 'x̄ − μ' });
        readVar = readout(host, { label: '标准差 σ̂（依 n 变）' });
        legend(host, [
          { color: PALETTE.accent, label: 'x̄ 样本均值' },
          { color: PALETTE.accentSoft, label: 'M 样本中位数' },
          { color: PALETTE.muted, label: 'x₁ 首个样本' },
        ]);
        hint(host, '三种分布的左右位置一样（无偏），差别只在胖瘦；$x_1$ 的胖瘦与 $n$ 无关。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: 'MSE：偏差与方差谁更贵',
      intro: '方差随 $n$ 降，偏差不随 $n$ 降 —— 所以偏差是更要命的毛病。',
      seconds: [4.2, 4.6],
      captions: [
        'MSE $=$ 偏差$^2+$方差。三条曲线里只有 $x_1$ 压在 $\\sigma^2$ 上不动。',
        '若估计量被写成 $c\\bar x$，偏差 $(c-1)\\mu$ 是一个不为零的常数项：$n$ 再大也抹不掉。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 700,
          height: 430,
          padding: [30, 40, 44, 56],
        });
        drawB(0);
      },
      mountPanel(host) {
        slider(host, {
          label: 'n（对数轴上的位置）',
          min: 1,
          max: 100,
          step: 1,
          value: nB,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nB = Math.round(value);
            drawB(lastB);
          },
        });
        slider(host, {
          label: '收缩系数 c（θ̂ = c·x̄）',
          min: 0.85,
          max: 1.12,
          step: 0.005,
          value: cB,
          format: (v) => v.toFixed(3),
          onInput(value) {
            cB = value;
            drawB(lastB);
          },
        });
        readMse = readout(host, { label: 'MSE @ n' });
        readSplit = readout(host, { label: '有偏估计的分解' });
        hint(host, '把 $c$ 拖离 1：曲线整体抬起、且不再趋于 0 —— 这就是「有偏」的代价。');
      },
      update(t) {
        drawB(t);
      },
    },
    {
      title: '一致性：依概率收敛',
      intro: '把容差 $\\varepsilon$ 收紧，问：估计值跑出容差的概率还有多少？',
      seconds: [3.8, 4.4],
      captions: [
        '$P(|\\hat\\theta-\\theta|>\\varepsilon)$ 随 $n$ 增大而趋于 0 的，才叫一致。',
        '容差越紧，能合格的只有 $\\bar x$ 这类随 $n$ 变准的估计量；$x_1$ 永远不降。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotC = new Plot(host, {
          width: 700,
          height: 430,
          padding: [30, 40, 44, 56],
        });
        drawC(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '容差 ε',
          min: 0.2,
          max: 0.9,
          step: 0.01,
          value: eps,
          format: (v) => v.toFixed(2),
          onInput(value) {
            eps = value;
            drawC(lastC);
          },
        });
        readTail = readout(host, { label: 'n = 100 时跑出容差的概率' });
        hint(host, '对 $x_1$：$P=2(1-\\Phi(\\varepsilon/\\sigma))$，与 $n$ 无关；对 $\\bar x$：$\\varepsilon\\sqrt n/\\sigma$ 增大，概率被压向 0。');
      },
      update(t) {
        drawC(t);
      },
    },
  );
}
