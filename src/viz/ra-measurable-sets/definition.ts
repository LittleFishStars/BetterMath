/**
 * 可测集与卡拉西奥多里条件（实变函数 · 第三章 测度论）
 *
 * 一句话：可测集就是「拿它去切**任何**集合，切出的两块加起来不亏不赚」的集合。
 *
 *   ① 一刀切开 —— 一段区间切 $A$，两块拼回去正好是 $A$；
 *      再把它切成十六段散在整条线上，等式仍然分毫不差。
 *   ② 不可测的切法做不到 —— Vitali 集的副本互不相交、又都得挤在 $[0,1)$ 里，
 *      于是 $Na\le 1$ 对一切 $N$ 成立，逼出 $a=0$；可它们的并是整个 $[0,1)$。
 *   ③ 自己切 —— 三个滑杆：碎片数、$|E|$、$A$ 的平移，读数始终差 0。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { A_SET, E_MEASURE, cutBy, fragment, shiftIntoUnit, type Interval, type IntervalUnion } from './math';

/* ══ 版面 ══════════════════════════════════════════════════ */

const W = 640;
const H = 400;
const L = 84;
const R = 616;
/** 数学坐标 [0,1] → 屏幕横坐标 */
const xOf = (v: number): number => L + (R - L) * v;

const ROW_H = 22;
const Y_A = 46;
const Y_IN = 86;
const Y_OUT = 126;
const Y_AXIS = 172;
const Y_BAR_CUT = 222;
const Y_BAR_A = 264;

const CUT_PIECES = 16;
/** 十六片按位反转的顺序落下来，看起来是「散开」而不是「从左往右扫」 */
const APPEAR_ORDER = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];

const SEGMENT_SECONDS = [3.0, 3.8, 4.8];
const T_ENDS = timing(SEGMENT_SECONDS).ends;

const f3 = (v: number): string => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3));

/** 一刀：一段长 0.35 的区间 */
const BLADE = fragment(E_MEASURE, 1);
/** 扇开之后十六片各自的落点 */
const SHARDS = fragment(E_MEASURE, CUT_PIECES);

/**
 * 把一刀「扇开」成十六片。
 *
 * p = 0 时十六片全都压在原来那一刀上（并起来还是那一段区间）；
 * p = 1 时各自落到散开的位置。每一帧都是一组合法的区间，
 * 测度由 `cutBy` 现算 —— 中间态不会出现「看不见却算进去」的碎片。
 */
function fanOut(p: number): Interval[] {
  const [x0, x1] = BLADE[0];
  return SHARDS.map((target, i) => {
    const rank = APPEAR_ORDER.indexOf(i);
    const k = smoothstep(rank * 0.035, rank * 0.035 + 0.35, p);
    return [x0 + (target[0] - x0) * k, x1 + (target[1] - x1) * k] as Interval;
  });
}

/* ══ 小工具 ════════════════════════════════════════════════ */

function text(
  g: SVGGElement,
  x: number,
  y: number,
  content: string,
  options: { anchor?: string; size?: number; color?: string; weight?: number } = {},
): void {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'start',
    'font-size': options.size ?? 12,
    fill: options.color ?? 'var(--bm-fg-muted)',
    'font-weight': options.weight ?? 400,
  });
  node.textContent = content;
  g.append(node);
}

function band(g: SVGGElement, x0: number, x1: number, y: number, h: number, fill: string): void {
  const w = x1 - x0;
  if (w <= 0.05) return;
  g.append(el('rect', { x: x0, y, width: w, height: h, rx: 3, fill }));
}

/** 一整行的淡底，给 [0,1] 一个位置参照（不是边框） */
function rowBackdrop(g: SVGGElement, y: number): void {
  g.append(el('rect', { x: L, y, width: R - L, height: ROW_H, rx: 4, fill: 'var(--bm-brand-a05)' }));
}

/* ══ 画面：切开 ════════════════════════════════════════════ */

function drawSplit(g: SVGGElement, a: IntervalUnion, e: IntervalUnion): void {
  const cut = cutBy(a, e);
  const widthOf = (v: number): number => v * (R - L);

  // 三行：A、A∩E、A∖E
  rowBackdrop(g, Y_A);
  rowBackdrop(g, Y_IN);
  rowBackdrop(g, Y_OUT);

  for (const [x0, x1] of a) band(g, xOf(x0), xOf(x1), Y_A, ROW_H, 'var(--bm-chart-fill)');
  for (const [x0, x1] of cut.inside) band(g, xOf(x0), xOf(x1), Y_IN, ROW_H, 'var(--bm-chart-line)');
  for (const [x0, x1] of cut.outside) band(g, xOf(x0), xOf(x1), Y_OUT, ROW_H, 'var(--bm-brand-a40)');

  text(g, L - 10, Y_A + 15, 'A', { anchor: 'end', size: 14, color: 'var(--bm-fg-strong)', weight: 600 });
  text(g, L - 10, Y_IN + 15, 'A ∩ E', { anchor: 'end', size: 14, color: 'var(--bm-fg-strong)', weight: 600 });
  text(g, L - 10, Y_OUT + 15, 'A ∖ E', { anchor: 'end', size: 14, color: 'var(--bm-fg-strong)', weight: 600 });

  // 刻度尺
  g.append(
    el('line', { x1: L, y1: Y_AXIS, x2: R, y2: Y_AXIS, stroke: 'var(--bm-chart-axis)', 'stroke-width': 1 }),
  );
  for (const v of [0, 0.5, 1]) {
    g.append(
      el('line', {
        x1: xOf(v),
        y1: Y_AXIS - 3,
        x2: xOf(v),
        y2: Y_AXIS + 3,
        stroke: 'var(--bm-chart-tick)',
        'stroke-width': 1,
      }),
    );
    text(g, xOf(v), Y_AXIS + 16, v === 0 ? '0' : v === 1 ? '1' : '0.5', { anchor: 'middle', size: 11 });
  }

  // 两条测度条：用同一把尺子。上面那条正好停在参考线上 = 等式成立
  const sum = cut.insideMeasure + cut.outsideMeasure;
  band(g, L, L + widthOf(cut.insideMeasure), Y_BAR_CUT, 18, 'var(--bm-chart-line)');
  band(g, L + widthOf(cut.insideMeasure), L + widthOf(sum), Y_BAR_CUT, 18, 'var(--bm-brand-a40)');
  band(g, L, L + widthOf(cut.total), Y_BAR_A, 18, 'var(--bm-chart-fill)');

  g.append(
    el('line', {
      x1: L + widthOf(cut.total),
      y1: Y_BAR_CUT - 8,
      x2: L + widthOf(cut.total),
      y2: Y_BAR_A + 26,
      stroke: 'var(--bm-chart-divider)',
      'stroke-width': 1,
      'stroke-dasharray': '4 4',
    }),
  );

  text(g, L - 10, Y_BAR_CUT + 14, '两块之和', { anchor: 'end', size: 12 });
  text(g, L - 10, Y_BAR_A + 14, 'A 自己', { anchor: 'end', size: 12 });

  if (cut.insideMeasure > 0.055) {
    text(g, L + widthOf(cut.insideMeasure) / 2, Y_BAR_CUT + 14, f3(cut.insideMeasure), {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
  }
  if (cut.outsideMeasure > 0.055) {
    text(g, L + widthOf(cut.insideMeasure) + widthOf(cut.outsideMeasure) / 2, Y_BAR_CUT + 14, f3(cut.outsideMeasure), {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
  }
  text(g, L + widthOf(cut.total) + 8, Y_BAR_A + 14, f3(cut.total), {
    size: 12,
    color: 'var(--bm-fg-strong)',
    weight: 600,
  });

  const ok = Math.abs(cut.gap) < 1e-9;
  text(g, R, Y_BAR_CUT - 14, ok ? '两块加起来正好是 |A|' : `差 ${f3(cut.gap)}`, {
    anchor: 'end',
    size: 12,
    color: ok ? 'var(--bm-accent)' : 'var(--bm-status-warning)',
    weight: 600,
  });
  text(g, R, Y_BAR_A - 14, '|A| 只有这么长', { anchor: 'end', size: 11 });
}

/* ══ 画面：容量（不可测的切法为什么做不到） ═══════════════ */

function drawCapacity(g: SVGGElement, n: number, local: number): void {
  const A_LEN = 0.05;
  const boxTop = 64;
  const boxH = 46;
  const total = n * A_LEN;
  const fits = Math.min(n, Math.round(1 / A_LEN));
  const over = total > 1 + 1e-9;

  text(g, L, 34, '假设 V 可测，测度 a = 0.05：每个平移副本都同长、且互不相交', {
    size: 12,
    color: 'var(--bm-fg-default)',
  });

  g.append(el('rect', { x: L, y: boxTop, width: R - L, height: boxH, rx: 6, fill: 'var(--bm-brand-a05)' }));

  const tileW = A_LEN * (R - L);
  for (let k = 0; k < fits; k += 1) {
    g.append(
      el('rect', {
        x: L + k * tileW + 0.7,
        y: boxTop + 4,
        width: Math.max(1, tileW - 1.4),
        height: boxH - 8,
        rx: 2.5,
        fill: k % 2 === 0 ? 'var(--bm-chart-line)' : 'var(--bm-brand-a40)',
      }),
    );
  }

  if (over) {
    const pulse = 0.5 + 0.5 * Math.sin(local * Math.PI * 6);
    g.append(
      el('rect', {
        x: R - 5,
        y: boxTop + 4,
        width: 5,
        height: boxH - 8,
        rx: 2.5,
        fill: 'var(--bm-status-warning)',
        opacity: (0.5 + 0.4 * pulse).toFixed(3),
      }),
    );
    text(g, R, boxTop + boxH + 20, `还有 ${n - fits} 个副本放不进来`, {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-status-warning)',
      weight: 600,
    });
  } else {
    text(g, R, boxTop + boxH + 20, '每个副本都塞得进去', { anchor: 'end', size: 12 });
  }
  text(g, L, boxTop + boxH + 20, '[0, 1)', { size: 11 });

  text(g, L, 186, `N = ${n}`, { size: 28, color: 'var(--bm-fg-strong)', weight: 600 });
  text(g, L + 118, 186, `N · a = ${total.toFixed(2)}`, {
    size: 20,
    color: over ? 'var(--bm-status-warning)' : 'var(--bm-accent)',
    weight: 600,
  });
  text(g, L + 118, 206, '容量上限 1', { size: 11 });

  text(g, L, 248, over ? '副本都在 [0,1) 里，总长却超过 1 —— 矛盾。' : '只要 a>0，取 N > 1/a，长度预算就会超过 1。', {
    size: 12,
    color: over ? 'var(--bm-status-warning)' : 'var(--bm-fg-default)',
  });
  text(g, L, 274, '于是 a = 0；而可数可加又要求 1 = Σa = 0。', { size: 12, color: 'var(--bm-fg-default)' });
  text(g, L, 302, 'V 不可测 —— 卡拉西奥多里的等式不可能对所有 A 成立。', {
    size: 12,
    color: 'var(--bm-accent)',
    weight: 600,
  });
}

/* ══ 主实现 ════════════════════════════════════════════════ */

export function createViz() {
  /* 第一节：随时间推进的切开 */
  let root: SVGGElement | null = null;
  let readInside: ReturnType<typeof readout> | null = null;
  let readOutside: ReturnType<typeof readout> | null = null;

  /* 第二节：自己切 */
  let root2: SVGGElement | null = null;
  const tune = { pieces: 4, measure: E_MEASURE, shift: 0 };
  let tuneReads:
    | {
        inside: ReturnType<typeof readout>;
        outside: ReturnType<typeof readout>;
        sum: ReturnType<typeof readout>;
      }
    | null = null;
  let tuneBadge: HTMLElement | null = null;

  const paintTune = (): void => {
    if (!root2) return;
    const a = shiftIntoUnit(A_SET, tune.shift);
    const e = fragment(tune.measure, tune.pieces);
    root2.replaceChildren();
    drawSplit(root2, a, e);
    const cut = cutBy(a, e);
    tuneReads?.inside.set(f3(cut.insideMeasure));
    tuneReads?.outside.set(f3(cut.outsideMeasure));
    tuneReads?.sum.set(f3(cut.insideMeasure + cut.outsideMeasure));
    if (tuneBadge) {
      tuneBadge.textContent = `|A| = ${f3(cut.total)}　差 ${f3(cut.gap)}`;
    }
  };

  const render = (t: number): void => {
    if (!root) return;
    const { index, local } = phaseOf(t, T_ENDS);
    root.replaceChildren();

    if (index < 2) {
      const e = index === 0 ? BLADE : fanOut(clamp01(local));
      drawSplit(root, A_SET, e);
      const cut = cutBy(A_SET, e);
      readInside?.set(f3(cut.insideMeasure));
      readOutside?.set(f3(cut.outsideMeasure));
      return;
    }

    // 第三幕：硬切 —— 旧场景不依赖新场景，退场窗口压到很小（AGENTS 10.9）
    const fade = smoothstep(0, 0.05, local);
    const prev = el('g', { opacity: (1 - fade).toFixed(3) });
    drawSplit(prev, A_SET, SHARDS);
    root.append(prev);

    const scene = el('g', { opacity: fade.toFixed(3) });
    const n = Math.max(1, Math.round(1 + smoothstep(0, 1, local) * 23));
    drawCapacity(scene, n, local);
    root.append(scene);
    readInside?.set('—');
    readOutside?.set('—');
  };

  return lesson(
    {
      title: '可测集与卡拉西奥多里条件',
      intro:
        '可测集的判据只有一条：拿它去切**任何**集合 $A$，切出的两块加起来必须正好等于 $A$ 自己的外测度。',
      seconds: SEGMENT_SECONDS,
      captions: [
        '一段区间把 $A$ 切成两块，两块的长度加起来正好是 $|A|$。',
        '把 $E$ 切成十六段散在整条线上，两块加起来仍然是 $|A|$。',
        '换一个「每类取一个代表」的 $E$：$N$ 个不相交副本都在 $[0,1)$ 里，$Na\\le 1$ 撑不下去。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '用一个集合去切另一个集合，比较两块测度之和与整体测度',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        render(0);
      },
      mountPanel(host) {
        card(host, {
          title: '卡拉西奥多里判据',
          body: '对**每一个** $A$ 都成立，才叫可测。',
          formula: 'm^{*}(A)=m^{*}(A\\cap E)+m^{*}(A\\setminus E)',
        });
        readInside = readout(host, { label: '|A ∩ E|', value: '0.000' });
        readOutside = readout(host, { label: '|A ∖ E|', value: '0.000' });
        hint(host, '这把刀 $E$ 的总长固定 $0.35$；$A$ 是三段，总长 $0.64$。');
      },
      update(t) {
        render(t);
      },
    },
    {
      title: '自己切：怎么切都亏不了',
      intro: '三个滑杆都归你：把刀切碎、改它的长度、把 $A$ 挪个位置。',
      columns: 1,
      captions: ['拖滑杆：碎片数、$|E|$、$A$ 的位置怎么变，两块之和都等于 $|A|$。'],
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '可交互的切割：两块测度之和恒等于整体测度',
        });
        root2 = el('g', {});
        svg.append(root2);
        host.append(svg);
        paintTune();
      },
      mountPanel(host) {
        tuneReads = {
          inside: readout(host, { label: '|A ∩ E|' }),
          outside: readout(host, { label: '|A ∖ E|' }),
          sum: readout(host, { label: '两块之和' }),
        };
        tuneBadge = badge(host, 'accent');
        slider(host, {
          label: '碎片数 n',
          min: 1,
          max: 16,
          step: 1,
          value: tune.pieces,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            tune.pieces = Math.round(value);
            paintTune();
          },
        });
        slider(host, {
          label: '刀的总长 |E|',
          min: 0.05,
          max: 0.9,
          step: 0.01,
          value: tune.measure,
          format: (v) => v.toFixed(2),
          onInput(value) {
            tune.measure = value;
            paintTune();
          },
        });
        slider(host, {
          label: 'A 的平移',
          min: -0.15,
          max: 0.15,
          step: 0.01,
          value: tune.shift,
          format: (v) => v.toFixed(2),
          onInput(value) {
            tune.shift = value;
            paintTune();
          },
        });
        hint(host, '读数「差」永远是 $0$ —— 这正是「可测」的意思；换成 Vitali 集就没法算这一格了。');
      },
      update() {
        paintTune();
      },
    },
  );
}
