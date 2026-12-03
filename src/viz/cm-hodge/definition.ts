/**
 * Hodge 星与拉普拉斯
 *
 * 一句话：星算子 $\star$ 把 $k$-形式送到 $n-k$-形式；在平面上它就是「转 90°」，
 * 于是 $\omega\wedge\star\omega=|\omega|^2\,\mathrm{vol}$。而 $\delta=-\star d\star$
 * 是 $d$ 的伴随，$d$ 与 $\delta$ 拼出拉普拉斯 $\Delta=d\delta+\delta d$。
 *
 * 第一节（平面 $n=2$）：$k=1$ 时 $n-k=k$，星算子把 1-形式送回 1-形式；
 * 画 $\omega$、$\star\omega$ 与它们的平行四边形，面积正好是 $|\omega|^2$，
 * 并且 $\star\star=-1$。
 *
 * 第二节（环面 $T^2$）：本征函数 $\sin(mu)\sin(nv)$ 满足 $\Delta_H f=\lambda f$，
 * $\lambda=m^2/R^2+n^2/r^2$ 只由整数 $m,n$ 决定 —— 拖动滑杆，
 * 看节线把环面切成多少格，本征值跟着变。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import type { VizContext } from '../types';
import {
  eigenFunction,
  eigenvalue,
  levelSegment,
  levelSpacing,
  norm,
  nodalU,
  nodalV,
  lineOnTorus,
  ringOnTorus,
  star,
  starStar,
  torusLaplacian,
  torusPoint,
  wedgeCoefficient,
  type OneForm,
  type V3,
} from './math';

const TIMER_A = timing([3.4, 4.2, 3.6]);
const TIMER_B = timing([3.6, 4.6, 4.4]);

/** 环面大半径与小半径 */
const TORUS_R = 1.6;
const TORUS_r = 0.6;

/** 读数探针：取一个让 sin 都不为零的点 */
const PROBE_U = 0.37;
const PROBE_V = 0.42;

/** 等值线取这些常数：c = ±k/|ω|，即距原点等距 */
const LEVEL_VALUES = [-1.5, -1.2, -0.9, -0.6, -0.3, 0.3, 0.6, 0.9, 1.2, 1.5];

const fmt2 = (v: number): string => v.toFixed(2);
const fmt3 = (v: number): string => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3));

export function createViz() {
  // ── 第一节：平面上的星算子 ──────────────────────────────
  let plotA: Plot | null = null;
  let lastA = 0;
  const form: OneForm = { a: 1.1, b: 0.55 };
  let readNorm: ReturnType<typeof readout> | null = null;
  let readSpacing: ReturnType<typeof readout> | null = null;
  let readWedge: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const w = form;
    const w2 = star(w);
    const w4 = starStar(w);

    plot.clear();
    plot.axes({ grid: false, labels: true, xTicks: 4, yTicks: 4, xLabel: 'x', yLabel: 'y' });

    // 1-形式 ω：等值线就是 a·x + b·y = c，间距是 1/|ω|
    for (const c of LEVEL_VALUES) {
      const seg = levelSegment(w, c, { x0: -2.3, x1: 2.3, y0: -2.3, y1: 2.3 });
      if (!seg) continue;
      plot.segment(seg[0], seg[1], {
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '4 5',
        opacity: 0.7,
      });
    }

    // ω 与 ⋆ω：两条长度相同、互相垂直的箭头
    plot.arrow([0, 0], [w.a, w.b], { color: 'var(--bm-chart-line)', width: 3 });
    plot.dot(w.a, w.b, { r: 4.5, fill: 'var(--bm-chart-dot)' });

    // 第一幕：先只给 ω 和它的等值线
    const starAlpha = index === 0 ? 0 : smoothstep(0.05, 0.45, local);
    if (starAlpha > 0.02) {
      plot.arrow([0, 0], [w2.a, w2.b], {
        color: 'var(--bm-accent)',
        width: 3,
        opacity: starAlpha,
      });
      plot.dot(w2.a, w2.b, { r: 4.5, fill: 'var(--bm-accent)', opacity: starAlpha });

      // 平行四边形：ω ∧ ⋆ω = |ω|² dx∧dy
      plot.area(
        [
          [0, 0],
          [w.a, w.b],
          [w.a + w2.a, w.b + w2.b],
          [w2.a, w2.b],
        ],
        { fill: 'var(--bm-chart-area)', opacity: starAlpha * 0.9 },
      );
    }

    // 第三幕：⋆⋆ω = −ω，星两次就翻向
    if (index >= 2) {
      const fade = smoothstep(0.05, 0.45, local);
      plot.arrow([0, 0], [w4.a, w4.b], {
        color: 'var(--bm-fg-a22)',
        width: 2.2,
        dash: '6 5',
        opacity: fade,
      });
      plot.textAt(16, 26, '转两次回到反方向：⋆⋆ = −1', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    readNorm?.set(`${fmt2(norm(w))}`);
    readSpacing?.set(`${fmt3(levelSpacing(w))}`);
    readWedge?.set(`${fmt3(wedgeCoefficient(w))}（= |ω|²）`);
  };

  // ── 第二节：环面上的拉普拉斯 ────────────────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let ctxRef: VizContext | null = null;
  const mode = { m: 1, n: 1 };
  let readLambda: ReturnType<typeof readout> | null = null;
  let readNumerical: ReturnType<typeof readout> | null = null;
  let readNodes: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    lastB = t;
    const view = sceneB;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    const { m, n } = mode;

    view.begin();

    view.surface((u, v) => torusPoint(u, v, TORUS_R, TORUS_r), {
      u: [0, Math.PI * 2],
      v: [0, Math.PI * 2],
      res: [30, 46],
      fill: PALETTE.accent,
      alpha: index === 0 ? 0.26 : 0.16,
      seam: true,
    });

    // 两条坐标圈：u 方向的圈与 v 方向的圈
    const ringU: V3[] = ringOnTorus(0, TORUS_R, TORUS_r, 120);
    const ringV: V3[] = lineOnTorus(0, TORUS_R, TORUS_r, 96);
    const ringAlpha = index === 0 ? 1 : 0.35;
    view.curve(ringU, { color: PALETTE.strong, width: 2.4, opacity: ringAlpha });
    view.curve(ringV, { color: PALETTE.accentSoft, width: 2.2, opacity: ringAlpha });
    view.label([TORUS_R + 0.5, 0, 0], 'u', { size: 12 });
    view.label([TORUS_R + TORUS_r + 0.35, 0, TORUS_r + 0.25], 'v', { size: 12 });

    // 第一幕：只有坐标圈；第二幕起，节线把环面切成 m×n 格
    const nodeAlpha = index >= 1 ? smoothstep(0.05, 0.4, local) : 0;
    if (nodeAlpha > 0.02) {
      for (const u0 of nodalU(m)) {
        view.curve(lineOnTorus(u0, TORUS_R, TORUS_r, 96), {
          color: PALETTE.strong,
          width: 1.6,
          opacity: 0.75 * nodeAlpha,
        });
      }
      for (const v0 of nodalV(n)) {
        view.curve(ringOnTorus(v0, TORUS_R, TORUS_r, 120), {
          color: PALETTE.strong,
          width: 1.6,
          opacity: 0.75 * nodeAlpha,
        });
      }
    }

    // 探针：本征函数在那里的值，用来核对本征值
    const probe = torusPoint(PROBE_U, PROBE_V, TORUS_R, TORUS_r);
    view.point(probe, { color: PALETTE.warm, radius: 5 });
    view.label([probe[0], probe[1], probe[2] + 0.16], 'f', { size: 12 });

    view.end();

    // 第三幕：本征值的两个来源必须一致
    const f0 = eigenFunction(m, n, PROBE_U, PROBE_V);
    const lambdaFormula = eigenvalue(m, n, TORUS_R, TORUS_r);
    const lambdaNumerical =
      f0 > 1e-6 ? -torusLaplacian((u, v) => eigenFunction(m, n, u, v), PROBE_U, PROBE_V, TORUS_R, TORUS_r) / f0 : lambdaFormula;

    readLambda?.set(`${fmt3(lambdaFormula)}（m²/R²+n²/r²）`);
    readNumerical?.set(`${fmt3(lambdaNumerical)}（由 Δf/f 算）`);
    readNodes?.set(`${2 * m + 2 * n} 条（${m}×${n} 格）`);

    ctxRef?.setPanelColumns(index >= 2 ? 0 : 1);
  };

  return lesson(
    {
      title: '平面上，星算子就是转 90°',
      intro: '1-形式是「等值线的密度」：等值线越密，它越大。星算子把它转 90°。',
      seconds: [3.4, 4.2, 3.6],
      captions: [
        '$\omega=a\,dx+b\,dy$：等值线 $ax+by=c$ 的间距是 $1/|\omega|$。',
        '$\star\omega$ 就是 $\omega$ 转 90°：两者张成的平行四边形面积是 $|\omega|^2$。',
        '星算子是二维的自映射：$\star\star=-1$，1-形式送回 1-形式。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 660,
          height: 480,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          equal: true,
        });
        drawA(0);
      },
      mountPanel(host) {
        slider(host, {
          label: 'a（dx 分量）',
          min: 0.4,
          max: 1.8,
          step: 0.01,
          value: form.a,
          format: (v) => v.toFixed(2),
          onInput(value) {
            form.a = value;
            drawA(lastA);
          },
        });
        slider(host, {
          label: 'b（dy 分量）',
          min: -0.8,
          max: 0.8,
          step: 0.01,
          value: form.b,
          format: (v) => v.toFixed(2),
          onInput(value) {
            form.b = value;
            drawA(lastA);
          },
        });
        readNorm = readout(host, { label: '|ω|' });
        readSpacing = readout(host, { label: '等值线间距 1/|ω|' });
        readWedge = readout(host, { label: 'ω∧⋆ω 的系数' });
        hint(host, '$n=2$ 时 $k=1$ 有 $n-k=k$，星算子把 1-形式送回 1-形式；$0$ 形式与 $2$ 形式互换。');
        card(host, {
          title: '星算子',
          body: '把 $k$-形式送到 $n-k$-形式，并且 $\\omega\\wedge\\star\\omega=|\\omega|^2\\,\\mathrm{vol}$。',
          formula: '\\star\\omega=\\omega\\ \text{转 }90°\\,(n=2)',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '环面上的本征值',
      intro: '$\Delta_H=d\\delta+\\delta d$；在环面上本征函数把环面切成格，本征值由格数决定。',
      seconds: [3.6, 4.6, 4.4],
      captions: [
        '环面 $T^2$ 的坐标是 $u$、$v$ 两个方向：$u$ 走大圈，$v$ 走小圈。',
        '本征函数 $\\sin(mu)\sin(nv)$ 的节线把环面切成 $m\\times n$ 格。',
        '$\\Delta_H f=\\lambda f$，$\\lambda=m^2/R^2+n^2/r^2$：只由整数决定。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneB = new Scene3D(box, {
          yaw: -0.62,
          pitch: 0.4,
          padding: 0.17,
          label: '环面上的坐标圈与本征函数的节线',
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
          label: 'm（u 方向格数）',
          min: 1,
          max: 4,
          step: 1,
          value: mode.m,
          onInput(value) {
            mode.m = value;
            drawB(lastB);
          },
        });
        slider(host, {
          label: 'n（v 方向格数）',
          min: 1,
          max: 4,
          step: 1,
          value: mode.n,
          onInput(value) {
            mode.n = value;
            drawB(lastB);
          },
        });
        readLambda = readout(host, { label: '本征值 λ（公式）' });
        readNumerical = readout(host, { label: '本征值 λ（Δf/f）' });
        readNodes = readout(host, { label: '节线条数' });
        hint(
          host,
          '$\\delta=-\\star d\\star$ 是 $d$ 的伴随，$d\\delta+\\delta d$ 就是拉普拉斯；数值与公式一致即证明算对了。',
        );
        card(host, {
          title: '拉普拉斯',
          body: '$d$ 把 $0$-形式送到 $1$-形式，$\\delta$ 把它拉回来，两次合起来给出本征值。',
          formula: '\\Delta_H=d\\delta+\\delta d',
        });
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
