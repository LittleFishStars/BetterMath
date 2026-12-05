/**
 * 夹角与距离 · 点到平面的距离
 *
 * 从一点向平面引无数条线段，只有沿法向量的那条最短；垂足把「最短」变成可计算的公式。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { fmt } from '../kit/anim';
import {
  candidatePoints,
  footOf,
  NORMAL,
  NORMAL_LENGTH,
  planePatch,
  pointAt,
  pointPlaneDistance,
  signedValue,
  type V3,
} from './math';

function stageOf(host: HTMLElement, label: string): Scene3D {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.72, pitch: 0.38, padding: 0.2, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return scene;
}

function makeLabel(scene: Scene3D, at: V3, text: string, color: string = PALETTE.strong): void {
  scene.label(at, text, { color, size: 14 });
}

export function createViz() {
  let scene: Scene3D | null = null;
  let phase: Phase = { index: 0, local: 0 };
  let u = 2;
  let distanceRead: ReturnType<typeof readout> | null = null;
  let valueRead: ReturnType<typeof readout> | null = null;

  const draw = (nextPhase: Phase): void => {
    phase = nextPhase;
    if (!scene) return;
    const { index, local } = phase;
    const p = pointAt(u);
    const foot = footOf(p);
    const d = pointPlaneDistance(p);
    const signed = signedValue(p);

    scene.begin();
    // 平面：不填充成一片灰，只给淡淡一层和虚线轮廓
    scene.polygon(planePatch(1.75), {
      fill: PALETTE.accent,
      alpha: 0.07,
      outline: PALETTE.muted,
      outlineDash: '5 4',
      outlineAlpha: 0.65,
    });

    // 第一幕：几条斜线先出场，第二幕起淡出，只留下真正的垂线
    const otherAlpha = index === 0 ? 0.62 : 1 - smoothstep(0, 0.45, local);
    if (otherAlpha > 0.01) {
      for (const target of candidatePoints(foot)) {
        scene.curve([p, target], { color: PALETTE.muted, width: 1.4, opacity: otherAlpha * 0.8 });
      }
    }

    // 垂线段 P₀F —— 无论哪一幕都在，长度与读数同源
    scene.curve([p, foot], { color: PALETTE.accent, width: 2.8 });
    scene.point(p, { color: PALETTE.strong, radius: 4.4 });
    makeLabel(scene, p, 'P₀');
    scene.point(foot, { color: PALETTE.accent, radius: 3.6 });
    makeLabel(scene, foot, 'F', PALETTE.accent);

    // 法向量：第二幕起从垂足长出
    const normalAlpha = index === 0 ? 0 : smoothstep(0, 0.4, local);
    if (normalAlpha > 0.01) {
      const tip: V3 = [
        foot[0] + 0.72 * NORMAL[0] / NORMAL_LENGTH,
        foot[1] + 0.72 * NORMAL[1] / NORMAL_LENGTH,
        foot[2] + 0.72 * NORMAL[2] / NORMAL_LENGTH,
      ];
      scene.arrow(foot, tip, { color: PALETTE.line, width: 2.2, opacity: normalAlpha });
      makeLabel(scene, tip, 'n', PALETTE.line);
    }

    distanceRead?.set(fmt(d, 3));
    valueRead?.set(`${signed > 0 ? '+' : ''}${fmt(signed, 2)} / ${fmt(NORMAL_LENGTH, 0)}`);
    scene.end();
  };

  return lesson({
    title: '点到平面的距离',
    intro: '平面 $x+2y+2z=6$ 上方的点 $P_0$，到平面的距离怎么量？',
    seconds: [3.2, 3.6, 3.6],
    captions: [
      '从 $P_0$ 向平面引了许多线段，哪一条最短？',
      '垂直的那条最短：垂足由法向量唯一确定。',
      '$d=|Ax_0+By_0+Cz_0+D|/\\sqrt{A^2+B^2+C^2}$',
    ],
    pauseAtSegments: [0, 1],
    mountFigure(host) {
      scene = stageOf(host, '点到平面距离三维示意');
      scene.onChange = () => draw(phase);
    },
    mountPanel(host) {
      slider(host, {
        label: '移动点 P₀（u）',
        min: -1,
        max: 4,
        step: 0.05,
        value: u,
        format: (v) => fmt(v, 2),
        onInput(value) {
          u = value;
          draw(phase);
        },
      });
      distanceRead = readout(host, { label: '距离 d', value: fmt(pointPlaneDistance(pointAt(u)), 3) });
      valueRead = readout(host, { label: '带符号值 / ‖n‖', hint: '分子 = Ax₀+By₀+Cz₀+D' });
      hint(host, '拖滑杆移动 $P_0$，垂线长度与读数同步变化。');
    },
    update(_t, currentPhase) {
      draw(currentPhase);
    },
  });
}
