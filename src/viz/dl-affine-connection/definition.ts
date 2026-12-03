/**
 * 仿射联络与平行移动
 *
 * 一句话：两个不同点上的切平面没有公共的方向标尺，想比较两个切向量，就得先选
 * 一条路径把其中一个搬过去 —— 这就是联络；换条路径结果会变，那个差就是曲率。
 *
 * 第一节：P、Q 各自为政 → 沿经线搬（与曲线夹角不变）→ 沿纬线搬（到站差 33°）。
 * 第二节：闭合回路绕一圈，转过的角恰好等于回路围住的面积（和乐 = 曲率）。
 * 第三节：测地线就是「协变加速度为零」的曲线；赤道是，纬圈不是（κ_g = cotθ）。
 *
 * 全部数字都来自 math.ts：那里用 RK4 数值积分算出转角，再和闭式解对照。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import {
  TAU,
  add3,
  capArea,
  covariantAcceleration,
  geodesicCurvature,
  greatCirclePoint,
  holonomyAngle,
  parallelArc,
  scale3,
  spherePoint,
  tangentDir,
  tangentPatch,
  tipOf,
  transportAlongLegs,
  transportAlongParallel,
  turnAngle,
  unitV2,
  type Frame,
  type Leg,
  type V2,
} from './math';

/* ── 节奏 ────────────────────────────────────────────────── */
const ONE_SECONDS = [3.0, 4.2, 4.4];
const ONE_TIMER = timing(ONE_SECONDS);
const ONE_ENDS = ONE_TIMER.ends;

const TWO_SECONDS = [3.2, 4.4, 3.6];
const TWO_TIMER = timing(TWO_SECONDS);
const TWO_ENDS = TWO_TIMER.ends;

const THREE_SECONDS = [3.4, 3.4, 3.8];
const THREE_TIMER = timing(THREE_SECONDS);
const THREE_ENDS = THREE_TIMER.ends;

/** 拖动滑杆时要推到的位置：第三节「闭合回路已经走完」那一刻 */
const T_TWO_USER = TWO_ENDS[1] + 0.86 * (1 - TWO_ENDS[1]);
const T_THREE_USER = THREE_ENDS[1] + 0.5 * (1 - THREE_ENDS[1]);

/* ── 固定场景数据（模块顶层算一次，逐帧只投影） ────────────── */
const V0: V2 = unitV2(0.66);

const P_TH = Math.PI / 3;
const Q_TH = Math.PI / 6;
const P_PH = 0;
const Q_PH = Math.PI / 2;

/** 路线甲：先沿经线往北，再沿纬线往东 —— 两段都是测地线，一段转到即止 */
const LEGS_A: readonly Leg[] = [
  { kind: 'meridian', fixed: P_PH, from: P_TH, to: Q_TH },
  { kind: 'parallel', fixed: Q_TH, from: P_PH, to: Q_PH },
];
/** 路线乙：反过来，先沿纬线往东，再沿经线往北 */
const LEGS_B: readonly Leg[] = [
  { kind: 'parallel', fixed: P_TH, from: P_PH, to: Q_PH },
  { kind: 'meridian', fixed: Q_PH, from: P_TH, to: Q_TH },
];

const FRAMES_A = transportAlongLegs(LEGS_A, V0, 44);
const FRAMES_B = transportAlongLegs(LEGS_B, V0, 44);

/** 两条路到站的夹角 —— 就是四条边围出来的那块面积 */
const DEFECT = Math.abs(
  turnAngle(FRAMES_A[FRAMES_A.length - 1].v, FRAMES_B[FRAMES_B.length - 1].v),
);
const DEFECT_DEG = (DEFECT * 180) / Math.PI;

const ARROW = 0.52;
const deg = (rad: number): string => `${((Math.abs(rad) * 180) / Math.PI).toFixed(1)}°`;

/** 球面底图：每节都画，它同时负责把自动取景稳定住 */
function paintSphere(scene: Scene3D): void {
  scene.surface((u, v) => spherePoint(v, u), {
    u: [0, TAU],
    v: [0, Math.PI],
    res: [36, 18],
    fill: PALETTE.accent,
    alpha: 0.07,
    wire: PALETTE.accentSoft,
    wireAlpha: 0.1,
  });
}

function frameArrow(
  scene: Scene3D,
  f: Frame,
  color: string,
  opacity: number,
  width = 2.4,
  len = ARROW,
): void {
  scene.arrow(f.p, add3(f.p, scale3(f.dir, len)), { color, width, opacity });
}

function pointArrow(
  scene: Scene3D,
  th: number,
  ph: number,
  v: V2,
  color: string,
  opacity: number,
  width = 2.4,
  len = ARROW,
): void {
  scene.arrow(spherePoint(th, ph), tipOf(th, ph, v, len), { color, width, opacity });
}

export function createViz() {
  /* ── 第一节状态 ─────────────────────────────────────── */
  let sceneOne: Scene3D | null = null;
  let lastOne = 0;
  let defectRead: ReturnType<typeof readout> | null = null;

  const drawOne = (t: number): void => {
    const scene = sceneOne;
    if (!scene) return;
    lastOne = t;
    const { index, local } = phaseOf(t, ONE_ENDS);

    scene.begin();
    paintSphere(scene);

    const patch = (th: number, ph: number, alpha: number): void => {
      if (alpha <= 0.01) return;
      scene.polygon(tangentPatch(th, ph, 0.36), {
        fill: PALETTE.accent,
        alpha: 0.09 * alpha,
        outline: PALETTE.muted,
        outlineDash: '4 4',
        outlineAlpha: 0.5 * alpha,
      });
      scene.point(spherePoint(th, ph), { color: PALETTE.strong, radius: 3.4 });
    };

    if (index === 0) {
      // 两个切平面各自为政：P 上有一支向量，Q 上连「它该指哪儿」都说不出来
      const aP = smoothstep(0.02, 0.36, local);
      const aQ = smoothstep(0.26, 0.62, local);
      patch(P_TH, P_PH, aP);
      patch(Q_TH, Q_PH, aQ);
      pointArrow(scene, P_TH, P_PH, V0, PALETTE.strong, aP);
      scene.label(tipOf(P_TH, P_PH, V0, ARROW), 'v', {
        color: PALETTE.strong,
        size: 14,
      });
      scene.label(spherePoint(P_TH, P_PH), 'P', { color: PALETTE.muted, size: 12 });
      scene.label(spherePoint(Q_TH, Q_PH), 'Q', { color: PALETTE.muted, size: 12 });
      if (aQ > 0.4) {
        const q = spherePoint(Q_TH, Q_PH);
        const off = tangentDir(Q_TH, Q_PH, V0);
        scene.label(add3(q, scale3(off, 0.3)), '?', {
          color: PALETTE.muted,
          size: 18,
        });
      }
    } else if (index === 1) {
      // 路线甲：先经线后纬线，箭头逐段长出来
      scene.curve(
        FRAMES_A.map((f) => f.p),
        { color: PALETTE.line, width: 2.4, opacity: 0.9 },
      );
      const head = Math.round(clamp(local / 0.82, 0, 1) * (FRAMES_A.length - 1));
      for (let i = 0; i <= head; i += 5) {
        frameArrow(scene, FRAMES_A[i], PALETTE.accent, 0.2, 1.4, ARROW * 0.72);
      }
      frameArrow(scene, FRAMES_A[head], PALETTE.accent, 1, 2.8);
      scene.label(spherePoint(P_TH, P_PH), 'P', { color: PALETTE.muted, size: 12 });
      scene.label(spherePoint(Q_TH, Q_PH), 'Q', { color: PALETTE.muted, size: 12 });
      defectRead?.set('甲：一路不转');
    } else {
      // 两条路都走完：同一个 Q 上并排两支，方向不同 —— 依赖路径
      scene.curve(
        FRAMES_B.map((f) => f.p),
        { color: PALETTE.accentSoft, width: 2, opacity: 0.5, dash: '5 5' },
      );
      scene.curve(
        FRAMES_A.map((f) => f.p),
        { color: PALETTE.line, width: 2.4, opacity: 0.9 },
      );
      const lastA = FRAMES_A[FRAMES_A.length - 1];
      const lastB = FRAMES_B[FRAMES_B.length - 1];
      frameArrow(scene, lastA, PALETTE.accent, 1, 2.8, ARROW * 1.2);
      frameArrow(scene, lastB, PALETTE.strong, 1, 2.4, ARROW * 1.2);
      scene.label(add3(lastA.p, scale3(lastA.dir, ARROW * 1.34)), '甲', {
        color: PALETTE.accent,
        size: 13,
      });
      scene.label(add3(lastB.p, scale3(lastB.dir, ARROW * 1.42)), '乙', {
        color: PALETTE.strong,
        size: 13,
      });
      scene.label(spherePoint(P_TH, P_PH), 'P', { color: PALETTE.muted, size: 12 });
      scene.label(spherePoint(Q_TH, Q_PH), 'Q', { color: PALETTE.muted, size: 12 });
      defectRead?.set(`甲乙相差 ${DEFECT_DEG.toFixed(1)}°`);
    }

    scene.end();
  };

  /* ── 第二节状态 ─────────────────────────────────────── */
  let sceneTwo: Scene3D | null = null;
  let lastTwo = 0;
  let userTheta2 = Math.PI / 4;
  let turnRead: ReturnType<typeof readout> | null = null;
  let areaRead: ReturnType<typeof readout> | null = null;

  const drawTwo = (t: number): void => {
    const scene = sceneTwo;
    if (!scene) return;
    lastTwo = t;
    const { index, local } = phaseOf(t, TWO_ENDS);
    const theta = index === 0 ? Math.PI / 2 : index === 1 ? Math.PI / 4 : userTheta2;

    const sweep = clamp(local / 0.72, 0, 1) * TAU;
    const steps = Math.max(8, Math.ceil((sweep / TAU) * 288));
    const vs = transportAlongParallel(theta, V0, 0, sweep, steps);
    const vNow = vs[vs.length - 1];

    scene.begin();
    paintSphere(scene);

    scene.curve(parallelArc(theta, 0, TAU, 168), {
      color: PALETTE.accentSoft,
      width: 1.3,
      opacity: 0.44,
      dash: '5 5',
    });
    if (sweep > 1e-3) {
      scene.curve(parallelArc(theta, 0, sweep, 120), {
        color: PALETTE.line,
        width: 2.6,
        opacity: 0.95,
      });
    }

    // 沿途每隔 45° 留一个淡淡的副本，看得见「它在转」
    for (let k = 0; k <= 8; k += 1) {
      const phi = (k * TAU) / 8;
      if (phi > sweep + 1e-6) break;
      const idx = sweep < 1e-6 ? 0 : Math.round((phi / sweep) * (vs.length - 1));
      const v = vs[idx];
      scene.arrow(spherePoint(theta, phi), tipOf(theta, phi, v, ARROW * 0.78), {
        color: PALETTE.accentSoft,
        width: 1.5,
        opacity: 0.5,
      });
    }

    // 起点处的「出发向量」与「回来后的向量」叠在一起，差角直接看得出来
    const start = spherePoint(theta, 0);
    scene.arrow(start, tipOf(theta, 0, V0, ARROW), {
      color: PALETTE.muted,
      width: 1.8,
      opacity: 0.85,
      dash: '5 4',
    });
    scene.arrow(start, tipOf(theta, 0, vNow, ARROW), {
      color: PALETTE.accent,
      width: 2.8,
      opacity: 1,
    });
    scene.point(start, { color: PALETTE.strong, radius: 3.6 });
    scene.label(start, 'P', { color: PALETTE.strong, size: 12 });

    const turned = holonomyAngle(theta);
    if (turnRead && areaRead) {
      turnRead.set(index === 0 && local < 0.7 ? '—' : deg(turned));
      areaRead.set(`${capArea(theta).toFixed(2)} (立体角)`);
    }

    scene.end();
  };

  /* ── 第三节状态 ─────────────────────────────────────── */
  let sceneThree: Scene3D | null = null;
  let lastThree = 0;
  let userTheta3 = Math.PI / 3;
  let curvRead: ReturnType<typeof readout> | null = null;

  const drawThree = (t: number): void => {
    const scene = sceneThree;
    if (!scene) return;
    lastThree = t;
    const { index, local } = phaseOf(t, THREE_ENDS);
    const theta = index === 0 ? Math.PI / 3 : index === 1 ? Math.PI / 2 : userTheta3;
    const phi = 1.1;

    scene.begin();
    paintSphere(scene);

    // 纬圈本身
    scene.curve(parallelArc(theta, 0, TAU, 168), {
      color: PALETTE.line,
      width: 2.4,
      opacity: 0.95,
    });
    // 过这一点的测地线（大圆）作对照
    if (index >= 1) {
      const arc = Array.from({ length: 97 }, (_, i) =>
        greatCirclePoint(theta, phi, V0, -Math.PI + (TAU * i) / 96),
      );
      scene.curve(arc, {
        color: PALETTE.accentSoft,
        width: 1.4,
        opacity: 0.7,
        dash: '6 5',
      });
    }

    const p = spherePoint(theta, phi);
    const et = tangentDir(theta, phi, [1, 0]);
    const ep = tangentDir(theta, phi, [0, 1]);

    // 切向（速度）与协变加速度
    scene.arrow(p, add3(p, scale3(ep, 0.62)), { color: PALETTE.accent, width: 2.6 });
    scene.label(add3(p, scale3(ep, 0.72)), 'v', { color: PALETTE.accent, size: 13 });

    const kappa = Math.abs(geodesicCurvature(theta));
    const grow = index === 2 ? smoothstep(0.05, 0.5, local) : 1;
    if (kappa > 0.02) {
      const along = covariantAcceleration(theta);
      const dir = add3(scale3(et, along[0]), scale3(ep, along[1]));
      scene.arrow(p, add3(p, scale3(dir, 0.78 * Math.min(1.2, kappa) * grow)), {
        color: PALETTE.strong,
        width: 2.6,
        opacity: 0.95,
      });
      scene.label(add3(p, scale3(dir, 0.9 * Math.min(1.2, kappa) * grow)), 'a', {
        color: PALETTE.strong,
        size: 13,
      });
    } else {
      scene.label(p, 'a = 0', { color: PALETTE.strong, size: 13 });
    }

    scene.point(p, { color: PALETTE.strong, radius: 3.6 });
    scene.label(p, 'P', { color: PALETTE.muted, size: 12 });
    curvRead?.set(index === 1 ? '0.00' : kappa.toFixed(2));

    scene.end();
  };

  return lesson(
    {
      title: '平行移动：先选一条路',
      intro: '两个切平面之间没有公共的尺子 —— 要把 P 的向量搬到 Q，必须先挑一条路。',
      seconds: ONE_SECONDS,
      captions: [
        'P 上有一支 $v$，Q 上也想有一支 —— 可两处的切平面不同，方向没法直接比。',
        '沿经线搬：$v$ 与经线的夹角一路不变，这就是「不自己转」的朴素版本。',
        '换条路（先沿纬线）：同样到 Q，方向却差了 $33^\\circ$ —— 平行移动依赖路径。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        sceneOne = new Scene3D(host, { yaw: -0.72, pitch: 0.34, label: '球面上的平行移动' });
        sceneOne.onChange = () => drawOne(lastOne);
        drawOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '联络是什么',
          body: '它只规定一件事：沿曲线的切向量该往哪儿变。写成方程就是 $\\nabla_{\\dot\\gamma}v=0$。',
          formula: '\\nabla_{\\dot\\gamma} v=\\Bigl(\\tfrac{dv^k}{dt}+\\Gamma^k_{ij}v^i\\dot\\gamma^{\,j}\\Bigr)\\partial_k=0',
        });
        defectRead = readout(host, {
          label: '两条路的夹角',
          value: '—',
          hint: '同起点、同终点，结果不一样',
        });
        hint(
          host,
          '围出来的那块面积是 $\\tfrac{\\pi}{2}(\\cos 30^\\circ-\\cos 60^\\circ)=0.575$，正好等于这个差角（弧度）。',
        );
        drawOne(0);
      },
      update(t) {
        drawOne(t);
      },
    },
    {
      title: '绕一整圈：和乐角',
      intro: '沿着纬线走回原处，向量不一定回到原来的方向 —— 差多少，取决于圈里围了多少面积。',
      seconds: TWO_SECONDS,
      captions: [
        '沿赤道绕一圈：向量原样回来，转角是 $0^\\circ$。',
        '换到 $45^\\circ$ 纬线：绕一圈回来，方向已经转了 $105^\\circ$。',
        '围住的面积越大，转角越大 —— 这个差角就是曲率的宏观版本。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        sceneTwo = new Scene3D(host, { yaw: -0.5, pitch: 0.62, label: '绕纬线一周的平行移动' });
        sceneTwo.onChange = () => drawTwo(lastTwo);
        drawTwo(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '和乐 = 围住的面积',
          body: '球面上绕一圈转过的角，等于这一圈围出的球冠的立体角 $2\\pi(1-\\cos\\theta)$。',
          formula: '\\oint\\omega^{1}_{\\,2}=\\iint K\\,dA',
        });
        turnRead = readout(host, { label: '绕一圈的转角', value: '—', hint: '赤道上为 0' });
        areaRead = readout(host, { label: '球冠立体角', value: '—' });
        slider(host, {
          label: '纬线余纬 θ',
          min: 0.32,
          max: Math.PI / 2,
          step: 0.01,
          value: userTheta2,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            userTheta2 = value;
            if (ctx.progress < T_TWO_USER) ctx.setProgress(T_TWO_USER);
            drawTwo(lastTwo);
          },
        });
        hint(host, '转角只能读到 $\\bmod 2\\pi$ —— 转了两圈半，看上去就是半圈。');
        drawTwo(0);
      },
      update(t) {
        drawTwo(t);
      },
    },
    {
      title: '测地线：加速度为零',
      intro: '沿纬线走的点一直在拐弯；赤道上它不用拐 —— 那就是测地线。',
      seconds: THREE_SECONDS,
      captions: [
        '沿纬线走的点必须拐弯：协变加速度指向北极，纬度越高拐得越急。',
        '赤道上它不拐了：$v$ 一直与自己平行，赤道是测地线。',
        '测地曲率 $\\kappa_g=\\cot\\theta$；$\\kappa_g=0$ 的曲线才配叫测地线。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneThree = new Scene3D(host, { yaw: -0.6, pitch: 0.5, label: '纬圈与测地线的加速度' });
        sceneThree.onChange = () => drawThree(lastThree);
        drawThree(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '测地线方程',
          body: '把「协变加速度为零」写成坐标式，就是测地线方程；$\\Gamma$ 完全由度量决定。',
          formula: '\\ddot\\gamma^{\\,k}+\\Gamma^{k}_{ij}\\dot\\gamma^{\\,i}\\dot\\gamma^{\\,j}=0',
        });
        curvRead = readout(host, {
          label: '测地曲率 κ_g',
          value: '—',
          hint: '赤道上为 0',
        });
        slider(host, {
          label: '纬线余纬 θ',
          min: 0.32,
          max: Math.PI / 2,
          step: 0.01,
          value: userTheta3,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            userTheta3 = value;
            if (ctx.progress < T_THREE_USER) ctx.setProgress(T_THREE_USER);
            drawThree(lastThree);
          },
        });
        hint(host, '赤道上 $\\Gamma$ 并不全为零，但这条曲线的测地曲率是零 —— 联络与曲率是两回事。');
        drawThree(0);
      },
      update(t) {
        drawThree(t);
      },
    },
  );
}
