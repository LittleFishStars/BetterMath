/**
 * 曲面与曲线方程 · 球面与柱面
 *
 * 球面来自半圆绕直径旋转，柱面来自直母线沿准线平移；水平截线把两种来源照出来。
 */
import { fmt, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  circleAt,
  CYLINDER_HALF_H,
  CYLINDER_R,
  spherePoint,
  sphereTraceRadius,
  TAU,
} from './math';

function stageOf(host: HTMLElement, label: string): Scene3D {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.68, pitch: 0.42, padding: 0.18, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return scene;
}

export function createViz() {
  let scene: Scene3D | null = null;
  let phase: Phase = { index: 0, local: 0 };
  let c = 0.5;
  let sphereRead: ReturnType<typeof readout> | null = null;
  let cylinderRead: ReturnType<typeof readout> | null = null;

  const draw = (nextPhase: Phase): void => {
    phase = nextPhase;
    if (!scene) return;
    const { index, local } = phase;
    const sweep = smoothstep(0.04, 0.88, local);
    scene.begin();

    if (index === 0) {
      // 半圆绕直径旋转：只画出已经扫过的方位角
      scene.surface((az, pol) => spherePoint(az, pol), {
        u: [0, Math.max(0.02, sweep * TAU)],
        v: [0, Math.PI],
        res: [46, 24],
        fill: PALETTE.accent,
        alpha: 0.26,
      });
      scene.curve(
        Array.from({ length: 61 }, (_, i) => spherePoint(0, (i / 60) * Math.PI)),
        { color: PALETTE.line, width: 2.6 },
      );
      scene.curve([[0, 0, -1.55], [0, 0, 1.55]], { color: PALETTE.muted, width: 1.4 });
      scene.label([0, 0, 1.55], 'z', { color: PALETTE.muted, size: 13 });
    } else if (index === 1) {
      scene.surface((az, pol) => spherePoint(az, pol), {
        u: [0, TAU], v: [0, Math.PI], res: [46, 24], fill: PALETTE.accent, alpha: 0.26,
      });
      scene.polygon(
        [[-1.8, -1.8, c], [1.8, -1.8, c], [1.8, 1.8, c], [-1.8, 1.8, c]],
        { fill: PALETTE.accent, alpha: 0, outline: PALETTE.muted, outlineDash: '5 4', outlineAlpha: 0.6 },
      );
      scene.curve(circleAt(c, sphereTraceRadius(c)), { color: PALETTE.line, width: 2.8 });
      scene.label([0, 0, c + 0.08], `z=${fmt(c, 2)}`, { color: PALETTE.line, size: 13 });
    } else if (index === 2) {
      // 直母线沿准线平移：同样只画扫过的部分
      scene.surface((az, z) => [CYLINDER_R * Math.cos(az), CYLINDER_R * Math.sin(az), z], {
        u: [0, Math.max(0.02, sweep * TAU)],
        v: [-CYLINDER_HALF_H, CYLINDER_HALF_H],
        res: [46, 8],
        fill: PALETTE.accent,
        alpha: 0.26,
      });
      const az = Math.max(0.02, sweep * TAU);
      scene.curve(
        [[CYLINDER_R * Math.cos(az), CYLINDER_R * Math.sin(az), -CYLINDER_HALF_H],
          [CYLINDER_R * Math.cos(az), CYLINDER_R * Math.sin(az), CYLINDER_HALF_H]],
        { color: PALETTE.line, width: 2.6 },
      );
      scene.curve(circleAt(-CYLINDER_HALF_H, CYLINDER_R), { color: PALETTE.strong, width: 2.2 });
    } else {
      scene.surface((az, z) => [CYLINDER_R * Math.cos(az), CYLINDER_R * Math.sin(az), z], {
        u: [0, TAU], v: [-CYLINDER_HALF_H, CYLINDER_HALF_H], res: [46, 8],
        fill: PALETTE.accent, alpha: 0.26,
      });
      // 同一高度上：柱子截线不随 c 变，球面截线随 c 收缩
      scene.curve(circleAt(c, sphereTraceRadius(c)), {
        color: PALETTE.muted, width: 1.8, dash: '5 4', opacity: 0.85,
      });
      scene.curve(circleAt(c, CYLINDER_R), { color: PALETTE.line, width: 2.8 });
      scene.label([0, 0, c + 0.08], `z=${fmt(c, 2)}`, { color: PALETTE.line, size: 13 });
    }

    sphereRead?.set(fmt(sphereTraceRadius(c), 3));
    cylinderRead?.set(fmt(CYLINDER_R, 2));
    scene.end();
  };

  return lesson({
    title: '球面与柱面',
    intro: '一条半圆旋转可以得到球面，一条直线平移可以得到柱面。',
    seconds: [3.4, 3.6, 3.4, 3.2],
    captions: [
      '半圆绕直径旋转一周，扫出球面 $x^2+y^2+z^2=R^2$。',
      '水平面 $z=c$ 截球面得圆，半径 $\\sqrt{R^2-c^2}$ 随高度变小。',
      '直母线沿准线圆平行移动，扫出柱面。',
      '柱面的水平截线与准线一样大，平移不改变形状。',
    ],
    pauseAtSegments: [0, 2],
    mountFigure(host) {
      scene = stageOf(host, '球面与柱面生成及截线三维示意');
      scene.onChange = () => draw(phase);
    },
    mountPanel(host) {
      slider(host, {
        label: '截面高度 c',
        min: -1.2,
        max: 1.2,
        step: 0.05,
        value: c,
        format: (v) => fmt(v, 2),
        onInput(value) {
          c = value;
          draw(phase);
        },
      });
      sphereRead = readout(host, { label: '球面截线半径' });
      cylinderRead = readout(host, { label: '柱面截线半径' });
      hint(host, '球面方程 $(x-a)^2+(y-b)^2+(z-c)^2=R^2$；柱面方程只含两个变量。');
    },
    update(_t, currentPhase) {
      draw(currentPhase);
    },
  });
}
