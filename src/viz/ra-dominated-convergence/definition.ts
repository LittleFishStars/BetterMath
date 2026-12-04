/**
 * 控制收敛定理（实变函数 · 第五章 积分论）
 *
 * 一句话：逐点收敛不保证积分收敛 —— 除非整个函数列被一个可积函数压住。
 *
 * 两节：
 *   ① 质量贴着墙逃走 —— f_n = n·1_(0,1/n]。
 *      尖峰越窄越高，面积恒为 1；除 x=0 外逐点趋于 0（故 a.e. 趋于 0）。
 *      上包络 floor(1/x) 与 1/x 同阶，不可积，压不住。
 *   ② 被可积函数压住 —— f_n = √n·1_(0,1/n]，g = 1/√x，∫g = 2。
 *      一样往墙里挤，但高度只有 √n，面积 1/√n → 0，
 *      这一次积分与极限可以交换。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import {
  ENVELOPE_INTEGRAL,
  badHeight,
  badIntegral,
  badWidth,
  envelope,
  goodHeight,
  goodIntegral,
} from './math';

const T_ESCAPE = timing([2.8, 4.4, 3.8]);
const T_DOM = timing([2.8, 4.4, 3.8]);

/** 反例：n 从 1 涨到 60 */
function nOfEscape(index: number, local: number): number {
  if (index <= 0) return 1;
  if (index === 1) return lerp(1, 20, smoothstep(0.06, 0.92, local));
  return lerp(20, 60, smoothstep(0.06, 0.92, local));
}

/** 受控族：同一套节奏，好对照 */
const nOfDom = nOfEscape;

export function createViz() {
  // ── 第一节：质量逃走 ────────────────────────────────────
  let escapePlot: Plot | null = null;
  let readEn: ReturnType<typeof readout> | null = null;
  let readEH: ReturnType<typeof readout> | null = null;
  let readEI: ReturnType<typeof readout> | null = null;

  const drawEscape = (t: number): void => {
    const p = escapePlot;
    if (!p) return;

    const { index, local } = phaseOf(t, T_ESCAPE.ends);
    const n = Math.max(1, Math.round(nOfEscape(index, local)));
    const h = badHeight(n);
    const w = badWidth(n);
    const yMax = Math.max(3, h * 1.15);
    const yMin = -0.3 * yMax;

    p.clear();
    p.setDomain([-0.02, 1.02], [yMin, yMax]);
    p.axes({ xLabel: 'x', yLabel: 'f_n', xTicks: 5, yTicks: 4 });

    // 上包络 sup f_n ≈ 1/x：不可积，所以压不住
    const envPts: Array<readonly [number, number]> = [];
    const startX = Math.max(1 / yMax, 0.002);
    const STEPS = 90;
    for (let i = 0; i <= STEPS; i += 1) {
      const x = startX + (1 - startX) * (i / STEPS);
      envPts.push([x, 1 / x]);
    }
    p.curve(envPts, {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '6 5',
    });

    // 尖峰：宽度 1/n，高度 n
    p.rect(0, 0, w, h, { fill: 'var(--bm-chart-fill)', rx: 1.5 });
    p.segment([w, 0], [w, h], { color: 'var(--bm-chart-line)', width: 2.6 });

    // 面积条：长度就是积分值
    const stripY = yMin + 0.12 * yMax;
    const stripH = 0.1 * yMax;
    p.rect(0, stripY, 1, stripH, { fill: 'var(--bm-chart-fill)', opacity: 0.95, rx: 3 });
    p.text(1.0, stripY - 0.05 * yMax, `∫f_n = ${badIntegral(n).toFixed(2)}`, {
      anchor: 'end',
      size: 16,
      color: 'var(--bm-fg-default)',
    });

    p.text(0.3, 0.85 * yMax, 'sup f_n ≈ 1/x', {
      anchor: 'start',
      size: 14,
      italic: true,
      color: 'var(--bm-fg-muted)',
    });
    p.text(w + 0.02, h * 0.62, `n = ${n}`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
    });

    readEn?.set(`${n}`);
    readEH?.set(h.toFixed(0));
    readEI?.set(badIntegral(n).toFixed(3));
  };

  // ── 第二节：被可积函数压住 ──────────────────────────────
  let domPlot: Plot | null = null;
  let readDn: ReturnType<typeof readout> | null = null;
  let readDH: ReturnType<typeof readout> | null = null;
  let readDI: ReturnType<typeof readout> | null = null;

  const drawDom = (t: number): void => {
    const p = domPlot;
    if (!p) return;

    const { index, local } = phaseOf(t, T_DOM.ends);
    const n = Math.max(1, Math.round(nOfDom(index, local)));
    const h = goodHeight(n);
    const w = 1 / n;
    const yMax = 10.6;

    p.clear();
    p.setDomain([-0.02, 1.02], [-2.1, yMax]);
    p.axes({ xLabel: 'x', yLabel: 'f_n', xTicks: 5, yTicks: 4 });

    // 控制函数 g = 1/√x
    const gPts: Array<readonly [number, number]> = [];
    const startX = Math.max(1 / (yMax * yMax), 0.0005);
    const STEPS = 120;
    for (let i = 0; i <= STEPS; i += 1) {
      const x = startX + (1 - startX) * (i / STEPS);
      gPts.push([x, envelope(x)]);
    }
    p.curve(gPts, {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '6 5',
    });

    // 尖峰：压在 g 下面
    p.rect(0, 0, w, h, { fill: 'var(--bm-chart-fill)', rx: 1.5 });
    p.segment([w, 0], [w, h], { color: 'var(--bm-chart-line)', width: 2.4 });

    // 面积条：长度就是积分值
    p.rect(0, -1.75, Math.max(goodIntegral(n), 0.004), 0.24, {
      fill: 'var(--bm-chart-fill)',
      opacity: 0.95,
      rx: 3,
    });
    p.text(1.0, -1.92, `∫f_n = ${goodIntegral(n).toFixed(3)}`, {
      anchor: 'end',
      size: 16,
      color: 'var(--bm-fg-default)',
    });

    p.text(0.055, 4.9, 'g = 1/√x', {
      anchor: 'start',
      size: 14,
      italic: true,
      color: 'var(--bm-fg-muted)',
    });
    p.text(Math.min(w + 0.02, 0.9), Math.max(h * 0.72, 0.4), `n = ${n}`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
    });

    readDn?.set(`${n}`);
    readDH?.set(h.toFixed(2));
    readDI?.set(goodIntegral(n).toFixed(3));
  };

  return lesson(
    {
      title: '质量贴着墙逃走',
      intro: '先看一个逐点收敛、积分却不收敛的例子。',
      seconds: [2.8, 4.4, 3.8],
      captions: [
        '$f_n=n$ 挤在宽 $1/n$ 的窗口里，面积恒为 1。',
        '窗口越贴墙、尖峰越高，可每个 $x>0$ 上的值终会归零。',
        '于是 $\\int f_n=1$，而 $\\int\\lim f_n=0$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        escapePlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.02, 1.02],
          yDomain: [-1.5, 5],
        });
        drawEscape(0);
      },
      mountPanel(host) {
        readEn = readout(host, { label: 'n', value: '1' });
        readEH = readout(host, { label: '尖峰高 n', value: '1' });
        readEI = readout(host, { label: '∫f_n', value: '1.000' });
        readout(host, { label: '逐点极限 ∫', value: '0' });
        hint(host, '上包络 $\\sup_n f_n(x)=\\lfloor 1/x\\rfloor$，而 $\\int_0^1\\frac{dx}{x}=\\infty$。');
        card(host, {
          title: '反例',
          tone: 'warm',
          body: '尖峰高 $n$、宽 $1/n$，面积恒为 1。',
          formula: '\\int f_n = 1 \\ne 0',
        });
      },
      update(t) {
        drawEscape(t);
      },
    },
    {
      title: '被可积函数压住',
      intro: '把高度换成 √n，让整个函数列钻进 $1/\\sqrt{x}$ 下面。',
      seconds: [2.8, 4.4, 3.8],
      captions: [
        '换成高 $\\sqrt n$ 的尖峰：它仍向左逃。',
        '这次它压在 $g=1/\\sqrt x$ 下面，而 $\\int g=2$。',
        '$\\int f_n=\\frac{1}{\\sqrt n}\\to 0$：可以交换积分与极限。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        domPlot = new Plot(host, {
          width: 640,
          height: 400,
          xDomain: [-0.02, 1.02],
          yDomain: [-2.1, 10.6],
        });
        drawDom(0);
      },
      mountPanel(host) {
        readDn = readout(host, { label: 'n', value: '1' });
        readDH = readout(host, { label: '尖峰高 √n', value: '1.00' });
        readDI = readout(host, { label: '∫f_n', value: '1.000' });
        readout(host, { label: '∫g', value: ENVELOPE_INTEGRAL.toFixed(3) });
        hint(host, '关键是「同一个 $g$ 对每个 $n$ 都管用」，而不是逐点有界。');
        card(host, {
          title: '控制收敛定理',
          body: '$|f_n|\\le g$、$g$ 可积、$f_n\\to f$ 逐点 ⇒ 积分与极限可交换。',
          formula: '\\lim_{n\\to\\infty}\\int f_n=\\int f',
        });
      },
      update(t) {
        drawDom(t);
      },
    },
  );
}