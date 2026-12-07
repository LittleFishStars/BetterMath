/**
 * 收敛阶与加速：eₙ₊₁≈C·eₙᵖ
 *
 * 第一节把线性、二次和当前 (p,C) 三条误差曲线叠在一张 log 图上，
 * 播放时逐轮揭示；第二节换成 log-log 图，斜率就是收敛阶 p。
 * 两节的滑杆共用同一组 p、C，保证读数与图形始终一致。
 */
import { fmt, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { C0, E0, errorSequence, log10Error, logLogPoints } from './math';

const SEC_1 = [3.0, 4.0, 3.0];
const TIMER_1 = timing(SEC_1);

export function createViz() {
  let p = 1.6;
  let c = C0;
  let lastT1 = 0;

  // ── 第一节：误差随轮数下降 ──────────────────────────────
  let plotA: Plot | null = null;
  let readLinA: ReturnType<typeof readout> | null = null;
  let readQuadA: ReturnType<typeof readout> | null = null;
  let readCustomA: ReturnType<typeof readout> | null = null;

  const pointsOf = (seq: readonly { n: number; e: number }[]): Array<readonly [number, number]> =>
    seq.map((s) => [s.n, log10Error(s.e)] as const);

  const drawA = (t: number): void => {
    lastT1 = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_1.ends);
    const count = index === 0 ? 3 : index === 1 ? 3 + Math.min(4, Math.floor(local * 4.999)) : 7;

    const lin = errorSequence(E0, 1, C0, count);
    const quad = errorSequence(E0, 2, C0, count);
    const custom = errorSequence(E0, p, c, count);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'n', yLabel: 'log₁₀ eₙ', xTicks: 7, yTicks: 6, labels: false });

    plot.curve(pointsOf(lin), { color: 'var(--bm-chart-line)', width: 2.4 });
    plot.curve(pointsOf(quad), { color: 'var(--bm-chart-outline)', width: 2.4, dash: '5 4' });
    plot.curve(pointsOf(custom), { color: 'var(--bm-chart-gap)', width: 3.4 });
    plot.dot(count, log10Error(custom[custom.length - 1].e), { r: 5, fill: 'var(--bm-chart-gap)' });

    readLinA?.set(lin[lin.length - 1].e.toExponential(1));
    readQuadA?.set(quad[quad.length - 1].e.toExponential(1));
    readCustomA?.set(custom[custom.length - 1].e.toExponential(1));
  };

  // ── 第二节：log-log 图上的斜率 ───────────────────────────
  let plotB: Plot | null = null;
  let readPB: ReturnType<typeof readout> | null = null;
  let readCB: ReturnType<typeof readout> | null = null;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const seq = errorSequence(E0, p, c, 7);
    const pts = logLogPoints(seq);
    const intercept = Math.log10(c);

    plot.clear();
    plot.axes({
      grid: true, xLabel: 'log₁₀ eₙ', yLabel: 'log₁₀ eₙ₊₁',
      xTicks: 6, yTicks: 6, labels: false,
    });

    // 参考：p=1、C=1 的对角线
    plot.curve((x) => x, { from: -8, to: 0.4, color: 'var(--bm-chart-outline)', width: 2, dash: '5 4', steps: 40 });
    // 当前 (p,C)：斜率 p，截距 log C —— 误差关系用暖色
    plot.curve((x) => intercept + p * x, {
      from: -8, to: 0.4, color: 'var(--bm-chart-gap)', width: 3.2, steps: 40,
    });
    pts.forEach(([x, y], i) => {
      plot.dot(x, y, { r: i === pts.length - 1 ? 5.2 : 3.4, fill: 'var(--bm-chart-gap)' });
    });

    readPB?.set(fmt(p, 2));
    readCB?.set(fmt(Math.log10(c), 2));
  };

  const sync = (t = lastT1): void => {
    drawA(t);
    drawB();
  };

  return lesson(
    {
      title: '同一张图上的三种速度',
      intro: '误差怎么掉，取决于它和上一轮误差之间是什么关系；先把三种情况摆在一起。',
      seconds: SEC_1,
      captions: [
        '线性收敛每次只乘固定因子：$e_{n+1}=0.6e_n$。',
        '二次收敛把指数变成 2，误差一小就掉得飞快。',
        '拖 $p$ 和 $C$：曲线越陡，收敛阶越高。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720, height: 430,
          xDomain: [-0.2, 7.4], yDomain: [-10, 0.4],
          padding: [26, 32, 52, 58], tickCount: 6,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '收敛阶',
          body: '若 $e_{n+1}\\approx Ce_n^p$，则 $p$ 越大收敛越快；$p=1$ 是线性，$p=2$ 是二次。',
          formula: 'e_{n+1}\\approx C\\,e_n^{\\,p}',
        });
        slider(host, {
          label: '收敛阶 p',
          min: 1, max: 2, step: 0.05, value: p,
          format: (v) => fmt(v, 2),
          onInput(value) { p = value; sync(); },
        });
        slider(host, {
          label: '比例常数 C',
          min: 0.2, max: 0.9, step: 0.05, value: c,
          format: (v) => fmt(v, 2),
          onInput(value) { c = value; sync(); },
        });
        readLinA = readout(host, { label: '线性 eₙ (p=1)', value: '—' });
        readQuadA = readout(host, { label: '二次 eₙ (p=2)', value: '—' });
        readCustomA = readout(host, { label: '当前 eₙ', value: '—' });
        hint(host, '蓝实线是线性、蓝虚线是二次；暖色线是当前 $p,C$ 的误差。');
        sync(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '阶数就是 log-log 图的斜率',
      intro: '把相邻两次误差取对数再画一次，收敛阶 p 就直接变成一条直线的斜率。',
      seconds: [],
      captions: ['在 $\\log e_{n+1}$ 对 $\\log e_n$ 图上，斜率是 $p$，截距是 $\\log C$。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720, height: 430,
          xDomain: [-8, 0.5], yDomain: [-9, 0.5],
          padding: [26, 32, 52, 64], tickCount: 6,
        });
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: '读斜率',
          body: '取对数得 $\\log e_{n+1}\\approx\\log C+p\\log e_n$，因此斜率就是 $p$。',
          formula: '\\log e_{n+1}\\approx \\log C + p\\log e_n',
        });
        slider(host, {
          label: '收敛阶 p',
          min: 1, max: 2, step: 0.05, value: p,
          format: (v) => fmt(v, 2),
          onInput(value) { p = value; sync(); },
        });
        slider(host, {
          label: '比例常数 C',
          min: 0.2, max: 0.9, step: 0.05, value: c,
          format: (v) => fmt(v, 2),
          onInput(value) { c = value; sync(); },
        });
        readPB = readout(host, { label: '斜率 = p', value: fmt(p, 2) });
        readCB = readout(host, { label: '截距 = log C', value: fmt(Math.log10(c), 2) });
        hint(host, '暖色线的斜率就是收敛阶；越陡，误差缩小得越快。');
        drawB();
      },
    },
  );
}
