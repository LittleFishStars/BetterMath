/**
 * 椭圆标准方程与性质：焦点、准线、离心率。
 *
 * 两节：
 *   一、拖 a 与 b/a：画椭圆，标出焦点 (±c,0) 与准线 x=±a/e，读数看 c²=a²−b²、e=c/a（无时间轴，交互）。
 *   二、拖点 P 沿椭圆转一圈：两条焦半径 PF₁、PF₂ 一起变化，但和恒为 2a；
 *       对准线的距离比也恒等于 e（无时间轴，交互）。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { Point } from '../kit/plot';
import {
  directrixX,
  eccentricity,
  focalDistance,
  focalRadii,
  foci,
  focusDirectrixRatio,
  pointAt,
} from './math';

/** 取一圈采样点画椭圆曲线 */
function ellipsePoints(a: number, b: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= 240; i += 1) {
    const theta = (i / 240) * Math.PI * 2;
    pts.push(pointAt(a, b, theta));
  }
  return pts;
}

/** 在 Plot 上画椭圆骨架、焦点与准线 */
function drawSkeleton(plot: Plot, a: number, b: number, showDirectrix: boolean): void {
  plot.clear();
  plot.axes({ xLabel: 'x', yLabel: 'y' });
  plot.curve(ellipsePoints(a, b), { color: 'var(--bm-chart-line)', width: 2.8 });

  const [f1, f2] = foci(a, b);
  plot.dot(f1[0], f1[1], { r: 4.5, fill: 'var(--bm-chart-dot)', label: 'F₁', labelAt: 'bottom' });
  plot.dot(f2[0], f2[1], { r: 4.5, fill: 'var(--bm-chart-dot)', label: 'F₂', labelAt: 'bottom' });

  if (showDirectrix) {
    const dx = directrixX(a, b);
    for (const sign of [-1, 1]) {
      plot.segment([sign * dx, -4], [sign * dx, 4], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '5 5',
      });
    }
  }
}

export function createViz() {
  // ── 第一节：a、b 决定形状 ────────────────────────
  let plotOne: Plot | null = null;
  let a1 = 3.6;
  let ratio1 = 0.7;
  let outC: ReturnType<typeof readout> | null = null;
  let outE: ReturnType<typeof readout> | null = null;
  let outDir: ReturnType<typeof readout> | null = null;

  const drawOne = (): void => {
    const p = plotOne;
    if (!p) return;
    const a = a1;
    const b = a1 * ratio1;
    p.setDomain([-7.5, 7.5], [-4.4, 4.4]);
    drawSkeleton(p, a, b, true);
    p.text(-7, 4.0, `x²/${fmt(a, 1)}² + y²/${fmt(b, 2)}² = 1`, {
      size: 13,
      color: 'var(--bm-fg-strong)',
      anchor: 'start',
    });
    outC?.set(fmt(focalDistance(a, b), 2));
    outE?.set(fmt(eccentricity(a, b), 3));
    const dx = directrixX(a, b);
    outDir?.set(Number.isFinite(dx) ? `±${fmt(dx, 2)}` : '—');
  };

  // ── 第二节：点 P 沿椭圆走 ────────────────────────
  let plotTwo: Plot | null = null;
  const A2 = 3;
  const B2 = 2.1;
  let theta2 = 0.9;
  let outR1: ReturnType<typeof readout> | null = null;
  let outR2: ReturnType<typeof readout> | null = null;
  let outSum: ReturnType<typeof readout> | null = null;
  let outRatio: ReturnType<typeof readout> | null = null;

  const drawTwo = (): void => {
    const p = plotTwo;
    if (!p) return;
    p.setDomain([-5.5, 5.5], [-3.2, 3.2]);
    drawSkeleton(p, A2, B2, true);

    const [x, y] = pointAt(A2, B2, theta2);
    const [f1, f2] = foci(A2, B2);
    const [r1, r2] = focalRadii(A2, B2, theta2);
    plotSegment(p, f1, [x, y], 'var(--bm-chart-line)', 2.2);
    plotSegment(p, f2, [x, y], 'var(--bm-chart-line)', 2.2);
    p.dot(x, y, { r: 5.5, fill: 'var(--bm-chart-dot)', label: 'P', labelAt: 'top' });

    // 到右准线的水平垂足，标出 r2 / d = e
    const dx = directrixX(A2, B2);
    p.segment([x, y], [dx, y], { color: 'var(--bm-chart-outline)', width: 1.2, dash: '3 4' });
    p.dot(dx, y, { r: 3, fill: 'var(--bm-chart-outline)' });

    outR1?.set(fmt(r1, 3));
    outR2?.set(fmt(r2, 3));
    outSum?.set(`${fmt(r1 + r2, 3)} = 2a = ${2 * A2}`);
    outRatio?.set(`${fmt(focusDirectrixRatio(A2, B2, theta2), 3)} = e`);
  };

  return lesson(
    {
      title: '一、a、b 定形状，c 定焦点',
      intro: '椭圆 x²/a²+y²/b²=1 里，c²=a²−b² 给出焦点 (±c,0)，离心率 e=c/a，准线是 x=±a/e。',
      captions: ['拖 a 与 b/a：越扁（b/a 越小），焦点越靠边、准线越远。'],
      columns: 1,
      mountFigure(host) {
        plotOne = new Plot(host, { width: 720, height: 440, equal: true });
        drawOne();
      },
      mountPanel(host) {
        slider(host, {
          label: '长半轴 a',
          min: 2,
          max: 4,
          step: 0.1,
          value: a1,
          format: (v) => v.toFixed(1),
          onInput: (v) => {
            a1 = v;
            drawOne();
          },
        });
        slider(host, {
          label: '扁平比 b/a',
          min: 0.3,
          max: 0.8,
          step: 0.01,
          value: ratio1,
          format: (v) => v.toFixed(2),
          onInput: (v) => {
            ratio1 = v;
            drawOne();
          },
        });
        outC = readout(host, { label: '焦半距 c = √(a²−b²)' });
        outE = readout(host, { label: '离心率 e = c/a' });
        outDir = readout(host, { label: '准线 x = ±a/e' });
        hint(host, '$c^2=a^2-b^2$，$e=c/a$，$0<e<1$。');
        drawOne();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
    {
      title: '二、动点 P：两段焦半径之和不变',
      intro: '让 P 沿椭圆走一圈，PF₁ 与 PF₂ 一长一短地变，但两段之和始终等于 2a。',
      captions: ['拖 θ 让 P 绕椭圆：PF₁+PF₂ 恒为 2a，到准线的距离比恒为 e。'],
      columns: 1,
      mountFigure(host) {
        plotTwo = new Plot(host, { width: 720, height: 440, equal: true });
        drawTwo();
      },
      mountPanel(host) {
        slider(host, {
          label: '点 P 的角度 θ',
          min: 0,
          max: Math.PI * 2,
          step: 0.02,
          value: theta2,
          format: (v) => `${v.toFixed(2)} rad`,
          onInput: (v) => {
            theta2 = v;
            drawTwo();
          },
        });
        outR1 = readout(host, { label: '|PF₁|' });
        outR2 = readout(host, { label: '|PF₂|' });
        outSum = readout(host, { label: '两焦半径之和' });
        outRatio = readout(host, { label: '到准线的距离比' });
        hint(host, '$|PF_1|+|PF_2|=2a$；点到焦点与到准线距离之比为 $e$。');
        drawTwo();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}

/** 在 Plot 上画一条世界坐标线段 */
function plotSegment(plot: Plot, a: Point, b: Point, color: string, width: number): void {
  plot.segment(a, b, { color, width });
}