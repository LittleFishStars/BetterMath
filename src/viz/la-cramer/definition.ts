/**
 * 克拉默法则
 *
 * 一句话：二元方程组的解是「换掉一列之后的行列式」之比，几何上就是面积之比。
 *
 * 第一节（4 幕动画）：把常数列 c 用系数矩阵的两列表示；
 *   以列₂ 为共同底边比面积得到 x，以列₁ 为底边比面积得到 y，最后合成公式。
 * 第二节（交互）：把两条直线写成法向式，拖动两个法向角，看 D 趋于 0 时解跑向无穷。
 */
import { smoothstep, timing, phaseOf } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { clipLine, cramer2, deg2rad, lineOf } from './math';

const TIMER = timing([3.2, 3.4, 3.4, 3.0]);
const ENDS = TIMER.ends;

const C1: [number, number] = [1, 1];
const C2: [number, number] = [1, 2];
const RHS: [number, number] = [5, 7];

/** 原点在 v 方向上的垂足（用于画「同底的高」） */
function footOn(point: [number, number], v: [number, number]): [number, number] {
  const norm = v[0] * v[0] + v[1] * v[1];
  const k = (point[0] * v[0] + point[1] * v[1]) / norm;
  return [v[0] * k, v[1] * k];
}

export function createViz(): VizDefinition {
  let plot: Plot | null = null;

  const poly = (
    target: Plot,
    points: Array<[number, number]>,
    options: { fill?: string; stroke?: string; dash?: string; opacity?: number; width?: number },
  ): void => {
    const path = points
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${target.sx(x).toFixed(2)} ${target.sy(y).toFixed(2)}`)
      .join(' ');
    const node = el('path', {
      d: `${path} Z`,
      fill: options.fill ?? 'none',
      opacity: options.opacity ?? 1,
    });
    if (options.stroke) {
      node.setAttribute('stroke', options.stroke);
      node.setAttribute('stroke-width', String(options.width ?? 1.4));
      if (options.dash) node.setAttribute('stroke-dasharray', options.dash);
    }
    target.layer().append(node);
  };

  const drawPartOne = (t: number): void => {
    const p = plot;
    if (!p) return;

    const { index, local } = phaseOf(t, ENDS);
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    const p2Alpha = index >= 1 ? (index === 1 ? smoothstep(0, 0.18, local) : 1) : 0;
    const p3Alpha = index >= 2 ? (index === 2 ? smoothstep(0, 0.18, local) : 1) : 0;
    const areaFill = 'var(--bm-chart-area)';
    const strongFill = 'var(--bm-brand-a14)';

    // 两个列向量张成的平行四边形：面积 = det A = 1
    poly(p, [[0, 0], C1, [C1[0] + C2[0], C1[1] + C2[1]], C2], { fill: areaFill });
    // 换成 c 之后的两个平行四边形
    if (p2Alpha > 0.01) {
      poly(p, [[0, 0], RHS, [RHS[0] + C2[0], RHS[1] + C2[1]], C2], {
        fill: strongFill,
        opacity: p2Alpha,
      });
    }
    if (p3Alpha > 0.01) {
      poly(p, [[0, 0], C1, [C1[0] + RHS[0], C1[1] + RHS[1]], RHS], {
        fill: 'var(--bm-brand-a12)',
        opacity: p3Alpha,
      });
    }

    // 共同底边
    p.segment([0, 0], C2, {
      color: 'var(--bm-chart-outline)',
      width: 1.2 + 2.6 * p2Alpha,
      ...(p2Alpha > 0.5 ? {} : { dash: '5 5' }),
    });
    p.segment([0, 0], C1, {
      color: 'var(--bm-chart-outline)',
      width: 1.2 + 2.6 * p3Alpha,
      ...(p3Alpha > 0.5 ? {} : { dash: '5 5' }),
    });

    // 向量的箭头
    p.arrow([0, 0], C1, { color: 'var(--bm-accent)', width: 2.2, label: '列₁' });
    p.arrow([0, 0], C2, { color: 'var(--bm-chart-dot)', width: 2.2, label: '列₂' });
    p.arrow([0, 0], RHS, { color: 'var(--bm-chart-line)', width: 2.8, label: 'c' });

    // 第一幕：c = 3·列₁ + 2·列₂
    if (index === 0) {
      const a = smoothstep(0.25, 0.6, local);
      if (a > 0.01) {
        p.segment([0, 0], [3, 3], {
          color: 'var(--bm-accent)',
          width: 1.8,
          dash: '6 5',
          opacity: a,
        });
        p.segment([3, 3], RHS, {
          color: 'var(--bm-chart-dot)',
          width: 1.8,
          dash: '6 5',
          opacity: a,
        });
        p.text(3.1, 2.7, '3·列₁', { anchor: 'start', size: 12, color: 'var(--bm-accent)' });
        p.text(4.5, 6.1, '2·列₂', { anchor: 'start', size: 12, color: 'var(--bm-chart-dot)' });
      }
      p.text(1.15, 1.65, '面积 1', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    }

    // 第二幕：同底比高，得到 x
    if (p2Alpha > 0.01) {
      const f1 = footOn(C1, C2);
      const f2 = footOn(RHS, C2);
      p.segment(C1, f1, { color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 4', opacity: p2Alpha });
      p.segment(RHS, f2, { color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 4', opacity: p2Alpha });
      p.text(f1[0] + 0.3, f1[1] + 0.1, 'h', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
      p.text(f2[0] - 0.15, f2[1] + 0.1, '3h', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
      p.text(2.9, 4.6, '面积 3', { anchor: 'start', size: 13, color: 'var(--bm-fg-strong)' });
    }

    // 第三幕：换底边，得到 y
    if (p3Alpha > 0.01) {
      const f3 = footOn(C2, C1);
      const f4 = footOn(RHS, C1);
      p.segment(C2, f3, { color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 4', opacity: p3Alpha });
      p.segment(RHS, f4, { color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 4', opacity: p3Alpha });
      p.text(f3[0] - 0.2, f3[1] + 0.45, 'h', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
      p.text(f4[0] + 0.25, f4[1] - 0.2, '2h', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
      p.text(3.3, 3.5, '面积 2', { anchor: 'start', size: 13, color: 'var(--bm-fg-strong)' });
    }
  };

  // ── 第二节：两条直线 ────────────────────────────────────
  let interactive: Plot | null = null;
  let angleA = 0;
  let angleB = 90;
  let outD: ReturnType<typeof readout> | null = null;
  let outX: ReturnType<typeof readout> | null = null;
  let outY: ReturnType<typeof readout> | null = null;

  const drawInteractive = (): void => {
    const p = interactive;
    if (!p) return;

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    const first = lineOf(deg2rad(angleA), 3);
    const second = lineOf(deg2rad(angleB), 1);
    const box = { x: p.xRange, y: p.yRange };

    const segA = clipLine(first.a, first.b, first.c, box);
    const segB = clipLine(second.a, second.b, second.c, box);
    if (segA) {
      p.segment(segA[0], segA[1], { color: 'var(--bm-chart-line)', width: 2.6 });
      p.textAt(p.sx(segA[1][0]) - 6, p.sy(segA[1][1]) - 8, 'L₁', { anchor: 'end', size: 13 });
    }
    if (segB) {
      p.segment(segB[0], segB[1], { color: 'var(--bm-chart-dot)', width: 2.6 });
      p.textAt(p.sx(segB[1][0]) - 6, p.sy(segB[1][1]) - 8, 'L₂', { anchor: 'end', size: 13 });
    }

    const solved = cramer2(first.a, first.b, first.c, second.a, second.b, second.c);
    const degenerate = Math.abs(solved.D) < 0.06;
    const insideX = Math.abs(solved.x) <= p.xRange[1] - 0.3 && Math.abs(solved.x) <= 4;
    const insideY = Math.abs(solved.y) <= p.yRange[1] - 0.3 && Math.abs(solved.y) <= 4;

    if (!degenerate && Number.isFinite(solved.x) && insideX && insideY) {
      p.dot(solved.x, solved.y, { r: 5, label: '(x, y)', labelAt: 'top' });
    }

    if (degenerate) {
      p.textAt(p.width / 2, 30, 'D = 0：两条直线平行，方程组无解', {
        anchor: 'middle',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }

    outD?.set(`${solved.D.toFixed(2)}`);
    outX?.set(degenerate || !Number.isFinite(solved.x) ? '—' : `${solved.x.toFixed(2)}`);
    outY?.set(degenerate || !Number.isFinite(solved.y) ? '—' : `${solved.y.toFixed(2)}`);
  };

  return lesson(
    {
      title: '一、解是两个面积之比',
      intro: '把常数列用系数矩阵的两列拼出来，拼的系数就是解 —— 而系数可以用面积比量出来。',
      seconds: [3.2, 3.4, 3.4, 3.0],
      captions: [
        '常数项 $c$ 写成两列的组合，系数就是解。',
        '以列₂ 为共同底边，面积比就是 $x$。',
        '换成以列₁ 为底边，面积比就是 $y$。',
        '$x=\\det A_x/\\det A$，$y=\\det A_y/\\det A$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 540,
          height: 540,
          xDomain: [-1.5, 9],
          yDomain: [-1, 10.5],
          equal: true,
          padding: [30, 30, 44, 46],
        });
        drawPartOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '方程组',
          body: '系数矩阵的两列分别是 $(1,1)$ 与 $(1,2)$，常数项是 $(5,7)$。',
          formula: '\\begin{cases}x+y=5\\\\ x+2y=7\\end{cases}',
        });
        readout(host, { label: 'D = det A', value: '1' });
        readout(host, { label: 'Dx = det Aₓ', value: '3' });
        readout(host, { label: 'Dy = det A_y', value: '2' });
        hint(host, '平行四边形面积就是行列式的绝对值；$x=D_x/D=3$，$y=D_y/D=2$。');
      },
      update(t) {
        drawPartOne(t);
      },
    },
    {
      title: '二、两条直线怎么看',
      captions: ['拖两个法向角：夹角越小 $D=\\sin(\\theta_2-\\theta_1)$ 越接近 0，交点越远。'],
      columns: 1,
      mountFigure(host) {
        interactive = new Plot(host, {
          width: 680,
          height: 460,
          xDomain: [-4, 4],
          yDomain: [-4, 4],
          equal: true,
          padding: [30, 34, 44, 52],
        });
        drawInteractive();
      },
      mountPanel(host) {
        slider(host, {
          label: 'θ₁（度）',
          min: -180,
          max: 180,
          step: 1,
          value: angleA,
          format: (value) => `${Math.round(value)}°`,
          onInput(value) {
            angleA = value;
            drawInteractive();
          },
        });
        slider(host, {
          label: 'θ₂（度）',
          min: -180,
          max: 180,
          step: 1,
          value: angleB,
          format: (value) => `${Math.round(value)}°`,
          onInput(value) {
            angleB = value;
            drawInteractive();
          },
        });
        outD = readout(host, { label: 'D = sin(θ₂−θ₁)', value: '1' });
        outX = readout(host, { label: 'x' });
        outY = readout(host, { label: 'y' });
        hint(host, '两条直线写成 $x\\cos\\theta+y\\sin\\theta=d$：$d=3$ 与 $d=1$ 固定，只改方向。');
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}
