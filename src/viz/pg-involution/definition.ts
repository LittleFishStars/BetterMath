/**
 * 对合变换 · 两点列间的对合
 *
 * 第一节用动画对比「一般变换连做两次回不来」与「对合必然往返」；
 * 第二节把参数交给读者，拖动起点与对合参数，亲眼看 $f(f(t))=t$。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { apply, fixedPoints, involution, returnError, translation } from './math';

const P = -12;
const A = -2;

function axis(plot: Plot): void {
  plot.segment([-4.2, 0], [4.2, 0], { color: 'var(--bm-chart-axis)', width: 1.6 });
  for (let v = -4; v <= 4; v += 1) {
    plot.segment([v, -0.06], [v, 0.06], { color: 'var(--bm-chart-tick)', width: 1 });
    plot.text(v, -0.28, String(v), { size: 11, color: 'var(--bm-fg-muted)' });
  }
  plot.text(-4.25, 0.4, 'ℓ', { anchor: 'start', size: 14, color: 'var(--bm-fg-muted)' });
}

function arc(plot: Plot, from: number, to: number, height: number, color: string, opacity = 1): void {
  const steps = 36;
  const at = (s: number): [number, number] => [
    from + (to - from) * s,
    height * Math.sin(Math.PI * s),
  ];
  const points: [number, number][] = Array.from({ length: steps + 1 }, (_, i) => at(i / steps));
  plot.curve(points, { color, width: 2.2, opacity });
  if (Math.abs(to - from) > 0.12) {
    plot.arrow(at(0.84), at(0.98), { color, width: 2, head: 8, opacity });
  }
}

function point(plot: Plot, x: number, label: string, strong = false): void {
  plot.dot(x, 0, {
    r: strong ? 6 : 5,
    fill: strong ? 'var(--bm-accent)' : 'var(--bm-chart-dot)',
    label,
    labelAt: 'top',
  });
}

function fixedMark(plot: Plot, x: number): void {
  plot.circle(x, 0, 8, {
    stroke: 'var(--bm-chart-outline)',
    width: 1.8,
    dash: '4 3',
  });
}

export function createViz() {
  let stage: Plot | null = null;
  let lab: Plot | null = null;
  let tRead: ReturnType<typeof readout> | null = null;
  let fRead: ReturnType<typeof readout> | null = null;
  let backRead: ReturnType<typeof readout> | null = null;
  let userT = -2;
  let userP = P;

  const drawLab = (): void => {
    const plot = lab;
    if (!plot) return;
    const f = involution(userP);
    const b = apply(f, userT);
    const next = b === null ? null : apply(f, b);
    const err = returnError(f, userT);
    const fixed = fixedPoints(userP);

    plot.clear();
    axis(plot);
    if (fixed) {
      for (const x of fixed) if (x >= -4.2 && x <= 4.2) fixedMark(plot, x);
    }
    point(plot, userT, 't', true);
    if (b !== null && b >= -4.2 && b <= 4.2) {
      point(plot, b, 'f(t)');
      arc(plot, userT, b, 0.72, 'var(--bm-accent)');
      if (next !== null) point(plot, next, 'f(f(t))');
    }
    tRead?.set(userT.toFixed(2));
    fRead?.set(b === null ? '∞' : b.toFixed(2));
    backRead?.set(Number.isNaN(err) ? '—' : `≈ ${err.toExponential(0)}`);
  };

  return lesson(
    {
      title: '两次作用，回到原点',
      intro: '射影变换作用两次，一般回不到出发点；有一类例外。',
      seconds: [2.6, 4.2, 3.4],
      captions: [
        '一般变换连做两次落在 $C$，回不到起点 $A$。',
        '对合满足 $f(f(t))=t$：箭头必成对返回。',
        '不动点满足 $t^2-8t-p=0$，图中是 $t=2$。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        stage = new Plot(host, {
          width: 760,
          height: 320,
          xDomain: [-4.5, 4.5],
          yDomain: [-1.4, 1.4],
          padding: [30, 34, 42, 48],
        });
      },
      mountPanel(host) {
        card(host, {
          title: '判据',
          body: '矩阵平方与单位阵成比例，即 $M^2=(16+p)I$。',
          formula: 'f(f(t))=t',
        });
        hint(host, '先拖时间轴看平移，再看对合的往返箭头。');
      },
      update(_t, phase) {
        const plot = stage;
        if (!plot) return;
        plot.clear();
        axis(plot);

        if (phase.index === 0) {
          const m = translation(1.5);
          const b = apply(m, A) ?? A;
          const c = apply(m, b) ?? b;
          point(plot, A, 'A', true);
          if (phase.local > 0.28) {
            point(plot, b, 'B');
            arc(plot, A, b, 0.5, 'var(--bm-chart-line)', smoothstep(0.28, 0.5, phase.local));
          }
          if (phase.local > 0.62) {
            const alpha = smoothstep(0.62, 0.85, phase.local);
            point(plot, c, 'C');
            arc(plot, b, c, 0.5, 'var(--bm-chart-outline)', alpha);
            plot.segment([A, -0.62], [c, -0.62], {
              color: 'var(--bm-chart-gap)',
              width: 4,
              opacity: alpha,
            });
            plot.text((A + c) / 2, -0.95, `C−A = ${(c - A).toFixed(1)}`, {
              anchor: 'middle',
              size: 12,
              color: 'var(--bm-status-warning)',
            });
          }
          return;
        }

        const f = involution(P);
        if (phase.index === 1) {
          const b = apply(f, A) ?? A;
          point(plot, A, 'A', true);
          point(plot, b, 'B');
          arc(plot, A, b, 0.62, 'var(--bm-accent)', smoothstep(0, 0.32, phase.local));
          if (phase.local > 0.45) {
            arc(plot, b, A, -0.62, 'var(--bm-chart-outline)', smoothstep(0.45, 0.8, phase.local));
          }
          return;
        }

        const from = A;
        const to = 2;
        const a = from + (to - from) * smoothstep(0.05, 0.85, phase.local);
        const b = apply(f, a) ?? a;
        point(plot, a, 't', true);
        point(plot, b, 'f(t)');
        fixedMark(plot, 2);
        arc(plot, a, b, 0.55, 'var(--bm-accent)');
        if (phase.local > 0.6) {
          plot.text(2, 0.62, '不动点 t=2', {
            anchor: 'middle',
            size: 12,
            color: 'var(--bm-fg-strong)',
          });
        }
      },
    },
    {
      title: '自己找一次往返',
      intro: '拖动起点和对合参数，观察像点如何回到原处。',
      captions: ['拖动 $t$ 与参数 $p$，像点再作用一次必回到原处。'],
      mountFigure(host) {
        lab = new Plot(host, {
          width: 760,
          height: 320,
          xDomain: [-4.5, 4.5],
          yDomain: [-1.4, 1.4],
          padding: [30, 34, 42, 48],
        });
        drawLab();
      },
      mountPanel(host) {
        slider(host, {
          label: '起点 t',
          min: -3,
          max: 3,
          step: 0.05,
          value: userT,
          onInput(value) {
            userT = value;
            drawLab();
          },
        });
        slider(host, {
          label: '参数 p',
          min: -15,
          max: -9,
          step: 0.1,
          value: userP,
          onInput(value) {
            userP = value;
            drawLab();
          },
        });
        tRead = readout(host, { label: '起点 t' });
        fRead = readout(host, { label: '像点 f(t)' });
        backRead = readout(host, { label: '往返误差', hint: '对合应恒为 0' });
        drawLab();
      },
    },
  );
}
