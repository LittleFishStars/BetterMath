/**
 * 机械波与干涉
 *
 * 第一节：一列行波向右走；质点只在原地上下振动，波形整体前移。
 * 第二节：两列同频相干波叠加，程差从 0 变到 λ/2 时合振幅从 2A 变到 0。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import {
  EXAMPLE,
  OMEGA,
  K,
  WAVE,
  resultantAmplitude,
  superpose,
  wave,
  waveShifted,
} from './math';

export function createViz(): VizDefinition {
  // ── 第一节：行波 ──
  let plotWave: Plot | null = null;

  const drawWave = (t: number): void => {
    const p = plotWave;
    if (!p) return;
    const tt = t * 2 * WAVE.period;
    p.setDomain([-2, 2], [-1.5, 1.5]);
    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });

    p.curve((x) => wave(x, tt), { from: -2, to: 2, width: 3 });

    // 一个固定质点：只在原地上下振动
    const xm = -0.6;
    const ym = wave(xm, tt);
    p.segment([xm, 0], [xm, ym], { color: 'var(--bm-chart-outline)', width: 2, dash: '4 4' });
    p.dot(xm, ym, { r: 6, fill: 'var(--bm-accent)' });
    p.dot(xm, 0, { r: 3, fill: 'var(--bm-chart-dot)' });
    p.text(xm - 0.12, 1.28, '质点', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });

    // 波峰以相速度 v=ω/k 向右走
    const crest = ((tt * OMEGA) / K) % WAVE.lambda;
    p.arrow([crest - 0.45, 0.94], [crest + 0.35, 0.94], { label: 'v', width: 2 });
    p.text(0, -1.24, `t = ${fmt(tt, 2)} T`, { size: 12, color: 'var(--bm-fg-muted)' });
  };

  // ── 第二节：叠加与干涉 ──
  let plotSum: Plot | null = null;
  let delta: number = EXAMPLE.delta;
  let lastT = 0;
  let outAmp: ReturnType<typeof readout> | null = null;

  const drawSum = (t: number): void => {
    const p = plotSum;
    if (!p) return;
    const tt = t * 1.6 * WAVE.period;
    const amp = resultantAmplitude(delta);
    p.setDomain([-2, 2], [-2.3, 2.3]);
    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });

    // 合振幅包络（虚线水平线）
    p.segment([-2, amp], [2, amp], { color: 'var(--bm-chart-outline)', width: 1.4, dash: '5 5' });
    p.segment([-2, -amp], [2, -amp], { color: 'var(--bm-chart-outline)', width: 1.4, dash: '5 5' });

    // 两列波（细虚线）+ 叠加结果（粗实线）
    p.curve((x) => waveShifted(x, tt, delta), {
      from: -2, to: 2, width: 1.6, dash: '4 5', opacity: 0.75,
    });
    p.curve((x) => wave(x, tt), {
      from: -2, to: 2, width: 1.6, dash: '4 5', opacity: 0.75,
    });
    p.curve((x) => superpose(x, tt, delta), { from: -2, to: 2, width: 3.2 });

    // 程差标注：两条同相起点之间的距离
    p.segment([0, -2.05], [delta, -2.05], { color: 'var(--bm-fg-muted)', width: 1.4 });
    p.dot(0, -2.05, { r: 3, fill: 'var(--bm-chart-dot)' });
    p.dot(delta, -2.05, { r: 3, fill: 'var(--bm-chart-dot)' });
    p.text(delta / 2, -1.86, `Δ=${fmt(delta, 2)}λ`, { size: 12, color: 'var(--bm-fg-muted)' });

    outAmp?.set(`${fmt(amp, 2)} A`);
  };

  return lesson(
    {
      title: '一、行波在传播什么',
      intro: '波形向右走，质点却在原地上下振动：传播的是相位，不是物质。',
      seconds: [2.4, 3.2, 2.6],
      captions: [
        '波峰向右移动：$y=A\\cos(kx-\\omega t)$。',
        '固定一个质点，它只在原地上下振动。',
        '波长 $\\lambda=2\\pi/k$，周期 $T=2\\pi/\\omega$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotWave = new Plot(host, { width: 760, height: 460, xDomain: [-2, 2], yDomain: [-1.5, 1.5] });
        drawWave(0);
      },
      mountPanel(host) {
        card(host, {
          title: '行波方程',
          formula: 'y=A\\cos(kx-\\omega t),\\quad v=\\frac{\\omega}{k}',
        });
        hint(host, 'λ=1、T=1 的示意波：一个周期波形前进一个波长。');
      },
      update(t) {
        drawWave(t);
      },
    },
    {
      title: '二、叠加与干涉',
      intro: '两列相干波相遇时，每个位置的位移直接相加，于是出现加强与抵消。',
      seconds: [3.0, 3.4, 3.0],
      captions: [
        '两列波相遇：位移逐点相加 $y=y_1+y_2$。',
        '程差 $\\Delta=0$ 时同相，合振幅变成 $2A$。',
        '程差 $\\Delta=\\lambda/2$ 时反相，完全抵消。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotSum = new Plot(host, { width: 760, height: 460, xDomain: [-2, 2], yDomain: [-2.3, 2.3] });
        drawSum(0);
      },
      mountPanel(host, ctx) {
        slider(host, {
          label: '程差 Δ / λ',
          min: 0,
          max: 1,
          step: 0.01,
          value: delta,
          format: (v) => `${fmt(v, 2)} λ`,
          onInput: (value) => {
            delta = value;
            drawSum(lastT);
            ctx.setProgress(ctx.progress);
          },
        });
        outAmp = readout(host, { label: '合振幅' });
        hint(host, '拖到 0 或 1：波峰对波峰，振幅 2A；拖到 0.5：波峰对波谷，振幅为 0。');
        card(host, {
          title: '干涉公式',
          formula: 'A_{\\rm res}=2A\\left|\\cos\\frac{k\\Delta}{2}\\right|',
        });
      },
      update(t) {
        lastT = t;
        drawSum(t);
      },
    },
  );
}
