/**
 * 核、值域与不变子空间
 *
 * 一句话：秩 1 的矩阵把整个平面压成一条直线 ——
 * 被压成 0 的那个方向是核，剩下的那条直线是像。
 *
 * 第一节：A = [[1,1],[1,1]]，网格与正方形被压到 y = x 上。
 * 第二节：正交投影 P_θ，核与像互相垂直，v 的像只在 u 上有长度。
 * 第三节：拖动一条过原点的直线 W，看什么时候 A(W) 与 W 重合（不变子空间）。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  apply,
  blend,
  imageBasis,
  invariantAngle,
  isInvariant,
  kernelBasis,
  mat,
  project,
  type Vec2,
} from './math';

const A = mat(1, 1, 1, 1);
const B = mat(2, 1, 0, 3);

const TIMER = timing([2.8, 4.2, 3.4]);
const T = TIMER.ends;

function polygon(
  plot: Plot,
  points: readonly Vec2[],
  options: { fill: string; opacity?: number; stroke?: string; width?: number; dash?: string },
): void {
  const node = el('polygon', {
    points: points.map((v) => `${plot.sx(v.x).toFixed(2)},${plot.sy(v.y).toFixed(2)}`).join(' '),
    fill: options.fill,
    opacity: options.opacity ?? 1,
  });
  if (options.stroke) {
    node.setAttribute('stroke', options.stroke);
    node.setAttribute('stroke-width', String(options.width ?? 2));
    node.setAttribute('stroke-linejoin', 'round');
  }
  if (options.dash) node.setAttribute('stroke-dasharray', options.dash);
  plot.layer().append(node);
}

export function createViz() {
  let collapsePlot: Plot | null = null;
  let projectionPlot: Plot | null = null;
  let invariantPlot: Plot | null = null;

  let collapseReads: {
    rank: ReturnType<typeof readout>;
    nullity: ReturnType<typeof readout>;
    det: ReturnType<typeof readout>;
  } | null = null;

  const proj = { theta: 0.55 };
  let projReads: {
    angle: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
    rank: ReturnType<typeof readout>;
  } | null = null;

  const inv = { theta: 0.3 };
  let invReads: {
    angle: ReturnType<typeof readout>;
    lambda: ReturnType<typeof readout>;
  } | null = null;
  let invBadge: HTMLElement | null = null;

  // ── 第一节：把平面压成直线 ──────────────────────────────
  const drawCollapse = (t: number): void => {
    const plot = collapsePlot;
    if (!plot) return;
    const { index, local } = phaseOf(t, T);
    const p = index === 0 ? 0 : index === 1 ? smoothstep(0.02, 0.86, local) : 1;
    const m = blend(A, p);
    const place = (v: Vec2): Vec2 => apply(m, v);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 网格：竖线与横线各自的像
    for (let k = -3; k <= 3; k += 1) {
      const a = place({ x: k, y: -3.2 });
      const b = place({ x: k, y: 3.2 });
      plot.segment([a.x, a.y], [b.x, b.y], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.4,
      });
      const c = place({ x: -3.2, y: k });
      const d = place({ x: 3.2, y: k });
      plot.segment([c.x, c.y], [d.x, d.y], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.4,
      });
    }

    // 原来的单位正方形：始终留着作参照
    const unit: Vec2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    polygon(plot, unit, {
      fill: 'none',
      stroke: 'var(--bm-fg-a22)',
      width: 1.4,
      dash: '5 5',
    });

    // 它的像：p → 1 时退化成线段
    polygon(
      plot,
      unit.map(place),
      {
        fill: 'var(--bm-chart-area)',
        opacity: 0.9 * smoothstep(0.02, 0.4, p),
        stroke: 'var(--bm-chart-line)',
        width: 2.4,
      },
    );

    // 一个具体的向量
    const v = { x: 0.85, y: 0.25 };
    const av = place(v);
    plot.arrow([0, 0], [v.x, v.y], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      label: 'v',
    });
    if (p > 0.02) {
      plot.arrow([0, 0], [av.x, av.y], {
        color: 'var(--bm-accent)',
        width: 2.6,
        label: 'Av',
      });
    }

    // 第三幕：标出核与像
    const lineAlpha = index === 2 ? smoothstep(0.05, 0.5, local) : 0;
    if (lineAlpha > 0.01) {
      const kernel = kernelBasis(A);
      const image = imageBasis(A);
      if (kernel) {
        plot.segment([-3.2 * kernel.x, -3.2 * kernel.y], [3.2 * kernel.x, 3.2 * kernel.y], {
          color: 'var(--bm-chart-outline)',
          width: 1.8,
          dash: '6 5',
          opacity: lineAlpha,
        });
        plot.text(2.55, -2.55, 'ker A', {
          anchor: 'start',
          size: 14,
          color: 'var(--bm-fg-strong)',
        });
      }
      if (image) {
        plot.segment([-2.4 * image.x, -2.4 * image.y], [2.4 * image.x, 2.4 * image.y], {
          color: 'var(--bm-chart-line)',
          width: 3,
          opacity: lineAlpha,
        });
        plot.text(2.1, 2.35, 'im A', {
          anchor: 'start',
          size: 14,
          color: 'var(--bm-fg-strong)',
        });
      }
    }

    collapseReads?.rank.set('1');
    collapseReads?.nullity.set('1');
    collapseReads?.det.set('0');
  };

  // ── 第二节：正交投影 ────────────────────────────────────
  const drawProjection = (): void => {
    const plot = projectionPlot;
    if (!plot) return;
    const theta = proj.theta;
    const u = { x: Math.cos(theta), y: Math.sin(theta) };
    const perp = { x: -u.y, y: u.x };
    const v = { x: 1.25, y: 0.5 };
    const pv = project(v, theta);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 单位圆（虚线）与它的像：一条线段
    const circle = Array.from({ length: 161 }, (_, i) => {
      const angle = (i / 160) * Math.PI * 2;
      return { x: Math.cos(angle), y: Math.sin(angle) };
    });
    plot.curve(
      circle.map((w) => [w.x, w.y] as [number, number]),
      { color: 'var(--bm-fg-a22)', width: 1.2, dash: '4 5' },
    );
    plot.segment([-u.x, -u.y], [u.x, u.y], {
      color: 'var(--bm-chart-line)',
      width: 3.4,
    });

    // 像与核：两条互相垂直的直线
    plot.segment([-3.2 * u.x, -3.2 * u.y], [3.2 * u.x, 3.2 * u.y], {
      color: 'var(--bm-chart-line)',
      width: 1.2,
      opacity: 0.5,
    });
    plot.segment([-3.2 * perp.x, -3.2 * perp.y], [3.2 * perp.x, 3.2 * perp.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '6 5',
    });

    // v → Pv：垂足
    plot.arrow([0, 0], [v.x, v.y], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      label: 'v',
    });
    plot.arrow([0, 0], [pv.x, pv.y], {
      color: 'var(--bm-accent)',
      width: 2.8,
      label: 'Pv',
    });
    plot.segment([pv.x, pv.y], [v.x, v.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });

    plot.text(2.55 * u.x, 2.55 * u.y, 'im P', {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-strong)',
    });
    plot.text(2.35 * perp.x, 2.35 * perp.y, 'ker P', {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-fg-strong)',
    });

    const ratio = Math.abs(v.x * u.x + v.y * u.y) / Math.hypot(v.x, v.y);
    projReads?.angle.set(`${((theta * 180) / Math.PI).toFixed(0)}°`);
    projReads?.ratio.set(ratio.toFixed(3));
    projReads?.rank.set('1 + 1 = 2');
  };

  // ── 第三节：不变子空间 ──────────────────────────────────
  const drawInvariant = (): void => {
    const plot = invariantPlot;
    if (!plot) return;
    const theta = inv.theta;
    const w = { x: Math.cos(theta), y: Math.sin(theta) };
    const aw = apply(B, w);
    const angle = invariantAngle(B, theta);
    const invariant = isInvariant(B, theta);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // W 与 A(W)：两条过原点的直线
    plot.segment([-3.2 * w.x, -3.2 * w.y], [3.2 * w.x, 3.2 * w.y], {
      color: 'var(--bm-chart-line)',
      width: 2.4,
      opacity: 0.55,
    });
    const awLen = Math.hypot(aw.x, aw.y) || 1;
    plot.segment(
      [-3.2 * (aw.x / awLen), -3.2 * (aw.y / awLen)],
      [3.2 * (aw.x / awLen), 3.2 * (aw.y / awLen)],
      {
        color: invariant ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '7 5',
      },
    );

    // 基向量 w 与它的像 Aw
    plot.arrow([0, 0], [w.x, w.y], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      label: 'w',
    });
    plot.arrow([0, 0], [aw.x, aw.y], {
      color: 'var(--bm-accent)',
      width: 2.8,
      label: 'Aw',
    });

    plot.text(2.5 * w.x, 2.5 * w.y, 'W', {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-strong)',
    });

    invReads?.angle.set(`${((angle * 180) / Math.PI).toFixed(1)}°`);
    invReads?.lambda.set(`${Math.hypot(aw.x, aw.y).toFixed(2)}`);
    if (invBadge) {
      invBadge.textContent = invariant ? 'W 不变：A(W) ⊆ W' : 'W 不是不变子空间';
    }
  };

  return lesson(
    {
      title: '把平面压成一条线',
      intro: '这个矩阵秩为 1：它把整个平面倒向同一条直线。',
      seconds: [2.8, 4.2, 3.4],
      captions: [
        '先看单位正方形：A 把每个点都送到直线 y = x 的方向上。',
        '网格线全部倒向 y = x，正方形被压成一条线段，面积变成 0。',
        '被压成 0 的方向是核；剩下的那条直线是像。1 + 1 = 2。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        collapsePlot = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-3.4, 3.4],
          yDomain: [-3.4, 3.4],
          equal: true,
        });
        drawCollapse(0);
      },
      mountPanel(host) {
        card(host, {
          title: '秩 1 的矩阵',
          body: '两列相同，像是一条过原点的直线。',
          formula: 'A=\\begin{pmatrix}1 & 1\\\\ 1 & 1\\end{pmatrix},\\quad A^2=2A',
        });
        collapseReads = {
          rank: readout(host, { label: 'rank A', value: '1' }),
          nullity: readout(host, { label: 'dim ker A', value: '1' }),
          det: readout(host, { label: 'det A', value: '0' }),
        };
        hint(host, '核是 $x+y=0$，像是 $y=x$；秩－零化度：$1+1=2$。');
        drawCollapse(0);
      },
      update(t) {
        drawCollapse(t);
      },
    },
    {
      title: '核与像互相垂直',
      intro: '正交投影把 v 压到 u 方向：垂足就是 Pv，落下的那段距离属于核。',
      captions: ['Pv 的长度是 |v·u|；核方向上的分量被彻底压成 0。'],
      columns: 1,
      mountFigure(host) {
        projectionPlot = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-3.4, 3.4],
          yDomain: [-3.4, 3.4],
          equal: true,
        });
        drawProjection();
      },
      mountPanel(host) {
        projReads = {
          angle: readout(host, { label: '投影方向 θ', value: '32°' }),
          ratio: readout(host, { label: '|Pv| / |v|' }),
          rank: readout(host, { label: '维数' }),
        };
        slider(host, {
          label: '投影方向 θ',
          min: 0,
          max: Math.PI,
          step: 0.01,
          value: proj.theta,
          format: (value) => `${((value * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            proj.theta = value;
            drawProjection();
          },
        });
        hint(host, '$P_\\theta=uu^{T}$，$u=(\\cos\\theta,\\sin\\theta)$；$P_\\theta^2=P_\\theta$。');
        drawProjection();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
    {
      title: '不变子空间',
      intro: '把一条过原点的直线 W 整个映过去：只有两个方向能让 A(W) 回到 W。',
      captions: ['W 与 A(W) 重合时，W 就是不变子空间；特征方向是最小的一类。'],
      columns: 1,
      mountFigure(host) {
        invariantPlot = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-3.4, 3.4],
          yDomain: [-3.4, 3.4],
          equal: true,
        });
        drawInvariant();
      },
      mountPanel(host) {
        invReads = {
          angle: readout(host, { label: 'W 与 A(W) 的夹角' }),
          lambda: readout(host, { label: '|Aw|（w 为单位向量）' }),
        };
        invBadge = badge(host, 'accent');
        slider(host, {
          label: 'W 的方向 θ',
          min: 0,
          max: Math.PI,
          step: 0.005,
          value: inv.theta,
          format: (value) => `${((value * 180) / Math.PI).toFixed(1)}°`,
          onInput(value) {
            inv.theta = value;
            drawInvariant();
          },
        });
        hint(host, '$A=\\begin{pmatrix}2 & 1\\\\ 0 & 3\\end{pmatrix}$ 的两个特征方向是 $0^\\circ$ 与 $45^\\circ$。');
        drawInvariant();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}
