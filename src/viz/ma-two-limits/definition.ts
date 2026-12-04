/**
 * 两个重要极限
 *
 * ① 单位圆里，三块面积夹出 sin x / x：三角形 < 扇形 < 切线三角形。
 * ② 复利次数 n 越大，(1+1/n)^n 越贴近 e = 2.718281828…
 *
 */
import { fmt, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { E, compound, compoundUpper, squeezeAt } from './math';

const CX = 208;
const CY = 252;
const R = 132;

const G_X0 = 430;
const G_X1 = 690;
const G_Y0 = 382;
const G_Y1 = 78;
const G_XMAX = 1.2;
const G_YMIN = 0.8;
const G_YMAX = 1.06;

const gx = (x: number): number => G_X0 + (x / G_XMAX) * (G_X1 - G_X0);
const gy = (y: number): number => G_Y0 - ((y - G_YMIN) / (G_YMAX - G_YMIN)) * (G_Y0 - G_Y1);

function label(x: number, y: number, text: string, opts: { anchor?: 'start' | 'middle' | 'end'; size?: number; fill?: string; italic?: boolean } = {}): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': opts.anchor ?? 'middle',
    'font-size': opts.size ?? 12,
    fill: opts.fill ?? 'var(--bm-fg-default)',
    'font-family': 'var(--bm-font-sans)',
  });
  if (opts.italic) node.setAttribute('font-style', 'italic');
  node.textContent = text;
  return node;
}

function pathOf(points: Array<[number, number]>): string {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

export function createViz(): VizDefinition {
  // ── 第一节：单位圆 ──
  let svgA: SVGSVGElement | null = null;
  let gA: SVGGElement | null = null;
  let outRatio: ReturnType<typeof readout> | null = null;
  let outCos: ReturnType<typeof readout> | null = null;
  let outX: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const g = gA;
    if (!g) return;
    const x = 0.9 - 0.78 * smoothstep(0, 0.94, t);
    const s = squeezeAt(x);
    const frag = document.createDocumentFragment();

    const ax = CX + R;
    const ay = CY;
    const bx = CX + R * s.cos;
    const by = CY - R * s.sin;
    const cx = CX + R;
    const cy = CY - R * s.tan;
    const ox = CX;
    const oy = CY;

    // 坐标轴与圆
    frag.append(
      el('line', { x1: CX - R - 34, y1: CY, x2: CX + R + 40, y2: CY, stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.2 }),
      el('line', { x1: CX, y1: CY + R + 34, x2: CX, y2: CY - R - 34, stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.2 }),
      el('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.4 }),
    );

    // 三块面积：切线三角形 → 扇形 → 内接三角形，层叠出深浅
    const sector = `M${ox},${oy} L${ax},${ay} A${R},${R} 0 0 0 ${bx.toFixed(2)},${by.toFixed(2)} Z`;
    const triOAB = `M${ox},${oy} L${ax},${ay} L${bx.toFixed(2)},${by.toFixed(2)} Z`;
    const triOAC = `M${ox},${oy} L${ax},${ay} L${cx.toFixed(2)},${cy.toFixed(2)} Z`;
    frag.append(
      el('path', { d: triOAC, fill: 'var(--bm-brand-a06)' }),
      el('path', { d: sector, fill: 'var(--bm-brand-a12)' }),
      el('path', { d: triOAB, fill: 'var(--bm-brand-a24)' }),
    );

    // 半径、弦、切线
    frag.append(
      el('line', { x1: ox, y1: oy, x2: bx, y2: by, stroke: 'var(--bm-chart-line)', 'stroke-width': 2 }),
      el('line', { x1: bx, y1: by, x2: ax, y2: ay, stroke: 'var(--bm-chart-outline)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }),
      el('line', { x1: ax, y1: ay, x2: cx, y2: cy, stroke: 'var(--bm-chart-line)', 'stroke-width': 1.6 }),
      el('line', { x1: ox, y1: oy, x2: cx, y2: cy, stroke: 'var(--bm-chart-line)', 'stroke-width': 1.2 }),
    );

    // 直角标记
    frag.append(
      el('path', {
        d: `M${ax - 10},${ay} L${ax - 10},${ay - 10} L${ax},${ay - 10}`,
        fill: 'none',
        stroke: 'var(--bm-fg-muted)',
        'stroke-width': 1,
      }),
    );

    // 角 x
    const am = 42;
    frag.append(
      el('path', {
        d: `M${CX + am},${CY} A${am},${am} 0 0 0 ${(CX + am * Math.cos(x)).toFixed(2)},${(CY - am * Math.sin(x)).toFixed(2)}`,
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1.2,
      }),
    );
    frag.append(label(CX + 58 * Math.cos(x / 2), CY - 58 * Math.sin(x / 2) + 5, 'x', { italic: true, fill: 'var(--bm-fg-muted)' }));

    // 三个区域的名字（x 太小时会挤在一起，就不写）
    if (x > 0.3) {
      const tx = (ox + ax + bx) / 3;
      const ty = (oy + ay + by) / 3;
      frag.append(label(tx, ty + 4, '½ sin x', { size: 11 }));
      const sr = 0.9 * R;
      frag.append(label(CX + sr * Math.cos(x * 0.55), CY - sr * Math.sin(x * 0.55), '½ x', { size: 11, fill: 'var(--bm-fg-strong)' }));
      frag.append(label(cx + 12, (by + cy) / 2 + 4, '½ tan x', { anchor: 'start', size: 11 }));
    }

    // 点标
    frag.append(
      el('circle', { cx: ax, cy: ay, r: 3.4, fill: 'var(--bm-chart-dot)' }),
      el('circle', { cx: bx, cy: by, r: 3.4, fill: 'var(--bm-chart-dot)' }),
      el('circle', { cx: cx, cy: cy, r: 3.4, fill: 'var(--bm-chart-dot)' }),
      label(ox - 12, oy + 16, 'O'),
      label(ax + 14, ay + 16, 'A'),
      label(bx + 14, by - 8, 'B'),
      label(cx + 14, cy - 6, 'C'),
    );

    // ── 右侧小图：sin x / x 被 cos x 与 1 夹住 ──
    frag.append(
      el('line', { x1: G_X0, y1: G_Y0, x2: G_X1, y2: G_Y0, stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.2 }),
      el('line', { x1: G_X0, y1: G_Y0, x2: G_X0, y2: G_Y1, stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.2 }),
      el('line', { x1: G_X0, y1: gy(1), x2: G_X1, y2: gy(1), stroke: 'var(--bm-chart-outline)', 'stroke-width': 1, 'stroke-dasharray': '5 4' }),
      el('line', { x1: G_X0, y1: gy(0.9), x2: G_X1, y2: gy(0.9), stroke: 'var(--bm-chart-grid)', 'stroke-width': 1 }),
    );

    const ratioPts: Array<[number, number]> = [];
    const cosPts: Array<[number, number]> = [];
    for (let i = 0; i <= 200; i += 1) {
      const q = 0.02 + (1.18 * i) / 200;
      ratioPts.push([gx(q), gy(Math.sin(q) / q)]);
      cosPts.push([gx(q), gy(Math.cos(q))]);
    }
    frag.append(
      el('path', { d: pathOf(ratioPts) + ` L${gx(1.18)},${gy(1.02)} L${gx(0.02)},${gy(1.02)} Z`, fill: 'var(--bm-chart-area)' }),
      el('path', { d: pathOf(cosPts), fill: 'none', stroke: 'var(--bm-chart-outline)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }),
      el('path', { d: pathOf(ratioPts), fill: 'none', stroke: 'var(--bm-chart-line)', 'stroke-width': 2.6 }),
    );
    frag.append(
      label(G_X0 - 10, gy(1) + 4, '1', { anchor: 'end', size: 11, fill: 'var(--bm-fg-muted)' }),
      label(G_X0 - 10, gy(0.9) + 4, '0.9', { anchor: 'end', size: 11, fill: 'var(--bm-fg-muted)' }),
      label(gx(0), G_Y0 + 18, '0', { size: 11, fill: 'var(--bm-fg-muted)' }),
      label(gx(0.6), G_Y0 + 18, '0.6', { size: 11, fill: 'var(--bm-fg-muted)' }),
      label(gx(1.2), G_Y0 + 18, '1.2', { size: 11, fill: 'var(--bm-fg-muted)' }),
      label(G_X1 - 4, G_Y1 - 10, 'sin x / x', { anchor: 'end', size: 11, fill: 'var(--bm-chart-line)' }),
      label(gx(0.52), gy(Math.cos(0.52)) - 8, 'cos x', { anchor: 'start', size: 11, fill: 'var(--bm-fg-muted)' }),
      label((G_X0 + G_X1) / 2, 446, 'x', { italic: true, size: 12, fill: 'var(--bm-fg-muted)' }),
    );

    // 当前 x 的标记
    frag.append(
      el('line', { x1: gx(x), y1: G_Y0, x2: gx(x), y2: gy(s.ratio), stroke: 'var(--bm-chart-outline)', 'stroke-width': 1, 'stroke-dasharray': '3 3' }),
      el('circle', { cx: gx(x), cy: gy(s.ratio), r: 4.5, fill: 'var(--bm-chart-dot)' }),
      el('circle', { cx: gx(x), cy: gy(s.cos), r: 3.5, fill: 'var(--bm-chart-outline)' }),
    );

    g.replaceChildren(frag);
    outRatio?.set(fmt(s.ratio, 6));
    outCos?.set(fmt(s.cos, 6));
    outX?.set(fmt(x, 3));
  };

  // ── 第二节：复利 ──
  let plotB: Plot | null = null;
  let logN = 2.5;
  let outN: ReturnType<typeof readout> | null = null;
  let outLow: ReturnType<typeof readout> | null = null;
  let outHigh: ReturnType<typeof readout> | null = null;

  const fmtN = (n: number): string => {
    if (n >= 1e6) return '10⁶';
    if (n >= 1e4) return `${(n / 1e4).toFixed(1)}×10⁴`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}×10³`;
    return n < 10 ? n.toFixed(1) : String(Math.round(n));
  };

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const n = 10 ** logN;
    plot.clear();
    plot.axes({ grid: false, arrows: false, labels: false });

    for (let k = 0; k <= 6; k += 1) {
      plot.segment([k, 1.95], [k, 2.84], { color: 'var(--bm-chart-grid)', width: 1, dash: '2 4' });
    }
    for (let v = 2.0; v <= 2.8; v += 0.2) {
      plot.segment([0, v], [6, v], { color: 'var(--bm-chart-grid)', width: 1, dash: '2 4' });
      plot.text(-0.12, v, v.toFixed(1), { anchor: 'end', size: 11, color: 'var(--bm-fg-muted)' });
    }
    const tickLabels = ['1', '10', '100', '10³', '10⁴', '10⁵', '10⁶'];
    tickLabels.forEach((name, k) => {
      plot.text(k, 1.9, name, { size: 11, color: 'var(--bm-fg-muted)' });
    });
    plot.text(6.15, 1.9, 'n', { anchor: 'end', italic: true, size: 12, color: 'var(--bm-fg-muted)' });

    plot.segment([0, E], [6, E], { color: 'var(--bm-chart-outline)', width: 1.4, dash: '6 5' });
    plot.text(5.9, E + 0.035, 'e = 2.71828', { anchor: 'end', size: 11, color: 'var(--bm-fg-muted)' });

    plot.curve((u) => compound(10 ** u), { from: 0, to: 6, steps: 260, width: 2.8 });
    plot.segment([logN, 1.95], [logN, compound(n)], {
      color: 'var(--bm-chart-outline)',
      width: 1,
      dash: '3 4',
    });
    plot.dot(logN, compound(n), { r: 5, fill: 'var(--bm-chart-dot)' });
    plot.text(logN, compound(n) + 0.055, `n=${fmtN(n)}`, {
      anchor: logN > 4.4 ? 'end' : 'start',
      size: 11,
      color: 'var(--bm-fg-default)',
    });

    outN?.set(fmtN(n));
    outLow?.set(fmt(compound(n), 6));
    outHigh?.set(fmt(compoundUpper(n), 6));
  };

  return lesson(
    {
      title: '一、单位圆里的三块面积',
      intro: '弦、弧、切线围出三块面积，它们把 sin x / x 夹在中间。',
      seconds: [3.0, 3.4, 3.4, 3.0],
      captions: [
        '三块面积依次变大：$\\frac12\\sin x<\\frac12 x<\\frac12\\tan x$。',
        '同除以 $\\frac12\\sin x$，得 $\\cos x<\\frac{\\sin x}{x}<1$。',
        'x 缩到 0.12：$\\frac{\\sin x}{x}=0.99760$，两端把它夹住。',
        '两端都趋于 1，所以 $\\lim_{x\\to0}\\frac{\\sin x}{x}=1$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        svgA = el('svg', {
          class: 'viz__plot',
          viewBox: '0 0 720 470',
          role: 'img',
          'aria-label': '单位圆内三块面积夹逼 sin x / x，右侧为 sin x / x 与 cos x 的曲线',
        });
        gA = el('g', {});
        svgA.append(gA);
        host.append(svgA);
        drawA(0);
      },
      mountPanel(host) {
        outRatio = readout(host, { label: 'sin x / x' });
        outCos = readout(host, { label: 'cos x（下界）' });
        outX = readout(host, { label: 'x（弧度）', hint: '上界恒为 1' });
        hint(host, '$\\cos x<\\frac{\\sin x}{x}<1$，两端在 $x\\to0$ 时都趋于 1。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '二、复利次数越多越接近 e',
      intro: '把 1 元按利率 100% 分 n 次复利，本息和是 (1+1/n)^n。拖 n 看它奔向哪里。',
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [0, 6],
          yDomain: [1.95, 2.84],
        });
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: 'log₁₀ n',
          min: 0,
          max: 6,
          step: 0.02,
          value: logN,
          format: (v) => fmtN(10 ** v),
          onInput: (value) => {
            logN = value;
            drawB();
          },
        });
        outN = readout(host, { label: '复利次数 n' });
        outLow = readout(host, { label: '下界 (1+1/n)ⁿ' });
        outHigh = readout(host, { label: '上界 (1+1/n)ⁿ⁺¹' });
        hint(host, '下界单调递增、上界单调递减，两边都收敛到 $e$。');
        drawB();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
      captions: ['n 到 $10^6$ 时，$(1+1/n)^n=2.718280$，离 $e$ 只差百万分之一。'],
    },
  );
}
