/**
 * 三次样条
 *
 * 一句话：分段用三次多项式，节点处一阶、二阶导都连续，曲率不会跳。
 *
 * 第一节（3 幕）：先画分段线性折线（角点明显）→ 在每段上换成三次
 *                 → 节点处导数与二阶导连续，曲线平滑。
 * 第二节（3 幕）：滑杆调节点数，样条误差与分段线性误差对照，
 *                 并显示节点处左右导数相等（一阶连续）。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot, type Point } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  linearInterp,
  maxInterpolationError,
  naturalCubicSpline,
  splineDerivative,
  splineValue,
  type DataPoint,
} from './math';

// 被插值的函数：sin x，节点取 0..3，样条与线性都能明显看出差别
const TRUE = (x: number): number => Math.sin(x);

const X_MAX = 3.2;

const SECONDS_1 = [2.8, 3.8, 3.6];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const SECONDS_2 = [3.0, 3.6, 3.0];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

/** 按节点数生成等距节点（含端点） */
const nodesFor = (count: number): DataPoint[] =>
  Array.from({ length: count }, (_, i) => {
    const x = (i * X_MAX) / (count - 1);
    return { x, y: TRUE(x) };
  });

export function createViz() {
  // ── 第一节：从折线到样条 ────────────────────────────────
  let plotA: Plot | null = null;
  let readSegA: ReturnType<typeof readout> | null = null;
  let readErrA: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_1);

    const points = nodesFor(4);
    const spline = naturalCubicSpline(points);
    const showLine = index === 0 ? smoothstep(0.08, 0.9, local) : index === 1 ? 1 : 0.35;
    const showSpline = index >= 1 ? smoothstep(0.08, 0.9, index === 1 ? local : 1) : 0;
    const showContinuity = index === 2 ? smoothstep(0.15, 0.9, local) : 0;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 原函数（对照）
    plot.curve(TRUE, {
      from: 0,
      to: X_MAX,
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '6 5',
      opacity: 0.8,
    });

    // 分段线性折线
    if (showLine > 0.02) {
      const line: Point[] = [];
      for (let i = 0; i < points.length; i += 1) line.push([points[i].x, points[i].y]);
      plot.curve(line, { color: 'var(--bm-chart-area)', width: 3, opacity: showLine });
      for (let i = 0; i < points.length; i += 1) {
        plot.dot(points[i].x, points[i].y, {
          r: 4.5,
          fill: 'var(--bm-chart-dot)',
          opacity: showLine,
        });
      }
    }

    // 三次样条
    if (showSpline > 0.02) {
      const splineCurve: Point[] = [];
      for (let i = 0; i <= 160; i += 1) {
        const x = (i * X_MAX) / 160;
        splineCurve.push([x, splineValue(spline, x)]);
      }
      plot.curve(splineCurve, { color: 'var(--bm-chart-line)', width: 3.4, opacity: showSpline });
    }

    // 二阶导连续：在节点处画左右导数的方向标记
    if (showContinuity > 0.02) {
      for (let i = 1; i < points.length - 1; i += 1) {
        const x = points[i].x;
        const dLeft = splineDerivative(spline, x - 1e-9);
        const dRight = splineDerivative(spline, x + 1e-9);
        const y = points[i].y;
        const yUp = Math.max(y, TRUE(x));
        plot.arrow([x - 0.16, yUp + dLeft * 0.16], [x + 0.16, yUp + dRight * 0.16], {
          color: 'var(--bm-accent)',
          width: 1.8,
          opacity: showContinuity,
        });
        plot.dot(x, y, { r: 4.5, fill: 'var(--bm-chart-dot)', opacity: showContinuity });
      }
    }

    const err = maxInterpolationError(points, TRUE, 240);
    readSegA?.set(`${spline.length}`);
    readErrA?.set(
      index >= 1 ? `样条 ${err.spline.toExponential(1)} / 线性 ${err.linear.toExponential(1)}` : `线性 ${err.linear.toExponential(1)}`,
    );
  };

  // ── 第二节：节点越多越准 ─────────────────────────────────
  let plotB: Plot | null = null;
  let userN = 4;
  let readNB: ReturnType<typeof readout> | null = null;
  let readErrB: ReturnType<typeof readout> | null = null;
  let readCont: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_2);

    const points = nodesFor(userN);
    const spline = naturalCubicSpline(points);
    const err = maxInterpolationError(points, TRUE, 240);

    const showLine = index === 0 ? smoothstep(0.08, 0.9, local) : 1;
    const showSpline = index >= 1 ? smoothstep(0.08, 0.9, local) : 0;
    const showErr = index >= 1 ? smoothstep(0.15, 0.9, local) : 0;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    plot.curve(TRUE, { from: 0, to: X_MAX, color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 5', opacity: 0.75 });

    if (showLine > 0.02) {
      const line: Point[] = [];
      for (let i = 0; i < points.length; i += 1) line.push([points[i].x, points[i].y]);
      plot.curve(line, { color: 'var(--bm-chart-area)', width: 2.6, opacity: showLine, dash: '6 4' });
    }

    if (showSpline > 0.02) {
      const splineCurve: Point[] = [];
      for (let i = 0; i <= 180; i += 1) {
        const x = (i * X_MAX) / 180;
        splineCurve.push([x, splineValue(spline, x)]);
      }
      plot.curve(splineCurve, { color: 'var(--bm-chart-line)', width: 3.4, opacity: showSpline });
    }

    // 暖色：两种插值的误差带
    if (showErr > 0.02) {
      const samples = 120;
      const linearErr: Point[] = [];
      const splineErr: Point[] = [];
      for (let i = 0; i <= samples; i += 1) {
        const x = (i * X_MAX) / samples;
        linearErr.push([x, Math.abs(TRUE(x) - linearInterp(points, x))]);
        splineErr.push([x, Math.abs(TRUE(x) - splineValue(spline, x))]);
      }
      plot.area(linearErr, { baseline: 0, fill: 'var(--bm-chart-gap)', opacity: 0.32 * showErr });
      plot.area(splineErr, { baseline: 0, fill: 'var(--bm-chart-line)', opacity: 0.3 * showErr });
    }

    for (let i = 0; i < points.length; i += 1) {
      plot.dot(points[i].x, points[i].y, { r: 4.5, fill: 'var(--bm-chart-dot)' });
    }

    // 节点处左右导数的差，体现一阶连续
    const maxJump = points.slice(1, -1).reduce((max, p) => {
      const dLeft = splineDerivative(spline, p.x - 1e-9);
      const dRight = splineDerivative(spline, p.x + 1e-9);
      return Math.max(max, Math.abs(dLeft - dRight));
    }, 0);

    readNB?.set(`${userN}`);
    readErrB?.set(`样条 ${err.spline.toExponential(1)} / 线性 ${err.linear.toExponential(1)}`);
    readCont?.set(fmt(maxJump, 4));
  };

  return lesson(
    {
      title: '分段插值',
      intro: '在每两个节点之间用三次多项式，让节点处的导数与曲率都不跳。',
      seconds: SECONDS_1,
      captions: [
        '先看最笨的办法：分段直线，节点处折角明显。',
        '每段换成三次多项式，曲线变得平滑。',
        '节点处左右导数一致，曲率也连续。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 700,
          height: 400,
          xDomain: [0, X_MAX],
          yDomain: [-1.25, 1.25],
          padding: [26, 30, 56, 54],
          tickCount: 5,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '三次样条的条件',
          body: "每段三次 $a_i+b_i(x-x_i)+c_i(x-x_i)^2+d_i(x-x_i)^3$，节点处要求 $S(x_i)=y_i$、$S'$ 与 $S''$ 连续。",
          formula: 'S_i(x)=a_i+b_i(x-x_i)+c_i(x-x_i)^2+d_i(x-x_i)^3',
        });
        readSegA = readout(host, { label: '样条段数', value: '—' });
        readErrA = readout(host, { label: '最大误差', value: '—' });
        hint(host, '虚线是原函数，实线是插值结果；看节点处的折角怎样被抹平。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '节点与误差',
      captions: [
        '节点是四个时，分段线性误差最大，样条小得多。',
        '拖动节点数，样条误差随段数一起往下走。',
        '节点处左右导数差趋于 0，这就是一阶连续。',
      ],
      seconds: SECONDS_2,
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 700,
          height: 400,
          xDomain: [0, X_MAX],
          yDomain: [-1.25, 1.35],
          padding: [26, 30, 56, 54],
          tickCount: 5,
        });
        drawB(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '三弯矩方程',
          body: "令 $M_i=S''(x_i)$，自然边界 $M_0=M_n=0$，解三对角方程 $h_{i-1}M_{i-1}+2(h_{i-1}+h_i)M_i+h_iM_{i+1}=6(\\dots)$。",
          formula: 'h_{i-1}M_{i-1}+2(h_{i-1}+h_i)M_i+h_iM_{i+1}=g_i',
        });
        slider(host, {
          label: '节点数 n',
          min: 4,
          max: 10,
          step: 1,
          value: userN,
          format: (v) => `${v}`,
          onInput(value) {
            userN = value;
            drawB(0);
            if (ctx.progress < ENDS_2[1] - 1e-9) ctx.setProgress(ENDS_2[1]);
            else ctx.setProgress(ctx.progress);
          },
        });
        readNB = readout(host, { label: '节点数 n', value: '4' });
        readErrB = readout(host, { label: '最大误差', value: '—' });
        readCont = readout(host, { label: '导数跳变（最大）', value: '—' });
        hint(host, '暖色带是分段线性的误差，蓝色带是样条的误差。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
