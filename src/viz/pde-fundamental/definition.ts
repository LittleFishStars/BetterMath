/**
 * 热方程的基本解 —— 高斯核传播
 *
 * 一句话：一个点热源随时间散成高斯钟形，峰变矮、变宽，但面积永远是 1。
 *
 * 幕 1：初始是 x=0 处的点源 δ，热量集中在一点；
 * 幕 2：时间推移，高斯核变矮变宽，峰高按 1/√(4πkt) 下降；
 * 幕 3：拖时刻 t 与扩散率 k，看峰高与宽度随 √t 变化、面积不变。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, readout, slider } from '../kit/panel';
import { heatKernel, peakHeight } from './math';

const TIMER = timing([2.6, 4.4, 4.2]);
const T_ENDS = TIMER.ends;

const X_MIN = -6;
const X_MAX = 6;

/** 播放用时间区间（对数分布，让早段快、晚段缓） */
const T_LO = 0.04;
const T_HI = 4;

/** 固定时刻的「幽灵」曲线，展示一族热核 */
const GHOST_T = [0.1, 0.4, 1.5, 4];

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let peakRead: ReturnType<typeof readout> | null = null;

  const state = { t: 0.08, k: 1, manual: false };

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 幕 0/1：时间按对数从 T_LO 扫到 T_HI；幕 2 由滑杆接管
    if (index === 0) {
      state.manual = false;
      state.t = T_LO * 2;
    } else if (index === 1) {
      state.manual = false;
      state.t = T_LO * (T_HI / T_LO) ** local;
    } else if (!state.manual) {
      // 关键帧直接跳到末幕时，给一个确定展开的状态
      state.t = 1;
    }
    const cur = Math.max(T_LO, state.t);
    const k = state.k;
    const peak = peakHeight(cur, k);

    plot.setDomain([X_MIN, X_MAX], [0, peak * 1.15]);
    plot.clear();
    plot.axes({
      grid: true,
      xLabel: 'x',
      yLabel: 'G',
      xTicks: 6,
      yTicks: 3,
    });

    // 幽灵曲线：更早（更尖）的与更晚（更平）的热核，淡蓝
    if (index >= 1) {
      const ghostAlpha = 0.16;
      for (const gt of GHOST_T) {
        if (gt === cur) continue;
        plot.curve((x) => heatKernel(x, gt, k), {
          color: 'var(--bm-chart-outline)',
          width: 1.4,
          opacity: ghostAlpha * 2,
        });
      }
    }

    // 当前热核：填充面积 + 实线
    plot.area((x) => heatKernel(x, cur, k), {
      from: X_MIN,
      to: X_MAX,
      baseline: 0,
      fill: 'var(--bm-chart-area)',
      opacity: 0.55,
    });
    plot.curve((x) => heatKernel(x, cur, k), {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    // 峰点与 x=0 轴
    plot.dot(0, peak, { r: 4, fill: 'var(--bm-chart-dot)' });

    peakRead?.set(`${peak.toFixed(3)}（t=${cur.toFixed(2)}）`);
  };

  return lesson({
    title: '热核的扩散',
    intro: '一个点热源，会随时间散成越来越宽、越来越矮的高斯钟形。',
    seconds: [2.6, 4.4, 4.2],
    captions: [
      '初始是 $x=0$ 处的一个点热源 $\\delta$，热量全挤在一点。',
      '时间推移：钟形变矮变宽，峰高按 $1/\\sqrt{4\\pi kt}$ 下降。',
      '拖 $t$ 与 $k$：曲线随 $\\sqrt{t}$ 扩散，面积始终是 1。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [X_MIN, X_MAX],
        yDomain: [0, 1.5],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '热核',
        body: '初值为 $\\delta$ 时，热方程的解就是这根高斯钟形。',
        formula: 'G(x,t)=\\frac{1}{\\sqrt{4\\pi kt}}e^{-x^{2}/(4kt)}',
      });

      peakRead = readout(host, { label: '峰高 1/√(4πkt)', value: '—' });

      slider(host, {
        label: '时刻 t', min: T_LO, max: T_HI, step: 0.02, value: state.t,
        format: (v) => v.toFixed(2),
        onInput: (v) => {
          state.manual = true;
          state.t = v;
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      slider(host, {
        label: '扩散率 k', min: 0.3, max: 3, step: 0.1, value: state.k,
        format: (v) => v.toFixed(1),
        onInput: (v) => {
          state.k = v;
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[2]);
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
