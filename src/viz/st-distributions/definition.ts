/**
 * 常用抽样分布（数理统计 · 第一章 抽样分布）
 *
 * 一句话：卡方、t、F 都不是新东西 —— 它们只是正态样本的平方和、
 * 商、以及两个平方和之比，自由度决定它们长多胖。
 *
 * 两节：
 *   ① 三条曲线 —— 拖自由度，看卡方、t、F 的密度怎么变形；
 *   ② 它们从哪来 —— 用同一个随机源真的构造出这些统计量，
 *      经验直方图会贴在密度曲线上。
 */
import { smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, legend, readout, slider, toggle } from '../kit/panel';
import {
  chiSquarePdf,
  chiSquareQuantile,
  construct,
  fPdf,
  fQuantile,
  histogram,
  tPdf,
  tQuantile,
} from './math';

const T_CURVES = timing([2.8, 4.4, 3.6]);

/** 经验直方图的抽样次数 */
const DRAWS = 4000;

export function createViz() {
  // ── 第一节：三条曲线 ────────────────────────────────────
  let curvePlot: Plot | null = null;
  let dfChi = 4;
  let dfT = 5;
  let dfF1 = 5;
  let dfF2 = 8;
  let showChi = true;
  let showT = true;
  let showF = false;
  let lastCurveT = 0;

  let readChi: ReturnType<typeof readout> | null = null;
  let readT: ReturnType<typeof readout> | null = null;
  let readF: ReturnType<typeof readout> | null = null;
  let sliderChi: ReturnType<typeof slider> | null = null;
  let sliderT: ReturnType<typeof slider> | null = null;

  /** 幕内让自由度连续变化：幕 0 只画卡方，幕 1 加入 t，幕 2 加入 F */
  const autoDf = (t: number): void => {
    const total = T_CURVES.total;
    const sec = t * total;
    // 0→2.8s 卡方 n 从 1 长到 12；2.8→7.2s t 从 1 长到 30；之后 F 从 (2,40) 收到 (20,10)
    if (sec <= 2.8) {
      dfChi = Math.round(1 + 11 * smoothstep(0.1, 2.6, sec));
    } else if (sec <= 7.2) {
      dfChi = 12;
      dfT = Math.round(1 + 29 * smoothstep(3.0, 7.0, sec));
    } else {
      dfChi = 12;
      dfT = 30;
      const p = smoothstep(7.4, total, sec);
      dfF1 = Math.round(2 + 18 * p);
      dfF2 = Math.round(40 - 30 * p);
    }
  };

  const drawCurves = (t: number): void => {
    const p = curvePlot;
    if (!p) return;
    lastCurveT = t;

    p.clear();
    p.setDomain([-8, 12], [0, 0.72]);
    p.axes({ xLabel: 'x', yLabel: '密度', xTicks: 6, yTicks: 4 });

    // 卡方：右偏，n 越大越像钟形
    if (showChi) {
      p.curve((x) => chiSquarePdf(x, dfChi), {
        from: 0.001,
        to: 12,
        steps: 300,
        color: 'var(--bm-chart-line)',
        width: 2.8,
      });
      const q95 = chiSquareQuantile(0.95, dfChi);
      p.segment([q95, 0], [q95, 0.3], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '4 4',
        opacity: 0.8,
      });
    }

    // t：比正态尾巴厚，n 越大越接近正态
    if (showT) {
      p.curve((x) => tPdf(x, dfT), {
        from: -8,
        to: 12,
        steps: 300,
        color: 'var(--bm-chart-dot)',
        width: 2.4,
      });
      const q975 = tQuantile(0.975, dfT);
      p.segment([q975, 0], [q975, 0.34], {
        color: 'var(--bm-chart-dot)',
        width: 1.2,
        dash: '2 4',
        opacity: 0.55,
      });
    }

    // F：只在右侧有质量，两条自由度决定峰的位置
    if (showF) {
      p.curve((x) => fPdf(x, dfF1, dfF2), {
        from: 0.001,
        to: 12,
        steps: 320,
        color: 'var(--bm-chart-fill)',
        width: 2.4,
        opacity: 1,
      });
      const q95 = fQuantile(0.95, dfF1, dfF2);
      p.segment([q95, 0], [q95, 0.3], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '4 4',
      });
    }

    p.text(0.2, 0.66, `χ²(${dfChi})`, {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-chart-line)',
    });
    p.text(-7.8, 0.5, `t(${dfT})`, { anchor: 'start', size: 13, color: 'var(--bm-chart-dot)' });
    if (showF) {
      p.text(8.4, 0.5, `F(${dfF1},${dfF2})`, {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }

    readChi?.set(`χ²(${dfChi}) 95% 分位 ${chiSquareQuantile(0.95, dfChi).toFixed(2)}`);
    readT?.set(`t(${dfT}) 97.5% 分位 ${tQuantile(0.975, dfT).toFixed(3)}`);
    readF?.set(showF ? `F(${dfF1},${dfF2}) 95% 分位 ${fQuantile(0.95, dfF1, dfF2).toFixed(2)}` : '未显示');
    sliderChi?.set(dfChi);
    sliderT?.set(dfT);
  };

  // ── 第二节：它们从哪来 ──────────────────────────────────
  let originPlot: Plot | null = null;
  let nDraw = 5;
  let lastOriginT = 0;
  let readHist: ReturnType<typeof readout> | null = null;
  let readOver: ReturnType<typeof readout> | null = null;

  const drawOrigin = (t: number): void => {
    const p = originPlot;
    if (!p) return;
    lastOriginT = t;

    // 用固定种子生成 DRAWS 个 t 统计量
    const seedRand = (() => {
      let s = 20240601 >>> 0;
      return () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
      };
    })();
    const values: number[] = [];
    for (let i = 0; i < DRAWS; i += 1) values.push(construct(seedRand, nDraw).t);

    const lo = -6;
    const hi = 6;
    const BINS = 48;
    const h = histogram(values, lo, hi, BINS);
    const width = (hi - lo) / BINS;
    const total = values.length;

    // 密度换算：count / (total × binWidth)
    const densityOf = (count: number): number => count / (total * width);

    const maxDensity = Math.max(
      tPdf(0, nDraw),
      ...h.counts.map((c) => densityOf(c)),
      0.05,
    );

    p.clear();
    p.setDomain([lo, hi], [0, maxDensity * 1.18]);
    p.axes({ xLabel: 't 值', yLabel: '密度', xTicks: 6, yTicks: 4 });

    // 直方图：细柱，不留缝（48 根，留缝会变成条纹）
    for (let i = 0; i < BINS; i += 1) {
      const d = densityOf(h.counts[i]);
      if (d <= 0) continue;
      p.rect(lo + i * width, 0, width, d, {
        fill: 'var(--bm-chart-fill)',
        rx: 0,
        opacity: 0.85,
      });
    }

    // 理论密度：t(n) 与标准正态对照
    p.curve((x) => tPdf(x, nDraw), {
      from: lo,
      to: hi,
      steps: 300,
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });
    p.curve(
      (x) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI),
      { from: lo, to: hi, steps: 300, color: 'var(--bm-chart-outline)', width: 1.6, dash: '5 4' },
    );

    p.text(-5.8, maxDensity * 1.1, `t(${nDraw})`, {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-chart-line)',
    });
    p.text(-5.8, maxDensity * 1.0, 'N(0,1)', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    // 尾部比例：|t| > 4 的经验频率
    const tail = values.filter((v) => Math.abs(v) > 4).length / total;
    readHist?.set(`${(tail * 100).toFixed(2)}%`);
    readOver?.set(`${h.counts.reduce((a, b) => a + b, 0)} / ${total}`);
  };

  return lesson(
    {
      title: '三条曲线',
      intro: '这三种分布都是从正态样本里算出来的量，不额外引入任何新东西。',
      seconds: [2.8, 4.4, 3.6],
      captions: [
        '$\\chi^2(n)$ 是 $n$ 个 $Z^2$ 之和：右偏，$n$ 大了才像钟形。',
        '$t(n)$ 比正态尾巴厚：$n$ 小的时候厚得厉害，$n\\to\\infty$ 才贴合。',
        '$F(n_1,n_2)$ 是两个卡方之比，峰值由两条自由度共同决定。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        curvePlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-8, 12],
          yDomain: [0, 0.72],
        });
        drawCurves(0);
      },
      mountPanel(host) {
        readChi = readout(host, { label: '卡方', value: '—' });
        readT = readout(host, { label: 't 分布', value: '—' });
        readF = readout(host, { label: 'F 分布', value: '—' });
        sliderChi = slider(host, {
          label: 'χ² 自由度 n',
          min: 1,
          max: 20,
          step: 1,
          value: dfChi,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            dfChi = Math.round(value);
            drawCurves(lastCurveT);
          },
        });
        sliderT = slider(host, {
          label: 't 自由度 n',
          min: 1,
          max: 40,
          step: 1,
          value: dfT,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            dfT = Math.round(value);
            drawCurves(lastCurveT);
          },
        });
        toggle(host, {
          label: '显示 F 分布',
          value: showF,
          onChange(value) {
            showF = value;
            drawCurves(lastCurveT);
          },
        });
        hint(host, '三个分布共用一条 x 轴；虚线是 95%（t 为 97.5%）分位。');
        legend(host, [
          { color: 'var(--bm-chart-line)', label: 'χ²(n)' },
          { color: 'var(--bm-chart-dot)', label: 't(n)' },
          { color: 'var(--bm-chart-fill)', label: 'F(n₁,n₂)' },
        ]);
      },
      update(t) {
        autoDf(t);
        drawCurves(t);
      },
    },
    {
      title: '它们从哪来',
      intro: '用一个随机源真的构造出 $t$ 统计量，再和理论密度对一对。',
      seconds: [3.0, 4.6, 3.6],
      captions: [
        `每根细柱是 ${DRAWS} 次抽样落进这一格的频率，凹凹凸凸。`,
        '$n$ 小时 $t$ 的尾巴明显更厚：$|t|>4$ 的概率比正态高得多。',
        '$n$ 加大，$t(n)$ 一点点收拢到 $N(0,1)$。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        originPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-6, 6],
          yDomain: [0, 0.5],
        });
        drawOrigin(0);
      },
      mountPanel(host) {
        readHist = readout(host, { label: '|t| > 4 的经验频率', value: '—' });
        readOver = readout(host, { label: '落在窗口内的样本数', value: '—' });
        drawOrigin(lastOriginT);
        slider(host, {
          label: '自由度 n',
          min: 1,
          max: 40,
          step: 1,
          value: nDraw,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nDraw = Math.round(value);
            drawOrigin(lastOriginT);
          },
        });
        hint(host, '每个 t 都是一个独立正态除以 $\\sqrt{\\chi^2(n)/n}$ —— 和教材的定义完全一致。');
        card(host, {
          title: '构造',
          formula: 't=\\frac{Z}{\\sqrt{\\chi^2(n)/n}},\\quad F=\\frac{\\chi^2(n_1)/n_1}{\\chi^2(n_2)/n_2}',
        });
        legend(host, [
          { color: 'var(--bm-chart-fill)', label: '经验直方图' },
          { color: 'var(--bm-chart-line)', label: 't(n) 理论密度' },
          { color: 'var(--bm-chart-outline)', label: 'N(0,1)' },
        ]);
      },
      update(t) {
        drawOrigin(t);
      },
    },
  );
}
