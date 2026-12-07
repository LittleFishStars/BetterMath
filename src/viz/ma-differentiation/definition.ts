/**
 * 求导法则
 *
 * 一句话：链式法则 = 两层放大倍数相乘；反函数 = 斜率互为倒数。
 *
 * 第一节（动画）：把 h 缩小，看 Δu/Δx、Δy/Δu、Δy/Δx 三条曲线分别落到 2、2、4。
 * 第二节（交互）：拖动 x₀，x² 与 √x 上对应点的切线斜率始终互为倒数。
 */
import { phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { chainRatios, inverseSlopes } from './math';

const TIMER = timing([2.8, 3.8, 2.6]);
const ENDS = TIMER.ends;

/** 去掉浮点尾巴的干净读数（保留两位） */
const fmt = (v: number): string => String(Number(v.toFixed(2)));

/** 把斜率 m、过 (x0,y0) 的直线裁到矩形里 */
function tangentSpan(
  x0: number,
  y0: number,
  m: number,
  xlo: number,
  xhi: number,
  ylo: number,
  yhi: number,
): [[number, number], [number, number]] | null {
  if (Math.abs(m) < 1e-9) {
    if (y0 < ylo || y0 > yhi) return null;
    return [
      [xlo, y0],
      [xhi, y0],
    ];
  }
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
  // ── 第一节：三条曲线 ─────────────────────────────────────
  let plot1: Plot | null = null;
  let readDu: ReturnType<typeof readout> | null = null;
  let readDy: ReturnType<typeof readout> | null = null;
  let readTotal: ReturnType<typeof readout> | null = null;

  const drawFirst = (t: number): void => {
    if (!plot1) return;
    const { index, local } = phaseOf(t, ENDS);
    const h =
      index === 0
        ? within(0.4, 0.15, smoothstep(0.06, 0.95, local))
        : index === 1
          ? within(0.15, 0.01, smoothstep(0.05, 0.95, local))
          : 0.004;
    const now = chainRatios(h);

    plot1.clear();
    plot1.setDomain([0, 0.45], [1.5, 9.2]);
    plot1.axes({ xLabel: 'h', yLabel: '倍率' });

    // 极限值：2、2、4
    for (const [y, label] of [
      [2, '2'],
      [4, '4'],
    ] as const) {
      plot1.segment([0, y], [0.45, y], {
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '5 5',
      });
      plot1.text(0.45, y + 0.18, label, { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
    }

    plot1.curve((x) => 2 + x, {
      from: 0.002,
      to: 0.45,
      color: 'var(--bm-chart-line)',
      width: 2.2,
    });
    plot1.curve((x) => 2 + 2 * x + x * x, {
      from: 0.002,
      to: 0.45,
      color: 'var(--bm-chart-outline)',
      width: 2.2,
      dash: '6 4',
    });
    plot1.curve((x) => (2 + x) * (2 + 2 * x + x * x), {
      from: 0.002,
      to: 0.45,
      color: 'var(--bm-chart-fill)',
      width: 3,
    });

    for (const [value, color] of [
      [now.total, 'var(--bm-chart-fill)'],
      [now.dy, 'var(--bm-chart-outline)'],
      [now.du, 'var(--bm-chart-line)'],
    ] as const) {
      plot1.dot(h, value, { r: 4, fill: color });
    }
    plot1.textAt(plot1.sx(h) + 8, plot1.sy(now.total) - 8, `Δy/Δx=${now.total.toFixed(2)}`, {
      size: 12,
    });

    readDu?.set(now.du.toFixed(3));
    readDy?.set(now.dy.toFixed(3));
    readTotal?.set(now.total.toFixed(3));
  };

  // ── 第二节：反函数 ───────────────────────────────────────
  let plot2: Plot | null = null;
  const state = { x0: 1 };
  let readM: ReturnType<typeof readout> | null = null;
  let readR: ReturnType<typeof readout> | null = null;
  let readP: ReturnType<typeof readout> | null = null;

  const drawSecond = (): void => {
    if (!plot2) return;
    const x0 = state.x0;
    const { atCurve, atInverse } = inverseSlopes(x0);
    const lo = -0.35;
    const hi = 3.35;

    plot2.clear();
    plot2.setDomain([lo, hi], [lo, hi]);
    plot2.axes({ xLabel: 'x', yLabel: 'y' });

    // y = x 的对称轴
    plot2.segment([lo, lo], [hi, hi], {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '5 5',
    });
    plot2.text(hi - 0.1, hi - 0.25, 'y = x', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });

    plot2.curve((x) => x * x, { from: 0, to: 1.85, color: 'var(--bm-chart-line)', width: 2.8 });
    plot2.curve((x) => Math.sqrt(Math.max(0, x)), {
      from: 0,
      to: 3.25,
      color: 'var(--bm-chart-outline)',
      width: 2.8,
    });

    const P: [number, number] = [x0, x0 * x0];
    const Q: [number, number] = [x0 * x0, x0];
    const t1 = tangentSpan(P[0], P[1], atCurve, lo, hi, lo, hi);
    const t2 = tangentSpan(Q[0], Q[1], atInverse, lo, hi, lo, hi);
    if (t1) plot2.segment(t1[0], t1[1], { color: 'var(--bm-chart-line)', width: 2 });
    if (t2) plot2.segment(t2[0], t2[1], { color: 'var(--bm-chart-outline)', width: 2 });

    // 对应点之间：垂直于对称轴的虚线
    plot2.segment(P, Q, { color: 'var(--bm-chart-divider)', width: 1.2, dash: '3 4' });
    plot2.dot(P[0], P[1], { r: 4.5, fill: 'var(--bm-chart-dot)' });
    plot2.dot(Q[0], Q[1], { r: 4.5, fill: 'var(--bm-chart-outline)' });

    readM?.set(fmt(atCurve));
    readR?.set(fmt(atInverse));
    readP?.set(fmt(atCurve * atInverse));
  };

  return lesson(
    {
      title: '链式法则：两层倍率相乘',
      intro: '把 $x$ 的小窗口推过 $u=x^2$、再推过 $y=u^2$，看两层倍率怎么叠。',
      seconds: [2.8, 3.8, 2.6],
      captions: [
        '$h$ 较大时，两个差商都还偏离极限值 2。',
        '$h$ 缩小，Δu/Δx 与 Δy/Δu 同时靠近 2。',
        '于是 Δy/Δx 趋于 $2\\cdot2=4$：这就是链式法则。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plot1 = new Plot(host, { width: 720, height: 460, xDomain: [0, 0.45], yDomain: [1.5, 9.2] });
        drawFirst(0);
      },
      mountPanel(host) {
        card(host, {
          title: '链式法则',
          body: '两层函数各自的局部倍率，乘起来就是复合函数的倍率。',
          formula: '\\frac{dy}{dx}=\\frac{dy}{du}\\cdot\\frac{du}{dx}',
        });
        readDu = readout(host, { label: 'Δu/Δx（内层）' });
        readDy = readout(host, { label: 'Δy/Δu（外层）' });
        readTotal = readout(host, { label: 'Δy/Δx（复合）' });
        hint(host, '拖进度条：三条曲线会同时贴近右侧的 2、2、4。');
      },
      update(t) {
        drawFirst(t);
      },
    },
    {
      title: '反函数：斜率互为倒数',
      intro: '把 $y=x^2$ 沿 $y=x$ 翻过去得到 $\\sqrt{x}$，切线也跟着翻。',
      captions: ['拖动 $x_0$：对应点的切线斜率相乘始终是 1。'],
      columns: 1,
      mountFigure(host) {
        plot2 = new Plot(host, {
          width: 580,
          height: 560,
          xDomain: [-0.35, 3.35],
          yDomain: [-0.35, 3.35],
          equal: true,
        });
        drawSecond();
      },
      mountPanel(host) {
        slider(host, {
          label: 'x₀（原函数上的点）',
          min: 0.25,
          max: 1.8,
          step: 0.01,
          value: state.x0,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.x0 = value;
            drawSecond();
          },
        });
        readM = readout(host, { label: '原函数切线斜率 2x₀' });
        readR = readout(host, { label: '反函数切线斜率' });
        readP = readout(host, { label: '两者乘积' });
        hint(host, '拖 $x_0$：看「两者乘积」是否始终为 1。');
        drawSecond();
      },
      update() {
        // 无时间轴：滑杆自己驱动重绘
      },
    },
  );
}
