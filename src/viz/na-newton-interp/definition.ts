/**
 * Newton 插值与差商
 *
 * 一句话：差商是差商的差商；从表里取第一列，逐项乘上 $x-x_i$ 就拼出多项式。
 *
 * 第一节（4 幕）：节点与 $f(x)=\\mathrm{e}^x$ 的点值 → 一阶差商（相邻斜率）
 *                 → 差商表逐行递推 → 取首列拼出 $P(x)$ 穿过所有节点。
 * 第二节（3 幕）：滑杆拖考察点，逐项累加看每一项的贡献，
 *                 并确认加满 n+1 项后与 Lagrange 形式同一条曲线。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot, type Point } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  dividedDifferenceTable,
  newtonCoefficients,
  newtonSamples,
  termValues,
} from './math';
const XS = [0, 1, 2, 3];
const YS = [1, Math.E, Math.E ** 2, Math.E ** 3];

const FROM = -0.6;
const TO = 3.6;
const F_MAX = Math.E ** 3.6;

const SECONDS_1 = [2.6, 3.6, 4.0, 3.4];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const SECONDS_2 = [3.0, 3.6, 3.0];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

/** 差商表用哪种颜色逐行区分：只看蓝色深浅 */
const ROW_COLORS = [
  'var(--bm-chart-outline)',
  'var(--bm-chart-area)',
  'var(--bm-chart-fill)',
  'var(--bm-accent)',
];

export function createViz() {
  // ── 第一节：差商表 ──────────────────────────────────────
  let plotA: Plot | null = null;
  let tableBox: HTMLElement | null = null;
  let readDD: ReturnType<typeof readout> | null = null;
  let readTerm: ReturnType<typeof readout> | null = null;

  // 差商表的每一行画成竖向条，行越高阶越高
  const drawTable = (host: HTMLElement, upto: number): void => {
    host.replaceChildren();
    const table = dividedDifferenceTable(XS, YS);
    const maxAbs = Math.max(...table.flat().map((v) => Math.abs(v)), 1);
    const rowH = 34;
    const barW = 46;
    const n = table.length;

    for (let k = 0; k < Math.min(upto, n) && k < table.length; k += 1) {
      const label = document.createElement('div');
      label.className = 'na-newton__row';
      label.style.display = 'flex';
      label.style.alignItems = 'center';
      label.style.gap = '8px';
      label.style.justifyContent = 'center';

      const head = document.createElement('span');
      head.className = 'na-newton__k';
      head.textContent = `k = ${k}`;
      head.style.width = '54px';
      label.append(head);

      for (let i = 0; i < table[k].length; i += 1) {
        const value = table[k][i];
        const valueEl = document.createElement('span');
        valueEl.className = 'na-newton__cell';
        valueEl.style.minWidth = `${barW}px`;
        valueEl.style.textAlign = 'center';
        // 条高代表差商的绝对大小，颜色只用蓝的深浅
        const bar = document.createElement('span');
        bar.className = 'na-newton__bar';
        bar.style.display = 'block';
        bar.style.height = `${(Math.abs(value) / maxAbs) * rowH + 4}px`;
        bar.style.background = ROW_COLORS[k % ROW_COLORS.length];
        bar.style.opacity = k === 0 ? '0.35' : '0.9';

        const textEl = document.createElement('span');
        textEl.className = 'na-newton__txt';
        textEl.textContent = value.toExponential(1);

        valueEl.replaceChildren(bar, textEl);
        label.append(valueEl);
      }
      host.append(label);
    }
  };

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_1);

    // 每一幕露出的差商行数
    const rows = index === 0 ? 1 : index === 1 ? 2 : index === 2 ? 3 : 4;
    const reveal = smoothstep(0.06, 0.9, local);
    const showPoly = index >= 3 ? smoothstep(0.1, 0.9, local) : 0;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    const f = (v: number): number => Math.E ** v;
    plot.curve(f, { from: FROM, to: TO, color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 5', opacity: 0.75 });

    if (showPoly > 0.02) {
      plot.curve(newtonSamples(XS, YS, FROM, TO, 180) as Point[], {
        color: 'var(--bm-chart-line)',
        width: 3.4,
        opacity: showPoly,
      });
    }

    for (let i = 0; i < XS.length; i += 1) {
      plot.dot(XS[i], YS[i], {
        r: 5,
        fill: 'var(--bm-chart-dot)',
        opacity: reveal,
      });
    }

    // 一阶差商的几何意义：相邻两点的斜率，画成连接段
    if (rows >= 2) {
      const a = index === 1 ? reveal : 1;
      for (let i = 0; i < XS.length - 1; i += 1) {
        plot.segment([XS[i], YS[i]], [XS[i + 1], YS[i + 1]], {
          color: 'var(--bm-chart-divider)',
          width: 1.4,
          dash: '4 4',
          opacity: a * 0.8,
        });
      }
    }

    if (tableBox) drawTable(tableBox, rows);
    readDD?.set(`k ≤ ${Math.max(0, rows - 1)}`);
    readTerm?.set(showPoly > 0.02 ? `${newtonCoefficients(XS, YS).length}` : '—');
  };

  // ── 第二节：逐项累加 ────────────────────────────────────
  let plotB: Plot | null = null;
  let userX = 1.5;
  let readXB: ReturnType<typeof readout> | null = null;
  let readTerms: ReturnType<typeof readout> | null = null;
  let readVal: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_2);

    const terms = termValues(XS, YS, userX);
    const acc = terms.reduce((s, v) => s + v, 0);
    const showLine = smoothstep(0.08, 0.9, index === 0 ? local : 1);
    const shown = index === 0 ? Math.max(1, Math.ceil(showLine * terms.length)) : terms.length;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    plot.curve((v: number) => Math.E ** v, { from: FROM, to: TO, color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 5', opacity: 0.75 });

    // 逐项累加：画到第 k 项的多项式
    for (let k = 1; k <= shown; k += 1) {
      const partial: Point[] = [];
      for (let s = 0; s <= 140; s += 1) {
        const v = FROM + ((TO - FROM) * s) / 140;
        let sum = terms[0];
        let product = 1;
        for (let m = 1; m < k && m < terms.length; m += 1) {
          product *= v - XS[m - 1];
          sum += terms[m];
        }
        partial.push([v, sum]);
      }
      const isLast = k === shown;
      plot.curve(partial, {
        color: isLast ? 'var(--bm-chart-line)' : 'var(--bm-chart-area)',
        width: isLast ? 3.4 : 2,
        opacity: isLast ? 1 : 0.6,
      });
    }

    for (let i = 0; i < XS.length; i += 1) {
      plot.dot(XS[i], YS[i], { r: 4.5, fill: 'var(--bm-chart-dot)', opacity: showLine });
    }
    plot.dot(userX, acc, { r: 5, fill: 'var(--bm-chart-line)' });

    readXB?.set(fmt(userX, 2));
    readTerms?.set(`${shown}`);
    readVal?.set(fmt(acc, 4));
  };

  return lesson(
    {
      title: '差商表',
      intro: '差商是差商的差商：一阶是相邻斜率，高阶是上一行的差商的差商。',
      seconds: SECONDS_1,
      captions: [
        '取 $f(x)=\mathrm{e}^x$ 的 4 个点值，先摆好零阶差商。',
        '一阶差商就是相邻两点的斜率 $f[x_i,x_{i+1}]$。',
        '逐行递推，行数每加一，差商阶数加一。',
        '取首列 $f[x_0..x_k]$，逐项乘 $(x-x_i)$ 拼出 $P(x)$。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        const wrap = document.createElement('div');
        wrap.className = 'na-newton__figure';
        plotA = new Plot(wrap, {
          width: 700,
          height: 300,
          xDomain: [FROM, TO],
          yDomain: [0, F_MAX * 1.08],
          padding: [24, 30, 44, 54],
          tickCount: 5,
        });
        tableBox = document.createElement('div');
        tableBox.className = 'na-newton__table';
        wrap.append(tableBox);
        host.append(wrap);
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '差商递推',
          body: '$f[x_i,\\dots,x_{i+k}]=\dfrac{f[x_{i+1},\dots,x_{i+k}]-f[x_i,\dots,x_{i+k-1}]}{x_{i+k}-x_i}$，阶数每升一，再做一次差。',
          formula: 'P(x)=f[x_0]+f[x_0,x_1](x-x_0)+\dots+f[x_0..x_n]\prod_{i<n}(x-x_i)',
        });
        readDD = readout(host, { label: '差商阶数', value: '—' });
        readTerm = readout(host, { label: '多项式项数', value: '—' });
        hint(host, '表里 k 越大的行，对应多项式里次数更高的项。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '逐项累加',
      captions: [
        '拖动考察点 $x$，看第 $k$ 项的增量 $\\Delta_k$ 有多大。',
        '前一项不够准确时，加上高阶项继续逼近 $f(x)$。',
        '加满 $n+1$ 项，Newton 式与 Lagrange 式给出同一条曲线。',
      ],
      seconds: SECONDS_2,
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 700,
          height: 400,
          xDomain: [FROM, TO],
          yDomain: [0, F_MAX * 1.08],
          padding: [26, 30, 56, 54],
          tickCount: 5,
        });
        drawB(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '增量式求值',
          body: '记 $\\Delta_k=f[x_0..x_k]\\prod_{i<k}(x-x_i)$，则 $P(x)=\sum\\Delta_k$。$n$ 次多项式由 $n+1$ 个节点确定。',
          formula: '\\Delta_k=f[x_0,\\dots,x_k]\\prod_{i=0}^{k-1}(x-x_i)',
        });
        slider(host, {
          label: '考察点 x',
          min: FROM,
          max: TO,
          step: 0.05,
          value: userX,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userX = value;
            drawB(0);
            if (ctx.progress < ENDS_2[1] - 1e-9) ctx.setProgress(ENDS_2[1]);
            else ctx.setProgress(ctx.progress);
          },
        });
        readXB = readout(host, { label: '考察点 x', value: '1.50' });
        readTerms = readout(host, { label: '已加项数', value: '—' });
        readVal = readout(host, { label: 'P(x)', value: '—' });
        hint(host, '项数不够时曲线还是「低阶的」，加满后与 $f(x)$ 贴合。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
