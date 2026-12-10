/**
 * 线性空间、基与维数
 *
 * 一句话：两个不共线的向量就是平面的一组基 —— 每个向量都能唯一地写成
 * c₁b₁ + c₂b₂，坐标就是这对系数；一旦共线，张成空间掉到一维。
 *
 * 第一节让基从标准基连续变到斜基、再到共线，看坐标怎么跟着变；
 * 第二节把两个基向量交给读者拖；第三节用卡片收束定义。
 */
import { fmt, phaseOf, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { h } from '../svg';
import {
  combine,
  coordinates,
  det2,
  latticeLines,
  lerpBasis,
  spanDimension,
  spanLine,
  type Basis,
  type Vec2,
} from './math';

const VIEW = 3;
const V: Vec2 = { x: 2, y: 1 };

/** 第一节的三套基：标准基 → 斜基 → 两个向量共线 */
const B_STD: Basis = { b1: { x: 1, y: 0 }, b2: { x: 0, y: 1 } };
const B_SKEW: Basis = { b1: { x: 1, y: 1 }, b2: { x: -0.5, y: 1 } };
const B_DEGEN: Basis = { b1: { x: 1, y: 1 }, b2: { x: 0.8, y: 0.8 } };

const ANIM_SECONDS = [2.6, 3.8, 3.2];
const GRID_COUNT = 3;

interface Painted {
  det: number;
  dim: 0 | 1 | 2;
  coords: Vec2 | null;
}

export function createViz() {
  let animPlot: Plot | null = null;
  let animReads: ReturnType<typeof readout>[] = [];

  let livePlot: Plot | null = null;
  const live: Basis = {
    b1: { x: 1, y: 0.3 },
    b2: { x: -0.4, y: 1.1 },
  };

  /**
   * 画面与读数同源：先算坐标，再按同一份数据画网格、基、分解。
   */
  const paint = (plot: Plot, basis: Basis, v: Vec2): Painted => {
    const det = det2(basis);
    const dim = spanDimension(basis);
    const coords = coordinates(basis, v);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 坐标网格：只有真正张成平面时才有意义
    if (dim === 2) {
      for (const [from, to] of latticeLines(basis, GRID_COUNT)) {
        plot.segment([from.x, from.y], [to.x, to.y], {
          color: 'var(--bm-chart-fill)',
          width: 1,
          opacity: 0.45,
        });
      }
    } else {
      const line = spanLine(basis, VIEW * 1.15);
      if (line) {
        plot.segment([line[0].x, line[0].y], [line[1].x, line[1].y], {
          color: 'var(--bm-chart-line)',
          width: 3,
          opacity: 0.9,
        });
        plot.text(line[1].x * 0.86, line[1].y * 0.86 + 0.22, '张成空间', {
          size: 12,
          color: 'var(--bm-fg-muted)',
          anchor: 'end',
        });
      }
    }

    // 基向量
    plot.arrow([0, 0], [basis.b1.x, basis.b1.y], {
      color: 'var(--bm-accent)',
      width: 2.6,
      label: 'b₁',
    });
    plot.arrow([0, 0], [basis.b2.x, basis.b2.y], {
      color: 'var(--bm-chart-outline)',
      width: 2.6,
      label: 'b₂',
    });

    // 分解平行四边形：v = c₁b₁ + c₂b₂
    if (coords && Math.abs(coords.x) < 30 && Math.abs(coords.y) < 30) {
      const p = combine(basis, { x: coords.x, y: 0 });
      const q = combine(basis, { x: 0, y: coords.y });
      plot.segment([p.x, p.y], [v.x, v.y], {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '6 5',
      });
      plot.segment([q.x, q.y], [v.x, v.y], {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '6 5',
      });
      plot.dot(p.x, p.y, { r: 3.6, fill: 'var(--bm-accent)', opacity: 0.85 });
      plot.dot(q.x, q.y, { r: 3.6, fill: 'var(--bm-chart-outline)', opacity: 0.85 });
    }

    // 目标向量
    plot.arrow([0, 0], [v.x, v.y], {
      color: 'var(--bm-chart-dot)',
      width: 3,
      label: 'v',
    });

    if (dim < 2) {
      plot.textAt(64, 34, 'v 不在张成空间里：无坐标', { size: 12, color: 'var(--bm-fg-default)' });
    } else if (coords) {
      plot.textAt(
        64,
        34,
        `v = ${fmt(coords.x, 2)}·b₁ + ${fmt(coords.y, 2)}·b₂`,
        { size: 12, color: 'var(--bm-fg-default)' },
      );
    }

    return { det, dim, coords };
  };

  const coordText = (coords: Vec2 | null): string =>
    coords ? `(${fmt(coords.x, 2)}, ${fmt(coords.y, 2)})` : '无坐标';

  return lesson(
    {
      title: '一、换一组基，坐标变了',
      intro:
        '还是同一个向量 v，只把标尺从标准基换成斜着的 b₁、b₂。向量没动，坐标却换了。',
      seconds: ANIM_SECONDS,
      captions: [
        '标准基 $e_1,e_2$：$v$ 的坐标就是 $(2,1)$。',
        '换一组基：同一个 $v$，坐标变成 $(5/3,-2/3)$。',
        '两个向量共线：$\\det=0$，张成的只剩一条直线。',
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
          title: '坐标是什么',
          body: '$v=c_1b_1+c_2b_2$ 里的系数 $(c_1,c_2)$，就是 $v$ 在这组基下的坐标。',
          formula: 'v=c_1b_1+c_2b_2',
        });
        const det = readout(host, { label: 'det(b₁, b₂)' });
        const dim = readout(host, { label: '张成空间维数' });
        const coord = readout(host, { label: 'v 的坐标' });
        animReads = [det, dim, coord];
        hint(host, '看第三幕：两个基向量接近共线时，$\\det$ 归零、坐标消失。');
      },
      update(t) {
        const plot = animPlot;
        if (!plot) return;

        const total = ANIM_SECONDS.reduce((sum, s) => sum + s, 0);
        const ends = ANIM_SECONDS.map((_, i) =>
          ANIM_SECONDS.slice(0, i + 1).reduce((sum, s) => sum + s, 0) / total,
        );
        const { index, local } = phaseOf(t, ends);

        let basis: Basis;
        if (index <= 0) basis = B_STD;
        else if (index === 1) basis = lerpBasis(B_STD, B_SKEW, smoothstep(0.04, 0.9, local));
        else basis = lerpBasis(B_SKEW, B_DEGEN, smoothstep(0.04, 0.9, local));

        const painted = paint(plot, basis, V);
        animReads[0]?.set(fmt(painted.det, 2));
        animReads[1]?.set(String(painted.dim));
        animReads[2]?.set(coordText(painted.coords));
      },
    },
    {
      title: '二、自己摆一组基',
      intro:
        '拖四个分量。把 b₂ 转到与 b₁ 共线，看行列式怎么归零、坐标怎么一起消失。',
      captions: ['拖滑杆改基向量：行列式不为零，坐标才存在且唯一。'],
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
        const det = readout(host, { label: 'det(b₁, b₂)' });
        const dim = readout(host, { label: '维数' });
        const coord = readout(host, { label: 'v 的坐标' });
        const reads = [det, dim, coord];

        const redraw = (): void => {
          const plot = livePlot;
          if (!plot) return;
          const painted = paint(plot, live, V);
          reads[0]?.set(fmt(painted.det, 2));
          reads[1]?.set(String(painted.dim));
          reads[2]?.set(coordText(painted.coords));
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
        hint(host, '把 $b_2$ 拖到与 $b_1$ 成正比例，两个向量就线性相关了。');
        redraw();
      },
    },
    {
      title: '三、定义',
      intro: '把刚才看到的写成定义。',
      captions: ['基 = 线性无关的生成元；维数 = 基里向量的个数。'],
      columns: 0,
      mountFigure(host) {
        const overlay = h('div', { class: 'kit-overlay' });
        host.append(overlay);
        card(overlay, {
          title: '线性空间',
          body: '对加法与数乘封闭的集合。平面 $\\mathbb{R}^{2}$ 是最熟的例子。',
        });
        card(overlay, {
          title: '基与坐标',
          body: '一组线性无关的生成元。$v=c_1b_1+c_2b_2$ 的系数就是坐标，且只有这一组。',
          formula: '\\vec v=(c_1,c_2)_{\\mathcal B}',
        });
        card(overlay, {
          title: '维数',
          body: '基里向量的个数。$\\det=0$ 时两个向量只张成一条线，维数从 2 掉到 1。',
        });
      },
    },
  );
}
