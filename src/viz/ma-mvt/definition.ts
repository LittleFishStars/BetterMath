/**
 * 中值定理
 *
 * 一句话：把曲线减去割线，两端就一样高；罗尔定理给出水平切线，
 * 换回原图就是与割线平行的切线。
 *
 * 第一节（动画）：p=0→1 时曲线被割线「压平」，端点同高；
 *   再 p=1→0 退回去，水平切线随之转成与割线平行的切线。
 * 第二节（交互）：拖 a、b 看中值点移动；切到柯西模式，
 *   曲线参数化成 (x², f(x))，割线与切线的斜率仍然相等。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { DEMO, DEMO_K, DEMO_XI, cauchyXi, df, f, g, lagrangeXi, secantSlope } from './math';

const TIMER = timing([2.6, 4.2, 4.0]);
const ENDS = TIMER.ends;

function clipLine(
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

function drawLine(
  plot: Plot,
  x0: number,
  y0: number,
  m: number,
  xlo: number,
  xhi: number,
  ylo: number,
  yhi: number,
  options: { color?: string; width?: number; dash?: string; opacity?: number } = {},
): void {
  const span = clipLine(x0, y0, m, xlo, xhi, ylo, yhi);
  if (!span) return;
  plot.segment(span[0], span[1], {
    color: options.color ?? 'var(--bm-chart-line)',
    width: options.width ?? 2,
    opacity: options.opacity ?? 1,
    ...(options.dash ? { dash: options.dash } : {}),
  });
}

export function createViz() {
  // ── 第一节：平移曲线 ─────────────────────────────────────
  let plot1: Plot | null = null;
  let readK: ReturnType<typeof readout> | null = null;
  let readXi: ReturnType<typeof readout> | null = null;
  let readSlope: ReturnType<typeof readout> | null = null;

  const drawFirst = (t: number): void => {
    if (!plot1) return;
    const { index, local } = phaseOf(t, ENDS);
    const p = index === 0 ? 0 : index === 1 ? smoothstep(0.06, 0.95, local) : 1 - smoothstep(0.12, 0.95, local);
    const { a, b } = DEMO;
    const k = DEMO_K;
    const xi = DEMO_XI;
    const xlo = -0.25;
    const xhi = 2.3;
    const ylo = -2.6;
    const yhi = 3.6;
    const shifted = (x: number): number => f(x) - p * k * (x - a);
    const slope = k * (1 - p);

    plot1.clear();
    plot1.setDomain([xlo, xhi], [ylo, yhi]);
    plot1.axes({ xLabel: 'x', yLabel: 'y' });

    // 端点同高的水平参考线
    plot1.segment([xlo, f(a)], [xhi, f(a)], {
      color: 'var(--bm-brand-a30)',
      width: 1,
      dash: '3 5',
    });

    plot1.curve(f, { from: xlo, to: xhi, color: 'var(--bm-fg-a22)', width: 1.6, opacity: 0.8 });
    plot1.curve(shifted, { from: xlo, to: xhi, color: 'var(--bm-chart-line)', width: 3 });

    // 端点 A、B 与割线（对平移后的曲线）
    const A: [number, number] = [a, shifted(a)];
    const B: [number, number] = [b, shifted(b)];
    plot1.segment(A, B, { color: 'var(--bm-chart-outline)', width: 1.8, dash: '7 5' });
    plot1.dot(A[0], A[1], { r: 4, fill: 'var(--bm-chart-dot)' });
    plot1.dot(B[0], B[1], { r: 4, fill: 'var(--bm-chart-dot)' });
    plot1.text(A[0] - 0.08, A[1] + 0.22, 'a', { anchor: 'end', size: 12 });
    plot1.text(B[0] + 0.08, B[1] + 0.22, 'b', { anchor: 'start', size: 12 });

    // 中值点处的切线：水平 → 平行于割线
    const xiY = shifted(xi);
    drawLine(plot1, xi, xiY, slope, xlo, xhi, ylo, yhi, {
      color: 'var(--bm-chart-fill)',
      width: 2.4,
    });
    plot1.dot(xi, xiY, { r: 5, fill: 'var(--bm-chart-fill)' });
    plot1.text(xi + 0.06, xiY + 0.25, 'ξ', { anchor: 'start', size: 12, color: 'var(--bm-fg-strong)' });

    readK?.set(k.toFixed(3));
    readXi?.set(xi.toFixed(4));
    readSlope?.set(slope.toFixed(4));
  };

  // ── 第二节：交互 ─────────────────────────────────────────
  let plot2: Plot | null = null;
  const state = { a: 0.3, b: 2, cauchy: false };
  let sliderA: ReturnType<typeof slider> | null = null;
  let sliderB: ReturnType<typeof slider> | null = null;
  let readXi2: ReturnType<typeof readout> | null = null;
  let readK2: ReturnType<typeof readout> | null = null;
  let readS2: ReturnType<typeof readout> | null = null;
  const drawSecond = (): void => {
    if (!plot2) return;
    const { a, b, cauchy } = state;
    const xlo = cauchy ? 0 : -0.25;
    const xhi = cauchy ? 7.2 : 2.85;
    const ylo = -2.6;
    const yhi = 12.4;

    plot2.clear();
    plot2.setDomain([xlo, xhi], [ylo, yhi]);
    plot2.axes({ xLabel: cauchy ? 'u = g(x)' : 'x', yLabel: 'y' });

    if (!cauchy) {
      const k = secantSlope(a, b);
      const xi = lagrangeXi(a, b);
      plot2.curve(f, { from: xlo, to: xhi, color: 'var(--bm-chart-line)', width: 2.8 });
      plot2.segment([a, f(a)], [b, f(b)], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '7 5',
      });
      drawLine(plot2, xi, f(xi), df(xi), xlo, xhi, ylo, yhi, {
        color: 'var(--bm-chart-fill)',
        width: 2.2,
      });
      plot2.dot(a, f(a), { r: 4, fill: 'var(--bm-chart-dot)' });
      plot2.dot(b, f(b), { r: 4, fill: 'var(--bm-chart-dot)' });
      plot2.dot(xi, f(xi), { r: 5, fill: 'var(--bm-chart-fill)' });
      plot2.text(xi + 0.06, f(xi) - 0.5, 'ξ', { anchor: 'start', size: 12 });
      readXi2?.set(xi.toFixed(4));
      readK2?.set(k.toFixed(4));
      readS2?.set(df(xi).toFixed(4));
    } else {
      const xi = cauchyXi(a, b);
      const ua = g(a);
      const ub = g(b);
      const chord = (f(b) - f(a)) / (ub - ua);
      const tangent = df(xi) / (2 * xi);
      // 参数曲线 (g(t), f(t))，t ∈ [a,b] 那段加粗
      plot2.curve(
        Array.from({ length: 121 }, (_, i) => {
          const t = (i / 120) * 2.6;
          return [g(t), f(t)] as const;
        }),
        { color: 'var(--bm-chart-line)', width: 2.6 },
      );
      plot2.segment([ua, f(a)], [ub, f(b)], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '7 5',
      });
      drawLine(plot2, g(xi), f(xi), tangent, xlo, xhi, ylo, yhi, {
        color: 'var(--bm-chart-fill)',
        width: 2.2,
      });
      plot2.dot(ua, f(a), { r: 4, fill: 'var(--bm-chart-dot)' });
      plot2.dot(ub, f(b), { r: 4, fill: 'var(--bm-chart-dot)' });
      plot2.dot(g(xi), f(xi), { r: 5, fill: 'var(--bm-chart-fill)' });
      plot2.segment([g(xi), f(xi)], [g(xi), 0], {
        color: 'var(--bm-chart-divider)',
        width: 1,
        dash: '3 4',
      });
      plot2.text(g(xi) + 0.12, f(xi) + 0.5, 'ξ', { anchor: 'start', size: 12 });
      readXi2?.set(xi.toFixed(4));
      readK2?.set(chord.toFixed(4));
      readS2?.set(tangent.toFixed(4));
    }
  };

  return lesson(
    {
      title: '把割线减掉',
      intro: '在 $[a,b]$ 上连续、在 $(a,b)$ 内可导：中间一定有切线平行于割线。',
      seconds: [2.6, 4.2, 4.0],
      captions: [
        '曲线上取两点，割线的斜率是平均变化率。',
        '减去割线后两端同高 —— 罗尔定理：中间必有一处切线水平。',
        '回到原图，那条水平切线就是与割线平行的切线。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot1 = new Plot(host, { width: 720, height: 470, xDomain: [-0.25, 2.3], yDomain: [-2.6, 3.6] });
        drawFirst(0);
      },
      mountPanel(host) {
        card(host, {
          title: '拉格朗日中值定理',
          body: '把曲线减去割线，罗尔定理就给出水平切线。',
          formula: "f'(\\xi)=\\frac{f(b)-f(a)}{b-a}",
        });
        readK = readout(host, { label: '割线斜率 k' });
        readXi = readout(host, { label: '中值点 ξ' });
        readSlope = readout(host, { label: '平移后曲线的切线斜率' });
        hint(host, '$f(x)=x^3-3x+1$ 在 $[0,2]$ 上，$k=1$，$\\xi=\\sqrt{4/3}$。');
      },
      update(t) {
        drawFirst(t);
      },
    },
    {
      title: '自己选区间',
      intro: '拖动 $a$、$b$：中值点会跟着跑，但切线始终与割线平行。',
      captions: ['拖 $a$、$b$；切到柯西模式，横轴换成 $x^2$，结论不变。'],
      columns: 1,
      mountFigure(host) {
        plot2 = new Plot(host, { width: 720, height: 480, xDomain: [-0.25, 2.85], yDomain: [-2.6, 12.4] });
        drawSecond();
      },
      mountPanel(host) {
        sliderA = slider(host, {
          label: 'a（左端点）',
          min: 0,
          max: 1,
          step: 0.01,
          value: state.a,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.a = Math.min(value, state.b - 0.2);
            sliderA?.set(state.a);
            drawSecond();
          },
        });
        sliderB = slider(host, {
          label: 'b（右端点）',
          min: 1.4,
          max: 2.6,
          step: 0.01,
          value: state.b,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.b = Math.max(value, state.a + 0.2);
            sliderB?.set(state.b);
            drawSecond();
          },
        });
        toggle(host, {
          label: '改用柯西中值定理',
          onChange(value) {
            state.cauchy = value;
            drawSecond();
          },
        });
        readXi2 = readout(host, { label: '中值点 ξ' });
        readK2 = readout(host, { label: '割线斜率' });
        readS2 = readout(host, { label: "切线斜率 f'(ξ)" });
        hint(host, '柯西模式画的是 $(g(x),f(x))$，$g(x)=x^2$；斜率之比仍相等。');
        drawSecond();
      },
      update() {
        // 无时间轴：滑杆与开关自己驱动重绘
      },
    },
  );
}
