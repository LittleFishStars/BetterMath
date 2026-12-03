/**
 * 上极限与下极限
 *
 * 一句话：把一串数按奇偶拆开看，两条子列各有自己的「归宿」；
 * 两个归宿重合，整个数列才有极限。
 *
 * 第一节一帧一帧地把尾巴砍短：每砍一项，「尾上确界」只会下降，
 * 它停住的那个高度就是 limsup —— 屏幕上看得见它往下掉、掉不下去。
 * 第二节把振幅交给读者：拖到 0，两条包络合拢，极限出现。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { hint, legend, readout, slider } from '../kit/panel';
import {
  envelopeGap,
  liminf,
  limsup,
  tailInf,
  tailSup,
  term,
  type OscParams,
} from './math';

/** 画到第几项 */
const N_MAX = 40;
/** 尾巴最多砍到第几项（留几项让读者看得见「尾巴」还在） */
const N_CUT_MAX = N_MAX - 4;

const SECONDS = [2.8, 4.6, 3.4] as const;
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 第一节的样本数列：x_n = (−1)^n + 1/n，limsup = 1、liminf = −1 */
const SEQ: OscParams = { center: 0, amp: 1 };

const colorOfParity = (n: number): string =>
  n % 2 === 0 ? 'var(--bm-chart-dot)' : 'var(--bm-chart-line)';

/**
 * 画「尾部上确界」的阶梯。
 *
 * 第 N 项之后的上确界 U_N 在第 N 格上取常值，所以画成 [N, N+1) 上的水平段；
 * 相邻两格之间的落差用短竖线连起来 —— 阶梯整体只能往下走。
 */
function drawStairs(
  plot: Plot,
  p: OscParams,
  upto: number,
  read: (n: number, p: OscParams) => number,
  color: string,
  opacity: number,
): void {
  const end = Math.min(N_MAX, Math.max(1, upto));
  const last = Math.floor(end);

  // 完整的格子：[n, n+1) 上取 U_n，再在 n+1 处竖着掉到 U_{n+1}
  for (let n = 1; n < last; n += 1) {
    const y = read(n, p);
    plot.segment([n, y], [n + 1, y], { color, width: 1.6, dash: '5 4', opacity });
    plot.segment([n + 1, y], [n + 1, read(n + 1, p)], {
      color,
      width: 1.2,
      dash: '5 4',
      opacity: opacity * 0.8,
    });
  }

  // 最后一格只画到被砍的位置，阶梯才不会「提前」长到右边
  if (last >= 1 && end > last) {
    const y = read(last, p);
    plot.segment([last, y], [end, y], { color, width: 1.6, dash: '5 4', opacity });
  }
}

export function createViz() {
  let plot: Plot | null = null;
  let livePlot: Plot | null = null;

  const live: OscParams = { center: 0, amp: 0.9 };
  let liveReads: {
    sup: ReturnType<typeof readout>;
    inf: ReturnType<typeof readout>;
    gap: ReturnType<typeof readout>;
  } | null = null;

  // ── 第一节：砍尾巴 ──────────────────────────────────────
  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS);
    const p = SEQ;

    plot.clear();
    plot.axes({ xLabel: 'n', yLabel: 'xₙ', xTicks: 8, yTicks: 4 });

    // 砍到第几项：幕 0 不动（N = 1），幕 1 从 1 拉到 36，幕 2 保持
    const cut =
      index === 0
        ? 1
        : index === 1
          ? 1 + smoothstep(0, 1, local) * (N_CUT_MAX - 1)
          : N_CUT_MAX;

    // 点：被砍掉的尾巴淡下去（按 n 与 cut 的距离平滑淡出，没有突变）
    for (let n = 1; n <= N_MAX; n += 1) {
      const alive = smoothstep(0, 1, n - cut + 1);
      plot.dot(n, term(n, p), {
        r: 4,
        fill: colorOfParity(n),
        opacity: 0.15 + 0.85 * alive,
      });
    }

    if (index >= 1) {
      drawStairs(plot, p, cut, tailSup, 'var(--bm-chart-outline)', 0.95);
      drawStairs(plot, p, cut, tailInf, 'var(--bm-chart-outline)', 0.55);

      // 阶梯的右端标出它是哪一条
      const xEnd = Math.min(N_MAX - 0.6, cut + 0.3);
      plot.text(xEnd, tailSup(Math.max(1, Math.ceil(cut)), p), 'U_N', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
      plot.text(xEnd, tailInf(Math.max(1, Math.ceil(cut)), p), 'L_N', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });

      // 砍刀：一条竖线标出「前 N 项已丢弃」
      plot.segment([cut, -1.72], [cut, 1.72], {
        color: 'var(--bm-chart-divider)',
        width: 1,
        dash: '3 4',
        opacity: 0.45,
      });
    }

    // 幕 2：两条极限线 + 间距
    const limA = index >= 2 ? smoothstep(0, 0.45, local) : 0;
    if (limA > 0.01) {
      const hi = limsup(p);
      const lo = liminf(p);
      plot.segment([0, hi], [N_MAX, hi], {
        color: 'var(--bm-chart-dot)',
        width: 1.8,
        dash: '9 5',
        opacity: limA,
      });
      plot.segment([0, lo], [N_MAX, lo], {
        color: 'var(--bm-chart-dot)',
        width: 1.8,
        dash: '9 5',
        opacity: limA,
      });
      plot.text(1.1, hi + 0.16, 'limsup = 1', {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
      plot.text(1.1, lo - 0.28, 'liminf = -1', {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });

      // 间距：一条带端帽的竖线
      const gapX = 37;
      plot.segment([gapX, lo], [gapX, hi], {
        color: 'var(--bm-chart-divider)',
        width: 1.4,
        opacity: 0.8 * limA,
      });
      plot.segment([gapX - 0.5, hi], [gapX + 0.5, hi], {
        color: 'var(--bm-chart-divider)',
        width: 1.4,
        opacity: 0.8 * limA,
      });
      plot.segment([gapX - 0.5, lo], [gapX + 0.5, lo], {
        color: 'var(--bm-chart-divider)',
        width: 1.4,
        opacity: 0.8 * limA,
      });
      plot.text(gapX + 1, 0.14, '间距 2', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }
  };

  // ── 第二节：自己拖振幅 ──────────────────────────────────
  const drawLive = (): void => {
    const p = livePlot;
    if (!p) return;

    const hi = limsup(live);
    const lo = liminf(live);

    p.clear();
    p.axes({ xLabel: 'n', yLabel: 'xₙ', xTicks: 8, yTicks: 4 });

    for (let n = 1; n <= N_MAX; n += 1) {
      p.dot(n, term(n, live), { r: 4, fill: colorOfParity(n), opacity: 0.85 });
    }

    drawStairs(p, live, N_MAX, tailSup, 'var(--bm-chart-outline)', 0.95);
    drawStairs(p, live, N_MAX, tailInf, 'var(--bm-chart-outline)', 0.55);

    p.segment([0, hi], [N_MAX, hi], {
      color: 'var(--bm-chart-dot)',
      width: 1.8,
      dash: '9 5',
    });
    p.segment([0, lo], [N_MAX, lo], {
      color: 'var(--bm-chart-dot)',
      width: 1.8,
      dash: '9 5',
    });

    const gap = envelopeGap(live);
    if (gap > 0.06) {
      p.text(1.1, hi + 0.16, `limsup = ${hi.toFixed(2)}`, {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
      p.text(1.1, lo - 0.28, `liminf = ${lo.toFixed(2)}`, {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
    } else {
      p.text(1.1, hi + 0.16, `两条包络合一：极限 = ${hi.toFixed(2)}`, {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
    }

    liveReads?.sup.set(hi.toFixed(2));
    liveReads?.inf.set(lo.toFixed(2));
    liveReads?.gap.set(gap < 0.005 ? '0（收敛）' : gap.toFixed(2));
  };

  return lesson(
    {
      title: '把尾巴一段段砍短',
      intro:
        '数列可以没有极限，但它的尾巴永远有上确界和下确界 —— 差别只在两条包络是否合拢。',
      seconds: SECONDS,
      captions: [
        '偶数项趋向 1，奇数项趋向 −1：两条子列各有去处。',
        '砍掉前面几项，尾部的上确界只会下降，它停住的高度就是 limsup。',
        '两条包络相距 2，永不相等 —— 所以这个数列没有极限。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 430,
          xDomain: [0, N_MAX],
          yDomain: [-1.8, 1.8],
        });
        draw(0);
      },
      mountPanel(host) {
        legend(host, [
          { color: 'var(--bm-chart-dot)', label: '偶数项 n = 2, 4, …' },
          { color: 'var(--bm-chart-line)', label: '奇数项 n = 1, 3, …' },
        ]);
        readout(host, { label: 'limsup', value: '1' });
        readout(host, { label: 'liminf', value: '-1' });
        readout(host, { label: '间距 limsup − liminf', value: '2' });
        hint(
          host,
          '上极限是「尾巴上确界」的极限：$\\limsup_{n\\to\\infty} x_n=\\lim_{N\\to\\infty}\\sup_{n\\ge N}x_n$。',
        );
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '把振幅拖到零',
      captions: ['拖动振幅 r：两条包络一合拢，数列立刻有极限。'],
      columns: 1,
      mountFigure(host) {
        livePlot = new Plot(host, {
          width: 760,
          height: 430,
          xDomain: [0, N_MAX],
          yDomain: [-2.4, 2.4],
        });
        drawLive();
      },
      mountPanel(host) {
        liveReads = {
          sup: readout(host, { label: 'limsup = c + r' }),
          inf: readout(host, { label: 'liminf = c − r' }),
          gap: readout(host, { label: '间距' }),
        };

        const redraw = (): void => drawLive();

        slider(host, {
          label: '中心 c',
          min: -0.6,
          max: 0.6,
          step: 0.02,
          value: live.center,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            live.center = value;
            redraw();
          },
        });
        slider(host, {
          label: '振幅 r',
          min: 0,
          max: 1,
          step: 0.01,
          value: live.amp,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            live.amp = value;
            redraw();
          },
        });

        hint(
          host,
          '把 r 拖到 0：$x_n=c+\\frac{1}{n}$ 收敛到 $c$，两条包络重合。间距不为 0 就一定没有极限。',
        );
        drawLive();
      },
    },
  );
}