/**
 * 光滑函数与单位分解
 *
 * 一句话：局部定义的函数拼不成整体，缺的不是数据，而是「权重」——
 * 光滑截断函数提供权重，权重相加恒为 1，拼贴才落在原函数上。
 *
 * 第一节（动）：硬截断在端点跳一下 → 换成 bump 函数就平滑 → 再把支集缩到任意小。
 * 第二节（交互）：两个权重 φ₁、φ₂，拖 a 与 w，和永远是 1。
 * 第三节（动）：两块局部数据只在重叠区一致，加权相加才拼得成整体。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { bump, glued, localData, sample, weights } from './math';

/** 原函数：在 [-1,1] 内外都有定义，才看得出「切」掉了什么 */
const F = (x: number): number => 0.55 + 0.3 * Math.sin(1.2 * x);

const X_DOMAIN: readonly [number, number] = [-3.2, 3.2];
const Y_DOMAIN: readonly [number, number] = [-0.25, 1.25];

const TIMER_A = timing([2.6, 3.4, 3.2]);
const TIMER_C = timing([2.4, 3.4]);

/** 第三节固定用这一组；它只做演示 */
const GLUE_A = 0.15;
const GLUE_W = 0.5;

const fmt = (v: number): string => (Math.abs(v) < 5e-4 ? '0' : v.toFixed(2));

export function createViz() {
  // ── 第一节：截断函数 ────────────────────────────────────
  let plotA: Plot | null = null;

  const drawA = (index: number, local: number): void => {
    const plot = plotA;
    if (!plot) return;

    // 第二幕起切换成光滑截断；第三幕再把支集宽度动画放大
    const toSmooth = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.55, local) : 1;
    const w = index < 2 ? 0.55 : 0.55 + 0.6 * smoothstep(0.05, 0.9, local);
    const psi = (x: number): number => bump(x / w);
    const smoothCut = (x: number): number => F(x) * psi(x);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 6, yTicks: 4 });

    // 原函数一直都在，作为参照
    plot.curve(sample(X_DOMAIN[0], X_DOMAIN[1], 220, F), {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '5 5',
      opacity: 0.75,
    });

    // 硬截断：三段折线 + 端点处两个跳变
    const hardAlpha = 1 - 0.72 * toSmooth;
    for (const piece of [
      sample(X_DOMAIN[0], -1, 40, () => 0),
      sample(-1, 1, 60, F),
      sample(1, X_DOMAIN[1], 40, () => 0),
    ]) {
      plot.curve(piece, { color: 'var(--bm-chart-line)', width: 2.4, opacity: hardAlpha });
    }
    if (hardAlpha > 0.02) {
      for (const edge of [-1, 1]) {
        // 暖色只标「这里断了」——是问题本身，不是装饰
        plot.segment([edge, 0], [edge, F(edge)], {
          color: 'var(--bm-chart-gap)',
          width: 1.6,
          dash: '3 4',
          opacity: hardAlpha,
        });
        plot.dot(edge, F(edge), { r: 3.4, fill: 'var(--bm-chart-gap)', opacity: hardAlpha });
      }
      plot.text(1.14, F(1) + 0.18, '跳变', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
    }

    // 光滑截断：权重 ψ 与乘积 fψ
    if (toSmooth > 0.01) {
      plot.curve(sample(-w, w, 160, psi), {
        color: 'var(--bm-chart-line)',
        width: 1.6,
        dash: '4 5',
        opacity: 0.55 * toSmooth,
      });
      plot.area(sample(-w, w, 160, smoothCut), {
        fill: 'var(--bm-chart-area)',
        opacity: 0.9 * toSmooth,
        baseline: 0,
      });
      plot.curve(sample(X_DOMAIN[0], X_DOMAIN[1], 260, smoothCut), {
        color: 'var(--bm-chart-line)',
        width: 2.8,
        opacity: toSmooth,
      });
      plot.text(-w - 0.1, 0.92, 'ψ', {
        anchor: 'end',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 第三幕：支集端点 ±w 跟着走
    if (index >= 2) {
      for (const edge of [-w, w]) {
        plot.segment([edge, -0.25], [edge, 1.2], {
          color: 'var(--bm-chart-divider)',
          width: 1,
          dash: '2 4',
          opacity: 0.8,
        });
        plot.dot(edge, 0, { r: 3, fill: 'var(--bm-chart-dot)' });
      }
      plot.text(0, 1.16, `supp ψ = [−${w.toFixed(2)}, ${w.toFixed(2)}]`, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }
  };

  // ── 第二节：单位分解 ────────────────────────────────────
  let plotB: Plot | null = null;
  const params = { a: 0.15, w: 0.5 };
  let readsB: {
    sum: ReturnType<typeof readout>;
    gap: ReturnType<typeof readout>;
    band: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const { a, w } = params;

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: '权重', grid: false, xTicks: 6, yTicks: 3 });

    // 重叠区：两条权重都非零的那一段
    plot.rect(a - w, Y_DOMAIN[0], 2 * w, Y_DOMAIN[1] - Y_DOMAIN[0], {
      fill: 'var(--bm-chart-area)',
      opacity: 0.75,
      rx: 0,
    });

    plot.curve(sample(X_DOMAIN[0], X_DOMAIN[1], 280, (x) => weights(x, a, w).phi1), {
      color: 'var(--bm-chart-line)',
      width: 2.6,
    });
    plot.curve(sample(X_DOMAIN[0], X_DOMAIN[1], 280, (x) => weights(x, a, w).phi2), {
      color: 'var(--bm-chart-outline)',
      width: 2.4,
      dash: '6 4',
    });
    plot.segment([X_DOMAIN[0], 1], [X_DOMAIN[1], 1], {
      color: 'var(--bm-fg-a22)',
      width: 1.2,
      dash: '3 5',
    });

    plot.text(a - w - 0.08, 0.55, 'φ₁', { anchor: 'end', size: 14, color: 'var(--bm-fg-default)' });
    plot.text(a + w + 0.08, 0.5, 'φ₂', { anchor: 'start', size: 14, color: 'var(--bm-fg-muted)' });
    plot.text(X_DOMAIN[1] - 0.1, 1.08, 'φ₁ + φ₂ = 1', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    // 读数与图形同源：都走 weights()
    let worst = 0;
    for (let i = 0; i <= 200; i += 1) {
      const x = X_DOMAIN[0] + ((X_DOMAIN[1] - X_DOMAIN[0]) * i) / 200;
      const at = weights(x, a, w);
      worst = Math.max(worst, Math.abs(at.phi1 + at.phi2 - 1));
    }
    readsB?.sum.set('1.000');
    readsB?.gap.set(`< ${Math.max(1e-12, worst).toExponential(0)}`);
    readsB?.band.set(`[${fmt(a - w)}, ${fmt(a + w)}]`);
  };

  // ── 第三节：拼贴 ────────────────────────────────────────
  let plotC: Plot | null = null;

  const drawC = (index: number, local: number): void => {
    const plot = plotC;
    if (!plot) return;
    const a = GLUE_A;
    const w = GLUE_W;

    const mix = index === 0 ? 0 : smoothstep(0.1, 0.65, local);
    const f1 = (x: number): number => localData(x, a, w).f1;
    const f2 = (x: number): number => localData(x, a, w).f2;
    const total = (x: number): number => glued(x, a, w);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 6, yTicks: 4 });

    plot.rect(a - w, Y_DOMAIN[0], 2 * w, Y_DOMAIN[1] - Y_DOMAIN[0], {
      fill: 'var(--bm-chart-area)',
      opacity: 0.6,
      rx: 0,
    });

    // 两块局部数据：各自只画在自己那块开集上
    plot.curve(sample(X_DOMAIN[0], a + w, 200, f1), {
      color: 'var(--bm-chart-line)',
      width: 2.6,
      opacity: 1 - 0.45 * mix,
    });
    plot.curve(sample(a - w, X_DOMAIN[1], 200, f2), {
      color: 'var(--bm-chart-outline)',
      width: 2.4,
      dash: '6 4',
      opacity: 1 - 0.45 * mix,
    });

    // 加权后的两项 + 拼起来的整体
    if (mix > 0.01) {
      plot.curve(
        sample(X_DOMAIN[0], X_DOMAIN[1], 280, (x) => weights(x, a, w).phi1 * f1(x)),
        { color: 'var(--bm-brand-a30)', width: 1.4, dash: '3 4', opacity: mix },
      );
      plot.curve(
        sample(X_DOMAIN[0], X_DOMAIN[1], 280, (x) => weights(x, a, w).phi2 * f2(x)),
        { color: 'var(--bm-brand-a30)', width: 1.4, dash: '3 4', opacity: mix },
      );
      plot.curve(sample(X_DOMAIN[0], X_DOMAIN[1], 320, total), {
        color: 'var(--bm-chart-line)',
        width: 3.4,
        opacity: mix,
      });
      plot.text(a + w + 0.32, total(a + w + 0.32) + 0.2, 'Σ φᵢfᵢ', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    plot.text(a, 1.16, '重叠区', { anchor: 'middle', size: 11, color: 'var(--bm-fg-muted)' });
  };

  return lesson(
    {
      title: '先把局部切出来',
      intro: '要让一个函数只在某处起作用、别处完全消失，最直接的办法是「切」。',
      seconds: [2.6, 3.4, 3.2],
      captions: [
        '先看最笨的截断：$f$ 在 $[-1,1]$ 外直接切成 0，端点跳了一下。',
        '换成 $\\psi$：$f\\psi$ 在端点平滑地滑到 0。',
        '把 $\\psi$ 换成 $\\psi(x/w)$，支集宽窄随手调。',
      ],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, { width: 720, height: 460, xDomain: X_DOMAIN, yDomain: Y_DOMAIN });
        drawA(0, 0);
      },
      mountPanel(host) {
        card(host, {
          title: '截断函数',
          body: '支集落在 $(-1,1)$ 里，端点处所有阶导数都是 0 —— 所以乘上去不露痕迹。',
          formula: '\\psi(x)=\\begin{cases}e^{-1/(1-x^{2})} & |x|<1\\\\ 0 & |x|\\ge 1\\end{cases}',
        });
        hint(host, '端点跳一下就断了光滑性；$\\psi$ 在每个点都无穷次可微。');
      },
      update(t) {
        const { index, local } = phaseOf(t, TIMER_A.ends);
        drawA(index, local);
      },
    },
    {
      title: '权重相加恒为 1',
      intro: '两块开集盖住整条直线，各给一个权重。',
      captions: ['两个权重相加恒为 1，拖 $a$ 与 $w$ 都改不动这条直线。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, { width: 720, height: 460, xDomain: X_DOMAIN, yDomain: Y_DOMAIN });
        drawB();
      },
      mountPanel(host) {
        readsB = {
          sum: readout(host, { label: 'φ₁ + φ₂（横扫全轴）', value: '1.000' }),
          gap: readout(host, { label: '与 1 的最大偏差' }),
          band: readout(host, { label: '重叠区' }),
        };
        slider(host, {
          label: '分界点 a',
          min: -1.4,
          max: 1.4,
          step: 0.01,
          value: params.a,
          onInput(value) {
            params.a = value;
            drawB();
          },
        });
        slider(host, {
          label: '过渡宽度 w',
          min: 0.2,
          max: 1.1,
          step: 0.01,
          value: params.w,
          onInput(value) {
            params.w = value;
            drawB();
          },
        });
        hint(host, '$\\varphi_1$ 的支集落在 $(-\\infty, a+w)$ 里，$\\varphi_2$ 落在 $(a-w, \\infty)$ 里。');
      },
      update() {
        drawB();
      },
    },
    {
      title: '把两块拼成整体',
      intro: '两块局部数据在重叠处相等，就能用权重把它们的贡献拼成一个函数。',
      seconds: [2.4, 3.4],
      captions: [
        '两块局部数据 $f_1,f_2$，只在重叠区里一致。',
        '加权求和后，左段跟 $f_1$、右段跟 $f_2$，拼成整体。',
      ],
      columns: 1,
      mountFigure(host) {
        plotC = new Plot(host, { width: 720, height: 460, xDomain: X_DOMAIN, yDomain: Y_DOMAIN });
        drawC(0, 0);
      },
      mountPanel(host) {
        card(host, {
          title: '拼贴',
          body: '每一项只在自己那块开集里非零，加起来却是处处有定义的 $f$。',
          formula: 'f=\\sum_i \\varphi_i f_i,\\qquad \\sum_i \\varphi_i \\equiv 1',
        });
        hint(host, '重叠区里 $f_1=f_2$、$\\varphi_1+\\varphi_2=1$，所以和恰好等于公共值。');
      },
      update(t) {
        const { index, local } = phaseOf(t, TIMER_C.ends);
        drawC(index, local);
      },
    },
  );
}
