/**
 * 牛顿运动定律 · 受力分析
 *
 * 斜面上的物块受三个力：重力 G=mg、支持力 N、静/动摩擦 f。
 * 自由体图把 G 沿「平行斜面 / 垂直斜面」分解：
 *   下滑 G·sinθ，压向斜面 G·cosθ（N 与后者平衡）。
 * 沿斜面合力 F_net = G·sinθ − μN，由 F=ma 得加速度。
 * 当 G·sinθ ≤ μN 时静摩擦足够，物块不动（a=0）。
 * 拖角度 θ、摩擦系数 μ 与质量 m，即时看到力的分解、合力与加速度。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import { analyze, radOf } from './math';

export function createViz(): VizDefinition {
  let plot: Plot | null = null;

  let deg = 30;
  let mu = 0.2;
  let mass = 2;
  let showDecomp = true;

  let outG: ReturnType<typeof readout> | null = null;
  let outN: ReturnType<typeof readout> | null = null;
  let outF: ReturnType<typeof readout> | null = null;
  let outNet: ReturnType<typeof readout> | null = null;
  let outAcc: ReturnType<typeof readout> | null = null;

  const draw = (): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    // 无坐标轴：自由体图用等比例，让角度与力方向真实
    const rad = radOf(deg);
    const a = analyze(mass, rad, mu);

    const cosT = Math.cos(rad);
    const sinT = Math.sin(rad);
    // 沿斜面向上 u，斜面法线向外 n
    const u: readonly [number, number] = [cosT, sinT];
    const n: readonly [number, number] = [-sinT, cosT];

    // 斜面（过原点，方向 u），画成一条长线
    const L = 8.5;
    p.segment([-L * u[0], -L * u[1]], [L * u[0], L * u[1]], {
      color: 'var(--bm-chart-outline)',
      width: 3,
    });

    // 物块：以原点为中心、贴着斜面的小方块（用两条边示意）
    const h = 0.9;
    const o = 0.45;
    // 四个角：沿斜面 ±h，法线方向 o..o+尺寸
    const corner = (su: number, sn: number): readonly [number, number] => [
      su * u[0] + sn * n[0],
      su * u[1] + sn * n[1],
    ];
    const c1 = corner(-h, o);
    const c2 = corner(h, o);
    const c3 = corner(h, o + 1.4);
    const c4 = corner(-h, o + 1.4);
    p.area([c1, c2, c3, c4], { fill: 'var(--bm-chart-fill)', opacity: 1 });

    // 物块的质心：法线方向 o+0.7
    const co = o + 0.7;
    const cx = co * n[0];
    const cy = co * n[1];

    const S = 0.28; // N → 世界长度
    const at = (dx: number, dy: number): readonly [number, number] => [cx + dx, cy + dy];

    // 重力 G = mg 竖直向下
    p.arrow(at(0, 0), at(0, -mass * 9.8 * S), {
      color: 'var(--bm-chart-line)',
      width: 2.6,
      label: `G=${fmt(mass * 9.8, 1)}N`,
    });

    // 支持力 N 沿法线向外
    const nLen = mass * 9.8 * Math.cos(rad) * S;
    p.arrow(at(0, 0), at(n[0] * nLen, n[1] * nLen), {
      color: 'var(--bm-accent)',
      width: 2.6,
      label: `N=${fmt(mass * 9.8 * Math.cos(rad), 1)}N`,
    });

    // 摩擦 f：沿斜面向上，大小 fs
    const fLen = a.fs * S;
    p.arrow(at(0, 0), at(u[0] * fLen, u[1] * fLen), {
      color: 'var(--bm-status-warning)',
      width: 2.4,
      label: `f=${fmt(a.fs, 1)}N`,
    });

    // 重力的两分量（暖色，受力分解）
    if (showDecomp) {
      const gsLen = a.gs * S;
      const gnLen = mass * 9.8 * Math.cos(rad) * S;
      // 平行分量（沿斜面向下） = -u，垂直分量（压向斜面） = -n
      p.arrow(at(0, 0), at(-u[0] * gsLen, -u[1] * gsLen), {
        color: 'var(--bm-chart-gap)',
        width: 1.8,
        dash: '5 4',
        label: `G∥=${fmt(a.gs, 1)}N`,
      });
      p.arrow(at(0, 0), at(-n[0] * gnLen, -n[1] * gnLen), {
        color: 'var(--bm-chart-gap)',
        width: 1.8,
        dash: '5 4',
        label: `G⊥=${fmt(mass * 9.8 * Math.cos(rad), 1)}N`,
      });
    }

    // 沿斜面合力（蓝色虚线，只在滑动时出现）
    if (a.sliding) {
      const netLen = a.fNet * S;
      p.arrow(at(0, 0), at(-u[0] * netLen, -u[1] * netLen), {
        color: 'var(--bm-chart-line)',
        width: 2.2,
        dash: '3 4',
        label: `合力=${fmt(a.fNet, 1)}N`,
      });
    }

    // 读数
    outG?.set(`${fmt(mass * 9.8, 1)} N`);
    outN?.set(`${fmt(mass * 9.8 * Math.cos(rad), 1)} N`);
    outF?.set(`${fmt(a.fs, 1)} N`);
    outNet?.set(`${fmt(a.fNet, 1)} N`);
    outAcc?.set(a.sliding ? `${fmt(a.accel, 2)} m/s²` : '0（静止）');
  };

  return lesson({
    title: '一、把重力拆开看',
    intro: '斜面上只有一个重力是「真力」，支持力和摩擦都要从运动状态反推。',
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 720,
        height: 440,
        xDomain: [-9, 9],
        yDomain: [-6, 7],
        equal: true,
      });
      draw();
    },
    mountPanel(host) {
      slider(host, {
        label: '斜面角 θ',
        min: 0,
        max: 60,
        step: 1,
        value: deg,
        format: (v) => `${fmt(v, 0)}°`,
        onInput: (value) => {
          deg = value;
          draw();
        },
      });
      slider(host, {
        label: '摩擦系数 μ',
        min: 0,
        max: 0.8,
        step: 0.01,
        value: mu,
        onInput: (value) => {
          mu = value;
          draw();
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
          draw();
        },
      });
      toggle(host, {
        label: '显示重力分解',
        value: showDecomp,
        onChange: (value) => {
          showDecomp = value;
          draw();
        },
      });
      outG = readout(host, { label: '重力 G' });
      outN = readout(host, { label: '支持力 N' });
      outF = readout(host, { label: '摩擦 f' });
      outNet = readout(host, { label: '沿斜面合力' });
      outAcc = readout(host, { label: '加速度 a' });
      hint(host, 'G∥=mg·sinθ 拉它下滑，G⊥=mg·cosθ 由 N 平衡；合力=ma。');
      card(host, { title: '牛顿第二定律', formula: 'F_{net}=ma \\qquad f=\\mu N' });
      draw();
    },
    update() {
      // 无时间轴：滑杆驱动
    },
    captions: ['沿斜面合力 $F_{net}=ma$，静止时摩擦抵消下滑分量。'],
  });
}