/**
 * 紧算子与 Fredholm 二择一
 *
 * 一句话：紧算子把有界集压成**相对紧集**，代价是谱里只剩 0 与一列
 * 挤向 0 的离散特征值 —— 于是 $\lambda I-T$ 要么可逆、要么有非平凡零空间。
 *
 * 模型取对角算子 $T=\operatorname{diag}(1,1/2,1/3,\dots)$，每一项都能数值验证：
 *
 * 第一节　单位球的像：第 n 个坐标除以 n。圆盘被压成椭圆，而第 n 个坐标的
 *        幅度不超过 1/n —— 尾部整体衰减，这正是「相对紧」而不是「有界」。
 * 第二节　谱：$x_n/n=\lambda x_n$ 只给 $\lambda=1/n$；这列数两两不同、只以 0
 *        为聚点，而 0 本身不是特征值（$T$ 是单射）。
 * 第三节　Fredholm 二择一：$\lambda_0I-T$ 的逆范数在 $\lambda_0=1/n$ 处炸开，
 *        其余位置有限 —— 可逆与零空间非平凡之间没有第三种可能。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import type { VizContext } from '../types';
import {
  DIM,
  SHIFT_LAMBDA,
  imageAxisRadius,
  inverseNorm,
  nullity,
  tailBound,
  truncatedDiag,
  unitSphereSamples,
} from './math';

// ── 第一节：单位球的像 ─────────────────────────────────────
const SEC_A = [3.0, 4.8, 4.2] as const;
const TIMER_A = timing(SEC_A);
const ENDS_A = TIMER_A.ends;

// ── 第二节：谱 ────────────────────────────────────────────
const SEC_B = [3.6, 4.6, 3.8] as const;
const TIMER_B = timing(SEC_B);
const ENDS_B = TIMER_B.ends;

// ── 第三节：Fredholm 二择一 ───────────────────────────────
const SEC_C = [3.6, 4.8, 4.0] as const;
const TIMER_C = timing(SEC_C);
const ENDS_C = TIMER_C.ends;

const A_W = 620;
const A_H = 500;
const A_PAD = [26, 26, 30, 34] as const;

const B_W = 620;
const B_H = 300;
const B_PAD = [44, 30, 36, 46] as const;

const C_W = 620;
const C_H = 420;
const C_PAD = [28, 28, 44, 58] as const;

/** 逆范数的显示上限：撞上谱点记为 ∞，画到顶就截断 */
const NORM_CAP = 30;

/** 特征值只标前几个：1/8 与 1/9 在屏幕上只差 6px，挤在一起读不出来 */
const SPECTRUM_LABEL_MAX = 4;

const fmt2 = (v: number): string => v.toFixed(2);
const fmt3 = (v: number): string => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3));

/** 参数化圆周 / 椭圆，Plot 没有 arc，用曲线画 */
function arc(cx: number, cy: number, rx: number, ry: number, steps = 160): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (2 * Math.PI * i) / steps;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
}

/**
 * 把滑杆读数吸到最近的谱点。
 *
 * 滑杆的步长再细也几乎不会正好落在 1/3 上，而数学上「撞上谱点」恰恰是
 * 第三节的两个分支之一 —— 所以在 1/n 附近 0.01 内吸附过去，
 * 让读者能真的把 $\lambda_0$ 放到 $1/2$ 上。
 */
function snapToSpectrum(value: number): number {
  for (let k = 1; k <= DIM; k += 1) {
    const eigen = 1 / k;
    if (Math.abs(value - eigen) < 0.01) return eigen;
  }
  return value;
}

export function createCompactOperatorViz() {
  // ── 第一节 ──
  let plotA: Plot | null = null;
  let dimA = 8;
  let readsA: {
    sup: ReturnType<typeof readout>;
    tail: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (t: number): void => {
    const p = plotA;
    if (!p) return;
    const { index, local } = phaseOf(t, ENDS_A);
    p.clear();

    if (index < 2) {
      // 等比例取景：内框 560×444，x 域 2.68 ⇒ y 域 2.12，圆看起来才是圆
      p.setDomain([-1.34, 1.34], [-1.06, 1.06]);
      const pull = index === 0 ? 0 : smoothstep(0.04, 0.9, local);
      p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

      // 单位球（半径 1）与它的像（半轴 1、1/2）
      p.curve(arc(0, 0, 1, 1), {
        color: 'var(--bm-chart-outline)',
        width: 1.7,
        dash: '6 5',
        opacity: 1 - 0.45 * pull,
      });
      if (pull > 0.02) {
        p.curve(arc(0, 0, imageAxisRadius(0), imageAxisRadius(1)), {
          color: 'var(--bm-chart-line)',
          width: 2,
          dash: '7 5',
          opacity: pull,
        });
      }

      // 采样点：从单位球上的位置连续滑到像上的位置
      for (const s of unitSphereSamples(dimA, 64)) {
        p.dot(s[0], s[1] * (1 - pull * 0.5), {
          r: 2.6,
          fill: 'var(--bm-chart-dot)',
          opacity: 0.45 + 0.4 * (0.3 + 0.7 * pull),
        });
      }

      p.textAt(34, 28, '单位球（半径 1）', { size: 12, color: 'var(--bm-fg-muted)' });
      p.textAt(A_W - 30, 28, '像 TB', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });

      if (index === 0) {
        p.textAt(A_W / 2, A_H - 10, '64 个点撑满圆盘：有界，但一点也不「小」', {
          anchor: 'middle',
          size: 12,
          color: 'var(--bm-fg-default)',
        });
      } else {
        p.textAt(A_W / 2, A_H - 10, '第 n 个坐标除以 n：圆盘被压成半轴 1 与 1/2 的椭圆', {
          anchor: 'middle',
          size: 12,
          color: 'var(--bm-fg-default)',
        });
      }
    } else {
      // 幕三：改成「第 n 个坐标的幅度」柱状图
      p.setDomain([-0.7, dimA + 0.7], [-0.1, 1.12]);
      const reveal = smoothstep(0.05, 0.85, local);
      const diag = truncatedDiag(dimA);

      p.segment([0, 0], [dimA + 0.45, 0], {
        color: 'var(--bm-chart-axis)',
        width: 1.6,
      });

      for (let i = 0; i < diag.length; i += 1) {
        const n = i + 1;
        const grow = Math.min(1, Math.max(0, reveal * (dimA + 2) - i));
        if (grow <= 0) continue;
        p.rect(n - 0.31, 0, 0.62, diag[i] * grow, {
          fill: 'var(--bm-chart-fill)',
          opacity: 0.92,
        });
        p.textAt(p.sx(n), p.sy(0) + 17, String(n), {
          anchor: 'middle',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }

      // 1/n 的包络：幅度一路衰减，尾部整体被压住
      p.curve(
        diag.map((v, i) => [i + 1, v] as [number, number]),
        { color: 'var(--bm-chart-line)', width: 2.2, opacity: reveal },
      );

      // 尾部残余界：从第 m+1 项起，所有坐标合起来也不超过它
      const bound = tailBound(dimA + 1);
      p.segment([0, bound], [dimA + 0.45, bound], {
        color: 'var(--bm-chart-gap)',
        width: 1.6,
        dash: '5 5',
        opacity: reveal,
      });
      p.textAt(A_W - 30, A_H - 10, `尾部残余 ≤ 1/(m+1) = ${fmt3(bound)}`, {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-status-warning)',
      });

      p.textAt(34, 24, `第 n 个坐标的幅度 ≤ 1/n（m = ${dimA}）`, {
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    readsA?.sup.set('1.000（e₁ 取到）');
    readsA?.tail.set(fmt3(tailBound(dimA + 1)));
  };

  // ── 第二节 ──
  let plotB: Plot | null = null;
  let readsB: { smallest: ReturnType<typeof readout>; zero: ReturnType<typeof readout> } | null = null;

  const drawB = (t: number): void => {
    const p = plotB;
    if (!p) return;
    const { index, local } = phaseOf(t, ENDS_B);
    p.clear();
    p.setDomain([-0.06, 1.2], [-0.72, 0.72]);

    // 数轴
    p.segment([0, 0], [1.16, 0], { color: 'var(--bm-chart-axis)', width: 1.6 });
    p.arrow([1.16, 0], [1.2, 0], { color: 'var(--bm-chart-axis)', width: 1.6, head: 8 });
    p.textAt(p.sx(1.2) + 2, p.sy(0) + 5, 'λ', { size: 12, color: 'var(--bm-fg-muted)' });

    // 出现多少颗谱点：幕一 3 颗，幕二逐渐铺满，幕三全在
    const shown = index === 0 ? 3 : index === 1 ? 3 + (DIM - 3) * smoothstep(0.06, 0.86, local) : DIM;

    for (let n = 1; n <= DIM; n += 1) {
      if (n > shown) continue;
      const lambda = 1 / n;
      const px = p.sx(lambda);
      const appear = Math.min(1, Math.max(0, shown - n + 1));
      p.circle(lambda, 0, 4.2 + 1.2 * appear, {
        fill: 'var(--bm-chart-dot)',
        stroke: 'var(--bm-bg-canvas)',
        width: 1,
        opacity: appear,
      });
      // 刻度短线
      p.segment([lambda, -0.05], [lambda, 0.05], {
        color: 'var(--bm-chart-tick)',
        width: 1.2,
        opacity: appear,
      });
      if (n <= SPECTRUM_LABEL_MAX) {
        const up = n % 2 === 1;
        p.textAt(px, p.sy(0) + (up ? -14 : 22), n === 1 ? '1' : `1/${n}`, {
          anchor: 'middle',
          size: 12,
          color: 'var(--bm-fg-default)',
        });
      }
    }

    // 0：唯一的聚点，但不是特征值
    const zeroOn = index >= 1;
    if (zeroOn) {
      p.circle(0, 0, 6.5, {
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        width: 2,
        opacity: index === 2 ? 1 : 0.55,
      });
      p.textAt(p.sx(0) + 10, p.sy(0) + 24, '0', { size: 12, color: 'var(--bm-fg-default)' });
    }

    if (index === 0) {
      p.textAt(B_W - 30, 34, '只有 λ = 1, 1/2, 1/3, … 这些离散的值', {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    } else if (index === 1) {
      p.textAt(B_W - 30, 34, '1/n 两两不同，却一路挤向 0', {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      p.textAt(p.sx(0) + 6, p.sy(0) - 40, '1/5, 1/6, … 全挤在这一小段里', {
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    } else {
      p.textAt(B_W - 30, 34, '0 是唯一可能的聚点：所有谱点都聚到 0', {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      p.textAt(p.sx(0) + 12, p.sy(0) - 54, '空心的 0 不是特征值：Tx = 0 ⇒ x = 0', {
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    readsB?.zero.set(index === 2 ? '是聚点，不是特征值' : '唯一的聚点');
  };

  // ── 第三节 ──
  let plotC: Plot | null = null;
  let overlayC: HTMLElement | null = null;
  let ctxC: VizContext | null = null;
  let lambda0 = SHIFT_LAMBDA;
  let readsC: {
    norm: ReturnType<typeof readout>;
    nullity: ReturnType<typeof readout>;
    verdict: ReturnType<typeof readout>;
  } | null = null;

  const drawC = (t: number): void => {
    const p = plotC;
    if (!p) return;
    const lambda = lambda0;
    const inv = inverseNorm(DIM, lambda);
    p.clear();
    p.setDomain([0.18, 1.12], [0, NORM_CAP]);
    p.axes({ grid: true, xTicks: 5, yTicks: 5, xLabel: 'λ', yLabel: '‖(λI−T)⁻¹‖' });

    // 每颗谱点处立一条虚线：逆范数的极点
    for (let n = 1; n <= DIM; n += 1) {
      const eigen = 1 / n;
      if (eigen < 0.18 || eigen > 1.12) continue;
      p.segment([eigen, 0], [eigen, NORM_CAP], {
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '5 5',
        opacity: 0.55,
      });
    }

    // 逆范数曲线：在 1/n 处冲顶，其余位置平缓
    p.curve(
      (x) => Math.min(NORM_CAP, inverseNorm(DIM, x)),
      { from: 0.18, to: 1.12, steps: 900, color: 'var(--bm-chart-line)', width: 2.4 },
    );

    // 当前 λ₀
    p.segment([lambda, 0], [lambda, NORM_CAP], {
      color: 'var(--bm-accent)',
      width: 2,
      opacity: 0.75,
    });
    const at = Number.isFinite(inv) ? Math.min(NORM_CAP, inv) : NORM_CAP;
    p.circle(lambda, at, 5.5, {
      fill: 'var(--bm-chart-dot)',
      stroke: 'var(--bm-bg-canvas)',
      width: 2,
    });
    p.textAt(p.sx(lambda) + 10, p.sy(at) - 10, Number.isFinite(inv) ? fmt2(inv) : '∞', {
      size: 12,
      color: 'var(--bm-fg-strong)',
    });

    p.textAt(34, 24, '竖线是谱点：逆范数在 1/n 处不存在', {
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    readsC?.norm.set(Number.isFinite(inv) ? fmt2(inv) : '∞');
    readsC?.nullity.set(String(nullity(DIM, lambda)));
    readsC?.verdict.set(nullity(DIM, lambda) > 0 ? '不可逆（零空间非平凡）' : '可逆');

    // 结论幕：面板让位，图占满
    const concluding = t > ENDS_C[1];
    ctxC?.setPanelColumns(concluding ? 0 : 1);
    if (overlayC) {
      const alpha = concluding ? smoothstep(ENDS_C[1], ENDS_C[1] + 0.06, t) : 0;
      overlayC.style.opacity = String(alpha);
      overlayC.style.visibility = alpha > 0.01 ? 'visible' : 'hidden';
    }
  };

  const buildOverlay = (host: HTMLElement): void => {
    const overlay = document.createElement('div');
    overlay.className = 'kit-overlay';
    overlay.style.opacity = '0';
    overlay.style.visibility = 'hidden';
    const cards: readonly [string, string, string][] = [
      ['紧', '有界集的像落在准紧集里：尾部整体衰减', 'T B \\;\\text{相对紧}'],
      ['谱', '只有 0 与一列挤向 0 的离散特征值', '\\sigma(T)=\\{0\\}\\cup\\{1/n\\}'],
      ['二择一', '要么可逆，要么零空间非平凡 —— 没有中间', '\\lambda_0\\notin\\sigma(T)\\;\\text{或}\\;\\ker(\\lambda_0I-T)\\neq\\{0\\}'],
    ];
    for (const [title, body, formula] of cards) {
      const item = document.createElement('div');
      item.className = 'kit-card';
      const head = document.createElement('h3');
      head.className = 'kit-card__title';
      head.textContent = title;
      const text = document.createElement('p');
      text.className = 'kit-card__body';
      text.textContent = body;
      const formulaEl = document.createElement('div');
      formulaEl.className = 'kit-card__formula';
      formulaEl.textContent = formula;
      item.append(head, text, formulaEl);
      overlay.append(item);
    }
    host.append(overlay);
    overlayC = overlay;
  };

  return lesson(
    {
      title: '单位球的像',
      intro: '取 $T=\\operatorname{diag}(1,1/2,1/3,\\dots)$：每个坐标各自被缩小，越往后越小。',
      seconds: SEC_A,
      captions: [
        '先把单位球里的一批点画出来 —— 它们撑满整个圆盘。',
        '把 $T$ 作用上去：第 $n$ 个坐标除以 $n$，圆盘被压成椭圆。',
        '再看每个坐标的幅度：不超过 $1/n$，尾部整体衰减 —— 这才是「相对紧」。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: A_W,
          height: A_H,
          padding: A_PAD,
          xDomain: [-1.34, 1.34],
          yDomain: [-1.06, 1.06],
        });
        plotA.svg.setAttribute('aria-label', '紧算子把单位球压成椭圆：单位球的像示意图');
        drawA(0);
      },
      mountPanel(host, ctx) {
        const wrap = document.createElement('div');
        wrap.className = 'viz__panel-a';
        wrap.setAttribute('aria-live', 'polite');
        host.append(wrap);

        slider(wrap, {
          label: '截断维数 m',
          min: 2,
          max: DIM,
          step: 1,
          value: dimA,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            dimA = Math.round(value);
            if (ctx.progress < ENDS_A[1]) ctx.setProgress(ENDS_A[1]);
            else ctx.setProgress(ctx.progress);
            drawA(ctx.progress);
          },
        });

        readsA = {
          sup: readout(wrap, { label: '首坐标上确界', value: '1.000（e₁ 取到）' }),
          tail: readout(wrap, { label: '尾部残余界', value: fmt3(tailBound(dimA + 1)) }),
        };
        card(wrap, {
          title: '准紧 ≠ 有界',
          body: '有界集可以有无限维；紧要求它的像能被有限个盒子盖住。这里尾部被 $1/n$ 压平，所以有限秩近似就够。',
          formula: 'T=\\lim_{m\\to\\infty}P_mT,\\qquad \\|(I-P_m)T\\|=\\frac{1}{m+1}',
        });
        hint(wrap, '拖动 m：前 $m$ 个坐标之外的部分，整体都不超过 $1/(m+1)$。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '谱只有 0 与离散特征值',
      intro: '紧算子的谱比一般有界算子干净得多：除了 0，剩下的都是孤立的特征值。',
      seconds: SEC_B,
      captions: [
        '解 $x_n/n=\\lambda x_n$：每个坐标都要满足，答案只能是 $\\lambda=1/n$。',
        '$1/n$ 两两不同，却一路挤向 0 —— 有限维不会出现这种聚集。',
        '0 是唯一的聚点，但它不是特征值：$Tx=0$ 只有 $x=0$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: B_W,
          height: B_H,
          padding: B_PAD,
          xDomain: [-0.06, 1.2],
          yDomain: [-0.72, 0.72],
        });
        plotB.svg.setAttribute('aria-label', '对角算子的谱：1/n 序列逐渐聚集到 0');
        drawB(0);
      },
      mountPanel(host) {
        const wrap = document.createElement('div');
        wrap.className = 'viz__panel-a';
        wrap.setAttribute('aria-live', 'polite');
        host.append(wrap);

        readsB = {
          smallest: readout(wrap, { label: '最小特征值 1/m', value: fmt3(1 / DIM) }),
          zero: readout(wrap, { label: '0 的角色', value: '唯一的聚点' }),
        };
        card(wrap, {
          title: '谱 = 特征值 ∪ {0}',
          body: '紧算子的非零谱点全是孤立特征值，唯一可能的聚点是 0。',
          formula: '\\sigma(T)=\\{0\\}\\cup\\{\\lambda_k\\},\\quad \\lambda_k=\\frac{1}{k}\\to 0',
        });
        hint(wrap, '注意 $0\\in\\sigma(T)$，但 $0\\notin\\sigma_p(T)$ —— 谱不等于特征值。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
    {
      title: 'Fredholm 二择一',
      intro: '把 $\\lambda_0 I-T$ 的逆算子范数画出来：它只在谱点上爆掉。',
      seconds: SEC_C,
      captions: [
        '$\\lambda_0=2/3$：逆范数只有 $6$—— $\\lambda_0 I-T$ 可逆。',
        '把 $\\lambda_0$ 拖到 $1/2$：逆范数冲到无穷，零空间突然多出一维。',
        '二择一：对紧算子，$\\lambda_0 I-T$ 要么可逆、要么零空间非平凡 —— 没有第三种可能。',
      ],
      columns: 1,
      mountFigure(host, ctx) {
        ctxC = ctx;
        plotC = new Plot(host, {
          width: C_W,
          height: C_H,
          padding: C_PAD,
          xDomain: [0.18, 1.12],
          yDomain: [0, NORM_CAP],
        });
        plotC.svg.setAttribute('aria-label', 'λI−T 的逆算子范数：在谱点处发散');
        buildOverlay(host);
        drawC(0);
      },
      mountPanel(host, ctx) {
        ctxC = ctx;
        const wrap = document.createElement('div');
        wrap.className = 'viz__panel-a';
        wrap.setAttribute('aria-live', 'polite');
        host.append(wrap);

        const handle = slider(wrap, {
          label: 'λ₀',
          min: 0.18,
          max: 1.05,
          step: 0.01,
          value: lambda0,
          format: (v) => fmt2(v),
          onInput(value) {
            lambda0 = snapToSpectrum(value);
            handle.set(lambda0);
            if (ctx.progress < ENDS_C[1]) ctx.setProgress(ENDS_C[1]);
            else ctx.setProgress(ctx.progress);
            drawC(ctx.progress);
          },
        });

        readsC = {
          norm: readout(wrap, { label: '‖(λ₀I−T)⁻¹‖', value: fmt2(inverseNorm(DIM, lambda0)) }),
          nullity: readout(wrap, { label: '零空间维数', value: String(nullity(DIM, lambda0)) }),
          verdict: readout(wrap, { label: 'λ₀I−T', value: '可逆' }),
        };
        hint(wrap, '拖到 $1/2$ 附近会被吸住：那一刻 $e_2$ 落进零空间。');
        drawC(0);
      },
      update(t) {
        drawC(t);
      },
    },
  );
}
