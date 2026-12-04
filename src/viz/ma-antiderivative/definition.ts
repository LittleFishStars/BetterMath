/**
 * 原函数与基本积分表
 *
 * 一句话：面积函数 A(b) = ∫₀^b f 的导数就是 f 本身 ——
 * 求导与积分是一对互逆操作。
 *
 * 第一节：上限 b 从 0 走到 2，蓝色面积跟着长；把这串面积当函数画出来，
 * 它比 f 更平缓；到 b = 2 处画切线，斜率 4 正好是 f(2)。
 * 第二节：指数 n 交给读者，n = −1 那行特例也一并看见。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  antiderivative,
  antiderivativeLabel,
  areaTo,
  derivative,
  power,
  square,
} from './math';

const SECONDS = [3.2, 3.8, 3.8] as const;
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 第一节的终点上限 */
const B_END = 2;

export function createViz() {
  let plot: Plot | null = null;

  let reads: {
    b: ReturnType<typeof readout>;
    area: ReturnType<typeof readout>;
    slope: ReturnType<typeof readout>;
    f: ReturnType<typeof readout>;
  } | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS);

    // 上限 b：第一幕从 0 长到 2，之后保持
    const b = index === 0 ? 0.04 + (B_END - 0.04) * smoothstep(0.06, 0.94, local) : B_END;
    const a = areaTo(b);
    const slope = derivative(areaTo, b);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', xTicks: 5, yTicks: 4 });

    // 曲线下的面积：跟着上限一起长
    plot.area(square, { from: 0, to: b, fill: 'var(--bm-chart-area)', baseline: 0 });

    // 被积函数
    plot.curve(square, {
      from: 0,
      to: 2.22,
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });

    // 面积函数的曲线：第二幕淡入
    const fAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.06, 0.62, local) : 1;
    if (fAlpha > 0.01) {
      plot.curve(areaTo, {
        from: 0,
        to: 2.22,
        color: 'var(--bm-chart-dot)',
        width: 2.6,
        opacity: fAlpha,
      });
      plot.dot(b, a, { r: 5, fill: 'var(--bm-chart-dot)', opacity: fAlpha });
    }

    // 生长点：面积每长一点，速率就是这里的 f(b)
    plot.dot(b, square(b), { r: 5.5, fill: 'var(--bm-chart-line)' });
    plot.segment([b, 0], [b, square(b)], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });

    // 第三幕：切线 + 斜率三角形
    const tanA = index >= 2 ? smoothstep(0.05, 0.5, local) : 0;
    if (tanA > 0.01) {
      const k = square(B_END); // 4
      // 切线：过 (2, 8/3)，斜率 4
      plot.segment([1.66, areaTo(B_END) - k * 0.34], [2.12, areaTo(B_END) + k * 0.12], {
        color: 'var(--bm-chart-dot)',
        width: 2,
        dash: '7 4',
        opacity: tanA,
      });
      // 斜率三角形：横向 0.25，纵向 1
      plot.segment([1.75, areaTo(B_END)], [2, areaTo(B_END)], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        opacity: tanA,
      });
      plot.segment([1.75, areaTo(B_END) - 1], [1.75, areaTo(B_END)], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        opacity: tanA,
      });
      plot.text(1.875, areaTo(B_END) + 0.14, 'Δx = 0.25', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      plot.text(1.71, areaTo(B_END) - 0.52, 'Δy = 1', {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      plot.text(2.2, areaTo(B_END) + 0.62, '斜率 4', {
        anchor: 'end',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
    }

    reads?.b.set(b.toFixed(2));
    reads?.area.set(a.toFixed(3));
    reads?.slope.set(slope.toFixed(3));
    reads?.f.set(square(b).toFixed(3));
  };

  // ── 第二节：换指数 ──────────────────────────────────────
  let live: Plot | null = null;
  const params = { n: 1, x0: 1.2 };
  let liveReads: {
    form: ReturnType<typeof readout>;
    f: ReturnType<typeof readout>;
    df: ReturnType<typeof readout>;
    slope: ReturnType<typeof readout>;
  } | null = null;

  const drawLive = (): void => {
    const p = live;
    if (!p) return;
    const { n, x0 } = params;

    const f = (x: number): number => power(x, n);
    const F = (x: number): number => antiderivative(x, n);
    const slope = derivative(F, x0);

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: 5, yTicks: 6 });

    p.curve(f, { from: 0.35, to: 2.05, color: 'var(--bm-chart-line)', width: 2.6 });
    p.curve(F, { from: 0.35, to: 2.05, color: 'var(--bm-chart-dot)', width: 2.6 });

    // 同一个横坐标上，两条曲线各有一个点
    p.dot(x0, f(x0), { r: 4.5, fill: 'var(--bm-chart-line)' });
    p.dot(x0, F(x0), { r: 4.5, fill: 'var(--bm-chart-dot)' });

    // 原函数在这点的切线：斜率就是被积函数的值
    const half = 0.24;
    p.segment([x0 - half, F(x0) - slope * half], [x0 + half, F(x0) + slope * half], {
      color: 'var(--bm-chart-dot)',
      width: 1.8,
      dash: '6 4',
    });

    p.text(0.42, F(x0) + 0.5, '原函数', {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-chart-dot)',
    });
    p.text(0.42, f(x0) + 0.5, '被积函数', {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-chart-line)',
    });

    liveReads?.form.set(antiderivativeLabel(n));
    liveReads?.f.set(F(x0).toFixed(3));
    liveReads?.df.set(slope.toFixed(3));
    liveReads?.slope.set(f(x0).toFixed(3));
  };

  return lesson(
    {
      title: '面积函数',
      intro:
        '曲线下的面积随上限一起长 —— 把这串面积当成上限的函数，就得到一条新曲线。',
      seconds: SECONDS,
      captions: [
        '上限 b 从 0 走到 2，蓝色面积跟着长，长多快由 $f(b)$ 决定。',
        '把「累积面积」画成一条曲线 $A(b)=\\int_0^b f$，它比 $f$ 平缓得多。',
        '在 $b=2$ 处画切线：斜率 4 正好是 $f(2)$ —— 求导退回了被积函数。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 430,
          xDomain: [0, 2.25],
          yDomain: [0, 5.2],
        });
        draw(0);
      },
      mountPanel(host) {
        reads = {
          b: readout(host, { label: '上限 b' }),
          area: readout(host, { label: '面积 A(b)' }),
          slope: readout(host, { label: 'A′(b)（数值差商）' }),
          f: readout(host, { label: 'f(b) = b²' }),
        };
        card(host, {
          title: '被积函数与面积函数',
          body: '蓝色是 $f(x)=x^2$，深色是它的面积函数 $A(b)=\\frac{b^3}{3}$。',
          formula: 'A(b)=\\int_0^b f(x)\\,dx',
        });
        hint(host, 'A 的切线斜率处处等于 f 在该点的值：$A\'(b)=f(b)$。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '基本积分表',
      captions: ['换 n、换切点：原函数的切线斜率始终等于被积函数的值。'],
      columns: 1,
      mountFigure(host) {
        live = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [0.35, 2.05],
          yDomain: [-2.4, 8.8],
        });
        drawLive();
      },
      mountPanel(host) {
        liveReads = {
          form: readout(host, { label: '原函数' }),
          f: readout(host, { label: 'F(x₀)' }),
          df: readout(host, { label: 'F′(x₀)（数值差商）' }),
          slope: readout(host, { label: 'f(x₀) = x₀ⁿ' }),
        };

        slider(host, {
          label: '指数 n',
          min: -1,
          max: 3,
          step: 0.25,
          value: params.n,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            params.n = value;
            drawLive();
          },
        });
        slider(host, {
          label: '切点 x₀',
          min: 0.5,
          max: 1.8,
          step: 0.01,
          value: params.x0,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            params.x0 = value;
            drawLive();
          },
        });

        card(host, {
          title: '一行基本积分表',
          body: '$n=-1$ 时幂函数公式失效，这一行要单独记。',
          formula: '\\int x^n\\,dx=\\frac{x^{n+1}}{n+1}+C',
        });
        hint(host, '两个读数总是一样：求导之后回到了被积函数。');
        drawLive();
      },
    },
  );
}