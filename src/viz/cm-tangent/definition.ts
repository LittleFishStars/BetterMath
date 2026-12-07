/**
 * 切空间与切向量
 *
 * 一句话：切向量不是「方向」，而是「过这一点的曲线的速度」——
 * 形状完全不同的曲线，只要在 p 处速度相同，就代表同一个切向量。
 *
 * 第一节（动，3 幕）：球面 + 一条曲线 → 三条曲线共享同一速度 → 速度张成切平面。
 * 第二节（动 + 交互，3 幕）：p 沿纬线走，切平面一路跟随；最后铺满一层小切平面。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import {
  add,
  cross,
  curvedSamples,
  frameAt,
  mul,
  planePoint,
  spherePoint,
  unit,
  type V3,
} from './math';

const TIMER_A = timing([2.8, 3.6, 3.4]);
const TIMER_B = timing([3.0, 3.4, 3.6]);

/** 第一节固定的 p 与切向量 */
const P_PHI = 0.95;
const P_THETA = 0.92;
const P = spherePoint(P_PHI, P_THETA);
const FRAME = frameAt(P_PHI, P_THETA);
/** 单位切向量：两个切向基的组合，仍在切平面里 */
const V = unit(add(mul(0.78, FRAME.eTheta), mul(0.62, FRAME.ePhi)));
/** 与 V 垂直的另一个切向，用来给曲线加弯曲 */
const W = unit(cross(FRAME.normal, V));

const ARROW = 0.62;
const PLANE_HALF = 0.58;

/** 球面网格：u 是天顶角、v 是经度；两极附近留一点，避免退化四边形 */
const SPHERE_U: readonly [number, number] = [0.04, Math.PI - 0.04];
const SPHERE_V: readonly [number, number] = [0, Math.PI * 2];

/** 一层铺开的小切平面用的采样点 */
const COAT = Array.from({ length: 7 }, (_, i) => {
  const phi = 0.42 + (i % 4) * 0.5;
  const theta = (i * Math.PI * 2) / 7 + 0.3;
  return { phi, theta };
});

export function createViz() {
  // ── 第一节：曲线速度的等价类 ────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastA = 0;

  const drawA = (t: number): void => {
    lastA = t;
    const view = sceneA;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);

    // 三条曲线：弯曲系数不同，形状完全不同
    const others = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.5, local) : 1;
    const planeIn = index >= 2 ? smoothstep(0.05, 0.55, local) : 0;

    view.begin();
    view.surface((u, v) => spherePoint(u, v), {
      u: SPHERE_U,
      v: SPHERE_V,
      res: [18, 36],
      fill: PALETTE.accent,
      alpha: 0.16,
      seam: true,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.14,
    });

    // 注：线在面之后画，永远压在曲面之上
    for (const [bend, color, alpha, width] of [
      [0, PALETTE.strong, 1, 2.6],
      [-0.95, PALETTE.accentSoft, others, 2],
      [0.85, PALETTE.accentSoft, others, 2],
    ] as const) {
      if (alpha < 0.02) continue;
      view.curve(curvedSamples(P, V, W, bend), {
        color,
        width,
        opacity: alpha,
      });
    }

    // 速度箭头：三条曲线共用这一根
    view.arrow(P, add(P, mul(ARROW, V)), { color: PALETTE.strong, width: 2.6 });
    view.point(P, { color: PALETTE.strong, radius: 4.6 });
    view.label(add(P, mul(0.16, FRAME.normal)), 'p');

    if (others > 0.4) {
      view.label(add(P, mul(ARROW * 0.72, V)), 'v', { color: PALETTE.strong });
    }

    // 第三幕：切平面 + 两个基向量 + 法向
    if (planeIn > 0.01) {
      const corner = (u: number, v: number): V3 =>
        planePoint(P, FRAME.eTheta, FRAME.ePhi, u, v);
      view.polygon(
        [
          corner(-PLANE_HALF, -PLANE_HALF),
          corner(PLANE_HALF, -PLANE_HALF),
          corner(PLANE_HALF, PLANE_HALF),
          corner(-PLANE_HALF, PLANE_HALF),
        ],
        { fill: PALETTE.accent, alpha: 0.06 * planeIn, outline: PALETTE.muted, outlineDash: '5 4', outlineAlpha: 0.75 * planeIn },
      );
      view.arrow(P, add(P, mul(0.42, FRAME.eTheta)), {
        color: PALETTE.accentSoft,
        width: 1.6,
        opacity: planeIn,
      });
      view.arrow(P, add(P, mul(0.42, FRAME.ePhi)), {
        color: PALETTE.accentSoft,
        width: 1.6,
        opacity: planeIn,
      });
      view.arrow(P, add(P, mul(0.6, FRAME.normal)), {
        color: PALETTE.muted,
        width: 1.6,
        dash: '5 4',
        opacity: planeIn,
      });
      view.label(add(P, mul(0.68, FRAME.normal)), 'n', { color: PALETTE.muted });
      view.label(add(P, add(mul(0.5, FRAME.eTheta), mul(0.14, FRAME.normal))), 'θ', {
        color: PALETTE.accentSoft,
        size: 12,
      });
      view.label(add(P, add(mul(0.42, FRAME.ePhi), mul(0.1, FRAME.normal))), 'φ', {
        color: PALETTE.accentSoft,
        size: 12,
      });
    }

    view.end();
  };

  // ── 第二节：切平面随点移动 ──────────────────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  const lat = { phi: 1.0 };
  let readsB: {
    point: ReturnType<typeof readout>;
    plane: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (t: number): void => {
    lastB = t;
    const view = sceneB;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);

    // θ 全程连续地走：拖进度条时 p 平滑地沿纬线移动
    const theta = Math.PI * (0.24 + 1.42 * t);
    const p = spherePoint(lat.phi, theta);
    const frame = frameAt(lat.phi, theta);

    const coatIn = index >= 2 ? smoothstep(0.15, 0.8, local) : 0;
    const normalIn = index >= 1 ? smoothstep(0.1, 0.6, local) : 0.45;

    view.begin();
    view.surface((u, v) => spherePoint(u, v), {
      u: SPHERE_U,
      v: SPHERE_V,
      res: [18, 36],
      fill: PALETTE.accent,
      alpha: 0.16,
      seam: true,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.14,
    });

    // 一层小切平面：同类元素多了要稀释 alpha，否则糊成一片
    if (coatIn > 0.01) {
      const alpha = 0.6 * coatIn * Math.min(1, 3 / COAT.length);
      for (const spot of COAT) {
        const q = spherePoint(spot.phi, spot.theta);
        const f = frameAt(spot.phi, spot.theta);
        const r = 0.3;
        view.polygon(
          [
            planePoint(q, f.eTheta, f.ePhi, -r, -r),
            planePoint(q, f.eTheta, f.ePhi, r, -r),
            planePoint(q, f.eTheta, f.ePhi, r, r),
            planePoint(q, f.eTheta, f.ePhi, -r, r),
          ],
          { fill: PALETTE.accent, alpha: 0, outline: PALETTE.accentSoft, outlineDash: '4 4', outlineAlpha: alpha },
        );
      }
    }

    // 当前这一张切平面
    const r = 0.52;
    view.polygon(
      [
        planePoint(p, frame.eTheta, frame.ePhi, -r, -r),
        planePoint(p, frame.eTheta, frame.ePhi, r, -r),
        planePoint(p, frame.eTheta, frame.ePhi, r, r),
        planePoint(p, frame.eTheta, frame.ePhi, -r, r),
      ],
      {
        fill: PALETTE.accent,
        alpha: 0.08,
        outline: PALETTE.muted,
        outlineDash: '5 4',
        outlineAlpha: 0.8,
      },
    );

    // 半径（法向）与 p
    view.arrow([0, 0, 0], p, {
      color: PALETTE.muted,
      width: 1.4,
      dash: '4 4',
      opacity: 0.5 + 0.5 * normalIn,
    });
    view.arrow(p, add(p, mul(0.52, frame.normal)), {
      color: PALETTE.strong,
      width: 2,
      opacity: normalIn,
    });
    view.point(p, { color: PALETTE.strong, radius: 4.8 });
    view.label(add(p, mul(0.2, frame.normal)), 'p');
    if (index >= 1) {
      view.label(add(p, mul(0.62, frame.normal)), 'n', { color: PALETTE.muted });
    }
    if (index === 2) {
      view.label(add(p, mul(0.34, frame.eTheta)), 'TₚS²', {
        color: PALETTE.default,
        size: 12,
      });
    }

    view.end();

    readsB?.point.set(
      `(${p[0].toFixed(2)}, ${p[1].toFixed(2)}, ${p[2].toFixed(2)})`,
    );
    readsB?.plane.set(
      `${frame.normal[0].toFixed(2)}x + ${frame.normal[1].toFixed(2)}y + ${frame.normal[2].toFixed(2)}z = 1`,
    );
  };

  return lesson(
    {
      title: '速度相同的曲线',
      intro: '球面上没法「平移一个向量」，但可以让一条曲线穿过某点，看它在那一刻走得多快。',
      seconds: [2.8, 3.6, 3.4],
      captions: [
        '球面上取一点 $p$，过它画一条曲线，速度就是那根箭头。',
        '三条毫不相干的曲线，在 $p$ 处速度相同 —— 同一个切向量。',
        '所有这样的速度张成切平面 $T_pS^2$，它垂直于半径。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneA = new Scene3D(host, { yaw: -0.72, pitch: 0.36, padding: 0.2, label: '球面、过点的曲线与切平面' });
        sceneA.onChange = () => drawA(lastA);
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '定义',
          body: '两条过 $p$ 的曲线，若在 $p$ 处速度相同，就规定它们代表同一个切向量。',
          formula: 'T_pS^2=\\{\\dot\\gamma(0)\\mid \\gamma(0)=p\\}',
        });
        hint(host, '拖动画布旋转视角，双击复位；对比三条曲线在 $p$ 处的箭头。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '切平面跟着点走',
      intro: '把 $p$ 沿纬线推着走，看看它的切平面怎么变。',
      seconds: [3.0, 3.4, 3.6],
      captions: [
        '让 $p$ 沿纬线走，切平面一路平移、转动。',
        '不论走到哪，切平面都垂直于半径 $\\mathbf{n}$。',
        '每点一束平面，合起来就是球面的切丛。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneB = new Scene3D(host, { yaw: -0.62, pitch: 0.34, padding: 0.22, label: '切平面随点移动' });
        sceneB.onChange = () => drawB(lastB);
        drawB(0);
      },
      mountPanel(host) {
        readsB = {
          point: readout(host, { label: 'p 的位置' }),
          plane: readout(host, { label: '切平面' }),
        };
        slider(host, {
          label: '纬度 φ₀',
          min: 0.35,
          max: 2.5,
          step: 0.01,
          value: lat.phi,
          onInput(value) {
            lat.phi = value;
            drawB(lastB);
          },
        });
        hint(host, '拖纬度 $\\varphi_0$，看 $p$ 沿纬线走、切平面跟着转动。');
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
