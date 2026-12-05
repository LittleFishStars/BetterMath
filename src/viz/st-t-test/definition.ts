/**
 * 均值 t 检验：检验统计量
 *
 * 一句话：把「样本均值离 $\mu_0$ 多远」换算成「以 $s/\sqrt n$ 为单位」的距离，
 * 这个距离在 $H_0$ 下服从 $t(n-1)$ —— 于是能问「这么远，正常吗」。
 *
 *   节一 统计量怎么来的：样本 → 标准化 → $t$ 分布上的位置 → p 值与 α 比大小
 *   节二 拖样本：拽动一个点，看 $\bar x$、$s$、$t$、$p$ 一起变
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, legend, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import {
  fixedSample,
  runTest,
  tCrit,
  tPdf,
  withValue,
  type TestResult,
} from './math';

const TIMER = timing([3.6, 4.4, 4.2]);

const MU0 = 10;
const SIGMA = 1.5;
const X_MIN = 6.4;
const X_MAX = 13.6;
const T_MIN = -5;
const T_MAX = 5;

const PLOT_W = 720;
const SAMPLE_H = 196;
const DIST_H = 268;

const BLUE_DEEP = 'var(--bm-chart-line)';

/** 样本图的横轴位置 ↔ 世界坐标 */
function xOfPixel(plot: Plot, clientX: number): number {
  const rect = plot.svg.getBoundingClientRect();
  const px = ((clientX - rect.left) / Math.max(1, rect.width)) * PLOT_W;
  const unit = plot.sx(1) - plot.sx(0);
  return (px - plot.sx(0)) / unit;
}

interface Figure {
  sample: Plot;
  dist: Plot;
}

export function createViz() {
  const drawSampleAxis = (plot: Plot, values: readonly number[], dragIndex: number): void => {
    plot.setDomain([X_MIN, X_MAX], [-1, 1]);
    plot.clear();

    plot.segment([X_MIN, 0], [X_MAX, 0], { color: 'var(--bm-chart-axis)', width: 1.6 });
    for (let x = 7; x <= 13; x += 1) {
      plot.segment([x, -0.04], [x, 0.04], { color: 'var(--bm-chart-tick)', width: 1 });
      plot.textAt(plot.sx(x), plot.sy(0) + 20, String(x), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // μ0：假设的均值
    plot.segment([MU0, -0.55], [MU0, 0.75], {
      color: 'var(--bm-chart-divider)',
      width: 1.4,
      dash: '4 5',
    });
    plot.textAt(plot.sx(MU0), plot.sy(0.75) - 6, 'μ₀ = 10', {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // 样本点：两排错开，避免重叠
    values.forEach((x, i) => {
      const y = 0.16 + 0.2 * (i % 2);
      plot.dot(x, y, {
        r: i === dragIndex ? 6.5 : 5,
        fill: i === dragIndex ? PALETTE.accent : 'var(--bm-chart-dot)',
        opacity: 0.85,
      });
    });

    // x̄ 的位置
    const xbar = values.reduce((sum, v) => sum + v, 0) / values.length;
    plot.segment([xbar, -0.16], [xbar, 0.5], { color: BLUE_DEEP, width: 2.4 });
    plot.dot(xbar, -0.16, { r: 4, fill: BLUE_DEEP });
    plot.textAt(plot.sx(xbar), plot.sy(-0.16) + 22, `x̄ = ${fmt(xbar, 2)}`, {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-default)',
    });
  };

  const drawTDist = (
    plot: Plot,
    result: TestResult,
    alpha: number,
    showTail: number,
    revealed: number,
  ): void => {
    const df = result.df;
    const K = 0.92 / tPdf(0, df);
    plot.setDomain([T_MIN, T_MAX], [-0.14, 1.06]);
    plot.clear();

    plot.segment([T_MIN, 0], [T_MAX, 0], { color: 'var(--bm-chart-axis)', width: 1.4 });
    for (let tv = T_MIN + 1; tv <= T_MAX; tv += 1) {
      plot.segment([tv, -0.03], [tv, 0.03], { color: 'var(--bm-chart-tick)', width: 1 });
      plot.textAt(plot.sx(tv), plot.sy(0) + 18, String(tv), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    const density = (tv: number): number => tPdf(tv, df) * K;
    plot.curve(density, { color: BLUE_DEEP, width: 2.4, from: T_MIN, to: T_MAX });

    // 临界值（α/2 两尾）
    const crit = tCrit(alpha, df);
    for (const tv of [-crit, crit]) {
      plot.segment([tv, 0], [tv, 0.72], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '4 4',
        opacity: 0.9,
      });
    }
    plot.textAt(plot.sx(crit), plot.sy(0.72) - 8, `t_α/₂ = ${fmt(crit, 2)}`, {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // p 值对应的两尾（暖色 = 「这么远」有多罕见）
    if (showTail > 0.01) {
      const tAbs = Math.min(T_MAX, Math.abs(result.t));
      const leftTo = -tAbs;
      const rightFrom = tAbs;
      if (leftTo > T_MIN + 0.01) {
        plot.area(density, {
          fill: PALETTE.warmSoft,
          opacity: showTail,
          from: T_MIN,
          to: leftTo,
          baseline: 0,
          steps: 140,
        });
      }
      if (rightFrom < T_MAX - 0.01) {
        plot.area(density, {
          fill: PALETTE.warmSoft,
          opacity: showTail,
          from: rightFrom,
          to: T_MAX,
          baseline: 0,
          steps: 140,
        });
      }
    }

    // 观测值
    const tv = Math.max(T_MIN, Math.min(T_MAX, result.t));
    plot.segment([tv, 0], [tv, 0.88], { color: PALETTE.warm, width: 2.2, opacity: revealed });
    plot.dot(tv, 0, { r: 5, fill: PALETTE.warm, opacity: revealed });
    plot.textAt(plot.sx(tv), plot.sy(0.88) - 8, `t = ${fmt(result.t, 2)}`, {
      anchor: 'middle',
      size: 12,
      color: PALETTE.warm,
      weight: 600,
    });

    plot.textAt(16, 22, `t(${df}) 分布`, { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' });
  };

  const mountFigure = (host: HTMLElement): Figure => {
    const box = document.createElement('div');
    box.style.display = 'grid';
    box.style.gap = '4px';
    host.append(box);
    const sample = new Plot(box, {
      width: PLOT_W,
      height: SAMPLE_H,
      padding: [18, 30, 34, 40],
    });
    const dist = new Plot(box, {
      width: PLOT_W,
      height: DIST_H,
      padding: [26, 34, 34, 42],
    });
    return { sample, dist };
  };

  // ── 节一：统计量的来历 ─────────────────────────────────
  let figA: Figure | null = null;
  let lastA = 0;
  const valuesA = fixedSample(10, 10, SIGMA, 2024);
  let alphaA = 0.05;
  let readA: ReturnType<typeof readout> | null = null;
  let readP: ReturnType<typeof readout> | null = null;
  let readVerdict: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    lastA = t;
    if (!figA) return;
    const { index, local } = phaseOf(t, TIMER.ends);
    const result = runTest(valuesA, MU0);

    const reveal = index === 0 ? 0 : index === 1 ? smoothstep(0.1, 0.5, local) : 1;
    const tail = index >= 2 ? smoothstep(0.05, 0.45, local) : 0;

    drawSampleAxis(figA.sample, valuesA, -1);
    drawTDist(figA.dist, result, alphaA, tail, reveal);

    readA?.set(`x̄ ${fmt(result.xbar, 2)}｜s ${fmt(result.s, 2)}｜s/√n ${fmt(result.se, 3)}`);
    readP?.set(`t = ${fmt(result.t, 3)}｜p = ${result.p.toFixed(4)}`);
    readVerdict?.set(
      result.p < alphaA
        ? `p < α = ${alphaA}：拒绝 H₀`
        : `p ≥ α = ${alphaA}：不拒绝 H₀`,
    );
  };

  // ── 节二：拖样本 ───────────────────────────────────────
  let figB: Figure | null = null;
  let valuesB = fixedSample(10, 10, SIGMA, 2024);
  let dragIndex = -1;
  let alphaB = 0.05;
  let readB: ReturnType<typeof readout> | null = null;
  let readPB: ReturnType<typeof readout> | null = null;
  let readVB: ReturnType<typeof readout> | null = null;

  const redrawB = (): void => {
    if (!figB) return;
    const result = runTest(valuesB, MU0);
    drawSampleAxis(figB.sample, valuesB, dragIndex);
    drawTDist(figB.dist, result, alphaB, 1, 1);
    readB?.set(`x̄ ${fmt(result.xbar, 2)}｜s ${fmt(result.s, 2)}｜t ${fmt(result.t, 2)}`);
    readPB?.set(`p = ${result.p.toFixed(4)}`);
    readVB?.set(result.p < alphaB ? '拒绝 H₀（差异显著）' : '不拒绝 H₀（证据不足）');
  };

  const bindDrag = (plot: Plot, host: HTMLElement): (() => void) => {
    plot.svg.style.touchAction = 'none';
    plot.svg.style.cursor = 'grab';
    host.style.userSelect = 'none';

    const pick = (clientX: number): number => {
      const x = xOfPixel(plot, clientX);
      let best = -1;
      let bestDist = Infinity;
      valuesB.forEach((v, i) => {
        const d = Math.abs(v - x);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return bestDist < 1.2 ? best : -1;
    };

    const onDown = (event: PointerEvent): void => {
      const index = pick(event.clientX);
      if (index < 0) return;
      dragIndex = index;
      plot.svg.setPointerCapture(event.pointerId);
      plot.svg.style.cursor = 'grabbing';
      redrawB();
      event.preventDefault();
    };

    const onMove = (event: PointerEvent): void => {
      if (dragIndex < 0) return;
      const x = Math.max(X_MIN + 0.1, Math.min(X_MAX - 0.1, xOfPixel(plot, event.clientX)));
      valuesB = withValue(valuesB, dragIndex, x);
      redrawB();
      event.preventDefault();
    };

    const onUp = (): void => {
      dragIndex = -1;
      plot.svg.style.cursor = 'grab';
      redrawB();
    };

    plot.svg.addEventListener('pointerdown', onDown);
    plot.svg.addEventListener('pointermove', onMove);
    plot.svg.addEventListener('pointerup', onUp);
    plot.svg.addEventListener('pointercancel', onUp);
    plot.svg.setAttribute('role', 'img');
    plot.svg.setAttribute('aria-label', '样本散点图：可拖动圆点改变样本值');

    return () => {
      plot.svg.removeEventListener('pointerdown', onDown);
      plot.svg.removeEventListener('pointermove', onMove);
      plot.svg.removeEventListener('pointerup', onUp);
      plot.svg.removeEventListener('pointercancel', onUp);
    };
  };

  return lesson(
    {
      title: '检验统计量：把距离换算成 t',
      intro: '样本均值离 $\\mu_0$ 差了 0.9 —— 这算远吗？要看 $s/\\sqrt n$ 有多大。',
      seconds: [3.6, 4.4, 4.2],
      captions: [
        '样本摊在数轴上，$\\bar x$ 与 $\\mu_0$ 差了一截；可这一截够不够大，还说不准。',
        '除以 $s/\\sqrt n$ 就得到 $t$；$H_0$ 下它服从 $t(n-1)$ —— 与 $\\mu$ 无关。',
        '比 $t$ 更极端的概率就是 p 值；它小于 $\\alpha$，才拒绝 $H_0$。',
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
        readA = readout(host, { label: '样本' });
        readP = readout(host, { label: '统计量与 p 值' });
        readVerdict = readout(host, { label: '结论' });
        hint(host, '$t$ 只看「差了几个标准误」；样本量越大，同样的 $\\bar x$ 差得越显著。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '拖一个样本点试试',
      intro: '拽动任意一个圆点，看 $\\bar x$、$s$、$t$、$p$ 怎么一起动。',
      captions: ['$t$ 变大，两尾的暖色面积就变小；p 值掉到 $\\alpha$ 以下，结论才翻转。'],
      columns: 1,
      mountFigure(host) {
        figB = mountFigure(host);
        const unbind = bindDrag(figB.sample, host);
        redrawB();
        return unbind;
      },
      mountPanel(host) {
        slider(host, {
          label: '显著性水平 α',
          min: 0.01,
          max: 0.2,
          step: 0.01,
          value: alphaB,
          format: (v) => v.toFixed(2),
          onInput(value) {
            alphaB = value;
            redrawB();
          },
        });
        readB = readout(host, { label: '样本统计量' });
        readPB = readout(host, { label: '双侧 p 值' });
        readVB = readout(host, { label: '结论' });
        legend(host, [
          { color: PALETTE.accent, label: '正在拖的样本点' },
          { color: PALETTE.warm, label: 'p 值对应的两尾' },
        ]);
        hint(host, '把某个点拖远：$s$ 会变大、$t$ 可能反而变小 —— 均值跑远和离散变大在互相抵消。');
      },
      update() {
        /* 无时间轴：拖拽时自己重绘 */
      },
    },
  );
}
