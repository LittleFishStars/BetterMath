/**
 * 方程基本概念：解、通解、初值问题
 *
 * 一句话：一条曲线是「一个解」，一族曲线是「通解」，初值点把族收窄成唯一一条。
 *
 * 第 1 幕：只给一条 y = x − 1（对应 C = 0），它就是方程 y' = x − y 的一个解；
 * 第 2 幕：改常数 C，曲线一条条长出来，铺满整张图 —— 这就是通解；
 * 第 3 幕：拖初值点，一族收窄成过这一点的那唯一一条，并读出对应的 C。
 */
import { phaseOf, timing, lerp } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { constantFromInitial, generalSolution, slope, solutionThrough, splitVisible, FAMILY_CONSTANTS } from './math';

const TIMER = timing([2.8, 4.6, 4.4]);
const T_ENDS = TIMER.ends;

const X_MIN = -3.2;
const X_MAX = 3.2;
const Y_MIN = -3.4;
const Y_MAX = 3.4;

/** 初值点默认位置 */
const INIT_DEFAULT: readonly [number, number] = [0.6, 1.9];


export function createViz() {
  let plot: Plot | null = null;
  let initial: [number, number] = [...INIT_DEFAULT] as [number, number];
  let readC: ReturnType<typeof readout> | null = null;
  let readY: ReturnType<typeof readout> | null = null;
  let readSlope: ReturnType<typeof readout> | null = null;
  let lastT = 0;
  let dragging = false;

  /** 第二幕里已经「长出来」的曲线条数（连续变化） */
  const familyCount = (local: number): number => lerp(0, FAMILY_CONSTANTS.length, local);

  /** 画一条通解曲线（按出窗断开） */
  const drawCurve = (c: number, options: { width?: number; opacity?: number; dash?: string; color?: string } = {}): void => {
    if (!plot) return;
    const runs = splitVisible(X_MIN, X_MAX, Y_MAX, (x) => generalSolution(c, x));
    for (const run of runs) {
      plot.curve(run, {
        color: options.color ?? 'var(--bm-chart-line)',
        width: options.width ?? 2,
        opacity: options.opacity ?? 1,
        ...(options.dash ? { dash: options.dash } : {}),
      });
    }
  };

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    if (index === 0) {
      // 第一幕：一条解。先让它从左往右「画」出来。
      const reveal = Math.min(1, local / 0.72);
      const xEnd = X_MIN + (X_MAX - X_MIN) * reveal;
      const runs = splitVisible(X_MIN, xEnd, Y_MAX, (x) => generalSolution(0, x));
      for (const run of runs) {
        plot.curve(run, { color: 'var(--bm-chart-line)', width: 3 });
      }
      // 已经画到哪，就在哪放一个点
      if (reveal > 0.02) {
        const head = generalSolution(0, xEnd);
        if (Math.abs(head) <= Y_MAX) plot.dot(xEnd, head, { r: 4.5, fill: 'var(--bm-chart-dot)' });
      }
      plot.text(X_MAX - 0.15, generalSolution(0, X_MAX - 0.15), 'y = x − 1', {
        anchor: 'end',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    } else if (index === 1) {
      // 第二幕：族一条条长出来
      const count = familyCount(local);
      FAMILY_CONSTANTS.forEach((c, i) => {
        const appear = Math.min(1, Math.max(0, count - i));
        if (appear <= 0) return;
        drawCurve(c, { width: 2, opacity: 0.28 + 0.5 * appear });
      });
      // C = 0 那条始终最醒目（它是第一幕的主角）
      drawCurve(0, { width: 2.8, color: 'var(--bm-accent)' });
    } else {
      // 第三幕：族淡下去，只有过初值点的那条留亮
      const dim = 0.2;
      for (const c of FAMILY_CONSTANTS) drawCurve(c, { width: 1.6, opacity: dim });
      const c = constantFromInitial(initial[0], initial[1]);
      drawCurve(c, { width: 3, color: 'var(--bm-accent)' });

      // 初值点：可拖
      plot.circle(initial[0], initial[1], 11, { stroke: 'var(--bm-chart-outline)', width: 1.4, dash: '3 3' });
      plot.dot(initial[0], initial[1], { r: 6, fill: 'var(--bm-chart-dot)' });
      plot.text(initial[0], initial[1], `(${initial[0].toFixed(1)}, ${initial[1].toFixed(1)})`, {
        anchor: initial[0] > 1.2 ? 'end' : 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });

      readC?.set(c.toFixed(2));
      // 解在初值处的值（应当正好等于 y0），以及该点的斜率 f(x0,y0)
      readY?.set(solutionThrough(initial[0], initial[1], initial[0]).toFixed(2));
      readSlope?.set(slope(initial[0], initial[1]).toFixed(2));
    }
  };

  return lesson({
    title: '解、通解与初值',
    intro: '方程 $y\' = x - y$ 的解不是数，是曲线。',
    seconds: [2.8, 4.6, 4.4],
    captions: [
      '一条曲线 $y = x - 1$，代进去两边相等 —— 它是一个解。',
      '换常数 $C$，曲线一条条冒出来：$y = Ce^{-x} + x - 1$ 就是通解。',
      '拖初值点：过它的曲线只有一条，常数 $C$ 被锁死。',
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

      // 拖初值点：把屏幕坐标反解回世界坐标
      const svg = p.svg;
      svg.style.cursor = 'crosshair';
      svg.style.touchAction = 'none';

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
        initial = world;
        draw(lastT);
      };

      svg.addEventListener('pointerdown', (event) => {
        // 只有第三幕的初值点可拖；前两幕不响应，免得用户误拖
        if (phaseOf(lastT, T_ENDS).index < 2) return;
        if (!toWorld(event)) return;
        dragging = true;
        svg.setPointerCapture(event.pointerId);
        moveTo(event);
      });
      svg.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        moveTo(event);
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
        title: '通解',
        body: '一个任意常数 $C$ 代表整族曲线；定下初值就定下了它。',
        formula: 'y = Ce^{-x} + x - 1',
      });

      readC = readout(host, { label: '初值对应的常数 C', value: '—' });
      readY = readout(host, { label: '初值处 y', value: '—' });
      readSlope = readout(host, { label: '初值处斜率 x − y', value: '—' });

      slider(host, {
        label: '初值 x₀',
        min: -2.4,
        max: 2.4,
        step: 0.1,
        value: INIT_DEFAULT[0],
        format: (v) => v.toFixed(1),
        onInput: (v) => {
          initial = [v, initial[1]];
          // 滑杆属于第三幕：当前进度还没到就先推过去
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          else draw(lastT);
        },
      });

      hint(host, '初值 $y(x_0)=y_0$ 代回通解解出 $C=(y_0-x_0+1)e^{x_0}$；只要 $f$ 连续可微，解就唯一。');
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
