/**
 * 树与最小生成树
 *
 * 一句话：生成树是用最少的边把所有点连起来（n 个点、n−1 条边），
 * 最小生成树就是其中总权重最小的那棵；Kruskal 从小到大挑边，成环就丢。
 *
 * 三幕：
 *   0  边带权，先看清代价
 *   1  按权从小到大逐条尝试：留下不连通的，丢掉会成环的（暖色）
 *   2  结果恰好 n−1 条边，总权重最小
 *
 * 抽象结构不画坐标轴，权重直接标在边中点。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import type { VizDefinition } from '../types';
import { kruskalTrace, POS, SAMPLE, totalWeight } from './math';

const TIMER = timing([3.8, 7.0, 4.0]);
const ENDS = TIMER.ends;

const TRACE = kruskalTrace(5, SAMPLE);

export function createViz(): VizDefinition {
  let plot: Plot | null = null;
  let outEdges: ReturnType<typeof readout> | null = null;
  let outWeight: ReturnType<typeof readout> | null = null;
  let outVerdict: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;

    const { index, local } = phaseOf(t, ENDS);

    // 幕 1：已经尝试过几条边（从小到大）
    const tried =
      index === 0 ? 0 : index === 1 ? Math.floor(smoothstep(0.05, 0.96, local) * (TRACE.length + 1)) : TRACE.length;

    const accepted = TRACE.filter((e, i) => i < tried && e.accept);
    const rejected = TRACE.filter((e, i) => i < tried && !e.accept);

    p.clear();

    // 先画完所有边，再统一写权重 —— 否则后画的粗线会盖住先写的数字
    TRACE.forEach((e, i) => {
      const [ax, ay] = POS[e.u];
      const [bx, by] = POS[e.v];
      const isTried = i < tried;
      const isCurrent = i === tried - 1 && index === 1;
      const color = !isTried
        ? 'var(--bm-chart-outline)'
        : e.accept
          ? 'var(--bm-chart-line)'
          : 'var(--bm-status-warning)';
      p.segment([ax, ay], [bx, by], {
        color,
        width: isCurrent ? 4.4 : e.accept && isTried ? 3.2 : 2,
        ...(!isTried || (!e.accept && isTried) ? { dash: '5 5' } : {}),
        opacity: !isTried ? 0.45 : e.accept ? 1 : 0.75,
      });
    });

    // ── 顶点 ──
    POS.forEach(([x, y], i) => {
      p.dot(x, y, { r: 9, fill: 'var(--bm-accent)' });
      p.textAt(p.sx(x), p.sy(y) + 4, String(i), {
        size: 11,
        weight: 600,
        color: 'var(--bm-bg-canvas)',
      });
    });

    // ── 权重：最后写，并按边的法向往外让一点，不压在线上 ──
    TRACE.forEach((e, i) => {
      const [ax, ay] = POS[e.u];
      const [bx, by] = POS[e.v];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      // 法向（垂直于边）偏移 0.32 个世界单位
      const nx = -(by - ay) / len;
      const ny = (bx - ax) / len;
      const mx = (ax + bx) / 2 + nx * 0.32;
      const my = (ay + by) / 2 + ny * 0.32 + 0.2;
      const triedEdge = i < tried;
      p.text(mx, my, String(e.w), {
        size: 12,
        color: triedEdge && !e.accept ? 'var(--bm-status-warning)' : 'var(--bm-fg-muted)',
      });
    });

    // ── 被丢掉的那条：标一句原因 ──
    const justRejected = index === 1 && tried > 0 ? TRACE[tried - 1] : null;
    if (justRejected && !justRejected.accept) {
      p.textAt(20, 26, `权 ${justRejected.w} 的两端已经连通 —— 收下就成环`, {
        anchor: 'start',
        size: 13,
        weight: 500,
        color: 'var(--bm-status-warning)',
      });
    }

    outEdges?.set(`${accepted.length} / 4`);
    outWeight?.set(fmt(totalWeight(accepted), 0));
    outVerdict?.set(
      index === 0
        ? '—'
        : accepted.length === 4
          ? '最小生成树已成型'
          : rejected.length > 0
            ? `已丢掉 ${rejected.length} 条成环边`
            : '按权重从小到大挑边',
    );
  };

  return lesson({
    title: '一、Kruskal：从小到大挑边',
    intro:
      '把 5 个点全连起来，最少要 4 条边。可选的边各有代价 —— 怎么挑，才能让总代价最小？',
    seconds: [3.8, 7.0, 4.0],
    captions: [
      '5 个点、6 条边，边上写的是代价（权重）。连接全部点只需要 4 条边。',
      '按权重从小到大试：1 收下、2 收下、2 收下；权 3 的两端已经连通，收下就成环 —— 丢掉。',
      '最后恰好 4 条边、总权重 9。每次丢掉的都是当前最便宜的「多余边」。',
    ],
    pauseAtSegments: [0, 1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 660,
        height: 380,
        xDomain: [0.4, 6.6],
        yDomain: [0.4, 4.2],
        padding: [28, 28, 40, 28],
      });
      draw(0);
    },
    mountPanel(host) {
      card(host, {
        title: 'Kruskal',
        body: '把边按权重排序，依次收下；若两端已经连通（收下会成环）就丢掉。收到 n−1 条为止。',
        formula: '|E_{\\text{MST}}| = n - 1',
      });
      outEdges = readout(host, { label: '已收下的边' });
      outWeight = readout(host, { label: '当前总权重' });
      outVerdict = readout(host, { label: '状态' });
      hint(host, '为什么贪心可行：任何一棵生成树都必须跨过每个「割」，而最小的跨割边一定可以被选。');
    },
    update(t) {
      draw(t);
    },
  });
}
