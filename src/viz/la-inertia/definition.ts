/**
 * 惯性定理与正定性
 *
 * 一句话：曲线 q(x, y) = 1 长什么样，只看两个特征值的**符号**；
 * 换任何可逆基都改不了正项与负项的个数 —— 这就是惯性定理。
 *
 * 第一节让矩阵从正定连续变到不定、再变到负定，看椭圆如何裂成双曲线、
 * 最后连实点都不剩；第二节把三个系数交给读者拖；第三节用卡片收束判据。
 */
import { fmt, phaseOf, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { h } from '../svg';
import {
  conicKind,
  conicLevel,
  eigen,
  kindLabel,
  lerpSym,
  principalMinors,
  signature,
  symmetric,
  type Sym2,
} from './math';

/** 绘图区半宽：世界坐标 [-VIEW, VIEW]² */
const VIEW = 2.9;

/** 第一节的三个样本：正定 → 不定 → 负定 */
const A_POS = symmetric(1.5, 0.5, 1.5);
const A_INDEF = symmetric(1.2, 0.9, -0.6);
const A_NEG = symmetric(-1.2, 0.3, -0.8);

const ANIM_SECONDS = [2.6, 3.6, 3.4];

export function createViz() {
  let animPlot: Plot | null = null;
  let animReads: ReturnType<typeof readout>[] = [];

  let livePlot: Plot | null = null;
  const live: Sym2 = symmetric(1.4, 0.6, 1.1);

  /**
   * 画一条 q = level 的曲线。
   *
   * exactOptionalPropertyTypes 下不能把 undefined 塞进可选字段，
   * 所以 dash 分开构造。
   */
  const drawLevel = (
    plot: Plot,
    m: Sym2,
    level: number,
    color: string,
    width: number,
    dash?: string,
    opacity = 1,
  ): void => {
    for (const poly of conicLevel(m, level, VIEW * 1.15)) {
      const points = poly.map((p) => [p.x, p.y] as const);
      if (dash) plot.curve(points, { color, width, dash, opacity });
      else plot.curve(points, { color, width, opacity });
    }
  };

  /**
   * 画一张完整的二次型图：坐标轴、特征方向、等值线、半轴端点。
   * 返回特征值与类型，供面板读数使用 —— 图形与读数同源。
   */
  const paint = (plot: Plot, m: Sym2): { l1: number; l2: number; kind: 'ellipse' | 'hyperbola' | 'parallel' | 'empty' } => {
    const e = eigen(m);
    const kind = conicKind(m);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 特征方向：两根互相垂直的虚线，永远先画（它是「坐标系」）
    const span = VIEW * 1.05;
    plot.segment([-span * e.v1.x, -span * e.v1.y], [span * e.v1.x, span * e.v1.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '7 5',
      opacity: 0.75,
    });
    plot.segment([-span * e.v2.x, -span * e.v2.y], [span * e.v2.x, span * e.v2.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '7 5',
      opacity: 0.75,
    });

    if (kind === 'empty') {
      // q = 1 没有实点：退到 q = −1，它才是那张（虚的）椭圆
      drawLevel(plot, m, -1, 'var(--bm-chart-outline)', 1.6, '6 5', 0.7);
      plot.text(0, 0.16, 'q = 1 无实点', { size: 15, color: 'var(--bm-fg-default)' });
    } else {
      drawLevel(plot, m, 1, 'var(--bm-chart-line)', 3);
    }

    // 半轴端点：λ > 0 时，1/√λ 就是曲线在特征方向上的截距
    const marks: Array<[number, number, string]> = [];
    if (e.l1 > 0) {
      const a = Math.sqrt(1 / e.l1);
      if (a <= VIEW) marks.push([a * e.v1.x, a * e.v1.y, 'λ₁']);
    }
    if (e.l2 > 0) {
      const b = Math.sqrt(1 / e.l2);
      if (b <= VIEW) marks.push([b * e.v2.x, b * e.v2.y, 'λ₂']);
    }
    for (const [x, y, label] of marks) {
      plot.dot(x, y, { r: 4.2, fill: 'var(--bm-chart-dot)' });
      plot.text(x * 1.12, y * 1.12 + 0.08, label, {
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    return { l1: e.l1, l2: e.l2, kind };
  };

  return lesson(
    {
      title: '一、等值线怎么分类',
      intro:
        '固定 q = 1 这条等值线，只改矩阵的系数。它先是一圈椭圆，然后裂成双曲线，最后连一个实点都不剩。',
      seconds: ANIM_SECONDS,
      captions: [
        '正定：两个特征值都为正，$q=1$ 是一圈椭圆。',
        '不定：一个特征值变负，椭圆裂成两支双曲线。',
        '负定：两个特征值都负，$q=1$ 上没有实点。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        animPlot = new Plot(host, {
          width: 640,
          height: 520,
          xDomain: [-VIEW, VIEW],
          yDomain: [-VIEW, VIEW],
          equal: true,
        });
      },
      mountPanel(host) {
        card(host, {
          title: '二次型',
          body: '对称矩阵 $A$ 把每个向量送到 $q(v)=v^{\\mathsf T}Av$。',
          formula: 'q(x,y)=ax^{2}+2bxy+dy^{2}',
        });
        const l1 = readout(host, { label: 'λ₁' });
        const l2 = readout(host, { label: 'λ₂' });
        const kind = readout(host, { label: '曲线 q = 1' });
        animReads = [l1, l2, kind];
        hint(host, '两个 λ 同时为正 ⇔ $A$ 正定 ⇔ $q=1$ 是椭圆。');
      },
      update(t) {
        const plot = animPlot;
        if (!plot) return;

        // 只写秒数时的幕边界：由 lesson 传入的 phase 更省事，这里自己算一遍
        const total = ANIM_SECONDS.reduce((sum, s) => sum + s, 0);
        const ends = ANIM_SECONDS.map((_, i) =>
          ANIM_SECONDS.slice(0, i + 1).reduce((sum, s) => sum + s, 0) / total,
        );
        const { index, local } = phaseOf(t, ends);

        let m: Sym2;
        if (index <= 0) m = A_POS;
        else if (index === 1) m = lerpSym(A_POS, A_INDEF, smoothstep(0.04, 0.92, local));
        else m = lerpSym(A_INDEF, A_NEG, smoothstep(0.04, 0.92, local));

        const painted = paint(plot, m);
        animReads[0]?.set(fmt(painted.l1, 2));
        animReads[1]?.set(fmt(painted.l2, 2));
        animReads[2]?.set(kindLabel(painted.kind));
      },
    },
    {
      title: '二、自己拖一个矩阵',
      intro:
        '三个系数各自独立：拖 a 和 d 改变对角，拖 b 把特征方向拧歪。盯住 λ 的符号，别盯具体大小。',
      captions: ['拖动滑杆：曲线类型只随两个特征值的符号变，与大小无关。'],
      columns: 1,
      mountFigure(host) {
        livePlot = new Plot(host, {
          width: 640,
          height: 520,
          xDomain: [-VIEW, VIEW],
          yDomain: [-VIEW, VIEW],
          equal: true,
        });
      },
      mountPanel(host) {
        const reads = [
          readout(host, { label: 'λ₁' }),
          readout(host, { label: 'λ₂' }),
          readout(host, { label: '惯性指数 (正, 负, 零)' }),
          readout(host, { label: '顺序主子式 a / ad−b²' }),
        ];
        const redraw = (): void => {
          const plot = livePlot;
          if (!plot) return;
          const painted = paint(plot, live);
          const sig = signature(live);
          const minors = principalMinors(live);
          reads[0]?.set(fmt(painted.l1, 2));
          reads[1]?.set(fmt(painted.l2, 2));
          reads[2]?.set(`(${sig.pos}, ${sig.neg}, ${sig.zero})`);
          reads[3]?.set(`${fmt(minors.first, 2)} / ${fmt(minors.second, 2)}`);
        };

        const bind = (key: 'a' | 'b' | 'd') => (value: number): void => {
          live[key] = value;
          redraw();
        };

        slider(host, { label: 'a（左上）', min: -2, max: 2, step: 0.05, value: live.a, onInput: bind('a') });
        slider(host, { label: 'b（副对角）', min: -1.6, max: 1.6, step: 0.05, value: live.b, onInput: bind('b') });
        slider(host, { label: 'd（右下）', min: -2, max: 2, step: 0.05, value: live.d, onInput: bind('d') });
        hint(host, '正定 ⇔ $a>0$ 且 $ad-b^{2}>0$；$ad-b^{2}<0$ 时是双曲线。');
        redraw();
      },
    },
    {
      title: '三、惯性定理',
      intro: '换基可以改变矩阵、改变特征值的大小，但改不了正项与负项的个数。',
      captions: ['合同变换不改变正负项的个数 —— 这就是惯性定理。'],
      columns: 0,
      mountFigure(host) {
        const overlay = h('div', { class: 'kit-overlay' });
        host.append(overlay);
        card(overlay, {
          title: '惯性定理',
          body: '用任何可逆线性替换把 $q$ 化成平方和，正项个数 $p$、负项个数 $q$ 都不变。',
          formula: 'q=\\lambda_1 u^{2}+\\lambda_2 v^{2}',
        });
        card(overlay, {
          title: '正定的三条等价判据',
          body: '$q$ 正定 ⇔ 两个特征值都为正 ⇔ $a>0$ 且 $ad-b^{2}>0$ ⇔ $q=1$ 是椭圆。',
        });
        card(overlay, {
          title: '符号决定形状',
          body: '$\\det>0$ 同号：都正成椭圆、都负则没有实点；$\\det<0$ 异号：双曲线。',
        });
      },
    },
  );
}
