/**
 * Picard 迭代与存在唯一
 *
 * 一句话：把上一次的猜解代回积分，逐次逼近，恰好收敛到真解。
 *
 * 第一节 · 问题：初值问题 y'=y, y(0)=1。零次逼近假设解恒为 1，
 *   与真解 e^x 差得很远 —— 暖色误差带把这道「缝」画出来。
 * 第二节 · 改进：Picard 迭代 y_{n+1}=1+∫_0^x y_n，迭代曲线一条条长出来，
 *   越来越贴住 e^x。
 * 第三节 · 收敛与唯一：拖滑杆选 n，误差带随之收窄；右侧讲 Lipschitz 条件
 *   保证迭代列收敛、解唯一。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { exact, picardError, picardIterate } from './math';

const TIMER = timing([2.8, 5.0, 4.4]);
const T_ENDS = TIMER.ends;

const X_MIN = 0;
const X_MAX = 2.5;
const Y_MIN = 0;
const Y_MAX = 13;

/** 第二幕里按进度依次「长」出来的迭代次数（终点停在 6） */
const GROW_TO = 6;

/** 幕内按 local 求当前显示到第几次逼近 */
function iteratesAt(local: number): number {
  // 从 1 平滑增长到 GROW_TO
  return 1 + (GROW_TO - 1) * smoothstep(0, 0.86, local);
}

/** 把 [y_n, e^x] 之间的竖向缝隙填成暖色误差带 */
function drawErrorBand(plot: Plot, n: number): void {
  const steps = 200;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
    pts.push([x, picardIterate(n, x)]);
  }
  // 用「下沿 y_n → 上沿 e^x 反向」围成多边形，填充暖色
  const upper = pts.map(([x]) => [x, exact(x)] as [number, number]).reverse();
  const poly = [...pts, ...upper];
  plot.area(poly, { fill: 'var(--bm-chart-gap)', opacity: 0.22, baseline: 0, steps: poly.length });
}

export function createViz() {
  let plot: Plot | null = null;
  let userN = 3;
  let lastT = 0;
  let valRead: ReturnType<typeof readout> | null = null;
  let errRead: ReturnType<typeof readout> | null = null;
  let nRead: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 当前显示到第几次逼近（连续值，用于透明度）
    const shown = index === 0 ? 0 : index === 1 ? iteratesAt(local) : userN;
    const nInt = index >= 2 ? userN : Math.floor(shown);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 误差带：第一幕与第三幕都画（第二幕追加，避免和逐个生长打架）
    if (index === 0 || index >= 2) {
      drawErrorBand(plot, Math.max(0, nInt));
    }

    // 真解 e^x：蓝色实线，始终在场
    plot.curve(exact, { from: X_MIN, to: X_MAX, color: 'var(--bm-chart-line)', width: 2.8 });

    // 零次逼近常驻（很淡），强调起点
    plot.curve(() => 1, { from: X_MIN, to: X_MAX, color: 'var(--bm-chart-outline)', width: 1.6, dash: '3 4', opacity: 0.55 });

    // 各次逼近：越靠近最后越深
    const top = Math.min(nInt, index === 1 ? 9 : 12);
    for (let n = 1; n <= top; n += 1) {
      const fade = 0.35 + 0.55 * (n / Math.max(1, top));
      plot.curve((x) => picardIterate(n, x), {
        from: X_MIN,
        to: X_MAX,
        color: 'var(--bm-accent)',
        width: n === top ? 2.2 : 1.4,
        ...(n === top ? {} : { dash: '5 4' }),
        opacity: fade,
      });
    }

    // 起点 (0,1) 高亮
    plot.dot(0, 1, { r: 5, fill: 'var(--bm-chart-dot)', label: 'y(0)=1', labelAt: 'right' });

    // 右端标注
    plot.textAt(plot.sx(X_MAX) - 4, plot.sy(exact(X_MAX)) - 12, 'eˣ', {
      anchor: 'end',
      size: 13,
      color: 'var(--bm-chart-line)',
    });

    // 读数
    const probe = 1;
    nRead?.set(String(nInt));
    valRead?.set(picardIterate(nInt, probe).toFixed(4));
    errRead?.set(picardError(nInt, probe).toExponential(2));
  };

  return lesson({
    title: '逐次逼近出一条解',
    intro: '初值问题 $y\'=y,\\ y(0)=1$ 的方程本身没法直接「积出来」，Picard 的办法是：先猜一个，再代回积分。',
    seconds: [2.8, 5.0, 4.4],
    captions: [
      '零次逼近先设 $y_0\\equiv 1$，和真解差得远。',
      '把上一次代入 $y_{n+1}=1+\\int_0^x y_n\\,dt$，曲线逐次贴住真解。',
      '拖动 $n$：偏差趋于零；$f$ 满足 Lipschitz 条件，所以解唯一。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [X_MIN, X_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: 'Picard 迭代格式',
        body: '每一步都把上一次的猜解代回右边的积分。',
        formula: 'y_{n+1}(x)=y_0+\\int_{x_0}^{x} f\\big(t,\\,y_n(t)\\big)\\,dt',
      });

      nRead = readout(host, { label: '当前逼近次数 n', value: '0' });
      valRead = readout(host, { label: '$y_n(1)$', value: '1' });
      errRead = readout(host, { label: '误差 $|y_n(1)-e|$', value: '—' });

      slider(host, {
        label: '迭代次数 n',
        min: 0,
        max: 10,
        step: 1,
        value: userN,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          userN = Math.max(0, Math.round(v));
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      hint(
        host,
        '收敛的保证：$f(t,y)=y$ 关于 $y$ 满足 Lipschitz 条件 $|f(t,u)-f(t,v)|\\le L|u-v|$，这里 $L=1$。Lipschitz 条件保证迭代列收敛，且解唯一。',
      );
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
