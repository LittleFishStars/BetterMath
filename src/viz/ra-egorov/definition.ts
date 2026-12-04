/**
 * 叶戈罗夫定理（实变函数 · 第四章 可测函数）
 *
 * 一句话：几乎处处收敛比一致收敛弱，但只差「丢掉一个任意小的集合」。
 *
 *   ① $f_n(x)=x^n$：每一点都趋于 0（除开 $x=1$ 这一点），
 *      可每条曲线都在 $x=1$ 附近翘到 1 —— 不一致收敛。
 *   ② 把「还不听话的地方」框出来：$E_N=(\varepsilon^{1/N},1]$，随着 $N$ 变大越缩越窄。
 *   ③ 挖掉 $E_N$ 后，剩下的 $[0,a_N]$ 上所有 $n\ge N$ 的曲线都在 $\varepsilon$ 以下。
 *   ④ 自己调 $\varepsilon$ 与 $N$：$\varepsilon$ 任意小、$N$ 任意大。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { FAMILY, badMeasure, fn, threshold, uniformSup } from './math';

const PW = 560;
const PH = 360;

const SEGMENT_SECONDS = [3.6, 4.8, 4.0];
const T_ENDS = timing(SEGMENT_SECONDS).ends;

const EPS = 0.1;
const N_MAX = 60;

const f3 = (v: number): string => v.toFixed(3);
const f2 = (v: number): string => v.toFixed(2);

function newPlot(host: HTMLElement, label: string): Plot {
  const plot = new Plot(host, {
    width: PW,
    height: PH,
    xDomain: [0, 1],
    yDomain: [0, 1.06],
    padding: [24, 24, 42, 52],
  });
  plot.svg.setAttribute('aria-label', label);
  return plot;
}

function draw(plot: Plot, eps: number, N: number): void {
  plot.clear();
  plot.axes({ xLabel: 'x', grid: false });

  const aN = threshold(eps, N);

  // 被挖掉的那一段：暖色竖条（「问题区」）
  plot.rect(aN, 0, 1 - aN, 1.06, { fill: 'var(--bm-chart-gap)', opacity: 0.3 });

  // 曲线族：越靠后的 n 越贴近底边
  for (const n of FAMILY) {
    plot.curve((x) => fn(n, x), {
      from: 0,
      to: 1,
      color: 'var(--bm-chart-line)',
      width: 1,
      opacity: n === FAMILY[0] ? 0.32 : 0.2,
    });
  }

  // 这条是 f_N
  plot.curve((x) => fn(N, x), {
    from: 0,
    to: 1,
    color: 'var(--bm-chart-dot)',
    width: 2.6,
  });

  // ε 带
  plot.segment([0, eps], [1, eps], { color: 'var(--bm-chart-outline)', width: 1.4, dash: '5 4' });
  plot.text(0.985, eps + 0.04, `ε = ${f2(eps)}`, { anchor: 'end', size: 12, color: 'var(--bm-fg-strong)' });

  // a_N 的分界
  plot.segment([aN, 0], [aN, 1.06], { color: 'var(--bm-status-warning)', width: 1.4, dash: '3 4' });
  plot.text(aN - 0.012, 0.16, `a_N = ${f3(aN)}`, {
    anchor: 'end',
    size: 12,
    color: 'var(--bm-status-warning)',
  });

  plot.textAt(70, 22, `坏点集 |E_N| = ${f3(badMeasure(eps, N))}`, {
    size: 12,
    color: 'var(--bm-status-warning)',
    weight: 600,
  });
  plot.textAt(70, 40, `挖掉后的一致误差 = ${f3(uniformSup(N, aN))} = ε`, {
    size: 11,
    color: 'var(--bm-fg-muted)',
  });
}

/* ══ 主实现 ════════════════════════════════════════════════ */

export function createViz() {
  let plot1: Plot | null = null;
  let plot2: Plot | null = null;
  let readBad: ReturnType<typeof readout> | null = null;
  let readEps: ReturnType<typeof readout> | null = null;
  let readBad2: ReturnType<typeof readout> | null = null;
  let readSup: ReturnType<typeof readout> | null = null;
  let readA: ReturnType<typeof readout> | null = null;

  const tune = { eps: EPS, n: 20 };

  const render = (t: number): void => {
    if (!plot1) return;
    const { index, local } = phaseOf(t, T_ENDS);
    let N: number;
    if (index === 0) N = 2;
    else if (index === 1) N = Math.round(1 + smoothstep(0.05, 0.95, local) * 39);
    else N = 40;
    draw(plot1, EPS, N);
    readBad?.set(f3(badMeasure(EPS, N)));
    readEps?.set(f3(EPS));
  };

  const paint = (): void => {
    if (!plot2) return;
    draw(plot2, tune.eps, tune.n);
    readBad2?.set(f3(badMeasure(tune.eps, tune.n)));
    readSup?.set(f3(uniformSup(tune.n, threshold(tune.eps, tune.n))));
    readA?.set(f3(threshold(tune.eps, tune.n)));
  };

  return lesson(
    {
      title: '几乎处处收敛 → 挖掉一小块后一致收敛',
      intro:
        '一致收敛要求「所有点同时到位」，这太强了；叶戈罗夫定理说，除了一个任意小的集合，它其实成立。',
      seconds: SEGMENT_SECONDS,
      captions: [
        '$f_n(x)=x^n$ 除 $x=1$（零测集）外都掉到 0，可每条都在 $x=1$ 附近翘到 1 —— 不一致。',
        '把「$n\\ge N$ 还超过 $\\varepsilon$」的地方框出来：$E_N=(\\varepsilon^{1/N},1]$。',
        '$N$ 一大，$E_N$ 只剩贴着 1 的一条；挖掉它，剩下的地方一致收敛。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plot1 = newPlot(host, '函数列 x^n 与它的坏点集');
        render(0);
      },
      mountPanel(host) {
        card(host, {
          title: '叶戈罗夫定理',
          body: '有限测度集上几乎处处收敛，就能丢掉任意小的集合后一致收敛。',
          formula: 'm(E_N)=1-\\varepsilon^{1/N}\\to 0',
        });
        readBad = readout(host, { label: '坏点集 |E_N|', value: '0.000' });
        readEps = readout(host, { label: '容差 ε', value: '0.100' });
        hint(host, '这里固定 $\\varepsilon=0.1$；$N$ 越大，坏点集越窄。');
      },
      update(t) {
        render(t);
      },
    },
    {
      title: '自己调 ε 与 N',
      intro: '把容差和起点都交给你 —— 坏点集的大小正好是 $1-\\varepsilon^{1/N}$。',
      columns: 1,
      captions: ['$\varepsilon$ 再小、$N$ 再大，坏点集都能压到任意小；挖掉之后误差就是 $\varepsilon$。'],
      mountFigure(host) {
        plot2 = newPlot(host, '可调容差与起点的坏点集');
        paint();
      },
      mountPanel(host) {
        readBad2 = readout(host, { label: '坏点集 |E_N|' });
        readSup = readout(host, { label: '剩下部分的一致误差' });
        readA = readout(host, { label: '分界 a_N' });
        slider(host, {
          label: '容差 ε',
          min: 0.02,
          max: 0.4,
          step: 0.01,
          value: tune.eps,
          format: (v) => v.toFixed(2),
          onInput(value) {
            tune.eps = value;
            paint();
          },
        });
        slider(host, {
          label: '起点 N',
          min: 1,
          max: N_MAX,
          step: 1,
          value: tune.n,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            tune.n = Math.round(value);
            paint();
          },
        });
        hint(host, '把 $N$ 往上推，$a_N=\\varepsilon^{1/N}\\to1$，坏点集就缩到 $0$。');
      },
      update() {
        paint();
      },
    },
  );
}
