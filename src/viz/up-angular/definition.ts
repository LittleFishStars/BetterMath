/**
 * 角动量与转动
 *
 * 俯视圆盘：在半径 r 处施加切向力 F，力矩 τ=rF（矢量积，右手定则指向盘外）。
 * 圆盘绕中心轴转动：I=½mR²，α=τ/I；角速度 ω=αt，角动量 L=Iω。
 * 播放时辐条随 φ=½αt² 加速旋转，力臂与力矢量始终可见。
 *
 * 幕1：力矩 τ=r×F —— 力臂越长、力越大，力矩越大。
 * 幕2：τ=Iα —— 同样力矩，I 越大转得越慢。
 * 幕3：L=Iω —— 转得越快、转动惯量越大，角动量越大。
 * 滑块调 F、力臂 r、质量 m，看四量联动。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import {
  angle,
  angularAccel,
  angularMomentum,
  angularVelocity,
  inertiaDisk,
  torque,
} from './math';

const R = 0.5; // 圆盘物理半径（m），固定
const RV = R * 10; // 视觉半径（世界单位）
const TV = 2; // 播放总时长（秒）

export function createViz(): VizDefinition {
  let plot: Plot | null = null;

  let F = 4;
  let r = 0.4;
  let mass = 2;
  let outTau: ReturnType<typeof readout> | null = null;
  let outI: ReturnType<typeof readout> | null = null;
  let outAlpha: ReturnType<typeof readout> | null = null;
  let outOmega: ReturnType<typeof readout> | null = null;
  let outL: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    const I = inertiaDisk(mass, R);
    const tau = torque(r, F);
    const alpha = angularAccel(tau, I);
    const time = t * TV;
    const omega = angularVelocity(alpha, time);
    const phi = angle(alpha, time);
    const L = angularMomentum(I, omega);

    p.clear();
    // 俯视盘：不画坐标轴，等比例
    // 圆盘本体
    p.circle(0, 0, RV, { fill: 'var(--bm-chart-area)', stroke: 'var(--bm-chart-line)', width: 2 });

    // 辐条：随 φ 加速旋转
    const spokes = 6;
    for (let i = 0; i < spokes; i += 1) {
      const a = phi + (i * 2 * Math.PI) / spokes;
      p.segment([0, 0], [RV * Math.cos(a), RV * Math.sin(a)], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        opacity: 0.7,
      });
    }

    // 力臂（从圆心到作用点的半径虚线，始终固定在右侧）
    const rV = r * 10;
    p.segment([0, 0], [rV, 0], { color: 'var(--bm-chart-axis)', width: 1.4, dash: '4 4' });
    p.text(rV / 2, -0.45, `r=${fmt(r, 2)}m`, { size: 12, color: 'var(--bm-fg-muted)' });

    // 切向力 F（向上，垂直于半径 → 力矩指向盘外）
    const fLen = 1 + F * 0.22;
    p.arrow([rV, 0], [rV, fLen], {
      color: 'var(--bm-chart-line)',
      width: 2.8,
      label: `F=${fmt(F, 1)}N`,
    });
    p.dot(rV, 0, { r: 5, fill: 'var(--bm-accent)' });

    // 幕1：力矩标注（矢量积）
    if (t < 0.66) {
      p.text(-RV - 0.5, RV + 0.7, `τ = r×F = ${fmt(tau, 2)} N·m`, {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
    }

    // 幕3：角速度弧箭头 + 角动量
    if (t > 0.66) {
      const arcPts: Array<readonly [number, number]> = [];
      const ar = RV * 1.22;
      for (let i = 0; i <= 24; i += 1) {
        const a = phi + (i / 24) * 1.5;
        arcPts.push([ar * Math.cos(a), ar * Math.sin(a)]);
      }
      p.curve(arcPts, { color: 'var(--bm-accent)', width: 2.2, steps: 24 });
      p.text(-RV - 0.5, -RV - 0.8, `ω=${fmt(omega, 2)} rad/s · L=${fmt(L, 2)} kg·m²/s`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    outTau?.set(`${fmt(tau, 2)} N·m`);
    outI?.set(`${fmt(I, 3)} kg·m²`);
    outAlpha?.set(`${fmt(alpha, 2)} rad/s²`);
    outOmega?.set(`${fmt(omega, 2)} rad/s`);
    outL?.set(`${fmt(L, 2)} kg·m²/s`);
  };

  return lesson({
    title: '一、力矩让圆盘转起来',
    intro: '同样大小的力，作用点离轴越远越容易转：这就是力矩的矢量积。',
    seconds: [2.6, 2.8, 3.0],
    captions: [
      '力矩 $\\tau=rF$，力臂越长、力越大，越容易把圆盘转动。',
      '转动定律 $\\tau=I\\alpha$：同样的力矩，$I$ 越大转得越慢。',
      '角动量 $L=I\\omega$，转得越快、转动惯量越大，$L$ 越大。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 720,
        height: 440,
        xDomain: [-8, 8],
        yDomain: [-7, 7],
        equal: true,
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      slider(host, {
        label: '切向力 F',
        min: 1,
        max: 8,
        step: 0.5,
        value: F,
        format: (v) => `${fmt(v, 1)} N`,
        onInput: (value) => {
          F = value;
          draw(ctx.progress);
        },
      });
      slider(host, {
        label: '力臂 r',
        min: 0.1,
        max: R,
        step: 0.01,
        value: r,
        format: (v) => `${fmt(v, 2)} m`,
        onInput: (value) => {
          r = value;
          draw(ctx.progress);
        },
      });
      slider(host, {
        label: '质量 m',
        min: 1,
        max: 5,
        step: 0.1,
        value: mass,
        format: (v) => `${fmt(v, 1)} kg`,
        onInput: (value) => {
          mass = value;
          draw(ctx.progress);
        },
      });
      outTau = readout(host, { label: '力矩 τ' });
      outI = readout(host, { label: '转动惯量 I' });
      outAlpha = readout(host, { label: '角加速度 α' });
      outOmega = readout(host, { label: '角速度 ω' });
      outL = readout(host, { label: '角动量 L' });
      hint(host, 'm=2、R=0.5 → I=0.25；F=4、r=0.4 → τ=1.6、α=6.4 rad/s²。');
      card(host, { title: '转动定律', formula: '\\tau=I\\alpha \\qquad L=I\\omega' });
      draw(ctx.progress);
    },
    update(t) {
      draw(t);
    },
  });
}