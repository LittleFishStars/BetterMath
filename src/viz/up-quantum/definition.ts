/**
 * 量子初步与光电效应
 *
 * 第一节：一个光子的能量 hν 先付逸出功 W，剩下的成为电子动能；
 *         若 hν<W，无论光多强都没有光电子。
 * 第二节：K_max 对 ν 是直线，与横轴的交点就是截止频率 ν0=W/h。
 */
import { fmt, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import {
  EXAMPLE,
  PLANCK,
  maxKinetic,
  photonEnergy,
  thresholdFrequency,
} from './math';

export function createViz(): VizDefinition {
  // ── 第一节：能量账本 ──
  let plotEnergy: Plot | null = null;
  let nu: number = EXAMPLE.nu;
  const work = EXAMPLE.work;
  let lastT = 0;
  let outE: ReturnType<typeof readout> | null = null;
  let outK: ReturnType<typeof readout> | null = null;

  const drawEnergy = (t: number): void => {
    const p = plotEnergy;
    if (!p) return;
    const E = photonEnergy(nu);
    const K = maxKinetic(nu, work);
    const deficit = Math.max(0, work - E);
    const grow = smoothstep(0, 1, t);

    p.setDomain([0, 7], [0, 3.4]);
    p.clear();
    p.axes({ xLabel: '能量 (eV)', yLabel: '光子 → 电子', grid: false, labels: false });

    // 金属表面
    p.rect(1.25, 0.6, 0.18, 1.6, { fill: 'var(--bm-chart-fill)', rx: 6 });
    p.text(1.34, 2.45, '金属', { size: 12, color: 'var(--bm-fg-muted)' });

    // 入射光子
    p.arrow([0.2, 2.95], [0.2 + grow * 1.0, 2.95], { label: 'hν', width: 2.4 });

    // 能量条：逸出功 + 动能；不足的部分用暖色标出
    p.rect(2, 2.15, work, 0.5, { fill: 'var(--bm-chart-fill)', rx: 4 });
    if (K > 1e-9) {
      p.rect(2 + work, 2.15, K, 0.5, { fill: 'var(--bm-accent)', rx: 4 });
      p.text(2 + work + K / 2, 1.88, `K=${fmt(K, 2)}`, { size: 12, color: 'var(--bm-fg-strong)' });
    }
    if (deficit > 1e-9) {
      p.rect(2 + E, 2.15, deficit, 0.5, { fill: 'var(--bm-chart-gap)', rx: 4 });
      p.text(2 + E + deficit / 2, 1.88, '不够逸出', { size: 11, color: 'var(--bm-status-warning)' });
    }
    p.text(2 + work / 2, 2.82, `W=${fmt(work, 2)} eV`, { size: 12, color: 'var(--bm-fg-muted)' });
    p.text(2 + E, 2.82, `hν=${fmt(E, 2)} eV`, { anchor: 'middle', size: 12, color: 'var(--bm-fg-strong)' });

    // 光电子：有剩余能量才飞出
    if (K > 1e-9) {
      const ex = 1.34 + Math.min(4.8, K * 1.6) * grow;
      p.arrow([1.34, 1.15], [ex, 1.15 + 0.12 * K * grow], { label: 'e⁻', width: 2.4 });
    } else {
      p.text(2.1, 1.15, '没有光电子逸出', { anchor: 'start', size: 13, color: 'var(--bm-fg-default)' });
    }

    outE?.set(`${fmt(E, 2)} eV`);
    outK?.set(`${fmt(K, 2)} eV`);
  };

  // ── 第二节：截止频率 ──
  let plotCurve: Plot | null = null;
  let nu2: number = EXAMPLE.nu;
  let work2: number = EXAMPLE.work;
  let outNu0: ReturnType<typeof readout> | null = null;
  let outK2: ReturnType<typeof readout> | null = null;

  const drawCurve = (): void => {
    const p = plotCurve;
    if (!p) return;
    const nu0 = thresholdFrequency(work2);
    const K = maxKinetic(nu2, work2);
    const kMax = PLANCK * EXAMPLE.nuMax - work2;

    p.setDomain([EXAMPLE.nuMin, EXAMPLE.nuMax], [0, 5]);
    p.clear();
    p.axes({ xLabel: 'ν（10¹⁵ Hz）', yLabel: 'K_max (eV)' });

    p.segment([EXAMPLE.nuMin, 0], [nu0, 0], { color: 'var(--bm-chart-outline)', width: 2.4 });
    p.segment([nu0, 0], [EXAMPLE.nuMax, kMax], { color: 'var(--bm-chart-line)', width: 3 });
    p.segment([nu0, 0], [nu0, 4.7], { color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 5' });
    p.dot(nu0, 0, { r: 6, fill: 'var(--bm-accent)', label: 'ν₀', labelAt: 'bottom' });

    p.segment([nu2, 0], [nu2, K], { color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 5' });
    p.dot(nu2, K, { r: 6, fill: 'var(--bm-accent)' });
    p.text(nu2 + 0.04, K + 0.28, `K=${fmt(K, 2)}`, { size: 12, color: 'var(--bm-fg-strong)' });

    outNu0?.set(`${fmt(nu0, 3)} ×10¹⁵ Hz`);
    outK2?.set(`${fmt(K, 2)} eV`);
  };

  return lesson(
    {
      title: '一、光子能量去哪了',
      intro: '一个光子把整份能量交给一个电子：先付逸出功，剩下的才是动能。',
      seconds: [2.6, 3.4, 3.0],
      captions: [
        '光子带来一份能量 $E=h\\nu$。',
        '先花掉逸出功 $W$，余下变成动能。',
        '若 $h\\nu<W$，再亮也打不出电子。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotEnergy = new Plot(host, { width: 760, height: 460, xDomain: [0, 7], yDomain: [0, 3.4] });
        drawEnergy(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '频率 ν（10¹⁵ Hz）',
          min: EXAMPLE.nuMin,
          max: EXAMPLE.nuMax,
          step: 0.01,
          value: nu,
          format: (v) => fmt(v, 2),
          onInput: (value) => {
            nu = value;
            drawEnergy(lastT);
          },
        });
        outE = readout(host, { label: '光子能量 hν' });
        outK = readout(host, { label: '最大初动能 K' });
        hint(host, 'W=2.3 eV（钠）；ν=0.9×10¹⁵ Hz 时 E≈3.72 eV，K≈1.42 eV。');
        card(host, { title: '爱因斯坦方程', formula: 'K_{\\max}=h\\nu-W' });
      },
      update(t) {
        lastT = t;
        drawEnergy(t);
      },
    },
    {
      title: '二、截止频率',
      intro: '把动能对频率画出来：直线与横轴的交点，就是能打出电子的最低频率。',
      columns: 1,
      mountFigure(host) {
        plotCurve = new Plot(host, { width: 760, height: 460, xDomain: [EXAMPLE.nuMin, EXAMPLE.nuMax], yDomain: [0, 5] });
        drawCurve();
      },
      mountPanel(host) {
        slider(host, {
          label: '频率 ν（10¹⁵ Hz）',
          min: EXAMPLE.nuMin,
          max: EXAMPLE.nuMax,
          step: 0.01,
          value: nu2,
          format: (v) => fmt(v, 2),
          onInput: (value) => {
            nu2 = value;
            drawCurve();
          },
        });
        slider(host, {
          label: '逸出功 W (eV)',
          min: EXAMPLE.workMin,
          max: EXAMPLE.workMax,
          step: 0.05,
          value: work2,
          format: (v) => fmt(v, 2),
          onInput: (value) => {
            work2 = value;
            drawCurve();
          },
        });
        outNu0 = readout(host, { label: '截止频率 ν₀' });
        outK2 = readout(host, { label: '此刻最大动能' });
        hint(host, '增大逸出功，整条直线右移：需要更高的频率才能打出电子。');
        card(host, { title: '截止频率', formula: '\\nu_0=\\frac{W}{h}' });
      },
      update() {
        // 无时间轴：滑杆驱动
      },
      captions: ['$K_{\\max}=h\\nu-W$，横轴截距就是截止频率 $\\nu_0=W/h$。'],
    },
  );
}
