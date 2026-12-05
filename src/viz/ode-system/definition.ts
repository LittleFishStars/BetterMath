/**
 * 一阶方程组与矩阵指数
 *
 * 一句话：x' = Ax 的解是 x(t) = e^{At}x₀，而 e^{At} 不过是幂级数
 * I + At + (At)²/2! + …；把级数一项项加上去，矩阵从单位阵「长成」真正的变换。
 *
 * 第一节：方程组。二阶方程 y''+3y'+2y=0 改写成 x' = [[0,1],[−2,−3]]x，
 *         解曲线与直接解方程完全重合 —— 矩阵指数就是「解」。
 * 第二节：级数。A 取旋转生成元 [[0,−1],[1,0]]，部分和逐项逼近旋转矩阵，
 *         暖色表示还没补上的误差。
 * 第三节：特征值。四种矩阵各画一族轨道，同一句话：特征值决定形态。
 */
import { clamp01, easeInOutCubic, fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  SHAPES,
  apply,
  companionMatrix,
  matrixExponential,
  orbit,
  partialSum,
  rotationMatrix,
  secondOrderSolution,
  seriesError,
} from './math';

const W = 720;
const H = 460;

/* ───────────────────────── 第一节：方程 ↔ 方程组 ───────────────────────── */

const TIMER_A = timing([3.2, 5.0, 3.0]);
const ENDS_A = TIMER_A.ends;

const A_COEF = 3; // y'' + 3y' + 2y = 0
const B_COEF = 2;

export function createViz() {
  /* ── 第一节状态 ── */
  let plotA: Plot | null = null;
  let lastA = 0;
  let y0 = 1;
  let v0 = 0.5;
  let traceA: ReturnType<typeof readout> | null = null;
  let gapA: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    if (!plotA) return;
    const { index, local } = phaseOf(t, ENDS_A);
    const M = companionMatrix(A_COEF, B_COEF);

    plotA.clear();
    plotA.axes({ xLabel: 'y', yLabel: "y'", grid: true, xTicks: 4, yTicks: 4 });

    // 相平面轨道：从 (y₀, v₀) 出发，逐段画出
    const tMax = 5;
    const steps = 220;
    const reveal = index === 0 ? easeInOutCubic(clamp01(local)) : 1;
    const cut = Math.max(2, Math.round(steps * reveal));

    const viaMatrix: Array<readonly [number, number]> = [];
    const viaOde: Array<readonly [number, number]> = [];
    for (let i = 0; i <= cut; i += 1) {
      const tt = (tMax * i) / steps;
      const p = apply(matrixExponential(M, tt), [y0, v0]);
      const q = secondOrderSolution(A_COEF, B_COEF, tt, y0, v0);
      viaMatrix.push(p);
      viaOde.push([q.y, q.v]);
    }

    // 直接解方程：粗一点的虚线
    plotA.curve(viaOde, { color: 'var(--bm-chart-outline)', width: 6, opacity: 0.45 });
    // 矩阵指数：实线压在上面
    plotA.curve(viaMatrix, { color: 'var(--bm-chart-line)', width: 2.6 });

    // 初值点与当前点
    plotA.dot(y0, v0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'x₀', labelAt: 'right' });
    const head = viaMatrix[viaMatrix.length - 1];
    if (head) plotA.dot(head[0], head[1], { r: 4, fill: 'var(--bm-accent)' });

    // 第二幕起：把 e^{At} 的两个列向量画成箭头，说明「变换」本身
    if (index >= 1) {
      const alpha = smoothstep(0, 0.3, local);
      const E = matrixExponential(M, index === 1 ? 1.2 * clamp01(local + 0.2) : 1.2);
      const scale = 0.9;
      plotA.arrow([0, 0], [E[0][0] * scale, E[1][0] * scale], {
        color: 'var(--bm-accent)',
        width: 2,
        opacity: alpha,
      });
      plotA.arrow([0, 0], [E[0][1] * scale * 0.6, E[1][1] * scale * 0.6], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        opacity: alpha,
      });
    }

    const M2 = matrixExponential(M, 1);
    traceA?.set(`[${fmt(M2[0][0], 3)}, ${fmt(M2[0][1], 3)}; ${fmt(M2[1][0], 3)}, ${fmt(M2[1][1], 3)}]`);
    const err = Math.abs(viaMatrix[cut][0] - viaOde[cut][0]) + Math.abs(viaMatrix[cut][1] - viaOde[cut][1]);
    gapA?.set(err < 1e-10 ? '0（两条曲线重合）' : err.toExponential(1));
  };

  /* ───────────────────────── 第二节：级数逐项累加 ───────────────────────── */

  const TIMER_B = timing([3.0, 5.4, 3.0]);
  const ENDS_B = TIMER_B.ends;

  const ROT = rotationMatrix(1);
  const MAX_TERMS = 12;

  let plotB: Plot | null = null;
  let terms = 4;
  let nRead: ReturnType<typeof readout> | null = null;
  let errRead: ReturnType<typeof readout> | null = null;
  let warmErrRead: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    if (!plotB) return;
    const { index, local } = phaseOf(t, ENDS_B);
    // 第一、二幕：项数从 0 自动长到 8；第三幕停在滑块给的值
    const auto = Math.round(clamp01(local) * 8);
    const n = index === 0 ? 0 : index === 1 ? Math.min(8, auto) : terms;

    plotB.clear();
    plotB.axes({ xLabel: 'e₁ 的像 · x', yLabel: 'e₁ 的像 · y', grid: true, xTicks: 4, yTicks: 4 });

    // 真值：单位圆（旋转矩阵的 e^{At} 是等距变换）
    const unit: Array<readonly [number, number]> = [];
    for (let i = 0; i <= 120; i += 1) {
      const a = (i / 120) * Math.PI * 2;
      unit.push([Math.cos(a), Math.sin(a)]);
    }
    plotB.curve(unit, { color: 'var(--bm-chart-outline)', width: 1.6, dash: '5 5', opacity: 0.8 });

    // 部分和矩阵的列向量：把单位向量 e₁、e₂ 送过去
    const S = partialSum(ROT, 1, n);
    const c1: readonly [number, number] = [S[0][0], S[1][0]];
    const c2: readonly [number, number] = [S[0][1], S[1][1]];

    // 真值列向量
    const E = matrixExponential(ROT, 1);
    const t1: readonly [number, number] = [E[0][0], E[1][0]];

    // 误差（暖色）：部分和列向量与真值之间的连线
    const err = Math.hypot(c1[0] - t1[0], c1[1] - t1[1]);
    if (err > 1e-6) {
      plotB.segment(t1, c1, { color: 'var(--bm-chart-gap)', width: 2.4, dash: '3 4' });
    }

    // 两个列向量：实线是 e₁ 的像，虚线是 e₂ 的像
    plotB.arrow([0, 0], c1, { color: 'var(--bm-chart-line)', width: 2.8 });
    plotB.arrow([0, 0], [c2[0] * 0.5, c2[1] * 0.5], {
      color: 'var(--bm-chart-outline)',
      width: 2,
    });

    // 部分和顶点连成的折线：每多一项就往单位圆上跳一步
    const path: Array<readonly [number, number]> = [];
    for (let k = 0; k <= n; k += 1) {
      const acc = partialSum(ROT, 1, k);
      path.push([acc[0][0], acc[1][0]]);
    }
    plotB.curve(path, { color: 'var(--bm-accent)', width: 1.4, opacity: 0.55 });

    plotB.dot(c1[0], c1[1], { r: 5, fill: 'var(--bm-chart-line)' });
    plotB.dot(t1[0], t1[1], { r: 4, fill: 'var(--bm-chart-dot)', opacity: 0.9 });
    plotB.text(t1[0] + 0.12, t1[1] + 0.16, '(cos 1, sin 1)', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    nRead?.set(`N = ${n}（共 ${n + 1} 项）`);
    const e = seriesError(ROT, 1, n);
    errRead?.set(e < 1e-12 ? '0' : e.toExponential(1));
    warmErrRead?.set(e > 0.05 ? '还差得多' : e > 1e-3 ? '开始贴合' : '已经贴合');
  };

  /* ───────────────────────── 第三节：特征值 → 形态 ───────────────────────── */

  const TIMER_C = timing([2.4, 2.4, 2.4, 2.4]);
  const ENDS_C = TIMER_C.ends;

  let plotC: Plot | null = null;
  let shapeIndex = 0;
  /** 用户是否动过滑杆：动过之后播放不再抢着切形态 */
  let userPicked = false;
  let shapeRead: ReturnType<typeof readout> | null = null;

  const SEEDS: readonly (readonly [number, number])[] = [
    [1, 0.2],
    [-0.8, 0.9],
    [0.3, -1.1],
    [-1.1, -0.5],
    [0.9, 1.2],
    [-0.4, 1.0],
  ];

  const drawC = (_t: number): void => {
    if (!plotC) return;
    const spec = SHAPES[shapeIndex] ?? SHAPES[0];
    const M = spec.matrix;

    plotC.clear();
    plotC.axes({ xLabel: 'x₁', yLabel: 'x₂', grid: true, xTicks: 4, yTicks: 4 });

    SEEDS.forEach((seed, i) => {
      const pts: Array<readonly [number, number]> = [];
      for (let k = 0; k <= 160; k += 1) {
        const tt = (k / 160) * 4;
        const p = orbit(M, tt, seed);
        if (!Number.isFinite(p[0]) || Math.abs(p[0]) > 8 || Math.abs(p[1]) > 8) break;
        pts.push(p);
      }
      if (pts.length < 2) return;
      plotC?.curve(pts, {
        color: i % 2 === 0 ? 'var(--bm-chart-line)' : 'var(--bm-chart-outline)',
        width: 1.6,
        opacity: 0.55 + 0.1 * (i % 3),
      });
    });

    // 特征方向（实特征值时）
    if (spec.key === 'saddle' || spec.key === 'node') {
      plotC.segment([-3, 0], [3, 0], { color: 'var(--bm-chart-divider)', width: 1, dash: '4 5' });
      plotC.segment([0, -3], [0, 3], { color: 'var(--bm-chart-divider)', width: 1, dash: '4 5' });
    }

    plotC.dot(0, 0, { r: 5, fill: 'var(--bm-chart-dot)' });
    plotC.text(-2.6, 2.5, spec.name, { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });
    plotC.text(-2.6, 2.05, spec.eigen, { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    plotC.text(-2.6, -2.4, spec.note, { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    shapeRead?.set(`${spec.name} · ${spec.eigen}`);
  };

  return lesson(
    {
      title: '方程变成方程组',
      intro:
        '二阶方程 $y\'\'+3y\'+2y=0$ 令 $x_1=y$、$x_2=y\'$ 就成了一阶方程组 $x\'=Ax$，$A=\\begin{pmatrix}0&1\\\\-2&-3\\end{pmatrix}$。',
      seconds: [3.2, 5.0, 3.0],
      captions: [
        '实线是 $e^{At}x_0$，虚线是直接解方程 —— 两条轨道完全重合。',
        '$e^{At}$ 的两个列向量就是 $A$ 的两列各自被「传输」到时刻 $t$ 的结果。',
        '所以解方程就是乘一个矩阵：$x(t)=e^{At}x_0$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: W,
          height: H,
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          padding: [26, 30, 46, 52],
          tickCount: 4,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '方程组',
          body: '二阶方程的两个初始条件 $y(0)$、$y\'(0)$ 正好是一个向量。',
          formula: "x'=Ax,\\quad A=\\begin{pmatrix}0&1\\\\-2&-3\\end{pmatrix}",
        });
        traceA = readout(host, { label: 'e^{A}（t = 1）' });
        gapA = readout(host, { label: '两条轨道的偏差' });
        slider(host, {
          label: '初值 y(0)',
          min: -1.5,
          max: 1.5,
          step: 0.05,
          value: y0,
          onInput(value) {
            y0 = value;
            drawA(lastA);
          },
        });
        slider(host, {
          label: "初值 y'(0)",
          min: -1.5,
          max: 1.5,
          step: 0.05,
          value: v0,
          onInput(value) {
            v0 = value;
            drawA(lastA);
          },
        });
        hint(host, '特征根 $-1,-2$：两条轨道都螺旋着回到原点，因为两个特征值都是负的。');
        host.setAttribute('aria-live', 'polite');
      },
      update(t) {
        lastA = t;
        drawA(t);
      },
    },
    {
      title: '矩阵指数是级数',
      intro:
        '取旋转生成元 $A=\\begin{pmatrix}0&-1\\\\1&0\\end{pmatrix}$。$e^{At}=I+At+\\frac{(At)^2}{2!}+\\cdots$，每加一项都更靠近旋转矩阵。',
      seconds: [3.0, 5.4, 3.0],
      captions: [
        '只取 $I$：单位阵，什么也没转。',
        '逐项累加，列向量沿单位圆一点点转向 $t=1$ 时的位置。',
        '第 12 项之后误差已经小到看不见 —— 级数收敛到旋转。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: W,
          height: H,
          xDomain: [-1.4, 1.4],
          yDomain: [-1.4, 1.4],
          padding: [26, 30, 46, 52],
          tickCount: 4,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: '幂级数',
          body: '和标量一样：绝对收敛，而且可以逐项求导。',
          formula: 'e^{At}=I+At+\\frac{(At)^2}{2!}+\\cdots',
        });
        nRead = readout(host, { label: '当前项数' });
        errRead = readout(host, { label: '部分和误差（暖色）' });
        warmErrRead = readout(host, { label: '贴合程度' });
        slider(host, {
          label: '保留项数 N',
          min: 0,
          max: MAX_TERMS,
          step: 1,
          value: terms,
          onInput(value) {
            terms = value;
            drawB(1);
          },
        });
        hint(host, '偶数项补对角线的 $\\cos$，奇数项补反对角线的 $\\sin$ —— 实矩阵转出圆，是因为特征值是 $\\pm i$。');
      },
      update(t) {
        drawB(t);
      },
    },
    {
      title: '特征值决定形态',
      intro: '换一个矩阵，$e^{At}$ 的样子就换一种：鞍点、节点、中心、焦点，只看特征值落在哪儿。',
      seconds: [2.4, 2.4, 2.4, 2.4],
      captions: [
        '实特征值异号：一个方向放大、一个方向收缩 —— 鞍点。',
        '实特征值同号且为负：两条主方向都收进原点 —— 节点。',
        '纯虚特征值：轨道是闭合椭圆，既不散也不收 —— 中心。',
        '共轭复根带负实部：一边转一边螺旋收进原点 —— 焦点。',
      ],
      pauseAtSegments: [3],
      columns: 1,
      mountFigure(host) {
        plotC = new Plot(host, {
          width: W,
          height: H,
          xDomain: [-3.4, 3.4],
          yDomain: [-3.4, 3.4],
          padding: [26, 30, 46, 52],
          tickCount: 4,
        });
        drawC(0);
      },
      mountPanel(host) {
        card(host, {
          title: '判据',
          body: '只看得懂 $2\\times2$ 的迹与行列式：$\\tau=a+d$，$\\Delta=ad-bc$。',
          formula: '\\lambda=\\frac{\\tau\\pm\\sqrt{\\tau^2-4\\Delta}}{2}',
        });
        shapeRead = readout(host, { label: '当前形态' });
        slider(host, {
          label: '换一个矩阵',
          min: 0,
          max: SHAPES.length - 1,
          step: 1,
          value: shapeIndex,
          format: (v) => SHAPES[Math.round(v)]?.name ?? '',
          onInput(value) {
            shapeIndex = Math.round(value);
            userPicked = true;
            drawC(1);
          },
        });
        hint(host, '$\\tau<0$ 且 $\\Delta>0$ 才收敛；$\\tau=0$ 时是中心，对初值极其敏感。');
      },
      update(t) {
        const { index } = phaseOf(t, ENDS_C);
        if (!userPicked) shapeIndex = index;
        drawC(t);
      },
    },
  );
}
