/**
 * 直射变换分类
 *
 * 第一节：三维里两个平面由中心 O 互相透视，交线上的点不动。
 * 第二节：把像平面折回原平面，得到有轴有中心的透射；拖参数看射线滑动。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { homology, projectToTilted, type Vec2, type Vec3 } from './math';

const BETA_TAN = 1.2;
const CENTER: Vec3 = [0, -2.5, 1.6];
const SQ: Vec2[] = [
  { x: -1, y: -1.5 },
  { x: 1, y: -1.5 },
  { x: 1, y: -0.3 },
  { x: -1, y: -0.3 },
];
const TIMER = timing([2.6, 4.6, 3.4]);
const PAD = [24, 26, 32, 36] as const;

const onPlane = (p: Vec2): Vec3 => [p.x, p.y, 0];
const imageOf = (p: Vec2): Vec3 => projectToTilted(onPlane(p), CENTER, BETA_TAN);

function sceneSetup(host: HTMLElement): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '420px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.62, pitch: 0.38, padding: 0.18, label: '两个平面之间的中心透视' });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  let view: { scene: Scene3D; destroy: () => void } | null = null;

  function drawScene(t: number): void {
    const scene = view?.scene;
    if (!scene) return;
    const { index, local } = phaseOf(t, TIMER.ends);
    const rayAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.7, local) : 1;
    const axisAlpha = index === 2 ? smoothstep(0.08, 0.7, local) : 0;

    scene.begin();

    // 两张平面：轴 y=0 是它们的交线
    scene.plane([-1.25, -1.8, 0], [2.5, 0, 0], [0, 1.8, 0], {
      fill: PALETTE.area,
      alpha: 0.18,
      outline: PALETTE.line,
      outlineDash: '5 5',
    });
    scene.polygon(
      [
        [-1.25, -1.8, -1.8 * BETA_TAN],
        [1.25, -1.8, -1.8 * BETA_TAN],
        [1.25, 0, 0],
        [-1.25, 0, 0],
      ],
      { fill: PALETTE.surface, alpha: 0.12, outline: PALETTE.line, outlineDash: '5 5' },
    );
    scene.label([-1.15, -1.7, 0], 'π₁', { color: PALETTE.muted });
    scene.label([-1.15, -1.7, -1.7 * BETA_TAN], 'π₂', { color: PALETTE.muted });

    // 交线（轴）
    scene.curve([[-1.4, 0, 0], [1.4, 0, 0]], {
      color: PALETTE.accent,
      width: 3,
      opacity: 0.12 + 0.88 * axisAlpha,
    });
    scene.label([1.42, 0, 0], '轴', { color: PALETTE.accent, size: 14 });

    // 源正方形、像正方形、四条投影射线
    scene.curve([...SQ, SQ[0]].map(onPlane), { color: PALETTE.line, width: 2.6 });
    const images = SQ.map(imageOf);
    scene.curve([...images, images[0]], { color: PALETTE.accent, width: 2.8, opacity: rayAlpha });
    SQ.forEach((p, i) => {
      scene.curve([CENTER, onPlane(p)], { color: PALETTE.muted, width: 1.2, dash: '4 4', opacity: 0.6 * rayAlpha });
      scene.point(onPlane(p), { color: PALETTE.line, radius: 3.4 });
      scene.point(images[i], { color: PALETTE.accent, radius: 3.4 });
    });

    scene.point(CENTER, { color: PALETTE.strong, radius: 4.4 });
    scene.label(CENTER, 'O', { color: PALETTE.strong, size: 14 });
    scene.end();
  }

  // ── 第二节：透射，轴与中心固定 ────────────────────────
  let flatPlot: Plot | null = null;
  let flatRead: ReturnType<typeof readout> | null = null;
  let centerY = 1.0;
  let param = 1.6;

  function drawFlat(): void {
    const plot = flatPlot;
    if (!plot) return;
    plot.clear();
    plot.axes({ grid: false, arrows: false, xTicks: 6, yTicks: 4 });

    // 轴上的点始终不动
    plot.segment([-3, 0], [3, 0], { color: 'var(--bm-accent)', width: 3.2 });
    plot.text(2.8, 0.18, '轴 a', { anchor: 'end', size: 14, color: 'var(--bm-accent)' });

    // 源网格（淡）与像网格（蓝）
    for (let i = -3; i <= 3; i += 1) {
      const pts: [number, number][] = [];
      for (let j = 0; j <= 12; j += 1) {
        const y = -0.3 + (2.6 * j) / 12;
        const q = homology(i, y, centerY, param);
        pts.push([q.x, q.y]);
      }
      plot.curve(pts, { color: 'var(--bm-chart-fill)', width: 1.3, opacity: 0.7 });
    }
    for (let j = 0; j <= 10; j += 1) {
      const y = -0.3 + (2.6 * j) / 10;
      const pts: [number, number][] = [];
      for (let i = 0; i <= 18; i += 1) {
        const x = -3 + (6 * i) / 18;
        const q = homology(x, y, centerY, param);
        pts.push([q.x, q.y]);
      }
      plot.curve(pts, { color: 'var(--bm-chart-line)', width: 1.4, opacity: 0.85 });
    }

    // 中心射线：每个点都沿过 C 的射线滑动
    for (const p of SQ) {
      const q = homology(p.x, p.y, centerY, param);
      plot.segment([0, centerY], [q.x, q.y], { color: 'var(--bm-chart-fill)', width: 1.2, dash: '5 5' });
      plot.dot(q.x, q.y, { r: 4.5, fill: 'var(--bm-accent)' });
    }
    plot.dot(0, centerY, { r: 6, fill: 'var(--bm-fg-strong)', label: 'C', labelAt: 'top' });

    // 轴上任一点的像还是它自己
    const fixed = homology(2, 0, centerY, param);
    plot.dot(fixed.x, fixed.y, { r: 5, fill: 'var(--bm-accent)' });
    flatRead?.set(`(${Number(fixed.x.toFixed(2))}, ${Number(fixed.y.toFixed(2))})`);
  }

  return lesson(
    {
      title: '透视：两个平面之间',
      intro: '直射变换保持直线。最直观的例子是中心投影：一个平面被投到另一个平面上。',
      seconds: [2.6, 4.6, 3.4],
      captions: [
        '两个平面相交于一条直线，中心 $O$ 把点送到另一面。',
        '四条射线把正方形投到斜面：直线仍然是直线。',
        '交线上的点一个也没动 —— 它就是透视的轴。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        view = sceneSetup(host);
        drawScene(0);
        return () => view?.destroy();
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        card(box, {
          title: '透视与透射',
          body: '两个平面的中心投影叫透视；把像面折回同一平面，就得到带轴与中心的透射。',
          formula: '\\pi_1\\ \\xrightarrow{O}\\ \\pi_2',
        });
        host.append(box);
      },
      update(t) {
        drawScene(t);
      },
    },
    {
      title: '透射：轴不动，点沿射线滑',
      intro: '折回同一平面后，中心 $C$ 与轴 $a$ 都不动；其余点沿过 $C$ 的射线滑动。',
      seconds: [],
      captions: ['拖 $p$ 和中心高度：轴上 $(2,0)$ 始终原地不动。'],
      mountFigure(host) {
        flatPlot = new Plot(host, {
          width: 440,
          height: 300,
          padding: PAD,
          xDomain: [-3, 3],
          yDomain: [-0.4, 2.4],
        });
        drawFlat();
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        slider(box, {
          label: '透射参数 p',
          min: 1.1,
          max: 2.2,
          step: 0.01,
          value: param,
          onInput(value) {
            param = value;
            drawFlat();
          },
        });
        slider(box, {
          label: '中心高度 c',
          min: 0.6,
          max: 1.6,
          step: 0.02,
          value: centerY,
          onInput(value) {
            centerY = value;
            drawFlat();
          },
        });
        flatRead = readout(box, { label: '轴上点 (2,0) 的像' });
        card(box, {
          title: '透射的矩阵',
          body: '取轴为 $y=0$、中心为 $(0,c)$，每个齐次点左乘这张矩阵。',
          formula: 'H=\\begin{pmatrix}1&0&0\\\\0&p&0\\\\0&(p-1)/c&1\\end{pmatrix}',
        });
        host.append(box);
        drawFlat();
      },
    },
  );
}
