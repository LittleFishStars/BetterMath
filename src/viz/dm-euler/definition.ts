/**
 * Euler 与 Hamilton 图 · 一笔画
 *
 * 一句话：能不能一笔画完、最后回不回得到起点，全看**奇度顶点的个数**。
 *
 * 三幕各给一张图，观众自己看「数奇点」怎么决定结果：
 *   0  全是偶度 → 从任意点出发都能走回它（欧拉回路）
 *   1  两个奇点 → 只能从其中一个走到另一个（欧拉路径，回不到起点）
 *   2  四个奇点 → 走到半路就卡住，必然剩下边（比如 K₄）
 *
 * 图是抽象结构：整页不画坐标轴，顶点上标的是**度数**而不是坐标。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import type { VizDefinition } from '../types';
import {
  degrees,
  EVEN_GRAPH,
  ODD4_GRAPH,
  ODD_GRAPH,
  oddCount,
  TRACE_EVEN,
  TRACE_ODD,
  TRACE_STUCK,
  type Graph,
  type Trace,
} from './math';

const TIMER = timing([4.2, 6.0, 5.2]);
const ENDS = TIMER.ends;

const SCENES: ReadonlyArray<{ graph: Graph; trace: Trace }> = [
  { graph: EVEN_GRAPH, trace: TRACE_EVEN },
  { graph: ODD_GRAPH, trace: TRACE_ODD },
  { graph: ODD4_GRAPH, trace: TRACE_STUCK },
];

/** 走到第 k 步时的状态：走过的边、当前所在顶点 */
function walkAt(graph: Graph, trace: Trace, k: number): { used: Set<number>; at: number } {
  const used = new Set<number>();
  let at = trace.from;
  for (let i = 0; i < Math.min(k, trace.steps.length); i += 1) {
    const e = trace.steps[i];
    used.add(e);
    const [u, v] = graph.edges[e];
    at = at === u ? v : u;
  }
  return { used, at };
}

export function createViz(): VizDefinition {
  let plot: Plot | null = null;
  let outOdd: ReturnType<typeof readout> | null = null;
  let outVerdict: ReturnType<typeof readout> | null = null;
  let outLeft: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;

    const { index, local } = phaseOf(t, ENDS);
    const scene = SCENES[index];
    const { graph, trace } = scene;
    const deg = degrees(graph.n, graph.edges);
    const odd = oddCount(graph.n, graph.edges);

    // 走路进度：前三成用来把图看清，之后一步一条边
    const progress = smoothstep(0.18, 0.92, local);
    const steps = Math.floor(progress * (trace.steps.length + 1));
    const { used, at } = walkAt(graph, trace, steps);
    const walked = used.size;
    const left = graph.edges.length - walked;
    const stuck = index === 2 && steps >= trace.steps.length && left > 0;

    p.clear();

    // ── 边 ──
    graph.edges.forEach(([u, v], i) => {
      const [ax, ay] = graph.pos[u];
      const [bx, by] = graph.pos[v];
      const isUsed = used.has(i);
      const isLeft = stuck && !isUsed;
      p.segment([ax, ay], [bx, by], {
        color: isUsed
          ? 'var(--bm-chart-line)'
          : isLeft
            ? 'var(--bm-chart-gap)'
            : 'var(--bm-chart-outline)',
        width: isUsed ? 3.4 : isLeft ? 2.6 : 2.2,
        ...(isUsed ? {} : { dash: '5 5' }),
        opacity: isUsed ? 1 : isLeft ? 0.95 : 0.5,
      });
    });

    // ── 顶点 ──
    graph.pos.forEach(([x, y], i) => {
      const isOdd = deg[i] % 2 === 1;
      const isAt = i === at && steps > 0;
      // 当前所在的点上加一圈，像笔尖停在哪儿
      if (isAt) {
        p.circle(x, y, 20, { stroke: 'var(--bm-accent)', width: 2, opacity: 0.55 });
      }
      p.dot(x, y, {
        r: isOdd ? 10 : 9,
        fill: isOdd ? 'var(--bm-chart-gap)' : 'var(--bm-accent)',
      });
      // 编号写在圆点里（白字），度数写在点的下方 —— 两者互不遮挡
      p.textAt(p.sx(x), p.sy(y) + 4, String(i), {
        size: 11,
        weight: 600,
        color: 'var(--bm-bg-canvas)',
      });
      p.text(x, y - 0.52, `度 ${deg[i]}`, {
        size: 11,
        color: isOdd ? 'var(--bm-status-warning)' : 'var(--bm-fg-muted)',
      });
    });

    // 卡住时在画布下方点明原因
    if (stuck) {
      p.textAt(20, 26, '走到这里没有未走的边了 —— 还剩 1 条', {
        anchor: 'start',
        size: 13,
        weight: 500,
        color: 'var(--bm-status-warning)',
      });
    }

    outOdd?.set(`${odd} 个`);
    outVerdict?.set(
      odd === 0 ? '能一笔画，且回到起点' : odd === 2 ? '能一笔画，回不到起点' : '不能一笔画',
    );
    outLeft?.set(`${left} 条`);
  };

  return lesson({
    title: '一、奇点个数决定能不能一笔画',
    intro:
      '一笔画的要求：笔不离纸，每条边正好走一次。能不能做到、最后停在哪儿，只看一件事 —— 图里有几个奇度顶点。',
    seconds: [4.2, 6.0, 5.2],
    captions: [
      '两个三角形共用一个点：每个点的度都是偶数 —— 从 0 出发绕一圈，回到 0。',
      '三角形加一条尾巴：只有 2、4 两个奇点 —— 从 4 出发，正好把 5 条边走完，停在 2。',
      'K₄ 每个点都连三条边：四个奇点。走到第 5 步就没路了，还剩一条边。',
    ],
    pauseAtSegments: [0, 1],
    checkpoints: [
      {
        atSegment: 0,
        prompt: '三角形再拖一条尾巴（正好两个奇点），还能一笔画吗？',
        options: ['能，但回不到起点', '不能，一定会卡住', '能，而且回到起点'],
        answer: 0,
        explain: '奇点只能当「起点」或「终点」各用一次：两个奇点正好一头一尾，走完停在另一头。',
      },
    ],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 660,
        height: 380,
        xDomain: [0.4, 7.4],
        yDomain: [0.3, 4.0],
        padding: [28, 28, 40, 28],
      });
      draw(0);
    },
    mountPanel(host) {
      card(host, {
        title: '欧拉判据',
        body: '连通图里，奇度顶点的个数决定结果：0 个能回到起点，2 个能画完但回不去，4 个及以上画不完。',
        formula: '\\#\\{v:\\deg v\\ \\text{奇}\\}=0 \\iff \\text{欧拉回路}',
      });
      outOdd = readout(host, { label: '奇度顶点' });
      outVerdict = readout(host, { label: '判定' });
      outLeft = readout(host, { label: '没走到的边' });
      hint(host, '为什么？走进一个点要用一条边、走出要用另一条；奇度点必然「多出来半条」。');
    },
    update(t) {
      draw(t);
    },
  });
}
