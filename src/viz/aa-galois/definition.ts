/**
 * 伽罗瓦理论导引
 *
 * 一句话：中间域和自同构的子群一一对应，次数越大的域，固定它的群越小。
 *
 * 例子：ℚ(√2,√3)/ℚ，群 ≅ ℤ/2 × ℤ/2，阶 4。
 *
 * 第一节（3 幕）：先搭出域塔（三次 2 次扩张），再列出 4 个自同构，
 *   最后把两者连起来 —— 每个中间域对应一个固定子群。
 * 第二节（交互）：选一个中间域，看固定它的子群；反过来也行。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import {
  FIELDS,
  fixedFieldOf,
  fixedSubgroupOf,
  GROUP,
  groupOrder,
  type Automorphism,
} from './math';

const TIMER_A = timing([2.6, 3.6, 4.2]);

const VIEW_W = 760;
const VIEW_H = 480;

/** 域格的节点位置 */
const FIELD_POS: Record<string, { x: number; y: number }> = {
  Q: { x: 210, y: 392 },
  'Q(sqrt2)': { x: 104, y: 246 },
  'Q(sqrt3)': { x: 210, y: 246 },
  'Q(sqrt6)': { x: 316, y: 246 },
  K: { x: 210, y: 100 },
};

/** 群的节点位置（2×2） */
const GROUP_POS: Record<string, { x: number; y: number }> = {
  id: { x: 566, y: 158 },
  sigma: { x: 664, y: 158 },
  tau: { x: 566, y: 268 },
  'sigma-tau': { x: 664, y: 268 },
};

const FIELD_EDGES: ReadonlyArray<[string, string]> = [
  ['Q', 'Q(sqrt2)'],
  ['Q', 'Q(sqrt3)'],
  ['Q', 'Q(sqrt6)'],
  ['Q(sqrt2)', 'K'],
  ['Q(sqrt3)', 'K'],
  ['Q(sqrt6)', 'K'],
];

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

/** 画一个节点：填充圆 + 文字，不加边框 */
const node = (
  layer: SVGGElement,
  pos: { x: number; y: number },
  label: string,
  options: { active: boolean; size?: number; opacity?: number },
): void => {
  const r = options.size ?? 30;
  layer.append(
    el('circle', {
      cx: pos.x,
      cy: pos.y,
      r,
      fill: options.active ? 'var(--bm-chart-fill)' : 'var(--bm-bg-tint)',
      opacity: options.opacity ?? 1,
    }),
  );
  if (options.active) {
    layer.append(
      el('circle', {
        cx: pos.x,
        cy: pos.y,
        r: r + 6,
        fill: 'none',
        stroke: 'var(--bm-accent)',
        'stroke-width': 1.6,
        opacity: 0.6,
      }),
    );
  }
  layer.append(
    text(pos.x, pos.y + 5, label, {
      size: 14,
      color: 'var(--bm-fg-strong)',
      weight: options.active ? 600 : 500,
    }),
  );
};

interface PaintOptions {
  /** 域塔的淡入 0..1 */
  fields: number;
  /** 群的淡入 0..1 */
  groups: number;
  /** 对应连线的淡入 0..1 */
  links: number;
  /** 高亮的中间域 id（null = 不高亮） */
  focusField: string | null;
  /** 高亮的自同构 id 列表 */
  focusGroup: readonly string[];
}

const paint = (layer: SVGGElement, options: PaintOptions): void => {
  layer.replaceChildren();
  const { fields, groups, links, focusField, focusGroup } = options;

  // ── 域塔 ──────────────────────────────────────
  for (const [from, to] of FIELD_EDGES) {
    const a = FIELD_POS[from];
    const b = FIELD_POS[to];
    if (!a || !b) continue;
    layer.append(
      el('line', {
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 2,
        opacity: fields * 0.9,
      }),
    );
  }
  for (const field of FIELDS) {
    const pos = FIELD_POS[field.id];
    if (!pos) continue;
    const active = focusField === field.id;
    node(layer, pos, field.label, {
      active,
      size: field.id === 'K' ? 44 : 32,
      opacity: fields,
    });
    layer.append(
      text(pos.x, pos.y + (field.id === 'K' ? 62 : 48), `[${field.label}:ℚ]=${field.degree}`, {
        size: 12,
        color: 'var(--bm-fg-muted)',
        weight: 400,
      }),
    );
  }

  // ── 群 ────────────────────────────────────────
  for (const g of GROUP) {
    const pos = GROUP_POS[g.id];
    if (!pos) continue;
    const active = focusGroup.includes(g.id);
    node(layer, pos, g.name, { active, size: 28, opacity: groups });
  }
  if (groups > 0.5) {
    layer.append(
      text(615, 350, 'Gal(ℚ(√2,√3)/ℚ)', {
        size: 13,
        color: 'var(--bm-fg-muted)',
        weight: 500,
      }),
    );
  }

  // ── 对应连线 ──────────────────────────────────
  if (links > 0.01) {
    for (const field of FIELDS) {
      const subgroup = fixedSubgroupOf(field.id);
      const from = FIELD_POS[field.id];
      if (!from) continue;
      for (const g of subgroup) {
        const to = GROUP_POS[g.id];
        if (!to) continue;
        const active =
          (focusField === null || focusField === field.id) &&
          (focusGroup.length === 0 || focusGroup.includes(g.id));
        const link = el('line', {
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
          stroke: active ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
          'stroke-width': active ? 2 : 1,
          opacity: links * (active ? 0.55 : 0.12),
        });
        if (!active) link.setAttribute('stroke-dasharray', '3 5');
        layer.append(link);
      }
    }
  }
};

export function createViz() {
  let figA: { svg: SVGSVGElement; layer: SVGGElement } | null = null;
  let readsA: { order: ReturnType<typeof readout>; degree: ReturnType<typeof readout> } | null =
    null;

  const state = { fieldIndex: 2, byField: true };
  let figB: { svg: SVGSVGElement; layer: SVGGElement } | null = null;
  let readsB: {
    field: ReturnType<typeof readout>;
    subgroup: ReturnType<typeof readout>;
    product: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (t: number): void => {
    const fig = figA;
    if (!fig) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const fields = smoothstep(0, 0.35, index === 0 ? local : 1);
    const groups = index === 0 ? 0 : smoothstep(0, 0.45, index === 1 ? local : 1);
    const links = index < 2 ? 0 : smoothstep(0.05, 0.9, local);

    paint(fig.layer, {
      fields,
      groups,
      links,
      focusField: index >= 2 ? 'Q(sqrt3)' : null,
      focusGroup: index >= 2 ? fixedSubgroupOf('Q(sqrt3)').map((g) => g.id) : [],
    });

    readsA?.order.set(String(groupOrder));
    readsA?.degree.set(index >= 1 ? '4' : '4');
  };

  const drawB = (): void => {
    const fig = figB;
    if (!fig) return;
    const field = FIELDS[state.fieldIndex] ?? FIELDS[0];
    const subgroup = fixedSubgroupOf(field.id);

    // 两个视角：按域看（高亮整个子群），或按自同构看（只高亮其中一个与它固定的域）
    const picked = subgroup[state.fieldIndex % subgroup.length] ?? GROUP[0];
    const focusField = state.byField ? field.id : fixedFieldOf(picked);
    const focusGroup = state.byField ? subgroup.map((g) => g.id) : [picked.id];

    paint(fig.layer, {
      fields: 1,
      groups: 1,
      links: 1,
      focusField,
      focusGroup,
    });

    readsB?.field.set(field.label);
    readsB?.subgroup.set(
      subgroup.length === 1
        ? '{id}'
        : `{id, ${subgroup
            .filter((g) => g.id !== 'id')
            .map((g) => g.name)
            .join(', ')}}`,
    );
    readsB?.product.set(
      `${field.degree} × ${subgroup.length} = ${field.degree * subgroup.length}`,
    );
  };

  return lesson(
    {
      title: '域塔与自同构',
      intro: 'ℚ(√2,√3) 可以由 √2 和 √3 两步得到 —— 每步都是 2 次，所以总共 4 次。',
      seconds: [2.6, 3.6, 4.2],
      captions: [
        '三次 2 次扩张叠起来：$[\\mathbb{Q}(\\sqrt{2},\\sqrt{3}):\\mathbb{Q}]=4$。',
        '√2 与 √3 各自可以换号，四种组合都是自同构。',
        '每个中间域对应一个固定子群，次数越大群越小。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        figA = newFigure('域塔与伽罗瓦群');
        host.append(figA.svg);
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '伽罗瓦群',
          body: '四个自同构，每个非恒等元都是 2 阶，所以是 $\\mathbb{Z}/2\\times\\mathbb{Z}/2$。',
          formula: '|G|=4,\\quad G\\cong\\mathbb{Z}/2\\times\\mathbb{Z}/2',
        });
        readsA = {
          order: readout(host, { label: '群阶', value: '4' }),
          degree: readout(host, { label: '扩张次数', value: '4' }),
        };
        hint(host, '次数 × 固定子群的阶 $=4$，这就是伽罗瓦对应的基本定理。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '固定子群',
      intro: '选一个中间域：固定它的那些自同构，组成一个子群。',
      captions: ['中间域与子群一一对应，而且互为反序。'],
      columns: 1,
      mountFigure(host) {
        figB = newFigure('中间域与固定子群的对应');
        host.append(figB.svg);
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: '一一对应',
          body: '域越大，固定它的群越小；两个方向的对应互为反序。',
          formula: '\\{H\\le G\\}\\longleftrightarrow\\{K:F\\le L\\le K\\}',
        });
        readsB = {
          field: readout(host, { label: '中间域' }),
          subgroup: readout(host, { label: '固定子群' }),
          product: readout(host, { label: '次数 × 群阶' }),
        };
        slider(host, {
          label: '选中间域',
          min: 0,
          max: FIELDS.length - 1,
          step: 1,
          value: state.fieldIndex,
          format: (value) => FIELDS[Math.round(value)]?.label ?? '',
          onInput(value) {
            state.fieldIndex = Math.round(value);
            drawB();
          },
        });
        toggle(host, {
          label: '按域看子群',
          value: state.byField,
          onChange(value) {
            state.byField = value;
            drawB();
          },
        });
        hint(
          host,
          '$\\mathbb{Q}$ 固定整个群，$\\mathbb{Q}(\\sqrt{2},\\sqrt{3})$ 只固定 $id$。',
        );
        drawB();
      },
      update() {
        // 无时间轴：滑杆与开关驱动
      },
    },
  );
}

/** 供外部核对：每个中间域都满足 次数 × 子群阶 = 群阶 */
export const galoisProduct = (fieldId: string): number => {
  const field = FIELDS.find((f) => f.id === fieldId);
  return field ? field.degree * fixedSubgroupOf(fieldId).length : 0;
};

export type { Automorphism };
