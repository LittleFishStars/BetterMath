/**
 * 顺序统计量与经验分布（数理统计 · 第一章 抽样分布）
 *
 * 一句话：把样本排序、在每个点往上跳 1/n，就得到一架阶梯 ——
 * 它一步步逼近总体的分布函数，而且台阶的位置本身就是顺序统计量。
 *
 * 两节：
 *   ① 阶梯怎么长出来 —— 排序、逐级抬高 1/n，与理论 CDF 对比；
 *   ② 偏差在缩小 —— KS 距离随 n 下降，但降得比直觉慢（√(ln ln n / 2n)）。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, legend, readout, slider } from '../kit/panel';
import {
  drawSample,
  empiricalCdf,
  empiricalSteps,
  expectedDistanceScale,
  kolmogorovDistance,
  orderStatistic,
  sortedSample,
  theoryCdf,
} from './math';

const T_STEP = timing([3.0, 4.4, 3.6]);

export function createViz() {
  // ── 第一节：阶梯 ────────────────────────────────────────
  let stepPlot: Plot | null = null;
  let nStep: number | null = null;
  let seedStep = 5;
  let lastStepT = 0;
  let readN: ReturnType<typeof readout> | null = null;
  let readK: ReturnType<typeof readout> | null = null;
  let readXk: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;
  let sliderN: ReturnType<typeof slider> | null = null;

  /** 幕内：n 从 3 连续长到 80 */
  const autoN = (index: number, local: number): number => {
    if (index <= 0) return Math.round(3 + 4 * smoothstep(0.05, 0.95, local));
    if (index === 1) return Math.round(7 + 18 * smoothstep(0.05, 0.95, local));
    return Math.round(25 + 55 * smoothstep(0.05, 0.95, local));
  };

  const drawStep = (t: number): void => {
    const p = stepPlot;
    if (!p) return;
    lastStepT = t;

    const { index, local } = phaseOf(t, T_STEP.ends);
    const n = nStep ?? autoN(index, local);
    const xs = drawSample(n, seedStep);
    const sorted = sortedSample(xs);
    const steps = empiricalSteps(sorted);
    const ks = kolmogorovDistance(sorted);

    p.clear();
    p.setDomain([-4.2, 4.2], [-0.06, 1.14]);
    p.axes({ xLabel: 'x', yLabel: '', xTicks: 6, yTicks: 4 });

    // 理论 CDF：平滑的 S 形
    p.curve((x) => theoryCdf(x), {
      from: -4.2,
      to: 4.2,
      steps: 260,
      color: 'var(--bm-chart-line)',
      width: 2.6,
    });
    p.text(2.35, 0.9, 'F(x)', { anchor: 'start', size: 13, color: 'var(--bm-chart-line)' });

    // 经验分布：一架 0→1 的阶梯，每级 1/n
    const pts: Array<readonly [number, number]> = [];
    pts.push([-4.2, 0]);
    for (let i = 0; i < steps.length; i += 1) {
      pts.push([steps[i].x, steps[i].level]);
      const nextX = i + 1 < steps.length ? steps[i + 1].x : 4.2;
      pts.push([nextX, steps[i].level]);
    }
    pts.push([4.2, 1]);
    p.curve(pts, { color: 'var(--bm-chart-dot)', width: 2.4 });

    // 台阶本身：在每个样本点画一道竖线，高度 1/n
    const dashAlpha = n > 40 ? 0.55 : 0.9;
    for (let i = 0; i < steps.length; i += 1) {
      const bottom = i / n;
      p.segment([steps[i].x, bottom], [steps[i].x, steps[i].level], {
        color: 'var(--bm-chart-dot)',
        width: 1.6,
        opacity: dashAlpha,
      });
    }

    // 高亮第 k 个顺序统计量：它就是这一级台阶的位置
    const k = Math.max(1, Math.round(n / 2));
    const xk = orderStatistic(sorted, k);
    p.segment([xk, 0], [xk, 1], {
      color: 'var(--bm-chart-gap)',
      width: 1.4,
      dash: '4 5',
    });
    p.dot(xk, empiricalCdf(sorted, xk), {
      r: 4.6,
      fill: 'var(--bm-chart-gap)',
      label: `X₍${k}₎`,
      labelAt: 'bottom',
    });

    // KS 距离：最宽的那道缝
    p.text(-4.0, 1.1, `n = ${n}，最大偏差 Dₙ = ${ks.toFixed(3)}`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    readN?.set(String(n));
    readK?.set(`k = ${k}`);
    readXk?.set(xk.toFixed(3));
    readGap?.set(ks.toFixed(4));
    sliderN?.set(n);
  };

  // ── 第二节：偏差在缩小 ──────────────────────────────────
  let convPlot: Plot | null = null;
  let readD: ReturnType<typeof readout> | null = null;
  let readScale: ReturnType<typeof readout> | null = null;

  const drawConverge = (t: number): void => {
    const p = convPlot;
    if (!p) return;

    const sizes = [2, 3, 5, 8, 12, 18, 25, 40, 60, 90, 140, 200, 300, 450, 700, 1000];
    const points = sizes.map((n) => {
      const xs = sortedSample(drawSample(n, 900 + n));
      return { n, d: kolmogorovDistance(xs) };
    });

    p.clear();
    p.setDomain([0, 1050], [0, 0.62]);
    p.axes({ xLabel: '样本容量 n', yLabel: 'Dₙ', xTicks: 5, yTicks: 4 });

    // 参考线 √(ln ln n / 2n)：理论量级
    p.curve(
      (x) => expectedDistanceScale(Math.max(3, x)),
      { from: 3, to: 1000, steps: 200, color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 4' },
    );

    // D_n 随 n 下降
    const drawPts: Array<readonly [number, number]> = points.map((r) => [r.n, r.d]);
    p.curve(drawPts, { color: 'var(--bm-chart-dot)', width: 2.4 });
    for (const r of points) {
      p.dot(r.n, r.d, { r: 3.6, fill: 'var(--bm-chart-dot)', opacity: 0.85 });
    }

    // 末点标注
    const last = points[points.length - 1];
    p.text(last.n - 30, last.d + 0.045, `D₁₀₀₀ = ${last.d.toFixed(3)}`, {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    p.text(520, 0.55, '√(ln ln n ⁄ 2n)', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    readD?.set(last.d.toFixed(4));
    readScale?.set(expectedDistanceScale(1000).toFixed(4));
    void t;
  };

  return lesson(
    {
      title: '阶梯怎么长出来',
      intro: '把样本从小到大排好，每遇到一个样本点就往上跳 $\\frac1n$。',
      seconds: [3.0, 4.4, 3.6],
      captions: [
        '只有几个样本时，阶梯又粗又抖，和 $F(x)$ 差得远。',
        '样本变多，台阶变细变密，整体轮廓贴住了 $F(x)$。',
        '第 $k$ 级台阶的高度恰好是 $\\frac kn$，平台起点是 $X_{(k)}$。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        stepPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-4.2, 4.2],
          yDomain: [-0.06, 1.14],
        });
        drawStep(0);
      },
      mountPanel(host) {
        readN = readout(host, { label: '样本容量 n', value: '—' });
        readK = readout(host, { label: '高亮的位置', value: '—' });
        readXk = readout(host, { label: 'X₍k₎ 的取值', value: '—' });
        readGap = readout(host, { label: '最大偏差 Dₙ', value: '—' });
        sliderN = slider(host, {
          label: '样本容量 n',
          min: 2,
          max: 120,
          step: 1,
          value: 5,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nStep = Math.round(value);
            drawStep(lastStepT);
          },
        });
        hint(host, '阶梯是右连续的：$F_n(x)=\\frac1n\\sum \\mathbf{1}\\{X_i\\le x\\}$。');
        card(host, {
          title: '经验分布函数',
          formula: 'F_n(x)=\\frac{1}{n}\\sum_{i=1}^{n}\\mathbf{1}\\{X_i\\le x\\}',
        });
        legend(host, [
          { color: 'var(--bm-chart-line)', label: '理论 F(x)' },
          { color: 'var(--bm-chart-dot)', label: '经验 Fₙ(x)' },
          { color: 'var(--bm-chart-gap)', label: '第 k 个顺序统计量' },
        ]);
      },
      update(t) {
        if (t <= 1e-9) nStep = null;
        drawStep(t);
      },
    },
    {
      title: '偏差在缩小',
      intro: 'Glivenko–Cantelli 说它一定收敛，可收敛得多快？',
      seconds: [3.0, 4.2, 3.8],
      captions: [
        '样本从两个加到一千，最大偏差 $D_n$ 一路往下掉。',
        '$D_n$ 和 $\\sqrt{\\ln\\ln n/(2n)}$ 同量级：比 $\\frac1n$ 慢得多。',
        '这就是为什么正态性检验要上千个样本才有分辨力。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        convPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [0, 1050],
          yDomain: [0, 0.62],
        });
        drawConverge(0);
      },
      mountPanel(host) {
        readD = readout(host, { label: 'D₁₀₀₀', value: '—' });
        readScale = readout(host, { label: '理论参考值 √(ln ln n ⁄ 2n)', value: '—' });
        drawConverge(0);
        hint(host, '$D_n=\\sup_x|F_n(x)-F(x)|$，最大值一定落在某个样本点上。');
        card(host, {
          title: '收敛速度',
          formula: 'D_n\\approx\\sqrt{\\tfrac{\\ln\\ln n}{2n}}\\to 0',
        });
        legend(host, [
          { color: 'var(--bm-chart-dot)', label: '实测 Dₙ' },
          { color: 'var(--bm-chart-outline)', label: '理论量级' },
        ]);
      },
      update(t) {
        drawConverge(t);
      },
    },
  );
}

