/**
 * 平均值性质与极值
 *
 * 一句话：调和函数在圆心的值，恰好等于它沿整个圆周的平均值 ——
 * 由此推出：内部不可能有极值，极值只能落在边界上。
 *
 * 第一节（问题）：画一个调和函数 $u=1+x^2-y^2$，圈一个圆，问圆心那点是多少。
 * 第二节（平均值）：圆周上取点求平均，无论半径怎么拖，平均都恒等于圆心值。
 * 第三节（极值）：若圆心是内部最大，圆周每点都 ≤ 它、平均又等于它 → 圆上全相等，
 *   推而广之函数处处常数；所以非平凡解的最大最小值只在边界上。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import type { VizContext } from '../types';
import { circleAverage, circlePoints, harmonic } from './math';

const TIMER = timing([3.0, 5.2, 4.6]);
const T_ENDS = TIMER.ends;

/** 定义域：单位圆盘 */
const DOMAIN_R = 1.0;
const VIEW = 1.2;

/** 采样圆心（故意偏离原点，说明「任意一点」都成立） */
const CX = 0.25;
const CY = 0.15;

/** 圆周采样点数 */
const SAMPLES = 72;

/** u 的值域（在单位圆盘上约为 [0,2]） */
const U_MIN = 0;
const U_MAX = 2;

const fmt = (v: number, d = 3): string => v.toFixed(d);

/** 值 → 蓝色深浅 */
function valueColor(v: number, alpha: number): string {
  const t = clamp01((v - U_MIN) / (U_MAX - U_MIN));
  // 低值浅、高值深：都用同一色相
  const a = (0.1 + 0.78 * t) * alpha;
  return `rgba(28, 111, 196, ${a.toFixed(3)})`;
}

export function createViz() {
  let plot: Plot | null = null;
  let ctxRef: VizContext | null = null;
  let lastT = 0;

  let userR = 0.4;
  let rSlider: ReturnType<typeof slider> | null = null;
  let readAvg: ReturnType<typeof readout> | null = null;
  let readCenter: ReturnType<typeof readout> | null = null;
  let readExt: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const plotRef = plot;
    if (!plotRef) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 第二幕自动扫一遍半径；第三幕由滑杆接管
    const R = index === 1 ? 0.12 + 0.72 * smoothstep(0.05, 0.95, local) : userR;

    plotRef.clear();
    plotRef.axes({ grid: false, arrows: false, labels: false });

    // 圆盘底色
    plotRef.circle(0, 0, plotRef.sx(DOMAIN_R) - plotRef.sx(0), {
      fill: 'var(--bm-bg-surface)',
      stroke: 'var(--bm-chart-axis)',
      width: 1.2,
      opacity: 0.5,
    });

    // 温度场：极坐标网格上按 u 值着色
    const nRad = 12;
    const nAng = 40;
    for (let ir = 0; ir <= nRad; ir += 1) {
      const r = (DOMAIN_R * ir) / nRad;
      for (let ia = 0; ia < nAng; ia += 1) {
        const th = (ia / nAng) * Math.PI * 2;
        const x = r * Math.cos(th);
        const y = r * Math.sin(th);
        plotRef.dot(x, y, { r: 3, fill: valueColor(harmonic(x, y), 0.9) });
      }
    }

    if (index === 0) {
      // 第一幕：圈一个圆，标出圆心
      plotRef.circle(CX, CY, plotRef.sx(CX + 0.4) - plotRef.sx(CX), {
        stroke: 'var(--bm-accent)',
        width: 2.2,
      });
      plotRef.dot(CX, CY, { r: 5, fill: 'var(--bm-chart-dot)' });
      plotRef.textAt(plotRef.sx(CX) + 10, plotRef.sy(CY) - 8, `u=${fmt(harmonic(CX, CY))}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      plotRef.textAt(plotRef.sx(0), plotRef.sy(-VIEW) + 20, 'u = 1 + x² − y²（调和）', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      return;
    }

    // 第二、三幕：半径 R 的采样圆
    plotRef.circle(CX, CY, plotRef.sx(CX + R) - plotRef.sx(CX), {
      stroke: 'var(--bm-accent)',
      width: 2.2,
    });

    // 圆周采样点：按 u 值着色
    const pts = circlePoints(CX, CY, R, SAMPLES);
    for (const [x, y] of pts) {
      plotRef.dot(x, y, { r: 3.4, fill: valueColor(harmonic(x, y), 1) });
    }

    // 圆心
    plotRef.dot(CX, CY, { r: 5, fill: 'var(--bm-chart-dot)' });

    const avg = circleAverage(CX, CY, R);
    const center = harmonic(CX, CY);

    if (index === 1) {
      // 第二幕：把「平均值」画成一条水平线，看它始终贴着圆心值
      plotRef.segment([-VIEW, avg], [VIEW, avg], {
        color: 'var(--bm-accent)',
        width: 1.6,
        dash: '6 4',
        opacity: 0.9,
      });
      plotRef.segment([-VIEW, center], [VIEW, center], {
        color: 'var(--bm-chart-dot)',
        width: 1.2,
        opacity: 0.5,
      });
      plotRef.textAt(plotRef.sx(-VIEW) + 8, plotRef.sy(avg) - 6, `圆周平均 ${fmt(avg)}`, {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-accent)',
      });
      plotRef.textAt(plotRef.sx(VIEW) - 8, plotRef.sy(center) + 16, `圆心 ${fmt(center)}`, {
        anchor: 'end',
        size: 11,
        color: 'var(--bm-chart-dot)',
      });
      readAvg?.set(fmt(avg));
      readCenter?.set(fmt(center));
      rSlider?.set(R);
      return;
    }

    // 第三幕：极值论证 —— 标出圆周上的最大 / 最小点
    let maxPt: readonly [number, number] = [CX + R, CY];
    let minPt: readonly [number, number] = [CX - R, CY];
    let maxV = -Infinity;
    let minV = Infinity;
    for (const [x, y] of pts) {
      const v = harmonic(x, y);
      if (v > maxV) {
        maxV = v;
        maxPt = [x, y];
      }
      if (v < minV) {
        minV = v;
        minPt = [x, y];
      }
    }
    plotRef.dot(maxPt[0], maxPt[1], { r: 6, fill: 'var(--bm-chart-gap)' });
    plotRef.dot(minPt[0], minPt[1], { r: 6, fill: 'var(--bm-chart-line)' });
    plotRef.textAt(plotRef.sx(maxPt[0]) + 8, plotRef.sy(maxPt[1]) - 8, `max ${fmt(maxV)}`, {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-status-warning)',
    });
    plotRef.textAt(plotRef.sx(minPt[0]) - 8, plotRef.sy(minPt[1]) + 16, `min ${fmt(minV)}`, {
      anchor: 'end',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    // 平均线仍 = 圆心值，夹在 max/min 之间
    plotRef.segment([-VIEW, avg], [VIEW, avg], {
      color: 'var(--bm-accent)',
      width: 1.4,
      dash: '4 4',
      opacity: 0.7,
    });

    readAvg?.set(fmt(avg));
    readCenter?.set(fmt(center));
    readExt?.set(`${fmt(minV)} ≤ ${fmt(avg)} ≤ ${fmt(maxV)}`);
    rSlider?.set(R);
  };

  return lesson({
    title: '圆心值就是圆周平均',
    intro: '调和函数 $u=1+x^2-y^2$ 上圈一个圆：圆心那点的值，和圆周上所有点的平均，会是什么关系？',
    seconds: [3.0, 5.2, 4.6],
    captions: [
      '调和函数 $u=1+x^2-y^2$，圈一个以某点为心的圆。',
      '圆周上取点求平均：半径怎么拖，平均都恰好等于圆心值。',
      '若圆心是内部最大，圆周每点 $\\le$ 它、平均又 $=$ 它 —— 只能处处相等，极值在边界。',
    ],
    pauseAtSegments: [0, 1, 2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 540,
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
        title: '平均值公式',
        body: '调和函数在一点的值，等于它沿任意圆周的平均值。',
        formula: 'u(x_0)=\\frac{1}{2\\pi}\\int_0^{2\\pi}u(x_0+R\\cos\\theta,\\,x_0+R\\sin\\theta)\\,d\\theta',
      });

      rSlider = slider(host, {
        label: '圆半径 R',
        min: 0.1,
        max: 0.85,
        step: 0.01,
        value: userR,
        format: (v) => v.toFixed(2),
        onInput: (v) => {
          userR = v;
          if (ctx.progress < T_ENDS[1]) ctx.setProgress(T_ENDS[1]);
          draw(lastT);
        },
      });

      readAvg = readout(host, { label: '圆周平均', value: '—' });
      readCenter = readout(host, { label: '圆心值 u(x₀)', value: '—' });
      readExt = readout(host, { label: '圆周极值', value: '—' });

      hint(host, '平均值 $\\equiv$ 圆心值，与半径无关 —— 这就是「调和」的等价刻画之一。');
    },
    update(t) {
      lastT = t;
      ctxRef?.setPanelColumns(1);
      draw(t);
    },
  });
}
