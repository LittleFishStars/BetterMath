/**
 * 共轭空间与对偶
 *
 * 一句话：连续线性泛函全体构成对偶空间 $X^*$ —— $C[a,b]^*$ 是测度（Riesz 表示），
 * $L^p{}^*$ 是 $L^q$（$1/p+1/q=1$）。本页把「泛函作用在向量上」这个动作做成
 * 可以手算核对的配对，再落到两项具体证据上：Hölder 等号、以及两个在
 * span{1,x} 上完全相同的测度。
 *
 * 第一节（播放，3 幕）ℓ² 上 x = (1, 2, 4)：
 *   ① 泛函 y = (1,1,1) 作用在 x 上：逐分量相乘再求和，得 7；
 *   ② 配对离上界 ‖x‖‖y‖ ≈ 7.94 还差一截 —— 范数乘积只是上限，不总顶得到；
 *   ③ 取 y_i = sgn(x_i)|x_i|^{p−1}：p = 2 时 y = x，比值正好到 1。
 * 第二节（交互）拖 p 与 x：q = p/(p−1)、配对、上界、比值四个读数同源。
 * 第三节（交互，无时间轴）C[0,1] 上两个测度 6t dt 与 δ₀+2δ₁：
 *   在 span{1,x} 上读数处处相同，一换 x² 就分开（1.5 对 2）。
 * 第四节（播放 + 交互）对偶对照表：点一行看配对式；三幕说清「哪几格不是 Lq」。
 */
import { clamp01, fmt, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import type { VizContext } from '../types';
import {
  ATOM_MASSES,
  DUAL_TABLE,
  FAMILIES,
  FUNCTIONALS,
  applyFunctional,
  applyToSquare,
  clampP,
  conjugate,
  densityOf,
  dualPairing,
  familyById,
  holderExtremal,
  holderRatio,
  lineValue,
  lpNorm,
  supNormOnLine,
  type FamilyId,
} from './math';

const PAD = [30, 36, 46, 56] as const;
const W = 580;
const H = 470;
/** 三根分量柱的横轴范围 */
const X_SLOTS = [0, 3] as const;
/** 正值画的高度范围 */
const Y_POS = [0, 8.8] as const;

/** 第一节的固定数据：x = (1, 2, 4) ∈ ℓ²，p = 2 */
const X_MAIN = [1, 2, 4] as const;
const P_MAIN = 2;
const Y_EASY = [1, 1, 1] as const;

/** 幕内进度 → 已经点亮的柱子根数（0..3） */
const litAt = (local: number): number => smoothstep(0.05, 0.8, local) * 3;

/** 一根宽 0.62 的分量柱，第 k 根（k 从 0 起） */
const bar = (
  p: Plot,
  k: number,
  height: number,
  options: Parameters<Plot['rect']>[4] = {},
): void => {
  p.rect(k + 0.19, 0, 0.62, height, options);
};

/** 在柱顶（负值在柱底）标出分量值 */
const barLabel = (p: Plot, k: number, height: number, text: string): void => {
  const below = height < 0;
  p.text(k + 0.5, height + (below ? -0.3 : 0.3), text, {
    anchor: 'middle',
    size: 12,
    color: 'var(--bm-fg-strong)',
  });
};

/** 一层「x 实心柱 + y 虚线柱 + 乘积点」，reveal 是已经点亮几根 */
const drawPair = (p: Plot, x: readonly number[], y: readonly number[], reveal: number): void => {
  for (let i = 0; i < 3; i += 1) {
    const a = clamp01(reveal - i);
    if (a <= 0.01) continue;
    bar(p, i, x[i] * a, { fill: 'var(--bm-chart-fill)', opacity: 0.8 });
    barLabel(p, i, x[i] * a, fmt(x[i], 2));
    p.rect(i + 0.19, 0, 0.62, y[i] * a, {
      fill: 'none',
      stroke: 'var(--bm-chart-outline)',
      strokeWidth: 1.6,
      dash: '5 4',
    });
    p.dot(i + 0.5, x[i] * y[i] * a, { r: 4.5, fill: 'var(--bm-chart-dot)' });
  }
};

export function createDualSpaceViz() {
  /* ── 第一节 ── */
  let plot: Plot | null = null;
  let reads: {
    q: ReturnType<typeof readout>;
    pairing: ReturnType<typeof readout>;
    bound: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
  } | null = null;

  /* ── 第二节 ── */
  let freePlot: Plot | null = null;
  let pFree = 3;
  let famFree: FamilyId = 'repeat';
  let freeReads: {
    q: ReturnType<typeof readout>;
    pairing: ReturnType<typeof readout>;
    bound: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
  } | null = null;

  /* ── 第三节 ── */
  let curvePlot: Plot | null = null;
  let measurePlot: Plot | null = null;
  let measId: 'smooth' | 'dirac' = 'smooth';
  let measReads: {
    sup: ReturnType<typeof readout>;
    action: ReturnType<typeof readout>;
    tv: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
  } | null = null;

  /* ── 第四节 ── */
  let tableList: HTMLElement | null = null;
  let tableRim: SVGGElement | null = null;
  let tableConj: HTMLElement | null = null;
  let tableDetail: HTMLElement | null = null;
  let tableRow = 0;

  /* ═════════════ 第一节 ═════════════ */

  const drawTimed = (phase: Phase): void => {
    const p = plot;
    if (!p) return;
    const { index, local } = phase;

    p.clear();

    /* ① 逐分量相乘再求和 */
    if (index === 0) {
      p.setDomain(X_SLOTS, Y_POS);
      p.axes({ grid: true, xLabel: '分量 i', yLabel: '取值' });
      drawPair(p, X_MAIN, Y_EASY, litAt(local));
      p.text(0.06, 8.5, '实心柱：x = (1, 2, 4)　　虚线柱：y = (1, 1, 1)　　点：逐分量乘积', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      p.text(0.06, 7.7, '⟨y, x⟩ = 1·1 + 1·2 + 1·4 = 7', {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
      reads?.q.set('2');
      reads?.pairing.set('7.000');
      reads?.bound.set(fmt(lpNorm(X_MAIN, P_MAIN) * lpNorm(Y_EASY, P_MAIN), 3));
      reads?.ratio.set(fmt(holderRatio(X_MAIN, Y_EASY, P_MAIN), 3));
      return;
    }

    /* ② 上界看得见，可 y 的位置不对 */
    if (index === 1) {
      p.setDomain(X_SLOTS, Y_POS);
      p.axes({ grid: true, xLabel: '分量 i', yLabel: '取值' });
      drawPair(p, X_MAIN, Y_EASY, 3);
      const pair = dualPairing(Y_EASY, X_MAIN);
      const bound = lpNorm(X_MAIN, P_MAIN) * lpNorm(Y_EASY, P_MAIN);
      p.segment([X_SLOTS[0], bound], [X_SLOTS[1], bound], {
        color: 'var(--bm-chart-gap)',
        width: 1.6,
        dash: '6 5',
      });
      p.text(2.98, bound + 0.22, `上界 ‖x‖₂·‖y‖₂ = ${fmt(bound, 3)}`, {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
      p.segment([X_SLOTS[0], pair], [X_SLOTS[1], pair], {
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '3 4',
      });
      p.text(0.06, 8.5, `配对 ${fmt(pair, 2)}（虚线）离上界 ${fmt(bound, 3)}（暖色虚线）还差一截`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
      p.text(0.06, 7.7, '范数乘积只是上限 —— 顶不顶得到，要看 y 的位置', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      reads?.q.set('2');
      reads?.pairing.set(fmt(pair, 3));
      reads?.bound.set(fmt(bound, 3));
      reads?.ratio.set(fmt(holderRatio(X_MAIN, Y_EASY, P_MAIN), 3));
      return;
    }

    /* ③ 按 p 构造对偶元素：比值顶到 1 */
    p.setDomain(X_SLOTS, Y_POS);
    p.axes({ grid: true, xLabel: '分量 i', yLabel: 'y_i' });
    const w = smoothstep(0.05, 0.75, local);
    const y = holderExtremal(X_MAIN, P_MAIN).map((v) => v * w);
    drawPair(p, X_MAIN, y, 3);
    const pair = dualPairing(y, X_MAIN);
    const bound = lpNorm(X_MAIN, P_MAIN) * lpNorm(y, P_MAIN);
    p.text(0.06, 8.5, 'p = 2 时 y_i = sgn(x_i)·|x_i|^{p−1} = x_i，于是 y = x', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });
    p.text(0.06, 7.7, `⟨y, x⟩ = ${fmt(pair, 2)} = ‖x‖₂·‖y‖₂ = ${fmt(bound, 2)}　—— 比值到 1`, {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-strong)',
    });
    reads?.q.set('2');
    reads?.pairing.set(fmt(pair, 3));
    reads?.bound.set(fmt(bound, 3));
    reads?.ratio.set(fmt(holderRatio(X_MAIN, y, P_MAIN), 3));
  };

  /* ═════════════ 第二节 ═════════════ */

  const drawFree = (): void => {
    const p = freePlot;
    if (!p) return;
    const pk = clampP(pFree);
    const q = conjugate(pk);
    const x = familyById(famFree).x;
    const y = holderExtremal(x, pk);
    const nx = lpNorm(x, pk);
    const nq = lpNorm(y, q);
    const pair = dualPairing(y, x);
    const bound = nx * nq;
    // 两根柱都在左半格，右半格是比值：
    //   x 柱（实心）按自己最大的分量归一，y 柱（虚线）按自己最大的分量归一 ——
    //   两条都相对满格，p 一变就能看出形状怎么变；绝对大小交给右栏读数
    const xMax = Math.max(...x.map(Math.abs), 1e-9);
    const yMax = Math.max(...y.map(Math.abs), 1e-9);

    p.clear();
    p.setDomain([0, 4], [-0.1, 1.62]);
    // 横轴刻度对「分量 1/2/3」没有意义，只画网格与轴，刻度文字关掉
    p.axes({ grid: true, labels: false });
    for (let i = 0; i < 3; i += 1) {
      const hx = (x[i] / xMax) * 0.95;
      const hy = (y[i] / yMax) * 0.95;
      p.rect(i + 0.08, 0, 0.4, hx, { fill: 'var(--bm-chart-fill)', opacity: 0.8 });
      p.rect(i + 0.5, 0, 0.4, hy, {
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        strokeWidth: 1.6,
        dash: '5 4',
      });
      p.text(i + 0.24, hx + 0.06, fmt(x[i], 2), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-strong)',
      });
      p.text(i + 0.7, hy + 0.06, fmt(y[i], 2), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 右半格：配对占上界的比例，就是 Hölder 比
    const ratio = holderRatio(x, y, pk);
    const barL = 3.35;
    const barW = 0.4;
    p.rect(barL, 0, barW, 1, {
      fill: 'var(--bm-bg-surface)',
      stroke: 'var(--bm-chart-outline)',
      strokeWidth: 1,
      rx: 3,
    });
    p.rect(barL, 0, barW, ratio * 1, { fill: 'var(--bm-chart-line)', opacity: 0.85, rx: 3 });
    p.text(barL + barW / 2, 1.16, fmt(ratio, 3), {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });

    // 360 是分量的槽位，474 是比值的槽位（都要落在两根柱中间，别压住柱身）
    p.textAt(96, 404, '分量 1', { size: 11, color: 'var(--bm-fg-muted)' });
    p.textAt(216, 404, '分量 2', { size: 11, color: 'var(--bm-fg-muted)' });
    p.textAt(336, 404, '分量 3', { size: 11, color: 'var(--bm-fg-muted)' });
    p.textAt(474, 404, '配对 / 上界', { size: 11, color: 'var(--bm-fg-muted)' });
    p.text(0.06, 1.5, `实心 x = (${x.map((v) => fmt(v, 2)).join(', ')})，p = ${fmt(pk, 2)}`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });
    p.text(0.06, 1.38, '虚线 y_i = sgn(x_i)·|x_i|^{p−1}；两种柱各按自己的峰值归一', {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    freeReads?.q.set(Number.isFinite(q) ? fmt(q, 3) : '∞');
    freeReads?.pairing.set(fmt(pair, 3));
    freeReads?.bound.set(fmt(bound, 3));
    freeReads?.ratio.set(fmt(ratio, 3));
  };

  /* ═════════════ 第三节 ═════════════ */

  const drawRiesz = (): void => {
    const curve = curvePlot;
    const meas = measurePlot;
    if (!curve || !meas) return;
    const f = FUNCTIONALS.find((item) => item.id === measId) ?? FUNCTIONALS[0];
    // 检验函数 f(t) = 1 + ½t：在 span{1, x} 里，两个测度给出同一个数
    const c0 = 1;
    const c1 = 0.5;
    const action = applyFunctional(f, c0, c1);

    curve.clear();
    curve.setDomain([0, 1], [0, 1.7]);
    curve.axes({ grid: true, xLabel: 't' });
    curve.curve((t) => lineValue(c0, c1, t), {
      from: 0,
      to: 1,
      color: 'var(--bm-chart-line)',
      width: 2.6,
    });
    curve.dot(0, c0, { r: 4, fill: 'var(--bm-chart-dot)', label: 'f(0)=1', labelAt: 'right' });
    curve.dot(1, c0 + c1, {
      r: 4,
      fill: 'var(--bm-chart-dot)',
      label: 'f(1)=1.5',
      labelAt: 'left',
    });
    curve.text(0.04, 1.78, '检验函数 f = 1 + ½t，‖f‖∞ = 1.5', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    meas.clear();
    meas.setDomain([0, 1], [0, 7]);
    meas.axes({ grid: true, xLabel: 't' });
    if (f.id === 'smooth') {
      meas.area((t) => densityOf(f, t), {
        from: 0,
        to: 1,
        fill: 'var(--bm-chart-area)',
        opacity: 0.75,
      });
      meas.curve((t) => densityOf(f, t), {
        from: 0,
        to: 1,
        color: 'var(--bm-chart-line)',
        width: 2.4,
      });
      meas.text(0.04, 6.5, 'μ(dt) = 6t dt：绝对连续', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      meas.text(0.04, 5.75, '∫₀¹ 6t·f(t)dt = 3·1 + 2·½ = 4', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    } else {
      meas.segment([0, 0], [1, 0], { color: 'var(--bm-chart-outline)', width: 1.4 });
      // 两个点质量：t=0 处 3，t=1 处 2。贴边的柱子画细一点，别被裁掉
      for (const atom of ATOM_MASSES) {
        const x = atom.at === 0 ? 0.006 : atom.at - 0.006;
        meas.rect(x, 0, atom.at === 0 ? 0.012 : 0.012, atom.mass, {
          fill: 'var(--bm-chart-line)',
          opacity: 0.92,
          rx: 0,
        });
        meas.dot(atom.at, atom.mass, { r: 5, fill: 'var(--bm-chart-dot)' });
        meas.text(atom.at === 0 ? 0.04 : atom.at - 0.04, atom.mass + 0.35, `质量 ${atom.mass}`, {
          anchor: atom.at === 0 ? 'start' : 'end',
          size: 12,
          color: 'var(--bm-fg-strong)',
        });
      }
      meas.text(0.04, 6.5, 'μ = δ₀ + 2δ₁：奇异，全压在两个点上', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      meas.text(0.04, 5.75, 'μ(f) = f(0) + 2·f(1) = 1 + 2·1.5 = 4', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    measReads?.sup.set(fmt(supNormOnLine(c0, c1), 3));
    measReads?.action.set(fmt(action, 3));
    measReads?.tv.set(fmt(f.totalVariation, 3));
    // 同一个测度作用在 x² 上 —— 这里两个测度第一次分道扬镳：1.5 对 2
    measReads?.ratio.set(fmt(applyToSquare(f), 2));
  };

  /* ═════════════ 第四节 ═════════════ */

  const renderTable = (row: number): void => {
    if (!tableList) return;
    tableRow = row;
    const buttons = Array.from(tableList.querySelectorAll<HTMLButtonElement>('.dual-row'));
    buttons.forEach((button, i) => {
      button.classList.toggle('is-on', i === row);
      button.setAttribute('aria-pressed', String(i === row));
    });
    const data = DUAL_TABLE[row];
    if (!data) return;
    if (tableConj) {
      tableConj.innerHTML = renderMathBlock(`${data.space}^{*}\\;=\\;${data.dual}`);
      // KaTeX 是异步到的：到货后再补一次，否则首帧是等宽原文
      void preloadMath().then(() => {
        if (tableConj) tableConj.innerHTML = renderMathBlock(`${data.space}^{*}\\;=\\;${data.dual}`);
      });
    }
    if (tableDetail) {
      tableDetail.replaceChildren();
      card(tableDetail, { title: '配对式', formula: data.pairingTex, body: data.note });
      if (data.space === '\\ell^1') {
        hint(
          tableDetail,
          'ℓ¹ 的单位球不是严格凸的：Hölder 等号在很多点上都能取到，这就是「对偶过大」的来源。',
        );
      }
      if (data.space === 'L^\\infty') {
        hint(
          tableDetail,
          '$L^\\infty$ 的对偶严格包含 $L^1$ —— 多出来的正是奇异测度那一块 —— 本页第三节的两个测度就是它的两个典型。',
        );
      }
      if (data.space === 'C[a,b]') {
        hint(tableDetail, '这正是本页第三节：一个测度 ↔ 一个连续泛函，反过来也成立。');
      }
    }
    if (tableRim) {
      const y = 34 + row * 51;
      tableRim.replaceChildren(
        el('rect', { x: 4, y, width: 452, height: 46, rx: 14, fill: 'var(--bm-brand-a12)' }),
      );
    }
  };

  return lesson(
    /* ───────────── 第一节 ───────────── */
    {
      title: '泛函怎么「吃」一个向量',
      intro:
        '对偶空间 $X^*$ 里全是连续线性泛函：它们把 $X$ 中的向量变成一个数。在 $\\ell^p$ 的有限维截面里，这个动作就是一次配对。',
      seconds: [2.8, 3.4, 3.6],
      captions: [
        '泛函 $y=(1,1,1)$ 作用在 $x=(1,2,4)$ 上：逐分量相乘再求和，得 $7$。',
        '$7$ 离上界 $\\|x\\|_2\\|y\\|_2\\approx 7.94$ 还差一截 —— 范数乘积是上限，不总能顶到。',
        '取 $y_i=\\operatorname{sgn}(x_i)|x_i|^{p-1}$：$p=2$ 时 $y=x$，比值正好到 $1$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: X_SLOTS,
          yDomain: Y_POS,
        });
        drawTimed({ index: 0, local: 0 });
      },
      mountPanel(host) {
        const live = document.createElement('div');
        live.className = 'dual-live';
        live.setAttribute('aria-live', 'polite');
        host.append(live);

        card(live, {
          title: 'Hölder 不等式',
          body: '配对永远被两个范数的乘积压住；等号能不能取到，看出的是什么元素。',
          formula: '|\\langle y,x\\rangle|\\le\\|x\\|_p\\,\\|y\\|_q,\\quad \\tfrac1p+\\tfrac1q=1',
        });
        reads = {
          q: readout(live, { label: '共轭指数 q（这里 p = 2）', value: '2' }),
          pairing: readout(live, { label: '配对 ⟨y, x⟩', value: '7.000' }),
          bound: readout(live, { label: '上界 ‖x‖₂·‖y‖₂', value: '7.937' }),
          ratio: readout(live, { label: 'Hölder 比（= 1 即等号）', value: '0.882' }),
        };
        hint(live, '$p=2$ 时 $\\ell^2$ 的对偶是它自己，所以这个例子里 $q$ 也是 $2$。');
        drawTimed({ index: 0, local: 0 });
      },
      update(_t, phase) {
        drawTimed(phase);
      },
    },

    /* ───────────── 第二节 ───────────── */
    {
      title: '换成别的 p：ℓ^p 的对偶是 ℓ^q',
      intro:
        '拖 $p$ 看 $q=p/(p-1)$ 怎么走，再换一组 $x$。按 $y_i=\\operatorname{sgn}(x_i)|x_i|^{p-1}$ 构造的 $y$，对任何 $p$ 都把 Hölder 比顶到 $1$。',
      seconds: [],
      captions: [
        '拖 $p$：$q=p/(p-1)$ 从 $\\infty$ 降到 $1$；这一族 $y$ 让比值恒为 $1$ —— 对偶范数就是 $p$ 范数。',
      ],
      columns: 1,
      mountFigure(host) {
        freePlot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [0, 4],
          yDomain: [-0.12, 1.62],
        });
        drawFree();
      },
      mountPanel(host) {
        const live = document.createElement('div');
        live.className = 'dual-live';
        live.setAttribute('aria-live', 'polite');
        host.append(live);

        slider(live, {
          label: 'p（1 ≤ p ≤ 6）',
          min: 1,
          max: 6,
          step: 0.05,
          value: pFree,
          format: (v) => fmt(v, 2),
          onInput(value) {
            pFree = clampP(value);
            drawFree();
          },
        });
        slider(live, {
          label: 'x 取哪一组',
          min: 0,
          max: FAMILIES.length - 1,
          step: 1,
          value: FAMILIES.findIndex((f) => f.id === famFree),
          format: (v) => FAMILIES[Math.round(v)]?.label ?? '',
          onInput(value) {
            famFree = FAMILIES[Math.round(value)]?.id ?? 'repeat';
            drawFree();
          },
        });
        freeReads = {
          q: readout(live, { label: '共轭指数 q', value: '1.5' }),
          pairing: readout(live, { label: '配对 ⟨y, x⟩', value: '0' }),
          bound: readout(live, { label: '上界 ‖x‖p·‖y‖q', value: '0' }),
          ratio: readout(live, { label: 'Hölder 比', value: '1' }),
        };
        hint(
          live,
          '$p=1$ 时 $q=\\infty$，$y=\\operatorname{sgn}(x)$ —— 这正是 $\\ell^1$ 的对偶是 $\\ell^\\infty$；$p=2$ 时 $q=2$，对偶回到自己。',
        );
        drawFree();
      },
    },

    /* ───────────── 第三节 ───────────── */
    {
      title: 'C[0,1] 的对偶：测度',
      intro:
        '函数空间里配对是一次积分。Riesz 表示说：每个连续线性泛函都是「对某个测度积分」。可测度不止绝对连续的那一种。',
      seconds: [],
      captions: [
        '两个测度在 $1$ 与 $x$ 上读数相同；一换成 $x^2$，$6t\\,dt$ 给 $1.5$，$3\\delta_0+2\\delta_1$ 给 $2$。',
      ],
      columns: 2,
      mountFigure(host) {
        // 两幅图上下叠：并排会把每个 430 宽的画布压到半幅，刻度就读不清了
        const stack = document.createElement('div');
        stack.className = 'dual-stack';
        const left = document.createElement('div');
        left.className = 'dual-stack__cell';
        const right = document.createElement('div');
        right.className = 'dual-stack__cell';
        stack.append(left, right);
        host.append(stack);

        curvePlot = new Plot(left, {
          width: 520,
          height: 290,
          padding: [26, 34, 48, 62],
          xDomain: [0, 1],
          yDomain: [0, 1.9],
        });
        measurePlot = new Plot(right, {
          width: 520,
          height: 290,
          padding: [26, 34, 48, 62],
          xDomain: [0, 1],
          yDomain: [0, 7],
        });
        drawRiesz();
      },
      mountPanel(host, ctx: VizContext) {
        const left = document.createElement('div');
        const right = document.createElement('div');
        host.append(left, right);
        ctx.setPanelColumns(2);

        slider(left, {
          label: 'Riesz 表示里选哪个测度',
          min: 0,
          max: FUNCTIONALS.length - 1,
          step: 1,
          value: 0,
          format: (v) => FUNCTIONALS[Math.round(v)]?.label ?? '',
          onInput(value) {
            measId = FUNCTIONALS[Math.round(value)]?.id ?? 'smooth';
            drawRiesz();
          },
        });
        measReads = {
          sup: readout(left, { label: '‖f‖∞', value: '1.5' }),
          action: readout(left, { label: 'μ(f)', value: '4' }),
          tv: readout(left, { label: '‖μ‖ 全变差（= ‖F‖）', value: '6' }),
          ratio: readout(left, { label: '同一个 μ 作用在 x² 上', value: '1.5' }),
        };

        card(right, {
          title: '两个测度，同一个二维截面',
          body: '在 span{1, x} 上读数完全一样；出了这个二维截面就分开。',
          formula: 'F(f)=\\int_0^1 f\\,d\\mu,\\qquad \\|F\\|=\\|\\mu\\|_{\\mathrm{TV}}',
        });
        hint(
          right,
          '右图画的是测度本身：$6t\\,dt$ 有密度，$\\delta_0+2\\delta_1$ 全压在两点。全变差 $6$ 与 $3$ 不同 —— 范数在这里把它们分开；而 $x^2$ 上的读数 $1.5$ 与 $2$ 就是它们不是同一个测度的证据。',
        );
        drawRiesz();
      },
    },

    /* ───────────── 第四节 ───────────── */
    {
      title: '对偶对照表',
      intro:
        '哪些空间对偶回自己、哪些不是。点表里一行，右边写出配对式 —— 对照表不是背下来的，每一格都有一条具体算式。',
      seconds: [2.2, 3.2, 3.6],
      captions: [
        '$c_0^*=\\ell^1$、$\\ell^1{}^*=\\ell^\\infty$：越往「小」的空间，对偶越大。',
        '$1<p<\\infty$ 时 $\\ell^p{}^{*}=\\ell^q$，$L^p$ 也一样 —— 但 $p=1$ 要换成员：$L^1{}^*=L^\\infty$。',
        '$C[a,b]$ 的对偶是测度，$L^\\infty$ 的对偶比 $L^1$ 大 —— 两处「不是 $L^q$」的地方。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot kit-plot dual-table-svg',
          viewBox: '0 0 476 456',
          role: 'img',
          'aria-label': '常见空间与其对偶空间的对照表：c₀、ℓ¹、ℓᵖ、ℓ²、Lᵖ、L^∞、C[a,b]、希尔伯特空间',
        });
        const rim = el('g', {});
        const body = el('g', {});
        svg.append(rim, body);
        host.append(svg);
        tableRim = rim;

        const colX = 28;
        const colDual = 214;
        const label = (x: number, y: number, text: string, style: 'head' | 'row'): SVGTextElement => {
          const node = el('text', {
            x,
            y,
            'font-size': style === 'head' ? 12 : 14,
            fill: style === 'head' ? 'var(--bm-fg-muted)' : 'var(--bm-fg-strong)',
            class: style === 'head' ? 'kit-plot__text' : 'kit-plot__label',
          });
          // Unicode 没有「上标 q」字形：^q 用 tspan 位移画上标（同 riemann 的做法）
          const parts = text.split('^');
          node.textContent = parts[0] ?? '';
          for (let k = 1; k < parts.length; k += 1) {
            const sup = el('tspan', { dy: '-4.5', 'font-size': '0.72em' });
            sup.textContent = parts[k] ?? '';
            node.append(sup);
          }
          return node;
        };
        body.append(label(colX, 20, '空间 X', 'head'), label(colDual, 20, '对偶 X*', 'head'));

        const rows: ReadonlyArray<readonly [string, string]> = [
          ['c₀', 'ℓ¹'],
          ['ℓ¹', 'ℓ^∞'],
          ['ℓᵖ（1 < p < ∞）', 'ℓ^q'],
          ['ℓ²', 'ℓ²'],
          ['Lᵖ[a,b]（1 ≤ p < ∞）', 'L^q[a,b]'],
          ['L^∞', '⊋ L¹（比它大）'],
          ['C[a,b]', '测度 M[a,b]'],
          ['希尔伯特空间 H', 'H'],
        ];
        rows.forEach(([left, right], i) => {
          const y = 34 + i * 51;
          body.append(
            el('rect', { x: 4, y, width: 452, height: 46, rx: 14, fill: 'var(--bm-bg-surface)' }),
            label(colX, y + 29, left, 'row'),
            label(colDual, y + 29, right, 'row'),
          );
        });

        renderTable(0);
      },
      mountPanel(host, ctx: VizContext) {
        const live = document.createElement('div');
        live.className = 'dual-live';
        live.setAttribute('aria-live', 'polite');
        host.append(live);

        const list = document.createElement('div');
        list.className = 'dual-rows';
        list.setAttribute('role', 'group');
        list.setAttribute('aria-label', '选择一个空间，查看它的对偶与配对式');
        DUAL_TABLE.forEach((row, index) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'dual-row';
          button.setAttribute('aria-pressed', String(index === 0));
          button.innerHTML = renderMathText(`$${row.space}\\;\\to\\;${row.dual}$`);
          button.addEventListener('click', () => {
            renderTable(index);
            // 表在第四节：还没播到就把进度推过去，别让人对着还没出现的表点
            if (ctx.progress < 0.72) ctx.setProgress(0.74);
          });
          list.append(button);
        });
        live.append(list);
        // KaTeX 稍后才到货：挂载时先显示等宽原文，到货后整列补渲染一次
        void preloadMath().then(() => {
          const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>('.dual-row'));
          buttons.forEach((button, index) => {
            const row = DUAL_TABLE[index];
            if (row) button.innerHTML = renderMathText(`$${row.space}\\;\\to\\;${row.dual}$`);
          });
        });
        tableList = list;

        tableConj = document.createElement('div');
        tableConj.className = 'dual-conj';
        live.append(tableConj);

        tableDetail = document.createElement('div');
        tableDetail.className = 'dual-detail';
        live.append(tableDetail);

        hint(
          live,
          '两条常被记错的边界：$\\ell^1{}^{*}\\ne\\ell^1$（是 $\\ell^\\infty$），$L^\\infty{}^{*}\\ne L^1$。',
        );
        renderTable(tableRow);
      },
      update(t, phase) {
        const rows = tableList ? Array.from(tableList.querySelectorAll<HTMLElement>('.dual-row')) : [];
        rows.forEach((row, i) => {
          const start = 0.02 + i * 0.045;
          row.style.opacity = String(0.4 + 0.6 * smoothstep(start, start + 0.3, t));
        });
        // 第三幕把「不是 Lq」的三行标出来
        const finals = new Set([1, 5, 6]);
        rows.forEach((row, i) => {
          row.classList.toggle('is-final', phase.index >= 2 && finals.has(i));
        });
      },
    },
  );
}
