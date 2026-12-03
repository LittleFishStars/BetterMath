/**
 * 压缩映射原理
 *
 * 一句话：只要 f 把距离按 q<1 的比例缩短，反复迭代就必然停在一个点上 ——
 * 而且从哪儿出发都一样。
 *
 * 第一节：区间套。f 把 [0,1] 压进 [0.31,0.91]，再压进去…… 一层套一层，
 *        交出来的那一点就是不动点。
 * 第二节：交换角色。点任意初值，看阶梯轨道怎样拐进 x*。
 */
import { clamp01, easeInOutCubic, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import {
  X_STAR,
  contraction,
  lipschitzConstant,
  nestedIntervals,
  shrinkRatio,
} from './math';

const W = 760;
const H = 480;

const TIMER = timing([3.0, 6.0, 3.2]);
const ENDS = TIMER.ends;

const Q_DEMO = 0.6;
const LEVELS = nestedIntervals(Q_DEMO, 5);

/* 一张图里上下两块：上方是 f 的图像，下方是层层收窄的区间 */
const AX_LEFT = 70;
const AX_RIGHT = 690;
const GRAPH_TOP = 58;
const GRAPH_BOTTOM = 214;
const BAR_TOP = 262;
const BAR_STEP = 36;

const axOf = (x: number): number => AX_LEFT + x * (AX_RIGHT - AX_LEFT);
const graphY = (y: number): number => GRAPH_BOTTOM - y * (GRAPH_BOTTOM - GRAPH_TOP);
const barY = (k: number): number => BAR_TOP + k * BAR_STEP;

interface TextOptions {
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}

function label(
  x: number,
  y: number,
  content: string,
  options: TextOptions = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 13,
    'font-weight': options.weight ?? 400,
    fill: options.fill ?? 'var(--bm-fg-muted)',
  });
  node.textContent = content;
  return node;
}

interface Bar {
  rect: SVGRectElement;
  width: SVGTextElement;
}

interface SectionOne {
  bars: Bar[];
}

function buildSectionOne(host: HTMLElement): SectionOne {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': '压缩映射把区间一再压小，最后收成一个不动点',
  });
  const g = el('g', {});
  svg.append(g);

  // ── 上半：f 的图像与对角线 ──
  g.append(
    el('line', {
      x1: AX_LEFT,
      y1: GRAPH_BOTTOM,
      x2: AX_RIGHT,
      y2: GRAPH_TOP,
      stroke: 'var(--bm-chart-outline)',
      'stroke-width': 1.2,
      'stroke-dasharray': '5 5',
    }),
  );
  const points: string[] = [];
  for (let i = 0; i <= 96; i += 1) {
    const x = i / 96;
    points.push(`${axOf(x).toFixed(1)},${graphY(contraction(x, Q_DEMO)).toFixed(1)}`);
  }
  g.append(
    el('polyline', {
      points: points.join(' '),
      fill: 'none',
      stroke: 'var(--bm-chart-line)',
      'stroke-width': 2.4,
      'stroke-linecap': 'round',
    }),
  );
  g.append(
    el('line', {
      x1: AX_LEFT,
      y1: GRAPH_BOTTOM,
      x2: AX_RIGHT,
      y2: GRAPH_BOTTOM,
      class: 'viz__axis',
    }),
  );
  g.append(
    el('line', {
      x1: AX_LEFT,
      y1: GRAPH_BOTTOM,
      x2: AX_LEFT,
      y2: GRAPH_TOP,
      class: 'viz__axis',
    }),
  );
  g.append(label(AX_RIGHT, GRAPH_BOTTOM + 20, 'x', { anchor: 'end', size: 13 }));
  g.append(label(AX_LEFT - 10, GRAPH_TOP - 2, 'f(x)', { anchor: 'end', size: 13 }));
  g.append(
    label(AX_RIGHT - 4, GRAPH_TOP + 4, 'y = x', { anchor: 'end', size: 12 }),
  );
  g.append(label(AX_RIGHT, GRAPH_BOTTOM + 40, '对角线交于不动点', { anchor: 'end', size: 12 }));

  // ── 下半：区间套 ──
  const bars: Bar[] = [];
  for (let k = 0; k < LEVELS.length; k += 1) {
    const y = barY(k);
    const rect = el('rect', {
      x: axOf(0),
      y,
      width: 0,
      height: 14,
      rx: 7,
      fill: `var(--bm-brand-a${14 + k * 8})`,
    });
    const widthText = label(706, y + 12, '', { anchor: 'start', size: 12 });
    g.append(rect, widthText);
    bars.push({ rect, width: widthText });
  }
  g.append(
    el('line', {
      x1: axOf(X_STAR),
      y1: BAR_TOP - 16,
      x2: axOf(X_STAR),
      y2: barY(LEVELS.length - 1) + 22,
      stroke: 'var(--bm-chart-divider)',
      'stroke-width': 1.2,
      'stroke-dasharray': '4 4',
    }),
  );
  g.append(
    label(axOf(X_STAR) + 8, BAR_TOP - 20, 'x* = 0.716', {
      anchor: 'start',
      size: 12,
      fill: 'var(--bm-fg-strong)',
    }),
  );
  g.append(label(AX_LEFT, BAR_TOP - 20, 'f 的逐层像区间', { anchor: 'start', size: 13 }));

  host.append(svg);
  return { bars };
}

/* ────────────────────────── 第二节：阶梯轨道 ────────────────────────── */

const PLOT_W = 640;
const PLOT_H = 560;
const PAD: [number, number, number, number] = [26, 26, 52, 58];
const STEPS = 14;

interface CobwebHost {
  plot: Plot;
  svg: SVGSVGElement;
}

function worldXOf(clientX: number, svg: SVGSVGElement): number {
  const rect = svg.getBoundingClientRect();
  const vbX = ((clientX - rect.left) / Math.max(1, rect.width)) * PLOT_W;
  const left = PAD[3];
  const right = PLOT_W - PAD[1];
  return clamp01((vbX - left) / (right - left));
}

export function createViz() {
  let s1: SectionOne | null = null;
  let widthRead: ReturnType<typeof readout> | null = null;

  const drawSectionOne = (t: number): void => {
    if (!s1) return;
    const { index, local } = phaseOf(t, ENDS);
    const depth = index <= 0 ? 0 : index === 1 ? easeInOutCubic(local) * 5 : 5;

    let current = 0;
    s1.bars.forEach((bar, k) => {
      const p = k === 0 ? 1 : clamp01(depth - (k - 1));
      const from = k === 0 ? LEVELS[0] : LEVELS[k - 1];
      const to = LEVELS[k];
      const a = lerp(from[0], to[0], p);
      const b = lerp(from[1], to[1], p);
      bar.rect.setAttribute('x', String(axOf(a)));
      bar.rect.setAttribute('width', String(Math.max(0, axOf(b) - axOf(a))));
      const alpha = k === 0 ? 1 : smoothstep(0, 0.25, p);
      bar.rect.setAttribute('opacity', String(alpha));
      bar.width.setAttribute('opacity', String(alpha));
      bar.width.textContent = p > 0.98 ? (to[1] - to[0]).toFixed(3) : '';
      if (p >= 0.5) current = k;
    });

    if (widthRead) {
      const [a, b] = LEVELS[current];
      const prev = current === 0 ? [0, 1] : LEVELS[current - 1];
      const ratio = shrinkRatio([prev[0], prev[1]], [a, b]);
      widthRead.set(`${(b - a).toFixed(3)}（缩到 ${(ratio * 100).toFixed(0)}%）`);
    }
  };

  /* ── 第二节 ── */
  let cobweb: CobwebHost | null = null;
  let q = 0.6;
  let x0 = 0.12;
  let reveal = 1;
  let raf = 0;
  let startTime = 0;
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

  let qRead: ReturnType<typeof readout> | null = null;
  let xStarRead: ReturnType<typeof readout> | null = null;
  let errRead: ReturnType<typeof readout> | null = null;
  let x0Slider: ReturnType<typeof slider> | null = null;

  const cobwebPoints = (): Array<[number, number]> => {
    const pts: Array<[number, number]> = [[x0, 0]];
    let x = x0;
    for (let k = 0; k < STEPS; k += 1) {
      const y = contraction(x, q);
      pts.push([x, y]);
      pts.push([y, y]);
      x = y;
    }
    return pts;
  };

  const drawCobweb = (): void => {
    if (!cobweb) return;
    const { plot } = cobweb;
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 4 });
    plot.segment([0, 0], [1, 1], {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '5 5',
      opacity: 0.9,
    });
    plot.curve((x) => contraction(x, q), {
      from: 0,
      to: 1,
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });

    const pts = cobwebPoints();
    const cut = Math.max(2, Math.ceil(reveal * (pts.length - 1)) + 1);
    plot.curve(pts.slice(0, cut), {
      color: 'var(--bm-accent)',
      width: 1.6,
      opacity: 0.9,
    });
    plot.dot(x0, 0, { r: 5, fill: 'var(--bm-accent)', label: 'x₀', labelAt: 'bottom' });
    plot.dot(X_STAR, X_STAR, {
      r: 5,
      fill: 'var(--bm-chart-dot)',
      label: 'x*',
      labelAt: 'right',
    });

    const after = Math.pow(q, STEPS) * Math.abs(x0 - X_STAR);
    qRead?.set(`${q.toFixed(2)}（L ≤ ${lipschitzConstant(q).toFixed(2)}）`);
    xStarRead?.set(X_STAR.toFixed(3));
    errRead?.set(after < 5e-4 ? '＜0.0005' : after.toFixed(4));
  };

  const animate = (): void => {
    raf = 0;
    const p = Math.min(1, (performance.now() - startTime) / 720);
    reveal = p;
    drawCobweb();
    if (p < 1) raf = requestAnimationFrame(animate);
  };

  const kick = (): void => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (reduceMotion) {
      reveal = 1;
      drawCobweb();
      return;
    }
    startTime = performance.now();
    reveal = 0;
    raf = requestAnimationFrame(animate);
  };

  const setInitial = (value: number, animate: boolean): void => {
    x0 = clamp01(value);
    x0Slider?.set(x0);
    if (animate) kick();
    else {
      reveal = 1;
      drawCobweb();
    }
  };

  return lesson(
    {
      title: '区间一再压小',
      intro:
        '压缩映射只做一件事：把任意两点的距离按同一个比例 $q<1$ 缩短。先把这件事画在区间上。',
      seconds: [3.0, 6.0, 3.2],
      captions: [
        '$f$ 把整段 $[0,1]$ 压进 $[0.31,\\,0.91]$，长度只剩六成。',
        '再压一次、再压一次 —— 每一层的像都套在上一层里面。',
        '区间套交于一点，那就是唯一的不动点 $x^*=0.716$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        s1 = buildSectionOne(host);
        drawSectionOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '压缩',
          body: '取 $q=0.6$：$f$ 把任意两点拉近到原来的六成以内，所以迭代必然收敛。',
          formula: '|f(x)-f(y)|\\le q\\,|x-y|',
        });
        widthRead = readout(host, { label: '最新一层的宽度' });
        hint(host, '层数越多，区间越窄；宽度按 $q^{k}$ 掉下去。');
      },
      update(t) {
        drawSectionOne(t);
      },
    },
    {
      title: '点哪儿都收敛',
      intro: '换一个角度：把初值当成可以拖的东西。点击图上任意位置，看轨道怎么拐进不动点。',
      captions: ['任何初值都收敛到同一个不动点 —— 压缩映射原理。'],
      columns: 1,
      mountFigure(host) {
        const plot = new Plot(host, {
          width: PLOT_W,
          height: PLOT_H,
          xDomain: [0, 1],
          yDomain: [0, 1],
          padding: PAD,
          tickCount: 4,
        });
        cobweb = { plot, svg: plot.svg };

        const svg = plot.svg;
        let dragging = false;

        const onDown = (event: PointerEvent): void => {
          dragging = true;
          svg.setPointerCapture?.(event.pointerId);
          setInitial(worldXOf(event.clientX, svg), true);
        };
        const onMove = (event: PointerEvent): void => {
          if (!dragging) return;
          setInitial(worldXOf(event.clientX, svg), false);
        };
        const onUp = (event: PointerEvent): void => {
          dragging = false;
          svg.releasePointerCapture?.(event.pointerId);
        };
        svg.addEventListener('pointerdown', onDown);
        svg.addEventListener('pointermove', onMove);
        svg.addEventListener('pointerup', onUp);
        svg.addEventListener('pointercancel', onUp);
        svg.style.touchAction = 'none';
        svg.style.cursor = 'crosshair';

        reveal = 1;
        drawCobweb();

        return () => {
          if (raf) cancelAnimationFrame(raf);
          svg.removeEventListener('pointerdown', onDown);
          svg.removeEventListener('pointermove', onMove);
          svg.removeEventListener('pointerup', onUp);
          svg.removeEventListener('pointercancel', onUp);
        };
      },
      mountPanel(host) {
        qRead = readout(host, { label: '压缩系数 q' });
        xStarRead = readout(host, { label: '不动点 x*' });
        errRead = readout(host, { label: `${STEPS} 步后的偏差` });

        slider(host, {
          label: '压缩系数 q',
          min: 0.3,
          max: 0.8,
          step: 0.01,
          value: q,
          onInput(value) {
            q = value;
            reveal = 1;
            drawCobweb();
          },
        });
        x0Slider = slider(host, {
          label: '初值 x₀',
          min: 0,
          max: 1,
          step: 0.005,
          value: x0,
          onInput(value) {
            setInitial(value, false);
          },
        });
        hint(
          host,
          'q 越小，阶梯拐得越快；$q$ 逼近 1，收敛就慢得多。本页的 $|f\'|\\le q+2\\pi\\varepsilon<1$。',
        );
        drawCobweb();
      },
    },
  );
}
