/**
 * 电势与等势面 · 可视化本体
 *
 * 两节：
 *   1. 正交：先画电场线，再叠加等势线；探针沿同一条等势线移动，V 读数不变。
 *   2. 路径无关：从 A 到 B 走直线或绕行，ΔV 与 −∫E·dl 三种读数应当一致。
 *
 * 等势线由 math.ts 的 marching squares 抽取，电场线由欧拉法积分，均预先算好。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { ReadoutHandle, SliderHandle } from '../kit/panel';
import {
  CHARGES,
  contours,
  detourPath,
  field,
  fieldLines,
  lineIntegral,
  onEquipotentialY,
  potential,
  straightPath,
} from './math';
import type { VizContext } from '../types';

const TIMER_A = [3.4, 4.2, 4.4];
const TIMER_B = [3.2, 4.6, 3.6];

const DOMAIN = [[-3.2, 3.2], [-2.6, 2.6]] as const;
const LEVEL = 1.2;
/** 等势线只取几条，避免糊成一片：低、中、高三档 */
const LEVELS = [0.5, 0.8, 1.2, 1.8, 2.6];
const CONTOURS = LEVELS.map((level) => ({ level, segs: contours(level, DOMAIN, 56, 46) }));
/** 每个电荷 12 条电场线，预采样一次 */
const LINES = fieldLines(CHARGES, 12);

const A = [-2.2, -1.4] as const;

function drawPolyline(plot: Plot, pts: readonly (readonly [number, number])[], opts: {
  color: string; width: number; opacity: number; dash?: string;
}): void {
  const d = pts
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${plot.sx(x).toFixed(2)} ${plot.sy(y).toFixed(2)}`)
    .join(' ');
  const node = plot.layer().lastElementChild;
  if (!node) return;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', opts.color);
  path.setAttribute('stroke-width', String(opts.width));
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('opacity', String(opts.opacity));
  if (opts.dash) path.setAttribute('stroke-dasharray', opts.dash);
  node.append(path);
}

export function createViz() {
  // ── 第一节：正交 ─────────────────────────────────────────
  let plotA: Plot | null = null;
  let probeX = 0;
  let sliderA: SliderHandle | null = null;
  const readV = { node: null as ReadoutHandle | null };
  const readE = { node: null as ReadoutHandle | null };

  const totalA = TIMER_A.reduce((s, x) => s + x, 0);
  const bA0 = TIMER_A[0] / totalA;
  const bA1 = (TIMER_A[0] + TIMER_A[1]) / totalA;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    plot.clear();

    const fieldAlpha = smoothstep(0.04, 0.7, Math.min(1, t / bA0));
    const contourAlpha = t < bA0 ? 0 : smoothstep(0, 0.75, Math.min(1, (t - bA0) / (bA1 - bA0)));
    const probeAlpha = t < bA1 ? 0 : smoothstep(0, 0.5, Math.min(1, (t - bA1) / (1 - bA1)));

    // 等势线（虚线）先画，电场线（实线）后画
    for (const { level, segs } of CONTOURS) {
      const a = contourAlpha * (level === LEVEL ? 1 : 0.55);
      if (a < 0.02) continue;
      for (const s of segs) {
        plot.segment([s.x1, s.y1], [s.x2, s.y2], {
          color: level === LEVEL ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
          width: level === LEVEL ? 2 : 1.1,
          dash: '4 4', opacity: a * 0.85,
        });
      }
    }
    for (const line of LINES) {
      drawPolyline(plot, line, { color: 'var(--bm-chart-line)', width: 1.6, opacity: fieldAlpha * 0.5 });
    }

    for (const c of CHARGES) {
      plot.dot(c.x, c.y, { r: 7, fill: 'var(--bm-chart-dot)', label: '+q', labelAt: 'right' });
    }

    // 探针：约束在 V=LEVEL 的同一条等势线上，滑杆只改 x
    if (probeAlpha > 0.02) {
      const px = probeX;
      const py = onEquipotentialY(px, LEVEL);
      const [ex, ey] = field(px, py);
      const m = Math.hypot(ex, ey) || 1;
      // 电场方向（与等势线正交）与等势线切向（旋转 90°）
      plot.arrow([px, py], [px + (0.42 * ex) / m, py + (0.42 * ey) / m], {
        color: 'var(--bm-accent)', width: 2.2, opacity: probeAlpha, head: 9, label: 'E',
      });
      plot.segment(
        [px - (0.3 * ey) / m, py + (0.3 * ex) / m],
        [px + (0.3 * ey) / m, py - (0.3 * ex) / m],
        { color: 'var(--bm-chart-outline)', width: 2.2, opacity: probeAlpha },
      );
      plot.dot(px, py, { r: 5, fill: 'var(--bm-chart-dot)', opacity: probeAlpha, label: 'P', labelAt: 'top' });
      readV.node?.set(potential(px, py).toFixed(3));
      readE.node?.set(m.toFixed(2));
    } else {
      readV.node?.set('—');
      readE.node?.set('—');
    }
  };

  // ── 第二节：路径无关 ─────────────────────────────────────
  let plotB: Plot | null = null;
  let bx = 2.3;
  let sliderB: SliderHandle | null = null;
  const readEnd = { node: null as ReadoutHandle | null };
  const readDV = { node: null as ReadoutHandle | null };
  const readStraight = { node: null as ReadoutHandle | null };
  const readDetour = { node: null as ReadoutHandle | null };

  const totalB = TIMER_B.reduce((s, x) => s + x, 0);
  const bB0 = TIMER_B[0] / totalB;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    plot.clear();

    const B = [bx, 1.6] as const;
    const straight = straightPath(A, B);
    const detour = detourPath(A, B);

    // 底图：淡淡的等势线做参照
    for (const { segs } of CONTOURS) {
      for (const s of segs) {
        plot.segment([s.x1, s.y1], [s.x2, s.y2], {
          color: 'var(--bm-chart-outline)', width: 1, dash: '4 4', opacity: 0.35,
        });
      }
    }
    for (const c of CHARGES) {
      plot.dot(c.x, c.y, { r: 6, fill: 'var(--bm-chart-dot)', label: '+q', labelAt: 'right' });
    }

    // 直线路径：先出现
    const sAlpha = smoothstep(0.02, 0.5, Math.min(1, t / bB0));
    drawPolyline(plot, straight, { color: 'var(--bm-accent)', width: 2.8, opacity: sAlpha });

    // 绕行路径：第二幕起淡入，蓝的深浅区分（不引入新色相）
    const dAlpha = t < bB0 ? 0 : smoothstep(0, 0.55, Math.min(1, (t - bB0) / (1 - bB0)));
    if (dAlpha > 0.02) {
      drawPolyline(plot, detour, { color: 'var(--bm-chart-line)', width: 2.4, opacity: dAlpha * 0.85, dash: '6 5' });
    }

    // 沿两条路径各走一个动点，方便看出「走法不同、终点相同」
    const walk = Math.min(1, Math.max(0, (t - bB0) / (1 - bB0)));
    for (const [path, color, alpha] of [
      [straight, 'var(--bm-accent)', sAlpha],
      [detour, 'var(--bm-chart-line)', dAlpha],
    ] as const) {
      if (alpha < 0.05) continue;
      const idx = Math.min(path.length - 1, Math.floor(walk * (path.length - 1)));
      plot.dot(path[idx][0], path[idx][1], { r: 5, fill: color, opacity: alpha });
    }

    plot.dot(A[0], A[1], { r: 6, fill: 'var(--bm-fg-strong)', label: 'A', labelAt: 'left' });
    plot.dot(B[0], B[1], { r: 6, fill: 'var(--bm-fg-strong)', label: 'B', labelAt: 'right' });

    const dv = potential(B[0], B[1]) - potential(A[0], A[1]);
    readEnd.node?.set(`(${bx.toFixed(2)}, 1.60)`);
    readDV.node?.set(dv.toFixed(3));
    readStraight.node?.set((-lineIntegral(straight)).toFixed(3));
    readDetour.node?.set(dAlpha > 0.02 ? (-lineIntegral(detour)).toFixed(3) : '—');
  };

  return lesson(
    {
      title: '等势线与电场线正交',
      intro: '同一个电场，可以画出两种线：电场线与等势线。它们之间有什么关系？',
      seconds: [...TIMER_A],
      captions: [
        '电场线从正电荷出发，指向电势降低的方向。',
        '虚线是等势线：$V$ 相同的点连成一条线。',
        '沿等势线走，$V$ 不变；$\\mathbf{E}$ 始终垂直于它。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotA = new Plot(host, {
          width: 660, height: 520, xDomain: [-3.2, 3.2], yDomain: [-2.6, 2.6],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawA(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderA = slider(host, {
          label: '探针横坐标 x', min: -1.7, max: 1.7, step: 0.02, value: probeX,
          format: (v) => v.toFixed(2),
          onInput(v) {
            probeX = v;
            sliderA?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bA1 + (1 - bA1) * 0.4));
          },
        });
        readV.node = readout(host, { label: '探针处电势 $V$' });
        readE.node = readout(host, { label: '探针处场强 $|E|$' });
        hint(host, '探针始终待在同一条等势线上，所以 $V$ 读数不会随滑动改变。');
        card(host, {
          title: '正交',
          body: '电场是电势的负梯度，自然垂直于等势面。',
          formula: '\\mathbf{E}=-\\nabla V',
        });
      },
      update(t) { drawA(t); },
    },
    {
      title: '电位差与路径无关',
      intro: '从 A 走到 B，走直线还是绕一大圈，电位差会变吗？',
      seconds: [...TIMER_B],
      captions: [
        '先看直线路径：电位差就是两端电势之差。',
        '再绕一大圈：路径变了，$\\Delta V$ 还是同一个数。',
        '移动终点 B，三条读数依旧彼此相等。',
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
          label: '终点 B 的 x', min: -2.6, max: 2.6, step: 0.02, value: bx,
          format: (v) => v.toFixed(2),
          onInput(v) {
            bx = v;
            sliderB?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bB0 + (1 - bB0) * 0.5));
          },
        });
        readEnd.node = readout(host, { label: '终点 B' });
        readDV.node = readout(host, { label: '$V_B-V_A$' });
        readStraight.node = readout(host, { label: '$-\\int E\\cdot dl$ 直线' });
        readDetour.node = readout(host, { label: '$-\\int E\\cdot dl$ 绕行' });
        hint(host, '静电场是保守场：沿闭合回路一周，$\\oint E\\cdot dl=0$。');
        card(host, {
          title: '电位差',
          body: '只由起终点决定，与路径无关。',
          formula: 'V_B-V_A=-\\int_A^B \\mathbf{E}\\cdot d\\mathbf{l}',
        });
      },
      update(t) { drawB(t); },
    },
  );
}
