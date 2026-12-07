/**
 * 匹配与 Hall 定理
 *
 * 一句话：能不能把左部和右部一一配满，看每个左部子集的邻居够不够多。
 *
 * 第一节（3 幕动画）：在图 A 上逐条增广，看匹配边一条条长出来，最终配满。
 * 第二节（交互）：切到图 B，用户选一个左部子集 S，
 *   图上高亮 N(S)，右侧读出 |S| 与 |N(S)|，不满足 Hall 条件时用暖色提示。
 */
import { phaseOf, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, toggle } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { GRAPH_A, GRAPH_B, matchingSteps, neighborhood } from './math';

const VIEW_W = 760;
const VIEW_H = 440;

/** 左部在左、右部在右，两根竖排 */
const L_X = 150;
const R_X = 560;
const Y_TOP = 70;
const Y_STEP = 120;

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

const STEP_COUNT = matchingSteps(GRAPH_A).length;

function nodePos(side: 'L' | 'R', index: number): [number, number] {
  return [side === 'L' ? L_X : R_X, Y_TOP + index * Y_STEP];
}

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

/** 画一个二部图：先边，再点，最后标签 */
function drawGraph(
  g: SVGGElement,
  graph: { left: readonly string[]; right: readonly string[]; edges: Readonly<Record<string, readonly string[]>> },
  options: {
    edgeAlpha?: number;
    edgeColor?: string;
    matched?: ReadonlySet<string>;
    highlightLeft?: ReadonlySet<string>;
    highlightRight?: ReadonlySet<string>;
    highlightOpacity?: number;
    highlightColor?: string;
    fade?: number;
  } = {},
): void {
  const {
    edgeAlpha = 1,
    edgeColor = 'var(--bm-chart-outline)',
    matched = new Set<string>(),
    highlightLeft = new Set<string>(),
    highlightRight = new Set<string>(),
    highlightOpacity = 1,
    highlightColor = 'var(--bm-status-warning)',
    fade = 1,
  } = options;

  const leftIndex = new Map<string, number>();
  graph.left.forEach((name, i) => leftIndex.set(name, i));
  const rightIndex = new Map<string, number>();
  graph.right.forEach((name, i) => rightIndex.set(name, i));

  // 边：未匹配用淡虚线，匹配边用实线加粗
  for (const l of graph.left) {
    const [lx, ly] = nodePos('L', leftIndex.get(l) ?? 0);
    for (const r of graph.edges[l] ?? []) {
      const [rx, ry] = nodePos('R', rightIndex.get(r) ?? 0);
      const isMatch = matched.has(`${l}|${r}`);
      g.append(
        el('line', {
          x1: lx,
          y1: ly,
          x2: rx,
          y2: ry,
          stroke: isMatch ? 'var(--bm-chart-line)' : edgeColor,
          'stroke-width': isMatch ? 3.2 : 1.4,
          ...(isMatch ? {} : { 'stroke-dasharray': '5 5' }),
          'stroke-linecap': 'round',
          opacity: edgeAlpha * fade,
        }),
      );
    }
  }

  // 邻居集高亮：右部点圈一层暖色虚线
  for (const r of graph.right) {
    if (!highlightRight.has(r)) continue;
    const [rx, ry] = nodePos('R', rightIndex.get(r) ?? 0);
    g.append(
      el('circle', {
        cx: rx,
        cy: ry,
        r: 26,
        fill: 'none',
        stroke: highlightColor,
        'stroke-width': 2.4,
        'stroke-dasharray': '5 4',
        opacity: highlightOpacity * fade,
      }),
    );
  }

  // 点：左部被选中时用强调色填充
  graph.left.forEach((name) => {
    const [x, y] = nodePos('L', leftIndex.get(name) ?? 0);
    const on = highlightLeft.has(name);
    g.append(
      el('circle', {
        cx: x,
        cy: y,
        r: 15,
        fill: on ? 'var(--bm-accent)' : 'var(--bm-bg-surface)',
        stroke: 'var(--bm-accent)',
        'stroke-width': 2,
        opacity: fade,
      }),
    );
    addText(g, x, y + 5, name, {
      size: 14,
      anchor: 'middle',
      color: on ? '#fff' : 'var(--bm-fg-strong)',
      weight: 600,
      opacity: fade,
    });
  });

  graph.right.forEach((name) => {
    const [x, y] = nodePos('R', rightIndex.get(name) ?? 0);
    const on = highlightRight.has(name);
    g.append(
      el('circle', {
        cx: x,
        cy: y,
        r: 15,
        fill: on ? 'var(--bm-chart-fill)' : 'var(--bm-bg-surface)',
        stroke: on ? highlightColor : 'var(--bm-accent)',
        'stroke-width': 2,
        opacity: fade,
      }),
    );
    addText(g, x, y + 5, name, {
      size: 14,
      anchor: 'middle',
      color: 'var(--bm-fg-strong)',
      weight: 600,
      opacity: fade,
    });
  });
}

export function createViz(): VizDefinition {
  /* ── 第一节：图 A 上逐条增广 ───────────────────────── */
  let root: SVGGElement | null = null;
  let sizeRead: ReturnType<typeof readout> | null = null;

  const drawPartOne = (t: number): void => {
    const g = root;
    if (!g) return;
    g.replaceChildren();

    const { index, local } = phaseOf(t, SEG_END);

    const steps = matchingSteps(GRAPH_A);
    // 已画出的匹配边数：幕内按 local 线性推进
    const shown = Math.floor(local * STEP_COUNT + 1e-9);
    const matched = new Set<string>();
    for (let i = 0; i < Math.min(shown, steps.length); i += 1) {
      matched.add(`${steps[i].edge[0]}|${steps[i].edge[1]}`);
    }

    const partsAlpha = index === 0 ? smoothstep(0.1, 0.55, local) : 1;
    drawGraph(g, GRAPH_A, { matched, edgeAlpha: partsAlpha });

    if (index >= 1) {
      const show = index === 1 ? smoothstep(0.1, 0.7, local) : 1;
      // 高亮当前正在落的那条边
      const active = Math.min(steps.length - 1, Math.floor(local * STEP_COUNT + 1e-9));
      const [l, r] = steps[active].edge;
      const [lx, ly] = nodePos('L', GRAPH_A.left.indexOf(l));
      const [rx, ry] = nodePos('R', GRAPH_A.right.indexOf(r));
      g.append(
        el('line', {
          x1: lx,
          y1: ly,
          x2: rx,
          y2: ry,
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 5,
          'stroke-linecap': 'round',
          opacity: show,
        }),
      );
      addText(g, (lx + rx) / 2, (ly + ry) / 2 - 10, `${l}—${r}`, {
        size: 12,
        anchor: 'middle',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: show,
      });
    }

    if (index >= 2) {
      const show = smoothstep(0.1, 0.62, local);
      // 结论卡：盖在图下方
      g.append(
        el('rect', {
          x: 60,
          y: 360,
          width: VIEW_W - 120,
          height: 56,
          rx: 16,
          fill: 'var(--bm-brand-a05)',
          opacity: show,
        }),
      );
      addText(g, VIEW_W / 2, 396, '三条匹配边，a、b、c 全部配对：完美匹配存在', {
        size: 16,
        anchor: 'middle',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: show,
      });
    }

    if (sizeRead) sizeRead.set(String(matched.size));
  };

  /* ── 第二节：图 B 的 Hall 条件，用户选子集 ────────── */
  let rootB: SVGGElement | null = null;
  let sRead: ReturnType<typeof readout> | null = null;
  let nRead: ReturnType<typeof readout> | null = null;
  let verdict: HTMLElement | null = null;
  let selectedB = new Set<string>();
  let useB = true;

  const currentGraph = (): (typeof GRAPH_A | typeof GRAPH_B) => (useB ? GRAPH_B : GRAPH_A);

  const drawPartTwo = (): void => {
    const g = rootB;
    if (!g) return;
    g.replaceChildren();

    const graph = currentGraph();
    const chosen = useB ? selectedB : new Set(graph.left);
    const nSet = new Set(neighborhood(graph, [...chosen]));
    const ok = nSet.size >= chosen.size;

    drawGraph(g, graph, {
      highlightLeft: chosen,
      highlightRight: nSet,
      highlightOpacity: 1,
      highlightColor: ok ? 'var(--bm-accent)' : 'var(--bm-status-warning)',
    });

    // 判定条
    const barY = 350;
    g.append(
      el('rect', {
        x: 60,
        y: barY,
        width: VIEW_W - 120,
        height: 58,
        rx: 16,
        fill: ok ? 'var(--bm-brand-a05)' : 'var(--bm-status-warning-surface)',
      }),
    );
    const s = chosen.size;
    const n = nSet.size;
    addText(
      g,
      VIEW_W / 2,
      barY + 26,
      ok ? `|S|=${s}≤|N(S)|=${n}：Hall 条件满足` : `|S|=${s}>|N(S)|=${n}：Hall 条件不满足`,
      {
        size: 16,
        anchor: 'middle',
        color: ok ? 'var(--bm-fg-strong)' : 'var(--bm-status-warning)',
        weight: 600,
      },
    );
    addText(
      g,
      VIEW_W / 2,
      barY + 46,
      ok ? '继续检查其他子集，全部通过就有完美匹配' : '存在这样的 S，因此不存在完美匹配',
      {
        size: 12,
        anchor: 'middle',
        color: 'var(--bm-fg-muted)',
      },
    );

    if (sRead) sRead.set(String(s));
    if (nRead) nRead.set(String(n));
    if (verdict) {
      const value = verdict.querySelector<HTMLElement>('.kit-readout__value');
      if (value) {
        value.style.color = ok ? 'var(--bm-fg-strong)' : 'var(--bm-status-warning)';
        value.textContent = ok ? '满足' : '不满足';
      }
    }
  };

  return lesson(
    {
      title: '一、一条一条把匹配补全',
      intro: '二部图里，匹配是一组互不共点的边；配满左右两方就是完美匹配。',
      seconds: TIMER_SECONDS,
      captions: [
        '图 A：先看整张二部图，边还是散的、没有配对。',
        '沿增广路一条条补匹配边，$a,b,c$ 逐个找到自己的右部点。',
        '三条边互不共点，左右都配满：完美匹配存在。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '二部图的逐条增广与完美匹配',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        drawPartOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '匹配',
          body: '匹配里的边不能共用端点；左右都配满就是完美匹配。',
          formula: '\\forall S\\subseteq L:\\ |N(S)|\\ge|S|',
        });
        sizeRead = readout(host, { label: '已匹配的左部点', value: '0' });
        hint(host, 'Hall 定理：完美匹配存在，当且仅当每个左部子集的邻居都不比它少。');
        drawPartOne(0);
      },
      update(t) {
        drawPartOne(t);
      },
    },
    {
      title: '二、挑一个 S，看邻居够不够',
      captions: ['点左部点选子集 $S$，图上圈出邻居 $N(S)$，比一比两边个数。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '左部子集的邻居集与 Hall 条件判定',
        });
        rootB = el('g', {});
        svg.append(rootB);
        host.append(svg);

        svg.addEventListener('click', (event) => {
          const rect = svg.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * VIEW_W;
          const y = ((event.clientY - rect.top) / rect.height) * VIEW_H;
          for (let i = 0; i < currentGraph().left.length; i += 1) {
            const [nx, ny] = nodePos('L', i);
            if ((x - nx) ** 2 + (y - ny) ** 2 <= 26 * 26) {
              const name = currentGraph().left[i];
              const next = new Set(selectedB);
              if (next.has(name)) next.delete(name);
              else next.add(name);
              selectedB = next;
              drawPartTwo();
              return;
            }
          }
        });
        drawPartTwo();
      },
      mountPanel(host) {
        toggle(host, {
          label: '图 B（无完美匹配）',
          value: true,
          onChange(value) {
            useB = value;
            selectedB = value ? selectedB : new Set(GRAPH_A.left);
            drawPartTwo();
          },
        });
        sRead = readout(host, { label: '选中的 |S|', value: '0' });
        nRead = readout(host, { label: '邻居 |N(S)|', value: '0' });
        verdict = document.createElement('div');
        verdict.className = 'kit-readout';
        const lab = document.createElement('span');
        lab.className = 'kit-readout__label';
        lab.textContent = 'Hall 条件';
        const val = document.createElement('span');
        val.className = 'kit-readout__value';
        verdict.append(lab, val);
        host.append(verdict);
        hint(host, '图 A 里选任意子集都满足；图 B 选 $\\{a,b,c\\}$ 时 $|N(S)|=2<3$，条件不成立。');
        drawPartTwo();
      },
      update() {
        // 无时间轴：状态变化由点击与开关驱动
      },
    },
  );
}
