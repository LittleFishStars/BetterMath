/**
 * 线性变换与它的矩阵
 *
 * 一句话：矩阵的两列就是 e₁、e₂ 的像；一旦知道这两列，线性性
 * 就把整张平面钉死了 —— 网格跟着变形，单位方格变成平行四边形，
 * 面积变成原来的 |det M| 倍。
 *
 * 第一节用动画看「标准基 → 某个矩阵」的连续变形；
 * 第二节把矩阵交给读者：拖两个基向量的端点，看网格、平行四边形
 * 与行列式如何同步变化。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import {
  apply,
  blend,
  determinant,
  fromColumns,
  gridLines,
  orientation,
  unitSquareImage,
  type Mat2,
  type Vec2,
} from './math';

const PAD = [30, 36, 46, 56] as const;

/** 第一节的演示矩阵：两列分别是 e₁、e₂ 的像 */
const DEMO: Mat2 = { a: 1.6, b: 0.5, c: 0.4, d: 1.1 };

const A_SECONDS = [2.6, 3.8, 3.4];
const A_ENDS = timing(A_SECONDS).ends;

const pt = (v: Vec2): [number, number] => [v.x, v.y];

/** 平面拖动：把指针位置换算成世界坐标 */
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
  // ── 第一节：标准基 → 矩阵的连续变形 ──────────────────
  let plotA: Plot | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, A_ENDS);

    // 第一幕是单位阵（不动的网格），第二幕连续拉成 DEMO，之后保持
    const p = index === 0 ? 0 : index === 1 ? smoothstep(0, 0.85, local) : 1;
    const m = blend(DEMO, p);

    const place = (v: Vec2): [number, number] => pt(apply(m, v));

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 原网格（灰色参照，静止）
    const GRID = 3;
    const refGrid = gridLines(GRID);
    for (const [a, b] of refGrid) {
      plot.segment(pt(a), pt(b), {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.16,
      });
    }

    // 像网格（蓝色）：随矩阵一起变形
    const gridAlpha = 0.25 + 0.55 * p;
    for (const [a, b] of refGrid) {
      plot.segment(place(a), place(b), {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: gridAlpha,
      });
    }

    // 标准基向量 e₁、e₂ 及其像（第二幕起逐渐显示像）
    const baseAlpha = index === 0 ? smoothstep(0.05, 0.5, local) : 1;
    plot.arrow([0, 0], pt(apply(m, { x: 1, y: 0 })), {
      color: 'var(--bm-chart-line)',
      width: 2.6,
      opacity: baseAlpha,
      label: index >= 2 ? 'T(e₁)' : 'e₁',
    });
    plot.arrow([0, 0], pt(apply(m, { x: 0, y: 1 })), {
      color: 'var(--bm-chart-dot)',
      width: 2.6,
      opacity: baseAlpha,
      label: index >= 2 ? 'T(e₂)' : 'e₂',
    });

    // 单位方格的像：平行四边形（第二幕起显示，第三幕高亮 + 标注面积）
    if (index >= 1) {
      const square = unitSquareImage(m);
      const alpha = index === 1 ? smoothstep(0.3, 0.7, local) : 1;
      const corners = square.map((v) => `${plot.sx(v.x).toFixed(2)},${plot.sy(v.y).toFixed(2)}`).join(' ');
      const layer = plot.layer();
      const poly = el('polygon', {
        points: corners,
        fill: 'var(--bm-chart-area)',
        opacity: alpha * 0.85,
      });
      layer.append(poly);
      poly.setAttribute('stroke', 'var(--bm-chart-outline)');
      poly.setAttribute('stroke-width', '1.6');
      poly.setAttribute('stroke-opacity', String(alpha));
      poly.setAttribute('stroke-dasharray', '4 3');
    }

    // 第三幕：标注面积 = |det|
    if (index === 2) {
      const alpha = smoothstep(0.1, 0.5, local);
      const det = determinant(DEMO);
      const center = apply(m, { x: 0.5, y: 0.5 });
      plot.text(center.x, center.y, `面积 = |det M| = ${Math.abs(det).toFixed(2)}`, {
        size: 14,
        color: 'var(--bm-fg-strong)',
        anchor: 'middle',
      });
      // 面积数值的淡入
      const note = plot.layer();
      note.setAttribute('opacity', String(alpha));
    }
  };

  // ── 第二节：拖基向量看矩阵 ──────────────────────────
  let plotB: Plot | null = null;
  let col1: Vec2 = { x: 1.6, y: 0.5 };
  let col2: Vec2 = { x: 0.4, y: 1.1 };
  let readsB: {
    det: ReturnType<typeof readout>;
    trace: ReturnType<typeof readout>;
    orient: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const m = fromColumns(col1, col2);
    const det = determinant(m);
    const place = (v: Vec2): [number, number] => pt(apply(m, v));

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 参照网格（静止）
    for (const [a, b] of gridLines(3)) {
      plot.segment(pt(a), pt(b), {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.14,
      });
    }

    // 像网格
    for (const [a, b] of gridLines(3)) {
      plot.segment(place(a), place(b), {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.6,
      });
    }

    // 两个基向量（矩阵的两列）
    plot.arrow([0, 0], pt(col1), {
      color: 'var(--bm-chart-line)',
      width: 2.8,
      label: 'T(e₁)',
    });
    plot.arrow([0, 0], pt(col2), {
      color: 'var(--bm-chart-dot)',
      width: 2.8,
      label: 'T(e₂)',
    });

    // 单位方格像 = 平行四边形
    const square = unitSquareImage(m);
    const corners = square.map((v) => `${plot.sx(v.x).toFixed(2)},${plot.sy(v.y).toFixed(2)}`).join(' ');
    const layer = plot.layer();
    const poly = el('polygon', {
      points: corners,
      fill: 'var(--bm-chart-area)',
      opacity: 0.8,
    });
    layer.append(poly);

    // 端点手柄
    const handle = (v: Vec2, color: string): void => {
      plot.dot(v.x, v.y, { r: 7, fill: color, stroke: 'var(--bm-bg-canvas)' });
    };
    handle(col1, 'var(--bm-chart-line)');
    handle(col2, 'var(--bm-chart-dot)');

    const orient = orientation(m);
    const orientText = orient === 'preserve' ? '保向' : orient === 'flip' ? '反手' : '退化';
    readsB?.det.set(det.toFixed(2));
    readsB?.trace.set((m.a + m.d).toFixed(2));
    readsB?.orient.set(`${orientText}${orient === 'collapse' ? '' : ''}`);
  };

  return lesson(
    {
      title: '一、矩阵是怎么动起来的',
      intro: '矩阵的两列就是 e₁、e₂ 的像。看标准基怎么把整张网格一起拖走。',
      seconds: A_SECONDS,
      captions: [
        '先看不动的情形：单位阵把每个向量送到它自己。',
        '换成矩阵 M，网格跟着变形 —— 每个格子的四条边仍是直线，且保持平行。',
        '单位方格变成平行四边形，它的面积正是行列式的绝对值 $|\\det M|$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-3.4, 3.4],
          yDomain: [-3.4, 3.4],
          equal: true,
          padding: [...PAD],
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '这个矩阵',
          body: '第一列是 $T(e_1)$，第二列是 $T(e_2)$。线性性把它们钉死。',
          formula: 'M=\\begin{pmatrix}1.6 & 0.5\\\\ 0.4 & 1.1\\end{pmatrix}',
        });
        readout(host, { label: 'det M', value: '1.56' });
        hint(host, '平行四边形的面积是 $|\\det M|$ 倍；行列式为负时平面会翻个面。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '二、拖两个基向量',
      intro: '矩阵的两列完全由 e₁、e₂ 的像决定。拖动它们，看整个平面如何响应。',
      captions: ['拖 $T(e_1)$、$T(e_2)$ 的端点：网格、平行四边形与行列式同步变化。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-3.4, 3.4],
          yDomain: [-3.4, 3.4],
          equal: true,
          padding: [...PAD],
        });
        const { attach } = makeDrag(plotB);
        attach(
          (point) => {
            const d1 = Math.hypot(point.x - col1.x, point.y - col1.y);
            const d2 = Math.hypot(point.x - col2.x, point.y - col2.y);
            return Math.min(d1, d2) < 1.2;
          },
          (point) => {
            const p = clampTo(point, plotB as Plot);
            const d1 = Math.hypot(p.x - col1.x, p.y - col1.y);
            const d2 = Math.hypot(p.x - col2.x, p.y - col2.y);
            if (d1 <= d2) col1 = p;
            else col2 = p;
            drawB();
          },
        );
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: '两列就是矩阵',
          body: '$M=(T(e_1)\\ \\ T(e_2))$：两列放好，矩阵就确定了。',
          formula: 'M=\\begin{pmatrix}T(e_1) & T(e_2)\\end{pmatrix}',
        });
        readsB = {
          det: readout(host, { label: 'det M' }),
          trace: readout(host, { label: 'trace M' }),
          orient: readout(host, { label: '定向' }),
        };
        hint(host, '把两个基向量拖到同一条直线上，行列式归零 —— 平面被压扁。');
        drawB();
      },
      update() {
        drawB();
      },
    },
  );
}
