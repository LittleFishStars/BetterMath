/**
 * 两直线与两面关系 · 平行、相交、异面
 *
 * 相交看公共点，平行看方向，异面看公垂线：三种关系各有各的判别量。
 */
import { fmt, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  angleDeg,
  closestPoints,
  segmentOf,
  skewDistance,
  unit,
  type Line,
  type V3,
} from './math';

type Relation = '相交' | '平行' | '异面';

interface SceneConfig {
  relation: Relation;
  p2: V3;
  d2: V3;
}

const P1: V3 = [-1.05, -0.5, 0];
const D1: V3 = unit([1, 0.5, 0]);
const l1: Line = { p: P1, d: D1 };
/** 公共点 Q 必须真的落在 l1 上，否则第一幕的「相交」是假相交 */
const Q: V3 = [P1[0] + 1.25 * D1[0], P1[1] + 1.25 * D1[1], P1[2] + 1.25 * D1[2]];

const CONFIGS: readonly SceneConfig[] = [
  {
    relation: '相交',
    p2: [Q[0] - 0.95 * unit([1, -0.2, 0])[0], Q[1] - 0.95 * unit([1, -0.2, 0])[1], 0],
    d2: unit([1, -0.2, 0]),
  },
  { relation: '平行', p2: [-1.15, 0.35, 0], d2: D1 },
  { relation: '异面', p2: [-0.35, -1.0, -0.6], d2: unit([0.35, 0.6, 1]) },
];

const lerpV = (a: V3, b: V3, p: number): V3 => [
  a[0] + (b[0] - a[0]) * p,
  a[1] + (b[1] - a[1]) * p,
  a[2] + (b[2] - a[2]) * p,
];

function sceneAt(phase: Phase): { line2: Line; relation: Relation } {
  const { index, local } = phase;
  const current = CONFIGS[index];
  if (index === 0) return { line2: { p: current.p2, d: current.d2 }, relation: current.relation };
  const p = smoothstep(0, 0.55, local);
  const previous = CONFIGS[index - 1];
  return {
    line2: {
      p: lerpV(previous.p2, current.p2, p),
      d: unit(lerpV(previous.d2, current.d2, p)),
    },
    relation: current.relation,
  };
}

function stageOf(host: HTMLElement, label: string): Scene3D {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.62, pitch: 0.5, padding: 0.22, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return scene;
}

export function createViz() {
  let scene: Scene3D | null = null;
  let phase: Phase = { index: 0, local: 0 };
  let relationRead: ReturnType<typeof readout> | null = null;
  let measureRead: ReturnType<typeof readout> | null = null;

  const draw = (nextPhase: Phase): void => {
    phase = nextPhase;
    if (!scene) return;
    const { line2, relation } = sceneAt(phase);
    scene.begin();

    const [a1, b1] = segmentOf(l1);
    const [a2, b2] = segmentOf(line2);
    scene.arrow(a1, b1, { color: PALETTE.line, width: 2.6 });
    scene.arrow(a2, b2, { color: PALETTE.accent, width: 2.6 });
    scene.label(b1, 'l₁', { color: PALETTE.line, size: 14 });
    scene.label(b2, 'l₂', { color: PALETTE.accent, size: 14 });

    if (relation === '相交') {
      const feet = closestPoints(l1, line2);
      scene.point(feet.on1, { color: PALETTE.strong, radius: 4.6 });
      scene.label(feet.on1, 'P', { size: 14 });
      measureRead?.set(`${fmt(angleDeg(l1, line2), 1)}°`);
    } else if (relation === '异面') {
      const feet = closestPoints(l1, line2);
      // 公垂线两端分别落在两直线上，长度即两直线距离
      scene.curve([feet.on1, feet.on2], { color: PALETTE.strong, width: 2.8 });
      scene.point(feet.on1, { color: PALETTE.strong, radius: 3.6 });
      scene.point(feet.on2, { color: PALETTE.strong, radius: 3.6 });
      scene.label(feet.on1, 'A', { size: 14 });
      scene.label(feet.on2, 'B', { size: 14 });
      measureRead?.set(fmt(skewDistance(l1, line2), 3));
    } else {
      measureRead?.set('0°');
    }

    relationRead?.set(relation);
    scene.end();
  };

  return lesson({
    title: '两直线的空间位置',
    intro: '空间中两条直线有三种关系：相交、平行、异面。拖动画面转个角度再看。',
    seconds: [3.0, 3.4, 4.2],
    captions: [
      '相交：两线共点，夹角 $\\theta$ 由方向向量决定。',
      '平行：方向相同而不重合，永不相交。',
      '异面：不共面，唯一公垂线的长度就是距离 $d$。',
    ],
    pauseAtSegments: [0, 1],
    mountFigure(host) {
      scene = stageOf(host, '两直线空间位置三维示意');
      scene.onChange = () => draw(phase);
    },
    mountPanel(host) {
      relationRead = readout(host, { label: '位置关系', value: '相交' });
      measureRead = readout(host, { label: '夹角 θ / 距离 d', hint: '异面幕显示公垂线长' });
      hint(host, '异面时 $d=\\frac{|\\overrightarrow{P_1P_2}\\cdot(d_1\\times d_2)|}{\\|d_1\\times d_2\\|}$；$d=0$ 则共面。');
    },
    update(_t, currentPhase) {
      draw(currentPhase);
    },
  });
}
