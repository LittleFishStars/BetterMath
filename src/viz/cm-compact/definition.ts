/**
 * 紧性、连通性与局部紧
 *
 * 一句话：紧 = 任意开覆盖都能抽出有限个 —— 而「抽不出」总是发生在越靠边越细的地方。
 *
 * 第一节拿 U_n = (1/n, 1) 这一族去盖 (0,1)：族再大也漏掉 (0, 1/N]，
 * 因为越靠近 0 越需要更大的 n。补上 [0, 1/2) 之后，同一个族里两个成员就盖住 [0,1]。
 * 第二节看连续映射：定义域紧，像才紧；跳变处则会把连通性撕开。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import {
  coversUnit,
  finiteSubcover,
  gapWidth,
  harmonicSequence,
  jumpMap,
  nestedCover,
  reciprocal,
  waveImage,
  waveMap,
} from './math';

/** 数字下标：2 → ₂ */
const subscript = (n: number): string =>
  String(n)
    .split('')
    .map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)] ?? d)
    .join('');

const TIMER_A = timing([5.2, 3.8, 3.8]);
const TIMER_B = timing([3.4, 3.8, 4.0]);

const ROW0 = 0.22;
const ROW_STEP = 0.155;

export function createViz() {
  // ── 第一节 ──────────────────────────────────────────────
  let plotA: Plot | null = null;
  let probe = 0.08;
  let lastA = 0;
  const readUnion = { node: null as ReturnType<typeof readout> | null };
  const readNeeds = { node: null as ReturnType<typeof readout> | null };

  /** p 能被哪个成员盖住：最小整数 n 使 1/n < p */
  const neededN = (p: number): number => Math.floor(1 / p) + 1;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    lastA = t;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    plot.clear();

    const closed = index >= 1; // 第二幕起，基线换成闭区间 [0,1]
    const rowFade = index === 2 ? 1 - smoothstep(0, 0.35, local) : 1;
    const openFade = index === 2 ? smoothstep(0.1, 0.4, local) : 0;

    // 基线：被覆盖的那个集合
    plot.rect(0, -0.1, 1, 0.2, { fill: 'var(--bm-chart-area)', opacity: 1, rx: 8 });
    for (const x of [0, 1]) {
      const isIn = closed || x === 1;
      if (isIn) {
        plot.dot(x, 0, { r: 5, fill: 'var(--bm-chart-dot)' });
      } else {
        plot.circle(x, 0, 5, {
          fill: 'var(--bm-bg-canvas)',
          stroke: 'var(--bm-chart-dot)',
          width: 1.8,
        });
      }
    }
    plot.text(-0.035, 0.02, '0', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
    plot.text(1.035, 0.02, '1', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    // ── 族：U_n = (1/n, 1)
    const maxN = 8;
    const grow = index === 0 ? 2 + Math.round(local * (maxN - 2)) : maxN;
    const members = nestedCover(2, grow);
    for (const member of members) {
      const row = member.n - 2;
      const appear = index === 0 ? smoothstep(row * 0.11, row * 0.11 + 0.2, local) : 1;
      const kept = closed && member.n === 3;
      const dim = index === 1 ? (kept ? 1 : 0.16) : 1;
      const alpha = appear * dim * rowFade;
      if (alpha < 0.02) continue;
      const y = ROW0 + row * ROW_STEP;
      plot.rect(member.a, y, member.b - member.a, 0.1, {
        fill: kept ? 'var(--bm-chart-fill)' : 'var(--bm-chart-outline)',
        opacity: 0.75 * alpha,
        rx: 6,
      });
      const label = el('text', {
        x: plot.sx(-0.02),
        y: plot.sy(y + 0.05),
        'text-anchor': 'end',
        class: 'kit-plot__text',
        'font-size': 11,
        fill: 'var(--bm-fg-muted)',
        opacity: Math.min(1, alpha * 1.2),
      });
      label.textContent = `U${subscript(member.n)}`;
      plot.layer().append(label);
    }

    // 第一幕：族再大也有的那道空隙
    if (!closed) {
      const gap = gapWidth(grow);
      plot.rect(0, -0.1, gap, 0.2, {
        fill: 'var(--bm-chart-gap)',
        opacity: 0.85,
        rx: 6,
      });
      plot.segment([gap, -0.16], [gap, ROW0 + (grow - 2) * ROW_STEP + 0.1], {
        color: 'var(--bm-status-warning)',
        width: 1.2,
        dash: '3 4',
        opacity: 0.7,
      });
      plot.text(gap + 0.02, -0.24, `空隙 (0, 1/${grow}]`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
      readUnion.node?.set(`(1/${grow}, 1)`);
      readNeeds.node?.set(`这一族共 ${grow - 1} 个成员，仍漏掉一小段`);
    }

    // 第二幕：U₀ = [0, 1/2) 补上缺口
    if (closed) {
      const sub = finiteSubcover(3);
      plot.rect(sub.left.a, ROW0 + 6 * ROW_STEP, sub.left.b - sub.left.a, 0.1, {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.75 * smoothstep(0, 0.3, local) * rowFade,
        rx: 6,
      });
      plot.text(-0.02, ROW0 + 6 * ROW_STEP + 0.05, 'U₀', {
        anchor: 'end',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      // 重叠区：两块真正接上的地方
      plot.rect(sub.overlap[0], -0.1, sub.overlap[1] - sub.overlap[0], 0.2, {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.9,
        rx: 4,
      });
      readUnion.node?.set(`U₀ ∪ U₃ = [0, 1]（重叠在 (1/3, 1/2)）`);
      if (index === 1) {
        readNeeds.node?.set(coversUnit(3) ? '2 个成员就够' : '还没盖住');
      }
    }

    // 第三幕：序列 1/n 的极限留在里面还是跑掉
    if (openFade > 0.02) {
      const pts = harmonicSequence(11);
      // 上面那条：[0,1]，极限 0 在里面
      for (const p of pts) {
        plot.dot(p, 0, { r: 3.4, fill: 'var(--bm-chart-dot)', opacity: openFade });
      }
      plot.arrow([0.16, 0], [0.02, 0], {
        color: 'var(--bm-chart-line)',
        width: 1.6,
        opacity: openFade,
      });
      plot.text(0.2, 0.2, '1/n → 0，极限还在集里', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });

      // 下面那条：(0,1)，极限 0 在外面
      plot.rect(0, -0.75, 1, 0.2, {
        fill: 'var(--bm-chart-area)',
        opacity: openFade,
        rx: 8,
      });
      for (const x of [0, 1]) {
        plot.circle(x, -0.65, 5, {
          fill: 'var(--bm-bg-canvas)',
          stroke: 'var(--bm-chart-dot)',
          width: 1.8,
        });
      }
      for (const p of pts) {
        plot.dot(p, -0.65, { r: 3.4, fill: 'var(--bm-chart-dot)', opacity: openFade * 0.85 });
      }
      plot.circle(0, -0.65, 9, {
        stroke: 'var(--bm-status-warning)',
        width: 1.6,
        dash: '3 3',
      });
      plot.arrow([0.16, -0.65], [0.03, -0.65], {
        color: 'var(--bm-status-warning)',
        width: 1.6,
        opacity: openFade,
      });
      plot.text(0.2, -0.5, '同一列点，极限 0 落在 (0,1) 外面', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
      readUnion.node?.set('紧集：极限留得下');
      readNeeds.node?.set('开区间：极限会跑掉');
    }

    // 探针：p 需要多大的 n 才盖得住
    if (index < 2) {
      plot.segment([probe, -0.16], [probe, ROW0 + (maxN - 2) * ROW_STEP + 0.14], {
        color: 'var(--bm-chart-divider)',
        width: 1,
        dash: '2 4',
        opacity: 0.8,
      });
      plot.dot(probe, 0, { r: 4, fill: 'var(--bm-chart-dot)' });
      if (index === 0) {
        readNeeds.node?.set(`p 越小需要的 n 越大：n ≥ ${neededN(probe)}`);
      }
    }
  };

  // ── 第二节 ──────────────────────────────────────────────
  let plotB: Plot | null = null;
  const readImage = { node: null as ReturnType<typeof readout> | null };

  const imageBar = (plot: Plot, lo: number, hi: number, color: string): void => {
    plot.segment([-0.07, lo], [-0.07, hi], { color, width: 6 });
    for (const y of [lo, hi]) plot.dot(-0.07, y, { r: 4, fill: color });
  };

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    plot.clear();
    const fade = 0.55 + 0.45 * smoothstep(0, 0.3, local);
    plot.axes({ grid: false, labels: false, xLabel: 'x', yLabel: 'y' });
    plot.text(1.04, -0.12, 'x', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    if (index === 0) {
      const img = waveImage();
      // 像：一段闭区间，画在左侧
      plot.rect(-0.16, img.lo, 1.24, img.hi - img.lo, {
        fill: 'var(--bm-chart-area)',
        opacity: 0.7 * fade,
        rx: 6,
      });
      plot.curve(waveMap, {
        from: 0,
        to: 1,
        color: 'var(--bm-chart-line)',
        width: 3,
        opacity: fade,
      });
      imageBar(plot, img.lo, img.hi, 'var(--bm-chart-dot)');
      plot.text(-0.1, img.hi + 0.14, 'f([0,1])', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      plot.text(0.5, img.hi + 0.42, '像是一个闭区间：有界、闭、连通', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      readImage.node?.set(`[${img.lo.toFixed(2)}, ${img.hi.toFixed(2)}]：有界闭 → 紧`);
    } else if (index === 1) {
      // 定义域 (0,1] 不紧：1/x 把像顶到无穷
      plot.rect(-0.16, 1, 1.24, 2.2, {
        fill: 'var(--bm-chart-area)',
        opacity: 0.55 * fade,
        rx: 6,
      });
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 60; i += 1) {
        const x = 1 / 3 + (1 - 1 / 3) * (i / 60);
        pts.push([x, reciprocal(x)]);
      }
      plot.curve(pts, { color: 'var(--bm-chart-line)', width: 3, opacity: fade });
      // 竖直渐近线
      plot.segment([0, 0], [0, 3.1], {
        color: 'var(--bm-chart-outline)',
        width: 1.2,
        dash: '5 5',
      });
      plot.circle(0, 0, 5, {
        fill: 'var(--bm-bg-canvas)',
        stroke: 'var(--bm-chart-dot)',
        width: 1.8,
      });
      plot.dot(1, 1, { r: 5, fill: 'var(--bm-chart-dot)' });
      plot.text(-0.1, 2.9, '[1, ∞)：无界', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
      plot.arrow([-0.07, 2.5], [-0.07, 3.15], { color: 'var(--bm-status-warning)', width: 2 });
      plot.text(0.12, 0.06, '0 不在定义域里', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
      readImage.node?.set('[1, ∞)：无界 → 不紧');
    } else {
      // 跳变：像裂成两块
      const bands: Array<[number, number]> = [
        [-0.1, 0.95],
        [1.2, 2.1],
      ];
      for (const [lo, hi] of bands) {
        plot.rect(-0.18, lo, 1.28, hi - lo, {
          fill: 'var(--bm-chart-area)',
          opacity: 0.75 * fade,
          rx: 6,
        });
      }
      plot.segment([0, 0.4], [0.5, 0.4], { color: 'var(--bm-chart-line)', width: 3, opacity: fade });
      plot.segment([0.5, 1.7], [1, 1.7], { color: 'var(--bm-chart-line)', width: 3, opacity: fade });
      plot.dot(0, 0.4, { r: 4, fill: 'var(--bm-chart-line)', opacity: fade });
      plot.dot(1, 1.7, { r: 4, fill: 'var(--bm-chart-line)', opacity: fade });
      plot.dot(0.5, 0.4, { r: 4, fill: 'var(--bm-chart-line)', opacity: fade });
      plot.dot(0.5, 1.7, { r: 4, fill: 'var(--bm-chart-line)', opacity: fade });
      for (const y of [jumpMap(0.2), jumpMap(0.8)]) {
        plot.dot(-0.07, y, { r: 5, fill: 'var(--bm-chart-dot)' });
      }
      plot.text(0.52, 1.02, '跳到另一块', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
      plot.segment([0.5, 0.5], [0.5, 1.6], {
        color: 'var(--bm-status-warning)',
        width: 1.2,
        dash: '3 4',
        opacity: 0.8,
      });
      plot.text(1.04, 1.5, '两个不相交的开集', {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      readImage.node?.set('{0.4, 1.7}：分成两块 → 不连通');
    }
  };

  return lesson(
    {
      title: '抽出有限个来',
      intro: '一族开集盖住了整个集合，能不能只留有限个？能，就叫紧。',
      seconds: [5.2, 3.8, 3.8],
      captions: [
        '开区间 (0,1) 被一族开区间盖住，可左端总是差一小段。',
        '把端点补上，同一个族只要两个成员就覆盖了整个集合。',
        '换个说法：$1/n$ 趋向的 0，在开集外面、在紧集里面。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 660,
          height: 520,
          xDomain: [-0.16, 1.1],
          yDomain: [-1.05, 1.6],
          padding: [22, 26, 40, 58],
        });
        drawA(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '探针位置 p',
          min: 0.01,
          max: 0.5,
          step: 0.005,
          value: probe,
          format: (value) => value.toFixed(3),
          onInput(value) {
            probe = value;
            drawA(lastA);
          },
        });
        readUnion.node = readout(host, { label: '这一族的并' });
        readNeeds.node = readout(host, { label: '覆盖情况' });
        hint(host, '$p$ 越靠近 0，能盖住它的 $U_n$ 就需要越大的 $n$ —— 所以有限个永远不够。');
        card(host, {
          title: '紧',
          body: '每个开覆盖都有有限子覆盖。$\\mathbb{R}^n$ 里，这就等价于有界且闭。',
          formula: '\\bigcup_{\\alpha}U_\\alpha\\supset X',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '连续映射保住了什么',
      intro: '紧与连通，在连续映射下都传得过去 —— 但定义域必须紧。',
      seconds: [3.4, 3.8, 4.0],
      captions: [
        '把紧集连续地映过去，像还是有界闭的 —— 紧性保住了。',
        '定义域换成 $(0,1]$：$1/x$ 把有界集映成无界的 $[1,\\infty)$。',
        '跳变映射把区间撕成两块：连通性恰好在跳变处断掉。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 660,
          height: 520,
          xDomain: [-0.2, 1.1],
          yDomain: [-0.25, 3.25],
          padding: [22, 26, 44, 58],
        });
        drawB(0);
      },
      mountPanel(host) {
        readImage.node = readout(host, { label: '像 $f(X)$' });
        hint(host, '紧性靠定义域：$X$ 不紧，连续映射也可能把有界集送成无界。');
        hint(host, '连通性靠连续：像一旦被撕成两块，那个撕开的位置一定不连续。');
        card(host, {
          title: '两条保持性质',
          body: '$f$ 连续、$X$ 紧 ⇒ 像紧；$f$ 连续 ⇒ 连通的像连通。',
          formula: 'f(X)\\ \\text{紧、连通}',
        });
      },
      update(t) {
        drawB(t);
      },
    },
  );
}