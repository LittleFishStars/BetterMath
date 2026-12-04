/**
 * 勒贝格微分定理
 *
 * 一句话：单调函数几乎处处可导，而区间平均斜率正是逼近导数的那把尺子。
 *
 * 第一节三幕：
 *   ① 在 x 处取一个宽 2h 的窗口，窗口里的平均斜率（弦）和切线斜率对不上；
 *   ② 让 h 变小，弦收拢成切线，读数收敛到 F′(x)；
 *   ③ 反例：Cantor 函数单调连续、几乎处处导数为 0，可它长了 1 ——
 *      单调 + a.e. 可导仍然不够，恢复增量要更强的条件（绝对连续）。
 * 第二节把 x 与 h 都交给读者。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { CANTOR_GAIN, F, Fprime, cantor, windowSlope } from './math';

const TIMER = timing([3.2, 5.2, 4.2]);
const ENDS = TIMER.ends;

const X0 = 0.3;

export function createViz() {
  let plot: Plot | null = null;
  let slopeRead: ReturnType<typeof readout> | null = null;
  let derivRead: ReturnType<typeof readout> | null = null;
  let gapRead: ReturnType<typeof readout> | null = null;

  const drawWindow = (x: number, h: number): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'F' });

    p.curve(F, { from: 0, to: 1, color: 'var(--bm-chart-line)', width: 2.6 });

    // 窗口
    p.segment([x - h, 0], [x - h, F(x - h)], { color: 'var(--bm-chart-outline)', width: 1.2, dash: '4 4' });
    p.segment([x + h, 0], [x + h, F(x + h)], { color: 'var(--bm-chart-outline)', width: 1.2, dash: '4 4' });
    p.area(F, { from: x - h, to: x + h, fill: 'var(--bm-chart-area)' });

    // 弦与切线
    const slope = windowSlope(x, h);
    p.segment([x - h, F(x) - slope * h], [x + h, F(x) + slope * h], {
      color: 'var(--bm-chart-fill)',
      width: 3,
    });
    const d = Fprime(x);
    p.segment([0, F(x) - d * x], [1, F(x) + d * (1 - x)], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '6 5',
    });
    p.dot(x, F(x), { r: 5, fill: 'var(--bm-chart-dot)' });

    slopeRead?.set(slope.toFixed(4));
    derivRead?.set(d.toFixed(4));
    gapRead?.set(Math.abs(slope - d).toFixed(4));
  };

  const drawCantor = (reveal: number): void => {
    const p = plot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'C' });
    const pts = Array.from({ length: 401 }, (_, i) => {
      const x = i / 400;
      return [x, cantor(x)] as const;
    });
    p.curve(pts, { color: 'var(--bm-chart-line)', width: 2.6 });
    // 参考线：y = 1，即从 0 到 1 的总增量
    p.segment([0, 1], [1, 1], {
      color: 'var(--bm-chart-gap)',
      width: 1.4,
      dash: '4 4',
      opacity: reveal,
    });
    p.textAt(10, 20, 'C(1) − C(0) = 1，而 C′ = 0 a.e.', { size: 12, color: 'var(--bm-fg-muted)' });
  };

  const draw = (t: number): void => {
    const { index, local } = phaseOf(t, ENDS);
    if (index === 0) {
      drawWindow(X0, 0.3);
      return;
    }
    if (index === 1) {
      const h = 0.3 * (0.008 / 0.3) ** smoothstep(0, 1, local);
      drawWindow(X0, h);
      return;
    }
    drawCantor(smoothstep(0, 0.5, local));
    slopeRead?.set('C′ = 0 a.e.');
    derivRead?.set(`C(1)−C(0) = ${CANTOR_GAIN}`);
    gapRead?.set(`∫C′ = 0`);
  };

  // ── 第二节：自己拖 x 与 h ────────────────────────────────
  let freePlot: Plot | null = null;
  const params = { x: 0.62, h: 0.18 };
  let freeSlope: ReturnType<typeof readout> | null = null;
  let freeDeriv: ReturnType<typeof readout> | null = null;

  const drawFree = (): void => {
    const p = freePlot;
    if (!p) return;
    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'F' });
    p.curve(F, { from: 0, to: 1, color: 'var(--bm-chart-line)', width: 2.6 });
    const { x, h } = params;
    p.area(F, { from: x - h, to: x + h, fill: 'var(--bm-chart-area)' });
    const slope = windowSlope(x, h);
    p.segment([x - h, F(x) - slope * h], [x + h, F(x) + slope * h], {
      color: 'var(--bm-chart-fill)',
      width: 3,
    });
    const d = Fprime(x);
    p.segment([0, F(x) - d * x], [1, F(x) + d * (1 - x)], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '6 5',
    });
    p.dot(x, F(x), { r: 5, fill: 'var(--bm-chart-dot)' });
    freeSlope?.set(slope.toFixed(4));
    freeDeriv?.set(d.toFixed(4));
  };

  return lesson(
    {
      title: '用区间平均逼近导数',
      intro: '单调函数在几乎每个点都有导数。可这个导数怎么「量」出来？',
      seconds: [3.2, 5.2, 4.2],
      captions: [
        '取一个宽 $2h$ 的窗口：窗口里的平均斜率是弦，不是切线。',
        '$h$ 越小，弦越贴近切线——平均斜率收敛到 $F\'(x)$。',
        '反例：Cantor 函数单调连续、$C\'=0$ a.e.，却长了 $1$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 660,
          height: 430,
          xDomain: [0, 1],
          yDomain: [0, 1.05],
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '微分定理',
          body: '单调函数 $F$ 在几乎每个点可导，且 $F\'$ 可积。',
          formula: 'F\'(x)=\\lim_{h\\to 0}\\frac{F(x+h)-F(x-h)}{2h}',
        });
        slopeRead = readout(host, { label: '平均斜率（弦）' });
        derivRead = readout(host, { label: 'F′(x)（切线）' });
        gapRead = readout(host, { label: '差', hint: '随 h → 0 趋于 0' });
        hint(host, '橙色虚线标出 $C(1)-C(0)=1$；Cantor 函数虽 a.e. 导数为 0，却涨了整整 1。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '自己选 x 和窗口宽度',
      captions: ['拖 $x$ 换位置，拖 $h$ 改窗口：h 大时弦偏离切线，h 小时贴合。'],
      columns: 1,
      mountFigure(host) {
        freePlot = new Plot(host, {
          width: 660,
          height: 430,
          xDomain: [0, 1],
          yDomain: [0, 1.05],
        });
        drawFree();
      },
      mountPanel(host) {
        freeSlope = readout(host, { label: '平均斜率' });
        freeDeriv = readout(host, { label: 'F′(x)' });
        slider(host, {
          label: '位置 x',
          min: 0.05,
          max: 0.95,
          step: 0.01,
          value: params.x,
          onInput(value) {
            params.x = value;
            drawFree();
          },
        });
        slider(host, {
          label: '半宽 h',
          min: 0.005,
          max: 0.4,
          step: 0.005,
          value: params.h,
          onInput(value) {
            params.h = value;
            drawFree();
          },
        });
        hint(host, '把 $h$ 拖到最小，两个读数应当只差千分位。');
        drawFree();
      },
    },
  );
}
