/**
 * 不可测集（实变函数 · 第三章 测度论）
 *
 * 一句话：只要承认选择公理，就能造出一个「没有长度」的集合 ——
 * 因为「平移不变 + 可数可加」这两个要求它同时满足不了。
 *
 *   ① 分堆 → 挑代表：按 $x-y\in\mathbb{Q}$ 把 $[0,1)$ 分堆，每堆都可数又稠密；
 *      每堆挑一个代表，凑成 Vitali 集 $V$。
 *   ② 铺满整圆：$V$ 的有理平移互不相交、合起来是整个圆。前 $N$ 个都在圆里，
 *      于是 $Na\le 1$ 对一切 $N$ 成立，逼出 $a=0$；可它们的并是整圆，
 *      可数可加又要求 $1=\sum a=0$。矛盾。
 *   ③ 自己调 $N$ 与 $a$，看「刚好铺满」只在一个 $a$ 上成立 —— 而 $N$ 不受限。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { classLayout, coveredLength, tilingState, type Tiling } from './math';

/* ══ 版面 ══════════════════════════════════════════════════ */

const W = 640;
const H = 400;

const CX = 320;
const CY = 198;
const RAD = 112;

const LEFT = 96;
const RIGHT = 612;

const CLASSES = 12;
const PER_CLASS = 20;

/** 第一节：分堆（2 幕） */
const T_CLASS_END = timing([3.4, 4.2]).ends;
/** 第二节：铺满整圆（3 幕） */
const RING_SECONDS = [2.6, 4.6, 4.6];
const T_RING_END = timing(RING_SECONDS).ends;

const f2 = (v: number): string => (Math.abs(v) < 5e-3 ? '0' : v.toFixed(2));

/* ══ 小工具 ════════════════════════════════════════════════ */

function text(
  g: SVGGElement,
  x: number,
  y: number,
  content: string,
  options: { anchor?: string; size?: number; color?: string; weight?: number; opacity?: number } = {},
): void {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'start',
    'font-size': options.size ?? 12,
    fill: options.color ?? 'var(--bm-fg-muted)',
    'font-weight': options.weight ?? 400,
    opacity: options.opacity ?? 1,
  });
  node.textContent = content;
  g.append(node);
}

/** 圆周上的位置 v∈[0,1) → 屏幕坐标（从正上方起，顺时针） */
function onCircle(v: number, r: number): [number, number] {
  const angle = -Math.PI / 2 + v * Math.PI * 2;
  return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)];
}

/** 一段圆弧的 path */
function arcPath(from: number, to: number, r: number): string {
  const [x0, y0] = onCircle(from, r);
  const [x1, y1] = onCircle(to, r);
  const large = to - from > 0.5 ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/* ══ 画面一：分堆与代表 ════════════════════════════════════ */

function drawClasses(g: SVGGElement, rowP: number, repP: number): void {
  const rowH = 21;
  const top = 78;
  const dots = classLayout(CLASSES, PER_CLASS);

  text(g, LEFT, 34, '按 x − y ∈ ℚ 分堆：每一堆都可数，却都稠密地散在整条线上（示意）', {
    size: 12,
    color: 'var(--bm-fg-default)',
  });

  for (let c = 0; c < CLASSES; c += 1) {
    const start = (c / CLASSES) * 0.62;
    const alpha = smoothstep(start, start + 0.3, rowP);
    if (alpha <= 0.01) continue;
    g.append(
      el('line', {
        x1: LEFT,
        y1: top + c * rowH,
        x2: RIGHT,
        y2: top + c * rowH,
        stroke: 'var(--bm-brand-a05)',
        'stroke-width': 1,
        opacity: alpha.toFixed(3),
      }),
    );
  }

  for (const dot of dots) {
    const start = (dot.cls / CLASSES) * 0.62;
    const alpha = smoothstep(start, start + 0.3, rowP);
    if (alpha <= 0.01) continue;
    const y = top + dot.cls * rowH;
    const x = LEFT + (RIGHT - LEFT) * dot.at;
    if (dot.chosen && repP > 0.01) {
      g.append(
        el('circle', { cx: x, cy: y, r: 4.4, fill: 'var(--bm-accent)', opacity: (alpha * repP).toFixed(3) }),
      );
      g.append(
        el('circle', { cx: x, cy: y, r: 1.9, fill: 'var(--bm-chart-dot)', opacity: (alpha * repP).toFixed(3) }),
      );
    } else {
      g.append(
        el('circle', {
          cx: x,
          cy: y,
          r: 1.8,
          fill: 'var(--bm-chart-outline)',
          opacity: (alpha * 0.7).toFixed(3),
        }),
      );
    }
  }

  text(g, LEFT - 10, top + 4, '第 1 堆', { anchor: 'end', size: 11 });
  text(g, LEFT - 10, top + 5 * rowH + 4, '⋮', { anchor: 'end', size: 11 });
  text(g, LEFT - 10, top + (CLASSES - 1) * rowH + 4, '第 12 堆', { anchor: 'end', size: 11 });

  if (repP > 0.01) {
    text(g, RIGHT, 356, '深色点 = 每堆挑出的那一个代表', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-accent)',
      weight: 600,
      opacity: repP,
    });
    text(g, RIGHT, 378, '它们凑成 V：碰得到每个区间，却没有长度', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-default)',
    });
  }
}

/* ══ 画面二：副本铺满整圆 ══════════════════════════════════ */

function drawRing(g: SVGGElement, a: number, n: number, withCaption: boolean): void {
  const total = coveredLength(a, n);
  const state: Tiling = tilingState(a, n);
  const count = Math.max(1, Math.round(n));

  // 轨道：一整圈（周长 1）
  g.append(
    el('circle', {
      cx: CX,
      cy: CY,
      r: RAD,
      fill: 'none',
      stroke: 'var(--bm-brand-a08)',
      'stroke-width': 22,
    }),
  );

  for (let k = 0; k < count; k += 1) {
    const start = k * a;
    const wrapped = start >= 1 - 1e-9;
    const color = wrapped
      ? 'var(--bm-status-warning)'
      : k % 2 === 0
        ? 'var(--bm-chart-line)'
        : 'var(--bm-accent)';
    const opacity = wrapped ? 0.72 : 1;

    const s = start % 1;
    const pieces: [number, number][] =
      start + a <= 1
        ? [[s, s + a]]
        : [
            [s, 1],
            [0, (s + a) % 1],
          ];
    for (const [p0, p1] of pieces) {
      if (p1 - p0 < 1e-6) continue;
      g.append(
        el('path', {
          d: arcPath(p0, p1, RAD),
          fill: 'none',
          stroke: color,
          'stroke-width': 20,
          'stroke-linecap': 'butt',
          opacity,
        }),
      );
    }
  }

  text(g, CX, CY - 4, `N · a = ${total.toFixed(2)}`, {
    anchor: 'middle',
    size: 28,
    color: state === 'over' ? 'var(--bm-status-warning)' : 'var(--bm-fg-strong)',
    weight: 600,
  });
  text(g, CX, CY + 20, `N = ${count}，a = ${a.toFixed(2)}，周长 1`, {
    anchor: 'middle',
    size: 12,
  });

  if (withCaption) {
    const line =
      state === 'over'
        ? '盖过头了：这些副本在圆上必然重叠，可它们本应互不相交。'
        : state === 'exact'
          ? '刚好铺满一周 —— 可这个 a 只配得上这一个 N。'
          : `还差 ${f2(1 - total)} 没盖到；想铺满就得加大 a，那又会有副本放不下。`;
    text(g, CX, CY + RAD + 42, line, {
      anchor: 'middle',
      size: 12,
      color: state === 'over' ? 'var(--bm-status-warning)' : 'var(--bm-fg-default)',
    });
  }
}

/* ══ 主实现 ════════════════════════════════════════════════ */

export function createViz() {
  /* 第一节 */
  let root: SVGGElement | null = null;
  /* 第二节 */
  let ring1: SVGGElement | null = null;
  let readFill: ReturnType<typeof readout> | null = null;
  /* 第三节 */
  let root3: SVGGElement | null = null;
  const tune = { n: 6, a: 0.12 };
  let tuneReads: { total: ReturnType<typeof readout>; slack: ReturnType<typeof readout> } | null = null;

  const renderClasses = (t: number): void => {
    if (!root) return;
    const { index, local } = phaseOf(t, T_CLASS_END);
    root.replaceChildren();
    if (index === 0) drawClasses(root, smoothstep(0.02, 1, local), 0);
    else drawClasses(root, 1, smoothstep(0.02, 0.5, local));
  };

  const renderRing = (t: number): void => {
    if (!ring1) return;
    const { index, local } = phaseOf(t, T_RING_END);
    ring1.replaceChildren();

    const a = 0.05;
    let n = 1;
    if (index === 1) n = Math.round(1 + smoothstep(0.05, 0.95, local) * 19);
    else if (index === 2) n = Math.round(20 + smoothstep(0.05, 0.9, local) * 4);
    drawRing(ring1, a, n, true);
    readFill?.set(Math.min(1, coveredLength(a, n)).toFixed(2));

    if (index === 2) {
      text(ring1, CX, 40, 'a 再小也没用：取 N = ⌈1/a⌉ + 1 就一定溢出', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
    }
  };

  const paintTune = (): void => {
    if (!root3) return;
    root3.replaceChildren();
    drawRing(root3, tune.a, tune.n, true);
    const total = coveredLength(tune.a, tune.n);
    tuneReads?.total.set(total.toFixed(2));
    tuneReads?.slack.set(total <= 1 ? `剩 ${f2(1 - total)}` : `超 ${f2(total - 1)}`);
  };

  return lesson(
    {
      title: '从等价类到 Vitali 集',
      intro:
        '选择公理允许我们从每个 $x-y\\in\\mathbb{Q}$ 的等价类里各挑一个代表 —— 挑出来的这个 $V$，正是「没有长度」的集合。',
      seconds: [3.4, 4.2],
      captions: [
        '按 $x-y\\in\\mathbb{Q}$ 分堆：每一堆都可数，又都稠密地散在整条线上。',
        '每堆挑一个代表凑成 $V$：它碰得到每个区间，却量不出长度。',
      ],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '按有理数差分成等价类，并从中各挑一个代表',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        renderClasses(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'Vitali 集',
          body: '每个等价类（可数、稠密）里挑一个代表凑成 $V$；$V$ 的有理平移（模 1）互不相交并铺满整圆。',
          formula: 'V\subset[0,1),\qquad [0,1)=\bigsqcup_{q\in\mathbb{Q}\ (\mathrm{mod}\,1)}(V+q)',
        });
        hint(host, '示意：真实的堆是可数无穷多、且在整条线上稠密；画面上每行代表一堆。');
      },
      update(t) {
        renderClasses(t);
      },
    },
    {
      title: '为什么一种长度都不行',
      intro: '副本必须同长、互不相交、又铺满整圆 —— 三条放一起就没有解。',
      seconds: RING_SECONDS,
      captions: [
        '一个副本只占圆上一小段，它和 $V$ 一样长 $a$。',
        '再放十九个：刚好铺满一整圈，这时 $a=1/20$。',
        '$N$ 却能任意大 —— $a$ 只能等于 $0$，而整圆又要求 $1=\\sum a$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': 'N 个等长副本在圆周上铺开，检查是否刚好铺满',
        });
        ring1 = el('g', {});
        svg.append(ring1);
        host.append(svg);
        renderRing(0);
      },
      mountPanel(host) {
        card(host, {
          title: '矛盾在哪',
          body: '整圆周长 $1$；前 $N$ 个副本两两不交、都在圆里，所以',
          formula: 'N a \\le 1 \\quad (\\forall N)',
        });
        readFill = readout(host, { label: '已覆盖 / 周长 1', value: '0.05' });
        hint(host, '副本从 0 处一个挨一个放上去；放满一周之后就得压到别人身上。');
      },
      update(t) {
        renderRing(t);
      },
    },
    {
      title: '自己调：N 与 a',
      intro: '把 $N$ 和 $a$ 都交给你 —— 找一个「刚好铺满」的组合试试。',
      columns: 1,
      captions: ['每个 $N$ 都只有一个 $a$ 能刚好铺满；而 $N$ 没有上限。'],
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '可调节的副本数与副本长度，观察覆盖与重叠',
        });
        root3 = el('g', {});
        svg.append(root3);
        host.append(svg);
        paintTune();
      },
      mountPanel(host) {
        tuneReads = {
          total: readout(host, { label: 'N · a' }),
          slack: readout(host, { label: '离铺满还差' }),
        };
        slider(host, {
          label: '副本数 N',
          min: 1,
          max: 40,
          step: 1,
          value: tune.n,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            tune.n = Math.round(value);
            paintTune();
          },
        });
        slider(host, {
          label: '单个副本长 a',
          min: 0.01,
          max: 0.5,
          step: 0.005,
          value: tune.a,
          format: (v) => v.toFixed(3),
          onInput(value) {
            tune.a = value;
            paintTune();
          },
        });
        hint(host, '“刚好”只发生在 $Na=1$ 上；换一个 $N$，这个 $a$ 就不再合适。');
      },
      update() {
        paintTune();
      },
    },
  );
}
