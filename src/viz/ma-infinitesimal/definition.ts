/**
 * 无穷小与阶的比较
 *
 * 双对数坐标里，幂函数是一条直线，斜率就是指数：
 *   x   斜率 1
 *   x²  斜率 2
 *   |x ln x| 夹在两者之间 —— 比 x 快、比 x² 慢。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { el, scale } from '../svg';
import type { VizDefinition } from '../types';
import { absXLogX, logAbsXLogX, squareOverXLogX, xLogXOverX } from './math';

const X_LOG: [number, number] = [-3, -0.3];
const Y_LOG: [number, number] = [-7, 0.2];
const W = 720;
const H = 460;
const PAD = { left: 64, right: 26, top: 36, bottom: 58 } as const;

const px = scale([X_LOG[0], X_LOG[1]], [PAD.left, W - PAD.right]);
const py = scale([Y_LOG[0], Y_LOG[1]], [H - PAD.bottom, PAD.top]);

const SUPS: Record<string, string> = {
  '-6': '⁻⁶',
  '-5': '⁻⁵',
  '-4': '⁻⁴',
  '-3': '⁻³',
  '-2': '⁻²',
  '-1': '⁻¹',
  '0': '',
};

function powLabel(k: number): string {
  if (k === 0) return '1';
  return `10${SUPS[String(k)] ?? `^${k}`}`;
}

function text(x: number, y: number, content: string, opts: { anchor?: 'start' | 'middle' | 'end'; size?: number; fill?: string } = {}): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': opts.anchor ?? 'middle',
    'font-size': opts.size ?? 11,
    fill: opts.fill ?? 'var(--bm-fg-muted)',
  });
  node.textContent = content;
  return node;
}

/** 画一帧：对数坐标、三条曲线、探针 */
function renderScene(g: SVGGElement, probeX: number, stage: number): void {
  const frag = document.createDocumentFragment();
  const logX = Math.log10(probeX);

  for (let k = -3; k <= -1; k += 1) {
    frag.append(
      el('line', {
        x1: px(k), y1: py(Y_LOG[0]), x2: px(k), y2: py(Y_LOG[1]),
        stroke: 'var(--bm-chart-grid)', 'stroke-width': 1,
      }),
      text(px(k), H - PAD.bottom + 20, powLabel(k)),
    );
  }
  for (const k of [-6, -4, -2, 0]) {
    frag.append(
      el('line', {
        x1: px(X_LOG[0]), y1: py(k), x2: px(X_LOG[1]), y2: py(k),
        stroke: 'var(--bm-chart-grid)', 'stroke-width': 1,
      }),
      text(PAD.left - 12, py(k) + 4, powLabel(k), { anchor: 'end' }),
    );
  }
  frag.append(
    el('line', {
      x1: PAD.left, y1: py(Y_LOG[0]), x2: W - PAD.right + 10, y2: py(Y_LOG[0]),
      stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.4,
    }),
    el('line', {
      x1: PAD.left, y1: py(Y_LOG[0]), x2: PAD.left, y2: py(Y_LOG[1]) - 10,
      stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.4,
    }),
    text(W - PAD.right, H - PAD.bottom + 40, 'x（对数）', { anchor: 'end', size: 12 }),
    text(PAD.left - 8, PAD.top - 12, '|f(x)|（对数）', { anchor: 'start', size: 12 }),
  );

  const curve = (fn: (u: number) => number): string => {
    const parts: string[] = [];
    for (let i = 0; i <= 120; i += 1) {
      const u = X_LOG[0] + ((X_LOG[1] - X_LOG[0]) * i) / 120;
      parts.push(`${i === 0 ? 'M' : 'L'}${px(u).toFixed(1)},${py(fn(u)).toFixed(1)}`);
    }
    return parts.join(' ');
  };

  frag.append(
    el('path', {
      d: curve((u) => u),
      fill: 'none', stroke: 'var(--bm-chart-outline)', 'stroke-width': 2.4, 'stroke-linecap': 'round',
    }),
    el('path', {
      d: curve((u) => 2 * u),
      fill: 'none', stroke: 'var(--bm-chart-line)', 'stroke-width': 2.4, 'stroke-linecap': 'round',
    }),
  );
  if (stage >= 1) {
    frag.append(
      el('path', {
        d: curve(logAbsXLogX),
        fill: 'none', stroke: 'var(--bm-chart-line)', 'stroke-width': 3, 'stroke-linecap': 'round',
      }),
    );
  }

  // 曲线名
  frag.append(
    text(px(-0.33), py(-0.33) - 8, 'x', { anchor: 'start', size: 12, fill: 'var(--bm-fg-muted)' }),
    text(px(-0.33), py(-0.66) - 8, 'x²', { anchor: 'start', size: 12, fill: 'var(--bm-chart-line)' }),
  );
  if (stage >= 1) {
    frag.append(
      text(px(-0.72), py(logAbsXLogX(-0.72)) - 9, '|x ln x|', { anchor: 'start', size: 12, fill: 'var(--bm-fg-strong)' }),
    );
  }

  // 探针
  frag.append(
    el('line', {
      x1: px(logX), y1: py(Y_LOG[0]), x2: px(logX), y2: py(Y_LOG[1]),
      stroke: 'var(--bm-chart-outline)', 'stroke-width': 1, 'stroke-dasharray': '3 4',
    }),
    el('circle', { cx: px(logX), cy: py(logX), r: 4.5, fill: 'var(--bm-fg-muted)' }),
    el('circle', { cx: px(logX), cy: py(2 * logX), r: 4.5, fill: 'var(--bm-chart-dot)' }),
  );
  if (stage >= 1) {
    frag.append(el('circle', { cx: px(logX), cy: py(logAbsXLogX(logX)), r: 4.5, fill: 'var(--bm-chart-line)' }));
  }

  g.replaceChildren(frag);
}

export function createViz(): VizDefinition {
  let gA: SVGGElement | null = null;
  let gB: SVGGElement | null = null;
  let outX: ReturnType<typeof readout> | null = null;
  let outSquare: ReturnType<typeof readout> | null = null;
  let outLog: ReturnType<typeof readout> | null = null;

  let probeLog = -1.5;
  let outRatioA: ReturnType<typeof readout> | null = null;
  let outRatioB: ReturnType<typeof readout> | null = null;
  let outXb: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    if (!gA) return;
    const probeX = 10 ** (-1 - 2 * smoothstep(0, 0.92, t));
    const stage = t < 0.33 ? 0 : t < 0.66 ? 1 : 2;
    renderScene(gA, probeX, stage);
    outX?.set(probeX.toPrecision(2));
    outSquare?.set((probeX * probeX).toPrecision(2));
    outLog?.set(absXLogX(probeX).toPrecision(2));
  };

  const drawB = (): void => {
    if (!gB) return;
    const x = 10 ** probeLog;
    renderScene(gB, x, 2);
    outXb?.set(x.toPrecision(2));
    outRatioA?.set(squareOverXLogX(x).toPrecision(3));
    outRatioB?.set(xLogXOverX(x).toPrecision(3));
  };

  return lesson(
    {
      title: '一、双对数里的三条直线',
      intro: '两个无穷小谁掉得更快？取对数之后，幂函数变成直线，斜率就是答案。',
      seconds: [3.2, 3.6, 3.2],
      captions: [
        '双对数里幂函数是直线：$x^2$ 的斜率是 $x$ 的两倍。',
        '加上 $|x\\ln x|$：它比 $x$ 掉得快，比 $x^2$ 掉得慢。',
        '$x^2/(x\\ln x)=\\frac{x}{\\ln x}\\to0$，所以 $x^2$ 更高阶。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': 'x、x² 与 |x ln x| 在双对数坐标下的衰减比较',
        });
        gA = el('g', {});
        svg.append(gA);
        host.append(svg);
        drawA(0);
      },
      mountPanel(host) {
        outX = readout(host, { label: 'x' });
        outSquare = readout(host, { label: 'x²' });
        outLog = readout(host, { label: '|x ln x|' });
        hint(host, '直线在双对数里斜率越大，趋于 0 越快。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '二、用比值验证阶',
      intro: '拖动竖线，看两个比值怎么走：一个趋于 0，一个趋于无穷。',
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '用比值比较 x、x² 与 |x ln x| 的阶',
        });
        gB = el('g', {});
        svg.append(gB);
        host.append(svg);
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: 'log₁₀ x',
          min: -3,
          max: -0.5,
          step: 0.005,
          value: probeLog,
          format: (v) => (10 ** v).toPrecision(2),
          onInput: (value) => {
            probeLog = value;
            drawB();
          },
        });
        outXb = readout(host, { label: 'x' });
        outRatioA = readout(host, { label: 'x² / (x|ln x|)' });
        outRatioB = readout(host, { label: '|x ln x| / x' });
        hint(host, '比值 → 0：分子更高阶；比值 → ∞：分子更低阶。');
        drawB();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
      captions: ['x 越小时，$x^2$ 相对 $x\\ln x$ 缩得越狠：前者是更高阶的无穷小。'],
    },
  );
}
