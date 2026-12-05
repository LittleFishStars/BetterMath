/**
 * 功与动能定理
 *
 * 恒力 F 推物体走位移 s：功 W=Fs，是 F-s 图下一块矩形；
 * 而 ½mv²=Fs，动能沿 s 线性涨到同一条线。两条线重合 = 动能定理。
 *
 * 幕1：物体在力下从静止加速，出现 F-s 图。
 * 幕2：F 下的矩形面积就是功 W。
 * 幕3：动能 Ek 曲线恰好落在同一条线上 —— W=ΔEk。
 * 滑块调 F 与 m，播放推进位移 s。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import { acceleration, kinetic, speed, work } from './math';

const S_MAX = 5;

export function createViz(): VizDefinition {
  let plot: Plot | null = null;

  let F = 6;
  let m = 2;
  // sMax 取一个固定显示上限；播放进度映射到 0..sMax
  let progress = 1;

  let outS: ReturnType<typeof readout> | null = null;
  let outV: ReturnType<typeof readout> | null = null;
  let outW: ReturnType<typeof readout> | null = null;
  let outEk: ReturnType<typeof readout> | null = null;
  let outA: ReturnType<typeof readout> | null = null;

  const sNow = (): number => progress * S_MAX;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    const s = sNow();
    const yMax = Math.max(F * S_MAX, kinetic(F, m, S_MAX)) * 1.15 || 10;
    p.setDomain([0, S_MAX], [0, yMax]);
    p.clear();
    p.axes({ xLabel: 's (m)', yLabel: '力 / 动能' });

    // F 恒力水平线
    p.segment([0, F], [S_MAX, F], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '6 5',
    });
    p.text(S_MAX - 0.1, F + yMax * 0.03, `F=${fmt(F, 1)}N`, {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });

    // 幕2：F-s 下到 s 的矩形 = 功（面积）
    if (t > 0.34) {
      p.rect(0, 0, s, F, { fill: 'var(--bm-chart-area)', opacity: 0.95 });
      p.text(s / 2, F / 2, `W=${fmt(work(F, s), 1)}J`, {
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    // 幕3：W(s)=Fs 与 Ek(s) 是同一条曲线 —— 两条叠在一起 = 动能定理
    if (t > 0.66) {
      p.curve((ss) => work(F, ss), {
        from: 0,
        to: S_MAX,
        width: 6,
        dash: '2 6',
        color: 'var(--bm-chart-outline)',
      });
      p.curve((ss) => kinetic(F, m, ss), {
        from: 0,
        to: S_MAX,
        width: 2.6,
        color: 'var(--bm-chart-line)',
      });
      p.dot(s, kinetic(F, m, s), { r: 6, fill: 'var(--bm-accent)' });
      p.text(
        Math.min(s + 0.15, S_MAX - 1.2),
        kinetic(F, m, s) + yMax * 0.05,
        `W=Ek=${fmt(work(F, s), 1)}J`,
        { size: 12, color: 'var(--bm-fg-strong)' },
      );
    }

    // 当前位置的竖直游标
    if (s > 1e-6) {
      p.segment([s, 0], [s, yMax * 0.96], {
        color: 'var(--bm-chart-axis)',
        width: 1,
        dash: '3 4',
        opacity: 0.6,
      });
    }

    outS?.set(`${fmt(s, 2)} m`);
    outV?.set(`${fmt(speed(F, m, s), 2)} m/s`);
    outW?.set(`${fmt(work(F, s), 1)} J`);
    outEk?.set(`${fmt(kinetic(F, m, s), 1)} J`);
    outA?.set(`${fmt(acceleration(F, m), 2)} m/s²`);
  };

  return lesson({
    title: '一、功就是动能的增加',
    intro: '恒力推物体，功是 F-s 图下的一块矩形；动能沿位移涨到同一条线上。',
    seconds: [2.6, 3.0, 3.4],
    captions: [
      '恒力 F 沿位移方向推物体：$a=F/m$，从静止开始加速。',
      '功 $W=Fs$，正是 F-s 图下的矩形面积。',
      '动能 $E_k=\\tfrac12mv^2$ 与功 $W$ 随位移的曲线完全重合：$W=\\Delta E_k$。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, { width: 720, height: 440, xDomain: [0, S_MAX], yDomain: [0, 40] });
      draw(0);
    },
    mountPanel(host, ctx) {
      slider(host, {
        label: '推力 F',
        min: 1,
        max: 12,
        step: 0.5,
        value: F,
        format: (v) => `${fmt(v, 1)} N`,
        onInput: (value) => {
          F = value;
          draw(ctx.progress);
        },
      });
      slider(host, {
        label: '质量 m',
        min: 1,
        max: 6,
        step: 0.1,
        value: m,
        format: (v) => `${fmt(v, 1)} kg`,
        onInput: (value) => {
          m = value;
          draw(ctx.progress);
        },
      });
      outS = readout(host, { label: '位移 s' });
      outV = readout(host, { label: '速度 v' });
      outA = readout(host, { label: '加速度 a' });
      outW = readout(host, { label: '功 W' });
      outEk = readout(host, { label: '动能 Ek' });
      hint(host, 'F=6、m=2、s=4 时：v≈4.90 m/s，W=Ek=24 J。');
      card(host, { title: '动能定理', formula: 'W=\\Delta E_k=\\tfrac12mv^2-\\tfrac12mv_0^2' });
      draw(ctx.progress);
    },
    update(t) {
      progress = t;
      draw(t);
    },
  });
}