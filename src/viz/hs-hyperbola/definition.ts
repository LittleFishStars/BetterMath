/**
 * 双曲线与渐近线 · 离心率
 *
 * 一条因果链（一节三幕）：
 *   ① 双曲线有两支，关于原点对称，顶点在 (±a, 0)
 *   ② 越往远处，两支越贴向两条渐近线 y = ±(b/a)x
 *   ③ 焦点 (±c,0)、c²=a²+b²，离心率 e=c/a>1 决定开口有多开阔
 *
 * a、b 用滑杆实时可调：图形、读数与滑杆同源，改一个量三处一起变。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, type ReadoutHandle, type SliderHandle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizContext } from '../types';
import {
  asymptoteSlope,
  branchPoints,
  branchY,
  eccentricity,
  focalDistance,
  focusDistances,
} from './math';

const TIMER_SECONDS = [3.2, 4.2, 4.6] as const;
const TIMER = timing(TIMER_SECONDS);
/** 三段边界：渐近线从第 1 幕、焦点与 e 从第 2 幕起 */
const T0 = TIMER.ends[0] as number;
const T1 = TIMER.ends[1] as number;
const T2 = TIMER.ends[2] as number;
const X_MAX = 6;

export function createViz() {
  let plot: Plot | null = null;
  let a = 2.4;
  let b = 1.6;
  let lastT = 0;
  let ctxRef: VizContext | null = null;

  const readE = { node: null as ReadoutHandle | null };
  const readC = { node: null as ReadoutHandle | null };
  const readDiff = { node: null as ReadoutHandle | null };
  const sliderA = { node: null as SliderHandle | null };
  const sliderB = { node: null as SliderHandle | null };

  /** 状态同源：任何量都从 a、b 现算，不用缓存的另一份 */
  const draw = (t: number): void => {
    lastT = t;
    if (!plot) return;
    const { index } = phaseOf(t, TIMER.ends);
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: true });

    const c = focalDistance(a, b);
    const e = eccentricity(a, b);
    const k = asymptoteSlope(a, b);

    // ── 双曲线两支：第一幕渐显，之后保持 ──
    const branchIn = smoothstep(0, T0 * 0.5, t) * 0.85 + 0.15;
    const upper = branchPoints(a, b, X_MAX, 140);
    for (const pts of [upper, upper.map(([x, y]) => [x, -y] as const)]) {
      plot.curve(pts, { color: 'var(--bm-chart-line)', width: 2.8, opacity: branchIn });
      plot.curve(pts.map(([x, y]) => [-x, y] as const), {
        color: 'var(--bm-chart-line)', width: 2.8, opacity: branchIn,
      });
    }
    for (const x of [-a, a]) {
      plot.dot(x, 0, { r: 4.5, fill: 'var(--bm-chart-dot)', opacity: branchIn });
    }

    // ── 渐近线：第二幕起淡入 ──
    if (index >= 1) {
      const fade = smoothstep(T0, T0 + (T1 - T0) * 0.45, t) * 0.9 + 0.1;
      for (const sign of [1, -1]) {
        plot.segment([-X_MAX, -sign * k * X_MAX], [X_MAX, sign * k * X_MAX], {
          color: 'var(--bm-chart-outline)', width: 1.6, dash: '6 5', opacity: fade,
        });
      }
      plot.text(X_MAX - 0.4, k * (X_MAX - 0.4) + 0.4, `y≈${k.toFixed(2)}x`, {
        anchor: 'end', size: 12, color: 'var(--bm-fg-muted)',
      });
    }

    // ── 焦点 + 距离差 + 离心率：第三幕起淡入 ──
    if (index >= 2) {
      const fade = smoothstep(T1, T1 + (T2 - T1) * 0.38, t) * 0.85 + 0.15;
      plot.dot(-c, 0, { r: 5.5, fill: 'var(--bm-accent)', label: 'F₁', labelAt: 'bottom', opacity: fade });
      plot.dot(c, 0, { r: 5.5, fill: 'var(--bm-accent)', label: 'F₂', labelAt: 'bottom', opacity: fade });
      // 右支上取一点，连到两焦点，直观看到 |PF₁|−|PF₂|=2a
      const px = a + 1.7;
      const py = branchY(a, b, px);
      const d = focusDistances(a, b, px);
      plot.dot(px, py, { r: 4.5, fill: 'var(--bm-chart-dot)', opacity: fade });
      plot.segment([-c, 0], [px, py], { color: 'var(--bm-chart-fill)', width: 1.6, opacity: fade });
      plot.segment([c, 0], [px, py], { color: 'var(--bm-chart-fill)', width: 1.6, opacity: fade });
      readDiff.node?.set(d.diff.toFixed(2));
    } else {
      readDiff.node?.set('—');
    }

    readE.node?.set(e.toFixed(2));
    readC.node?.set(c.toFixed(2));
    sliderA.node?.set(a);
    sliderB.node?.set(b);
  };

  /** 面板改 a/b：把进度推到能看见焦点与渐近线的位置，再原地重绘 */
  const afterParam = (): void => {
    const visible = T1 + 0.02;
    if (ctxRef) ctxRef.setProgress(Math.max(ctxRef.progress, visible));
    draw(lastT);
  };

  return lesson({
    title: '双曲线与渐近线',
    intro: '先看两支曲线，再看它们远处贴向哪里，最后用离心率刻画开口。',
    seconds: [...TIMER_SECONDS],
    captions: [
      '双曲线有两支，顶点在 $(\\pm a,0)$，关于原点对称。',
      '越往远处，两支越贴近渐近线 $y=\\pm\\frac{b}{a}x$。',
      '焦点满足 $c^2=a^2+b^2$，离心率 $e=\\frac{c}{a}>1$。',
    ],
    pauseAtSegments: [0, 1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 680, height: 500,
        xDomain: [-6, 6], yDomain: [-5, 5],
        padding: [26, 30, 44, 52], equal: true,
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      ctxRef = ctx;
      sliderA.node = slider(host, {
        label: '实半轴 a', min: 1.2, max: 4, step: 0.1, value: a,
        format: (v) => v.toFixed(1),
        onInput(v) { a = v; afterParam(); },
      });
      sliderB.node = slider(host, {
        label: '虚半轴 b', min: 0.8, max: 5, step: 0.1, value: b,
        format: (v) => v.toFixed(1),
        onInput(v) { b = v; afterParam(); },
      });
      readE.node = readout(host, { label: '离心率 e' });
      readC.node = readout(host, { label: '半焦距 c' });
      readDiff.node = readout(host, { label: '距离差 |PF₁|−|PF₂|（=2a）' });
      hint(host, '拖 $a$ 或 $b$，看两条渐近线与焦点怎么动。');
      card(host, {
        title: '离心率',
        body: '$e=\\frac{\\sqrt{a^2+b^2}}{a}$，双曲线恒有 $e>1$；$e$ 越大开口越阔。',
        formula: '\\frac{x^2}{a^2}-\\frac{y^2}{b^2}=1',
      });
    },
    update(t) {
      draw(t);
    },
  });
}
