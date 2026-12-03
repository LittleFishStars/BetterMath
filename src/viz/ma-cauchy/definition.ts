/**
 * 柯西收敛准则
 *
 * 一句话：数列收敛的判据可以只谈自己 ——「尾巴上的任意两项越来越近」，
 * 完全不必先知道极限是谁。
 *
 * 第一节：收敛列 a_n = 1 + (−1)ⁿ/n，把 N 后面的尾巴一次次剪短，看带宽→0；
 * 第二节：换成调和级数 —— 相邻项差 1/n 也趋于 0，可一对尾巴之差卡在 ln 2。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  LIMIT,
  LN2,
  harmonicPairGap,
  tailDiameter,
  tailRange,
  terms,
} from './math';

const SECONDS = [3.2, 4.0, 4.4, 3.8];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const N_DOTS = 32;
const WIDTH = 760;
const HEIGHT = 400;
const X_DOMAIN = [0.5, 32.6] as const;
const Y_DOMAIN = [-0.12, 1.62] as const;

/** 第一节里 N 走过的范围 */
const N_FROM = 8;
const N_TO = 26;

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
    'font-size': options.size ?? 15,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

export function createViz() {
  // ── 第一节：把尾巴剪短 ─────────────────────────────────────
  let plotA: Plot | null = null;
  let readN: ReturnType<typeof readout> | null = null;
  let readWidth: ReturnType<typeof readout> | null = null;
  let readPair: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS);

    const marker = index === 0 ? Math.min(N_DOTS, 1 + Math.floor(local * (N_DOTS + 2))) : N_DOTS;
    const N = index <= 1 ? (index === 0 ? 0 : N_FROM) : index === 2
        ? Math.min(N_TO, N_FROM + Math.floor(smoothstep(0.06, 0.94, local) * (N_TO - N_FROM + 1)))
        : N_TO;
    const cutIn = index === 0 ? 0 : index === 1 ? smoothstep(0.0, 0.25, local) : 1;
    const [x0, x1] = plot.xRange;

    plot.clear();
    plot.axes({ grid: false, xLabel: 'n', yLabel: 'aₙ' });

    // 极限线：柯西准则不需要它，所以它在这里只是参照
    plot.segment([x0, LIMIT], [x1, LIMIT], {
      color: 'var(--bm-chart-divider)',
      width: 1.4,
      dash: '6 5',
      opacity: 0.9,
    });
    label(plot, x1 - 0.4, LIMIT - 0.1, '1', {
      size: 14,
      anchor: 'end',
      color: 'var(--bm-fg-muted)',
    });

    // 点列
    const values = terms(marker);
    values.forEach((value, i) => {
      const n = i + 1;
      const inTail = N > 0 && n > N;
      plot.segment([n, LIMIT], [n, value], {
        color: 'var(--bm-chart-fill)',
        width: 1.4,
        opacity: inTail ? 0.85 : 0.35,
      });
      plot.dot(n, value, {
        r: inTail ? 4.6 : 3.6,
        fill: inTail ? 'var(--bm-chart-dot)' : 'var(--bm-chart-fill)',
      });
    });

    // 尾部：把 N 之后的那一截框出来
    if (N > 0 && cutIn > 0.01) {
      const { low, high } = tailRange(N);
      const from = N + 0.5;
      plot.rect(from, low, x1 - from, high - low, {
        fill: 'var(--bm-chart-area)',
        opacity: cutIn,
      });
      plot.segment([from, low], [x1, low], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '5 5',
        opacity: cutIn,
      });
      plot.segment([from, high], [x1, high], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '5 5',
        opacity: cutIn,
      });
      plot.segment([from, Y_DOMAIN[0]], [from, Y_DOMAIN[1]], {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '5 5',
        opacity: cutIn,
      });
      label(plot, from + 0.5, Y_DOMAIN[1] - 0.1, `N = ${N}`, {
        size: 15,
        anchor: 'start',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: cutIn,
      });

      // 带宽：一条竖直的尺子，量的是尾部最上到最下
      const ruler = 31.5;
      plot.segment([ruler, low], [ruler, high], {
        color: 'var(--bm-chart-dot)',
        width: 2.2,
        opacity: cutIn,
      });
      plot.segment([ruler - 0.35, low], [ruler + 0.35, low], {
        color: 'var(--bm-chart-dot)',
        width: 1.6,
        opacity: cutIn,
      });
      plot.segment([ruler - 0.35, high], [ruler + 0.35, high], {
        color: 'var(--bm-chart-dot)',
        width: 1.6,
        opacity: cutIn,
      });
      label(plot, ruler - 0.55, high + 0.1, `带宽 ${fmt(high - low, 2)}`, {
        size: 15,
        anchor: 'end',
        color: 'var(--bm-chart-dot)',
        weight: 600,
        opacity: cutIn,
      });
    }

    label(plot, x0 + 0.4, Y_DOMAIN[1] - 0.1, 'aₙ = 1 + (−1)ⁿ / n', {
      size: 15,
      anchor: 'start',
      color: 'var(--bm-fg-muted)',
    });

    // 读数与画面同源
    if (N > 0) {
      const { low, high } = tailRange(N);
      readN?.set(String(N));
      readWidth?.set(fmt(high - low, 3));
      readPair?.set(`${fmt(low, 2)} … ${fmt(high, 2)}`);
    } else {
      readN?.set('—');
      readWidth?.set('—');
      readPair?.set('—');
    }
  };

  // ── 第二节：换一条尾巴试试 ─────────────────────────────────
  let plotB: Plot | null = null;
  let nCursor = 40;
  let readN2: ReturnType<typeof readout> | null = null;
  let readDiameter: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;

  const SERIES_N = 200;
  const CURVE_Y = [-0.02, 1.0] as const;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'N', yLabel: '尾部之差' });

    // ln 2：调和级数那一对尾巴之差的地板
    plot.segment([1, LN2], [SERIES_N, LN2], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
    });
    label(plot, SERIES_N - 2, LN2 + 0.045, 'ln 2 ≈ 0.693', {
      size: 14,
      anchor: 'end',
      color: 'var(--bm-fg-muted)',
    });

    // 两条曲线：同一个量（尾部两项之差）在两个数列上的表现
    const diameterPoints: Array<[number, number]> = [];
    const gapPoints: Array<[number, number]> = [];
    for (let N = 1; N <= SERIES_N; N += 1) {
      diameterPoints.push([N, tailDiameter(N)]);
      gapPoints.push([N, harmonicPairGap(N)]);
    }
    plot.curve(gapPoints, {
      color: 'var(--bm-chart-outline)',
      width: 2.4,
      dash: '8 5',
    });
    plot.curve(diameterPoints, {
      color: 'var(--bm-chart-line)',
      width: 2.6,
    });

    label(plot, SERIES_N - 3, 0.62, '调和级数：不肯归零', {
      size: 15,
      anchor: 'end',
      color: 'var(--bm-fg-muted)',
      weight: 600,
    });
    label(plot, SERIES_N - 3, 0.12, '收敛列：趋于 0', {
      size: 15,
      anchor: 'end',
      color: 'var(--bm-chart-line)',
      weight: 600,
    });

    // 游标：同一个 N 上两个读数
    plot.segment([nCursor, CURVE_Y[0]], [nCursor, CURVE_Y[1]], {
      color: 'var(--bm-chart-tick)',
      width: 1.2,
      dash: '4 4',
    });
    plot.dot(nCursor, tailDiameter(nCursor), { r: 5.5, fill: 'var(--bm-chart-dot)' });
    plot.dot(nCursor, harmonicPairGap(nCursor), { r: 5.5, fill: 'var(--bm-chart-dot)' });

    readN2?.set(String(nCursor));
    readDiameter?.set(fmt(tailDiameter(nCursor), 3));
    readGap?.set(fmt(harmonicPairGap(nCursor), 3));
  };

  return lesson(
    {
      title: '把尾巴剪短',
      intro: '不看极限是多少，只看「后面的项彼此有多近」—— 这也能判定收敛。',
      seconds: SECONDS,
      captions: [
        '这个数列在 1 两边摆 —— 我们假装不知道极限是 1。',
        '只看 $n>8$ 的尾巴：最上与最下差 0.21，比前面所有项挤得多了。',
        '$N$ 一直加，带子就一路收到 0：尾部任意两项的距离都趋于 0。',
        '这就是柯西准则：尾部自己能挤成一团，就等价于收敛。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: WIDTH,
          height: HEIGHT,
          xDomain: X_DOMAIN,
          yDomain: Y_DOMAIN,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '柯西准则',
          body: '只谈数列自己：任意两项靠得够近，就说明它收敛。',
          formula: '\\forall\\varepsilon>0\\ \\exists N\\ \\forall m,n>N:\\ |a_m-a_n|<\\varepsilon',
        });
        readN = readout(host, { label: 'N（尾巴从这里开始）', value: '—' });
        readWidth = readout(host, { label: '尾部的带宽', value: '—' });
        readPair = readout(host, { label: '尾部的最下端 … 最上端', value: '—' });
        hint(host, '带宽 = 尾部最大项 − 最小项；它趋于 0，尾部才算「挤成一团」。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '反例：调和级数',
      intro: '相邻两项之差的极限也是 0 —— 但它偏偏不收敛。',
      captions: ['相邻越来越近不等于整体收敛：调和级数的尾巴始终差出一整个 $\\ln 2$。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: WIDTH,
          height: HEIGHT,
          xDomain: [1, SERIES_N] as const,
          yDomain: CURVE_Y,
        });
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: 'N',
          min: 1,
          max: SERIES_N,
          step: 1,
          value: nCursor,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nCursor = Math.round(value);
            drawB();
          },
        });
        readN2 = readout(host, { label: 'N', value: String(nCursor) });
        readDiameter = readout(host, { label: '收敛列的尾部带宽', value: fmt(tailDiameter(nCursor), 3) });
        readGap = readout(host, { label: '调和级数 |H₂ₙ − Hₙ|', value: fmt(harmonicPairGap(nCursor), 3) });
        hint(host, '$H_n$ 的相邻差是 $1/n\\to 0$，可 $|H_{2n}-H_n|\\to\\ln 2>0$。');
        drawB();
      },
      update() {
        drawB();
      },
    },
  );
}