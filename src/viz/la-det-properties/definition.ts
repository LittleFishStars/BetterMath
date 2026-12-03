/**
 * 行列式的性质与展开
 *
 * 一句话：三阶行列式可以沿任意一行摊成三个「元素 × 代数余子式」。
 *
 * 第一节（3 幕动画）：
 *   ① 划掉第 1 行与第 j 列，依次露出三个 2 阶余子式；
 *   ② 带上 (−1)^{i+j} 的符号相加，得到 det = −2；
 *   ③ 换成第 2 行展开，结果一样 —— 而且 a₂₁ = 0 那一项自动消失。
 * 第二节（交互）：第三行三个元素各给一条滑杆，行列式是三条贡献之和。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { expansion, type ExpansionTerm, type Matrix } from './math';

const A_BASE: Matrix = [
  [1, 2, 3],
  [0, 1, 4],
  [2, 3, 0],
];

const VIEW_W = 760;
const VIEW_H = 440;

const BIG = { x: 48, y: 104, cw: 54, ch: 44 };
const MINOR = { cw: 42, ch: 36 };
const PANE_X = [330, 470, 610];
const PANE_Y = 118;

const TIMER = timing([3.6, 3.2, 3.4]);
const ENDS = TIMER.ends;

const SUB = ['₀', '₁', '₂', '₃'];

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

/** 方括号 */
function brackets(g: SVGGElement, x: number, y: number, w: number, h: number, color: string): void {
  const tick = 8;
  g.append(
    el('path', {
      d: `M ${x - tick} ${y - 8} H ${x} V ${y + h + 8} H ${x - tick}`,
      fill: 'none',
      stroke: color,
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  );
  g.append(
    el('path', {
      d: `M ${x + w + tick} ${y - 8} H ${x + w} V ${y + h + 8} H ${x + w + tick}`,
      fill: 'none',
      stroke: color,
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  );
}

interface BigMatrixOptions {
  rowBand?: number;
  colBand?: number;
  bandAlpha?: number;
  /** 划掉之后剩下的 2×2 区域 */
  rest?: { rows: number[]; cols: number[]; alpha: number };
  opacity?: number;
  emphRow?: number;
}

/** 主矩阵：行/列遮罩 + 剩余子块高亮 */
function drawBigMatrix(g: SVGGElement, rows: Matrix, options: BigMatrixOptions = {}): void {
  const { x, y, cw, ch } = BIG;
  const width = 3 * cw;
  const height = 3 * ch;
  const alpha = options.opacity ?? 1;

  if (options.rest && options.rest.alpha > 0.01) {
    const rest = options.rest;
    const colStart = Math.min(...rest.cols);
    const rowStart = Math.min(...rest.rows);
    g.append(
      el('rect', {
        x: x + colStart * cw + 3,
        y: y + rowStart * ch + 3,
        width: 2 * cw - 6,
        height: 2 * ch - 6,
        rx: 10,
        fill: 'var(--bm-chart-fill)',
        opacity: rest.alpha,
      }),
    );
  }

  if (options.bandAlpha && options.bandAlpha > 0.01) {
    const bandFill = 'var(--bm-brand-a14)';
    if (options.rowBand !== undefined) {
      g.append(
        el('rect', {
          x: x - 6,
          y: y + options.rowBand * ch,
          width: width + 12,
          height: ch,
          fill: bandFill,
          opacity: options.bandAlpha,
        }),
      );
    }
    if (options.colBand !== undefined) {
      g.append(
        el('rect', {
          x: x + options.colBand * cw,
          y: y - 6,
          width: cw,
          height: height + 12,
          fill: bandFill,
          opacity: options.bandAlpha,
        }),
      );
    }
  }

  brackets(g, x, y, width, height, 'var(--bm-fg-a30)');

  rows.forEach((row, r) => {
    row.forEach((value, c) => {
      text(g, x + c * cw + cw / 2, y + r * ch + ch / 2 + 7, String(value), {
        size: 20,
        weight: options.emphRow === r ? 600 : 500,
        anchor: 'middle',
        fill: value === 0 ? 'var(--bm-fg-muted)' : 'var(--bm-fg-strong)',
        opacity: alpha,
      });
    });
  });
}

/** 一个 2 阶余子式的小方块 */
function drawMinorPane(
  g: SVGGElement,
  term: ExpansionTerm,
  x: number,
  y: number,
  alpha: number,
  focused: number,
): void {
  if (alpha < 0.01) return;
  const width = 2 * MINOR.cw;
  const height = 2 * MINOR.ch;

  if (focused > 0.01) {
    g.append(
      el('rect', {
        x: x - 8,
        y: y - 8,
        width: width + 16,
        height: height + 16,
        rx: 12,
        fill: 'var(--bm-chart-fill)',
        opacity: focused,
      }),
    );
  }

  brackets(g, x, y, width, height, 'var(--bm-fg-a30)');
  term.minor.forEach((row, r) => {
    row.forEach((value, c) => {
      text(g, x + c * MINOR.cw + MINOR.cw / 2, y + r * MINOR.ch + MINOR.ch / 2 + 6, String(value), {
        size: 16,
        weight: 500,
        anchor: 'middle',
        fill: 'var(--bm-fg-strong)',
        opacity: alpha,
      });
    });
  });

  const label = `M${SUB[term.row + 1]}${SUB[term.col + 1]}`;
  text(g, x + width / 2, y - 18, label, {
    size: 13,
    anchor: 'middle',
    fill: 'var(--bm-fg-muted)',
    opacity: alpha,
  });
  text(g, x + width / 2, y + height + 26, `= ${term.minorDet}`, {
    size: 14,
    anchor: 'middle',
    fill: 'var(--bm-fg-strong)',
    opacity: alpha,
  });
  text(g, x + width / 2, y + height + 46, `C = ${term.cofactor}`, {
    size: 12,
    anchor: 'middle',
    fill: 'var(--bm-accent)',
    opacity: alpha,
  });
}

export function createViz(): VizDefinition {
  let root: SVGGElement | null = null;
  let detOut: ReturnType<typeof readout> | null = null;

  const drawPartOne = (t: number): void => {
    const g = root;
    if (!g) return;
    g.replaceChildren();

    const { index, local } = phaseOf(t, ENDS);

    // 幕一：扫过三个余子式
    if (index === 0) {
      const centers = [0.12, 0.5, 0.88];
      const focus = centers.map((center) => clamp(1 - Math.abs(local - center) / 0.26, 0, 1));
      let best = 0;
      focus.forEach((value, i) => {
        if (value > focus[best]) best = i;
      });
      const terms = expansion(A_BASE, 0);
      const focusAlpha = focus[best];

      drawBigMatrix(g, A_BASE, {
        rowBand: 0,
        colBand: best,
        bandAlpha: focusAlpha,
        rest: {
          rows: [1, 2],
          cols: [0, 1, 2].filter((c) => c !== best),
          alpha: focusAlpha * 0.9,
        },
      });

      terms.forEach((term, j) => {
        const alpha = 0.55 + 0.45 * focus[j];
        drawMinorPane(g, term, PANE_X[j], PANE_Y, alpha, focus[j]);
      });

      text(g, BIG.x, BIG.y + 3 * BIG.ch + 56, '划掉第 1 行与第 j 列，剩下 2 阶行列式', {
        size: 12,
        fill: 'var(--bm-fg-muted)',
      });
      detOut?.set(`M₁${SUB[best + 1]} = ${terms[best].minorDet}`);
      return;
    }

    // 幕二 / 幕三：两项相加
    const row = index === 1 ? 0 : 1;
    const terms = expansion(A_BASE, row);
    const appear =
      index === 1
        ? terms.map((_, j) => smoothstep(0.16 + 0.2 * j, 0.34 + 0.2 * j, local))
        : terms.map(() => smoothstep(0.02, 0.2, local));
    const sumAlpha = index === 1 ? smoothstep(0.72, 0.9, local) : smoothstep(0.5, 0.68, local);
    const sceneAlpha = index === 2 ? smoothstep(0, 0.22, local) : 1;

    drawBigMatrix(g, A_BASE, {
      rowBand: row,
      bandAlpha: 0.9 * sceneAlpha,
      rest: { rows: [0, 1, 2].filter((r) => r !== row), cols: [0, 1, 2], alpha: 0.5 * sceneAlpha },
      opacity: sceneAlpha,
    });

    terms.forEach((term, j) => {
      drawMinorPane(g, term, PANE_X[j], PANE_Y, appear[j] ?? 0, 0);
    });

    const head = `det A = a${SUB[row + 1]}${SUB[1]}C${SUB[row + 1]}${SUB[1]} + a${SUB[row + 1]}${SUB[2]}C${SUB[row + 1]}${SUB[2]} + a${SUB[row + 1]}${SUB[3]}C${SUB[row + 1]}${SUB[3]}`;
    text(g, BIG.x, 322, head, { size: 14, fill: 'var(--bm-fg-default)', opacity: sceneAlpha });

    const total = terms.reduce((sum, term) => sum + term.contribution, 0);

    // 逐项淡入：把整行拆成四段文字，各自带透明度
    let cursor = BIG.x + 4;
    const segments: Array<{ content: string; alpha: number }> = [
      { content: '= ', alpha: appear[0] ?? 0 },
      { content: `${terms[0].entry}·(${terms[0].cofactor})`, alpha: appear[0] ?? 0 },
      { content: ' + ', alpha: appear[1] ?? 0 },
      { content: `${terms[1].entry}·(${terms[1].cofactor})`, alpha: appear[1] ?? 0 },
      { content: ' + ', alpha: appear[2] ?? 0 },
      { content: `${terms[2].entry}·(${terms[2].cofactor})`, alpha: appear[2] ?? 0 },
      { content: ` = ${total}`, alpha: sumAlpha },
    ];
    for (const segment of segments) {
      if (segment.alpha < 0.01) {
        cursor += segment.content.length * 8.2;
        continue;
      }
      text(g, cursor, 360, segment.content, {
        size: 17,
        fill: segment.content.startsWith(' =') ? 'var(--bm-accent)' : 'var(--bm-fg-strong)',
        weight: segment.content.startsWith(' =') ? 600 : 500,
        opacity: segment.alpha,
      });
      cursor += segment.content.length * 8.2;
    }

    if (index === 2 && sumAlpha > 0.4) {
      text(g, BIG.x, 396, `按第 2 行展开，结果仍是 ${total}`, {
        size: 13,
        fill: 'var(--bm-fg-muted)',
        opacity: (sumAlpha - 0.4) / 0.6,
      });
    }
    detOut?.set(`det A = ${total}`);
  };

  // ── 第二节：第三行是线性的 ──────────────────────────────
  let barRoot: SVGGElement | null = null;
  let barDet: ReturnType<typeof readout> | null = null;
  const rowValues = { a31: 2, a32: 3, a33: 0 };

  const ZERO_X = 512;
  const UNIT = 7.6; // 每个单位在屏幕上的像素

  const drawPartTwo = (): void => {
    const g = barRoot;
    if (!g) return;
    g.replaceChildren();

    const rows: Matrix = [
      [1, 2, 3],
      [0, 1, 4],
      [rowValues.a31, rowValues.a32, rowValues.a33],
    ];
    const terms = expansion(rows, 2);
    const det = terms.reduce((sum, term) => sum + term.contribution, 0);

    drawBigMatrix(g, rows, { emphRow: 2 });
    text(g, BIG.x, BIG.y - 18, '第三行是变量', { size: 12, fill: 'var(--bm-fg-muted)' });

    text(g, 300, 92, 'det A = 5·a₃₁ − 4·a₃₂ + 1·a₃₃', {
      size: 14,
      fill: 'var(--bm-fg-strong)',
    });

    // 零轴
    g.append(
      el('line', {
        x1: ZERO_X,
        y1: 112,
        x2: ZERO_X,
        y2: 392,
        stroke: 'var(--bm-chart-axis)',
        'stroke-width': 1.4,
      }),
    );

    const bars = [
      { label: '5·a₃₁', value: terms[0].contribution, y: 132 },
      { label: '−4·a₃₂', value: terms[1].contribution, y: 206 },
      { label: '1·a₃₃', value: terms[2].contribution, y: 280 },
    ];

    bars.forEach((bar) => {
      const width = Math.abs(bar.value) * UNIT;
      const x = bar.value >= 0 ? ZERO_X : ZERO_X - width;
      g.append(
        el('rect', {
          x,
          y: bar.y,
          width: Math.max(width, 1),
          height: 26,
          rx: 8,
          fill: 'var(--bm-chart-fill)',
        }),
      );
      text(g, 300, bar.y - 8, bar.label, { size: 12, fill: 'var(--bm-fg-muted)' });
      text(g, bar.value >= 0 ? ZERO_X + width + 8 : ZERO_X - width - 8, bar.y + 18, `${bar.value}`, {
        size: 13,
        anchor: bar.value >= 0 ? 'start' : 'end',
        fill: 'var(--bm-fg-default)',
      });
    });

    // 合计
    g.append(
      el('line', {
        x1: 296,
        y1: 330,
        x2: 740,
        y2: 330,
        stroke: 'var(--bm-chart-tick)',
        'stroke-width': 1,
        'stroke-dasharray': '4 5',
      }),
    );
    const totalWidth = Math.abs(det) * UNIT;
    const totalX = det >= 0 ? ZERO_X : ZERO_X - totalWidth;
    g.append(
      el('rect', {
        x: totalX,
        y: 348,
        width: Math.max(totalWidth, 1),
        height: 30,
        rx: 9,
        fill: 'var(--bm-accent)',
        opacity: 0.85,
      }),
    );
    text(g, 300, 340, 'det A（三项之和）', { size: 12, fill: 'var(--bm-fg-muted)' });
    text(g, 300, 404, `= ${det}`, { size: 18, weight: 600, fill: 'var(--bm-accent)' });

    barDet?.set(`${det}`);
  };

  return lesson(
    {
      title: '一、沿一行摊开',
      intro: '行列式不必整个硬算：沿任意一行，它都是三个「元素 × 代数余子式」的和。',
      seconds: [3.6, 3.2, 3.4],
      captions: [
        '划掉第 1 行与第 j 列，剩下一个 2 阶行列式 $M_{1j}$。',
        '符号看 $(-1)^{i+j}$：$a_{11}C_{11}+a_{12}C_{12}+a_{13}C_{13}=-2$。',
        '换第 2 行展开，$a_{21}=0$ 那一项自动消失，结果仍是 $-2$。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '三阶行列式按行展开成余子式',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        drawPartOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '这个矩阵',
          body: '第二行展开只有两项有贡献，因为 $a_{21}=0$。',
          formula: 'A=\\begin{pmatrix}1&2&3\\\\0&1&4\\\\2&3&0\\end{pmatrix}',
        });
        detOut = readout(host, { label: '当前读数', value: '0' });
        hint(host, '余子式 $M_{ij}$ 划掉第 $i$ 行、第 $j$ 列；代数余子式 $C_{ij}=(-1)^{i+j}M_{ij}$。');
      },
      update(t) {
        drawPartOne(t);
      },
    },
    {
      title: '二、行列式对第三行是线性的',
      captions: ['三条贡献各自与所在元素成正比，加起来就是 $\\det A$。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '行列式对第三行的线性与三条贡献',
        });
        barRoot = el('g', {});
        svg.append(barRoot);
        host.append(svg);
        drawPartTwo();
      },
      mountPanel(host) {
        const bind = (key: 'a31' | 'a32' | 'a33') => (value: number): void => {
          rowValues[key] = Number(value.toFixed(1));
          drawPartTwo();
        };
        slider(host, { label: 'a₃₁', min: -2, max: 2, step: 0.1, value: rowValues.a31, onInput: bind('a31') });
        slider(host, { label: 'a₃₂', min: -3, max: 3, step: 0.1, value: rowValues.a32, onInput: bind('a32') });
        slider(host, { label: 'a₃₃', min: -2, max: 2, step: 0.1, value: rowValues.a33, onInput: bind('a33') });
        barDet = readout(host, { label: 'det A', value: '-2' });
        hint(host, '三个系数 $5,-4,1$ 就是第三行的代数余子式，与 $a_{3j}$ 无关。');
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}
