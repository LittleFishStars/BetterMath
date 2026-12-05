/**
 * 卡方检验与拟合优度
 *
 * 一句话：把「每一类差了多少」折算成同一个尺子上的距离，
 * 加起来就是 $\\chi^2$；它落在 $\\chi^2(k-1-r)$ 分布的哪一位，决定了说不说得了「不均匀」。
 *
 *   节一 逐项贡献：期望柱 vs 观测柱 → 每项 $(O-E)^2/E$ → 汇总成 $\\chi^2$ 与 p 值
 *   节二 偏差扫描：拖一个比例，$\\chi^2$ 按平方长，结论在临界值两侧来回
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, legend, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import {
  DICE_BASE,
  chi2Pdf,
  contribution,
  runFit,
  scaledCategories,
  type Category,
} from './math';

const TIMER = timing([3.8, 4.4, 4.6]);

const BLUE_DEEP = 'var(--bm-chart-line)';
const BLUE_SOFT = 'var(--bm-chart-outline)';

const PLOT_W = 720;
const BAR_H = 230;
const DIST_H = 250;

const CHI_MAX = 26;

export function createViz() {
  /** 柱状图：期望柱与观测柱 */
  const drawBars = (
    plot: Plot,
    categories: readonly Category[],
    showContrib: number,
    drag: number,
  ): void => {
    plot.setDomain([0.4, 6.6], [-1, 36]);
    plot.clear();

    plot.segment([0.4, -0.55], [6.6, -0.55], { color: 'var(--bm-chart-axis)', width: 1.4 });
    for (let i = 0; i < categories.length; i += 1) {
      plot.textAt(plot.sx(i + 0.5), plot.sy(-0.55) + 20, categories[i].label, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }
    plot.textAt(plot.sx(0.6), plot.sy(35.4), '掷骰子的次数', {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    categories.forEach((c, i) => {
      const cx = i + 0.5;
      // 期望柱
      plot.rect(cx - 0.34, 0, 0.3, c.expected, {
        fill: BLUE_SOFT,
        opacity: 0.45,
        rx: 3,
      });
      // 观测柱
      const obs = Math.max(0, c.observed);
      plot.rect(cx + 0.04, 0, 0.3, obs, {
        fill: i === drag ? PALETTE.accent : BLUE_DEEP,
        opacity: i === drag ? 0.9 : 0.72,
        rx: 3,
      });

      // 偏差箭头：从期望柱顶指到观测柱顶
      if (showContrib > 0.01) {
        const top = Math.max(c.expected, obs);
        plot.segment([cx - 0.19, c.expected], [cx + 0.19, obs], {
          color: PALETTE.warm,
          width: 1.8,
          opacity: showContrib,
        });
        const value = contribution(c);
        plot.textAt(plot.sx(cx + 0.19), plot.sy(top) - 10, fmt(value, 2), {
          anchor: 'middle',
          size: 12,
          color: PALETTE.warm,
          weight: 600,
        });
      }
    });

    // 期望值的说明线
    plot.segment([0.4, DICE_BASE[0].expected], [6.6, DICE_BASE[0].expected], {
      color: 'var(--bm-chart-divider)',
      width: 1.2,
      dash: '4 5',
      opacity: 0.9,
    });
    plot.textAt(plot.sx(6.4), plot.sy(DICE_BASE[0].expected) - 8, '期望 20', {
      anchor: 'end',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
  };

  /** 卡方分布：观测值落在哪里 */
  const drawChi = (
    plot: Plot,
    stat: number,
    df: number,
    critical: number,
    reveal: number,
  ): void => {
    const peak = chi2Pdf(Math.max(0.5, df - 2), df);
    const K = 0.86 / Math.max(1e-6, peak);
    plot.setDomain([0, CHI_MAX], [-0.1, 1.06]);
    plot.clear();

    plot.segment([0, 0], [CHI_MAX, 0], { color: 'var(--bm-chart-axis)', width: 1.4 });
    for (let x = 0; x <= CHI_MAX; x += 5) {
      plot.segment([x, -0.02], [x, 0.02], { color: 'var(--bm-chart-tick)', width: 1 });
      plot.textAt(plot.sx(x), plot.sy(0) + 18, String(x), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    const density = (x: number): number => (x <= 0 ? 0 : chi2Pdf(x, df) * K);
    plot.curve(density, { color: BLUE_DEEP, width: 2.4, from: 0, to: CHI_MAX, steps: 260 });

    if (reveal > 0.01) {
      // 右尾 = p 值
      const from = Math.min(CHI_MAX, Math.max(0, stat));
      if (from < CHI_MAX - 0.01) {
        plot.area(density, {
          fill: PALETTE.warmSoft,
          opacity: reveal,
          from,
          to: CHI_MAX,
          baseline: 0,
          steps: 160,
        });
      }
      // 临界值
      plot.segment([critical, 0], [critical, 0.8], {
        color: 'var(--bm-chart-outline)',
        width: 1.5,
        dash: '5 4',
        opacity: reveal,
      });
      plot.textAt(plot.sx(critical), plot.sy(0.8) - 8, `临界 ${fmt(critical, 2)}`, {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      // 观测统计量
      const x = Math.min(CHI_MAX, Math.max(0, stat));
      plot.segment([x, 0], [x, 0.9], { color: PALETTE.warm, width: 2.2, opacity: reveal });
      plot.dot(x, 0, { r: 5, fill: PALETTE.warm, opacity: reveal });
      plot.textAt(plot.sx(x), plot.sy(0.9) - 8, `χ² = ${fmt(stat, 2)}`, {
        anchor: 'middle',
        size: 12,
        color: PALETTE.warm,
        weight: 600,
      });
      plot.textAt(plot.sx((x + CHI_MAX) / 2), plot.sy(0.05), 'p', {
        anchor: 'middle',
        size: 13,
        color: PALETTE.warm,
      });
    }

    plot.textAt(16, 22, `χ²(${df}) 分布`, { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' });
  };

  const mountFigure = (host: HTMLElement): { bars: Plot; dist: Plot } => {
    const box = document.createElement('div');
    box.style.display = 'grid';
    box.style.gap = '4px';
    host.append(box);
    const bars = new Plot(box, { width: PLOT_W, height: BAR_H, padding: [24, 30, 34, 40] });
    const dist = new Plot(box, { width: PLOT_W, height: DIST_H, padding: [26, 34, 34, 42] });
    return { bars, dist };
  };

  // ── 节一：逐项贡献 ─────────────────────────────────────
  let figA: { bars: Plot; dist: Plot } | null = null;
  let lastA = 0;
  let alphaA = 0.05;
  let readA: ReturnType<typeof readout> | null = null;
  let readP: ReturnType<typeof readout> | null = null;
  let readVerdict: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    lastA = t;
    if (!figA) return;
    const { index, local } = phaseOf(t, TIMER.ends);
    const categories = DICE_BASE;
    const fit = runFit(categories, 0, alphaA);

    const showContrib = index === 0 ? 0 : index === 1 ? smoothstep(0.08, 0.5, local) : 1;
    const reveal = index >= 2 ? smoothstep(0.05, 0.45, local) : 0;

    drawBars(figA.bars, categories, showContrib, -1);
    drawChi(figA.dist, fit.stat, fit.df, fit.critical, reveal);

    readA?.set(`χ² = ${fmt(fit.stat, 2)}｜df = ${fit.df}（k−1−r = 6−1−0）`);
    readP?.set(`p = ${fit.p.toFixed(4)}`);
    readVerdict?.set(
      fit.stat > fit.critical
        ? `χ² > ${fmt(fit.critical, 2)}：拒绝「均匀」`
        : `χ² ≤ ${fmt(fit.critical, 2)}：不拒绝「均匀」`,
    );
  };

  // ── 节二：偏差扫描 ─────────────────────────────────────
  let figB: { bars: Plot; dist: Plot } | null = null;
  let scaleB = 1;
  let alphaB = 0.05;
  let rB = 0;
  let readB: ReturnType<typeof readout> | null = null;
  let readPB: ReturnType<typeof readout> | null = null;
  let readVB: ReturnType<typeof readout> | null = null;

  const redrawB = (): void => {
    if (!figB) return;
    const categories = scaledCategories(DICE_BASE, scaleB);
    const fit = runFit(categories, rB, alphaB);
    drawBars(figB.bars, categories, 1, -1);
    drawChi(figB.dist, fit.stat, fit.df, fit.critical, 1);
    readB?.set(`χ² = ${fmt(fit.stat, 2)}｜df = ${fit.df}`);
    readPB?.set(`p = ${fit.p.toFixed(4)}`);
    readVB?.set(
      fit.stat > fit.critical
        ? `χ² > ${fmt(fit.critical, 2)}：拒绝「均匀」`
        : `χ² ≤ ${fmt(fit.critical, 2)}：不拒绝「均匀」`,
    );
  };

  return lesson(
    {
      title: '从每一类的偏差到 χ²',
      intro: '掷了 120 次骰子。各面出现次数和「各 20 次」差多少？',
      seconds: [3.8, 4.4, 4.6],
      captions: [
        '期望每面 20 次；实际有面多、有面少 —— 但「多多少」要换个统一的尺子。',
        '每一类折算成 $(O-E)^2/E$：偏差越远，贡献越大。',
        '把六项加起来就是 $\\chi^2$；它与 $\\chi^2(5)$ 的尾部概率就是 p 值。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        figA = mountFigure(host);
        drawA(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '显著性水平 α',
          min: 0.01,
          max: 0.2,
          step: 0.01,
          value: alphaA,
          format: (v) => v.toFixed(2),
          onInput(value) {
            alphaA = value;
            drawA(lastA);
          },
        });
        readA = readout(host, { label: '统计量与自由度' });
        readP = readout(host, { label: 'p 值' });
        readVerdict = readout(host, { label: '结论' });
        legend(host, [
          { color: PALETTE.accent, label: '观测频数' },
          { color: PALETTE.accentSoft, label: '期望频数' },
          { color: PALETTE.warm, label: '偏差与 p 值' },
        ]);
        hint(host, '自由度 $k-1-r$：$k$ 个类别减掉「总数固定」的一条约束，再减去先用样本估出来的 $r$ 个参数。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '偏差放大一点会怎样',
      intro: '拖动比例，把六个面从「完全均匀」推向「实测」：$\\chi^2$ 按平方长，结论在临界值两侧翻转。',
      captions: ['偏差放大 $s$ 倍，$\\chi^2$ 就放大 $s^2$ 倍 —— 平方正是卡方的来历。'],
      columns: 1,
      mountFigure(host) {
        figB = mountFigure(host);
        redrawB();
      },
      mountPanel(host) {
        slider(host, {
          label: '偏差比例 s',
          min: 0,
          max: 1.6,
          step: 0.01,
          value: scaleB,
          format: (v) => v.toFixed(2),
          onInput(value) {
            scaleB = value;
            redrawB();
          },
        });
        slider(host, {
          label: '用样本估出的参数个数 r',
          min: 0,
          max: 3,
          step: 1,
          value: rB,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            rB = Math.round(value);
            redrawB();
          },
        });
        readB = readout(host, { label: '统计量与自由度' });
        readPB = readout(host, { label: 'p 值' });
        readVB = readout(host, { label: '结论' });
        hint(host, '$r$ 越大自由度越小、分布越窄、临界值越小 —— 用样本估了参数，就得付这份代价。');
      },
      update() {
        /* 无时间轴：交互时自己重绘 */
      },
    },
  );
}
