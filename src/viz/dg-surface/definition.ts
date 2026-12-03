/**
 * 曲面与第一基本形式
 *
 * 一句话：$E$、$F$、$G$ 是把参数平面上的「一格」换算成曲面上真实长度与角度的表 ——
 * 网格一弯，格子里的长度就变了，而这张表把「变了多少」写成了公式。
 *
 * 第一节把参数域的平面网格卷成球面，看格子被压扁；再用 E、G 算两条纬线的长度；
 * 第二节换一张马鞍面，让 F 不为零，看网格在哪些地方不再正交。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  SADDLE,
  areaElement,
  coordAngle,
  latitudeLength,
  latitudeRing,
  morphPoint,
  saddleMetric,
  saddlePoint,
  saddleTangentU,
  saddleTangentV,
  spherePatch,
  spherePoint,
} from './math';

const DEG = 180 / Math.PI;
const TAU = Math.PI * 2;

function stageOf(host: HTMLElement, label: string, pitch: number): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.68, pitch, padding: 0.2, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 缩放到指定长度的向量（只改长度，不改方向 —— 夹角不受影响） */
function unit3(v: V3, length: number): V3 {
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [(v[0] / n) * length, (v[1] / n) * length, (v[2] / n) * length];
}

export function createViz() {
  // ── 第一节：参数网格卷成球面 ─────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    eq: ReturnType<typeof readout>;
    small: ReturnType<typeof readout>;
    g: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;
    const p = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.85, local) : 1;

    const ringAlpha = index === 2 ? smoothstep(0.15, 0.7, local) : 0;
    const patchAlpha = index === 0 ? smoothstep(0.2, 0.8, local) : 1;

    sceneA.begin();

    // 参数网格：(φ, θ) → 平面 → 球面
    sceneA.surface((phi, theta) => morphPoint(theta, phi, p), {
      u: [0, TAU],
      v: [0, Math.PI],
      res: [40, 22],
      fill: PALETTE.accent,
      alpha: 0.15,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.28,
    });

    // 两块「同样大小」的参数格子：一块在赤道，一块贴着极点
    const patches: V3[][] = [
      spherePatch(Math.PI / 2 - 0.17, Math.PI / 2 + 0.17, 0.9, 1.28, p),
      spherePatch(0.16, 0.5, 0.9, 1.28, p),
    ];
    for (const patch of patches) {
      sceneA.polygon(patch, {
        fill: PALETTE.strong,
        alpha: 0.26 * patchAlpha,
        outline: PALETTE.strong,
        outlineDash: '4 4',
        outlineAlpha: 0.55 * patchAlpha,
      });
    }

    // 两条纬线：赤道长 2π，θ=π/6 的只有 π
    if (ringAlpha > 0.02) {
      sceneA.curve(latitudeRing(Math.PI / 2), {
        color: PALETTE.accent,
        width: 3,
        opacity: ringAlpha,
      });
      sceneA.curve(latitudeRing(Math.PI / 6), {
        color: PALETTE.line,
        width: 3,
        opacity: ringAlpha,
      });
      sceneA.label([0, 0, 1.16], '赤道 2π', { color: PALETTE.accent });
      sceneA.label(spherePoint(Math.PI / 6, 2.2), 'θ=π/6：π', { color: PALETTE.line });
    }
    sceneA.end();

    readsA?.eq.set(latitudeLength(Math.PI / 2).toFixed(2));
    readsA?.small.set(latitudeLength(Math.PI / 6).toFixed(2));
    readsA?.g.set((Math.sin(Math.PI / 6) ** 2).toFixed(2));
  };

  // ── 第二节：马鞍面，F 不为零的地方 ───────────────────
  let sceneB: Scene3D | null = null;
  const params = { a: SADDLE.a, u: 0.78, v: 0.62 };
  let readsB: {
    e: ReturnType<typeof readout>;
    f: ReturnType<typeof readout>;
    g: ReturnType<typeof readout>;
    angle: ReturnType<typeof readout>;
    area: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const s = { a: params.a };
    const u0 = params.u;
    const v0 = params.v;
    const p = saddlePoint(s, u0, v0);
    const metric = saddleMetric(s, u0, v0);

    // 过这一点的一整条坐标线：网格线本身，加粗指出来
    const lineU: V3[] = Array.from({ length: 61 }, (_, i) => saddlePoint(s, -1 + (2 * i) / 60, v0));
    const lineV: V3[] = Array.from({ length: 61 }, (_, i) => saddlePoint(s, u0, -1 + (2 * i) / 60));

    sceneB.begin();
    sceneB.surface((u, v) => saddlePoint(s, u, v), {
      u: [-1, 1],
      v: [-1, 1],
      res: [28, 28],
      fill: PALETTE.accent,
      alpha: 0.12,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.22,
    });
    sceneB.curve(lineU, { color: PALETTE.strong, width: 1.8, opacity: 0.55 });
    sceneB.curve(lineV, { color: PALETTE.strong, width: 1.8, opacity: 0.55 });

    const tu = unit3(saddleTangentU(s, v0), 0.72);
    const tv = unit3(saddleTangentV(s, u0), 0.72);
    sceneB.arrow(p, [p[0] + tu[0], p[1] + tu[1], p[2] + tu[2]], {
      color: PALETTE.accent,
      width: 2.6,
    });
    sceneB.arrow(p, [p[0] + tv[0], p[1] + tv[1], p[2] + tv[2]], {
      color: PALETTE.line,
      width: 2.6,
    });
    sceneB.point(p, { color: PALETTE.strong, radius: 4 });
    sceneB.label([p[0] + tu[0] * 1.15, p[1] + tu[1] * 1.15, p[2] + tu[2] * 1.15], 'r_u', {
      color: PALETTE.accent,
    });
    sceneB.label([p[0] + tv[0] * 1.15, p[1] + tv[1] * 1.15, p[2] + tv[2] * 1.15], 'r_v', {
      color: PALETTE.line,
    });
    sceneB.end();

    readsB?.e.set(metric.E.toFixed(2));
    readsB?.f.set(metric.F.toFixed(2));
    readsB?.g.set(metric.G.toFixed(2));
    readsB?.angle.set(`${(coordAngle(s, u0, v0) * DEG).toFixed(1)}°`);
    readsB?.area.set(areaElement(s, u0, v0).toFixed(2));
  };

  return lesson(
    {
      title: '网格是怎么被拉弯的',
      intro: '参数平面上的方格，贴到曲面上就不一定是方的了 —— 先看它怎么被压扁。',
      seconds: [3.6, 4.4, 4.2],
      captions: [
        '先把参数 $(\\theta,\\phi)$ 画成一张平铺的网格：每一格都是矩形。',
        '卷到球面上：贴着极点的格子被压扁了 —— 同样一片参数，长度变了。',
        '第一基本形式就是换算表：$G=\\sin^2\\theta$ 决定纬线的长短。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '参数网格卷成球面，以及两条纬线', 0.52);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '第一基本形式',
          body: '三个数就够了：它们把参数长度换算成真实长度。',
          formula: 'E=r_u\\cdot r_u,\\quad F=r_u\\cdot r_v,\\quad G=r_v\\cdot r_v',
        });
        readsA = {
          eq: readout(host, { label: '赤道长度 2π', value: '6.28' }),
          small: readout(host, { label: 'θ=π/6 纬线', value: '3.14' }),
          g: readout(host, { label: '该处的 G = sin²θ', value: '0.25' }),
        };
        hint(host, '同样的 $2\\pi$ 参数走一圈，赤道上走 6.28，$\\theta=\\pi/6$ 处只走 3.14 —— 差的就是 $\\sqrt{G}=\\sin\\theta$。');
      },
      update(t, phase) {
        void t;
        drawA(phase);
      },
    },
    {
      title: '格子什么时候变斜',
      intro: '马鞍面 $z=a\\,uv$：原点处网格还是正交的，越往四角越斜。',
      captions: [
        '$F=0$ 只在原点：越往拐角，$r_u$ 与 $r_v$ 越不垂直，面积元也从 1 变大。',
      ],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '马鞍面上的参数网格与两个切向量', 0.62);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          e: readout(host, { label: 'E = 1 + a²v²' }),
          f: readout(host, { label: 'F = a²uv' }),
          g: readout(host, { label: 'G = 1 + a²u²' }),
          angle: readout(host, { label: '两切向量的夹角' }),
          area: readout(host, { label: '面积元 √(EG−F²)' }),
        };
        slider(host, {
          label: '弯曲幅度 a',
          min: 0,
          max: 2.4,
          step: 0.01,
          value: params.a,
          onInput(value) {
            params.a = value;
            drawB();
          },
        });
        slider(host, {
          label: '取点的位置 u',
          min: -0.95,
          max: 0.95,
          step: 0.01,
          value: params.u,
          onInput(value) {
            params.u = value;
            drawB();
          },
        });
        slider(host, {
          label: '取点的位置 v',
          min: -0.95,
          max: 0.95,
          step: 0.01,
          value: params.v,
          onInput(value) {
            params.v = value;
            drawB();
          },
        });
        hint(host, '$a=0$ 时曲面是平面：$E=G=1$、$F=0$、面积元 $=1$，参数域的比例尺就是真实比例尺。');
        drawB();
      },
      update() {
        /* 无时间轴：由滑杆驱动 */
      },
    },
  );
}