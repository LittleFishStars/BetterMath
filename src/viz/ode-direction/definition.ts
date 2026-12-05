/**
 * 方向场与积分曲线：斜率场
 *
 * 一句话：方程在每一点只告诉你「往哪个方向走」，积分曲线就是一路顺着它走出来的线。
 *
 * 第 1 幕：画出 y' = x + y 的方向场 —— 满屏小短棒，没有任何一条曲线；
 * 第 2 幕：从初值点出发，沿着短棒的方向一小步一小步地走（欧拉折线）；
 * 第 3 幕：把折线放出来，它贴着真正的解 y = Ce^x − x − 1；拖初值点换一条。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { constantFrom, eulerPath, fieldTick, solution, splitPath, through } from './math';

const TIMER = timing([3.0, 5.2, 4.6]);
const T_ENDS = TIMER.ends;

const X_MIN = -3;
const X_MAX = 3;
const Y_MIN = -3.4;
const Y_MAX = 3.4;

const INIT: readonly [number, number] = [-0.4, 1.2];

/** 方向场网格步长 */
const GRID = 0.36;

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let init: [number, number] = [...INIT] as [number, number];
  let readC: ReturnType<typeof readout> | null = null;
  let readSlope: ReturnType<typeof readout> | null = null;

  const drawField = (p: Plot, alpha: number): void => {
    if (alpha <= 0) return;
    for (let gx = X_MIN; gx <= X_MAX + 1e-9; gx += GRID) {
      for (let gy = Y_MIN; gy <= Y_MAX + 1e-9; gy += GRID) {
        const tick = fieldTick(gx, gy, 9, (v) => p.sx(v), (v) => p.sy(v));
        // 跳过退化成点的
        if (tick.from[0] === tick.to[0] && tick.from[1] === tick.to[1]) continue;
        p.segment(tick.from, tick.to, {
          color: 'var(--bm-chart-outline)',
          width: 1.3,
          opacity: 0.5 * alpha,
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
      // 第一幕：方向场铺开。没有曲线，只有方向。
      drawField(p, Math.min(1, local / 0.55));
      // 高亮一个点：这一点的斜率就是 f(x,y)
      if (local > 0.45) {
        const px = 0.8;
        const py = 0.4;
        const tick = fieldTick(px, py, 16, (v) => p.sx(v), (v) => p.sy(v));
        p.segment(tick.from, tick.to, { color: 'var(--bm-accent)', width: 3.4 });
        p.dot(px, py, { r: 4.5, fill: 'var(--bm-chart-dot)' });
        p.textAt(p.sx(px) + 12, p.sy(py) + 4, '斜率 = x + y = 1.2', {
          anchor: 'start',
          size: 12,
          color: 'var(--bm-accent)',
        });
      }
      return;
    }

    if (index === 1) {
      // 第二幕：从初值出发，顺着短棒走折线（欧拉法），步子随进度推进
      drawField(p, 0.35);
      const total = 22;
      const walked = Math.max(1, Math.round(total * Math.min(1, local / 0.92)));
      const step = 0.11;
      const forward = eulerPath(init[0], init[1], step, walked);
      const backward = eulerPath(init[0], init[1], -step, walked);
      const path = [...backward.slice().reverse(), ...forward.slice(1)];

      for (const run of splitPath(path, X_MIN, X_MAX, Y_MAX)) {
        p.curve(run, { color: 'var(--bm-accent)', width: 2.8 });
      }

      // 每一小步的方向短棒：强调「每一步都只看当前点的斜率」
      for (let i = 0; i < path.length - 1; i += 3) {
        const [x, y] = path[i];
        if (x < X_MIN || x > X_MAX || Math.abs(y) > Y_MAX) continue;
        const tick = fieldTick(x, y, 11, (v) => p.sx(v), (v) => p.sy(v));
        p.segment(tick.from, tick.to, { color: 'var(--bm-chart-line)', width: 2 });
      }

      p.dot(init[0], init[1], { r: 6, fill: 'var(--bm-chart-dot)', label: '起点', labelAt: 'left' });
      return;
    }

    // 第三幕：整族积分曲线 + 方向场，处处相切
    drawField(p, 0.45);
    const grow = Math.min(1, local / 0.45);
    for (const c of [-2.4, -1.5, -0.9, -0.4, 0, 0.4, 0.9, 1.5, 2.4]) {
      const pts: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 200; i += 1) {
        const x = X_MIN + ((X_MAX - X_MIN) * i) / 200;
        pts.push([x, solution(c, x)] as const);
      }
      for (const run of splitPath(pts, X_MIN, X_MAX, Y_MAX)) {
        p.curve(run, { color: 'var(--bm-chart-line)', width: 1.9, opacity: 0.3 + 0.4 * grow });
      }
    }

    // 主角：过初值点的那条
    const pts: Array<readonly [number, number]> = [];
    for (let i = 0; i <= 200; i += 1) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / 200;
      pts.push([x, through(init[0], init[1], x)] as const);
    }
    for (const run of splitPath(pts, X_MIN, X_MAX, Y_MAX)) {
      p.curve(run, { color: 'var(--bm-accent)', width: 3 });
    }

    p.circle(init[0], init[1], 11, { stroke: 'var(--bm-chart-outline)', width: 1.4, dash: '3 3' });
    p.dot(init[0], init[1], { r: 6, fill: 'var(--bm-chart-dot)' });

    const c = constantFrom(init[0], init[1]);
    readC?.set(c.toFixed(2));
    readSlope?.set((init[0] + init[1]).toFixed(2));
  };

  return lesson({
    title: '顺着方向走',
    intro: '方程 $y\' = x + y$ 不直接给曲线，只在每一点给出一个斜率。',
    seconds: [3.0, 5.2, 4.6],
    captions: [
      '满屏小短棒：每一点只告诉你该往哪个方向走。',
      '从起点出发，每步按当前点的斜率走一小段 —— 折线就出来了。',
      '折线贴着真正的解 $y = Ce^x - x - 1$：积分曲线处处与方向场相切。',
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

      const svg = p.svg;
      svg.style.cursor = 'crosshair';
      svg.style.touchAction = 'none';
      let dragging = false;

      const toWorld = (event: PointerEvent): [number, number] | null => {
        const rect = svg.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return null;
        const vb = svg.viewBox.baseVal;
        const px = ((event.clientX - rect.left) / rect.width) * vb.width;
        const py = ((event.clientY - rect.top) / rect.height) * vb.height;
        const left = p.sx(X_MIN);
        const right = p.sx(X_MAX);
        const top = p.sy(Y_MAX);
        const bottom = p.sy(Y_MIN);
        if (px < left || px > right || py < top || py > bottom) return null;
        const x = X_MIN + ((px - left) / (right - left)) * (X_MAX - X_MIN);
        const y = Y_MAX - ((py - top) / (bottom - top)) * (Y_MAX - Y_MIN);
        return [x, y];
      };

      const moveTo = (event: PointerEvent): void => {
        const world = toWorld(event);
        if (!world) return;
        init = world;
        draw(lastT);
      };

      svg.addEventListener('pointerdown', (event) => {
        if (phaseOf(lastT, T_ENDS).index < 2) return;
        if (!toWorld(event)) return;
        dragging = true;
        svg.setPointerCapture(event.pointerId);
        moveTo(event);
      });
      svg.addEventListener('pointermove', (event) => {
        if (dragging) moveTo(event);
      });
      const stop = (): void => {
        dragging = false;
      };
      svg.addEventListener('pointerup', stop);
      svg.addEventListener('pointercancel', stop);
      svg.addEventListener('pointerleave', stop);

      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '方向场',
        body: '在每一点画一小段斜率为 $f(x,y)$ 的线，所有积分曲线都与它相切。',
        formula: 'y\' = f(x,y),\\quad y = Ce^{x} - x - 1',
      });

      readC = readout(host, { label: '通解常数 C', value: '—' });
      readSlope = readout(host, { label: '初值处斜率', value: '—' });

      slider(host, {
        label: '初值 y₀',
        min: -2.4,
        max: 2.4,
        step: 0.1,
        value: INIT[1],
        format: (v) => v.toFixed(1),
        onInput: (v) => {
          init = [init[0], v];
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          else draw(lastT);
        },
      });

      hint(host, '折线用的是欧拉法：$y_{k+1}=y_k+h\\,f(x_k,y_k)$，步长 $h$ 越小越贴合真解。');
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
