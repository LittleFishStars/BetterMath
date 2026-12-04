/**
 * 弧长与曲率
 *
 * 一句话：把曲线折成一小段一小段的弦，段数越多总长越贴近弧长；而曲率量的是同一段路「拐得有多急」。
 *
 * 第一节（4 幕）：一条椭圆，用 6 段折线绕一圈 —— 明显短了一截；
 *   段数加到 24、96，长度一路贴上周长 L ≈ 9.8157，这就是 ∫|r′|dt。
 *
 * 第二节：把一个点交给读者沿曲线拖，曲率圆跟着滚 —— κ 大处圆小、κ 小处圆大。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  PERIMETER,
  centerOfCurvature,
  curvature,
  pointAt,
  polylineGap,
  polylineLength,
  radiusOfCurvature,
  tangentAt,
} from './math';

const SECONDS = [2.8, 3.6, 4.4, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const WIDTH = 720;
const HEIGHT = 452;
const X_DOMAIN = [-2.45, 2.45] as const;
const Y_DOMAIN = [-1.6, 1.6] as const;

interface LabelOptions {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

function label(plot: Plot, x: number, y: number, text: string, options: LabelOptions = {}): void {
  const node = el('text', {
    x: plot.sx(x),
    y: plot.sy(y),
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 14,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

function makePlot(host: HTMLElement): Plot {
  return new Plot(host, {
    width: WIDTH,
    height: HEIGHT,
    xDomain: X_DOMAIN,
    yDomain: Y_DOMAIN,
    equal: true,
    padding: [26, 30, 42, 52],
    tickCount: 5,
  });
}

/** 椭圆上的采样点（画曲线用） */
const CURVE = Array.from({ length: 241 }, (_, i) => {
  const t = (i / 240) * Math.PI * 2;
  const p = pointAt(t);
  return [p.x, p.y] as const;
});

/** 这一帧用几段折线：0（不折）→ 6 → 24 → 96 */
function segmentsAt(t: number): { index: number; local: number; n: number } {
  const { index, local } = phaseOf(t, ENDS);
  if (index === 0) return { index, local, n: 0 };
  if (index === 1) return { index, local, n: 6 };
  if (index === 2) return { index, local, n: Math.round(lerp(6, 24, smoothstep(0.05, 0.95, local))) };
  return { index, local, n: 96 };
}

export function createViz() {
  let plotArc: Plot | null = null;
  let readN: ReturnType<typeof readout> | null = null;
  let readLen: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;

  // ── 第一节：折线细化 ──────────────────────────────────────
  const drawArc = (t: number): void => {
    const plot = plotArc;
    if (!plot) return;
    const { index, local, n } = segmentsAt(t);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 曲线本身
    plot.curve(CURVE, { color: 'var(--bm-chart-line)', width: 3 });

    if (n >= 2) {
      const inRate = index === 1 ? smoothstep(0.05, 0.5, local) : 1;
      const points: Array<readonly [number, number]> = [];
      for (let i = 0; i <= n; i += 1) {
        const p = pointAt((i / n) * Math.PI * 2);
        points.push([p.x, p.y]);
      }
      plot.curve(points, {
        color: 'var(--bm-chart-outline)',
        width: n > 40 ? 1.2 : 2,
        ...(n > 40 ? { dash: '4 4' } : {}),
        opacity: 0.95 * inRate,
      });
      // 顶点：段数少时看得清「拐角」
      if (n <= 24) {
        for (let i = 0; i < n; i += 1) {
          const p = pointAt((i / n) * Math.PI * 2);
          plot.dot(p.x, p.y, { r: 3.4, fill: 'var(--bm-chart-dot)', opacity: inRate });
        }
      }
      label(plot, 0, -1.5, `${n} 段折线：${fmt(polylineLength(n), 4)}`, {
        size: 14,
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: inRate,
      });
    }

    plot.textAt(WIDTH - 34, 30, `弧长 L = ${fmt(PERIMETER, 4)}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-chart-line)',
    });

    if (index === 3) {
      plot.textAt(
        40,
        30,
        `L = ∫|r′(t)| dt，折线 ${fmt(polylineLength(n), 4)}（差 ${fmt(polylineGap(n) * 100, 2)}%）`,
        { anchor: 'start', size: 14, color: 'var(--bm-accent)' },
      );
    }

    readN?.set(n === 0 ? '—' : String(n));
    readLen?.set(n === 0 ? '—' : fmt(polylineLength(n), 4));
    readGap?.set(n === 0 ? '—' : `${fmt(polylineGap(n) * 100, 2)}%`);
  };

  // ── 第二节：曲率圆 ────────────────────────────────────────
  let angle = 0.55;
  let plotCurv: Plot | null = null;
  let readKappa: ReturnType<typeof readout> | null = null;
  let readR: ReturnType<typeof readout> | null = null;

  const drawCurv = (): void => {
    const plot = plotCurv;
    if (!plot) return;
    const t = angle;
    const p = pointAt(t);
    const v = tangentAt(t);
    const len = Math.hypot(v.x, v.y) || 1;
    const R = radiusOfCurvature(t);
    const c = centerOfCurvature(t);
    const pxPerUnit = plot.sx(1) - plot.sx(0);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
    plot.curve(CURVE, { color: 'var(--bm-chart-line)', width: 3 });

    // 切线
    plot.segment([p.x - (v.x / len) * 1.1, p.y - (v.y / len) * 1.1], [p.x + (v.x / len) * 1.1, p.y + (v.y / len) * 1.1], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '6 5',
    });
    // 法线：从点到曲率圆心
    plot.segment([p.x, p.y], [c.x, c.y], { color: 'var(--bm-chart-tick)', width: 1.4, dash: '4 4' });
    // 曲率圆（半径按屏幕像素给）
    plot.circle(c.x, c.y, R * pxPerUnit, {
      stroke: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '5 4',
      opacity: 0.9,
    });
    plot.dot(c.x, c.y, { r: 4, fill: 'var(--bm-chart-dot)' });
    plot.dot(p.x, p.y, { r: 6, fill: 'var(--bm-chart-dot)' });

    label(plot, p.x, p.y + 0.16, `P（t = ${fmt(t, 2)}）`, {
      size: 14,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
    label(plot, (p.x + c.x) / 2, (p.y + c.y) / 2 - 0.1, `R = ${fmt(R, 3)}`, {
      size: 14,
      color: 'var(--bm-accent)',
      weight: 600,
    });
    plot.textAt(WIDTH - 34, 30, `κ = ${fmt(curvature(t), 4)}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-chart-line)',
    });

    readKappa?.set(fmt(curvature(t), 4));
    readR?.set(fmt(R, 3));
  };

  return lesson(
    {
      title: '把曲线折成弦',
      intro: '一条曲里拐弯的线，长度怎么算？先把它折成一段段直线试试。',
      seconds: SECONDS,
      captions: [
        '椭圆绕一圈有多长？先给个上界的直觉：它比外接矩形短得多。',
        '用 6 段弦走一圈：弦比弧短，总长少了 4.2%。',
        '段数加到 24：折线几乎贴住曲线，差 0.29%。',
        '段数趋于无穷：$L=\\int_a^b\\sqrt{x\'^2+y\'^2}\\,dt$。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotArc = makePlot(host);
        drawArc(0);
      },
      mountPanel(host) {
        card(host, {
          title: '弧长',
          body: '把曲线切细，每小段用弦长近似，加起来再让段长趋于 0。',
          formula: 'L=\\int_a^b\\sqrt{x\'(t)^2+y\'(t)^2}\\,\\mathrm{d}t',
        });
        readN = readout(host, { label: '折线段数 n', value: '—' });
        readLen = readout(host, { label: '折线长 Lₙ', value: '—' });
        readGap = readout(host, { label: '比弧长短', value: '—' });
        hint(host, '弦永远比弧短，所以 $L_n$ 单调递增地逼近 $L$。');
        drawArc(0);
      },
      update(t) {
        drawArc(t);
      },
    },
    {
      title: '曲率圆跟着滚',
      captions: ['沿曲线拖一点：圆圈越小的地方，曲线拐得越急。'],
      columns: 1,
      mountFigure(host) {
        plotCurv = makePlot(host);
        drawCurv();
      },
      mountPanel(host) {
        slider(host, {
          label: '参数 t',
          min: 0,
          max: 6.283,
          step: 0.01,
          value: angle,
          format: (v) => v.toFixed(2),
          onInput(value) {
            angle = value;
            drawCurv();
          },
        });
        readKappa = readout(host, { label: '曲率 κ', value: fmt(curvature(angle), 4) });
        readR = readout(host, { label: '曲率半径 R = 1/κ', value: fmt(radiusOfCurvature(angle), 3) });
        hint(host, '长轴端点（t = 0）处 $\\kappa$ 最大、曲率圆最小；短轴端点（t = π/2）处 $\\kappa$ 最小、圆最大。');
        drawCurv();
      },
    },
  );
}