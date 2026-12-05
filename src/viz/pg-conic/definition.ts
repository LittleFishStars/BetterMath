/**
 * 二次曲线的射影性质 · 配极理论
 *
 * 第一节沿「两条切线 → 接触弦 → 极线变切线」的因果链推进；
 * 第二节让读者拖点，亲眼看极线随点移动、在点落回曲线时成为切线。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  ELLIPSE,
  clipLine,
  contactPoints,
  ellipsePoints,
  polar,
  power,
  type Vec2,
} from './math';

const CURVE = ellipsePoints(ELLIPSE);
const OUTSIDE: Vec2 = { x: 3.4, y: 1.1 };
const VIEW: [number, number, number, number] = [-4.4, 4.4, -2.7, 2.7];

function curve(plot: Plot): void {
  plot.curve(
    CURVE.map((p) => [p.x, p.y] as [number, number]),
    { color: 'var(--bm-chart-line)', width: 2.8 },
  );
}

function drawPolar(plot: Plot, p: Vec2, opacity = 1): void {
  const line = polar(ELLIPSE, p);
  const ends = clipLine(line, ...VIEW);
  if (!ends) return;
  plot.segment(
    [ends[0].x, ends[0].y],
    [ends[1].x, ends[1].y],
    { color: 'var(--bm-accent)', width: 2.4, dash: '6 5', opacity },
  );
}

function contact(plot: Plot, p: Vec2, opacity = 1): void {
  const points = contactPoints(ELLIPSE, p);
  if (!points) return;
  for (const [i, t] of points.entries()) {
    plot.segment([p.x, p.y], [t.x, t.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      opacity: opacity * 0.85,
    });
    plot.dot(t.x, t.y, {
      r: 4,
      fill: 'var(--bm-chart-dot)',
      label: i === 0 ? 'T₁' : 'T₂',
      labelAt: i === 0 ? 'bottom' : 'top',
      opacity,
    });
  }
}

/** 沿径向缩放到椭圆上 */
function onCurve(p: Vec2): Vec2 {
  const k = 1 / Math.sqrt(power(ELLIPSE, p) + 1);
  return { x: p.x * k, y: p.y * k };
}

export function createViz() {
  let stage: Plot | null = null;
  let lab: Plot | null = null;
  let powRead: ReturnType<typeof readout> | null = null;
  let contactRead: ReturnType<typeof readout> | null = null;
  let userTheta = 0.7;
  let userRho = 1.35;

  const drawLab = (): void => {
    const plot = lab;
    if (!plot) return;
    const p: Vec2 = {
      x: ELLIPSE.a * userRho * Math.cos(userTheta),
      y: ELLIPSE.b * userRho * Math.sin(userTheta),
    };
    const pow = power(ELLIPSE, p);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', labels: false });
    curve(plot);
    drawPolar(plot, p);
    contact(plot, p);
    plot.dot(p.x, p.y, {
      r: 5.5,
      fill: 'var(--bm-accent)',
      label: 'P',
      labelAt: 'top',
    });
    powRead?.set(pow.toFixed(2));
    contactRead?.set(pow > 1e-8 ? '2 个' : Math.abs(pow) <= 1e-8 ? '1 个（切线）' : '0 个');
  };

  return lesson(
    {
      title: '从切线到极线',
      intro: '椭圆外一点能引两条切线；把两个切点连起来，得到它的极线。',
      seconds: [2.8, 3.0, 3.8],
      captions: [
        '从 $P$ 引两条切线，切点是 $T_1,T_2$。',
        '两切点连成极线 $p$，即 $p=CP$。',
        '$P$ 落到曲线上时，极线变成切线。',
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
          title: '配极关系',
          body: '点 $P$ 的极线由 $p^{\\mathsf T}x=0$ 定义。',
          formula: 'p=C\\,P',
        });
        hint(host, '把 $P$ 推到椭圆上，看看极线怎样变成切线。');
      },
      update(_t, phase) {
        const plot = stage;
        if (!plot) return;
        plot.clear();
        plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', labels: false });
        curve(plot);

        if (phase.index < 2) {
          const contactAlpha = phase.index === 0 ? smoothstep(0.1, 0.8, phase.local) : 1;
          contact(plot, OUTSIDE, contactAlpha);
          plot.dot(OUTSIDE.x, OUTSIDE.y, {
            r: 5.5,
            fill: 'var(--bm-accent)',
            label: 'P',
            labelAt: 'top',
          });
          if (phase.index === 1) {
            drawPolar(plot, OUTSIDE, smoothstep(0.05, 0.7, phase.local));
          }
          return;
        }

        const target = onCurve(OUTSIDE);
        const k = smoothstep(0.05, 0.85, phase.local);
        const p: Vec2 = {
          x: OUTSIDE.x + (target.x - OUTSIDE.x) * k,
          y: OUTSIDE.y + (target.y - OUTSIDE.y) * k,
        };
        contact(plot, p, 1 - k);
        drawPolar(plot, p);
        plot.dot(p.x, p.y, {
          r: 5.5,
          fill: 'var(--bm-accent)',
          label: 'P',
          labelAt: 'top',
        });
        if (k > 0.75) {
          plot.text(target.x - 0.15, target.y + 0.6, '切线', {
            anchor: 'middle',
            size: 12,
            color: 'var(--bm-fg-strong)',
          });
        }
      },
    },
    {
      title: '拖点，看极线转动',
      intro: '点动，极线跟着动；点的幂决定切点个数。',
      captions: ['极线 $p$ 满足 $p^{\\mathsf T}x=0$；点落回曲线时它就是切线。'],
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
          label: '离心角 θ',
          min: 0,
          max: 6.28,
          step: 0.02,
          value: userTheta,
          onInput(value) {
            userTheta = value;
            drawLab();
          },
        });
        slider(host, {
          label: '径向 ρ',
          min: 0.35,
          max: 1.7,
          step: 0.01,
          value: userRho,
          onInput(value) {
            userRho = value;
            drawLab();
          },
        });
        powRead = readout(host, { label: '点的幂', hint: '>0 外部，=0 曲线上' });
        contactRead = readout(host, { label: '实切点' });
        drawLab();
      },
    },
  );
}
