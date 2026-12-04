/**
 * 闭区间上连续函数的性质
 *
 * 一、介值定理：f(1)=−1、f(2)=5，水平线 y=η 必与图像相交；二分把根夹出来。
 * 二、最值定理：闭区间上连续函数一定取到最大值与最小值。
 */
import { fmt, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import {
  A,
  B,
  G_MAX,
  G_MIN,
  bisectionSteps,
  f,
  g,
  intersectionsOfG,
  solveBisection,
} from './math';

const T1 = 3.0 / 9.0;
const T2 = (3.0 + 3.4) / 9.0;

export function createViz(): VizDefinition {
  let plotA: Plot | null = null;
  let outEta: ReturnType<typeof readout> | null = null;
  let outX: ReturnType<typeof readout> | null = null;
  let outFx: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    plot.curve(f, { from: 0.95, to: 2.05, width: 3 });
    plot.dot(A, f(A), { r: 5, fill: 'var(--bm-chart-dot)', label: 'f(1)=−1', labelAt: 'right' });
    plot.dot(B, f(B), { r: 5, fill: 'var(--bm-chart-dot)', label: 'f(2)=5', labelAt: 'left' });

    // 水平线只在第二幕出现；第三幕只讲二分，避免残留的 η 线与读数打架
    if (t > T1 && t <= T2) {
      const local = Math.min(1, (t - T1) / (T2 - T1));
      const eta = -1 + 6 * smoothstep(0, 1, local);
      const root = solveBisection(eta);
      plot.segment([0.95, eta], [2.05, eta], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '6 5',
      });
      plot.segment([root, eta], [root, -1.4], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        dash: '3 4',
      });
      plot.dot(root, eta, { r: 5, fill: 'var(--bm-accent)' });
      plot.text(root + 0.03, eta + 0.24, `x=${fmt(root, 4)}`, { anchor: 'start', size: 12 });
      outEta?.set(fmt(eta, 3));
      outX?.set(fmt(root, 5));
      outFx?.set(fmt(f(root), 3));
    } else {
      outEta?.set('—');
      outX?.set('—');
      outFx?.set('—');
    }

    if (t > T2) {
      const local = Math.min(1, (t - T2) / (1 - T2));
      const steps = bisectionSteps(10);
      const shown = Math.max(1, Math.ceil(10 * smoothstep(0, 0.9, local)));
      const barY = -1.3;
      for (let i = 0; i < shown; i += 1) {
        const s = steps[i];
        plot.segment([s.lo, barY + i * 0.06], [s.hi, barY + i * 0.06], {
          color: 'var(--bm-chart-line)',
          width: 2,
          opacity: 0.25 + 0.075 * i,
        });
      }
      const last = steps[shown];
      plot.segment([last.lo, -1.18], [last.hi, -1.18], { color: 'var(--bm-status-warning)', width: 2.4 });
      plot.text(1.5, -1.02, `${shown} 次后区间长 ${fmt(last.hi - last.lo, 6)}`, {
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      // 读数从同一个二分函数推，不写死
      const root = solveBisection(0);
      outX?.set(fmt(root, 5));
      outFx?.set(fmt(f(root), 4));
    }
  };

  // ── 第二节：最值定理 ──
  let plotB: Plot | null = null;
  let etaB = 1.2;
  let outCount: ReturnType<typeof readout> | null = null;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    plot.curve(g, { from: -2.4, to: 2.4, width: 3 });
    plot.dot(G_MAX.x, G_MAX.y, { r: 5, fill: 'var(--bm-chart-dot)', label: '最大 3', labelAt: 'top' });
    plot.dot(G_MIN.x, G_MIN.y, { r: 5, fill: 'var(--bm-chart-dot)', label: '最小 −1', labelAt: 'bottom' });

    plot.segment([-2.4, etaB], [2.4, etaB], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '6 5',
    });
    const roots = intersectionsOfG(etaB);
    for (const root of roots) {
      plot.dot(root, etaB, { r: 5, fill: 'var(--bm-chart-dot)' });
    }
    plot.text(-2.32, etaB + 0.22, `η=${fmt(etaB, 2)}，交点 ${roots.length} 个`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });
    outCount?.set(`${roots.length} 个`);
  };

  return lesson(
    {
      title: '一、水平线一定会碰上图像',
      intro: '曲线从 −1 爬到 5，中间要跨过每一个高度；二分法把交点夹到小数点后五位。',
      seconds: [3.0, 3.4, 2.6],
      captions: [
        '端点异号：$f(1)=-1<0<f(2)=5$，图像必须穿过 x 轴。',
        '任何 η 介于 −1 与 5 之间，水平线都与图像相交。',
        '二分十次，区间缩到 0.000977，根 ≈ 1.32472。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [0.9, 2.1],
          yDomain: [-1.6, 5.6],
        });
        drawA(0);
      },
      mountPanel(host) {
        outEta = readout(host, { label: '水平线 η' });
        outX = readout(host, { label: '交点 x' });
        outFx = readout(host, { label: 'f(x)' });
        hint(host, '$f(x)=x^3-x-1$ 在 $[1,2]$ 上单调递增，所以每个 η 只有一个解。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '二、闭区间上的最大与最小',
      intro: '拖水平线看交点个数：两端之外 1 个，中间最多 3 个；同时读出闭区间上的最值。',
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [-2.4, 2.4],
          yDomain: [-3.5, 4.5],
        });
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: '水平线 η',
          min: -2.5,
          max: 4.5,
          step: 0.01,
          value: etaB,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            etaB = value;
            drawB();
          },
        });
        outCount = readout(host, { label: '交点个数' });
        hint(host, '在 $[-2,2]$ 上，$g(x)=x^3-3x+1$ 的最大值是 3、最小值是 −1。');
        drawB();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
      captions: ['η 在 −1 与 3 之间时交三点；闭区间上最大值 3、最小值 −1 一定取到。'],
    },
  );
}
