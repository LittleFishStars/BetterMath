/**
 * 最小二乘拟合
 *
 * 一句话：不过每个点，而是让所有点的残差平方和最小 —— 法方程给出唯一的拟合直线。
 *
 * 第一节（3 幕）：散点 → 试画直线（残差竖线可见）→ 法方程给出最优直线，残差和最小。
 * 第二节（交互）：滑杆扰动最后一个点，拟合直线、斜率、残差和、R² 同源更新。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { DEFAULT_POINTS, fitLine, rSquared, residualSum, type Point as DataPoint } from './math';

const SECONDS_1 = [2.4, 3.8, 3.6];
const ENDS_1 = timing(SECONDS_1).ends;

const X_MIN = 0, X_MAX = 5.8, Y_MIN = 0, Y_MAX = 7.5;

function withPerturb(pts: readonly DataPoint[], dy: number): DataPoint[] {
  return pts.map((p, i) => (i === pts.length - 1 ? { x: p.x, y: p.y + dy } : { x: p.x, y: p.y }));
}

export function createViz() {
  let plotA: Plot | null = null;
  let plotB: Plot | null = null;
  let readFitA: ReturnType<typeof readout> | null = null;
  let readResA: ReturnType<typeof readout> | null = null;
  let readA: ReturnType<typeof readout> | null = null;
  let readB: ReturnType<typeof readout> | null = null;
  let readSse: ReturnType<typeof readout> | null = null;
  let readR2: ReturnType<typeof readout> | null = null;
  let perturb = 0;

  const baseFit = fitLine(DEFAULT_POINTS);

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_1);
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: true, xTicks: 6, yTicks: 6 });

    DEFAULT_POINTS.forEach((p) => plot.dot(p.x, p.y, { r: 5, fill: 'var(--bm-chart-dot)' }));

    // 幕 0：只有散点；幕 1：试画一条直线并显示残差；幕 2：最优直线
    if (index >= 1) {
      const trialA = index === 1 ? 0.9 : baseFit.a;
      const trialB = index === 1 ? 1.6 : baseFit.b;
      const showRes = index === 1 ? smoothstep(0.1, 0.8, local) : 1;
      plot.curve((x) => trialA * x + trialB, {
        from: X_MIN, to: X_MAX,
        color: index === 2 ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
        width: index === 2 ? 3 : 2,
        ...(index === 2 ? {} : { dash: '6 4' }),
      });
      if (showRes > 0.02) {
        DEFAULT_POINTS.forEach((p) => {
          const yHat = trialA * p.x + trialB;
          plot.segment([p.x, p.y], [p.x, yHat], {
            color: 'var(--bm-chart-gap)', width: 1.6, opacity: showRes,
          });
        });
      }
      readFitA?.set(fmt(trialA, 3));
      readResA?.set(fmt(residualSum(DEFAULT_POINTS, trialA, trialB), 3));
    } else {
      readFitA?.set('—'); readResA?.set('—');
    }
  };

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const pts = withPerturb(DEFAULT_POINTS, perturb);
    const { a, b } = fitLine(pts);
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: true, xTicks: 6, yTicks: 6 });
    pts.forEach((p, i) => plot.dot(p.x, p.y, {
      r: i === pts.length - 1 ? 6.5 : 5,
      fill: i === pts.length - 1 ? 'var(--bm-accent)' : 'var(--bm-chart-dot)',
    }));
    plot.curve((x) => a * x + b, { from: X_MIN, to: X_MAX, color: 'var(--bm-accent)', width: 3 });
    pts.forEach((p) => plot.segment([p.x, p.y], [p.x, a * p.x + b], {
      color: 'var(--bm-chart-gap)', width: 1.4, opacity: 0.7,
    }));
    readA?.set(fmt(a, 3));
    readB?.set(fmt(b, 3));
    readSse?.set(fmt(residualSum(pts, a, b), 3));
    readR2?.set(fmt(rSquared(pts, a, b), 4));
  };

  return lesson(
    {
      title: '让残差平方和最小',
      intro: '不要求直线穿过每个点 —— 让所有点到直线的竖直偏差平方和最小。',
      seconds: SECONDS_1,
      captions: [
        '给定一组散点，想找一条最能代表它们的直线。',
        '随便画一条，暖色竖线是每点的残差 —— 残差和还很大。',
        '法方程解出斜率与截距，残差平方和降到最小，这就是最小二乘。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 700, height: 420,
          xDomain: [X_MIN, X_MAX], yDomain: [Y_MIN, Y_MAX],
          padding: [26, 30, 56, 54],
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '法方程',
          body: '把 $S=\\sum(y_i-ax_i-b)^2$ 对 $a,b$ 求偏导并令其为零，解出唯一的 $a,b$。',
          formula: 'a=\\frac{n\\sum x_iy_i-\\sum x_i\\sum y_i}{n\\sum x_i^2-(\\sum x_i)^2}',
        });
        readFitA = readout(host, { label: '当前斜率 a', value: '—' });
        readResA = readout(host, { label: '残差平方和', value: '—' });
        hint(host, '暖色竖线是残差 $y_i-(ax_i+b)$；最优直线让它们平方和最小。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '拖点看拟合如何变',
      intro: '拖动最后一个点，看拟合直线与残差怎样一起响应。',
      captions: ['扰动一个点，斜率、截距、残差和、$R^2$ 都由同一组数据算出来。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 700, height: 420,
          xDomain: [X_MIN, X_MAX], yDomain: [Y_MIN, Y_MAX],
          padding: [26, 30, 56, 54],
        });
        drawB();
      },
      mountPanel(host) {
        readA = readout(host, { label: '拟合斜率 a', value: '—' });
        readB = readout(host, { label: '拟合截距 b', value: '—' });
        readSse = readout(host, { label: '残差平方和', value: '—' });
        readR2 = readout(host, { label: '判定系数 R²', value: '—' });
        slider(host, {
          label: '末点上下扰动', min: -3, max: 3, step: 0.1, value: 0,
          format: (v) => v.toFixed(1),
          onInput: (v) => { perturb = v; drawB(); },
        });
        hint(host, '$R^2=1-SSE/SST$ 越接近 1，直线解释得越好。');
        drawB();
      },
      update() { /* 无时间轴：滑杆驱动重绘 */ },
    },
  );
}
