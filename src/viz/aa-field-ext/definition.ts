/**
 * 域扩张与单扩域
 *
 * 一句话：F(α) 的元素都是 α 的多项式，最多要用几个系数 ——
 * 那个数就是最小多项式的次数，也就是扩张的次数。
 *
 * 第一节（3 幕）：先看 Q(√2)（二维平面），再展开成 Q(∛2)（三维格点）。
 *   点阵从平面「长」出第三根轴，这正是次数从 2 变成 3。
 * 第二节（交互）：拖三个系数，看元素在 Q(∛2) 的三维格点里走动。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { elementValue, gridPoints, irreducibleOverQ, xPowMinus } from './math';

const TIMER_A = timing([2.8, 4.2, 3.6]);

const VIEW_W = 760;
const VIEW_H = 480;

const CX = 380;
const CY = 300;

/** 等距投影：第 0 个系数朝上，第 1 个向右下，第 2 个向左下 */
const UNIT = { up: 62, side: 50, drop: 26 } as const;

const project = (coeffs: readonly number[], spread: number): { x: number; y: number } => {
  const a = coeffs[0] ?? 0;
  const b = coeffs[1] ?? 0;
  const c = (coeffs[2] ?? 0) * spread;
  return {
    x: CX + (b - c) * UNIT.side,
    y: CY - a * UNIT.up + (b + c) * UNIT.drop,
  };
};

const text = (
  x: number,
  y: number,
  content: string,
  options: {
    anchor?: 'start' | 'middle' | 'end';
    size?: number;
    color?: string;
    weight?: number;
  } = {},
): SVGTextElement => {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    class: 'kit-plot__text',
    'font-size': options.size ?? 15,
    'font-weight': options.weight ?? 500,
    fill: options.color ?? 'var(--bm-fg-default)',
  });
  node.textContent = content;
  return node;
};

const newFigure = (label: string): { svg: SVGSVGElement; layer: SVGGElement } => {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    role: 'img',
    'aria-label': label,
  });
  const layer = el('g', {});
  svg.append(layer);
  return { svg, layer };
};

/** 画 2~3 维格点：degree = 2 时平面，3 时三维；spread 控制第三根轴的展开程度 */
const paintLattice = (
  layer: SVGGElement,
  options: {
    degree: number;
    spread: number;
    max: number;
    highlight: readonly number[] | null;
    alphaLabel: string;
    showAxes: boolean;
  },
): void => {
  layer.replaceChildren();
  const { degree, spread, max } = options;
  const points = gridPoints(3, max);

  // 连线：把同一行/列的格点串起来，格子的结构才看得出来
  const byKey = new Map<string, number[][]>();
  for (const p of points) {
    for (let axis = 0; axis < 3; axis += 1) {
      const key = p.map((v, i) => (i === axis ? '*' : v)).join(',');
      const list = byKey.get(key) ?? [];
      list.push(p);
      byKey.set(key, list);
    }
  }
  for (const list of byKey.values()) {
    if (list.length < 2) continue;
    list.sort((u, v) => u[0] + u[1] + u[2] - (v[0] + v[1] + v[2]));
    const a = project(list[0], spread);
    const b = project(list[list.length - 1], spread);
    layer.append(
      el('line', {
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1,
        opacity: 0.55,
      }),
    );
  }

  for (const p of points) {
    const visible = degree >= 3 || p[2] === 0;
    if (!visible) continue;
    const pos = project(p, spread);
    layer.append(
      el('circle', {
        cx: pos.x,
        cy: pos.y,
        r: 3.4,
        fill: 'var(--bm-chart-dot)',
        opacity: 0.5,
      }),
    );
  }

  // 三根轴
  if (options.showAxes) {
    const axes: Array<{ dir: number[]; label: string }> = [
      { dir: [max, 0, 0], label: '1' },
      { dir: [0, max, 0], label: options.alphaLabel },
      { dir: [0, 0, max], label: `${options.alphaLabel}²` },
    ];
    for (const [i, axis] of axes.entries()) {
      if (i === 2 && degree < 3) continue;
      const origin = project([0, 0, 0], spread);
      const end = project(axis.dir, spread);
      layer.append(
        el('line', {
          x1: origin.x,
          y1: origin.y,
          x2: end.x,
          y2: end.y,
          stroke: 'var(--bm-chart-axis)',
          'stroke-width': 1.4,
          opacity: 0.8,
        }),
      );
      layer.append(
        text(end.x, end.y - 12, axis.label, {
          size: 15,
          color: 'var(--bm-fg-strong)',
          weight: 600,
        }),
      );
    }
    const origin = project([0, 0, 0], spread);
    layer.append(
      el('circle', {
        cx: origin.x,
        cy: origin.y,
        r: 4,
        fill: 'var(--bm-fg-strong)',
      }),
    );
  }

  if (options.highlight) {
    const pos = project(options.highlight, spread);
    layer.append(
      el('circle', {
        cx: pos.x,
        cy: pos.y,
        r: 10,
        fill: 'var(--bm-accent)',
      }),
    );
    layer.append(
      el('circle', {
        cx: pos.x,
        cy: pos.y,
        r: 16,
        fill: 'none',
        stroke: 'var(--bm-accent)',
        'stroke-width': 1.6,
        opacity: 0.5,
      }),
    );
  }
};

export function createViz() {
  let figA: { svg: SVGSVGElement; layer: SVGGElement } | null = null;
  let readsA: { degree: ReturnType<typeof readout>; value: ReturnType<typeof readout> } | null =
    null;

  const coeffs = { a: 1, b: 1, c: 1 };
  const CUBE_ROOT = Math.cbrt(2);
  let figB: { svg: SVGSVGElement; layer: SVGGElement } | null = null;
  let readsB: {
    element: ReturnType<typeof readout>;
    value: ReturnType<typeof readout>;
    basis: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (t: number): void => {
    const fig = figA;
    if (!fig) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    // 幕 0：二维；幕 1：第三根轴从 0 展开到 1；幕 2：保持三维
    const spread = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.9, local) : 1;
    const degree = index === 0 ? 2 : 3;
    const alphaLabel = index === 0 ? '√2' : '∛2';

    paintLattice(fig.layer, {
      degree,
      spread,
      max: 2,
      highlight: index >= 2 ? [1, 1, 1] : null,
      alphaLabel,
      showAxes: true,
    });

    readsA?.degree.set(index === 0 ? '2' : '3');
    readsA?.value.set(index === 0 ? 'x² − 2' : 'x³ − 2');
  };

  const drawB = (): void => {
    const fig = figB;
    if (!fig) return;
    const vector = [coeffs.a, coeffs.b, coeffs.c];
    paintLattice(fig.layer, {
      degree: 3,
      spread: 1,
      max: 3,
      highlight: vector,
      alphaLabel: '∛2',
      showAxes: true,
    });
    const value = elementValue(vector, CUBE_ROOT);
    readsB?.element.set(`${vector[0]} + ${vector[1]}∛2 + ${vector[2]}∛4`);
    readsB?.value.set(value.toFixed(3));
    readsB?.basis.set('{1, ∛2, ∛4}');
  };

  return lesson(
    {
      title: '从平面到三维',
      intro: '$\\mathbb{Q}(\\sqrt{2})$ 的元素只要两个系数，$\\mathbb{Q}(\\sqrt[3]{2})$ 要三个。',
      seconds: [2.8, 4.2, 3.6],
      captions: [
        '$x^2-2$ 不可约，$a+b\\sqrt{2}$ 张成一张平面。',
        '第三根轴展开：$\\sqrt[3]{2}$ 的最小多项式 $x^3-2$ 次数是 3。',
        '次数 3 就是 $[\\mathbb{Q}(\\sqrt[3]{2}):\\mathbb{Q}]=3$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        figA = newFigure('域扩张的次数从 2 变到 3');
        host.append(figA.svg);
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '次数就是维数',
          body: '最小多项式的次数，等于 $\\mathbb{Q}(\\alpha)$ 作为 $\\mathbb{Q}$ 上空间的维数。',
          formula: '[\\mathbb{Q}(\\alpha):\\mathbb{Q}]=\\deg u',
        });
        readsA = {
          degree: readout(host, { label: '扩张次数', value: '2' }),
          value: readout(host, { label: '最小多项式', value: 'x² − 2' }),
        };
        hint(host, '$x^3-2$ 无有理根，所以在 $\\mathbb{Q}$ 上不可约。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '元素在格点里走',
      intro: '固定 $\\alpha=\\sqrt[3]{2}$，拖三个系数 —— 每个元素都是格点上的一个位置。',
      captions: ['$\\mathbb{Q}(\\sqrt[3]{2})\\cong\\mathbb{Q}[x]/(x^3-2)$：商环的元素就是三次以下的多项式。'],
      columns: 1,
      mountFigure(host) {
        figB = newFigure('Q(∛2) 的三维格点与高亮元素');
        host.append(figB.svg);
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: '单扩域',
          body: '$\\mathbb{Q}[x]/(u)$ 里每个多项式都化成次数小于 $\\deg u$ 的那个。',
          formula: '\\mathbb{Q}(\\alpha)\\cong\\mathbb{Q}[x]/(u)',
        });
        readsB = {
          element: readout(host, { label: '当前元素' }),
          value: readout(host, { label: '数值' }),
          basis: readout(host, { label: '一组基' }),
        };
        const addSlider = (label: string, key: 'a' | 'b' | 'c'): void => {
          slider(host, {
            label,
            min: 0,
            max: 3,
            step: 1,
            value: coeffs[key],
            format: (value) => String(Math.round(value)),
            onInput(value) {
              coeffs[key] = Math.round(value);
              drawB();
            },
          });
        };
        addSlider('系数 a（1）', 'a');
        addSlider('系数 b（∛2）', 'b');
        addSlider('系数 c（∛4）', 'c');
        hint(host, '三项基 $\\{1,\\sqrt[3]{2},\\sqrt[3]{4}\\}$ 线性无关，所以维数是 3。');
        drawB();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}

/** 供外部校验用：xⁿ − 2 在 Q 上的不可约性 */
export const isIrreducible = (n: number): boolean => irreducibleOverQ(xPowMinus(n, 2));
