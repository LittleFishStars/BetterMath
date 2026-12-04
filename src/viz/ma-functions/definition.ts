/**
 * 函数与初等变换
 *
 * 一句话：平移只换位置，伸缩才换形状 —— 翻折是乘 −1，反函数是交换两个坐标。
 *
 * 第一节：f(x) = x³/4 先右移、再上移，虚线原图始终留在原地作参照；
 * 第二节：把 a、b 交给读者，翻折就是按键；
 * 第三节：只保留「关于 y = x 照镜子」，拖 y₀ 看点对 (x, y) 与 (y, x)。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import {
  IDENTITY,
  clipRuns,
  inverseAt,
  inverseSamples,
  samples,
  transform,
  type Sample,
  type Transform,
} from './math';

const SECONDS = [3.2, 4.0, 4.2, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

// 舞台给图的宽度约 900px：viewBox 的宽高比要够扁（≈1.6），否则 SVG 会顶出页面
const WIDTH = 760;
const HEIGHT = 450;
const FLAT_DOMAIN = [-4, 4] as const;
/** 反函数那一节要看「关于 y = x 对称」，必须等比例 */
const MIRROR_DOMAIN = [-3, 3] as const;

/** 第一节：右移 2、上移 1 */
const SHIFT_H = 2;
const SHIFT_K = 1;

interface LabelOptions {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

/** 带透明度的世界坐标文字（Plot.text 没有 opacity，淡入时会「字先冒出来」） */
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

function newPlot(host: HTMLElement, equal: boolean): Plot {
  const domain = equal ? MIRROR_DOMAIN : FLAT_DOMAIN;
  return new Plot(host, {
    width: WIDTH,
    height: HEIGHT,
    xDomain: domain,
    yDomain: domain,
    equal,
    padding: [26, 34, 26, 34],
  });
}

interface StrokeOptions {
  color: string;
  width: number;
  dash?: string;
  opacity?: number;
}

/** 只画框内的那几段：.viz__plot 是 overflow: visible，出框的线会画到页面上 */
function stroke(plot: Plot, points: readonly Sample[], options: StrokeOptions): void {
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  for (const run of clipRuns(points, x0, x1, y0, y1)) {
    if (run.length < 2) continue;
    plot.curve(run, options);
  }
}

export function createViz() {
  // ── 第一节：平移 ───────────────────────────────────────────
  let plotA: Plot | null = null;
  let readH: ReturnType<typeof readout> | null = null;
  let readK: ReturnType<typeof readout> | null = null;

  const drawShift = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS);

    const h = index === 1 ? lerp(0, SHIFT_H, smoothstep(0.12, 0.9, local)) : index >= 2 ? SHIFT_H : 0;
    const k = index === 2 ? lerp(0, SHIFT_K, smoothstep(0.12, 0.9, local)) : index >= 3 ? SHIFT_K : 0;
    const moved: Transform = { a: 1, b: 1, h, k };

    const intro = index === 0 ? smoothstep(0.02, 0.3, local) : 1;
    const arrowIn = index === 0 ? 0 : index === 1 ? smoothstep(0.5, 0.9, local) : 1;
    const noteIn = index === 3 ? smoothstep(0.15, 0.55, local) : 0;
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 原图：始终淡淡地留在原地，作为参照
    stroke(plot, samples(IDENTITY, x0, x1, 400), {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '6 5',
      opacity: intro * 0.9,
    });

    // 平移后的图
    stroke(plot, samples(moved, x0, x1, 400), {
      color: 'var(--bm-chart-line)',
      width: 3,
      opacity: intro,
    });

    // 平移向量：从原点到新的「中心」
    if (arrowIn > 0.01 && (h > 0.02 || k > 0.02)) {
      plot.arrow([0, 0], [h, k], {
        color: 'var(--bm-accent)',
        width: 2,
        dash: '5 5',
        opacity: arrowIn,
      });
      label(plot, h / 2 + 0.22, k / 2 + 0.45, `(${fmt(h, 1)}, ${fmt(k, 1)})`, {
        size: 12,
        anchor: 'start',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: arrowIn,
      });
    }

    // 拐点：曲线「转向」的地方，平移时跟着走
    plot.dot(0, 0, { r: 4, fill: 'var(--bm-chart-outline)', opacity: intro * (1 - 0.5 * arrowIn) });
    if (h > 0.02 || k > 0.02) {
      plot.dot(h, k, { r: 5.5, fill: 'var(--bm-chart-dot)', opacity: arrowIn });
    }

    // 图例与结论
    label(plot, x0 + 0.3, y1 - 0.4, '虚线：原图　实线：平移后', {
      size: 12,
      anchor: 'start',
      color: 'var(--bm-fg-muted)',
      opacity: intro,
    });
    if (noteIn > 0.01) {
      label(plot, x1 - 0.3, y0 + 0.6, `g(x) = f(x − ${fmt(h, 0)}) + ${fmt(k, 0)}`, {
        size: 14,
        anchor: 'end',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: noteIn,
      });
      label(plot, x1 - 0.3, y0 + 1.1, '形状没变，只是挪了位置', {
        size: 12,
        anchor: 'end',
        color: 'var(--bm-fg-muted)',
        opacity: noteIn,
      });
    }

    readH?.set(fmt(h, 2));
    readK?.set(fmt(k, 2));
  };

  // ── 第二节：伸缩与翻折 ─────────────────────────────────────
  let plotB: Plot | null = null;
  const params = { a: 1.4, b: 0.8 };
  let flipX = false; // 关于 x 轴翻折：a → −a
  let flipY = false; // 关于 y 轴翻折：b → −b
  let readG1: ReturnType<typeof readout> | null = null;

  const effective = (): Transform => ({
    a: (flipX ? -1 : 1) * params.a,
    b: (flipY ? -1 : 1) * params.b,
    h: 0,
    k: 0,
  });

  const drawScale = (): void => {
    const plot = plotB;
    if (!plot) return;
    const tr = effective();
    const [x0, x1] = plot.xRange;
    const value = transform(tr, 1);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 原图：浅浅的虚线，用来看「形状变了多少」
    stroke(plot, samples(IDENTITY, x0, x1, 400), {
      color: 'var(--bm-fg-a22)',
      width: 1.6,
      dash: '3 5',
    });

    // 变换后：a 管纵向、b 管横向
    stroke(plot, samples(tr, x0, x1, 400), {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    // 取 x = 1 这一列：原图的点明明还在，只是被拉到了新高度
    plot.dot(1, transform(IDENTITY, 1), { r: 4, fill: 'var(--bm-chart-outline)' });
    if (value > plot.yRange[0] + 0.2 && value < plot.yRange[1] - 0.2) {
      plot.dot(1, value, { r: 5.5, fill: 'var(--bm-chart-dot)' });
      label(plot, 1.18, value + 0.3, `g(1) = ${fmt(value, 2)}`, {
        size: 12,
        anchor: 'start',
        color: 'var(--bm-fg-strong)',
      });
    }

    readG1?.set(fmt(value, 2));
  };

  // ── 第三节：反函数 ─────────────────────────────────────────
  let plotC: Plot | null = null;
  let y0 = 3;
  let readX: ReturnType<typeof readout> | null = null;
  let readSpan: ReturnType<typeof readout> | null = null;

  const drawInverse = (): void => {
    const plot = plotC;
    if (!plot) return;
    const [x0, x1] = plot.xRange;
    const [yMin, yMax] = plot.yRange;
    const x = inverseAt(IDENTITY, y0);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 镜子
    plot.segment([yMin, yMin], [yMax, yMax], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '6 5',
    });
    label(plot, yMax - 0.35, yMax - 0.75, 'y = x', {
      size: 12,
      anchor: 'end',
      color: 'var(--bm-fg-muted)',
    });

    // g 与 g⁻¹：一条是实线，一条是它的镜像
    stroke(plot, samples(IDENTITY, x0, x1, 400), {
      color: 'var(--bm-chart-line)',
      width: 3,
    });
    stroke(plot, inverseSamples(IDENTITY, yMin, yMax, 400), {
      color: 'var(--bm-chart-outline)',
      width: 2.6,
      dash: '8 5',
    });
    label(plot, 2.2, transform(IDENTITY, 2.2) + 0.4, 'g', {
      size: 14,
      anchor: 'start',
      color: 'var(--bm-chart-line)',
      weight: 600,
    });
    label(plot, transform(IDENTITY, 2.2) + 0.42, 2.2, 'g⁻¹', {
      size: 14,
      anchor: 'start',
      color: 'var(--bm-fg-muted)',
      weight: 600,
    });

    // 一对点：P = (x, y₀) 在 g 上，P′ = (y₀, x) 就在 g⁻¹ 上
    plot.segment([x, y0], [y0, x], {
      color: 'var(--bm-chart-tick)',
      width: 1.2,
      dash: '4 4',
    });
    plot.dot(x, y0, { r: 6, fill: 'var(--bm-chart-dot)' });
    plot.dot(y0, x, { r: 6, fill: 'var(--bm-chart-dot)' });
    label(plot, x - 0.2, y0 + 0.35, 'P', {
      size: 12,
      anchor: 'end',
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
    label(plot, y0 + 0.22, x - 0.22, 'P′', {
      size: 12,
      anchor: 'start',
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });

    readX?.set(fmt(x, 2));
    readSpan?.set(fmt(Math.abs(y0 - x) * Math.SQRT2, 2));
  };

  return lesson(
    {
      title: '平移只换位置',
      intro: '同一条曲线，只是换了个地方出现。先看它怎么挪过去。',
      seconds: SECONDS,
      captions: [
        '$f(x)=x^3/4$：曲线过原点，两边一升一降。',
        '把每个 $x$ 换成 $x-2$：整条曲线右移 2 格，形状一点没变。',
        '再整体上移 1 格：$g(x)=f(x-2)+1$。',
        '拐点从 $(0,0)$ 挪到 $(2,1)$ —— 平移不改变形状。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotA = newPlot(host, false);
        drawShift(0);
      },
      mountPanel(host) {
        card(host, {
          title: '平移',
          body: '水平改 $x$，竖直改 $y$：两边互不干扰，形状原封不动。',
          formula: 'g(x)=f(x-h)+k',
        });
        readH = readout(host, { label: '右移 h', value: '0' });
        readK = readout(host, { label: '上移 k', value: '0' });
        hint(host, '注意箭头：它同时走了水平 2 格、竖直 1 格。');
        drawShift(0);
      },
      update(t) {
        drawShift(t);
      },
    },
    {
      title: '伸缩与翻折',
      intro: 'a 管纵向、b 管横向；乘上 −1，曲线就翻到对面去。',
      captions: ['拖 a、b 改变形状 —— 它们分别作用在 $y$ 和 $x$ 上。'],
      columns: 1,
      mountFigure(host) {
        plotB = newPlot(host, false);
        drawScale();
      },
      mountPanel(host) {
        slider(host, {
          label: 'a（纵向伸缩）',
          min: 0.2,
          max: 2.2,
          step: 0.1,
          value: params.a,
          onInput(value) {
            params.a = value;
            drawScale();
          },
        });
        toggle(host, {
          label: '翻折 x 轴',
          value: flipX,
          onChange(value) {
            flipX = value;
            drawScale();
          },
        });
        slider(host, {
          label: 'b（横向伸缩）',
          min: 0.2,
          max: 2.2,
          step: 0.1,
          value: params.b,
          onInput(value) {
            params.b = value;
            drawScale();
          },
        });
        toggle(host, {
          label: '翻折 y 轴',
          value: flipY,
          onChange(value) {
            flipY = value;
            drawScale();
          },
        });
        readG1 = readout(host, { label: 'g(1)', value: fmt(transform(effective(), 1), 2) });
        hint(host, '$b$ 越大，曲线在横向被压得越扁：它作用在 $x$ 上。');
        drawScale();
      },
      update() {
        drawScale();
      },
    },
    {
      title: '反函数：交换两个坐标',
      intro: '反函数不做新曲线 —— 它只是把每个点 $(x,y)$ 换成 $(y,x)$。',
      captions: ['拖 $y_0$：P 在 $g$ 上走，P′ 就在 $g^{-1}$ 上走，两点始终关于 $y=x$ 对称。'],
      columns: 1,
      mountFigure(host) {
        plotC = newPlot(host, true);
        drawInverse();
      },
      mountPanel(host) {
        slider(host, {
          label: 'y₀（取点的纵坐标）',
          // 范围与 MIRROR_DOMAIN 一致：y₀ 超出 ±3 时，点 P′ 会落在反函数曲线之外
          min: -2.9,
          max: 2.9,
          step: 0.05,
          value: y0,
          format: (v) => v.toFixed(2),
          onInput(value) {
            y0 = value;
            drawInverse();
          },
        });
        readX = readout(host, { label: 'P 的横坐标 g⁻¹(y₀)', value: fmt(inverseAt(IDENTITY, y0), 2) });
        readSpan = readout(host, {
          label: 'P 到 P′ 的距离',
          value: fmt(Math.abs(y0 - inverseAt(IDENTITY, y0)) * Math.SQRT2, 2),
        });
        hint(host, '把 $g(x)=x^3/4$ 解出 $x$，得到 $g^{-1}(y)=\\sqrt[3]{4y}$。');
        drawInverse();
      },
      update() {
        drawInverse();
      },
    },
  );
}
