/**
 * 抛物线焦点性质 · 焦点、准线
 *
 * 一条因果链（一节三幕）：
 *   ① 抛物线 y²=2px 是到焦点与准线等距的点的轨迹
 *   ② 焦点 F(p/2,0)，准线 x=-p/2
 *   ③ 拖动点 P：|PF| 恒等于 P 到准线的距离，离心率 e=1
 *
 * 两个滑杆：p 调开口、y 移动点 P。图形与读数同源，任意中间态都合法。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, type ReadoutHandle, type SliderHandle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizContext } from '../types';
import {
  directrixX,
  focusX,
  focusProperty,
  parabolaArms,
} from './math';

const TIMER_SECONDS = [3.0, 3.8, 5.0] as const;
const TIMER = timing(TIMER_SECONDS);
const T0 = TIMER.ends[0] as number;
const T1 = TIMER.ends[1] as number;
const T2 = TIMER.ends[2] as number;
const X_MAX = 9;

export function createViz() {
  let plot: Plot | null = null;
  let p = 2.4;
  let y = 3;
  let lastT = 0;
  let ctxRef: VizContext | null = null;

  const readPF = { node: null as ReadoutHandle | null };
  const readPD = { node: null as ReadoutHandle | null };
  const sliderP = { node: null as SliderHandle | null };
  const sliderY = { node: null as SliderHandle | null };

  const draw = (t: number): void => {
    lastT = t;
    if (!plot) return;
    const { index } = phaseOf(t, TIMER.ends);
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: true });

    // ── 抛物线两支：第一幕渐显 ──
    const curveIn = smoothstep(0, T0 * 0.5, t) * 0.85 + 0.15;
    const { upper, lower } = parabolaArms(p, X_MAX, 130);
    plot.curve(upper, { color: 'var(--bm-chart-line)', width: 2.8, opacity: curveIn });
    plot.curve(lower, { color: 'var(--bm-chart-line)', width: 2.8, opacity: curveIn });
    plot.dot(0, 0, { r: 4, fill: 'var(--bm-chart-dot)', label: 'O', labelAt: 'left', opacity: curveIn });

    // ── 焦点与准线：第二幕起淡入 ──
    if (index >= 1) {
      const fade = smoothstep(T0, T0 + (T1 - T0) * 0.45, t) * 0.85 + 0.15;
      const fx = focusX(p);
      const dx = directrixX(p);
      plot.dot(fx, 0, { r: 5.5, fill: 'var(--bm-accent)', label: 'F', labelAt: 'bottom', opacity: fade });
      plot.segment([dx, -6], [dx, 6], {
        color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 5', opacity: fade,
      });
      plot.text(dx, 6.2, `准线 x=${dx.toFixed(2)}`, {
        anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)',
      });
    }

    // ── 动点 P 与等距线段：第三幕起 ──
    if (index >= 2) {
      const fade = smoothstep(T1, T1 + (T2 - T1) * 0.32, t) * 0.85 + 0.15;
      const prop = focusProperty(p, y);
      const [px, py] = prop.point;
      const fx = focusX(p);
      const dx = directrixX(p);
      // 到准线的水平线段（垂足 Q = (dx, py)）
      plot.segment([dx, py], [px, py], { color: 'var(--bm-chart-fill)', width: 2, opacity: fade });
      plot.dot(dx, py, { r: 4, fill: 'var(--bm-chart-dot)', label: 'Q', labelAt: 'left', opacity: fade });
      // 到焦点的线段
      plot.segment([fx, 0], [px, py], { color: 'var(--bm-accent)', width: 2.2, opacity: fade });
      plot.dot(px, py, { r: 5, fill: 'var(--bm-chart-dot)', label: 'P', labelAt: 'top', opacity: fade });
      readPF.node?.set(prop.toFocus.toFixed(3));
      readPD.node?.set(prop.toDirectrix.toFixed(3));
    } else {
      readPF.node?.set('—');
      readPD.node?.set('—');
    }

    sliderP.node?.set(p);
    sliderY.node?.set(y);
  };

  /** 面板改动：把进度推到能看见点 P 与等距线段的第三幕，再原地重绘 */
  const afterParam = (): void => {
    const visible = T1 + 0.02;
    if (ctxRef) ctxRef.setProgress(Math.max(ctxRef.progress, visible));
    draw(lastT);
  };

  return lesson({
    title: '抛物线焦点性质',
    intro: '先看曲线，再找焦点与准线，最后验证曲线上每一点到两者等距。',
    seconds: [...TIMER_SECONDS],
    captions: [
      '抛物线 $y^2=2px$ 是一条到定点、定直线等距的点的轨迹。',
      '焦点在 $F(\\frac{p}{2},0)$，准线是直线 $x=-\\frac{p}{2}$。',
      '拖动点 $P$：$|PF|$ 总等于 $P$ 到准线的距离，离心率 $e=1$。',
    ],
    pauseAtSegments: [0, 1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 680, height: 500,
        xDomain: [-3, 9], yDomain: [-6, 6],
        padding: [28, 30, 46, 52], equal: true,
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      ctxRef = ctx;
      sliderP.node = slider(host, {
        label: '焦参数 p', min: 1, max: 4, step: 0.1, value: p,
        format: (v) => v.toFixed(1),
        onInput(v) { p = v; afterParam(); },
      });
      sliderY.node = slider(host, {
        label: '点 P 的纵坐标', min: -4.5, max: 4.5, step: 0.1, value: y,
        format: (v) => v.toFixed(1),
        onInput(v) { y = v; afterParam(); },
      });
      readPF.node = readout(host, { label: '|PF|（到焦点）' });
      readPD.node = readout(host, { label: '|PQ|（到准线）' });
      hint(host, '无论怎么拖动，$|PF|=|PQ|$ 始终成立 —— 这正是抛物线的定义。');
      card(host, {
        title: '离心率 e=1',
        body: '椭圆 $e<1$、抛物线 $e=1$、双曲线 $e>1$；抛物线恰在分界上。',
        formula: '|PF|=\\operatorname{dist}(P,\\ell)',
      });
    },
    update(t) {
      draw(t);
    },
  });
}
