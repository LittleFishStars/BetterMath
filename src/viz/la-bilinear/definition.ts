/**
 * 双线性函数与度量矩阵
 *
 * 一句话：双线性形式 B(u, v) 对两个变量各是线性的；给定一组基，
 * 它由度量矩阵 A 完全确定，A 的第 (i,j) 元就是 B(eᵢ, eⱼ)。
 *
 * 第一节用动画看「固定一边，另一边就是线性函数」；
 * 第二节拖动两个向量，看 B(u, v) 与度量矩阵的读数如何联动。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { bilinear, leftFunctional, matrixEntry, type Mat2, type Vec2 } from './math';

const PAD = [30, 36, 46, 56] as const;

/** 演示度量矩阵：非对称，能看到左右线性函数不同 */
const A: Mat2 = { a: 1.4, b: 0.7, c: -0.3, d: 1.0 };

const A_SECONDS = [2.8, 3.6, 3.2];
const A_ENDS = timing(A_SECONDS).ends;

const pt = (v: Vec2): [number, number] => [v.x, v.y];

function makeDrag(plot: Plot) {
  let dragging = false;

  const toWorld = (event: PointerEvent): Vec2 => {
    const svg = plot.svg;
    const rect = svg.getBoundingClientRect();
    const vx = ((event.clientX - rect.left) / rect.width) * plot.width;
    const vy = ((event.clientY - rect.top) / rect.height) * plot.height;
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;
    const left = PAD[3];
    const right = plot.width - PAD[1];
    const top = PAD[0];
    const bottom = plot.height - PAD[2];
    return {
      x: x0 + ((vx - left) / (right - left)) * (x1 - x0),
      y: y0 + ((bottom - vy) / (bottom - top)) * (y1 - y0),
    };
  };

  const attach = (pick: (point: Vec2) => boolean, onMove: (point: Vec2) => void): void => {
    const svg = plot.svg;
    svg.style.touchAction = 'none';
    svg.style.cursor = 'grab';
    svg.addEventListener('pointerdown', (event) => {
      const point = toWorld(event);
      if (!pick(point)) return;
      dragging = true;
      svg.setPointerCapture(event.pointerId);
      svg.style.cursor = 'grabbing';
      onMove(point);
    });
    svg.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      onMove(toWorld(event));
    });
    const stop = (): void => {
      dragging = false;
      svg.style.cursor = 'grab';
    };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
  };

  return { attach, toWorld };
}

function clampTo(point: Vec2, plot: Plot): Vec2 {
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  return {
    x: clamp(point.x, x0 + 0.35, x1 - 0.35),
    y: clamp(point.y, y0 + 0.35, y1 - 0.35),
  };
}

export function createViz(): VizDefinition {
  // ── 第一节：固定一边，另一边就是线性函数 ──────────────
  let plotA: Plot | null = null;
  let readB: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, A_ENDS);

    const u: Vec2 = { x: 1.6, y: 0.4 };
    const v: Vec2 = { x: 0.5, y: 1.3 };
    const valAB = bilinear(A, u, v);
    readB?.set(valAB.toFixed(2));

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    // 两个向量
    plot.arrow([0, 0], pt(u), { color: 'var(--bm-chart-line)', width: 2.6, label: 'u' });
    plot.arrow([0, 0], pt(v), { color: 'var(--bm-chart-dot)', width: 2.6, label: 'v' });

    if (index >= 1) {
      const alpha = smoothstep(0.05, 0.5, local);
      // 固定 v，B(·, v) 的等高线：一条直线 B(x, v) = const
      const g = leftFunctional(A, v);
      const glen = Math.hypot(g.x, g.y) || 1;
      const dir = { x: -g.y / glen, y: g.x / glen };
      // 画一条过 u 的等高线
      const val = valAB;
      plot.segment(
        [u.x - dir.x * 2.6, u.y - dir.y * 2.6],
        [u.x + dir.x * 2.6, u.y + dir.y * 2.6],
        {
          color: 'var(--bm-chart-outline)',
          width: 1.6,
          dash: '6 5',
          opacity: alpha,
        },
      );
      // 梯度（法向）
      const gunit = { x: g.x / glen, y: g.y / glen };
      plot.arrow([u.x, u.y], [u.x + gunit.x * 1.2, u.y + gunit.y * 1.2], {
        color: 'var(--bm-accent)',
        width: 2.4,
        opacity: alpha,
        label: 'B(·, v) 的梯度',
      });
      plot.text(u.x + 0.2, u.y - 0.4, `B(u,v)=${val.toFixed(2)}`, {
        size: 12,
        color: 'var(--bm-fg-muted)',
        anchor: 'start',
      });
    }

    // 第二幕：展示度量矩阵
    if (index >= 2) {
      const alpha = smoothstep(0.05, 0.45, local);
      const entries = [
        ['B(e₁,e₁)', matrixEntry(A, 0, 0)],
        ['B(e₁,e₂)', matrixEntry(A, 0, 1)],
        ['B(e₂,e₁)', matrixEntry(A, 1, 0)],
        ['B(e₂,e₂)', matrixEntry(A, 1, 1)],
      ] as const;
      const note = plot.layer();
      note.setAttribute('opacity', String(alpha));
      const positions: Array<[number, number]> = [
        [-2.6, 2.5],
        [1.4, 2.5],
        [-2.6, -1.9],
        [1.4, -1.9],
      ];
      entries.forEach(([name, value], i) => {
        const [x, y] = positions[i];
        const g = plot.layer();
        g.setAttribute('opacity', String(alpha));
        g.append(
          el('text', {
            x: plot.sx(x),
            y: plot.sy(y),
            'text-anchor': 'start',
            class: 'kit-plot__text',
            'font-size': 12,
            fill: 'var(--bm-fg-muted)',
          }),
        );
        (g.lastChild as SVGTextElement).textContent = `${name} = ${value.toFixed(1)}`;
      });
    }
  };

  // ── 第二节：拖两个向量看度量矩阵 ────────────────────
  let plotB: Plot | null = null;
  let uB: Vec2 = { x: 1.5, y: 0.6 };
  let vB: Vec2 = { x: 0.3, y: 1.2 };
  let readsB: { b: ReturnType<typeof readout>; qu: ReturnType<typeof readout> } | null = null;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const value = bilinear(A, uB, vB);
    const q = bilinear(A, uB, uB);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    plot.arrow([0, 0], pt(uB), { color: 'var(--bm-chart-line)', width: 2.8, label: 'u' });
    plot.arrow([0, 0], pt(vB), { color: 'var(--bm-chart-dot)', width: 2.8, label: 'v' });

    // 固定 v 的等高线
    const g = leftFunctional(A, vB);
    const glen = Math.hypot(g.x, g.y) || 1;
    const dir = { x: -g.y / glen, y: g.x / glen };
    plot.segment(
      [uB.x - dir.x * 3.0, uB.y - dir.y * 3.0],
      [uB.x + dir.x * 3.0, uB.y + dir.y * 3.0],
      { color: 'var(--bm-chart-outline)', width: 1.4, dash: '6 5', opacity: 0.6 },
    );

    // 端点手柄
    plot.dot(uB.x, uB.y, { r: 7, fill: 'var(--bm-chart-line)', stroke: 'var(--bm-bg-canvas)' });
    plot.dot(vB.x, vB.y, { r: 7, fill: 'var(--bm-chart-dot)', stroke: 'var(--bm-bg-canvas)' });

    readsB?.b.set(value.toFixed(2));
    readsB?.qu.set(q.toFixed(2));
  };

  return lesson(
    {
      title: '一、双线性：两边各管一边',
      intro: 'B(u,v) 对 u、对 v 各是线性的。固定 v，B(·,v) 就是一个线性函数。',
      seconds: A_SECONDS,
      captions: [
        '两个向量 u、v 进，一个数 B(u,v) 出。',
        '固定 v，$B(\\cdot,v)$ 是一个线性函数：等高线是直线，梯度是 $Av$。',
        '四个数 $B(e_i,e_j)$ 填成度量矩阵，$B(u,v)=u^{\\mathsf T}Av$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          equal: true,
          padding: [...PAD],
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '度量矩阵',
          body: '$B(e_i,e_j)$ 填成矩阵，配对就变成矩阵乘法。',
          formula: 'A=\\begin{pmatrix}B(e_1,e_1) & B(e_1,e_2)\\\\ B(e_2,e_1) & B(e_2,e_2)\\end{pmatrix}',
        });
        readB = readout(host, { label: 'B(u, v)' });
        hint(host, '固定一边，另一边就是线性函数 —— 这是「双线性」名字的由来。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '二、拖动两个向量',
      intro: '度量矩阵 A 固定，拖动 u、v，看 B(u,v) 如何响应。',
      captions: ['拖 u、v 的端点：$B(u,v)=u^{\\mathsf T}Av$ 的读数实时变化。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          equal: true,
          padding: [...PAD],
        });
        const { attach } = makeDrag(plotB);
        attach(
          (point) => {
            const d1 = Math.hypot(point.x - uB.x, point.y - uB.y);
            const d2 = Math.hypot(point.x - vB.x, point.y - vB.y);
            return Math.min(d1, d2) < 1.2;
          },
          (point) => {
            const p = clampTo(point, plotB as Plot);
            const d1 = Math.hypot(p.x - uB.x, p.y - uB.y);
            const d2 = Math.hypot(p.x - vB.x, p.y - vB.y);
            if (d1 <= d2) uB = p;
            else vB = p;
            drawB();
          },
        );
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: '固定矩阵 A',
          body: '矩阵不变，变的是两个向量。',
          formula: 'A=\\begin{pmatrix}1.4 & 0.7\\\\ -0.3 & 1.0\\end{pmatrix}',
        });
        readsB = {
          b: readout(host, { label: 'B(u, v)' }),
          qu: readout(host, { label: 'q(u) = B(u, u)' }),
        };
        hint(host, '$B(u,u)$ 只由矩阵的对称部分决定；反对称部分对它没有贡献。');
        drawB();
      },
      update() {
        drawB();
      },
    },
  );
}
