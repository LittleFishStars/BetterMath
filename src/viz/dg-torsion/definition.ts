/**
 * 挠率与 Frenet 公式
 *
 * 一句话：曲率说曲线「弯得多急」，挠率说它「翻平面翻得多快」——
 * 平面曲线全程躺在同一张密切平面里，$\tau = 0$ 就是这件事。
 *
 * 第一节把圆连续拧成螺旋线（同一族曲线里改 $b$），看密切平面怎么跟着转；
 * 第二节把螺距交给你，看 $\kappa$、$\tau$ 各自怎么变。
 */
import { lerp, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  HELIX_B,
  U_FROM,
  U_TO,
  binormalAt,
  binormalLocus,
  curvature,
  helixOf,
  normalAt,
  osculatingQuad,
  planeTilt,
  pointAt,
  samples,
  tangentAt,
  torsion,
} from './math';

const DEG = 180 / Math.PI;

function stageOf(host: HTMLElement, label: string): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.66, pitch: 0.34, padding: 0.22, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  // ── 第一节：从圆到螺旋线 ─────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let lastTA = 0;
  let readsA: {
    k: ReturnType<typeof readout>;
    tau: ReturnType<typeof readout>;
    tilt: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (t: number, phase: Phase): void => {
    lastPhaseA = phase;
    lastTA = t;
    if (!sceneA) return;
    const { index, local } = phase;

    // 第二幕才把螺距拧开，拧的过程是连续的
    const b = index === 0 ? 0 : index === 1 ? HELIX_B * smoothstep(0.06, 0.62, local) : HELIX_B;
    const h = helixOf(b);
    const u = lerp(U_FROM + 0.42, U_TO - 0.3, t);

    const p = pointAt(h, u);
    const tv = tangentAt(h, u);
    const nv = normalAt(u);
    const bv = binormalAt(h, u);

    const planeAlpha = index === 0 ? smoothstep(0.15, 0.6, local) : 1;
    const fanAlpha = index === 2 ? smoothstep(0.15, 0.7, local) : 0;

    sceneA.begin();
    sceneA.curve(samples(h), { color: PALETTE.accentSoft, width: 1.8, opacity: 0.55 });

    // 密切平面：只有一张，淡填 + 虚线轮廓（不填满，免得起灰）
    sceneA.polygon(osculatingQuad(p, tv, nv, 1.05), {
      fill: PALETTE.accent,
      alpha: 0.1 * planeAlpha,
      outline: PALETTE.accentSoft,
      outlineDash: '6 5',
      outlineAlpha: 0.6 * planeAlpha,
    });

    // 第三幕：把各点的 B 都平移到原点，尖端落在一条圆上
    if (fanAlpha > 0.02) {
      sceneA.curve(binormalLocus(h), {
        color: PALETTE.line,
        width: 1.2,
        dash: '4 4',
        opacity: 0.45 * fanAlpha,
      });
      for (let i = 0; i <= 18; i += 1) {
        const uu = lerp(U_FROM + 0.42, u, i / 18);
        const bb = binormalAt(h, uu);
        sceneA.curve([[0, 0, 0], bb], { color: PALETTE.line, width: 1, opacity: 0.16 * fanAlpha });
      }
    }

    const arm = 0.8;
    sceneA.arrow(p, [p[0] + tv[0] * arm, p[1] + tv[1] * arm, p[2] + tv[2] * arm], {
      color: PALETTE.strong,
      width: 2.4,
    });
    sceneA.arrow(p, [p[0] + nv[0] * arm, p[1] + nv[1] * arm, p[2] + nv[2] * arm], {
      color: PALETTE.accent,
      width: 2.4,
    });
    sceneA.arrow(p, [p[0] + bv[0] * arm, p[1] + bv[1] * arm, p[2] + bv[2] * arm], {
      color: PALETTE.line,
      width: 2.4,
    });
    sceneA.point(p, { color: PALETTE.strong, radius: 4 });
    sceneA.label([p[0] + tv[0] * arm, p[1] + tv[1] * arm, p[2] + tv[2] * arm], 'T');
    sceneA.label([p[0] + nv[0] * arm, p[1] + nv[1] * arm, p[2] + nv[2] * arm], 'N', {
      color: PALETTE.accent,
    });
    sceneA.label([p[0] + bv[0] * arm, p[1] + bv[1] * arm, p[2] + bv[2] * arm], 'B', {
      color: PALETTE.line,
    });
    sceneA.end();

    readsA?.k.set(curvature(h).toFixed(3));
    readsA?.tau.set(torsion(h).toFixed(3));
    readsA?.tilt.set(`${(planeTilt(h) * DEG).toFixed(1)}°`);
  };

  // ── 第二节：自己调螺距 ───────────────────────────────
  let sceneB: Scene3D | null = null;
  const params = { b: 0.55, u: 1.6 };
  let readsB: {
    k: ReturnType<typeof readout>;
    tau: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const h = helixOf(params.b);
    const u = params.u;
    const p = pointAt(h, u);
    const tv = tangentAt(h, u);
    const nv = normalAt(u);
    const bv = binormalAt(h, u);

    sceneB.begin();
    sceneB.curve(samples(h, U_FROM, U_TO, 240), {
      color: PALETTE.accentSoft,
      width: 1.8,
      opacity: 0.55,
    });
    sceneB.polygon(osculatingQuad(p, tv, nv, 1.05), {
      fill: PALETTE.accent,
      alpha: 0.1,
      outline: PALETTE.accentSoft,
      outlineDash: '6 5',
      outlineAlpha: 0.6,
    });
    const arm = 0.8;
    const tip = (v: V3): V3 => [p[0] + v[0] * arm, p[1] + v[1] * arm, p[2] + v[2] * arm];
    sceneB.arrow(p, tip(tv), { color: PALETTE.strong, width: 2.4 });
    sceneB.arrow(p, tip(nv), { color: PALETTE.accent, width: 2.4 });
    sceneB.arrow(p, tip(bv), { color: PALETTE.line, width: 2.4 });
    sceneB.point(p, { color: PALETTE.strong, radius: 4 });
    sceneB.label(tip(tv), 'T');
    sceneB.label(tip(nv), 'N', { color: PALETTE.accent });
    sceneB.label(tip(bv), 'B', { color: PALETTE.line });
    sceneB.end();

    const k = curvature(h);
    const tau = torsion(h);
    readsB?.k.set(k.toFixed(3));
    readsB?.tau.set(tau.toFixed(3));
    readsB?.ratio.set(tau < 1e-6 ? '0（平面）' : (k / tau).toFixed(2));
  };

  return lesson(
    {
      title: '把平面拧成螺旋',
      intro: '圆的密切平面是固定的一张；螺旋线的密切平面一路在翻。翻得快慢，就是挠率。',
      seconds: [3.4, 4.6, 3.8],
      captions: [
        '平面曲线 $\\tau=0$：整条曲线躺在同一张密切平面里。',
        '螺距一加大，密切平面跟着倾斜，曲线从平面里拧出来。',
        '$B$ 每走过单位弧长转过 $|\\tau|$ —— 这就是挠率。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '从平面圆拧成螺旋线的过程，以及随点移动的 TNB 标架');
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastTA, lastPhaseA);
        drawA(0, lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: 'Frenet 公式',
          body: '三个导数全部落在标架自己的方向上。',
          formula:
            '\\frac{dT}{ds}=\\kappa N,\\quad \\frac{dN}{ds}=-\\kappa T+\\tau B,\\quad \\frac{dB}{ds}=-\\tau N',
        });
        readsA = {
          k: readout(host, { label: '曲率 κ', value: '1.000' }),
          tau: readout(host, { label: '挠率 τ', value: '0.000' }),
          tilt: readout(host, { label: '密切平面倾角', value: '0.0°' }),
        };
        hint(host, '倾角 $=\\arctan(b/a)=\\arctan(\\tau/\\kappa)$，对固定的螺旋线是一个常数。');
      },
      update(t, phase) {
        drawA(t, phase);
      },
    },
    {
      title: '自己拧一个螺距',
      intro: '螺距 b 从 0 拖到 1.2：b = 0 时是圆（τ = 0），b 越大越「拧巴」。',
      captions: ['$\kappa=1/(1+b^2)$、$\tau=b/(1+b^2)$ 都在随 b 变，而 $\kappa^2+\tau^2$ 始终等于 $1/(1+b^2)$。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '可调螺距的螺旋线与密切平面');
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          k: readout(host, { label: '曲率 κ' }),
          tau: readout(host, { label: '挠率 τ' }),
          ratio: readout(host, { label: 'κ / τ' }),
        };
        slider(host, {
          label: '螺距 b',
          min: 0,
          max: 1.2,
          step: 0.01,
          value: params.b,
          onInput(value) {
            params.b = value;
            drawB();
          },
        });
        slider(host, {
          label: '位置 u（弧度）',
          min: U_FROM + 0.4,
          max: U_TO - 0.3,
          step: 0.01,
          value: params.u,
          onInput(value) {
            params.u = value;
            drawB();
          },
        });
        hint(host, '$b=0$ 时曲线退化成单位圆：$\\kappa=1$、$\\tau=0$，密切平面就是水平面。');
        drawB();
      },
      update() {
        /* 无时间轴：由滑杆驱动 */
      },
    },
  );
}