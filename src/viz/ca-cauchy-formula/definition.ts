/**
 * Cauchy 积分公式
 *
 * 一句话：$f(a)=\dfrac{1}{2\pi i}\oint_C\dfrac{f(z)}{z-a}\,dz$ —— 内部的值由边界决定。
 *
 * 第一节演「围道上的点按 $1/|z-a|$ 投票」：越靠近 $a$ 的点权重越大，
 * 加权平均恰好收敛到 $f(a)$。第二节交给用户拖 $a$：
 * 拖到围道外，积分立刻塌成 0。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { C } from '../ca-mobius/math';
import { absC, cplx, sub } from '../ca-mobius/math';
import {
  byKey,
  cauchyIntegral,
  clampInside,
  contourSamples,
  fmtComplex,
  formulaValue,
  inside,
  onContour,
  weightedAverage,
  type Contour,
  type Fn,
} from './math';

const TIMER_A = timing([4.6, 4.6, 4.4]);

/** 把点列画成折线 */
function polyline(
  plot: Plot,
  points: readonly C[],
  color: string,
  width: number,
  dash?: string,
): void {
  const run = points.map((p) => [p.re, p.im] as const);
  if (run.length >= 2) plot.curve(run, { color, width, ...(dash ? { dash } : {}) });
}

/** 左右两栏（窄屏自动折成上下） */
function splitHost(host: HTMLElement): [HTMLElement, HTMLElement] {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexWrap = 'wrap';
  wrap.style.gap = 'var(--bm-space-3)';
  wrap.style.alignItems = 'flex-start';
  const make = (): HTMLElement => {
    const box = document.createElement('div');
    box.style.flex = '1 1 240px';
    box.style.minWidth = '0';
    wrap.append(box);
    return box;
  };
  const left = make();
  const right = make();
  host.append(wrap);
  return [left, right];
}

export function createViz() {
  // ── 第一节：边界投票 ────────────────────────────────────
  let plotA: Plot | null = null;
  const readVote = { node: null as ReturnType<typeof readout> | null };
  const readTrue = { node: null as ReturnType<typeof readout> | null };

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const fn = byKey('poly');
    const contour: Contour = { center: cplx(0), radius: 1.5 };
    const a = cplx(0.45, 0.35);
    plot.clear();
    plot.axes({ xLabel: 'Re z', yLabel: 'Im z', grid: false, labels: false, arrows: true });

    polyline(plot, contourSamples(contour, 200), 'var(--bm-chart-line)', 2.6);
    plot.dot(a.re, a.im, { r: 6, fill: 'var(--bm-chart-dot)' });
    plot.text(a.re + 0.12, a.im + 0.2, 'a', { anchor: 'start', size: 13, color: 'var(--bm-fg-strong)' });

    // 权重：把圆周按 1/|z−a| 加粗
    const samples = 72;
    const weights: number[] = [];
    for (let i = 0; i < samples; i += 1) {
      const z = onContour(contour, (i / samples) * Math.PI * 2);
      weights.push(1 / Math.max(0.08, absC(sub(z, a))));
    }
    const maxW = Math.max(...weights);
    const fade = index === 0 ? smoothstep(0, 0.55, local) : 1;
    for (let i = 0; i < samples; i += 1) {
      const z0 = onContour(contour, (i / samples) * Math.PI * 2);
      const z1 = onContour(contour, ((i + 1) / samples) * Math.PI * 2);
      const w = weights[i] / maxW;
      plot.segment([z0.re, z0.im], [z1.re, z1.im], {
        color: 'var(--bm-accent)',
        width: 0.8 + 5.2 * w,
        opacity: 0.25 + 0.65 * w * fade,
      });
    }
    // 加权方向：从 a 指向各点的细线（只画最强的几条）
    if (index >= 1) {
      const strong = weights
        .map((w, i) => ({ w, i }))
        .sort((p, q) => q.w - p.w)
        .slice(0, 6);
      for (const { i } of strong) {
        const z = onContour(contour, (i / samples) * Math.PI * 2);
        plot.segment([a.re, a.im], [z.re, z.im], {
          color: 'var(--bm-chart-outline)',
          width: 1,
          dash: '3 4',
          opacity: 0.45 * smoothstep(0, 0.5, local),
        });
      }
    }

    // 第三幕：加权平均落到 f(a)
    if (index >= 2) {
      const avg = weightedAverage(contour, fn, a);
      if (Number.isFinite(avg.re) && absC(avg) < 4) {
        plot.dot(avg.re, avg.im, { r: 5, fill: 'var(--bm-accent)' });
      }
      readVote.node?.set(fmtComplex(avg));
      readTrue.node?.set(fmtComplex(fn.f(a)));
    } else {
      readVote.node?.set('—');
      readTrue.node?.set(fmtComplex(fn.f(a)));
    }

    plot.text(-2.2, 2.0, '围道 C', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
  };

  // ── 第二节：拖 a ───────────────────────────────────────
  let plotB: Plot | null = null;
  let dragging = false;
  let a: C = cplx(0.4, 0.3);
  let active: Fn = byKey('poly');
  const contour: Contour = { center: cplx(0), radius: 1.5 };
  const readIntegral = { node: null as ReturnType<typeof readout> | null };
  const readFormula = { node: null as ReturnType<typeof readout> | null };
  const readState = { node: null as ReturnType<typeof readout> | null };

  const unproject = (svg: SVGSVGElement, plot: Plot, clientX: number, clientY: number): C => {
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / (rect.width || 1)) * plot.width;
    const py = ((clientY - rect.top) / (rect.height || 1)) * plot.height;
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;
    const [top, right, bottom, left] = [22, 24, 36, 40];
    return cplx(
      x0 + ((px - left) / (plot.width - right - left)) * (x1 - x0),
      y1 - ((py - top) / (plot.height - bottom - top)) * (y1 - y0),
    );
  };

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const fn = active;
    plot.clear();
    plot.axes({ xLabel: 'Re z', yLabel: 'Im z', labels: false, arrows: true });

    polyline(plot, contourSamples(contour, 200), 'var(--bm-chart-line)', 2.6);
    const isInside = inside(contour, a);
    plot.dot(a.re, a.im, {
      r: 7,
      fill: isInside ? 'var(--bm-accent)' : 'var(--bm-bg-canvas)',
      ...(isInside ? {} : { stroke: 'var(--bm-accent)' }),
    });
    plot.text(a.re + 0.14, a.im + 0.22, 'a', {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-strong)',
    });

    const value = cauchyIntegral(contour, fn, a);
    readIntegral.node?.set(fmtComplex(value, 2));
    readFormula.node?.set(fmtComplex(formulaValue(contour, fn, a), 2));
    readState.node?.set(isInside ? 'a 在内部：公式生效' : 'a 在外部：积分为 0');
  };

  const attach = (svg: SVGSVGElement, plot: Plot): void => {
    svg.addEventListener('pointerdown', (evt) => {
      const world = unproject(svg, plot, evt.clientX, evt.clientY);
      if (absC(sub(a, world)) > 0.4) return;
      dragging = true;
      svg.setPointerCapture(evt.pointerId);
    });
    svg.addEventListener('pointermove', (evt) => {
      if (!dragging) return;
      const world = unproject(svg, plot, evt.clientX, evt.clientY);
      // 允许拖出围道，但别拖到画面外
      a = cplx(
        Math.max(-2.0, Math.min(2.0, world.re)),
        Math.max(-1.9, Math.min(1.9, world.im)),
      );
      drawB();
    });
    const stop = (evt: PointerEvent): void => {
      if (dragging) {
        try {
          svg.releasePointerCapture(evt.pointerId);
        } catch {
          /* 已释放 */
        }
      }
      dragging = false;
    };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
    svg.style.touchAction = 'none';
    svg.style.cursor = 'grab';
  };

  return lesson(
    {
      title: '边界替内部说话',
      intro: '围道上的每个点按 $1/|z-a|$ 投票，权重让它们平均成 $f(a)$。',
      seconds: [4.6, 4.6, 4.4],
      captions: [
        '围道上每一点都有一个 $f(z)$，可它们的发言权并不相同。',
        '越靠近 $a$，权重 $1/|z-a|$ 越大 —— 圆心附近的点说了算。',
        '加权平均稳稳落在 $f(a)$：内部的值，边界已经替它定好了。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        const [left] = splitHost(host);
        plotA = new Plot(left, {
          width: 640,
          height: 460,
          xDomain: [-2.2, 2.2],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [26, 30, 40, 44],
        });
        drawA(0);
      },
      mountPanel(host) {
        readVote.node = readout(host, { label: '边界加权平均' });
        readTrue.node = readout(host, { label: 'f(a)' });
        hint(host, '线越粗，权重越大。它们加起来除以总权重，就是 $a$ 处的值。');
        card(host, {
          title: '公式',
          body: '围道内部全纯，内部任一点的值由边界上的积分唯一确定。',
          formula: 'f(a)=\\frac{1}{2\\pi i}\\oint_C\\frac{f(z)}{z-a}\\,dz',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '拖到外面会怎样',
      intro: '把 $a$ 拖出围道：被积函数在圈内全纯了，积分立刻塌成 0。',
      seconds: [],
      captions: ['拖动 a，看积分值怎么变。'],
      columns: 1,
      mountFigure(host) {
        const [left] = splitHost(host);
        plotB = new Plot(left, {
          width: 560,
          height: 460,
          xDomain: [-2.2, 2.2],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [22, 24, 36, 40],
        });
        attach(plotB.svg, plotB);
        drawB();
      },
      mountPanel(host) {
        readIntegral.node = readout(host, { label: '∮ f/(z−a) dz' });
        readFormula.node = readout(host, { label: '公式给出的 f(a)' });
        readState.node = readout(host, { label: '状态' });
        hint(host, '把 $a$ 拖到圆外，两个读数都会归零 —— 公式的前提消失了。');
        card(host, {
          title: '前提',
          body: '$a$ 必须在围道内部。在外部时 $\\dfrac{f(z)}{z-a}$ 全纯，Cauchy 定理直接给出 0。',
        });
        slider(host, {
          label: '函数（0 = z²+1，1 = eᶻ）',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          format: (v) => (v < 0.5 ? 'z²+1' : 'eᶻ'),
          onInput(value) {
            active = byKey(value < 0.5 ? 'poly' : 'exp');
            a = clampInside(contour, a);
            drawB();
          },
        });
        drawB();
      },
      update() {
        /* 无时间轴：交互驱动 */
      },
    },
  );
}
