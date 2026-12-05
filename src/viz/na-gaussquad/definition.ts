/**
 * Gauss 求积：代数精度
 *
 * 一句话：节点取 Legendre 多项式的根，n 点 Gauss 对 2n−1 次多项式精确。
 *
 * 一节 3 幕：
 *   0 节点 —— 2 点 Gauss 的节点 $\pm1/\sqrt3$、权重各 $1$，对 $x^3$ 精确
 *   1 精度 —— 阶梯图：$m\le 2n-1$ 精确（蓝），$m>2n-1$ 不精确（暖）
 *   2 动手 —— 滑杆选 $n$：看代数精度 $2n-1$，$x^{2n}$ 恰好越界
 *
 * 用户可拖动：右栏滑杆选点数 n，阶梯图、节点、读数一起跟着变（8.3）。
 *
 * 图有两套坐标：幕 0、2 用「x 轴上的节点图」，幕 1 用「次数阶梯图」。
 * 两套 SVG 同时挂在宿主里，按幕用 display 切换（不用宽度 0，见 AGENTS 10.11）。
 */
import { fmt, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { algebraicDegree, exactMonomial, gaussIntegral, gaussLegendre } from './math';

const SECONDS = [3.0, 4.2, 4.0];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 用户从滑杆选定的点数，第 1、2 幕用它（8.3：图形与滑杆同源） */
let userN = 2;

/** 阶梯图覆盖的最高次数 */
const M_MAX = 11;

export function createViz() {
  let plotA: Plot | null = null;
  let plotB: Plot | null = null;
  let lastT = 0;
  let readN: ReturnType<typeof readout> | null = null;
  let readOk: ReturnType<typeof readout> | null = null;
  let readBad: ReturnType<typeof readout> | null = null;

  // ── 幕 0 / 2：节点图 ──────────────────────────────────
  const drawA = (index: number): void => {
    const p = plotA;
    if (!p) return;
    const n = index === 0 ? 2 : userN;
    const nodes = gaussLegendre(n);

    p.clear();
    p.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 幕 0：画出 x³ 与它的积分（正负面积相消）
    if (index === 0) {
      p.curve((x: number) => x ** 3, { from: -1, to: 1, color: 'var(--bm-chart-line)', width: 2.8 });
      p.area((x: number) => x ** 3, { baseline: 0, fill: 'var(--bm-chart-fill)', opacity: 0.3 });
      p.segment([-1, 0], [1, 0], { color: 'var(--bm-chart-axis)', width: 1.2 });
      p.text(0, 1.18, '$\int_{-1}^{1}x^3\\,dx=0$', {
        anchor: 'middle',
        size: 15,
        color: 'var(--bm-accent)',
      });
    }

    // 节点与权重
    const maxW = Math.max(...nodes.map((nd) => nd.w));
    for (const nd of nodes) {
      const y = index === 0 ? (nd.x ** 3) : 0.12;
      p.dot(nd.x, y, { r: 6, fill: 'var(--bm-chart-dot)', stroke: 'var(--bm-accent)' });
      p.text(nd.x, index === 0 ? y + 0.34 : 0.3, `$w=${fmt(nd.w, 3)}$`, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }
    if (index === 0) {
      // 权重最大值的参考线
      p.segment([-1, maxW * 0.18 + 0.3], [1, maxW * 0.18 + 0.3], {
        color: 'var(--bm-chart-tick)',
        width: 0.8,
        dash: '4 4',
        opacity: 0.5,
      });
    }

    p.textAt(p.width - 34, 30, `${n} 点 Gauss，节点 ${n} 个`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-accent)',
    });

    if (index === 0) {
      const g = gaussIntegral(nodes, (x: number) => x ** 3);
      readOk?.set(`$x^3$：Gauss ${fmt(g, 6)} = 精确 ${fmt(exactMonomial(3), 6)}`);
    } else {
      const d = algebraicDegree(n);
      const gOk = gaussIntegral(nodes, (x: number) => x ** d);
      readOk?.set(`$x^{${d}}$：Gauss ${fmt(gOk, 6)} = 精确 ${fmt(exactMonomial(d), 6)}`);
      const gBad = gaussIntegral(nodes, (x: number) => x ** (d + 1));
      readBad?.set(`$x^{${d + 1}}$：Gauss ${fmt(gBad, 6)} ≠ 精确 ${fmt(exactMonomial(d + 1), 6)}`);
    }
  };

  // ── 幕 1：次数阶梯图 ──────────────────────────────────
  const drawB = (t: number, index: number): void => {
    const p = plotB;
    if (!p) return;
    const n = userN;
    const d = algebraicDegree(n);
    const local = phaseOf(t, ENDS).local;
    const reveal = index === 1 ? Math.ceil(local * (M_MAX + 1) - 0.0001) : M_MAX + 1;

    p.clear();
    p.axes({ grid: false, xLabel: '次数 $m$', yLabel: '' });

    const y0 = p.yRange[0];
    const yTop = p.yRange[1] - 0.28;

    // 每个次数一根竖条
    for (let m = 0; m <= M_MAX; m += 1) {
      if (m >= reveal) continue;
      const exact = m <= d;
      p.rect(m, 0, 0.82, 1, {
        fill: exact ? 'var(--bm-chart-fill)' : 'var(--bm-chart-gap)',
        opacity: exact ? 0.9 : 0.55,
      });
      if (exact) {
        p.text(m, 1.32, String(m), { anchor: 'middle', size: 11, color: 'var(--bm-fg-muted)' });
      }
    }

    // 分界线：m = 2n−1（精确）与 m = 2n（不精确）
    const bx = Math.min(d, M_MAX);
    if (bx >= 0) {
      p.segment([bx + 0.5, y0], [bx + 0.5, yTop], {
        color: 'var(--bm-chart-divider)',
        width: 1.4,
        dash: '5 4',
        opacity: 0.85,
      });
      p.text(bx + 0.62, yTop * 0.5, `$2n-1=${d}$`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-accent)',
      });
    }
    const nx = Math.min(d + 1, M_MAX);
    if (nx <= M_MAX && nx > 0) {
      p.text(nx, 1.62, '越界', { anchor: 'middle', size: 11, color: 'var(--bm-status-warning)' });
    }

    p.textAt(p.width - 34, 30, `${n} 点 Gauss：$m\\le ${d}$ 精确`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-accent)',
    });
  };

  const draw = (t: number): void => {
    lastT = t;
    const { index } = phaseOf(t, ENDS);
    // 两套图按幕切换（display，不压宽度）
    if (plotA) plotA.svg.style.display = index === 1 ? 'none' : '';
    if (plotB) plotB.svg.style.display = index === 1 ? '' : 'none';
    if (index === 1) drawB(t, index);
      else drawA(index);
  };

  return lesson({
    title: 'Gauss 求积与代数精度',
    intro: '把节点放在 Legendre 多项式的根上，n 点就能精确算到 2n−1 次。',
    seconds: SECONDS,
    captions: [
      '2 点节点是 $\\pm1/\sqrt3$、权重各 $1$，对 $x^3$ 精确到 $0$。',
      '阶梯图上，$m\\le 2n-1$ 是蓝（精确），$m>2n-1$ 是暖（不精确）。',
      '拖动点数 $n$：代数精度 $2n-1$，$x^{2n}$ 恰好越界。',
    ],
    pauseAtSegments: [0],
    columns: 1,
    mountFigure(host) {
      plotA = new Plot(host, {
        width: 720,
        height: 430,
        xDomain: [-1.18, 1.18],
        yDomain: [-1.4, 1.75],
        padding: [26, 30, 52, 54],
        tickCount: 5,
      });
      plotB = new Plot(host, {
        width: 720,
        height: 430,
        xDomain: [-0.3, 11.9],
        yDomain: [0, 1.95],
        padding: [26, 30, 52, 54],
        tickCount: 6,
      });
      plotA.svg.style.display = '';
      plotB.svg.style.display = 'none';
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: 'Gauss 求积',
        body: '节点是 $P_n$ 的根，权重 $w_i$ 由导数给出；代数精度 $2n-1$，同点数比 Newton-Cotes 高一阶。',
        formula: 'x_i:\\ P_n(x_i)=0,\\quad w_i=\\frac{2}{(1-x_i^2)\\bigl[P_n\\prime(x_i)\\bigr]^2},\\quad \\deg=2n-1',
      });
      slider(host, {
        label: '点数 n',
        min: 1,
        max: 6,
        step: 1,
        value: userN,
        format: (v) => String(v),
        onInput(value) {
          userN = value;
          ctx.setProgress(ctx.progress < ENDS[1] ? ENDS[1] : ctx.progress);
          draw(lastT);
        },
      });
      readN = readout(host, { label: '点数 n', value: '2' });
      readOk = readout(host, { label: '精确项 $x^{2n-1}$', value: '—' });
      readBad = readout(host, { label: '越界项 $x^{2n}$', value: '—' });
      hint(host, '蓝条是精确的次数，暖条是越界的次数；分界就在 $2n-1$。');
      draw(0);
    },
    update(t) {
      draw(t);
      readN?.set(String(userN));
    },
  });
}

/** 保留 Point 类型引用，避免未使用告警（供后续扩展） */
