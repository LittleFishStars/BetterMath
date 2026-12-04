/**
 * 实数完备性的等价刻画
 *
 * 一句话：确界、区间套、聚点、有限覆盖、柯西——五句话说的是同一件事：实数没有洞。
 *
 * 五幕各讲一种刻画，各配一张数轴示意图；第五幕收束，图占满整幅。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card } from '../kit/panel';
import { SQRT2, boundedSeq, cauchySeq, nestedInterval, openCover } from './math';

const TIMER = timing([3.2, 3.2, 3.2, 3.2, 3.2]);
const T_ENDS = TIMER.ends;

const X_MIN = 0;
const X_MAX = 2;
const Y_MIN = -1.6;
const Y_MAX = 1.6;

export function createViz() {
  let plot: Plot | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', labels: false });

    switch (index) {
      case 0:
        drawSupremum(local);
        break;
      case 1:
        drawNested(local);
        break;
      case 2:
        drawCluster(local);
        break;
      case 3:
        drawCover(local);
        break;
      default:
        drawCauchy(local);
        break;
    }
  };

  // ① 确界原理：集合 {x : x²<2}（即 [0,√2)），上确界 √2
  const drawSupremum = (local: number): void => {
    plot?.segment([0, 0.5], [SQRT2, 0.5], { color: 'var(--bm-chart-line)', width: 3, opacity: 0.9 });
    plot?.dot(SQRT2, 0.5, { r: 6, fill: 'var(--bm-chart-dot)', label: 'sup=√2', labelAt: 'top' });
    // 集合元素（散点）
    for (let i = 1; i <= Math.floor(local * 14) + 1; i += 1) {
      const x = (i / 15) * SQRT2;
      plot?.dot(x, 0.5, { r: 2.5, fill: 'var(--bm-chart-fill)' });
    }
    plot?.text(1.0, 1.2, '有上界的非空集合必有上确界', { size: 14, color: 'var(--bm-fg-strong)' });
  };

  // ② 区间套：闭区间逐步收缩夹住 √2
  const drawNested = (local: number): void => {
    const n = Math.floor(local * 5);
    const cur = nestedInterval(n);
    plot?.segment([cur.lo, 0.9], [cur.hi, 0.9], { color: 'var(--bm-chart-line)', width: 3 });
    plot?.dot(cur.lo, 0.9, { r: 4, fill: 'var(--bm-chart-outline)' });
    plot?.dot(cur.hi, 0.9, { r: 4, fill: 'var(--bm-chart-outline)' });
    // 更粗的区间都淡化成历史
    for (let k = 0; k < n; k += 1) {
      const old = nestedInterval(k);
      plot?.segment([old.lo, 0.9 + (n - k) * 0.1], [old.hi, 0.9 + (n - k) * 0.1], {
        color: 'var(--bm-chart-outline)', width: 1.6, opacity: 0.5 - k * 0.08,
      });
    }
    plot?.dot(SQRT2, 0.9, { r: 5, fill: 'var(--bm-chart-dot)', label: '√2', labelAt: 'bottom' });
    plot?.text(1.0, 1.4, '闭区间套缩到唯一公共点', { size: 14, color: 'var(--bm-fg-strong)' });
  };

  // ③ 聚点：有界点列必有收敛子列
  const drawCluster = (local: number): void => {
    const n = 40;
    const pts = boundedSeq(n);
    const shown = Math.floor(local * n);
    for (let i = 0; i < shown; i += 1) {
      const x = 0.2 + pts[i] * 1.6;
      plot?.dot(x, (i / n) * 0.9 - 0.3, { r: 2.2, fill: 'var(--bm-chart-fill)', opacity: 0.8 });
    }
    // 偶数项组成收敛子列，其聚点是 0.5
    const cluster = 0.2 + 0.5 * 1.6;
    plot?.circle(cluster, 0.2, 14, { stroke: 'var(--bm-accent)', width: 1.6, dash: '4 4', opacity: 0.7 });
    plot?.dot(cluster, 0.2, { r: 5, fill: 'var(--bm-chart-dot)', label: '聚点', labelAt: 'top' });
    plot?.text(1.0, 1.4, '有界无穷点列必有收敛子列', { size: 14, color: 'var(--bm-fg-strong)' });
  };

  // ④ 有限覆盖：闭区间被开覆盖必有有限子覆盖
  const drawCover = (local: number): void => {
    const cover = openCover(0.3, 1.7, 6);
    // 全部开区间（淡）
    cover.forEach((iv, i) => {
      plot?.segment([iv.lo, -0.4 - i * 0.02], [iv.hi, -0.4 - i * 0.02], {
        color: 'var(--bm-chart-outline)', width: 1.2, opacity: 0.35,
      });
    });
    // 有限子覆盖（高亮前几个）
    const keep = Math.max(2, Math.floor(local * cover.length));
    for (let i = 0; i < keep; i += 1) {
      const iv = cover[i];
      plot?.segment([iv.lo, 0.6 - i * 0.06], [iv.hi, 0.6 - i * 0.06], {
        color: 'var(--bm-chart-line)', width: 2.2, opacity: 0.9,
      });
    }
    plot?.segment([0.3, 0], [1.7, 0], { color: 'var(--bm-chart-dot)', width: 3 });
    plot?.text(1.0, 1.4, '闭区间的开覆盖必有有限子覆盖', { size: 14, color: 'var(--bm-fg-strong)' });
  };

  // ⑤ 柯西：柯西列必收敛
  const drawCauchy = (local: number): void => {
    const n = Math.floor(local * 6) + 1;
    const seq = cauchySeq(n);
    seq.forEach((x, i) => {
      const y = 0.9 - i * 0.12;
      plot?.dot(x, y, { r: 4, fill: i === seq.length - 1 ? 'var(--bm-chart-dot)' : 'var(--bm-accent)', opacity: i === seq.length - 1 ? 1 : 0.6 });
      if (i > 0) {
        plot?.segment([seq[i - 1], 0.9 - (i - 1) * 0.12], [x, y], { color: 'var(--bm-accent)', width: 1.4, opacity: 0.5, dash: '3 3' });
      }
    });
    plot?.dot(SQRT2, 0.1, { r: 5, fill: 'var(--bm-chart-dot)', label: '极限 √2', labelAt: 'bottom' });
    plot?.text(1.0, 1.4, '柯西列必有极限', { size: 14, color: 'var(--bm-fg-strong)' });
  };

  return lesson({
    title: '同一件事的五种说法',
    intro: '实数为什么「没有洞」？有五个彼此等价的答案。',
    seconds: [3.2, 3.2, 3.2, 3.2, 3.2],
    captions: [
      '确界原理：有上界的非空集合必有上确界。',
      '区间套：一列逐次收缩的闭区间，夹出唯一的公共点。',
      '聚点：有界无穷点列必有收敛子列（Bolzano–Weierstrass）。',
      '有限覆盖：闭区间的任意开覆盖，都能挑出有限个来盖住它。',
      '柯西收敛准则：柯西列必有极限。',
    ],
    pauseAtSegments: [4],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [X_MIN, X_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });
      draw(0);
    },
    mountPanel(host) {
      card(host, {
        title: '五个等价命题',
        body: '任取其一作公理，都能推出另外四个。它们共同刻画了「实数的连续性」。',
      });
      card(host, {
        title: '确界原理',
        body: '非空有上界的集合必有上确界。',
        formula: '\\sup\\{x : x^2<2\\}=\\sqrt2',
      });
      card(host, {
        title: '区间套定理',
        body: '闭区间套 [aₙ,bₙ] 长度趋于 0，交集是单点。',
        formula: '\\bigcap_{n}[a_n,b_n]=\\{c\\}',
      });
      card(host, {
        title: '柯西收敛准则',
        body: '数列收敛 ⟺ 是柯西列。',
        formula: '\\forall\\varepsilon>0,\\ \\exists N,\\ |x_m-x_n|<\\varepsilon',
      });
    },
    update(t) {
      draw(t);
    },
  });
}
