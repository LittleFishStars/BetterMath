/**
 * 共鸣定理与开映射（Baire 纲的三大推论）
 *
 * 一句话：完备空间挡得住可数个无处稠密集 —— 挡住之后，三大定理都掉出来了。
 *
 * 第一节：把 [0,1]∩ℚ 逐个数上去。单点集无处稠密，可数个也盖不满；
 *        三个无理数探针始终是空的。
 * 第二节：三张卡片对应三个推论，各带一张示意图。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { el } from '../svg';
import { IRRATIONAL_PROBES, rationalCount, rationalsUpTo } from './math';

const W = 760;
const H = 460;

const TIMER_ONE = timing([3.0, 6.0, 3.4]);
const ENDS_ONE = TIMER_ONE.ends;
const TIMER_TWO = timing([3.0, 3.0, 3.2]);
const ENDS_TWO = TIMER_TWO.ends;

const RATIONALS = rationalsUpTo(48);

const AX_LEFT = 56;
const AX_RIGHT = W - 56;
const AXIS_Y = 230;
const axOf = (x: number): number => AX_LEFT + x * (AX_RIGHT - AX_LEFT);

interface TextOptions {
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}

function label(
  x: number,
  y: number,
  content: string,
  options: TextOptions = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 13,
    'font-weight': options.weight ?? 400,
    fill: options.fill ?? 'var(--bm-fg-muted)',
  });
  node.textContent = content;
  return node;
}

export function createViz() {
  /* ── 第一节 ── */
  let marks: SVGLineElement[] = [];
  let holes: SVGGElement[] = [];
  let countRead: ReturnType<typeof readout> | null = null;
  let groups: SVGGElement[] = [];
  let premise: SVGTextElement | null = null;

  const drawSecond = (t: number): void => {
    if (groups.length === 0) return;
    const { index, local } = phaseOf(t, ENDS_TWO);
    groups.forEach((g, k) => {
      g.setAttribute('opacity', k <= index ? '1' : '0');
    });
    if (premise) {
      premise.setAttribute('opacity', String(index >= 2 ? smoothstep(0.2, 0.8, local) : 0));
    }
  };

  const drawFirst = (t: number): void => {
    if (marks.length === 0) return;
    const { index, local } = phaseOf(t, ENDS_ONE);
    // 前两幕按幕内进度「一个个点上去」，第三幕全部在位
    const progress = index <= 0 ? clamp01(local * 0.012) : index === 1 ? 0.012 + local * 0.988 : 1;
    const shown = Math.min(marks.length, Math.max(1, Math.floor(progress * marks.length)));

    marks.forEach((mark, i) => {
      const alpha = i < shown ? 1 : 0;
      mark.setAttribute('opacity', String(alpha * 0.85));
    });
    holes.forEach((hole) => {
      const alpha = index >= 2 ? 1 : index === 1 ? smoothstep(0.5, 0.85, local) : 0;
      hole.setAttribute('opacity', String(alpha));
    });

    const shownDen = shown > 0 ? RATIONALS[Math.min(shown, RATIONALS.length) - 1].den : 0;
    countRead?.set(`${shown} 个（分母 ≤ ${shownDen}）`);
  };

  const buildFirst = (host: HTMLElement): void => {
    const svg = el('svg', {
      class: 'viz__plot',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': '区间上的有理点越来越多，三个无理点始终是空的',
    });
    svg.append(
      el('line', { x1: AX_LEFT, y1: AXIS_Y, x2: AX_RIGHT, y2: AXIS_Y, class: 'viz__axis' }),
    );
    for (const value of [0, 0.25, 0.5, 0.75, 1]) {
      const px = axOf(value);
      svg.append(el('line', { x1: px, y1: AXIS_Y - 3, x2: px, y2: AXIS_Y + 3, class: 'viz__tick' }));
      svg.append(label(px, AXIS_Y + 22, String(value), { size: 12 }));
    }
    svg.append(label(AX_LEFT, 60, '把 [0,1] 里的有理数一个个数上去', { anchor: 'start', size: 14 }));

    // 有理点：分母越大越高一点点，看起来像一片逐渐加密的栅栏
    marks = RATIONALS.map((item) => {
      const height = 8 + Math.min(26, Math.log2(item.den + 1) * 5);
      const node = el('line', {
        x1: axOf(item.value),
        y1: AXIS_Y - height,
        x2: axOf(item.value),
        y2: AXIS_Y,
        stroke: 'var(--bm-brand-a40)',
        'stroke-width': 1.2,
        opacity: 0,
      });
      svg.append(node);
      return node;
    });

    // 三个无理数：空的圆环，永远点不亮
    holes = IRRATIONAL_PROBES.map((value) => {
      const g = el('g', { opacity: 0 });
      g.append(
        el('circle', {
          cx: axOf(value),
          cy: AXIS_Y - 28,
          r: 9,
          fill: 'none',
          stroke: 'var(--bm-status-warning)',
          'stroke-width': 1.8,
          'stroke-dasharray': '3 3',
        }),
      );
      g.append(
        el('line', {
          x1: axOf(value),
          y1: AXIS_Y - 19,
          x2: axOf(value),
          y2: AXIS_Y,
          stroke: 'var(--bm-status-warning)',
          'stroke-width': 1,
          'stroke-dasharray': '2 3',
        }),
      );
      svg.append(g);
      return g;
    });

    host.append(svg);
  };

  return lesson(
    {
      title: '可数个稀疏集合盖不满',
      intro:
        '$[0,1]$ 完备，所以无论你数多少个「没有内点」的集合，总还有东西剩下。这就是 Baire 纲。',
      seconds: [3.0, 6.0, 3.4],
      captions: [
        '单个点没有内点：它是无处稠密的。',
        '有理数只有可数个，一个个数上去，仍漏掉整片无理数。',
        '$\\mathbb{Q}$ 不完备，能被可数个单点盖住；$[0,1]$ 完备就盖不住。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        buildFirst(host);
        drawFirst(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'Baire 纲定理',
          body: '完备度量空间不能写成可数个无处稠密集的并。等价地：可数个稠密开集的交仍稠密。',
          formula: 'X=\\bigcup_n E_n,\\ \\overline{E_n}^\\circ=\\varnothing \\Rightarrow \\text{矛盾}',
        });
        countRead = readout(host, { label: '已放进去的有理点' });
        hint(host, '分母 ≤ 48 的有理数一共 ' + String(rationalCount(48)) + ' 个 —— 可数，且稠密。');
      },
      update(t) {
        drawFirst(t);
      },
    },
    {
      title: '三大推论',
      intro: 'Baire 纲一句话，换来三个用了一整章的工具。',
      seconds: [3.0, 3.0, 3.2],
      captions: [
        '共鸣定理：$\\|T_nx\\|$ 逐点有界，$\\|T_n\\|$ 就一致有界。',
        '开映射定理：满射的连续线性算子把开集映成开集。',
        '闭图像定理：图闭 ⇒ 连续。三者都踩在完备性上。',
      ],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '三大定理的示意卡片',
        });
        host.append(svg);
        const CX = [128, 380, 632];
        groups = [];

        const titles = ['共鸣定理', '开映射定理', '闭图像定理'];
        const lines = ['逐点有界 ⇒ 一致有界', '开集映成开集', '图闭 ⇒ 算子连续'];

        for (let k = 0; k < 3; k += 1) {
          const g = el('g', { opacity: 0 });
          const cx = CX[k];
          g.append(
            el('rect', {
              x: cx - 96,
              y: 232,
              width: 192,
              height: 132,
              rx: 18,
              fill: 'var(--bm-bg-surface)',
            }),
          );
          g.append(label(cx, 268, titles[k], { size: 16, weight: 600, fill: 'var(--bm-fg-strong)' }));
          g.append(label(cx, 296, lines[k], { size: 13, fill: 'var(--bm-fg-default)' }));
          g.append(
            label(
              cx,
              330,
              k === 0 ? 'sup‖Tₙ‖ < ∞' : k === 1 ? 'T 开且满射' : 'G(T) 闭',
              { size: 12, fill: 'var(--bm-fg-muted)' },
            ),
          );

          if (k === 0) {
            const pts: string[] = [];
            for (let i = 0; i <= 60; i += 1) {
              const x = 34 + i * 1.6;
              const y = 206 - 44 * (1 - Math.exp(-i / 12));
              pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
            }
            g.append(
              el('polyline', {
                points: pts.join(' '),
                fill: 'none',
                stroke: 'var(--bm-chart-line)',
                'stroke-width': 1.8,
              }),
            );
            g.append(
              el('line', {
                x1: 34,
                y1: 158,
                x2: 330,
                y2: 158,
                stroke: 'var(--bm-chart-outline)',
                'stroke-width': 1.2,
                'stroke-dasharray': '5 4',
              }),
            );
            g.append(label(330, 150, '共同的界 C', { anchor: 'end', size: 11 }));
          } else if (k === 1) {
            g.append(
              el('circle', {
                cx: 380,
                cy: 178,
                r: 48,
                fill: 'none',
                stroke: 'var(--bm-chart-outline)',
                'stroke-width': 1.2,
                'stroke-dasharray': '5 4',
              }),
            );
            g.append(
              el('circle', {
                cx: 380,
                cy: 178,
                r: 20,
                fill: 'var(--bm-brand-a14)',
                stroke: 'var(--bm-chart-line)',
                'stroke-width': 1.8,
              }),
            );
            g.append(label(380, 118, 'T(B) 里含一个球', { size: 11 }));
          } else {
            const pts: string[] = [];
            for (let i = 0; i <= 60; i += 1) {
              const x = 446 + i * 3;
              const y = 206 - 48 * (1 - Math.exp(-i / 18));
              pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
            }
            g.append(
              el('polyline', {
                points: pts.join(' '),
                fill: 'none',
                stroke: 'var(--bm-chart-line)',
                'stroke-width': 1.8,
              }),
            );
            g.append(el('circle', { cx: 560, cy: 182, r: 4, fill: 'var(--bm-chart-dot)' }));
            g.append(el('circle', { cx: 626, cy: 162, r: 4, fill: 'var(--bm-chart-dot)' }));
            g.append(label(626, 144, '(x, Tx)', { size: 11 }));
          }

          svg.append(g);
          groups.push(g);
        }

        premise = label(W / 2, 414, '三者共同的根：X 完备（Baire 纲）', {
          size: 14,
          fill: 'var(--bm-fg-strong)',
          weight: 500,
        });
        premise.setAttribute('opacity', '0');
        svg.append(premise);

        drawSecond(0);
      },
      update(t) {
        drawSecond(t);
      },
    },
  );
}
