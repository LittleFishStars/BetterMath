/**
 * 子空间的交、和与直和
 *
 * 一句话：两张过原点的平面一旦转开，交就掉成一条直线，和却张满三维 ——
 * 维数公式 2 + 2 = 1 + 3 说的就是这件事。
 *
 * 第一节让 W 从「与 U 重合」连续转开，再看它被换成一条直线；
 * 第二节把转角与「平面 / 直线」交给读者；第三节用卡片收束维数公式。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { h } from '../svg';
import {
  centeredOrigin,
  intersectionDirection,
  lineDirection,
  planeLineDims,
  planePlaneDims,
  scaleVec,
  uBasis,
  wBasis,
  type Dims,
  type V3,
} from './math';

/** 第二幕里 W 转开的角度（约 57°） */
const PHI_SEPARATE = 1.0;
const ANIM_SECONDS = [2.6, 3.8, 3.2, 3.8];

interface RenderOpts {
  /** W（或 L）转开的角度 */
  phi: number;
  /** 0 = 画平面 W，1 = 画直线 L（z 轴），中间是淡入淡出 */
  lineMix: number;
}

/** 4:3 的三维舞台，Scene3D 自己按视角取景 */
function stageOf(host: HTMLElement, label: string): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.68, pitch: 0.5, padding: 0.26, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  let animScene: Scene3D | null = null;
  let animReads: ReturnType<typeof readout>[] = [];
  let animLast: RenderOpts = { phi: 0, lineMix: 0 };

  let liveScene: Scene3D | null = null;
  const live = { phi: 0, line: false };

  /**
   * 画 U、W（或 L）、它们的交，以及坐标轴。
   * 画面与读数都从同一组 opts 推 —— 直和与否不会出现两套说法。
   */
  const render = (scene: Scene3D, opts: RenderOpts): void => {
    const { phi, lineMix } = opts;
    const [u1, u2] = uBasis();
    const [w1, w2] = wBasis(phi);
    const uOrigin = centeredOrigin(u1, u2);
    const wOrigin = centeredOrigin(w1, w2);
    const dir = intersectionDirection(phi);

    scene.begin();

    // U：xy 平面
    scene.plane(uOrigin, u1, u2, {
      fill: PALETTE.accent,
      alpha: 0.13,
      outline: PALETTE.accent,
      outlineDash: '6 5',
      outlineAlpha: 0.4,
    });

    // W：绕 x 轴转开的那张平面；换成直线时淡出
    if (lineMix < 0.99) {
      scene.plane(wOrigin, w1, w2, {
        fill: PALETTE.accentSoft,
        alpha: 0.11 * (1 - lineMix),
        outline: PALETTE.accentSoft,
        outlineDash: '6 5',
        outlineAlpha: 0.45 * (1 - lineMix),
      });
    }

    // L：垂直于 U 的 z 轴；直线版里它是主角
    if (lineMix > 0.01) {
      const dir = lineDirection(phi);
      scene.arrow(scaleVec(dir, -1.5), scaleVec(dir, 1.75), {
        color: PALETTE.strong,
        width: 3,
        opacity: lineMix,
      });
      scene.label(scaleVec(dir, 1.95), 'L', { color: PALETTE.strong });
    }

    // 交线：法向量叉乘的方向（转开之后是 x 轴）
    if (dir && lineMix < 0.6) {
      const half = 1.7;
      scene.curve([scaleVec(dir, -half), scaleVec(dir, half)], {
        color: PALETTE.strong,
        width: 3.2,
        opacity: 1 - lineMix,
      });
      scene.label(scaleVec(dir, half), 'U∩W', { color: PALETTE.strong, size: 12 });
    }

    // 原点：直和时交只剩这一个点
    scene.point([0, 0, 0], { color: PALETTE.strong, radius: 3.6 });

    // 坐标轴（细线，始终在最后画）
    scene.arrow([0, 0, 0], [1.15, 0, 0], { color: PALETTE.muted, width: 1.2 });
    scene.arrow([0, 0, 0], [0, 1.15, 0], { color: PALETTE.muted, width: 1.2 });
    scene.arrow([0, 0, 0], [0, 0, 1.15], { color: PALETTE.muted, width: 1.2 });

    // 两张平面的名字挂在各自的角上
    const uCorner: V3 = [u1[0] + u2[0] + uOrigin[0], u1[1] + u2[1] + uOrigin[1], 0];
    scene.label(uCorner, 'U', { color: PALETTE.accent });
    if (lineMix < 0.6) {
      scene.label(
        [w1[0] + w2[0] + wOrigin[0], w1[1] + w2[1] + wOrigin[1], w1[2] + w2[2] + wOrigin[2]],
        'W',
        { color: PALETTE.accentSoft, size: 13 },
      );
    }

    scene.end();
  };

  const dimsText = (dims: Dims): string[] => [
    String(dims.dimI),
    String(dims.dimS),
    dims.direct ? '是' : '否',
  ];

  return lesson(
    {
      title: '一、转开一点，交就掉维',
      intro:
        '两张都过原点的平面：重合时它们共享整张平面，只要绕交线转开一点，交集就只剩一条线，和却张满了整个空间。',
      seconds: ANIM_SECONDS,
      captions: [
        '两张平面重合：交是整张平面，和还是二维。',
        '转开一点：交只剩一条直线，和铺满三维。',
        '维数公式：$2+2=1+3$。',
        '换成一条斜出的直线：交只剩原点，$\\mathbb{R}^3=U\\oplus L$。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        const { scene, destroy } = stageOf(host, '两张平面的交与和');
        animScene = scene;
        scene.onChange = () => render(scene, animLast);
        render(scene, animLast);
        return destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '维数公式',
          body: '对任意两个有限维子空间：',
          formula: '\\dim U+\\dim W=\\dim(U\\cap W)+\\dim(U+W)',
        });
        animReads = [
          readout(host, { label: 'dim U' }),
          readout(host, { label: 'dim W' }),
          readout(host, { label: 'dim(U∩W)' }),
          readout(host, { label: 'dim(U+W)' }),
          readout(host, { label: '直和？' }),
        ];
        hint(host, '两张平面都在三维里：$2+2>3$，所以它们不可能是直和。');
      },
      update(_t, phase: Phase) {
        const scene = animScene;
        if (!scene) return;
        const { index, local } = phase;

        // 第一幕重合；第二幕转开到 PHI_SEPARATE；后两幕保持
        const phi =
          index <= 0 ? 0 : index === 1 ? PHI_SEPARATE * smoothstep(0.06, 0.82, local) : PHI_SEPARATE;
        // 第四幕把平面 W 换成一条直线（z 轴）
        const lineMix = index >= 3 ? smoothstep(0.12, 0.78, local) : 0;

        const opts: RenderOpts = { phi, lineMix };
        animLast = opts;
        render(scene, opts);

        const dims = lineMix >= 0.5 ? planeLineDims(phi) : planePlaneDims(phi);
        animReads[0]?.set('2');
        animReads[1]?.set(lineMix >= 0.5 ? '1' : '2');
        const [l1, l2, l3] = dimsText(dims);
        animReads[2]?.set(l1);
        animReads[3]?.set(l2);
        animReads[4]?.set(l3);
      },
    },
    {
      title: '二、自己转一转',
      intro:
        '拖动转角：看看交与和的维数怎么此消彼长。再打开开关，把 W 换成一条直线。',
      captions: ['交的维数每掉 1，和的维数就涨 1。'],
      columns: 1,
      mountFigure(host) {
        const { scene, destroy } = stageOf(host, '交与和的维数');
        liveScene = scene;
        const opts = (): RenderOpts => ({ phi: live.phi, lineMix: live.line ? 1 : 0 });
        scene.onChange = () => render(scene, opts());
        render(scene, opts());
        return destroy;
      },
      mountPanel(host) {
        const reads = [
          readout(host, { label: 'dim U' }),
          readout(host, { label: 'dim W' }),
          readout(host, { label: 'dim(U∩W)' }),
          readout(host, { label: 'dim(U+W)' }),
          readout(host, { label: '直和？' }),
        ];

        const redraw = (): void => {
          const scene = liveScene;
          if (!scene) return;
          render(scene, { phi: live.phi, lineMix: live.line ? 1 : 0 });
          const dims = live.line ? planeLineDims(live.phi) : planePlaneDims(live.phi);
          reads[0]?.set('2');
          reads[1]?.set(live.line ? '1' : '2');
          const [l1, l2, l3] = dimsText(dims);
          reads[2]?.set(l1);
          reads[3]?.set(l2);
          reads[4]?.set(l3);
        };

        slider(host, {
          label: 'W（或 L）转开的角度',
          min: 0,
          max: Math.PI / 2,
          step: 0.01,
          value: live.phi,
          format: (v) => `${Math.round((v * 180) / Math.PI)}°`,
          onInput: (value) => {
            live.phi = value;
            redraw();
          },
        });
        toggle(host, {
          label: '把 W 换成直线 L',
          value: live.line,
          onChange: (on) => {
            live.line = on;
            redraw();
          },
        });
        hint(host, '直线落进平面里（90°）时，交又变回一条线 —— 直和就没了。');
        redraw();
      },
    },
    {
      title: '三、记两个结论',
      intro: '维数公式与直和的判据。',
      captions: ['$U+W$ 是直和 ⇔ $U\\cap W=\\{0\\}$。'],
      columns: 0,
      mountFigure(host) {
        const overlay = h('div', { class: 'kit-overlay' });
        host.append(overlay);
        card(overlay, {
          title: '维数公式',
          body: '对有限维子空间 $U,W$：$\\dim U+\\dim W=\\dim(U\\cap W)+\\dim(U+W)$。',
        });
        card(overlay, {
          title: '直和的判据',
          body: '$U+W$ 是直和 ⇔ $U\\cap W=\\{0\\}$ ⇔ 表示法唯一，记作 $U\\oplus W$。',
        });
        card(overlay, {
          title: '三维里的直觉',
          body: '两张平面必相交（都过原点），$2+2>3$ 决定了它们永远无法直和。',
        });
      },
    },
  );
}
