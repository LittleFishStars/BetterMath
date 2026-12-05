/**
 * 分离变量与初边值
 *
 * 一句话：一根左冷右热、两端恒温的杆，温度曲线其实是若干正弦驻波的叠加，
 * 而每个驻波按 $e^{-k n^2\\pi^2 t/L^2}$ 衰减 —— 高次项衰减快得多，最后只剩首项。
 *
 * 第一节（问题）：初值 $u(x,0)=x$，两端钉死在 0。这不是一个正弦，没法直接解。
 * 第二节（分离）：把它拆成 $\\sin\\pi x,\\ \\sin2\\pi x,\\dots$ 的叠加 —— 每一条都是方程的一个本征振型。
 * 第三节（演化）：拖时间 $t$，各振型按各自的指数因子衰减；$n$ 越大衰减越快，$t$ 稍大就只剩首项。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE, shade } from '../kit/tokens';
import type { VizContext } from '../types';
import { decayFactor, eigenMode, fourierCoeff, heatSolution, modeTerm, type HeatParams } from './math';

const TIMER = timing([3.0, 4.4, 5.6]);
const T_ENDS = TIMER.ends;

const L = 1; // 杆长
const K = 0.6; // 热扩散率
const X_MIN = 0;
const X_MAX = 1;
const Y_MIN = -0.35;
const Y_MAX = 1.05;

/** 时间轴上限：到 0.6 时首项已衰减到约 5%，高次项早已消失 */
const T_PHYS_MAX = 0.6;
const TERMS = 6; // 展示前 6 个模式

/** 第 n 个模式的蓝色：n 越大越浅，靠深浅区分层次 */
function modeColor(n: number): string {
  const depth = clamp01((n - 1) / 5); // 0..1
  return shade(PALETTE.accent, 0.12 + depth * 0.42);
}

const fmt = (v: number, d = 3): string => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(d));

export function createViz() {
  let plot: Plot | null = null;
  let ctxRef: VizContext | null = null;
  let lastT = 0;

  /** 第三幕里用户拖出来的物理时间 */
  let userTime = 0;
  let timeSlider: ReturnType<typeof slider> | null = null;

  let readT: ReturnType<typeof readout> | null = null;
  let readMode1: ReturnType<typeof readout> | null = null;
  let readMode3: ReturnType<typeof readout> | null = null;

  /** 当前帧的物理时间：第二幕从 0 长出来，第三幕由滑杆接管 */
  const physicalTime = (t: number): number => {
    const { index } = phaseOf(t, T_ENDS);
    return index < 2 ? 0 : userTime; // 前两幕是 t=0 的初值/分解
  };

  const params = (t: number): HeatParams => ({ L, k: K, t: physicalTime(t), terms: TERMS });

  const draw = (t: number): void => {
    const plotRef = plot;
    if (!plotRef) return;
    const { index, local } = phaseOf(t, T_ENDS);
    const p = params(t);

    plotRef.clear();
    plotRef.axes({ grid: true, labels: true, xTicks: 4, yTicks: 4, xLabel: 'x', yLabel: 'u' });

    // 两端恒温为 0：画一条 0 基线提示「钉死」
    plotRef.segment([X_MIN, 0], [X_MAX, 0], { color: 'var(--bm-chart-axis)', width: 1.2, opacity: 0.5 });

    // 初值 u(x,0)=x（灰色虚线参考，全程可见）
    plotRef.curve(
      [
        [X_MIN, X_MIN],
        [X_MAX, X_MAX],
      ],
      { color: 'var(--bm-fg-muted)', width: 1.6, dash: '5 5', opacity: 0.7 },
    );
    plotRef.textAt(plotRef.sx(0.82), plotRef.sy(0.86), '初值 f(x)=x', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    if (index === 0) {
      // 第一幕：只有初值本身，左右温度钉在 0
      plotRef.dot(X_MIN, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
      plotRef.dot(X_MAX, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
      plotRef.textAt(plotRef.sx(0), plotRef.sy(0) + 20, '0', { anchor: 'middle', size: 11 });
      plotRef.textAt(plotRef.sx(1), plotRef.sy(0) + 20, '0', { anchor: 'middle', size: 11 });
      return;
    }

    if (index === 1) {
      // 第二幕：逐项画出正弦驻波，再叠成初值
      const reveal = smoothstep(0.05, 0.92, local) * TERMS; // 0..6 个模式依次出现
      const steps = 160;
      for (let n = 1; n <= TERMS; n += 1) {
        const appear = clamp01(reveal - (n - 1)); // 第 n 个模式的出现进度 0..1
        if (appear <= 0) break;
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= steps; i += 1) {
          const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
          pts.push([x, fourierCoeff(n) * eigenMode(n, x, L)]);
        }
        plotRef.curve(pts, { color: modeColor(n), width: 1.6, opacity: 0.55 * appear });
      }
      // 叠加曲线：逐项累加，画成粗实线
      const sumSteps = 200;
      const sumPts: Array<[number, number]> = [];
      for (let i = 0; i <= sumSteps; i += 1) {
        const x = X_MIN + ((X_MAX - X_MIN) * i) / sumSteps;
        sumPts.push([x, heatSolution(x, { ...p, terms: TERMS })]);
      }
      plotRef.curve(sumPts, { color: 'var(--bm-chart-line)', width: 3, opacity: smoothstep(0.6, 1, local) });
      return;
    }

    // 第三幕：随 t 演化的级数解
    const steps = 220;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
      pts.push([x, heatSolution(x, p)]);
    }
    // 把残存的各模式用浅色衬在下面，突出「谁还在」
    for (let n = 2; n <= TERMS; n += 1) {
      const remain = decayFactor(n, p);
      if (remain < 0.02) continue;
      const mp: Array<[number, number]> = [];
      for (let i = 0; i <= steps; i += 1) {
        const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
        mp.push([x, modeTerm(n, x, p)]);
      }
      plotRef.curve(mp, { color: modeColor(n), width: 1.4, opacity: 0.5 });
    }
    plotRef.curve(pts, { color: 'var(--bm-chart-line)', width: 3.2 });

    // 峰值：随 t 单调下降
    let peak = 0;
    let peakX = 0.5;
    for (let i = 0; i <= steps; i += 1) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
      const v = heatSolution(x, p);
      if (v > peak) {
        peak = v;
        peakX = x;
      }
    }
    plotRef.dot(peakX, peak, { r: 4.5, fill: 'var(--bm-chart-dot)' });
    plotRef.textAt(plotRef.sx(peakX) + 10, plotRef.sy(peak) - 8, `峰 ${fmt(peak)}`, {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // 读数同步
    readT?.set(fmt(p.t, 2));
    readMode1?.set(`${fmt(decayFactor(1, p), 3)}`);
    readMode3?.set(`${fmt(decayFactor(3, p), 3)}`);
    timeSlider?.set(p.t);
  };

  return lesson({
    title: '一根杆的冷却',
    intro: '左端 0、右端 1 的温度曲线，两端都钉死在 0 —— 这条曲线不是正弦，怎么解热传导方程？',
    seconds: [3.0, 4.4, 5.6],
    captions: [
      '初值 $u(x,0)=x$：两端恒温为 0，中间线性升温，它本身不是方程的振型。',
      '分离变量给出 $u=\\sum b_n\\sin(n\\pi x)e^{-kn^2\\pi^2t}$：每一条正弦都是一个振型。',
      '拖时间：高次项 $e^{-kn^2\\pi^2t}$ 衰减更快，$t$ 稍大就只剩 $\\sin\\pi x$。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 640,
        height: 440,
        xDomain: [X_MIN, X_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      ctxRef = ctx;
      card(host, {
        title: '分离变量解',
        body: '把 $u=X(x)T(t)$ 代入，空间部分给出正弦振型，时间部分是纯指数。',
        formula: 'u=\\sum_{n=1}^{\\infty} b_n\\sin\\frac{n\\pi x}{L}\\,e^{-k\\frac{n^2\\pi^2}{L^2}t}',
      });

      timeSlider = slider(host, {
        label: '时间 t',
        min: 0,
        max: T_PHYS_MAX,
        step: 0.005,
        value: userTime,
        format: (v) => v.toFixed(2),
        onInput: (v) => {
          userTime = v;
          // 滑杆只在第三幕有意义：把进度推过去
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      readT = readout(host, { label: '当前 t', value: '0.00' });
      readMode1 = readout(host, { label: '首项 e^{−kπ²t}', value: '1.000' });
      readMode3 = readout(host, { label: '三次项 e^{−9kπ²t}', value: '1.000' });

      hint(host, '衰减因子 $e^{-k n^2\\pi^2 t/L^2}$ 里的 $n^2$ 让高次项「先走一步」。');
    },
    update(t) {
      lastT = t;
      const { index } = phaseOf(t, T_ENDS);
      // 结论幕（第三幕）保留面板，读数才有意义
      ctxRef?.setPanelColumns(1);
      if (index === 2 && timeSlider) {
        // 第二→第三幕切换时，滑杆停在上一次的位置
        timeSlider.set(userTime);
      }
      draw(t);
    },
  });
}
