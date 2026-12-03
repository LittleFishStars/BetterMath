/**
 * 基变换与坐标变换
 *
 * 一句话：向量 v 一动没动，换一套基，它的坐标就换了 ——
 * 两组坐标之间只差一个过渡矩阵 P（按列排着 B 的基向量）。
 *
 * 第一节让第二套基淡入，同一个 v 的坐标由 (2, 1.5) 变成 (11/6, −1/3)；
 * 第二节把基向量交给读者拖；第三节用卡片收束 P 与 P⁻¹ 的关系。
 */
import { fmt, phaseOf, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el, h } from '../svg';
import {
  determinant,
  fromBasis,
  latticeLines,
  toCoordinates,
  toWorld,
  type Basis,
  type Vec2,
} from './math';

const VIEW = 3;
const V: Vec2 = { x: 2, y: 1.5 };

const B_BASIS: Basis = { b1: { x: 1, y: 1 }, b2: { x: -0.5, y: 1 } };

const ANIM_SECONDS = [2.6, 4.0, 3.4];

interface Painted {
  coords: Vec2 | null;
  det: number;
}

export function createViz() {
  let animPlot: Plot | null = null;
  let animReads: ReturnType<typeof readout>[] = [];

  let livePlot: Plot | null = null;
  const live: Basis = {
    b1: { x: 1, y: 0.4 },
    b2: { x: -0.5, y: 1 },
  };

  /** 多边形填充：借 Plot 的坐标映射，自己往 SVG 里放 polygon */
  const fillPolygon = (plot: Plot, points: Vec2[], fill: string, opacity: number): void => {
    const layer = plot.layer();
    layer.append(
      el('polygon', {
        points: points.map((p) => `${plot.sx(p.x)},${plot.sy(p.y)}`).join(' '),
        fill,
        opacity,
      }),
    );
  };

  /**
   * 画同一个 v 在两套基下的样子。
   * alphaB 控制第二套基的淡入；B 未出现时只画 E 的分解。
   */
  const paint = (plot: Plot, basisB: Basis, alphaB: number, v: Vec2): Painted => {
    const det = determinant(fromBasis(basisB));
    const coords = toCoordinates(basisB, v);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 第二套基的坐标网格
    if (alphaB > 0.02) {
      for (const [from, to] of latticeLines(basisB, 3)) {
        plot.segment([from.x, from.y], [to.x, to.y], {
          color: 'var(--bm-chart-fill)',
          width: 1,
          opacity: 0.4 * alphaB,
        });
      }
    }

    // E 的基向量（次级）：始终画，用来对照
    plot.arrow([0, 0], [1, 0], {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      opacity: 0.9,
      label: 'e₁',
    });
    plot.arrow([0, 0], [0, 1], {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      opacity: 0.9,
      label: 'e₂',
    });

    // E 下的分解：(2, 1.5) 就是沿两根坐标轴走
    plot.segment([v.x, 0], [v.x, v.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
      opacity: 0.55,
    });
    plot.segment([0, v.y], [v.x, v.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
      opacity: 0.55,
    });

    // 第二套基与它自己的分解
    if (alphaB > 0.02) {
      plot.arrow([0, 0], [basisB.b1.x, basisB.b1.y], {
        color: 'var(--bm-accent)',
        width: 2.6,
        opacity: alphaB,
        label: 'b₁',
      });
      plot.arrow([0, 0], [basisB.b2.x, basisB.b2.y], {
        color: 'var(--bm-accent)',
        width: 2.6,
        opacity: alphaB,
        label: 'b₂',
      });

      if (coords && Math.abs(coords.x) < 20 && Math.abs(coords.y) < 20) {
        const p = toWorld(basisB, { x: coords.x, y: 0 });
        const q = toWorld(basisB, { x: 0, y: coords.y });
        plot.segment([p.x, p.y], [v.x, v.y], {
          color: 'var(--bm-chart-dot)',
          width: 1.6,
          dash: '6 5',
          opacity: 0.8 * alphaB,
        });
        plot.segment([q.x, q.y], [v.x, v.y], {
          color: 'var(--bm-chart-dot)',
          width: 1.6,
          dash: '6 5',
          opacity: 0.8 * alphaB,
        });
        plot.dot(p.x, p.y, { r: 3.4, fill: 'var(--bm-accent)', opacity: alphaB });
        plot.dot(q.x, q.y, { r: 3.4, fill: 'var(--bm-accent)', opacity: alphaB });
      }
    }

    // 目标向量
    plot.arrow([0, 0], [v.x, v.y], {
      color: 'var(--bm-chart-dot)',
      width: 3,
      label: 'v',
    });

    if (alphaB > 0.35 && det > 1e-6) {
      // 单位坐标方格在平面上的像：面积正好是 |det P|
      fillPolygon(
        plot,
        [
          { x: 0, y: 0 },
          basisB.b1,
          { x: basisB.b1.x + basisB.b2.x, y: basisB.b1.y + basisB.b2.y },
          basisB.b2,
        ],
        'var(--bm-chart-area)',
        0.55 * alphaB,
      );
    }

    plot.textAt(64, 34, `[v]_E = (${fmt(v.x, 3)}, ${fmt(v.y, 3)})`, {
      size: 13,
      color: 'var(--bm-fg-default)',
    });
    if (coords && alphaB > 0.35) {
      plot.textAt(64, 54, `[v]_B = (${fmt(coords.x, 3)}, ${fmt(coords.y, 3)})`, {
        size: 13,
        color: 'var(--bm-accent)',
      });
    }

    return { coords, det };
  };

  const coordText = (c: Vec2 | null): string =>
    c ? `(${fmt(c.x, 3)}, ${fmt(c.y, 3)})` : '无坐标';

  return lesson(
    {
      title: '一、同一个向量，两套坐标',
      intro:
        'v 是平面上一个固定的箭头。先按标准基念它的坐标，再换成另一组斜着的基念一遍。',
      seconds: ANIM_SECONDS,
      captions: [
        '$v=2e_1+1.5e_2$：坐标就是 $(2,1.5)$。',
        '换成 $B=(b_1,b_2)$：同一个 $v$ 的坐标是 $(11/6,-1/3)$。',
        '过渡矩阵 $P$ 的列就是 $b_1,b_2$：$[v]_E=P[v]_B$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        animPlot = new Plot(host, {
          width: 640,
          height: 560,
          xDomain: [-VIEW, VIEW],
          yDomain: [-VIEW, VIEW],
          equal: true,
        });
      },
      mountPanel(host) {
        card(host, {
          title: '过渡矩阵',
          body: '把 B 的基向量按列排起来就得到 $P$。它把 B 坐标搬回平面的 E 坐标。',
          formula: 'P=\\begin{pmatrix}1 & -0.5\\\\ 1 & 1\\end{pmatrix}',
        });
        const det = readout(host, { label: 'det P' });
        const coordB = readout(host, { label: '[v]_B' });
        const coordE = readout(host, { label: '[v]_E' });
        animReads = [det, coordB, coordE];
        hint(host, '$\det P=1.5\\ne 0$，所以 $P$ 可逆，坐标能被唯一地搬来搬去。');
      },
      update(t) {
        const plot = animPlot;
        if (!plot) return;

        const total = ANIM_SECONDS.reduce((sum, s) => sum + s, 0);
        const ends = ANIM_SECONDS.map((_, i) =>
          ANIM_SECONDS.slice(0, i + 1).reduce((sum, s) => sum + s, 0) / total,
        );
        const { index, local } = phaseOf(t, ends);

        // 第二套基在第二幕淡入
        const alphaB = index <= 0 ? 0 : index === 1 ? smoothstep(0.05, 0.5, local) : 1;
        const basisB = B_BASIS;

        const painted = paint(plot, basisB, alphaB, V);
        animReads[0]?.set(fmt(painted.det, 2));
        animReads[1]?.set(alphaB > 0.35 ? coordText(painted.coords) : '—');
        animReads[2]?.set(coordText(V));
      },
    },
    {
      title: '二、自己换一套基',
      intro:
        '拖 b₁、b₂ 的四个分量。v 始终钉在原地，但它在 B 下的坐标一直在变。',
      captions: ['拖滑杆改第二套基：$v$ 不动，$[v]_B$ 随之改变。'],
      columns: 1,
      mountFigure(host) {
        livePlot = new Plot(host, {
          width: 640,
          height: 560,
          xDomain: [-VIEW, VIEW],
          yDomain: [-VIEW, VIEW],
          equal: true,
        });
      },
      mountPanel(host) {
        const det = readout(host, { label: 'det P' });
        const coordB = readout(host, { label: '[v]_B' });
        const coordE = readout(host, { label: '[v]_E' });
        const reads = [det, coordB, coordE];

        const redraw = (): void => {
          const plot = livePlot;
          if (!plot) return;
          const painted = paint(plot, live, 1, V);
          reads[0]?.set(fmt(painted.det, 3));
          reads[1]?.set(coordText(painted.coords));
          reads[2]?.set(coordText(V));
        };

        const bindX = (which: 'b1' | 'b2') => (value: number): void => {
          live[which].x = value;
          redraw();
        };
        const bindY = (which: 'b1' | 'b2') => (value: number): void => {
          live[which].y = value;
          redraw();
        };

        slider(host, { label: 'b₁ 的 x 分量', min: -2, max: 2, step: 0.1, value: live.b1.x, onInput: bindX('b1') });
        slider(host, { label: 'b₁ 的 y 分量', min: -2, max: 2, step: 0.1, value: live.b1.y, onInput: bindY('b1') });
        slider(host, { label: 'b₂ 的 x 分量', min: -2, max: 2, step: 0.1, value: live.b2.x, onInput: bindX('b2') });
        slider(host, { label: 'b₂ 的 y 分量', min: -2, max: 2, step: 0.1, value: live.b2.y, onInput: bindY('b2') });
        hint(host, '让 $\det P$ 靠近 0：坐标开始爆炸，到了 0 就没法定义了。');
        redraw();
      },
    },
    {
      title: '三、两个方向的换算',
      intro: 'P 与 P⁻¹ 各管一个方向。',
      captions: ['$P$ 把 B 坐标搬回 E 坐标，$P^{-1}$ 反过来。'],
      columns: 0,
      mountFigure(host) {
        const overlay = h('div', { class: 'kit-overlay' });
        host.append(overlay);
        card(overlay, {
          title: '从坐标回到向量',
          body: '$P$ 的列就是 B 的基向量在 E 下的坐标，所以 $[v]_E=P[v]_B$。',
          formula: '[v]_E=P\\,[v]_B',
        });
        card(overlay, {
          title: '从向量回到坐标',
          body: '反方向就是左乘逆矩阵：$[v]_B=P^{-1}[v]_E$。',
          formula: '[v]_B=P^{-1}[v]_E',
        });
        card(overlay, {
          title: '什么时候不行',
          body: '$P$ 不可逆 ⇒ 两组「基」线性相关，坐标不再唯一，换算无从谈起。',
        });
      },
    },
  );
}
