/**
 * 图着色与平面图
 *
 * 一句话：给相邻顶点换不同颜色，最少用几种；平面图的边数还藏着一条硬上界。
 *
 * 第一节（3 幕动画）：在奇圈 $C_5$ 上贪心着色，看颜色从 1 种加到 3 种，
 *   说明奇圈离不开第 3 种颜色。
 * 第二节（交互）：切换图，右侧读出顶点数、边数、色数与平面边数上界，
 *   边数超过上界时用暖色提示「这不是平面图」。
 */
import { phaseOf, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, toggle } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import {
  GRAPH_C4,
  GRAPH_C5,
  GRAPH_K33,
  GRAPH_K5,
  circularPositions,
  chromaticNumber,
  edgeCount,
  greedyColoring,
  isBipartite,
  planarEdgeBound,
  type Graph,
} from './math';

const VIEW_W = 760;
const VIEW_H = 440;
const CX = 380;
const CY = 200;
const RAD = 120;

/**
 * 三种颜色都用蓝色系，只靠深浅区分。
 * 暖色只在「非平面」这种「不满足条件」时出现。
 */
const COLOR_FILL = ['var(--bm-brand-a24)', 'var(--bm-chart-line)', 'var(--bm-blue-900)'] as const;
const COLOR_LABEL = ['色 1', '色 2', '色 3'] as const;

const TIMER_SECONDS = [3.0, 3.2, 3.4];
const TIMER = (() => {
  const total = TIMER_SECONDS.reduce((a, b) => a + b, 0);
  let acc = 0;
  return TIMER_SECONDS.map((sec) => {
    const from = acc / total;
    acc += sec;
    return { from, to: acc / total, seconds: sec };
  });
})();
const SEG_END = TIMER.map((s) => s.to);

interface TextOpts {
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  opacity?: number;
  weight?: number;
}

function addText(g: SVGGElement, x: number, y: number, content: string, opts: TextOpts = {}): void {
  const node = el('text', {
    x,
    y,
    'text-anchor': opts.anchor ?? 'start',
    'font-size': opts.size ?? 14,
    'font-weight': opts.weight ?? 400,
    fill: opts.color ?? 'var(--bm-fg-default)',
    opacity: opts.opacity ?? 1,
  });
  node.textContent = content;
  g.append(node);
}

/** 画一个简单图：边、顶点、顶点标签 */
function drawGraph(
  g: SVGGElement,
  graph: Graph,
  positions: ReadonlyArray<readonly [number, number]>,
  color: (Map<string, number> | null) = null,
  options: {
    edgeAlpha?: number;
    showEdges?: boolean;
    fade?: number;
  } = {},
): void {
  const { edgeAlpha = 1, showEdges = true, fade = 1 } = options;
  const index = new Map<string, number>();
  graph.vertices.forEach((v, i) => index.set(v, i));

  if (showEdges) {
    const drawn = new Set<string>();
    for (const v of graph.vertices) {
      const [x1, y1] = positions[index.get(v) ?? 0];
      for (const u of graph.adj[v] ?? []) {
        const key = [v, u].sort().join('|');
        if (drawn.has(key)) continue;
        drawn.add(key);
        const [x2, y2] = positions[index.get(u) ?? 0];
        g.append(
          el('line', {
            x1,
            y1,
            x2,
            y2,
            stroke: 'var(--bm-chart-outline)',
            'stroke-width': 1.6,
            opacity: edgeAlpha * fade,
          }),
        );
      }
    }
  }

  graph.vertices.forEach((v) => {
    const [x, y] = positions[index.get(v) ?? 0];
    const c = color?.get(v);
    g.append(
      el('circle', {
        cx: x,
        cy: y,
        r: 20,
        fill: c && c <= 3 ? COLOR_FILL[c - 1] : 'var(--bm-bg-surface)',
        stroke: c ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
        'stroke-width': 2,
        opacity: fade,
      }),
    );
    addText(g, x, y + 5, v, {
      size: 14,
      anchor: 'middle',
      color: c ? '#fff' : 'var(--bm-fg-strong)',
      weight: 600,
      opacity: fade,
    });
  });
}

/** 左上角的小色卡：三种蓝色 + 对应色号 */
function drawColorLegend(g: SVGGElement, opacity = 1): void {
  COLOR_FILL.forEach((fill, i) => {
    const x = 50 + i * 78;
    g.append(
      el('circle', {
        cx: x,
        cy: 44,
        r: 11,
        fill,
        stroke: 'var(--bm-accent)',
        'stroke-width': 1.5,
        opacity,
      }),
    );
    addText(g, x + 17, 48, COLOR_LABEL[i], {
      size: 12,
      color: 'var(--bm-fg-muted)',
      opacity,
    });
  });
}

export function createViz(): VizDefinition {
  /* ── 第一节：C₅ 上贪心着色 ───────────────────────── */
  let root: SVGGElement | null = null;
  let usedRead: ReturnType<typeof readout> | null = null;

  const drawPartOne = (t: number): void => {
    const g = root;
    if (!g) return;
    g.replaceChildren();

    const { index, local } = phaseOf(t, SEG_END);
    const positions = circularPositions(GRAPH_C5.vertices.length, CX, CY, RAD);

    // 贪心顺序：1,2,3,4,5
    const order = [...GRAPH_C5.vertices];
    const fullColor = greedyColoring(GRAPH_C5, order);

    // 幕内已染的顶点数
    const painted = Math.ceil(local * order.length - 1e-9);
    const color = new Map<string, number>();
    for (let i = 0; i < Math.max(0, Math.min(painted, order.length)); i += 1) {
      color.set(order[i], fullColor.get(order[i]) as number);
    }

    drawColorLegend(g, index === 0 ? smoothstep(0.05, 0.5, local) : 1);
    drawGraph(g, GRAPH_C5, positions, color, {
      edgeAlpha: index === 0 ? smoothstep(0.1, 0.5, local) : 1,
      fade: 1,
    });

    // 逐点标注：正在染的顶点上方一个小标记
    if (index >= 1) {
      const active = Math.min(order.length - 1, Math.floor(local * order.length + 1e-9));
      if (active >= 0) {
        const [x, y] = positions[active];
        g.append(
          el('circle', {
            cx: x,
            cy: y,
            r: 26,
            fill: 'none',
            stroke: 'var(--bm-accent)',
            'stroke-width': 2.4,
            opacity: index === 1 ? smoothstep(0.1, 0.6, local) : 1,
          }),
        );
        addText(g, x, y - 36, `染 $${order[active]}$`, {
          size: 13,
          anchor: 'middle',
          color: 'var(--bm-accent)',
          weight: 600,
          opacity: index === 1 ? smoothstep(0.1, 0.6, local) : 1,
        });
      }
    }

    if (index >= 2) {
      const show = smoothstep(0.1, 0.6, local);
      g.append(
        el('rect', {
          x: 60,
          y: 350,
          width: VIEW_W - 120,
          height: 56,
          rx: 16,
          fill: 'var(--bm-brand-a05)',
          opacity: show,
        }),
      );
      addText(
        g,
        VIEW_W / 2,
        386,
        '奇圈染完要 3 色：第 5 个点与两个已染邻居都不同，$\\chi(C_5)=3$',
        {
          size: 16,
          anchor: 'middle',
          color: 'var(--bm-fg-strong)',
          weight: 600,
          opacity: show,
        },
      );
    }

    if (usedRead) usedRead.set(String(Math.max(0, ...color.values())));
  };

  /* ── 第二节：切换图，看色数与平面边数上界 ────────── */
  let rootB: SVGGElement | null = null;
  let nRead: ReturnType<typeof readout> | null = null;
  let mRead: ReturnType<typeof readout> | null = null;
  let chiRead: ReturnType<typeof readout> | null = null;
  let boundRead: ReturnType<typeof readout> | null = null;
  let verdict: HTMLElement | null = null;
  let current: Graph = GRAPH_C5;
  let toggles: Array<ReturnType<typeof toggle>> = [];

  const OPTIONS: Array<{ graph: Graph; label: string }> = [
    { graph: GRAPH_C5, label: '奇圈 $C_5$' },
    { graph: GRAPH_C4, label: '偶圈 $C_4$' },
    { graph: GRAPH_K5, label: '完全图 $K_5$' },
    { graph: GRAPH_K33, label: '二部完全图 $K_{3,3}$' },
  ];

  const drawPartTwo = (): void => {
    const g = rootB;
    if (!g) return;
    g.replaceChildren();

    const positions = circularPositions(current.vertices.length, CX, CY, RAD);
    const chi = chromaticNumber(current);
    const m = edgeCount(current);
    const n = current.vertices.length;
    const bound = planarEdgeBound(current).bound;
    const exceeds = planarEdgeBound(current).exceeds;
    void isBipartite;
    void n;

    drawColorLegend(g);
    drawGraph(g, current, positions, greedyColoring(current, [...current.vertices]), {
      edgeAlpha: 0.9,
    });

    // 结论条
    const barY = 350;
    g.append(
      el('rect', {
        x: 60,
        y: barY,
        width: VIEW_W - 120,
        height: 58,
        rx: 16,
        fill: exceeds ? 'var(--bm-status-warning-surface)' : 'var(--bm-brand-a05)',
      }),
    );
    addText(
      g,
      VIEW_W / 2,
      barY + 26,
      exceeds ? `$m=${m}>${bound}$：超出平面图边数上界，不是平面图` : `$m=${m}\\le${bound}$：边数没超上界，可能平面`,
      {
        size: 16,
        anchor: 'middle',
        color: exceeds ? 'var(--bm-status-warning)' : 'var(--bm-fg-strong)',
        weight: 600,
      },
    );
    addText(
      g,
      VIEW_W / 2,
      barY + 46,
      exceeds
        ? '$K_5$、$K_{3,3}$ 都因此非平面；平面图至多需要四种颜色'
        : '平面图的四色定理说：$\\chi\\le4$，五色定理更早就证了',
      {
        size: 12,
        anchor: 'middle',
        color: 'var(--bm-fg-muted)',
      },
    );

    if (nRead) nRead.set(String(n));
    if (mRead) mRead.set(String(m));
    if (chiRead) chiRead.set(String(chi));
    if (boundRead) boundRead.set(String(bound));
    if (verdict) {
      const value = verdict.querySelector<HTMLElement>('.kit-readout__value');
      if (value) {
        value.style.color = exceeds ? 'var(--bm-status-warning)' : 'var(--bm-fg-strong)';
        value.textContent = exceeds ? '非平面' : '可能平面';
      }
    }
  };

  return lesson(
    {
      title: '一、奇圈离不开第三种颜色',
      intro: '给相邻顶点染不同色，贪心着色逐个顶点推进，看颜色够不够用。',
      seconds: TIMER_SECONDS,
      captions: [
        '在 $C_5$ 上按顺序贪心着色，边先露出来，颜色还没定。',
        '每个点取不冲突的最小颜色，颜色数随顶点数一起涨。',
        '奇圈第 5 个点与两个邻居都冲突：$C_5$ 必须用 3 色。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '奇圈 C5 的贪心着色过程',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        drawPartOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '贪心着色',
          body: '按顶点顺序逐个取与已染邻居不冲突的最小颜色。',
          formula: '\\chi(G)\\le\\Delta(G)+1',
        });
        usedRead = readout(host, { label: '当前用到的颜色数', value: '0' });
        hint(host, '相邻顶点必须异色；色数 $\\chi(G)$ 是够用的最少颜色数。');
        drawPartOne(0);
      },
      update(t) {
        drawPartOne(t);
      },
    },
    {
      title: '二、边数与平面图的界',
      captions: ['切换图形，看色数、边数，以及平面图边数上界是否被突破。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '不同图的着色与平面边数上界',
        });
        rootB = el('g', {});
        svg.append(rootB);
        host.append(svg);
        drawPartTwo();
      },
      mountPanel(host) {
        for (const option of OPTIONS) {
          toggles.push(
            toggle(host, {
              label: option.label,
              value: current === option.graph,
              onChange(value) {
                if (value) {
                  current = option.graph;
                  drawPartTwo();
                }
                // 同步其他按钮的选中态，避免出现两个同时亮着
                toggles.forEach((handle, i) => handle.set(OPTIONS[i].graph === current));
              },
            }),
          );
        }
        nRead = readout(host, { label: '顶点数 $n$', value: '0' });
        mRead = readout(host, { label: '边数 $m$', value: '0' });
        chiRead = readout(host, { label: '色数 $\\chi(G)$', value: '0' });
        boundRead = readout(host, { label: '平面边数上界', value: '0' });
        verdict = document.createElement('div');
        verdict.className = 'kit-readout';
        const lab = document.createElement('span');
        lab.className = 'kit-readout__label';
        lab.textContent = '平面性';
        const val = document.createElement('span');
        val.className = 'kit-readout__value';
        verdict.append(lab, val);
        host.append(verdict);
        hint(
          host,
          '平面图边数上界：一般图 $3n-6$，二部图 $2n-4$。$K_5$ 的 $m=10>9$，$K_{3,3}$ 的 $m=9>8$。',
        );
        drawPartTwo();
      },
      update() {
        // 无时间轴：切换驱动
      },
    },
  );
}
