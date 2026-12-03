/**
 * 切空间与切映射
 *
 * 一句话：切向量就是「过这一点的曲线在这一点的速度」，速度相同的曲线视为同一个
 * 切向量；切映射则把速度按雅可比推过去。
 *
 * 第一节（S²）：两条完全不同的曲线在 p 处速度都是 v —— 它们代表同一个切向量；
 *   所有这样的速度张成二维的切平面 T_pS²。
 * 第二节（ℝ²）：F(x,y)=(x+0.3y², y+0.2x²)。把曲线推过去、把速度推过去，
 *   推前的矩阵就是雅可比 J，作用在切平面上是线性的。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import {
  P0,
  P2_POINT,
  V0,
  applyJ,
  greatCircle,
  imageOffset,
  jacobian,
  pushCurve,
  sphereAt,
  tangentPatch,
  tangentTip,
  unitDir,
  type V2,
} from './math';

const SPHERE_SECONDS = [3.2, 4.4, 3.6];
const SPHERE_TIMER = timing(SPHERE_SECONDS);
const SPHERE_ENDS = SPHERE_TIMER.ends;
const T_ACT_TANGENT = SPHERE_ENDS[1] + 0.004;

const PLANE_SECONDS = [3.2, 4.4, 3.6];
const PLANE_TIMER = timing(PLANE_SECONDS);
const PLANE_ENDS = PLANE_TIMER.ends;

/** 速度箭头长度：|v| = 1，画成单位长 */
const SPEED = 1;

/** 第二节：两个画框的比例与中心 */
const PANE_K = 0.92;
const PANE_CX = 2.25;

function arcOf(f: (s: number) => V3, from: number, to: number, count: number): V3[] {
  return Array.from({ length: count + 1 }, (_, i) => f(from + ((to - from) * i) / count));
}

export function createViz() {
  // ── 第一节：球面上的切向量 ────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastA = 0;
  let userPhi = 0.9;
  let tangentReads: { comp: ReturnType<typeof readout>; len: ReturnType<typeof readout> } | null = null;

  const drawSphere = (t: number): void => {
    const scene = sceneA;
    if (!scene) return;
    lastA = t;

    const { index, local } = phaseOf(t, SPHERE_ENDS);
    const grow = index === 0 ? smoothstep(0.04, 0.9, local) : 1;
    const sMax = 0.95 * grow;
    const showSecond = index >= 1;
    const showPlane = index >= 2;

    scene.begin();

    // 球面
    scene.surface(sphereAt, {
      u: [0, Math.PI * 2],
      v: [0, Math.PI],
      res: [30, 16],
      fill: PALETTE.accent,
      alpha: 0.1,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.13,
    });

    // 两条曲线：都在 p 处以速度 v 出发
    if (sMax > 1e-3) {
      scene.curve(arcOf(greatCircle, -sMax, sMax, 64), {
        color: PALETTE.line,
        width: 2.6,
        opacity: 0.95,
      });
      if (showSecond) {
        scene.curve(arcOf(pushCurve, -sMax, sMax, 64), {
          color: PALETTE.strong,
          width: 2,
          dash: '5 4',
          opacity: 0.8,
        });
      }
    }

    // 切平面（第三幕才出现）
    if (showPlane) {
      const patch = tangentPatch(1.3);
      scene.polygon(patch, {
        fill: PALETTE.accent,
        alpha: 0.08,
        outline: PALETTE.muted,
        outlineDash: '5 5',
        outlineAlpha: 0.55,
      });
      // 两条基方向
      scene.arrow(P0, tangentTip(0, 1.1), { color: PALETTE.accentSoft, width: 1.6 });
      scene.arrow(P0, tangentTip(Math.PI / 2, 1.1), { color: PALETTE.accentSoft, width: 1.6 });
      scene.label(tangentTip(0, 1.1), 'e₁', { size: 12, color: PALETTE.muted });
      scene.label(tangentTip(Math.PI / 2, 1.1), 'e₂', { size: 12, color: PALETTE.muted });
    }

    // 速度箭头
    const tip: V3 = [P0[0] + V0[0] * SPEED, P0[1] + V0[1] * SPEED, P0[2] + V0[2] * SPEED];
    scene.arrow(P0, tip, { color: PALETTE.strong, width: 2.4 });
    scene.point(P0, { color: PALETTE.strong, radius: 4 });
    scene.label(P0, 'p', { size: 13, color: PALETTE.strong });
    scene.label(tip, 'v', { size: 13, color: PALETTE.strong });

    // 第三幕：滑杆给出的切方向
    if (showPlane) {
      const dirTip = tangentTip(userPhi, 1.25);
      scene.arrow(P0, dirTip, { color: PALETTE.accent, width: 2.6 });
      scene.label(dirTip, 'w', { size: 12, color: PALETTE.accent });
      tangentReads?.comp.set(`(${Math.cos(userPhi).toFixed(2)}, ${Math.sin(userPhi).toFixed(2)})`);
    }
    tangentReads?.len.set(sMax === 0 ? '—' : '|v| = 1');

    scene.end();
  };

  // ── 第二节：ℝ² 上的推前 ───────────────────────────────────
  let plotB: Plot | null = null;
  let planeReads: { v: ReturnType<typeof readout>; w: ReturnType<typeof readout>; det: ReturnType<typeof readout> } | null =
    null;

  const J = jacobian(P2_POINT);

  const toWorld = (side: -1 | 1, local: V2): [number, number] => [
    side * PANE_CX + local[0] * PANE_K,
    local[1] * PANE_K,
  ];

  const drawPane = (plot: Plot, side: -1 | 1): void => {
    // 每个画框自己的浅网格
    for (const k of [-1, -0.5, 0.5, 1]) {
      plot.segment(toWorld(side, [k, -1.6]), toWorld(side, [k, 1.6]), {
        color: 'var(--bm-chart-grid)',
        width: 1,
        opacity: 0.85,
      });
      plot.segment(toWorld(side, [-1.6, k]), toWorld(side, [1.6, k]), {
        color: 'var(--bm-chart-grid)',
        width: 1,
        opacity: 0.85,
      });
    }
  };

  const drawPlane = (t: number): void => {
    const plot = plotB;
    if (!plot) return;

    const { index, local } = phaseOf(t, PLANE_ENDS);
    const phi = index === 1 ? local * Math.PI * 2 : 0.6435;
    const grow = index === 0 ? smoothstep(0.05, 0.85, local) : 1;
    const sMax = 1.45 * grow;
    const v = unitDir(phi);
    const w = applyJ(J, v);

    plot.clear();
    drawPane(plot, -1);
    drawPane(plot, 1);

    // 两个画框的中心
    plot.dot(...toWorld(-1, [0, 0]), { r: 5, fill: 'var(--bm-chart-dot)' });
    plot.text(...toWorld(-1, [0, 0.16]), 'p', { size: 15, color: 'var(--bm-fg-strong)' });
    plot.dot(...toWorld(1, [0, 0]), { r: 5, fill: 'var(--bm-chart-dot)' });
    plot.text(...toWorld(1, [0, 0.16]), 'F(p)', { size: 15, color: 'var(--bm-fg-strong)' });

    // 两个画框之间的映射箭头
    plot.arrow([-0.62, 0], [0.62, 0], { color: 'var(--bm-chart-outline)', width: 1.6, dash: '5 5' });
    plot.text(0, 0.32, 'F', { size: 17, color: 'var(--bm-fg-muted)', italic: true });

    // 域里的曲线 p + s·v
    const domainCurve: [number, number][] = [];
    for (let i = 0; i <= 48; i += 1) {
      const s = -sMax + (2 * sMax * i) / 48;
      domainCurve.push(toWorld(-1, [s * v[0], s * v[1]]));
    }
    plot.curve(domainCurve, { color: 'var(--bm-chart-line)', width: 2.6 });

    // 像曲线：真正的 F(p + s·v) − F(p)
    const imageCurvePoints: [number, number][] = [];
    for (let i = 0; i <= 48; i += 1) {
      const s = -sMax + (2 * sMax * i) / 48;
      imageCurvePoints.push(toWorld(1, imageOffset(s, phi)));
    }
    plot.curve(imageCurvePoints, { color: 'var(--bm-chart-line)', width: 2.6 });

    // 第一幕之后的单位圆与它的像（椭圆）
    if (index >= 1) {
      const ring: [number, number][] = Array.from({ length: 121 }, (_, i) => {
        const a = (i / 120) * Math.PI * 2;
        return toWorld(-1, [Math.cos(a), Math.sin(a)]);
      });
      plot.curve(ring, { color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 5', opacity: 0.9 });

      const ellipse: [number, number][] = Array.from({ length: 161 }, (_, i) => {
        const a = (i / 160) * Math.PI * 2;
        return toWorld(1, applyJ(J, [Math.cos(a), Math.sin(a)]));
      });
      plot.curve(ellipse, { color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 5', opacity: 0.9 });
    }

    // 第三幕：把 v 拆成两个基向量，像按同样的系数拼起来
    if (index >= 2) {
      const e1 = applyJ(J, [1, 0]);
      const e2 = applyJ(J, [0, 1]);
      const a = v[0];
      const b = v[1];
      plot.segment(toWorld(1, [0, 0]), toWorld(1, [e1[0], e1[1]]), {
        color: 'var(--bm-accent)',
        width: 1.8,
        opacity: 0.9,
      });
      plot.segment(toWorld(1, [0, 0]), toWorld(1, [e2[0], e2[1]]), {
        color: 'var(--bm-accent)',
        width: 1.8,
        opacity: 0.9,
      });
      plot.segment(toWorld(1, [e1[0] * a, e1[1] * a]), toWorld(1, [w[0], w[1]]), {
        color: 'var(--bm-fg-a22)',
        width: 1.4,
        dash: '4 4',
      });
      plot.segment(toWorld(1, [e2[0] * b, e2[1] * b]), toWorld(1, [w[0], w[1]]), {
        color: 'var(--bm-fg-a22)',
        width: 1.4,
        dash: '4 4',
      });
      plot.text(...toWorld(1, [e1[0] * 0.62, e1[1] * 0.62]), 'J e₁', {
        size: 13,
        color: 'var(--bm-accent)',
      });
      plot.text(...toWorld(1, [e2[0] * 0.7, e2[1] * 0.7]), 'J e₂', {
        size: 13,
        color: 'var(--bm-accent)',
      });
    }

    // 速度箭头与它的像
    plot.arrow(toWorld(-1, [0, 0]), toWorld(-1, [v[0], v[1]]), {
      color: 'var(--bm-accent)',
      width: 2.2,
    });
    plot.text(...toWorld(-1, [v[0] * 1.12, v[1] * 1.12]), 'v', {
      anchor: 'start',
      size: 15,
      color: 'var(--bm-accent)',
    });
    plot.arrow(toWorld(1, [0, 0]), toWorld(1, [w[0], w[1]]), {
      color: 'var(--bm-accent)',
      width: 2.2,
    });
    plot.text(...toWorld(1, [w[0] * 1.1, w[1] * 1.1]), 'F∗v', {
      anchor: 'start',
      size: 15,
      color: 'var(--bm-accent)',
    });

    planeReads?.v.set(`(${v[0].toFixed(2)}, ${v[1].toFixed(2)})`);
    planeReads?.w.set(`(${w[0].toFixed(2)}, ${w[1].toFixed(2)})`);
    planeReads?.det.set((J.a * J.d - J.b * J.c).toFixed(2));
  };

  return lesson(
    {
      title: '切向量是曲线在这里的速度',
      intro: '同一个切向量可以有无数条曲线代表它 —— 只要在这一点速度相同。',
      seconds: SPHERE_SECONDS,
      captions: [
        '球面上一条曲线经过 p，它在这一刻的速度 v 就是 p 处的一个切向量。',
        '换一条完全不同的小曲线，只要速度还是 $v$，就是同一个切向量：速度的等价类。',
        '所有速度张成的平面就是切空间 $T_pS^2$：二维，方向由滑杆取。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneA = new Scene3D(host, { yaw: -0.66, pitch: 0.3, label: '球面、曲线与切平面' });
        sceneA.onChange = () => drawSphere(lastA);
        drawSphere(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: 'T_pS² = p 的正交补',
          body: '球面上的切向量都垂直于半径：作为导子，它沿半径方向恒为 0。',
          formula: 'T_pS^2=\\{v:\\ p\\cdot v=0\\}\\cong\\mathbb{R}^2',
        });
        tangentReads = {
          comp: readout(host, { label: 'w 的坐标 (cos φ, sin φ)', value: '(0.62, 0.78)' }),
          len: readout(host, { label: '速度大小', hint: '两条曲线的 v 完全相同' }),
        };
        slider(host, {
          label: '切方向 φ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userPhi,
          onInput(value) {
            userPhi = value;
            if (ctx.progress <= T_ACT_TANGENT) ctx.setProgress(T_ACT_TANGENT);
            drawSphere(lastA);
          },
        });
        hint(host, '曲线的参数化可以任意改，速度不能 —— 改了就换了切向量。');
        drawSphere(0);
      },
      update(t) {
        drawSphere(t);
      },
    },
    {
      title: '推前：速度按雅可比走',
      intro: '把曲线推过去，它的速度就被 F 的雅可比矩阵推过去。',
      seconds: PLANE_SECONDS,
      captions: [
        '左边是 $\\mathbb{R}^2$ 里的曲线，右边是它被 $F$ 推过去的样子；箭头就是 $v$ 与 $F_*v$。',
        '让 v 转一整圈：像画出一个椭圆 —— F∗ 是线性的，它把圆压成了椭圆。',
        '拆成两个基向量：$J$ 把 $v=ae_1+be_2$ 送到 $a\\,Je_1+b\\,Je_2$，线性就是这么来的。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-4.3, 4.3],
          yDomain: [-1.9, 1.9],
          equal: true,
          padding: [26, 30, 48, 40],
        });
        drawPlane(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'F(x,y) = (x + 0.3y², y + 0.2x²)',
          body: '在 p=(1,2) 处的雅可比：det = 0.52 ≠ 0，所以 F 在 p 附近可逆。',
          formula: 'J=\\begin{pmatrix}1 & 1.2\\\\ 0.4 & 1\\end{pmatrix}',
        });
        planeReads = {
          v: readout(host, { label: 'v' }),
          w: readout(host, { label: 'F∗v = J v' }),
          det: readout(host, { label: 'det J' }),
        };
        hint(host, '推前 $F_{*,p}:T_p\\mathbb{R}^2\\to T_{F(p)}\\mathbb{R}^2$ 就是 $v\\mapsto Jv$。');
        drawPlane(0);
      },
      update(t) {
        drawPlane(t);
      },
    },
  );
}