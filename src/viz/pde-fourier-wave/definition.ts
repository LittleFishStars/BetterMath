/**
 * 波动方程 Fourier 解 —— 分离变量与正弦级数
 *
 * 一句话：弦的初位移被拆成不同频率的驻波，叠加回去就是完整解。
 *
 * 幕 1：问题 —— 两端固定的弧形初位移，先看它能不能由驻波拼出来；
 * 幕 2：部分和 —— 第 1、3、5… 个驻波逐个叠上，越来越接近弧形；
 * 幕 3：交互 —— 滑杆选模式阶数 n（看它的节点）与部分和项数 m（看逼近）。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, slider } from '../kit/panel';
import {
  initialShape,
  nodeCount,
  standingWave,
  fourierPartial,
} from './math';

const TIMER = timing([2.8, 4.4, 4.2]);
const T_ENDS = TIMER.ends;

const X_MIN = 0;
const X_MAX = 1;
const Y_MIN = -0.32;
const Y_MAX = 0.34;

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let nSlider: ReturnType<typeof slider> | null = null;
  let mSlider: ReturnType<typeof slider> | null = null;

  /** 交互状态：模式阶数 n（看第 n 个驻波）与部分和项数 m（逼近） */
  const state = { n: 3, m: 3 };

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 幕 2：部分和项数随播放增长
    const m =
      index === 0 ? 1 : index === 1 ? Math.max(1, Math.min(9, 1 + 2 * Math.floor(local * 5))) : state.m;
    const n = index === 0 ? 1 : index === 1 ? 1 : state.n;

    plot.clear();
    plot.axes({
      grid: true,
      xLabel: 'x',
      yLabel: 'u',
      xTicks: 5,
      yTicks: 3,
    });

    // 参考初位移 f(x)=x(1-x)（浅蓝虚线）
    plot.curve(initialShape, {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '5 5',
      opacity: 0.7,
    });

    if (index >= 1) {
      // 误差带：部分和与初位移之间的残差（暖色），随项数增加变窄
      const band: Array<[number, number]> = [];
      for (let i = 0; i <= 200; i += 1) {
        const x = X_MIN + ((X_MAX - X_MIN) * i) / 200;
        band.push([x, Math.max(fourierPartial(x, m), initialShape(x))]);
      }
      for (let i = 200; i >= 0; i -= 1) {
        const x = X_MIN + ((X_MAX - X_MIN) * i) / 200;
        band.push([x, Math.min(fourierPartial(x, m), initialShape(x))]);
      }
      plot.area(band, { fill: 'var(--bm-chart-gap)', opacity: 0.35 });

      // 部分和（实线）
      plot.curve((x) => fourierPartial(x, m), {
        color: 'var(--bm-chart-line)',
        width: 2.6,
      });
    }

    // 当前模式（蓝实线驻波，n 个半波）
    if (index === 0 || index === 1) {
      plot.curve((x) => standingWave(x, 1) * 0.9, {
        color: 'var(--bm-accent)',
        width: 2.2,
        opacity: 0.8,
      });
    } else if (index === 2) {
      // 模式 n 驻波（点线），只在交互幕画
      plot.curve((x) => standingWave(x, n) * 0.9, {
        color: 'var(--bm-accent)',
        width: 2.4,
        dash: '6 4',
      });
    }

    // 端点标记
    plot.dot(0, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
    plot.dot(X_MAX, 0, { r: 4, fill: 'var(--bm-chart-dot)' });

    nSlider?.set(n);
    mSlider?.set(m);
  };

  return lesson({
    title: '分离变量与正弦级数',
    intro: '任意初始形状，都能拆成不同频率驻波的叠加。',
    seconds: [2.8, 4.4, 4.2],
    captions: [
      '初始弧形 $f(x)=x(1-x)$，两端固定；第 1 个驻波 $\\sin(\\pi x)$ 是它的第一个分量。',
      '逐个叠上第 1、3、5… 个驻波，正弦级数部分和逼近弧形，残差（暖色）缩窄。',
      '拖 n 看第 n 个驻波有多少个节点，拖 m 看叠加到多少项。',
    ],
    pauseAtSegments: [2],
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
        title: '分离变量解',
        body: '设 $u=X(x)T(t)$ 得驻波，再按初位移定系数。',
        formula: 'u(x,t)=\\sum_{n\\text{ 奇}} b_n\\sin(n\\pi x)\\cos(n\\pi c t)',
      });


      nSlider = slider(host, {
        label: '模式阶数 n', min: 1, max: 11, step: 2, value: state.n,
        format: (v) => {
          const k = Math.round(v);
          return `${k}（${nodeCount(k)} 个零点）`;
        },
        onInput: (v) => {
          state.n = Math.max(1, Math.round(v));
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      mSlider = slider(host, {
        label: '部分和项数 m', min: 1, max: 15, step: 2, value: state.m,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          state.m = Math.max(1, Math.round(v));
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