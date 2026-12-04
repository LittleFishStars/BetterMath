/**
 * 向量丛与张量丛
 *
 * 一句话：向量丛就是「每个点各粘一个向量空间」，这些纤维拼成整体；
 * 纤维能整体拉直成直积的，叫平凡丛。
 *
 * 第一节（平凡丛）：底空间是圆 S¹，每点粘一条竖直的纤维 ℝ，
 *   总空间是圆柱 S¹×ℝ。底点滑到哪，纤维就跟到哪 —— 这是「局部平凡」最直观的样子。
 * 第二节（切丛）：底空间是球 S²，每点的纤维是二维切平面 T_pS²。
 *   每一点都有一个自己的切平面，把它们拼起来就是切丛 TM。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import { circlePoint, fiberPoint, spherePoint, tangentPoint } from './math';

const TRIVIAL_SECONDS = [3.2, 3.6, 3.0];
const TRIVIAL_TIMER = timing(TRIVIAL_SECONDS);
const TRIVIAL_ENDS = TRIVIAL_TIMER.ends;
const T_ACT_TRIVIAL = TRIVIAL_ENDS[1] + 0.004;

const TANGENT_SECONDS = [3.2, 3.6, 3.0];
const TANGENT_TIMER = timing(TANGENT_SECONDS);
const TANGENT_ENDS = TANGENT_TIMER.ends;
const T_ACT_TANGENT = TANGENT_ENDS[1] + 0.004;

/** 纤维显示半径（截取 |z| ≤ FIBER_HALF） */
const FIBER_HALF = 1.5;

function arc(f: (s: number) => V3, from: number, to: number, count: number): V3[] {
  return Array.from({ length: count + 1 }, (_, i) => f(from + ((to - from) * i) / count));
}

export function createViz() {
  // ── 第一节：平凡丛 = 圆柱 ────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastA = 0;
  let userThetaA = 0.8;
  let fiberRead: ReturnType<typeof readout> | null = null;

  const drawTrivial = (t: number): void => {
    const scene = sceneA;
    if (!scene) return;
    lastA = t;

    const { index, local } = phaseOf(t, TRIVIAL_ENDS);
    const theta = index === 0 ? smoothstep(0.05, 0.9, local) * userThetaA : userThetaA;
    // 幕 0：纤维一条条长出，铺成圆柱；幕 1/2：全部纤维 + 高亮当前纤维
    const grow = index === 0 ? smoothstep(0.05, 0.9, local) : 1;

    scene.begin();

    // 圆柱面（纤维扫过圆）——用一个细环 + 若干母线近似
    const SEGMENTS = 32;
    for (let i = 0; i < SEGMENTS; i += 1) {
      const a0 = (i / SEGMENTS) * Math.PI * 2;
      const a1 = ((i + 1) / SEGMENTS) * Math.PI * 2;
      const p0 = circlePoint(a0);
      const p1 = circlePoint(a1);
      const t0 = fiberPoint(a0, FIBER_HALF);
      const t1 = fiberPoint(a1, FIBER_HALF);
      const b0 = fiberPoint(a0, -FIBER_HALF);
      const b1 = fiberPoint(a1, -FIBER_HALF);
      scene.polygon([p0, p1, t1, t0], { fill: PALETTE.accent, alpha: 0.05, seam: false });
      scene.polygon([p0, p1, b1, b0], { fill: PALETTE.accent, alpha: 0.05, seam: false });
    }

    // 底圆
    scene.curve(arc(circlePoint, 0, Math.PI * 2, 64), {
      color: PALETTE.line,
      width: 2.6,
    });

    // 纤维（几条淡线 + 当前纤维高亮）
    const fiberCount = Math.round(7 * grow);
    for (let k = 0; k < fiberCount; k += 1) {
      const a = (k / 7) * Math.PI * 2;
      const active = index >= 1 && Math.abs(a - theta) < 0.12;
      scene.curve(
        [fiberPoint(a, -FIBER_HALF), fiberPoint(a, FIBER_HALF)],
        active
          ? { color: PALETTE.strong, width: 3, opacity: 1 }
          : { color: PALETTE.accentSoft, width: 1.4, opacity: 0.4 },
      );
    }

    // 当前底点与纤维端点
    const p = circlePoint(theta);
    scene.point(p, { color: PALETTE.strong, radius: 4.4 });
    scene.label(p, 'p', { size: 13, color: PALETTE.strong });
    if (index >= 1) {
      const top = fiberPoint(theta, FIBER_HALF);
      const bot = fiberPoint(theta, -FIBER_HALF);
      scene.arrow(p, top, { color: PALETTE.strong, width: 2.4 });
      scene.arrow(p, bot, { color: PALETTE.muted, width: 1.6 });
      scene.label(top, '纤维 ℝ', { size: 12, color: PALETTE.strong });
    }

    fiberRead?.set(`(${Math.cos(theta).toFixed(2)}, ${Math.sin(theta).toFixed(2)})`);

    scene.end();
  };

  // ── 第二节：切丛 TM（S²）────────────────────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let userThetaB = 0.6;
  let userPhiB = 1.1;
  let tangentRead: ReturnType<typeof readout> | null = null;

  const drawTangent = (t: number): void => {
    const scene = sceneB;
    if (!scene) return;
    lastB = t;

    const { index, local } = phaseOf(t, TANGENT_ENDS);
    const theta = index === 0 ? smoothstep(0.05, 0.9, local) * userThetaB : userThetaB;
    const phi = userPhiB;
    const showPlane = index >= 1;
    const patchGrow = index === 2 ? 0.55 + 0.45 * smoothstep(0.05, 0.9, local) : 0.55;

    scene.begin();

    // 球面
    scene.surface(
      (u, v) => spherePoint(u, v),
      {
        u: [0, Math.PI * 2],
        v: [0.15, Math.PI - 0.15],
        res: [32, 16],
        fill: PALETTE.accent,
        alpha: 0.1,
        wire: PALETTE.accentSoft,
        wireAlpha: 0.13,
      },
    );

    const p = spherePoint(theta, phi);

    // 法向（半径方向）与切平面
    scene.arrow(p, [p[0] * 1.5, p[1] * 1.5, p[2] * 1.5], {
      color: PALETTE.muted,
      width: 1.6,
    });
    scene.label([p[0] * 1.55, p[1] * 1.55, p[2] * 1.55], 'n', { size: 12, color: PALETTE.muted });

    if (showPlane) {
      // 切平面：由 eθ、eφ 张成的平行四边形（不填充，只描虚线框）
      const s = patchGrow;
      const c00 = tangentPoint(theta, phi, -s, -s);
      const c10 = tangentPoint(theta, phi, s, -s);
      const c11 = tangentPoint(theta, phi, s, s);
      const c01 = tangentPoint(theta, phi, -s, s);
      scene.polygon([c00, c10, c11, c01], {
        fill: PALETTE.accent,
        alpha: 0.05,
        outline: PALETTE.muted,
        outlineDash: '5 5',
        outlineAlpha: 0.6,
      });

      // 两个基向量
      const tip1 = tangentPoint(theta, phi, s * 1.15, 0);
      const tip2 = tangentPoint(theta, phi, 0, s * 1.15);
      scene.arrow(p, tip1, { color: PALETTE.accent, width: 2.4 });
      scene.arrow(p, tip2, { color: PALETTE.accent, width: 2.4 });
      scene.label(tip1, 'eθ', { size: 12, color: PALETTE.accent });
      scene.label(tip2, 'eφ', { size: 12, color: PALETTE.accent });
    }

    scene.point(p, { color: PALETTE.strong, radius: 4.4 });
    scene.label(p, 'p', { size: 13, color: PALETTE.strong });

    tangentRead?.set(`(${p[0].toFixed(2)}, ${p[1].toFixed(2)}, ${p[2].toFixed(2)})`);

    scene.end();
  };

  return lesson(
    {
      title: '平凡丛：圆柱 S¹ × ℝ',
      intro: '每个点粘一条纤维，把它们拼起来，得到一个整体 —— 这就是丛。',
      seconds: TRIVIAL_SECONDS,
      captions: [
        '一条条纤维沿圆铺开，拼成一个圆柱面 —— 总空间。',
        '拖 $\\theta$：底点走到哪，纤维就跟到哪，每条纤维都是同一条 $\\mathbb{R}$。',
        '这个丛整体就是直积 $S^1\\times\\mathbb{R}$，所以叫平凡丛。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneA = new Scene3D(host, { yaw: -0.6, pitch: 0.42, label: '圆上的平凡丛（圆柱）' });
        sceneA.onChange = () => drawTrivial(lastA);
        drawTrivial(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '平凡丛',
          body: '总空间 = 底空间 × 纤维，整体能拉直成直积。',
          formula: 'E=S^1\\times\\mathbb{R},\\qquad \\pi(\\theta,t)=\\theta',
        });
        fiberRead = readout(host, { label: '底点 p(θ)', hint: '纤维 = 过 p 的竖直线' });
        slider(host, {
          label: '底点 θ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userThetaA,
          onInput(value) {
            userThetaA = value;
            if (ctx.progress <= T_ACT_TRIVIAL) ctx.setProgress(T_ACT_TRIVIAL);
            drawTrivial(lastA);
          },
        });
        hint(host, '投影 $\\pi$ 把纤维上每个点送回底点。');
        drawTrivial(0);
      },
      update(t) {
        drawTrivial(t);
      },
    },
    {
      title: '切丛 TM：每点一个切平面',
      intro: '球面上每一点都有自己二维的切平面，拼起来就是切丛 TM。',
      seconds: TANGENT_SECONDS,
      captions: [
        '球面上一点 $p$：法向 $n$ 垂直向外，切平面与它垂直。',
        '拖 $\\theta$：切平面随 $p$ 一起动，两个基向量 $e_\\theta,e_\\varphi$ 张出 $T_pS^2$。',
        '每一点的 $T_pS^2$ 都是二维，但把它们拼起来，总空间是四维的。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneB = new Scene3D(host, { yaw: -0.62, pitch: 0.34, label: '球面的切丛（局部）' });
        sceneB.onChange = () => drawTangent(lastB);
        drawTangent(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '切丛 TM',
          body: '纤维是切空间 T_pS²，维数 = 底维数 = 2。',
          formula: 'TM=\\bigsqcup_{p\\in S^2} T_pS^2,\\qquad \\dim TM = 4',
        });
        tangentRead = readout(host, { label: '点 p', hint: '球面上的坐标' });
        slider(host, {
          label: '经度 θ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userThetaB,
          onInput(value) {
            userThetaB = value;
            if (ctx.progress <= T_ACT_TANGENT) ctx.setProgress(T_ACT_TANGENT);
            drawTangent(lastB);
          },
        });
        slider(host, {
          label: '纬度 φ',
          min: 0.3,
          max: Math.PI - 0.3,
          step: 0.01,
          value: userPhiB,
          onInput(value) {
            userPhiB = value;
            if (ctx.progress <= T_ACT_TANGENT) ctx.setProgress(T_ACT_TANGENT);
            drawTangent(lastB);
          },
        });
        hint(host, '余切丛 $T^*M$ 同理：每点换成余切空间（线性泛函）。');
        drawTangent(0);
      },
      update(t) {
        drawTangent(t);
      },
    },
  );
}
