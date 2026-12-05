/**
 * 单调性与最值 · 函数图像
 *
 * 一句话：单调性看差商（导数）的符号，最值只可能落在端点或驻点。
 *
 * 第一节：一个探针沿 f(x)=x³/3−x 连续移动，实时算出该处的差商，
 *         正、负、再转正 —— 差商变号的地方就是驻点 x=±1；
 * 第二节：拖两个端点选一个闭区间，图上列出所有候选点，
 *         用琥珀色标出真正的最值点 —— 端点或驻点，别无其他。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { STATIONARY, df, differenceQuotient, extremaOn, f } from './math';

const WIDTH = 760;
const HEIGHT = 450;
const X_DOMAIN: readonly [number, number] = [-2.4, 2.4];
const Y_DOMAIN: readonly [number, number] = [-1.2, 1.2];

const SECONDS = [3.0, 3.6, 3.2];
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
    'font-size': options.size ?? 13,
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
    xDomain: X_DOMAIN,
    yDomain: Y_DOMAIN,
    padding: [30, 36, 34, 44],
  });
}

/** 画函数曲线与坐标轴（两节的底板） */
function drawFrame(plot: Plot): void {
  plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
  plot.curve(f, {
    from: X_DOMAIN[0],
    to: X_DOMAIN[1],
    steps: 340,
    color: 'var(--bm-chart-line)',
    width: 2.8,
  });
}

export function createViz() {
  // ── 第一节：差商探针沿曲线连续移动 ─────────────────────────
  let plotA: Plot | null = null;
  let readQ: ReturnType<typeof readout> | null = null;
  let readDir: ReturnType<typeof readout> | null = null;

  const drawProbe = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS);
    const x = lerp(-2.2, 2.2, t);
    const y = f(x);
    const q = differenceQuotient(x, 0.06);
    const rising = q >= 0;

    plot.clear();
    drawFrame(plot);

    // x 轴上的单调色带：递增=实色，递减=浅色虚线
    const bandIn = index >= 1 ? smoothstep(0, 0.45, local) : 0;
    if (bandIn > 0.01) {
      plot.segment([X_DOMAIN[0], 0], [-1, 0], {
        color: 'var(--bm-chart-fill)',
        width: 6,
        opacity: bandIn,
        round: true,
      });
      plot.segment([1, 0], [X_DOMAIN[1], 0], {
        color: 'var(--bm-chart-fill)',
        width: 6,
        opacity: bandIn,
        round: true,
      });
      plot.segment([-1, 0], [1, 0], {
        color: 'var(--bm-chart-outline)',
        width: 6,
        dash: '7 5',
        opacity: bandIn,
        round: true,
      });
    }

    // 驻点竖虚线：差商在 x=±1 处变号
    const markIn = index >= 1 ? smoothstep(0.1, 0.6, local) : 0;
    for (const s of STATIONARY) {
      if (markIn <= 0.01) break;
      plot.segment([s, Y_DOMAIN[0]], [s, Y_DOMAIN[1]], {
        color: 'var(--bm-fg-a22)',
        width: 1.2,
        dash: '4 4',
        opacity: markIn,
      });
      label(plot, s, Y_DOMAIN[1] - 0.1, `x=${fmt(s, 0)}`, {
        size: 11,
        color: 'var(--bm-fg-muted)',
        opacity: markIn,
      });
    }

    // 探针点 + 一小段切线（斜率=导数），用蓝色深浅表达正负
    plot.dot(x, y, { r: 6, fill: 'var(--bm-chart-dot)' });
    const dx = 0.45;
    const slope = df(x);
    plot.segment([x - dx, y - slope * dx], [x + dx, y + slope * dx], {
      color: rising ? 'var(--bm-chart-line)' : 'var(--bm-chart-outline)',
      width: 2.4,
      ...(rising ? {} : { dash: '6 4' }),
    });

    // 结论幕的单调区间标注
    if (index === 2) {
      const note = smoothstep(0.15, 0.55, local);
      label(plot, -1.9, -0.95, '递增', { size: 13, color: 'var(--bm-accent)', opacity: note, weight: 600 });
      label(plot, 0, -0.95, '递减', { size: 13, color: 'var(--bm-fg-muted)', opacity: note, weight: 600 });
      label(plot, 1.9, -0.95, '递增', { size: 13, color: 'var(--bm-accent)', opacity: note, weight: 600 });
    }

    readQ?.set(`${q >= 0 ? '+' : ''}${fmt(q, 2)}`);
    readDir?.set(rising ? '上升' : '下降');
  };

  // ── 第二节：拖区间端点，列出候选点求最值 ────────────────────
  let plotB: Plot | null = null;
  const interval = { a: -2, b: 2 };
  let readMax: ReturnType<typeof readout> | null = null;
  let readMin: ReturnType<typeof readout> | null = null;
  let readCandidates: ReturnType<typeof readout> | null = null;

  const drawInterval = (): void => {
    const plot = plotB;
    if (!plot) return;
    const { a, b } = interval;
    const { max, min, candidates } = extremaOn(a, b);

    plot.clear();
    drawFrame(plot);

    // 区间高亮：x 轴上的一段粗带
    plot.segment([a, 0], [b, 0], {
      color: 'var(--bm-chart-fill)',
      width: 7,
      opacity: 0.9,
      round: true,
    });
    // 区间边界竖虚线
    for (const edge of [a, b]) {
      plot.segment([edge, Y_DOMAIN[0]], [edge, Y_DOMAIN[1]], {
        color: 'var(--bm-fg-a22)',
        width: 1.2,
        dash: '4 4',
      });
      label(plot, edge, Y_DOMAIN[0] + 0.15, fmt(edge, 1), {
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 所有候选点：端点/驻点用小蓝点，空心圈标出驻点
    for (const c of candidates) {
      plot.dot(c.x, c.value, { r: 4.5, fill: 'var(--bm-chart-outline)' });
      if (c.kind === 'stationary') {
        plot.circle(c.x, c.value, 9, { stroke: 'var(--bm-chart-outline)', width: 1.4 });
      }
    }

    // 真正的最值点用琥珀色（极值标记）—— 这是全站唯一的暖色例外
    plot.dot(max.x, max.value, { r: 7.5, fill: 'var(--bm-status-warning)' });
    plot.dot(min.x, min.value, { r: 7.5, fill: 'var(--bm-status-warning)' });
    label(plot, max.x, max.value + 0.22, '最大', {
      size: 12,
      color: 'var(--bm-status-warning)',
      weight: 600,
    });
    label(plot, min.x, min.value - 0.26, '最小', {
      size: 12,
      color: 'var(--bm-status-warning)',
      weight: 600,
    });

    readMax?.set(`${fmt(max.value, 2)} @ x=${fmt(max.x, 1)}`);
    readMin?.set(`${fmt(min.value, 2)} @ x=${fmt(min.x, 1)}`);
    readCandidates?.set(String(candidates.length));
  };

  return lesson(
    {
      title: '差商的符号：升还是降',
      intro: '一段曲线是往上走还是往下走？看相邻两点的差商符号就够了。',
      seconds: SECONDS,
      captions: [
        '探针沿曲线走，差商 $q=\\frac{f(x+h)-f(x)}{h}$ 随位置变化。',
        '$q$ 在 $x=\\pm1$ 处变号：这两点是 $f\'(x)=0$ 的驻点。',
        '$f\'>0$ 递增、$f\'<0$ 递减 —— 曲线分成了增、减、增三段。',
      ],
      columns: 1,
      mountFigure(host) {
        plotA = newPlot(host);
        drawProbe(0);
      },
      mountPanel(host) {
        card(host, {
          title: '单调性判据',
          body: '差商（或导数）恒正就递增，恒负就递减。',
          formula: "f'(x)=x^2-1",
        });
        readQ = readout(host, { label: '此处差商 q', value: '' });
        readDir = readout(host, { label: '这一段', value: '' });
        drawProbe(0);
      },
      update(t) {
        drawProbe(t);
      },
    },
    {
      title: '最值在哪：端点还是驻点',
      intro: '把区间交给读者：闭区间上的最值，只可能出现在端点或驻点。',
      captions: ['拖两端选区间：琥珀色的最值点，不是端点就是驻点 —— 没有第三种可能。'],
      columns: 1,
      mountFigure(host) {
        plotB = newPlot(host);
        drawInterval();
      },
      mountPanel(host) {
        slider(host, {
          label: '区间左端 a',
          min: -2.2,
          max: 2.2,
          step: 0.1,
          value: interval.a,
          format: (v) => v.toFixed(1),
          onInput(value) {
            interval.a = Math.min(value, interval.b - 0.2);
            drawInterval();
          },
        });
        slider(host, {
          label: '区间右端 b',
          min: -2.2,
          max: 2.2,
          step: 0.1,
          value: interval.b,
          format: (v) => v.toFixed(1),
          onInput(value) {
            interval.b = Math.max(value, interval.a + 0.2);
            drawInterval();
          },
        });
        card(host, {
          title: '闭区间最值',
          body: '列出端点与区间内驻点，比较它们的函数值 —— 最大的就是最大值。',
        });
        readMax = readout(host, { label: '最大值', value: '' });
        readMin = readout(host, { label: '最小值', value: '' });
        readCandidates = readout(host, { label: '候选点数', value: '' });
        drawInterval();
      },
      update() {
        drawInterval();
      },
    },
  );
}