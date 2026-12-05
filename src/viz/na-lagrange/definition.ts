/**
 * Lagrange 插值
 *
 * 一句话：不硬凑系数，而是先给每个节点配一个「只服务于它自己」的基函数，
 * 加权求和自然通过所有节点。
 *
 * 第一节（3 幕）：节点与原函数 $f(x)=\mathrm{e}^x$；基函数 $L_i$ 逐个出现，
 *                 在所属节点为 1、别处为 0；$P(x)=\sum y_i L_i(x)$ 穿过所有节点。
 * 第二节（2 幕）：滑杆拖动考察点 $x$，看各基函数贡献与插值误差如何变，
 *                 误差与余项 $\\prod(x-x_i)\\,f^{(n)}(\\xi)/n!$ 对照。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot, type Point } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  basisSamples,
  interpolationError,
  lagrangeSamples,
  lagrangeValue,
} from './math';

// 4 个节点，函数用 e^x（三阶导仍是 e^x，误差公式最干净）
const XS = [0, 1, 2, 3];
const YS = [1, Math.E, Math.E ** 2, Math.E ** 3];

const FROM = -0.6;
const TO = 3.6;

const SECONDS_1 = [2.8, 4.2, 4.0];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const SECONDS_2 = [3.4, 3.6];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

const F_MAX = Math.E ** 3.6;

export function createViz() {
  // ── 第一节：基函数法 ────────────────────────────────────
  let plotA: Plot | null = null;
  let readTerm: ReturnType<typeof readout> | null = null;
  let readVal: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_1);

    // 第 1 幕：只画原函数与节点；第 2 幕逐个亮起基函数；第 3 幕合成插值多项式
    const showNodes = smoothstep(0.05, 0.8, index === 0 ? local : 1);
    const reveal = index === 0 ? 0 : index === 1 ? smoothstep(0.08, 0.9, local) : 1;
    const showPoly = index === 2 ? smoothstep(0.1, 0.9, local) : 0;
    // 第 2 幕里「已经亮起来的基函数」个数
    const shownBases = index === 1 ? Math.max(1, Math.ceil(reveal * 4 - 0.001)) : reveal > 0.999 ? 4 : 0;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 原函数（淡，作为对照）
    plot.curve((x: number) => Math.E ** x, {
      from: FROM,
      to: TO,
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '6 5',
      opacity: 0.75 * Math.max(showNodes, showPoly),
    });

    // 基函数
    for (let i = 0; i < 4 && i < shownBases; i += 1) {
      const opacity = index === 1 ? Math.min(1, reveal * 4 - i * 0.32) : 1;
      if (opacity <= 0.01) continue;
      plot.curve(basisSamples(XS, i, FROM, TO, 160) as Point[], {
        color: 'var(--bm-chart-area)',
        width: 2,
        opacity,
      });
    }

    // 插值多项式
    if (showPoly > 0.02) {
      plot.curve(lagrangeSamples(XS, YS, FROM, TO, 180) as Point[], {
        color: 'var(--bm-chart-line)',
        width: 3.4,
        opacity: showPoly,
      });
    }

    // 节点与点值
    if (showNodes > 0.02) {
      for (let i = 0; i < XS.length; i += 1) {
        plot.dot(XS[i], YS[i], {
          r: 5,
          fill: 'var(--bm-chart-dot)',
          opacity: showNodes,
        });
        // 基函数标记：所属节点画实心，其余画空心
        if (shownBases > 0 && i < shownBases) {
          plot.circle(XS[i], YS[i], 9, {
            fill: 'none',
            stroke: 'var(--bm-chart-fill)',
            width: 1.6,
            opacity: shownBases * 0.8,
          });
        }
      }
    }

    readTerm?.set(shownBases > 0 ? `${shownBases}` : '0');
    readVal?.set(
      showPoly > 0.02 ? fmt(lagrangeValue(XS, YS, 1.5), 4) : '—',
    );
  };

  // ── 第二节：拖动考察点，看误差 ───────────────────────────
  let plotB: Plot | null = null;
  let userX = 1.5;
  let readPX: ReturnType<typeof readout> | null = null;
  let readPXi: ReturnType<typeof readout> | null = null;
  let readErr: ReturnType<typeof readout> | null = null;
  let readRest: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_2);

    const x = userX;
    const p = lagrangeValue(XS, YS, x);
    const f = Math.E ** x;
    const gap = Math.abs(f - p);
    // 余项上界：max |f^(3)| / 3! · ∏|x − xᵢ|，f = e^x 时 n = 3，n! = 6
    const bound = interpolationError(XS, x, F_MAX / 6);

    const showLine = index === 0 ? smoothstep(0.1, 0.85, local) : 1;
    const showErr = index === 1 ? smoothstep(0.1, 0.8, local) : index === 0 ? 0.35 : 1;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    plot.curve((v: number) => Math.E ** v, { from: FROM, to: TO, color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 5', opacity: 0.8 });
    plot.curve(lagrangeSamples(XS, YS, FROM, TO, 180) as Point[], {
      color: 'var(--bm-chart-line)',
      width: 3.4,
      opacity: showLine,
    });
    for (let i = 0; i < XS.length; i += 1) {
      plot.dot(XS[i], YS[i], { r: 4.5, fill: 'var(--bm-chart-dot)', opacity: showLine });
    }

    if (showLine > 0.02) {
      // 考察点
      plot.segment([x, 0], [x, Math.E ** x], {
        color: 'var(--bm-chart-divider)',
        width: 1.2,
        dash: '4 4',
        opacity: showErr,
      });
      plot.dot(x, Math.E ** x, { r: 5, fill: 'var(--bm-chart-dot)' });
      plot.dot(x, p, { r: 5, fill: 'var(--bm-chart-line)' });
      // 暖色：插值误差
      plot.segment([x, Math.min(p, Math.E ** x)], [x, Math.max(p, Math.E ** x)], {
        color: 'var(--bm-chart-gap)',
        width: 4,
        opacity: showErr,
      });
    }

    readPX?.set(fmt(x, 3));
    readPXi?.set(fmt(p, 4));
    readErr?.set(gap.toExponential(1));
    readRest?.set(`${bound.toExponential(1)}`);
  };

  return lesson(
    {
      title: '基函数法',
      intro: '不求解系数，而是先造基函数 $L_i$：它在 $x_i$ 处为 $1$，在其余节点处为 $0$。',
      seconds: SECONDS_1,
      captions: [
        '4 个节点取 $f(x)=\mathrm{e}^x$，问题是让多项式过这 4 个点。',
        '基函数 $L_i$ 逐个亮起：在 $x_i$ 处为 $1$，其余节点处为 $0$。',
        '加权求和 $P(x)=\sum y_i L_i(x)$，自然穿过全部节点。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 700,
          height: 400,
          xDomain: [FROM, TO],
          yDomain: [0, F_MAX * 1.08],
          padding: [26, 30, 56, 54],
          tickCount: 5,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '基函数的定义',
          body: '$L_i(x)=\prod_{j\\ne i}\\dfrac{x-x_j}{x_i-x_j}$。分子让它落到别处，分母让它落到自己。',
          formula: 'P(x)=\sum_{i=0}^{n} y_i L_i(x)',
        });
        readTerm = readout(host, { label: '已亮的基函数', value: '0' });
        readVal = readout(host, { label: 'P(1.5)', value: '—' });
        hint(host, '基函数只负责「让一个节点被满足」，叠起来就满足所有节点。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '考察点与误差',
      captions: [
        '拖动考察点 $x$，多项式与 $f(x)$ 的差在图中显形。',
        '暖色那段就是误差，余项上界 $\\prod|x-x_i|\,f^{(n)}/n!$ 把它包住。',
      ],
      seconds: SECONDS_2,
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 700,
          height: 400,
          xDomain: [FROM, TO],
          yDomain: [0, F_MAX * 1.08],
          padding: [26, 30, 56, 54],
          tickCount: 5,
        });
        drawB(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '插值余项',
          body: '$f(x)-P(x)=\dfrac{f^{(n)}(\\xi)}{n!}\\prod_{i=0}^n (x-x_i)$，$\\xi$ 落在节点围成的区间内。',
          formula: 'R(x)=\frac{f^{(n)}(\\xi)}{n!}\prod_{i=0}^{n}(x-x_i)',
        });
        slider(host, {
          label: '考察点 x',
          min: FROM,
          max: TO,
          step: 0.05,
          value: userX,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userX = value;
            drawB(0);
            if (ctx.progress < ENDS_2[1] - 1e-9) ctx.setProgress(ENDS_2[1]);
            else ctx.setProgress(ctx.progress);
          },
        });
        readPX = readout(host, { label: '考察点 x', value: '1.50' });
        readPXi = readout(host, { label: 'P(x)', value: '—' });
        readErr = readout(host, { label: '插值误差', value: '—' });
        readRest = readout(host, { label: '余项上界', value: '—' });
        hint(host, '误差集中在节点之外：节点处必为 0，越远越大。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
