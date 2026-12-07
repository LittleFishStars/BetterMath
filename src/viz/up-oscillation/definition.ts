/**
 * 简谐振动与能量 · 可视化本体
 *
 * 两节：
 *   1. 振动方程：弹簧振子 + 位移曲线，x=Acos(ωt+φ)；滑块调振幅。
 *   2. 能量守恒：动能、势能此消彼长，E=½kA² 恒定（暖色仅标守恒误差）。
 *
 * 数学全在 math.ts（归一化 m=1, k=4, ω=2）。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { ReadoutHandle, SliderHandle } from '../kit/panel';
import {
  displacement, kinetic, OMEGA, period, potentialE, total, velocity, wavePath,
} from './math';
import type { VizContext } from '../types';

const TIMER_A = [3.0, 4.4, 3.8];
const TIMER_B = [3.2, 4.4, 4.0];

/** 画弹簧：从墙到质点的一段锯齿折线 */
function spring(plot: Plot, wallX: number, massX: number, y: number, turns = 12): void {
  const pts: Array<readonly [number, number]> = [[wallX, y]];
  const span = massX - wallX;
  const coils = 6;
  for (let i = 1; i <= coils * 2; i += 1) {
    const p = i / (coils * 2 + 1);
    pts.push([wallX + span * p, y + (i % 2 === 0 ? 0.22 : -0.22)]);
  }
  pts.push([massX, y]);
  const d = pts.map(([x, yy], i) => `${i === 0 ? 'M' : 'L'} ${plot.sx(x).toFixed(2)} ${plot.sy(yy).toFixed(2)}`).join(' ');
  const node = plot.layer().lastElementChild;
  if (!node) return;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'var(--bm-chart-line)');
  path.setAttribute('stroke-width', '1.8');
  path.setAttribute('opacity', '0.85');
  node.append(path);
  void turns;
}

export function createViz() {
  // ── 第一节：振动方程 ─────────────────────────────────────
  let plotA: Plot | null = null;
  let amplitude = 1.2;
  let sliderA: SliderHandle | null = null;
  const readX = { node: null as ReadoutHandle | null };
  const readV = { node: null as ReadoutHandle | null };
  const readT = { node: null as ReadoutHandle | null };

  const totalA = TIMER_A.reduce((s, x) => s + x, 0);
  const bA1 = (TIMER_A[0] + TIMER_A[1]) / totalA;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    plot.clear();
    const T = period(OMEGA);
    // 上半区振子、下半区 x-t 曲线
    plot.axes({ grid: false, arrows: false, labels: false });

    const waveAlpha = smoothstep(0.02, 0.55, Math.min(1, t / bA1));
    // 位移曲线（下半区）：横轴是时间，纵轴是位移
    const path = wavePath(amplitude, OMEGA, 2);
    const yBase = -1.45;
    const yScale = 0.72;
    const xStart = -2.8;
    const xScale = 5.6 / (2 * T);
    const d = path.map(([tt, xx], i) =>
      `${i === 0 ? 'M' : 'L'} ${plot.sx(xStart + tt * xScale).toFixed(2)} ${plot.sy(yBase + xx * yScale).toFixed(2)}`).join(' ');
    if (waveAlpha > 0.02) {
      const g = plot.layer().lastElementChild;
      if (g) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        node.setAttribute('d', d);
        node.setAttribute('fill', 'none');
        node.setAttribute('stroke', 'var(--bm-accent)');
        node.setAttribute('stroke-width', '2.4');
        node.setAttribute('opacity', String(waveAlpha));
        g.append(node);
      }
      plot.segment([xStart, yBase], [xStart + 2 * T * xScale, yBase], {
        color: 'var(--bm-chart-axis)', width: 1.2, opacity: waveAlpha,
      });
      plot.text(xStart + 2 * T * xScale, yBase - 0.28, 't', {
        anchor: 'end', size: 12, color: 'var(--bm-fg-muted)',
      });
    }

    // 当前物理时刻：全程连续推进两周期
    const tt = t * 2 * T;
    const x = displacement(amplitude, OMEGA, tt);
    const v = velocity(amplitude, OMEGA, tt);

    // 振子
    const wallX = -2.9;
    const centerX = 0.4;
    spring(plot, wallX, centerX + x, 1.15);
    plot.segment([wallX, 0.75], [wallX, 1.55], { color: 'var(--bm-fg-muted)', width: 2 });
    plot.rect(centerX + x - 0.26, 1.15, 0.52, 0.52, { fill: 'var(--bm-chart-fill)', rx: 6 });
    // 速度箭头
    plot.arrow([centerX + x, 1.72], [centerX + x + v * 0.22, 1.72], {
      color: 'var(--bm-chart-dot)', width: 2, opacity: 0.9, head: 8, label: 'v',
    });
    // 平衡位置参考
    plot.segment([centerX, 0.92], [centerX, 1.42], {
      color: 'var(--bm-chart-outline)', width: 1.2, dash: '3 4', opacity: 0.8,
    });
    plot.text(centerX, 1.85, 'x=0', { anchor: 'middle', size: 11, color: 'var(--bm-fg-muted)' });

    // 曲线上的实时点（第三幕起）
    if (t >= bA1) {
      plot.dot(xStart + tt * xScale, yBase + x * yScale, { r: 6, fill: 'var(--bm-chart-dot)' });
      plot.segment([xStart + tt * xScale, yBase - 0.1], [xStart + tt * xScale, yBase + x * yScale], {
        color: 'var(--bm-chart-outline)', width: 1.2, dash: '3 4', opacity: 0.7,
      });
    }

    readX.node?.set(x.toFixed(2));
    readV.node?.set(v.toFixed(2));
    readT.node?.set(T.toFixed(2));
  };

  // ── 第二节：能量守恒 ─────────────────────────────────────
  let plotB: Plot | null = null;
  let ampB = 1.2;
  let sliderB: SliderHandle | null = null;
  const readK = { node: null as ReadoutHandle | null };
  const readP = { node: null as ReadoutHandle | null };
  const readE = { node: null as ReadoutHandle | null };
  const readErr = { node: null as ReadoutHandle | null };

  const totalB = TIMER_B.reduce((s, x) => s + x, 0);
  const bB0 = TIMER_B[0] / totalB;
  const bB1 = (TIMER_B[0] + TIMER_B[1]) / totalB;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    plot.clear();
    plot.axes({ grid: false, arrows: false, labels: false });

    const T = period(OMEGA);
    const tt = t * 2 * T;
    const x = displacement(ampB, OMEGA, tt);
    const v = velocity(ampB, OMEGA, tt);
    const ek = kinetic(1, v);
    const ep = potentialE(4, x);
    const et = total(4, ampB);

    // 振子（上半区）
    const wallX = -2.9;
    const centerX = 0.4;
    spring(plot, wallX, centerX + x, 1.5);
    plot.segment([wallX, 1.1], [wallX, 1.9], { color: 'var(--bm-fg-muted)', width: 2 });
    plot.rect(centerX + x - 0.24, 1.5, 0.48, 0.48, { fill: 'var(--bm-chart-fill)', rx: 6 });

    // 能量柱（下半区）：动能、势能、总能
    const baseY = -1.9;
    const maxH = 1.35;
    const scale = maxH / et;
    const bars = [
      { x: -1.6, h: ek * scale, c: 'var(--bm-chart-fill)', name: 'Ek' },
      { x: 0, h: ep * scale, c: 'var(--bm-chart-outline)', name: 'Ep' },
      { x: 1.6, h: et * scale, c: 'var(--bm-accent)', name: 'E' },
    ];
    const barAlpha = smoothstep(0.02, 0.5, Math.min(1, t / bB0));
    for (const bar of bars) {
      plot.rect(bar.x - 0.35, baseY, 0.7, bar.h, { fill: bar.c, opacity: barAlpha, rx: 4 });
      plot.text(bar.x, baseY - 0.28, bar.name, { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });
    }
    // 总能水平参考线（虚线）
    if (t >= bB0) {
      plot.segment([-2.3, baseY + et * scale], [2.3, baseY + et * scale], {
        color: 'var(--bm-chart-outline)', width: 1.4, dash: '5 4', opacity: 0.85,
      });
    }

    // 能量-时间曲线：第二幕起淡入（下半区叠加）
    if (t >= bB1) {
      const a = smoothstep(0, 0.5, Math.min(1, (t - bB1) / (1 - bB1)));
      const x0 = -2.8;
      const xScale = 5.6 / (2 * T);
      for (const [key, color] of [['k', 'var(--bm-chart-fill)'], ['p', 'var(--bm-chart-outline)']] as const) {
        const pts: Array<readonly [number, number]> = [];
        for (let i = 0; i <= 240; i += 1) {
          const time = (i / 240) * 2 * T;
          const xx = displacement(ampB, OMEGA, time);
          const vv = velocity(ampB, OMEGA, time);
          const val = key === 'k' ? kinetic(1, vv) : potentialE(4, xx);
          pts.push([x0 + time * xScale, -1.9 + val * scale] as const);
        }
        const d = pts.map(([xx, yy], i) => `${i === 0 ? 'M' : 'L'} ${plot.sx(xx).toFixed(2)} ${plot.sy(yy).toFixed(2)}`).join(' ');
        const g = plot.layer().lastElementChild;
        if (g) {
          const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          node.setAttribute('d', d);
          node.setAttribute('fill', 'none');
          node.setAttribute('stroke', color);
          node.setAttribute('stroke-width', '2');
          node.setAttribute('opacity', String(a * 0.9));
          g.append(node);
        }
      }
    }

    readK.node?.set(ek.toFixed(2));
    readP.node?.set(ep.toFixed(2));
    readE.node?.set(et.toFixed(2));
    // 守恒误差：Ek+Ep 与 E 的相对偏差（理想为 0，仅此处用暖色语义）
    const err = Math.abs(ek + ep - et) / et;
    readErr.node?.set((err * 100).toFixed(2) + '%');
  };

  return lesson(
    {
      title: '位移按余弦变化',
      intro: '把弹簧拉开再松手，质点的位置会怎样随时间变化？',
      seconds: [...TIMER_A],
      captions: [
        '质点被拉开，弹簧想把它拉回平衡位置。',
        '位移是余弦：$x=A\\cos(\\omega t+\\varphi)$。',
        '振幅决定摆多远，周期 $T=2\\pi/\\omega$ 与振幅无关。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotA = new Plot(host, {
          width: 660, height: 520, xDomain: [-3.1, 3.1], yDomain: [-2.6, 2.4],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawA(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderA = slider(host, {
          label: '振幅 A', min: 0.4, max: 1.7, step: 0.05, value: amplitude,
          format: (v) => v.toFixed(2),
          onInput(v) {
            amplitude = v;
            sliderA?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bA1 + (1 - bA1) * 0.4));
          },
        });
        readX.node = readout(host, { label: '位移 x' });
        readV.node = readout(host, { label: '速度 v' });
        readT.node = readout(host, { label: '周期 T' });
        hint(host, '拖振幅 A，看曲线变高、质点走得更远；周期 T 变不变？');
        card(host, {
          title: '振动方程',
          body: '简谐运动是匀速圆周运动在轴上的投影。',
          formula: 'x=A\\cos(\\omega t+\\varphi)',
        });
      },
      update(t) { drawA(t); },
    },
    {
      title: '动能与势能此消彼长',
      intro: '振子来回运动时，能量在动能和势能之间倒来倒去 —— 总量会变吗？',
      seconds: [...TIMER_B],
      captions: [
        '柱高表示能量：动能、势能与总能量。',
        '动能增、势能减，一根升一根降。',
        '两者之和恒为 $\\frac{1}{2}kA^2$，这就是能量守恒。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotB = new Plot(host, {
          width: 660, height: 520, xDomain: [-3.1, 3.1], yDomain: [-2.6, 2.4],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawB(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderB = slider(host, {
          label: '振幅 A', min: 0.4, max: 1.7, step: 0.05, value: ampB,
          format: (v) => v.toFixed(2),
          onInput(v) {
            ampB = v;
            sliderB?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bB1 + (1 - bB1) * 0.4));
          },
        });
        readK.node = readout(host, { label: '动能 Ek' });
        readP.node = readout(host, { label: '势能 Ep' });
        readE.node = readout(host, { label: '总能 E' });
        readErr.node = readout(host, { label: '守恒偏差' });
        hint(host, '拖时间轴，看动能与势能两根柱子如何一升一降。');
        card(host, {
          title: '能量守恒',
          body: '动能与势能相互转化，总量只由振幅决定。',
          formula: 'E=\\frac{1}{2}kA^2',
        });
      },
      update(t) { drawB(t); },
    },
  );
}
