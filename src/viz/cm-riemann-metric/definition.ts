/**
 * 黎曼度量
 *
 * 一句话：度量不是一把固定的尺子，而是**每一点处的一个内积** ——
 * 它不决定点在哪儿，只决定「多远、多斜、多大」。
 *
 * 第一节（球面 S²）：$ds^2=d\theta^2+\sin^2\theta\,d\varphi^2$。
 * 同样跨 $\Delta\varphi=0.9$，在赤道附近要走 0.9，在北极附近只剩 0.2；
 * 面积元 $\sqrt{\det g}=\sin\theta$ 同理。
 *
 * 第二节（平面上的任意度量）：$g=\begin{pmatrix}a&b\\b&d\end{pmatrix}$。
 * 画 $g(v,v)=1$ 的「单位圆」—— 它是个椭圆。拖动 $b$、$d$，
 * 看长度、夹角、面积元三者如何一起被 $g$ 决定。
 */
import { deg, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  areaScale,
  cholesky,
  ellipsePoint,
  ellipsePoints,
  latArc,
  latLength,
  mat2,
  meridianArc,
  sphereMetric,
  spherePoint,
  type Mat2,
  type V3,
} from './math';

const TIMER_A = timing([3.4, 4.4, 4.6]);
const TIMER_B = timing([3.4, 3.6, 3.6]);

const PHI0 = 0;
/** 经线弧跨的余纬 */
const DTHETA_ARC = 0.9;
const THETA_START = 0.78;
const THETA_MIN = 0.24;
const THETA_MAX = 1.26;
/** 坐标方块在 θ 方向的边长 */
const PATCH_DTHETA = 0.14;

const fmt3 = (v: number): string => v.toFixed(3);

/** 沿法向把点推出去一点，标签才不会被曲面挡住 */
const pushOut = (p: V3, k: number): V3 => [p[0] * (1 + k), p[1] * (1 + k), p[2] * (1 + k)];

export function createViz() {
  // ── 第一节：球面上的度量 ────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastA = 0;
  /** 经度跨度，由滑杆改 */
  let spanPhi = 0.9;
  let readTheta: ReturnType<typeof readout> | null = null;
  let readLat: ReturnType<typeof readout> | null = null;
  let readArea: ReturnType<typeof readout> | null = null;

  /** θ 随 t 连续变化：先停住 → 收向北极 → 再展开 */
  const thetaAt = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER_A.ends);
    if (index === 0) return THETA_START;
    if (index === 1) return lerp(THETA_START, THETA_MIN, smoothstep(0.04, 0.96, local));
    return lerp(THETA_MIN, THETA_MAX, smoothstep(0, 1, local));
  };

  const drawA = (t: number): void => {
    lastA = t;
    const view = sceneA;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const theta = thetaAt(t);
    const p = spherePoint(theta, PHI0);

    view.begin();

    // 球面
    view.surface(spherePoint, {
      u: [-Math.PI / 2, Math.PI / 2],
      v: [0, Math.PI * 2],
      res: [16, 36],
      fill: PALETTE.accent,
      alpha: 0.15,
      seam: true,
    });

    // 整条纬线圈：θ 越小，圈越小
    view.curve(latArc(theta, 0, Math.PI * 2, 72), {
      color: PALETTE.muted,
      width: 1,
      dash: '4 5',
      opacity: 0.55,
    });

    // 沿经线：长度就是 Δθ
    const meridian = meridianArc(theta, theta + DTHETA_ARC, PHI0);
    view.curve(meridian, { color: PALETTE.strong, width: 2.6 });
    view.label(pushOut(meridian[meridian.length - 1], 0.09), 'Δθ', { size: 12 });

    // 沿纬线：长度是 sinθ·Δφ
    const parallel = latArc(theta, PHI0, PHI0 + spanPhi, 48);
    view.curve(parallel, { color: PALETTE.accent, width: 3.2 });
    view.label(pushOut(parallel[parallel.length - 1], 0.09), 'sinθ · Δφ', { size: 12 });

    view.point(p, { color: PALETTE.strong, radius: 5 });
    view.label(pushOut(p, 0.13), 'P', { size: 12 });

    // 第三幕：坐标方块 dθ × dφ 的像
    const patchAlpha = index === 2 ? smoothstep(0.04, 0.34, local) : 0;
    if (patchAlpha > 0.01) {
      const t0 = theta;
      const t1 = theta + PATCH_DTHETA;
      const f0 = PHI0;
      const f1 = PHI0 + spanPhi * 0.42;
      view.surface(spherePoint, {
        u: [t0, t1],
        v: [f0, f1],
        res: [3, 5],
        fill: PALETTE.strong,
        alpha: 0.3 * patchAlpha,
      });
      const edges = [
        latArc(t0, f0, f1, 10),
        latArc(t1, f0, f1, 10),
        meridianArc(t0, t1, f0, 10),
        meridianArc(t0, t1, f1, 10),
      ];
      for (const edge of edges) {
        view.curve(edge, {
          color: PALETTE.strong,
          width: 1.6,
          opacity: 0.9 * patchAlpha,
        });
      }
      view.label(pushOut(spherePoint((t0 + t1) / 2, (f0 + f1) / 2), 0.12), 'dθ × dφ', {
        size: 12,
      });
    }

    view.end();

    // 读数与图形同源：都读同一个 theta / spanPhi
    const m = sphereMetric(theta);
    readTheta?.set(`${deg(theta).toFixed(0)}°（g_φφ = ${m.g22.toFixed(3)}）`);
    readLat?.set(`${fmt3(latLength(theta, spanPhi))}（坐标增量 ${fmt3(spanPhi)}）`);
    readArea?.set(`${fmt3(m.sqrtDet)}`);
  };

  // ── 第二节：换一个度量 ─────────────────────────────────
  let plotB: Plot | null = null;
  let lastB = 0;
  const matB: Mat2 = mat2(1.6, 0.8, 1.0);
  let readNorm: ReturnType<typeof readout> | null = null;
  let readCos: ReturnType<typeof readout> | null = null;
  let readDet: ReturnType<typeof readout> | null = null;

  const circle = (r: number, count = 160): Array<[number, number]> => {
    const out: Array<[number, number]> = [];
    for (let i = 0; i <= count; i += 1) {
      const a = (2 * Math.PI * i) / count;
      out.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return out;
  };

  const drawB = (t: number): void => {
    lastB = t;
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    const g = matB;

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', xTicks: 4, yTicks: 4 });

    // 欧氏单位圆：只作参照，说明「屏幕上的圆」不等于「g 的圆」
    plot.curve(circle(1), {
      color: 'var(--bm-fg-a22)',
      width: 1.3,
      dash: '4 5',
      opacity: 0.95,
    });

    // g-单位圆：g(v,v)=1
    plot.curve(ellipsePoints(g, 200), { color: 'var(--bm-chart-line)', width: 3 });

    // 第一幕：v 沿 g-单位圆跑，g-长度恒为 1
    if (index === 0) {
      const s = 2 * Math.PI * smoothstep(0, 0.92, local);
      const v = ellipsePoint(g, s);
      const screenLen = Math.hypot(v.x, v.y);
      plot.arrow([0, 0], [v.x, v.y], { color: 'var(--bm-accent)', width: 2.4 });
      plot.dot(v.x, v.y, { r: 5, fill: 'var(--bm-chart-dot)' });
      plot.textAt(16, 26, '调皮球面之外：这些向量 g-长度都是 1', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      readNorm?.set(`1.000（屏幕上是 ${screenLen.toFixed(2)}）`);
    }

    // 第二幕：坐标方向 e₁、e₂ 与它们的 g-夹角
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0.05, 0.4, local) : 1;
      plot.arrow([0, 0], [1, 0], {
        color: 'var(--bm-chart-outline)',
        width: 2.2,
        opacity: fade,
        label: 'e₁',
      });
      plot.arrow([0, 0], [0, 1], {
        color: 'var(--bm-chart-outline)',
        width: 2.2,
        opacity: fade,
        label: 'e₂',
      });
      // 单位圆与坐标轴的交点：这两个点都有 g-长度 1
      const xInter = 1 / Math.sqrt(g.a);
      const yInter = 1 / Math.sqrt(g.d);
      plot.dot(xInter, 0, { r: 4, fill: 'var(--bm-chart-dot)', opacity: fade });
      plot.dot(0, yInter, { r: 4, fill: 'var(--bm-chart-dot)', opacity: fade });
      const cos = g.b / Math.sqrt(g.a * g.d);
      plot.textAt(16, 26, '屏幕上量的是欧氏角，不是 g-角', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      readCos?.set(`${cos.toFixed(3)} → ${deg(Math.acos(Math.min(1, Math.max(-1, cos)))).toFixed(1)}°`);
    }

    // 第三幕：面积元 √det g —— 单位方块的像
    if (index >= 2) {
      const fade = smoothstep(0.05, 0.42, local);
      const { e1, e2 } = cholesky(g);
      plot.curve(
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
          [0, 0],
        ],
        { color: 'var(--bm-fg-a22)', width: 1.2, dash: '4 4', opacity: fade },
      );
      plot.area(
        [
          [0, 0],
          [e1.x, e1.y],
          [e1.x + e2.x, e1.y + e2.y],
          [e2.x, e2.y],
        ],
        { fill: 'var(--bm-chart-area)', opacity: fade },
      );
      plot.segment([0, 0], [e1.x, e1.y], { color: 'var(--bm-chart-line)', width: 2.2, opacity: fade });
      plot.segment([0, 0], [e2.x, e2.y], { color: 'var(--bm-chart-line)', width: 2.2, opacity: fade });
      plot.textAt(16, 26, '坐标面积 1 → 实际面积 √det g', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      readDet?.set(`${areaScale(g).toFixed(3)}（det g = ${(g.a * g.d - g.b * g.b).toFixed(3)}）`);
    }
  };

  return lesson(
    {
      title: '球面上的一把「会变」的尺子',
      intro: '同样是「走 0.9 弧度」，在赤道和北极附近走过的路完全不一样长。',
      seconds: [3.4, 4.4, 4.6],
      captions: [
        '沿经线走 $\\Delta\\theta$，长度就是它；沿纬线同样的 $\\Delta\\varphi$，要乘 $\\sin\\theta$。',
        '$\\theta$ 变小，纬线圈收向北极：同样的 $\\Delta\\varphi$ 越来越短，到极点变成 0。',
        '坐标面积 $\\Delta\\theta\\,\\Delta\\varphi$ 与球面面积差一个 $\\sin\\theta$ —— 这就是 $\\sqrt{\\det g}$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneA = new Scene3D(box, {
          yaw: -0.62,
          pitch: 0.36,
          padding: 0.17,
          label: '球面上的经线弧、纬线弧与一块坐标方块的像',
        });
        sceneA.onChange = () => drawA(lastA);
        drawA(0);
        return () => {
          sceneA?.destroy();
          sceneA = null;
        };
      },
      mountPanel(host) {
        slider(host, {
          label: '经度跨度 Δφ',
          min: 0.35,
          max: 1.6,
          step: 0.01,
          value: spanPhi,
          onInput(value) {
            spanPhi = value;
            drawA(lastA);
          },
        });
        readTheta = readout(host, { label: '纬度 θ（余纬）' });
        readLat = readout(host, { label: '沿纬线走的实际长度' });
        readArea = readout(host, { label: '面积元 √det g = sinθ' });
        hint(
          host,
          '单位球面上 $g=\\mathrm{diag}(1,\\sin^2\\theta)$：第二个分量就是纬线圈的半径平方。',
        );
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '换一个度量，形状全变',
      intro: '度量写成一个矩阵。它决定哪个方向「显得长」，也决定两个坐标轴斜不斜。',
      seconds: [3.4, 3.6, 3.6],
      captions: [
        '所有 $g$-长度为 1 的向量：屏幕上长短不一，读数却恒为 1。',
        '角度也由 $g$ 定：$\\cos\\alpha=b/\\sqrt{ad}$，$b=0$ 时才互相垂直。',
        '面积元 $\\sqrt{\\det g}$：单位坐标方块的像，面积就是它。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 660,
          height: 470,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          equal: true,
        });
        drawB(0);
      },
      mountPanel(host) {
        slider(host, {
          label: 'b（副对角）',
          min: -1.2,
          max: 1.2,
          step: 0.01,
          value: matB.b,
          format: (v) => v.toFixed(2),
          onInput(value) {
            matB.b = value;
            drawB(lastB);
          },
        });
        slider(host, {
          label: 'd（右下）',
          min: 1.3,
          max: 2.4,
          step: 0.01,
          value: matB.d,
          format: (v) => v.toFixed(2),
          onInput(value) {
            matB.d = value;
            drawB(lastB);
          },
        });
        readNorm = readout(host, { label: 'v 的 g-长度' });
        readCos = readout(host, { label: 'cos∠(e₁, e₂)' });
        readDet = readout(host, { label: '面积元 √det g' });
        hint(host, '左上角固定 $a=1.6$；$ad-b^2>0$ 时 $g$ 才是一个内积。');
        card(host, {
          title: '度量矩阵',
          body: '长度、夹角、面积三件事全由 $g$ 决定，坐标只负责给点贴标签。',
          formula: 'g=\\begin{pmatrix}a&b\\\\ b&d\\end{pmatrix},\\quad \\|v\\|_g=\\sqrt{g(v,v)}',
        });
        drawB(lastB);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
