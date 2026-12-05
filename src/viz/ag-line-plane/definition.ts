/**
 * 直线与平面方程
 *
 * 一句话：平面被一个法向量 $\\vec n$ 钉住：$n\\cdot(r-r_0)=0$；
 * 直线被一个方向向量 $\\vec d$ 穿起：$r=r_0+t\\,d$。
 * 两式联立就得到交点 —— 命中时残差归零。
 *
 * 第一节（平面、可转）：法向量立着，一张平面铺开；探测点 $R$ 上下移动，
 * 残差 $n\\cdot(R-r_0)$ 用暖色标出「还差多少」，落在平面上正好为 0。
 * 第二节（直线，可拖 $t$）：点沿直线走，残差归零的那一格就是交点。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  dot,
  fmt,
  lineAt,
  mul,
  norm,
  planeResidual,
  pointPlaneDistance,
  sub,
  type V3,
} from './math';

const TIMER_A = timing([3.4, 4.4, 4.4]);
const TIMER_B = timing([3.6, 4.6, 4.0]);

const N: V3 = [0.4, 0.3, 1];
const ORIGIN: V3 = [0, 0, 0];
const nLen = norm(N);
const unitN: V3 = mul(N, 1 / nLen);

/** 与 n 垂直的两个方向，用来铺那张平面 */
const rawU: V3 = [N[1], -N[0], 0];
const U: V3 = mul(rawU, 1 / Math.hypot(rawU[0], rawU[1]));
const crossNU: V3 = [
  N[1] * U[2] - N[2] * U[1],
  N[2] * U[0] - N[0] * U[2],
  N[0] * U[1] - N[1] * U[0],
];
const V: V3 = mul(crossNU, 1 / norm(crossNU));

/** 平面片：过 ORIGIN，由 U、V 张成 */
const planePatch = (half: number): V3[] => [
  [ORIGIN[0] - half * U[0] - half * V[0], ORIGIN[1] - half * U[1] - half * V[1], ORIGIN[2] - half * U[2] - half * V[2]],
  [ORIGIN[0] + half * U[0] - half * V[0], ORIGIN[1] + half * U[1] - half * V[1], ORIGIN[2] + half * U[2] - half * V[2]],
  [ORIGIN[0] + half * U[0] + half * V[0], ORIGIN[1] + half * U[1] + half * V[1], ORIGIN[2] + half * U[2] + half * V[2]],
  [ORIGIN[0] - half * U[0] + half * V[0], ORIGIN[1] - half * U[1] + half * V[1], ORIGIN[2] - half * U[2] + half * V[2]],
];

export function createViz() {
  // ── 第一节：点法式 ──────────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastA = 0;
  let rz = 1.1; // 探测点的高度
  let readRes: ReturnType<typeof readout> | null = null;
  let readDist: ReturnType<typeof readout> | null = null;

  const R = (): V3 => [1.2, 0.8, rz];

  const drawA = (t: number): void => {
    lastA = t;
    const view = sceneA;
    if (!view) return;
    const ph = phaseOf(t, TIMER_A.ends);
    const index = ph.index;
    const local = ph.local;

    const r = R();
    const res = planeResidual(N, ORIGIN, r);
    const foot: V3 = sub(r, mul(unitN, res / nLen));
    const planeFade = index === 0 ? smoothstep(0.1, 0.9, local) : 1;

    view.begin();

    // 平面：先只有法向量，再铺开平面
    if (index >= 1) {
      view.polygon(planePatch(2.2), {
        fill: PALETTE.accent,
        alpha: 0.16 * planeFade,
        outline: PALETTE.accent,
        outlineAlpha: 0.65 * planeFade,
        outlineDash: '5 5',
      });
    }

    // 法向量 n：从钉住的点出发，永远垂直于平面
    view.arrow(ORIGIN, mul(unitN, 1.4), { color: PALETTE.strong, width: 3 });
    view.label(mul(unitN, 1.25), 'n', { size: 14, color: PALETTE.strong });
    view.point(ORIGIN, { color: PALETTE.strong, radius: 4 });
    view.label([0, 0, -0.15], 'r₀', { size: 13, color: PALETTE.muted });

    // 第二幕起：探测点 R 与它到平面的垂线（暖色 = 还没落在平面上）
    if (index >= 1) {
      view.point(r, { color: PALETTE.strong, radius: 4.6 });
      view.label([r[0] + 0.12, r[1] + 0.12, r[2] + 0.1], 'R', { size: 13, color: PALETTE.strong });
      if (Math.abs(res) > 1e-6) {
        view.arrow(r, foot, { color: PALETTE.warm, width: 1.8, dash: '4 4' });
        view.point(foot, { color: PALETTE.warm, radius: 3.2 });
      }
      // 残差归零时给一个清晰的落点
      if (Math.abs(res) < 0.02) {
        view.point(foot, { color: PALETTE.accent, radius: 6 });
        view.label([foot[0], foot[1], foot[2] - 0.2], 'n·(R−r₀)=0', {
          size: 12,
          color: PALETTE.accent,
        });
      }
    }

    view.end();
    readRes?.set(fmt(res));
    readDist?.set(fmt(pointPlaneDistance(N, ORIGIN, r)));
  };

  // ── 第二节：参数式 + 求交 ────────────────────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let tParam = -0.3;
  const R0: V3 = [1.2, 0.8, -1.2];
  const D: V3 = [0.2, 0.1, -1];
  const tStar = planeResidual(N, ORIGIN, R0) / dot(N, D);
  let ctxB: import('../types').VizContext | null = null;
  let readT: ReturnType<typeof readout> | null = null;
  let readResB: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    lastB = t;
    const view = sceneB;
    if (!view) return;
    const ph = phaseOf(t, TIMER_B.ends);
    const index = ph.index;
    const local = ph.local;

    // t 在幕内自动走到 t*，读者也可拖滑杆手动找
    const tt = index === 0 ? tParam : index === 1 ? lerp(tParam, tStar, smoothstep(0.05, 0.85, local)) : tStar;
    const q = lineAt(R0, D, tt);
    const res = planeResidual(N, ORIGIN, q);
    const hit = lineAt(R0, D, tStar);

    view.begin();

    // 平面
    view.polygon(planePatch(2.2), {
      fill: PALETTE.accent,
      alpha: 0.14,
      outline: PALETTE.accent,
      outlineAlpha: 0.6,
      outlineDash: '5 5',
    });
    view.arrow(ORIGIN, mul(unitN, 1.1), { color: PALETTE.strong, width: 2.4 });

    // 直线：参数式 r = r0 + t·d
    const pts: V3[] = [];
    for (let k = -0.4; k <= 4.01; k += 0.1) pts.push(lineAt(R0, D, k));
    view.curve(pts, { color: PALETTE.line, width: 2.4, opacity: 0.85 });
    view.point(R0, { color: PALETTE.strong, radius: 4 });
    view.label([R0[0] + 0.1, R0[1] + 0.1, R0[2] + 0.1], 'r₀', { size: 13, color: PALETTE.muted });
    view.arrow(R0, lineAt(R0, D, 1), { color: PALETTE.line, width: 2.4, dash: '4 4' });
    view.label(lineAt(R0, D, 0.85), 'd', { size: 13, color: PALETTE.line });

    // 动点 Q 与它的残差
    view.point(q, { color: PALETTE.strong, radius: 5 });
    view.label([q[0] + 0.12, q[1] + 0.12, q[2] + 0.1], 'Q', { size: 13, color: PALETTE.strong });
    if (Math.abs(res) > 1e-6) {
      const foot: V3 = sub(q, mul(unitN, res / nLen));
      view.arrow(q, foot, { color: PALETTE.warm, width: 1.6, dash: '4 4' });
    }

    // 第三幕：交点高亮
    if (index >= 2) {
      const fade = smoothstep(0.1, 0.7, local);
      view.point(hit, { color: PALETTE.accent, radius: 7 * fade + 1 });
      view.label([hit[0], hit[1], hit[2] - 0.24], '交点', {
        size: 13,
        color: PALETTE.accent,
      });
    }

    view.end();
    readT?.set(fmt(tt));
    readResB?.set(fmt(res));
  };

  return lesson(
    {
      title: '平面的点法式',
      intro: '一张平面由「一点 $\\vec r_0$ + 法向量 $\\vec n$」钉住：$n\\cdot(r-r_0)=0$。',
      seconds: [3.4, 4.4, 4.4],
      captions: [
        '先立一根法向量 $\\vec n$，平面还没铺开。',
        '所有与 $\\vec n$ 垂直的方向张成平面：$n\\cdot(r-r_0)=0$。',
        '探测点 $R$ 上下移动，暖色残差归零时正好落在平面上。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneA = new Scene3D(box, {
          yaw: -0.62,
          pitch: 0.42,
          padding: 0.16,
          label: '平面的点法式：法向量、平面与探测点的残差',
        });
        sceneA.onChange = () => drawA(lastA);
        drawA(0);
        return () => {
          sceneA?.destroy();
          sceneA = null;
        };
      },
      mountPanel(host) {
        slider(host, {
          label: '探测点高度 z',
          min: -2,
          max: 2,
          step: 0.02,
          value: rz,
          format: (v) => v.toFixed(2),
          onInput(value) {
            rz = value;
            drawA(lastA);
          },
        });
        readRes = readout(host, { label: 'n·(R−r₀)', hint: '落在平面上为 0' });
        readDist = readout(host, { label: '到平面的距离' });
        hint(host, '拖画面转视角、双击复位；残差是暖色那段「还差多少」。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '直线的参数式与交点',
      intro: '直线写成 $\\vec r=\\vec r_0+t\\vec d$：一个方向，一个参数。',
      seconds: [3.6, 4.6, 4.0],
      captions: [
        '沿方向 $\\vec d$ 走，$t$ 就是走了几倍的 $\\vec d$。',
        '代入平面方程：$n\\cdot(r_0+t d)=0$ 解出 $t$。',
        '这个 $t$ 对应的点就是交点 —— 残差正好归零。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneB = new Scene3D(box, {
          yaw: -0.55,
          pitch: 0.46,
          padding: 0.16,
          label: '直线的参数式与平面的交点',
        });
        sceneB.onChange = () => drawB(lastB);
        drawB(0);
        return () => {
          sceneB?.destroy();
          sceneB = null;
        };
      },
      mountPanel(host, ctx) {
        ctxB = ctx;
        slider(host, {
          label: '参数 t',
          min: -0.4,
          max: 4,
          step: 0.01,
          value: tParam,
          format: (v) => v.toFixed(2),
          onInput(value) {
            tParam = value;
            ctxB?.setProgress(0);
            drawB(lastB);
          },
        });
        readT = readout(host, { label: '当前 t', hint: `交点在 t ≈ ${fmt(tStar)}` });
        readResB = readout(host, { label: 'n·(Q−r₀)', hint: '残差为 0 即命中' });
        hint(host, '拖 $t$ 让动点 $Q$ 沿直线走；残差归零处就是交点。');
      },
      update(t) {
        drawB(t);
      },
    },
  );
}