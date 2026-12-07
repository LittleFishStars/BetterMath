/**
 * 极点与极线 · 配极关系的互反性
 *
 * 第一节看「点 → 极线 → 极线的极点」三步回到原点；
 * 第二节拖两个点，验证「Q 在 P 的极线上 ⇔ P 在 Q 的极线上」。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  ELLIPSE,
  clipLine,
  ellipsePoints,
  incidence,
  onLine,
  polar,
  pole,
  type Vec2,
} from './math';

const CURVE = ellipsePoints(ELLIPSE);
const VIEW: [number, number, number, number] = [-4.4, 4.4, -2.7, 2.7];
const P0: Vec2 = { x: 3.6, y: 0.9 };

function curve(plot: Plot): void {
  plot.curve(
    CURVE.map((p) => [p.x, p.y] as [number, number]),
    { color: 'var(--bm-chart-line)', width: 2.8 },
  );
}

function line(plot: Plot, a: number, b: number, c: number, color: string, dash?: string, opacity = 1): void {
  const ends = clipLine({ A: a, B: b, C: c }, ...VIEW);
  if (!ends) return;
  plot.segment([ends[0].x, ends[0].y], [ends[1].x, ends[1].y], {
    color,
    width: 2.2,
    ...(dash ? { dash } : {}),
    opacity,
  });
}

function dot(plot: Plot, p: Vec2, label: string, strong = false): void {
  plot.dot(p.x, p.y, {
    r: strong ? 6 : 5,
    fill: strong ? 'var(--bm-accent)' : 'var(--bm-chart-dot)',
    label,
    labelAt: 'top',
  });
}

export function createViz() {
  let stage: Plot | null = null;
  let lab: Plot | null = null;
  let readPQ: ReturnType<typeof readout> | null = null;
  let readQP: ReturnType<typeof readout> | null = null;
  let thetaP = 0.25;
  let thetaQ = 1.65;

  const drawLab = (): void => {
    const plot = lab;
    if (!plot) return;
    const p: Vec2 = {
      x: ELLIPSE.a * 1.45 * Math.cos(thetaP),
      y: ELLIPSE.b * 1.45 * Math.sin(thetaP),
    };
    const q: Vec2 = {
      x: ELLIPSE.a * 1.45 * Math.cos(thetaQ),
      y: ELLIPSE.b * 1.45 * Math.sin(thetaQ),
    };
    const lp = polar(ELLIPSE, p);
    const lq = polar(ELLIPSE, q);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', labels: false });
    curve(plot);
    line(plot, lp.A, lp.B, lp.C, 'var(--bm-accent)', '6 5');
    line(plot, lq.A, lq.B, lq.C, 'var(--bm-chart-outline)', '6 5');
    dot(plot, p, 'P', true);
    dot(plot, q, 'Q');

    const pq = onLine(lp, q);
    const qp = onLine(lq, p);
    // 双线性型 PᵀC Q 对两个参数对称，是互反性的代数根源
    const bilinear = incidence(ELLIPSE, p, q);
    readPQ?.set(pq.toExponential(1));
    readQP?.set(`${qp.toExponential(1)} / ${bilinear.toExponential(1)}`);
  };

  return lesson(
    {
      title: '从点到线，再回到点',
      intro: '给定一点，作它的极线；再求这条极线的极点。',
      seconds: [2.6, 3.2, 3.2],
      captions: [
        '椭圆外一点 $P$，对应一条极线 $p$。',
        '极线 $p=CP$，即点 $P$ 关于椭圆的对偶直线。',
        '极线的极点又是 $P$：配对是互反的。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        stage = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-4.4, 4.4],
          yDomain: [-2.7, 2.7],
          padding: [28, 32, 40, 46],
          equal: true,
        });
      },
      mountPanel(host) {
        card(host, {
          title: '配极算子',
          body: '同一矩阵 $C$ 把点送到线，也把线送回点。',
          formula: 'p=C P,\\quad P=C^{-1}p',
        });
        hint(host, '下一节拖 $P$、$Q$，看两条极线怎样交换位置。');
      },
      update(_t, phase) {
        const plot = stage;
        if (!plot) return;
        const lp = polar(ELLIPSE, P0);
        const back = pole(ELLIPSE, lp);
        plot.clear();
        plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', labels: false });
        curve(plot);

        if (phase.index === 0) {
          dot(plot, P0, 'P', true);
          return;
        }
        const alpha = smoothstep(0.05, 0.75, phase.local);
        line(plot, lp.A, lp.B, lp.C, 'var(--bm-accent)', '6 5', alpha);
        dot(plot, P0, 'P', true);
        if (phase.index === 2 && back) {
          const k = smoothstep(0.15, 0.85, phase.local);
          plot.circle(back.x, back.y, 14, {
            stroke: 'var(--bm-chart-outline)',
            width: 1.8,
            dash: '4 3',
            opacity: k,
          });
          if (k > 0.5) {
            plot.text(back.x, back.y + 0.7, '极点 = P', {
              anchor: 'middle',
              size: 12,
              color: 'var(--bm-fg-strong)',
            });
          }
        }
      },
    },
    {
      title: '互反，亲手验',
      intro: '拖动两个点，看两个「在极线上」是否同时成立。',
      captions: ['$Q$ 在 $p$ 上，当且仅当 $P$ 在 $q$ 上 —— 两个残差始终相等。'],
      mountFigure(host) {
        lab = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-4.4, 4.4],
          yDomain: [-2.7, 2.7],
          padding: [28, 32, 40, 46],
          equal: true,
        });
        drawLab();
      },
      mountPanel(host) {
        slider(host, {
          label: '点 P 的角度',
          min: 0,
          max: 6.28,
          step: 0.02,
          value: thetaP,
          onInput(value) {
            thetaP = value;
            drawLab();
          },
        });
        slider(host, {
          label: '点 Q 的角度',
          min: 0,
          max: 6.28,
          step: 0.02,
          value: thetaQ,
          onInput(value) {
            thetaQ = value;
            drawLab();
          },
        });
        readPQ = readout(host, { label: 'Q 到 P 的极线', hint: '残差' });
        readQP = readout(host, { label: 'P 到 Q 的极线', hint: '残差' });
        drawLab();
      },
    },
  );
}
