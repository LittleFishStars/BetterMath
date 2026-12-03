/**
 * 黎曼积分与勒贝格积分（实变函数 · 第五章 积分论）
 *
 * 一句话：同一个 Dirichlet 函数，黎曼说它不可积，勒贝格说它的积分是 0。
 * 差别不在函数，在「怎么切」—— 黎曼切定义域，勒贝格切值域。
 *
 * 两节：
 *   ① 黎曼：等分 [0,1]，逐段取上确界与下确界。每段里都有有理点与无理点，
 *      于是上确界恒 1、下确界恒 0，夹层永远是 1，分多细都夹不开。
 *   ② 勒贝格：按值分堆。值 1 那一堆只有有理数，测度 0；
 *      值 0 那一堆测度 1。积分 = 1·0 + 0·1 = 0。
 *      拖 ε 看「有理数全体能被总长 ε 的开区间盖住」。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { coverLength, coverTotal, rationals } from './math';

const T_RIEMANN = timing([2.6, 4.4, 3.6]);
const RATIONAL_LIST = rationals(10);
const COVER_K = 10;

/** 分割段数：1 → 16 → 64 */
function nOfRiemann(index: number, local: number): number {
  if (index <= 0) return 1;
  if (index === 1) return lerp(1, 16, smoothstep(0.06, 0.92, local));
  return lerp(16, 64, smoothstep(0.06, 0.92, local));
}

export function createViz() {
  // ── 第一节：黎曼 ────────────────────────────────────────
  let riemannPlot: Plot | null = null;
  let readN: ReturnType<typeof readout> | null = null;

  const drawRiemann = (t: number): void => {
    const p = riemannPlot;
    if (!p) return;

    const { index, local } = phaseOf(t, T_RIEMANN.ends);
    const n = Math.max(1, Math.round(nOfRiemann(index, local)));

    p.clear();
    p.setDomain([-0.02, 1.02], [-0.22, 1.22]);
    p.axes({ xLabel: 'x', yLabel: 'D(x)', xTicks: 5, yTicks: 2 });

    // 夹层：每段上确界 1、下确界 0，整块都是「不确定的面积」
    p.rect(0, 0, 1, 1, { fill: 'var(--bm-chart-gap)', opacity: 0.55, rx: 0 });

    // 分割线
    for (let i = 1; i < n; i += 1) {
      p.segment([i / n, 0], [i / n, 1], {
        color: 'var(--bm-chart-line)',
        width: 1,
        opacity: n > 32 ? 0.22 : 0.5,
      });
    }

    // 上确界在 1，下确界在 0
    p.segment([0, 1], [1, 1], {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '7 5',
    });

    // 段的个数少时才画「两种点」，密了会糊成一片
    if (n <= 12) {
      const w = 1 / n;
      for (let i = 0; i < n; i += 1) {
        p.dot((i + 0.3) * w, 1, { r: 2.8, fill: 'var(--bm-chart-dot)', opacity: 0.85 });
        p.dot((i + 0.7) * w, 0, { r: 2.8, fill: 'var(--bm-chart-line)', opacity: 0.55 });
      }
    }

    p.text(0.5, 0.52, '夹层 = 1', { size: 18, color: 'var(--bm-fg-strong)' });
    p.text(0.02, 1.1, `n = ${n} 段`, {
      anchor: 'start',
      size: 15,
      color: 'var(--bm-fg-muted)',
    });
    readN?.set(`${n}`);
  };

  // ── 第二节：勒贝格 ──────────────────────────────────────
  let coverPlot: Plot | null = null;
  let eps = 0.12;
  let readCover: ReturnType<typeof readout> | null = null;
  let readMass: ReturnType<typeof readout> | null = null;

  const drawCover = (): void => {
    const p = coverPlot;
    if (!p) return;

    p.clear();
    p.setDomain([-0.04, 1.04], [-0.62, 1.44]);
    p.axes({ xLabel: 'x', yLabel: '值', xTicks: 5, yTicks: 3 });

    // 有理点：稠密，但数得过来
    for (const r of RATIONAL_LIST) {
      p.dot(r, 0.08, { r: 2.4, fill: 'var(--bm-chart-dot)', opacity: 0.8 });
    }

    // 覆盖条：第 j 个有理数盖 ε/2^j，几何递减
    let x0 = 0;
    for (let j = 1; j <= COVER_K; j += 1) {
      const len = coverLength(eps, j);
      p.rect(x0, -0.3, len, 0.07, {
        fill: j % 2 === 1 ? 'var(--bm-chart-fill)' : 'var(--bm-chart-outline)',
        opacity: 0.9,
        rx: 0,
      });
      x0 += len;
    }
    p.segment([x0, -0.35], [x0, -0.18], {
      color: 'var(--bm-chart-dot)',
      width: 1.6,
      dash: '3 3',
    });
    p.text(0.004, -0.45, `覆盖总长 ${coverTotal(eps, COVER_K).toFixed(3)}，仍小于 ε`, {
      anchor: 'start',
      size: 15,
      color: 'var(--bm-fg-muted)',
    });

    // 值 0 那一堆：无理点，测度 1
    p.rect(0, 0.44, 1, 0.17, { fill: 'var(--bm-chart-area)', rx: 3 });
    p.text(0.5, 0.55, '函数值 0：无理点，m = 1', {
      size: 16,
      color: 'var(--bm-fg-strong)',
    });

    // 值 1 那一堆：有理点，测度 0
    p.text(0.5, 1.02, '函数值 1：有理点，m = 0', {
      size: 16,
      color: 'var(--bm-fg-strong)',
    });

    p.text(1.0, 1.3, '∫D = 1·0 + 0·1 = 0', {
      anchor: 'end',
      size: 18,
      color: 'var(--bm-accent)',
    });

    readCover?.set(coverTotal(eps, COVER_K).toFixed(3));
    readMass?.set('0');
  };

  return lesson(
    {
      title: '黎曼：怎么切都夹不开',
      intro: '先看黎曼的做法：把定义域切碎，每段取最大与最小。',
      seconds: [2.6, 4.4, 3.6],
      captions: [
        '把 $[0,1]$ 等分，每段取上确界与下确界。',
        '每段里都有有理点和无理点：上确界 1，下确界 0。',
        '分得再细，夹层仍是 1 —— 黎曼不可积。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        riemannPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.02, 1.02],
          yDomain: [-0.22, 1.22],
        });
        drawRiemann(0);
      },
      mountPanel(host) {
        readN = readout(host, { label: '分割段数 n', value: '1' });
        readout(host, { label: '上和', value: '1.000' });
        readout(host, { label: '下和', value: '0.000' });
        readout(host, { label: '上和 − 下和', value: '1.000' });
        hint(host, '每个小区间里都有有理点（$D=1$）与无理点（$D=0$）。');
        card(host, {
          title: '黎曼不可积',
          formula: '\\overline{\\int}D - \\underline{\\int}D = 1 \\ne 0',
        });
      },
      update(t) {
        drawRiemann(t);
      },
    },
    {
      title: '勒贝格：按值分堆',
      intro: '换成按函数值分层：每一层的「长度」就是它的测度。',
      captions: ['值 1 只落在有理点上，而那一层的测度是 0。'],
      columns: 1,
      mountFigure(host) {
        coverPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.04, 1.04],
          yDomain: [-0.62, 1.44],
        });
        drawCover();
      },
      mountPanel(host) {
        readCover = readout(host, { label: '覆盖总长', value: '0.120' });
        readMass = readout(host, { label: 'm(ℚ∩[0,1])', value: '0' });
        slider(host, {
          label: '覆盖预算 ε',
          min: 0.02,
          max: 0.4,
          step: 0.01,
          value: eps,
          format: (v) => v.toFixed(2),
          onInput(value) {
            eps = value;
            drawCover();
          },
        });
        hint(
          host,
          '第 $j$ 个有理数盖成长度 $\\varepsilon/2^j$ 的区间，总共不超过 $\\varepsilon$。',
        );
        card(host, {
          title: '按值分堆',
          body: '黎曼切定义域，勒贝格切值域：权重从「区间长度」换成「层测度」。',
          formula: '\\int D\\,dm = 1\\cdot m(E_1)+0\\cdot m(E_0)=0',
        });
      },
      update() {
        // 无时间轴：状态只由滑杆驱动
      },
    },
  );
}