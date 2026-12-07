/**
 * 拓扑空间与拓扑基
 *
 * 一句话：把「距离」删掉，只留下「哪些集合算开集」——连续、收敛照样能谈。
 *
 * 第一节在只有三个点的集合 X = {a,b,c} 上，把 8 个子集摆成 8 行，
 * 一族子集就是一套「开集名单」。先给一个不合格的族（并跑出去了），
 * 再看平庸 / 离散 / Sierpiński 三种真拓扑：拓扑的粗细决定「谁和谁能分开」。
 * 第二节回到 R：所有开区间构成基，任一开集都是基元素的并。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import {
  BAD_FAMILY,
  FAMILIES,
  SUBSETS,
  basisGenerations,
  basisMargin,
  checkTopology,
  intersection,
  members,
  neighborhoods,
  setName,
} from './math';

const TIMER_A = timing([3.2, 2.8, 3.2, 3.8]);
const TIMER_B = timing([4.2, 3.4]);

const W = 660;
const H = 560;
const POINT_X = [186, 330, 474];

interface Profile {
  readonly name: string;
  readonly family: readonly number[];
  /** 这一族的「亮度剖面」：族里为 1，族外为 0.12 */
  weight(mask: number): number;
}

const profileOf = (name: string, family: readonly number[]): Profile => {
  const set = new Set(family);
  return { name, family, weight: (mask) => (set.has(mask) ? 1 : 0.12) };
};

const P_BROKEN = profileOf('反例', FAMILIES.broken);
const P_TRIVIAL = profileOf('平庸', FAMILIES.trivial);
const P_DISCRETE = profileOf('离散', FAMILIES.discrete);
const P_SIER = profileOf('Sierpiński', FAMILIES.sierpinski);

const PROFILES = [P_BROKEN, P_TRIVIAL, P_DISCRETE, P_SIER];

export function createViz() {
  // ── 第一节：三个点上的拓扑 ──────────────────────────────
  let svgA: SVGSVGElement | null = null;
  let rows: SVGGElement | null = null;
  let probe: number = 0;
  const readCount = { node: null as ReturnType<typeof readout> | null };
  const readNbhd = { node: null as ReturnType<typeof readout> | null };

  const rowY = (i: number): number => 152 + i * 50;

  const buildA = (host: HTMLElement): void => {
    const svg = el('svg', {
      class: 'viz__plot',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': '三个点上的子集族：哪些子集算开集',
    });

    // 顶上三个点
    const head = el('g', {});
    const label = el('text', {
      x: 24,
      y: 40,
      class: 'kit-plot__text',
      'font-size': 16,
      fill: 'var(--bm-fg-muted)',
    });
    label.textContent = 'X = {a, b, c}';
    head.append(label);
    POINT_X.forEach((x, i) => {
      head.append(
        el('circle', {
          cx: x,
          cy: 76,
          r: 9,
          fill: 'var(--bm-chart-dot)',
        }),
      );
      const text = el('text', {
        x,
        y: 104,
        'text-anchor': 'middle',
        class: 'kit-plot__label',
        'font-size': 20,
        fill: 'var(--bm-fg-strong)',
      });
      text.textContent = ['a', 'b', 'c'][i];
      head.append(text);
    });
    // 「这几个点所属的集合」示意：一条淡横线
    head.append(
      el('line', {
        x1: POINT_X[0] - 5,
        y1: 76,
        x2: POINT_X[2] + 5,
        y2: 76,
        stroke: 'var(--bm-brand-a18)',
        'stroke-width': 2,
      }),
    );
    svg.append(head);

    rows = el('g', {});
    svg.append(rows);
    svgA = svg;
    host.append(svg);
  };

  const drawA = (t: number): void => {
    const layer = rows;
    if (!layer || !svgA) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    layer.replaceChildren();

    const here = PROFILES[index] ?? P_BROKEN;
    const before = PROFILES[index - 1] ?? here;
    const blend = index === 0 ? smoothstep(0, 0.3, local) : smoothstep(0, 0.34, local);

    // 选中点的高亮环
    const ring = svgA.querySelector('#cm-topo-probe');
    if (ring) {
      ring.setAttribute('cx', String(POINT_X[probe]));
    }

    SUBSETS.forEach((mask, i) => {
      const y = rowY(i);
      const cy = y + 15;
      const weight = index === 0 ? lerp(0.4, here.weight(mask), blend) : lerp(before.weight(mask), here.weight(mask), blend);
      const open = here.family.includes(mask);
      const holdsProbe = (mask & (1 << probe)) !== 0 && mask !== 0;
      const list = members(mask);

      const row = el('g', { opacity: 0.24 + 0.76 * weight });

      // 连线：把这个集合包含的点串起来
      if (list.length >= 2) {
        row.append(
          el('line', {
            x1: POINT_X[list[0]],
            y1: cy,
            x2: POINT_X[list[list.length - 1]],
            y2: cy,
            stroke: 'var(--bm-chart-outline)',
            'stroke-width': holdsProbe ? 3 : 2,
            opacity: 0.9,
          }),
        );
      }

      if (list.length === 0) {
        row.append(
          el('line', {
            x1: 150,
            y1: cy,
            x2: 222,
            y2: cy,
            stroke: 'var(--bm-chart-outline)',
            'stroke-width': 2,
            'stroke-dasharray': '6 6',
          }),
        );
      }

      for (const m of list) {
        row.append(
          el('rect', {
            x: POINT_X[m] - 21,
            y: cy - 14,
            width: 42,
            height: 28,
            rx: 14,
            fill: holdsProbe ? 'var(--bm-chart-fill)' : 'var(--bm-brand-a16)',
          }),
        );
        row.append(el('circle', { cx: POINT_X[m], cy, r: 4.5, fill: 'var(--bm-chart-dot)' }));
      }

      const text = el('text', {
        x: 516,
        y: cy + 5,
        class: 'kit-plot__text',
        'font-size': 14,
        fill: open ? 'var(--bm-fg-strong)' : 'var(--bm-fg-muted)',
      });
      const marked = index === 0 && mask === 3;
      text.textContent = marked ? `${setName(mask)} ∉ 族` : setName(mask);
      if (marked) text.setAttribute('fill', 'var(--bm-status-warning)');
      row.append(text);

      // 第一幕的反例：{a} ∪ {b} = {a,b} 不在族里
      if (index === 0 && mask === 3) {
        const fade = smoothstep(0.3, 0.6, local);
        row.append(
          el('rect', {
            x: POINT_X[0] - 26,
            y: cy - 20,
            width: POINT_X[1] - POINT_X[0] + 52,
            height: 40,
            rx: 20,
            fill: 'none',
            stroke: 'var(--bm-status-warning)',
            'stroke-width': 1.6,
            'stroke-dasharray': '5 5',
            opacity: fade,
          }),
        );
      }

      layer.append(row);
    });

    const check = checkTopology(here.family);
    const probeName = ['a', 'b', 'c'][probe];
    const nb = neighborhoods(here.family, probe);
    if (readCount.node) {
      readCount.node.set(check.ok ? `${here.family.length} 个开集` : `${here.family.length} 个 —— 不是拓扑`);
    }
    readNbhd.node?.set(
      nb.length === 0
        ? `没有含 ${probeName} 的开集`
        : nb.map((mask) => setName(mask)).join('、'),
    );
  };

  // ── 第二节：基生成拓扑 ──────────────────────────────────
  let plotB: Plot | null = null;
  const readBasis = { node: null as ReturnType<typeof readout> | null };

  const U_LO = 0.15;
  const U_HI = 2.35;

  const numberLine = (plot: Plot): void => {
    plot.segment([-1.7, 0], [2.7, 0], { color: 'var(--bm-chart-axis)', width: 1.6 });
    for (let k = -1; k <= 2; k += 1) {
      plot.segment([k, -0.09], [k, 0.09], { color: 'var(--bm-chart-tick)', width: 1.4 });
      plot.text(k, -0.26, String(k), { size: 12, color: 'var(--bm-fg-muted)' });
    }
  };

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    plot.clear();
    numberLine(plot);

    if (index === 0) {
      // U：一个开区间，画成贴在数轴上的横条
      plot.rect(U_LO, -0.11, U_HI - U_LO, 0.22, {
        fill: 'var(--bm-chart-area)',
        opacity: 1,
        rx: 10,
      });
      plot.text(U_LO - 0.12, 0.02, 'U', {
        anchor: 'end',
        size: 14,
        color: 'var(--bm-fg-strong)',
        italic: true,
      });

      const blocks = basisGenerations(U_LO, U_HI, 3);
      const ROW = [1.02, 0.68, 0.34];
      let finestGen = -1;
      for (const block of blocks) {
        const fade = smoothstep(0.08 + block.gen * 0.24, 0.28 + block.gen * 0.24, local);
        const y = ROW[block.gen];
        plot.rect(block.a, y, block.b - block.a, 0.17, {
          fill: 'var(--bm-chart-fill)',
          opacity: 0.55 * fade,
          rx: 8,
        });
        if (fade > 0.6) finestGen = Math.max(finestGen, block.gen);
      }

      if (finestGen >= 0) {
        const margin = basisMargin(U_LO, U_HI, finestGen);
        const y = ROW[finestGen] + 0.085;
        // 两端的余量：还差这么一截才贴到 U 的边界
        for (const [x1, x2] of [
          [U_LO, U_LO + margin],
          [U_HI - margin, U_HI],
        ] as const) {
          plot.segment([x1, y], [x2, y], {
            color: 'var(--bm-status-warning)',
            width: 3,
            opacity: 0.85,
          });
        }
        readBasis.node?.set(`第 ${finestGen + 1} 代：余量 ≈ ${margin.toFixed(2)}`);
      } else {
        readBasis.node?.set('还没铺满');
      }
    } else {
      // 反例：{(-1,1), (0,2)} 不是基
      const [first, second] = BAD_FAMILY;
      const mid = intersection(first, second);
      plot.rect(first[0], 0.62, first[1] - first[0], 0.17, {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.5,
        rx: 8,
      });
      plot.rect(second[0], 0.88, second[1] - second[0], 0.17, {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.5,
        rx: 8,
      });
      plot.text(first[0] - 0.06, 0.72, 'B₁', { anchor: 'end', size: 12, color: 'var(--bm-fg-strong)' });
      plot.text(second[0] - 0.06, 0.98, 'B₂', { anchor: 'end', size: 12, color: 'var(--bm-fg-strong)' });

      // 交给读者看的是它们的交
      plot.rect(mid[0], 0.3, mid[1] - mid[0], 0.17, {
        fill: 'var(--bm-chart-outline)',
        opacity: 0.4,
        rx: 8,
      });
      plot.text(mid[0] + 0.06, 0.36, `B₁ ∩ B₂ = (${mid[0]}, ${mid[1]})`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });

      // 交点里的 0.5：两个成员都伸出交之外
      plot.circle(0.5, 0.38, 26, {
        stroke: 'var(--bm-status-warning)',
        width: 1.6,
        dash: '4 4',
      });
      plot.dot(0.5, 0.38, { r: 4.5, fill: 'var(--bm-status-warning)' });
      plot.text(0.5, 0.12, '含 0.5 的成员都跑出了交', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
      // 幕内让外圈轻微呼吸，画面不静止
      plot.circle(0.5, 0.38, 26 + 7 * smoothstep(0.1, 0.9, local), {
        stroke: 'var(--bm-chart-outline)',
        width: 1,
        opacity: 0.55,
      });
      readBasis.node?.set('B₁、B₂ 里有 0.5，但都不含于交 —— 不是基');
    }
  };

  return lesson(
    {
      title: '三个点上的开集名单',
      intro: '把距离删掉，只规定「哪些子集算开集」——这叫拓扑。',
      seconds: [3.2, 2.8, 3.2, 3.8],
      captions: [
        '先看这一族子集：{a} 与 {b} 的并跑出了族外，当不了拓扑。',
        '平庸拓扑只有 ∅ 和 X：三个点的邻域都是整块 X。',
        '离散拓扑里每个单点集都开：点与点被彻底分开。',
        'Sierpiński 型夹在中间：含 b 的开集必含 a，c 却还是孤立的。',
      ],
      pauseAtSegments: [0, 3],
      columns: 1,
      mountFigure(host) {
        buildA(host);
        svgA?.append(
          el('circle', {
            cx: POINT_X[0],
            cy: 76,
            r: 16,
            fill: 'none',
            stroke: 'var(--bm-accent)',
            'stroke-width': 2,
            'stroke-dasharray': '4 4',
            id: 'cm-topo-probe',
          }),
        );
        drawA(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '看点 p 的邻域',
          min: 0,
          max: 2,
          step: 1,
          value: probe,
          format: (value) => ['a', 'b', 'c'][Math.round(value)] ?? 'a',
          onInput(value) {
            probe = Math.round(value);
            drawA(0);
          },
        });
        readCount.node = readout(host, { label: '这一族的开集' });
        readNbhd.node = readout(host, { label: 'p 的邻域族' });
        hint(host, '拖「看点 p 的邻域」在 a、b、c 之间切换，对比四种拓扑给出的邻域族。');
        card(host, {
          title: '三条公理',
          body: '∅ 与 X 在族里；任意并、有限交都不跑出族外。',
          formula: 'U\\cap V\\in\\tau',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '基生成拓扑',
      intro: '$\\mathbb{R}$ 上所有开区间构成基：每个开集都是基元素的并。',
      seconds: [4.2, 3.4],
      captions: [
        '标准基是所有开区间：每一代把余量减半，并起来恰好是 U。',
        '反例：交里有点找不到落进去的基元素 —— 这族不是基。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 660,
          height: 460,
          xDomain: [-1.8, 2.8],
          yDomain: [-0.42, 1.32],
          padding: [20, 28, 34, 56],
        });
        drawB(0);
      },
      mountPanel(host) {
        readBasis.node = readout(host, { label: '端点的余量' });
        hint(host, '拖动进度条，看每一代怎么把余量减半、一步步铺满 $U$。');
        card(host, {
          title: '基的两条要求',
          body: '覆盖每个点；$p$ 在两个基元素的交里时，要有更小的基元素含 $p$ 且落在交里。',
          formula: 'U=\\bigcup_{B\\subset U}B',
        });
      },
      update(t) {
        drawB(t);
      },
    },
  );
}