/**
 * 排列、逆序数与行列式定义
 *
 * 一句话：三阶行列式 = 六个乘积按排列的奇偶性带符号相加。
 *
 * 第一节（3 幕动画）：
 *   ① 六项逐项落位，每一项在矩阵里划出三个元素；
 *   ② 拿 σ=(2,3,1) 数逆序：两个逆序 → 符号为 +；
 *   ③ 交换两行：六项重新配对、集体变号，det 变号。
 * 第二节（交互）：拖动「交换次数 k」，每交换一次符号翻一次。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import {
  inversionPairs,
  permutationTerms,
  productLabel,
  swapCols,
  swapRows,
  type Matrix,
  type PermTerm,
} from './math';

const A_BASE: Matrix = [
  [1, 2, 3],
  [0, 1, 4],
  [2, 3, 0],
];

const VIEW_W = 760;
const VIEW_H = 440;
const CW = 56;
const CH = 44;
const MX = 64;
const MY = 104;
const LIST_X = 300;
const LIST_Y = 78;
const LIST_STEP = 54;

const TIMER = timing([3.0, 3.4, 3.2]);
const ENDS = TIMER.ends;

const TERMS_BASE = permutationTerms(A_BASE);

function cellCenter(row: number, col: number, offset = 0): [number, number] {
  return [MX + col * CW + CW / 2, MY + row * CH + CH / 2 + offset];
}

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

/** 画一个 3×3 矩阵（带方括号），可逐行偏移与高亮 */
function drawMatrix(
  g: SVGGElement,
  rows: Matrix,
  options: {
    rowOffset?: number[];
    rowAlpha?: number[];
    highlight?: Array<[number, number]>;
    highlightAlpha?: number;
  } = {},
): void {
  const rowOffset = options.rowOffset ?? [0, 0, 0];
  const rowAlpha = options.rowAlpha ?? [1, 1, 1];
  const highlightAlpha = options.highlightAlpha ?? 1;
  const top = MY - 14;
  const bottom = MY + 3 * CH + 14;
  const left = MX - 10;
  const right = MX + 3 * CW + 10;

  g.append(
    el('path', {
      d: `M ${left - 9} ${top} H ${left} V ${bottom} H ${left - 9}`,
      fill: 'none',
      stroke: 'var(--bm-fg-a30)',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  );
  g.append(
    el('path', {
      d: `M ${right + 9} ${top} H ${right} V ${bottom} H ${right + 9}`,
      fill: 'none',
      stroke: 'var(--bm-fg-a30)',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  );

  if (options.highlight && highlightAlpha > 0.01) {
    for (const [row, col] of options.highlight) {
      const [cx, cy] = cellCenter(row, col, rowOffset[row] ?? 0);
      g.append(
        el('rect', {
          x: cx - CW / 2 + 4,
          y: cy - CH / 2 + 3,
          width: CW - 8,
          height: CH - 6,
          rx: 9,
          fill: 'var(--bm-chart-fill)',
          opacity: highlightAlpha,
        }),
      );
    }
  }

  rows.forEach((row, r) => {
    row.forEach((value, c) => {
      const [cx, cy] = cellCenter(r, c, rowOffset[r] ?? 0);
      text(g, cx, cy + 7, String(value), {
        size: 20,
        weight: 500,
        anchor: 'middle',
        fill: value === 0 ? 'var(--bm-fg-muted)' : 'var(--bm-fg-strong)',
        opacity: rowAlpha[r] ?? 1,
      });
    });
  });
}

/** 六项清单 */
function drawTerms(
  g: SVGGElement,
  terms: readonly PermTerm[],
  options: {
    alpha?: number[];
    focus?: number;
    y?: number;
    step?: number;
    x?: number;
    opacity?: number;
  } = {},
): void {
  const alpha = options.alpha ?? terms.map(() => 1);
  const focus = options.focus ?? -1;
  const y0 = options.y ?? LIST_Y;
  const step = options.step ?? LIST_STEP;
  const x0 = options.x ?? LIST_X;
  const baseOpacity = options.opacity ?? 1;

  terms.forEach((term, i) => {
    const a = clamp((alpha[i] ?? 1) * (focus < 0 || focus === i ? 1 : 0.28) * baseOpacity, 0, 1);
    if (a < 0.01) return;
    const y = y0 + i * step;
    const sign = term.sign > 0 ? '+' : '−';
    const product = term.product === 0 ? '0' : `${term.product}`;
    text(g, x0, y, sign, { size: 17, fill: 'var(--bm-accent)', opacity: a, weight: 500 });
    text(g, x0 + 20, y, `${productLabel(term.perm)} = ${product}`, {
      size: 15,
      fill: 'var(--bm-fg-strong)',
      opacity: a,
    });
    text(
      g,
      x0 + 20,
      y + 19,
      `σ = (${term.perm.join(', ')})   N = ${term.inversions}   sgn = ${term.sign > 0 ? '+1' : '−1'}`,
      { size: 11, fill: 'var(--bm-fg-muted)', opacity: a },
    );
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

    if (index === 0) {
      const shown = local * TERMS_BASE.length;
      const alpha = TERMS_BASE.map((_, i) => clamp(shown - i, 0, 1));
      const active = shown > 0.2 ? Math.min(TERMS_BASE.length - 1, Math.floor(shown - 1e-9)) : -1;
      const highlight = active >= 0 ? TERMS_BASE[active].entries.map((_, row) => [row, TERMS_BASE[active].perm[row] - 1] as [number, number]) : [];

      drawMatrix(g, A_BASE, { highlight, highlightAlpha: active >= 0 ? 1 : 0 });
      drawTerms(g, TERMS_BASE, { alpha });

      const sum = TERMS_BASE.reduce((acc, term, i) => acc + term.contribution * (alpha[i] ?? 0), 0);
      text(g, MX + 12, MY + 3 * CH + 52, `累加 = ${Number(sum.toFixed(2))}`, {
        size: 16,
        fill: 'var(--bm-fg-strong)',
        weight: 500,
      });
      detOut?.set(`${Number(sum.toFixed(2))}`);
      return;
    }

    if (index === 1) {
      const focus = 3;
      const term = TERMS_BASE[focus];
      const highlight = term.entries.map((_, row) => [row, term.perm[row] - 1] as [number, number]);

      drawMatrix(g, A_BASE, { highlight });
      drawTerms(g, TERMS_BASE, { focus });

      // 把 σ 的取值排成一行，逆序对用弧线连起来
      const seqY = MY + 3 * CH + 66;
      term.perm.forEach((value, k) => {
        text(g, MX + CW / 2 + k * CW, seqY, String(value), {
          size: 18,
          weight: 500,
          anchor: 'middle',
          fill: 'var(--bm-fg-strong)',
        });
      });
      const pairs = inversionPairs(term.perm);
      pairs.forEach(([from, to], k) => {
        const a = smoothstep(0.08 + 0.28 * k, 0.34 + 0.28 * k, local);
        if (a < 0.02) return;
        const x1 = MX + CW / 2 + from * CW;
        const x2 = MX + CW / 2 + to * CW;
        const y = seqY + 12;
        g.append(
          el('path', {
            d: `M ${x1} ${y} Q ${(x1 + x2) / 2} ${y + 40} ${x2} ${y}`,
            fill: 'none',
            stroke: 'var(--bm-accent)',
            'stroke-width': 1.6,
            'stroke-linecap': 'round',
            opacity: a,
          }),
        );
        text(g, (x1 + x2) / 2, y + 34, `${term.perm[from]} > ${term.perm[to]}`, {
          size: 11,
          anchor: 'middle',
          fill: 'var(--bm-fg-muted)',
          opacity: a,
        });
      });

      const counted = clamp(local * 3, 0, 2);
      const n = counted < 0.5 ? 0 : counted < 1.5 ? 1 : 2;
      text(g, MX + 3 * CW + 34, seqY + 6, `N = ${n}`, {
        size: 16,
        weight: 500,
        fill: 'var(--bm-accent)',
      });
      text(g, MX + 3 * CW + 34, seqY + 28, `sgn = ${n % 2 === 0 ? '+' : '−'}1`, {
        size: 13,
        fill: 'var(--bm-fg-muted)',
      });
      detOut?.set('-2');
      return;
    }

    // 第三幕：交换前两行
    const p = smoothstep(0.05, 0.78, local);
    const swapped = p >= 0.5;
    const rowOpacity = p < 0.5 ? 1 - smoothstep(0.3, 0.5, p) : smoothstep(0.5, 0.7, p);
    const rows = swapped ? swapRows(A_BASE, 0, 1) : A_BASE;
    const offset: number[] = [p < 0.5 ? -10 * Math.sin(Math.PI * p) : 0, p < 0.5 ? 10 * Math.sin(Math.PI * p) : 0, 0];

    drawMatrix(g, rows, { rowOffset: offset, rowAlpha: [rowOpacity, rowOpacity, 1] });

    const oldAlpha = 1 - smoothstep(0.08, 0.36, p);
    const newAlpha = smoothstep(0.6, 0.9, p);
    drawTerms(g, TERMS_BASE, { opacity: oldAlpha });
    drawTerms(g, permutationTerms(swapRows(A_BASE, 0, 1)), { opacity: newAlpha });

    const detY = MY + 3 * CH + 56;
    text(g, MX + 12, detY, 'det A = −2', {
      size: 18,
      weight: 500,
      fill: 'var(--bm-fg-strong)',
      opacity: oldAlpha,
    });
    text(g, MX + 12, detY, 'det A′ = +2', {
      size: 18,
      weight: 500,
      fill: 'var(--bm-accent)',
      opacity: newAlpha,
    });
    detOut?.set(`${p < 0.5 ? -2 : 2}`);
  };

  // ── 第二节：交换 k 次 ───────────────────────────────────
  let swapRoot: SVGGElement | null = null;
  let swapDet: ReturnType<typeof readout> | null = null;
  let swaps = 1;

  const matrixFor = (k: number): Matrix => {
    let m = A_BASE;
    if (k >= 1) m = swapRows(m, 0, 1);
    if (k >= 2) m = swapCols(m, 0, 1);
    if (k >= 3) m = swapRows(m, 1, 2);
    return m;
  };

  const drawPartTwo = (): void => {
    const g = swapRoot;
    if (!g) return;
    g.replaceChildren();

    const rows = matrixFor(swaps);
    const det = (swaps % 2 === 0 ? -1 : 1) * -2;
    drawMatrix(g, rows);
    drawTerms(g, permutationTerms(rows));

    text(g, MX + 12, MY + 3 * CH + 52, `交换 ${swaps} 次`, {
      size: 13,
      fill: 'var(--bm-fg-muted)',
    });
    text(g, MX + 12, MY + 3 * CH + 82, `det = ${det > 0 ? '+' : '−'}2`, {
      size: 20,
      weight: 600,
      fill: 'var(--bm-accent)',
    });
    text(g, MX + 12, MY + 3 * CH + 106, `(−1)^${swaps} · (−2)`, {
      size: 12,
      fill: 'var(--bm-fg-muted)',
    });
    swapDet?.set(`${det}`);
  };

  return lesson(
    {
      title: '一、六个乘积的来历',
      intro: '行列式不是随手拼出来的公式：它把六个乘积按排列的奇偶性带符号相加。',
      seconds: [3.0, 3.4, 3.2],
      captions: [
        '六项：每行取一个、每列取一个，共 $3!=6$ 种取法。',
        '逆序数决定符号：$\\sigma=(2,3,1)$ 有两个逆序，取 $+$。',
        '交换两行：六项重新配对、集体变号，行列式变号。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '三阶行列式的六项与逆序数示意图',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        drawPartOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '这个矩阵',
          body: '第 1、2 行交换后，六项只是重新配对，每一项都变号。',
          formula: 'A=\\begin{pmatrix}1&2&3\\\\0&1&4\\\\2&3&0\\end{pmatrix}',
        });
        detOut = readout(host, { label: '当前累加 / det', value: '0' });
        hint(host, '排列定义：$\\det A=\\sum_{\\sigma}\\operatorname{sgn}(\\sigma)\\,a_{1\\sigma(1)}a_{2\\sigma(2)}a_{3\\sigma(3)}$');
      },
      update(t) {
        drawPartOne(t);
      },
    },
    {
      title: '二、每交换一次，符号翻一次',
      captions: ['拖动交换次数 $k$：行列式只差一个因子 $(-1)^k$。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '交换行列后行列式变号',
        });
        swapRoot = el('g', {});
        svg.append(swapRoot);
        host.append(svg);
        drawPartTwo();
      },
      mountPanel(host) {
        slider(host, {
          label: '交换次数 k',
          min: 0,
          max: 3,
          step: 1,
          value: swaps,
          format: (value) => String(Math.round(value)),
          onInput(value) {
            swaps = Math.round(value);
            drawPartTwo();
          },
        });
        swapDet = readout(host, { label: 'det', value: '-2' });
        hint(host, '三次交换分别是：换前两行、换前两列、换后两行。');
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}
