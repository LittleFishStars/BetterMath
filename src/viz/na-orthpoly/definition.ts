/**
 * 正交多项式与切比雪夫：最佳逼近
 *
 * 一句话：正交基把「求系数」变成「做投影」，误差自然与每个基函数正交。
 *
 * 一节 4 幕：
 *   0 正交 —— 画出 $P_0,P_1,P_2$，说明 $\langle P_m,P_n\rangle=0\ (m\neq n)$
 *   1 验证 —— 画出 $P_1P_2$，正负面积相消，积分恰为 $0$
 *   2 关键构造 —— 系数取投影 $c_k=\langle f,P_k\rangle/\langle P_k,P_k\rangle$，
 *                误差与每个 $P_k$ 正交
 *   3 动手   —— 滑杆选阶 $n$，逼近曲线贴着 $e^x$，残差读数归零
 *
 * 用户可拖动：右栏滑杆选阶数 n，图形、读数、残差条一起跟着变（8.3）。
 */
import { fmt, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot, type Point } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { bestFit, expF, legendre } from './math';

const SECONDS = [2.8, 3.8, 4.2, 4.0];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 用户从滑杆选定的阶数，第 3 幕用它（8.3：图形与滑杆同源） */
let userN = 2;

/** 当前幕的阶数：第 0、1 幕固定展示前三个，第 2 幕 1→2，第 3 幕滑杆值 */
function degreeAt(t: number): number {
  const { index, local } = phaseOf(t, ENDS);
  if (index <= 1) return 2;
  if (index === 2) return Math.max(1, Math.round(1 + local));
  return userN;
}

/** 当前幕显示哪几条基函数：第 0 幕 P₀,P₁,P₂，第 2、3 幕随阶数 */
function basisAt(t: number): number {
  const { index } = phaseOf(t, ENDS);
  return index <= 1 ? 2 : degreeAt(t);
}

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let readDeg: ReturnType<typeof readout> | null = null;
  let readErr: ReturnType<typeof readout> | null = null;
  let readCoef: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    lastT = t;
    const p = plot;
    if (!p) return;
    const { index } = phaseOf(t, ENDS);
    const deg = degreeAt(t);
    const basis = basisAt(t);

    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // ── 第 0 幕：三条正交基 ──────────────────────────────
    const baseIn = index >= 2 ? 0 : 1;
    // ── 第 1 幕：P₁·P₂ 的乘积曲线 ───────────────────────
    const prodIn = index === 1 ? 1 : 0;
    // ── 第 2、3 幕：最佳逼近 ─────────────────────────────
    const fitIn = index >= 2 ? 1 : 0;

    // 正交基（第 0 幕与第 2、3 幕的基函数轮廓）
    if (baseIn > 0.01) {
      const colors = ['var(--bm-chart-line)', 'var(--bm-chart-outline)', 'var(--bm-chart-tick)'];
      const labels = ['P₀', 'P₁', 'P₂'];
      for (let k = 0; k <= basis && k < 3; k += 1) {
        const opts = {
          from: -1,
          to: 1,
          color: colors[k],
          width: k === 2 ? 2.2 : 1.8,
          opacity: baseIn,
          ...(k === 2 ? { dash: '6 5' } : {}),
        };
        p.curve((x) => legendre(k, x), opts);
        if (baseIn > 0.6) {
          p.text(1.02, legendre(k, 1) * 0.86, labels[k], {
            anchor: 'start',
            size: 12,
            color: colors[k],
          });
        }
      }
    }

    // 乘积 P₁·P₂：正负面积相消
    if (prodIn > 0.01) {
      const prod = (x: number): number => legendre(1, x) * legendre(2, x);
      p.area(prod, { baseline: 0, fill: 'var(--bm-chart-fill)', opacity: 0.5 * prodIn });
      p.curve(prod, { from: -1, to: 1, color: 'var(--bm-accent)', width: 2.6, opacity: prodIn });
      p.segment([-1, 0], [1, 0], { color: 'var(--bm-chart-axis)', width: 1.2, opacity: prodIn });
      // 标注「积分 = 0」
      p.text(0, 1.05, '$\int_{-1}^{1}P_1P_2\\,dx=0$', {
        anchor: 'middle',
        size: 15,
        color: 'var(--bm-accent)',
      });
    }

    // 最佳逼近：f=e^x 与 q_n
    const fit = bestFit(expF, deg);
    if (fitIn > 0.01) {
      p.curve(expF, { from: -1, to: 1, color: 'var(--bm-chart-line)', width: 3, opacity: fitIn });
      p.curve((x) => fit.evaluate(x), {
        from: -1,
        to: 1,
        color: 'var(--bm-accent)',
        width: 3,
        dash: '7 5',
        opacity: fitIn,
      });
      // 误差带（暖色）：f 与 q 之间
      const band: Point[] = [];
      for (let i = 0; i <= 120; i += 1) {
        const x = -1 + (2 * i) / 120;
        band.push([x, expF(x)] as const);
      }
      for (let i = 120; i >= 0; i -= 1) {
        const x = -1 + (2 * i) / 120;
        band.push([x, fit.evaluate(x)] as const);
      }
      p.area(band, { baseline: 0, fill: 'var(--bm-chart-gap)', opacity: 0.5 * fitIn });
    }

    // 结论角标
    p.textAt(p.width - 34, 30, `阶数 $n=${deg}${fitIn > 0.5 ? '，系数取投影' : ''}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-accent)',
    });

    // 读数
    readDeg?.set(String(deg));
    if (fitIn > 0.01) {
      const maxRes = Math.max(...fit.residuals.map((r) => Math.abs(r)));
      readErr?.set(`${maxRes.toExponential(1)}`);
      readCoef?.set(fit.coeffs.map((c) => fmt(c, 3)).join(', '));
    }
  };

  return lesson({
    title: '正交基与最佳逼近',
    intro: '正交基把求系数变成做投影 —— 误差自然与每个基函数正交。',
    seconds: SECONDS,
    captions: [
      '$P_0,P_1,P_2$ 两两正交：$\\langle P_m,P_n\\rangle=0\\ (m\\neq n)$。',
      '看 $P_1P_2$：正负面积相消，积分恰好是 $0$。',
      '系数 $c_k$ 取投影，误差 $f-q$ 与每个 $P_k$ 的内积归零。',
      '拖动阶数 $n$：逼近曲线贴着 $e^x$，残差读数趋于 $0$。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 720,
        height: 430,
        xDomain: [-1.32, 1.32],
        yDomain: [-1.45, 2.5],
        padding: [26, 30, 52, 54],
        tickCount: 5,
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '正交与最佳逼近',
        body: 'Legendre 多项式满足 $\\langle P_m,P_n\\rangle=0$；最佳平方逼近的系数 $c_k$ 是 $f$ 在 $P_k$ 上的投影。',
        formula: 'c_k=\\frac{\\langle f,P_k\\rangle}{\\langle P_k,P_k\\rangle},\\quad \\langle f-q,P_k\\rangle=0',
      });
      slider(host, {
        label: '阶数 n',
        min: 0,
        max: 5,
        step: 1,
        value: userN,
        format: (v) => String(v),
        onInput(value) {
          userN = value;
          ctx.setProgress(ctx.progress < ENDS[2] ? ENDS[2] : ctx.progress);
          draw(lastT);
        },
      });
      readDeg = readout(host, { label: '阶数 n', value: '2' });
      readErr = readout(host, { label: '最大残差', value: '—' });
      readCoef = readout(host, { label: '系数 c₀…cₙ', value: '—' });
      hint(host, '暖色带是 $e^x$ 与逼近多项式的差距 —— 阶数越高越窄。');
      draw(0);
    },
    update(t) {
      draw(t);
    },
  });
}

/** 供说明文字引用的范数（保留导出，保持 math 单一出口） */
