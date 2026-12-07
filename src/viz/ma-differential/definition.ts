/**
 * 微分与线性近似
 *
 * 一句话：在切点附近把窗口不断放大，曲线越来越像它的切线。
 *
 * 第一节（动画）：对 y=x² 在 x₀=1 处连续放大。暖色区域是曲线与切线的差，
 *   它的宽度按 Δx² 缩小 —— 所以「局部变直」。
 * 第二节（交互）：√x 的线性近似，拖 Δx 看 dy 与真实增量差多少。
 */
import { phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { sqrt, sqrtDelta, sqrtLinear, square, tangentSquare } from './math';

const TIMER = timing([2.6, 4.0, 3.0]);
const ENDS = TIMER.ends;
const X0 = 1;

/** 曲线与切线之间的误差区：先沿曲线走，再沿切线回来 */
function gapArea(plot: Plot, x0: number, halfW: number): void {
  const steps = 48;
  const left = x0 - halfW;
  const right = x0 + halfW;
  const points: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = left + ((right - left) * i) / steps;
    points.push(`${i === 0 ? 'M' : 'L'}${plot.sx(x).toFixed(2)},${plot.sy(square(x)).toFixed(2)}`);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const x = left + ((right - left) * i) / steps;
    points.push(`L${plot.sx(x).toFixed(2)},${plot.sy(tangentSquare(x0, x)).toFixed(2)}`);
  }
  plot.layer().append(
    el('path', {
      d: `${points.join(' ')} Z`,
      fill: 'var(--bm-chart-gap)',
      opacity: 0.55,
    }),
  );
}

/** 裁剪直线到矩形内 */
function clipped(
  x0: number,
  y0: number,
  m: number,
  xlo: number,
  xhi: number,
  ylo: number,
  yhi: number,
): [[number, number], [number, number]] | null {
  const at = (y: number): number => x0 + (y - y0) / m;
  const a = at(ylo);
  const b = at(yhi);
  const lo = Math.max(xlo, Math.min(a, b));
  const hi = Math.min(xhi, Math.max(a, b));
  if (lo > hi) return null;
  return [
    [lo, y0 + m * (lo - x0)],
    [hi, y0 + m * (hi - x0)],
  ];
}

export function createViz() {
  // ── 第一节：放大镜 ───────────────────────────────────────
  let plot1: Plot | null = null;
  let readZoom: ReturnType<typeof readout> | null = null;
  let readWindow: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;

  const drawFirst = (t: number): void => {
    if (!plot1) return;
    const { index, local } = phaseOf(t, ENDS);
    const zoom =
      index === 0
        ? within(1, 18, smoothstep(0.06, 0.95, local))
        : index === 1
          ? within(18, 400, smoothstep(0.04, 0.95, local))
          : 400;
    const halfW = 1.1 / zoom;
    const halfH = 2 * halfW + halfW * halfW;
    const y0 = X0 * X0;

    plot1.setDomain([X0 - halfW, X0 + halfW], [y0 - halfH, y0 + halfH]);
    plot1.clear();
    plot1.axes({ grid: false, labels: halfW > 0.04, xLabel: 'x', yLabel: 'y' });
    plot1.curve(square, {
      from: X0 - halfW,
      to: X0 + halfW,
      color: 'var(--bm-chart-line)',
      width: 3,
    });
    const span = clipped(X0, y0, 2, X0 - halfW, X0 + halfW, y0 - halfH, y0 + halfH);
    if (span) {
      plot1.segment(span[0], span[1], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '7 5',
      });
    }
    gapArea(plot1, X0, halfW);
    plot1.dot(X0, y0, { r: 4.5, fill: 'var(--bm-chart-dot)' });
    plot1.textAt(plot1.width - 150, 28, `×${Math.round(zoom)}`, {
      size: 14,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });

    readZoom?.set(`×${Math.round(zoom)}`);
    readWindow?.set(`≈ ${halfW >= 0.01 ? halfW.toFixed(2) : halfW.toExponential(1)}`);
    readGap?.set(`≈ ${(halfW * halfW).toExponential(1)}`);
  };

  // ── 第二节：线性近似 ─────────────────────────────────────
  let plot2: Plot | null = null;
  const state = { x0: 1, dx: 0.5 };
  let readDy: ReturnType<typeof readout> | null = null;
  let readDelta: ReturnType<typeof readout> | null = null;
  let readErr: ReturnType<typeof readout> | null = null;

  const drawSecond = (): void => {
    if (!plot2) return;
    const { x0, dx } = state;
    const y0 = sqrt(x0);
    const m = 1 / (2 * Math.sqrt(x0));
    const xlo = 0;
    const xhi = 5.2;
    const ylo = 0;
    const yhi = 2.6;
    const linear = (x: number): number => y0 + m * (x - x0);

    plot2.clear();
    plot2.setDomain([xlo, xhi], [ylo, yhi]);
    plot2.axes({ xLabel: 'x', yLabel: 'y' });
    plot2.curve(sqrt, { from: 0, to: xhi, color: 'var(--bm-chart-line)', width: 2.8 });

    const span = clipped(x0, y0, m, xlo, xhi, ylo, yhi);
    if (span) {
      plot2.segment(span[0], span[1], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '7 5',
      });
    }

    const linearY = y0 + m * dx;
    const actualY = sqrt(x0 + dx);
    // 误差区：曲线与切线之间（暖色 = 误差）
    const steps = 32;
    const left = x0;
    const right = Math.min(x0 + dx, xhi);
    const points: string[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = left + ((right - left) * i) / steps;
      points.push(`${i === 0 ? 'M' : 'L'}${plot2.sx(x).toFixed(2)},${plot2.sy(sqrt(x)).toFixed(2)}`);
    }
    for (let i = steps; i >= 0; i -= 1) {
      const x = left + ((right - left) * i) / steps;
      points.push(`L${plot2.sx(x).toFixed(2)},${plot2.sy(linear(x)).toFixed(2)}`);
    }
    plot2.layer().append(
      el('path', { d: `${points.join(' ')} Z`, fill: 'var(--bm-chart-gap)', opacity: 0.55 }),
    );

    // 两条竖线：dy 与 Δy
    plot2.segment([x0, y0], [x0 + dx, y0], {
      color: 'var(--bm-chart-divider)',
      width: 1.2,
      dash: '3 4',
    });
    plot2.segment([x0, y0], [x0 + dx, linearY], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '3 4',
    });
    plot2.segment([x0 + dx, linearY], [x0 + dx, actualY], {
      color: 'var(--bm-chart-line)',
      width: 1.4,
    });
    plot2.dot(x0, y0, { r: 4.5, fill: 'var(--bm-chart-dot)' });
    plot2.dot(x0 + dx, sqrt(x0 + dx), { r: 4.5, fill: 'var(--bm-chart-dot)' });
    plot2.textAt(plot2.sx(x0 + dx) + 8, plot2.sy(sqrt(x0 + dx)) - 8, 'Δy', { size: 12 });
    plot2.textAt(plot2.sx(x0 + dx) + 8, plot2.sy(linear(x0 + dx)) + 14, 'dy', { size: 12 });

    const dy = sqrtLinear(x0, dx);
    const delta = sqrtDelta(x0, dx);
    readDy?.set(dy.toFixed(3));
    readDelta?.set(delta.toFixed(3));
    readErr?.set(delta === 0 ? '—' : `${(((delta - dy) / delta) * 100).toFixed(2)}%`);
  };

  return lesson(
    {
      title: '把切点邻域放大',
      intro: '在曲线的一个点上不断放大，它会越来越像一条直线。',
      seconds: [2.6, 4.0, 3.0],
      captions: [
        '正常尺度下，曲线与它的切线明显不同。',
        '放大窗口：曲线开始贴上切线。',
        '再放大：误差按 $\\Delta x^2$ 缩小 —— 这就是「局部变直」。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot1 = new Plot(host, { width: 720, height: 460, xDomain: [-0.1, 2.1], yDomain: [-2.4, 4.4] });
        drawFirst(0);
      },
      mountPanel(host) {
        card(host, {
          title: '可微 = 局部线性',
          body: '增量可以拆成线性主部与高阶小量。',
          formula: 'f(x_0+\\Delta x)=f(x_0)+f\'(x_0)\\Delta x+o(\\Delta x)',
        });
        readZoom = readout(host, { label: '放大倍数' });
        readWindow = readout(host, { label: '窗口半宽 Δx' });
        readGap = readout(host, { label: '最大误差 Δx²' });
        hint(host, '暖色是曲线与切线的差，宽度按 $\\Delta x^2$ 缩小。');
      },
      update(t) {
        drawFirst(t);
      },
    },
    {
      title: '用它做近似',
      intro: '把 $\\sqrt{x}$ 在 $x_0$ 处换成切线，误差有多大？',
      captions: ['拖动 $x_0$ 与 $\\Delta x$：$\\Delta x$ 越小，近似越好。'],
      columns: 1,
      mountFigure(host) {
        plot2 = new Plot(host, { width: 720, height: 470, xDomain: [0, 5.2], yDomain: [0, 2.6] });
        drawSecond();
      },
      mountPanel(host) {
        slider(host, {
          label: 'x₀',
          min: 0.5,
          max: 3.8,
          step: 0.05,
          value: state.x0,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.x0 = value;
            drawSecond();
          },
        });
        slider(host, {
          label: 'Δx',
          min: 0.02,
          max: 1,
          step: 0.01,
          value: state.dx,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.dx = value;
            drawSecond();
          },
        });
        readDy = readout(host, { label: '微分 dy' });
        readDelta = readout(host, { label: '真实增量 Δy' });
        readErr = readout(host, { label: '相对误差' });
        hint(host, '拖 $x_0$ 与 $\\Delta x$：看暖色误差区随 $\\Delta x$ 变窄。');
        drawSecond();
      },
      update() {
        // 无时间轴：滑杆自己驱动重绘
      },
    },
  );
}
