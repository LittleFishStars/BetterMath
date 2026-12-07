/**
 * 区间估计与置信区间 —— 枢轴量法
 *
 * 一句话：先找一个「分布与 μ 无关」的量 $T=(\\bar x-\\mu)/(s/\\sqrt n)$，
 * 让 $T$ 落在中间 $1-\\alpha$ 的概率的约束，反解出来就是区间。
 *
 *   节一 枢轴量：样本 → 标准化 → 切两尾 → 反解回 x 轴
 *   节二 置信水平到底在说什么：重复抽样 100 次，看有几条盖住 μ
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, legend, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import {
  coverageExperiment,
  coverageRate,
  meanInterval,
  sampleNormal,
  sampleSd,
  tCrit,
  tPdf,
  type CoverRow,
} from './math';

const TIMER_A = timing([3.6, 4.6, 4.4]);

const MU = 10;
const SIGMA = 1.5;

const BLUE_DEEP = 'var(--bm-chart-line)';

/** t 密度画在数轴上方：基线 y = 0.05，峰高上限 0.45 */
const T_BASE = 0.05;
const T_TOP = 0.5;
/** x 轴（原始单位）画在 y = −0.42 */
const AXIS_Y = -0.42;

const X_MIN = 5;
const X_MAX = 15;

export function createViz() {
  // ── 节一：枢轴量 ────────────────────────────────────────
  let plotA: Plot | null = null;
  let lastA = 0;
  let nA = 10;
  let alphaA = 0.05;
  let readXbar: ReturnType<typeof readout> | null = null;
  let readT: ReturnType<typeof readout> | null = null;
  let readCi: ReturnType<typeof readout> | null = null;
  let readHalf: ReturnType<typeof readout> | null = null;

  const sampleOf = (n: number): number[] => sampleNormal(n, MU, SIGMA, 9001);

  const statsOf = (n: number): { xbar: number; s: number; se: number } => {
    const values = sampleOf(n);
    const xbar = values.reduce((sum, v) => sum + v, 0) / n;
    const s = sampleSd(values);
    return { xbar, s, se: s / Math.sqrt(n) };
  };

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const { xbar, s, se } = statsOf(nA);
    const df = nA - 1;
    const crit = tCrit(alphaA, df);
    const interval = meanInterval(xbar, s, nA, alphaA);

    plot.setDomain([X_MIN, X_MAX], [AXIS_Y - 0.06, T_TOP]);
    plot.clear();

    // 数轴（原始单位）
    plot.segment([X_MIN, AXIS_Y], [X_MAX, AXIS_Y], { color: 'var(--bm-chart-axis)', width: 1.6 });
    for (let x = X_MIN; x <= X_MAX; x += 1) {
      plot.segment([x, AXIS_Y - 0.012], [x, AXIS_Y + 0.012], {
        color: 'var(--bm-chart-tick)',
        width: 1,
      });
      plot.textAt(plot.sx(x), plot.sy(AXIS_Y) + 18, String(x), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // μ 的真值：图形里用虚线标出，读者不知道，但页面上要看得见「谁盖住了它」
    plot.segment([MU, AXIS_Y - 0.02], [MU, T_TOP], {
      color: 'var(--bm-chart-divider)',
      width: 1.4,
      dash: '4 5',
    });
    plot.textAt(plot.sx(MU), plot.sy(T_TOP) - 6, '真值 μ', {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // 第一幕：样本点摊在数轴上
    const dotsFade = index === 0 ? smoothstep(0.02, 0.4, local) : 1;
    sampleOf(nA).forEach((x, i) => {
      const y = AXIS_Y + 0.03 + 0.035 * ((i * 7) % 5);
      plot.dot(x, y, { r: 2.4, fill: 'var(--bm-chart-dot)', opacity: 0.5 * dotsFade });
    });

    // x̄ 与它到 μ 的那一段
    plot.dot(xbar, AXIS_Y, { r: 4.6, fill: BLUE_DEEP });
    plot.textAt(plot.sx(xbar), plot.sy(AXIS_Y) + 36, `x̄ = ${fmt(xbar, 2)}`, {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-default)',
    });

    // 第二幕：t 密度（横坐标 t 映射到 x = x̄ + t·se）
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0.05, 0.45, local) : 1;
      const toX = (tv: number): number => xbar + tv * se;
      const density = (x: number): number => T_BASE + tPdf((x - xbar) / se, df) * 0.5;

      // 两尾：t 的临界值以外
      plot.area(density, {
        fill: PALETTE.warmSoft,
        opacity: 0.9 * fade,
        from: toX(-5),
        to: toX(-crit),
        baseline: T_BASE,
        steps: 120,
      });
      plot.area(density, {
        fill: PALETTE.warmSoft,
        opacity: 0.9 * fade,
        from: toX(crit),
        to: toX(5),
        baseline: T_BASE,
        steps: 120,
      });
      plot.area(density, {
        fill: 'var(--bm-chart-area)',
        opacity: 0.7 * fade,
        from: toX(-crit),
        to: toX(crit),
        baseline: T_BASE,
        steps: 160,
      });
      plot.curve(density, { color: BLUE_DEEP, width: 2.4, opacity: fade, from: X_MIN, to: X_MAX });

      // 临界值的竖线
      for (const tv of [-crit, crit]) {
        plot.segment([toX(tv), T_BASE], [toX(tv), T_BASE + 0.02], {
          color: PALETTE.warm,
          width: 1.6,
          opacity: fade,
        });
        plot.textAt(plot.sx(toX(tv)), plot.sy(T_BASE) - 10, `±${fmt(tv, 2)}`, {
          anchor: 'middle',
          size: 11,
          color: PALETTE.warm,
        });
      }
      plot.textAt(plot.sx(toX(0)), plot.sy(T_BASE + 0.44), `T ~ t(${df})`, {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });

      // 第三幕：临界值「落」到 x 轴，围出区间
      if (index >= 2) {
        const ciFade = smoothstep(0.08, 0.5, local);
        const bandY = AXIS_Y + 0.09;
        plot.segment([interval.low, bandY], [interval.high, bandY], {
          color: BLUE_DEEP,
          width: 7,
          opacity: 0.28 * ciFade,
        });
        plot.segment([interval.low, bandY], [interval.high, bandY], {
          color: BLUE_DEEP,
          width: 2.2,
          opacity: ciFade,
        });
        for (const edge of [interval.low, interval.high]) {
          plot.segment([edge, bandY - 0.03], [edge, bandY + 0.03], {
            color: BLUE_DEEP,
            width: 2,
            opacity: ciFade,
          });
          // 从 t 的临界线垂直投下来，说明端点的来历
          plot.segment([edge, T_BASE], [edge, bandY], {
            color: PALETTE.warm,
            width: 1.1,
            dash: '3 4',
            opacity: 0.75 * ciFade,
          });
        }
        plot.textAt(
          plot.sx((interval.low + interval.high) / 2),
          plot.sy(bandY) - 12,
          `[${fmt(interval.low, 2)}, ${fmt(interval.high, 2)}]`,
          { anchor: 'middle', size: 12, color: 'var(--bm-fg-default)' },
        );
      }
    }

    readXbar?.set(`x̄ ${fmt(xbar, 2)}｜s ${fmt(s, 2)}｜s/√n ${fmt(se, 2)}`);
    const tObs = (xbar - MU) / se;
    readT?.set(`T = (x̄−μ)/(s/√n) = ${fmt(tObs, 2)}｜临界 ±${fmt(crit, 3)}`);
    readCi?.set(`[${fmt(interval.low, 2)}, ${fmt(interval.high, 2)}]`);
    readHalf?.set(`${fmt(interval.half, 3)}（t 分位 × s/√n）`);
  };

  // ── 节二：覆盖实验（无时间轴） ─────────────────────────
  let plotB: Plot | null = null;
  let alphaB = 0.05;
  let nB = 10;
  let rowsB: CoverRow[] = [];
  let readCover: ReturnType<typeof readout> | null = null;
  let readExpect: ReturnType<typeof readout> | null = null;

  const ROUNDS = 100;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    rowsB = coverageExperiment(ROUNDS, nB, alphaB, MU, SIGMA, 5150);
    const rate = coverageRate(rowsB);
    const misses = rowsB.filter((row) => !row.covered).length;

    plot.setDomain([X_MIN + 0.5, X_MAX - 0.5], [-1, ROUNDS + 2]);
    plot.clear();
    plot.axes({ grid: false, arrows: false, labels: false });

    // μ 的竖线
    plot.segment([MU, -1], [MU, ROUNDS + 2], {
      color: 'var(--bm-chart-divider)',
      width: 1.6,
      dash: '4 5',
    });
    plot.textAt(plot.sx(MU), 18, 'μ = 10', { anchor: 'middle', size: 11, color: 'var(--bm-fg-muted)' });

    rowsB.forEach((row, i) => {
      const y = i + 0.6;
      const color = row.covered ? BLUE_DEEP : PALETTE.warm;
      plot.segment([row.low, y], [row.high, y], {
        color,
        width: 1.8,
        opacity: row.covered ? 0.55 : 0.95,
      });
      plot.dot(row.center, y, { r: 1.7, fill: color, opacity: row.covered ? 0.8 : 1 });
    });

    // x 轴刻度
    for (let x = X_MIN + 1; x <= X_MAX - 1; x += 1) {
      plot.textAt(plot.sx(x), plot.sy(-1) + 16, String(x), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    readCover?.set(`${rowsB.length - misses} / ${rowsB.length} = ${(rate * 100).toFixed(0)}%`);
    readExpect?.set(`${((1 - alphaB) * 100).toFixed(0)}%`);
  };

  return lesson(
    {
      title: '枢轴量：从「差多少」到「在哪一段」',
      intro: '样本只给了一个点估计 $\\bar x$。它离真值差多少？不知道 —— 但差多少这件事的分布，我们知道。',
      seconds: [3.6, 4.6, 4.4],
      captions: [
        '样本摊开了，$\\bar x$ 也有了；可 μ 在哪，还是不知道。',
        '把 $\\bar x$ 标准化：$T=(\\bar x-\\mu)/(s/\\sqrt n)$ 服从 $t(n-1)$，与 μ 无关。',
        '让 $T$ 落在中间的 $1-\\alpha$，反解回 x 轴 —— 这就是置信区间。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 440,
          padding: [28, 34, 40, 40],
        });
        drawA(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '样本量 n',
          min: 4,
          max: 30,
          step: 1,
          value: nA,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nA = Math.round(value);
            drawA(lastA);
          },
        });
        slider(host, {
          label: '置信水平 1−α',
          min: 0.8,
          max: 0.99,
          step: 0.01,
          value: 1 - alphaA,
          format: (v) => `${(v * 100).toFixed(0)}%`,
          onInput(value) {
            alphaA = 1 - value;
            drawA(lastA);
          },
        });
        readXbar = readout(host, { label: '样本' });
        readT = readout(host, { label: '枢轴量' });
        readCi = readout(host, { label: '置信区间' });
        readHalf = readout(host, { label: '半宽' });
        legend(host, [
          { color: PALETTE.accent, label: '中间 1−α 的概率' },
          { color: PALETTE.warm, label: '两尾 α/2（会漏掉 μ）' },
        ]);
        hint(host, '拖 $1-\\alpha$ 与 $n$，看中间概率区与置信区间同步变宽或变窄。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '「95% 置信」到底在说什么',
      intro: '一条区间盖不盖住 μ，是随机的；把这件事重复一百次，95% 才显形。',
      captions: ['每次抽样都给一条区间，长期看约 $1-\\alpha$ 的区间盖住真值 μ。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 460,
          padding: [22, 34, 40, 40],
        });
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: '置信水平 1−α',
          min: 0.5,
          max: 0.99,
          step: 0.01,
          value: 1 - alphaB,
          format: (v) => `${(v * 100).toFixed(0)}%`,
          onInput(value) {
            alphaB = 1 - value;
            drawB();
          },
        });
        slider(host, {
          label: '每次的样本量 n',
          min: 4,
          max: 40,
          step: 1,
          value: nB,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nB = Math.round(value);
            drawB();
          },
        });
        readCover = readout(host, { label: '这 100 条里盖住的' });
        readExpect = readout(host, { label: '名义置信水平' });
        hint(host, '拖 $1-\\alpha$，看暖色条数约占 $\\alpha$、蓝条盖住 $\\mu$。');
      },
      update() {
        /* 无时间轴：交互时自己重绘 */
      },
    },
  );
}
