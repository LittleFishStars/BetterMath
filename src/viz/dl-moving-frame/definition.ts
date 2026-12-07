/**
 * 活动标架法与曲面论
 *
 * 一句话：沿一条曲线，每个弧长参数 s 处都立着一个正交标架 {T, N, B}；
 * 标架随 s 的变化由反对称的联络矩阵描述 —— 几何被编码进了「运动方程」。
 *
 * 第一节（螺旋线）：标架沿曲线滑动，读者拖 s 看三根轴怎么转；
 * 第二节（结构方程）：把 T'=κN、N'=−κT+τB、B'=−τN 写成矩阵运动方程，
 *   并用数值差分核验它精确成立。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import {
  KAPPA,
  TAU,
  frenetFrame,
  helixPath,
  serretError,
  tip,
} from './math';

/** 标架箭头的长度（世界坐标） */
const AXIS_LEN = 0.62;

/** 第一节：标架沿螺旋线滑动的弧长范围 */
const S_MIN = 0;
const S_MAX = Math.PI * 2.4;

export function createViz() {
  // ── 第一节：活动标架沿曲线滑动 ─────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastS = 0;
  let readsA: { kappa: ReturnType<typeof readout>; tau: ReturnType<typeof readout> } | null = null;
  let userS = 1.4;

  const drawSlide = (s: number): void => {
    const scene = sceneA;
    if (!scene) return;
    lastS = s;

    const frame = frenetFrame(s);
    const o = frame.origin;

    scene.begin();

    // 螺旋线轨道（全程，浅色）
    scene.curve(helixPath(S_MIN, S_MAX, 260), {
      color: PALETTE.muted,
      width: 1.4,
      opacity: 0.5,
    });

    // 走过的弧段（深色强调）
    scene.curve(helixPath(S_MIN, s, 120), {
      color: PALETTE.line,
      width: 2.6,
      opacity: 0.95,
    });

    // 标架原点
    scene.point(o, { color: PALETTE.strong, radius: 4.5 });

    // 三根轴：T（切向，最强调）、N（主法向）、B（副法向）
    scene.arrow(o, tip(o, frame.tangent, AXIS_LEN), { color: PALETTE.accent, width: 3 });
    scene.arrow(o, tip(o, frame.normal, AXIS_LEN), { color: PALETTE.accentSoft, width: 2.2 });
    scene.arrow(o, tip(o, frame.binormal, AXIS_LEN), { color: PALETTE.strong, width: 2.2 });

    scene.label(tip(o, frame.tangent, AXIS_LEN + 0.06), 'T', { color: PALETTE.accent, size: 14 });
        scene.label(tip(o, frame.normal, AXIS_LEN + 0.06), 'N', { color: PALETTE.accentSoft, size: 12 });
        scene.label(tip(o, frame.binormal, AXIS_LEN + 0.06), 'B', { color: PALETTE.strong, size: 12 });

    scene.end();

    readsA?.kappa.set(KAPPA.toFixed(3));
    readsA?.tau.set(TAU.toFixed(3));
  };

  // ── 第二节：Frenet-Serret 结构方程 ─────────────────────────
  let sceneB: Scene3D | null = null;
  let lastPhaseB: Phase = { index: 0, local: 0 };
  let readsB: { err: ReturnType<typeof readout> } | null = null;

  const drawSerret = (phase: Phase): void => {
    const scene = sceneB;
    if (!scene) return;
    lastPhaseB = phase;

    const { index, local } = phase;
    // 第一幕：标架在曲线上滑动；第二幕：叠加显示 T 的变化率 κN
    const s = smoothstep(0.05, 0.95, index === 0 ? local : 1) * S_MAX * 0.55 + 0.6;
    const frame = frenetFrame(s);
    const o = frame.origin;

    scene.begin();

    scene.curve(helixPath(S_MIN, S_MAX, 220), {
      color: PALETTE.muted,
      width: 1.2,
      opacity: 0.4,
    });

    scene.point(o, { color: PALETTE.strong, radius: 4 });

    // 切向 T 与主法向 N（第二幕强调 T' 与 κN 的关系）
    scene.arrow(o, tip(o, frame.tangent, AXIS_LEN), { color: PALETTE.accent, width: 3 });
    scene.arrow(o, tip(o, frame.normal, AXIS_LEN), { color: PALETTE.accentSoft, width: 2 });

    if (index >= 1) {
      // 在切向箭头末端，画 T' = κN：长度 κ 的 N 方向箭头（缩放到可读）
      const tTip = tip(o, frame.tangent, AXIS_LEN);
      const dT = tip(tTip, frame.normal, AXIS_LEN * 0.5);
      scene.arrow(tTip, dT, { color: PALETTE.strong, width: 2.4 });
      scene.label(dT, "κN = T'", { color: PALETTE.strong, size: 12 });
    }

    scene.label(tip(o, frame.tangent, AXIS_LEN + 0.06), 'T', { color: PALETTE.accent, size: 14 });
      scene.label(tip(o, frame.normal, AXIS_LEN + 0.06), 'N', { color: PALETTE.accentSoft, size: 12 });

    scene.end();

    if (readsB) readsB.err.set(serretError(s).toExponential(1));
  };

  return lesson(
    {
      title: '标架沿曲线滑动',
      intro: '活动标架 {T,N,B} 是每一点随身的正交基；拖动弧长 $s$，看三根轴怎么跟着转。',
      seconds: [3.4, 3.6],
      captions: [
        '螺旋线上每一点都立着一个正交标架：切向 $T$、主法向 $N$、副法向 $B$。',
        '标架随弧长 $s$ 连续转动，$\\kappa=\\tfrac{a}{a^2+b^2}$、$\\tau=\\tfrac{b}{a^2+b^2}$ 都是常数。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneA = new Scene3D(host, { yaw: -0.5, pitch: 0.34, label: '螺旋线上的活动标架' });
        sceneA.onChange = () => drawSlide(lastS);
        drawSlide(userS);
      },
      mountPanel(host) {
        card(host, {
          title: '螺旋线 r(s)',
          body: '半径 $a=1$、螺距 $b=0.6$；弧长已归一化，$|r\'(s)|=1$。',
          formula: 'r(s)=(a\\cos\\tfrac{s}{c},a\\sin\\tfrac{s}{c},\\tfrac{b}{c}s)',
        });
        readsA = {
          kappa: readout(host, { label: '曲率 κ', value: KAPPA.toFixed(3) }),
          tau: readout(host, { label: '挠率 τ', value: TAU.toFixed(3) }),
        };
        slider(host, {
          label: '弧长 s',
          min: S_MIN,
          max: S_MAX,
          step: 0.01,
          value: userS,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userS = value;
            drawSlide(value);
          },
        });
        hint(host, '标架沿曲线平移又转动 —— 转动的那部分正是曲率与挠率。');
      },
      update(_t, phase) {
        void _t;
        const { index, local } = phase;
        const s = index === 0
          ? S_MIN + (S_MAX - S_MIN) * smoothstep(0.03, 0.97, local)
          : userS;
        drawSlide(s);
      },
    },
    {
      title: '运动方程：结构方程',
      intro: '标架随 $s$ 的变化不是随意的 —— 它满足反对称的矩阵方程。',
      seconds: [3.2, 3.4],
      captions: [
        '切向 $T$ 的导数 $T\'$ 指向主法向，大小正是曲率 $\\kappa$。',
        '三条方程拼成矩阵形式 $\\tfrac{d}{ds}[T\\ N\\ B]=[T\\ N\\ B]\\Omega$，$\\Omega$ 反对称。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneB = new Scene3D(host, { yaw: -0.5, pitch: 0.34, label: 'Frenet-Serret 结构方程' });
        sceneB.onChange = () => drawSerret(lastPhaseB);
        drawSerret({ index: 0, local: 0 });
      },
      mountPanel(host) {
        card(host, {
          title: 'Frenet–Serret 方程',
          body: '弧长参数下的标架运动方程，联络矩阵由 κ、τ 决定。',
          formula: '\\begin{pmatrix}T\'\\\\N\'\\\\B\'\\end{pmatrix}=\\begin{pmatrix}0&\\kappa&0\\\\-\\kappa&0&\\tau\\\\0&-\\tau&0\\end{pmatrix}\\begin{pmatrix}T\\\\N\\\\B\\end{pmatrix}',
        });
        readsB = {
          err: readout(host, { label: '‖T′ − κN‖ 相对误差', value: '0.0e+0' }),
        };
        hint(host, '数值差分核验 $T\'=\\kappa N$：误差在浮点量级，说明结构方程精确成立。');
      },
      update(_t, phase) {
        void _t;
        drawSerret(phase);
      },
    },
  );
}
