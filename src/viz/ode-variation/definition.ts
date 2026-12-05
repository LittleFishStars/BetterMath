/**
 * 常数变易法
 *
 * 一句话：非齐次方程没有现成解，但齐次解已经有两个 —— 把它们的系数从常数
 * 换成函数，再用一个约束把「多出来的自由度」钉住，就能凑出特解。
 *
 * 第一节：问题。y₁、y₂ 的任何线性组合代回去右边都是 0，凑不出 q(x)=e^{2x}。
 * 第二节：变易。C₁、C₂ 变成函数，约束 y₁C₁'+y₂C₂'=0 之后，
 *         C₁'=−y₂q/W、C₂'=y₁q/W，积分就得到特解 y_p=−(x+1)e^{x}。
 *
 * 画面统一画在「y/e^{x}」这一层（见 math.ts 顶部说明），
 * 这样 e^{x} 的陡峭增长不会把曲线甩出画面，而线性组合关系保持不变。
 */
import { clamp01, easeInOutCubic, fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { c1, c2, c1Prime, c2Prime, particularScaled, residual } from './math';

const X_MIN = -1.6;
const X_MAX = 1.4;
const Y_MIN = -3.2;
const Y_MAX = 3.2;

const PAD: readonly [number, number, number, number] = [26, 30, 46, 52];

/** 幕内进度：从 from 到 to 的线性插值 */
const within = (from: number, to: number, p: number): number => from + (to - from) * clamp01(p);

/** 带标签的折线（不依赖 Plot 内部状态，方便逐帧改透明度） */
function polyline(
  points: readonly (readonly [number, number])[],
  style: { stroke: string; width: number; dash?: string; opacity?: number },
): SVGPathElement {
  const d = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(' ');
  const path = el('path', {
    d,
    fill: 'none',
    stroke: style.stroke,
    'stroke-width': style.width,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    opacity: style.opacity ?? 1,
  });
  return path;
}

/** 把世界坐标折线按 Plot 的映射转成屏幕点 */
function screenPoints(plot: Plot, fn: (x: number) => number, from: number, to: number, steps = 160) {
  const out: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = from + ((to - from) * i) / steps;
    const y = fn(x);
    if (!Number.isFinite(y)) continue;
    out.push([plot.sx(x), plot.sy(y)] as const);
  }
  return out;
}

export function createViz() {
  /* ───────────── 第一节：齐次解的任意组合，右边永远是 0 ───────────── */

  let plotA: Plot | null = null;
  let combLayer: SVGGElement | null = null;
  let combRead: ReturnType<typeof readout> | null = null;
  let slopeRead: ReturnType<typeof readout> | null = null;
  let lambda = 1.0;
  let lastTA = 0;
  const timerA = timing([3.0, 4.6, 3.2]);
  const endsA = timerA.ends;
  /** 第二幕结束时的权重，第三幕从这里接上，避免跳变 */
  let lamEndA = 1;

  const drawA = (t: number): void => {
    if (!plotA || !combLayer) return;
    const { index, local } = phaseOf(t, endsA);

    // 第二幕：λ 缓慢地摆一个来回，组合始终是零解；第三幕停在摆回的值上
    const swing = Math.sin(clamp01(local) * Math.PI);
    const lam = index === 0 ? lambda : index === 1 ? lambda * (1 - 0.9 * swing) : lamEndA;
    if (index === 1) lamEndA = lam;

    plotA.clear();
    plotA.axes({ xLabel: 'x', yLabel: 'y / eˣ', grid: true, xTicks: 4, yTicks: 4 });

    // 两个基解（缩放层）：y₁ → 1，y₂ → eˣ
    plotA.curve(() => 1, {
      from: X_MIN,
      to: X_MAX,
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '6 5',
    });
    plotA.curve((x) => Math.exp(x), {
      from: X_MIN,
      to: X_MAX,
      color: 'var(--bm-chart-line)',
      width: 2,
      opacity: 0.5,
    });
    plotA.text(X_MAX - 0.05, 1.42, 'y₁', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
    plotA.text(X_MAX - 0.05, Math.exp(X_MAX) - 0.42, 'y₂', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    // 组合 λ y₁ + (1−λ) y₂
    const combo = (x: number): number => lam * 1 + (1 - lam) * Math.exp(x);
    combLayer.replaceChildren();
    const reveal = index === 0 ? easeInOutCubic(clamp01(local)) : 1;
    combLayer.append(
      polyline(screenPoints(plotA, combo, X_MIN, within(X_MIN, X_MAX, reveal)), {
        stroke: 'var(--bm-accent)',
        width: 3.2,
      }),
    );

    // 结论幕：标出「右边要凑出 e²x」的目标层
    if (index >= 2) {
      const show = smoothstep(0, 0.4, local);
      plotA.text(X_MIN + 0.12, -2.6, '组合再怎么做，右边都是 0', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      plotA.dot(X_MAX - 0.2, combo(X_MAX - 0.2), { r: 4, fill: 'var(--bm-accent)', opacity: show });
    }

    combRead?.set(`λ = ${fmt(lam, 2)}`);
    // 齐次解代回 L[y] = y''−3y'+2y，恒为 0
    slopeRead?.set('0');
  };


  /* ───────────── 第二节：变易 —— 两个积分凑出特解 ───────────── */

  const timerB = timing([3.0, 5.0, 3.4]);
  const endsB = timerB.ends;

  let plotB: Plot | null = null;
  let panelB: HTMLElement | null = null;
  let c1Read: ReturnType<typeof readout> | null = null;
  let c2Read: ReturnType<typeof readout> | null = null;
  let residRead: ReturnType<typeof readout> | null = null;
  let x0 = 0.5;

  const drawB = (t: number): void => {
    if (!plotB) return;
    const { index, local } = phaseOf(t, endsB);

    plotB.clear();
    plotB.axes({ xLabel: 'x', yLabel: 'y / eˣ', grid: true, xTicks: 4, yTicks: 4 });

    // 背景：齐次基解，淡
    plotB.curve(() => 1, {
      from: X_MIN,
      to: X_MAX,
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '6 5',
      opacity: 0.7,
    });
    plotB.curve((x) => Math.exp(x), {
      from: X_MIN,
      to: X_MAX,
      color: 'var(--bm-chart-line)',
      width: 1.4,
      opacity: 0.3,
    });

    // 第一幕：C₁'、C₂' 作为「密度」画成小竖条，扫过整段区间
    if (index === 0) {
      const sweepX = within(X_MIN, X_MAX, easeInOutCubic(clamp01(local)));
      const bars = 46;
      const barLayer = plotB.layer();
      for (let i = 0; i < bars; i += 1) {
        const x = X_MIN + ((X_MAX - X_MIN) * (i + 0.5)) / bars;
        if (x > sweepX) break;
        const y0 = plotB.sy(0);
        const h = 30 * clamp01((Math.abs(c1Prime(x)) + Math.abs(c2Prime(x))) / 2);
        barLayer.append(
          el('line', {
            x1: plotB.sx(x),
            y1: y0,
            x2: plotB.sx(x),
            y2: y0 - h,
            stroke: 'var(--bm-brand-a30)',
            'stroke-width': 3,
            'stroke-linecap': 'round',
          }),
        );
      }
      plotB.text(X_MIN + 0.12, 1.7, "C₁' = −1，C₂' = e⁻ˣ", {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    // 第二幕：两个积分曲线 C₁(x)、C₂(x) 画在小图上（用同一条坐标轴不合适，改成标量条）
    if (index >= 1) {
      const p = index === 1 ? easeInOutCubic(clamp01(local)) : 1;
      const to = within(X_MIN, X_MAX, p);
      plotB.curve((x) => c1(x), {
        from: X_MIN,
        to,
        color: 'var(--bm-chart-line)',
        width: 2,
        dash: '5 4',
        opacity: 0.75,
      });
      plotB.curve((x) => c2(x), {
        from: X_MIN,
        to,
        color: 'var(--bm-accent)',
        width: 2,
        opacity: 0.6,
      });
      plotB.text(X_MAX - 0.06, c1(X_MAX) + 0.3, 'C₁ = −x', { anchor: 'end', size: 12 });
      plotB.text(X_MAX - 0.06, c2(X_MAX) + 0.3, 'C₂ = e⁻ˣ−1', { anchor: 'end', size: 12 });
    }

    // 第三幕：合成 y_p = C₁y₁ + C₂y₂
    const grow = index === 2 ? easeInOutCubic(clamp01(local)) : 0;
    if (grow > 0.001) {
      plotB.curve((x) => particularScaled(x), {
        from: X_MIN,
        to: within(X_MIN, X_MAX, grow),
        color: 'var(--bm-chart-dot)',
        width: 3.4,
      });
    }

    // 采样点：随滑块移动的竖线 + 两个分量
    const px = x0;
    const a = c1(px);
    const b = c2(px) * Math.exp(px);
    const total = a + b;
    plotB.segment([px, Y_MIN], [px, Y_MAX], {
      color: 'var(--bm-chart-divider)',
      width: 1,
      dash: '3 5',
      opacity: 0.8,
    });
    // 分量条：C₁y₁ 与 C₂y₂ 各自的贡献，首尾相接得到 y_p
    plotB.segment([px, 0], [px, a], { color: 'var(--bm-chart-line)', width: 6, opacity: 0.5 });
    plotB.segment([px, a], [px, total], { color: 'var(--bm-accent)', width: 6, opacity: 0.8 });
    plotB.dot(px, total, { r: 5, fill: 'var(--bm-chart-dot)' });
    plotB.text(px, total - 0.3, 'y_p', { size: 12, color: 'var(--bm-fg-strong)' });

    c1Read?.set(`${fmt(c1(px), 3)}`);
    c2Read?.set(`${fmt(c2(px), 3)}`);
    residRead?.set(Math.abs(residual(px)) < 1e-12 ? '0（验算通过）' : residual(px).toExponential(1));
  };

  return lesson(
    {
      title: '齐次解凑不出非齐次',
      intro:
        '方程 $y\'\'-3y\'+2y=e^{2x}$ 的右边不是零。先把齐次解 $e^{x}$、$e^{2x}$ 的任意组合画出来，看看它们的右边是什么。',
      seconds: [3.0, 4.6, 3.2],
      captions: [
        '齐次解 $e^{x}$ 与 $e^{2x}$ 张成一个平面，任何组合代回去右边都是 0。',
        '改变权重 $\\lambda$，组合曲线在两条基解之间摆动，右边仍是 0。',
        '要凑出 $e^{2x}$，就得让这两个常数不再是常数。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [X_MIN, X_MAX],
          yDomain: [Y_MIN, Y_MAX],
          padding: PAD,
          tickCount: 4,
        });
        combLayer = plotA.layer();
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '齐次部分',
          body: '特征根 $\\lambda_1=1$、$\\lambda_2=2$，两个线性无关解。',
          formula: "y_h=Ae^{x}+Be^{2x}",
        });
        combRead = readout(host, { label: '权重 λ（y₁ 的系数）' });
        slopeRead = readout(host, { label: "L[y_h] 的值" });
        slider(host, {
          label: '权重 λ',
          min: -0.6,
          max: 1.6,
          step: 0.02,
          value: lambda,
          onInput(value) {
            lambda = value;
            if (lastTA <= endsA[0]) drawA(lastTA);
            else drawA(0);
          },
        });
        hint(host, '不管 λ 取多少，$y\'\'-3y\'+2y$ 都是 0 —— 线性组合只解得了齐次方程。');
      },
      update(t) {
        lastTA = t;
        drawA(t);
      },
    },
    {
      title: '把常数换成函数',
      intro:
        '设 $y_p=C_1(x)e^{x}+C_2(x)e^{2x}$。多出两个未知函数，就用一个约束 $e^{x}C_1\'+e^{2x}C_2\'=0$ 把它们钉住。',
      seconds: [3.0, 5.0, 3.4],
      captions: [
        '先算两个待定函数的变化率：$C_1\'=-e^{2x}q/W$、$C_2\'=e^{x}q/W$。',
        '积分得到 $C_1=-x$、$C_2=e^{-x}-1$，函数值随 $x$ 平滑变化。',
        '合成 $y_p=-(x+1)e^{x}$，代回方程右边正好是 $e^{2x}$。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [X_MIN, X_MAX],
          yDomain: [Y_MIN, Y_MAX],
          padding: PAD,
          tickCount: 4,
        });
        drawB(0);
      },
      mountPanel(host) {
        panelB = host;
        card(host, {
          title: '两个待定函数',
          body: '约束让变易不产生额外的一阶项，代回后只剩一组代数方程。',
          formula: "C_1'=-\\frac{e^{2x}q}{W},\\quad C_2'=\\frac{e^{x}q}{W}",
        });
        c1Read = readout(host, { label: 'C₁(x)' });
        c2Read = readout(host, { label: 'C₂(x)' });
        residRead = readout(host, { label: '代回后的残差' });
        slider(host, {
          label: '采样位置 x',
          min: X_MIN + 0.1,
          max: X_MAX - 0.1,
          step: 0.01,
          value: x0,
          onInput(value) {
            x0 = value;
            drawB(1);
          },
        });
        hint(host, '$W=e^{3x}$ 是朗斯基行列式，恒不为零 —— 这正是两个解线性无关的判据。');
        if (panelB) panelB.setAttribute('aria-live', 'polite');
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
