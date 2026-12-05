/**
 * 调和函数与分离变量（极坐标）
 *
 * 一句话：极坐标里 Δu=0 被拆成「径向」与「角向」两半 ——
 * 径向给 r^n 与 r^{-n}，角向给 cos nθ；两者相乘就是一个基本解。
 *
 * 第一节（问题）：圆盘内部没有热源（Δu=0），温度全靠边界上给的角向分布决定。
 * 第二节（分离）：极坐标下 Δu = u_rr + (1/r)u_r + (1/r²)u_θθ = 0；
 *   角向解出 cos nθ（花瓣），径向解出 r^n（内部）与 r^{-n}（外部）。
 * 第三节（叠加）：拖 n，看不同角频率的基本解 r^n cos nθ；边界值一给，系数就定了。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import type { VizContext } from '../types';
import { harmonicMode, radialInner, roseRadius } from './math';

const TIMER = timing([3.0, 5.0, 4.4]);
const T_ENDS = TIMER.ends;

/** 圆环内、外半径 */
const R_IN = 0.45;
const R_OUT = 1.0;
const VIEW = 1.28; // 视野半径

export function createViz() {
  let plot: Plot | null = null;
  let ctxRef: VizContext | null = null;
  let lastT = 0;

  let userN = 2;
  let nSlider: ReturnType<typeof slider> | null = null;
  let readLobes: ReturnType<typeof readout> | null = null;
  let readRadial: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const plotRef = plot;
    if (!plotRef) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 第二幕自动演示 n=1→4；第三幕由滑杆接管
    const n = index === 1 ? Math.max(1, Math.round(smoothstep(0.05, 0.95, local) * 3) + 1) : userN;

    plotRef.clear();

    // 极坐标：等比例，不画直角网格，改画同心圆与角度射线
    plotRef.axes({ grid: false, arrows: false, labels: false });

    // 圆环底色（内部区域）
    plotRef.circle(0, 0, plotRef.sx(R_OUT) - plotRef.sx(0), {
      fill: 'var(--bm-bg-surface)',
      stroke: 'none',
      width: 0,
      opacity: 0.6,
    });

    // 同心圆参考（淡）
    for (const r of [0.25, 0.5, 0.75, 1.0]) {
      plotRef.circle(0, 0, plotRef.sx(r) - plotRef.sx(0), {
        stroke: 'var(--bm-chart-axis)',
        width: 1,
        opacity: 0.25,
      });
    }
    // 角度射线
    for (let k = 0; k < 8; k += 1) {
      const th = (k * Math.PI) / 4;
      plotRef.segment([0, 0], [R_OUT * Math.cos(th), R_OUT * Math.sin(th)], {
        color: 'var(--bm-chart-axis)',
        width: 1,
        opacity: 0.18,
      });
    }

    // 圆环内外边界（加粗）
    plotRef.circle(0, 0, plotRef.sx(R_OUT) - plotRef.sx(0), {
      stroke: 'var(--bm-accent)',
      width: 2.4,
    });
    plotRef.circle(0, 0, plotRef.sx(R_IN) - plotRef.sx(0), {
      stroke: 'var(--bm-accent-soft, var(--bm-accent))',
      width: 2,
      dash: '5 4',
      opacity: 0.8,
    });

    if (index === 0) {
      // 第一幕：边界上标两个温度值，问内部
      plotRef.text(0, 0, 'Δu = 0', { size: 15, color: 'var(--bm-fg-strong)' });
      plotRef.textAt(plotRef.sx(0), plotRef.sy(-0.18), '内部无源', {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      plotRef.dot(R_OUT, 0, { r: 4.5, fill: 'var(--bm-chart-dot)' });
      plotRef.textAt(plotRef.sx(R_OUT) + 8, plotRef.sy(0) + 4, '外边界', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-accent)',
      });
      plotRef.dot(R_IN, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
      plotRef.textAt(plotRef.sx(R_IN) + 8, plotRef.sy(0) - 8, '内边界', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      return;
    }

    if (index === 1) {
      // 第二幕：角向因子画成极坐标玫瑰，径向因子画在右下 inset
      const steps = 260;
      // 玫瑰：r(θ) = R_OUT·|cos nθ|（按当前 n 缩放）
      const rose: Array<[number, number]> = [];
      for (let i = 0; i <= steps; i += 1) {
        const th = (i / steps) * Math.PI * 2;
        const rr = R_OUT * roseRadius(n, th);
        rose.push([rr * Math.cos(th), rr * Math.sin(th)]);
      }
      rose.push(rose[0]);
      plotRef.curve(rose, { color: 'var(--bm-chart-line)', width: 2.4, opacity: 0.85 });

      // 花瓣轴：n 条射线
      for (let k = 0; k < n; k += 1) {
        const th = (k * Math.PI) / n;
        plotRef.segment([0, 0], [R_OUT * Math.cos(th), R_OUT * Math.sin(th)], {
          color: 'var(--bm-accent)',
          width: 1,
          opacity: 0.35,
          dash: '3 3',
        });
      }

      // 右下 inset：径向 r^n（内部）与 r^{-n}（外部）随 r 的变化
      drawRadialInset(plotRef, n);

      plotRef.textAt(plotRef.sx(-VIEW) + 10, plotRef.sy(VIEW) - 10, `角向 cos ${n}θ`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      return;
    }

    // 第三幕：叠加基本解 u = r^n cos(nθ)（取圆盘内部型，用色块近似温度）
    // 用极坐标网格上的小圆点着色，只画在圆环内
    const nRad = 9;
    const nAng = Math.max(24, 12 * n);
    for (let ir = 0; ir <= nRad; ir += 1) {
      const r = R_IN + ((R_OUT - R_IN) * ir) / nRad;
      for (let ia = 0; ia < nAng; ia += 1) {
        const th = (ia / nAng) * Math.PI * 2;
        const v = harmonicMode(n, r, th); // ∈ [-1,1]
        const alpha = 0.12 + 0.72 * clamp01((v + 1) / 2);
        plotRef.dot(r * Math.cos(th), r * Math.sin(th), {
          r: 3.2,
          fill: `rgba(28, 111, 196, ${alpha.toFixed(3)})`,
        });
      }
    }
    plotRef.textAt(plotRef.sx(-VIEW) + 10, plotRef.sy(VIEW) - 10, `u = r^${n} cos ${n}θ`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });

    readLobes?.set(String(2 * n));
    readRadial?.set(`r^${n}`);
    nSlider?.set(n);
  };

  /** 右下角 inset：径向因子 r^n 与 r^{-n} */
  const drawRadialInset = (plotRef: Plot, n: number): void => {
    const x0 = -1.22;
    const x1 = -0.55;
    const y0 = -1.18;
    const y1 = -0.55;
    // 底板
    plotRef.rect(x0, y0, x1 - x0, y1 - y0, { fill: 'var(--bm-bg-surface)', opacity: 0.7, rx: 8 });
    const mapR = (r: number): number => x0 + 0.08 + ((r - R_IN) / (R_OUT - R_IN)) * (x1 - x0 - 0.16);
    const mapV = (v: number): number => y0 + 0.06 + clamp01(v) * (y1 - y0 - 0.12);
    // 归一化到 [0,1] 便于并排比较
    const innerMax = radialInner(n, R_OUT);
    const outerMax = radialInner(n, R_IN) === 0 ? 1 : R_IN ** -n;
    const inner: Array<[number, number]> = [];
    const outer: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i += 1) {
      const r = R_IN + ((R_OUT - R_IN) * i) / 40;
      inner.push([mapR(r), mapV(radialInner(n, r) / innerMax)]);
      outer.push([mapR(r), mapV(r ** -n / outerMax)]);
    }
    plotRef.curve(inner, { color: 'var(--bm-chart-line)', width: 2 });
    plotRef.curve(outer, { color: 'var(--bm-accent)', width: 2, dash: '4 3' });
    plotRef.textAt(plotRef.sx(x0) + 4, plotRef.sy(y1) - 4, 'r^n', {
      anchor: 'start',
      size: 10,
      color: 'var(--bm-chart-line)',
    });
    plotRef.textAt(plotRef.sx(x1) - 4, plotRef.sy(y1) - 4, 'r^−n', {
      anchor: 'end',
      size: 10,
      color: 'var(--bm-accent)',
    });
  };

  return lesson({
    title: '把 Δu=0 拆成两半',
    intro: '圆盘内部没有热源，温度只由边界上的角向分布决定 —— 极坐标里这件事能被拆成「径向 × 角向」。',
    seconds: [3.0, 5.0, 4.4],
    captions: [
      '圆环内部 $\\Delta u=0$：没有热源，温度只由内外边界上的取值决定。',
      '极坐标分离：$\\Delta u=u_{rr}+\\frac1r u_r+\\frac1{r^2}u_{\\theta\\theta}=0$，角向出 $\\cos n\\theta$，径向出 $r^n$。',
      '拖角频率 $n$：$r^n\\cos n\\theta$ 就是一组基本解，边界值一给系数就定了。',
    ],
    pauseAtSegments: [0, 1, 2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 560,
        height: 520,
        xDomain: [-VIEW, VIEW],
        yDomain: [-VIEW, VIEW],
        equal: true,
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      ctxRef = ctx;
      card(host, {
        title: '极坐标分离',
        body: '角向是常系数方程，径向是欧拉方程；两种解乘起来才是基本解。',
        formula: 'u=\\sum_n\\left(A_n r^n+B_n r^{-n}\\right)\\cos n\\theta',
      });

      nSlider = slider(host, {
        label: '角频率 n',
        min: 1,
        max: 6,
        step: 1,
        value: userN,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          userN = Math.max(1, Math.round(v));
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      readLobes = readout(host, { label: '花瓣数', value: '4' });
      readRadial = readout(host, { label: '径向因子', value: 'r^2' });

      hint(host, '$r=0$ 处 $r^{-n}$ 发散，所以圆盘只留 $r^n$；圆环外面反过来只留 $r^{-n}$。');
    },
    update(t) {
      lastT = t;
      ctxRef?.setPanelColumns(1);
      draw(t);
    },
  });
}
