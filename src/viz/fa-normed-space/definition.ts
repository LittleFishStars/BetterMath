/**
 * 赋范空间与巴拿赫空间
 *
 * 一句话：范数给出长度，长度给出距离 —— 但「完备」不是空间自己的属性，
 * 而是「空间 + 范数」的属性：同一个 C[0,1]，换掉范数就不再完备。
 *
 * 第一节：长度三公理与 d(x,y)=‖x−y‖。
 * 第二节：p 范数的单位球，从菱形到圆到方形，自己拖。
 * 第三节：斜坡函数 f_n —— 在 L¹ 下是柯西列却没有连续极限，在 sup 下根本不是柯西列。
 */
import { easeInOutCubic, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { l1Distance, pNorm, ramp, supDistance, unitBall } from './math';

const TIMER_ONE = timing([3.0, 3.8]);
const ENDS_ONE = TIMER_ONE.ends;

const TIMER_THREE = timing([3.0, 5.4, 3.4]);
const ENDS_THREE = TIMER_THREE.ends;

export function createViz() {
  let plotOne: Plot | null = null;
  let plotBall: Plot | null = null;
  let plotRamp: Plot | null = null;

  let ballRead: ReturnType<typeof readout> | null = null;
  let pRead: ReturnType<typeof readout> | null = null;
  let nRead: ReturnType<typeof readout> | null = null;
  let l1Read: ReturnType<typeof readout> | null = null;
  let supRead: ReturnType<typeof readout> | null = null;

  /* ── 第一节 ── */
  const drawOne = (t: number): void => {
    if (!plotOne) return;
    const { index, local } = phaseOf(t, ENDS_ONE);
    plotOne.clear();
    plotOne.axes({ xLabel: 'x', yLabel: 'y', grid: false });

    const alphaSum = index === 0 ? smoothstep(0, 0.5, local) : 1;
    const alphaDiff = index === 0 ? 0 : smoothstep(0, 0.45, local);

    // 单位圆：长度为 1 的所有向量
    const circle = unitBall(2, 96);
    plotOne.curve(circle, {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 5',
      opacity: 0.9,
    });

    if (alphaSum > 0.01) {
      const x: [number, number] = [0.9, 0.2];
      const y: [number, number] = [0.2, 0.9];
      plotOne.arrow([0, 0], x, { color: 'var(--bm-accent)', width: 2, opacity: alphaSum });
      plotOne.arrow([0, 0], y, { color: 'var(--bm-accent)', width: 2, opacity: alphaSum });
      plotOne.arrow([0, 0], [x[0] + y[0], x[1] + y[1]], {
        color: 'var(--bm-chart-line)',
        width: 2.2,
        opacity: alphaSum,
        label: 'x+y',
      });
      plotOne.text(x[0] + 0.08, x[1], 'x', { anchor: 'start', size: 14 });
      plotOne.text(y[0], y[1] + 0.14, 'y', { anchor: 'middle', size: 14 });
    }

    if (alphaDiff > 0.01) {
      const x: [number, number] = [1.2, 0.2];
      const y: [number, number] = [-0.2, 1.0];
      const d: [number, number] = [x[0] - y[0], x[1] - y[1]];
      plotOne.segment(x, y, {
        color: 'var(--bm-chart-line)',
        width: 2,
        dash: '6 4',
        opacity: alphaDiff,
      });
      plotOne.arrow([0, 0], d, {
        color: 'var(--bm-status-warning)',
        width: 2.2,
        opacity: alphaDiff,
        label: 'x−y',
      });
      plotOne.dot(x[0], x[1], { r: 4.5, opacity: alphaDiff });
      plotOne.dot(y[0], y[1], { r: 4.5, opacity: alphaDiff });
      plotOne.text(0.62, -0.72, '把 x−y 平移到原点，它的长度就是距离', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }
  };

  /* ── 第二节 ── */
  let p = 2;
  const drawBall = (): void => {
    if (!plotBall) return;
    plotBall.clear();
    plotBall.axes({ xLabel: 'x₁', yLabel: 'x₂', grid: false });

    plotBall.curve(unitBall(2, 120), {
      color: 'var(--bm-chart-outline)',
      width: 1.3,
      dash: '4 5',
      opacity: 0.8,
    });
    plotBall.curve(unitBall(p, 240), {
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });
    // 对角线上的顶点：它的横纵坐标都是 2^{-1/p}
    const r = 2 ** (-1 / p);
    plotBall.dot(r * Math.SQRT1_2, r * Math.SQRT1_2, {
      r: 4.5,
      fill: 'var(--bm-chart-dot)',
    });
    plotBall.text(1.42, 1.12, p >= 7.5 ? '接近正方形' : p <= 1.2 ? '菱形' : '圆形', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    ballRead?.set(pNorm({ x: 1, y: 1 }, p).toFixed(3));
    pRead?.set(Number.isFinite(p) ? p.toFixed(1) : '∞');
  };

  /* ── 第三节 ── */
  const drawRamp = (t: number): void => {
    if (!plotRamp) return;
    const { index, local } = phaseOf(t, ENDS_THREE);
    const n =
      index <= 0 ? 2 : index === 1 ? 2 * 32 ** easeInOutCubic(local) : 64;
    const m = n * 2;

    plotRamp.clear();
    plotRamp.axes({ xLabel: 'x', yLabel: 'y', grid: false, yTicks: 4 });

    const sample = (k: number): Array<[number, number]> => {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 200; i += 1) {
        const x = i / 200;
        pts.push([x, ramp(x, k)]);
      }
      return pts;
    };

    plotRamp.curve(sample(m), { color: 'var(--bm-chart-outline)', width: 2.2 });
    plotRamp.curve(sample(n), { color: 'var(--bm-chart-line)', width: 2.8 });

    if (index >= 2) {
      const step: Array<[number, number]> = [
        [0, 0],
        [0.5, 0],
        [0.5, 1],
        [1, 1],
      ];
      plotRamp.curve(step, {
        color: 'var(--bm-status-warning)',
        width: 1.6,
        dash: '5 4',
        opacity: smoothstep(0, 0.4, local),
      });
    }

    // 最大差所在处：x = 1/2 + 1/(2n)，高度 1/2
    const at = 0.5 + 1 / (2 * n);
    plotRamp.segment([at, 0], [at, 0.5], {
      color: 'var(--bm-status-warning)',
      width: 1.3,
      dash: '3 3',
    });
    plotRamp.text(at + 0.02, 0.26, '差 0.5', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-status-warning)',
    });

    nRead?.set(n.toFixed(1));
    l1Read?.set(l1Distance(n, m).toFixed(4));
    supRead?.set(supDistance(n, m).toFixed(3));
  };

  return lesson(
    {
      title: '长度与距离',
      intro: '范数是「长度」的公理化：它比欧氏长度宽松，但要做的事一样。',
      seconds: [3.0, 3.8],
      captions: [
        '长度满足正定、齐次、三角不等式 —— 圆就是所有长度为 1 的点。',
        '把差向量平移到原点，它的长度就是 $d(x,y)=\\|x-y\\|$。',
      ],
      columns: 1,
      mountFigure(host) {
        plotOne = new Plot(host, {
          width: 600,
          height: 500,
          xDomain: [-1.5, 1.5],
          yDomain: [-1.5, 1.5],
          equal: true,
        });
        drawOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '三条公理',
          body: '正定、齐次、三角不等式。范数一给出，$d(x,y)=\\|x-y\\|$ 自动是度量。',
          formula: '\\|x+y\\|\\le\\|x\\|+\\|y\\|',
        });
        hint(host, '所以赋范空间一定是度量空间 —— 反过来不成立。');
      },
      update(t) {
        drawOne(t);
      },
    },
    {
      title: 'p 范数的单位球',
      intro: '同一个平面上，换一个 p，单位球就从菱形变成圆、再变成方形。',
      captions: ['$p$ 越大越「方」：$\\|x\\|_p=(|x_1|^p+|x_2|^p)^{1/p}$。'],
      columns: 1,
      mountFigure(host) {
        plotBall = new Plot(host, {
          width: 560,
          height: 560,
          xDomain: [-1.5, 1.5],
          yDomain: [-1.5, 1.5],
          equal: true,
        });
        drawBall();
      },
      mountPanel(host) {
        pRead = readout(host, { label: '指数 p' });
        ballRead = readout(host, { label: '‖(1,1)‖ₚ' });
        slider(host, {
          label: '指数 p',
          min: 1,
          max: 8,
          step: 0.1,
          value: p,
          onInput(value) {
            p = value;
            drawBall();
          },
        });
        hint(host, '虚线是 $p=2$ 的欧氏圆；$p\\to\\infty$ 时单位球是正方形。');
        drawBall();
      },
    },
    {
      title: '完备性看范数',
      intro:
        '取 $C[0,1]$ 上的斜坡函数 $f_n$：它在 $L^1$ 下彼此靠拢，在 sup 范数下却始终隔着 0.5。',
      seconds: [3.0, 5.4, 3.4],
      captions: [
        '两条曲线之间那块面积，就是 $\\|f_n-f_{2n}\\|_1$。',
        '$n$ 越大面积越小 —— 在 $L^1$ 下它是柯西列。',
        '极限是阶跃函数，不连续：$L^1$ 下 $C[0,1]$ 不完备。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotRamp = new Plot(host, {
          width: 640,
          height: 430,
          xDomain: [0, 1],
          yDomain: [-0.06, 1.28],
          padding: [30, 30, 48, 56],
        });
        drawRamp(0);
      },
      mountPanel(host) {
        nRead = readout(host, { label: '斜坡陡度 n' });
        l1Read = readout(host, { label: '‖fₙ−f₂ₙ‖₁' });
        supRead = readout(host, { label: '‖fₙ−f₂ₙ‖∞' });
        hint(host, '动画把 $n$ 连续插值以便看清收窄；离散结论只对整数 $n$ 成立。');
        card(host, {
          title: '两个范数，两种结论',
          body: '$L^1$ 距离趋于 0，sup 距离恒为 0.5。完备性是「空间 + 范数」的属性。',
          formula: '\\|f_n-f_{2n}\\|_1=\\frac{1}{4n}',
        });
      },
      update(t) {
        drawRamp(t);
      },
    },
  );
}
