/**
 * 矩阵运算与分块
 *
 * 一句话：加法是「同一个方向上的两个像相加」，乘法是「列的线性组合」——
 * 两者都不是逐元素拍脑袋，分块相乘之所以有效，正因为它只是把同一组线性组合
 * 按块写了一遍。
 *
 * 第一节动画：单位圆被 A、B 各送成一个椭圆，(A+B) 的椭圆逐点由两个椭圆相加得到。
 * 第二节交互：拖动 B 的第一列，看 AB 的第一列被 a₁、a₂ 组合出来。
 * 第三节交互：4×4 切成 2×2 的块，换一块 C 看它由哪两块相乘再相加。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE, rgba } from '../kit/tokens';
import { el } from '../svg';
import {
  addMat,
  apply,
  blockProduct,
  circlePoints,
  column,
  combine,
  fromBlocks,
  mat,
  type Mat2,
  type Square,
  type Vec2,
} from './math';

const A = mat(1, 0.5, 0.2, 0.9);
const B = mat(0.6, -0.4, 0.5, 0.8);
const S = addMat(A, B);

const CIRCLE = circlePoints(160);

const SEC1 = [3.0, 3.6, 3.8];
const ENDS1 = timing(SEC1).ends;

const asPoints = (m: Mat2): [number, number][] =>
  CIRCLE.map((v) => {
    const p = apply(m, v);
    return [p.x, p.y];
  });

/* ── 第二节：AB 的第一列 ─────────────────────────────── */
const A2 = mat(1, 0.6, 0.3, 1.2);
const A1 = column(A2, 0);
const A2COL = column(A2, 1);

/* ── 第三节：4×4 分块 ────────────────────────────────── */
const A4: Square = fromBlocks([
  [
    [
      [1, 2],
      [0, 1],
    ],
    [
      [1, 0],
      [1, 1],
    ],
  ],
  [
    [
      [0, 1],
      [2, 0],
    ],
    [
      [1, 1],
      [0, 1],
    ],
  ],
]);

const B4: Square = fromBlocks([
  [
    [
      [1, 0],
      [2, 1],
    ],
    [
      [0, 1],
      [1, 1],
    ],
  ],
  [
    [
      [1, 1],
      [0, 1],
    ],
    [
      [2, 0],
      [1, 1],
    ],
  ],
]);

const BLOCK_LABELS = ['C₁₁', 'C₁₂', 'C₂₁', 'C₂₂'];
const SUB = ['₁', '₂'] as const;

interface GridSpec {
  x: number;
  y: number;
  cell: number;
  values: number[][];
  title?: string;
  /** 高亮的行 / 列（单元格下标） */
  bandRows?: readonly number[];
  bandCols?: readonly number[];
  font?: number;
}

/** 画一个方阵：浅底、细网格线、居中数字，可选高亮行/列与块框 */
function drawGrid(root: SVGGElement, spec: GridSpec): void {
  const { x, y, cell, values } = spec;
  const n = values.length;
  const size = n * cell;
  const font = spec.font ?? 18;
  const g = el('g', {});
  root.append(g);

  g.append(
    el('rect', {
      x,
      y,
      width: size,
      height: size,
      rx: 12,
      fill: 'var(--bm-bg-surface)',
    }),
  );

  // 高亮带：块行 / 块列
  for (const r of spec.bandRows ?? []) {
    g.append(
      el('rect', {
        x,
        y: y + r * cell,
        width: size,
        height: cell,
        fill: 'var(--bm-chart-area)',
      }),
    );
  }
  for (const c of spec.bandCols ?? []) {
    g.append(
      el('rect', {
        x: x + c * cell,
        y,
        width: cell,
        height: size,
        fill: 'var(--bm-chart-area)',
      }),
    );
  }

  // 网格线
  const line = rgba(PALETTE.strong, 0.1);
  for (let k = 1; k < n; k += 1) {
    g.append(el('line', { x1: x + k * cell, y1: y, x2: x + k * cell, y2: y + size, stroke: line }));
    g.append(el('line', { x1: x, y1: y + k * cell, x2: x + size, y2: y + k * cell, stroke: line }));
  }

  // 数字
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const hot =
        (spec.bandRows ?? []).includes(i) && (spec.bandCols ?? []).length > 0
          ? (spec.bandCols ?? []).includes(j)
          : (spec.bandRows ?? []).includes(i);
      const node = el('text', {
        x: x + j * cell + cell / 2,
        y: y + i * cell + cell / 2 + font * 0.36,
        'text-anchor': 'middle',
        'font-size': font,
        fill: hot ? 'var(--bm-fg-strong)' : 'var(--bm-fg-default)',
        'font-weight': hot ? 600 : 400,
      });
      node.textContent = String(values[i][j]);
      g.append(node);
    }
  }

  if (spec.title) {
    const title = el('text', {
      x,
      y: y - 12,
      'text-anchor': 'start',
      'font-size': 14,
      fill: 'var(--bm-fg-muted)',
      'font-weight': 500,
    });
    title.textContent = spec.title;
    g.append(title);
  }
}

export function createViz() {
  let plot: Plot | null = null;

  const drawSum = (t: number): void => {
    const target = plot;
    if (!target) return;
    const { index, local } = phaseOf(t, ENDS1);

    const fadeA = index === 0 ? smoothstep(0, 0.55, local) : 1;
    const fadeB = index === 0 ? smoothstep(0.3, 0.85, local) : 1;
    const fadeS = index === 2 ? smoothstep(0.08, 0.6, local) : 0;
    const sweep = index === 1 ? smoothstep(0.05, 0.95, local) : index >= 2 ? 1 : 0;
    const theta = 0.55 + 1.45 * sweep;

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });

    // 单位圆：被变换的对象
    target.curve(CIRCLE.map((v) => [v.x, v.y] as [number, number]), {
      color: 'var(--bm-fg-a22)',
      width: 1.4,
      dash: '4 5',
    });

    // A、B 各自的像
    target.curve(asPoints(A), {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '6 5',
      opacity: fadeA,
    });
    target.curve(asPoints(B), {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '2 5',
      opacity: fadeB * 0.85,
    });

    // (A+B) 的像：两个像逐点相加
    if (fadeS > 0.01) {
      target.curve(asPoints(S), {
        color: 'var(--bm-chart-line)',
        width: 3,
        opacity: fadeS,
      });
    }

    // 一个方向的三个像，以及平行四边形
    if (index >= 1) {
      const v: Vec2 = { x: Math.cos(theta), y: Math.sin(theta) };
      const av = apply(A, v);
      const bv = apply(B, v);
      const sv = apply(S, v);

      target.segment([av.x, av.y], [sv.x, sv.y], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '4 4',
      });
      target.segment([bv.x, bv.y], [sv.x, sv.y], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '4 4',
      });
      target.arrow([0, 0], [av.x, av.y], { color: 'var(--bm-chart-line)', width: 2.2 });
      target.arrow([0, 0], [bv.x, bv.y], { color: 'var(--bm-chart-outline)', width: 2.2 });
      target.arrow([0, 0], [sv.x, sv.y], { color: 'var(--bm-chart-dot)', width: 2.6 });
      target.text(sv.x + 0.16, sv.y - 0.22, '(A+B)v', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    }
  };

  /* ── 第二节：交互 ─────────────────────────────────── */
  let columnPlot: Plot | null = null;
  const params = { u: 1, v: 0.5 };
  let reads: { x: ReturnType<typeof readout>; y: ReturnType<typeof readout> } | null = null;

  const drawColumn = (): void => {
    const target = columnPlot;
    if (!target) return;
    const p = combine(params.u, A1, params.v, A2COL);

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });

    // 两个基向量 a₁、a₂，以及各自被系数放大后的那一段
    target.arrow([0, 0], [A1.x, A1.y], { color: 'var(--bm-chart-line)', width: 2.2 });
    target.arrow([0, 0], [A2COL.x, A2COL.y], { color: 'var(--bm-chart-outline)', width: 2.2 });
    target.text(A1.x + 0.1, A1.y - 0.18, 'a₁', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });
    target.text(A2COL.x + 0.1, A2COL.y + 0.22, 'a₂', {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-strong)',
    });

    const p1 = combine(params.u, A1, 0, A2COL);
    const p2 = combine(0, A1, params.v, A2COL);
    target.segment([p1.x, p1.y], [p.x, p.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });
    target.segment([p2.x, p2.y], [p.x, p.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });
    target.arrow([0, 0], [p1.x, p1.y], { color: 'var(--bm-chart-line)', width: 1.8, dash: '5 4' });
    target.arrow([0, 0], [p2.x, p2.y], { color: 'var(--bm-chart-outline)', width: 1.8, dash: '5 4' });

    target.arrow([0, 0], [p.x, p.y], { color: 'var(--bm-chart-dot)', width: 3 });
    target.dot(p.x, p.y, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    target.text(p.x + 0.14, p.y - 0.24, 'AB 的第一列', {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-strong)',
    });

    reads?.x.set(p.x.toFixed(2));
    reads?.y.set(p.y.toFixed(2));
  };

  /* ── 第三节：分块拼图 ─────────────────────────────── */
  let blockRoot: SVGGElement | null = null;
  let selected = 0;

  const drawBlocks = (): void => {
    const root = blockRoot;
    if (!root) return;
    root.replaceChildren();

    const i = selected >> 1;
    const j = selected & 1;
    const { terms, sum } = blockProduct(A4, B4, i, j);
    const half = A4.length / 2;

    drawGrid(root, {
      x: 24,
      y: 62,
      cell: 52,
      values: A4,
      title: 'A',
      bandRows: [i * half, i * half + 1],
    });

    // A 的块框要横跨两个块列：先画一次「块行」的整行框
    root.append(
      el('rect', {
        x: 24 + 2,
        y: 62 + i * half * 52 + 2,
        width: 4 * 52 - 4,
        height: half * 52 - 4,
        rx: 8,
        fill: 'none',
        stroke: 'var(--bm-accent)',
        'stroke-width': 2,
        'stroke-dasharray': '6 4',
      }),
    );

    drawGrid(root, {
      x: 292,
      y: 62,
      cell: 52,
      values: B4,
      title: 'B',
      bandCols: [j * half, j * half + 1],
    });
    root.append(
      el('rect', {
        x: 292 + j * half * 52 + 2,
        y: 62 + 2,
        width: half * 52 - 4,
        height: 4 * 52 - 4,
        rx: 8,
        fill: 'none',
        stroke: 'var(--bm-accent)',
        'stroke-width': 2,
        'stroke-dasharray': '6 4',
      }),
    );

    // 下方：A 的块行 × B 的块列 → C 的那一块
    const y = 392;
    const cell = 46;
    drawGrid(root, {
      x: 24,
      y,
      cell,
      values: terms[0],
      title: `A${SUB[i]}${SUB[0]}·B${SUB[0]}${SUB[j]}`,
      font: 17,
    });
    drawGrid(root, {
      x: 168,
      y,
      cell,
      values: terms[1],
      title: `A${SUB[i]}${SUB[1]}·B${SUB[1]}${SUB[j]}`,
      font: 17,
    });

    const plus = el('text', {
      x: 146,
      y: y + cell + 4,
      'text-anchor': 'middle',
      'font-size': 20,
      fill: 'var(--bm-fg-muted)',
    });
    plus.textContent = '+';
    root.append(plus);

    drawGrid(root, {
      x: 292,
      y,
      cell,
      values: sum,
      title: BLOCK_LABELS[selected],
      font: 17,
    });

    const eq = el('text', {
      x: 276,
      y: y + cell + 4,
      'text-anchor': 'middle',
      'font-size': 20,
      fill: 'var(--bm-fg-muted)',
    });
    eq.textContent = '=';
    root.append(eq);
  };

  return lesson(
    {
      title: '加法：逐点相加',
      intro: '矩阵是线性变换。两个矩阵相加，到底在几何上做了什么？',
      seconds: SEC1,
      captions: [
        '同一个单位圆，$A$、$B$ 各自把它送成一个椭圆。',
        '把同一方向的 $Av$ 与 $Bv$ 相加，就得到 $(A+B)v$。',
        '所有方向一起加，得到 $A+B$ 的椭圆。加法逐点进行，不是复合。',
      ],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 580,
          height: 560,
          xDomain: [-2.5, 2.5],
          yDomain: [-2.5, 2.5],
          equal: true,
        });
        drawSum(0);
      },
      mountPanel(host) {
        card(host, {
          title: '三个矩阵',
          body: '两个椭圆逐点相加，得到第三个椭圆 —— 这与「先 $B$ 后 $A$」无关。',
          formula:
            '\\begin{aligned}A&=\\begin{pmatrix}1&0.5\\\\0.2&0.9\\end{pmatrix}\\\\[2pt]B&=\\begin{pmatrix}0.6&-0.4\\\\0.5&0.8\\end{pmatrix}\\end{aligned}',
        });
        readout(host, { label: '加法满足的恒等式', value: '(A+B)v = Av + Bv' });
        hint(host, '复合是乘法 $AB$：先 B 再 A，下一节接着看。');
      },
      update(t) {
        drawSum(t);
      },
    },
    {
      title: '乘法：列的线性组合',
      captions: ['拖动 B 的第一列：AB 的第一列始终是 $a_1$、$a_2$ 的组合。'],
      columns: 1,
      mountFigure(host) {
        columnPlot = new Plot(host, {
          width: 580,
          height: 520,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          equal: true,
        });
        drawColumn();
      },
      mountPanel(host) {
        hint(host, 'B 的第一列是 $(u,v)$，于是 $AB$ 的第一列等于 $u a_1+v a_2$。');
        reads = {
          x: readout(host, { label: '第一列 · 第一行' }),
          y: readout(host, { label: '第一列 · 第二行' }),
        };
        slider(host, {
          label: 'B 的第一列 u',
          min: -1.4,
          max: 1.4,
          step: 0.05,
          value: params.u,
          onInput(value) {
            params.u = value;
            drawColumn();
          },
        });
        slider(host, {
          label: 'B 的第一列 v',
          min: -1.4,
          max: 1.4,
          step: 0.05,
          value: params.v,
          onInput(value) {
            params.v = value;
            drawColumn();
          },
        });
        drawColumn();
      },
    },
    {
      title: '分块乘法拼图',
      captions: ['换一块 C：它只由 A 的一行块与 B 的一列块相乘再相加。'],
      columns: 1,
      mountFigure(host) {
        const blockSvg = el('svg', {
          class: 'viz__plot',
          viewBox: '0 0 560 540',
          role: 'img',
          'aria-label': '分块乘法示意图',
        });
        blockRoot = el('g', {});
        blockSvg.append(blockRoot);
        host.append(blockSvg);
        drawBlocks();
      },
      mountPanel(host) {
        card(host, {
          title: '规则与普通乘法一致',
          body: '把块当成数来乘，只是每个「数」是 2×2 的矩阵。',
          formula: 'C_{ij}=\\sum_k A_{ik}B_{kj}',
        });
        slider(host, {
          label: '看 C 的哪一块',
          min: 0,
          max: 3,
          step: 1,
          value: selected,
          format: (value) => BLOCK_LABELS[value] ?? '',
          onInput(value) {
            selected = value;
            drawBlocks();
          },
        });
        hint(host, '每一块都只用到 $A$ 的一行块、$B$ 的一列块 —— 其余数据完全不参与。');
      },
    },
  );
}
