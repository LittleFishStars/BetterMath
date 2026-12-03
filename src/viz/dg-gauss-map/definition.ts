/**
 * Gauss 映射与 Weingarten 变换
 *
 * 一句话：曲面上的法向量全部是单位向量，把它们搬到球心，端点落满单位球 ——
 * 这个映射（Gauss 映射）把曲面片的面积按 Gauss 曲率缩放；
 * 它自己的微分（Weingarten 变换）就是形状算子，特征值正是主曲率。
 *
 * 第一节在球面上做 Gauss 映射：先看一片曲面片上的法向量，再看它们被搬到
 * 单位球上的像，最后让球半径连续变化，看面积比 $1/R^{2}$ 落在 $K$ 上。
 * 第二节在顶点处看 Weingarten：方向 $w$ 与 $\\mathrm{d}N(w)=-S(w)$，
 * 两个方向的箭头正好相反。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  add,
  directionOf,
  spherePatchArea,
  spherePoint,
  unit,
  scale,
  unitSphereImageArea,
  weingartenAt,
  type Parab,
} from './math';

/** 曲面片的参数范围（θ、φ） */
const THETA: [number, number] = [0.52, 1.08];
const PHI: [number, number] = [0.18, 0.74];
/** 单位球放在曲面右边 */
const BALL: V3 = [2.6, 0, 0];
const ORIGIN: V3 = [0, 0, 0];
/** 第一节第一、二幕的球半径 */
const R_BASE = 1.6;
/** 第三节里半径从大到小连续变 */
const R_FROM = 2.4;
const R_TO = 1.35;

function stageOf(
  host: HTMLElement,
  label: string,
  pitch: number,
): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.62, pitch, padding: 0.2, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 球面的经纬线网 */
function wireframe(scene: Scene3D, center: V3, R: number, alpha: number): void {
  for (let i = 1; i <= 9; i += 1) {
    const theta = (Math.PI * i) / 10;
    const ring: V3[] = [];
    for (let k = 0; k <= 36; k += 1) {
      ring.push(add(center, spherePoint(R, theta, (2 * Math.PI * k) / 36)));
    }
    scene.curve(ring, { color: PALETTE.muted, width: 1, opacity: alpha });
  }
  for (let j = 0; j < 8; j += 1) {
    const phi = (Math.PI * j) / 8;
    const meridian: V3[] = [];
    for (let k = 0; k <= 18; k += 1) {
      const theta = (Math.PI * (k + 0.06)) / 19.2;
      meridian.push(add(center, spherePoint(R, theta, phi)));
    }
    scene.curve(meridian, { color: PALETTE.muted, width: 1, opacity: alpha });
  }
}

export function createViz() {
  // ── 第一节：Gauss 映射 ────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    area: ReturnType<typeof readout>;
    image: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    const R = index === 2 ? R_FROM + (R_TO - R_FROM) * smoothstep(0.06, 0.95, local) : R_BASE;
    const normalsAlpha = index === 0 ? smoothstep(0.05, 0.75, local) : 1;
    const linksAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.6, local) : 1;

    sceneA.begin();
    wireframe(sceneA, ORIGIN, R, 0.18);
    wireframe(sceneA, BALL, 1, 0.2);

    // 曲面片：比球面略往外一点，避免和经纬网互相抢深度
    sceneA.surface((theta, phi) => spherePoint(R * 1.004, theta, phi), {
      u: THETA,
      v: PHI,
      res: [14, 14],
      fill: PALETTE.accent,
      alpha: 0.4,
      seam: true,
    });

    // 法向量：撒在曲面片上
    if (normalsAlpha > 0.02) {
      for (let i = 0; i <= 4; i += 1) {
        for (let j = 0; j <= 4; j += 1) {
          const theta = THETA[0] + ((THETA[1] - THETA[0]) * i) / 4;
          const phi = PHI[0] + ((PHI[1] - PHI[0]) * j) / 4;
          const p = spherePoint(R, theta, phi);
          const n = unit(p);
          sceneA.arrow(p, add(p, scale(n, 0.32)), {
            color: PALETTE.strong,
            width: 1.8,
            opacity: normalsAlpha * 0.85,
          });
        }
      }
    }

    // Gauss 映射：把每个法向量搬到单位球上
    if (linksAlpha > 0.02) {
      const imageAlpha = linksAlpha;
      sceneA.surface((theta, phi) => add(BALL, spherePoint(1.004, theta, phi)), {
        u: THETA,
        v: PHI,
        res: [14, 14],
        fill: PALETTE.accent,
        alpha: 0.5 * imageAlpha,
        seam: true,
        outline: PALETTE.accentSoft,
        outlineDash: '5 5',
      });
      for (let i = 0; i <= 3; i += 1) {
        for (let j = 0; j <= 3; j += 1) {
          const theta = THETA[0] + ((THETA[1] - THETA[0]) * i) / 3;
          const phi = PHI[0] + ((PHI[1] - PHI[0]) * j) / 3;
          const p = spherePoint(R, theta, phi);
          const n = unit(p);
          sceneA.curve([add(p, scale(n, 0.04)), add(BALL, n)], {
            color: PALETTE.line,
            width: 1,
            dash: '3 4',
            opacity: linksAlpha * 0.45,
          });
        }
      }
    }

    sceneA.label([-R * 0.62, 0, 0], '曲面', { color: PALETTE.muted });
    if (index >= 1) sceneA.label([BALL[0] + 1.18, 0, 0], '单位球', { color: PALETTE.muted });
    sceneA.end();

    const area = spherePatchArea(R, THETA[0], THETA[1], PHI[0], PHI[1]);
    const image = unitSphereImageArea(THETA[0], THETA[1], PHI[0], PHI[1]);
    readsA?.area.set(area.toFixed(3));
    readsA?.image.set(image.toFixed(3));
    readsA?.ratio.set(`${(image / area).toFixed(3)}=1/${(R * R).toFixed(2)}`);
  };

  // ── 第二节：顶点处的 Weingarten ───────────────────────
  let sceneB: Scene3D | null = null;
  const params = { theta: 0.7, a: 1.6, b: 0.5 };
  let readsB: {
    kn: ReturnType<typeof readout>;
    K: ReturnType<typeof readout>;
    H: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const shape: Parab = { a: params.a, b: params.b };
    const w = directionOf(params.theta);
    const { shape: sw, derivative: dw } = weingartenAt(shape, w);
    const kn = Math.hypot(sw[0], sw[1]);

    sceneB.begin();
    sceneB.surface((u, v) => {
      const base = shape;
      return [u, v, (base.a * u * u + base.b * v * v) / 2];
    }, {
      u: [-1.05, 1.05],
      v: [-1.0, 1.0],
      res: [24, 22],
      fill: PALETTE.accent,
      alpha: 0.14,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.2,
    });

    // 顶点处的切平面
    sceneB.plane([-0.95, -0.9, 0], [1.9, 0, 0], [0, 1.8, 0], {
      fill: PALETTE.accent,
      alpha: 0,
      outline: PALETTE.muted,
      outlineDash: '4 4',
      outlineAlpha: 0.55,
    });

    // 方向 w 与两个箭头
    sceneB.arrow(ORIGIN, [w.x * 0.8, w.y * 0.8, 0], {
      color: PALETTE.line,
      width: 2.6,
    });
    sceneB.label([w.x * 0.9, w.y * 0.9, 0.06], 'w', { color: PALETTE.line });

    sceneB.arrow(ORIGIN, [sw[0] * 0.45, sw[1] * 0.45, 0], {
      color: PALETTE.strong,
      width: 2.8,
    });
    sceneB.label(
      [sw[0] * 0.45 + 0.14, sw[1] * 0.45 + 0.16, 0],
      'S(w)',
      { color: PALETTE.strong },
    );

    // dN(w) = -S(w)：方向正好相反，长度相同
    sceneB.arrow(ORIGIN, [dw[0] * 0.45, dw[1] * 0.45, 0], {
      color: PALETTE.accent,
      width: 2.2,
      dash: '5 5',
    });
    sceneB.label(
      [dw[0] * 0.45 - 0.16, dw[1] * 0.45 - 0.14, 0],
      'dN(w)',
      { color: PALETTE.accent },
    );

    // 法向量本身，以及它沿 w 倾斜后的样子
    sceneB.arrow(ORIGIN, [0, 0, 0.78], { color: PALETTE.line, width: 2.2 });
    sceneB.label([0, 0, 0.86], 'n', { color: PALETTE.line });
    const tilted = unit(add([0, 0, 1], scale(dw, 0.85)));
    sceneB.arrow(ORIGIN, [tilted[0] * 0.78, tilted[1] * 0.78, tilted[2] * 0.78], {
      color: PALETTE.accent,
      width: 2.4,
      dash: '4 4',
      opacity: 0.85,
    });
    sceneB.label(
      [tilted[0] * 0.86, tilted[1] * 0.86, tilted[2] * 0.86],
      'n+dN(w)',
      { color: PALETTE.accent },
    );

    sceneB.point(ORIGIN, { color: PALETTE.strong, radius: 4.2 });
    sceneB.end();

    readsB?.kn.set(kn.toFixed(2));
    readsB?.K.set((shape.a * shape.b).toFixed(2));
    readsB?.H.set(((shape.a + shape.b) / 2).toFixed(2));
  };

  return lesson(
    {
      title: '法向量落到单位球上',
      intro: '曲面上每点都有单位法向量：把它们的起点都挪到原点，端点就落满单位球。',
      seconds: [3.6, 4.6, 5.2],
      captions: [
        '球面片上撒一片法向量：它们长度都是 1，只表示方向。',
        '把每个法向量的端点搬到同一颗单位球上，曲面片成了一片球面。',
        '像的面积比上原面积，正好是 $K=1/R^{2}$：球越大，压得越狠。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '球面片的法向量与它们在单位球上的像', 0.48);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: 'Gauss 映射',
          body: '它是把「法向量」当成点送回球心；缩放率就是 Gauss 曲率。',
          formula: '\\mathrm{d}A_{\\text{像}}=|K|\,\mathrm{d}A',
        });
        readsA = {
          area: readout(host, { label: '曲面片面积', value: '0.501' }),
          image: readout(host, { label: '单位球上的像', value: '0.195' }),
          ratio: readout(host, { label: '比值 = K', value: '0.391' }),
        };
        hint(host, '$R=1.6$ 时 $K=1/R^{2}=0.391$；拖动第三节的球半径，三条读数一起变。');
      },
      update(t, phase) {
        void t;
        drawA(phase);
      },
    },
    {
      title: '法向的微分：Weingarten',
      intro: '方向一动，法向量就跟着倒；这个微分就是 Weingarten 变换，它等于负的形状算子。',
      captions: ['$\\mathrm{d}N(w)=-S(w)$：两个箭头正好反向、等长。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '顶点处的切向量、形状算子与法向的倾斜', 0.58);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          kn: readout(host, { label: 'k_n = |S(w)|' }),
          K: readout(host, { label: 'K = det S' }),
          H: readout(host, { label: 'H = tr S / 2' }),
        };
        slider(host, {
          label: '方向 θ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: params.theta,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            params.theta = value;
            drawB();
          },
        });
        slider(host, {
          label: '系数 a',
          min: 0.2,
          max: 2.4,
          step: 0.01,
          value: params.a,
          onInput(value) {
            params.a = value;
            drawB();
          },
        });
        slider(host, {
          label: '系数 b',
          min: -2.4,
          max: 2.4,
          step: 0.01,
          value: params.b,
          onInput(value) {
            params.b = value;
            drawB();
          },
        });
        hint(host, '$S$ 是自伴的，两个特征值就是主曲率：取 $w$ 顺着某个主方向，$S(w)$ 就与 $w$ 平行。');
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
  );
}
