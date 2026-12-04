/**
 * 依测度收敛（实变函数 · 第四章 可测函数）
 *
 * 一句话：逐点收敛管的是「每个点」，依测度收敛管的是「坏点集有多大」。
 * 后者更弱 —— 它推不出逐点收敛，只能推出一条几乎处处收敛的子列。
 *
 * 两节：
 *   ① 坏点集在缩小 —— f_n(x) = x^n。除 x=1 外逐点收敛到 0（a.e.），
 *      而 {x : f_n ≥ ε} = [ε^(1/n), 1] 的测度 1 − ε^(1/n) 一路压到 0。
 *   ② 打字机序列 —— 第 k 组把 [0,1] 切成 k 段逐段点亮。
 *      每段的长度只有 1/k → 0，所以依测度收敛；
 *      可每个点都被无穷多次点亮又熄灭，于是处处不收敛。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, legend, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  badLeft,
  badMeasure,
  blockInterval,
  blockOfIndex,
  hitsUpTo,
  totalFunctions,
} from './math';

const T_BAD = timing([2.6, 4.6, 3.8]);
const T_TYPE = timing([2.0, 5.0, 3.6]);

/** 打字机序列只演到第 7 组：一共 28 个函数，够看出「反复点亮」 */
const TYPE_GROUPS = 7;
const TYPE_TOTAL = totalFunctions(TYPE_GROUPS);

/** 第一节：n 从 1 涨到 200，中间不停 */
function nOfBad(index: number, local: number): number {
  if (index <= 0) return 1;
  if (index === 1) return lerp(1, 12, smoothstep(0.06, 0.92, local));
  return lerp(12, 200, smoothstep(0.06, 0.92, local));
}

/** 第二节：把进度换成「第几个函数」 */
function indexOfType(index: number, local: number): number {
  if (index <= 0) return 1;
  if (index === 1) return Math.round(lerp(2, 10, local));
  return Math.round(lerp(10, TYPE_TOTAL, local));
}

/**
 * 面板里的「点亮记录」：前 total 个函数在 x₀ 处取不取 1。
 * 一列实心/空心点就能看出它并没有稳定下来。
 */
function makeHitStrip(host: HTMLElement, total: number): (x0: number) => void {
  const wrap = document.createElement('div');
  wrap.style.marginTop = '0.35rem';

  const title = document.createElement('p');
  title.className = 'kit-hint';
  title.textContent = `前 ${total} 个函数在探针处的取值`;
  wrap.append(title);

  const svg = el('svg', {
    width: '100%',
    height: '30',
    viewBox: `0 0 ${total * 9 + 8} 30`,
    role: 'img',
    'aria-label': '函数列在探针处取值为 1 的位置',
  });
  const dots = el('g', {});
  svg.append(dots);
  wrap.append(svg);
  host.append(wrap);

  return (x0: number): void => {
    dots.replaceChildren();
    for (let i = 0; i < total; i += 1) {
      const n = i + 1;
      const { k, j } = blockOfIndex(n);
      const [a, b] = blockInterval(k, j);
      const hit = x0 >= a && x0 < b;
      dots.append(
        el('circle', {
          cx: 4 + i * 9 + 4,
          cy: 15,
          r: hit ? 3.6 : 2.6,
          fill: hit ? 'var(--bm-chart-dot)' : 'var(--bm-chart-line)',
          opacity: hit ? 1 : 0.35,
        }),
      );
    }
  };
}

export function createViz() {
  // ── 第一节：坏点集 ──────────────────────────────────────
  let badPlot: Plot | null = null;
  let badT = 0;
  let eps = 0.1;
  let readN: ReturnType<typeof readout> | null = null;
  let readMass: ReturnType<typeof readout> | null = null;

  const drawBad = (t: number): void => {
    const p = badPlot;
    if (!p) return;
    badT = t;

    const { index, local } = phaseOf(t, T_BAD.ends);
    const nReal = nOfBad(index, local);
    const n = Math.round(nReal);
    const left = badLeft(nReal, eps);
    const mass = badMeasure(nReal, eps);

    p.clear();
    p.setDomain([-0.02, 1.03], [-0.46, 1.16]);
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: 5, yTicks: 4 });

    // 坏点集上方的区域 / 区域下的曲线，用同一把标尺
    p.area((x) => Math.pow(x, nReal), {
      from: left,
      to: 1,
      steps: 220,
      fill: 'var(--bm-chart-gap)',
      opacity: 0.62,
    });
    p.curve((x) => Math.pow(x, nReal), {
      from: 0,
      to: 1,
      steps: 320,
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    // 阈值线、坏点集左端点
    p.segment([0, eps], [1, eps], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '7 5',
      opacity: 0.9,
    });
    p.segment([left, 0], [left, eps], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });

    p.text(0.015, eps + 0.06, 'ε', {
      anchor: 'start',
      size: 16,
      italic: true,
      color: 'var(--bm-fg-strong)',
    });
    p.text(0.985, 0.93, 'y = x^n', {
      anchor: 'end',
      size: 16,
      italic: true,
      color: 'var(--bm-fg-default)',
    });
    p.text(left + 0.015, eps - 0.09, `${left.toFixed(3)}`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
    });

    // 测度条：长度就是坏点集的测度
    p.rect(0, -0.3, Math.max(mass, 0.003), 0.06, { fill: 'var(--bm-chart-fill)', rx: 3 });
    p.text(0.004, -0.38, `m(B_n) = ${mass.toFixed(4)}`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
    });

    readN?.set(String(n));
    readMass?.set(mass.toFixed(4));
  };

  // ── 第二节：打字机序列 ───────────────────────────────────
  let typePlot: Plot | null = null;
  let typeT = 0;
  let probe = 0.37;
  let readK: ReturnType<typeof readout> | null = null;
  let readTypeMass: ReturnType<typeof readout> | null = null;
  let readHits: ReturnType<typeof readout> | null = null;
  let updateStrip: ((x0: number) => void) | null = null;
  const drawType = (t: number): void => {
    const p = typePlot;
    if (!p) return;
    typeT = t;

    const { index, local } = phaseOf(t, T_TYPE.ends);
    const idx = Math.max(1, Math.min(TYPE_TOTAL, indexOfType(index, local)));
    const { k, j } = blockOfIndex(idx);
    const [a, b] = blockInterval(k, j);
    const hit = probe >= a && probe < b;

    p.clear();
    p.setDomain([-0.02, 1.02], [-0.66, 1.3]);
    p.axes({ xLabel: 'x', yLabel: 'f_n', xTicks: 5, yTicks: 2 });

    // 组内分隔
    for (let i = 1; i < k; i += 1) {
      p.segment([i / k, 0], [i / k, 1], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.55,
      });
    }
    // 当前亮着的那一段
    p.rect(a, 0, b - a, 1, {
      fill: 'var(--bm-chart-fill)',
      stroke: 'var(--bm-chart-line)',
      strokeWidth: 1.6,
      rx: 1.5,
    });

    // 探针：它在哪，这一刻取值多少
    p.segment([probe, 0], [probe, 1], {
      color: 'var(--bm-chart-dot)',
      width: 1.2,
      dash: '3 4',
      opacity: 0.7,
    });
    p.dot(probe, hit ? 1 : 0, { r: 5.5, fill: 'var(--bm-chart-dot)' });

    // 坏点集测度条
    p.rect(0, -0.46, 1 / k, 0.06, { fill: 'var(--bm-chart-fill)', rx: 3 });
    p.text(0.004, -0.56, `m(B) = 1/${k} = ${(1 / k).toFixed(3)}`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
    });
    p.text(0.02, 1.16, `第 ${k} 组，第 ${j} 段`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-default)',
    });

    readK?.set(`${k}`);
    readTypeMass?.set((1 / k).toFixed(4));
    readHits?.set(`${hitsUpTo(probe, TYPE_TOTAL)} / ${TYPE_TOTAL}`);
    updateStrip?.(probe);
  };

  return lesson(
    {
      title: '坏点集在缩小',
      intro: '先看一个老实的例子：函数列几乎处处收敛，坏点集也在缩小。',
      seconds: [2.6, 4.6, 3.8],
      captions: [
        '$f_n(x)=x^n$ 在 $[0,1]$ 上除了 $x=1$ 外逐点趋于 0（即 a.e.）。',
        '取阈值 $\\varepsilon$：$f_n\\ge\\varepsilon$ 的那一段就是坏点集。',
        '它的测度 $1-\\varepsilon^{1/n}\\to 0$：依测度收敛。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        badPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.02, 1.03],
          yDomain: [-0.46, 1.16],
        });
        drawBad(0);
      },
      mountPanel(host) {
        readN = readout(host, { label: 'n', value: '1' });
        readMass = readout(host, { label: '坏点集测度', value: '0.9000' });
        slider(host, {
          label: '阈值 ε',
          min: 0.05,
          max: 0.5,
          step: 0.01,
          value: eps,
          format: (v) => v.toFixed(2),
          onInput(value) {
            eps = value;
            drawBad(badT);
          },
        });
        hint(
          host,
          '坏点集 $B_n=\\{x:x^n\\ge\\varepsilon\\}$ 的测度是 $1-\\varepsilon^{1/n}$。',
        );
        card(host, {
          title: '依测度收敛',
          formula: 'm\\{x:|f_n-f|\\ge\\varepsilon\\}\\to 0',
        });
        legend(host, [
          { color: 'var(--bm-chart-gap)', label: '坏点集' },
          { color: 'var(--bm-chart-fill)', label: '测度' },
        ]);
      },
      update(t) {
        drawBad(t);
      },
    },
    {
      title: '打字机序列',
      intro: '下面这个函数列，坏点集也缩到 0，可它一个点都不收敛。',
      seconds: [2.0, 5.0, 3.6],
      captions: [
        '第 1 个函数恒为 1，坏点集就是整段 $[0,1]$。',
        '第 $k$ 组把 $[0,1]$ 切成 $k$ 段，亮的只有一段。',
        '段长 $1/k\\to 0$，可每个点都被无穷多次点亮。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        typePlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.02, 1.02],
          yDomain: [-0.66, 1.3],
        });
        drawType(0);
      },
      mountPanel(host) {
        readK = readout(host, { label: '当前是第 k 组', value: '1' });
        readTypeMass = readout(host, { label: '坏点集测度', value: '1.0000' });
        readHits = readout(host, { label: '探针处点亮次数' });
        slider(host, {
          label: '探针位置 x₀',
          min: 0,
          max: 1,
          step: 0.01,
          value: probe,
          format: (v) => v.toFixed(2),
          onInput(value) {
            probe = value;
            drawType(typeT);
          },
        });
        updateStrip = makeHitStrip(host, TYPE_TOTAL);
        hint(host, '每个点上取值都在 0 和 1 之间来回跳，逐点极限不存在。');
        card(host, {
          title: 'Riesz：只能抽子列',
          body: '从依测度收敛的列里，总能挑出几乎处处收敛的子列。',
        });
        const strip = updateStrip;
        strip?.(probe);
      },
      update(t) {
        drawType(t);
      },
    },
  );
}
