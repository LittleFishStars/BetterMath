/**
 * 几何光学成像
 *
 * 第一节：平行光过焦点、物顶两条特殊光线交于像点，读出薄透镜公式。
 * 第二节：拖动物距，像距与放大率随之连续变化；u=2f 时等大倒立。
 */
import { fmt, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import {
  EXAMPLE,
  centralHeight,
  imageDistance,
  magnification,
  refractedHeight,
} from './math';

export function createViz(): VizDefinition {
  const F = EXAMPLE.f;
  const H = EXAMPLE.height;

  const setup = (p: Plot): void => {
    p.setDomain([-8, 8], [-3.6, 3.6]);
    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });
    // 透镜：只用填充色阶，不画边框
    p.rect(-0.1, -3, 0.2, 6, { fill: 'var(--bm-chart-fill)', rx: 6 });
    p.dot(-F, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
    p.dot(F, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
    p.text(-F, 0.3, 'F', { size: 12, color: 'var(--bm-fg-muted)' });
    p.text(F, 0.3, 'F', { size: 12, color: 'var(--bm-fg-muted)' });
    p.segment([-2 * F, -2.9], [-2 * F, 2.9], { color: 'var(--bm-chart-outline)', width: 1, dash: '4 6' });
    p.segment([2 * F, -2.9], [2 * F, 2.9], { color: 'var(--bm-chart-outline)', width: 1, dash: '4 6' });
    p.text(-2 * F, 3.1, '2F', { size: 12, color: 'var(--bm-fg-muted)' });
    p.text(2 * F, 3.1, '2F', { size: 12, color: 'var(--bm-fg-muted)' });
  };

  // ── 第一节：光线的走向 ──
  let plotIntro: Plot | null = null;

  const drawIntro = (t: number, index: number): void => {
    const p = plotIntro;
    if (!p) return;
    setup(p);
    const grow = smoothstep(0, 1, t);

    // 三条平行光经透镜后都穿过右焦点
    for (const h of [1.5, 0.75, 0.25]) {
      const inEnd = -6 + 6 * grow;
      p.segment([-6, h], [inEnd, h], { color: 'var(--bm-chart-line)', width: 2 });
      const outEnd = 6 * grow;
      p.segment([0, h], [outEnd, refractedHeight(F, h, outEnd)], {
        color: 'var(--bm-chart-line)', width: 2,
      });
    }

    if (index >= 1) {
      const u = 6;
      const v = imageDistance(F, u);
      const yi = H * magnification(F, u);
      p.arrow([-u, 0], [-u, H], { width: 3, head: 12, color: 'var(--bm-accent)' });
      p.text(-u, H + 0.32, '物', { size: 12, color: 'var(--bm-fg-strong)' });

      const g = Math.max(grow, 0.35);
      const reach = u * g;
      p.segment([-u, H], [-u + reach, H], { color: 'var(--bm-chart-line)', width: 2.4 });
      const after = v * g;
      p.segment([0, H], [after, refractedHeight(F, H, after)], { color: 'var(--bm-chart-line)', width: 2.4 });
      p.segment([-u, H], [-u + (u + v) * g, centralHeight(u, H, -u + (u + v) * g)], {
        color: 'var(--bm-chart-outline)', width: 2, dash: '5 5',
      });
      if (index >= 2) {
        p.arrow([v, 0], [v, yi], { width: 3, head: 12, color: 'var(--bm-accent)' });
        p.dot(v, yi, { r: 5, fill: 'var(--bm-accent)' });
        p.text(v, yi - 0.36, '像', { size: 12, color: 'var(--bm-fg-strong)' });
      }
    }
  };

  // ── 第二节：物距决定像距 ──
  let plotLens: Plot | null = null;
  let u: number = EXAMPLE.u;
  let lastT = 0;
  let outV: ReturnType<typeof readout> | null = null;
  let outM: ReturnType<typeof readout> | null = null;

  const drawLens = (t: number): void => {
    const p = plotLens;
    if (!p) return;
    setup(p);
    const v = imageDistance(F, u);
    const m = magnification(F, u);
    const yi = H * m;
    const grow = smoothstep(0.05, 0.9, t);

    p.arrow([-u, 0], [-u, H], { width: 3, head: 12, color: 'var(--bm-accent)' });
    p.text(-u, H + 0.32, '物', { size: 12, color: 'var(--bm-fg-strong)' });
    p.arrow([v, 0], [v, yi], { width: 3, head: 12, color: 'var(--bm-accent)' });
    p.dot(v, yi, { r: 5, fill: 'var(--bm-accent)' });
    p.text(v, yi - 0.36, '像', { size: 12, color: 'var(--bm-fg-strong)' });

    // 平行主轴 → 过焦点；过光心 → 不偏折
    p.segment([-u, H], [-u + u * grow, H], { color: 'var(--bm-chart-line)', width: 2.2 });
    p.segment([0, H], [v * grow, refractedHeight(F, H, v * grow)], {
      color: 'var(--bm-chart-line)', width: 2.2,
    });
    p.segment([-u, H], [-u + (u + v) * grow, centralHeight(u, H, -u + (u + v) * grow)], {
      color: 'var(--bm-chart-outline)', width: 2, dash: '5 5',
    });

    outV?.set(`${fmt(v, 2)}`);
    outM?.set(`${fmt(m, 2)}`);
  };

  return lesson(
    {
      title: '一、透镜怎样折光',
      intro: '不用背公式：先把两条特殊光线的交点找出来，公式自然浮现。',
      seconds: [2.6, 3.4, 2.8],
      captions: [
        '平行主轴的光，经透镜后都通过焦点 $F$。',
        '物顶的两条特殊光线，交于同一点。',
        '这个交点就是像：薄透镜 $\\frac1f=\\frac1u+\\frac1v$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotIntro = new Plot(host, { width: 760, height: 460, xDomain: [-8, 8], yDomain: [-3.6, 3.6] });
        drawIntro(0, 0);
      },
      mountPanel(host) {
        hint(host, '焦距 f=2；平行光过焦点，过光心的光不偏折。');
        card(host, { title: '薄透镜公式', formula: '\\frac{1}{f}=\\frac{1}{u}+\\frac{1}{v}' });
      },
      update(t, phase) {
        drawIntro(t, phase.index);
      },
    },
    {
      title: '二、物距与像距',
      intro: '把物体移近透镜，像会退得更远、变得更大：两个量由同一条公式绑在一起。',
      seconds: [3.0, 3.2, 2.8],
      captions: [
        '$u>f$ 时成倒立实像：$v=\\frac{fu}{u-f}$。',
        '物体靠近焦点，像退得更远、放大率变大。',
        '$u=2f$ 时 $v=2f$，像与物等大倒立。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotLens = new Plot(host, { width: 760, height: 460, xDomain: [-8, 8], yDomain: [-3.6, 3.6] });
        drawLens(0);
      },
      mountPanel(host, ctx) {
        slider(host, {
          label: '物距 u（f=2）',
          min: EXAMPLE.uMin,
          max: EXAMPLE.uMax,
          step: 0.02,
          value: u,
          format: (v) => fmt(v, 2),
          onInput: (value) => {
            u = value;
            drawLens(lastT);
            ctx.setProgress(ctx.progress);
          },
        });
        outV = readout(host, { label: '像距 v', hint: '由 1/f=1/u+1/v 算出' });
        outM = readout(host, { label: '放大率 m', hint: '负号表示倒立' });
        hint(host, 'u=6 时 v=3、m=−0.5；u=4 时 v=4、m=−1。');
      },
      update(t) {
        lastT = t;
        drawLens(t);
      },
    },
  );
}
