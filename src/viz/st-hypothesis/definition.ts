/**
 * 假设检验的基本思想与两类错误
 *
 * 一句话：$H_0$ 真时落进拒绝域的概率就是 $\alpha$；真值一旦偏移，
 * 同一个拒绝域又会漏掉它，漏掉的概率就是 $\beta$。
 *
 *   节一 一条拒绝域，两种错误：$H_0$ 曲线 + 右尾 → 把 $H_1$ 滑进来
 *   节二 权衡：α 降下来，β 就抬上去；唯一同时压低两者的是加大 n
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, legend, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import {
  betaOf,
  lambdaOf,
  normalPdf,
  powerOf,
  zCrit,
} from './math';

const TIMER_A = timing([3.8, 4.6, 4.2]);
const TIMER_B = timing([4.4, 4.4]);

/** 把 N(0,1) 的峰顶（0.3989）放大到 0.95 的画布高度 */
const K = 0.95 / normalPdf(0);

const SIGMA = 1.5;
const Z_MIN = -4;
const Z_MAX = 6.5;

const BLUE_DEEP = 'var(--bm-chart-line)';
const BLUE_FAINT = 'var(--bm-fg-a55)';

export function createViz() {
  // ── 节一：拒绝域与两类错误 ─────────────────────────────
  let plotA: Plot | null = null;
  let lastA = 0;
  let alphaA = 0.05;
  let deltaA = 0.5;
  let nA = 10;
  let readAlpha: ReturnType<typeof readout> | null = null;
  let readBeta: ReturnType<typeof readout> | null = null;
  let readPower: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);

    const zc = zCrit(alphaA);
    const target = lambdaOf(deltaA, nA, SIGMA);

    // λ 的推进：幕 2 从 0 滑到目标值；幕 3 把 n 从 10 推到 60
    let lambda = 0;
    if (index === 1) lambda = target * smoothstep(0.08, 0.92, local);
    else if (index >= 2) {
      const nNow = lerp(nA, Math.max(nA, 60), smoothstep(0.05, 0.9, local));
      lambda = lambdaOf(deltaA, nNow, SIGMA);
    }

    plot.setDomain([Z_MIN, Z_MAX], [-0.14, 1.04]);
    plot.clear();
    plot.axes({ grid: false, arrows: false, labels: false });

    // 基线
    plot.segment([Z_MIN, 0], [Z_MAX, 0], { color: 'var(--bm-chart-axis)', width: 1.4 });
    for (let z = Z_MIN + 1; z <= Z_MAX; z += 1) {
      plot.segment([z, -0.012], [z, 0.012], { color: 'var(--bm-chart-tick)', width: 1 });
      plot.textAt(plot.sx(z), plot.sy(0) + 18, String(z), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
    plot.textAt(plot.width - 30, plot.sy(0) + 34, 'z', {
      anchor: 'end',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // 拒绝域：z > z_α（画在 H0 之下，暖色 = 出错的那一块）
    const h0 = (z: number): number => normalPdf(z) * K;
    plot.area(h0, {
      fill: PALETTE.warmSoft,
      from: zc,
      to: Z_MAX,
      baseline: 0,
      steps: 220,
    });
    plot.curve(h0, { color: BLUE_DEEP, width: 2.6, from: Z_MIN, to: Z_MAX });

    // 临界线
    plot.segment([zc, 0], [zc, 1.0], {
      color: PALETTE.warm,
      width: 1.8,
      dash: '5 4',
    });
    plot.textAt(plot.sx(zc), plot.sy(1.0) - 8, `z_α = ${fmt(zc, 2)}`, {
      anchor: 'middle',
      size: 11,
      color: PALETTE.warm,
    });
    plot.textAt(plot.sx(zc) + 12, plot.sy(0.14), '拒绝域', {
      anchor: 'start',
      size: 11,
      color: PALETTE.warm,
    });

    // H1：真值偏移 λ 之后的分布
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0.02, 0.3, local) : 1;
      const h1 = (z: number): number => normalPdf(z - lambda) * K;
      // β：H1 落在拒绝域左侧（被「接受」）的那一块
      plot.area(h1, {
        fill: PALETTE.warmSoft,
        opacity: 0.55,
        from: Z_MIN,
        to: zc,
        baseline: 0,
        steps: 240,
      });
      plot.curve(h1, {
        color: BLUE_FAINT,
        width: 2.2,
        dash: '6 4',
        opacity: fade,
        from: Z_MIN,
        to: Z_MAX,
      });
      plot.textAt(plot.sx(lambda), plot.sy(0.95) - 4, `H₁：μ = μ₀ + ${fmt(deltaA, 2)}`, {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      // β 的标注落在 H1 峰与临界线之间
      const betaX = (Math.max(Z_MIN, Math.min(zc, lambda)) + zc) / 2;
      plot.textAt(plot.sx(betaX), plot.sy(0.06), 'β', {
        anchor: 'middle',
        size: 13,
        color: PALETTE.warm,
      });
    }

    // α 的标注：H0 尾部中间
    plot.textAt(plot.sx((zc + Z_MAX) / 2), plot.sy(0.07), 'α', {
      anchor: 'middle',
      size: 13,
      color: PALETTE.warm,
    });

    const beta = betaOf(alphaA, lambda);
    readAlpha?.set(`${(alphaA * 100).toFixed(0)}%（固定，不随 δ 变）`);
    readBeta?.set(`${(beta * 100).toFixed(1)}%（λ = ${fmt(lambda, 2)}）`);
    readPower?.set(`${(powerOf(alphaA, lambda) * 100).toFixed(1)}%`);
  };

  // ── 节二：α 与 β 的权衡 ────────────────────────────────
  let plotB: Plot | null = null;
  const LAMBDA_MAX = 5;
  const ALPHAS = [0.10, 0.05, 0.01];

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { local } = phaseOf(t, TIMER_B.ends);

    plot.setDomain([0, LAMBDA_MAX], [0, 1.02]);
    plot.clear();
    plot.axes({ grid: true, arrows: false, labels: false });
    plot.textAt(plot.width - 34, plot.sy(0) + 18, 'λ = δ√n/σ', {
      anchor: 'end',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    plot.textAt(26, 26, 'β（取伪的概率）', { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' });
    for (const y of [0, 0.25, 0.5, 0.75, 1]) {
      plot.textAt(plot.sx(0) - 10, plot.sy(y) + 4, String(y), {
        anchor: 'end',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 三条 OC 曲线：α 越小，整条越靠上
    const strokes = [
      { alpha: ALPHAS[0], color: BLUE_FAINT, width: 1.8, dash: '5 4' },
      { alpha: ALPHAS[1], color: 'var(--bm-chart-outline)', width: 2.2 },
      { alpha: ALPHAS[2], color: BLUE_DEEP, width: 2.6 },
    ];
    for (const s of strokes) {
      plot.curve((x) => betaOf(s.alpha, x), {
        color: s.color,
        width: s.width,
        from: 0,
        to: LAMBDA_MAX,
        steps: 200,
        ...(s.dash ? { dash: s.dash } : {}),
      });
      const labelX = LAMBDA_MAX - 0.15;
      plot.textAt(plot.sx(labelX), plot.sy(betaOf(s.alpha, labelX)) - 8, `α = ${s.alpha}`, {
        anchor: 'end',
        size: 11,
        color: s.color,
      });
    }

    // 第二幕：λ 沿横轴扫，两个错误此消彼长
    if (local > 0.02) {
      const lamNow = lerp(0, LAMBDA_MAX, smoothstep(0.05, 0.95, local));
      plot.segment([lamNow, 0], [lamNow, 1], {
        color: 'var(--bm-chart-divider)',
        width: 1.2,
        dash: '3 5',
      });
      for (const s of strokes) {
        plot.dot(lamNow, betaOf(s.alpha, lamNow), { r: 3.4, fill: s.color });
      }
    }

    plot.textAt(plot.sx(0.4), plot.sy(0.94), 'λ 大 = 效应明显 = 更容易发现', {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
  };

  return lesson(
    {
      title: '一条拒绝域，两种错误',
      intro: '把 $\\alpha$ 定在 5%，就切下了 $H_0$ 的右尾。可如果真值其实偏了，这条拒绝域还认得出来吗？',
      seconds: [3.8, 4.6, 4.2],
      captions: [
        '$H_0$ 为真时落进右尾的概率恰好是 $\\alpha$ —— 这就是第一类错误。',
        '真值偏了 $\\delta$，$H_1$ 的分布右移；仍有 $\\beta$ 的概率落在拒绝域左边，被判为「接受」。',
        '把 $n$ 加大：两条曲线都变窄，$\\beta$ 掉下去 —— 这是唯一同时压低两种错误的办法。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 420,
          padding: [26, 34, 44, 42],
        });
        drawA(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '显著性水平 α',
          min: 0.01,
          max: 0.2,
          step: 0.005,
          value: alphaA,
          format: (v) => `${(v * 100).toFixed(1)}%`,
          onInput(value) {
            alphaA = value;
            drawA(lastA);
          },
        });
        slider(host, {
          label: '真实偏移 δ',
          min: 0,
          max: 1.2,
          step: 0.01,
          value: deltaA,
          format: (v) => v.toFixed(2),
          onInput(value) {
            deltaA = value;
            drawA(lastA);
          },
        });
        slider(host, {
          label: '样本量 n',
          min: 4,
          max: 80,
          step: 1,
          value: nA,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nA = Math.round(value);
            drawA(lastA);
          },
        });
        readAlpha = readout(host, { label: '第一类错误 α' });
        readBeta = readout(host, { label: '第二类错误 β' });
        readPower = readout(host, { label: '功效 1−β' });
        legend(host, [
          { color: PALETTE.accent, label: 'H₀ 的分布' },
          { color: PALETTE.warm, label: '会判错的那一块' },
        ]);
        hint(host, '暖色面积就是「判错」的概率：$\\alpha$ 是 $H_0$ 的尾巴，$\\beta$ 是 $H_1$ 漏在拒绝域外的身子。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: 'α 与 β 不能同时变小',
      intro: '把 $\\alpha$ 调小，拒绝域缩窄，$\\beta$ 立刻变大 —— 除非你加大样本量。',
      seconds: [4.4, 4.4],
      captions: [
        '同一个 $\\lambda$，$\\alpha$ 越小（实线越深）$\\beta$ 越大：两种错误在互相让步。',
        '唯一能同时压住两者的，是让 $\\lambda=\\delta\\sqrt n/\\sigma$ 变大 —— 也就是加大 $n$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 700,
          height: 430,
          padding: [30, 40, 46, 56],
        });
        drawB(0);
      },
      mountPanel(host) {
        hint(host, '曲线是「操作特性曲线」：横轴效应越明显，漏判的概率 $\\beta$ 越小。');
        readout(host, {
          label: '读法',
          value: 'λ 相同时，α 与 β 反向变化',
        });
        legend(host, [
          { color: PALETTE.accent, label: 'α = 0.01（最难拒绝）' },
          { color: PALETTE.accentSoft, label: 'α = 0.05' },
          { color: PALETTE.muted, label: 'α = 0.10' },
        ]);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
