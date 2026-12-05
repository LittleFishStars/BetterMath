/**
 * 柱面、锥面与旋转面
 *
 * 一句话：一条母线绕轴旋转一周就得到一张旋转面 —— 母线是直线得柱面/锥面，
 * 是半圆得球面，是双曲线得单叶双曲面。
 *
 * 第一节（播放，3 幕）：同一根轴，三种母线。竖直母线扫出柱面，
 *   过定点的斜母线扫出锥面，半圆扫出球面 —— 差别只在母线的形状与位置。
 * 第二节（交互，无时间轴）：把柱面与锥面连成一条连续路径，拖 k 看
 *   母线由「互相平行」变成「交于顶点」，并读出水平截线半径的变化。
 */
import { fmt, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  PROFILES,
  TAU,
  circleAt,
  morphGeneratrix,
  morphPoint,
  morphRadius,
  profileCurveAt,
  revolvePoint,
  type ProfileId,
} from './math';

/** 舞台：宽高比固定的容器 + Scene3D */
function stageOf(host: HTMLElement, label: string): Scene3D {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.66, pitch: 0.44, padding: 0.18, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return scene;
}

export function createViz() {
  /* ── 第一节：三种母线 ── */
  let sceneA: Scene3D | null = null;
  let phaseA: Phase = { index: 0, local: 0 };
  let nameRead: ReturnType<typeof readout> | null = null;
  let traceRead: ReturnType<typeof readout> | null = null;

  /** 这一节固定取前三条母线：柱面、锥面、球面 */
  const PROFILE_ORDER: readonly ProfileId[] = ['cylinder', 'cone', 'sphere'];

  const drawA = (next: Phase): void => {
    phaseA = next;
    const scene = sceneA;
    if (!scene) return;
    const profile = PROFILES.find((item) => item.id === PROFILE_ORDER[next.index]) ?? PROFILES[0];

    // 旋转扫掠：只画已经转过的方位角，任意中间态都合法
    const sweep = smoothstep(0.05, 0.92, next.local);
    const az = Math.max(0.02, sweep * TAU);

    scene.begin();
    scene.surface(
      (a, v) => revolvePoint(a, v, profile),
      {
        u: [0, az],
        v: [profile.vmin, profile.vmax],
        res: [46, 20],
        fill: PALETTE.accent,
        alpha: 0.26,
        wire: PALETTE.accentSoft,
        wireAlpha: 0.2,
      },
    );
    // 正在旋转的那条母线
    scene.curve(profileCurveAt(profile.id, az), { color: PALETTE.line, width: 3 });
    // 旋转轴
    scene.curve(
      [
        [0, 0, profile.vmin - 0.26],
        [0, 0, profile.vmax + 0.26],
      ],
      { color: PALETTE.muted, width: 1.4 },
    );
    scene.label([0, 0, profile.vmax + 0.38], 'z', { color: PALETTE.muted, size: 13 });
    scene.label(
      [profile.r((profile.vmin + profile.vmax) / 2) + 0.06, 0, (profile.vmin + profile.vmax) / 2],
      '母线',
      { color: PALETTE.line, size: 13 },
    );
    scene.end();

    nameRead?.set(`${profile.label}　${profile.note}`);
    traceRead?.set(`$${profile.tex}$`);
  };

  /* ── 第二节：柱面 ↔ 锥面 ── */
  let sceneB: Scene3D | null = null;
  let k = 0.5;
  let cutZ = 0.62;
  let kindRead: ReturnType<typeof readout> | null = null;
  let radiusRead: ReturnType<typeof readout> | null = null;
  let sliderK: ReturnType<typeof slider> | null = null;
  let sliderZ: ReturnType<typeof slider> | null = null;

  const drawB = (): void => {
    const scene = sceneB;
    if (!scene) return;
    const radius = morphRadius(cutZ, k);

    scene.begin();
    scene.surface(
      (theta, s) => morphPoint(theta, s, k),
      { u: [0, TAU], v: [0, 1], res: [52, 14], fill: PALETTE.accent, alpha: 0.24 },
    );
    // 一组母线：平行还是共点，一眼可比
    for (let j = 0; j < 8; j += 1) {
      scene.curve(morphGeneratrix((j / 8) * TAU, k), {
        color: PALETTE.line,
        width: 1.8,
        opacity: 0.75,
      });
    }
    // 截面位置：只描虚线，不填充（避免叠成灰块）
    scene.polygon(
      [
        [-1.55, -1.55, cutZ],
        [1.55, -1.55, cutZ],
        [1.55, 1.55, cutZ],
        [-1.55, 1.55, cutZ],
      ],
      {
        fill: PALETTE.accent,
        alpha: 0,
        outline: PALETTE.muted,
        outlineDash: '5 4',
        outlineAlpha: 0.55,
      },
    );
    if (radius !== null && radius > 0.02) {
      scene.curve(circleAt(cutZ, radius), { color: PALETTE.line, width: 3 });
      scene.label([radius, 0, cutZ], `r=${fmt(radius, 2)}`, { color: PALETTE.line, size: 13 });
    }
    scene.point([0, 0, 1.25], { color: PALETTE.strong, radius: 3.4 });
    scene.label([0, 0, 1.38], '顶点', { color: PALETTE.strong, size: 12 });
    scene.label([0, 0, cutZ + 0.12], `z=${fmt(cutZ, 2)}`, { color: PALETTE.muted, size: 12 });
    scene.end();

    const kind = k < 0.02 ? '柱面（母线平行）' : k > 0.98 ? '锥面（母线共点）' : '过渡曲面';
    kindRead?.set(kind);
    radiusRead?.set(radius === null ? '—' : fmt(radius, 3));
  };

  return lesson(
    {
      title: '一根母线转出一张曲面',
      intro: '同一条轴、同一种转法，母线不同，曲面就不同。',
      seconds: [3.2, 3.4, 3.2],
      captions: [
        '竖直母线绕 z 轴转一周，扫出柱面 $x^2+y^2=R^2$。',
        '过定点的斜母线绕轴旋转，扫出锥面 $x^2+y^2=k^2z^2$。',
        '半圆绕直径旋转，扫出球面 $x^2+y^2+z^2=R^2$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        sceneA = stageOf(host, '母线绕 z 轴旋转生成柱面、锥面与球面');
        sceneA.onChange = () => drawA(phaseA);
      },
      mountPanel(host) {
        nameRead = readout(host, { label: '当前曲面', value: '柱面' });
        traceRead = readout(host, { label: '方程' });
        card(host, {
          title: '旋转面',
          body: '母线 $(r(v),v)$ 绕 $z$ 轴转过方位角 $\\theta$，轨迹为 $P(\\theta,v)=(r(v)\\cos\\theta,\\ r(v)\\sin\\theta,\\ v)$。',
          formula: 'P(\\theta,v)=\\bigl(r(v)\\cos\\theta,\\ r(v)\\sin\\theta,\\ v\\bigr)',
        });
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '柱面怎样变成锥面',
      intro: '母线的方向连续偏转，曲面就连续地由柱面变成锥面。',
      seconds: [],
      captions: ['拖 k：母线由互相平行转为共点，柱面连续变为锥面。'],
      columns: 1,
      mountFigure(host) {
        sceneB = stageOf(host, '柱面到锥面的连续变形与水平截线');
        sceneB.onChange = drawB;
      },
      mountPanel(host) {
        sliderK = slider(host, {
          label: '偏转程度 k',
          min: 0,
          max: 1,
          step: 0.01,
          value: k,
          format: (v) => fmt(v, 2),
          onInput(value) {
            k = value;
            drawB();
          },
        });
        sliderZ = slider(host, {
          label: '截面高度 z',
          min: 0.08,
          max: 1.2,
          step: 0.02,
          value: cutZ,
          format: (v) => fmt(v, 2),
          onInput(value) {
            cutZ = value;
            drawB();
          },
        });
        kindRead = readout(host, { label: '曲面类型', value: '过渡曲面' });
        radiusRead = readout(host, { label: '截线半径 r' });
        hint(host, 'k=0 时母线竖直、互相平行（柱面）；k=1 时全部指向顶点（锥面）。');
      },
      update() {
        drawB();
      },
    },
  );

  // 保持引用被使用：滑杆句柄供后续同步用（当前 UI 无外部改写需求）
  void sliderK;
  void sliderZ;
}
