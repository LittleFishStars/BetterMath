/**
 * 变上限积分与牛顿-莱布尼茨
 *
 * 一句话：面积函数的增长速度，就是曲线此刻的高度 —— 于是求面积变成求原函数。
 *
 * 第一节（4 幕）：
 *   ① 上限从 0 推到 x：曲线下的面积一路长出来，它本身就是个函数 F(x)；
 *   ② 再往前挪 h：多出来的是一条高 f(x)、宽 h 的细条，暖色那块是近似误差；
 *   ③ h 收窄：差商 ΔF/h 从 1.14 一路贴回 f(x)=1.40，暖色块跟着缩没；
 *   ④ 走满 [a,b]：整块面积 = F(b) − F(a)，牛顿-莱布尼茨。
 *
 * 第二节：上限交给读者拖。上下两幅图联动 ——
 * 上面面积长多少，下面 F 曲线的斜率就是多少（斜率三角形的高恒等于 f(x)）。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { A, B, F, diffQuotient, f, quotientGap } from './math';

const SECONDS = [2.6, 3.6, 4.4, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const WIDTH = 760;
/** 上图（被积函数）与下图（面积函数）各自的高度 */
const H_F = 236;
const H_G = 252;

const X_DOMAIN = [0, 4.4] as const;
const Y_F = [0, 2.1] as const;
const Y_G = [0, 4.8] as const;

/** 讲导数的那一点：f 在这里中等上升，条带误差看得见、也收得回去 */
const X0 = 1.9;
/** 条带宽度：先大后小 */
const H_BIG = 0.55;
const H_SMALL = 0.045;
/** 第二节拖上限的上界：留出斜率三角形的余量 */
const X_PROBE_MAX = 2.8;

interface LabelOptions {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

/**
 * 带透明度的文字。
 *
 * `Plot.text` 没有 opacity（淡入时会出现「轴还没到、字先冒出来」），
 * 这里补一个；轴标签仍走 `plot.axes`，和轴同层。
 */
function label(plot: Plot, x: number, y: number, text: string, options: LabelOptions = {}): void {
  const node = el('text', {
    x: plot.sx(x),
    y: plot.sy(y),
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 15,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

/** 上图：被积函数 f 与它下面的面积 */
function makeFPlot(host: HTMLElement): Plot {
  return new Plot(host, {
    width: WIDTH,
    height: H_F,
    xDomain: X_DOMAIN,
    yDomain: Y_F,
    padding: [26, 30, 40, 54],
    tickCount: 5,
  });
}

/** 下图：面积函数 F 与它在某点的切线 */
function makeGPlot(host: HTMLElement): Plot {
  return new Plot(host, {
    width: WIDTH,
    height: H_G,
    xDomain: X_DOMAIN,
    yDomain: Y_G,
    padding: [26, 30, 42, 54],
    tickCount: 5,
  });
}

interface Story {
  index: number;
  local: number;
  /** 面积长到哪儿 */
  xEnd: number;
  /** 条带宽度 */
  h: number;
  /** 条带（含暖色误差块）的可见度 */
  strip: number;
}

/** 把 t 翻译成这一帧的全部可视化状态：只依赖 t，任意中间态都合法 */
function storyAt(t: number): Story {
  const { index, local } = phaseOf(t, ENDS);

  if (index === 0) {
    return { index, local, xEnd: lerp(0.25, X0, smoothstep(0.05, 0.95, local)), h: 0, strip: 0 };
  }
  if (index === 1) {
    const h = H_BIG * smoothstep(0.04, 0.3, local);
    return { index, local, xEnd: X0 + h, h, strip: 1 };
  }
  if (index === 2) {
    const h = lerp(H_BIG, H_SMALL, smoothstep(0.08, 0.9, local));
    return { index, local, xEnd: X0 + h, h, strip: 1 };
  }
  return {
    index,
    local,
    xEnd: lerp(X0 + H_SMALL, B, smoothstep(0.08, 0.82, local)),
    h: H_SMALL,
    strip: 1 - smoothstep(0.12, 0.45, local),
  };
}

export function createViz() {
  let plotF: Plot | null = null;
  let plotG: Plot | null = null;

  let readX: ReturnType<typeof readout> | null = null;
  let readArea: ReturnType<typeof readout> | null = null;
  let readQuotient: ReturnType<typeof readout> | null = null;
  let readF: ReturnType<typeof readout> | null = null;

  // ── 第一节：面积函数怎么长出来 ─────────────────────────────
  const drawStory = (t: number): void => {
    const pf = plotF;
    const pg = plotG;
    if (!pf || !pg) return;

    const s = storyAt(t);
    const yEnd = f(s.xEnd);
    const area = F(s.xEnd);

    // 上图：面积 + 条带 + 被积函数
    pf.clear();
    pf.axes({ grid: false, xLabel: 't', yLabel: 'f' });
    pf.area((u) => f(u), { from: A, to: s.xEnd, baseline: 0, fill: 'var(--bm-chart-area)' });

    if (s.strip > 0.01 && s.h > 0.004) {
      // 细条：高取 f(X0)、宽取 h —— 它就是 ΔF 的一次近似
      pf.rect(X0, 0, s.h, f(X0), {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.5 * s.strip,
        rx: 0,
      });
      // 暖色：细条与真实增量之差（误差），只在这一处用暖色
      pf.area((u) => f(u), {
        from: X0,
        to: X0 + s.h,
        baseline: f(X0),
        fill: 'var(--bm-chart-gap)',
        opacity: 0.66 * s.strip,
      });
      label(pf, X0 + s.h / 2, f(X0) + 0.12, 'f(x)·h', {
        size: 14,
        color: 'var(--bm-fg-strong)',
        opacity: s.strip,
      });
    }

    pf.curve((u) => f(u), { from: A, to: s.xEnd, color: 'var(--bm-chart-line)', width: 3 });
    pf.segment([s.xEnd, 0], [s.xEnd, yEnd], {
      color: 'var(--bm-chart-outline)',
      width: 1.3,
      dash: '5 5',
    });
    pf.dot(s.xEnd, yEnd, { r: 5, fill: 'var(--bm-chart-dot)' });
    label(pf, s.xEnd, -0.15, 'x', { size: 16, color: 'var(--bm-fg-strong)' });
    label(pf, 0.08, 1.94, '曲线下的面积就是 F(x)', {
      size: 13,
      anchor: 'start',
      color: 'var(--bm-fg-muted)',
      opacity: s.index === 0 ? 1 : 0.55,
    });

    // 下图：面积函数 F 与切线
    pg.clear();
    pg.setDomain([A, s.xEnd], Y_G);
    pg.axes({ grid: false, xLabel: 'x', yLabel: 'F' });
    pg.curve((u) => F(u), { from: A, to: s.xEnd, color: 'var(--bm-chart-line)', width: 3 });
    pg.segment([s.xEnd, 0], [s.xEnd, area], {
      color: 'var(--bm-chart-outline)',
      width: 1.3,
      dash: '5 5',
    });
    pg.dot(s.xEnd, area, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    label(pg, s.xEnd, -0.34, 'x', { size: 16, color: 'var(--bm-fg-strong)' });

    // 切线：第二幕末淡入、第四幕淡出
    const tanIn =
      s.index === 2 ? smoothstep(0.1, 0.45, s.local) : s.index === 3 ? 1 - smoothstep(0.05, 0.35, s.local) : 0;
    if (tanIn > 0.01) {
      const fy = F(X0);
      const slope = f(X0);
      const span = 0.55;
      pg.segment([X0 - span, fy - slope * span], [X0 + span, fy + slope * span], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        dash: '7 5',
        opacity: tanIn,
      });
      // 斜率三角形：横走 1，竖升高 f(x)
      pg.segment([X0, fy], [X0 + 1, fy], {
        color: 'var(--bm-chart-tick)',
        width: 1.3,
        dash: '4 4',
        opacity: tanIn,
      });
      pg.segment([X0 + 1, fy], [X0 + 1, fy + slope], {
        color: 'var(--bm-chart-tick)',
        width: 1.3,
        dash: '4 4',
        opacity: tanIn,
      });
      label(pg, X0 + 0.5, fy - 0.16, '1', {
        size: 13,
        color: 'var(--bm-fg-muted)',
        opacity: tanIn,
      });
      label(pg, X0 + 1.08, fy + slope / 2, `斜率 ${fmt(slope, 2)} = f(x)`, {
        size: 14,
        anchor: 'start',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: tanIn,
      });
    }

    // 牛顿-莱布尼茨：整段面积 = F(b) − F(a)
    const nlIn = s.index === 3 ? smoothstep(0.3, 0.72, s.local) : 0;
    if (nlIn > 0.01) {
      const top = F(B);
      pg.segment([B, 0], [B, top], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        dash: '6 5',
        opacity: nlIn,
      });
      pg.textAt(WIDTH - 40, 30, `F(b) − F(a) = ${fmt(top, 3)}`, {
        anchor: 'end',
        size: 15,
        color: 'var(--bm-accent)',
      });
      label(pg, B - 0.1, top + 0.16, 'F(b)', {
        size: 14,
        anchor: 'end',
        color: 'var(--bm-fg-strong)',
        opacity: nlIn,
      });
    }

    // 面板读数：图形、读数、动画同源（都读 s）
    readX?.set(fmt(s.xEnd, 2));
    readArea?.set(fmt(area, 3));
    readF?.set(fmt(yEnd, 3));
    if (s.h > 0.01) {
      const q = diffQuotient(X0, s.h);
      readQuotient?.set(`${fmt(q, 3)}（与 f 差 ${fmt(quotientGap(X0, s.h) * 100, 1)}%）`);
    } else {
      readQuotient?.set('—');
    }
  };

  // ── 第二节：把上限交给读者 ─────────────────────────────────
  let probeX = 1.55;
  let plotProbeF: Plot | null = null;
  let plotProbeG: Plot | null = null;
  let readProbeX: ReturnType<typeof readout> | null = null;
  let readProbeArea: ReturnType<typeof readout> | null = null;
  let readProbeF: ReturnType<typeof readout> | null = null;

  const drawProbe = (): void => {
    const pf = plotProbeF;
    const pg = plotProbeG;
    if (!pf || !pg) return;

    const x = probeX;
    const y = f(x);
    const area = F(x);

    pf.clear();
    pf.axes({ grid: false, xLabel: 't', yLabel: 'f' });
    pf.area((u) => f(u), { from: A, to: x, baseline: 0, fill: 'var(--bm-chart-area)' });
    pf.curve((u) => f(u), { from: A, to: B, color: 'var(--bm-chart-line)', width: 3 });

    // 上图只做一件事：把「此刻的高度 f(x)」标出来，它就是下面切线的斜率
    pf.segment([x, 0], [x, y], { color: 'var(--bm-chart-outline)', width: 1.3, dash: '5 5' });
    pf.dot(x, y, { r: 5.5, fill: 'var(--bm-chart-dot)' });

    label(pf, x, y + 0.14, `f(x) = ${fmt(y, 2)}`, {
      size: 14,
      color: 'var(--bm-accent)',
      weight: 600,
    });
    label(pf, (A + x) / 2, 1.92, `面积 ${fmt(area, 2)}`, {
      size: 14,
      color: 'var(--bm-fg-muted)',
    });


    pg.clear();
    pg.axes({ grid: false, xLabel: 'x', yLabel: 'F' });
    pg.curve((u) => F(u), { from: A, to: B, color: 'var(--bm-chart-line)', width: 3 });
    const slope = y;
    // 切线 + 斜率三角形：横走 1，升高 f(x) —— 升高的量正是上图曲线的高度
    const span = 0.55;
    pg.segment([x - span, area - slope * span], [x + span, area + slope * span], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '7 5',
    });
    pg.segment([x, area], [x + 1, area], { color: 'var(--bm-chart-tick)', width: 1.2, dash: '4 4' });
    pg.segment([x + 1, area], [x + 1, area + slope], {
      color: 'var(--bm-chart-tick)',
      width: 1.2,
      dash: '4 4',
    });
    pg.segment([x, 0], [x, area], { color: 'var(--bm-chart-tick)', width: 1.2, dash: '4 4' });
    pg.dot(x, area, { r: 6, fill: 'var(--bm-chart-dot)' });
    label(pg, x + 0.5, area - 0.2, '1', { size: 13, color: 'var(--bm-fg-muted)' });
    label(pg, x + 1.06, area + slope / 2, `升 ${fmt(slope, 2)}`, {
      size: 14,
      anchor: 'start',
      color: 'var(--bm-accent)',
      weight: 600,
    });
    label(pg, x - 0.08, area + 0.26, `F(x) = ${fmt(area, 2)}`, {
      size: 14,
      anchor: 'end',
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });


    readProbeX?.set(fmt(x, 2));
    readProbeArea?.set(fmt(area, 3));
    readProbeF?.set(fmt(y, 3));
  };

  return lesson(
    {
      title: '面积函数怎么长出来',
      intro: '曲线下的面积，从 $a$ 一路量到 $x$ —— 它本身就是一个函数。',
      seconds: SECONDS,
      captions: [
        '上限往前挪一点，面积就长大一块：面积是上限的函数 $F(x)$。',
        '多出来的这一条，高约 $f(x)$、宽为 $h$，所以 $\\Delta F \\approx f(x)h$。',
        '把 $h$ 收窄，$\\Delta F/h$ 就贴回 $f(x)$：面积的导数是被积函数。',
        '于是 $\\int_a^b f\\,dt = F(b) - F(a)$：求面积变成求原函数。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotF = makeFPlot(host);
        plotG = makeGPlot(host);
        drawStory(0);
      },
      mountPanel(host) {
        card(host, {
          title: '面积函数',
          body: '它记的是「从 $a$ 攒到 $x$ 有多少面积」，所以它是 $x$ 的函数。',
          formula: 'F(x)=\\int_a^x f(t)\\,\\mathrm{d}t',
        });
        readX = readout(host, { label: '上限 x', value: '—' });
        readArea = readout(host, { label: '面积 F(x)', value: '—' });
        readQuotient = readout(host, { label: '差商 ΔF/h', value: '—' });
        readF = readout(host, { label: '被积函数 f(x)', value: '—' });
        hint(host, '暖色那块是 $f(x)h$ 与真实增量的差：$h$ 越小，它越快消失。');
        drawStory(0);
      },
      update(t) {
        drawStory(t);
      },
    },
    {
      title: '拖一拖上限',
      captions: ['拖动上限：面积随它增长，而它增长的速度永远是当前的 $f(x)$。'],
      columns: 1,
      mountFigure(host) {
        plotProbeF = makeFPlot(host);
        plotProbeG = makeGPlot(host);
        drawProbe();
      },
      mountPanel(host) {
        slider(host, {
          label: '上限 x',
          min: 0.3,
          max: X_PROBE_MAX,
          step: 0.01,
          value: probeX,
          format: (v) => v.toFixed(2),
          onInput(value) {
            probeX = value;
            drawProbe();
          },
        });
        readProbeX = readout(host, { label: '上限 x', value: fmt(probeX, 2) });
        readProbeArea = readout(host, { label: '面积 F(x)', value: fmt(F(probeX), 3) });
        readProbeF = readout(host, { label: 'f(x) = F′(x)', value: fmt(f(probeX), 3) });
        hint(host, '上面三角形竖边的高，就是下面那条切线的斜率。');
        drawProbe();
      },
    },
  );
}