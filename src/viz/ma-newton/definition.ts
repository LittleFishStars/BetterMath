/**
 * 方程近似解与牛顿法
 *
 * 一句话：在图上点一个初值，切线一次接一次把近似值送到根。
 *
 * f(x)=x²−2，求 √2。牛顿迭代 x_{n+1} = x_n − f(x_n)/f'(x_n)。
 * 交互：点击曲线附近设定初值 x₀；拖「步数」滑杆看前 k 步切线路径；
 * 读数显示当前近似值与相对误差——二次收敛，误差每步近乎平方级缩小。
 */
import { clamp } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { ROOT, f, newtonPath, relError, tangentAt } from './math';

const X_MIN = -0.4;
const X_MAX = 3.0;
const Y_MIN = -3.2;
const Y_MAX = 8.0;
const MAX_STEPS = 8;

export function createViz() {
  let plot: Plot | null = null;
  let x0 = 2.0;
  let steps = 3;
  let autoTimer: number | null = null;

  let approxRead: ReturnType<typeof readout> | null = null;
  let errRead: ReturnType<typeof readout> | null = null;
  let stepSlider: ReturnType<typeof slider> | null = null;
  let autoToggle: ReturnType<typeof toggle> | null = null;

  const path = (): number[] => newtonPath(x0, steps);

  const draw = (): void => {
    if (!plot) return;
    const pts = path();

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // f(x) = x² − 2
    plot.curve(f, { from: X_MIN, to: X_MAX, color: 'var(--bm-chart-line)', width: 2.8 });

    // 根 √2（正根）
    plot.dot(ROOT, 0, { r: 6, fill: 'var(--bm-chart-dot)', label: '√2', labelAt: 'top' });

    // 迭代路径：每个 x_k 在曲线上的点 + 切线
    for (let k = 0; k < pts.length; k += 1) {
      const xk = pts[k];
      const yk = f(xk);
      const isLast = k === pts.length - 1;

      if (k < pts.length - 1) {
        const tan = tangentAt(xk);
        const xNext = pts[k + 1];
        plot.curve(tan, { from: Math.min(xk, xNext), to: Math.max(xk, xNext), color: 'var(--bm-accent)', width: 1.8, opacity: 0.85 });
      }

      // 曲线上的点（用 k 的深浅区分先后）
      plot.dot(xk, yk, { r: isLast ? 6 : 4, fill: isLast ? 'var(--bm-chart-dot)' : 'var(--bm-accent)', opacity: isLast ? 1 : 0.55 });
      // 落到 x 轴上的近似值
      if (k > 0) {
        plot.dot(xk, 0, { r: 3.5, fill: 'var(--bm-chart-outline)', opacity: 0.8 });
      }
    }

    // 垂直虚线连接当前近似值与曲线
    const xk = pts[pts.length - 1];
    plot.segment([xk, 0], [xk, f(xk)], { color: 'var(--bm-accent)', width: 1.2, dash: '3 3', opacity: 0.5 });

    // 读数
    const xNow = pts[pts.length - 1];
    approxRead?.set(xNow.toFixed(8));
    errRead?.set(relError(xNow).toExponential(2));
  };

  const setX0 = (v: number): void => {
    x0 = clamp(v, 0.4, 2.8); // 下限 0.4：下一步 x₁≈2.7，仍在绘图域内
    draw();
  };

  const startAuto = (): void => {
    if (autoTimer !== null) return;
    steps = 0;
    stepSlider?.set(0);
    draw();
    autoTimer = window.setInterval(() => {
      if (steps >= MAX_STEPS) {
        stopAuto();
        return;
      }
      steps += 1;
      stepSlider?.set(steps);
      draw();
    }, 700);
  };

  const stopAuto = (): void => {
    if (autoTimer !== null) {
      window.clearInterval(autoTimer);
      autoTimer = null;
    }
    autoToggle?.set(false);
  };

  return lesson({
    title: '切线一步步走到根',
    intro: '方程 x²=2 的根是 √2 ≈ 1.41421356。牛顿法用切线逼近它。',
    captions: ['点击曲线附近设定初值，再拖「步数」或用「自动演示」看切线迭代。'],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [X_MIN, X_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });

      // 点击设定初值：把鼠标的屏幕 x 坐标反解成世界坐标
      const p = plot;
      const svg = p.svg;
      svg.style.cursor = 'crosshair';
      svg.addEventListener('pointerdown', (e) => {
        const rect = svg.getBoundingClientRect();
        // 用 viewBox 坐标换算
        const vb = svg.viewBox.baseVal;
        const px = ((e.clientX - rect.left) / rect.width) * vb.width;
        const plotLeft = p.sx(X_MIN);
        const plotRight = p.sx(X_MAX);
        if (rect.width <= 0 || px < plotLeft || px > plotRight) return;
        const xWorld = X_MIN + (px - plotLeft) / (plotRight - plotLeft || 1) * (X_MAX - X_MIN);
        setX0(xWorld);
      });

      draw();
    },
    mountPanel(host) {
      card(host, {
        title: '牛顿迭代',
        body: '每一步：过当前点作切线，取它与 x 轴的交点作下一次近似。',
        formula: 'x_{n+1}=x_n-\\frac{f(x_n)}{f\'(x_n)}',
      });

      approxRead = readout(host, { label: '当前近似 xₙ', value: '—' });
      errRead = readout(host, { label: '相对误差', value: '—' });

      stepSlider = slider(host, {
        label: '迭代步数', min: 0, max: MAX_STEPS, step: 1, value: steps,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          steps = Math.round(v);
          stopAuto();
          draw();
        },
      });

      autoToggle = toggle(host, {
        label: '自动演示',
        value: false,
        onChange: (on) => {
          if (on) startAuto();
          else stopAuto();
        },
      });

      hint(host, '从 $x_0=2$：$2\\to1.5\\to1.4167\\to1.4142$，误差每步近乎平方级缩小（二次收敛）。');
    },
    update() {
      draw();
    },
  });
}
