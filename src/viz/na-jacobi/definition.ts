/**
 * Jacobi 与 G-S 迭代：逐坐标更新两个变量
 *
 * 第一节是完整交互：切方法、拖轮数，直接看迭代点怎么走向解 (1,2)。
 * 第二节用 log 误差图比较两种更新方式，确认 G-S 的谱半径更小。
 */
import { fmt, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import {
  GS_RHO,
  JACOBI_RHO,
  START,
  X_STAR,
  Y_STAR,
  iterate,
  type Method,
} from './math';

const SEC_2 = [3.0, 3.8, 3.2];
const TIMER_2 = timing(SEC_2);

export function createViz() {
  let method: Method = 'jacobi';
  let rounds = 4;

  // ── 第一节：完整交互（无时间轴） ────────────────────────
  let plotA: Plot | null = null;
  let readXA: ReturnType<typeof readout> | null = null;
  let readYA: ReturnType<typeof readout> | null = null;
  let readErrA: ReturnType<typeof readout> | null = null;
  let cardJacobi: HTMLElement | null = null;
  let cardGS: HTMLElement | null = null;
  let lastTB = 0;

  const drawA = (): void => {
    const plot = plotA;
    if (!plot) return;
    const steps = iterate(START, rounds, method);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y', xTicks: 5, yTicks: 6, labels: false });

    // 两条方程的直线，交点就是解
    plot.curve((x) => 5 - 3 * x, { from: 0.8, to: 1.9, color: 'var(--bm-chart-outline)', width: 2, dash: '5 4' });
    plot.curve((x) => (9 - x) / 4, { from: -0.2, to: 1.9, color: 'var(--bm-chart-outline)', width: 2, dash: '5 4' });

    // 精确解
    plot.dot(X_STAR, Y_STAR, { r: 6, fill: 'var(--bm-accent)', label: '(1,2)', labelAt: 'top' });

    // 起点
    plot.dot(START.x, START.y, { r: 4, fill: 'var(--bm-chart-dot)', opacity: 0.6, label: '起点', labelAt: 'bottom' });

    // 迭代路径：每个小台阶 = 先更新一个坐标，再更新另一个
    let prev: { x: number; y: number } = START;
    steps.forEach((step, i) => {
      const corner = { x: step.x, y: prev.y };
      plot.segment([prev.x, prev.y], [corner.x, corner.y], {
        color: 'var(--bm-chart-fill)', width: 2, opacity: 0.55, dash: '4 4',
      });
      plot.segment([corner.x, corner.y], [step.x, step.y], {
        color: 'var(--bm-chart-fill)', width: 2.6, opacity: 0.85,
      });
      plot.dot(step.x, step.y, {
        r: i === steps.length - 1 ? 5.5 : 3.2,
        fill: 'var(--bm-chart-dot)',
        opacity: i === steps.length - 1 ? 1 : 0.5,
      });
      prev = step;
    });

    // 误差：当前点到解的那段暖色线
    const last = steps[steps.length - 1];
    plot.segment([last.x, last.y], [X_STAR, Y_STAR], {
      color: 'var(--bm-chart-gap)', width: 4, opacity: 0.85,
    });

    readXA?.set(fmt(last.x, 5));
    readYA?.set(fmt(last.y, 5));
    readErrA?.set(last.err.toExponential(1));
  };

  // ── 第二节：误差 log 图 ──────────────────────────────────
  let plotB: Plot | null = null;
  let readJB: ReturnType<typeof readout> | null = null;
  let readGB: ReturnType<typeof readout> | null = null;

  const logE = (e: number): number => Math.log10(Math.max(e, 1e-12));

  const drawB = (t: number): void => {
    lastTB = t;
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_2.ends);
    const count = index === 0 ? 2 : index === 1 ? 2 + Math.min(4, Math.floor(local * 4.999)) : 6;
    const jac = iterate(START, count, 'jacobi');
    const gs = iterate(START, count, 'gs');

    plot.clear();
    plot.axes({ grid: true, xLabel: 'k', yLabel: 'log₁₀ err', xTicks: 6, yTicks: 6, labels: false });

    const jPts: readonly (readonly [number, number])[] = [[0, logE(Math.hypot(START.x - X_STAR, START.y - Y_STAR))] as const, ...jac.map((s) => [s.k, logE(s.err)] as const)];
    const gPts: readonly (readonly [number, number])[] = [[0, logE(Math.hypot(START.x - X_STAR, START.y - Y_STAR))] as const, ...gs.map((s) => [s.k, logE(s.err)] as const)];

    plot.curve(jPts, {
      color: 'var(--bm-chart-outline)', width: method === 'jacobi' ? 3.4 : 2, dash: '5 4', steps: jPts.length - 1,
    });
    plot.curve(gPts, {
      color: 'var(--bm-chart-line)', width: method === 'gs' ? 3.4 : 2, steps: gPts.length - 1,
    });

    // 同一轮里两种方法的误差差：暖色竖线（误差语义）
    const lastJ = jac[jac.length - 1];
    const lastG = gs[gs.length - 1];
    plot.segment([lastJ.k, logE(lastJ.err)], [lastG.k, logE(lastG.err)], {
      color: 'var(--bm-chart-gap)', width: 5, opacity: 0.9,
    });
    plot.dot(lastJ.k, logE(lastJ.err), { r: 4.4, fill: 'var(--bm-chart-outline)' });
    plot.dot(lastG.k, logE(lastG.err), { r: 4.4, fill: 'var(--bm-chart-line)' });

    readJB?.set(lastJ.err.toExponential(1));
    readGB?.set(lastG.err.toExponential(1));
  };

  return lesson(
    {
      title: '逐坐标更新： Jacobi 对 G-S',
      intro: '解一个二元方程组，一次只更新一个未知数；差别在于另一个坐标用旧值还是新值。',
      seconds: [],
      captions: ['Jacobi 两个坐标同用旧值；G-S 把刚算出的 x 立刻用在 y 上。'],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720, height: 430,
          xDomain: [-0.25, 1.95], yDomain: [-0.25, 2.5],
          padding: [26, 32, 52, 56], tickCount: 6, equal: true,
        });
        drawA();
      },
      mountPanel(host) {
        cardJacobi = card(host, {
          title: 'Jacobi：都用旧值',
          body: '$y_{k+1}=(9-x_k)/4$，仍用上一轮的 $x_k$。',
          formula: 'x_{k+1}=\\dfrac{5-y_k}{3},\\quad y_{k+1}=\\dfrac{9-x_k}{4}',
        });
        cardGS = card(host, {
          title: 'G-S：立刻用新值',
          body: '$y_{k+1}=(9-x_{k+1})/4$，用刚更新的 $x_{k+1}$。',
          formula: 'x_{k+1}=\\dfrac{5-y_k}{3},\\quad y_{k+1}=\\dfrac{9-x_{k+1}}{4}',
        });
        const syncCards = (): void => {
          if (cardJacobi) cardJacobi.style.display = method === 'jacobi' ? '' : 'none';
          if (cardGS) cardGS.style.display = method === 'gs' ? '' : 'none';
        };
        syncCards();
        toggle(host, {
          label: '改用 Gauss-Seidel',
          value: method === 'gs',
          onChange(on) {
            method = on ? 'gs' : 'jacobi';
            syncCards();
            drawA();
            drawB(lastTB);
          },
        });
        slider(host, {
          label: '迭代轮数 k',
          min: 1, max: 8, step: 1, value: rounds,
          format: (v) => `k=${v}`,
          onInput(value) {
            rounds = value;
            drawA();
          },
        });
        readXA = readout(host, { label: '当前 x', value: '—' });
        readYA = readout(host, { label: '当前 y', value: '—' });
        readErrA = readout(host, { label: '误差', value: '—' });
        hint(host, '虚线小台阶是先更新一个坐标；暖色线是当前点到解 $(1,2)$ 的距离。');
        drawA();
      },
    },
    {
      title: '谁收敛得更快',
      intro: '把两种更新的误差画到 log 轴上，谁更陡、谁更靠近解，一眼就能看清。',
      seconds: SEC_2,
      captions: [
        '从 $(0,0)$ 出发，Jacobi 的两个坐标都只看上一轮的旧值。',
        'G-S 把新 $x$ 立刻喂给 $y$，谱半径从 0.289 降到 0.083。',
        '误差曲线更陡的就是 G-S，同样轮数离解更近。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720, height: 430,
          xDomain: [-0.2, 6.5], yDomain: [-8, 0.5],
          padding: [26, 32, 52, 58], tickCount: 6,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: '谱半径决定速度',
          body: '误差大约按 $\\rho^k$ 缩小：$\\rho$ 越小，同样轮数误差越小。',
          formula: '\\rho_{\\mathrm{Jacobi}}=\\sqrt{1/12}\\approx0.289,\\quad \\rho_{\\mathrm{GS}}=1/12\\approx0.083',
        });
        readJB = readout(host, { label: 'Jacobi 误差', value: '—' });
        readGB = readout(host, { label: 'G-S 误差', value: '—' });
        readout(host, { label: 'ρ(Jacobi)', value: fmt(JACOBI_RHO, 4) });
        readout(host, { label: 'ρ(G-S)', value: fmt(GS_RHO, 4) });
        hint(host, '虚线是 Jacobi，实线是 G-S；暖色竖线标出同一轮里两者误差的差距。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
