/**
 * 能量分析与唯一性 —— 能量恒等式
 *
 * 一句话：弦的动能与位能此消彼长，但总能量 E(t)=½∫(u_t²+c²u_x²) 恒定。
 *
 * 幕 1：先只画动能 T(t) 与位能 V(t)，看它们此消彼长、似乎不守恒；
 * 幕 2：把两者叠成一根总能量柱——上蓝（位能）下蓝（动能），总高度平直；
 * 幕 3：拖波速 c、模式 n、时刻 t，总能量仍是一条水平线。
 */
import { phaseOf, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, readout, slider } from '../kit/panel';
import { kineticEnergy, potentialEnergy, totalEnergy } from './math';

const TIMER = timing([2.8, 3.8, 4.4]);
const T_ENDS = TIMER.ends;

/** 时间窗 */
const T_SPAN = 3;

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let eRead: ReturnType<typeof readout> | null = null;

  const state = { n: 1, c: 1, amp: 1, t: 0, manual: false };

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 幕 0/1 让时间游标扫过 [0, T_SPAN]；幕 2 由滑杆接管
    if (index < 2) {
      state.manual = false;
      state.t = within(0, T_SPAN, local);
    } else if (!state.manual) {
      state.t = T_SPAN / 2;
    }
    const cur = state.t;
    const { n, c, amp } = state;
    const E = totalEnergy(amp, n, c);
    const revealE = index >= 1;

    plot.setDomain([0, T_SPAN], [0, Math.max(E, 0.2) * 1.2]);
    plot.clear();
    plot.axes({
      grid: true,
      xLabel: 't',
      yLabel: '能量',
      xTicks: 3,
      yTicks: 3,
    });

    if (revealE) {
      // 总能量柱：整块淡蓝铺到 E，再用曲线叠出「位能」与「动能」的分界
      plot.area(() => E, { from: 0, to: T_SPAN, baseline: 0, fill: 'var(--bm-chart-area)', opacity: 0.5 });
      plot.area((x) => kineticEnergy(amp, n, c, x), {
        from: 0,
        to: T_SPAN,
        baseline: 0,
        fill: 'var(--bm-chart-fill)',
        opacity: 0.85,
      });
      // 总能量线（平直）
      plot.curve(() => E, {
        color: 'var(--bm-chart-line)',
        width: 2.8,
      });
    }

    // 动能 T(t)（实蓝）
    plot.curve((x) => kineticEnergy(amp, n, c, x), {
      color: 'var(--bm-accent)',
      width: 2.4,
    });
    // 位能 V(t)（浅蓝虚线）
    plot.curve((x) => potentialEnergy(amp, n, c, x), {
      color: 'var(--bm-accent-soft, var(--bm-chart-outline))',
      width: 2.4,
      dash: '6 4',
    });

    // 时刻游标
    plot.segment([cur, 0], [cur, E * 1.2], {
      color: 'var(--bm-chart-divider)',
      width: 1.4,
      dash: '4 4',
    });
    plot.dot(cur, 0, { r: 3.5, fill: 'var(--bm-chart-dot)' });

    eRead?.set(`${E.toFixed(2)}（恒定）`);
  };

  return lesson({
    title: '能量恒等式',
    intro: '动能和位能此消彼长，但它们的总和一动不动。',
    seconds: [2.8, 3.8, 4.4],
    captions: [
      '弦的动能 $T(t)$ 与位能 $V(t)$ 各自起伏，看上去并不守恒。',
      '叠成一根总能量柱：上蓝位能、下蓝动能，总高 $E=T+V$ 平直。',
      '拖波速 $c$ 或模式 $n$，总能量换个数，仍是一条水平线。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [0, T_SPAN],
        yDomain: [0, 3],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '能量恒等式',
        body: '对波动方程，能量沿时间求导为零，所以 $E(t)=E(0)$。',
        formula: 'E(t)=\\tfrac12\\int_0^1\\big(u_t^2+c^2u_x^2\\big)\\,dx',
      });

      eRead = readout(host, { label: '总能量 E', value: '—' });

      slider(host, {
        label: '波速 c', min: 0.5, max: 2, step: 0.1, value: state.c,
        format: (v) => v.toFixed(1),
        onInput: (v) => {
          state.c = v;
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[1]);
          draw(lastT);
        },
      });

      slider(host, {
        label: '模式 n', min: 1, max: 4, step: 1, value: state.n,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          state.n = Math.max(1, Math.round(v));
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[1]);
          draw(lastT);
        },
      });

      slider(host, {
        label: '时刻 t', min: 0, max: T_SPAN, step: 0.02, value: 0,
        format: (v) => String(Number(v.toFixed(2))),
        onInput: (v) => {
          state.manual = true;
          state.t = v;
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
