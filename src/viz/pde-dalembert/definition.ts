/**
 * D'Alembert 公式 —— 特征线法
 *
 * 一句话：初位移波包沿 x - ct 与 x + ct 两条特征线分裂成左右两列半波。
 *
 * 幕 1：初始 t = 0，只有一座峰，标出两条特征线的方向；
 * 幕 2：t 增大，峰劈成两半，沿相反方向以波速 c 分离；
 * 幕 3：拖滑杆 t，手动看分裂过程，右栏列公式。
 */
import { phaseOf, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, readout, slider } from '../kit/panel';
import {
  C,
  dAlembert,
  initialWave,
  leftPeakPos,
  leftWave,
  rightPeakPos,
  rightWave,
} from './math';

/** 播放进度 → 物理时间 t 的映射段 */
const TIMER = timing([2.6, 4.2, 4.0]);
const T_ENDS = TIMER.ends;

/** 物理时间最大值（t 滑杆范围） */
const TMAX = 5;

const X_MIN = -9;
const X_MAX = 9;
const Y_MIN = -0.25;
const Y_MAX = 1.1;

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let timeRead: ReturnType<typeof readout> | null = null;

  /** 当前物理时间：幕 0/1 随进度走，幕 2 由滑杆接管；manual 标记用户是否动过滑杆 */
  const state = { t: 0, manual: false };

  // 由时间轴算出每幕对应的物理时间
  const playbackTime = (local: number, from: number, to: number): number =>
    within(from, to, local);

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 物理时间：幕 2 用滑杆值；幕 0/1 用播放时间
    if (index < 2) {
      state.manual = false;
      const span = index === 0 ? [0, 1.2] : [1.2, TMAX];
      const p = playbackTime(local, span[0], span[1]);
      state.t = p;
    } else if (!state.manual) {
      // 关键帧直接跳到末幕时，给一个确定的分裂状态
      state.t = TMAX * 0.6;
    }

    const pt = state.t;
    const alpha2 = Math.min(1, pt / 0.8); // 第二个半波淡入
    const alpha1 = Math.min(1, pt / 0.8);

    plot.clear();
    plot.axes({
      grid: true,
      xLabel: 'x',
      yLabel: 'u',
      xTicks: 9,
      yTicks: 3,
    });

    // 参考：初始波形（t=0 的整座峰，浅蓝虚线）
    if (index >= 0) {
      plot.curve(initialWave, {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '5 5',
        opacity: 0.5,
      });
    }

    // 右行半波 f(x-ct)/2（蓝实线）
    if (pt > 0.01) {
      plot.curve((x) => rightWave(x, pt, C), {
        color: 'var(--bm-chart-line)',
        width: 2.6,
        opacity: alpha1,
      });
    }
    // 左行半波 f(x+ct)/2（蓝点线）
    if (pt > 0.01) {
      plot.curve((x) => leftWave(x, pt, C), {
        color: 'var(--bm-accent)',
        width: 2.6,
        dash: '7 5',
        opacity: alpha2,
      });
    }

    // D'Alembert 总位移：两峰叠加（实心，加粗）
    plot.curve((x) => dAlembert(x, pt, C), {
      color: 'var(--bm-accent)',
      width: 3.6,
      opacity: 0.55,
    });

    // 半波峰值位置沿特征线移动
    if (pt > 0.05) {
      plot.dot(rightPeakPos(pt, C), 0.5, {
        r: 4.2,
        fill: 'var(--bm-chart-dot)',
        label: 'x=ct',
        labelAt: 'bottom',
      });
      plot.dot(leftPeakPos(pt, C), 0.5, {
        r: 4.2,
        fill: 'var(--bm-chart-dot)',
        label: 'x=−ct',
        labelAt: 'bottom',
      });
    }

    timeRead?.set(`t = ${pt.toFixed(2)}`);
  };

  return lesson({
    title: '特征线法',
    intro: '弦上的初位移，会沿两条特征线分裂成两列行波。',
    seconds: [2.6, 4.2, 4.0],
    captions: [
      '初始只在 $x=0$ 有一座波峰，虚线是 $t=0$ 的波形。',
      '时间增大，峰劈成两半：$\\tfrac12 f(x-ct)$ 向右、$\\tfrac12 f(x+ct)$ 向左。',
      '拖 $t$：两列半波各以速度 $c$ 沿特征线远去。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [X_MIN, X_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: 'D’Alembert 公式',
        body: '保留初位移、初速度 $g=0$ 时，解是两个反向行波之和。',
        formula: 'u(x,t)=\\tfrac12 f(x-ct)+\\tfrac12 f(x+ct)',
      });

      timeRead = readout(host, { label: '时刻 t', value: 't = 0.00' });

      slider(host, {
        label: '时间 t', min: 0, max: TMAX, step: 0.05, value: 0,
        format: (v) => `t = ${v.toFixed(2)}`,
        onInput: (v) => {
          state.manual = true;
          state.t = v;
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[1]);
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
