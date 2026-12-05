/**
 * 常系数线性方程（特征根法）
 *
 * 一句话：把 y=e^{rx} 代进去得到特征方程，根的三种情形决定三种解。
 *
 * 第一节 · 特征方程：e^{rx} 代入、约掉，只剩 r²+pr+q=0。
 * 第二节 · 相异实根：y''−y=0 → r=±1 → C₁e^{x}+C₂e^{−x}。
 * 第三节 · 重根：y''−2y'+y=0 → r=1（二重）→ (C₁+C₂x)e^{x}。
 * 第四节 · 复根：y''+y=0 → r=±i → C₁cos x+C₂sin x。
 * 全程一个滑杆调 C₂，看第二组基解参与后曲线的变化。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { complexSolution, realSolution, repeatedSolution } from './math';

const TIMER = timing([2.8, 4.2, 4.2, 5.0]);
const T_ENDS = TIMER.ends;

/** 每一幕的坐标窗 */
const DOMAINS: ReadonlyArray<{ x: [number, number]; y: [number, number] }> = [
  { x: [-1.3, 1.2], y: [-0.3, 4.0] },
  { x: [-1.3, 1.2], y: [-0.5, 4.2] },
  { x: [-1.3, 1.2], y: [-0.5, 7.6] },
  { x: [-Math.PI * 2, Math.PI * 2], y: [-2.2, 2.2] },
];

const CASE_INFO = [
  '',
  "y''-y=0",
  "y''-2y'+y=0",
  "y''+y=0",
];
const ROOT_INFO = ['', 'r = ±1', 'r = 1（二重）', 'r = ±i'];

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let c2 = 1;
  const c1 = 1;
  let eqRead: ReturnType<typeof readout> | null = null;
  let rootRead: ReturnType<typeof readout> | null = null;
  let c2Read: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);
    const d = DOMAINS[Math.min(index, DOMAINS.length - 1)];
    plot.setDomain(d.x, d.y);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    const grow = smoothstep(0.04, 0.92, local);
    const [x0, x1] = d.x;
    const span = x0 + (x1 - x0) * grow;

    // 画面按幕切换，任何 index 都有确定内容
    if (index === 0) {
      // 特征根怎么决定 e^{rx} 的形态
      const exps: Array<[number, number]> = [
        [1, 0.9],
        [0.5, 0.7],
        [-0.6, 0.7],
      ];
      for (const [r, op] of exps) {
        plot.curve((x) => Math.exp(r * x), {
          from: x0,
          to: span,
          color: 'var(--bm-chart-line)',
          width: 2.2,
          opacity: op,
        });
      }
      plot.textAt(plot.sx(x1) - 6, plot.sy(Math.exp(x1)) - 10, 'y = e^rx', {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    } else if (index === 1) {
      // 相异实根
      plot.curve((x) => Math.exp(x), {
        from: x0,
        to: span,
        color: 'var(--bm-chart-line)',
        width: 1.6,
        dash: '6 4',
        opacity: 0.6,
      });
      plot.curve((x) => Math.exp(-x), {
        from: x0,
        to: span,
        color: 'var(--bm-chart-line)',
        width: 1.6,
        dash: '2 4',
        opacity: 0.6,
      });
      plot.curve((x) => realSolution(c1, c2, 1, -1, x), {
        from: x0,
        to: span,
        color: 'var(--bm-accent)',
        width: 2.8,
      });
    } else if (index === 2) {
      // 重根
      plot.curve((x) => Math.exp(x), {
        from: x0,
        to: span,
        color: 'var(--bm-chart-line)',
        width: 1.6,
        dash: '6 4',
        opacity: 0.6,
      });
      plot.curve((x) => x * Math.exp(x), {
        from: x0,
        to: span,
        color: 'var(--bm-chart-line)',
        width: 1.6,
        dash: '2 4',
        opacity: 0.6,
      });
      plot.curve((x) => repeatedSolution(c1, c2, 1, x), {
        from: x0,
        to: span,
        color: 'var(--bm-accent)',
        width: 2.8,
      });
    } else {
      // 复根
      plot.curve(Math.cos, {
        from: x0,
        to: span,
        color: 'var(--bm-chart-line)',
        width: 1.6,
        dash: '6 4',
        opacity: 0.6,
      });
      plot.curve(Math.sin, {
        from: x0,
        to: span,
        color: 'var(--bm-chart-line)',
        width: 1.6,
        dash: '2 4',
        opacity: 0.6,
      });
      plot.curve((x) => complexSolution(c1, c2, 0, 1, x), {
        from: x0,
        to: span,
        color: 'var(--bm-accent)',
        width: 2.8,
      });
    }

    // 读数
    eqRead?.set(CASE_INFO[Math.min(index, 3)] || 'e^{rx} 代入');
    rootRead?.set(ROOT_INFO[Math.min(index, 3)] || 'r 决定形态');
    c2Read?.set(c2.toFixed(2));
  };

  return lesson({
    title: '特征根决定的三种解',
    intro: '常系数方程猜解 $y=e^{rx}$，代进去就只剩 $r$ 的一元二次方程。',
    seconds: [2.8, 4.2, 4.2, 5.0],
    captions: [
      '把 $y=e^{rx}$ 代入并约掉，得到特征方程 $r^2+pr+q=0$。',
      '两根相异（$r=\\pm1$）：两个指数函数线性组合。',
      '两根重合（$r=1$）：第二个解补上 $x$，成为 $(C_1+C_2x)e^x$。',
      '复根（$r=\\pm i$）：转成 $\\cos x$、$\\sin x$；拖 $C_2$ 改振荡。',
    ],
    pauseAtSegments: [3],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: DOMAINS[0].x,
        yDomain: DOMAINS[0].y,
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '特征方程',
        body: '把 $y=e^{rx}$ 代入 $y\'\'+py\'+qy=0$，约掉 $e^{rx}$，得到 $r$ 的二次方程。',
        formula: 'r^2+pr+q=0',
      });

      eqRead = readout(host, { label: '当前方程', value: "y''-y=0" });
      rootRead = readout(host, { label: '特征根', value: 'r = ±1' });
      c2Read = readout(host, { label: '系数 $C_2$', value: '1' });

      slider(host, {
        label: 'C₂（第二组基解的系数）',
        min: -1,
        max: 1,
        step: 0.05,
        value: c2,
        format: (v) => v.toFixed(2),
        onInput: (v) => {
          c2 = v;
          // 幕0只有 e^{rx} 示意，拖 C₂ 时先推进到能看到组合曲线的一幕
          if (ctx.progress < T_ENDS[0]) ctx.setProgress(T_ENDS[0] + 1e-3);
          else draw(lastT);
        },
      });

      hint(
        host,
        '判别式 $\\Delta=p^2-4q$ 分三种：$\\Delta>0$ 两根相异，$\\Delta=0$ 重根补 $x$，$\\Delta<0$ 复根转三角。',
      );
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
