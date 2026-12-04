/**
 * 定积分的性质与中值定理
 *
 * 一句话：曲边梯形的面积，总能用某个高度的矩形原样替代 —— 那个高度就是某点的函数值。
 *
 * 第一节（4 幕）：
 *   ① 面积算得出来（F(b) − F(a)），可它「平均有多高」还没有答案；
 *   ② 用区间上的最小值、最大值各搭一个矩形，面积被夹在中间；
 *   ③ 把矩形高度从 m 一路抬到 M：矩形与曲边梯形的面积差由负变正，中途必然归零；
 *   ④ 归零处的高度就是 f(ξ)：中值定理，矩形与曲边梯形面积相等。
 *
 * 第二节：可加性交给读者拖 —— 分割点怎么挪，左右两块之和都不变。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { A, B, F, INTEGRAL, MAX, MEAN, MIN, XI, f, gap, rectArea } from './math';

const SECONDS = [3.0, 3.8, 5.0, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const WIDTH = 760;
const HEIGHT = 392;
const X_DOMAIN = [-0.16, 3.16] as const;
const Y_DOMAIN = [0, 3.0] as const;

interface LabelOptions {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

/** 带透明度的文字：`Plot.text` 没这个参数，淡入时字会先冒出来 */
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
    padding: [26, 30, 42, 56],
    tickCount: 5,
  });
}

/** 这一帧的矩形高度 h 与各块图层的可见度 */
function levelAt(t: number): { index: number; local: number; h: number } {
  const { index, local } = phaseOf(t, ENDS);
  if (index === 0 || index === 1) return { index, local, h: index === 1 ? MIN : MEAN };
  if (index === 2) return { index, local, h: lerp(MIN, MAX, smoothstep(0.05, 0.95, local)) };
  // 第四幕：从 M 收回到刚刚归零的位置，画面连续
  return { index, local, h: lerp(MAX, MEAN, smoothstep(0.05, 0.55, local)) };
}

export function createViz() {
  let plotMain: Plot | null = null;
  let readH: ReturnType<typeof readout> | null = null;
  let readRect: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;

  // ── 第一节：找那个等面积的高度 ─────────────────────────────
  const drawMain = (t: number): void => {
    const plot = plotMain;
    if (!plot) return;
    const { index, local, h } = levelAt(t);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 曲边梯形：主角，始终在
    plot.area((x) => f(x), { from: A, to: B, baseline: 0, fill: 'var(--bm-chart-area)' });
    plot.curve((x) => f(x), { from: A, to: B, color: 'var(--bm-chart-line)', width: 3 });

    // ② 夹逼：最小值、最大值各搭一个矩形的高度线
    const boundIn = index === 1 ? smoothstep(0.05, 0.4, local) : index >= 2 ? 1 : 0;
    if (boundIn > 0.01) {
      for (const [level, name, tone] of [
        [MIN, 'm', 'var(--bm-chart-outline)'],
        [MAX, 'M', 'var(--bm-chart-outline)'],
      ] as const) {
        plot.segment([A, level], [B, level], {
          color: tone,
          width: 1.4,
          dash: '6 5',
          opacity: 0.85 * boundIn,
        });
        label(plot, A - 0.05, level + 0.06, name, {
          size: 12,
          anchor: 'end',
          color: 'var(--bm-fg-muted)',
          opacity: boundIn,
        });
      }
    }

    // ③④ 等面积矩形：高度 h 的那一条水平线 + 矩形轮廓
    const rectIn = index >= 1 ? (index === 1 ? smoothstep(0.35, 0.8, local) : 1) : 0;
    if (rectIn > 0.01) {
      plot.rect(A, 0, B - A, h, {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.24 * rectIn,
        stroke: 'var(--bm-chart-outline)',
        strokeWidth: 1.6,
        dash: '7 5',
        rx: 0,
      });
      // 暖色：曲线与高度线 h 之间的那一条（面积恒为正；
      // 「矩形 − 曲边梯形」的有正有负由右侧读数给出）
      const diff = Math.abs(gap(h));
      const gapIn = Math.min(1, diff / 0.25) * rectIn;
      if (gapIn > 0.01) {
        plot.area((x) => f(x), {
          from: A,
          to: B,
          baseline: h,
          fill: 'var(--bm-chart-gap)',
          opacity: 0.42 * gapIn,
        });
      }
      label(plot, B + 0.02, h + 0.05, `h = ${fmt(h, 2)}`, {
        size: 12,
        anchor: 'start',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: rectIn,
      });
      plot.textAt(WIDTH - 34, 30, `矩形 ${fmt(rectArea(h), 2)}`, {
        anchor: 'end',
        size: 14,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 面积读数（曲边梯形本身）
    plot.textAt(WIDTH - 34, 52, `曲边梯形 ${fmt(INTEGRAL, 2)}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-chart-line)',
    });

    // ④ ξ 与 f(ξ)：只有高度正好等于平均值时才出现
    const xi = XI;
    // 等 h 收敛到平均值之后再亮出 ξ，否则 ξ 点的水平线与矩形顶边对不上
    const xiIn = index === 3 ? smoothstep(0.58, 0.85, local) : 0;
    if (xiIn > 0.01) {
      plot.segment([xi, 0], [xi, f(xi)], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '5 4',
        opacity: xiIn,
      });
      plot.dot(xi, f(xi), { r: 6, fill: 'var(--bm-chart-dot)', opacity: xiIn });
      label(plot, xi + 0.08, f(xi) + 0.1, `ξ ≈ ${fmt(xi, 2)}，f(ξ) ≈ ${fmt(f(xi), 2)}`, {
        size: 12,
        anchor: 'start',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: xiIn,
      });
    }

    readH?.set(fmt(h, 3));
    readRect?.set(fmt(rectArea(h), 3));
    readGap?.set(`${gap(h) >= 0 ? '+' : '−'}${fmt(Math.abs(gap(h)), 3)}`);
  };

  // ── 第二节：区间可加性 ─────────────────────────────────────
  let cut = 1.35;
  let plotAdd: Plot | null = null;
  let readLeft: ReturnType<typeof readout> | null = null;
  let readRight: ReturnType<typeof readout> | null = null;
  let readTotal: ReturnType<typeof readout> | null = null;

  const drawAdd = (): void => {
    const plot = plotAdd;
    if (!plot) return;
    const left = F(cut) - F(A);
    const right = F(B) - F(cut);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
    plot.area((x) => f(x), { from: A, to: cut, baseline: 0, fill: 'var(--bm-chart-fill)' });
    plot.area((x) => f(x), { from: cut, to: B, baseline: 0, fill: 'var(--bm-chart-area)' });
    plot.curve((x) => f(x), { from: A, to: B, color: 'var(--bm-chart-line)', width: 3 });
    plot.segment([cut, 0], [cut, f(cut)], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '6 5',
    });
    plot.dot(cut, f(cut), { r: 5.5, fill: 'var(--bm-chart-dot)' });
    label(plot, cut, -0.14, 'c', { size: 12, color: 'var(--bm-fg-strong)' });
    label(plot, (A + cut) / 2, 0.35, `左 ${fmt(left, 2)}`, { size: 12, color: 'var(--bm-fg-strong)' });
    label(plot, (cut + B) / 2, 0.35, `右 ${fmt(right, 2)}`, { size: 12, color: 'var(--bm-fg-strong)' });
    plot.textAt(WIDTH - 34, 30, `左 + 右 = ${fmt(left + right, 3)}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-accent)',
    });

    readLeft?.set(fmt(left, 3));
    readRight?.set(fmt(right, 3));
    readTotal?.set(fmt(left + right, 3));
  };

  return lesson(
    {
      title: '找一个等面积的矩形',
      intro: '曲边梯形的面积算得出来，可它「平均有多高」？一定存在某个高度，能把它换成矩形。',
      seconds: SECONDS,
      captions: [
        '面积定下来了，可「平均高度」还是个问号。',
        '用区间上的最小值、最大值各围一个矩形：面积被它们夹在中间。',
        '把高度从 $m$ 抬到 $M$：矩形比曲边梯形少了多少，中间必然有一次为零。',
        '踩到 0 的高度就是 $f(\\xi)$：矩形与曲边梯形面积相等。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotMain = makePlot(host);
        drawMain(0);
      },
      mountPanel(host) {
        card(host, {
          title: '积分中值定理',
          body: '$f$ 连续时，至少存在一点 $\\xi$，使矩形与曲边梯形等面积。',
          formula: '\\int_a^b f = f(\\xi)(b-a)',
        });
        readH = readout(host, { label: '矩形高度 h', value: '—' });
        readRect = readout(host, { label: '矩形面积 h(b−a)', value: '—' });
        readGap = readout(host, { label: '差（矩形 − 曲边梯形）', value: '—' });
        hint(host, '高度低于平均值时差为负，高于时为正 —— 变号处就是我们要的点。');
        drawMain(0);
      },
      update(t) {
        drawMain(t);
      },
    },
    {
      title: '分割点随便挪',
      captions: ['拖动分割点：左右两块怎么分，加起来永远是同一个面积。'],
      columns: 1,
      mountFigure(host) {
        plotAdd = makePlot(host);
        drawAdd();
      },
      mountPanel(host) {
        slider(host, {
          label: '分割点 c',
          min: 0.2,
          max: 2.8,
          step: 0.01,
          value: cut,
          format: (v) => v.toFixed(2),
          onInput(value) {
            cut = value;
            drawAdd();
          },
        });
        readLeft = readout(host, { label: '∫ 从 a 到 c', value: fmt(F(cut) - F(A), 3) });
        readRight = readout(host, { label: '∫ 从 c 到 b', value: fmt(F(B) - F(cut), 3) });
        readTotal = readout(host, { label: '合计', value: fmt(INTEGRAL, 3) });
        hint(host, '这就是可加性：$\\int_a^b=\\int_a^c+\\int_c^b$，与 $c$ 取在哪无关。');
        drawAdd();
      },
    },
  );
}
