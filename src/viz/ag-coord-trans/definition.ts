/**
 * 坐标变换与不变量
 *
 * 一句话：直角坐标变换 x′ = R(θ)x + t 只是换了一把读数的尺子 ——
 * R(θ) 正交，所以距离、夹角、面积一个都不会变。
 *
 * 第一节（播放，3 幕）：旧坐标系不动，新坐标系先摆好、再连续转过 90°。
 *   顶点的两组坐标读数一直在变，边长、夹角、面积却始终不动。
 * 第二节（交互）：自己拖旋转角、平移与剪切。剪切一进来看不见「尺子变形」，
 *   但长度立刻被拉长 —— 不变量只属于正交变换。
 */
import { deg, fmt, lerp, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot, type Point } from '../kit/plot';
import { el } from '../svg';
import {
  TRI,
  angleAt,
  applyAll,
  areaOf,
  axisX,
  axisY,
  maxStretch,
  sideLengths,
  toNewCoords,
  type Transform,
} from './math';

const DOMAIN_X: readonly [number, number] = [-3.4, 3.4];
const DOMAIN_Y: readonly [number, number] = [-2.6, 2.6];

/** 新坐标系的平移（固定）：让新原点不在旧原点上，平移才看得见 */
const T0 = { tx: 0.55, ty: -0.35 };
/** 第一节新系的起始角与末尾角 */
const THETA0 = Math.PI / 5;
const THETA1 = THETA0 + Math.PI / 2;
const AXIS_LEN = 2.1;

const LABEL = 'var(--bm-fg-muted)';
const OUTLINE = 'var(--bm-chart-outline)';

/** 三角形填充（先画填充，再画轮廓） */
function fillTri(p: Plot, pts: readonly Point[], fill: string, opacity: number): void {
  const g = p.layer();
  g.append(
    el('polygon', {
      points: pts.map(([x, y]) => `${p.sx(x).toFixed(2)},${p.sy(y).toFixed(2)}`).join(' '),
      fill,
      opacity,
    }),
  );
}

/** 画一个坐标系：原点 + 两条带箭头的轴 */
function drawFrame(
  p: Plot,
  origin: Point,
  theta: number,
  xName: string,
  yName: string,
  color: string,
  dash?: string,
): void {
  const e1 = axisX(theta);
  const e2 = axisY(theta);
  p.segment(origin, [origin[0] + e1[0] * AXIS_LEN, origin[1] + e1[1] * AXIS_LEN], {
    color,
    width: 1.6,
    ...(dash ? { dash } : {}),
  });
  p.segment(origin, [origin[0] + e2[0] * AXIS_LEN, origin[1] + e2[1] * AXIS_LEN], {
    color,
    width: 1.6,
    ...(dash ? { dash } : {}),
  });
  p.text(
    origin[0] + e1[0] * (AXIS_LEN + 0.18),
    origin[1] + e1[1] * (AXIS_LEN + 0.18),
    xName,
    { anchor: 'middle', size: 12, color: LABEL },
  );
  p.text(
    origin[0] + e2[0] * (AXIS_LEN + 0.18),
    origin[1] + e2[1] * (AXIS_LEN + 0.18),
    yName,
    { anchor: 'middle', size: 12, color: LABEL },
  );
  p.dot(origin[0], origin[1], { r: 3.6, fill: 'var(--bm-chart-dot)' });
  p.text(origin[0] + 0.08, origin[1] - 0.16, "O'", { anchor: 'start', size: 12, color: LABEL });
}

export function createViz() {
  /* ── 第一节：新坐标系转起来 ── */
  let plotA: Plot | null = null;
  let phaseA: Phase = { index: 0, local: 0 };
  let coordRead: ReturnType<typeof readout> | null = null;
  let lenRead: ReturnType<typeof readout> | null = null;
  let angRead: ReturnType<typeof readout> | null = null;
  let areaRead: ReturnType<typeof readout> | null = null;

  const drawA = (next: Phase): void => {
    phaseA = next;
    const p = plotA;
    if (!p) return;
    const theta =
      next.index === 0
        ? THETA0
        : next.index === 1
          ? lerp(THETA0, THETA1, smoothstep(0, 1, next.local))
          : THETA1;
    const tf: Transform = { theta, tx: T0.tx, ty: T0.ty, shear: 0 };
    const a = TRI[0];
    const na = toNewCoords(tf, a);
    const sides = sideLengths(TRI);

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });
    drawFrame(p, [T0.tx, T0.ty], theta, "x'", "y'", OUTLINE, '6 5');

    fillTri(p, TRI, 'var(--bm-chart-area)', 0.9);
    p.curve([...TRI, TRI[0]], { color: 'var(--bm-chart-line)', width: 2.6 });

    const names = ['A', 'B', 'C'];
    TRI.forEach((pt, i) => {
      p.dot(pt[0], pt[1], { r: 4.6, fill: 'var(--bm-chart-dot)' });
      p.text(pt[0] + 0.09, pt[1] + 0.18, names[i], {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    });

    coordRead?.set(`A (${fmt(a[0], 2)}, ${fmt(a[1], 2)}) → (${fmt(na[0], 2)}, ${fmt(na[1], 2)})`);
    lenRead?.set(
      `|AB|=${fmt(sides[0], 2)}　|BC|=${fmt(sides[1], 2)}　|CA|=${fmt(sides[2], 2)}`,
    );
    angRead?.set(`∠B = ${fmt(deg(angleAt(TRI[0], TRI[1], TRI[2])), 1)}°`);
    areaRead?.set(`S = ${fmt(areaOf(TRI[0], TRI[1], TRI[2]), 2)}`);
  };

  /* ── 第二节：自己动手改变换 ── */
  let plotB: Plot | null = null;
  let thetaB = Math.PI / 6;
  let txB = 0.4;
  let tyB = -0.25;
  let shearB = 0;
  let kindRead: ReturnType<typeof readout> | null = null;
  let stretchRead: ReturnType<typeof readout> | null = null;
  let warnCard: HTMLElement | null = null;

  const drawB = (): void => {
    const p = plotB;
    if (!p) return;
    const tf: Transform = { theta: thetaB, tx: txB, ty: tyB, shear: shearB };
    const image = applyAll(tf, TRI);
    const stretch = maxStretch(TRI, image);
    const orthogonal = Math.abs(shearB) < 0.005;

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });

    // 原三角形：只留虚线轮廓作参照
    p.curve([...TRI, TRI[0]], { color: OUTLINE, width: 1.8, dash: '5 4', opacity: 0.85 });
    TRI.forEach((pt, i) => {
      p.text(pt[0] + 0.09, pt[1] + 0.18, ['A', 'B', 'C'][i], {
        anchor: 'start',
        size: 12,
        color: LABEL,
      });
    });

    // 变换后的三角形
    fillTri(p, image, orthogonal ? 'var(--bm-chart-area)' : 'var(--bm-chart-gap)', 0.9);
    p.curve([...image, image[0]], {
      color: orthogonal ? 'var(--bm-chart-line)' : 'var(--bm-status-warning)',
      width: 2.6,
    });
    image.forEach((pt, i) => {
      p.dot(pt[0], pt[1], { r: 4.4, fill: 'var(--bm-chart-dot)' });
      p.text(pt[0] + 0.09, pt[1] - 0.16, ["A'", "B'", "C'"][i], {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    });

    kindRead?.set(orthogonal ? '正交变换（保长）' : '含剪切（不保长）');
    stretchRead?.set(`${fmt(stretch * 100, 1)}%`);
    if (warnCard) warnCard.style.display = orthogonal ? 'none' : '';
  };

  return lesson(
    {
      title: '换坐标：读数变，长度不变',
      intro: '同一个三角形，换一把转过的尺子去量，读数会变，长度不会。',
      seconds: [3.2, 3.8, 3.2],
      captions: [
        '换一套坐标，同一个点读出另一组坐标。',
        '坐标轴转动时，三个顶点的坐标读数一直在变。',
        '边长、夹角、面积都不变：换的只是读数的尺子。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, { xDomain: DOMAIN_X, yDomain: DOMAIN_Y, equal: true });
        plotA.svg.setAttribute('aria-label', '坐标旋转下同一三角形的两组坐标读数');
        drawA(phaseA);
      },
      mountPanel(host) {
        coordRead = readout(host, { label: '顶点 A 两组坐标 ≈', value: 'A (0, 0) → (0, 0)' });
        lenRead = readout(host, { label: '三条边长 ≈' });
        angRead = readout(host, { label: '夹角' });
        areaRead = readout(host, { label: '面积 ≈' });
        card(host, {
          title: '为什么不变',
          body: '换到新坐标：$x\'=R(\\theta)^{\\mathsf T}(x-t)$，其中 $R^{\\mathsf T}R=I$。',
          formula: '|Rv|=|v|,\\quad (Ru)\\cdot(Rw)=u\\cdot w',
        });
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '亲手改一改这个变换',
      intro: '旋转与平移不会弄坏任何长度；剪切会。',
      seconds: [],
      captions: ['拖出剪切，长度立刻被拉长——不变量只属于正交变换。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, { xDomain: DOMAIN_X, yDomain: DOMAIN_Y, equal: true });
        plotB.svg.setAttribute('aria-label', '正交变换与剪切变换下三角形的对照');
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: '旋转角 θ',
          min: 0,
          max: Math.PI * 2,
          step: 0.02,
          value: thetaB,
          format: (v) => `${fmt(deg(v), 0)}°`,
          onInput(value) {
            thetaB = value;
            drawB();
          },
        });
        slider(host, {
          label: '平移 tₓ',
          min: -1.4,
          max: 1.4,
          step: 0.05,
          value: txB,
          format: (v) => fmt(v, 2),
          onInput(value) {
            txB = value;
            drawB();
          },
        });
        slider(host, {
          label: '平移 t_y',
          min: -1.4,
          max: 1.4,
          step: 0.05,
          value: tyB,
          format: (v) => fmt(v, 2),
          onInput(value) {
            tyB = value;
            drawB();
          },
        });
        slider(host, {
          label: '剪切 s',
          min: 0,
          max: 1.4,
          step: 0.02,
          value: shearB,
          format: (v) => fmt(v, 2),
          onInput(value) {
            shearB = value;
            drawB();
          },
        });
        kindRead = readout(host, { label: '变换类型', value: '正交变换（保长）' });
        stretchRead = readout(host, { label: '最大长度偏差', value: '0.0%' });
        warnCard = card(host, {
          title: '剪切不是正交变换',
          body: '线性部分 $S=\\begin{pmatrix}1&s\\\\0&1\\end{pmatrix}$ 不满足 $S^{\\mathsf T}S=I$，长度被拉长。',
          tone: 'warm',
        });
        warnCard.style.display = 'none';
        hint(host, '拖 $s$：看三角形变暖、长度偏差离开 0%。');
      },
      update() {
        drawB();
      },
    },
  );
}
