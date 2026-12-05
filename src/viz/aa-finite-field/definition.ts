/**
 * 有限域
 *
 * 一句话：GF(pⁿ) 是 p 元域上的 n 维空间，正好 pⁿ 个元素 ——
 * 它不是「凑」出来的，是多项式环商掉一个不可约多项式。
 *
 * 第一节（3 幕）：GF(4) 的 4 个元素 → GF(8) 的 8 个 → 非零元素绕成
 *   一个环（乘法群是循环群，α 的幂走遍全部非零元）。
 * 第二节（交互）：Frobenius 自同构 x ↦ xᵖ。每个元素跳一步就落到
 *   同一轨道里的下一个；不动点恰好是素域。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import {
  elementLabel,
  elements,
  fixedPoints,
  frobenius,
  frobeniusOrbit,
  gfMul,
  GF4,
  GF8,
  multiplicativeOrder,
  primitiveElement,
  type FiniteField,
} from './math';

const TIMER_A = timing([2.8, 3.8, 3.8]);

const VIEW_W = 760;
const VIEW_H = 470;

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

/** 网格布局：4 个元素排 2×2，8 个排 4×2 */
const gridPosition = (x: number, q: number): { x: number; y: number } => {
  const cols = q <= 4 ? 2 : 4;
  const cx = VIEW_W / 2;
  const cy = 210;
  const dx = q <= 4 ? 120 : 78;
  const dy = q <= 4 ? 110 : 96;
  const col = x % cols;
  const row = Math.floor(x / cols);
  return {
    x: cx + (col - (cols - 1) / 2) * dx,
    y: cy + (row - 0.5) * dy,
  };
};

/** 圆环布局：非零元素按 α 的幂排成一圈 */
const ringPosition = (index: number, count: number): { x: number; y: number } => {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
  return {
    x: VIEW_W / 2 + 150 * Math.cos(angle),
    y: 215 + 150 * Math.sin(angle),
  };
};

export function createViz() {
  // 第一节
  let figA: { svg: SVGSVGElement; layer: SVGGElement } | null = null;
  let readsA: { q: ReturnType<typeof readout>; mod: ReturnType<typeof readout> } | null = null;

  // 第二节
  const state = { element: 2, showOrbits: true };
  let figB: { svg: SVGSVGElement; layer: SVGGElement } | null = null;
  let readsB: {
    orbit: ReturnType<typeof readout>;
    length: ReturnType<typeof readout>;
    fixed: ReturnType<typeof readout>;
  } | null = null;

  /** 画 GF(q) 的元素网格；powerRing 为真时改画 α 的幂环 */
  const drawField = (
    layer: SVGGElement,
    field: FiniteField,
    options: {
      ring: number;
      highlightMul: boolean;
    },
  ): void => {
    layer.replaceChildren();
    const { ring } = options;
    const els = elements(field);
    const gen = primitiveElement(field);

    // 幂序列：1, α, α², … 直到回到 1
    const powers: number[] = [];
    if (gen) {
      let v = 1;
      for (let k = 0; k < field.q - 1; k += 1) {
        powers.push(v);
        v = gfMul(v, gen, field);
      }
    }

    const positionOf = (x: number): { x: number; y: number } => {
      const grid = gridPosition(x, field.q);
      if (ring < 0.01 || x === 0) return grid;
      const idx = powers.indexOf(x);
      const ringPos = ringPosition(idx < 0 ? 0 : idx, Math.max(1, field.q - 1));
      return {
        x: grid.x + (ringPos.x - grid.x) * ring,
        y: grid.y + (ringPos.y - grid.y) * ring,
      };
    };

    // 环的引导圈（幂环出现后才画）
    if (ring > 0.02 && gen) {
      const pts = powers.map((_, i) => ringPosition(i, field.q - 1));
      const d = pts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      layer.append(
        el('path', {
          d: `${d} Z`,
          fill: 'none',
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 1.2,
          opacity: ring * 0.8,
        }),
      );
    }

    // 元素点
    for (const x of els) {
      const pos = positionOf(x);
      const isZero = x === 0;
      layer.append(
        el('circle', {
          cx: pos.x,
          cy: pos.y,
          r: isZero ? 20 : 24,
          fill: isZero ? 'var(--bm-bg-tint)' : 'var(--bm-chart-fill)',
        }),
      );
      layer.append(
        el('circle', {
          cx: pos.x,
          cy: pos.y,
          r: isZero ? 20 : 24,
          fill: 'none',
          stroke: 'var(--bm-accent)',
          'stroke-width': isZero ? 1.2 : 1.8,
          opacity: isZero ? 0.4 : 0.75,
        }),
      );
      layer.append(text(pos.x, pos.y + 5, elementLabel(x), { size: 15, color: 'var(--bm-fg-strong)', weight: 600 }));
    }

    // 乘法示例：α · α
    if (options.highlightMul && gen) {
      const product = gfMul(gen, gen, field);
      const from = positionOf(gen);
      const to = positionOf(product);
      layer.append(
        el('path', {
          d: `M ${from.x} ${from.y} Q ${(from.x + to.x) / 2 + 40} ${(from.y + to.y) / 2 - 50} ${to.x} ${to.y}`,
          fill: 'none',
          stroke: 'var(--bm-accent)',
          'stroke-width': 2,
          'stroke-dasharray': '5 4',
        }),
      );
      layer.append(
        text((from.x + to.x) / 2 + 60, (from.y + to.y) / 2 - 46, `${elementLabel(gen)}·${elementLabel(gen)}=${elementLabel(product)}`, {
          size: 13,
          color: 'var(--bm-accent)',
          weight: 600,
        }),
      );
    }

    // 底部：元素个数
    layer.append(
      text(VIEW_W / 2, VIEW_H - 24, `${field.label}：${field.q} 个元素，${field.label} = F₂[x]/(${field.modulus})`, {
        size: 14,
        color: 'var(--bm-fg-muted)',
        weight: 500,
      }),
    );
  };

  const drawA = (t: number): void => {
    const fig = figA;
    if (!fig) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const field = index === 0 ? GF4 : GF8;
    const ring = index < 2 ? 0 : smoothstep(0.05, 0.85, local);
    drawField(fig.layer, field, {
      ring,
      highlightMul: index >= 1 && index < 2,
    });
    readsA?.q.set(index === 0 ? '4' : '8');
    readsA?.mod.set(index === 0 ? 'x²+x+1' : 'x³+x+1');
  };

  const drawB = (): void => {
    const fig = figB;
    if (!fig) return;
    const field = GF8;
    const x = state.element;
    const orbit = frobeniusOrbit(x, field);
    const fixed = fixedPoints(field);

    fig.layer.replaceChildren();
    const els = elements(field);
    const pos = (v: number) => gridPosition(v, field.q);

    // 轨道连线（先画在点下面）
    if (state.showOrbits) {
      for (const o of [...new Set(els.map((v) => frobeniusOrbit(v, field).join(',')))].map(
        (key) => key.split(',').map(Number),
      )) {
        if (o.length < 2) continue;
        const loop = [...o, o[0]];
        for (let i = 0; i < loop.length - 1; i += 1) {
          const a = pos(loop[i]);
          const b = pos(loop[i + 1]);
          fig.layer.append(
            el('line', {
              x1: a.x,
              y1: a.y,
              x2: b.x,
              y2: b.y,
              stroke: 'var(--bm-chart-outline)',
              'stroke-width': 1.6,
              'stroke-dasharray': '4 4',
              opacity: 0.8,
            }),
          );
        }
      }
    }

    // 高亮当前轨道
    if (orbit.length > 1) {
      const loop = [...orbit, orbit[0]];
      for (let i = 0; i < loop.length - 1; i += 1) {
        const a = pos(loop[i]);
        const b = pos(loop[i + 1]);
        fig.layer.append(
          el('line', {
            x1: a.x,
            y1: a.y,
            x2: b.x,
            y2: b.y,
            stroke: 'var(--bm-accent)',
            'stroke-width': 2.6,
            opacity: 0.85,
          }),
        );
      }
    }

    for (const v of els) {
      const p = pos(v);
      const isFixed = fixed.includes(v);
      const onOrbit = orbit.includes(v);
      fig.layer.append(
        el('circle', {
          cx: p.x,
          cy: p.y,
          r: onOrbit ? 24 : 20,
          fill: onOrbit ? 'var(--bm-chart-fill)' : 'var(--bm-bg-tint)',
        }),
      );
      fig.layer.append(
        el('circle', {
          cx: p.x,
          cy: p.y,
          r: onOrbit ? 24 : 20,
          fill: 'none',
          stroke: isFixed ? 'var(--bm-fg-strong)' : 'var(--bm-accent)',
          'stroke-width': isFixed ? 2 : 1.4,
          opacity: onOrbit || isFixed ? 0.85 : 0.35,
        }),
      );
      fig.layer.append(
        text(p.x, p.y + 5, elementLabel(v), {
          size: 14,
          color: 'var(--bm-fg-strong)',
          weight: onOrbit || isFixed ? 600 : 500,
        }),
      );
    }

    // 轨道箭头说明
    fig.layer.append(
      text(VIEW_W / 2, VIEW_H - 24, `Frobenius：x ↦ x²；${elementLabel(x)} → ${elementLabel(frobenius(x, field))}`, {
        size: 14,
        color: 'var(--bm-fg-muted)',
        weight: 500,
      }),
    );

    readsB?.orbit.set(orbit.map((v) => elementLabel(v)).join(' → '));
    readsB?.length.set(String(orbit.length));
    readsB?.fixed.set(fixed.map((v) => elementLabel(v)).join('、'));
  };

  return lesson(
    {
      title: 'pⁿ 个元素',
      intro: '有限域不是凑出来的：把 F₂[x] 商掉一个不可约多项式，就得到 GF(2ⁿ)。',
      seconds: [2.8, 3.8, 3.8],
      captions: [
        'GF(4)：4 个元素，是 F₂ 上的 2 维空间。',
        'GF(8)：8 个元素，维数变成 3 —— 元素个数是 $2^3$。',
        '非零元素连成圈：乘法群是循环群。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        figA = newFigure('GF(4) 与 GF(8) 的元素');
        host.append(figA.svg);
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '构造',
          body: '$F_p[x]/(m)$ 里，$m$ 不可约 —— 商环才没有零因子，才是域。',
          formula: 'GF(p^n)=F_p[x]/(m(x)),\\quad \\deg m=n',
        });
        readsA = {
          q: readout(host, { label: '元素个数', value: '4' }),
          mod: readout(host, { label: '模多项式', value: 'x²+x+1' }),
        };
        hint(host, '$2^n$ 个元素，正好是 $F_2$ 上 $n$ 维空间的大小。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: 'Frobenius 自同构',
      intro: '把每个元素送成它的 $p$ 次幂 —— 这是一个保持加减乘的置换。',
      captions: ['$x\\mapsto x^p$ 是自同构，不动点恰好是素域 $F_p$。'],
      columns: 1,
      mountFigure(host) {
        figB = newFigure('GF(8) 上 Frobenius 的轨道');
        host.append(figB.svg);
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: 'Frobenius',
          body: '特征 $p$ 时 $(x+y)^p=x^p+y^p$，所以这是个域同态；在有限域上它还是双射。',
          formula: '\\sigma(x)=x^p,\\quad \\sigma^2=\\operatorname{id}',
        });
        readsB = {
          orbit: readout(host, { label: '当前轨道' }),
          length: readout(host, { label: '轨道长度' }),
          fixed: readout(host, { label: '不动点（素域）' }),
        };
        slider(host, {
          label: '选一个元素',
          min: 0,
          max: 7,
          step: 1,
          value: state.element,
          format: (value) => elementLabel(Math.round(value)),
          onInput(value) {
            state.element = Math.round(value);
            drawB();
          },
        });
        toggle(host, {
          label: '显示全部轨道',
          value: state.showOrbits,
          onChange(value) {
            state.showOrbits = value;
            drawB();
          },
        });
        hint(host, '$2$ 的阶是 7，所以 $\\alpha$ 是乘法群 $GF(8)^*$ 的生成元。');
        drawB();
      },
      update() {
        // 无时间轴：滑杆与开关驱动
      },
    },
  );
}

/** 供外部核对：GF(8) 的乘法群阶 */
export const gf8GeneratorOrder = multiplicativeOrder(primitiveElement(GF8), GF8);
