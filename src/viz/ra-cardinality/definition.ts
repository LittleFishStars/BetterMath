/**
 * 集合、对等与基数
 *
 * 一句话：比多少不靠数，靠配对；配不上，才真的多。
 *
 * 第一节按顺序演三幕：
 *   ① ℕ 与 ℤ 逐条连线（连线会交叉，但一个不漏一个不重）；
 *   ② 希尔伯特旅馆：房号翻倍把奇数号全空出来，无限个新人照样住下；
 *   ③ 有理数按斜线点名（用康托尔配对把两个下标换成一个序号）。
 * 第二节把 0/1 位串表交给读者：调行数、换一批位串，对角线取反的那一行永远不在表里。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import {
  bijectionToZ,
  bitsTable,
  cantorPairIndex,
  differsEverywhere,
  enumerateRationals,
  flippedDiagonal,
} from './math';

const W = 480;
const H = 380;

const TIMER = timing([3.2, 4.2, 4.6]);
const ENDS = TIMER.ends;

/** 文字：字号与颜色走内联 style，避免被类选择器盖掉 */
function txt(
  x: number,
  y: number,
  content: string,
  options: {
    size?: number;
    fill?: string;
    anchor?: 'start' | 'middle' | 'end';
    weight?: number;
    opacity?: number;
    italic?: boolean;
  } = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    style: [
      'font-family: var(--bm-font-sans)',
      `font-size: ${options.size ?? 18}px`,
      `fill: ${options.fill ?? 'var(--bm-fg-strong)'}`,
      `font-weight: ${options.weight ?? 500}`,
      'font-variant-numeric: tabular-nums',
      options.italic ? 'font-style: italic' : '',
    ].join(';'),
  });
  if (options.opacity !== undefined) node.setAttribute('opacity', String(options.opacity));
  node.textContent = content;
  return node;
}

function box(
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  opacity = 1,
): SVGRectElement {
  const node = el('rect', { x, y, width: w, height: h, rx: 9, fill });
  if (opacity < 1) node.setAttribute('opacity', String(opacity));
  return node;
}

const rate = (from: number, to: number, p: number): number => smoothstep(from, to, p);

/* ────────────────────────── 第一幕：ℕ 与 ℤ 配对 ────────────────────────── */

const NATURAL = 8;
const ROW_TOP = 68;
const ROW_GAP = 30;
const LEFT_X = 98;
const RIGHT_X = 382;

function scenePairing(g: SVGGElement, local: number): number {
  g.append(txt(LEFT_X, 40, 'ℕ', { size: 22, fill: 'var(--bm-accent)', italic: true }));
  g.append(txt(RIGHT_X, 40, 'ℤ', { size: 22, fill: 'var(--bm-accent)', italic: true }));
  g.append(
    txt(W / 2, 40, 'f(0)=0, f(1)=1, f(2)=−1 …', {
      size: 14,
      fill: 'var(--bm-fg-muted)',
    }),
  );

  let drawn = 0;
  for (let n = 0; n < NATURAL; n += 1) {
    const yFrom = ROW_TOP + n * ROW_GAP;
    const value = bijectionToZ(n);
    const yTo = ROW_TOP + (value + 3) * ROW_GAP;

    const p = rate(n * 0.08, n * 0.08 + 0.22, local);
    if (p > 0.02) drawn += 1;

    // 先画连线，再压上两端的方框，线头不会戳出框外
    if (p > 0.02) {
      const path = el('path', {
        d: `M ${LEFT_X + 27} ${yFrom} C ${LEFT_X + 96} ${yFrom}, ${RIGHT_X - 96} ${yTo}, ${RIGHT_X - 27} ${yTo}`,
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
      });
      path.setAttribute('opacity', String(0.62 * p));
      g.append(path);
    }

    g.append(box(LEFT_X - 27, yFrom - 14, 54, 28, 'var(--bm-brand-a08)'));
    g.append(txt(LEFT_X, yFrom + 7, String(n), { size: 18 }));

    g.append(box(RIGHT_X - 30, yTo - 14, 60, 28, 'var(--bm-brand-a08)'));
    g.append(txt(RIGHT_X, yTo + 7, String(value), { size: 18 }));
  }

  g.append(
    txt(W / 2, H - 40, '连线交叉、顺序打乱都不要紧', {
      size: 15,
      fill: 'var(--bm-fg-muted)',
    }),
  );
  g.append(
    txt(W / 2, H - 16, '不重不漏，就是「一样多」', {
      size: 15,
      fill: 'var(--bm-fg-muted)',
    }),
  );
  return drawn;
}

/* ─────────────────────── 第二幕：希尔伯特旅馆 ─────────────────────── */

const ROOMS = 7;
const ROOM_W = 52;
const ROOM_H = 92;
const ROOM_GAP = 8;
const ROOM_TOTAL = ROOMS * ROOM_W + (ROOMS - 1) * ROOM_GAP;
const ROOM_X0 = (W - ROOM_TOTAL) / 2;
const ROOM_Y = 132;

const roomLeft = (r: number): number => ROOM_X0 + (r - 1) * (ROOM_W + ROOM_GAP);
const roomCenter = (r: number): number => roomLeft(r) + ROOM_W / 2;

function sceneHotel(g: SVGGElement, local: number): number {
  const move = rate(0.09, 0.52, local);
  const arrive = rate(0.62, 0.92, local);

  g.append(
    txt(W / 2, 56, '每位房客搬到「原房号的 2 倍」', {
      size: 16,
      fill: 'var(--bm-fg-default)',
      opacity: 0.35 + 0.65 * rate(0.02, 0.2, local),
    }),
  );

  for (let r = 1; r <= ROOMS; r += 1) {
    const left = roomLeft(r);
    // 空房的高亮：客人腾空时出现，新客人住进去之后再淡掉
    const empty = move * (r % 2 === 1 ? 1 : 0.15) * (1 - 0.75 * arrive);
    g.append(box(left, ROOM_Y, ROOM_W, ROOM_H, 'var(--bm-bg-surface)'));
    if (empty > 0.02) {
      const shade = el('rect', {
        x: left,
        y: ROOM_Y,
        width: ROOM_W,
        height: ROOM_H,
        rx: 9,
        fill: 'var(--bm-brand-a18)',
      });
      shade.setAttribute('opacity', String(empty));
      g.append(shade);
    }
    g.append(
      txt(left + ROOM_W / 2, ROOM_Y - 12, `第 ${r} 间`, {
        size: 13,
        fill: 'var(--bm-fg-muted)',
      }),
    );
  }

  // 原房客：房号 → 2×房号；住在 8 号以后的走出画面并淡出
  for (let r = 1; r <= ROOMS; r += 1) {
    const target = 2 * r;
    const offscreen = target > ROOMS;
    const tx = offscreen
      ? Math.min(W - 4, roomCenter(r) + 60 + (target - ROOMS) * 10)
      : roomCenter(target);
    const x = roomCenter(r) + (tx - roomCenter(r)) * move;
    const alpha = offscreen ? 1 - rate(0.32, 0.52, local) : 1;
    if (alpha <= 0.02) continue;
    const dot = el('circle', {
      cx: x,
      cy: ROOM_Y + ROOM_H / 2,
      r: 11,
      fill: 'var(--bm-chart-dot)',
    });
    dot.setAttribute('opacity', String(alpha));
    g.append(dot);
  }

  // 新客人：住进被腾出来的奇数号房
  if (arrive > 0.02) {
    for (const r of [1, 3, 5, 7]) {
      const x = -26 + (roomCenter(r) + 26) * arrive;
      const dot = el('circle', {
        cx: x,
        cy: ROOM_Y + ROOM_H / 2,
        r: 11,
        fill: 'var(--bm-accent)',
      });
      dot.setAttribute('opacity', String(arrive));
      g.append(dot);
    }
  }

  g.append(
    txt(W - 6, ROOM_Y - 36, '8, 10, 12, 14 …', {
      size: 12,
      fill: 'var(--bm-fg-muted)',
      anchor: 'end',
      opacity: rate(0.3, 0.55, local) * 0.9,
    }),
  );
  g.append(
    txt(W / 2, ROOM_Y + ROOM_H + 44, '奇数号房全空出来', {
      size: 15,
      fill: 'var(--bm-fg-muted)',
      opacity: 0.4 + 0.6 * rate(0.45, 0.8, local),
    }),
  );
  g.append(
    txt(W / 2, ROOM_Y + ROOM_H + 68, '新来的无限个客人正好住满', {
      size: 15,
      fill: 'var(--bm-fg-muted)',
      opacity: 0.4 + 0.6 * rate(0.7, 0.95, local),
    }),
  );

  return ROOMS;
}

/* ───────────────────── 第三幕：有理数按斜线枚举 ───────────────────── */

const COLS = 5;
const CW = 76;
const CH = 46;
const GRID_X = (W - COLS * CW) / 2;
const GRID_Y = 78;
const DIAG_MAX = 2 * COLS - 2; // p+q−2 的最大值

function sceneRationals(g: SVGGElement, local: number): number {
  const tau = local * (DIAG_MAX + 1);
  const now = Math.floor(tau);

  g.append(
    txt(GRID_X - 4, 58, 'p（分子）→', { size: 13, fill: 'var(--bm-fg-muted)', anchor: 'start' }),
  );
  g.append(
    txt(GRID_X - 12, GRID_Y + 22, 'q ↓', { size: 13, fill: 'var(--bm-fg-muted)', anchor: 'end' }),
  );

  let counted = 0;
  for (let q = 1; q <= COLS; q += 1) {
    for (let p = 1; p <= COLS; p += 1) {
      const layer = p + q - 2;
      const x = GRID_X + (p - 1) * CW;
      const y = GRID_Y + (q - 1) * CH;
      if (layer > now) continue;

      counted += 1;
      const fresh = layer === now ? rate(0.02, 0.22, tau - now) : 1;
      const fill = layer === now ? 'var(--bm-brand-a18)' : 'var(--bm-brand-a08)';
      const cell = box(x + 3, y + 3, CW - 6, CH - 6, fill);
      cell.setAttribute('opacity', String(0.35 + 0.65 * (layer === now ? 1 : fresh)));
      g.append(cell);
      g.append(
        txt(x + CW / 2, y + CH / 2 + 8, `${p}/${q}`, {
          size: 19,
          fill: 'var(--bm-fg-default)',
        }),
      );
      g.append(
        txt(x + CW - 10, y + 20, String(cantorPairIndex(p, q)), {
          size: 11,
          fill: 'var(--bm-fg-muted)',
          anchor: 'end',
        }),
      );
    }
  }

  g.append(
    txt(W / 2, GRID_Y + COLS * CH + 34, '每条斜线只有有限个格子', {
      size: 15,
      fill: 'var(--bm-fg-muted)',
    }),
  );
  g.append(
    txt(W / 2, GRID_Y + COLS * CH + 58, '数完第 k 条，再数第 k+1 条', {
      size: 15,
      fill: 'var(--bm-fg-muted)',
    }),
  );
  return counted;
}

/* ────────────────────────── 第二节：对角线 ────────────────────────── */

const DIAG_CELL = 32;
const DIAG_TOP = 46;

function drawDiagonal(g: SVGGElement, n: number, seed: number): number {
  const table = bitsTable(n, seed);
  const target = flippedDiagonal(table);
  const gridX = (W - n * DIAG_CELL) / 2;

  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const x = gridX + i * DIAG_CELL;
      const y = DIAG_TOP + j * DIAG_CELL;
      const diagonal = i === j;
      g.append(
        box(
          x + 1.5,
          y + 1.5,
          DIAG_CELL - 3,
          DIAG_CELL - 3,
          diagonal ? 'var(--bm-brand-a18)' : 'var(--bm-brand-a05)',
        ),
      );
      g.append(
        txt(x + DIAG_CELL / 2, y + DIAG_CELL / 2 + 7, table[j][i] ? '1' : '0', {
          size: 18,
          fill: diagonal ? 'var(--bm-fg-strong)' : 'var(--bm-fg-default)',
          weight: diagonal ? 600 : 400,
        }),
      );
    }
    g.append(
      txt(gridX - 8, DIAG_TOP + j * DIAG_CELL + DIAG_CELL / 2 + 5, `r${j + 1}`, {
        size: 12,
        fill: 'var(--bm-fg-muted)',
        anchor: 'end',
      }),
    );
  }

  // 对角线取反得到的新串
  const starY = DIAG_TOP + n * DIAG_CELL + 26;
  g.append(
    el('line', {
      x1: gridX,
      y1: starY - 12,
      x2: gridX + n * DIAG_CELL,
      y2: starY - 12,
      stroke: 'var(--bm-chart-axis)',
      'stroke-width': 1,
      'stroke-dasharray': '3 4',
    }),
  );
  g.append(
    txt(gridX - 8, starY + DIAG_CELL / 2 + 5, 'r*', {
      size: 13,
      fill: 'var(--bm-accent)',
      anchor: 'end',
      weight: 600,
    }),
  );
  for (let i = 0; i < n; i += 1) {
    const x = gridX + i * DIAG_CELL;
    g.append(box(x + 1.5, starY + 1.5, DIAG_CELL - 3, DIAG_CELL - 3, 'var(--bm-brand-a12)'));
    g.append(
      txt(x + DIAG_CELL / 2, starY + DIAG_CELL / 2 + 7, target[i] ? '1' : '0', {
        size: 18,
        fill: 'var(--bm-accent)',
        weight: 600,
      }),
    );
    g.append(
      txt(x + DIAG_CELL / 2, starY - 3, '≠', { size: 12, fill: 'var(--bm-chart-divider)' }),
    );
  }

  const ok = differsEverywhere(table, target);
  g.append(
    txt(W / 2, starY + DIAG_CELL + 30, ok ? `第 i 行都被改掉一位：r* 不在表里` : 'r* 竟然在表里', {
      size: 14,
      fill: 'var(--bm-fg-muted)',
    }),
  );
  g.append(
    txt(W / 2, starY + DIAG_CELL + 52, `共 ${n} 处不同，一行都跑不掉`, {
      size: 13,
      fill: 'var(--bm-fg-muted)',
    }),
  );

  return ok ? n : 0;
}

export function createViz() {
  let root: SVGGElement | null = null;
  let readCount: ReturnType<typeof readout> | null = null;
  let readCurrent: ReturnType<typeof readout> | null = null;

  let diagSvg: SVGSVGElement | null = null;
  let diagRoot: SVGGElement | null = null;
  let diagSeed = 17;
  let diagN = 8;
  let readRows: ReturnType<typeof readout> | null = null;
  let readDiff: ReturnType<typeof readout> | null = null;

  const redrawDiagonal = (): void => {
    if (!diagRoot) return;
    // 行数变了，画幅高度跟着变，否则 n=10 时底部会被裁掉
    const height = DIAG_TOP + diagN * DIAG_CELL + 26 + DIAG_CELL + 64;
    diagSvg?.setAttribute('viewBox', `0 0 ${W} ${height}`);
    diagRoot.replaceChildren();
    const g = el('g', {});
    diagRoot.append(g);
    const differs = drawDiagonal(g, diagN, diagSeed);
    readRows?.set(String(diagN));
    readDiff?.set(`${differs} 位`);
  };

  const draw = (t: number): void => {
    if (!root) return;
    const { index, local } = phaseOf(t, ENDS);
    root.replaceChildren();
    const g = el('g', {});
    root.append(g);

    if (index === 0) {
      const drawn = scenePairing(g, local);
      readCount?.set(`${drawn} / ${NATURAL} 对`);
      readCurrent?.set(drawn > 0 ? `ℤ 里的 ${bijectionToZ(drawn - 1)}` : '—');
    } else if (index === 1) {
      sceneHotel(g, local);
      readCount?.set(`${ROOMS} 间房`);
      readCurrent?.set('房号 ×2');
    } else {
      const counted = sceneRationals(g, local);
      const last = enumerateRationals(Math.max(1, counted));
      readCount?.set(`${counted} / 25 格`);
      readCurrent?.set(counted > 0 ? `第 ${counted} 个：${last[last.length - 1].toFixed(3)}` : '—');
    }
  };

  return lesson(
    {
      title: '一样多是什么意思',
      intro: '数不完的两个集合，怎么比谁多？先别数，配对着看。',
      seconds: [3.2, 4.2, 4.6],
      captions: [
        '每个 ℕ 配一个 ℤ，连线交叉也没关系：不重不漏就一样多。',
        '房号翻倍，奇数号房全空出来，正好住下无限个新客人。',
        '有理数按斜线依次点名，一个不漏，也能排成一列。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '自然数与整数的配对、希尔伯特旅馆、有理数的斜线枚举',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '对等（等势）',
          body: '两个集合「一样多」，意思是它们之间能建立一一对应，而不是数出来的。',
          formula: '|A|=|B|\\iff \\exists\\ \\text{双射}',
        });
        readCount = readout(host, { label: '已数到' });
        readCurrent = readout(host, { label: '当前对象' });
        hint(host, '有限集看不出区别；一旦无限，「真子集」也可以和全集一样多。');
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '对角线：造一个不在表里的数',
      intro: '任何一张 0/1 位串的清单，都能被对角线打穿。',
      captions: ['第 i 行的第 i 位取反，得到的新串与每一行都不同。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '0/1 位串表与对角线取反得到的新串',
        });
        diagSvg = svg;
        diagRoot = el('g', {});
        svg.append(diagRoot);
        host.append(svg);
        redrawDiagonal();
      },
      mountPanel(host) {
        slider(host, {
          label: '清单行数 n',
          min: 6,
          max: 10,
          step: 1,
          value: diagN,
          format: (v) => `${v} 行`,
          onInput(value) {
            diagN = value;
            redrawDiagonal();
          },
        });
        toggle(host, {
          label: '换一批位串',
          onChange() {
            diagSeed = (diagSeed * 37 + 11) % 9973;
            redrawDiagonal();
          },
        });
        readRows = readout(host, { label: '表里有几行' });
        readDiff = readout(host, { label: 'r* 与表中的不同' });
        hint(
          host,
          '把 $[0,1]$ 的数写成二进制排成表：对角线翻转得到的新数不在表中，所以 $[0,1]$ 不可数。',
        );
        redrawDiagonal();
      },
      update() {
        /* 无时间轴：由滑杆与开关驱动 */
      },
    },
  );
}
