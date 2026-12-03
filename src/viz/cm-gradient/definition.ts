/**
 * 梯度算子
 *
 * 一句话：$df$ 与度量无关，梯度是把 $df$ 用度量「竖起来」的结果 ——
 * 对一切 $v$ 有 $g(\nabla f,v)=df(v)$。
 *
 * 第一节（球面）：$f$ 取高度 $z=\cos\theta$。等值线是一圈圈纬线，
 * 梯度 $\nabla f=-\sin\theta\,\partial_\theta$ 处处指向北，赤道最长、两极退化。
 * 等值线的疏密正好是 $1/|\nabla f|$。
 *
 * 第二节（平面、换度量）：$f=x$ 的等值线是竖线，$df=dx$ 完全不变；
 * 但 $\nabla f=g^{-1}dx$ 随度量偏转 —— 而 $g(\nabla f,v)=df(v)$ 这一行字，
 * 无论 $v$ 转到哪里、无论 $g$ 怎么改，读数都相等。
 */
import { deg, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  contourGap,
  contourTheta,
  mat2,
  height,
  gradDir,
  gradNorm,
  spherePoint,
  unitEllipse,
  covectorNorm,
  gDot,
  gradient,
  type Mat2,
  type V3,
} from './math';

const TIMER_A = timing([3.6, 4.6, 4.8]);
const TIMER_B = timing([4.4, 4.8, 4.4]);

/** 等值线 f = 常数，间隔 Δf = 0.2 */
const CONTOURS: readonly number[] = Array.from({ length: 10 }, (_, i) => -0.9 + 0.2 * i);
const CONTOUR_STEP = 0.2;

const ARROW_THETAS = [0.32, 0.66, 1.0, 1.34, 1.52];
const ARROW_PHIS = 8;
/** 箭头长度按 |∇f| 缩放，最长 1 时也画得进去 */
const ARROW_SCALE = 0.55;

const PHI_LABEL = 2.2;
const PHI_POINT = 0.45;

/** 把「数值上是 0」的浮点尾巴写成 0.000，别出现 −0.000 */
const fmt3 = (v: number): string => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3));

/** 包住 f 的那一对等值线（图形高亮与读数同源） */
const bracketOf = (f: number): { f0: number; f1: number } => {
  const index = Math.max(
    0,
    Math.min(CONTOURS.length - 2, Math.floor((f - CONTOURS[0]) / CONTOUR_STEP)),
  );
  return { f0: CONTOURS[index], f1: CONTOURS[index + 1] };
};

const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mulV = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const pushOut = (p: V3, k: number): V3 => [p[0] * (1 + k), p[1] * (1 + k), p[2] * (1 + k)];

export function createViz() {
  // ── 第一节：球面上的高度函数 ────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastA = 0;
  let readTheta: ReturnType<typeof readout> | null = null;
  let readGrad: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;

  /** 高亮的那一点沿经线来回走：赤道附近 → 北极附近 → 再回赤道 */
  const thetaAt = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER_A.ends);
    if (index === 0) return 1.0;
    if (index === 1) return lerp(1.0, 0.6, smoothstep(0.05, 0.95, local));
    return lerp(0.6, 1.45, smoothstep(0, 1, local));
  };

  const drawA = (t: number): void => {
    lastA = t;
    const view = sceneA;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const theta = thetaAt(t);
    const f = height(theta);

    view.begin();

    view.surface(spherePoint, {
      u: [-Math.PI / 2, Math.PI / 2],
      v: [0, Math.PI * 2],
      res: [16, 36],
      fill: PALETTE.accent,
      alpha: 0.13,
      seam: true,
    });

    // 等高线 f = 常数：一圈圈纬线，间距 Δf = 0.2
    for (const z of CONTOURS) {
      view.curve(
        (() => {
          const th = contourTheta(z);
          const pts: V3[] = [];
          for (let i = 0; i <= 72; i += 1) pts.push(spherePoint(th, (2 * Math.PI * i) / 72));
          return pts;
        })(),
        { color: PALETTE.accentSoft, width: 1.5, opacity: 0.7 },
      );
    }

    // 第一幕：标出三条等值线的 f 值
    if (index === 0) {
      const fade = smoothstep(0.1, 0.5, local);
      for (const z of [0.8, 0, -0.8]) {
        const label = pushOut(spherePoint(contourTheta(z), PHI_LABEL), 0.05);
        view.label(label, `f = ${z}`, { size: 12 });
      }
      view.point(pushOut(spherePoint(theta, PHI_POINT), 0.01), {
        color: PALETTE.strong,
        radius: 5 * fade,
      });
    }

    // 第二幕起：梯度箭头梳。长度 = |∇f| = sinθ
    const combAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.1, 0.5, local) : 1;
    if (combAlpha > 0.01) {
      for (const th of ARROW_THETAS) {
        const len = ARROW_SCALE * gradNorm(th);
        if (len < 0.02) continue;
        for (let k = 0; k < ARROW_PHIS; k += 1) {
          const phi = (2 * Math.PI * k) / ARROW_PHIS;
          const q = spherePoint(th, phi);
          view.arrow(q, addV(q, mulV(gradDir(th, phi), len)), {
            color: PALETTE.strong,
            width: 1.3,
            opacity: 0.5 * combAlpha,
          });
        }
      }

      // 高亮箭头：跟着 θ 走
      const q = spherePoint(theta, PHI_POINT);
      const len = ARROW_SCALE * gradNorm(theta);
      if (len > 0.015) {
        const tip = addV(q, mulV(gradDir(theta, PHI_POINT), len));
        view.arrow(q, tip, { color: PALETTE.accent, width: 3, opacity: combAlpha });
        view.point(q, { color: PALETTE.strong, radius: 4.6 });
        view.label(pushOut(tip, 0.04), '∇f', { size: 12 });
      }
    }

    // 第三幕：两条相邻等值线之间的法向距离 = 等值线的疏密
    if (index >= 2) {
      const fade = smoothstep(0.05, 0.4, local);
      const { f0, f1 } = bracketOf(f);
      const th0 = contourTheta(f0);
      const th1 = contourTheta(f1);
      for (const th of [th0, th1]) {
        const ring: V3[] = [];
        for (let i = 0; i <= 72; i += 1) ring.push(spherePoint(th, (2 * Math.PI * i) / 72));
        view.curve(ring, { color: PALETTE.strong, width: 2.2, opacity: 0.75 * fade });
      }
      // 沿经线的一段：从一条等值线到另一条
      const segment: V3[] = [];
      for (let i = 0; i <= 24; i += 1) {
        segment.push(spherePoint(th0 + ((th1 - th0) * i) / 24, PHI_POINT));
      }
      view.curve(segment, {
        color: PALETTE.warm,
        width: 2.6,
        dash: '5 4',
        opacity: fade,
      });
      view.label(pushOut(spherePoint((th0 + th1) / 2, PHI_POINT), 0.1), '间距', { size: 12 });
    }

    view.end();

    readTheta?.set(`${deg(theta).toFixed(0)}°（f = ${fmt3(f)}）`);
    readGrad?.set(`${fmt3(gradNorm(theta))}`);
    const pair = bracketOf(f);
    readGap?.set(`${fmt3(contourGap(pair.f0, pair.f1))}（${pair.f0.toFixed(1)} → ${pair.f1.toFixed(1)}）`);
  };

  // ── 第二节：平面上的同一个 f，两个度量 ──────────────────
  let plotB: Plot | null = null;
  let lastB = 0;
  const matB: Mat2 = mat2(1.6, 0.9, 1.2);
  const P = { x: 0.45, y: 0.35 };
  let readDf: ReturnType<typeof readout> | null = null;
  let readPair: ReturnType<typeof readout> | null = null;
  let readGradNorm: ReturnType<typeof readout> | null = null;
  let readOrth: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    lastB = t;
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    const g = matB;

    // v 每幕转一圈；2π 与 0 是同一方向，所以换幕时看不出跳
    const angle = 2 * Math.PI * local;
    const v = { x: Math.cos(angle), y: Math.sin(angle) };

    const df = { x: 1, y: 0 };
    const grad = gradient(g, df);
    const t2 = { x: 0, y: 1 };

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', xTicks: 4, yTicks: 4, arrows: false });

    // 等值线 f = 常数：竖线
    for (let x = -1.8; x <= 1.81; x += 0.4) {
      plot.segment([x, -1.5], [x, 1.5], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        dash: '3 5',
        opacity: 0.55,
      });
    }

    // 第三幕：g-单位圆，说明「垂直」是 g 的垂直
    if (index >= 2) {
      const fade = smoothstep(0.05, 0.45, local);
      plot.curve(unitEllipse(g, 160), {
        color: 'var(--bm-fg-a22)',
        width: 1.3,
        dash: '5 5',
        opacity: fade,
      });
    }

    plot.dot(P.x, P.y, { r: 4.6, fill: 'var(--bm-chart-dot)' });
    plot.text(P.x + 0.12, P.y + 0.16, 'P', { anchor: 'start', size: 13, color: 'var(--bm-fg-strong)' });

    // v：任意方向的向量，读数 df(v) = v 的 x 分量
    plot.arrow([P.x, P.y], [P.x + v.x, P.y + v.y], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      label: 'v',
    });

    // 第二幕起：∇f = g⁻¹df
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0.05, 0.4, local) : 1;
      const scale = 0.85;
      const tip: [number, number] = [P.x + grad.x * scale, P.y + grad.y * scale];
      plot.arrow([P.x, P.y], tip, { color: 'var(--bm-accent)', width: 2.8, opacity: fade, label: '∇f' });
    }

    // 第三幕：等值线的切向 t = (0,1)，验证 g(∇f, t) = 0
    if (index >= 2) {
      const fade = smoothstep(0.1, 0.5, local);
      plot.arrow([P.x, P.y], [P.x, P.y + 1], {
        color: 'var(--bm-chart-line)',
        width: 1.6,
        dash: '5 4',
        opacity: fade,
        label: 't',
      });
      plot.textAt(16, 26, '屏幕上不垂直，但 g(∇f, t) = 0', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    readDf?.set(fmt3(df.x * v.x + df.y * v.y));
    readPair?.set(fmt3(gDot(g, grad, v)));
    readGradNorm?.set(fmt3(covectorNorm(g, df)));
    readOrth?.set(fmt3(gDot(g, grad, t2)));
  };

  return lesson(
    {
      title: '球面上高度函数的梯度',
      intro: '$f$ 取「离赤道面多高」。它的等值线就是一圈圈纬线。',
      seconds: [3.6, 4.6, 4.8],
      captions: [
        '等值线是纬线：$f=\\cos\\theta$，越靠北极值越大。',
        '$\\nabla f=-\\sin\\theta\\,\\partial_\\theta$：处处指向北，赤道最长、两极退化为 0。',
        '等值线越密梯度越大：同样跨 $\\Delta f=0.2$，赤道只走 0.20，极区要走 0.34。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneA = new Scene3D(box, {
          yaw: -0.6,
          pitch: 0.34,
          padding: 0.16,
          label: '球面上的等高线、梯度箭头与等值线间距',
        });
        sceneA.onChange = () => drawA(lastA);
        drawA(0);
        return () => {
          sceneA?.destroy();
          sceneA = null;
        };
      },
      mountPanel(host) {
        readTheta = readout(host, { label: '纬度 θ（余纬）' });
        readGrad = readout(host, { label: '|∇f| = sinθ' });
        readGap = readout(host, { label: '相邻等值线的法向距离' });
        hint(host, '等值线画的是 $f=$ 常数的位置；梯度永远垂直于它，且指向 $f$ 增大的一侧。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '同一个 f，换一个度量',
      intro: '$f=x$ 不变、等值线不变、$df=dx$ 也不变 —— 变的只有梯度。',
      seconds: [4.4, 4.8, 4.4],
      captions: [
        '$df(v)$ 只看 $v$ 的 $x$ 分量：这是 $df$ 的定义，一个字都没用到度量。',
        '把 $df$ 用 $g^{-1}$ 抬起来就是 $\\nabla f$：屏幕方向变了，$g(\\nabla f,v)=df(v)$ 却不变。',
        '$g(\\nabla f,t)=0$ 才是「垂直」的定义；屏幕上的夹角不是 $g$ 的夹角。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 660,
          height: 470,
          xDomain: [-2.1, 2.1],
          yDomain: [-1.7, 1.7],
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
        readDf = readout(host, { label: 'df(v)' });
        readPair = readout(host, { label: 'g(∇f, v)' });
        readGradNorm = readout(host, { label: '|∇f|_g = |df|_{g⁻¹}' });
        readOrth = readout(host, { label: 'g(∇f, t)，t 沿等值线' });
        hint(host, '前两个读数永远相等 —— 这就是 $g(\\nabla f,v)=df(v)$；拖 $b$，看着它们一起变、还是一样。');
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
