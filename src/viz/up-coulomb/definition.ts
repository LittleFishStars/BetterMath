/**
 * 库仑定律与电场
 *
 * 第一节（交互）：两个点电荷的库仑力 F=kq₁q₂/r² 随 r 按平方反比衰减；
 *   拖 r 与 q，曲线上的工作点跟着走，并读出该处电场 E=F/q₀。
 * 第二节（播放）：电场线从正电荷发出、终止于负电荷。
 *   沿电场方向 E 数值积分得到每根线；播放时它们从正电荷逐渐「长」出来。
 *
 * 幕1：只有正负两个电荷。
 * 幕2：电场线从正电荷发出 —— 线上每点切线方向就是 E 的方向。
 * 幕3：线终止于负电荷，疏密表达场强大小。
 */
import { fmt, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import type { Charge } from './math';
import { coulombForce, fieldLines, fieldStrength } from './math';

const MICRO = 1e-6;

export function createViz(): VizDefinition {
  // ── 第一节：库仑定律 ──
  let plotForce: Plot | null = null;
  let q1 = 2; // μC
  let q2 = 2; // μC
  let rNow = 0.5; // m
  let opposite = false; // 异号相吸
  let outF: ReturnType<typeof readout> | null = null;
  let outE: ReturnType<typeof readout> | null = null;
  let outRel: ReturnType<typeof readout> | null = null;

  const drawForce = (): void => {
    const p = plotForce;
    if (!p) return;
    const R_MIN = 0.3;
    const R_MAX = 2;
    const fAt = (r: number): number =>
      coulombForce(q1 * MICRO, q2 * MICRO, r);
    const fMax = fAt(R_MIN) * 1.12;
    p.setDomain([R_MIN, R_MAX], [0, fMax]);
    p.clear();
    p.axes({ xLabel: 'r (m)', yLabel: 'F (N)' });

    // 平方反比曲线
    p.curve(fAt, { from: R_MIN, to: R_MAX, width: 3 });

    // 当前工作点
    const f = fAt(rNow);
    p.segment([rNow, 0], [rNow, f], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });
    p.dot(rNow, f, { r: 6, fill: 'var(--bm-accent)' });
    p.text(
      Math.min(rNow + 0.08, R_MAX - 0.5),
      f + fMax * 0.05,
      `F=${fmt(f, 3)}N`,
      { size: 12, color: 'var(--bm-fg-strong)' },
    );

    // 距离加倍 → 力变 1/4 的对照竖线
    const r2 = rNow * 2;
    if (r2 <= R_MAX) {
      p.dot(r2, fAt(r2), { r: 4, fill: 'var(--bm-chart-dot)' });
      p.text(r2, fAt(r2) + fMax * 0.05, '¼F', { size: 11, color: 'var(--bm-fg-muted)' });
    }

    outF?.set(`${fmt(f, 3)} N`);
    outE?.set(`${fieldStrength(q1 * MICRO, rNow).toExponential(2).replace('e+', 'e')} N/C`);
    outRel?.set(opposite ? '相吸（异号）' : '相斥（同号）');
  };

  // ── 第二节：电场线 ──
  let plotField: Plot | null = null;
  let gap = 1.2;
  let lastT = 0;
  let cacheKey = '';
  let cachedLines: Array<Array<readonly [number, number]>> = [];

  const linesFor = (d: number): Array<Array<readonly [number, number]>> => {
    const key = d.toFixed(3);
    if (key !== cacheKey) {
      const charges: Charge[] = [
        { x: -d, y: 0, q: 1 },
        { x: d, y: 0, q: -1 },
      ];
      cachedLines = fieldLines(charges, 12);
      cacheKey = key;
    }
    return cachedLines;
  };

  const drawField = (t: number): void => {
    const p = plotField;
    if (!p) return;
    p.setDomain([-5, 5], [-4, 4]);
    p.clear();
    const d = gap;

    // 电场线：随 t 从正电荷「生长」
    const lines = linesFor(d);
    const growth = t < 0.32 ? 0 : smoothstep(0.32, 0.72, t);
    for (const line of lines) {
      const k = Math.max(2, Math.round(growth * line.length));
      if (k >= 2) {
        p.curve(line.slice(0, k), {
          color: 'var(--bm-chart-line)',
          width: 1.6,
          opacity: 0.82,
        });
      }
    }

    // 两个电荷
    p.circle(-d, 0, 0.24, { fill: 'var(--bm-accent)', stroke: 'none', width: 1 });
    p.circle(d, 0, 0.24, { fill: 'var(--bm-chart-dot)', stroke: 'none', width: 1 });
    p.text(-d, 0.05, '+', { size: 16, color: 'var(--bm-white)' });
    p.text(d, 0.05, '−', { size: 16, color: 'var(--bm-white)' });
    if (t > 0.72) {
      p.text(-d, -0.55, '正电荷：发出', { size: 12, color: 'var(--bm-fg-strong)' });
      p.text(d, -0.55, '负电荷：终止', { size: 12, color: 'var(--bm-fg-strong)' });
    }
  };

  return lesson(
    {
      title: '一、力随距离平方反比',
      intro: '把电荷靠近十倍，力不是十倍而是一百倍：这就是平方反比。',
      columns: 1,
      mountFigure(host) {
        plotForce = new Plot(host, {
          width: 720,
          height: 440,
          xDomain: [0.3, 2],
          yDomain: [0, 0.8],
        });
        drawForce();
      },
      mountPanel(host) {
        slider(host, {
          label: '距离 r',
          min: 0.3,
          max: 2,
          step: 0.01,
          value: rNow,
          format: (v) => `${fmt(v, 2)} m`,
          onInput: (value) => {
            rNow = value;
            drawForce();
          },
        });
        slider(host, {
          label: '电荷 q₁',
          min: 0.5,
          max: 5,
          step: 0.1,
          value: q1,
          format: (v) => `${fmt(v, 1)} μC`,
          onInput: (value) => {
            q1 = value;
            drawForce();
          },
        });
        slider(host, {
          label: '电荷 q₂',
          min: 0.5,
          max: 5,
          step: 0.1,
          value: q2,
          format: (v) => `${fmt(v, 1)} μC`,
          onInput: (value) => {
            q2 = value;
            drawForce();
          },
        });
        toggle(host, {
          label: '异号（相吸）',
          value: opposite,
          onChange: (value) => {
            opposite = value;
            drawForce();
          },
        });
        outF = readout(host, { label: '库仑力 F' });
        outE = readout(host, { label: '该处电场 E' });
        outRel = readout(host, { label: '相互作用' });
        hint(host, 'q=2μC、r=0.5m 时 F≈0.144N；r 加倍，F 变 ¼。');
        card(host, { title: '库仑定律', formula: 'F=k\\frac{q_1q_2}{r^2} \\qquad E=\\frac{F}{q}' });
        drawForce();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
      captions: ['$F=k\\frac{q_1q_2}{r^2}$：距离翻倍，力降到四分之一。'],
    },
    {
      title: '二、电场线从正电荷发出',
      intro: '电场线不是画上去的：沿着每一点电场的方向一步步走，就走出了它。',
      seconds: [2.4, 3.2, 2.4],
      captions: [
        '一对正负电荷：电场线将从正电荷发出，终止于负电荷。',
        '线上每一点的切线方向就是该点电场 $\\vec{E}$ 的方向。',
        '电场线从正电荷发出、进入负电荷，疏密表示场强大小。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotField = new Plot(host, {
          width: 720,
          height: 440,
          xDomain: [-5, 5],
          yDomain: [-4, 4],
          equal: true,
        });
        drawField(0);
      },
      mountPanel(host, ctx) {
        slider(host, {
          label: '电荷间距 2d',
          min: 0.6,
          max: 3,
          step: 0.1,
          value: gap * 2,
          format: (v) => `${fmt(v, 1)}`,
          onInput: (value) => {
            gap = value / 2;
            drawField(lastT);
          },
        });
        card(host, {
          title: '电场强度',
          body: '点电荷的场 $E=k\\frac{q}{r^2}$，方向沿径向：正电荷向外、负电荷向内。',
        });
        drawField(ctx.progress);
      },
      update(t) {
        lastT = t;
        drawField(t);
      },
    },
  );
}