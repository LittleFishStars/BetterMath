/**
 * Gauss 定理与静电场 · 可视化本体
 *
 * 两节：
 *   1. 球冠通量：场强按 1/R² 掉、面积按 R² 涨，乘积恒定 —— 整球通量 = Q/ε₀。
 *   2. 电荷移到面外：场线一进一出抵消，净通量归零；只有面内电荷才贡献。
 *
 * 数学全在 math.ts，这里只负责画和接控件。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { ReadoutHandle, SliderHandle } from '../kit/panel';
import {
  capFlux,
  crossings,
  enclosed,
  fieldMagnitude,
  FULL_FLUX,
  sphereArea,
  sphereFlux,
} from './math';
import type { VizContext } from '../types';

/** 第一节的幕：场线 → 球冠 → 整球 */
const TIMER_A = [3.2, 4.6, 3.6];
/** 第二节的幕：电荷在面内 → 移出 → 结论 */
const TIMER_B = [3.0, 4.4, 3.2];

const R_FIXED = 1.6;
const N_RAYS = 18;

/** 圆上的一段弧（世界坐标点列） */
function arcPoints(R: number, from: number, to: number, steps = 48): Array<readonly [number, number]> {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [R * Math.cos(a), R * Math.sin(a)] as const;
  });
}

export function createViz() {
  // ── 第一节 ──────────────────────────────────────────────
  let plotA: Plot | null = null;
  let radius = R_FIXED;
  let sliderA: SliderHandle | null = null;
  const readE = { node: null as ReadoutHandle | null };
  const readArea = { node: null as ReadoutHandle | null };
  const readCap = { node: null as ReadoutHandle | null };
  const readFlux = { node: null as ReadoutHandle | null };

  const totalA = TIMER_A.reduce((s, x) => s + x, 0);
  const bA0 = TIMER_A[0] / totalA;
  const bA1 = (TIMER_A[0] + TIMER_A[1]) / totalA;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const local0 = Math.min(1, t / bA0);
    const local1 = Math.min(1, Math.max(0, (t - bA0) / (bA1 - bA0)));
    const local2 = Math.min(1, Math.max(0, (t - bA1) / (1 - bA1)));

    plot.clear();

    // 场线：第一节电荷固定在球心，径向射出
    const rayAlpha = smoothstep(0.05, 0.75, local0);
    const R = radius;
    for (let i = 0; i < N_RAYS; i += 1) {
      const a = (i / N_RAYS) * Math.PI * 2 + 0.13;
      plot.arrow([0.14 * Math.cos(a), 0.14 * Math.sin(a)], [2.55 * Math.cos(a), 2.55 * Math.sin(a)], {
        color: 'var(--bm-chart-line)', width: 1.5, opacity: rayAlpha * 0.62, head: 7,
      });
    }

    // 高斯球面（截面圆）
    plot.circle(0, 0, R, { stroke: 'var(--bm-accent)', width: 2.4 });
    plot.text(0, -R - 0.32, '高斯面 S', { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });

    // 球冠：第二幕张角从 0 张到 ~2 rad，第三幕收到整球 π
    const alpha = t < bA0 ? 0 : t < bA1 ? 0.15 + local1 * 1.95 : 2.1 + local2 * (Math.PI - 2.1);
    if (alpha > 0.02) {
      const a0 = -alpha / 2;
      const a1 = alpha / 2;
      plot.curve(arcPoints(R, a0, a1), { color: 'var(--bm-accent)', width: 6, opacity: 0.95 });
      plot.segment([0, 0], [R * Math.cos(a0), R * Math.sin(a0)], {
        color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 4', opacity: 0.8,
      });
      plot.segment([0, 0], [R * Math.cos(a1), R * Math.sin(a1)], {
        color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 4', opacity: 0.8,
      });
      plot.text(R * 0.5, R * 0.36 + 0.16, `α=${alpha.toFixed(2)}`, {
        anchor: 'start', size: 12, color: 'var(--bm-fg-strong)',
      });
    }

    plot.dot(0, 0, { r: 8, fill: 'var(--bm-chart-dot)', label: '+Q', labelAt: 'bottom' });

    // 一个量一个公式：E·S 恒等于 4π
    const E = fieldMagnitude(R);
    const S = sphereArea(R);
    readE.node?.set(E.toFixed(2));
    readArea.node?.set(S.toFixed(2));
    readCap.node?.set(t < bA0 ? '—' : capFlux(alpha).toFixed(2));
    readFlux.node?.set(t < bA0 ? '—' : (E * S).toFixed(2));
  };

  // ── 第二节 ──────────────────────────────────────────────
  let plotB: Plot | null = null;
  let offset = 2.9;
  let sliderB: SliderHandle | null = null;
  const readInside = { node: null as ReadoutHandle | null };
  const readPair = { node: null as ReadoutHandle | null };
  const readNet = { node: null as ReadoutHandle | null };

  const totalB = TIMER_B.reduce((s, x) => s + x, 0);
  const bB0 = TIMER_B[0] / totalB;
  const bB1 = (TIMER_B[0] + TIMER_B[1]) / totalB;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const local1 = Math.min(1, Math.max(0, (t - bB0) / (bB1 - bB0)));

    // 电荷位置：第一幕在球心，第二幕随 t 滑到面外，之后由滑块接管
    const d = t < bB0 ? 0 : t < bB1 ? 2.9 * local1 : offset;

    plot.clear();
    plot.circle(0, 0, R_FIXED, { stroke: 'var(--bm-accent)', width: 2.4 });

    for (let i = 0; i < N_RAYS; i += 1) {
      const a = (i / N_RAYS) * Math.PI * 2 + 0.13;
      plot.arrow(
        [d + 0.14 * Math.cos(a), 0.14 * Math.sin(a)],
        [d + 2.5 * Math.cos(a), 2.5 * Math.sin(a)],
        { color: 'var(--bm-chart-line)', width: 1.4, opacity: 0.5, head: 7 },
      );
    }

    // 交点：穿出实心、穿入空心 —— 面外时两者成对出现
    const xs = crossings(d, R_FIXED, N_RAYS);
    let outCount = 0;
    let inCount = 0;
    for (const c of xs) {
      if (c.sign > 0) outCount += 1;
      else inCount += 1;
      if (c.sign > 0) {
        plot.dot(c.x, c.y, { r: 4.2, fill: 'var(--bm-chart-dot)' });
      } else {
        plot.circle(c.x, c.y, 4.2, { fill: 'var(--bm-bg-canvas)', stroke: 'var(--bm-chart-outline)', width: 2 });
      }
    }

    plot.dot(d, 0, { r: 8, fill: 'var(--bm-chart-dot)', label: '+Q', labelAt: 'bottom' });
    plot.text(0, -R_FIXED - 0.32, '高斯面 S', { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });

    readInside.node?.set(enclosed(d, R_FIXED) ? '1' : '0');
    readPair.node?.set(`${outCount} 出 / ${inCount} 入`);
    readNet.node?.set(`${((sphereFlux(d, R_FIXED) / FULL_FLUX) * 100).toFixed(0)}%`);
  };

  return lesson(
    {
      title: '球冠上的通量',
      intro: '场强按 $1/R^2$ 衰减，球面面积按 $R^2$ 增长 —— 两者的乘积会怎样？',
      seconds: [...TIMER_A],
      captions: [
        '点电荷的场线径向射出，套一个闭合球面。',
        '球冠通量是 $2\\pi kQ(1-\\cos\\alpha)$，只由张角决定。',
        '张到整球，$\\oint E\\cdot dS=Q/\\varepsilon_0$，与半径无关。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotA = new Plot(host, {
          width: 660, height: 520, xDomain: [-3, 3], yDomain: [-2.6, 2.6],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawA(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderA = slider(host, {
          label: '球面半径 R', min: 0.8, max: 2.4, step: 0.05, value: radius,
          format: (v) => v.toFixed(2),
          onInput(v) {
            radius = v;
            sliderA?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bA1 + (1 - bA1) * 0.4));
          },
        });
        readE.node = readout(host, { label: '面处场强 E', hint: '$E=kQ/R^2$' });
        readArea.node = readout(host, { label: '球面积 S', hint: '$S=4\\pi R^2$' });
        readCap.node = readout(host, { label: '球冠通量' });
        readFlux.node = readout(host, { label: '整球通量 E·S' });
        hint(host, '拖球面半径 R，盯住 E、S 和 E·S 三个读数：谁变、谁不变。');
        card(host, {
          title: 'Gauss 定理',
          body: '闭合面的净通量只由面内电荷决定。',
          formula: '\\oint_S \\mathbf{E}\\cdot d\\mathbf{S}=\\frac{Q_{in}}{\\varepsilon_0}',
        });
      },
      update(t) { drawA(t); },
    },
    {
      title: '电荷在面外',
      intro: '把电荷挪出球面，场线有进有出 —— 净通量还剩多少？',
      seconds: [...TIMER_B],
      captions: [
        '电荷在球心，每条场线只穿出一次。',
        '电荷移出后，场线一进一出、成对抵消。',
        '闭合面的净通量只数面内电荷：$\\Phi=Q_{in}/\\varepsilon_0$。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotB = new Plot(host, {
          width: 660, height: 520, xDomain: [-3.2, 3.2], yDomain: [-2.6, 2.6],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawB(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderB = slider(host, {
          label: '电荷偏移 d', min: 0, max: 2.9, step: 0.05, value: 2.9,
          format: (v) => v.toFixed(2),
          onInput(v) {
            offset = v;
            sliderB?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bB1 + (1 - bB1) * 0.4));
          },
        });
        readInside.node = readout(host, { label: '面内电荷 $Q_{in}$' });
        readPair.node = readout(host, { label: '场线穿越' });
        readNet.node = readout(host, { label: '净通量 / 面内时' });
        hint(host, '拖电荷偏移 d，数一数实心与空心交点是否成对。');
        card(host, {
          title: '结论',
          body: '面外电荷的贡献为零 —— 这正是 Gauss 定理好用的原因。',
          formula: '\\Phi_E=\\frac{Q_{in}}{\\varepsilon_0}',
        });
      },
      update(t) { drawB(t); },
    },
  );
}
