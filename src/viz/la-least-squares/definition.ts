/**
 * 最小二乘与正交投影
 *
 * 一句话：给一堆散点找一条「最贴」的直线 —— 让每条竖着的残差
 * 的平方和最小，等价于把数据向量正交投影到直线的列空间上。
 *
 * 第一节看「残差是什么」：竖线就是每个点离直线的误差，平方和要最小；
 * 第二节把直线交给读者拖，实时看残差平方和，一键跳到最小二乘解。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { fitLine, lineValue, residualSquares, rSquared, type Line, type Point } from './math';

const DATA: readonly Point[] = [
  { x: 0, y: 0.8 },
  { x: 1, y: 2.1 },
  { x: 2, y: 2.9 },
  { x: 3, y: 5.0 },
  { x: 4, y: 5.2 },
];

const BEST = fitLine(DATA); // a=0.86, b=1.17

const SECONDS = [2.6, 3.8, 3.0];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;


export function createViz() {
  // ── 第一节：残差的几何意义 ────────────────────────────
  let plot: Plot | null = null;
  let readSse: ReturnType<typeof readout> | null = null;

  // 第一幕用一条「粗糙」直线（明显不贴合），第三幕换成最佳直线
  const ROUGH: Line = { a: 2.2, b: 0.55 };

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 第一幕用粗糙直线，第二、三幕用最佳直线
    const line = index === 0 ? ROUGH : BEST;
    // 残差竖线在第二幕才画出
    const showResid = index >= 1 ? (index === 1 ? smoothstep(0.2, 0.7, local) : 1) : 0;

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 数据点
    for (const pt of DATA) {
      p.dot(pt.x, pt.y, { r: 5, fill: 'var(--bm-chart-dot)' });
    }

    // 拟合直线
    const x0 = DATA[0].x - 0.5;
    const x1 = DATA[DATA.length - 1].x + 0.5;
    p.segment([x0, lineValue(line, x0)], [x1, lineValue(line, x1)], {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    // 残差竖线（误差，用暖色）
    if (showResid > 0.02) {
      for (const pt of DATA) {
        const yHat = lineValue(line, pt.x);
        p.segment([pt.x, yHat], [pt.x, pt.y], {
          color: 'var(--bm-chart-gap)',
          width: 2,
          opacity: showResid,
        });
      }
    }

    if (readSse) {
      const sse = residualSquares(DATA, line);
      readSse.set(`${sse.toFixed(3)}`);
    }
  };

  // ── 第二节：拖直线 ────────────────────────────────────
  let free: Plot | null = null;
  let line: Line = { a: 2.2, b: 0.55 };
  let freeSse: ReturnType<typeof readout> | null = null;
  let freeR2: ReturnType<typeof readout> | null = null;
  let sseBadge: HTMLElement | null = null;
  let sliderA: ReturnType<typeof slider> | null = null;
  let sliderB: ReturnType<typeof slider> | null = null;

  const drawFree = (): void => {
    const p = free;
    if (!p) return;

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    for (const pt of DATA) {
      p.dot(pt.x, pt.y, { r: 5, fill: 'var(--bm-chart-dot)' });
    }

    const x0 = DATA[0].x - 0.5;
    const x1 = DATA[DATA.length - 1].x + 0.5;
    p.segment([x0, lineValue(line, x0)], [x1, lineValue(line, x1)], {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    for (const pt of DATA) {
      const yHat = lineValue(line, pt.x);
      p.segment([pt.x, yHat], [pt.x, pt.y], { color: 'var(--bm-chart-gap)', width: 2 });
    }

    const sse = residualSquares(DATA, line);
    const best = residualSquares(DATA, BEST);
    if (freeSse) freeSse.set(`当前 ${sse.toFixed(3)}（最佳 ${best.toFixed(3)}）`);
    if (freeR2) {
      freeR2.set(`${rSquared(DATA, line).toFixed(3)}`);
    }
    if (sseBadge) {
      const ratio = best > 1e-9 ? sse / best : 1;
      sseBadge.textContent = ratio < 1.02 ? '已接近最佳' : '残差平方和偏大';
      sseBadge.className = `kit-badge kit-badge--${ratio < 1.02 ? 'accent' : 'warm'}`;
    }
  };

  return lesson(
    {
      title: '竖线就是误差',
      intro: '五个散点，一条直线。每个点到直线的竖直距离，就是「残差」。',
      seconds: SECONDS,
      captions: [
        '这条直线明显偏高，它到各点的竖直距离（残差）不小。',
        '把残差画成竖线：误差一目了然，我们要让它们的平方和最小。',
        '最小二乘解让残差平方和取到最小 —— 这就是「最贴」的直线。',
      ],
      pauseAtSegments: [1],
      columns: { count: 1, min: 300 },
      mountFigure(host) {
        plot = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-0.6, 4.6],
          yDomain: [-0.4, 6.4],
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '最小二乘',
          body: '残差平方和最小，等价于 y 正交投影到列空间。',
          formula: '\\min_{a,b}\\sum_{i=1}^{n}(y_i-a-bx_i)^2',
        });
        readSse = readout(host, { label: '残差平方和 ‖r‖²' });
        hint(host, '残差 $r_i = y_i - (a+bx_i)$ 是「竖直」的，不是垂直距离。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '自己拖一条直线',
      captions: ['拖截距与斜率：残差平方和实时变化，点「最佳」跳回最小二乘解。'],
      columns: 1,
      mountFigure(host) {
        free = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-0.6, 4.6],
          yDomain: [-0.4, 6.4],
        });
        drawFree();
      },
      mountPanel(host) {
        freeSse = readout(host, { label: '残差平方和' });
        freeR2 = readout(host, { label: 'R²' });
        sseBadge = badge(host, 'accent');

        sliderA = slider(host, {
          label: '截距 a', min: -1, max: 4, step: 0.05, value: line.a,
          onInput(value) {
            line.a = value;
            drawFree();
          },
        });
        sliderB = slider(host, {
          label: '斜率 b', min: -0.5, max: 2.5, step: 0.05, value: line.b,
          onInput(value) {
            line.b = value;
            drawFree();
          },
        });

        const bestBtn = document.createElement('button');
        bestBtn.type = 'button';
        bestBtn.className = 'kit-toggle';
        bestBtn.textContent = '跳到最佳拟合';
        bestBtn.addEventListener('click', () => {
          line = { a: BEST.a, b: BEST.b };
          sliderA?.set(line.a);
          sliderB?.set(line.b);
          drawFree();
        });
        host.append(bestBtn);

        hint(host, '最佳解 a = 0.86、b = 1.17，残差平方和 0.611。');
        drawFree();
      },
      update() {
        drawFree();
      },
    },
  );
}
