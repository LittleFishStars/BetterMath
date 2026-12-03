/**
 * 曲线、弧长与 Frenet 标架
 *
 * 一句话：曲线的参数不是尺子 —— 只有把参数换成弧长，$|r'|$ 才恒等于 1；
 * 而每一点上的 $T$、$N$、$B$ 三个单位向量，就把曲线在这一小段的姿态说完了。
 *
 * 第一节用一条变速上升的曲线讲「等参数步长 ≠ 等弧长」；
 * 第二节在螺旋线上让整个标架跟着点走。
 */
import { lerp, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  HELIX,
  CURVE,
  helixBinormal,
  helixCurvature,
  helixNormal,
  helixPoint,
  helixSamples,
  helixSpeed,
  helixTangent,
  helixTorsion,
  osculatingArc,
  curveArc,
  curveParamAt,
  curvePoint,
  curveSamples,
  curveSpeed,
  curveTotal,
} from './math';

/** 螺旋线的曲线全部预采样：与 t 无关，每帧只做投影 */
const HELIX_POINTS = helixSamples(HELIX, 300);
const CURVE_POINTS = curveSamples(CURVE, 300);
const CURVE_TOTAL = curveTotal(CURVE);

const PARAM_DOTS = 8;
const ARC_DOTS = 8;

/** 曲线上的点按参数截断，用来「把已经走过的一段染深」 */
function prefixOf(from: number, to: number, count = 90): V3[] {
  return Array.from({ length: count + 1 }, (_, i) => curvePoint(CURVE, lerp(from, to, i / count)));
}

function stageOf(host: HTMLElement, label: string): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  host.append(stage);
  stage.style.position = 'relative';
  const scene = new Scene3D(stage, { yaw: -0.7, pitch: 0.46, padding: 0.2, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  // ── 第一节：弧长 ─────────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let arcRead: ReturnType<typeof readout> | null = null;
  let speedRead: ReturnType<typeof readout> | null = null;

  const drawArc = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    // 第一幕：只露参数点；第二幕：把走过的一段染深；第三幕：换成等弧长点
    const paramAlpha = index === 0 ? smoothstep(0.15, 0.75, local) : index === 1 ? 0.35 : 0.18;
    const traced = index >= 1 ? smoothstep(0.02, 0.98, local) : 0;
    const arcAlpha = index === 2 ? smoothstep(0.2, 0.8, local) : 0;

    const tCut = CURVE.tMax * traced;

    sceneA.begin();
    sceneA.curve(CURVE_POINTS, { color: PALETTE.accentSoft, width: 1.9, opacity: 0.7 });
    if (traced > 0.005) {
      sceneA.curve(prefixOf(0, tCut), { color: PALETTE.accent, width: 3.4 });
    }

    // 等参数间隔的点：越往上走，两点之间越远（速率在长大）
    if (paramAlpha > 0.02) {
      for (let i = 0; i <= PARAM_DOTS; i += 1) {
        const t = (CURVE.tMax * i) / PARAM_DOTS;
        sceneA.point(curvePoint(CURVE, t), {
          color: PALETTE.muted,
          radius: 3.4 * Math.min(1, paramAlpha),
        });
      }
    }

    // 等弧长间隔的点：间距一样
    if (arcAlpha > 0.02) {
      for (let i = 0; i <= ARC_DOTS; i += 1) {
        const arc = (CURVE_TOTAL * i) / ARC_DOTS;
        const t = curveParamAt(CURVE, arc, CURVE_TOTAL);
        sceneA.point(curvePoint(CURVE, t), {
          color: PALETTE.strong,
          radius: 4.2 * Math.min(1, arcAlpha),
        });
      }
    }
    sceneA.end();

    arcRead?.set(curveArc(CURVE, tCut).toFixed(2));
    speedRead?.set(curveSpeed(CURVE, Math.max(0.001, tCut)).toFixed(2));
  };

  // ── 第二节：Frenet 标架 ──────────────────────────────
  let sceneB: Scene3D | null = null;
  let frameT = 0;
  let framePhase: Phase = { index: 0, local: 0 };
  let posSlider: ReturnType<typeof slider> | null = null;

  const drawFrame = (t: number, phase: Phase): void => {
    if (!sceneB) return;
    const { index, local } = phase;
    const u = lerp(0.35, HELIX.to - 0.2, t);

    const aN = index === 0 ? 0 : index === 1 ? smoothstep(0.12, 0.55, local) : 1;
    const aB = index === 2 ? smoothstep(0.12, 0.55, local) : 0;

    const p = helixPoint(HELIX, u);
    const tv = helixTangent(HELIX, u);
    const nv = helixNormal(u);
    const bv = helixBinormal(HELIX, u);
    const arm = 0.82;

    sceneB.begin();
    sceneB.curve(HELIX_POINTS, { color: PALETTE.accentSoft, width: 1.8, opacity: 0.45 });

    // 密切圆（曲率圆）—— 曲线在这一点「正在沿它弯」
    if (aN > 0.02) {
      sceneB.curve(osculatingArc(HELIX, u), {
        color: PALETTE.accentSoft,
        width: 1.2,
        dash: '5 5',
        opacity: 0.75 * aN,
      });
    }

    sceneB.arrow(p, [p[0] + tv[0] * arm, p[1] + tv[1] * arm, p[2] + tv[2] * arm], {
      color: PALETTE.strong,
      width: 2.6,
    });
    if (aN > 0.02) {
      sceneB.arrow(p, [p[0] + nv[0] * arm, p[1] + nv[1] * arm, p[2] + nv[2] * arm], {
        color: PALETTE.accent,
        width: 2.4,
        opacity: aN,
      });
    }
    if (aB > 0.02) {
      // 把各点的 B 平移到原点：它们的尖端落在一条圆上 —— B 不是乱转的
      for (let i = 0; i <= 16; i += 1) {
        const uu = lerp(0.35, u, i / 16);
        const bb = helixBinormal(HELIX, uu);
        sceneB.curve([[0, 0, 0], [bb[0] * 0.55, bb[1] * 0.55, bb[2] * 0.55]], {
          color: PALETTE.line,
          width: 1,
          opacity: 0.22 * aB,
        });
      }
      sceneB.arrow(p, [p[0] + bv[0] * arm, p[1] + bv[1] * arm, p[2] + bv[2] * arm], {
        color: PALETTE.line,
        width: 2.4,
        opacity: aB,
      });
    }

    sceneB.point(p, { color: PALETTE.strong, radius: 4 });
    sceneB.label([p[0] + tv[0] * arm, p[1] + tv[1] * arm, p[2] + tv[2] * arm], 'T');
    if (aN > 0.1) {
      sceneB.label([p[0] + nv[0] * arm, p[1] + nv[1] * arm, p[2] + nv[2] * arm], 'N', {
        color: PALETTE.accent,
      });
    }
    if (aB > 0.1) {
      sceneB.label([p[0] + bv[0] * arm, p[1] + bv[1] * arm, p[2] + bv[2] * arm], 'B', {
        color: PALETTE.line,
      });
    }
    sceneB.end();
  };

  return lesson(
    {
      title: '参数不是尺子',
      intro: '同一条曲线，参数等间隔打点，点与点的距离却越拉越开 —— 因为速率在变。',
      seconds: [3.4, 4.0, 3.4],
      captions: [
        '沿曲线等间隔地取参数 $t$，点距却越来越稀：$|r\'(t)|$ 在变大。',
        '弧长 $s(t)=\\int_0^t|r\'(u)|\\,du$ 才是曲线自己的尺子。',
        '按等弧长重新取点，点距就均匀了 —— 这就是弧长参数化。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '变速曲线上的等参数点与等弧长点');
        sceneA = built.scene;
        sceneA.onChange = () => drawArc(lastPhaseA);
        drawArc(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        arcRead = readout(host, { label: '已走过的弧长 s', value: '0.00' });
        speedRead = readout(host, { label: '速率 |r′(t)|' });
        readout(host, { label: '曲线总弧长', value: CURVE_TOTAL.toFixed(2) });
        hint(host, '曲线是 $r(t)=(2.1\\cos t,\\;0.78\\sin t,\\;0.42t)$：长短轴让速率一头慢一头快。');
      },
      update(t, phase) {
        void t;
        drawArc(phase);
      },
    },
    {
      title: '标架跟着点走',
      intro: '螺旋线上每一点都带着三个互相垂直的单位向量：切向、主法向、副法向。',
      seconds: [3.4, 4.2, 4.0],
      captions: [
        '$T=r\'/|r\'|$ 只认切向，它还不知道曲线往哪儿弯。',
        '$N$ 指向弯过去的一侧，$\\kappa=1/R$ 说出弯得多急（虚线是密切圆）。',
        '$B=T\\times N$ 补上第三个方向，$(T,N,B)$ 构成右手正交标架。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '沿螺旋线移动的 TNB 标架');
        sceneB = built.scene;
        sceneB.onChange = () => drawFrame(frameT, framePhase);
        drawFrame(0, framePhase);
        return built.destroy;
      },
      mountPanel(host, ctx) {
        readout(host, { label: '曲率 κ', value: helixCurvature(HELIX).toFixed(3) });
        readout(host, { label: '挠率 τ', value: helixTorsion(HELIX).toFixed(3) });
        readout(host, { label: '速率 |r′|', value: helixSpeed(HELIX).toFixed(3) });
        posSlider = slider(host, {
          label: '沿曲线的位置',
          min: 0,
          max: 1,
          step: 0.005,
          value: 0,
          onInput(value) {
            ctx.setProgress(value);
          },
        });
        hint(host, '螺旋线的速率恒为 $\\sqrt{a^2+b^2}$，所以参数 $u$ 与弧长只差一个常数因子。');
      },
      update(t, phase) {
        frameT = t;
        framePhase = phase;
        posSlider?.set(t);
        drawFrame(t, phase);
      },
    },
  );
}
