/**
 * Newton-Cotes 求积：梯形与抛物线
 *
 * 一句话：算不出原函数时，用一串小图形顶替曲线 —— 梯形用弦、抛物线用弧。
 *
 * 一节 4 幕：
 *   0 笨办法 —— 只用一个梯形，T₁=1.359，误差 20.9%
 *   1 改进   —— 段数加密到 n=4，T₄=1.7272，暖色缝按 1/n² 缩
 *   2 关键构造 —— 每两段换一条抛物线，S₂=1.71886，误差 5.8e-4
 *   3 结论   —— 滑杆挑 n，看误差随 h² / h⁴ 往下走
 *
 * 用户可拖动：右栏滑杆 n，图形、读数、图上的数值一起跟着变（8.3）。
 */
import { fmt, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot, type Point } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  A,
  B,
  chordValue,
  integrand,
  parabolaAt,
  simpson,
  simpsonError,
  trapError,
  trapezoid,
} from './math';

const SECONDS = [2.6, 4.0, 3.8, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 用户从滑杆选定的段数，第 3 幕用它（8.3：图形与滑杆同源） */
let userN = 4;

/** 当前幕用到的段数与类型：第 0 幕 1 段，第 1 幕 1→4，第 2 幕 2→4，第 3 幕滑杆值 */
function piecesAt(t: number): { index: number; local: number; n: number; parabolic: boolean } {
  const { index, local } = phaseOf(t, ENDS);
  if (index === 0) return { index, local, n: 1, parabolic: false };
  if (index === 1) return { index, local, n: Math.max(1, Math.round(1 + local * 3)), parabolic: false };
  if (index === 2) return { index, local, n: 2 + Math.round(local * 2), parabolic: true };
  return { index, local, n: userN, parabolic: true };
}

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let readN: ReturnType<typeof readout> | null = null;
  let readVal: ReturnType<typeof readout> | null = null;
  let readErr: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    lastT = t;
    const p = plot;
    if (!p) return;
    const { n, parabolic } = piecesAt(t);

    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    const dx = (B - A) / n;
    const span = parabolic ? 2 : 1;
    const segments = parabolic ? n / 2 : n;

    for (let i = 0; i < segments; i += 1) {
      const x0 = A + i * dx * span;
      const x1 = x0 + dx * span;
      const steps = parabolic ? 16 : 1;
      const arc: Point[] = [];
      for (let k = 0; k <= steps; k += 1) {
        const ratio = k / steps;
        const x = x0 + (x1 - x0) * ratio;
        const y = parabolic
          ? parabolaAt(x0, x1, -1 + 2 * ratio)
          : chordValue(x0, x1, x);
        arc.push([x, y] as const);
      }
      // 顶替图形的填充
      const base: Point[] = [[x0, 0] as Point, ...arc, [x1, 0] as Point];
      p.area(base, { baseline: 0, fill: 'var(--bm-chart-fill)', opacity: 0.24 });

      // 暖色：图形与曲线之间的那道缝（误差本身）
      const gap: Point[] = [...arc];
      for (let k = steps; k >= 0; k -= 1) {
        const ratio = k / steps;
        const x = x0 + (x1 - x0) * ratio;
        gap.push([x, integrand(x)] as const);
      }
      p.area(gap, { baseline: gap[0][1], fill: 'var(--bm-chart-gap)', opacity: 0.6 });
    }

    p.curve(integrand, { from: A, to: B, color: 'var(--bm-chart-line)', width: 3 });

    // 节点
    for (let i = 0; i <= n; i += 1) {
      const x = A + i * dx;
      p.dot(x, integrand(x), { r: 3.4, fill: 'var(--bm-chart-dot)', opacity: 0.9 });
    }

    const value = parabolic ? simpson(n) : trapezoid(n);
    const error = parabolic ? simpsonError(n) : trapError(n);

    p.textAt(p.width - 34, 30, `${parabolic ? 'S' : 'T'}_${n} = ${fmt(value, 6)}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-accent)',
    });
    p.textAt(p.width - 34, 52, `误差 ${error.toExponential(1)}`, {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-status-warning)',
    });

    readN?.set(String(n));
    readVal?.set(fmt(value, 6));
    readErr?.set(error.toExponential(1));
  };

  return lesson({
    title: '梯形与抛物线',
    intro: '算不出原函数时，就用一串小图形把面积盖住 —— 先看它有多不准。',
    seconds: SECONDS,
    captions: [
      '整段只放一个梯形：$T_1=1.359$，比真值少了 $21\\%$。',
      '段数加密到 $n=4$，$T_4=1.7272$，缝按 $1/n^2$ 缩下去。',
      '每两段换一条抛物线：$S_2=1.71886$，误差只剩 $5.8\\times10^{-4}$。',
      '拖动段数 $n$：梯形误差是 $O(h^2)$，抛物线是 $O(h^4)$。',
    ],
    pauseAtSegments: [0],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 720,
        height: 430,
        xDomain: [0, 1.06],
        yDomain: [0, 3.05],
        padding: [26, 30, 52, 54],
        tickCount: 5,
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '复合求积公式',
        body: '梯形用弦顶曲线，抛物线每两段用一条弧；精确值 $\\int_0^1 e^x\\,\\mathrm{d}x=e-1=1.71828$。',
        formula: 'T_n=\\frac{h}{2}\\left[f_0+2\\sum_{i=1}^{n-1}f_i+f_n\\right],\\quad S_n=\\frac{h}{3}\\left[f_0+4\\sum f_{奇}+2\\sum f_{偶}+f_n\\right]',
      });
      slider(host, {
        label: '段数 n',
        min: 1,
        max: 16,
        step: 1,
        value: userN,
        format: (v) => String(v),
        onInput(value) {
          userN = value;
          // 推到能让新 n 生效的第 3 幕，否则原地重绘（8.2）
          ctx.setProgress(ctx.progress < ENDS[2] ? ENDS[2] : ctx.progress);
          draw(lastT);
        },
      });
      readN = readout(host, { label: '段数 n', value: '1' });
      readVal = readout(host, { label: '近似值', value: '—' });
      readErr = readout(host, { label: '与精确值相差', value: '—' });
      hint(host, '暖色那道缝就是误差本身 —— 它随段数加密越缩越窄。');
      draw(0);
    },
    update(t) {
      draw(t);
    },
  });
}
