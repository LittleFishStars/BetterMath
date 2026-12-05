/**
 * 极值原理与最大模
 *
 * 一句话：杆上的温度无论怎么扩散，内部任何时刻都不会超过初值曲线的最大值 ——
 * 最大值只可能出现在抛物边界（初值曲线 + 两端）上。
 *
 * 第一节（问题）：初值 $4x(1-x)$ 在 $x=1/2$ 取到 1，两端为 0。内部会不会被「加热」到超过 1？
 * 第二节（演化）：把若干时刻的温度曲线叠在一起，峰一路往下走，从不超过 1。
 * 第三节（最大模）：每一时刻的 $\max_x u(x,t)$ 画成一条单调下降的曲线，全部压在 $1$ 以下。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import type { VizContext } from '../types';
import { INITIAL_MAX, INITIAL_MIN, initial, solution, spatialMax } from './math';

const TIMER = timing([3.2, 5.0, 5.2]);
const T_ENDS = TIMER.ends;

const X_MIN = 0;
const X_MAX = 1;
const Y_MIN = -0.12;
const Y_MAX = 1.16;

/** 物理时间上限：t=0.15 时峰值约 0.26，仍明显低于 1 */
const T_PHYS_MAX = 0.15;

/** 第二节叠放的快照时刻 */
const SNAPSHOTS = [0.0, 0.01, 0.03, 0.06, 0.1];

const fmt = (v: number, d = 3): string => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(d));

export function createViz() {
  let plot: Plot | null = null;
  let ctxRef: VizContext | null = null;
  let lastT = 0;

  let userTime = 0;
  let timeSlider: ReturnType<typeof slider> | null = null;

  let readMax: ReturnType<typeof readout> | null = null;
  let readBound: ReturnType<typeof readout> | null = null;

  const physicalTime = (t: number): number => {
    const { index, local } = phaseOf(t, T_ENDS);
    if (index === 0) return 0;
    if (index === 1) return 0.1 * smoothstep(0.02, 0.98, local); // 自动播一遍快照
    return userTime;
  };

  const draw = (t: number): void => {
    const plotRef = plot;
    if (!plotRef) return;
    const { index, local } = phaseOf(t, T_ENDS);
    const now = physicalTime(t);

    plotRef.clear();
    plotRef.axes({ grid: true, labels: true, xTicks: 4, yTicks: 4, xLabel: 'x', yLabel: 'u' });

    // 初值最大值的水平参考线：暖色只作「上界」提示
    plotRef.segment([X_MIN, INITIAL_MAX], [X_MAX, INITIAL_MAX], {
      color: 'var(--bm-chart-gap)',
      width: 1.6,
      dash: '6 4',
      opacity: 0.9,
    });
    plotRef.textAt(plotRef.sx(0.02), plotRef.sy(INITIAL_MAX) - 8, 'max f = 1', {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-status-warning)',
    });
    // 下界 0
    plotRef.segment([X_MIN, INITIAL_MIN], [X_MAX, INITIAL_MIN], {
      color: 'var(--bm-chart-axis)',
      width: 1.2,
      opacity: 0.5,
    });

    const steps = 220;

    if (index === 1) {
      // 第二幕：快照叠放（越早越深），并把当前时刻画成粗线
      for (const snap of SNAPSHOTS) {
        const reach = smoothstep(0, 1, local) * SNAPSHOTS.length;
        const idx = SNAPSHOTS.indexOf(snap);
        const appear = clamp01(reach - idx);
        if (appear <= 0) continue;
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= steps; i += 1) {
          const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
          pts.push([x, solution(x, snap)]);
        }
        plotRef.curve(pts, { color: 'var(--bm-chart-line)', width: 1.8, opacity: 0.25 + 0.5 * appear });
      }
      // 当前自动播放的曲线
      const live: Array<[number, number]> = [];
      for (let i = 0; i <= steps; i += 1) {
        const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
        live.push([x, solution(x, now)]);
      }
      plotRef.curve(live, { color: 'var(--bm-accent)', width: 3 });
      const peak = spatialMax(now);
      plotRef.dot(0.5, peak, { r: 4.5, fill: 'var(--bm-chart-dot)' });
      plotRef.textAt(plotRef.sx(0.5) + 10, plotRef.sy(peak) - 8, `峰 ${fmt(peak)}`, {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      return;
    }

    if (index === 0) {
      // 第一幕：只有初值，峰顶标出
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= steps; i += 1) {
        const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
        pts.push([x, initial(x)]);
      }
      plotRef.curve(pts, { color: 'var(--bm-chart-line)', width: 3 });
      plotRef.dot(0.5, INITIAL_MAX, { r: 5, fill: 'var(--bm-chart-dot)' });
      plotRef.textAt(plotRef.sx(0.5) + 10, plotRef.sy(INITIAL_MAX) - 6, '峰 1', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      plotRef.dot(X_MIN, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
      plotRef.dot(X_MAX, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
      return;
    }

    // 第三幕：当前时刻的温度曲线 + 峰值随时间单调下降的轨迹（画在右侧小图）
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
      pts.push([x, solution(x, now)]);
    }
    // 用一块半透明底纹表示「当前温度剖面」
    plotRef.area(pts, { fill: 'var(--bm-chart-area)', opacity: 0.7, baseline: 0, steps: pts.length });
    plotRef.curve(pts, { color: 'var(--bm-chart-line)', width: 3.2 });

    // 峰值随时间单调下降的轨迹：映射进主坐标的右上角空档（x∈[0.62,0.98]）
    const trail: Array<[number, number]> = [];
    const trailSteps = 60;
    for (let i = 0; i <= trailSteps; i += 1) {
      const tt = (i / trailSteps) * T_PHYS_MAX;
      const px = 0.62 + (tt / T_PHYS_MAX) * 0.36; // 时间 → 横坐标
      trail.push([px, spatialMax(tt)]);
    }
    // 轨迹底板（极淡）
    plotRef.rect(0.6, 0, 0.4, 1.1, { fill: 'var(--bm-bg-surface)', opacity: 0.5, rx: 10 });
    plotRef.curve(trail, { color: 'var(--bm-accent)', width: 2, dash: '4 4' });
    plotRef.textAt(plotRef.sx(0.62), plotRef.sy(1.06), 'max u(x,t) 随 t 下降', {
      anchor: 'start',
      size: 10,
      color: 'var(--bm-fg-muted)',
    });

    const peak = spatialMax(now);
    plotRef.dot(0.5, peak, { r: 4.5, fill: 'var(--bm-chart-dot)' });
    plotRef.textAt(plotRef.sx(0.5) + 10, plotRef.sy(peak) - 8, `峰 ${fmt(peak)} ≤ 1`, {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    readMax?.set(fmt(peak));
    readBound?.set(fmt(INITIAL_MAX, 0));
    timeSlider?.set(now);
  };

  return lesson({
    title: '温度不会超过初值',
    intro: '初值曲线最高点 1、两端为 0。热扩散只会把热量摊平 —— 中间会不会冒出比 1 更高的温度？',
    seconds: [3.2, 5.0, 5.2],
    captions: [
      '初值 $4x(1-x)$：峰在 $x=1/2$ 处，恰好为 $1$，两端钉死在 $0$。',
      '各时刻的温度曲线：峰一路往下走，从没越过 $1$。',
      '极值原理：内部温度 $\le\max f$、$\ge\min f$，极值只出现在边界上。',
    ],
    pauseAtSegments: [0, 1, 2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 640,
        height: 440,
        xDomain: [X_MIN, X_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      ctxRef = ctx;
      card(host, {
        title: '极值原理',
        body: '抛物线区域上的解，其最大最小值都在「初值 + 两端」这条边界上取到。',
        formula: '\\max_{\\bar Q_T}u=\\max_{\\partial_p Q_T}u,\\qquad \\min_{\\bar Q_T}u=\\min_{\\partial_p Q_T}u',
      });

      timeSlider = slider(host, {
        label: '时间 t',
        min: 0,
        max: T_PHYS_MAX,
        step: 0.002,
        value: userTime,
        format: (v) => v.toFixed(3),
        onInput: (v) => {
          userTime = v;
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      readMax = readout(host, { label: '当前 max u(x,t)', value: '1.000' });
      readBound = readout(host, { label: '初值上界 max f', value: '1' });

      hint(host, '若内部某点取到极值，它周围一圈的温度都不高于它，平均也就等于它 —— 只能处处相等。');
    },
    update(t) {
      lastT = t;
      ctxRef?.setPanelColumns(1);
      draw(t);
    },
  });
}
