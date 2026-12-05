/**
 * 一阶线性与积分因子：积分因子化导数
 *
 * 一句话：乘上一个 μ，左边 y' + p y 正好凑成 (μy)'，于是可以直接积分。
 *
 * 第 1 幕：y' + 2xy = x，左边不是任何东西的导数，直接积分卡住；
 * 第 2 幕：令 μ = e^{∫p dx} = e^{x²}，因为 μ' = μp，乘上去左边塌缩成 (μy)'；
 * 第 3 幕：两边积分得 y = 1/2 + C e^{−x²}，拖初值点看整族怎么收拢。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { constantFrom, derivativeOfMuY, leftAfterMu, mu, muIdentity, solution, through } from './math';

const TIMER = timing([3.0, 4.8, 4.6]);
const T_ENDS = TIMER.ends;

const X_MIN = -2.2;
const X_MAX = 2.2;
const Y_MIN = -1.6;
const Y_MAX = 2.6;

const INIT: readonly [number, number] = [0.9, 1.6];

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
  let readMu: ReturnType<typeof readout> | null = null;
  let readCheck: ReturnType<typeof readout> | null = null;
  let readIdentity: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const p = plot;
    const { index, local } = phaseOf(t, T_ENDS);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 参考解：过初值的那条（三幕都淡着画，作为「目标」）
    for (const run of runs(X_MIN, X_MAX, (x) => through(init[0], init[1], x))) {
      p.curve(run, { color: 'var(--bm-chart-line)', width: 1.6, opacity: index === 2 ? 0.25 : 0.4, dash: '5 5' });
    }

    if (index === 0) {
      // 第一幕：只画出方程本身，左边拆成两项，展示「凑不出导数」
      const c = constantFrom(init[0], init[1]);
      // y' 项与 py 项各画一段，颜色深浅区分
      const reveal = Math.min(1, local / 0.7);
      const xNow = X_MIN + (X_MAX - X_MIN) * reveal;
      const xs = Array.from({ length: 120 }, (_, i) => X_MIN + ((xNow - X_MIN) * i) / 119);

      p.curve(
        xs.map((x) => [x, -2 * c * x * Math.exp(-x * x)] as const),
        { color: 'var(--bm-chart-outline)', width: 2.2 },
      );
      p.curve(
        xs.map((x) => [x, 2 * x * solution(c, x)] as const),
        { color: 'var(--bm-chart-fill)', width: 2.2, dash: '6 4' },
      );
      p.curve(
        xs.map((x) => [x, solution(c, x)] as const),
        { color: 'var(--bm-accent)', width: 2.6 },
      );

      // 图例放在右上角，避开 y 轴与刻度
      p.textAt(p.width - 24, 34, '—— y′ 项', { anchor: 'end', color: 'var(--bm-fg-muted)' });
      p.textAt(p.width - 24, 52, '– – 2xy 项', { anchor: 'end', color: 'var(--bm-fg-muted)' });
      return;
    }

    if (index === 1) {
      // 第二幕：乘 μ 之后左边塌缩成 (μy)'。画 μ 曲线，展示它把两项「拧」成一项。
      const c = constantFrom(init[0], init[1]);
      const reveal = Math.min(1, local / 0.8);
      const xNow = X_MIN + (X_MAX - X_MIN) * reveal;

      // 上面的子图：μ(x) = e^{x²}（归一化到窗口内，避免爆表）
      // 用 μ 的形状（在 0 处最低、两侧陡升）作为「权重」的直观
      const muPts: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 160; i += 1) {
        const x = X_MIN + ((xNow - X_MIN) * i) / 160;
        // μ 的值域很大，压到窗口上半部分显示形状
        const v = Math.min(Y_MAX, mu(x) * 0.6);
        muPts.push([x, v] as const);
      }
      if (muPts.length > 1) {
        p.curve(muPts, { color: 'var(--bm-chart-outline)', width: 2.4, dash: '7 5' });
      }

      // 主角：y = 1/2 + C e^{−x²}
      for (const run of runs(X_MIN, xNow, (x) => solution(c, x))) {
        p.curve(run, { color: 'var(--bm-accent)', width: 3 });
      }

      // μy 曲线（被积函数），淡蓝填充表示「可以积了」
      const muY: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 160; i += 1) {
        const x = X_MIN + ((xNow - X_MIN) * i) / 160;
        const v = mu(x) * solution(c, x);
        if (Number.isFinite(v) && Math.abs(v) <= Y_MAX * 1.4) muY.push([x, v] as const);
      }
      if (muY.length > 1) {
        p.area(muY, { fill: 'var(--bm-chart-area)', opacity: 0.5, baseline: 0, steps: muY.length });
        p.curve(muY, { color: 'var(--bm-chart-fill)', width: 2.2 });
      }

      return;
    }

    // 第三幕：整族 + 初值点
    const grow = Math.min(1, local / 0.5);
    for (const c of [-1.5, -1.0, -0.6, -0.2, 0.3, 0.7, 1.2, 1.8]) {
      const alpha = 0.28 + 0.4 * grow;
      for (const run of runs(X_MIN, X_MAX, (x) => solution(c, x))) {
        p.curve(run, { color: 'var(--bm-chart-line)', width: 1.8, opacity: alpha });
      }
    }

    for (const run of runs(X_MIN, X_MAX, (x) => through(init[0], init[1], x))) {
      p.curve(run, { color: 'var(--bm-accent)', width: 3 });
    }

    // 渐近线 y = 1/2
    p.segment([X_MIN, 0.5], [X_MAX, 0.5], { color: 'var(--bm-chart-divider)', width: 1.4, dash: '4 4' });
    p.textAt(p.sx(X_MAX) - 4, p.sy(0.5) - 6, 'y = 1/2', { anchor: 'end', color: 'var(--bm-fg-muted)' });

    p.circle(init[0], init[1], 11, { stroke: 'var(--bm-chart-outline)', width: 1.4, dash: '3 3' });
    p.dot(init[0], init[1], { r: 6, fill: 'var(--bm-chart-dot)' });

    readC?.set(constantFrom(init[0], init[1]).toFixed(2));
    readCheck?.set(solution(constantFrom(init[0], init[1]), init[0]).toFixed(2));
    // 积分因子在初值处的数值：μ(x₀) = e^{x₀²}
    readMu?.set(mu(init[0]).toFixed(2));
    // 两个恒等式一起核对：
    //   ① μ′ = μp（积分因子的定义）
    //   ② (μy)′ = μ(y′ + py)（左边合成一个导数，这就是能直接积的原因）
    const id = muIdentity(init[0]);
    const c = constantFrom(init[0], init[1]);
    const ok =
      Math.abs(id.left - id.right) < 1e-6 && Math.abs(derivativeOfMuY(c, init[0]) - leftAfterMu(c, init[0])) < 1e-6;
    readIdentity?.set(ok ? '(μy)′ = μ(y′+py) ✓' : '核对失败');
  };

  return lesson({
    title: '乘一个因子，左边就成导数',
    intro: '方程 $y\' + 2xy = x$ 的左边不是任何东西的导数，直接积分无从下手。',
    seconds: [3.0, 4.8, 4.6],
    captions: [
      '左边是 $y\'$ 与 $2xy$ 两项之和，凑不成一个导数。',
      '乘上 $\\mu = e^{x^2}$：因为 $\\mu\' = 2x\\mu$，左边塌成 $(\\mu y)\'$。',
      '两边积分得 $y = \\tfrac12 + Ce^{-x^2}$，初值把 $C$ 定下来。',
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

      // 拖初值点：屏幕 → 世界坐标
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
        title: '积分因子',
        body: '取 $\\mu = e^{\\int p\\,dx}$，则 $\\mu\' = \\mu p$，左边自然成导。',
        formula: '\\mu = e^{\\int 2x\\,dx} = e^{x^2},\\quad (\\mu y)\' = \\mu q',
      });

      readMu = readout(host, { label: 'μ(x₀)', value: '—' });
      readC = readout(host, { label: '通解常数 C', value: '—' });
      readCheck = readout(host, { label: '初值处 y', value: '—' });
      readIdentity = readout(host, { label: '在 x₀ 处 μ′ 与 μp', value: '—' });

      slider(host, {
        label: '初值 x₀',
        min: -1.8,
        max: 1.8,
        step: 0.1,
        value: INIT[0],
        format: (v) => v.toFixed(1),
        onInput: (v) => {
          init = [v, init[1]];
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          else draw(lastT);
        },
      });

      hint(host, '$\\mu\' = \\mu p$ 是整套方法的关键：右边乘 $\\mu$ 之后，两项刚好合成一项。');
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
