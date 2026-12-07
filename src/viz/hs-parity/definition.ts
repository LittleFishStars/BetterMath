/**
 * 奇偶性与对称性 · 对称轴
 *
 * 一句话：偶函数把 $x$ 换成 $-x$ 值不变，图像关于 y 轴对称；
 * 奇函数换成相反数，图像关于原点对称。
 *
 * 第一节：偶函数 $g(x)=x^2-1$ —— 一对对称点沿曲线连续移动，
 *         它们始终等高，连线被 y 轴垂直平分，y 轴就是对称轴；
 * 第二节：奇函数 $h(x)=x^3/4-x$ —— 拖 x，看一对点关于原点对称：
 *         原点把两点连线平分。
 */
import { fmt, lerp, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import { checkSymmetry, even, mirrorPoint, odd } from './math';

const WIDTH = 760;
const HEIGHT = 450;
/** 两节都关于原点/ y 轴对称，用同一窗口便于对照 */
const DOMAIN: readonly [number, number] = [-3.2, 3.2];

const SECONDS = [3.0, 4.0, 3.2];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

interface Options {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

function label(plot: Plot, x: number, y: number, text: string, options: Options = {}): void {
  const node = el('text', {
    x: plot.sx(x),
    y: plot.sy(y),
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 12,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

function newPlot(host: HTMLElement): Plot {
  return new Plot(host, {
    width: WIDTH,
    height: HEIGHT,
    xDomain: DOMAIN,
    yDomain: DOMAIN,
    padding: [30, 36, 32, 42],
  });
}

function drawFrame(plot: Plot, f: (x: number) => number): void {
  plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
  plot.curve(f, {
    from: DOMAIN[0],
    to: DOMAIN[1],
    steps: 320,
    color: 'var(--bm-chart-line)',
    width: 2.8,
  });
}

/** 画一对对称点 + 它们的连线与对称轴/中心 */
function drawPair(
  plot: Plot,
  kind: 'even' | 'odd',
  x: number,
  y: number,
  mirrorOpacity = 1,
): void {
  const { px, py, qx, qy } = mirrorPoint(kind, x, y);
  plot.segment([px, py], [qx, qy], {
    color: 'var(--bm-chart-outline)',
    width: 1.6,
    dash: '5 4',
  });
  plot.dot(px, py, { r: 6.5, fill: 'var(--bm-chart-dot)' });
  plot.dot(qx, qy, { r: 6.5, fill: 'var(--bm-chart-line)', opacity: mirrorOpacity });
  label(plot, px, py + 0.35, 'P', { size: 12, color: 'var(--bm-fg-strong)', weight: 600 });
  label(plot, qx, qy + 0.35, "P'", { size: 12, color: 'var(--bm-fg-strong)', weight: 600 });
}

export function createViz() {
  // ── 第一节：偶函数 —— 对称点沿曲线移动 ──────────────────────
  let plotA: Plot | null = null;
  let readF: ReturnType<typeof readout> | null = null;
  let readMirror: ReturnType<typeof readout> | null = null;

  const drawEven = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const x = lerp(2.8, 0.6, Math.min(1, t / 0.7)); // 从右向左扫到靠近 y 轴
    const y = even(x);
    const check = checkSymmetry(even, x);
    // 第二幕起画出对称轴 y 轴（高亮）
    const axisIn = t > ENDS[0] ? smoothstep(ENDS[0], ENDS[0] + 0.12 * (ENDS[1] - ENDS[0]), t) : 0;

    plot.clear();
    drawFrame(plot, even);

    if (axisIn > 0.01) {
      plot.segment([0, DOMAIN[0]], [0, DOMAIN[1]], {
        color: 'var(--bm-accent)',
        width: 2.4,
        opacity: axisIn,
      });
      label(plot, 0.25, DOMAIN[1] - 0.4, '对称轴 x=0', {
        size: 12,
        color: 'var(--bm-accent)',
        anchor: 'start',
        opacity: axisIn,
        weight: 600,
      });
    }

    drawPair(plot, 'even', x, y);
    // 高亮 f(-x) 那个点所在位置
    label(plot, -x, y - 0.4, '等高', { size: 11, color: 'var(--bm-fg-muted)' });

    readF?.set(fmt(y, 2));
    readMirror?.set(fmt(check.mirrored, 2));
  };

  // ── 第二节：奇函数 —— 拖 x 看原点对称 ────────────────────────
  let plotB: Plot | null = null;
  const state = { x: 1.4, showMirror: true, showCenter: true };
  let readF2: ReturnType<typeof readout> | null = null;
  let readNeg: ReturnType<typeof readout> | null = null;
  let readKind: ReturnType<typeof readout> | null = null;

  const drawOdd = (): void => {
    const plot = plotB;
    if (!plot) return;
    const x = state.x;
    const y = odd(x);
    const check = checkSymmetry(odd, x);

    plot.clear();
    drawFrame(plot, odd);

    if (state.showCenter) {
      plot.segment([DOMAIN[0], 0], [DOMAIN[1], 0], {
        color: 'var(--bm-fg-a22)',
        width: 1.2,
        dash: '4 4',
      });
      plot.segment([0, DOMAIN[0]], [0, DOMAIN[1]], {
        color: 'var(--bm-fg-a22)',
        width: 1.2,
        dash: '4 4',
      });
      plot.dot(0, 0, { r: 5, fill: 'var(--bm-chart-dot)' });
      label(plot, 0.3, -0.4, '对称中心 (0,0)', {
        size: 11,
        color: 'var(--bm-fg-muted)',
        anchor: 'start',
      });
    }

    if (state.showMirror) {
      drawPair(plot, 'odd', x, y);
      // 连线过原点：从 P 到 P′ 的中点正是 (0,0)
      plot.dot(0, 0, { r: 6, fill: 'var(--bm-accent)', opacity: 0.9 });
    } else {
      plot.dot(x, y, { r: 6.5, fill: 'var(--bm-chart-dot)' });
    }

    readF2?.set(fmt(y, 2));
    readNeg?.set(fmt(odd(-x), 2));
    readKind?.set(check.kind === 'odd' ? '奇函数' : check.kind);
  };

  return lesson(
    {
      title: '偶函数：关于 y 轴对称',
      intro: '把 $x$ 换成 $-x$，函数值不变 —— 这样的点总是成对等高地出现。',
      seconds: SECONDS,
      captions: [
        '取一对点 $P(x,f(x))$ 与 $P\'(-x,f(-x))$：它们始终等高。',
        '两点连线被 y 轴垂直平分 —— 这条竖线就是图像的对称轴。',
        '$g(-x)=g(x)$，所以 $g(x)=x^2-1$ 是偶函数。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = newPlot(host);
        drawEven(0);
      },
      mountPanel(host) {
        card(host, {
          title: '偶函数',
          body: '把 $x$ 换成 $-x$，函数值不变。',
          formula: 'g(-x)=g(x)',
        });
        readF = readout(host, { label: 'f(x)', value: '' });
        readMirror = readout(host, { label: 'f(-x)', value: '' });
        drawEven(0);
      },
      update(t) {
        drawEven(t);
      },
    },
    {
      title: '奇函数：关于原点对称',
      intro: '把 $x$ 换成 $-x$，函数值变成相反数 —— 图像关于原点对称。',
      captions: ['拖 x：$P\'$ 是 $P$ 绕原点转半圈的结果 —— 原点平分了两点的连线。'],
      columns: 1,
      mountFigure(host) {
        plotB = newPlot(host);
        drawOdd();
      },
      mountPanel(host) {
        slider(host, {
          label: '取点 x',
          min: -2.8,
          max: 2.8,
          step: 0.05,
          value: state.x,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.x = value;
            drawOdd();
          },
        });
        toggle(host, {
          label: '显示对称点 P′',
          value: state.showMirror,
          onChange(value) {
            state.showMirror = value;
            drawOdd();
          },
        });
        toggle(host, {
          label: '显示对称中心',
          value: state.showCenter,
          onChange(value) {
            state.showCenter = value;
            drawOdd();
          },
        });
        card(host, {
          title: '奇函数',
          body: '把 $x$ 换成 $-x$，函数值变成相反数。',
          formula: 'h(-x)=-h(x)',
        });
        readF2 = readout(host, { label: 'f(x)', value: '' });
        readNeg = readout(host, { label: 'f(-x)', value: '' });
        readKind = readout(host, { label: '对称性', value: '' });
        drawOdd();
      },
      update() {
        drawOdd();
      },
    },
  );
}
