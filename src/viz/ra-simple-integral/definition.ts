/**
 * 非负可测函数的积分（实变函数 · 第五章 积分论）
 *
 * 一句话：非负可测函数的积分，就是简单函数从下方逼近时那块面积的极限。
 *
 * 两节：
 *   ① 阶梯从下方逼近 —— 把值域按 1/2^n 分层，f = √x 的水平集是区间，
 *      于是 φ_n 是一条阶梯，∫φ_n 单调升到 2/3。
 *   ② 层饼公式 —— ∫f dm = ∫₀^∞ m{f ≥ t} dt：
 *      每个高度的水平截面长度累加起来，也是同一个数。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, legend, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  TARGET_INTEGRAL,
  integralStep,
  layerAccum,
  layerMeasure,
  levelCount,
  stepDeficit,
  stepPoints,
  targetFn,
} from './math';

const T_STEP = timing([2.6, 4.4, 3.8]);

/** 分层参数 n：1 → 4 → 7（对应 2、16、128 层） */
function nOfSteps(index: number, local: number): number {
  if (index <= 0) return 1;
  if (index === 1) return lerp(1, 4, smoothstep(0.06, 0.92, local));
  return lerp(4, 7, smoothstep(0.06, 0.92, local));
}

export function createViz() {
  // ── 第一节：阶梯逼近 ────────────────────────────────────
  let stepPlot: Plot | null = null;
  let readN: ReturnType<typeof readout> | null = null;
  let readArea: ReturnType<typeof readout> | null = null;
  let readDeficit: ReturnType<typeof readout> | null = null;

  const drawSteps = (t: number): void => {
    const p = stepPlot;
    if (!p) return;

    const { index, local } = phaseOf(t, T_STEP.ends);
    const n = Math.max(0, Math.round(nOfSteps(index, local)));
    const stairs = stepPoints(n);
    const M = levelCount(n);

    p.clear();
    p.setDomain([-0.02, 1.03], [-0.2, 1.16]);
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: 5, yTicks: 4 });

    // 曲线下的底纹（完整的 2/3）
    // from/to 必须显式给：坐标域左边是 -0.02，sqrt(负数) 会产生 NaN
    p.area(targetFn, {
      from: 0,
      to: 1,
      steps: 220,
      fill: 'var(--bm-chart-area)',
    });

    // 阶梯下方：已经算出来的部分
    p.area([...stairs, [1, 0] as const], {
      fill: 'var(--bm-chart-fill)',
      opacity: 0.9,
    });

    // 还差的那一块：曲线与阶梯之间
    const d: string[] = [];
    const samples = 180;
    for (let i = 0; i <= samples; i += 1) {
      const x = i / samples;
      d.push(
        `${i === 0 ? 'M' : 'L'} ${p.sx(x).toFixed(2)} ${p.sy(targetFn(x)).toFixed(2)}`,
      );
    }
    for (let k = M - 1; k >= 0; k -= 1) {
      const right = k === M - 1 ? 1 : ((k + 1) / M) ** 2;
      const left = (k / M) ** 2;
      d.push(`L ${p.sx(right).toFixed(2)} ${p.sy(k / M).toFixed(2)}`);
      d.push(`L ${p.sx(left).toFixed(2)} ${p.sy(k / M).toFixed(2)}`);
    }
    d.push('Z');
    p.layer().append(
      el('path', { d: d.join(' '), fill: 'var(--bm-chart-gap)', opacity: 0.8 }),
    );

    p.curve(targetFn, {
      from: 0,
      to: 1,
      steps: 240,
      color: 'var(--bm-chart-line)',
      width: 3,
    });
    p.curve(stairs, { color: 'var(--bm-chart-dot)', width: 2.2, opacity: 0.9 });

    p.text(0.02, 1.07, `2^n = ${M} 层`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
    });
    p.text(0.88, 0.9, 'y = √x', {
      anchor: 'start',
      size: 16,
      italic: true,
      color: 'var(--bm-fg-default)',
    });

    readN?.set(`${M}`);
    readArea?.set(integralStep(n).toFixed(4));
    readDeficit?.set(stepDeficit(n).toFixed(4));
  };

  // ── 第二节：层饼公式 ────────────────────────────────────
  let layerPlot: Plot | null = null;
  let cut = 0.45;
  let readT: ReturnType<typeof readout> | null = null;
  let readSlice: ReturnType<typeof readout> | null = null;
  let readAccum: ReturnType<typeof readout> | null = null;

  const drawLayers = (): void => {
    const p = layerPlot;
    if (!p) return;

    p.clear();
    p.setDomain([-0.02, 1.03], [-0.32, 1.14]);
    p.axes({ xLabel: 'x', yLabel: 't', xTicks: 5, yTicks: 4 });

    // 已经累起来的面积：min(f, t) 下面那块
    p.area((x) => Math.min(targetFn(x), cut), {
      from: 0,
      to: 1,
      steps: 240,
      fill: 'var(--bm-chart-fill)',
      opacity: 0.85,
    });

    // 每一层的水平截面：从 x = s² 一直到 1
    const SLICES = 12;
    for (let i = 1; i <= SLICES; i += 1) {
      const s = (cut * i) / SLICES;
      if (s < 1e-4) continue;
      p.segment([s * s, s], [1, s], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        opacity: 0.55,
      });
    }

    p.curve(targetFn, {
      from: 0,
      to: 1,
      steps: 240,
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });
    p.segment([0, cut], [1, cut], {
      color: 'var(--bm-chart-dot)',
      width: 1.4,
      dash: '7 5',
    });

    // 层集 {f ≥ t} 在坐标轴上的长度
    p.rect(cut * cut, -0.14, Math.max(1 - cut * cut, 0.002), 0.06, {
      fill: 'var(--bm-chart-fill)',
      rx: 3,
    });
    p.text(0.004, -0.24, `m{f ≥ t} = ${layerMeasure(cut).toFixed(3)}`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
    });

    readT?.set(cut.toFixed(2));
    readSlice?.set(layerMeasure(cut).toFixed(3));
    readAccum?.set(layerAccum(cut).toFixed(3));
  };

  return lesson(
    {
      title: '阶梯从下方逼近',
      intro: '非负函数没有「负面积」要抵消，所以可以一路从下面顶上去。',
      seconds: [2.6, 4.4, 3.8],
      captions: [
        '$\\varphi_1$ 只分两层，面积 $\\frac38$。',
        '层数加到 $2^n$，阶梯从下方一级级顶上来。',
        '$\\int\\varphi_n\\to\\frac23=\\int_0^1\\sqrt x\\,dx$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        stepPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.02, 1.03],
          yDomain: [-0.2, 1.16],
        });
        drawSteps(0);
      },
      mountPanel(host) {
        readN = readout(host, { label: '层数', value: '2' });
        readArea = readout(host, { label: '∫φ_n', value: '0.3750' });
        readDeficit = readout(host, { label: '还差（∫f − ∫φ_n）', value: '0.2917' });
        readout(host, { label: '目标 ∫f', value: TARGET_INTEGRAL.toFixed(4) });
        hint(host, '每一层的高度 $k/2^n$ 乘上它的测度，就是这一层的面积。');
        legend(host, [
          { color: 'var(--bm-chart-fill)', label: '已经算出的面积' },
          { color: 'var(--bm-chart-gap)', label: '还差的部分' },
        ]);
      },
      update(t) {
        drawSteps(t);
      },
    },
    {
      title: '层饼公式',
      intro: '换一种算法：不再竖着切，而是按高度把水平截面一段段累加。',
      captions: ['把每个高度的水平截面长度累加，也得到 $\\frac23$。'],
      columns: 1,
      mountFigure(host) {
        layerPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.02, 1.03],
          yDomain: [-0.32, 1.14],
        });
        drawLayers();
      },
      mountPanel(host) {
        readT = readout(host, { label: '高度 t', value: '0.45' });
        readSlice = readout(host, { label: '截面长度 m{f ≥ t}', value: '0.798' });
        readAccum = readout(host, { label: '已累加 ∫₀ᵗ', value: '0.419' });
        readout(host, { label: '累到 t = 1', value: TARGET_INTEGRAL.toFixed(4) });
        slider(host, {
          label: '高度 t',
          min: 0,
          max: 1,
          step: 0.01,
          value: cut,
          format: (v) => v.toFixed(2),
          onInput(value) {
            cut = value;
            drawLayers();
          },
        });
        hint(host, '截面长度 $1-t^2$ 沿高度累加：$\\int_0^t(1-s^2)\\,ds=t-\\frac{t^3}{3}$。');
        card(host, {
          title: '层饼公式',
          formula: '\\int f\\,dm=\\int_0^{\\infty} m\\{f\\ge t\\}\\,dt',
        });
      },
      update() {
        // 无时间轴：只由滑杆驱动
      },
    },
  );
}
