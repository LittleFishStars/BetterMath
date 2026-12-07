/**
 * 切向量场与 Poisson 括号
 *
 * 一句话：两个场各自都能流动，但「先 X 后 Y」和「先 Y 后 X」走出来的路不一样，
 * 差出来的那一小段就是括号 —— 而且它比 ε 还小一阶，是 ε² 量级。
 *
 * 第一节（动，3 幕）：箭头场 X → 箭头场 Y（在 y 轴上为零）→ 两条流线。
 * 第二节（动 + 交互，3 幕）：走一个 ε 的环，缺口正好是 ε²[X,Y]；
 *   拖 ε 看它按 ε² 缩，再换成交换的场，缺口直接消失。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import {
  COMMUTE,
  TWIST,
  addV,
  alongLoop,
  gridPoints,
  lenV,
  loopGap,
  loopPoints,
  numericBracket,
  scaleV,
  type FieldPair,
  type V2,
} from './math';

const TIMER_A = timing([2.6, 3.4, 3.6]);
const TIMER_B = timing([2.4, 3.0, 3.8]);

const GRID_MIN = -2.2;
const GRID_MAX = 2.2;
const GRID_COUNT = 10;
/** 箭头显示长度（世界单位） */
const ARROW = 0.34;

const START: V2 = [1.15, -0.75];

const LOOP_X: readonly [number, number] = [0.9, 2.0];
const LOOP_Y: readonly [number, number] = [-1.0, 0.6];

const fmt = (v: number): string => (Math.abs(v) < 5e-4 ? '0' : `≈ ${v.toFixed(2)}`);

export function createViz() {
  /** 面板拖动时用最近的进度重画（不改变 t） */
  let lastLoopT = 0;

  // ── 第一节：箭头场 ──────────────────────────────────────
  let plotA: Plot | null = null;

  const drawField = (index: number, local: number): void => {
    const plot = plotA;
    if (!plot) return;
    const xIn = index === 0 ? smoothstep(0.05, 0.5, local) : 1;
    const yIn = index === 1 ? smoothstep(0.05, 0.5, local) : index >= 2 ? 1 : 0;
    const flowIn = index >= 2 ? smoothstep(0.15, 0.6, local) : 0;

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 5, yTicks: 5 });

    const spots = gridPoints(GRID_MIN, GRID_MAX, GRID_COUNT);

    // 第一个场：处处相同的水平箭头
    if (xIn > 0.02) {
      for (const p of spots) {
        const v = TWIST.x(p);
        plot.arrow(p, addV(p, scaleV(ARROW, v)), {
          color: 'var(--bm-chart-fill)',
          width: 1.4,
          head: 6,
          opacity: 0.85 * xIn,
        });
      }
    }

    // 第二个场：长度 = |x|，y 轴上整条为零
    if (yIn > 0.02) {
      for (const p of spots) {
        const v = TWIST.y(p);
        if (lenV(v) < 0.06) continue;
        plot.arrow(p, addV(p, scaleV(ARROW, v)), {
          color: 'var(--bm-chart-outline)',
          width: 1.4,
          head: 6,
          opacity: 0.8 * yIn,
        });
      }
      plot.segment([0, GRID_MIN], [0, GRID_MAX], {
        color: 'var(--bm-chart-divider)',
        width: 1,
        dash: '3 5',
        opacity: 0.9 * yIn,
      });
      plot.text(0.08, GRID_MAX - 0.18, 'Y 在这里为 0', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 两条流线：一条横着、一条竖着
    if (flowIn > 0.02) {
      plot.arrow([GRID_MIN, START[1]], [GRID_MAX, START[1]], {
        color: 'var(--bm-chart-line)',
        width: 2,
        head: 7,
        opacity: flowIn,
      });
      plot.arrow([START[0], GRID_MIN], [START[0], GRID_MAX], {
        color: 'var(--bm-chart-line)',
        width: 2,
        dash: '6 4',
        head: 7,
        opacity: flowIn,
      });
      plot.dot(START[0], START[1], { r: 5, fill: 'var(--bm-chart-dot)', label: 'p', labelAt: 'right' });
      if (flowIn > 0.45) {
        plot.text(GRID_MIN + 0.14, START[1] + 0.16, 'X 的流线', {
          anchor: 'start',
          size: 11,
          color: 'var(--bm-fg-default)',
        });
        plot.text(START[0] + 0.12, GRID_MIN + 0.2, 'Y 的流线', {
          anchor: 'start',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }
    }
  };

  // ── 第二节：交换子 ──────────────────────────────────────
  let plotB: Plot | null = null;
  let pair: FieldPair = TWIST;
  const eps = { value: 0.5 };
  let readsB: {
    gap: ReturnType<typeof readout>;
    bracket: ReturnType<typeof readout>;
    eps: ReturnType<typeof readout>;
  } | null = null;

  const drawLoop = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);

    const e = eps.value;
    const points = loopPoints(pair, START, e);
    const gap = loopGap(pair, START, e);

    // 走过的边数：第一幕走前两条，第二幕走后两条，第三幕走完
    const walked = index === 0 ? 2 * local : index === 1 ? 2 + 2 * local : 4;
    const head = alongLoop(points, walked);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 4 });

    // 整条环的虚线底稿
    for (let i = 0; i < points.length - 1; i += 1) {
      plot.segment(points[i], points[i + 1], {
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '3 5',
        opacity: 0.55,
      });
    }

    // 已经走过的那一段
    const done = points.slice(0, Math.min(points.length - 1, Math.floor(walked) + 1));
    if (done.length > 1) {
      plot.curve(done, { color: 'var(--bm-chart-line)', width: 2.6 });
    }
    if (walked > 0) {
      plot.curve([done[done.length - 1], head], {
        color: 'var(--bm-chart-line)',
        width: 2.6,
      });
    }

    // 缺口：起点 → 终点
    if (index >= 1) {
      const gapIn = index === 1 ? smoothstep(0.35, 0.95, local) : 1;
      if (lenV(gap) > 1e-4) {
        plot.arrow(START, addV(START, gap), {
          color: 'var(--bm-chart-gap)',
          width: 2.2,
          head: 8,
          opacity: gapIn,
        });
        if (gapIn > 0.5) {
          plot.text(START[0] + 0.06, START[1] + gap[1] / 2, '缺口', {
            anchor: 'start',
            size: 11,
            color: 'var(--bm-status-warning)',
          });
        }
      } else if (gapIn > 0.4) {
        plot.text(START[0] + 0.06, START[1] + 0.1, '缺口 = 0', {
          anchor: 'start',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    // 第三幕：把 ε 减半再走一遍，缺口缩成四分之一
    if (index >= 2) {
      const half = local > 0.1 ? smoothstep(0.1, 0.7, local) : 0;
      if (half > 0.02) {
        const small = loopPoints(pair, START, e / 2);
        const smallGap = loopGap(pair, START, e / 2);
        plot.curve([...small, small[0]], {
          color: 'var(--bm-chart-outline)',
          width: 1.4,
          dash: '4 4',
          opacity: 0.85 * half,
        });
        if (lenV(smallGap) > 1e-4) {
          plot.arrow(START, addV(START, smallGap), {
            color: 'var(--bm-chart-gap)',
            width: 1.6,
            head: 6,
            opacity: 0.9 * half,
          });
        }
        if (half > 0.45) {
          plot.text(
            START[0] + 0.06,
            START[1] - 0.16,
            `ε/2：缺口 ${(e * e) / 4 < 5e-4 ? '≈ 0' : fmt((e * e) / 4)}`,
            { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' },
          );
        }
      }
    }

    plot.dot(START[0], START[1], { r: 5, fill: 'var(--bm-chart-dot)', label: 'p', labelAt: 'left' });
    plot.dot(head[0], head[1], { r: 4, fill: 'var(--bm-chart-dot)', opacity: 0.9 });
    plot.text(LOOP_X[1] - 0.05, LOOP_Y[1] - 0.12, pair.note, {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    const bracket = numericBracket(pair, START);
    readsB?.gap.set(`(${fmt(gap[0])}, ${fmt(gap[1])})`);
    readsB?.eps.set(fmt(e * e));
    readsB?.bracket.set(`(${bracket[0].toFixed(2)}, ${bracket[1].toFixed(2)})`);
  };

  return lesson(
    {
      title: '每个点一支箭头',
      intro: '向量场就是「每一点粘一支箭头」；箭头之间怎么互相打架，才是重点。',
      seconds: [2.6, 3.4, 3.6],
      captions: [
        '处处相同的水平箭头，就是最平的向量场 $X=\\partial_x$。',
        '$Y=x\\,\\partial_y$：在 $y$ 轴上整条为零，离轴越远越长。',
        '从同一点出发：$X$ 的流线横着走，$Y$ 的流线竖着走。',
      ],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [-2.4, 2.4],
          yDomain: [-1.5, 1.5],
          equal: true,
        });
        drawField(0, 0);
      },
      mountPanel(host) {
        card(host, {
          title: '向量场',
          body: '光滑地给每一点指定一个切向量；两个场可以相加、可以相乘，但不一定可以交换顺序。',
          formula: 'X=\\partial_x,\\qquad Y=x\\,\\partial_y',
        });
        hint(host, '拖动进度条，看 $X$ 的横流线和 $Y$ 的竖流线怎么从同一点出发。');
      },
      update(t) {
        const { index, local } = phaseOf(t, TIMER_A.ends);
        drawField(index, local);
      },
    },
    {
      title: '交替流动，回不到原点',
      intro: '沿一个场走一段，再沿另一个场走一段，然后原路走回来。',
      seconds: [2.4, 3.0, 3.8],
      captions: [
        '先沿 $X$ 走 $\\varepsilon$，再沿 $Y$ 走 $\\varepsilon$。',
        '反向走回来，却没回到起点 —— 差了一个缺口。',
        '缺口 $=\\varepsilon^2[X,Y]$：$\\varepsilon$ 减半，它变成四分之一。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: LOOP_X,
          yDomain: LOOP_Y,
        });
        drawLoop(0);
      },
      mountPanel(host) {
        readsB = {
          gap: readout(host, { label: '缺口（终点 − 起点）' }),
          eps: readout(host, { label: 'ε²' }),
          bracket: readout(host, { label: '[X,Y]（数值）' }),
        };
        slider(host, {
          label: '步长 ε',
          min: 0.1,
          max: 0.6,
          step: 0.01,
          value: eps.value,
          onInput(value) {
            eps.value = value;
            drawLoop(lastLoopT);
          },
        });
        toggle(host, {
          label: '换成交换的场',
          value: false,
          onChange(value) {
            pair = value ? COMMUTE : TWIST;
            drawLoop(lastLoopT);
          },
        });
        card(host, {
          title: 'Poisson 括号',
          body: '缺口除以 $\\varepsilon^2$ 的极限就是括号；它衡量两个流能不能交换。',
          formula: '[X,Y]=XY-YX',
        });
      },
      update(t) {
        lastLoopT = t;
        drawLoop(t);
      },
    },
  );
}
