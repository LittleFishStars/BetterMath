/**
 * 导数的定义与切线
 *
 * 一句话：割线上的第二点滑向定点，割线的斜率就收敛成切线斜率。
 *
 * 第一节（动画）：x² 上的割线转成切线；再把函数换成 |x²−1|，
 *   左右两侧的割线分别收敛到 −2 与 2 —— 尖点处没有统一的切线。
 * 第二节（交互）：自己拖 x₀ 与 h，看割线斜率怎么逼近 2x₀（误差恰好是 h）。
 */
import { phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  absSquare,
  clipLine,
  oneSided,
  secantSlope,
  square,
  tangentSlope,
} from './math';

const TIMER = timing([2.6, 3.8, 3.4]);
const ENDS = TIMER.ends;
const XLO = -1.7;
const XHI = 2.2;
const YLO = -0.4;
const YHI = 4.9;

function drawTangent(
  plot: Plot,
  x0: number,
  y0: number,
  slope: number,
  xlo: number,
  xhi: number,
  ylo: number,
  yhi: number,
  options: { color?: string; width?: number; dash?: string; opacity?: number } = {},
): void {
  const span = clipLine(x0, y0, slope, xlo, xhi, ylo, yhi);
  if (!span) return;
  plot.segment(span[0], span[1], {
    color: options.color ?? 'var(--bm-chart-line)',
    width: options.width ?? 2,
    opacity: options.opacity ?? 1,
    ...(options.dash ? { dash: options.dash } : {}),
  });
}

export function createViz() {
  let plot1: Plot | null = null;
  let readSlope: ReturnType<typeof readout> | null = null;
  let readTangent: ReturnType<typeof readout> | null = null;
  let readDiff: ReturnType<typeof readout> | null = null;

  const drawFirst = (t: number): void => {
    if (!plot1) return;
    const { index, local } = phaseOf(t, ENDS);
    const x0 = 1;
    let f = square;
    let h: number;
    if (index === 0) {
      h = within(0.9, 0.5, smoothstep(0.05, 0.95, local));
    } else if (index === 1) {
      h = within(0.5, 0.03, smoothstep(0.04, 0.95, local));
    } else {
      f = absSquare;
      h = within(0.5, 0.03, smoothstep(0.04, 0.95, local));
    }
    const y0 = f(x0);
    const tangentAlpha = index === 0 ? 0 : smoothstep(0.25, 0.7, local);

    plot1.clear();
    plot1.setDomain([XLO, XHI], [YLO, YHI]);
    plot1.axes({ xLabel: 'x', yLabel: 'y' });
    plot1.curve(f, { from: XLO, to: XHI, color: 'var(--bm-chart-line)', width: 2.8 });

    if (index === 2) {
      const sides = oneSided(f, x0, h);
      // 右侧割线（正斜率）与左侧割线（负斜率）
      plot1.segment([x0, y0], [x0 + h, f(x0 + h)], {
        color: 'var(--bm-chart-line)',
        width: 2,
      });
      plot1.segment([x0, y0], [x0 - h, f(x0 - h)], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        dash: '6 4',
      });
      plot1.dot(x0 + h, f(x0 + h), { r: 3.5, fill: 'var(--bm-chart-dot)' });
      plot1.dot(x0 - h, f(x0 - h), { r: 3.5, fill: 'var(--bm-chart-dot)' });
      readSlope?.set(`右 ${sides.right.toFixed(2)} / 左 ${sides.left.toFixed(2)}`);
      readTangent?.set('不存在');
      readDiff?.set('左右不等');
    } else {
      const k = secantSlope(f, x0, h);
      plot1.segment([x0, y0], [x0 + h, f(x0 + h)], {
        color: 'var(--bm-chart-line)',
        width: 2,
      });
      plot1.dot(x0 + h, f(x0 + h), { r: 3.5, fill: 'var(--bm-chart-dot)' });
      if (tangentAlpha > 0.01) {
        drawTangent(plot1, x0, y0, 2, XLO, XHI, YLO, YHI, {
          color: 'var(--bm-chart-outline)',
          width: 1.8,
          dash: '7 5',
          opacity: tangentAlpha,
        });
      }
      plot1.textAt(plot1.sx(x0 + h) + 8, plot1.sy(f(x0 + h)) - 6, `k=${k.toFixed(2)}`, { size: 12 });
      readSlope?.set(k.toFixed(2));
      readTangent?.set('2');
      readDiff?.set((k - 2).toFixed(2));
    }

    plot1.dot(x0, y0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'x₀', labelAt: 'top' });
  };

  // ── 第二节：交互 ─────────────────────────────────────────
  let plot2: Plot | null = null;
  const state = { x0: 0.5, h: 0.6 };
  let readK: ReturnType<typeof readout> | null = null;
  let readD: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;

  const drawSecond = (): void => {
    if (!plot2) return;
    const { x0, h } = state;
    const y0 = square(x0);
    const k = secantSlope(square, x0, h);
    const m = tangentSlope('square', x0);
    const xlo = -1.9;
    const xhi = 1.9;
    const ylo = -2.6;
    const yhi = 3.4;

    plot2.clear();
    plot2.setDomain([xlo, xhi], [ylo, yhi]);
    plot2.axes({ xLabel: 'x', yLabel: 'y' });
    plot2.curve(square, { from: xlo, to: xhi, color: 'var(--bm-chart-line)', width: 2.8 });
    drawTangent(plot2, x0, y0, m, xlo, xhi, ylo, yhi, {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '7 5',
    });
    plot2.segment([x0, y0], [x0 + h, square(x0 + h)], {
      color: 'var(--bm-chart-line)',
      width: 2,
    });
    plot2.dot(x0 + h, square(x0 + h), { r: 3.5, fill: 'var(--bm-chart-dot)' });
    plot2.dot(x0, y0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'x₀', labelAt: 'top' });
    plot2.textAt(plot2.sx(x0 + h) + 8, plot2.sy(square(x0 + h)) - 6, `k=${k.toFixed(2)}`, { size: 12 });

    readK?.set(k.toFixed(2));
    readD?.set(m.toFixed(2));
    readGap?.set((k - m).toFixed(2));
  };

  return lesson(
    {
      title: '割线的极限',
      intro: '让割线上的第二个点沿着曲线滑向定点，割线会转到什么位置？',
      seconds: [2.6, 3.8, 3.4],
      captions: [
        '割线连接两点，它的斜率是平均变化率。',
        '第二个点滑向 $x_0$，割线的斜率趋于 2 —— 切线出现了。',
        '换成 $|x^2-1|$：左右割线分别趋于 −2 与 2，尖点处没有切线。',
      ],
      pauseAtSegments: [0, 1],
      checkpoints: [
        {
          atSegment: 0,
          prompt: '让第二个点沿曲线滑向 $x_0$，割线最后会停在哪里？',
          options: ['变成曲线在 $x_0$ 处的切线', '变成一条水平线', '跟着点一起消失'],
          answer: 0,
          explain: '两点重合时，割线只剩下「在这一点贴着曲线」这一个极限位置 —— 这就是切线，斜率就是导数。',
        },
      ],
      columns: 1,
      mountFigure(host) {
        plot1 = new Plot(host, { width: 720, height: 470, xDomain: [XLO, XHI], yDomain: [YLO, YHI] });
        drawFirst(0);
      },
      mountPanel(host) {
        card(host, {
          title: '导数',
          body: '差商的极限就是切线斜率。',
          formula: "f'(x_0)=\\lim_{h\\to0}\\frac{f(x_0+h)-f(x_0)}{h}",
        });
        readSlope = readout(host, { label: '割线斜率' });
        readTangent = readout(host, { label: '切线斜率 f′(x₀)' });
        readDiff = readout(host, { label: '差 k − f′(x₀)' });
        hint(host, '尖点那一幕：左右两条割线会停在两个不同的斜率上。');
      },
      update(t) {
        drawFirst(t);
      },
    },
    {
      title: '自己拖 h',
      intro: '拖动 $x_0$ 与 $h$：割线斜率离 $2x_0$ 还有多远？',
      captions: ['$h$ 越小，割线越贴切线；误差正好等于 $h$。'],
      columns: 1,
      mountFigure(host) {
        plot2 = new Plot(host, { width: 720, height: 470, xDomain: [-1.9, 1.9], yDomain: [-2.6, 3.4] });
        drawSecond();
      },
      mountPanel(host) {
        slider(host, {
          label: 'x₀（定点）',
          min: -1.3,
          max: 1.0,
          step: 0.01,
          value: state.x0,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.x0 = value;
            drawSecond();
          },
        });
        slider(host, {
          label: 'h（第二点的偏移）',
          min: 0.02,
          max: 0.8,
          step: 0.01,
          value: state.h,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.h = value;
            drawSecond();
          },
        });
        readK = readout(host, { label: '割线斜率' });
        readD = readout(host, { label: '切线斜率 f′(x₀)' });
        readGap = readout(host, { label: '差 k − f′(x₀)' });
        hint(host, '拖 $h$，看「差」读数跟着 $h$ 一起变。');
        drawSecond();
      },
      update() {
        // 无时间轴：滑杆自己驱动重绘
      },
    },
  );
}
