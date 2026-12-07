/**
 * 完备性与 Hopf-Rinow
 *
 * 一句话：度量完备、测地完备、「任意两点有最短测地线」不是三件事，是同一件事。
 *
 * 第一节用 ℝ²\{0} 让三种失效同时发生：绕开被挖掉的原点，路长只能逼近 2；
 * 测地线走到 t = 1 冲出流形；点列 1/n 越挤越紧却没有极限。
 * 第二节换到紧的 S²：任意两点之间总有最短的大圆弧，两条候选路长 θ 与 2π−θ，
 * 对径点处打平 —— 这就是 Hopf-Rinow 说的「一定有」。
 */
import { clamp01, fmt, phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { renderMathText, preloadMath } from '../math-text';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import {
  PUNCTURED_GAP,
  arcLengths,
  brokenGeodesic,
  cauchyPoint,
  detourLength,
  equatorPoint,
  greatArc,
  shortestArc,
} from './math';

const TIMER_A = timing([3.4, 3.4]);
const TIMER_B = timing([3.2, 3.0, 3.0]);
const ENDS_A = TIMER_A.ends;
const ENDS_B = TIMER_B.ends;

/** 被挖掉的点画成的小圈半径（屏幕像素） */
const HOLE_RADIUS = 10;

const P = equatorPoint(0);

export function createViz() {
  // ── 第一节：挖掉原点的平面 ───────────────────────────────
  let plot: Plot | null = null;
  let readsA: {
    length: ReturnType<typeof readout>;
    gap: ReturnType<typeof readout>;
  } | null = null;

  const drawPunctured = (t: number): void => {
    const view = plot;
    if (!view) return;

    const { index, local } = phaseOf(t, ENDS_A);
    view.clear();
    view.axes({ xLabel: 'x', yLabel: 'y', grid: false });

    // 被挖掉的点：空心小圈，说明「这里不在流形里」
    view.circle(0, 0, HOLE_RADIUS, { stroke: 'var(--bm-chart-divider)', width: 1.6, dash: '4 4' });
    view.text(0.14, -0.3, '原点不在流形里', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    // 两个端点
    view.dot(1, 0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'a', labelAt: 'bottom' });
    view.dot(-1, 0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'b', labelAt: 'bottom' });

    if (index === 0) {
      // 绕行折线：h 从 0.9 收到 0.04
      const h = within(0.9, 0.04, local);
      for (const ghost of [0.9, 0.55, 0.28]) {
        if (ghost <= h) continue;
        view.curve(
          [
            [1, 0],
            [0, ghost],
            [-1, 0],
          ],
          { color: 'var(--bm-chart-outline)', width: 1.2, dash: '5 5', opacity: 0.35 },
        );
      }
      view.curve(
        [
          [1, 0],
          [0, h],
          [-1, 0],
        ],
        { color: 'var(--bm-chart-line)', width: 3 },
      );
      view.dot(0, h, { r: 4, fill: 'var(--bm-chart-dot)' });
      readsA?.length.set(`≈ ${fmt(detourLength(h), 2)}`);
      readsA?.gap.set(fmt(PUNCTURED_GAP, 2));
    } else {
      // 测地线 γ(t) = (1 − t, 0)：走到 t = 1 就落在被挖掉的点上
      const travel = clamp01(local / 0.72) * 0.965;
      const point = brokenGeodesic(travel);
      view.segment([1, 0], point, { color: 'var(--bm-chart-line)', width: 3 });
      const fade = 1 - smoothstep(0.82, 0.97, travel);
      if (fade > 0.02) {
        view.dot(point[0], point[1], { r: 5, fill: 'var(--bm-chart-dot)', opacity: fade });
      }
      if (travel > 0.8) {
        view.text(0.02, 0.22, 't → 1 时冲出流形', { anchor: 'start', size: 12, color: 'var(--bm-fg-strong)' });
      }

      // Cauchy 点列 1/n：越挤越紧，却没有极限点
      for (let n = 1; n <= 10; n += 1) {
        const [x, y] = cauchyPoint(n);
        const alpha = smoothstep(0.15, 0.5, local) * (1 - 0.5 * (n / 10));
        view.dot(x, y, { r: 3, fill: 'var(--bm-chart-dot)', opacity: alpha });
      }
      view.text(0.24, -0.26, '1/n 没有极限', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
      readsA?.length.set('冲出流形');
      readsA?.gap.set('无极限');
    }
  };

  // ── 第二节：球面上的最短大圆弧 ───────────────────────────
  let scene: Scene3D | null = null;
  let lastB = 0;
  let overlay: HTMLElement | null = null;
  let panelCtx: { setPanelColumns(n: number): void } | null = null;
  let touched = false;
  let userTheta = 1.2;
  let readsB: {
    short: ReturnType<typeof readout>;
    long: ReturnType<typeof readout>;
    best: ReturnType<typeof readout>;
  } | null = null;

  const thetaAt = (index: number, local: number): number => {
    if (touched) return userTheta;
    if (index === 0) return within(0.55, 1.35, local);
    if (index === 1) return within(1.35, Math.PI, local);
    return Math.PI;
  };

  const drawSphere = (t: number): void => {
    const view = scene;
    if (!view) return;
    lastB = t;

    const { index, local } = phaseOf(t, ENDS_B);
    const theta = thetaAt(index, local);
    const q = equatorPoint(theta);
    const [shortLen, longLen] = arcLengths(theta);

    view.begin();
    view.surface((u, v) => [Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v), Math.cos(u)], {
      u: [0, Math.PI],
      v: [0, Math.PI * 2],
      res: [16, 32],
      fill: PALETTE.accent,
      alpha: 0.07,
    });

    // 赤道：两条候选路都在它上面
    const equator: V3[] = Array.from({ length: 97 }, (_, i) => equatorPoint((i / 96) * Math.PI * 2));
    view.curve(equator, { color: PALETTE.muted, width: 1, dash: '4 6', opacity: 0.3 });

    // 长的一侧：细虚线；短的一侧：粗实线
    view.curve(greatArc(P, q, 72, -1), { color: PALETTE.accentSoft, width: 2, dash: '5 5', opacity: 0.7 });
    view.curve(greatArc(P, q, 72, 1), { color: PALETTE.accent, width: 3.4 });

    view.point(P, { color: PALETTE.strong, radius: 4 });
    view.label(P, 'p', { color: PALETTE.strong, size: 12 });
    view.point(q, { color: PALETTE.strong, radius: 4 });
    view.label(q, 'q', { color: PALETTE.strong, size: 12 });

    if (Math.abs(theta - Math.PI) < 0.06) {
      view.label([0, 0, 1], '两条一样长', { color: PALETTE.strong, size: 12 });
    }

    view.end();

    readsB?.short.set(fmt(shortLen, 2));
    readsB?.long.set(fmt(longLen, 2));
    readsB?.best.set(fmt(shortestArc(theta), 2));

    const conclude = index === 2 ? smoothstep(0.1, 0.4, local) : 0;
    view.canvas.style.opacity = String(1 - 0.6 * conclude);
    if (overlay) {
      overlay.style.opacity = String(conclude);
      overlay.style.visibility = conclude > 0.02 ? 'visible' : 'hidden';
    }
    panelCtx?.setPanelColumns(conclude > 0.5 ? 0 : 1);
  };

  return lesson(
    {
      title: '一条走不长的小路',
      intro: '把原点挖掉，平面上会发生什么？',
      seconds: [3.4, 3.4],
      captions: [
        '$\\mathbb{R}^2\\setminus\\{0\\}$：绕开被挖掉的原点，路越贴近直线，长度越接近 2，却永远大于 2。',
        '测地线走到 $t=1$ 冲出流形，点列 $1/n$ 也没有极限 —— 一起坏了。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 720,
          height: 480,
          xDomain: [-1.5, 1.5],
          yDomain: [-1.05, 1.05],
          equal: true,
          padding: [30, 60, 48, 60],
        });
        drawPunctured(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'ℝ²\\{0}',
          body: '同一个集合，只是少了一个点：距离、测地线、极限全都不再完备。',
          formula: '\\inf \\operatorname{length} = 2,\\quad \\text{取不到}',
        });
        readsA = {
          length: readout(host, { label: '这条路的长度' }),
          gap: readout(host, { label: '距离下确界 / 极限' }),
        };
        hint(host, '把进度条拖回这一段：折线越贴向直线，长度读数越逼近 2。');
        drawPunctured(0);
      },
      update(t) {
        drawPunctured(t);
      },
    },
    {
      title: '紧的球面：一定有最短',
      intro: '换成 S²：不管 q 在哪，两条大圆弧里总有一条是最短的。',
      seconds: [3.2, 3.0, 3.0],
      captions: [
        '从 p 到 q 有两条大圆弧，短的那条实线标出，长度不超过 $\\pi$。',
        '把 q 拖到对径点：两条一样长，都是 $\\pi$ —— 最短的不再唯一。',
        'Hopf-Rinow：度量完备、测地完备、有最短测地线，三者等价。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        scene = new Scene3D(host, { yaw: -0.55, pitch: 0.72, label: '球面上两条大圆弧，短的那条被高亮' });
        scene.onChange = () => drawSphere(lastB);
        overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        host.append(overlay);
        const cards: readonly [string, string][] = [
          ['度量完备', '每个 Cauchy 列都收敛。$\\mathbb{R}^2\\setminus\\{0\\}$ 的反例是 $1/n$。'],
          ['测地完备', '每条测地线都能向两端无限延拓。反例是 $(1-t,0)$。'],
          ['最短测地线', '任意两点之间有实现距离的测地线。反例是 $a$ 与 $b$。'],
          ['Hopf-Rinow', '这三条其实是同一句话：球面、环面、任何紧流形都满足。'],
        ];
        const bodies: HTMLElement[] = [];
        for (const [title, body] of cards) {
          const item = document.createElement('div');
          item.className = 'kit-card';
          const head = document.createElement('h3');
          head.className = 'kit-card__title';
          head.textContent = title;
          const text = document.createElement('p');
          text.className = 'kit-card__body';
          text.innerHTML = renderMathText(body);
          bodies.push(text);
          item.append(head, text);
          overlay.append(item);
        }
        // KaTeX 到货后补渲染一次，公式才不会停在等宽原文
        void preloadMath().then(() => {
          cards.forEach(([, body], i) => {
            const node = bodies[i];
            if (node) node.innerHTML = renderMathText(body);
          });
        });
        drawSphere(0);
      },
      mountPanel(host, ctx) {
        panelCtx = ctx;
        readsB = {
          short: readout(host, { label: '短的那条' }),
          long: readout(host, { label: '长的那条' }),
          best: readout(host, { label: 'p 到 q 的距离' }),
        };
        slider(host, {
          label: 'q 的位置 θ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userTheta,
          format: (value) => `${fmt(value, 2)} rad`,
          onInput(value) {
            touched = true;
            userTheta = value;
            if (ctx.progress < ENDS_B[0]) ctx.setProgress(ENDS_B[0]);
            else ctx.setProgress(ctx.progress);
            drawSphere(lastB);
          },
        });
        hint(host, '拖 $\\theta$，看两条弧长的读数此消彼长，最短的那条始终是实线。');
        drawSphere(0);
      },
      update(t) {
        drawSphere(t);
      },
    },
  );
}
