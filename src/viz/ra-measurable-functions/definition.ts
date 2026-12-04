/**
 * 可测函数（实变函数 · 第四章 可测函数）
 *
 * 一句话：函数可测，意思是「把每个数值区间拉回来的集合都可测」——
 * 于是可以拿水平集去切，切成一级一级的台阶，从下方逼近它。
 *
 *   ① 水平线扫下来：$\{f<c\}$ 在 $x$ 轴上点亮，从空集长成两段，再长成整段。
 *   ② 简单函数从下方逼近：把值压到 $1/2^n$ 的格子上，台阶贴着曲线往上爬。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  F_MAX,
  alphaOf,
  f,
  gapArea,
  levelMeasure,
  maxGap,
  stairAt,
} from './math';

const PW = 560;
const PH = 360;

const LEVEL_SECONDS = [3.4, 3.6, 3.4];
const T_LEVEL_END = timing(LEVEL_SECONDS).ends;

const STAIR_SECONDS = [2.8, 4.4, 3.6];
const T_STAIR_END = timing(STAIR_SECONDS).ends;
const T_STAIR_MANUAL = T_STAIR_END[1];

const N_MIN = 1;
const N_MAX = 6;

const f3 = (v: number): string => v.toFixed(3);

/* ══ 绘制 ══════════════════════════════════════════════════ */

function newPlot(host: HTMLElement, label: string): Plot {
  const plot = new Plot(host, {
    width: PW,
    height: PH,
    xDomain: [0, 1],
    yDomain: [0, 0.86],
    padding: [24, 24, 42, 52],
  });
  plot.svg.setAttribute('aria-label', label);
  return plot;
}

function drawLevel(plot: Plot, c: number): void {
  plot.clear();
  plot.axes({ xLabel: 'x', grid: false });

  plot.area((x) => f(x), { from: 0, to: 1, baseline: 0, fill: 'var(--bm-chart-area)' });
  plot.curve((x) => f(x), { from: 0, to: 1, color: 'var(--bm-chart-line)', width: 2.8 });

  // 水平线：c
  plot.segment([0, c], [1, c], { color: 'var(--bm-chart-outline)', width: 1.6, dash: '5 4' });
  plot.text(0.985, c + 0.035, `c = ${c.toFixed(2)}`, {
    anchor: 'end',
    size: 12,
    color: 'var(--bm-fg-strong)',
  });

  // 水平集：在 x 轴上点亮
  const a = alphaOf(c);
  const pieces: [number, number][] = a <= 0 ? [] : a >= 0.5 ? [[0, 1]] : [[0, a], [1 - a, 1]];
  for (const [x0, x1] of pieces) {
    plot.segment([x0, 0], [x1, 0], { color: 'var(--bm-accent)', width: 9 });
    for (const x of [x0, x1]) {
      plot.segment([x, 0], [x, c], {
        color: 'var(--bm-accent)',
        width: 1,
        dash: '3 4',
        opacity: 0.5,
      });
    }
  }

  const m = levelMeasure(c);
  plot.textAt(70, 22, `|{ f < c }| = ${f3(m)}`, {
    size: 12,
    color: 'var(--bm-accent)',
    weight: 600,
  });
  plot.textAt(70, 40, `两段的端点：x = ${f3(a)} 与 ${f3(1 - a)}`, {
    size: 11,
    color: 'var(--bm-fg-muted)',
  });
}

function drawStair(plot: Plot, n: number): void {
  plot.clear();
  plot.axes({ xLabel: 'x', grid: false });

  const steps = 260;
  const xs = Array.from({ length: steps + 1 }, (_, i) => i / steps);

  // 缝隙：曲线与台阶之间那块，暖色（这是「还差多少」）
  const upper = xs.map((x) => [x, f(x)] as const);
  const lower = [...xs].reverse().map((x) => [x, stairAt(x, n)] as const);
  const ring = [...upper, ...lower];
  const d = [
    `M ${plot.sx(ring[0][0])} ${plot.sy(ring[0][1])}`,
    ...ring.slice(1).map(([x, y]) => `L ${plot.sx(x).toFixed(2)} ${plot.sy(y).toFixed(2)}`),
    'Z',
  ].join(' ');
  plot.root.append(el('path', { d, fill: 'var(--bm-chart-gap)', opacity: 0.55 }));

  // 台阶本身
  plot.curve(
    xs.map((x) => [x, stairAt(x, n)] as const),
    { color: 'var(--bm-chart-line)', width: 2.2 },
  );
  plot.curve(xs.map((x) => [x, f(x)] as const), {
    color: 'var(--bm-chart-dot)',
    width: 1.8,
    dash: '5 4',
  });

  // 水平格线（层数少的时候才画，多了会糊成一片）
  const step = 1 / 2 ** n;
  if (n <= 4) {
    for (let v = step; v < F_MAX; v += step) {
      plot.segment([0, v], [1, v], {
        color: 'var(--bm-chart-tick)',
        width: 0.8,
        dash: '2 5',
        opacity: 0.5,
      });
    }
  }

  plot.textAt(70, 22, `φ 的台阶高度 2⁻ⁿ = ${f3(step)}`, { size: 12, color: 'var(--bm-fg-default)' });
  plot.textAt(70, 40, `最大缝隙 ${f3(maxGap(n))}　面积差 ≈ ${f3(gapArea(n))}`, {
    size: 12,
    color: 'var(--bm-status-warning)',
    weight: 600,
  });
}

/* ══ 主实现 ════════════════════════════════════════════════ */

export function createViz() {
  let plotL: Plot | null = null;
  let plotS: Plot | null = null;
  let readLevel: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;
  let readArea: ReturnType<typeof readout> | null = null;

  /* 面板滑杆的反向驱动：离开自动动画后由用户接管 */
  let manualN: number | null = null;
  let setProgress: ((t: number) => void) | null = null;
  let currentT = 0;

  const renderLevel = (t: number): void => {
    if (!plotL) return;
    const { index, local } = phaseOf(t, T_LEVEL_END);
    let c: number;
    if (index === 0) c = 0.8 - 0.25 * smoothstep(0.02, 0.98, local);
    else if (index === 1) c = 0.55 - 0.3 * smoothstep(0.02, 0.98, local);
    else c = 0.35;
    drawLevel(plotL, c);
    readLevel?.set(f3(levelMeasure(c)));
  };

  const renderStair = (t: number): void => {
    if (!plotS) return;
    const { index, local } = phaseOf(t, T_STAIR_END);
    let n: number;
    if (manualN !== null && t >= T_STAIR_MANUAL - 1e-9) n = manualN;
    else if (index === 0) n = 1;
    else if (index === 1) n = Math.round(1 + smoothstep(0.05, 0.95, local) * 3);
    else n = N_MAX;
    drawStair(plotS, n);
    readGap?.set(f3(maxGap(n)));
    readArea?.set(f3(gapArea(n)));
  };

  return lesson(
    {
      title: '水平集可测，函数才叫可测',
      intro:
        '对函数，我们能问的最小问题是：$\\{x: f(x)<c\\}$ 有多大？这些集合都量得出来，函数才叫可测。',
      seconds: LEVEL_SECONDS,
      captions: [
        '水平线从顶上扫下来：$c<0.18$ 时什么也没有，越过最小值就开始出现两段。',
        '继续往下扫，两段越拉越长 —— 每段的长度都是 $\\arcsin\\sqrt{s}/\\pi$。',
        '过了最大值 $0.73$，整个 $[0,1]$ 都进来。每个水平集都可测。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotL = newPlot(host, '函数曲线与水平集 {f < c}');
        renderLevel(0);
      },
      mountPanel(host) {
        card(host, {
          title: '可测的意思',
          body: '把每个区间拉回来，得到的集合都可测：',
          formula: 'f^{-1}\\big([a,b)\\big)=\\{f<b\\}\\setminus\\{f<a\\}',
        });
        readLevel = readout(host, { label: '|{ f < c }|', value: '0.000' });
        hint(host, '例子是 $f=0.18+0.55\\sin^2(\\pi x)$，值域 $[0.18,\\,0.73]$。');
      },
      update(t) {
        renderLevel(t);
      },
    },
    {
      title: '用简单函数从下方逼近',
      intro: '横着切成一级一级的台阶：每一级都是一个水平集，所以台阶也是可测的简单函数。',
      seconds: STAIR_SECONDS,
      captions: [
        '只分两级，台阶离曲线很远，缝隙有半个格子那么厚。',
        '分得越细，台阶贴着曲线往上爬，缝隙越来越薄。',
        '每一级都落在 $2^{-6}$ 的格子里，最大缝隙只有 $0.016$ —— 取极限就是 $f$。',
      ],
      columns: 1,
      mountFigure(host, ctx) {
        setProgress = (t) => ctx.setProgress(t);
        plotS = newPlot(host, '简单函数从下方逼近可测函数');
        renderStair(0);
      },
      mountPanel(host) {
        readGap = readout(host, { label: '最大缝隙', value: '0.500' });
        readArea = readout(host, { label: '面积差', value: '0.000' });
        slider(host, {
          label: '层数 2ⁿ',
          min: N_MIN,
          max: N_MAX,
          step: 1,
          value: N_MAX,
          format: (v) => `2^${Math.round(v)}`,
          onInput(value) {
            manualN = Math.round(value);
            // 先把进度推到「台阶已经画出来」的那一幕，改动才看得见
            setProgress?.(Math.max(currentT, T_STAIR_MANUAL + 0.01));
          },
        });
        hint(host, '$\\int_0^1 f = 0.455$；台阶的积分总比它小，差值就是画面里那块暖色。');
      },
      update(t) {
        currentT = t;
        renderStair(t);
      },
    },
  );
}
