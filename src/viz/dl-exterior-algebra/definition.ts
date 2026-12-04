/**
 * 外代数
 *
 * 一句话：楔积是「有向的、反对称的面积/体积」——交换两个因子就变号，
 * 相同因子一出现就归零。
 *
 * 第一节（ℝ²）：u ∧ v = 有向平行四边形面积 = det(u, v)。
 *   转动 u，看有向面积如何随夹角连续变化；u 与 v 平行时面积归零。
 *   第二幕交换 u、v，面积符号翻转 —— 这就是反对称性。
 *   第三幕让 u 逼近 v：面积越来越小，u = v 时恰好为 0，即 α∧α = 0。
 * 第二节（ℝ³）：体积形式 dx∧dy∧dz 作用在三个向量上 = 平行六面体体积。
 *   转动第三根向量，看体积变化；三根中任意两根重合体积归零。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import { dir2, dir3, parallelogram, wedge2, wedge3, type V2 } from './math';

const PLANE_SECONDS = [3.4, 3.6, 3.6];
const PLANE_TIMER = timing(PLANE_SECONDS);
const PLANE_ENDS = PLANE_TIMER.ends;
const T_ACT_PLANE = PLANE_ENDS[1] + 0.004;

const SPACE_SECONDS = [3.4, 3.6, 3.2];
const SPACE_TIMER = timing(SPACE_SECONDS);
const SPACE_ENDS = SPACE_TIMER.ends;
const T_ACT_SPACE = SPACE_ENDS[1] + 0.004;

/** 固定的 v（水平向右） */
const V_FIX: V2 = [1.6, 0];
const U_LEN = 1.6;

function signed(value: number): string {
  return value.toFixed(2).replace('-', '−');
}

export function createViz() {
  // ── 第一节：二维楔积 = 有向面积 ───────────────────────────
  let plotA: Plot | null = null;
  let userTheta = Math.PI / 3;
  let lastA = 0;
  let areaRead: ReturnType<typeof readout> | null = null;

  const drawPlane = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    lastA = t;

    const { index, local } = phaseOf(t, PLANE_ENDS);
    // 幕 0：θ 从 0 转到初始角；幕 1/2：用滑杆的 θ
    const theta =
      index === 0 ? smoothstep(0.05, 0.9, local) * userTheta : userTheta;

    const u = dir2(theta, U_LEN);
    const v = V_FIX;
    const area = wedge2(u, v);

    plot.clear();

    // 坐标轴
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    // 平行四边形（有向面积）：面积的正负用冷暖区分
    const verts = parallelogram(u, v);
    const points = verts.map((p) => [p[0], p[1]] as [number, number]);
    const isNegative = area < 0;
    plot.area(points, {
      fill: isNegative ? 'var(--bm-chart-gap)' : 'var(--bm-chart-area)',
      opacity: 0.9,
    });

    // 两个向量
    plot.arrow([0, 0], [v[0], v[1]], { color: 'var(--bm-chart-line)', width: 2.6 });
    plot.text(v[0] * 1.12, v[1] + 0.2, 'v', { size: 15, color: 'var(--bm-chart-line)' });
    plot.arrow([0, 0], [u[0], u[1]], { color: 'var(--bm-accent)', width: 2.6 });
    plot.text(u[0] * 1.15, u[1] * 1.15, 'u', { size: 15, color: 'var(--bm-accent)' });

    // 夹角弧
    const arcSteps = 24;
    const arcPts: [number, number][] = [];
    for (let i = 0; i <= arcSteps; i += 1) {
      const a = (theta / arcSteps) * i;
      arcPts.push([Math.cos(a) * 0.6, Math.sin(a) * 0.6]);
    }
    plot.curve(arcPts, { color: 'var(--bm-fg-muted)', width: 1.4, dash: '3 3', opacity: 0.8 });

    areaRead?.set(signed(area));
  };

  // ── 第二节：三维体积形式 ─────────────────────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let userPhi = 0.8;
  let volRead: ReturnType<typeof readout> | null = null;

  const E1: V3 = [1.6, 0, 0];
  const E2: V3 = [0, 1.6, 0];

  const drawSpace = (t: number): void => {
    const scene = sceneB;
    if (!scene) return;
    lastB = t;

    const { index, local } = phaseOf(t, SPACE_ENDS);
    const phi = index === 0 ? smoothstep(0.05, 0.9, local) * userPhi : userPhi;
    const w = dir3(phi, 1.4);
    // 第三幕让 w 慢慢抬离 x-y 平面，展现「三根张出体积」
    const lift = index === 2 ? smoothstep(0.05, 0.85, local) : 0;
    const wEff: V3 = [w[0], w[1], lift * 1.2];

    const vol = wedge3(E1, E2, wEff);

    scene.begin();

    // 平行六面体：底 + 三个方向，用 polygon 拼出侧面
    const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const O: V3 = [0, 0, 0];
    const A = add(O, E1);
    const B = add(O, E2);
    const C = add(O, wEff);
    const AB = add(A, E2);
    const AC = add(A, wEff);
    const BC = add(B, wEff);
    const ABC = add(AB, wEff);

    const isNeg = vol < 0;
    const fill = isNeg ? PALETTE.warm : PALETTE.accent;

    // 底面平行四边形
    scene.polygon([O, A, AB, B], { fill, alpha: 0.14 });
    // 顶面
    scene.polygon([C, AC, ABC, BC], { fill, alpha: 0.14 });
    // 三个侧面
    scene.polygon([O, A, AC, C], { fill, alpha: 0.1 });
    scene.polygon([A, AB, ABC, AC], { fill, alpha: 0.1 });
    scene.polygon([B, AB, ABC, BC], { fill, alpha: 0.1 });

    // 三根向量（线最后画）
    scene.arrow(O, A, { color: PALETTE.line, width: 2.4 });
    scene.arrow(O, B, { color: PALETTE.line, width: 2.4 });
    scene.arrow(O, C, { color: PALETTE.strong, width: 2.8 });

    scene.label(A, 'e₁', { size: 12, color: PALETTE.muted });
    scene.label(B, 'e₂', { size: 12, color: PALETTE.muted });
    scene.label(C, 'w', { size: 13, color: PALETTE.strong });
    scene.point(O, { color: PALETTE.strong, radius: 3.4 });

    volRead?.set(signed(vol));

    scene.end();
  };

  return lesson(
    {
      title: '楔积是有向面积',
      intro: '两个向量不只有「张成的面积」，还带着方向 —— 交换顺序就变号。',
      seconds: PLANE_SECONDS,
      captions: [
        '转动 $u$：平行四边形面积 $u\\wedge v$ 随夹角连续变化，$v\\wedge u$ 与它差一个负号。',
        '拖 $\\theta$：$u$ 转到 $v$ 上方，面积变负 —— 方向反了。',
        '把 $u$ 压到 $v$ 上：面积归零。$u\\wedge u=0$ 正是「自己和自己张不成面」。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.0, 2.0],
          equal: true,
          padding: [24, 28, 48, 40],
        });
        drawPlane(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '楔积：反对称双线性',
          body: '交换两个因子变号，相同因子归零。',
          formula: 'u\\wedge v=-v\\wedge u,\\qquad \\alpha\\wedge\\alpha=0',
        });
        areaRead = readout(host, { label: 'u ∧ v', hint: '有向面积，负值表示方向相反' });
        slider(host, {
          label: 'u 的方向 θ',
          min: -Math.PI,
          max: Math.PI,
          step: 0.01,
          value: userTheta,
          onInput(value) {
            userTheta = value;
            if (ctx.progress <= T_ACT_PLANE) ctx.setProgress(T_ACT_PLANE);
            drawPlane(lastA);
          },
        });
        hint(host, '暖色 = 负面积（从 $u$ 转向 $v$ 是顺时针）。');
        drawPlane(0);
      },
      update(t) {
        drawPlane(t);
      },
    },
    {
      title: '体积形式 dx ∧ dy ∧ dz',
      intro: '三个向量张成一个平行六面体，它的有向体积就是三阶行列式。',
      seconds: SPACE_SECONDS,
      captions: [
        '$w$ 在底面上转：六面体被压成一张纸，体积 $dx\\wedge dy\\wedge dz$ 一直为 0。',
        '拖 $\\phi$：只有 $w$ 抬离底面，才真正张出体积。',
        '这就是体积形式：三根向量完全线性相关的瞬间，体积恰好为 0。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneB = new Scene3D(host, { yaw: -0.62, pitch: 0.4, label: '三个向量张成的平行六面体' });
        sceneB.onChange = () => drawSpace(lastB);
        drawSpace(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '体积形式',
          body: '作用在三个向量上 = 三阶行列式，交换任意两根变号。',
          formula: '(dx\\wedge dy\\wedge dz)(e_1,e_2,w)=\\det(e_1,e_2,w)',
        });
        volRead = readout(host, { label: '体积', hint: 'w 贴着底面时为 0' });
        slider(host, {
          label: 'w 的方位 φ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userPhi,
          onInput(value) {
            userPhi = value;
            if (ctx.progress <= T_ACT_SPACE) ctx.setProgress(T_ACT_SPACE);
            drawSpace(lastB);
          },
        });
        hint(host, '拖动画面可旋转视角，双击复位。');
        drawSpace(0);
      },
      update(t) {
        drawSpace(t);
      },
    },
  );
}
