/**
 * 线性回归与最小二乘 —— 可视化
 *
 * 一句话：散点给不出唯一答案，得先规定「怎样才算贴得近」——
 * 竖着量的残差平方和最小，就是最小二乘，解是 $\hat\beta=(X^{\mathsf T}X)^{-1}X^{\mathsf T}y$。
 *
 * 第一节（三幕）：
 *   幕 0 一条明显不对的直线，残差是竖线；
 *   幕 1 残差平方和随斜率变化，是一条 U 形曲线，最低点在最小二乘解；
 *   幕 2 直线连截距一起滑到最佳位置，残差平方和归零附近。
 * 第二节：读者拖截距/斜率、拖数据点，或者让正规方程自己解，读数实时跟。
 */
import { clamp, clamp01, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider, toggle } from '../kit/panel';
import {
  fitLine,
  predict,
  residuals,
  residualSquares,
  rSquared,
  type Line,
  type Point,
} from './math';

/** 六个散点（x 不均匀，避免斜率与截距的视觉效果互相抵消） */
const BASE: readonly Point[] = [
  { x: 0.8, y: 1.6 },
  { x: 1.5, y: 2.7 },
  { x: 2.2, y: 2.9 },
  { x: 3.0, y: 4.3 },
  { x: 3.8, y: 4.6 },
  { x: 4.6, y: 5.9 },
];

const BEST = fitLine(BASE); // a ≈ 0.826，b ≈ 1.072，SSE ≈ 0.335

/** 幕 0 的「明显不对」：截距太高、斜率太小 */
const ROUGH: Line = { a: 2.4, b: 0.4 };

const TIMER_A = timing([3.2, 4.6, 3.8]);
const A_ENDS = TIMER_A.ends;

const X_DOMAIN: readonly [number, number] = [-0.4, 5.4];
const Y_DOMAIN: readonly [number, number] = [-0.6, 7.2];

/** 固定的采样点，拖点后重建图形不会因为取样不同而抖动 */
const SAMPLES = BASE.map((p) => ({ ...p }));

/** 斜率扫描范围（幕 1 的 U 形曲线） */
const B_MIN = 0.1;
const B_MAX = 2.4;

/** 把数字写成固定小数，负号用真减号 */
const num = (v: number, d = 2): string => v.toFixed(d).replace('-', '−');

export function createViz() {
  /* ── 第一节：残差 → 平方和 → 最优 ─────────────────────── */

  let plotA: Plot | null = null;
  let readSseA: ReturnType<typeof readout> | null = null;
  let readLineA: ReturnType<typeof readout> | null = null;
  let badgeA: HTMLElement | null = null;

  const drawA = (t: number): void => {
    const p = plotA;
    if (!p) return;
    const { index, local } = phaseOf(t, A_ENDS);

    // 幕 0：粗糙直线；幕 1：斜率在 U 形上滑动；幕 2：截距也归位
    let line: Line;
    if (index === 0) line = ROUGH;
    else if (index === 1) {
      // 固定截距，斜率从大到小一路扫过最佳值：U 形曲线上的点随之滑到底再上去
      const b = B_MAX - (B_MAX - B_MIN) * clamp01(local);
      line = { a: ROUGH.a, b };
    } else {
      const k = clamp01(local);
      line = {
        a: ROUGH.a + (BEST.a - ROUGH.a) * k,
        b: ROUGH.b + (BEST.b - ROUGH.b) * k,
      };
    }

    p.setDomain(X_DOMAIN, Y_DOMAIN);
    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y', grid: true });

    const x0 = X_DOMAIN[0] + 0.2;
    const x1 = X_DOMAIN[1] - 0.2;

    /* 残差竖线：暖色 —— 它们就是要被压小的误差 */
    const res = residuals(SAMPLES, line);
    SAMPLES.forEach((pt, i) => {
      const yHat = predict(line, pt.x);
      p.segment([pt.x, yHat], [pt.x, pt.y], { color: 'var(--bm-chart-gap)', width: 2, opacity: 0.9 });
      // 残差平方的「方块」：边长 |r|，面积就是它贡献的平方和（只在不太大时画）
      const side = Math.min(Math.abs(res[i]), 1.1);
      if (side > 0.04) {
        const dir = res[i] >= 0 ? 1 : -1;
        p.rect(pt.x, yHat, 0.16, dir * side, {
          fill: 'var(--bm-chart-gap)',
          opacity: 0.28,
          rx: 1,
        });
      }
    });

    /* 拟合直线 */
    p.segment([x0, predict(line, x0)], [x1, predict(line, x1)], {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    /* 数据点（画在残差之后，别被竖线盖住） */
    for (const pt of SAMPLES) p.dot(pt.x, pt.y, { r: 5.5, fill: 'var(--bm-chart-dot)' });

    /* 幕 1 的插图：Q(b) 是一条抛物线，标出当前斜率 */
    if (index === 1) {
      const insetW = 210;
      const insetH = 118;
      const ix = p.width - insetW - 40;
      const iy = 64;
      drawQInset(p, ix, iy, insetW, insetH, line.b);
    }

    const sse = residualSquares(SAMPLES, line);
    if (readSseA) readSseA.set(num(sse, 3));
    if (readLineA) readLineA.set(`y = ${num(line.a)} + ${num(line.b)}x`);
    if (badgeA) {
      const best = residualSquares(SAMPLES, BEST);
      const near = sse - best < best * 0.06;
      badgeA.textContent = near ? '已在最小二乘解' : '还没到最小';
      badgeA.className = `kit-badge kit-badge--${near ? 'accent' : 'warm'}`;
    }
  };

  /** 抛物线小图：Q(a 固定, b) 随 b 的变化 */
  const drawQInset = (
    p: Plot,
    ix: number,
    iy: number,
    w: number,
    h: number,
    currentB: number,
  ): void => {
    const aFixed = ROUGH.a;
    const q = (b: number): number => residualSquares(SAMPLES, { a: aFixed, b });
    const qMax = q(B_MAX);
    const bx = (b: number): number => ix + ((b - B_MIN) / (B_MAX - B_MIN)) * w;
    const by = (v: number): number => iy + h - (v / qMax) * h;

    // 底板
    p.root.append(
      elSvg('rect', {
        x: ix - 10,
        y: iy - 10,
        width: w + 20,
        height: h + 26,
        rx: 14,
        fill: 'var(--bm-bg-surface)',
      }),
    );
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 60; i += 1) {
      const b = B_MIN + ((B_MAX - B_MIN) * i) / 60;
      pts.push([b, q(b)]);
    }
    p.root.append(
      elSvg('path', {
        d: pts
          .map(([b, v], i) => `${i === 0 ? 'M' : 'L'} ${bx(b).toFixed(1)} ${by(v).toFixed(1)}`)
          .join(' '),
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      }),
    );
    // 最低点（最小二乘斜率）
    p.root.append(
      elSvg('circle', {
        cx: bx(BEST.b),
        cy: by(q(BEST.b)),
        r: 4,
        fill: 'var(--bm-chart-outline)',
      }),
    );
    // 当前斜率
    const cb = clamp(currentB, B_MIN, B_MAX);
    p.root.append(
      elSvg('line', {
        x1: bx(cb),
        y1: iy - 4,
        x2: bx(cb),
        y2: iy + h,
        stroke: 'var(--bm-accent)',
        'stroke-width': 1.6,
        'stroke-dasharray': '4 4',
      }),
    );
    p.root.append(
      elSvg('circle', {
        cx: bx(cb),
        cy: by(q(cb)),
        r: 5,
        fill: 'var(--bm-chart-dot)',
      }),
    );
    const label = elSvg('text', {
      x: ix,
      y: iy + h + 16,
      'text-anchor': 'start',
      class: 'kit-plot__text',
      'font-size': 12,
      fill: 'var(--bm-fg-muted)',
    });
    label.textContent = '固定 a 时，Q 对 b 是抛物线';
    p.root.append(label);
  };

  /* ── 第二节：自己拖 ───────────────────────────────────── */

  let plotB: Plot | null = null;
  let points: Point[] = BASE.map((p) => ({ ...p }));
  let manual: Line = { a: ROUGH.a, b: ROUGH.b };
  let auto = false;
  let dragging = -1;
  let readSseB: ReturnType<typeof readout> | null = null;
  let readR2: ReturnType<typeof readout> | null = null;
  let readLineB: ReturnType<typeof readout> | null = null;
  let syncSliders: (() => void) | null = null;

  const drawB = (): void => {
    const p = plotB;
    if (!p) return;
    const line = auto ? fitLine(points) : manual;
    if (auto) manual = { ...line };

    p.setDomain(X_DOMAIN, Y_DOMAIN);
    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y', grid: true });

    for (const pt of points) {
      const yHat = predict(line, pt.x);
      p.segment([pt.x, yHat], [pt.x, pt.y], { color: 'var(--bm-chart-gap)', width: 2 });
    }

    const x0 = X_DOMAIN[0] + 0.2;
    const x1 = X_DOMAIN[1] - 0.2;
    p.segment([x0, predict(line, x0)], [x1, predict(line, x1)], {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    for (const pt of points) {
      p.dot(pt.x, pt.y, { r: 6, fill: 'var(--bm-chart-dot)' });
      // 可拖点提示：一个淡色光环
      p.circle(pt.x, pt.y, 10, { stroke: 'var(--bm-brand-a18)', width: 2 });
    }

    if (readSseB) readSseB.set(num(residualSquares(points, line), 3));
    if (readR2) readR2.set(num(rSquared(points, line), 3));
    if (readLineB) readLineB.set(`y = ${num(line.a)} + ${num(line.b)}x`);
  };

  /** 把指针位置换成世界坐标（与绘制共用同一个映射） */
  const worldAt = (p: Plot, event: PointerEvent): [number, number] => {
    const rect = p.svg.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * p.width;
    const py = ((event.clientY - rect.top) / rect.height) * p.height;
    const [x0, x1] = p.xRange;
    const [y0, y1] = p.yRange;
    // 与 Plot 的缺省内边距一致：[30, 36, 46, 56]
    const left = 56;
    const right = p.width - 36;
    const top = 30;
    const bottom = p.height - 46;
    const x = x0 + ((px - left) / (right - left)) * (x1 - x0);
    const y = y1 - ((py - top) / (bottom - top)) * (y1 - y0);
    return [x, y];
  };

  /** 找最近的点（屏幕上 22px 以内算抓住） */
  const pickPoint = (p: Plot, event: PointerEvent): number => {
    const [wx, wy] = worldAt(p, event);
    let best = -1;
    let bestDist = Infinity;
    points.forEach((pt, i) => {
      const d = Math.hypot(pt.x - wx, pt.y - wy);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    const scaleX = (p.width - 92) / (p.xRange[1] - p.xRange[0]);
    return bestDist * scaleX < 26 ? best : -1;
  };

  return lesson(
    {
      title: '残差平方和最小',
      intro: '散点摆在那里，直线可以画无数条 —— 先规定一条「最贴」的标准。',
      seconds: [3.2, 4.6, 3.8],
      captions: [
        '这条线明显不对，每个点离它都有一段竖直距离。',
        '竖线是残差，方块面积是它的平方；平方和随斜率变，是抛物线。',
        '截距与斜率一起归位，残差平方和落到最小。',
      ],
      pauseAtSegments: [1, 2],
      columns: { count: 1, min: 250 },
      mountFigure(host) {
        plotA = new Plot(host, { width: 720, height: 480, xDomain: X_DOMAIN, yDomain: Y_DOMAIN });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '正规方程',
          body: '残差平方和对 $a,b$ 求偏导等于零，得到两个线性方程。',
          formula: '\\hat\\beta=(X^{\\mathsf T}X)^{-1}X^{\\mathsf T}y',
        });
        readLineA = readout(host, { label: '当前直线' });
        readSseA = readout(host, { label: '残差平方和 Q' });
        badgeA = badge(host, 'warm');
        hint(host, '盯住残差平方和 $Q$ 的读数，看它滑到最低（$a\\approx0.83$、$b\\approx1.07$）。');
        drawA(A_ENDS[1]);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '自己拖一条线',
      intro: '滑杆调截距与斜率，或者直接把散点拖走，看最小二乘怎么跟着变。',
      seconds: [],
      captions: ['拖散点或滑杆：残差竖线、平方和与 $R^2$ 同时更新。'],
      columns: { count: 1, min: 250 },
      mountFigure(host) {
        plotB = new Plot(host, { width: 720, height: 480, xDomain: X_DOMAIN, yDomain: Y_DOMAIN });
        const svg = plotB.svg;
        svg.style.touchAction = 'none';
        svg.addEventListener('pointerdown', (event) => {
          const p = plotB;
          if (!p) return;
          const hit = pickPoint(p, event);
          if (hit < 0) return;
          dragging = hit;
          auto = false;
          svg.setPointerCapture(event.pointerId);
          syncSliders?.();
        });
        svg.addEventListener('pointermove', (event) => {
          const p = plotB;
          if (!p || dragging < 0) return;
          const [wx, wy] = worldAt(p, event);
          points[dragging] = {
            x: clamp(wx, X_DOMAIN[0] + 0.15, X_DOMAIN[1] - 0.15),
            y: clamp(wy, Y_DOMAIN[0] + 0.2, Y_DOMAIN[1] - 0.2),
          };
          // 手动模式下直线不动，残差自己变；读者能看见「点跑了，线没跟上」
          drawB();
        });
        const release = (): void => {
          if (dragging < 0) return;
          dragging = -1;
          syncSliders?.();
        };
        svg.addEventListener('pointerup', release);
        svg.addEventListener('pointercancel', release);
        drawB();
      },
      mountPanel(host) {
        const aSlider = slider(host, {
          label: '截距 a', min: -1, max: 4, step: 0.05, value: manual.a,
          format: (v) => num(v),
          onInput(value) {
            auto = false;
            manual = { a: value, b: manual.b };
            drawB();
          },
        });
        const bSlider = slider(host, {
          label: '斜率 b', min: -0.2, max: 2.6, step: 0.02, value: manual.b,
          format: (v) => num(v),
          onInput(value) {
            auto = false;
            manual = { a: manual.a, b: value };
            drawB();
          },
        });
        const fitToggle = toggle(host, {
          label: '自动最小二乘',
          value: auto,
          onChange(value) {
            auto = value;
            drawB();
          },
        });
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'kit-toggle';
        resetBtn.textContent = '散点复位';
        resetBtn.addEventListener('click', () => {
          points = BASE.map((p) => ({ ...p }));
          manual = { ...BEST };
          auto = false;
          fitToggle.set(false);
          aSlider.set(manual.a);
          bSlider.set(manual.b);
          drawB();
        });
        host.append(resetBtn);

        readLineB = readout(host, { label: '当前直线' });
        readSseB = readout(host, { label: '残差平方和 Q' });
        readR2 = readout(host, { label: 'R²' });
        syncSliders = () => {
          const line = auto ? fitLine(points) : manual;
          aSlider.set(line.a);
          bSlider.set(line.b);
          fitToggle.set(auto);
          drawB();
        };
        hint(host, '拖点时光环会提示可抓的位置；点复位回到初始数据。');
        syncSliders();
      },
      update() {
        // 无时间轴：只靠控件与拖拽重绘
      },
    },
  );
}

/** 建一个 SVG 节点（只在本页插图里用，避免动共享模块） */
function elSvg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}
