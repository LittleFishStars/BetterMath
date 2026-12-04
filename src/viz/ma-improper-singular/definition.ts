/**
 * 瑕积分与敛散判别
 *
 * 一句话：被积函数在端点冲到无穷，积分照样可能有限 —— 关键看它爆得够不够快。
 *
 * 第一节（3 幕）：$1/\sqrt{x}$ 从 ε 积到 1，ε→0 时面积停在 2；
 *                把指数拖到 1，面积就涨不停；只差 0.1 的两个指数，结论正好相反。
 * 第二节（2 幕）：比较判别法 —— 用一条已知的曲线把未知的夹住，
 *                上界可积则收敛，下界发散则发散。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  F_CONV_LIMIT,
  G_CONV_LIMIT,
  fConv,
  fConvPartial,
  fDiv,
  fDivPartial,
  gConv,
  gConvPartial,
  gDiv,
  gDivPartial,
  limitValue,
  power,
  singularIntegral,
} from './math';

const SECONDS_1 = [3.4, 3.6, 3.2];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const SECONDS_2 = [3.4, 3.4];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

/** 曲线的可见上界：冲出画面顶端的那一截照样算面积，只是画不下 */
const Y_TOP = 8.4;

/** x^{-p} 落进画面处的横坐标 */
const startOfPower = (p: number): number => Math.pow(1 / Y_TOP, 1 / p);

export function createViz() {
  // ── 一、瑕点：爆得够快就可积 ───────────────────────────
  let plotA: Plot | null = null;
  let readEpsA: ReturnType<typeof readout> | null = null;
  let readAreaA: ReturnType<typeof readout> | null = null;
  let readLimA: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_1);

    // 第一幕把 ε 一路压到 10⁻⁵；第二幕压住 ε 只抬指数；第三幕并排放两条对照曲线
    const eps = index === 0 ? 10 ** lerp(-0.52, -5, smoothstep(0.06, 0.92, local)) : 1e-5;
    const p = index === 0 ? 0.5 : index === 1 ? lerp(0.5, 1.1, smoothstep(0.08, 0.9, local)) : 1.1;

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    const xStart = Math.max(eps, startOfPower(p));
    plot.area((x) => power(p, x), {
      from: xStart,
      to: 1,
      baseline: 0,
      fill: 'var(--bm-chart-fill)',
      opacity: 0.26,
    });
    plot.curve((x) => power(p, x), { from: xStart, to: 1, color: 'var(--bm-chart-line)', width: 3 });

    // 第三幕：把 p = 0.9 那条几乎重合的曲线叠上来做对照
    if (index === 2) {
      const ghost = 0.9;
      const gStart = Math.max(eps, startOfPower(ghost));
      plot.area((x) => power(ghost, x), {
        from: gStart,
        to: 1,
        baseline: 0,
        fill: 'var(--bm-chart-outline)',
        opacity: 0.16,
      });
      plot.curve((x) => power(ghost, x), {
        from: gStart,
        to: 1,
        color: 'var(--bm-chart-outline)',
        width: 2,
        dash: '7 5',
      });
      // 标的是**当前 ε 处的面积**，不是收敛值（p=0.9 的收敛值才是 10）
      plot.text(0.42, 3.2, `p = 0.9：积到 ε 处 ${fmt(singularIntegral(ghost, eps), 2)}`, {
        size: 12,
        color: 'var(--bm-fg-default)',
      });
      plot.text(0.42, 2.5, `p = 1.1：积到 ε 处 ${fmt(singularIntegral(1.1, eps), 2)}`, {
        size: 12,
        color: 'var(--bm-accent)',
      });
    }

    // ε 的位置：画得下就标出来
    if (eps > xStart * 1.05) {
      plot.segment([eps, 0], [eps, Y_TOP * 0.9], {
        color: 'var(--bm-chart-divider)',
        width: 1.4,
        dash: '5 4',
      });
      plot.textAt(plot.sx(eps) + 6, plot.sy(Y_TOP * 0.86), 'ε', {
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    const area = singularIntegral(p, eps);
    plot.textAt(plot.width - 34, 30, `∫_ε^1 x^{-p} dx = ${fmt(area, 3)}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-accent)',
    });
    plot.textAt(plot.width - 34, 52, `ε = ${eps.toExponential(1)}`, {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    readEpsA?.set(eps.toExponential(1));
    readAreaA?.set(fmt(area, 3));
    readLimA?.set(p < 0.9999 ? fmt(limitValue(p), 3) : '发散');
  };

  // ── 二、比较判别法：面积夹逼 ───────────────────────────
  let plotB: Plot | null = null;
  let lastTB = 0;
  let k = 3;
  let readEpsB: ReturnType<typeof readout> | null = null;
  let readFB: ReturnType<typeof readout> | null = null;
  let readGB: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    lastTB = t;
    const plot = plotB;
    if (!plot) return;
    const { index } = phaseOf(t, ENDS_2);
    const eps = 10 ** -k;

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    if (index === 0) {
      // 收敛：f ≤ g，g 的面积有界
      const gStart = Math.max(eps, Math.pow(1 / 9.4, 1 / 0.8));
      plot.area(gConv, {
        from: gStart,
        to: 1,
        baseline: 0,
        fill: 'var(--bm-chart-outline)',
        opacity: 0.16,
      });
      plot.curve(gConv, {
        from: gStart,
        to: 1,
        color: 'var(--bm-chart-outline)',
        width: 2.2,
        dash: '7 5',
      });
      plot.area(fConv, {
        from: Math.max(eps, 0.0006),
        to: 1,
        baseline: 0,
        fill: 'var(--bm-chart-fill)',
        opacity: 0.3,
      });
      plot.curve(fConv, { from: Math.max(eps, 0.0006), to: 1, color: 'var(--bm-chart-line)', width: 3 });

      plot.text(0.46, 6.4, 'g = x^{-0.8}（上界）', { size: 12, color: 'var(--bm-fg-default)' });
      plot.text(0.46, 5.5, 'f = 1/(x^{0.8}+x^{0.3})', { size: 12, color: 'var(--bm-accent)' });
      plot.textAt(plot.width - 34, 30, `∫f = ${fmt(fConvPartial(eps), 3)} ≤ 5`, {
        anchor: 'end',
        size: 14,
        color: 'var(--bm-accent)',
      });

      readFB?.set(fmt(fConvPartial(eps), 4));
      readGB?.set(fmt(gConvPartial(eps), 4));
    } else {
      // 发散：f ≥ g，g 的面积没有上界
      const gStart = Math.max(eps, 1 / 18.8);
      plot.area(gDiv, {
        from: gStart,
        to: 1,
        baseline: 0,
        fill: 'var(--bm-chart-outline)',
        opacity: 0.16,
      });
      plot.curve(gDiv, {
        from: gStart,
        to: 1,
        color: 'var(--bm-chart-outline)',
        width: 2.2,
        dash: '7 5',
      });
      plot.area(fDiv, {
        from: Math.max(eps, 0.102),
        to: 1,
        baseline: 0,
        fill: 'var(--bm-chart-fill)',
        opacity: 0.3,
      });
      plot.curve(fDiv, { from: Math.max(eps, 0.102), to: 1, color: 'var(--bm-chart-line)', width: 3 });

      plot.text(0.46, 6.4, 'f = 1/(x+x²)', { size: 12, color: 'var(--bm-accent)' });
      plot.text(0.46, 5.5, 'g = 1/(2x)（下界）', { size: 12, color: 'var(--bm-fg-default)' });
      plot.textAt(plot.width - 34, 30, `∫f = ${fmt(fDivPartial(eps), 3)} → ∞`, {
        anchor: 'end',
        size: 14,
        color: 'var(--bm-status-warning)',
      });

      readFB?.set(fmt(fDivPartial(eps), 3));
      readGB?.set(fmt(gDivPartial(eps), 3));
    }

    readEpsB?.set(eps.toExponential(0));
  };

  return lesson(
    {
      title: '瑕点：爆得够快就可积',
      intro: '被积函数在端点冲到无穷，积分还可能存在 —— 只要它爆得够快。',
      seconds: SECONDS_1,
      captions: [
        '$1/\\sqrt{x}$ 在 0 处冲到无穷，可面积只有 2。',
        '指数一到 1，面积就涨不停 —— 这就是发散。',
        '只差 0.1：$p=0.9$ 收敛到 10，$p=1.1$ 发散。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 430,
          xDomain: [0, 1.04],
          yDomain: [0, Y_TOP],
          padding: [26, 30, 52, 56],
          tickCount: 5,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '瑕积分',
          body: '先积到 $\\varepsilon$，再让 $\\varepsilon\\to0^+$。$\\int_0^1x^{-p}\\,dx$ 在 $p<1$ 时收敛到 $\\dfrac{1}{1-p}$。',
          formula: '\\int_0^1\\frac{\\mathrm{d}x}{x^{p}}=\\frac{1}{1-p}\\;(p<1)',
        });
        readEpsA = readout(host, { label: '当前 ε', value: '—' });
        readAreaA = readout(host, { label: '积到 ε 为止的面积', value: '—' });
        readLimA = readout(host, { label: '极限（收敛值）', value: '—' });
        hint(host, '曲线冲出画面顶端的那一截照样算面积 —— 只是画不下。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '比较判别法：面积夹逼',
      intro: '不知道一个函数可不可积？找一条已知的曲线把它夹住。',
      seconds: SECONDS_2,
      captions: [
        '$f\\le g$ 且 $g$ 可积，所以 $f$ 也可积 —— 面积被压住。',
        '反过来：$f\\ge g$ 且 $g$ 发散，$f$ 只能跟着发散。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 430,
          xDomain: [0, 1.04],
          yDomain: [0, 9.4],
          padding: [26, 30, 52, 56],
          tickCount: 5,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: '比较判别法',
          body: '$0\\le f\\le g$：$g$ 可积则 $f$ 可积；$0\\le g\\le f$：$g$ 发散则 $f$ 发散。',
          formula: '0\\le f\\le g\\;\\Rightarrow\\;\\int f\\le\\int g',
        });
        slider(host, {
          label: 'ε = 10⁻ᵏ（k）',
          min: 1,
          max: 5,
          step: 1,
          value: k,
          format: (v) => `10^-${v}`,
          onInput(value) {
            k = value;
            drawB(lastTB);
          },
        });
        readEpsB = readout(host, { label: '当前 ε', value: '1e-3' });
        readFB = readout(host, { label: 'f 的面积 ∫_ε^1', value: '—' });
        readGB = readout(host, { label: '参照函数 g 的面积', value: '—' });
        hint(
          host,
          `收敛例里 $g$ 的面积趋于 ${fmt(G_CONV_LIMIT, 0)}，$f$ 只有 ${fmt(F_CONV_LIMIT, 3)}。`,
        );
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
