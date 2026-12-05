/**
 * Bernoulli 与可化方程：代换化线性
 *
 * 一句话：非线性项 y^n 看着扎手，但令 u = y^{1−n}，它立刻变成线性方程。
 *
 * 第 1 幕：y' + y = y²，斜率场里解曲线在 y=1 附近被「挤」得很陡，硬解无从下手；
 * 第 2 幕：令 u = 1/y，方程塌成 u' − u = −1（线性），在 u 平面上它规规矩矩；
 * 第 3 幕：u = 1 + Ce^{x} 反解回 y = 1/(1+Ce^{x})，再用滑杆看 n=0/1/2 的特例。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { caseNote, constantFrom, linearCoefficients, rhs, solution, substitute, through, uSolution } from './math';

const TIMER = timing([3.0, 4.8, 4.8]);
const T_ENDS = TIMER.ends;

const X_MIN = -2.6;
const X_MAX = 2.6;
const Y_MIN = -1.4;
const Y_MAX = 2.8;

const INIT: readonly [number, number] = [0.2, 1.8];

/** 采样曲线，出窗或发散处断开 */
function runs(
  xFrom: number,
  xTo: number,
  valueAt: (x: number) => number,
  steps = 240,
): Array<Array<readonly [number, number]>> {
  const out: Array<Array<readonly [number, number]>> = [];
  let cur: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = xFrom + ((xTo - xFrom) * i) / steps;
    const y = valueAt(x);
    if (Number.isFinite(y) && Math.abs(y) < 1e6 && y >= Y_MIN - 0.6 && y <= Y_MAX + 0.6) {
      cur.push([x, y] as const);
    } else {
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
  let readNote: ReturnType<typeof readout> | null = null;
  let readSubst: ReturnType<typeof readout> | null = null;
  let userN = 2;

  /** 面板上展示当前 n 下「代换把方程变成什么」 */
  const refreshSubstitution = (n: number): void => {
    const y = init[1];
    const u = substitute(y, n);
    const { P, Q } = linearCoefficients(n);
    // 非线性项 q y^n 在初值处的数值：n = 2 时它明显不等于 y，正是「非线性」的来源
    const nonLinear = rhs(y, n);
    readSubst?.set(
      `u=${Number.isFinite(u) ? u.toFixed(2) : '—'}，y^n=${nonLinear.toFixed(2)}；u′${P >= 0 ? '+' : '−'}${Math.abs(P)}u=${Q}`,
    );
  };

  /** 斜率场：f(x, y) = y² − y（y' = y² − y） */
  const drawField = (p: Plot, alpha: number): void => {
    if (alpha <= 0) return;
    const halfPx = 8;
    const kx = p.sx(1) - p.sx(0);
    const ky = p.sy(1) - p.sy(0);
    for (let gx = X_MIN; gx <= X_MAX + 1e-9; gx += 0.42) {
      for (let gy = Y_MIN; gy <= Y_MAX + 1e-9; gy += 0.42) {
        const k = gy * gy - gy;
        if (!Number.isFinite(k)) continue;
        let dx = kx;
        let dy = ky * k;
        const len = Math.hypot(dx, dy);
        if (len < 1e-9) continue;
        dx = (dx / len) * halfPx;
        dy = (dy / len) * halfPx;
        const wx = dx / kx;
        const wy = dy / ky;
        p.segment([gx - wx, gy - wy], [gx + wx, gy + wy], {
          color: 'var(--bm-chart-outline)',
          width: 1.2,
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
      // 第一幕：原方程的非线性模样
      drawField(p, Math.min(1, local / 0.4));
      const reveal = Math.min(1, Math.max(0, (local - 0.3) / 0.6));
      if (reveal > 0) {
        for (const c of [-0.7, -0.3, 0.5, 1.4, 3.2]) {
          for (const run of runs(X_MIN, X_MAX, (x) => solution(c, x))) {
            p.curve(run, { color: 'var(--bm-chart-line)', width: 2, opacity: 0.75 * reveal });
          }
        }
      }
      // 两条平衡解：y = 0 与 y = 1
      p.segment([X_MIN, 0], [X_MAX, 0], { color: 'var(--bm-chart-divider)', width: 1.6, dash: '5 5' });
      p.segment([X_MIN, 1], [X_MAX, 1], { color: 'var(--bm-chart-divider)', width: 1.6, dash: '5 5' });
      p.textAt(p.sx(X_MAX) - 4, p.sy(1) - 7, 'y = 1', { anchor: 'end', color: 'var(--bm-fg-muted)' });
      p.textAt(p.sx(X_MAX) - 4, p.sy(0) + 16, 'y = 0', { anchor: 'end', color: 'var(--bm-fg-muted)' });
      return;
    }

    if (index === 1) {
      // 第二幕：换到 u 平面。u = 1/y，u' − u = −1 是线性方程。
      // 为了直观，这里仍然画在同一个坐标框里，但把 u 当作新的纵轴量。
      const c = constantFrom(init[0], init[1]);
      const reveal = Math.min(1, local / 0.75);
      const xNow = X_MIN + (X_MAX - X_MIN) * reveal;

      // u 的解：u = 1 + C e^{x}（可能是负的，直接画）
      const uPts: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 160; i += 1) {
        const x = X_MIN + ((xNow - X_MIN) * i) / 160;
        const u = uSolution(c, x);
        if (Number.isFinite(u) && u >= Y_MIN && u <= Y_MAX) uPts.push([x, u] as const);
        else {
          if (uPts.length > 1) p.curve(uPts, { color: 'var(--bm-accent)', width: 3 });
          uPts.length = 0;
        }
      }
      if (uPts.length > 1) p.curve(uPts, { color: 'var(--bm-accent)', width: 3 });

      // u = 1 是一条特解（对应 y = 1 的平衡解）
      p.segment([X_MIN, 1], [X_MAX, 1], { color: 'var(--bm-chart-divider)', width: 1.4, dash: '4 4' });

      // 标注：这一条现在是直线型方程的解
      p.textAt(p.sx(X_MIN) + 8, p.sy(Y_MAX) - 10, 'u′ − u = −1：线性', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-accent)',
      });
      return;
    }

    // 第三幕：反解回 y，整族 + 初值点
    const grow = Math.min(1, local / 0.45);
    for (const c of [-1.2, -0.6, -0.2, 0.4, 0.9, 1.6, 2.6]) {
      const alpha = 0.26 + 0.4 * grow;
      for (const run of runs(X_MIN, X_MAX, (x) => solution(c, x))) {
        p.curve(run, { color: 'var(--bm-chart-line)', width: 1.8, opacity: alpha });
      }
    }

    for (const run of runs(X_MIN, X_MAX, (x) => through(init[0], init[1], x))) {
      p.curve(run, { color: 'var(--bm-accent)', width: 3 });
    }

    p.segment([X_MIN, 1], [X_MAX, 1], { color: 'var(--bm-chart-divider)', width: 1.4, dash: '4 4' });
    p.textAt(p.sx(X_MAX) - 4, p.sy(1) - 7, 'y = 1', { anchor: 'end', color: 'var(--bm-fg-muted)' });

    p.circle(init[0], init[1], 11, { stroke: 'var(--bm-chart-outline)', width: 1.4, dash: '3 3' });
    p.dot(init[0], init[1], { r: 6, fill: 'var(--bm-chart-dot)' });

    const c = constantFrom(init[0], init[1]);
    readC?.set(Number.isFinite(c) ? c.toFixed(2) : '—');
    readNote?.set(`n = ${userN}`);
    refreshSubstitution(userN);
  };

  return lesson({
    title: '一次代换，非线性变线性',
    intro: '方程 $y\' + y = y^2$ 右边带着 $y$ 的平方，不是线性方程。',
    seconds: [3.0, 4.8, 4.8],
    captions: [
      '解曲线在 $y=1$ 两侧被挤得很陡，直接积分看不出路。',
      '令 $u = 1/y$：$u\' = -y\'/y^2$，方程塌成线性的 $u\' - u = -1$。',
      '解出 $u = 1 + Ce^x$，再取倒数得 $y = \\frac{1}{1+Ce^x}$。',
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
        // 避开 y = 0（1/y 无意义）
        return [x, Math.abs(y) < 0.08 ? (y >= 0 ? 0.08 : -0.08) : y];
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
        title: '代换',
        body: '令 $u = y^{1-n}$，两边对 $x$ 求导即可把非线性项化掉。',
        formula: 'u = y^{1-n},\\quad u\' + (1-n)p\\,u = (1-n)q',
      });

      readC = readout(host, { label: '通解常数 C', value: '—' });
      readNote = readout(host, { label: '当前指数 n', value: 'n = 2' });
      readSubst = readout(host, { label: '代换后', value: '—' });

      // 特例说明：先建节点，再挂滑杆回调（回调里会改它的文字）
      const caseHost = document.createElement('p');
      caseHost.className = 'kit-hint';
      caseHost.textContent = caseNote(2);

      slider(host, {
        label: '指数 n',
        min: 0,
        max: 2,
        step: 1,
        value: 2,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          userN = Math.round(v);
          readNote?.set(`n = ${userN}`);
          // n 的特例只改说明文字，画面仍以 n=2 为例
          caseHost.textContent = caseNote(userN);
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          else draw(lastT);
        },
      });

      host.append(caseHost);

      hint(host, '$n=0$ 已是线性，$n=1$ 可分离；只有 $n \\ne 0,1$ 时代换才真正有用。');
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
