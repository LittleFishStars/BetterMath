/**
 * 实数与确界原理
 *
 * 一句话：上确界是「最小的上界」—— 它压得住整个集合，
 * 但只要往左挪一点点（1 − ε），立刻就有集合里的点跑到它右边。
 *
 * 第一节用 S = {1 − 1/n} 走一遍：没有最大元 → 1 是上界 → 任意 ε 邻域都有点 → sup = 1；
 * 第二节把 ε 交给读者：带子越窄，需要的 n 越大，但总有。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { countInside, element, elements, firstInside, SUP } from './math';

const SECONDS = [3.2, 4.2, 4.6, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 数轴上画多少项：40 项从 0 挤到 0.975，最后一段叠成一团 —— 正是「挤向 1」的样子 */
const N_MAX = 40;

const WIDTH = 760;
const HEIGHT = 330;
const X_DOMAIN = [0, 1.06] as const;
const Y_DOMAIN = [-0.62, 0.62] as const;

/** 数轴所在的 y（世界坐标） */
const RAIL = 0;
/** 第一幕里各幕的关键数值 */
const EPS_BIG = 0.2;
const EPS_SMALL = 0.03;

interface LabelOptions {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

/**
 * 带透明度的文字。
 * Plot.text 没有 opacity 参数（淡入时会「字先冒出来」），这里补一个。
 */
function label(plot: Plot, x: number, y: number, text: string, options: LabelOptions = {}): void {
  const node = el('text', {
    x: plot.sx(x),
    y: plot.sy(y),
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 15,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

/** 数轴：一条线 + 五个刻度 */
function drawRail(plot: Plot, alpha: number): void {
  plot.segment([0, RAIL], [1.05, RAIL], {
    color: 'var(--bm-chart-axis)',
    width: 1.6,
    opacity: alpha,
  });
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    plot.segment([v, RAIL - 0.05], [v, RAIL + 0.05], {
      color: 'var(--bm-chart-axis)',
      width: 1.4,
      opacity: alpha,
    });
    label(plot, v, RAIL - 0.14, v === 0 ? '0' : v.toFixed(2), {
      size: 14,
      anchor: 'middle',
      opacity: alpha,
    });
  }
}

/** S 的点：落在带里的实心、带外的浅色 */
function drawDots(plot: Plot, count: number, eps: number, alpha: number, highlight?: number): void {
  elements(count).forEach((x, i) => {
    const n = i + 1;
    const inside = eps > 0 && x > SUP - eps;
    plot.dot(x, RAIL, {
      r: inside ? 5 : 4,
      fill: inside ? 'var(--bm-chart-dot)' : 'var(--bm-chart-fill)',
      opacity: alpha,
    });
    if (n === highlight) {
      plot.circle(x, RAIL, 10, {
        stroke: 'var(--bm-chart-outline)',
        width: 1.6,
        opacity: alpha * 0.9,
      });
    }
  });
}

export function createViz() {
  let plotA: Plot | null = null;
  let plotB: Plot | null = null;

  let readEps: ReturnType<typeof readout> | null = null;
  let readN: ReturnType<typeof readout> | null = null;
  let readInside: ReturnType<typeof readout> | null = null;

  // ── 第一节：逼近上确界 ─────────────────────────────────────
  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS);

    // 每一块的出现进度：只由 t 决定，任意 t 都是合法中间态
    const head = index === 0 ? smoothstep(0.02, 0.26, local) : 1;
    const dotCount = index === 0 ? Math.min(N_MAX, 1 + Math.floor(local * (N_MAX + 2))) : N_MAX;
    const eps =
      index < 2 ? 0 : index === 2 ? lerp(EPS_BIG, EPS_SMALL, smoothstep(0.12, 0.9, local)) : EPS_SMALL;
    const bandIn = index < 2 ? 0 : index === 2 ? smoothstep(0.0, 0.18, local) : 1;
    const boundIn = index === 1 ? smoothstep(0.08, 0.4, local) : index >= 2 ? 1 : 0;
    const counterIn = index === 1 ? smoothstep(0.5, 0.85, local) : index >= 2 ? 1 : 0;
    const supIn = index === 3 ? smoothstep(0.15, 0.55, local) : 0;

    plot.clear();

    // ① ε 带：从 1−ε 一直到上确界
    if (bandIn > 0.01 && eps > 0) {
      plot.rect(SUP - eps, RAIL - 0.36, eps, 0.72, {
        fill: 'var(--bm-chart-area)',
        opacity: bandIn,
      });
      label(plot, SUP - eps - 0.012, RAIL + 0.44, `1−ε`, {
        size: 15,
        anchor: 'end',
        color: 'var(--bm-fg-muted)',
        opacity: bandIn,
      });
      label(plot, SUP - eps / 2, RAIL + 0.28, `ε = ${fmt(eps, 2)}`, {
        size: 15,
        anchor: 'middle',
        color: 'var(--bm-accent)',
        opacity: bandIn,
        weight: 600,
      });
    }

    drawRail(plot, head);
    drawDots(plot, dotCount, eps, head, index === 1 ? 10 : undefined);

    // ② 上界：1 压得住所有点
    if (boundIn > 0.01) {
      plot.segment([SUP, RAIL - 0.5], [SUP, RAIL + 0.5], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '6 5',
        opacity: boundIn,
      });
      label(plot, SUP - 0.015, RAIL + 0.56, '上界 1', {
        size: 16,
        anchor: 'end',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: boundIn,
      });
    }

    // ③ 0.9 不是上界：x₁₀ 正好够到它
    if (counterIn > 0.01) {
      const m = element(10);
      plot.segment([m, RAIL - 0.34], [m, RAIL + 0.34], {
        color: 'var(--bm-chart-tick)',
        width: 1.4,
        dash: '4 4',
        opacity: counterIn,
      });
      label(plot, m - 0.012, RAIL - 0.4, '0.9 不是上界', {
        size: 15,
        anchor: 'end',
        color: 'var(--bm-fg-muted)',
        opacity: counterIn,
      });
      plot.dot(m, RAIL, {
        r: 6,
        fill: 'var(--bm-chart-dot)',
        opacity: counterIn,
      });
    }

    // ④ 结论：上确界本身不在集合里（空心圈）
    if (supIn > 0.01) {
      plot.circle(SUP, RAIL, 7, {
        fill: 'var(--bm-bg-canvas)',
        stroke: 'var(--bm-chart-dot)',
        width: 2.4,
        opacity: supIn,
      });
      label(plot, SUP - 0.015, RAIL - 0.5, 'sup S = 1，但 1 ∉ S', {
        size: 17,
        anchor: 'end',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: supIn,
      });
    }

    // 面板读数：图形、读数、动画同源
    const n = eps > 0 ? firstInside(eps) : Number.POSITIVE_INFINITY;
    readEps?.set(eps > 0 ? fmt(eps, 2) : '—');
    readN?.set(Number.isFinite(n) && n <= N_MAX ? `n ≥ ${n}` : Number.isFinite(n) ? `n ≥ ${n}（超出画面）` : '—');
    readInside?.set(eps > 0 ? `${countInside(eps, N_MAX)} / ${N_MAX}` : '—');
  };

  // ── 第二节：自己拖 ε ───────────────────────────────────────
  let eps = 0.08;
  let readEps2: ReturnType<typeof readout> | null = null;
  let readN2: ReturnType<typeof readout> | null = null;
  let readTail: ReturnType<typeof readout> | null = null;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;

    plot.clear();

    plot.rect(SUP - eps, RAIL - 0.36, eps, 0.72, { fill: 'var(--bm-chart-area)' });
    drawRail(plot, 1);
    drawDots(plot, N_MAX, eps, 1);
    plot.segment([SUP, RAIL - 0.52], [SUP, RAIL + 0.52], {
      color: 'var(--bm-chart-outline)',
      width: 1.8,
      dash: '6 5',
    });
    plot.circle(SUP, RAIL, 7, {
      fill: 'var(--bm-bg-canvas)',
      stroke: 'var(--bm-chart-dot)',
      width: 2.4,
    });
    label(plot, SUP - eps / 2, RAIL + 0.28, `ε = ${fmt(eps, 3)}`, {
      size: 15,
      color: 'var(--bm-accent)',
      weight: 600,
    });

    // 1−ε：再往左挪一点，立刻有点跑到右边
    plot.segment([SUP - eps, RAIL - 0.44], [SUP - eps, RAIL + 0.44], {
      color: 'var(--bm-chart-tick)',
      width: 1.4,
      dash: '4 4',
    });
    label(plot, SUP - eps - 0.012, RAIL - 0.5, '1−ε', {
      size: 15,
      anchor: 'end',
      color: 'var(--bm-fg-muted)',
    });

    // 第一个进带的点：x_n 已经越过 1−ε
    const n = firstInside(eps);
    if (n <= N_MAX) {
      label(plot, element(n), RAIL - 0.28, `x${n}`, {
        size: 15,
        anchor: 'middle',
        color: 'var(--bm-fg-strong)',
      });
    } else {
      label(plot, SUP - 0.05, RAIL - 0.28, `带太窄：前 ${N_MAX} 项都还在外面`, {
        size: 15,
        anchor: 'end',
        color: 'var(--bm-fg-muted)',
      });
    }

    readEps2?.set(fmt(eps, 3));
    readN2?.set(Number.isFinite(n) ? String(n) : '—');
    readTail?.set(`x${Math.min(n, N_MAX)} = ${fmt(element(Math.min(n, N_MAX)), 3)}`);
  };

  return lesson(
    {
      title: '挤向 1 却没有最后一项',
      intro: '$S=\\{1-1/n\\}$ 里的点越排越密，它们到底「停在」哪儿？',
      seconds: SECONDS,
      captions: [
        '这些点一个个往右挪，可 S 里没有最大的那一个。',
        '1 压得住所有点；0.9 压不住 —— 第 10 项取的就是 0.9。',
        '$\\varepsilon$ 压到 0.03：带子这么窄，里面照样有点，取 $n>1/\\varepsilon$ 就行。',
        '所以 1 是最小上界：$\\sup S=1$，而 $1\\notin S$。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: WIDTH,
          height: HEIGHT,
          xDomain: X_DOMAIN,
          yDomain: Y_DOMAIN,
          padding: [26, 26, 26, 40],
          tickCount: 4,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '上确界',
          body: '压得住（是上界），再多压一点就压不住（最小的）。',
          formula: '\\sup S=\\min\\{M\\mid \\forall x\\in S,\\ x\\leq M\\}',
        });
        readEps = readout(host, { label: 'ε（邻域半径）', value: '—' });
        readN = readout(host, { label: '第一个进带的 n', value: '—' });
        readInside = readout(host, { label: '带内的点', value: '—' });
        hint(host, '上确界可以不在集合里 —— 这正是它和「最大值」的区别。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '把 ε 交给你',
      captions: ['拖动 ε：带子越窄，要等的项越多；但带里永远不会空。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: WIDTH,
          height: HEIGHT,
          xDomain: X_DOMAIN,
          yDomain: Y_DOMAIN,
          padding: [26, 26, 26, 40],
          tickCount: 4,
        });
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: 'ε（邻域半径）',
          min: 0.02,
          max: 0.3,
          step: 0.005,
          value: eps,
          format: (v) => v.toFixed(3),
          onInput(value) {
            eps = value;
            drawB();
          },
        });
        readEps2 = readout(host, { label: 'ε', value: fmt(eps, 3) });
        readN2 = readout(host, { label: '第一个进带的 n', value: String(firstInside(eps)) });
        readTail = readout(host, { label: '带内第一项 x_n', value: fmt(element(firstInside(eps)), 3) });
        hint(host, 'ε 减 10 倍，n 差不多就大 10 倍：$n\\approx 1/\\varepsilon$。');
        drawB();
      },
      update() {
        drawB();
      },
    },
  );
}