/**
 * 等比数列与极限
 *
 * 两节：
 *   一、拖 q 与 n：把每一项叠上去，部分和堆到 S_n，离极限 S_∞ 还差一道暖色的缝（无时间轴，交互）。
 *   二、播放：固定 q=1/2，一项一项往上叠，部分和逐渐逼近 S_∞，缝隙越来越窄（三幕时间轴）。
 */
import { fmt, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { geomErrorPct, geomInfiniteSum, geomPartialSum, geomTerm } from './math';

const A1 = 1;
const N_MAX = 16;

/** 画「叠罗汉」：第 k 块的高度是 a_k，堆到部分和 S；顶部与 S_∞ 之间的缝用暖色 */
function drawStack(plot: Plot, nt: number, q: number): number {
  plot.clear();
  const inf = geomInfiniteSum(A1, q);
  const top = geomPartialSum(nt, A1, q);
  plot.setDomain([0, N_MAX + 1], [0, inf * 1.12]);
  plot.axes({ xLabel: 'k（项数）', yLabel: 'S_k' });

  // 极限线 y = S_∞
  plot.segment([0, inf], [N_MAX + 1, inf], {
    color: 'var(--bm-chart-outline)',
    width: 1.8,
    dash: '6 5',
  });
  plot.text(N_MAX + 1, inf + 0.04, `S_∞=${fmt(inf, 2)}`, {
    size: 12,
    color: 'var(--bm-fg-muted)',
    anchor: 'end',
  });

  // 逐项堆叠：最后一项按小数比例截断，保证中间态连续
  for (let k = 1; k <= N_MAX; k += 1) {
    const remain = nt - (k - 1);
    if (remain <= 0) break;
    const frac = Math.min(1, remain);
    const h = geomTerm(k, A1, q) * frac;
    const base = geomPartialSum(k - 1, A1, q);
    plot.rect(k - 0.62, base, 1.24, h, {
      fill: k === Math.ceil(nt) ? 'var(--bm-chart-dot)' : 'var(--bm-chart-fill)',
    });
  }

  // 缝隙：还没累加到的部分，用暖色标出「还差多少」
  if (inf - top > 1e-6) {
    plot.rect(0, top, N_MAX + 1, inf - top, { fill: 'var(--bm-chart-gap)' });
  }
  plot.dot(Math.max(nt - 0.5, 0.5), top, { r: 4, fill: 'var(--bm-chart-dot)' });
  return top;
}

export function createViz() {
  // ── 第一节：拖 q 与 n ────────────────────────────
  let plotOne: Plot | null = null;
  let q1 = 0.5;
  let n1 = 4;
  let outSn: ReturnType<typeof readout> | null = null;
  let outInf: ReturnType<typeof readout> | null = null;
  let outErr: ReturnType<typeof readout> | null = null;

  const drawOne = (): void => {
    const p = plotOne;
    if (!p) return;
    const top = drawStack(p, n1, q1);
    outSn?.set(fmt(top, 3));
    outInf?.set(fmt(geomInfiniteSum(A1, q1), 3));
    outErr?.set(`${fmt(geomErrorPct(n1, A1, q1), 2)}%`);
  };

  // ── 第二节：一项一项逼近（三幕） ──────────────────
  const SEG = [3.2, 3.6, 3.4];
  const timer = timing(SEG);
  const Q2 = 0.5;
  let plotTwo: Plot | null = null;
  let outN2: ReturnType<typeof readout> | null = null;
  let outErr2: ReturnType<typeof readout> | null = null;

  const drawTwo = (t: number): void => {
    const p = plotTwo;
    if (!p) return;
    const { index, local } = phaseOf(t, timer.ends);
    // 三幕：1 → 4 → 9 → 16 项
    const stops = [1, 4, 9, 16];
    const start = stops[index];
    const end = stops[index + 1];
    const nt = start + (end - start) * local;
    drawStack(p, nt, Q2);
    outN2?.set(`${fmt(nt, 1)} 项`);
    outErr2?.set(`${fmt(geomErrorPct(nt, A1, Q2), 2)}%`);
  };

  return lesson(
    {
      title: '一、还差多少，一眼看见',
      intro: '每项 a_k = a_1 q^(k-1) 叠上去，部分和 S_n 会停在 S_∞ 的下方；那道琥珀色的缝，就是还差的部分。',
      captions: ['拖 q 与 n：q 越大收敛越慢，那道缝缩得越慢。'],
      columns: 1,
      mountFigure(host) {
        plotOne = new Plot(host, { width: 720, height: 440 });
        drawOne();
      },
      mountPanel(host) {
        slider(host, {
          label: '公比 q（0 < q < 1）',
          min: 0.05,
          max: 0.9,
          step: 0.01,
          value: q1,
          format: (v) => v.toFixed(2),
          onInput: (v) => {
            q1 = v;
            drawOne();
          },
        });
        slider(host, {
          label: '项数 n',
          min: 1,
          max: N_MAX,
          step: 1,
          value: n1,
          format: (v) => String(v),
          onInput: (v) => {
            n1 = v;
            drawOne();
          },
        });
        outSn = readout(host, { label: '部分和 S_n' });
        outInf = readout(host, { label: '极限 S_∞ = a_1/(1-q)' });
        outErr = readout(host, { label: '还差（相对误差）' });
        hint(host, '$S_\\infty = \\dfrac{a_1}{1-q}$，只在 $|q|<1$ 时成立。');
        drawOne();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
    {
      title: '二、一直加下去，缝会消失',
      intro: '取 q = 1/2，把项数从 1 加到 16：每加一项，部分和就往上抬一点，那道缝越来越窄。',
      seconds: SEG,
      captions: [
        '只加 1 项，S_1 = 1，离极限还差一半。',
        '加到 4 项，缝已经缩到 6.25%。',
        '加到 16 项，误差不到 0.002%，几乎贴住 S_∞。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotTwo = new Plot(host, { width: 720, height: 440 });
        drawTwo(0);
      },
      mountPanel(host) {
        outN2 = readout(host, { label: '已加项数' });
        outErr2 = readout(host, { label: '还差（相对误差）' });
        hint(host, '缝宽 = $|q|^n$，这就是收敛的速度。');
        drawTwo(0);
      },
      update(t) {
        drawTwo(t);
      },
    },
  );
}