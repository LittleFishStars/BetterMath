/**
 * 斯蒂尔切斯积分
 *
 * 一句话：把「长度 dx」换成「g 的增量 dg」，积分就跟着 g 的分布走。
 *
 * 第一节三幕（f 恒为 x²，只换秤 g）：
 *   ① g 是阶梯：只有跳跃处有重量，∫f dg = Σ f(tₖ)Δgₖ = 0.29；
 *   ② g = x² 光滑：退化成 ∫f·g′dx = 0.5；
 *   ③ g 是 Cantor 函数：重量全堆在零长度的集合上，∫x²dC = 3/8。
 * 第二节拖分点数，看中点 R-S 和收敛到 0.5。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  CANTOR_VALUE,
  JUMPS,
  LENGTH_VALUE,
  SMOOTH_VALUE,
  STEP_VALUE,
  cantorG,
  f,
  rsSum,
  smoothG,
  stepG,
} from './math';

const TIMER = timing([3.4, 4.4, 4.4]);
const ENDS = TIMER.ends;

const STEP_POINTS: Array<readonly [number, number]> = (() => {
  const pts: Array<readonly [number, number]> = [[0, 0]];
  for (const jump of JUMPS) {
    pts.push([jump.at, stepG(jump.at - 1e-9)]);
    pts.push([jump.at, stepG(jump.at)]);
  }
  pts.push([1, 1]);
  return pts;
})();

export function createViz() {
  let plot: Plot | null = null;
  let valueRead: ReturnType<typeof readout> | null = null;
  let refRead: ReturnType<typeof readout> | null = null;

  const drawStep = (): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'g' });
    p.curve(STEP_POINTS, { color: 'var(--bm-chart-line)', width: 2.6 });
    for (const jump of JUMPS) {
      p.rect(jump.at - jump.size / 2, 0, jump.size, f(jump.at), {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.5,
        rx: 2,
      });
      p.text(jump.at, f(jump.at) + 0.06, `Δg=${jump.size}`, { size: 11, color: 'var(--bm-fg-muted)' });
    }
    p.textAt(8, 18, '柱宽 = Δg，柱高 = f(tₖ)', { size: 12, color: 'var(--bm-fg-muted)' });
    valueRead?.set(STEP_VALUE.toFixed(3));
    refRead?.set(LENGTH_VALUE.toFixed(3));
  };

  const drawSmooth = (n: number): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'g' });
    p.curve(smoothG, { from: 0, to: 1, color: 'var(--bm-chart-line)', width: 2.6 });
    for (let i = 0; i < n; i += 1) {
      const a = i / n;
      const b = (i + 1) / n;
      const dg = smoothG(b) - smoothG(a);
      p.rect(a, 0, dg, f((a + b) / 2), {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.4,
        rx: 1,
      });
    }
    p.textAt(8, 18, 'Δg ≈ g′(x)·Δx，柱宽随 g 变', { size: 12, color: 'var(--bm-fg-muted)' });
    valueRead?.set(rsSum(smoothG, n).toFixed(3));
    refRead?.set(SMOOTH_VALUE.toFixed(3));
  };

  const drawCantor = (): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'C' });
    const pts = Array.from({ length: 401 }, (_, i) => {
      const x = i / 400;
      return [x, cantorG(x)] as const;
    });
    p.curve(pts, { color: 'var(--bm-chart-line)', width: 2.6 });
    // 平台都是重量：把 Cantor 集所在的位置标出来
    p.textAt(8, 18, '重量堆在零长度的 Cantor 集上', { size: 12, color: 'var(--bm-fg-muted)' });
    valueRead?.set(CANTOR_VALUE.toFixed(3));
    refRead?.set(LENGTH_VALUE.toFixed(3));
  };

  const draw = (t: number): void => {
    const { index, local } = phaseOf(t, ENDS);
    if (index === 0) {
      drawStep();
      return;
    }
    if (index === 1) {
      const n = Math.round(4 + 60 * smoothstep(0, 0.9, local));
      drawSmooth(n);
      return;
    }
    drawCantor();
  };

  // ── 第二节：拖分点数 ─────────────────────────────────────
  let finePlot: Plot | null = null;
  let fineRead: ReturnType<typeof readout> | null = null;
  let fineGap: ReturnType<typeof readout> | null = null;

  const drawFine = (n: number): void => {
    const p = finePlot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'g' });
    p.curve(smoothG, { from: 0, to: 1, color: 'var(--bm-chart-line)', width: 2.4 });
    for (let i = 0; i < n; i += 1) {
      const a = i / n;
      const b = (i + 1) / n;
      const dg = smoothG(b) - smoothG(a);
      p.rect(a, 0, dg, f((a + b) / 2), {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.38,
        rx: 1,
      });
    }
    const s = rsSum(smoothG, n);
    fineRead?.set(s.toFixed(4));
    fineGap?.set(Math.abs(s - SMOOTH_VALUE).toFixed(4));
  };

  return lesson(
    {
      title: '换一把秤',
      intro: '普通的积分按长度加权。斯蒂尔切斯积分把长度换成 g 的增量。',
      seconds: [3.4, 4.4, 4.4],
      captions: [
        '阶梯 $g$：只有跳跃处有重量，$\\int f\\,dg=\\sum f(t_k)\\Delta g_k=0.29$。',
        '$g=x^2$ 光滑：$dg\\approx g\'dx$，退化成 $\\int_0^1 2x^3dx=0.5$。',
        '$g$ 是 Cantor 函数：重量全在零长度集合上，$\\int x^2dC=\\frac{3}{8}$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 660,
          height: 430,
          xDomain: [0, 1],
          yDomain: [0, 1.15],
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '斯蒂尔切斯积分',
          body: '$g$ 单调右连续时，$dg$ 就是一个测度。',
          formula: '\\int_a^b f\\,dg=\\lim\\sum_i f(\\xi_i)\\,[g(x_i)-g(x_{i-1})]',
        });
        valueRead = readout(host, { label: '∫ f dg' });
        refRead = readout(host, { label: '对照 ∫ f dx', hint: '按长度加权得 1/3' });
        hint(host, '三种 $g$ 的总增量都是 1，积分却各不相同。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '分点越密越接近',
      captions: ['中点 R-S 和随分点加密收敛到 $\\int_0^1 2x^3dx=0.5$。'],
      columns: 1,
      mountFigure(host) {
        finePlot = new Plot(host, {
          width: 660,
          height: 430,
          xDomain: [0, 1],
          yDomain: [0, 1.15],
        });
        drawFine(4);
      },
      mountPanel(host) {
        fineRead = readout(host, { label: 'R-S 和' });
        fineGap = readout(host, { label: '与极限之差' });
        slider(host, {
          label: '分点数 n',
          min: 2,
          max: 64,
          step: 1,
          value: 4,
          onInput: drawFine,
        });
        hint(host, '把 $g$ 换成阶梯，柱宽会集中成几根 —— 那几根就是全部重量。');
        drawFine(4);
      },
    },
  );
}
