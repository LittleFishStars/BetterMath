/**
 * 交比与调和共轭
 *
 * 第一节：从同一点 O 把四个点投到另一条线上，长度全变了，交比还是 4/3。
 * 第二节：拖 D，看交比何时变成 −1 —— 这就是调和共轭。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { crText, crossRatio, harmonicConjugate, projectToWall, type Vec2 } from './math';

const A = 1;
const B = 2;
const C = 3;
const D = 4;
const WALL_X = 4.6;
const PTS = [A, B, C, D];
const NAMES = ['A', 'B', 'C', 'D'];
const TIMER = timing([2.6, 4.4, 4.2]);
const PAD = [24, 26, 34, 36] as const;
const W = 480;

export function createViz() {
  let timedPlot: Plot | null = null;
  let timedRead: { source: ReturnType<typeof readout>; image: ReturnType<typeof readout> } | null = null;

  function drawTimed(t: number): void {
    const plot = timedPlot;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER.ends);
    const center: Vec2 =
      index === 2
        ? { x: lerp(-1.6, -0.8, smoothstep(0, 1, local)), y: lerp(2.2, 1.6, smoothstep(0, 1, local)) }
        : { x: -1.6, y: 2.2 };
    const reveal = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.65, local) : 1;

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', xTicks: 6, yTicks: 5, grid: false, arrows: false });
    plot.segment([-2, 0], [5, 0], { color: 'var(--bm-chart-axis)', width: 1.8 });
    plot.segment([WALL_X, -3.4], [WALL_X, 2.6], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '5 5',
      opacity: reveal,
    });
    plot.text(WALL_X + 0.12, 2.42, '投影线', { anchor: 'start', size: 13, color: 'var(--bm-fg-muted)' });

    const ys = PTS.map((p) => projectToWall(p, center, WALL_X));
    if (reveal > 0.01) {
      for (let i = 0; i < PTS.length; i += 1) {
        plot.segment([center.x, center.y], [WALL_X, ys[i]], {
          color: 'var(--bm-chart-fill)',
          width: 1.4,
          opacity: 0.8 * reveal,
        });
      }
    }

    plot.dot(center.x, center.y, { r: 5, fill: 'var(--bm-fg-strong)', label: 'O', labelAt: 'top' });
    PTS.forEach((p, i) => {
      plot.dot(p, 0, {
        r: 5.5,
        fill: 'var(--bm-chart-dot)',
        label: NAMES[i],
        labelAt: 'bottom',
      });
      if (reveal > 0.05) {
        plot.dot(WALL_X, ys[i], {
          r: 5.5,
          fill: 'var(--bm-accent)',
          label: `${NAMES[i]}′`,
          labelAt: i % 2 === 0 ? 'right' : 'left',
          opacity: reveal,
        });
      }
    });

    const src = crossRatio(A, B, C, D);
    timedRead?.source.set(crText(src));
    timedRead?.image.set(index === 0 ? '—' : crText(crossRatio(ys[0], ys[1], ys[2], ys[3])));
  }

  let livePlot: Plot | null = null;
  let liveD = 4;
  let liveRead: { cr: ReturnType<typeof readout>; verdict: ReturnType<typeof readout> } | null = null;
  const DH = harmonicConjugate(A, B, C);

  function drawLive(): void {
    const plot = livePlot;
    if (!plot) return;
    const cr = crossRatio(A, B, C, liveD);
    plot.clear();
    plot.axes({ xTicks: 6, yTicks: 2, grid: false, arrows: false, labels: false });
    plot.segment([0.5, 0], [5.7, 0], { color: 'var(--bm-chart-axis)', width: 2 });

    // 调和共轭的目标位置
    plot.segment([DH, -0.68], [DH, 0.68], { color: 'var(--bm-accent)', width: 1.6, dash: '5 5' });
    plot.dot(DH, 0, { r: 5, fill: 'var(--bm-accent)', label: 'D*', labelAt: 'top' });

    for (const [t, name] of [
      [A, 'A'],
      [B, 'B'],
      [C, 'C'],
      [liveD, 'D'],
    ] as const) {
      plot.dot(t, 0, {
        r: name === 'D' ? 7 : 5.5,
        fill: name === 'D' ? 'var(--bm-accent)' : 'var(--bm-chart-dot)',
        label: name,
        labelAt: name === 'D' ? 'bottom' : 'top',
      });
    }
    liveRead?.cr.set(crText(cr));
    liveRead?.verdict.set(Math.abs(cr + 1) < 0.02 ? '是调和共轭：交比 = −1' : '继续拖，直到交比 = −1');
  }

  return lesson(
    {
      title: '投影不改交比',
      intro: '长度、角度都会变；但四个共线点按有向距离配出的交比，是射影变换留下的不变量。',
      seconds: [2.6, 4.4, 4.2],
      captions: [
        '一条直线上四点 $A,B,C,D$，交比只看位置。',
        '从 $O$ 投到另一条线：距离变了，交比仍是 $4/3$。',
        '移动 $O$，投影像滑动 —— 交比始终不动。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        timedPlot = new Plot(host, {
          width: W,
          height: 300,
          padding: PAD,
          xDomain: [-2.2, 5.3],
          yDomain: [-3.6, 2.8],
        });
        drawTimed(0);
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        timedRead = {
          source: readout(box, { label: '原直线上的交比' }),
          image: readout(box, { label: '投影线上的交比' }),
        };
        card(box, {
          title: '交比的定义',
          body: '$(A,B;C,D)=\\frac{AC/BC}{AD/BD}$，线段取有向长度。',
          formula: '(A,B;C,D)=\\frac{AC/BC}{AD/BD}',
        });
        host.append(box);
        drawTimed(0);
      },
      update(t) {
        drawTimed(t);
      },
    },
    {
      title: '拖出调和共轭',
      intro: '固定 $A=1,B=2,C=3$，拖 $D$ 让交比变成 $-1$，就得到 $C$ 关于 $A,B$ 的调和共轭。',
      seconds: [],
      captions: ['拖到虚线处，$(A,B;C,D)=-1$：这就是调和共轭。'],
      mountFigure(host) {
        livePlot = new Plot(host, {
          width: W,
          height: 220,
          padding: PAD,
          xDomain: [0.4, 5.8],
          yDomain: [-1, 1],
        });
        drawLive();
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        slider(box, {
          label: 'D 的位置',
          min: 0.6,
          max: 5.5,
          step: 0.01,
          value: liveD,
          onInput(value) {
            liveD = value;
            drawLive();
          },
        });
        liveRead = {
          cr: readout(box, { label: '交比 (A,B;C,D)' }),
          verdict: readout(box, { label: '判定' }),
        };
        card(box, {
          title: '调和共轭',
          body: '此题 $D^*=5/3$，拖到虚线处交比恰为 $-1$。',
          formula: '(A,B;C,D)=-1',
        });
        host.append(box);
        drawLive();
      },
    },
  );
}
