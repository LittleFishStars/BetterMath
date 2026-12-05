/**
 * 格与布尔代数
 *
 * 一句话：格给任意两个元素配好上确界与下确界；分配格再加分配律，布尔代数是补分配格。
 *
 * 第一节（交互）：在 6 的因子格 $D_6$ 上点选两个元素，
 *   图上画出它们的上确界（lcm）与下确界（gcd）。
 * 第二节（3 幕动画）：先在 $D_6$ 上验证分配律成立，再切到钻石格 $M_3$
 *   看反例，最后用 $B_2$ 的补运算收束「布尔代数是补分配格」。
 */
import { phaseOf, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import {
  b2Complement,
  b2Join,
  b2Meet,
  d6Join,
  d6Meet,
  m3Join,
  m3Meet,
} from './math';

const VIEW_W = 760;
const VIEW_H = 440;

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

/** D₆ 的 Hasse 图坐标 */
const D6_POS: Record<string, [number, number]> = {
  '1': [380, 300],
  '2': [250, 180],
  '3': [510, 180],
  '6': [380, 90],
};

/** M₃ 的 Hasse 图坐标 */
const M3_POS: Record<string, [number, number]> = {
  '0': [380, 310],
  a: [220, 190],
  b: [380, 190],
  c: [540, 190],
  '1': [380, 90],
};

const D6_COVERS: Array<[string, string]> = [
  ['1', '2'],
  ['1', '3'],
  ['2', '6'],
  ['3', '6'],
];

const M3_COVERS: Array<[string, string]> = [
  ['0', 'a'],
  ['0', 'b'],
  ['0', 'c'],
  ['a', '1'],
  ['b', '1'],
  ['c', '1'],
];

function drawHasse(
  g: SVGGElement,
  positions: Record<string, [number, number]>,
  covers: ReadonlyArray<[string, string]>,
  options: {
    highlight?: ReadonlySet<string>;
    highlightOpacity?: number;
    labelOpacity?: number;
    edgeAlpha?: number;
  } = {},
): void {
  const { highlight = new Set<string>(), highlightOpacity = 1, labelOpacity = 1, edgeAlpha = 1 } = options;

  // 边
  for (const [down, up] of covers) {
    const [x1, y1] = positions[down];
    const [x2, y2] = positions[up];
    const hot = highlight.has(down) && highlight.has(up);
    g.append(
      el('line', {
        x1,
        y1,
        x2,
        y2,
        stroke: hot ? 'var(--bm-chart-line)' : 'var(--bm-chart-outline)',
        'stroke-width': hot ? 3.4 : 1.4,
        'stroke-linecap': 'round',
        opacity: edgeAlpha,
      }),
    );
  }

  // 元素
  for (const name of Object.keys(positions)) {
    const [x, y] = positions[name];
    const on = highlight.has(name);
    g.append(
      el('circle', {
        cx: x,
        cy: y,
        r: on ? 17 : 14,
        fill: on ? 'var(--bm-accent)' : 'var(--bm-bg-surface)',
        stroke: 'var(--bm-accent)',
        'stroke-width': 2,
        opacity: highlightOpacity,
      }),
    );
    addText(g, x, y + 5, name, {
      size: on ? 15 : 14,
      anchor: 'middle',
      color: on ? '#fff' : 'var(--bm-fg-strong)',
      weight: 600,
      opacity: labelOpacity,
    });
  }
}

export function createViz(): VizDefinition {
  /* ── 第一节：D₆ 上点选两个元素 ────────────────────── */
  let root: SVGGElement | null = null;
  let joinRead: ReturnType<typeof readout> | null = null;
  let meetRead: ReturnType<typeof readout> | null = null;
  let picked: string[] = [];

  const drawPartOne = (): void => {
    const g = root;
    if (!g) return;
    g.replaceChildren();

    // 选中的两个元素
    const highlight = new Set(picked);
    drawHasse(g, D6_POS, D6_COVERS, {
      highlight,
      highlightOpacity: 1,
    });

    if (picked.length === 2) {
      const [x, y] = picked;
      const join = d6Join(x, y);
      const meet = d6Meet(x, y);
      const jx = D6_POS[join][0];
      const jy = D6_POS[join][1];
      const mx = D6_POS[meet][0];
      const my = D6_POS[meet][1];

      // 连到上确界
      g.append(
        el('line', {
          x1: D6_POS[x][0],
          y1: D6_POS[x][1],
          x2: jx,
          y2: jy,
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2.6,
          'stroke-dasharray': '6 5',
          opacity: 0.9,
        }),
      );
      g.append(
        el('line', {
          x1: D6_POS[y][0],
          y1: D6_POS[y][1],
          x2: jx,
          y2: jy,
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2.6,
          'stroke-dasharray': '6 5',
          opacity: 0.9,
        }),
      );
      // 连到下确界
      g.append(
        el('line', {
          x1: D6_POS[x][0],
          y1: D6_POS[x][1],
          x2: mx,
          y2: my,
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 2.2,
          'stroke-dasharray': '6 5',
          opacity: 0.9,
        }),
      );
      g.append(
        el('line', {
          x1: D6_POS[y][0],
          y1: D6_POS[y][1],
          x2: mx,
          y2: my,
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 2.2,
          'stroke-dasharray': '6 5',
          opacity: 0.9,
        }),
      );

      addText(g, jx, jy - 30, `${x}∨${y} = ${join}`, {
        size: 15,
        anchor: 'middle',
        color: 'var(--bm-accent)',
        weight: 600,
      });
      addText(g, mx, my + 34, `${x}∧${y} = ${meet}`, {
        size: 15,
        anchor: 'middle',
        color: 'var(--bm-fg-strong)',
        weight: 600,
      });

      if (joinRead) joinRead.set(join);
      if (meetRead) meetRead.set(meet);
    } else {
      addText(g, VIEW_W / 2, 372, '点选两个元素，看它们的上确界与下确界', {
        size: 14,
        anchor: 'middle',
        color: 'var(--bm-fg-muted)',
      });
      if (joinRead) joinRead.set('—');
      if (meetRead) meetRead.set('—');
    }
  };

  /* ── 第二节：分配律与布尔代数 ───────────────────── */
  let rootB: SVGGElement | null = null;
  let statusRead: ReturnType<typeof readout> | null = null;
  let lhsRead: ReturnType<typeof readout> | null = null;
  let rhsRead: ReturnType<typeof readout> | null = null;

  const D6_TRIPLE: [string, string, string] = ['2', '3', '6'];
  const M3_TRIPLE: [string, string, string] = ['a', 'b', 'c'];
  const B2_EL = '01';

  const drawPartTwo = (t: number): void => {
    const g = rootB;
    if (!g) return;
    g.replaceChildren();

    const { index, local } = phaseOf(t, [0.3333333333333333, 0.6666666666666666, 1]);

    if (index === 0) {
      // D₆ 上验证分配律：a∧(b∨c) = (a∧b)∨(a∧c)
      const [a, b, c] = D6_TRIPLE;
      const bv = d6Join(b, c);
      const lhs = d6Meet(a, bv);
      const ab = d6Meet(a, b);
      const ac = d6Meet(a, c);
      const rhs = d6Join(ab, ac);
      const show = smoothstep(0.1, 0.75, local);

      drawHasse(g, D6_POS, D6_COVERS, { edgeAlpha: show });

      addText(g, 560, 372, `取 $a=${a}, b=${b}, c=${c}$`, {
        size: 14,
        anchor: 'start',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: show,
      });
      addText(g, 560, 398, `$a∧(b∨c)=${lhs}$，$(a∧b)∨(a∧c)=${rhs}$`, {
        size: 13,
        anchor: 'start',
        color: 'var(--bm-fg-default)',
        opacity: show,
      });
      addText(g, 560, 420, '两边相等：分配律在 $D_6$ 成立', {
        size: 13,
        anchor: 'start',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: show,
      });

      if (lhsRead) lhsRead.set(String(lhs));
      if (rhsRead) rhsRead.set(String(rhs));
      if (statusRead) statusRead.set('分配格');
    } else if (index === 1) {
      // M₃ 反例
      const [a, b, c] = M3_TRIPLE;
      const bv = m3Join(b, c);
      const lhs = m3Meet(a, bv);
      const ab = m3Meet(a, b);
      const ac = m3Meet(a, c);
      const rhs = m3Join(ab, ac);
      const show = smoothstep(0.1, 0.75, local);

      drawHasse(g, M3_POS, M3_COVERS, { edgeAlpha: show });

      addText(g, 560, 360, `取 $a=${a}, b=${b}, c=${c}$`, {
        size: 14,
        anchor: 'start',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: show,
      });
      addText(g, 560, 386, `$a∧(b∨c)=${lhs}$，$(a∧b)∨(a∧c)=${rhs}$`, {
        size: 13,
        anchor: 'start',
        color: 'var(--bm-fg-default)',
        opacity: show,
      });
      addText(g, 560, 414, '两边不等：$M_3$ 不满足分配律', {
        size: 13,
        anchor: 'start',
        color: 'var(--bm-status-warning)',
        weight: 600,
        opacity: show,
      });

      if (lhsRead) lhsRead.set(lhs);
      if (rhsRead) rhsRead.set(rhs);
      if (statusRead) statusRead.set('非分配格');
    } else {
      // B₂ 的补运算
      const a = B2_EL;
      const ap = b2Complement(a);
      const join = b2Join(a, ap);
      const meet = b2Meet(a, ap);
      const show = smoothstep(0.1, 0.7, local);

      // 画 B₂ 的 Hasse 图：00 底，01/10 中，11 顶
      const pos: Record<string, [number, number]> = {
        '00': [380, 300],
        '01': [260, 190],
        '10': [500, 190],
        '11': [380, 90],
      };
      const covers: Array<[string, string]> = [
        ['00', '01'],
        ['00', '10'],
        ['01', '11'],
        ['10', '11'],
      ];
      drawHasse(g, pos, covers, { edgeAlpha: show });

      addText(g, 560, 372, `取 $a=${a}$，补 $a'=${ap}$`, {
        size: 14,
        anchor: 'start',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: show,
      });
      addText(g, 560, 398, `$a∨a'=${join}$，$a∧a'=${meet}$`, {
        size: 13,
        anchor: 'start',
        color: 'var(--bm-fg-default)',
        opacity: show,
      });
      addText(g, 560, 420, '补律成立且分配：$B_2$ 是布尔代数', {
        size: 13,
        anchor: 'start',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: show,
      });

      if (lhsRead) lhsRead.set(join);
      if (rhsRead) rhsRead.set(meet);
      if (statusRead) statusRead.set('布尔代数');
    }
  };

  return lesson(
    {
      title: '一、两个元素，一个上界一个下界',
      captions: ['点选 $D_6$ 里的两个元素，虚线连到它们的上确界与下确界。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '因子格 D6 的上确界与下确界',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);

        svg.addEventListener('click', (event) => {
          const rect = svg.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * VIEW_W;
          const y = ((event.clientY - rect.top) / rect.height) * VIEW_H;
          for (const name of Object.keys(D6_POS)) {
            const [nx, ny] = D6_POS[name];
            if ((x - nx) ** 2 + (y - ny) ** 2 <= 20 * 20) {
              const next = picked.filter((p) => p !== name);
              if (next.length === picked.length) next.push(name);
              picked = next.slice(0, 2);
              drawPartOne();
              return;
            }
          }
        });
        drawPartOne();
      },
      mountPanel(host) {
        card(host, {
          title: '格',
          body: '格中任意两个元素都有上确界（并）与下确界（交）。',
          formula: 'a\\vee b,\\quad a\\wedge b',
        });
        joinRead = readout(host, { label: '上确界 $a\\vee b$', value: '—' });
        meetRead = readout(host, { label: '下确界 $a\\wedge b$', value: '—' });
        hint(host, '$D_6$ 里 join 是最小公倍数，meet 是最大公约数。');
        drawPartOne();
      },
      update() {
        // 无时间轴：点击驱动
      },
    },
    {
      title: '二、分配律，以及布尔代数',
      intro: '分配格要求 $a\\wedge(b\\vee c)=(a\\wedge b)\\vee(a\\wedge c)$；布尔代数是带补的分配格。',
      seconds: [3.2, 3.2, 3.4],
      captions: [
        '在 $D_6$ 上取三个元素，两边算出来相等：分配律成立。',
        '换到钻石格 $M_3$，两边算出不同值：它不满足分配律。',
        '$B_2$ 既有补又满足分配律：这就是布尔代数。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '分配律验证与布尔代数的补运算',
        });
        rootB = el('g', {});
        svg.append(rootB);
        host.append(svg);
        drawPartTwo(0);
      },
      mountPanel(host) {
        card(host, {
          title: '分配律',
          body: '分配格对任意 $a,b,c$ 都满足 $a\\wedge(b\\vee c)=(a\\wedge b)\\vee(a\\wedge c)$。',
          formula: 'a\\wedge(b\\vee c)=(a\\wedge b)\\vee(a\\wedge c)',
        });
        statusRead = readout(host, { label: '当前格', value: '分配格' });
        lhsRead = readout(host, { label: '左侧结果', value: '—' });
        rhsRead = readout(host, { label: '右侧结果', value: '—' });
        hint(
          host,
          "布尔代数 = 有补的分配格：每个 $a$ 都有补 $a^{\\prime}$，满足 $a\\vee a^{\\prime}=1$、$a\\wedge a^{\\prime}=0$。",
        );
        drawPartTwo(0);
      },
      update(t) {
        drawPartTwo(t);
      },
    },
  );
}
