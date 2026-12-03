/**
 * 张量与张量场
 *
 * 一句话：张量是「怎么量」本身，分量只是它在某组坐标轴下的读数 ——
 * 轴一转，读数全变，被量的那个椭圆一动不动。
 *
 * 第一节（常量张量）：g 是 ℝ² 上一个 (0,2) 型对称正定张量。
 *   坐标轴转 θ，四个分量按 g′ᵢⱼ = g(e′ᵢ, e′ⱼ) 变，但迹、行列式、
 *   椭圆 g(v,v)=1 都不变；转到 45° 时 g′₁₂ 恰好归零 —— 那就是主轴。
 * 第二节（张量场）：g 逐点变化，每点一个椭圆；场的形状不依赖坐标轴的选取。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import {
  G_A,
  G_B,
  G_D,
  components,
  ellipsePoints,
  fieldTensor,
  frameBasis,
  quadForm,
  semiaxes,
  type Vec2,
} from './math';

const TENSOR_SECONDS = [3.2, 4.2, 3.4];
const TENSOR_TIMER = timing(TENSOR_SECONDS);
const T_ENDS = TENSOR_TIMER.ends;
const T_ACT_FRAME = T_ENDS[0] + 0.004;

const FIELD_SECONDS = [3.6, 3.6];
const FIELD_TIMER = timing(FIELD_SECONDS);
const F_ENDS = FIELD_TIMER.ends;

/** 椭圆画在左边，矩阵读数画在右边 */
const ELLIPSE_X = -1.05;
const MATRIX_X = 2.25;

/** 第二节的采样网格与探测点 */
const FIELD_GRID = [-1.5, -0.75, 0, 0.75, 1.5];
const PROBE: Vec2 = [0.9, 0.9];
const FIELD_K = 0.42;

const V_FIX: Vec2 = [1, 0.3];

function signed(value: number): string {
  return value.toFixed(2).replace('-', '−');
}

export function createViz() {
  // ── 第一节：分量在转，张量不动 ────────────────────────────
  let plotTensor: Plot | null = null;
  let userTheta = Math.PI / 2;
  let lastTensorT = 0;
  let staysRead: ReturnType<typeof readout> | null = null;

  const drawTensor = (t: number): void => {
    const plot = plotTensor;
    if (!plot) return;
    lastTensorT = t;

    const { index, local } = phaseOf(t, T_ENDS);
    const theta =
      index === 0
        ? lerp(0, Math.PI / 2, smoothstep(0.05, 0.9, local))
        : index === 1
          ? userTheta
          : userTheta + 0.9 * smoothstep(0.08, 0.92, local);

    const comp = components(theta);
    const [e1, e2] = frameBasis(theta);
    const determinant = comp.a * comp.d - comp.b * comp.c;

    plot.clear();

    // 那个不动的椭圆：g(v,v) = 1
    plot.curve(
      ellipsePoints(G_A, G_B, G_D, 1, 180).map((p) => [p[0] + ELLIPSE_X, p[1]] as [number, number]),
      { color: 'var(--bm-chart-line)', width: 2.8 },
    );
    plot.dot(ELLIPSE_X, 0, { r: 3.4, fill: 'var(--bm-fg-muted)' });

    // 坐标轴：随 θ 转，椭圆不跟着转
    const L = 1.95;
    plot.arrow([ELLIPSE_X, 0], [ELLIPSE_X + e1[0] * L, e1[1] * L], {
      color: 'var(--bm-accent)',
      width: 1.8,
      opacity: 0.9,
    });
    plot.arrow([ELLIPSE_X, 0], [ELLIPSE_X + e2[0] * L, e2[1] * L], {
      color: 'var(--bm-fg-muted)',
      width: 1.8,
      opacity: 0.9,
    });
    plot.text(ELLIPSE_X + e1[0] * L * 1.12, e1[1] * L * 1.12, 'e′₁', {
      size: 14,
      color: 'var(--bm-accent)',
    });
    plot.text(ELLIPSE_X + e2[0] * L * 1.12, e2[1] * L * 1.12, 'e′₂', {
      size: 14,
      color: 'var(--bm-fg-muted)',
    });

    // 第三幕：固定的向量 v，它的 g-长度不随 θ 变
    if (index === 2) {
      const gvv = quadForm(G_A, G_B, G_D, V_FIX);
      plot.arrow([ELLIPSE_X, 0], [ELLIPSE_X + V_FIX[0], V_FIX[1]], {
        color: 'var(--bm-accent)',
        width: 2.4,
      });
      plot.text(ELLIPSE_X + V_FIX[0] * 1.1, V_FIX[1] + 0.18, `v：g(v,v) = ${signed(gvv)}`, {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-accent)',
      });
    }

    // 右边的分量矩阵
    const cells: Array<[number, number, number]> = [
      [comp.a, MATRIX_X - 0.5, 0.78],
      [comp.b, MATRIX_X + 0.5, 0.78],
      [comp.c, MATRIX_X - 0.5, 0.1],
      [comp.d, MATRIX_X + 0.5, 0.1],
    ];
    plot.rect(MATRIX_X - 1.0, -0.35, 2.0, 1.65, {
      fill: PALETTE.accent,
      opacity: 0.06,
      rx: 18,
    });
    for (const [value, x, y] of cells) {
      plot.text(x, y, signed(value), { size: 19, color: 'var(--bm-fg-strong)' });
    }
    plot.text(MATRIX_X, 1.55, 'g′ᵢⱼ = g(e′ᵢ, e′ⱼ)', { size: 13, color: 'var(--bm-fg-muted)' });

    const diagonal = Math.abs(comp.b) < 0.03;
    plot.text(
      MATRIX_X,
      -0.72,
      diagonal ? 'g′₁₂ = 0：这就是主轴' : `tr = ${signed(comp.a + comp.d)}，det = ${signed(determinant)}`,
      { size: 13, color: diagonal ? 'var(--bm-accent)' : 'var(--bm-fg-muted)' },
    );

    staysRead?.set(`${signed(determinant)}`);
  };

  // ── 第二节：张量场 ────────────────────────────────────────
  let plotField: Plot | null = null;
  let userEps = 0.6;
  let axesRead: ReturnType<typeof readout> | null = null;
  let lastFieldT = 0;

  const drawField = (t: number): void => {
    const plot = plotField;
    if (!plot) return;
    lastFieldT = t;

    const { index, local } = phaseOf(t, F_ENDS);
    const eps = index === 0 ? userEps * smoothstep(0.08, 0.9, local) : userEps;

    plot.clear();

    // 每点一个椭圆：g(x,y) 的等值线
    for (const x of FIELD_GRID) {
      for (const y of FIELD_GRID) {
        const [a, b, d] = fieldTensor([x, y], eps);
        const points = ellipsePoints(a, b, d, FIELD_K, 40).map(
          (p) => [x + p[0], y + p[1]] as [number, number],
        );
        const near = Math.abs(x - PROBE[0]) < 1e-6 && Math.abs(y - PROBE[1]) < 1e-6;
        plot.curve(points, {
          color: near ? 'var(--bm-chart-line)' : 'var(--bm-chart-outline)',
          width: near ? 2.6 : 1.5,
          opacity: near ? 1 : 0.75,
        });
        plot.dot(x, y, { r: near ? 3.4 : 1.8, fill: near ? 'var(--bm-chart-dot)' : 'var(--bm-fg-a22)' });
      }
    }

    const [a0, b0, d0] = fieldTensor(PROBE, eps);
    const [big, small] = semiaxes(a0, b0, d0);
    plot.text(PROBE[0] + 0.28, PROBE[1] + 0.42, 'p', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });

    if (index === 1) {
      plot.text(0, -1.95, '每点一个张量：椭圆的朝向与胖瘦随位置连续变化', {
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 读数是「在这一点、用这组轴」量出来的两个主半轴
    axesRead?.set(`${big.toFixed(2)} : ${small.toFixed(2)}`);
  };

  return lesson(
    {
      title: '轴一转，读数全变',
      intro: '同一个张量，换一组坐标轴去读，四个分量都会变 —— 但椭圆不会动。',
      seconds: TENSOR_SECONDS,
      captions: [
        '坐标轴慢慢转起来：椭圆纹丝不动，四个分量却都在变。',
        '拖 $\\theta$：转到 45° 时 $g\'_{12}$ 归零 —— 那就是主方向；$\\operatorname{tr}$ 与 $\\det$ 不变。',
        '固定一个向量 $v$：它的 $g(v,v)$ 也是不变量。变的永远只是读数。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotTensor = new Plot(host, {
          width: 760,
          height: 440,
          xDomain: [-3.3, 3.3],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [20, 26, 46, 40],
        });
        drawTensor(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '(0,2) 型：两个下指标',
          body: '每个指标配一个变换因子，两个下指标就各配一个 A⁻¹。',
          formula: "g'_{ij}=(A^{-1})^{k}_{i}(A^{-1})^{l}_{j}g_{kl}",
        });
        staysRead = readout(host, { label: 'det g′', hint: '换轴不变：它是张量的不变量' });
        slider(host, {
          label: '坐标轴转角 θ',
          min: 0,
          max: Math.PI,
          step: 0.01,
          value: userTheta,
          onInput(value) {
            userTheta = value;
            if (ctx.progress <= T_ACT_FRAME) ctx.setProgress(T_ACT_FRAME);
            drawTensor(lastTensorT);
          },
        });
        hint(host, '正定对称的 (0,2) 张量画出来就是椭圆：$g(v,v)=1$ 的等值线。');
        drawTensor(0);
      },
      update(t) {
        drawTensor(t);
      },
    },
    {
      title: '张量场：每点一个张量',
      intro: '把张量交给位置，就得到张量场 —— 曲面的第二基本形式、应力、度规都是这样。',
      seconds: FIELD_SECONDS,
      captions: [
        'ε 从 0 加上去：原本处处相同的圆，慢慢变成随位置倾斜、胖瘦不一的椭圆。',
        '拖 ε：场就是这样逐点给的。椭圆是几何对象，写成什么分量取决于你选的轴。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotField = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [-2.1, 2.1],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [24, 30, 54, 40],
        });
        drawField(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '(r,s) 型张量',
          body: 'r 个上指标各配一个 A、s 个下指标各配一个 A⁻¹，所以一共 r+s 个指标。',
          formula: "T'^{i}_{j}=A^{i}_{k}(A^{-1})^{l}_{j}T^{k}_{l}",
        });
        axesRead = readout(host, {
          label: 'p 处的主半轴之比',
          hint: '这是几何量，与坐标轴怎么选无关',
        });
        slider(host, {
          label: '场的强度 ε',
          min: 0,
          max: 0.6,
          step: 0.01,
          value: userEps,
          onInput(value) {
            userEps = value;
            if (ctx.progress <= F_ENDS[0] + 1e-9) ctx.setProgress(F_ENDS[0] + 0.004);
            drawField(lastFieldT);
          },
        });
        hint(host, '椭圆的两个半轴就是 $\\sqrt{1/\\lambda_\\pm}$：场的主伸缩比。');
        drawField(0);
      },
      update(t) {
        drawField(t);
      },
    },
  );
}