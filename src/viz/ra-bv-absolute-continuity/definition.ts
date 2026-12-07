/**
 * 有界变差与绝对连续
 *
 * 一句话：变差量的是「一共走了多远」，BV 函数就是两个增函数之差；
 * 但要让牛顿-莱布尼茨公式成立，还得加上绝对连续。
 *
 * 第一节三幕：
 *   ① 单调函数的分点变差恒等于总增量，跟分得多细无关；
 *   ② 非单调的锯齿函数：变差曲线 V(x) 一直往上涨，F = P − N 把它拆成两个增函数；
 *   ③ 反例：Cantor 函数连续、有界变差，却不绝对连续 —— FTC 失效。
 * 第二节拖分割数 n，看均匀网格的变差逼近总变差（上确界）。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { cantor, monotone, totalVariation, variation, variationCurve, zigzag } from './math';

const TIMER = timing([3.4, 5.0, 4.4]);
const ENDS = TIMER.ends;

const V_CURVE = variationCurve(zigzag, 400);
const V_TOTAL = totalVariation(zigzag);
const MONO_TOTAL = monotone(1) - monotone(0);

/** V(x)：沿折线线性插值 */
const vAt = (x: number): number => {
  const last = V_CURVE.length - 1;
  const pos = Math.min(last, Math.max(0, x * last));
  const i = Math.floor(pos);
  const j = Math.min(last, i + 1);
  const w = pos - i;
  return V_CURVE[i][1] * (1 - w) + V_CURVE[j][1] * w;
};

const positivePart = (x: number): number => (vAt(x) + zigzag(x)) / 2;
const negativePart = (x: number): number => (vAt(x) - zigzag(x)) / 2;

export function createViz() {
  let plot: Plot | null = null;
  let vRead: ReturnType<typeof readout> | null = null;
  let totalRead: ReturnType<typeof readout> | null = null;

  const drawMonotone = (n: number): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'F' });
    p.curve(monotone, { from: 0, to: 1, color: 'var(--bm-chart-line)', width: 2.6 });
    let prev = monotone(0);
    for (let i = 1; i <= n; i += 1) {
      const x = i / n;
      const value = monotone(x);
      p.segment([(i - 1) / n, prev], [x, value], { color: 'var(--bm-chart-fill)', width: 2.4 });
      p.segment([x, 0], [x, value], { color: 'var(--bm-chart-outline)', width: 1, dash: '3 4' });
      prev = value;
    }
    vRead?.set(`V ≈ ${variation(monotone, n).toFixed(2)}`);
    totalRead?.set(`F(1)−F(0) ≈ ${MONO_TOTAL.toFixed(2)}`);
  };

  const drawDecomp = (): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: '' });
    p.curve(zigzag, { from: 0, to: 1, color: 'var(--bm-chart-line)', width: 3 });
    p.curve(positivePart, { from: 0, to: 1, color: 'var(--bm-chart-outline)', width: 1.8 });
    p.curve(negativePart, { from: 0, to: 1, color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 5' });
    p.textAt(8, 18, 'F = P − N', { size: 12, color: 'var(--bm-fg-muted)' });
    vRead?.set(`V(1) ≈ ${V_TOTAL.toFixed(2)}`);
    totalRead?.set(`P(1) ≈ ${positivePart(1).toFixed(2)}`);
  };

  const drawCantor = (): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'C' });
    const pts = Array.from({ length: 401 }, (_, i) => {
      const x = i / 400;
      return [x, cantor(x)] as const;
    });
    p.curve(pts, { color: 'var(--bm-chart-line)', width: 2.6 });
    p.textAt(10, 20, 'C′ = 0 a.e.，但 C(1) = 1', { size: 12, color: 'var(--bm-fg-muted)' });
    vRead?.set('C(1) − C(0) = 1');
    totalRead?.set('∫ C′ = 0');
  };

  const draw = (t: number): void => {
    const { index } = phaseOf(t, ENDS);
    if (index === 0) drawMonotone(8);
    else if (index === 1) drawDecomp();
    else drawCantor();
  };

  // ── 第二节：拖分割数 ─────────────────────────────────────
  let finePlot: Plot | null = null;
  let fineRead: ReturnType<typeof readout> | null = null;
  let gapRead: ReturnType<typeof readout> | null = null;

  const drawFine = (n: number): void => {
    const p = finePlot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'F' });
    p.curve(zigzag, { from: 0, to: 1, color: 'var(--bm-chart-line)', width: 2.4 });
    let prev = zigzag(0);
    for (let i = 1; i <= n; i += 1) {
      const x = i / n;
      const value = zigzag(x);
      p.segment([(i - 1) / n, prev], [x, value], { color: 'var(--bm-chart-fill)', width: 2.2 });
      prev = value;
    }
    const v = variation(zigzag, n);
    fineRead?.set(`V${n} ≈ ${v.toFixed(2)}`);
    gapRead?.set(`≈ ${(V_TOTAL - v).toFixed(2)}`);
  };

  return lesson(
    {
      title: '变差：一共走了多远',
      intro: '变差量的是一共走了多远。单调时就是总增量，非单调要多绕一段。',
      seconds: [3.4, 5.0, 4.4],
      captions: [
        '单调函数 F：分点再密，折线总长不变，就是 $F(1)-F(0)$。',
        '锯齿函数要来回走：变差曲线 $V(x)$ 一直上涨。',
        'Cantor 函数 $C$ 连续、有界变差，却不绝对连续：$C\'=0$ a.e. 还长了 $1$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 660,
          height: 430,
          xDomain: [0, 1],
          yDomain: [-0.3, 2.2],
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '有界变差',
          body: '分点变差有上界，就叫有界变差。',
          formula: 'V_a^b(f)=\\sup\\sum_i|f(x_i)-f(x_{i-1})|',
        });
        vRead = readout(host, { label: '分点变差 V' });
        totalRead = readout(host, { label: '对照（随幕切换）' });
        hint(host, '顺着三幕看：单调 → 拆成两个增函数 → Cantor 反例。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '分割越细，逼近总变差',
      captions: ['拖分割数 n：$V_n$ 往上确界（总变差）靠近。'],
      columns: 1,
      mountFigure(host) {
        finePlot = new Plot(host, {
          width: 660,
          height: 430,
          xDomain: [0, 1],
          yDomain: [-0.3, 1.4],
        });
        drawFine(4);
      },
      mountPanel(host) {
        fineRead = readout(host, { label: '当前变差 V_n' });
        gapRead = readout(host, { label: '距总变差', hint: `总变差 ≈ ${V_TOTAL.toFixed(2)}` });
        slider(host, {
          label: '分割数 n',
          min: 2,
          max: 64,
          step: 1,
          value: 4,
          onInput: drawFine,
        });
        hint(host, '拖 n，看 Vₙ 往总变差靠拢。');
        drawFine(4);
      },
    },
  );
}
