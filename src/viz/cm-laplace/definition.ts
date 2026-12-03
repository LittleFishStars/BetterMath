/**
 * 散度与 Laplace–Beltrami
 *
 * 一句话：散度不是「通量」，而是通量**密度**；而密度里有一半来自 $\sqrt g$ ——
 * 漏掉它就只算对了半个答案。
 *
 * 第一节（平面）：径向场 $X=r\,e_r$。圆上的通量 $2\pi r^2$ 随半径涨个不停，
 * 除以面积才定住成 2；而 $\partial_rX^r$ 只得 1，差的那一项 $X^r\partial_r\ln\sqrt g$
 * 正是「坐标格在散开」。
 *
 * 第二节（球面）：$\Delta=\mathrm{div}\,\mathrm{grad}$。取 $f=\cos\theta$，
 * 梯度处处朝北；北极附近是汇（负散度），南极附近是源，而
 * $\Delta f=-2\cos\theta=-2f$ —— 这就是球面 ℓ=1 特征函数。
 */
import { deg, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import type { VizContext } from '../types';
import {
  basisPart,
  coordinatePart,
  divGrad,
  fHeight,
  flux,
  fluxDensity,
  fullDivergence,
  gradHeight,
  laplacianHeight,
  spherePoint,
  type V3,
} from './math';

const TIMER_A = timing([3.8, 4.4, 4.6]);
const TIMER_B = timing([3.8, 4.8, 4.4]);

const COMB_THETAS = [0.4, 0.7, 1.0, 1.3, 1.55];
const COMB_PHIS = 8;
const ARROW_SCALE = 0.5;

const PHI_POINT = 0.4;

const fmt2 = (v: number): string => v.toFixed(2);
const fmt3 = (v: number): string => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3));
const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mulV = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const pushOut = (p: V3, k: number): V3 => [p[0] * (1 + k), p[1] * (1 + k), p[2] * (1 + k)];

export function createViz() {
  /** 结论幕的卡片层（第二节专用） */
  let overlayRef: HTMLElement | null = null;

  // ── 第一节：通量与通量密度 ───────────────────────────────
  let plotA: Plot | null = null;
  let readFlux: ReturnType<typeof readout> | null = null;
  let readDensity: ReturnType<typeof readout> | null = null;
  let readHalf: ReturnType<typeof readout> | null = null;
  let readFull: ReturnType<typeof readout> | null = null;

  /** 圆半径：第一幕长大，第二幕缩小，第三幕再长一点 */
  const radiusAt = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER_A.ends);
    if (index === 0) return lerp(0.55, 1.85, smoothstep(0.05, 0.95, local));
    if (index === 1) return lerp(1.85, 0.55, smoothstep(0.05, 0.95, local));
    return lerp(0.55, 1.75, smoothstep(0, 1, local));
  };

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index } = phaseOf(t, TIMER_A.ends);
    const R = radiusAt(t);

    plot.clear();
    plot.axes({ grid: false, labels: true, xTicks: 4, yTicks: 4, xLabel: 'x', yLabel: 'y' });

    // 场 X = r·e_r：箭头沿半径向外，长度随 r 增
    const step = 0.45;
    for (let x = -1.8; x <= 1.81; x += step) {
      for (let y = -1.8; y <= 1.81; y += step) {
        const r = Math.hypot(x, y);
        if (r < 0.2) continue;
        const len = Math.min(0.42, 0.15 * r);
        plot.arrow([x, y], [x + (x / r) * len, y + (y / r) * len], {
          color: 'var(--bm-chart-outline)',
          width: 1.2,
          opacity: 0.55,
        });
      }
    }

    // 半径 R 的圆：它的周长乘上法向分量就是通量
    const ring: Array<[number, number]> = [];
    for (let i = 0; i <= 120; i += 1) {
      const a = (2 * Math.PI * i) / 120;
      ring.push([R * Math.cos(a), R * Math.sin(a)]);
    }
    plot.curve(ring, { color: 'var(--bm-chart-line)', width: 2.6 });
    plot.area(ring, { fill: 'var(--bm-chart-area)', opacity: 0.5 });

    // 第三幕：把「漏掉的那一半」标出来
    if (index >= 2) {
      plot.textAt(16, 26, '通量 ÷ 面积 = 2；只写 ∂ᵣXʳ 只得 1', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    } else if (index === 1) {
      plot.textAt(16, 26, '同一半径下：通量 ÷ 面积 与 R 无关', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    } else {
      plot.textAt(16, 26, '箭头向外：r 越大，穿出去的越多', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    readFlux?.set(`${fmt2(flux(R))}（2πR²，R = ${fmt2(R)}）`);
    readDensity?.set(`${fmt3(fluxDensity(R))}`);
    readHalf?.set(`${fmt3(coordinatePart())}（∂ᵣXʳ）`);
    readFull?.set(`${fmt3(fullDivergence())}（漏掉 ${fmt3(basisPart())}）`);
  };

  // ── 第二节：球面上的 Δ = div grad ────────────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let boxSize = 0.18;
  let ctxRef: VizContext | null = null;
  let readTheta: ReturnType<typeof readout> | null = null;
  let readDiv: ReturnType<typeof readout> | null = null;
  let readBox: ReturnType<typeof readout> | null = null;
  let readLaplace: ReturnType<typeof readout> | null = null;

  /** 探针 θ：北极附近 ↔ 赤道附近来回 */
  const thetaAt = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER_B.ends);
    if (index === 0) return lerp(1.45, 0.6, smoothstep(0.05, 0.95, local));
    if (index === 1) return lerp(0.6, 1.45, smoothstep(0.05, 0.95, local));
    return 0.9;
  };

  const drawB = (t: number): void => {
    lastB = t;
    const view = sceneB;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    const theta = thetaAt(t);
    const eps = boxSize;
    const t1 = Math.max(0.06, theta - eps);
    const t2 = Math.min(Math.PI - 0.06, theta + eps);
    const p = spherePoint(theta, PHI_POINT);

    view.begin();

    view.surface(spherePoint, {
      u: [-Math.PI / 2, Math.PI / 2],
      v: [0, Math.PI * 2],
      res: [16, 34],
      fill: PALETTE.accent,
      alpha: 0.12,
      seam: true,
    });

    // ∇f 的箭头梳：处处朝北，长度 sinθ
    for (const th of COMB_THETAS) {
      const len = ARROW_SCALE * Math.sin(th);
      if (len < 0.02) continue;
      for (let k = 0; k < COMB_PHIS; k += 1) {
        const phi = (2 * Math.PI * k) / COMB_PHIS;
        const q = spherePoint(th, phi);
        view.arrow(q, addV(q, mulV(gradHeight(th, phi), ARROW_SCALE)), {
          color: PALETTE.strong,
          width: 1.2,
          opacity: 0.45,
        });
      }
    }

    // 高亮箭头
    view.arrow(p, addV(p, mulV(gradHeight(theta, PHI_POINT), ARROW_SCALE * 1.6)), {
      color: PALETTE.accent,
      width: 3,
    });
    view.point(p, { color: PALETTE.strong, radius: 4.6 });
    view.label(pushOut(addV(p, mulV(gradHeight(theta, PHI_POINT), ARROW_SCALE * 1.6)), 0.04), '∇f', {
      size: 12,
    });

    // 第二幕：P 周围的小通量框
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0.05, 0.4, local) : 1;
      const f1 = PHI_POINT - eps * 2.2;
      const f2 = PHI_POINT + eps * 2.2;
      view.surface(spherePoint, {
        u: [t1, t2],
        v: [f1, f2],
        res: [3, 5],
        fill: PALETTE.strong,
        alpha: 0.16 * fade,
      });
      const edges: V3[][] = [];
      for (const th of [t1, t2]) {
        const arc: V3[] = [];
        for (let i = 0; i <= 12; i += 1) arc.push(spherePoint(th, f1 + ((f2 - f1) * i) / 12));
        edges.push(arc);
      }
      for (const ph of [f1, f2]) {
        const arc: V3[] = [];
        for (let i = 0; i <= 6; i += 1) arc.push(spherePoint(t1 + ((t2 - t1) * i) / 6, ph));
        edges.push(arc);
      }
      for (const edge of edges) {
        view.curve(edge, { color: PALETTE.strong, width: 1.6, opacity: 0.85 * fade });
      }
      view.label(pushOut(spherePoint(theta, f2), 0.1), 'ε', { size: 12 });
    }

    // 第三幕：结论 —— 只留箭头与一条经线，让卡片层说话
    if (index >= 2) {
      const fade = smoothstep(0.05, 0.35, local);
      const meridian: V3[] = [];
      for (let i = 0; i <= 60; i += 1) {
        meridian.push(spherePoint(0.12 + ((Math.PI - 0.24) * i) / 60, PHI_POINT));
      }
      view.curve(meridian, { color: PALETTE.accentSoft, width: 1.6, dash: '5 5', opacity: fade });
    }

    view.end();

    const average = -Math.cos(t1) - Math.cos(t2);
    readTheta?.set(`${deg(theta).toFixed(0)}°（f = ${fmt2(fHeight(theta))}）`);
    readDiv?.set(`${fmt2(divGrad(theta))}`);
    readBox?.set(`${fmt2(average)}（ε = ${fmt2(eps)}）`);
    readLaplace?.set(`${fmt2(laplacianHeight(theta))} = −2f`);

    // 结论幕：图占满整幅
    ctxRef?.setPanelColumns(index >= 2 ? 0 : 1);
  };

  return lesson(
    {
      title: '通量不是散度，密度才是',
      intro: '径向场里圆越大、穿出去的越多 —— 可「散度」不该随半径变。',
      seconds: [3.8, 4.4, 4.6],
      captions: [
        '径向场 $X=r\\,e_r$：半径 $R$ 的圆，通量是 $2\\pi R^2$，随 $R$ 一直涨。',
        '除以面积才定住：$2$，与半径无关 —— 散度是密度，不是通量。',
        '但密度里有一半来自 $\\sqrt g$：只写 $\\partial_rX^r$ 得 1，完整是 2。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 640,
          height: 520,
          xDomain: [-2.1, 2.1],
          yDomain: [-2.1, 2.1],
          equal: true,
        });
        drawA(0);
      },
      mountPanel(host) {
        readFlux = readout(host, { label: '圆上的通量 ∮X·n ds' });
        readDensity = readout(host, { label: '通量 ÷ 面积（密度）' });
        readHalf = readout(host, { label: '只写分量导数 ∂ᵣXʳ' });
        readFull = readout(host, { label: '完整 (1/r)∂ᵣ(rXʳ)' });
        hint(host, '极坐标下 $\\sqrt g=r$，所以 $\\mathrm{div}$ 里那项 $\\frac{1}{\\sqrt g}\\partial_i(\\sqrt g X^i)$ 不是装饰。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '球面上的 Δ = div grad',
      intro: '取高度函数 $f=\\cos\\theta$：梯度处处朝北，那它从哪儿冒出来、又汇到哪儿去？',
      seconds: [3.8, 4.8, 4.4],
      captions: [
        '$\\nabla f=-\\sin\\theta\\,\\partial_\\theta$：所有箭头都朝北，赤道最长、极点退化。',
        '看 P 周围的小框：北边进的比南边出的多，净流出是负的 —— 北极附近是汇。',
        '$\\Delta f=\\dfrac{1}{\\sin\\theta}\\partial_\\theta(\\sin\\theta\\,\\partial_\\theta f)=-2\\cos\\theta=-2f$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);

        // 结论幕的卡片层：盖在图上，不参与布局
        const overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        host.append(overlay);
        const cards: Array<[string, string]> = [
          ['散度是密度', '通量除以面积，再缩小到一点：它与半径无关。'],
          ['拉普拉斯 = div grad', '把梯度当向量场，再问它每点冒出来多少。'],
          ['球面上的特征值', 'Δf = −2f：这就是 ℓ = 1 的球谐函数。'],
        ];
        for (const [title, body] of cards) {
          const item = document.createElement('div');
          item.className = 'kit-card';
          const head = document.createElement('h3');
          head.className = 'kit-card__title';
          head.textContent = title;
          const text = document.createElement('p');
          text.className = 'kit-card__body';
          text.textContent = body;
          item.append(head, text);
          overlay.append(item);
        }
        overlayRef = overlay;

        sceneB = new Scene3D(box, {
          yaw: -0.58,
          pitch: 0.32,
          padding: 0.16,
          label: '球面上的梯度场与 P 周围的小通量框',
        });
        sceneB.onChange = () => drawB(lastB);
        drawB(0);
        return () => {
          sceneB?.destroy();
          sceneB = null;
        };
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        slider(host, {
          label: '邻域大小 ε',
          min: 0.06,
          max: 0.4,
          step: 0.01,
          value: boxSize,
          format: (v) => v.toFixed(2),
          onInput(value) {
            boxSize = value;
            drawB(lastB);
          },
        });
        readTheta = readout(host, { label: '探针位置 θ' });
        readDiv = readout(host, { label: 'div ∇f = −2cosθ' });
        readBox = readout(host, { label: '框内平均（净流出 ÷ 面积）' });
        readLaplace = readout(host, { label: 'Δf 按公式算' });
        hint(host, '框越小，平均越接近逐点值；框里的平均值恰好是 $-(\\cos\\theta_1+\\cos\\theta_2)$。');
        card(host, {
          title: 'Laplace–Beltrami',
          body: '先用度量把 $df$ 抬成向量，再问这个向量场每点冒出多少。',
          formula: '\\Delta f=\\frac{1}{\\sqrt g}\\partial_i\\!\\left(\\sqrt g\\,g^{ij}\\partial_j f\\right)',
        });
      },
      update(t) {
        drawB(t);
        const { index, local } = phaseOf(t, TIMER_B.ends);
        const alpha = index >= 2 ? smoothstep(0.05, 0.4, local) : 0;
        if (overlayRef) {
          overlayRef.style.opacity = String(alpha);
          overlayRef.style.visibility = alpha > 0.02 ? 'visible' : 'hidden';
        }
      },
    },
  );
}
