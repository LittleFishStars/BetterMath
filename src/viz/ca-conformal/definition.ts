/**
 * 保角映射
 *
 * 一句话：解析且 $f'(z_0)\ne 0$，夹角就被原样搬过去。
 *
 * 第一节演 $z^2$：网格先被弯成抛物线族，交点处的直角仍然是直角 ——
 * 除了原点，那里 $f'=0$，角被翻成两倍。
 * 第二节把 $e^z$ 摆出来做对照：竖线映成圆、横线映成射线，处处保角；
 * 交点可以拖，读数一直在 90°。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { C } from '../ca-mobius/math';
import { absC, cplx, sub } from '../ca-mobius/math';
import {
  angleMultiplier,
  byKey,
  derivativeInfo,
  gridAngles,
  gridImages,
  mapCurve,
  type Fn,
} from './math';

const TIMER_A = timing([4.8, 4.4, 4.4]);

const toPoints = (points: readonly C[]): Array<readonly [number, number]> =>
  points.map((p) => [p.re, p.im] as const);

/** 把带 null 断点的点列画成若干段折线 */
function polyline(
  plot: Plot,
  points: readonly (C | null)[],
  color: string,
  width: number,
  dash?: string,
): void {
  let run: C[] = [];
  const flush = (): void => {
    if (run.length >= 2) plot.curve(toPoints(run), { color, width, ...(dash ? { dash } : {}) });
    run = [];
  };
  for (const p of points) {
    if (p) run.push(p);
    else flush();
  }
  flush();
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

const GRID_XS = [-1.6, -0.8, 0, 0.8, 1.6];
const GRID_YS = [-1.6, -0.8, 0, 0.8, 1.6];

export function createViz() {
  // ── 第一节：$z^2$ 三幕 ──────────────────────────────────
  let plotA: Plot | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const fn = byKey('square');
    plot.clear();
    plot.axes({ xLabel: 'z', yLabel: 'i', grid: false, labels: false, arrows: true });

    // 第一幕：网格被弯成抛物线族
    const appear = index === 0 ? smoothstep(0, 0.5, local) : 1;
    for (const x of GRID_XS) {
      plot.segment([x, -2], [x, 2], {
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '4 5',
        opacity: 0.8 * appear,
      });
    }
    for (const y of GRID_YS) {
      plot.segment([-2, y], [2, y], {
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '4 5',
        opacity: 0.8 * appear,
      });
    }

    // 第二幕：网格的像
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0, 0.5, local) : 1;
      const { verticals, horizontals } = gridImages(fn, GRID_XS, GRID_YS, -1.8, 1.8);
      for (const curve of verticals) {
        polyline(plot, curve, 'var(--bm-accent)', 1.6 * fade + 0.4);
      }
      for (const curve of horizontals) {
        polyline(plot, curve, 'var(--bm-chart-line)', 1.6 * fade + 0.4);
      }
    }

    // 第三幕：交点处看夹角 —— 原点处角翻倍
    if (index >= 2) {
      const fade = smoothstep(0, 0.4, local);
      const p = cplx(0.8, 0.8);
      const w = fn.f(p);
      plot.dot(p.re, p.im, { r: 4.5, fill: 'var(--bm-chart-dot)' });
      if (absC(w) < 3.4) plot.dot(w.re, w.im, { r: 4.5, fill: 'var(--bm-accent)' });

      // 两条过 p 的网格线（实线，强调）与其像
      const vLine = Array.from({ length: 41 }, (_, i) => cplx(p.re, -1.6 + (3.2 * i) / 40));
      const hLine = Array.from({ length: 41 }, (_, i) => cplx(-1.6 + (3.2 * i) / 40, p.im));
      polyline(plot, vLine, 'var(--bm-chart-line)', 2.2);
      polyline(plot, hLine, 'var(--bm-chart-line)', 2.2);
      polyline(plot, mapCurve(fn, vLine), 'var(--bm-accent)', 2.2 * fade + 0.3);
      polyline(plot, mapCurve(fn, hLine), 'var(--bm-accent)', 2.2 * fade + 0.3);

      // 原点：角被翻成两倍
      plot.circle(0, 0, 5, {
        fill: 'var(--bm-bg-canvas)',
        stroke: 'var(--bm-status-warning)',
        width: 1.8,
      });
      plot.text(0.16, -0.28, 'f′ = 0，角 ×2', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-status-warning)',
      });
    }

    plot.text(-2.15, 1.85, 'z 平面', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
  };

  // ── 第二节：拖交点，$z^2$ / $e^z$ 对照 ───────────────────
  let plotB: Plot | null = null;
  let plotC: Plot | null = null;
  let dragging = false;
  let point: C = cplx(0.7, 0.6);
  let active: Fn = byKey('square');
  const readAngle = { node: null as ReturnType<typeof readout> | null };
  const readScale = { node: null as ReturnType<typeof readout> | null };
  const readDeriv = { node: null as ReturnType<typeof readout> | null };

  const unproject = (svg: SVGSVGElement, plot: Plot, clientX: number, clientY: number): C => {
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / (rect.width || 1)) * plot.width;
    const py = ((clientY - rect.top) / (rect.height || 1)) * plot.height;
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;
    // padding 与构造时一致：[22, 24, 36, 40]
    const [top, right, bottom, left] = [22, 24, 36, 40];
    return cplx(
      x0 + ((px - left) / (plot.width - right - left)) * (x1 - x0),
      y1 - ((py - top) / (plot.height - bottom - top)) * (y1 - y0),
    );
  };

  const drawB = (): void => {
    const left = plotB;
    const right = plotC;
    if (!left || !right) return;
    const fn = active;

    left.clear();
    left.axes({ xLabel: 'z', yLabel: 'i', grid: false, labels: false, arrows: true });
    right.clear();
    right.axes({ xLabel: 'w', yLabel: 'i', grid: false, labels: false, arrows: true });

    // 网格与其像
    const { verticals, horizontals } = gridImages(fn, GRID_XS, GRID_YS, -1.8, 1.8);
    for (const curve of verticals) {
      polyline(left, curve, 'var(--bm-chart-outline)', 1.1, '4 5');
      polyline(right, curve, 'var(--bm-accent)', 1.4);
    }
    for (const curve of horizontals) {
      polyline(left, curve, 'var(--bm-chart-outline)', 1.1, '4 5');
      polyline(right, curve, 'var(--bm-chart-line)', 1.4);
    }

    // 交点
    const p = point;
    const w = fn.f(p);
    left.dot(p.re, p.im, { r: 6.5, fill: 'var(--bm-accent)' });
    if (Number.isFinite(w.re) && absC(w) < 3.6) {
      right.dot(w.re, w.im, { r: 6, fill: 'var(--bm-chart-dot)' });
    }

    // 交点处的两条切向：原像 → 像
    const d = fn.df(p);
    const v1 = cplx(1, 0);
    const v2 = cplx(0, 1);
    left.arrow([p.re, p.im], [p.re + v1.re * 0.5, p.im + v1.im * 0.5], {
      color: 'var(--bm-chart-line)',
      width: 1.6,
      head: 7,
    });
    left.arrow([p.re, p.im], [p.re + v2.re * 0.5, p.im + v2.im * 0.5], {
      color: 'var(--bm-chart-line)',
      width: 1.6,
      head: 7,
    });
    if (Number.isFinite(w.re) && absC(w) < 3.6) {
      const len = Math.min(0.9, absC(d) * 0.55) || 0.2;
      const ux = (d.re * v1.re - d.im * v1.im) / (absC(d) || 1);
      const uy = (d.re * v1.im + d.im * v1.re) / (absC(d) || 1);
      const qx = (d.re * v2.re - d.im * v2.im) / (absC(d) || 1);
      const qy = (d.re * v2.im + d.im * v2.re) / (absC(d) || 1);
      right.arrow([w.re, w.im], [w.re + ux * len, w.im + uy * len], {
        color: 'var(--bm-accent)',
        width: 1.6,
        head: 7,
      });
      right.arrow([w.re, w.im], [w.re + qx * len, w.im + qy * len], {
        color: 'var(--bm-accent)',
        width: 1.6,
        head: 7,
      });
    }

    // 读数
    const angles = gridAngles(fn, p);
    const info = derivativeInfo(fn, p);
    const mult = angleMultiplier(fn, p);
    readAngle.node?.set(`${((angles.before * 180) / Math.PI).toFixed(0)}° → ${((angles.after * 180) / Math.PI).toFixed(0)}°`);
    readScale.node?.set(`|f′| = ${info.modulus.toFixed(2)}`);
    readDeriv.node?.set(
      `${info.modulus.toFixed(2)} · 角度 ×${mult}${absC(d) < 1e-6 ? '（退化）' : ''}`,
    );
  };

  const attach = (svg: SVGSVGElement, plot: Plot): void => {
    const pick = (evt: PointerEvent): boolean => {
      const world = unproject(svg, plot, evt.clientX, evt.clientY);
      return absC(sub(point, world)) < 0.45;
    };
    svg.addEventListener('pointerdown', (evt) => {
      if (!pick(evt)) return;
      dragging = true;
      svg.setPointerCapture(evt.pointerId);
    });
    svg.addEventListener('pointermove', (evt) => {
      if (!dragging) return;
      const world = unproject(svg, plot, evt.clientX, evt.clientY);
      point = cplx(
        Math.max(-1.5, Math.min(1.5, world.re)),
        Math.max(-1.5, Math.min(1.5, world.im)),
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
    svg.style.cursor = 'crosshair';
  };

  return lesson(
    {
      title: '角没变，形状变了',
      intro: '$z^2$ 把直线弯成抛物线，可交点上那个直角还在 —— 这就是保角。',
      seconds: [4.8, 4.4, 4.4],
      captions: [
        '平面上的正交网格，先看一眼原样。',
        '$z^2$ 把每条网格线都弯成抛物线：形状大变，交点仍是直角。',
        '只有原点例外：$f\'=0$，那里的角被翻成两倍。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        const [left] = splitHost(host);
        plotA = new Plot(left, {
          width: 640,
          height: 460,
          xDomain: [-2.3, 2.3],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [26, 30, 40, 44],
        });
        drawA(0);
      },
      mountPanel(host) {
        hint(host, '$f$ 在 $z_0$ 解析且 $f\'(z_0)\\ne 0$，就在 $z_0$ 保角。');
        card(host, {
          title: '为什么保角',
          body: '$f\'(z_0)=|f\'|e^{i\\varphi}$ 是一次「旋转 + 伸缩」。两条方向的夹角与 $\\varphi$ 无关，所以原样搬过去。',
          formula: 'f\'(z_0)=\\left|f\'(z_0)\\right|e^{i\\varphi}',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '拖一个交点试试',
      intro: '把交点拖到别处：$z^2$ 一直保角，$e^z$ 也一直保角 —— 只有 $z^2$ 在原点会失灵。',
      seconds: [],
      captions: ['拖动左图的点，看两边的夹角读数。'],
      columns: 1,
      mountFigure(host) {
        const [left, right] = splitHost(host);
        const pad: readonly [number, number, number, number] = [22, 24, 36, 40];
        plotB = new Plot(left, {
          width: 340,
          height: 340,
          xDomain: [-2.2, 2.2],
          yDomain: [-2.2, 2.2],
          equal: true,
          padding: pad,
        });
        plotC = new Plot(right, {
          width: 340,
          height: 340,
          xDomain: [-2.2, 2.2],
          yDomain: [-2.2, 2.2],
          equal: true,
          padding: pad,
        });
        attach(plotB.svg, plotB);
        drawB();
      },
      mountPanel(host) {
        readAngle.node = readout(host, { label: '夹角：原像 → 像' });
        readScale.node = readout(host, { label: '局部伸缩' });
        readDeriv.node = readout(host, { label: '导数' });
        hint(host, '交点拖到原点附近时，$z^2$ 的夹角会翻倍；$e^z$ 处处不翻。');
        card(host, {
          title: '两类函数',
          body: '$z^2$ 在 $0$ 处导数消失，那里把角翻倍；$e^z$ 导数处处非零，整平面保角。',
        });
        slider(host, {
          label: '切换函数（0 = z²，1 = eᶻ）',
          min: 0,
          max: 1,
          step: 1,
          value: 0,
          format: (v) => (v < 0.5 ? 'z²' : 'eᶻ'),
          onInput(value) {
            active = byKey(value < 0.5 ? 'square' : 'exp');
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
