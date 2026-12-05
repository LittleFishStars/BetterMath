/**
 * 质点运动学
 *
 * 一条匀变速运动串起三个量：
 *   位置 x(t) →（切线斜率）→ 速度 v(t) →（变化率）→ 加速度 a
 * 播放时质点沿 x(t) 曲线前进，图上用切线长短表达每一刻的速度。
 *
 * 一、位置：x(t)=x0+v0·t+½·a·t²，抛物线。
 * 二、速度：v=dx/dt，是 x(t) 的切线斜率；切线越陡 v 越大。
 * 三、加速度：a=dv/dt，x(t) 的「弯」的程度；a<0 抛物线向下弯。
 * 滑块可改初速 v0 与加速度 a，拖时间轴看任意时刻的三者关系。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import { EXAMPLE, position, positionRange, velocity } from './math';

export function createViz(): VizDefinition {
  let plot: Plot | null = null;

  // 用户可调参数（默认值即数学验证过的例子）
  let v0: number = EXAMPLE.v0;
  let a: number = EXAMPLE.a;
  const x0 = EXAMPLE.x0;

  // 当前演示时刻对应的内部进度（由外壳 update 驱动）
  let demoAt = 1; // [0,1] 内，0=t0 1=tMax

  // 读数
  let outT: ReturnType<typeof readout> | null = null;
  let outX: ReturnType<typeof readout> | null = null;
  let outV: ReturnType<typeof readout> | null = null;
  let outA: ReturnType<typeof readout> | null = null;

  const tMax = EXAMPLE.tMax;
  const currentT = (): number => demoAt * tMax;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    const td = currentT();
    const [xMin, xMax] = positionRange(x0, v0, a, tMax);
    const pad = (xMax - xMin || 1) * 0.15;
    p.setDomain([0, tMax], [xMin - pad, xMax + pad]);
    p.clear();
    p.axes({ xLabel: 't (s)', yLabel: 'x (m)' });

    // x(t) 曲线
    p.curve(
      (tt) => position(x0, v0, a, tt),
      { from: 0, to: tMax, width: 3 },
    );

    // 已走过的轨迹用一种更实的底色（t 轴为基线）
    if (td > 1e-6) {
      p.area(
        (tt) => position(x0, v0, a, tt),
        { baseline: 0, from: 0, to: td, fill: 'var(--bm-chart-area)', opacity: 0.85 },
      );
    }

    // 当前时刻的质点
    const xd = position(x0, v0, a, td);
    const vd = velocity(v0, a, td);
    p.dot(td, xd, { r: 6, fill: 'var(--bm-accent)' });
    p.text(td, xd + 0.5, `t=${fmt(td, 1)}s`, { size: 12, color: 'var(--bm-fg-strong)' });

    // 幕 2/3：过 (td, xd) 斜率 = v 的世界坐标切线
    const showTangent = t > 0.42;
    if (showTangent) {
      const half = 0.85;
      p.segment([td - half, xd - vd * half], [td + half, xd + vd * half], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        dash: '6 5',
      });
      p.text(td + 0.3, xd + (vd >= 0 ? 1.2 : -1.9), `v=${fmt(vd, 2)} m/s`, {
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    outT?.set(`${fmt(td, 2)} s`);
    outX?.set(`${fmt(xd, 2)} m`);
    outV?.set(`${fmt(vd, 2)} m/s`);
    outA?.set(`${fmt(a, 2)} m/s²`);
  };

  return lesson({
    title: '一、位置 → 速度 → 加速度',
    intro: '把「变速」写成一条抛物线：位置变了多少、变化得多快、变化率动不动。',
    seconds: [2.8, 3.2, 3.0],
    captions: [
      '位置 $x(t)=x_0+v_0t+\\tfrac12 at^2$，质点沿抛物线前进。',
      '速度 $v=\\tfrac{dx}{dt}$ 是曲线的切线斜率：切线越陡，此刻越快。',
      '加速度 $a=\\tfrac{dv}{dt}$ 是斜率的斜率：$a<0$ 抛物线向下弯。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, { width: 720, height: 440, xDomain: [0, tMax], yDomain: [0, 10] });
      draw(0);
    },
    mountPanel(host, ctx) {
      slider(host, {
        label: '初速度 v₀',
        min: -5,
        max: 6,
        step: 0.1,
        value: v0,
        format: (v) => `${fmt(v, 1)} m/s`,
        onInput: (value) => {
          v0 = value;
          draw(ctx.progress);
        },
      });
      slider(host, {
        label: '加速度 a',
        min: -2,
        max: 2,
        step: 0.1,
        value: a,
        format: (v) => `${fmt(v, 1)} m/s²`,
        onInput: (value) => {
          a = value;
          draw(ctx.progress);
        },
      });
      outT = readout(host, { label: '时刻 t' });
      outX = readout(host, { label: '位置 x' });
      outV = readout(host, { label: '速度 v' });
      outA = readout(host, { label: '加速度 a' });
      hint(host, 'v0=4、a=−1 时：t=4 速度减到 0，t=6 掉头回到 x=7。');
      card(host, {
        title: '匀变速公式',
        formula: 'x=x_0+v_0t+\\tfrac12at^2 \\qquad v=v_0+at',
      });
      draw(ctx.progress);
    },
    update(t) {
      demoAt = t;
      draw(t);
    },
  });
}