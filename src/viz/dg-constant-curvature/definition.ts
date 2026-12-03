/**
 * 常 Gauss 曲率曲面
 *
 * 一句话：Gauss 曲率的符号决定了曲面的局部形状 —— 正曲率像球面（鼓起来）、
 * 零曲率像平面（可摊平）、负曲率像伪球面（鞍形、喇叭口）。
 *
 * 第一节依次展示三种模型：球面 $K=1$、平面 $K=0$、伪球面 $K=-1$；第二节用一个
 * 滑杆让 $K$ 从 $+1$ 连续滑到 $-1$，曲面跟着从球面变平、再坍成喇叭口 —— 曲率的
 * 符号就是曲面的「形状开关」。
 */
import { type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { planePoint, pseudoK, pseudoPoint, sphereK, spherePoint } from './math';

function stageOf(host: HTMLElement, label: string): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.6, pitch: 0.46, padding: 0.22, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 球面 + 标注 K */
function drawSphere(scene: Scene3D, R: number, K: number): void {
  scene.surface((theta, phi) => spherePoint(R, theta, phi), {
    u: [0.15, Math.PI - 0.15],
    v: [0, Math.PI * 2],
    res: [26, 38],
    fill: PALETTE.accent,
    alpha: 0.34,
    seam: true,
  });
  scene.label([0, 0, R + 0.4], `K = ${K.toFixed(2)}`, { color: PALETTE.strong, size: 15 });
}

/** 平面 + 标注 K = 0 */
function drawPlane(scene: Scene3D): void {
  scene.surface((x, y) => planePoint(x, y), {
    u: [-1.6, 1.6],
    v: [-1.3, 1.3],
    res: [20, 18],
    fill: PALETTE.accent,
    alpha: 0.24,
    seam: true,
  });
  scene.label([0, 0, 0.4], 'K = 0', { color: PALETTE.strong, size: 15 });
}

/** 伪球面（缩放 c）+ 标注 K */
function drawPseudo(scene: Scene3D, c: number, K: number): void {
  scene.surface((u, v) => pseudoPoint(c, u, v), {
    u: [0.18, 2.2],
    v: [0, Math.PI * 2],
    res: [24, 40],
    fill: PALETTE.accent,
    alpha: 0.34,
    seam: true,
  });
  scene.label([0, 0, c * 2.6], `K = ${K.toFixed(2)}`, { color: PALETTE.strong, size: 15 });
}

export function createViz() {
  // ── 第一节：三种模型 ────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    k: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index } = phase;

    sceneA.begin();
    if (index === 0) {
      drawSphere(sceneA, 1, sphereK(1));
    } else if (index === 1) {
      drawPlane(sceneA);
    } else {
      drawPseudo(sceneA, 1, pseudoK(1));
    }
    sceneA.end();

    const k = index === 0 ? sphereK(1) : index === 1 ? 0 : pseudoK(1);
    readsA?.k.set(`${k.toFixed(0)}`);
  };

  // ── 第二节：连续 K ─────────────────────────────────
  let sceneB: Scene3D | null = null;
  let K = 1;
  let readsB: {
    k: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    sceneB.begin();

    if (K >= 0.15) {
      const R = 1 / Math.sqrt(K);
      drawSphere(sceneB, R, K);
    } else if (K <= -0.15) {
      const c = 1 / Math.sqrt(-K);
      drawPseudo(sceneB, c, K);
    } else {
      drawPlane(sceneB);
    }

    sceneB.end();
    readsB?.k.set(`${K.toFixed(2)}`);
  };

  return lesson(
    {
      title: '三种曲率的模型',
      intro: 'Gauss 曲率的符号，决定曲面是鼓起来、摊平、还是凹成鞍形。',
      seconds: [3.0, 2.6, 3.2],
      captions: [
        '球面：$K=1/R^2>0$，处处向外凸。',
        '平面：$K=0$，可以摊平（可展曲面）。',
        '伪球面：$K=-1<0$，处处是鞍形，像一只喇叭。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '球面、平面与伪球面');
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '常曲率曲面',
          body: '曲率处处为同一个常数：正、零、负三种情形。',
          formula: 'K\\equiv\\mathrm{const}',
        });
        readsA = { k: readout(host, { label: 'Gauss 曲率 K' }) };
        hint(host, '$K>0$ 球面、$K=0$ 平面、$K<0$ 伪球面。');
        drawA(lastPhaseA);
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '曲率是形状开关',
      intro: '拖动滑杆让 K 从 +1 滑到 −1，看曲面如何变形。',
      captions: ['$K$ 的符号翻转，曲面就从球面变成喇叭口。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '连续改变 Gauss 曲率的曲面');
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = { k: readout(host, { label: 'Gauss 曲率 K' }) };
        slider(host, {
          label: 'K',
          min: -1,
          max: 1,
          step: 0.01,
          value: K,
          onInput(value) {
            K = value;
            drawB();
          },
        });
        hint(host, '$K\\to0^+$ 球面半径 $1/\\sqrt K$ 趋于无穷，越来越平；$K<0$ 变成伪球面。');
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
  );
}
