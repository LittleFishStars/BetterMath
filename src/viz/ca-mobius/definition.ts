/**
 * 分式线性变换
 *
 * 一句话：$w=\dfrac{az+b}{cz+d}$ 把广义圆映成广义圆，把夹角原样搬过去。
 *
 * 第一节用 $w=(z-1)/(z+1)$ 演三幕：实轴这条「半径无穷的圆」缩成单位圆、
 * 一族同心圆的像仍是圆、两条相交曲线的夹角一寸不变。
 * 第二节交给用户拖三个点：三点与它们的像唯一确定一个变换，右边的圆族跟着变。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { C } from './math';
import {
  absC,
  angleBetween,
  add,
  applyMobius,
  cplx,
  conformalCheck,
  det,
  fmtC,
  halfPlaneToDisk,
  imageOfCircle,
  mapPoints,
  mobiusFromTriples,
  sampleCircle,
  sampleLine,
  scaleC,
  sub,
  type GenCircle,
  type Mobius,
} from './math';

const TIMER_A = timing([4.6, 4.4, 4.2]);

/** 屏幕坐标 → 世界坐标（拖拽用） */
function makeUnproject(
  plot: Plot,
  width: number,
  height: number,
  pad: readonly [number, number, number, number],
) {
  const [top, right, bottom, left] = pad;
  return (clientX: number, clientY: number, rect: DOMRect): C => {
    const px = ((clientX - rect.left) / (rect.width || 1)) * width;
    const py = ((clientY - rect.top) / (rect.height || 1)) * height;
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;
    return cplx(
      x0 + ((px - left) / (width - right - left)) * (x1 - x0),
      y1 - ((py - top) / (height - bottom - top)) * (y1 - y0),
    );
  };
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

/** C[] → Plot 需要的 [x, y] 点列 */
const toPoints = (points: readonly C[]): Array<readonly [number, number]> =>
  points.map((p) => [p.re, p.im] as const);

/** 广义圆 → 折线点 */
function outlineOf(shape: GenCircle, extent = 8): C[] {
  return shape.kind === 'circle'
    ? sampleCircle(shape.center, shape.radius, 160)
    : sampleLine(shape.through, shape.dir, extent, 80);
}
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
  };
  for (const p of points) {
    if (p) run.push(p);
    else flush();
  }
  flush();
}

export function createViz() {
  // ── 第一节：$w=(z-1)/(z+1)$ 三幕 ──────────────────────────
  let plotA: Plot | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const m = halfPlaneToDisk;
    plot.clear();
    plot.axes({ xLabel: 'z', yLabel: 'i', grid: false, labels: false, arrows: true });

    // 第一幕：实轴 → 单位圆
    const realAxis = sampleLine(cplx(0), cplx(1), 5.2, 120);
    polyline(plot, realAxis, 'var(--bm-chart-line)', 2.6);
    polyline(
      plot,
      mapPoints(m, realAxis),
      'var(--bm-accent)',
      2.4 + 0.8 * (index === 0 ? smoothstep(0, 0.5, local) : 1),
      index === 0 ? '7 6' : undefined,
    );
    if (index === 0) {
      // 对应点之间的虚线：同一个对象被搬过去
      for (const x of [0, 1, -1, 2.5]) {
        const w = applyMobius(m, cplx(x));
        if (absC(w) > 5) continue;
        plot.segment([x, 0], [w.re, w.im], {
          color: 'var(--bm-chart-outline)',
          width: 1,
          dash: '2 5',
          opacity: 0.35 + 0.5 * smoothstep(0.2, 0.9, local),
        });
      }
    }

    // 第二幕：一族同心圆 → 一族圆
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0, 0.45, local) : 1;
      for (const r of [0.6, 1.2, 1.9, 2.6]) {
        const src = sampleCircle(cplx(0.2, 0), r, 140);
        polyline(plot, src, 'var(--bm-chart-outline)', 1.5);
        polyline(plot, mapPoints(m, src), 'var(--bm-accent)', 1.2 + 1.2 * fade);
      }
    }

    // 第三幕：保角 —— 两条相交曲线，夹角不变
    if (index === 2) {
      const fade = smoothstep(0, 0.4, local);
      const p = cplx(0.6, 0.9);
      const w = applyMobius(m, p);
      const dir = cplx(Math.cos(0.5), Math.sin(0.5));
      const line = sampleLine(p, dir, 3.0, 60);
      const circ = sampleCircle(p, 1.05, 120);
      polyline(plot, line, 'var(--bm-chart-line)', 2.2);
      polyline(plot, circ, 'var(--bm-chart-outline)', 2, '6 5');
      plot.dot(p.re, p.im, { r: 4.5, fill: 'var(--bm-chart-dot)' });

      polyline(plot, mapPoints(m, line), 'var(--bm-accent)', 2.4 * fade + 0.3);
      polyline(plot, mapPoints(m, circ), 'var(--bm-accent)', 2 * fade + 0.3, '6 5');
      if (absC(w) < 5) plot.dot(w.re, w.im, { r: 4.5, fill: 'var(--bm-accent)' });

      // 两条切向：原像与像各画一组，方向一一对应
      const v1 = dir;
      const v2 = cplx(0, 1);
      plot.arrow([p.re, p.im], [p.re + v1.re * 0.75, p.im + v1.im * 0.75], {
        color: 'var(--bm-chart-line)',
        width: 1.6,
        head: 7,
      });
      plot.arrow([p.re, p.im], [p.re + v2.re * 0.75, p.im + v2.im * 0.75], {
        color: 'var(--bm-chart-line)',
        width: 1.6,
        head: 7,
      });
      if (absC(w) < 5) {
        const a1 = add(w, scaleC(v1, 0.32));
        const a2 = add(w, scaleC(v2, 0.32));
        plot.arrow([w.re, w.im], [a1.re, a1.im], { color: 'var(--bm-accent)', width: 1.6, head: 7 });
        plot.arrow([w.re, w.im], [a2.re, a2.im], { color: 'var(--bm-accent)', width: 1.6, head: 7 });
      }
    }

    plot.text(-2.35, 1.95, 'z 平面', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
  };

  // ── 第二节：拖三点定变换 ────────────────────────────────
  let plotB: Plot | null = null;
  let plotC: Plot | null = null;
  let dragging: number | null = null;
  const srcPoints: C[] = [cplx(-1.6, -0.6), cplx(-0.4, 1.2), cplx(0.9, 0.2)];
  const dstPoints: C[] = [cplx(-0.9, -0.4), cplx(0.5, 0.8), cplx(0.6, -0.5)];
  const readABCD = { node: null as ReturnType<typeof readout> | null };
  const readAngle = { node: null as ReturnType<typeof readout> | null };
  const readDet = { node: null as ReturnType<typeof readout> | null };

  const currentMobius = (): Mobius =>
    mobiusFromTriples(
      srcPoints[0],
      srcPoints[1],
      srcPoints[2],
      dstPoints[0],
      dstPoints[1],
      dstPoints[2],
    );

  const drawB = (): void => {
    const left = plotB;
    const right = plotC;
    if (!left || !right) return;
    const m = currentMobius();

    left.clear();
    left.axes({ xLabel: 'z', yLabel: 'i', labels: false, arrows: true });
    right.clear();
    right.axes({ xLabel: 'w', yLabel: 'i', labels: false, arrows: true });

    // 左：一族同心圆；右：它们的像
    for (const r of [0.7, 1.3, 2.0]) {
      left.curve(toPoints(sampleCircle(cplx(0, 0), r, 120)), {
        color: 'var(--bm-chart-outline)',
        width: 1.5,
        dash: '5 5',
      });
      const img = imageOfCircle(m, cplx(0, 0), r);
      if (!img) continue;
      const pts = outlineOf(img).filter((p) => absC(p) < 5.5);
      if (pts.length > 2) right.curve(toPoints(pts), { color: 'var(--bm-accent)', width: 1.8 });
    }
    // 实轴、虚轴也是广义圆，一起搬过去
    for (const axis of [sampleLine(cplx(0), cplx(1), 5, 100), sampleLine(cplx(0), cplx(0, 1), 5, 100)]) {
      polyline(right, mapPoints(m, axis), 'var(--bm-chart-line)', 1.5, '4 5');
    }

    // 三个控制点及其像
    for (let i = 0; i < 3; i += 1) {
      const p = srcPoints[i];
      left.dot(p.re, p.im, { r: 7, fill: 'var(--bm-accent)' });
      left.text(p.re, p.im + 0.32, `z${['₁', '₂', '₃'][i]}`, {
        size: 12,
        color: 'var(--bm-fg-strong)',
        anchor: 'middle',
      });
      const w = applyMobius(m, p);
      if (Number.isFinite(w.re) && absC(w) < 5.5) {
        right.dot(w.re, w.im, { r: 6, fill: 'var(--bm-chart-dot)' });
        right.text(w.re, w.im + 0.32, `w${['₁', '₂', '₃'][i]}`, {
          size: 12,
          color: 'var(--bm-fg-muted)',
          anchor: 'middle',
        });
      }
    }

    readABCD.node?.set(`${fmtC(m.a)} / ${fmtC(m.b)} / ${fmtC(m.c)} / ${fmtC(m.d)}`);
    const v1 = sub(srcPoints[1], srcPoints[0]);
    const v2 = sub(srcPoints[2], srcPoints[0]);
    const check = conformalCheck(m, srcPoints[0], v1, v2);
    readAngle.node?.set(
      `${((angleBetween(v1, v2) * 180) / Math.PI).toFixed(1)}° → ${((check.after * 180) / Math.PI).toFixed(1)}°`,
    );
    readDet.node?.set(fmtC(det(m)));
  };

  const attachDrag = (
    svg: SVGSVGElement,
    plot: Plot,
    width: number,
    height: number,
    pad: readonly [number, number, number, number],
  ): void => {
    const unproject = makeUnproject(plot, width, height, pad);
    const pick = (evt: PointerEvent): number | null => {
      const rect = svg.getBoundingClientRect();
      const world = unproject(evt.clientX, evt.clientY, rect);
      let best: number | null = null;
      let bestDist = 0.42;
      for (let i = 0; i < 3; i += 1) {
        const d = absC(sub(srcPoints[i], world));
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    };
    svg.addEventListener('pointerdown', (evt) => {
      dragging = pick(evt);
      if (dragging !== null) svg.setPointerCapture(evt.pointerId);
    });
    svg.addEventListener('pointermove', (evt) => {
      if (dragging === null) return;
      const rect = svg.getBoundingClientRect();
      const world = unproject(evt.clientX, evt.clientY, rect);
      srcPoints[dragging] = cplx(
        Math.max(-2.2, Math.min(2.2, world.re)),
        Math.max(-2.2, Math.min(2.2, world.im)),
      );
      drawB();
    });
    const stop = (evt: PointerEvent): void => {
      if (dragging !== null) {
        try {
          svg.releasePointerCapture(evt.pointerId);
        } catch {
          /* 指针已释放 */
        }
      }
      dragging = null;
    };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
    svg.style.touchAction = 'none';
    svg.style.cursor = 'grab';
  };

  return lesson(
    {
      title: '圆还是圆',
      intro: '一个分式线性变换能把直线拉成圆 —— 它搬动的是整个「广义圆」的世界。',
      seconds: [4.6, 4.4, 4.2],
      captions: [
        '实轴是一条半径无穷的圆，$w=\\dfrac{z-1}{z+1}$ 把它收成单位圆。',
        '同心圆的像仍是一族圆：圆映圆，这是分式线性变换的看家本领。',
        '两条曲线在交点处的夹角，被原样搬到像上 —— 保角。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        const [left] = splitHost(host);
        plotA = new Plot(left, {
          width: 640,
          height: 460,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.2, 2.2],
          equal: true,
          padding: [26, 30, 40, 44],
        });
        drawA(0);
      },
      mountPanel(host) {
        hint(
          host,
          '$w=\\dfrac{az+b}{cz+d}$，$ad-bc\\ne 0$。分子分母都是一次的，所以它把圆和直线混成一体。',
        );
        card(host, {
          title: '广义圆',
          body: '圆和直线合起来叫广义圆。分式线性变换把广义圆映成广义圆，$\\infty$ 只是其中一个点。',
          formula: 'w=\\frac{az+b}{cz+d}',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '三点定一个变换',
      intro: '给定三个点和它们的像，变换就唯一确定了 —— 拖一拖，看圆族怎么跟着走。',
      seconds: [],
      captions: ['拖动左边三个点，右边是它们唯一确定的像。'],
      columns: 1,
      mountFigure(host) {
        const [left, right] = splitHost(host);
        const pad: readonly [number, number, number, number] = [22, 24, 36, 40];
        plotB = new Plot(left, {
          width: 340,
          height: 340,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          equal: true,
          padding: pad,
        });
        plotC = new Plot(right, {
          width: 340,
          height: 340,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          equal: true,
          padding: pad,
        });
        attachDrag(plotB.svg, plotB, 340, 340, pad);
        drawB();
      },
      mountPanel(host) {
        readABCD.node = readout(host, { label: 'a / b / c / d' });
        readDet.node = readout(host, { label: 'ad − bc' });
        readAngle.node = readout(host, { label: '夹角：原像 → 像' });
        hint(host, '三点不重合时圆族会整体变形，但夹角读数始终不变。');
        card(host, {
          title: '为什么唯一',
          body: '交比在分式线性变换下不变。固定三个点就定死交比，也就定死了变换本身。',
          formula:
            '\\frac{(w-w_1)(w_2-w_3)}{(w-w_3)(w_2-w_1)}=\\frac{(z-z_1)(z_2-z_3)}{(z-z_3)(z_2-z_1)}',
        });
        slider(host, {
          label: '像点尺度',
          min: 0.4,
          max: 1.8,
          step: 0.05,
          value: 1,
          format: (v) => v.toFixed(2),
          onInput(value) {
            dstPoints[0] = cplx(-0.9 * value, -0.4 * value);
            dstPoints[1] = cplx(0.5 * value, 0.8 * value);
            dstPoints[2] = cplx(0.6 * value, -0.5 * value);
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

