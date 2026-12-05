/**
 * 可分离变量方程：分离积分
 *
 * 一句话：把 y 和 x 分到等号两边，各自积分，就得到整族解。
 *
 * 第 1 幕：画出 y' = xy 的斜率场，几条解曲线陡得吓人 —— 硬解看不出规律；
 * 第 2 幕：分离成 dy/y = x dx，两边同时从初值积起，阶梯上左右两个积分同步增长；
 * 第 3 幕：解出 y = Ce^{x²/2}，整族铺开；同时把 y ≡ 0 单独拎出来 ——
 *          分离时除以 y 把它除丢了，它是被漏掉的奇解。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { accumulate, constantFrom, solution, through } from './math';

const TIMER = timing([3.0, 5.0, 4.6]);
const T_ENDS = TIMER.ends;

const X_MIN = -2.6;
const X_MAX = 2.6;
const Y_MIN = -0.6;
const Y_MAX = 4.6;

const INIT: readonly [number, number] = [0.5, 1.0];

/** 斜率场的小线段（世界坐标长度） */
const FIELD_STEP = 0.34;

/** 采样曲线，出窗断开 */
function runs(
  xFrom: number,
  xTo: number,
  valueAt: (x: number) => number,
  steps = 220,
): Array<Array<readonly [number, number]>> {
  const out: Array<Array<readonly [number, number]>> = [];
  let cur: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = xFrom + ((xTo - xFrom) * i) / steps;
    const y = valueAt(x);
    if (Number.isFinite(y) && y >= Y_MIN - 0.4 && y <= Y_MAX + 0.4) cur.push([x, y] as const);
    else {
      if (cur.length > 1) out.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let init: [number, number] = [...INIT] as [number, number];
  let readC: ReturnType<typeof readout> | null = null;
  let readStep: ReturnType<typeof readout> | null = null;
  let readLeft: ReturnType<typeof readout> | null = null;
  let readRight: ReturnType<typeof readout> | null = null;

  /**
   * 斜率场：在网格点上画一条方向为 (1, f(x,y)) 的短线段。
   *
   * 长度按「屏幕像素」定，不按世界坐标定 —— 否则 y 方向被压扁时，
   * 同一斜率在不同位置看起来会不一样长。做法是先把方向向量映射到屏幕，
   * 归一化到固定像素长度，再映射回世界坐标。
   */
  const drawField = (p: Plot, alpha: number): void => {
    if (alpha <= 0) return;
    const halfPx = 9;
    // 世界 → 屏幕的线性系数（取相邻两点差分，避免依赖 Plot 内部）
    const kx = p.sx(1) - p.sx(0);
    const ky = p.sy(1) - p.sy(0); // 注意 sy 是反向的，这里自然带负号
    for (let gx = X_MIN; gx <= X_MAX + 1e-9; gx += FIELD_STEP * 1.7) {
      for (let gy = 0; gy <= Y_MAX + 1e-9; gy += FIELD_STEP * 1.7) {
        const k = gx * gy; // f(x, y) = x y
        if (!Number.isFinite(k)) continue;
        // 屏幕方向向量
        let dx = kx;
        let dy = ky * k;
        const len = Math.hypot(dx, dy);
        if (len < 1e-9) continue;
        dx = (dx / len) * halfPx;
        dy = (dy / len) * halfPx;
        // 回到世界坐标
        const wx = dx / kx;
        const wy = dy / ky;
        p.segment([gx - wx, gy - wy], [gx + wx, gy + wy], {
          color: 'var(--bm-chart-outline)',
          width: 1.3,
          opacity: 0.55 * alpha,
        });
      }
    }
  };

  const draw = (t: number): void => {
    if (!plot) return;
    const p = plot;
    const { index, local } = phaseOf(t, T_ENDS);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    if (index === 0) {
      // 第一幕：斜率场先淡入，再叠几条解
      const fieldAlpha = Math.min(1, local / 0.35);
      drawField(p, fieldAlpha);
      const curveAlpha = Math.min(1, Math.max(0, (local - 0.3) / 0.5));
      if (curveAlpha > 0) {
        for (const c of [0.55, 0.9, 1.45, 2.2]) {
          for (const run of runs(X_MIN, X_MAX, (x) => solution(c, x))) {
            p.curve(run, { color: 'var(--bm-chart-line)', width: 2, opacity: 0.75 * curveAlpha });
          }
        }
      }
      return;
    }

    if (index === 1) {
      // 第二幕：分离积分。左边 ∫dy/y 从 y0 积到 y(x)，右边 ∫x dx 从 x0 积到 x。
      drawField(p, 0.35);
      // 参考解（淡）
      for (const run of runs(X_MIN, X_MAX, (x) => through(init[0], init[1], x))) {
        p.curve(run, { color: 'var(--bm-chart-line)', width: 1.8, opacity: 0.45 });
      }

      // 当前积分走到哪：从 x0 往右（再到左）
      const sweep = Math.min(1, local / 0.85);
      const xNow = init[0] + (X_MAX - init[0]) * sweep;
      const yNow = through(init[0], init[1], xNow);

      // 已积过的一段：曲线下方淡蓝底纹，表示「左边 ∫dy/y 已经累到这儿」
      const passed = runs(Math.min(init[0], xNow), Math.max(init[0], xNow), (x) => through(init[0], init[1], x));
      for (const run of passed) {
        if (run.length > 1) p.area(run, { fill: 'var(--bm-chart-area)', opacity: 0.6, baseline: 0, steps: run.length });
      }

      // 已经走过的解曲线（亮）
      for (const run of runs(Math.min(init[0], xNow), Math.max(init[0], xNow), (x) => through(init[0], init[1], x))) {
        p.curve(run, { color: 'var(--bm-accent)', width: 3 });
      }

      p.dot(init[0], init[1], { r: 5, fill: 'var(--bm-chart-dot)', label: '初值', labelAt: 'left' });
      if (Number.isFinite(yNow) && yNow >= Y_MIN && yNow <= Y_MAX) {
        p.dot(xNow, yNow, { r: 5, fill: 'var(--bm-chart-dot)' });
        readStep?.set(`x = ${xNow.toFixed(2)}`);
        // 两边各自积到哪：左边 ∫dy/y、右边 ∫x dx，应当始终相等
        const acc = accumulate(init[0], init[1], xNow);
        readLeft?.set(acc.left.toFixed(3));
        readRight?.set(acc.right.toFixed(3));
      }
      return;
    }

    // 第三幕：整族 + 奇解
    const grow = Math.min(1, local / 0.55);
    const cs = [-1.6, -0.9, -0.45, 0.25, 0.45, 0.9, 1.6, 2.4];
    for (const c of cs) {
      const alpha = 0.32 + 0.42 * grow;
      for (const run of runs(X_MIN, X_MAX, (x) => solution(c, x))) {
        p.curve(run, { color: 'var(--bm-chart-line)', width: 1.9, opacity: alpha });
      }
    }

    // 主角：过初值点的那条
    for (const run of runs(X_MIN, X_MAX, (x) => through(init[0], init[1], x))) {
      p.curve(run, { color: 'var(--bm-accent)', width: 3 });
    }

    // 奇解 y ≡ 0：暖色，表示「被丢掉的解」
    const specialAlpha = Math.min(1, Math.max(0, (local - 0.45) / 0.35));
    if (specialAlpha > 0) {
      p.segment([X_MIN, 0], [X_MAX, 0], { color: 'var(--bm-chart-gap)', width: 3, opacity: specialAlpha });
      p.text(X_MAX - 0.1, 0.28, 'y ≡ 0：被除掉的解', {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
    }

    readC?.set(constantFrom(init[0], init[1]).toFixed(2));
  };

  return lesson({
    title: '把 x 和 y 分开',
    intro: '方程 $y\' = xy$ 里 $x$ 与 $y$ 缠在一起，先试着把它们分到等号两边。',
    seconds: [3.0, 5.0, 4.6],
    captions: [
      '斜率场给出 $y\'=xy$：右边陡，左边也陡，曲线长得没规律。',
      '分离：$\\frac{dy}{y} = x\\,dx$，两边各积各的，左边涨一点右边也涨一点。',
      '积出来 $y = Ce^{x^2/2}$；但 $y \\equiv 0$ 被除掉了，它是奇解。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      const p = new Plot(host, {
        width: 620,
        height: 470,
        xDomain: [X_MIN, X_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });
      plot = p;
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '分离与积分',
        body: '两边分别积分，常数只写一次。',
        formula: '\\int \\frac{dy}{y} = \\int x\\,dx \\;\\Rightarrow\\; \\ln|y| = \\frac{x^2}{2} + C',
      });

      readC = readout(host, { label: '通解常数 C', value: '—' });
      readStep = readout(host, { label: '积分进行到', value: 'x = 0.5' });
      readLeft = readout(host, { label: '左边 ∫dy/y', value: '—' });
      readRight = readout(host, { label: '右边 ∫x dx', value: '—' });

      slider(host, {
        label: '初值 y₀',
        min: 0.3,
        max: 3,
        step: 0.1,
        value: INIT[1],
        format: (v) => v.toFixed(1),
        onInput: (v) => {
          init = [init[0], v];
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          else draw(lastT);
        },
      });

      hint(host, '除以 $y$ 的前提是 $y \\ne 0$；$y \\equiv 0$ 代入原方程也成立，必须单独补上。');
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
