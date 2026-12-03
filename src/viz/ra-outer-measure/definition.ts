/**
 * 外测度
 *
 * 一句话：集合的外测度，是「用可数个开区间盖住它」的所有可能里，总长度最小的那个。
 *
 * 第一节三幕：
 *   ① [0,1] 里的有理数点摆出来 —— 稠密，直觉上像占满了；
 *   ② 但它们能排队：第 k 个点只配一个长 ε/2^k 的开区间，总长最多 ε；
 *   ③ 换成 [0,1] 自己：三个重叠区间总长 1.40，消掉重叠才降到 1 —— 外测度是下确界。
 * 第二节把 ε 与点数交给读者，看着总长 ε(1−2^{−n}) 一路压到 ε 以下。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  LOOSE_COVER,
  TIGHT_COVER,
  blendSpan,
  geometricSum,
  lengthOf,
  rationalCover,
  rationals,
  totalLength,
} from './math';

const W = 440;
const H = 320;
const AX0 = 40;
const AX1 = 418;
const AXW = AX1 - AX0;
/** 长度条的标尺：1 个单位 = 252px，Σ 到 1.4 也放得下 */
const BAR_SCALE = AXW / 1.5;
const AXIS_Y = 160;

const sx = (v: number): number => AX0 + v * AXW;

const TIMER = timing([3.4, 5.2, 4.6]);
const ENDS = TIMER.ends;

function txt(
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
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    style: [
      'font-family: var(--bm-font-sans)',
      `font-size: ${options.size ?? 16}px`,
      `fill: ${options.fill ?? 'var(--bm-fg-strong)'}`,
      `font-weight: ${options.weight ?? 500}`,
      'font-variant-numeric: tabular-nums',
    ].join(';'),
  });
  if (options.opacity !== undefined) node.setAttribute('opacity', String(options.opacity));
  node.textContent = content;
  return node;
}

function rect(
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  rx = 4,
  opacity = 1,
): SVGRectElement {
  const node = el('rect', {
    x,
    y,
    width: Math.max(0.4, width),
    height,
    rx,
    fill,
  });
  if (opacity < 1) node.setAttribute('opacity', String(opacity));
  return node;
}

/** 数轴：0 到 1，带刻度 */
function axis(g: SVGGElement): void {
  g.append(
    el('line', {
      x1: AX0,
      y1: AXIS_Y,
      x2: AX1,
      y2: AXIS_Y,
      stroke: 'var(--bm-chart-axis)',
      'stroke-width': 1.4,
    }),
  );
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    g.append(
      el('line', {
        x1: sx(v),
        y1: AXIS_Y - 4,
        x2: sx(v),
        y2: AXIS_Y + 4,
        stroke: 'var(--bm-chart-tick)',
        'stroke-width': 1,
      }),
    );
    g.append(txt(sx(v), AXIS_Y + 24, String(v), { size: 13, fill: 'var(--bm-fg-muted)' }));
  }
}

/** 覆盖总长的横条：轨道 + 实心段 + 长度 1 的参考线 */
function lengthBar(
  g: SVGGElement,
  total: number,
  y: number,
  options: { caption?: string; segments?: number[]; colors?: string[] } = {},
): void {
  g.append(rect(AX0, y, BAR_SCALE * 1.5, 14, 'var(--bm-brand-a08)', 7));
  const segments = options.segments;
  if (segments) {
    let acc = 0;
    for (let i = 0; i < segments.length; i += 1) {
      const width = segments[i] * BAR_SCALE;
      g.append(
        rect(AX0 + acc * BAR_SCALE, y, width, 14, options.colors?.[i] ?? 'var(--bm-chart-fill)', 0),
      );
      acc += segments[i];
    }
  } else {
    g.append(rect(AX0, y, total * BAR_SCALE, 14, 'var(--bm-chart-fill)', 7));
  }
  g.append(
    el('line', {
      x1: AX0 + BAR_SCALE,
      y1: y - 8,
      x2: AX0 + BAR_SCALE,
      y2: y + 22,
      stroke: 'var(--bm-chart-divider)',
      'stroke-width': 1,
      'stroke-dasharray': '3 4',
    }),
  );
  g.append(
    txt(AX0 + BAR_SCALE + 8, y + 12, '1', { size: 13, fill: 'var(--bm-fg-muted)', anchor: 'start' }),
  );
  if (options.caption) {
    g.append(txt(AX1, y - 12, options.caption, { size: 14, fill: 'var(--bm-fg-muted)', anchor: 'end' }));
  }
}

export function createViz() {
  let root: SVGGElement | null = null;
  let readCount: ReturnType<typeof readout> | null = null;
  let readTotal: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!root) return;
    const { index, local } = phaseOf(t, ENDS);
    root.replaceChildren();
    const g = el('g', {});
    root.append(g);

    if (index === 0) {
      const values = rationals(36);
      axis(g);
      g.append(
        txt(AX0, 46, '把 [0,1] 里的有理数点一个个摆出来', {
          size: 17,
          fill: 'var(--bm-fg-default)',
          anchor: 'start',
        }),
      );
      values.forEach((value, i) => {
        const appear = smoothstep(0, 0.75, local * 1.4 - i * 0.012);
        const dot = el('circle', {
          cx: sx(value),
          cy: AXIS_Y,
          r: 5.5,
          fill: 'var(--bm-chart-dot)',
        });
        dot.setAttribute('opacity', String(appear));
        g.append(dot);
      });
      g.append(
        txt(AX0, 238, '任意一个小区间里都还有有理数', {
          size: 15,
          fill: 'var(--bm-fg-muted)',
          anchor: 'start',
        }),
      );
      g.append(
        txt(AX0, 264, '直觉上它该占满整段', { size: 15, fill: 'var(--bm-fg-muted)', anchor: 'start' }),
      );
      readCount?.set('可数无限');
      readTotal?.set('直觉：1');
      return;
    }

    if (index === 1) {
      const epsilon = 0.4;
      const count = 36;
      const grow = smoothstep(0, 0.35, local);
      const spans = rationalCover(epsilon, count);
      const total = totalLength(spans);

      axis(g);
      g.append(
        txt(AX0, 46, '第 k 个点只配一个长 ε/2ᵏ 的开区间（ε=0.4）', {
          size: 16,
          fill: 'var(--bm-fg-default)',
          anchor: 'start',
        }),
      );

      spans.forEach((span, i) => {
        const len = lengthOf(i + 1, epsilon);
        const half = (len * grow) / 2;
        const value = (span.a + span.b) / 2;
        const left = sx(value - half);
        const right = sx(value + half);
        // 小于一个像素的区间按最小宽度画，否则看不见
        g.append(rect(left, AXIS_Y - 22, Math.max(2, right - left), 9, 'var(--bm-chart-fill)', 2, 0.75));
        g.append(el('circle', { cx: sx(value), cy: AXIS_Y, r: 3.6, fill: 'var(--bm-chart-dot)' }));
      });

      lengthBar(g, total, 224, {
        caption: `总长 ${total.toFixed(3)} < ε = ${epsilon}`,
      });
      g.append(
        txt(AX0, 274, '长的盖住大块，短的几乎看不见', {
          size: 14,
          fill: 'var(--bm-fg-muted)',
          anchor: 'start',
        }),
      );
      g.append(
        txt(AX0, 296, '可它们加起来仍不到 ε', { size: 14, fill: 'var(--bm-fg-muted)', anchor: 'start' }),
      );

      readCount?.set(String(count));
      readTotal?.set(total.toFixed(3));
      return;
    }

    // 第三幕：三个重叠区间 → 消重叠
    const p = smoothstep(0.12, 0.92, local);
    const spans = LOOSE_COVER.map((span, i) => blendSpan(span, TIGHT_COVER[i], p));
    const total = totalLength(spans);

    g.append(
      txt(AX0, 46, '[0,1] 的三个覆盖区间：重叠让总长虚高', {
        size: 16,
        fill: 'var(--bm-fg-default)',
        anchor: 'start',
      }),
    );

    const rowColors = ['var(--bm-brand-a22)', 'var(--bm-brand-a40)', 'var(--bm-brand-a55)'];
    spans.forEach((span, i) => {
      const y = 72 + i * 28;
      g.append(rect(sx(span.a), y, sx(span.b) - sx(span.a), 15, 'var(--bm-chart-fill)', 7, 0.5));
      g.append(
        txt(sx(span.a) + 10, y + 12, `${(span.b - span.a).toFixed(2)}`, {
          size: 13,
          fill: 'var(--bm-fg-muted)',
          anchor: 'start',
        }),
      );
    });

    lengthBar(g, total, 184, {
      segments: spans.map((span) => span.b - span.a),
      colors: rowColors,
      caption: `三段首尾相接：Σ = ${total.toFixed(2)}`,
    });
    g.append(
      txt(AX0, 234, '消掉重叠，Σ 降到 1.00 —— 再往下不可能', {
        size: 14,
        fill: 'var(--bm-fg-muted)',
        anchor: 'start',
      }),
    );
    g.append(
      txt(AX0, 256, '盖住长度 1 的一段，至少要 1', {
        size: 14,
        fill: 'var(--bm-fg-muted)',
        anchor: 'start',
      }),
    );

    readCount?.set(String(spans.length));
    readTotal?.set(total.toFixed(2));
  };

  /* ── 第二节：自己调 ε 与点数 ── */
  let liveRoot: SVGGElement | null = null;
  let liveEpsilon = 0.4;
  let liveCount = 24;
  let readLiveTotal: ReturnType<typeof readout> | null = null;
  let readLiveBound: ReturnType<typeof readout> | null = null;

  const drawLive = (): void => {
    if (!liveRoot) return;
    liveRoot.replaceChildren();
    const g = el('g', {});
    liveRoot.append(g);

    const spans = rationalCover(liveEpsilon, liveCount);
    const total = totalLength(spans);

    axis(g);
    g.append(
      txt(AX0, 46, `${liveCount} 个有理点，每个配一个开区间`, {
        size: 16,
        fill: 'var(--bm-fg-default)',
        anchor: 'start',
      }),
    );
    spans.forEach((span) => {
      const left = sx(span.a);
      const right = sx(span.b);
      g.append(rect(left, AXIS_Y - 22, Math.max(1.8, right - left), 9, 'var(--bm-chart-fill)', 2, 0.75));
      g.append(
        el('circle', { cx: (left + right) / 2, cy: AXIS_Y, r: 3.2, fill: 'var(--bm-chart-dot)' }),
      );
    });

    lengthBar(g, total, 224, {
      caption: `总长 ${total.toFixed(3)} ≤ ε = ${liveEpsilon.toFixed(2)}`,
    });
    g.append(
      txt(AX0, 274, 'ε 想多小就多小：再小的 ε 也有覆盖', {
        size: 14,
        fill: 'var(--bm-fg-muted)',
        anchor: 'start',
      }),
    );
    g.append(
      txt(AX0, 296, '所以 [0,1] 里有理数的外测度是 0', {
        size: 14,
        fill: 'var(--bm-fg-muted)',
        anchor: 'start',
      }),
    );

    readLiveTotal?.set(total.toFixed(3));
    readLiveBound?.set(geometricSum(liveEpsilon, liveCount).toFixed(3));
  };

  return lesson(
    {
      title: '盖住它，量最短的那次',
      intro: '外测度不是「量出来的」，是「盖出来的」：所有可数覆盖里，总长的下确界。',
      seconds: [3.4, 5.2, 4.6],
      captions: [
        '有理数在 [0,1] 里稠密，直觉上它该占满整段。',
        '把有理数排成队，第 k 个只分到 ε/2ᵏ —— 总长最多 ε。',
        '换成 [0,1]：重叠消掉才降到 1，再压不下去。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '用可数个开区间覆盖有理数点与区间，并比较总长',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '外测度',
          body: '把所有可数开区间覆盖的总长收成一个数集，取它的下确界。',
          formula: 'm^*(A)=\\inf\\sum_k |I_k|',
        });
        readCount = readout(host, { label: '区间个数' });
        readTotal = readout(host, { label: '总长 Σ|Iₖ|' });
        hint(host, '可数集的外测度可以是 0，哪怕它稠密；区间 [0,1] 的外测度只能是 1。');
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '把 ε 压下去',
      intro: '拖 ε：覆盖总长跟着缩，而且永远不超过 ε 本身。',
      captions: ['ε 任意小，总长就任意小 —— 这正是下确界为 0 的意思。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '调整 ε 与点数，观察覆盖总长趋于 0',
        });
        liveRoot = el('g', {});
        svg.append(liveRoot);
        host.append(svg);
        drawLive();
      },
      mountPanel(host) {
        slider(host, {
          label: 'ε（每层预算）',
          min: 0.05,
          max: 0.8,
          step: 0.01,
          value: liveEpsilon,
          format: (v) => v.toFixed(2),
          onInput(value) {
            liveEpsilon = value;
            drawLive();
          },
        });
        slider(host, {
          label: '覆盖的点数 n',
          min: 4,
          max: 44,
          step: 1,
          value: liveCount,
          format: (v) => `${v} 个`,
          onInput(value) {
            liveCount = value;
            drawLive();
          },
        });
        readLiveTotal = readout(host, { label: '总长 Σ' });
        readLiveBound = readout(host, { label: '上限 ε(1−2⁻ⁿ)' });
        hint(host, '点数再多，总长也只会趋近 ε 而不会超过它；ε 任意，所以下确界是 0。');
        drawLive();
      },
      update() {
        /* 无时间轴：由滑杆驱动 */
      },
    },
  );
}
