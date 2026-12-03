/**
 * 无穷限反常积分
 *
 * 一句话：把上限推到无穷，面积不一定跟着长 —— 长不长，取决于被积函数掉得够不够快。
 *
 * 第一节（3 幕）：$1/x$ 的面积是 $\ln R$，一直涨；把指数提到 2，面积立刻停住；
 *                再把上限退回来，看「剩下那一截」其实只有 $1/R$。
 * 第二节（2 幕）：$p$ 决定生死 —— 同一族曲线里，$p>1$ 的趋向水平线，$p\le1$ 的一直爬；
 *                分界就落在 $p=1$，收敛值 $1/(p-1)$ 在那里炸开。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  FAMILY,
  R_MAX,
  limitValue,
  partialIntegral,
  power,
  tailIntegral,
} from './math';

const SECONDS_1 = [3.4, 3.6, 3.4];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const SECONDS_2 = [3.6, 3.2];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

export function createViz() {
  // ── 一、上限推到无穷 ───────────────────────────────────
  let plotA: Plot | null = null;
  let readRA: ReturnType<typeof readout> | null = null;
  let readAreaA: ReturnType<typeof readout> | null = null;
  let readLimA: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_1);

    // 三幕连成一条线：R 涨到 16 → 停在 16 把指数提到 2 → 把 R 退回来
    const R =
      index === 0
        ? lerp(1.02, R_MAX, smoothstep(0.05, 0.92, local))
        : index === 1
          ? R_MAX
          : lerp(R_MAX, 2.5, smoothstep(0.05, 0.9, local));
    const p = index === 0 ? 1 : index === 1 ? lerp(1, 2, smoothstep(0.1, 0.62, local)) : 2;

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 已经积出来的面积
    plot.area((x) => power(p, x), {
      from: 1,
      to: R,
      baseline: 0,
      fill: 'var(--bm-chart-fill)',
      opacity: 0.26,
    });
    // 第三幕：R 右边那一截 —— 它就是尾巴 ∫_R^∞
    if (index === 2) {
      plot.area((x) => power(p, x), {
        from: R,
        to: R_MAX,
        baseline: 0,
        fill: 'var(--bm-chart-gap)',
        opacity: 0.5,
      });
    }

    plot.curve((x) => power(p, x), { from: 1, to: R_MAX, color: 'var(--bm-chart-line)', width: 3 });
    plot.segment([R, 0], [R, power(p, R)], {
      color: 'var(--bm-chart-divider)',
      width: 1.6,
      dash: '5 4',
    });

    const area = partialIntegral(p, R);
    plot.textAt(plot.width - 34, 30, `∫₁^R x^{-p} dx = ${fmt(area, 3)}`, {
      anchor: 'end',
      size: 15,
      color: 'var(--bm-accent)',
    });
    if (index === 2) {
      const tail = tailIntegral(p, R);
      plot.text(
        R + (R_MAX - R) / 2,
        Math.max(power(p, R) * 0.5, 0.12),
        `尾巴 = 1/R = ${fmt(tail, 3)}`,
        { size: 13, color: 'var(--bm-status-warning)' },
      );
    }

    readRA?.set(fmt(R, 2));
    readAreaA?.set(fmt(area, 3));
    readLimA?.set(p > 1.0001 ? fmt(limitValue(p), 3) : '发散');
  };

  // ── 二、p 决定生死 ─────────────────────────────────────
  let plotB: Plot | null = null;
  let lastTB = 0;
  let pSel = 2;
  let readPB: ReturnType<typeof readout> | null = null;
  let readLB: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    lastTB = t;
    const plot = plotB;
    if (!plot) return;
    const { index } = phaseOf(t, ENDS_2);

    if (index === 0) {
      plot.setDomain([0, 12.6], [0, 6.2]);
      plot.clear();
      plot.axes({ grid: false, xLabel: 'R', yLabel: '∫₁^R' });

      for (const q of FAMILY) {
        plot.curve((x) => partialIntegral(q, x), {
          from: 1,
          to: 12,
          color: 'var(--bm-chart-outline)',
          width: 1.3,
          opacity: 0.45,
        });
      }
      plot.curve((x) => partialIntegral(pSel, x), {
        from: 1,
        to: 12,
        color: 'var(--bm-chart-line)',
        width: 3,
      });
      const lim = limitValue(pSel);
      if (Number.isFinite(lim) && lim < 6.1) {
        plot.segment([1, lim], [12, lim], {
          color: 'var(--bm-chart-divider)',
          width: 1.4,
          dash: '6 5',
        });
        plot.text(11.6, lim + 0.2, `收敛值 ${fmt(lim, 2)}`, {
          anchor: 'end',
          size: 12,
          color: 'var(--bm-fg-muted)',
        });
      }
    } else {
      plot.setDomain([0.6, 3.1], [0, 5.2]);
      plot.clear();
      plot.axes({ grid: false, xLabel: 'p', yLabel: '收敛值' });

      // p ≤ 1 的地带：没有有限极限
      plot.rect(0.6, 0, 0.4, 5.2, { fill: 'var(--bm-chart-gap)', opacity: 0.28, rx: 0 });
      plot.text(0.8, 4.5, '发散', { size: 13, color: 'var(--bm-status-warning)' });
      plot.segment([1, 0], [1, 5.2], {
        color: 'var(--bm-chart-divider)',
        width: 1.6,
        dash: '6 5',
      });

      plot.curve((x) => limitValue(x), {
        from: 1.25,
        to: 3,
        color: 'var(--bm-chart-line)',
        width: 3,
        steps: 260,
      });
      plot.text(2.7, 1.15, '1/(p−1)', { size: 14, color: 'var(--bm-chart-line)' });

      if (pSel > 1.02) {
        const lim = limitValue(pSel);
        if (lim < 5.1) {
          plot.dot(pSel, lim, { r: 5, fill: 'var(--bm-chart-dot)' });
        }
      } else {
        plot.dot(pSel, 4.8, { r: 5, fill: 'var(--bm-status-warning)' });
      }
    }

    readPB?.set(fmt(pSel, 2));
    readLB?.set(pSel > 1 ? fmt(limitValue(pSel), 3) : '发散');
  };

  return lesson(
    {
      title: '上限推到无穷',
      intro: '把积分上限一路推到无穷，面积到底停不停？先看两条曲线。',
      seconds: SECONDS_1,
      captions: [
        '$1/x$ 的面积是 $\\ln R$：R 再大也停不下来。',
        '把指数从 1 提到 2，面积立刻停住 —— 停在 1。',
        '把上限退回来：剩下那一截是尾巴，只有 $1/R$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 430,
          xDomain: [0, 16.8],
          yDomain: [0, 1.15],
          padding: [26, 30, 52, 56],
          tickCount: 6,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '无穷限反常积分',
          body: '先算到 $R$，再让 $R\\to\\infty$：极限存在就叫收敛，否则叫发散。',
          formula: '\\int_1^{\\infty}\\frac{\\mathrm{d}x}{x^{p}}',
        });
        readRA = readout(host, { label: '当前上限 R', value: '—' });
        readAreaA = readout(host, { label: '积到 R 为止的面积', value: '—' });
        readLimA = readout(host, { label: '极限（收敛值）', value: '—' });
        hint(
          host,
          `$p=2$ 时尾巴是 $1/R$：要让误差小于 $\\varepsilon$，取 $R>1/\\varepsilon$ 就够。`,
        );
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: 'p 决定生死',
      intro: '同一族函数，只改一个指数，收敛性就翻了个面。',
      seconds: SECONDS_2,
      captions: [
        '同一族曲线：$p>1$ 的趋向水平线，$p\\le 1$ 的一直往上爬。',
        '分界就在 $p=1$：右边是 $1/(p-1)$，到 1 就炸开。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 430,
          xDomain: [0, 12.6],
          yDomain: [0, 6.2],
          padding: [26, 30, 52, 60],
          tickCount: 5,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'p-积分',
          body: '$\\int_1^{\\infty}x^{-p}\\,dx$ 在 $p>1$ 时收敛到 $\\dfrac{1}{p-1}$，$p\\le 1$ 时发散。',
          formula: '\\int_1^{\\infty}\\frac{\\mathrm{d}x}{x^{p}}=\\frac{1}{p-1}\\;(p>1)',
        });
        slider(host, {
          label: '指数 p',
          min: 0.55,
          max: 3,
          step: 0.01,
          value: pSel,
          format: (v) => v.toFixed(2),
          onInput(value) {
            pSel = value;
            drawB(lastTB);
          },
        });
        readPB = readout(host, { label: '当前 p', value: '2' });
        readLB = readout(host, { label: '收敛值', value: '1' });
        hint(host, '把 $p$ 拖过 1：曲线从「一直爬」变成「有水平渐近线」。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
