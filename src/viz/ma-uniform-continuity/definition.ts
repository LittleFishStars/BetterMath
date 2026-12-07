/**
 * 一致连续性
 *
 * 一句话：$\forall\varepsilon\ \exists\delta$ 里的这个 δ，能不能选得与点无关。
 *
 * 第一节（动画）：把 ε 带贴在 1/x 上不同的位置。x₀ 越靠近 0，曲线越陡，
 *   需要的 δ 越窄；四个位置并排时，δ 的收缩一目了然。
 * 第二节（交互）：拖动 ε 与 x₀，看 δ(x₀) 曲线。1/x 的曲线贴着 0，
 *   换成 x² 就抬起来 —— 抬不抬起来，就是一致不一致。
 */
import { phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import { EPS_DEFAULT, deltaInfimum, neededDelta, reciprocal, square, type Kind } from './math';

const TIMER = timing([2.6, 3.8, 2.8]);
const ENDS = TIMER.ends;

/** 第一节里并排展示的四个位置 */
const FAMILY = [1, 0.5, 0.25, 0.125] as const;

const Y_MAX = 10.4;
/** 1/x 的曲线从 ε 带顶端进入视野，不从 0 附近画到无穷 */
const RECIPROCAL_START = 1 / (Y_MAX * 0.995);

/** 小数的写法：太小的 δ 用科学计数，不然读数全是 0.0000 */
function deltaText(value: number): string {
  if (value === 0) return '0';
  if (value < 0.001) return value.toExponential(2);
  return value.toFixed(4);
}

/** 面板里的 δ(x₀) 小图：一眼看出曲线贴不贴 0 */
function mountMiniChart(host: HTMLElement, label: string): {
  redraw: (kind: Kind, eps: number, x0: number) => void;
} {
  const W = 224;
  const H = 138;
  const padL = 30;
  const padR = 12;
  const padT = 16;
  const padB = 24;

  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': label,
  });
  host.append(svg);

  const text = (
    x: number,
    y: number,
    content: string,
    anchor: 'start' | 'middle' | 'end',
    cls: string,
  ): SVGTextElement => {
    const node = el('text', { x, y, 'text-anchor': anchor, class: cls });
    node.textContent = content;
    return node;
  };

  const redraw = (kind: Kind, eps: number, x0: number): void => {
    const xMax = kind === 'reciprocal' ? 1 : 2;
    const yMax = 0.8;
    const sx = (x: number): number => padL + (Math.min(x, xMax) / xMax) * (W - padL - padR);
    const sy = (value: number): number =>
      H - padB - (Math.min(value, yMax) / yMax) * (H - padT - padB);

    svg.replaceChildren();
    svg.append(
      el('line', { x1: padL, y1: H - padB, x2: W - padR, y2: H - padB, class: 'viz__axis' }),
      el('line', { x1: padL, y1: padT, x2: padL, y2: H - padB, class: 'viz__axis' }),
      text(padL - 6, H - padB + 16, '0', 'end', 'viz__tick-label'),
      text(sx(xMax), H - padB + 16, String(xMax), 'middle', 'viz__tick-label'),
      text(padL - 8, padT + 4, 'δ', 'end', 'viz__tick-label'),
      text(W - padR, H - 4, 'x₀', 'end', 'viz__axis-label'),
    );

    // δ 的下确界：x² 是一条正的水平线；1/x 就是 x 轴本身
    const inf = deltaInfimum(kind, eps);
    if (inf > 0) {
      svg.append(
        el('line', {
          x1: padL,
          y1: sy(inf),
          x2: W - padR,
          y2: sy(inf),
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 1.2,
          'stroke-dasharray': '4 4',
        }),
        text(W - padR - 2, sy(inf) - 5, 'δ*', 'end', 'viz__tick-label'),
      );
    }

    const steps = 90;
    const points: string[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = 0.02 + ((xMax - 0.02) * i) / steps;
      const v = neededDelta(kind, x, eps);
      points.push(`${i === 0 ? 'M' : 'L'}${sx(x).toFixed(1)},${sy(v).toFixed(1)}`);
    }
    svg.append(
      el('path', {
        d: points.join(' '),
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );

    // 当前点 + 到横轴的虚线
    const px = sx(x0);
    const py = sy(neededDelta(kind, x0, eps));
    svg.append(
      el('line', {
        x1: px,
        y1: py,
        x2: px,
        y2: H - padB,
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1,
        'stroke-dasharray': '3 3',
      }),
      el('circle', { cx: px, cy: py, r: 4, fill: 'var(--bm-chart-dot)' }),
    );
  };

  return { redraw };
}

export function createViz() {
  // ── 第一节：动画 ─────────────────────────────────────────
  let plot1: Plot | null = null;
  let mini1: ReturnType<typeof mountMiniChart> | null = null;
  let readX0: ReturnType<typeof readout> | null = null;
  let readDelta: ReturnType<typeof readout> | null = null;

  const trailOf = (t: number): number => {
    const { index, local } = phaseOf(t, ENDS);
    if (index === 0) return within(1, 0.5, smoothstep(0.08, 0.9, local));
    if (index === 1) return within(0.5, 0.125, smoothstep(0.05, 0.92, local));
    return 0.125;
  };

  const drawFirst = (t: number): void => {
    if (!plot1) return;
    const { index, local } = phaseOf(t, ENDS);
    const eps = EPS_DEFAULT;
    const x0 = trailOf(t);
    const y0 = reciprocal(x0);
    const delta = neededDelta('reciprocal', x0, eps);
    // 最后一幕：四个位置的窗口并排，探测窗口退到背景
    const familyAlpha = index === 2 ? smoothstep(0.02, 0.42, local) : 0;
    const probeAlpha = index === 2 ? 1 - 0.55 * smoothstep(0.02, 0.42, local) : 1;

    plot1.clear();
    plot1.axes({ xLabel: 'x', yLabel: 'y' });

    // ε 带（全局淡淡的，窗口内加深）
    plot1.area(() => y0 + eps, {
      baseline: y0 - eps,
      from: 0.02,
      to: 1.015,
      fill: 'var(--bm-brand-a05)',
      steps: 2,
    });

    if (familyAlpha > 0.01) {
      for (const at of FAMILY) {
        const value = reciprocal(at);
        const d = neededDelta('reciprocal', at, eps);
        plot1.area(() => value + eps, {
          baseline: value - eps,
          from: Math.max(0.02, at - d),
          to: at + d,
          fill: 'var(--bm-brand-a18)',
          opacity: familyAlpha,
          steps: 2,
        });
        plot1.segment([at, 0], [at, value], {
          color: 'var(--bm-chart-outline)',
          width: 1,
          dash: '3 4',
          opacity: familyAlpha * 0.9,
        });
        plot1.dot(at, value, {
          r: 3.6,
          fill: 'var(--bm-chart-dot)',
          opacity: familyAlpha,
        });
        plot1.text(at, value + eps + 0.42, `δ≈${deltaText(d)}`, {
          size: 12,
          anchor: 'middle',
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    // 曲线：从 ε 带顶端进入，避免画出无穷
    plot1.curve((x) => reciprocal(x), {
      from: RECIPROCAL_START,
      to: 1.015,
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });

    // 当前点的 ε 窗口
    plot1.area(() => y0 + eps, {
      baseline: y0 - eps,
      from: Math.max(0.02, x0 - delta),
      to: x0 + delta,
      fill: 'var(--bm-brand-a22)',
      opacity: probeAlpha,
      steps: 2,
    });
    plot1.segment([x0 - delta, 0], [x0 - delta, y0 + eps], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
      opacity: probeAlpha,
    });
    plot1.segment([x0 + delta, 0], [x0 + delta, y0 - eps], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
      opacity: probeAlpha,
    });
    plot1.dot(x0, y0, {
      r: 5,
      fill: 'var(--bm-chart-dot)',
      opacity: probeAlpha,
      label: 'x₀',
      labelAt: 'top',
    });
    plot1.textAt(plot1.sx(x0), plot1.sy(0) + 34, `δ = ${deltaText(delta)}`, {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
    plot1.textAt(plot1.width - 156, 28, 'ε = 0.5 的水平带', { size: 12 });

    readX0?.set(x0.toFixed(3));
    readDelta?.set(deltaText(delta));
    mini1?.redraw('reciprocal', eps, x0);
  };

  // ── 第二节：交互 ─────────────────────────────────────────
  let plot2: Plot | null = null;
  let mini2: ReturnType<typeof mountMiniChart> | null = null;
  let state2: Kind = 'reciprocal';
  const eps2 = { value: EPS_DEFAULT };
  const x2 = { value: 0.5 };
  let xSlider: ReturnType<typeof slider> | null = null;
  let readDelta2: ReturnType<typeof readout> | null = null;
  let readInf2: ReturnType<typeof readout> | null = null;

  const drawSecond = (): void => {
    if (!plot2) return;
    const kind = state2;
    const eps = eps2.value;
    const xMax = kind === 'reciprocal' ? 1.02 : 2.05;
    const yMax = kind === 'reciprocal' ? Y_MAX : 4.5;
    const x0 = Math.min(x2.value, kind === 'reciprocal' ? 1 : 2);
    const value = kind === 'reciprocal' ? reciprocal(x0) : square(x0);
    const delta = neededDelta(kind, x0, eps);

    plot2.setDomain([0, xMax], [0, yMax]);
    plot2.clear();
    plot2.axes({ xLabel: 'x', yLabel: 'y' });

    plot2.area(() => value + eps, {
      baseline: Math.max(0, value - eps),
      from: 0,
      to: xMax,
      fill: 'var(--bm-brand-a05)',
      steps: 2,
    });
    plot2.area(() => value + eps, {
      baseline: Math.max(0, value - eps),
      from: Math.max(0, x0 - delta),
      to: Math.min(xMax, x0 + delta),
      fill: 'var(--bm-brand-a22)',
      steps: 2,
    });

    if (kind === 'reciprocal') {
      plot2.curve((x) => reciprocal(x), {
        from: RECIPROCAL_START,
        to: 1.015,
        color: 'var(--bm-chart-line)',
        width: 2.8,
      });
    } else {
      plot2.curve((x) => square(x), {
        from: 0,
        to: 2,
        color: 'var(--bm-chart-line)',
        width: 2.8,
      });
    }

    plot2.segment([x0 - delta, 0], [x0 - delta, value + eps], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });
    plot2.segment([x0 + delta, 0], [x0 + delta, Math.max(0, value - eps)], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });
    plot2.dot(x0, value, { r: 5, fill: 'var(--bm-chart-dot)', label: 'x₀', labelAt: 'top' });
    plot2.textAt(plot2.sx(x0), plot2.sy(0) + 34, `δ = ${deltaText(delta)}`, {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
    plot2.textAt(plot2.width - 156, 28, `ε = ${eps.toFixed(2)} 的水平带`, { size: 12 });

    readDelta2?.set(deltaText(delta));
    readInf2?.set(
      kind === 'reciprocal' ? '0（x₀→0⁺ 时）' : deltaText(deltaInfimum('square', eps)),
    );
    mini2?.redraw(kind, eps, x0);
  };

  return lesson(
    {
      title: 'δ 能不能选得与点无关',
      intro:
        '一致连续：同一个 $\\varepsilon$，要有一个对所有的点都管用的 $\\delta$。',
      seconds: [2.6, 3.8, 2.8],
      captions: [
        '同一个 $\\varepsilon=0.5$，先把窗口挪到 $x_0=1$ 附近。',
        '越靠近 0 曲线越陡，需要的 $\\delta$ 越来越窄。',
        '同样 $\\varepsilon$ 下，$\\delta$ 随 $x_0\\to0$ 一起趋于 0。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot1 = new Plot(host, {
          width: 720,
          height: 470,
          xDomain: [0, 1.02],
          yDomain: [0, Y_MAX],
        });
        drawFirst(0);
      },
      mountPanel(host) {
        card(host, {
          title: '一致连续',
          body:
            '$\\forall\\varepsilon>0\\ \\exists\\delta>0$，使得 $\\forall x_0,x$：$|x-x_0|<\\delta\\Rightarrow|f(x)-f(x_0)|<\\varepsilon$。',
        });
        readX0 = readout(host, { label: '当前 x₀' });
        readDelta = readout(host, { label: '所需 δ（x₀ 处）' });
        mini1 = mountMiniChart(host, '所需 δ 随点的位置变化曲线');
        hint(host, '播放看四个位置的 $\\delta$ 收缩。');
      },
      update(t) {
        drawFirst(t);
      },
    },
    {
      title: '换 $x^2$ 再看',
      intro: '把函数换成 $x^2$：$\\delta$ 会跟着点降下去吗？',
      captions: [
        '拖动 $\\varepsilon$ 与 $x_0$：$\\delta(x_0)$ 贴着 0，就找不到统一的 $\\delta$。',
      ],
      columns: 1,
      mountFigure(host) {
        plot2 = new Plot(host, {
          width: 720,
          height: 470,
          xDomain: [0, 1.02],
          yDomain: [0, Y_MAX],
        });
        drawSecond();
      },
      mountPanel(host) {
        slider(host, {
          label: 'ε（ε 带的半高）',
          min: 0.15,
          max: 1.2,
          step: 0.05,
          value: eps2.value,
          format: (v) => v.toFixed(2),
          onInput(value) {
            eps2.value = value;
            drawSecond();
          },
        });
        xSlider = slider(host, {
          label: 'x₀（窗口中心）',
          min: 0.02,
          max: 1,
          step: 0.005,
          value: x2.value,
          format: (v) => v.toFixed(3),
          onInput(value) {
            x2.value = value;
            drawSecond();
          },
        });
        toggle(host, {
          label: '换成 f(x)=x²',
          onChange(value) {
            state2 = value ? 'square' : 'reciprocal';
            const max = value ? 2 : 1;
            if (xSlider) xSlider.input.max = String(max);
            if (x2.value > max) {
              x2.value = max;
              xSlider?.set(max);
            }
            drawSecond();
          },
        });
        readDelta2 = readout(host, { label: '所需 δ（x₀ 处）' });
        readInf2 = readout(host, { label: 'δ*（x₀ 全取遍的下确界）' });
        mini2 = mountMiniChart(host, '当前函数所需 δ 随点的位置变化曲线');
        hint(host, '滑杆调 $\\varepsilon$ 与 $x_0$，按钮切换 $f(x)=x^2$，看右下 $\\delta(x_0)$ 曲线。');
        drawSecond();
      },
      update() {
        // 无时间轴：交互自己驱动重绘
      },
    },
  );
}
