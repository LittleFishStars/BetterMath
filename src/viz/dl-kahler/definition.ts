/**
 * Hermite 与 Kähler 流形
 *
 * 一句话：Kähler 度量由单个实函数 φ（Kähler 势）决定，Kähler 形式
 * ω = i∂∂̄φ 自动闭；度量在原点一阶平坦，到二阶才弯曲。
 *
 * 第一节：Kähler 势 φ = r² + εr⁴ 的曲面，拖 ε 看势如何变；
 * 第二节：度量 g = 1 + 4εr² 的曲面，验证 dω=0 与一阶平坦。
 */
import type { Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import { closednessCheck, heightField, kahlerPotential, metricCoeff } from './math';

const DOMAIN = 1.5;

export function createViz() {
  // ── 第一节：Kähler 势 φ ──────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastEpsA = 0.12;
  let readsA: { phi0: ReturnType<typeof readout> } | null = null;

  const drawPotential = (eps: number): void => {
    const scene = sceneA;
    if (!scene) return;
    lastEpsA = eps;

    scene.begin();
    scene.surface(heightField((x, y) => kahlerPotential(x, y, eps), DOMAIN), {
      u: [0, 1],
      v: [0, 1],
      res: 30,
      fill: PALETTE.accent,
      alpha: 0.34,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.16,
    });
    scene.end();

    readsA?.phi0.set(kahlerPotential(0, 0, eps).toFixed(3));
  };

  // ── 第二节：度量 g 与闭性 ────────────────────────────────
  let sceneB: Scene3D | null = null;
  let lastEpsB = 0.12;
  let lastPhaseB: Phase = { index: 0, local: 0 };
  let readsB: { g0: ReturnType<typeof readout>; dw: ReturnType<typeof readout> } | null = null;

  const drawMetric = (eps: number, phase: Phase): void => {
    const scene = sceneB;
    if (!scene) return;
    lastEpsB = eps;
    lastPhaseB = phase;

    scene.begin();
    scene.surface(heightField((x, y) => metricCoeff(x, y, eps), DOMAIN), {
      u: [0, 1],
      v: [0, 1],
      res: 30,
      fill: PALETTE.accent,
      alpha: 0.34,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.16,
    });
    // 原点处标一个点：度量在一阶平坦，g(0)=1
    scene.point([0, 0, metricCoeff(0, 0, eps)], { color: PALETTE.strong, radius: 4.5 });
    scene.label([0, 0, metricCoeff(0, 0, eps)], 'g(0)=1', { color: PALETTE.strong, size: 12 });
    scene.end();

    readsB?.g0.set(metricCoeff(0, 0, eps).toFixed(3));
    readsB?.dw.set(closednessCheck(0.5, 0.4, eps).toExponential(1));
  };

  return lesson(
    {
      title: 'Kähler 势：一个函数决定度量',
      intro: '局部存在实函数 $\varphi$（Kähler 势），度量由 $g=\partial^2\varphi/\partial z\partial\bar z$ 给出。',
      seconds: [3.2, 3.4],
      captions: [
        '势 $\varphi=r^2+\varepsilon r^4$：$\varepsilon=0$ 是平坦 $\mathbb{C}$，$\varepsilon>0$ 让势的碗边翘起。',
        '拖动 $\varepsilon$：势的形状决定度量，度量在原点一阶平坦。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneA = new Scene3D(host, { yaw: -0.62, pitch: 0.5, label: 'Kähler 势曲面' });
        sceneA.onChange = () => drawPotential(lastEpsA);
        drawPotential(lastEpsA);
      },
      mountPanel(host) {
        card(host, {
          title: 'Kähler 势',
          body: '$\varphi=|z|^2+\varepsilon|z|^4$，$|z|^2=x^2+y^2$。',
          formula: 'g_{z\\bar z}=\\frac{\\partial^2\\varphi}{\\partial z\\partial\\bar z}',
        });
        readsA = {
          phi0: readout(host, { label: 'φ(0)', value: '0' }),
        };
        slider(host, {
          label: '扰动 ε',
          min: 0,
          max: 0.5,
          step: 0.01,
          value: lastEpsA,
          format: (v) => v.toFixed(2),
          onInput(value) {
            drawPotential(value);
          },
        });
        hint(host, '势是任意实函数；只要 $g$ 正定，就给出一个 Kähler 度量。');
      },
      update(_t, phase) {
        void _t;
        const eps = phase.index === 0 ? 0 + lastEpsA * phase.local : lastEpsA;
        drawPotential(eps);
      },
    },
    {
      title: '度量一阶平坦，ω 闭',
      intro: '度量 $g=1+4\varepsilon r^2$ 在原点一阶平坦；Kähler 形式 $\omega=i\partial\bar\partial\varphi$ 自动闭。',
      seconds: [3.2, 3.4],
      captions: [
        '度量 $g=1+4\varepsilon r^2$：原点处 $g(0)=1$、$\nabla g(0)=0$，一阶平坦。',
        '无论 $\varepsilon$ 多大，$\omega=i\partial\bar\partial\varphi$ 都满足 $d\omega=0$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneB = new Scene3D(host, { yaw: -0.62, pitch: 0.5, label: 'Kähler 度量曲面' });
        sceneB.onChange = () => drawMetric(lastEpsB, lastPhaseB);
        drawMetric(lastEpsB, { index: 0, local: 0 });
      },
      mountPanel(host) {
        card(host, {
          title: 'Kähler 条件 dω = 0',
          body: '$\omega(u,v)=g(Ju,v)$；由势给出的 $\omega$ 自动闭。',
          formula: '\\omega=\\tfrac{i}{2}g_{z\\bar z}\\,dz\\wedge d\\bar z,\\qquad d\\omega=0',
        });
        readsB = {
          g0: readout(host, { label: 'g(0)', value: '1' }),
          dw: readout(host, { label: '闭性残差（数值）', value: '0.0e+0' }),
        };
        slider(host, {
          label: '扰动 ε',
          min: 0,
          max: 0.5,
          step: 0.01,
          value: lastEpsB,
          format: (v) => v.toFixed(2),
          onInput(value) {
            drawMetric(value, lastPhaseB);
          },
        });
        hint(host, 'Kähler 几何的精髓：$d\omega=0$ 让度量在每一点都「到二阶像一个复欧氏空间」。');
      },
      update(_t, phase) {
        void _t;
        drawMetric(lastEpsB, phase);
      },
    },
  );
}
