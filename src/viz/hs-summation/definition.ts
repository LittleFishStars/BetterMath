/**
 * 数列求和法：裂项相消、错位相减。
 *
 * 两节：
 *   一、拖 N：把 1/[k(k+1)] = 1/k - 1/(k+1) 一项项加起来，
 *       中间的项两两抵消，只剩 1 - 1/(N+1)（无时间轴，交互）。
 *   二、播放三步：错位相减 (2n-1)3^n —— 写出 S_n 与 3S_n、
 *       对齐相减、中间项化成等比和、得到闭式（三幕时间轴）。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { preloadMath, renderMathBlock } from '../math-text';
import { h } from '../svg';
import {
  misalignPartialClosed,
  misalignPartialIter,
  telescopingPartial,
  telescopingRemainder,
  telescopingTerm,
} from './math';

const N_MAX = 12;

export function createViz() {
  // ── 第一节：裂项相消 ─────────────────────────────
  let plotOne: Plot | null = null;
  let N1 = 3;
  let outSum: ReturnType<typeof readout> | null = null;
  let outRem: ReturnType<typeof readout> | null = null;

  const drawOne = (): void => {
    const p = plotOne;
    if (!p) return;
    p.setDomain([0, N_MAX + 1], [0, 1.18]);
    p.clear();
    p.axes({ xLabel: 'k', yLabel: '部分和' });

    // 极限线 y = 1
    p.segment([0, 1], [N_MAX + 1, 1], {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '6 5',
    });
    p.text(N_MAX + 1, 1.03, '极限 1', { size: 12, color: 'var(--bm-fg-muted)', anchor: 'end' });

    // 逐项堆叠：第 k 块高 = 1/[k(k+1)]
    let acc = 0;
    for (let k = 1; k <= N_MAX; k += 1) {
      if (k > N1) break;
      const hk = telescopingTerm(k);
      p.rect(k - 0.62, acc, 1.24, hk, {
        fill: k === N1 ? 'var(--bm-chart-dot)' : 'var(--bm-chart-fill)',
      });
      acc += hk;
    }
    // 剩余 = 1/(N+1)，暖色
    if (1 - acc > 1e-9) {
      p.rect(0, acc, N_MAX + 1, 1 - acc, { fill: 'var(--bm-chart-gap)' });
    }

    p.text(1, 1.1, '1/[k(k+1)] = 1/k − 1/(k+1)，中间项两两抵消', {
      size: 12,
      color: 'var(--bm-fg-muted)',
      anchor: 'start',
    });
    outSum?.set(fmt(telescopingPartial(N1), 4));
    outRem?.set(`1/${N1 + 1} = ${fmt(telescopingRemainder(N1), 4)}`);
  };

  // ── 第二节：错位相减（三幕剧本） ──────────────────
  const SEG = [3.2, 4.0, 3.4];
  const timer = timing(SEG);

  interface LedgerRow {
    el: HTMLElement;
    tex: string;
  }
  let ledger: HTMLElement | null = null;
  const rows: LedgerRow[] = [];
  let outCheck: ReturnType<typeof readout> | null = null;

  const LEDGER: readonly { label: string; tex: string; act: number }[] = [
    { label: '写出 S_n', tex: 'S_n=\\sum_{k=1}^{n}(2k-1)3^k', act: 0 },
    { label: '两边乘 3', tex: '3S_n=\\sum_{k=1}^{n}(2k-1)3^{k+1}', act: 0 },
    { label: '对齐相减', tex: '-2S_n=a_1+\\sum_{k=1}^{n-1}(a_{k+1}-3a_k)-3a_n', act: 1 },
    { label: '中间项化简', tex: 'a_{k+1}-3a_k=2\\cdot3^{k+1}', act: 1 },
    { label: '求和得闭式', tex: 'S_n=3(n-1)3^n+3', act: 2 },
  ];

  const renderLedger = (): void => {
    if (!ledger) return;
    for (const row of rows) row.el.innerHTML = renderMathBlock(row.tex);
    void preloadMath().then(() => {
      for (const row of rows) row.el.innerHTML = renderMathBlock(row.tex);
    });
  };

  const drawLedger = (t: number): void => {
    const { index, local } = phaseOf(t, timer.ends);
    for (let i = 0; i < rows.length; i += 1) {
      const active = LEDGER[i].act <= index;
      const isCurrent = LEDGER[i].act === index;
      const opacity = active ? (isCurrent ? 1 : 0.4 + 0.25 * smoothstep(0, 1, local)) : 0.18;
      rows[i].el.style.opacity = String(opacity);
      rows[i].el.style.transform = isCurrent ? 'translateY(0)' : 'translateY(2px)';
    }
    const n = 3; // 用 n=3 核对闭式
    outCheck?.set(`${fmt(misalignPartialIter(n), 0)} = ${fmt(misalignPartialClosed(n), 0)}`);
  };

  return lesson(
    {
      title: '一、裂项：中间项两两抵消',
      intro: '1/[k(k+1)] 拆成 1/k − 1/(k+1)：前一项的尾巴和后一项的开头相等，正好抵消，只剩两端。',
      captions: ['拖 N：项数再多，也只留下 1 和末尾的 1/(N+1)。'],
      columns: 1,
      mountFigure(host) {
        plotOne = new Plot(host, { width: 720, height: 440 });
        drawOne();
      },
      mountPanel(host) {
        slider(host, {
          label: '加到第 N 项',
          min: 1,
          max: N_MAX,
          step: 1,
          value: N1,
          format: (v) => String(v),
          onInput: (v) => {
            N1 = v;
            drawOne();
          },
        });
        outSum = readout(host, { label: '前 N 项和 = 1 − 1/(N+1)' });
        outRem = readout(host, { label: '剩下的尾巴' });
        hint(host, '裂项的关键是拆成两项之差，让相邻项共享同一个数。');
        drawOne();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
    {
      title: '二、错位相减：乘公比再对齐',
      intro: '对 (2n−1)3ⁿ 这种「等差×等比」，两边乘公比 3 再错位对齐，相减后中间的项会化成等比和。',
      seconds: SEG,
      captions: [
        '写出 S_n，再两边同乘公比 3。',
        '错位对齐相减：中间项 $a_{k+1}-3a_k$ 化成 $2\\cdot3^{k+1}$。',
        '等比和收拢，得到 $S_n = 3(n-1)3^n + 3$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        ledger = h('div', { class: 'sum-ledger', style: 'display:flex;flex-direction:column;gap:12px;padding:4px 0;' });
        for (const spec of LEDGER) {
          const row = h('div', { class: 'sum-ledger__row', style: 'display:flex;align-items:center;gap:12px;padding:10px 16px;border-radius:16px;background:var(--bm-bg-surface);' });
          const label = h('span', { class: 'sum-ledger__label', style: 'flex:0 0 76px;font-size:12px;color:var(--bm-fg-muted);' });
          label.textContent = spec.label;
          const formula = h('div', { class: 'sum-ledger__formula', style: 'flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;font-size:15px;' });
          row.append(label, formula);
          ledger.append(row);
          rows.push({ el: formula, tex: spec.tex });
        }
        host.append(ledger);
        renderLedger();
        drawLedger(0);
      },
      mountPanel(host) {
        outCheck = readout(host, { label: 'n=3 核对：逐项 / 闭式' });
        hint(host, '乘公比错位后，等差部分被消去，只剩一个等比数列。');
        drawLedger(0);
      },
      update(t) {
        drawLedger(t);
      },
    },
  );
}