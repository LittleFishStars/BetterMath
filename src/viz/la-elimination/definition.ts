/**
 * 消元法与阶梯形
 *
 * 一句话：高斯消元就是用主元行把下面清零，一列一列地把矩阵推成阶梯形。
 *
 * 第一节（4 幕动画）：增广矩阵 → 消第一列 → 消第二列 → 回代。
 * 第二节（交互）：拖动 a₁₁，看主元接近 0 时算法如何换行，秩如何变化。
 */
import { clamp, fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { blendMatrix, det3, eliminate, opLabel, solveUpper, type Matrix } from './math';

const A_BASE: Matrix = [
  [1, 2, 1],
  [2, 5, 3],
  [1, 3, 4],
];
const B_BASE = [4, 9, 11];

const ELIM = eliminate(A_BASE, B_BASE, 'first');
const FINAL = ELIM.states[ELIM.states.length - 1];
const SOLUTION = solveUpper(FINAL) ?? [0, 0, 0];

const VIEW_W = 760;
const VIEW_H = 440;
const CW = 52;
const CH = 44;

const TIMER = timing([2.6, 4.4, 3.4, 3.6]);
const ENDS = TIMER.ends;

function text(
  g: SVGGElement,
  x: number,
  y: number,
  content: string,
  options: {
    size?: number;
    fill?: string;
    anchor?: 'start' | 'middle' | 'end';
    weight?: number;
    opacity?: number;
  } = {},
): void {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'start',
    'font-size': options.size ?? 14,
    'font-weight': options.weight ?? 400,
    fill: options.fill ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  node.textContent = content;
  g.append(node);
}

interface GridOptions {
  /** 高亮的行与透明度 */
  rowHighlight?: Array<{ row: number; alpha: number }>;
  /** 主元位置（画圈） */
  pivots?: Array<{ row: number; col: number }>;
  /** 是否在第 3 列前画增广竖线 */
  augmented?: boolean;
  opacity?: number;
}

function drawGrid(
  g: SVGGElement,
  rows: Matrix,
  x: number,
  y: number,
  options: GridOptions = {},
): void {
  const cols = rows[0].length;
  const width = cols * CW;
  const height = rows.length * CH;
  const alpha = options.opacity ?? 1;

  if (options.rowHighlight) {
    for (const item of options.rowHighlight) {
      if (item.alpha < 0.02) continue;
      g.append(
        el('rect', {
          x: x - 8,
          y: y + item.row * CH + 2,
          width: width + 16,
          height: CH - 4,
          rx: 10,
          fill: 'var(--bm-chart-fill)',
          opacity: item.alpha,
        }),
      );
    }
  }

  g.append(
    el('path', {
      d: `M ${x - 9} ${y - 10} H ${x} V ${height + y + 10} H ${x - 9}`,
      fill: 'none',
      stroke: 'var(--bm-fg-a30)',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: alpha,
    }),
  );
  g.append(
    el('path', {
      d: `M ${x + width + 9} ${y - 10} H ${x + width} V ${height + y + 10} H ${x + width + 9}`,
      fill: 'none',
      stroke: 'var(--bm-fg-a30)',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: alpha,
    }),
  );

  if (options.augmented) {
    g.append(
      el('line', {
        x1: x + (cols - 1) * CW,
        y1: y - 6,
        x2: x + (cols - 1) * CW,
        y2: y + height + 6,
        stroke: 'var(--bm-chart-tick)',
        'stroke-width': 1.2,
        'stroke-dasharray': '4 5',
        opacity: alpha,
      }),
    );
  }

  rows.forEach((row, r) => {
    row.forEach((value, c) => {
      text(g, x + c * CW + CW / 2, y + r * CH + CH / 2 + 7, fmt(value, 2), {
        size: 19,
        weight: 500,
        anchor: 'middle',
        fill: value === 0 ? 'var(--bm-fg-muted)' : 'var(--bm-fg-strong)',
        opacity: alpha,
      });
    });
  });

  if (options.pivots) {
    for (const pivot of options.pivots) {
      g.append(
        el('ellipse', {
          cx: x + pivot.col * CW + CW / 2,
          cy: y + pivot.row * CH + CH / 2,
          rx: CW / 2 - 5,
          ry: CH / 2 - 5,
          fill: 'none',
          stroke: 'var(--bm-accent)',
          'stroke-width': 2,
          opacity: alpha,
        }),
      );
    }
  }
}

export function createViz(): VizDefinition {
  let root: SVGGElement | null = null;
  let detOut: ReturnType<typeof readout> | null = null;

  /** 每一步消元的进度（0..1），用来在 before / after 之间插值 */
  const progressAt = (t: number): number[] => {
    const { index, local } = phaseOf(t, ENDS);
    if (index === 0) return [0, 0, 0];
    if (index === 1) {
      return [clamp((local - 0.08) / 0.36, 0, 1), clamp((local - 0.5) / 0.4, 0, 1), 0];
    }
    if (index === 2) return [1, 1, smoothstep(0.1, 0.58, local)];
    return [1, 1, 1];
  };

  const drawPartOne = (t: number): void => {
    const g = root;
    if (!g) return;
    g.replaceChildren();

    const { index, local } = phaseOf(t, ENDS);
    const progress = progressAt(t);
    let matrix = ELIM.states[0];
    ELIM.steps.forEach((step, k) => {
      matrix = blendMatrix(matrix, step.after, progress[k] ?? 0);
    });

    // 正在执行的那一步
    let active = -1;
    progress.forEach((value, k) => {
      if (value > 0.01 && value < 0.99) active = k;
    });
    if (active < 0) {
      if (index >= 2) active = 2;
      else if (index === 1) active = 1;
    }

    const highlight: Array<{ row: number; alpha: number }> = [];
    const pivots: Array<{ row: number; col: number }> = [];
    if (active >= 0) {
      const step = ELIM.steps[active];
      const pulse = Math.sin(Math.PI * clamp(progress[active] ?? 1, 0, 1));
      highlight.push({ row: step.target, alpha: 0.35 + 0.5 * pulse });
      highlight.push({ row: step.source, alpha: 0.22 + 0.4 * pulse });
      pivots.push({ row: step.source, col: step.col });
    } else if (index >= 3) {
      ELIM.pivotCols.forEach((col, row) => pivots.push({ row, col }));
    }

    drawGrid(g, matrix, 56, 120, { rowHighlight: highlight, pivots, augmented: true });

    text(g, 56, 96, index >= 3 ? '行阶梯形（上三角）' : '增广矩阵 [ A | b ]', {
      size: 12,
      fill: 'var(--bm-fg-muted)',
    });

    if (index < 3) {
      const step = active >= 0 ? ELIM.steps[active] : null;
      text(g, 336, 136, step ? opLabel(step) : '主元在左上角', {
        size: 19,
        weight: 500,
        fill: step ? 'var(--bm-accent)' : 'var(--bm-fg-strong)',
      });
      const note =
        index === 0
          ? '第 1 列的主元是 a₁₁ = 1。'
          : step?.kind === 'swap'
            ? '主元为 0，先换一行。'
            : `用第 ${(step?.source ?? 0) + 1} 行把第 ${(step?.col ?? 0) + 1} 列下面清零。`;
      text(g, 336, 164, note, { size: 13, fill: 'var(--bm-fg-muted)' });
      if (step && step.kind === 'eliminate') {
        text(g, 336, 194, `倍数 = ${fmt(step.multiplier, 2)}`, {
          size: 12,
          fill: 'var(--bm-fg-muted)',
        });
      }
    } else {
      const lines = [
        `z = ${fmt(FINAL[2][3], 2)} / ${fmt(FINAL[2][2], 2)} = ${fmt(SOLUTION[2], 2)}`,
        `y = ${fmt(FINAL[1][3], 2)} − ${fmt(FINAL[1][2], 2)}·${fmt(SOLUTION[2], 2)} = ${fmt(SOLUTION[1], 2)}`,
        `x = ${fmt(FINAL[0][3], 2)} − ${fmt(FINAL[0][1], 2)}·(${fmt(SOLUTION[1], 2)}) − ${fmt(FINAL[0][2], 2)}·${fmt(SOLUTION[2], 2)} = ${fmt(SOLUTION[0], 2)}`,
      ];
      const alphas = lines.map((_, k) => smoothstep(0.1 + 0.18 * k, 0.28 + 0.18 * k, local));
      text(g, 336, 136, '回代', { size: 19, weight: 500, fill: 'var(--bm-accent)' });
      lines.forEach((line, k) => {
        text(g, 336, 178 + k * 32, line, {
          size: 16,
          fill: 'var(--bm-fg-strong)',
          opacity: alphas[k] ?? 0,
        });
      });
      const done = smoothstep(0.72, 0.88, local);
      text(g, 336, 300, `解 (x, y, z) = (${fmt(SOLUTION[0], 2)}, ${fmt(SOLUTION[1], 2)}, ${fmt(SOLUTION[2], 2)})`, {
        size: 16,
        weight: 600,
        fill: 'var(--bm-accent)',
        opacity: done,
      });
    }

    detOut?.set(`det A = ${fmt(det3(A_BASE), 2)}`);
  };

  // ── 第二节：主元为 0 怎么办 ─────────────────────────────
  let pivotRoot: SVGGElement | null = null;
  let rankOut: ReturnType<typeof readout> | null = null;
  let detOut2: ReturnType<typeof readout> | null = null;
  let swapOut: ReturnType<typeof readout> | null = null;
  let pivotValue = 0;

  const matrixAt = (t: number): Matrix => [
    [t, 1, 0],
    [1, 1, 1],
    [0, 1, 2],
  ];

  const drawPartTwo = (): void => {
    const g = pivotRoot;
    if (!g) return;
    g.replaceChildren();

    const A = matrixAt(pivotValue);
    const result = eliminate(A, [0, 0, 0], 'max');
    const echelon = result.states[result.states.length - 1];
    const pivots = result.pivotCols.map((col, row) => ({ row, col }));

    drawGrid(g, A, 54, 132, {});
    text(g, 54, 108, `A（a₁₁ = ${fmt(pivotValue, 1)}）`, { size: 12, fill: 'var(--bm-fg-muted)' });

    g.append(
      el('path', {
        d: 'M 258 198 L 300 198 M 292 190 L 300 198 L 292 206',
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );
    text(g, 279, 184, '消元', { size: 12, anchor: 'middle', fill: 'var(--bm-fg-muted)' });

    drawGrid(g, echelon, 348, 132, { pivots });
    text(g, 348, 108, '行阶梯形', { size: 12, fill: 'var(--bm-fg-muted)' });

    const ops = result.steps
      .slice(0, 4)
      .map((step) => opLabel(step))
      .join('；');
    text(g, 54, 310, ops || '已经就是阶梯形，不需要消元', {
      size: 12,
      fill: 'var(--bm-fg-muted)',
    });

    text(g, 54, 348, `主元：${result.pivotCols.map((col) => `第 ${col + 1} 列`).join('、')}`, {
      size: 13,
      fill: 'var(--bm-fg-default)',
    });
    text(g, 54, 378, `rank A = ${result.rank}`, {
      size: 18,
      weight: 600,
      fill: 'var(--bm-accent)',
    });

    rankOut?.set(`${result.rank}`);
    detOut2?.set(`${fmt(det3(A), 2)}`);
    swapOut?.set(result.swapped ? '是' : '否');
  };

  return lesson(
    {
      title: '一、一列一列地清零',
      intro: '方程组不必硬解：把增广矩阵化成阶梯形，解就会自己浮出来。',
      seconds: [2.6, 4.4, 3.4, 3.6],
      captions: [
        '把方程组写成增广矩阵，主元是左上角的 $1$。',
        '用第 1 行清掉第 1 列下面：$R_2-2R_1$、$R_3-R_1$。',
        '再用第 2 行清掉第 2 列下面：$R_3-R_2$，矩阵变成上三角。',
        '回代：$z=3$，$y=-2$，$x=5$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '高斯消元把增广矩阵化成阶梯形',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        drawPartOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '方程组',
          body: '每做一次行变换，解集不变 —— 变的只是矩阵的样子。',
          formula: '\\begin{cases}x+2y+z=4\\\\ 2x+5y+3z=9\\\\ x+3y+4z=11\\end{cases}',
        });
        detOut = readout(host, { label: '系数矩阵 det A', value: '2' });
        hint(host, '行变换有三种：换行、某行乘非零数、某行加上另一行的倍数。');
      },
      update(t) {
        drawPartOne(t);
      },
    },
    {
      title: '二、主元为 0 时先换行',
      captions: ['拖 $a_{11}$：主元接近 0 时，消元必须先换一行。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '主元选择与行阶梯形',
        });
        pivotRoot = el('g', {});
        svg.append(pivotRoot);
        host.append(svg);
        drawPartTwo();
      },
      mountPanel(host) {
        slider(host, {
          label: 'a₁₁',
          min: -1,
          max: 3,
          step: 0.1,
          value: pivotValue,
          format: (value) => fmt(value, 1),
          onInput(value) {
            pivotValue = Number(value.toFixed(1));
            drawPartTwo();
          },
        });
        swapOut = readout(host, { label: '这次需要换行吗', value: '是' });
        rankOut = readout(host, { label: 'rank A', value: '3' });
        detOut2 = readout(host, { label: 'det A', value: '-2' });
        hint(host, '取该列绝对值最大的行当主元（部分主元法），可以避免除以接近 0 的数。');
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}
