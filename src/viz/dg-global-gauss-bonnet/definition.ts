/**
 * 整体 Gauss–Bonnet 定理
 *
 * 一句话：闭曲面的总 Gauss 曲率只由欧拉数决定，$\iint_M K\,dA = 2\pi\chi(M)$。
 * 环面外圈曲率为正、内圈为负，正负恰好抵消，总曲率 0 = 2π·0；球面处处为正，
 * 总曲率 4π = 2π·2。
 *
 * 第一节在环面上用蓝、深蓝区分正负曲率带，看 $+4\pi$ 与 $-4\pi$ 如何抵消成 0；
 * 第二节把球面（$\chi=2$）与环面（$\chi=0$）并排，看拓扑如何锁定总曲率。
 */
import { type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, legend, readout } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE, shade } from '../kit/tokens';
import {
  spherePoint,
  sphereTotalCurvature,
  torusNegativePart,
  torusPoint,
  torusPositivePart,
  torusTotalCurvature,
} from './math';

const R = 2;
const r = 1;
const NEG = shade(PALETTE.accent, -0.5);

function stageOf(host: HTMLElement, label: string, pitch: number): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.55, pitch, padding: 0.2, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 画一个环面：正曲率带（v∈[−π/2, π/2]）用蓝，负曲率带用深蓝 */
function drawTorus(scene: Scene3D, posAlpha: number, negAlpha: number): void {
  scene.surface((u, v) => torusPoint(R, r, u, v), {
    u: [0, Math.PI * 2],
    v: [-Math.PI / 2, Math.PI / 2],
    res: [36, 14],
    fill: PALETTE.accent,
    alpha: posAlpha,
    seam: true,
  });
  scene.surface((u, v) => torusPoint(R, r, u, v), {
    u: [0, Math.PI * 2],
    v: [Math.PI / 2, (3 * Math.PI) / 2],
    res: [36, 14],
    fill: NEG,
    alpha: negAlpha,
    seam: true,
  });
}

export function createViz() {
  // ── 第一节：环面正负曲率抵消 ────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    pos: ReturnType<typeof readout>;
    neg: ReturnType<typeof readout>;
    total: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index } = phase;

    // 正负曲率带的透明度：幕 0 只亮正，幕 1 一起亮，幕 2 都满
    const posAlpha = 0.34;
    const negAlpha = index === 0 ? 0.05 : 0.34;

    sceneA.begin();
    drawTorus(sceneA, posAlpha, negAlpha);

    // 标注正负曲率带的位置
    if (index >= 1) {
      sceneA.label([R + r, 0, 0], 'K>0', { color: PALETTE.accent, size: 14 });
      sceneA.label([R - r, 0, 0], 'K<0', { color: NEG, size: 14 });
    }

    sceneA.end();

    const pos = torusPositivePart();
    const neg = torusNegativePart();
    const total = torusTotalCurvature();
    readsA?.pos.set(`+${(pos / Math.PI).toFixed(1)}π`);
    readsA?.neg.set(`${(neg / Math.PI).toFixed(1)}π`);
    readsA?.total.set(`${(total / Math.PI).toFixed(1)}π = 2π·0`);
  };

  // ── 第二节：球面 vs 环面 ────────────────────────────
  let sceneSphere: Scene3D | null = null;
  let sceneTorus: Scene3D | null = null;

  const drawB = (): void => {
    if (sceneSphere) {
      sceneSphere.begin();
      sceneSphere.surface((theta, phi) => spherePoint(1.15, theta, phi), {
        u: [0.15, Math.PI - 0.15],
        v: [0, Math.PI * 2],
        res: [24, 36],
        fill: PALETTE.accent,
        alpha: 0.34,
        seam: true,
      });
      sceneSphere.label([0, 0, 1.45], 'χ=2', { color: PALETTE.strong, size: 15 });
      sceneSphere.label([0, 0, -1.55], '∫K dA = 4π', { color: PALETTE.line, size: 13 });
      sceneSphere.end();
    }
    if (sceneTorus) {
      sceneTorus.begin();
      drawTorus(sceneTorus, 0.34, 0.34);
      sceneTorus.label([0, 0, r + 0.55], 'χ=0', { color: PALETTE.strong, size: 15 });
      sceneTorus.label([0, 0, -(r + 0.7)], '∫K dA = 0', { color: PALETTE.line, size: 13 });
      sceneTorus.end();
    }
  };

  return lesson(
    {
      title: '环面：正负曲率抵消',
      intro: '环面外圈向外凸、内圈向内凹，曲率一正一负。',
      seconds: [3.0, 4.2, 3.0],
      captions: [
        '外圈（蓝）$K>0$，总曲率 $+4\pi$。',
        '内圈（深蓝）$K<0$，总曲率 $-4\pi$，正负恰好抵消。',
        '$\iint_T K\,dA = 0 = 2\pi\cdot 0$：环面的欧拉数 $\chi=0$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '环面的正负曲率带', 0.42);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: 'Gauss–Bonnet',
          body: '闭曲面的总曲率只由拓扑决定，与形状无关。',
          formula: '\\iint_M K\\,\\mathrm{d}A = 2\\pi\\,\\chi(M)',
        });
        readsA = {
          pos: readout(host, { label: '正曲率带总曲率' }),
          neg: readout(host, { label: '负曲率带总曲率' }),
          total: readout(host, { label: '环面总曲率' }),
        };
        legend(host, [
          { color: PALETTE.accent, label: 'K > 0（外圈）' },
          { color: NEG, label: 'K < 0（内圈）' },
        ]);
        hint(host, '环面 $\chi=0$，总曲率 0；正 $+4\pi$ 与负 $-4\pi$ 精确抵消。');
        drawA(lastPhaseA);
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '拓扑决定总曲率',
      intro: '球面与环面形状不同，但总曲率被各自的欧拉数锁死。',
      captions: ['球面 $\chi=2$ 总曲率 $4\pi$；环面 $\chi=0$ 总曲率 $0$。'],
      columns: 1,
      mountFigure(host) {
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.flexWrap = 'wrap';
        wrap.style.gap = '8px';
        const left = document.createElement('div');
        left.style.flex = '1 1 220px';
        left.style.minWidth = '220px';
        left.style.aspectRatio = '4 / 3';
        left.style.maxHeight = '420px';
        left.style.position = 'relative';
        const right = document.createElement('div');
        right.style.flex = '1 1 220px';
        right.style.minWidth = '220px';
        right.style.aspectRatio = '4 / 3';
        right.style.maxHeight = '420px';
        right.style.position = 'relative';
        wrap.append(left, right);
        host.append(wrap);

        sceneSphere = new Scene3D(left, { yaw: -0.55, pitch: 0.42, padding: 0.24, label: '球面' });
        sceneSphere.canvas.style.position = 'absolute';
        sceneSphere.canvas.style.left = '0';
        sceneSphere.canvas.style.top = '0';
        sceneTorus = new Scene3D(right, { yaw: -0.55, pitch: 0.42, padding: 0.24, label: '环面' });
        sceneTorus.canvas.style.position = 'absolute';
        sceneTorus.canvas.style.left = '0';
        sceneTorus.canvas.style.top = '0';
        sceneSphere.onChange = drawB;
        sceneTorus.onChange = drawB;
        drawB();
        return () => {
          sceneSphere?.destroy();
          sceneTorus?.destroy();
        };
      },
      mountPanel(host) {
        card(host, {
          title: '同一个定理，两个曲面',
          body: '总曲率 = $2\pi\chi$：球面 $4\pi$，环面 $0$。',
          formula: '\\chi(S^2)=2,\\quad \\chi(T^2)=0',
        });
        const rS = readout(host, { label: '球面 ∫K dA', value: '4π = 2π·2' });
        const rT = readout(host, { label: '环面 ∫K dA', value: '0 = 2π·0' });
        rS.set(`4π = ${(sphereTotalCurvature() / Math.PI).toFixed(2)}π`);
        rT.set(`0 = ${(torusTotalCurvature() / Math.PI).toFixed(2)}π`);
        hint(host, '把球面捏成别的样子，$K$ 会变，但积分 $\iint K\,dA$ 恒为 $4\pi$。');
      },
      update() {
        /* 无时间轴：旋转驱动 */
      },
    },
  );
}
