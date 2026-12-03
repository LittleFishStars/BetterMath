/**
 * 李群与李代数
 *
 * 一句话：群运算光滑这件事，让「e 处的一个切向量」能被左平移搬到整个群上 ——
 * 于是切空间（李代数）就决定了群在恒等元附近的一切。
 *
 * 第一节在 SO(2) ≅ S¹ 上对比两种场：长度乱变的场 vs 处处同长的左不变场；
 * 第二节在 SO(3) 上量「先转 A 再转 B」与反序的差：残差角 ≈ αβ，方向是第三条轴，
 * 这就是李括号；第三节把 exp 走一遍 —— 代数里的一个数 t，卷成群里的旋转角 t。
 */
import { fmt, phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { renderMathText, preloadMath } from '../math-text';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import {
  BASE_POINT,
  applyMat,
  circlePoint,
  commutator,
  invariantTangent,
  multiply,
  rotX,
  rotY,
  rotationAngle,
  rotationAxis,
  sphereArc,
  varyingTangent,
} from './math';

const TIMER_A = timing([3.2, 3.2]);
const TIMER_B = timing([3.4, 3.2, 3.0]);
const TIMER_C = timing([3.2, 3.0]);
const ENDS_A = TIMER_A.ends;
const ENDS_B = TIMER_B.ends;
const ENDS_C = TIMER_C.ends;

/** 圆上摆多少个切向量 */
const FIELD_COUNT = 12;
const deg = (rad: number): string => `${fmt((rad * 180) / Math.PI, 2)}°`;

export function createViz() {
  // ── 第一节：圆上的两种场 ─────────────────────────────────
  let plotA: Plot | null = null;
  let lastA = 0;
  let fieldV = 0.55;
  let readsA: {
    min: ReturnType<typeof readout>;
    max: ReturnType<typeof readout>;
    count: ReturnType<typeof readout>;
  } | null = null;

  const drawField = (t: number): void => {
    const view = plotA;
    if (!view) return;
    lastA = t;

    const { index, local } = phaseOf(t, ENDS_A);
    // 幕内：从「乱」连续过渡到「处处同长」
    const blend = index === 0 ? 0 : smoothstep(0.05, 0.5, local);

    view.clear();
    view.axes({ xLabel: 'x', yLabel: 'y', grid: false });

    const circle = Array.from({ length: 121 }, (_, i) => circlePoint((i / 120) * Math.PI * 2));
    view.curve(circle, { color: 'var(--bm-chart-outline)', width: 2.4 });

    let min = Infinity;
    let max = -Infinity;
    for (let k = 0; k < FIELD_COUNT; k += 1) {
      const theta = (k / FIELD_COUNT) * Math.PI * 2;
      const base = circlePoint(theta);
      const loose = varyingTangent(theta, fieldV);
      const tight = invariantTangent(theta, fieldV);
      const dx = loose[0] + (tight[0] - loose[0]) * blend;
      const dy = loose[1] + (tight[1] - loose[1]) * blend;
      const length = Math.hypot(dx, dy);
      min = Math.min(min, length);
      max = Math.max(max, length);
      view.arrow(base, [base[0] + dx, base[1] + dy], {
        color: 'var(--bm-chart-line)',
        width: 1.8,
        head: 7,
        opacity: 0.85,
      });
      view.dot(base[0], base[1], { r: 3, fill: 'var(--bm-chart-dot)' });
    }

    // e 与它上方的那个生成向量
    const e = circlePoint(0);
    view.arrow(e, [e[0], fieldV], { color: 'var(--bm-chart-dot)', width: 2.6, head: 9 });
    view.dot(e[0], e[1], { r: 5, fill: 'var(--bm-fg-strong)', label: 'e', labelAt: 'right' });

    readsA?.min.set(fmt(min, 2));
    readsA?.max.set(fmt(max, 2));
    readsA?.count.set(String(FIELD_COUNT));
  };

  // ── 第二节：交换子 ───────────────────────────────────────
  let scene: Scene3D | null = null;
  let lastB = 0;
  let userAlpha = 0.2;
  let userBeta = 0.2;
  let overlay: HTMLElement | null = null;
  let panelCtx: { setPanelColumns(n: number): void } | null = null;
  let readsB: {
    residual: ReturnType<typeof readout>;
    product: ReturnType<typeof readout>;
    axis: ReturnType<typeof readout>;
  } | null = null;

  const drawCommutator = (t: number): void => {
    const view = scene;
    if (!view) return;
    lastB = t;

    const { index, local } = phaseOf(t, ENDS_B);
    const alpha = userAlpha;
    const beta = userBeta;
    const p0 = BASE_POINT;
    const p1 = applyMat(rotX(alpha), p0);
    const p2 = applyMat(multiply(rotY(beta), rotX(alpha)), p0);
    const q1 = applyMat(rotY(beta), p0);
    const q2 = applyMat(multiply(rotX(alpha), rotY(beta)), p0);

    view.begin();

    // 球面与三根旋转轴
    view.surface((u, v) => [Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v), Math.cos(u)], {
      u: [0, Math.PI],
      v: [0, Math.PI * 2],
      res: [16, 32],
      fill: PALETTE.accent,
      alpha: 0.06,
    });
    view.arrow([0, 0, 0], [0, 0, 1], { color: PALETTE.muted, width: 1.4, opacity: 0.55, head: false });
    view.label([0, 0, 1.16], 'z', { color: PALETTE.muted, size: 12 });
    view.arrow([0, 0, 0], [1.18, 0, 0], { color: PALETTE.muted, width: 1.4, opacity: 0.55, head: false });
    view.label([1.26, 0, 0], 'x', { color: PALETTE.muted, size: 12 });
    view.arrow([0, 0, 0], [0, 1.18, 0], { color: PALETTE.muted, width: 1.4, opacity: 0.55, head: false });
    view.label([0, 1.26, 0], 'y', { color: PALETTE.muted, size: 12 });

    // 第一条路径：先绕 x 转 α，再绕 y 转 β
    view.curve(sphereArc(p0, p1, 40), { color: PALETTE.accent, width: 2.6 });
    view.curve(sphereArc(p1, p2, 40), { color: PALETTE.accent, width: 2.6 });

    // 第一幕：让一个点沿路径走一遍
    if (index === 0) {
      const mover =
        local < 0.55
          ? applyMat(rotX(alpha * (local / 0.55)), p0)
          : applyMat(multiply(rotY(beta * ((local - 0.55) / 0.45)), rotX(alpha)), p0);
      view.point(mover, { color: PALETTE.strong, radius: 4.5 });
    }

    // 第二幕：反序的路径 + 残差
    const reverse = index === 0 ? 0 : smoothstep(0.02, 0.35, local);
    if (reverse > 0.02) {
      view.curve(sphereArc(p0, q1, 40), { color: PALETTE.accentSoft, width: 2, dash: '5 4', opacity: 0.9 });
      view.curve(sphereArc(q1, q2, 40), { color: PALETTE.accentSoft, width: 2, dash: '5 4', opacity: 0.9 });
    }
    if (index !== 0) {
      view.curve([p2, q2], { color: PALETTE.strong, width: 3.4 });
      view.point(p2, { color: PALETTE.strong, radius: 3.4 });
      view.point(q2, { color: PALETTE.accentSoft, radius: 3.4 });
    }

    view.point(p0, { color: PALETTE.strong, radius: 4.5 });
    view.label(p0, 'p₀', { color: PALETTE.strong, size: 13 });

    view.end();

    const residual = rotationAngle(commutator(alpha, beta));
    const axis = rotationAxis(commutator(alpha, beta));
    readsB?.residual.set(deg(residual));
    readsB?.product.set(deg(alpha * beta));
    readsB?.axis.set(`(${fmt(axis[0], 2)}, ${fmt(axis[1], 2)}, ${fmt(axis[2], 2)})`);

    const conclude = index === 2 ? smoothstep(0.1, 0.4, local) : 0;
    view.canvas.style.opacity = String(1 - 0.6 * conclude);
    if (overlay) {
      overlay.style.opacity = String(conclude);
      overlay.style.visibility = conclude > 0.02 ? 'visible' : 'hidden';
    }
    panelCtx?.setPanelColumns(conclude > 0.5 ? 0 : 1);
  };

  // ── 第三节：exp：一个数送出一个旋转 ─────────────────────
  let plotC: Plot | null = null;
  let lastC = 0;
  let touched = false;
  let userT = 1.2;
  let readsC: {
    arc: ReturnType<typeof readout>;
    angle: ReturnType<typeof readout>;
  } | null = null;

  const drawExp = (t: number): void => {
    const view = plotC;
    if (!view) return;
    lastC = t;

    const { index, local } = phaseOf(t, ENDS_C);
    const angle = touched
      ? userT
      : index === 0
        ? within(0, Math.PI, local)
        : within(Math.PI, Math.PI * 2, local);

    view.clear();
    view.axes({ xLabel: 'x', yLabel: 'y', grid: false });

    const circle = Array.from({ length: 121 }, (_, i) => circlePoint((i / 120) * Math.PI * 2));
    view.curve(circle, { color: 'var(--bm-chart-outline)', width: 2.2 });

    // 走过的弧：弧长就是角度（单位圆）
    const arc = Array.from({ length: 97 }, (_, i) => circlePoint((angle * i) / 96));
    if (angle > 0.02) {
      view.curve(arc, { color: 'var(--bm-chart-line)', width: 3.4 });
    }

    // 李代数里的生成元 X
    const e = circlePoint(0);
    view.arrow(e, [e[0], e[1] + 1], { color: 'var(--bm-chart-dot)', width: 2.4, head: 9 });
    view.text(1.12, 0.62, 'X', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });

    // exp(tX)：群里的点
    const point = circlePoint(angle);
    view.segment([0, 0], point, { color: 'var(--bm-chart-outline)', width: 1.2, dash: '4 4' });
    view.dot(point[0], point[1], { r: 5.5, fill: 'var(--bm-chart-dot)' });

    view.dot(e[0], e[1], { r: 4.5, fill: 'var(--bm-fg-strong)', label: 'e', labelAt: 'bottom' });

    readsC?.arc.set(fmt(angle, 2));
    readsC?.angle.set(deg(angle));
  };

  return lesson(
    {
      title: '一个向量管住整个圆',
      intro: '光滑性让左平移把 e 处的一个切向量搬到每个点上。',
      seconds: [3.2, 3.2],
      captions: [
        '先看一个人为的场：箭头长度忽长忽短，它得逐点指定。',
        '左不变场不一样：每点同长，全都由 $e$ 处那一个向量平移而来。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 520,
          xDomain: [-1.8, 1.8],
          yDomain: [-1.8, 1.8],
          equal: true,
          padding: [34, 54, 48, 54],
        });
        drawField(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: 'SO(2) ≅ S¹',
          body: '群运算就是角度相加。$e$ 处的切向量 $v$ 经左平移后，得到处处等长的场 $X(\\theta) = v\\cdot(-\\sin\\theta, \\cos\\theta)$。',
          formula: 'X(a\\cdot g) = (dL_a)_g\\,X(g)',
        });
        readsA = {
          min: readout(host, { label: '最短的箭头' }),
          max: readout(host, { label: '最长的箭头' }),
          count: readout(host, { label: '场上箭头数' }),
        };
        slider(host, {
          label: '生成向量 v',
          min: 0.2,
          max: 1.1,
          step: 0.01,
          value: fieldV,
          format: (value) => fmt(value, 2),
          onInput(value) {
            fieldV = value;
            if (ctx.progress < ENDS_A[0]) ctx.setProgress(ENDS_A[0]);
            else ctx.setProgress(ctx.progress);
            drawField(lastA);
          },
        });
        hint(host, '拖 $v$：整个场一起缩放，说明它只由一个数决定。');
        drawField(0);
      },
      update(t) {
        drawField(t);
      },
    },
    {
      title: '不交换留下了什么',
      intro: '先绕 x 转、再绕 y 转，和反着来，落点一样吗？',
      seconds: [3.4, 3.2, 3.0],
      captions: [
        '先绕 $x$ 轴转 $\\alpha$，再绕 $y$ 轴转 $\\beta$：点走到这里。',
        '反序再来一次，落点差了极小的一段 —— 那条粗线就是残差。',
        '残差角约等于 $\\alpha\\beta$，方向是第三条轴：这就是 $[X,Y]$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        scene = new Scene3D(host, { yaw: -0.6, pitch: 0.42, label: '球面上两条旋转路径与它们的残差' });
        scene.onChange = () => drawCommutator(lastB);
        overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        host.append(overlay);
        const cards: readonly [string, string][] = [
          ['李代数 = 切空间 + 括号', '$\\mathfrak{g} = T_eG$，配上一个反对称的双线性括号。'],
          ['括号从哪来', '$[X,Y]$ 就是两条路径的二阶残差：换序差出来的那一小段。'],
          ['$\\mathfrak{so}(3)$ 的括号', '就是叉积：$[X,Y] = X\\times Y$，所以绕 $x$ 与绕 $y$ 的残差绕 $z$。'],
          ['可交换的情形', '$[X,Y]=0$ 当且仅当两个单参数子群能交换，例如 $\\mathfrak{so}(2)$。'],
        ];
        const bodies: HTMLElement[] = [];
        for (const [title, body] of cards) {
          const item = document.createElement('div');
          item.className = 'kit-card';
          const head = document.createElement('h3');
          head.className = 'kit-card__title';
          head.textContent = title;
          const text = document.createElement('p');
          text.className = 'kit-card__body';
          text.innerHTML = renderMathText(body);
          bodies.push(text);
          item.append(head, text);
          overlay.append(item);
        }
        void preloadMath().then(() => {
          cards.forEach(([, body], i) => {
            const node = bodies[i];
            if (node) node.innerHTML = renderMathText(body);
          });
        });
        drawCommutator(0);
      },
      mountPanel(host, ctx) {
        panelCtx = ctx;
        readsB = {
          residual: readout(host, { label: '残差角' }),
          product: readout(host, { label: 'αβ' }),
          axis: readout(host, { label: '残差的转轴' }),
        };
        slider(host, {
          label: 'α：绕 x 轴的角',
          min: 0,
          max: 0.6,
          step: 0.005,
          value: userAlpha,
          format: (value) => deg(value),
          onInput(value) {
            userAlpha = value;
            if (ctx.progress < ENDS_B[0]) ctx.setProgress(ENDS_B[0]);
            else ctx.setProgress(ctx.progress);
            drawCommutator(lastB);
          },
        });
        slider(host, {
          label: 'β：绕 y 轴的角',
          min: 0,
          max: 0.6,
          step: 0.005,
          value: userBeta,
          format: (value) => deg(value),
          onInput(value) {
            userBeta = value;
            if (ctx.progress < ENDS_B[0]) ctx.setProgress(ENDS_B[0]);
            else ctx.setProgress(ctx.progress);
            drawCommutator(lastB);
          },
        });
        hint(host, '把 $\\alpha$ 或 $\\beta$ 拖到 0，残差也归零：两个方向独立时，括号为零。');
        drawCommutator(0);
      },
      update(t) {
        drawCommutator(t);
      },
    },
    {
      title: '把代数卷成群',
      intro: '李代数只是切空间；指数映射把它送回群里。',
      seconds: [3.2, 3.0],
      captions: [
        '从 $e$ 出发沿 $X$ 走时间 $t$：$\\exp(tX)$ 是参数为 $t$ 的旋转。',
        '走满 $2\\pi$ 回到起点：单参数子群把整条直线卷成了圆群。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotC = new Plot(host, {
          width: 720,
          height: 520,
          xDomain: [-1.8, 1.8],
          yDomain: [-1.8, 1.8],
          equal: true,
          padding: [34, 54, 48, 54],
        });
        drawExp(0);
      },
      mountPanel(host, ctx) {
        readsC = {
          arc: readout(host, { label: '弧长 = t' }),
          angle: readout(host, { label: '旋转角' }),
        };
        slider(host, {
          label: '参数 t',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userT,
          format: (value) => fmt(value, 2),
          onInput(value) {
            touched = true;
            userT = value;
            if (ctx.progress < ENDS_C[0]) ctx.setProgress(ENDS_C[0]);
            else ctx.setProgress(ctx.progress);
            drawExp(lastC);
          },
        });
        card(host, {
          title: '指数映射',
          body: '单位圆上弧长等于圆心角，所以「走多远」和「转多少」是同一个数。',
          formula: '\\exp(tX) = \\begin{pmatrix}\\cos t & -\\sin t\\\\ \\sin t & \\cos t\\end{pmatrix}',
        });
        drawExp(0);
      },
      update(t) {
        drawExp(t);
      },
    },
  );
}
