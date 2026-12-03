/**
 * λ-矩阵与初等因子
 *
 * 一句话：把 λI − A 用初等行/列变换化成对角形，对角线上留下
 * 一串 d₁ | d₂ | … | dₙ；把每个 dᵢ 拆成素幂，就得到初等因子，
 * 每个 (λ − r)^m 对应一个 m 阶 Jordan 块。
 *
 * 第一节：A = [[1,1],[0,1]]，四步初等变换把 λI − A 化成 diag(1, (λ−1)²)。
 * 第二节：三个例子并排看 —— 不变因子逐层提取，Jordan 块从初等因子读回来。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  EXAMPLES,
  REDUCTION,
  REDUCTION_LABELS,
  elementaryDivisors,
  jordanBlocks,
  pLabel,
  smithForm,
  type PolyMat,
} from './math';

const TIMER = timing([3.2, 3.0, 3.2, 3.4]);
const T = TIMER.ends;

const NS = 'http://www.w3.org/2000/svg';

interface MatrixStyle {
  opacity?: number;
  highlight?: { rows?: number[]; cols?: number[] };
  accentDiagonal?: boolean;
}

function drawMatrix(
  group: SVGGElement,
  m: PolyMat,
  cx: number,
  cy: number,
  cw: number,
  ch: number,
  fontSize: number,
  style: MatrixStyle = {},
): void {
  const n = m.length;
  const opacity = style.opacity ?? 1;
  if (opacity <= 0.01) return;
  const x0 = cx - (n * cw) / 2;
  const y0 = cy - (n * ch) / 2;

  const wrap = document.createElementNS(NS, 'g');
  wrap.setAttribute('opacity', String(opacity));

  // 矩阵的浅色底：只做层次，不画边框
  const bg = document.createElementNS(NS, 'rect');
  bg.setAttribute('x', String(x0 - 18));
  bg.setAttribute('y', String(y0 - 14));
  bg.setAttribute('width', String(n * cw + 36));
  bg.setAttribute('height', String(n * ch + 28));
  bg.setAttribute('rx', '18');
  bg.setAttribute('fill', 'var(--bm-bg-surface)');
  wrap.append(bg);

  // 高亮的行 / 列：填一层浅色，表示这一步在动它
  for (const col of style.highlight?.cols ?? []) {
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', String(x0 + col * cw));
    rect.setAttribute('y', String(y0));
    rect.setAttribute('width', String(cw));
    rect.setAttribute('height', String(n * ch));
    rect.setAttribute('rx', '10');
    rect.setAttribute('fill', 'var(--bm-chart-area)');
    wrap.append(rect);
  }
  for (const row of style.highlight?.rows ?? []) {
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', String(x0));
    rect.setAttribute('y', String(y0 + row * ch));
    rect.setAttribute('width', String(n * cw));
    rect.setAttribute('height', String(ch));
    rect.setAttribute('rx', '10');
    rect.setAttribute('fill', 'var(--bm-chart-area)');
    wrap.append(rect);
  }

  m.forEach((row, i) => {
    row.forEach((cell, j) => {
      const text = document.createElementNS(NS, 'text');
      text.setAttribute('x', String(x0 + (j + 0.5) * cw));
      text.setAttribute('y', String(y0 + (i + 0.5) * ch));
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('font-size', String(fontSize));
      text.setAttribute('font-weight', '500');
      const accent = style.accentDiagonal && i === j && cell.length > 0;
      text.setAttribute(
        'fill',
        cell.length === 0 ? 'var(--bm-fg-muted)' : accent ? 'var(--bm-accent)' : 'var(--bm-fg-strong)',
      );
      text.textContent = pLabel(cell);
      wrap.append(text);
    });
  });

  group.append(wrap);
}

function svgWith(host: HTMLElement, label: string, height: number): SVGSVGElement {
  const svg = el('svg', {
    class: 'viz__plot kit-plot',
    viewBox: `0 0 760 ${height}`,
    role: 'img',
    'aria-label': label,
  });
  host.append(svg);
  return svg;
}

export function createViz() {
  let reduceSvg: SVGSVGElement | null = null;
  let reduceRoot: SVGGElement | null = null;
  let exampleSvg: SVGSVGElement | null = null;
  let exampleRoot: SVGGElement | null = null;

  let reduceReads: {
    d1: ReturnType<typeof readout>;
    d2: ReturnType<typeof readout>;
  } | null = null;

  const picked = { index: 0 };
  let exampleReads: {
    d1: ReturnType<typeof readout>;
    d2: ReturnType<typeof readout>;
    d3: ReturnType<typeof readout>;
  } | null = null;

  // ── 第一节：四步化成对角形 ──────────────────────────────
  const drawReduction = (t: number): void => {
    if (!reduceRoot) return;
    const { index, local } = phaseOf(t, T);
    const root = reduceRoot;
    root.replaceChildren();

    const fade = index === 0 ? 1 : smoothstep(0, 0.28, local);
    if (index > 0) {
      drawMatrix(root, REDUCTION[index - 1], 215, 235, 150, 66, 23, { opacity: 1 - fade });
    }
    const highlight =
      index === 1
        ? { cols: [0] }
        : index === 2
          ? { cols: [0, 1], rows: [1] }
          : index === 3
            ? { rows: [0] }
            : undefined;
    drawMatrix(root, REDUCTION[index], 215, 235, 150, 66, 23, {
      opacity: fade,
      ...(index === 3 ? { accentDiagonal: true } : {}),
      ...(highlight ? { highlight } : {}),
    });

    // 步骤说明
    const label = document.createElementNS(NS, 'text');
    label.setAttribute('x', '34');
    label.setAttribute('y', '56');
    label.setAttribute('font-size', '19');
    label.setAttribute('font-weight', '600');
    label.setAttribute('fill', 'var(--bm-fg-strong)');
    label.textContent = REDUCTION_LABELS[index];
    root.append(label);

    const step = document.createElementNS(NS, 'text');
    step.setAttribute('x', '34');
    step.setAttribute('y', '82');
    step.setAttribute('font-size', '13');
    step.setAttribute('fill', 'var(--bm-fg-muted)');
    step.textContent = `第 ${index + 1} / 4 步`;
    root.append(step);

    // 得到对角形之后，在下方写出结论
    const doneAlpha = index === 3 ? smoothstep(0.05, 0.55, local) : 0;
    if (doneAlpha > 0.01) {
      const done = document.createElementNS(NS, 'text');
      done.setAttribute('x', '215');
      done.setAttribute('y', '345');
      done.setAttribute('text-anchor', 'middle');
      done.setAttribute('font-size', '19');
      done.setAttribute('font-weight', '600');
      done.setAttribute('fill', 'var(--bm-accent)');
      done.setAttribute('opacity', String(doneAlpha));
      done.textContent = 'diag(1, (λ − 1)²)';
      root.append(done);

      const sub = document.createElementNS(NS, 'text');
      sub.setAttribute('x', '215');
      sub.setAttribute('y', '372');
      sub.setAttribute('text-anchor', 'middle');
      sub.setAttribute('font-size', '13');
      sub.setAttribute('fill', 'var(--bm-fg-muted)');
      sub.setAttribute('opacity', String(doneAlpha));
      sub.textContent = '不变因子：d₁ = 1，d₂ = (λ − 1)²';
      root.append(sub);
    }

    reduceReads?.d1.set('1');
    reduceReads?.d2.set('(λ − 1)²');
  };

  // ── 第二节：三个例子 ────────────────────────────────────
  const drawExample = (): void => {
    if (!exampleRoot) return;
    const root = exampleRoot;
    root.replaceChildren();

    const example = EXAMPLES[picked.index];
    const result = smithForm(example.matrix);
    const divisors = elementaryDivisors(result.invariants);
    const blocks = jordanBlocks(result.invariants);
    const n = example.matrix.length;
    const cw = n >= 3 ? 102 : 138;
    const ch = n >= 3 ? 52 : 62;
    const fontSize = n >= 3 ? 16 : 20;

    drawMatrix(root, result.lambdaIA, 190, 190, cw, ch, fontSize);
    drawMatrix(root, result.smith, 570, 190, cw, ch, fontSize);

    const tag = document.createElementNS(NS, 'text');
    tag.setAttribute('x', '190');
    tag.setAttribute('y', '36');
    tag.setAttribute('text-anchor', 'middle');
    tag.setAttribute('font-size', '13');
    tag.setAttribute('fill', 'var(--bm-fg-muted)');
    tag.textContent = 'λI − A';
    root.append(tag);

    const tag2 = document.createElementNS(NS, 'text');
    tag2.setAttribute('x', '570');
    tag2.setAttribute('y', '36');
    tag2.setAttribute('text-anchor', 'middle');
    tag2.setAttribute('font-size', '13');
    tag2.setAttribute('fill', 'var(--bm-fg-muted)');
    tag2.textContent = 'Smith 标准形';
    root.append(tag2);

    const arrow = document.createElementNS(NS, 'path');
    arrow.setAttribute('d', 'M 350 190 L 405 190');
    arrow.setAttribute('stroke', 'var(--bm-chart-outline)');
    arrow.setAttribute('stroke-width', '1.6');
    root.append(arrow);
    const head = document.createElementNS(NS, 'path');
    head.setAttribute('d', 'M 399 184 L 407 190 L 399 196');
    head.setAttribute('fill', 'none');
    head.setAttribute('stroke', 'var(--bm-chart-outline)');
    head.setAttribute('stroke-width', '1.6');
    root.append(head);

    // 初等因子：一排浅色胶囊
    const label = document.createElementNS(NS, 'text');
    label.setAttribute('x', '34');
    label.setAttribute('y', '318');
    label.setAttribute('font-size', '14');
    label.setAttribute('font-weight', '600');
    label.setAttribute('fill', 'var(--bm-fg-strong)');
    label.textContent = '初等因子';
    root.append(label);

    let x = 34;
    for (const divisor of divisors) {
      const width = divisor.length * 13 + 26;
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', '332');
      rect.setAttribute('width', String(width));
      rect.setAttribute('height', '38');
      rect.setAttribute('rx', '19');
      rect.setAttribute('fill', 'var(--bm-chart-area)');
      root.append(rect);

      const text = document.createElementNS(NS, 'text');
      text.setAttribute('x', String(x + width / 2));
      text.setAttribute('y', '351');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('font-size', '16');
      text.setAttribute('fill', 'var(--bm-fg-strong)');
      text.textContent = divisor;
      root.append(text);

      x += width + 12;
    }

    // Jordan 块
    const label2 = document.createElementNS(NS, 'text');
    label2.setAttribute('x', '34');
    label2.setAttribute('y', '410');
    label2.setAttribute('font-size', '14');
    label2.setAttribute('font-weight', '600');
    label2.setAttribute('fill', 'var(--bm-fg-strong)');
    label2.textContent = 'Jordan 块';
    root.append(label2);

    let bx = 34;
    for (const block of blocks) {
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', String(bx));
      rect.setAttribute('y', '424');
      rect.setAttribute('width', '66');
      rect.setAttribute('height', '44');
      rect.setAttribute('rx', '10');
      rect.setAttribute('fill', 'var(--bm-brand-a12)');
      root.append(rect);

      const text = document.createElementNS(NS, 'text');
      text.setAttribute('x', String(bx + 33));
      text.setAttribute('y', '446');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('font-size', '13');
      text.setAttribute('fill', 'var(--bm-fg-strong)');
      text.textContent = block.label;
      root.append(text);

      bx += 78;
    }

    // 右栏读数：不变因子
    const set = [exampleReads?.d1, exampleReads?.d2, exampleReads?.d3];
    for (let i = 0; i < 3; i += 1) {
      const value = result.invariants[i];
      set[i]?.set(i < n ? pLabel(value) : '—');
    }
  };

  return lesson(
    {
      title: '把 λI − A 化成对角形',
      intro: 'λ-矩阵也能做初等变换：每一步都在消掉一个非对角元。',
      seconds: [3.2, 3.0, 3.2, 3.4],
      captions: [
        '先写出 λI − A：对角线上是 λ−1，右上角是 −1。',
        '把第 2 列乘 (λ−1) 加到第 1 列，左上角变成 0。',
        '交换两列、再用第 1 行消去 (2,1)，只剩对角元。',
        '第一行乘 −1：得到 diag(1, (λ−1)²)。不变因子是 1 和 (λ−1)²。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        reduceSvg = svgWith(host, 'λI−A 的初等变换过程', 470);
        reduceRoot = el('g', {});
        reduceSvg.append(reduceRoot);
        drawReduction(0);
      },
      mountPanel(host) {
        reduceReads = {
          d1: readout(host, { label: '不变因子 d₁', value: '1' }),
          d2: readout(host, { label: '不变因子 d₂', value: '(λ − 1)²' }),
        };
        hint(host, '初等变换不改变不变因子；$d_1\\mid d_2$，乘积等于特征多项式。');
        drawReduction(0);
      },
      update(t) {
        drawReduction(t);
      },
    },
    {
      title: '从初等因子读回 Jordan 块',
      intro: '选一个矩阵：看它的 Smith 标准形、初等因子与 Jordan 块如何对应。',
      captions: ['每个 (λ−r)^m 就是一个 m 阶 Jordan 块 J_m(r)。'],
      columns: 1,
      mountFigure(host) {
        exampleSvg = svgWith(host, 'λ-矩阵的 Smith 标准形与 Jordan 块', 500);
        exampleRoot = el('g', {});
        exampleSvg.append(exampleRoot);
        drawExample();
      },
      mountPanel(host) {
        exampleReads = {
          d1: readout(host, { label: 'd₁' }),
          d2: readout(host, { label: 'd₂' }),
          d3: readout(host, { label: 'd₃' }),
        };
        slider(host, {
          label: '例子',
          min: 0,
          max: EXAMPLES.length - 1,
          step: 1,
          value: picked.index,
          format: (value) => EXAMPLES[Math.round(value)]?.name ?? '',
          onInput(value) {
            picked.index = Math.round(value);
            drawExample();
          },
        });
        hint(host, '特征多项式相同，初等因子的「拆法」不同，Jordan 形就不同。');
        drawExample();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}
