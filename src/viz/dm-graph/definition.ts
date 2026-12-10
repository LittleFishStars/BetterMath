/**
 * 图的基本概念
 *
 * 一句话：图就是「一些点 + 连接它们的边」；每条边给两端各贡献一个度，
 * 所以度数之和恒等于边数的两倍（握手定理），奇度顶点也就只能是偶数个。
 *
 * 三幕，都落在同一张图上：
 *   0  认识     6 个点、5 条边，每个点旁边标出它连了几条边（度）
 *   1  握手定理 一条一条地数边，每数一条，两端各加一 —— 总数必然是 2|E|
 *   2  推论     奇度顶点有 2 个（3 和 5），永远是偶数个
 *
 * 图是抽象结构，**不要**画坐标轴 —— 那会让人以为顶点有坐标。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import type { VizDefinition } from '../types';
import { connectedComponents, degrees, handshaking, oddVertices, partialDegrees, SAMPLE } from './math';

const TIMER = timing([3.6, 5.8, 4.4]);
const ENDS = TIMER.ends;

/** 六个顶点的位置（只为好看，没有数学含义） */
const POS: ReadonlyArray<readonly [number, number]> = [
  [1.2, 1.2],
  [3.2, 2.3],
  [1.6, 3.7],
  [5.2, 3.9],
  [6.6, 2.0],
  [7.7, 3.8],
];

const ACTUAL = degrees(SAMPLE);
const ODD = new Set(oddVertices(SAMPLE));
const EDGE_N = SAMPLE.edges.length;

export function createViz(): VizDefinition {
  let plot: Plot | null = null;
  let outSum: ReturnType<typeof readout> | null = null;
  let outEdge: ReturnType<typeof readout> | null = null;
  let outOdd: ReturnType<typeof readout> | null = null;
  let outComp: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;

    const { index, local } = phaseOf(t, ENDS);

    // 幕 1：已经数过几条边。幕 0 一条没数（只显示度数），幕 2 全数完。
    const counted =
      index === 0 ? 0 : index === 1 ? Math.round(smoothstep(0, 1, local) * EDGE_N) : EDGE_N;
    const shownDeg = index === 1 ? partialDegrees(SAMPLE, counted) : ACTUAL;
    const sum = index === 1 ? shownDeg.reduce((s, d) => s + d, 0) : handshaking(SAMPLE);

    // 幕 0：度数标签淡入；幕 2：奇度顶点染色
    const labelAlpha = index === 0 ? smoothstep(0.28, 0.85, local) : 1;
    const oddAlpha = index === 2 ? smoothstep(0.1, 0.5, local) : 0;

    p.clear();

    // ── 边 ──
    SAMPLE.edges.forEach(([u, v], i) => {
      const done = i < counted;
      const current = index === 1 && i === counted - 1 && local < 0.94;
      const color = current
        ? 'var(--bm-accent)'
        : done
          ? 'var(--bm-chart-line)'
          : 'var(--bm-chart-outline)';
      p.segment([POS[u][0], POS[u][1]], [POS[v][0], POS[v][1]], {
        color,
        width: current ? 4 : done ? 2.6 : 2,
        ...(done || current ? {} : { dash: '5 5' }),
        opacity: done || current ? 1 : 0.45,
      });
      // 边编号：数到它时浮出来
      if (current) {
        p.text(
          (POS[u][0] + POS[v][0]) / 2,
          (POS[u][1] + POS[v][1]) / 2 + 0.34,
          `第 ${i + 1} 条`,
          { size: 11, color: 'var(--bm-accent)' },
        );
      }
    });

    // ── 顶点 ──
    POS.forEach(([x, y], i) => {
      const d = shownDeg[i];
      const odd = ODD.has(i);
      p.dot(x, y, {
        r: 11,
        fill: odd && oddAlpha > 0.5 ? 'var(--bm-chart-gap)' : 'var(--bm-accent)',
        ...(odd || i ? {} : { stroke: 'var(--bm-chart-outline)' }),
        opacity: 1,
      });
      // 编号写进圆点（白字），度数写在点的上方 —— 两者互不遮挡
      p.textAt(p.sx(x), p.sy(y) + 4, String(i), {
        size: 11,
        weight: 600,
        color: 'var(--bm-bg-canvas)',
      });
      // 度数：淡入，偶数蓝、奇数暖
      if (labelAlpha > 0.02) {
        p.text(x, y + 0.56, `度 ${d}`, {
          size: 12,
          color: odd ? 'var(--bm-status-warning)' : 'var(--bm-fg-muted)',
        });
      }
    });

    // 幕 2：把两个奇度点圈出来
    if (oddAlpha > 0.01) {
      for (const i of ODD) {
        const [x, y] = POS[i];
        p.circle(x, y, 22, { stroke: 'var(--bm-status-warning)', width: 1.8, dash: '4 4', opacity: oddAlpha });
      }
    }

    outSum?.set(index === 1 ? `${sum}` : `${handshaking(SAMPLE)}`);
    outEdge?.set(String(EDGE_N));
    outOdd?.set(`${ODD.size} 个（${[...ODD].join('、')}）`);
    outComp?.set(String(connectedComponents(SAMPLE).length));
  };

  // 图是抽象结构：坐标轴只会让人以为顶点有坐标，所以整页都不画。
  return lesson({
    title: '一、图是什么',
    intro: '图不是函数图像，是一堆点和连接它们的线。每条线叫边，每个点连出的边数叫它的度。',
    seconds: [3.6, 5.8, 4.4],
    captions: [
      '6 个点、5 条边。每个点后面写着它连了几条边 —— 这个数叫度数。',
      '一条一条数：每数一条边，两端各加一度。所以总度数 = 2×边数。',
      '推论：奇度顶点一定是偶数个 —— 这里正好 3 和 5 两个。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 660,
        height: 380,
        xDomain: [0.7, 8.4],
        yDomain: [0.4, 4.7],
        padding: [28, 28, 36, 28],
      });
      draw(0);
    },
    mountPanel(host) {
      card(host, {
        title: '握手定理',
        body: '数边时每条边被两端各数一次，所以度数之和 = 边数的两倍。',
        formula: '\\sum_{v\\in V}\\deg v = 2|E|',
      });
      outEdge = readout(host, { label: '边数 |E|' });
      outSum = readout(host, { label: '度数之和 Σdeg' });
      outOdd = readout(host, { label: '奇度顶点' });
      outComp = readout(host, { label: '连通分支' });
      hint(host, '这里有两块互不相连的部分：三角形 0-1-2，和链 3-4-5。');
    },
    update(t) {
      draw(t);
    },
  });
}
