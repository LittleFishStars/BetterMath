/**
 * 自伴算子的谱定理
 *
 * 一句话：投影值测度把算子拆成谱上的积分；离散谱下，这就是沿各特征方向
 * 的正交投影按特征值加权后的叠加 —— A = λ₁P₁ + λ₂P₂ = ∫ λ dE(λ)。
 *
 * 第一节（四幕因果链）：
 *   0 问题   —— 对称矩阵把单位圆拉成斜椭圆；只留对角元只能猜出一个圆。
 *   1 笨办法 —— 先只取一个投影：所有点被压到 v₁ 上，残差恰好是另一个投影。
 *   2 改进   —— 两个正交投影的分量相加，A x 精确落回椭圆，残差归零。
 *   3 结论   —— 谱轴上的原子：E 在每个特征值处取一个投影，扫过全谱得到 I。
 * 第二节（交互）：拖动滑杆改对称矩阵，实时验证谱分解与残差。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import {
  IDENTITY,
  add,
  apply,
  applyMany,
  blendMat,
  circlePoints,
  dot,
  scale,
  spectral,
  symmetric,
  type Mat2,
  type Vec2,
} from './math';

/** 固定算子：A = [[2, 1], [1, 2]]，特征值 3 与 1，特征方向 ±45° */
const A: Mat2 = symmetric(2, 1, 2);
const S = spectral(A);
const CIRCLE = circlePoints(160);

const PLOT_W = 580;
const PLOT_H = 520;
const PADDING = [28, 36, 46, 56] as const;

/** Vec2 → Plot 需要的元组 */
const pt = (v: Vec2): [number, number] => [v.x, v.y];
const O: [number, number] = [0, 0];

/** 残差显示：机器精度附近一律写成「≈ 0」 */
const residualText = (value: number): string =>
  value < 1e-12 ? '≈ 0' : value.toExponential(1);

/** 用世界坐标画一块闭合的多边形填充（Plot.area 只适合曲线下面积） */
const fillPolygon = (
  p: Plot,
  points: ReadonlyArray<readonly [number, number]>,
  fill: string,
  opacity: number,
): void => {
  const d =
    points
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${p.sx(x).toFixed(2)} ${p.sy(y).toFixed(2)}`)
      .join(' ') + ' Z';
  p.layer().append(el('path', { d, fill, opacity }));
};

export function createSpectralTheoremViz(): VizDefinition {
  let plot: Plot | null = null;

  /** 0 问题：单位圆被拉成斜椭圆，对角模型却只给出一个圆 */
  const drawProblem = (local: number): void => {
    if (!plot) return;
    const p = plot;
    const s = smoothstep(0.04, 0.72, local);
    const diagAlpha = smoothstep(0.48, 0.8, local);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 单位圆（定义域）始终留在画面上作参照
    p.curve(CIRCLE.map(pt), {
      color: 'var(--bm-fg-a22)',
      width: 1.4,
      dash: '5 5',
    });

    // 连续形变：单位圆 → A 的像
    p.curve(
      CIRCLE.map((v) => pt(apply(blendMat(IDENTITY, A, s), v))),
      { color: 'var(--bm-chart-line)', width: 3 },
    );

    // 对角模型的像：半径 2 的圆（暖色 = 预测误差）
    if (diagAlpha > 0.01) {
      p.curve(CIRCLE.map((v) => pt(scale(v, 2))), {
        color: 'var(--bm-chart-gap)',
        width: 2.4,
        dash: '7 6',
        opacity: diagAlpha,
      });
      p.textAt(24, 498, '暖色：只保留对角元的预测', {
        size: 12,
        color: 'var(--bm-status-warning)',
      });
    }
    p.textAt(24, 480, '蓝：A 作用在单位圆上', { size: 12, color: 'var(--bm-fg-default)' });
  };

  /** 1 笨办法：只取一个投影，残差恰好是另一个投影 */
  const drawOne = (local: number): void => {
    if (!plot) return;
    const p = plot;
    const grow = smoothstep(0.08, 0.5, local);
    const residualAlpha = smoothstep(0.52, 0.86, local);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    p.curve(CIRCLE.map(pt), { color: 'var(--bm-fg-a22)', width: 1.4, dash: '5 5' });
    p.curve(applyMany(A, CIRCLE).map(pt), {
      color: 'var(--bm-chart-line)',
      width: 2,
      opacity: 0.22,
    });

    // 特征方向
    p.segment(pt(scale(S.v1, -3.1)), pt(scale(S.v1, 3.1)), {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '6 6',
    });
    if (residualAlpha > 0.01) {
      p.segment(pt(scale(S.v2, -3.1)), pt(scale(S.v2, 3.1)), {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '3 5',
        opacity: residualAlpha,
      });
    }

    // λ₁P₁ 的像：单位圆被压成 v₁ 上的一条线段
    const half = S.l1 * grow;
    p.segment(pt(scale(S.v1, -half)), pt(scale(S.v1, half)), {
      color: 'var(--bm-chart-line)',
      width: 6,
    });

    // 残差 λ₂P₂ 的像：另一条线段
    if (residualAlpha > 0.01) {
      const half2 = S.l2 * residualAlpha;
      p.segment(pt(scale(S.v2, -half2)), pt(scale(S.v2, half2)), {
        color: 'var(--bm-chart-gap)',
        width: 6,
        opacity: residualAlpha,
      });
    }

    p.textAt(24, 480, '一个投影：所有点被压到 v₁ 上', {
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    if (residualAlpha > 0.4) {
      p.textAt(24, 498, '暖色残差 = 另一个投影 λ₂P₂', {
        size: 12,
        color: 'var(--bm-status-warning)',
      });
    }
  };

  /** 2 改进：两个正交分量相加，精确落回 A 的像 */
  const drawTwo = (local: number): void => {
    if (!plot) return;
    const p = plot;
    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    p.curve(CIRCLE.map(pt), { color: 'var(--bm-fg-a22)', width: 1.4, dash: '5 5' });
    p.curve(applyMany(A, CIRCLE).map(pt), { color: 'var(--bm-chart-line)', width: 3 });

    p.segment(pt(scale(S.v1, -3.1)), pt(scale(S.v1, 3.1)), {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '6 6',
      opacity: 0.6,
    });
    p.segment(pt(scale(S.v2, -3.1)), pt(scale(S.v2, 3.1)), {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '3 5',
      opacity: 0.6,
    });

    const phi = local * Math.PI * 2;
    const x: Vec2 = { x: Math.cos(phi), y: Math.sin(phi) };
    const c1 = scale(S.v1, S.l1 * dot(S.v1, x));
    const c2 = scale(S.v2, S.l2 * dot(S.v2, x));
    const target = add(c1, c2);

    // 平行四边形 O → c₁ → A x → c₂：把「相加」画成一块可见的面积
    fillPolygon(p, [O, pt(c1), pt(target), pt(c2)], 'var(--bm-chart-area)', 0.7);
    p.segment([0, 0], pt(c2), { color: 'var(--bm-fg-a22)', width: 1, dash: '3 4' });
    p.segment(pt(c2), pt(target), { color: 'var(--bm-fg-a22)', width: 1, dash: '3 4' });

    // 探针向量 x 本身（它在单位圆上）
    p.segment([0, 0], pt(x), { color: 'var(--bm-fg-a22)', width: 1.2, dash: '2 4' });

    // λ₁P₁x：沿 v₁ 的分量
    p.arrow([0, 0], pt(c1), { color: 'var(--bm-chart-line)', width: 3 });
    // λ₂P₂x：从 c₁ 末端补上，正好到达 A x
    p.arrow(pt(c1), pt(target), {
      color: 'var(--bm-chart-outline)',
      width: 3,
      dash: '7 5',
    });

    p.dot(target.x, target.y, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    p.dot(x.x, x.y, { r: 4, fill: 'var(--bm-fg-a30)' });
    p.text(target.x + 0.18, target.y + 0.2, 'A x', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });

    p.textAt(24, 480, '两个正交分量相加 = A x', { size: 12, color: 'var(--bm-fg-default)' });
  };

  /** 3 结论：谱轴上的原子，投影值测度扫过全谱得到恒等 */
  const drawSpectrum = (local: number): void => {
    if (!plot) return;
    const p = plot;
    p.clear();

    const axisY = -1.15;
    const x0 = -1.4;
    const x1 = 3.4;
    const mu = x0 + (x1 - x0) * smoothstep(0.05, 0.95, local);

    // 谱轴
    p.segment([x0, axisY], [x1, axisY], { color: 'var(--bm-chart-axis)', width: 1.8 });
    p.text(x1 + 0.12, axisY - 0.3, 'λ', { size: 13, color: 'var(--bm-fg-muted)' });

    // 扫描线 = 当前谱测度的截断位置
    p.segment([mu, axisY - 0.35], [mu, axisY + 1.55], {
      color: 'var(--bm-fg-a22)',
      width: 1.2,
      dash: '4 5',
    });
    p.text(mu, axisY - 0.55, 'μ', { size: 12, color: 'var(--bm-fg-muted)' });

    const atoms = [
      { lam: S.l2, value: 'λ₂', proj: 'P₂' },
      { lam: S.l1, value: 'λ₁', proj: 'P₁' },
    ];

    for (const atom of atoms) {
      const active = atom.lam <= mu + 1e-9;
      const alpha = active ? 1 : 0.22;
      p.segment([atom.lam, axisY], [atom.lam, axisY + 1.05], {
        color: 'var(--bm-chart-line)',
        width: 7,
        opacity: alpha,
      });
      p.dot(atom.lam, axisY + 1.05, {
        r: 6,
        fill: 'var(--bm-chart-dot)',
        opacity: alpha,
      });
      p.text(atom.lam, axisY - 0.32, atom.value, {
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      p.text(atom.lam, axisY + 1.3, atom.proj, {
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    }

    const count = atoms.filter((atom) => atom.lam <= mu + 1e-9).length;
    const measure =
      count === 0
        ? 'E(λ ≤ μ) = 0'
        : count === 2
          ? 'E(λ ≤ μ) = P₁ + P₂ = I'
          : 'E(λ ≤ μ) = P₂';

    p.textAt(24, 470, '谱轴：投影值测度 E 在特征值处取一个投影', {
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    p.textAt(24, 490, measure, { size: 12, color: 'var(--bm-fg-strong)' });
  };

  const drawA = (phase: Phase): void => {
    if (phase.index === 0) drawProblem(phase.local);
    else if (phase.index === 1) drawOne(phase.local);
    else if (phase.index === 2) drawTwo(phase.local);
    else drawSpectrum(phase.local);
  };

  // ── 第二节：交互 ─────────────────────────────────────────
  let freePlot: Plot | null = null;
  const params = { a: 2, b: 1, d: 2, theta: 1.1 };
  let freeReads: {
    l1: ReturnType<typeof readout>;
    l2: ReturnType<typeof readout>;
    res: ReturnType<typeof readout>;
  } | null = null;

  const drawFree = (): void => {
    const p = freePlot;
    if (!p) return;

    const m = symmetric(params.a, params.b, params.d);
    const s = spectral(m);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    p.curve(CIRCLE.map(pt), { color: 'var(--bm-fg-a22)', width: 1.4, dash: '5 5' });
    p.curve(applyMany(m, CIRCLE).map(pt), { color: 'var(--bm-chart-line)', width: 3 });

    p.segment(pt(scale(s.v1, -3.1)), pt(scale(s.v1, 3.1)), {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '6 6',
      opacity: 0.7,
    });
    p.segment(pt(scale(s.v2, -3.1)), pt(scale(s.v2, 3.1)), {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '3 5',
      opacity: 0.7,
    });

    const x: Vec2 = { x: Math.cos(params.theta), y: Math.sin(params.theta) };
    const c1 = scale(s.v1, s.l1 * dot(s.v1, x));
    const c2 = scale(s.v2, s.l2 * dot(s.v2, x));
    const target = add(c1, c2);

    fillPolygon(p, [O, pt(c1), pt(target), pt(c2)], 'var(--bm-chart-area)', 0.7);
    p.segment([0, 0], pt(c2), { color: 'var(--bm-fg-a22)', width: 1, dash: '3 4' });
    p.segment(pt(c2), pt(target), { color: 'var(--bm-fg-a22)', width: 1, dash: '3 4' });
    p.segment([0, 0], pt(x), { color: 'var(--bm-fg-a22)', width: 1.2, dash: '2 4' });

    p.arrow([0, 0], pt(c1), { color: 'var(--bm-chart-line)', width: 3 });
    p.arrow(pt(c1), pt(target), {
      color: 'var(--bm-chart-outline)',
      width: 3,
      dash: '7 5',
    });

    p.dot(target.x, target.y, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    p.dot(x.x, x.y, { r: 4, fill: 'var(--bm-fg-a30)' });
    p.text(target.x + 0.18, target.y + 0.2, 'A x', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });

    p.textAt(24, 498, 'A x = λ₁P₁x + λ₂P₂x', { size: 12, color: 'var(--bm-fg-default)' });

    freeReads?.l1.set(s.l1.toFixed(3));
    freeReads?.l2.set(s.l2.toFixed(3));
    freeReads?.res.set(residualText(s.residual));
  };

  return lesson(
    {
      title: '把算子拆成谱上的投影',
      intro: '自伴算子看起来复杂，其实只是几个互相垂直的方向各自伸缩一下。',
      seconds: [3.0, 4.2, 4.4, 4.0],
      captions: [
        '对称矩阵把单位圆拉成斜椭圆；只留对角元，只能猜出一个圆。',
        '先只取一个投影：所有点被压到 v₁ 上，残差恰好是另一个投影。',
        '再加一个投影：两个正交分量相加，A x 精确落回椭圆。',
        '离散谱下，算子是谱上投影按特征值的加权和 —— 这就是谱定理。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: PLOT_W,
          height: PLOT_H,
          padding: PADDING,
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          equal: true,
        });
        plot.svg.setAttribute('aria-label', '自伴算子谱分解的几何示意');
        drawA({ index: 0, local: 0 });
      },
      mountPanel(host) {
        card(host, {
          title: '谱分解',
          body: '两个正交投影按特征值加权相加，正好还原算子。',
          formula: 'A = \\lambda_1 P_1 + \\lambda_2 P_2 = \\sum_i \\lambda_i P_i',
        });
        readout(host, { label: 'λ₁', value: S.l1.toFixed(3) });
        readout(host, { label: 'λ₂', value: S.l2.toFixed(3) });
        readout(host, { label: '‖A − ΣλᵢPᵢ‖', value: residualText(S.residual) });
        hint(host, '谱定理：$A=\\int\\lambda\\,dE(\\lambda)$，离散谱下退化成这个有限和。');
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '交互：自己改一个对称矩阵',
      captions: ['拖动滑杆改变矩阵：特征方向、投影分量与残差同步更新。'],
      columns: 1,
      mountFigure(host) {
        freePlot = new Plot(host, {
          width: PLOT_W,
          height: PLOT_H,
          padding: PADDING,
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          equal: true,
        });
        freePlot.svg.setAttribute('aria-label', '交互式自伴算子谱分解示意');
        drawFree();
      },
      mountPanel(host) {
        freeReads = {
          l1: readout(host, { label: 'λ₁', value: '' }),
          l2: readout(host, { label: 'λ₂', value: '' }),
          res: readout(host, { label: '‖A − ΣλᵢPᵢ‖', value: '' }),
        };
        slider(host, {
          label: 'a（左上）',
          min: 0.6,
          max: 3,
          step: 0.01,
          value: params.a,
          onInput(value) {
            params.a = value;
            drawFree();
          },
        });
        slider(host, {
          label: 'b（副对角）',
          min: -1.5,
          max: 1.5,
          step: 0.01,
          value: params.b,
          onInput(value) {
            params.b = value;
            drawFree();
          },
        });
        slider(host, {
          label: 'd（右下）',
          min: 0.6,
          max: 3,
          step: 0.01,
          value: params.d,
          onInput(value) {
            params.d = value;
            drawFree();
          },
        });
        slider(host, {
          label: '测试向量角度',
          min: 0,
          max: 6.283,
          step: 0.01,
          value: params.theta,
          onInput(value) {
            params.theta = value;
            drawFree();
          },
        });
        hint(host, '残差始终 ≈ 0：两个投影确实把算子完整拼了回来。');
        drawFree();
      },
    },
  );
}
