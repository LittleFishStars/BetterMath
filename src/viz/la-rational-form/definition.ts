/**
 * 有理标准形
 *
 * 一句话：任意方阵都相似于「分块对角」矩阵，每块是一个伴侣矩阵，
 * 对应一个不变因子；不变因子按整除关系排成一条链。
 *
 * 第一节用固定例子走「原矩阵 → 特征多项式 → 不变因子链 → 分块对角」；
 * 第二节让读者自己选不变因子，实时看有理标准形怎么拼出来。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { el } from '../svg';
import {
  characteristicProduct,
  linearCompanion,
  polyText,
  quadraticCompanion,
  type InvariantFactor,
} from './math';

// 本页固定例子：特征多项式 (x−1)²(x−2)，极小多项式 (x−1)(x−2)
// 不变因子 d₁ = x−1，d₂ = (x−1)(x−2) = x²−3x+2
const D1: InvariantFactor = {
  name: 'd_1',
  poly: [1, -1],
  factors: 'x-1',
  block: linearCompanion(1),
};
const D2: InvariantFactor = {
  name: 'd_2',
  poly: [1, -3, 2],
  factors: '(x-1)(x-2)',
  block: quadraticCompanion(-3, 2),
};

/** 一个「普通」的 3×3 矩阵 A（相似于上面的有理标准形），用于第一幕的谜面 */
const A = [
  [2, -1, 1],
  [0, 2, 1],
  [0, 0, 1],
];

const SECONDS = [3.0, 4.0, 3.6];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;

const CELL = 44;
const GAP = 10;
/** 在 SVG 里画一个矩阵（返回组的引用，供后续高亮） */
function drawMatrix(
  svg: SVGSVGElement,
  m: number[][],
  ox: number,
  oy: number,
  opts: { title?: string; highlight?: Set<string>; label?: string } = {},
): void {
  const n = m.length;
  const g = el('g', {});
  svg.append(g);

  // 括号
  const h = n * CELL;
  const bw = 8;
  g.append(el('path', { d: `M ${ox - bw} ${oy} L ${ox} ${oy} L ${ox} ${oy + h} L ${ox - bw} ${oy + h}`, fill: 'none', stroke: 'var(--bm-fg-strong)', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  g.append(el('path', { d: `M ${ox + n * CELL + bw} ${oy} L ${ox + n * CELL} ${oy} L ${ox + n * CELL} ${oy + h} L ${ox + n * CELL + bw} ${oy + h}`, fill: 'none', stroke: 'var(--bm-fg-strong)', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));

  const highlight = opts.highlight ?? new Set<string>();
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const key = `${i},${j}`;
      const on = highlight.has(key);
      const cell = el('rect', {
        x: ox + j * CELL,
        y: oy + i * CELL,
        width: CELL - 2,
        height: CELL - 2,
        rx: 6,
        fill: on ? 'var(--bm-chart-fill)' : 'var(--bm-bg-tint)',
      });
      g.append(cell);
      const text = el('text', {
        x: ox + j * CELL + CELL / 2,
        y: oy + i * CELL + CELL / 2 + 5,
        'text-anchor': 'middle',
        class: 'kit-plot__text',
        'font-size': 18,
        fill: on ? 'var(--bm-accent)' : 'var(--bm-fg-default)',
      });
      text.textContent = String(Object.is(m[i][j], -0) ? 0 : m[i][j]);
      g.append(text);
    }
  }

  if (opts.title) {
    const t = el('text', { x: ox, y: oy - 16, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 14, fill: 'var(--bm-fg-muted)' });
    t.textContent = opts.title;
    g.append(t);
  }
}

export function createViz() {
  // ── 第一节：走一遍例子 ────────────────────────────────
  let svgA: SVGSVGElement | null = null;
  let readPoly: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const svg = svgA;
    if (!svg) return;
    const { index, local } = phaseOf(t, T_ENDS);

    svg.replaceChildren();

    // 幕内进度
    // 幕内进度
    const p2 = index === 1 ? smoothstep(0.15, 0.85, local) : index >= 2 ? 1 : 0;
    const p3 = index === 2 ? smoothstep(0.15, 0.85, local) : 0;
    // 第一幕：原矩阵 + 谜面
    if (index === 0 || index === 1) {
      drawMatrix(svg, A, 90, 150, { title: 'A = 一个任意的 3×3 矩阵' });
      if (index === 0) {
        const q = el('text', { x: 90, y: 120, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 15, fill: 'var(--bm-fg-muted)' });
        q.textContent = '它「本质上」是什么？';
        svg.append(q);
      }
      // 第二幕：特征多项式浮现
      if (index === 1 && p2 > 0.02) {
        const g = el('g', { opacity: p2 });
        const line = el('text', { x: 360, y: 180, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 16, fill: 'var(--bm-fg-strong)' });
        line.textContent = '特征多项式 = (x−1)²(x−2)';
        g.append(line);
        const d1 = el('text', { x: 360, y: 216, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 15, fill: 'var(--bm-accent)' });
        d1.textContent = '不变因子  d₁ = x−1';
        g.append(d1);
        const d2 = el('text', { x: 360, y: 244, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 15, fill: 'var(--bm-accent)' });
        d2.textContent = 'd₂ = (x−1)(x−2)';
        g.append(d2);
        const chain = el('text', { x: 360, y: 274, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 14, fill: 'var(--bm-fg-muted)' });
        chain.textContent = '整除链  d₁ | d₂';
        g.append(chain);
        svg.append(g);
      }
    }

    // 第三幕：分块对角（伴侣矩阵）
    if (index === 2) {
      // 分块对角：画两个伴侣块，中间留缝
      // d₂ 是 2×2（左上），d₁ 是 1×1（右下）
      const g = el('g', { opacity: p3 });
      // 2×2 块
      drawMatrix(svg, D2.block, 120, 130, { title: 'C(d₂) = C(x²−3x+2)' });
      // 1×1 块
      drawMatrix(svg, D1.block, 120 + 2 * CELL + GAP + 60, 130 + CELL, { title: 'C(d₁)' });

      const eq = el('text', { x: 120 + 2 * CELL + GAP + 18, y: 130 + CELL + CELL / 2 + 5, 'text-anchor': 'middle', class: 'kit-plot__text', 'font-size': 20, fill: 'var(--bm-fg-muted)' });
      eq.textContent = '⊕';
      g.append(eq);
      svg.append(g);

      // 结论文字
      if (p3 > 0.6) {
        const note = el('text', { x: 120, y: 330, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 15, fill: 'var(--bm-fg-strong)' });
        note.textContent = '两块伴侣矩阵 = 两个循环子空间';
        svg.append(note);
      }
    }

    if (readPoly) {
      if (index === 0) readPoly.set('？');
      else readPoly.set(polyText(characteristicProduct([D1, D2])));
    }
  };

  // ── 第二节：自己选不变因子 ─────────────────────────────
  // 三种预设：分别对应不同的特征多项式，读者切换看分块结构
  return lesson(
    {
      title: '一个矩阵，几块伴侣',
      intro: '先看一个 3×3 矩阵：它表面乱糟糟，其实只由两个小多项式决定。',
      seconds: SECONDS,
      captions: [
        '任意矩阵都藏着「分块」结构，只是普通形式看不出来。',
        '把特征多项式拆成不变因子：整除链 d₁ | d₂ 决定了几块、每块多大。',
        '每块是一个伴侣矩阵，对应一个循环子空间 —— 这就是有理标准形。',
      ],
      pauseAtSegments: [1],
      columns: { count: 1, min: 320 },
      mountFigure(host) {
        svgA = el('svg', {
          class: 'viz__plot',
          viewBox: '0 0 760 400',
          role: 'img',
          'aria-label': '有理标准形的分块对角结构',
        });
        host.append(svgA);
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '伴侣矩阵',
          body: '首一多项式 $x^2+px+q$ 的伴侣矩阵特征多项式恰是它自己。',
          formula: 'C=\\begin{pmatrix}0 & -q\\\\ 1 & -p\\end{pmatrix}',
        });
        readPoly = readout(host, { label: '特征多项式' });
        hint(host, '不变因子的个数 = 块数，每块的阶 = 该因子的次数。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '不变因子决定一切',
      captions: ['切换不同的不变因子链，有理标准形立刻重排。'],
      columns: { count: 1, min: 320 },
      mountFigure(host) {
        // 静态展示三条不同的链对应的分块对角
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: '0 0 760 460',
          role: 'img',
          'aria-label': '不同不变因子对应的有理标准形',
        });
        host.append(svg);
        const title = el('text', { x: 60, y: 40, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 16, fill: 'var(--bm-fg-strong)' });
        title.textContent = '三种特征多项式 → 三种分块';
        svg.append(title);

        // 情况 1：d₁=x−2, d₂=(x−1)² → 特征多项式 (x−1)²(x−2)
        const f11: InvariantFactor = { name: 'd1', poly: [1, -2], factors: 'x-2', block: linearCompanion(2) };
        const f12: InvariantFactor = { name: 'd2', poly: [1, -2, 1], factors: '(x-1)²', block: quadraticCompanion(-2, 1) };
        // 情况 2：三个一次因子
        const f21: InvariantFactor = { name: 'd1', poly: [1, -1], factors: 'x-1', block: linearCompanion(1) };
        const f22: InvariantFactor = { name: 'd2', poly: [1, -1], factors: 'x-1', block: linearCompanion(1) };
        const f23: InvariantFactor = { name: 'd3', poly: [1, -2], factors: 'x-2', block: linearCompanion(2) };

        const row = (label: string, factors: InvariantFactor[], y: number): void => {
          const lab = el('text', { x: 60, y, 'text-anchor': 'start', class: 'kit-plot__text', 'font-size': 13, fill: 'var(--bm-fg-muted)' });
          lab.textContent = label;
          svg.append(lab);
          const blocks = [...factors].reverse().map((f) => f.block);
          let x = 60;
          for (const b of blocks) {
            drawMatrix(svg, b, x, y + 10);
            x += b.length * CELL + GAP + 20;
            if (blocks.indexOf(b) < blocks.length - 1) {
              const eq = el('text', { x: x - GAP - 4, y: y + 10 + (b.length * CELL) / 2 + 5, 'text-anchor': 'middle', class: 'kit-plot__text', 'font-size': 16, fill: 'var(--bm-fg-muted)' });
              eq.textContent = '⊕';
              svg.append(eq);
            }
          }
        };

        row('(x−1)²(x−2)：一块 2×2 + 一块 1×1', [f11, f12], 70);
        row('(x−1)(x−1)(x−2)：三块 1×1（对角阵）', [f21, f22, f23], 200);
        row('(x−1)²(x−2)²：两块 2×2', [
          { name: 'd1', poly: [1, -2, 1], factors: '(x-1)²', block: quadraticCompanion(-2, 1) },
          { name: 'd2', poly: [1, -4, 4], factors: '(x-2)²', block: quadraticCompanion(-4, 4) },
        ], 340);
      },
      mountPanel(host) {
        card(host, {
          title: '块 = 不变因子',
          body: '特征多项式分解成不可约因子的幂，按整除关系排序成链。',
          formula: 'd_1\\mid d_2\\mid\\cdots\\mid d_s',
        });
        hint(host, '可对角化 ⇔ 所有不变因子都是一次的。');
      },
    },
  );
}
