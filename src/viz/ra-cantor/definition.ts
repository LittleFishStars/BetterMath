/**
 * 康托尔三分集
 *
 * 一句话：长度可以一直缩到 0，点却一个都不少 ——「大小」和「多少」不是一回事。
 *
 * 第一节两幕：
 *   ① 从 [0,1] 起，每层把每段的中间三分之一挖掉，看总长 1 → (2/3)^n；
 *   ② 停在第五层：长度只剩 13.2%，但 1/4、1/3、2/3 这些点都还留着。
 * 第二节把三进制展开交给读者：拖动 x，看它是不是在一个「只含 0 和 2」的位置上。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  cantorCount,
  cantorLength,
  cantorSpans,
  inCantor,
  removedAt,
  ternaryOf,
  ternaryText,
} from './math';

const W = 460;
const H = 380;
const LEVELS = 5;
const AXIS_X0 = 52;
const AXIS_X1 = 436;
const sx = (v: number): number => AXIS_X0 + v * (AXIS_X1 - AXIS_X0);

const TIMER = timing([5.4, 4.0]);
const ENDS = TIMER.ends;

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
  } = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    style: [
      'font-family: var(--bm-font-sans)',
      `font-size: ${options.size ?? 16}px`,
      `fill: ${options.fill ?? 'var(--bm-fg-strong)'}`,
      `font-weight: ${options.weight ?? 500}`,
      'font-variant-numeric: tabular-nums',
    ].join(';'),
  });
  if (options.opacity !== undefined) node.setAttribute('opacity', String(options.opacity));
  node.textContent = content;
  return node;
}

function line(
  a: number,
  b: number,
  y: number,
  width: number,
  color: string,
  opacity = 1,
): SVGLineElement {
  const node = el('line', {
    x1: a,
    y1: y,
    x2: Math.max(a + 0.8, b),
    y2: y,
    stroke: color,
    'stroke-width': width,
    'stroke-linecap': 'round',
  });
  if (opacity < 1) node.setAttribute('opacity', String(opacity));
  return node;
}

const rowY = (level: number): number => 74 + level * 42;

/**
 * 画一层：第 level 层的 2^level 段。
 *
 * p = 0 是这一层的完整形状，p = 1 是「每段中间三分之一被挖掉」之后的下一层。
 * 所以 p 在中间时，每段都连续地缩成两段 —— 不会在层与层之间跳一下。
 */
function drawRow(g: SVGGElement, level: number, y: number, p: number): void {
  const stroke = level < 3 ? 8 : level < 5 ? 5 : 3.4;
  for (const { a, b } of cantorSpans(level)) {
    const third = (b - a) / 3;
    if (p <= 0.001) {
      g.append(line(sx(a), sx(b), y, stroke, 'var(--bm-chart-line)'));
    } else if (p >= 0.999) {
      g.append(line(sx(a), sx(a + third), y, stroke, 'var(--bm-chart-line)'));
      g.append(line(sx(b - third), sx(b), y, stroke, 'var(--bm-chart-line)'));
    } else {
      const mid = (a + b) / 2;
      const half = (third * p) / 2;
      g.append(line(sx(a), sx(mid - half), y, stroke, 'var(--bm-chart-line)', 0.66 + 0.34 * p));
      g.append(line(sx(mid + half), sx(b), y, stroke, 'var(--bm-chart-line)', 0.66 + 0.34 * p));
    }
  }
}

export function createViz() {
  let root: SVGGElement | null = null;
  let readLevel: ReturnType<typeof readout> | null = null;
  let readCount: ReturnType<typeof readout> | null = null;
  let readLen: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!root) return;
    const { index, local } = phaseOf(t, ENDS);
    root.replaceChildren();
    const g = el('g', {});
    root.append(g);

    if (index === 0) {
      const tau = local * LEVELS;
      const done = Math.min(LEVELS, Math.floor(tau + 1e-9));
      const frac = tau - done;

      g.append(
        txt(AXIS_X0, 42, '每层挖掉每段的中间三分之一', {
          size: 17,
          fill: 'var(--bm-fg-default)',
          anchor: 'start',
        }),
      );

      // 前 done 层已经完成；第 done+1 层正在挖
      for (let level = 0; level <= done; level += 1) {
        g.append(
          txt(AXIS_X0 - 12, rowY(level) + 5, `n=${level}`, {
            size: 13,
            fill: 'var(--bm-fg-muted)',
            anchor: 'end',
          }),
        );
        drawRow(g, level, rowY(level), 0);
      }
      if (done < LEVELS) {
        g.append(
          txt(AXIS_X0 - 12, rowY(done + 1) + 5, `n=${done + 1}`, {
            size: 13,
            fill: 'var(--bm-fg-muted)',
            anchor: 'end',
          }),
        );
        drawRow(g, done, rowY(done + 1), frac);
      }

      // 当前层的总长条：长度按真实比例
      const barY = rowY(Math.min(done + 1, LEVELS)) + 20;
      g.append(
        el('rect', {
          x: AXIS_X0,
          y: barY,
          width: AXIS_X1 - AXIS_X0,
          height: 6,
          rx: 3,
          fill: 'var(--bm-brand-a05)',
        }),
      );
      g.append(
        el('rect', {
          x: AXIS_X0,
          y: barY,
          width: Math.max(1.5, (AXIS_X1 - AXIS_X0) * cantorLength(done)),
          height: 6,
          rx: 3,
          fill: 'var(--bm-chart-fill)',
        }),
      );
      g.append(
        txt(
          AXIS_X1,
          barY + 24,
          `${LevelText(done)}：${cantorCount(done)} 段，总长 ${(cantorLength(done) * 100).toFixed(1)}%`,
          { size: 15, fill: 'var(--bm-fg-muted)', anchor: 'end' },
        ),
      );

      readLevel?.set(String(done));
      readCount?.set(String(cantorCount(done)));
      readLen?.set(`${(cantorLength(done) * 100).toFixed(1)}%`);
      return;
    }

    // 第二幕：停在最后一层，突出「点还在」
    const fade = smoothstep(0, 0.25, local);
    const tree = el('g', {});
    tree.setAttribute('opacity', String(0.34 + 0.42 * (1 - fade)));
    g.append(tree);
    for (let level = 0; level <= LEVELS; level += 1) {
      tree.append(
        txt(AXIS_X0 - 12, rowY(level) + 5, `n=${level}`, {
          size: 13,
          fill: 'var(--bm-fg-muted)',
          anchor: 'end',
        }),
      );
      drawRow(tree, level, rowY(level), 0);
    }

    // 剩下的点：标出三个「三进制只含 0 和 2」的位置
    const keep: Array<[number, string]> = [
      [1 / 4, '1/4'],
      [1 / 3, '1/3'],
      [2 / 3, '2/3'],
    ];
    for (const [value, label] of keep) {
      g.append(
        txt(sx(value), rowY(LEVELS) - 14, label, {
          size: 14,
          fill: 'var(--bm-accent)',
          opacity: fade,
        }),
      );
      const dot = el('circle', {
        cx: sx(value),
        cy: rowY(LEVELS),
        r: 5,
        fill: 'var(--bm-chart-dot)',
      });
      dot.setAttribute('opacity', String(fade));
      g.append(dot);
    }

    const barY = 322;
    g.append(
      el('rect', {
        x: AXIS_X0,
        y: barY,
        width: AXIS_X1 - AXIS_X0,
        height: 10,
        rx: 5,
        fill: 'var(--bm-brand-a05)',
      }),
    );
    g.append(
      el('rect', {
        x: AXIS_X0,
        y: barY,
        width: Math.max(2, (AXIS_X1 - AXIS_X0) * cantorLength(LEVELS) * fade),
        height: 10,
        rx: 5,
        fill: 'var(--bm-chart-fill)',
      }),
    );
    g.append(
      txt(AXIS_X1, barY - 10, `剩余长度 ${(cantorLength(LEVELS) * 100).toFixed(1)}%`, {
        size: 14,
        fill: 'var(--bm-fg-muted)',
        anchor: 'end',
        opacity: fade,
      }),
    );
    g.append(
      txt(AXIS_X0, barY + 36, '长度趋近 0，可点一个没少', {
        size: 15,
        fill: 'var(--bm-fg-muted)',
        anchor: 'start',
        opacity: fade,
      }),
    );
    g.append(
      txt(AXIS_X0, barY + 58, '0.020202… 这类位置全留着', {
        size: 15,
        fill: 'var(--bm-fg-muted)',
        anchor: 'start',
        opacity: fade,
      }),
    );

    readLevel?.set(String(LEVELS));
    readCount?.set(String(cantorCount(LEVELS)));
    readLen?.set(`${(cantorLength(LEVELS) * 100).toFixed(1)}%`);
  };

  /* ── 第二节：三进制判别器 ── */
  let judgeRoot: SVGGElement | null = null;
  let judgeX = 0.5;
  let readTernary: ReturnType<typeof readout> | null = null;
  let readMember: ReturnType<typeof readout> | null = null;

  const DIGITS = 8;
  const drawJudge = (): void => {
    if (!judgeRoot) return;
    judgeRoot.replaceChildren();
    const g = el('g', {});
    judgeRoot.append(g);

    const digits = ternaryOf(Math.round(judgeX * 1000), 1000, DIGITS);
    const member = inCantor(digits);
    const cut = removedAt(digits);

    const boxW = 40;
    const gap = 7;
    const total = DIGITS * boxW + (DIGITS - 1) * gap;
    const startX = (W - total) / 2 + 16;
    g.append(txt(startX - 16, 88, '0.', { size: 22, fill: 'var(--bm-fg-muted)', anchor: 'end' }));
    for (let i = 0; i < DIGITS; i += 1) {
      const x = startX + i * (boxW + gap);
      const isOne = digits[i] === 1;
      g.append(
        el('rect', {
          x,
          y: 64,
          width: boxW,
          height: 40,
          rx: 8,
          fill: isOne ? 'var(--bm-brand-a18)' : 'var(--bm-brand-a05)',
        }),
      );
      g.append(
        txt(x + boxW / 2, 64 + 28, String(digits[i]), {
          size: 20,
          fill: isOne ? 'var(--bm-fg-strong)' : 'var(--bm-fg-muted)',
          weight: isOne ? 600 : 400,
        }),
      );
    }
    g.append(
      txt(
        W / 2,
        130,
        cut
          ? `第 ${cut} 位是 1：这个点在第 ${cut} 层被挖掉`
          : '每一位都是 0 或 2：这个点在 C 里',
        { size: 15, fill: 'var(--bm-fg-muted)' },
      ),
    );

    // 数轴与第 4 层的集
    const axisY = 212;
    g.append(
      el('line', {
        x1: AXIS_X0,
        y1: axisY,
        x2: AXIS_X1,
        y2: axisY,
        stroke: 'var(--bm-chart-axis)',
        'stroke-width': 1,
      }),
    );
    for (const { a, b } of cantorSpans(4)) {
      g.append(
        line(sx(a), sx(b), axisY, 10, member ? 'var(--bm-chart-line)' : 'var(--bm-chart-outline)'),
      );
    }

    const px = sx(judgeX);
    g.append(
      el('line', {
        x1: px,
        y1: 146,
        x2: px,
        y2: axisY + 26,
        stroke: 'var(--bm-chart-divider)',
        'stroke-width': 1,
        'stroke-dasharray': '3 4',
      }),
    );
    g.append(el('circle', { cx: px, cy: axisY, r: 6, fill: 'var(--bm-chart-dot)' }));
    g.append(txt(px, axisY + 46, `x = ${judgeX.toFixed(3)}`, { size: 15 }));

    readTernary?.set(ternaryText(digits));
    readMember?.set(member ? '在 C 里' : cut ? `第 ${cut} 层挖掉` : '不在 C 里');
  };

  return lesson(
    {
      title: '一直挖，还能剩下什么',
      intro: '每次都挖掉中间三分之一。长度当然越来越短，可剩下的是什么？',
      seconds: [5.4, 4.0],
      captions: [
        '每挖一次，长度乘 2/3：段数翻倍，总长一路缩水。',
        '五层之后长度只剩 13.2%，可点一个没少：康托尔集不是空的。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '康托尔三分集的逐层构造与剩余长度',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '康托尔集 $C$',
          body: '每层把每段的中间三分之一挖掉，剩下的极限集就是 $C$。',
          formula: '|C_n|=2^n,\\ m(C_n)=(\\tfrac{2}{3})^n',
        });
        readLevel = readout(host, { label: '层数 n' });
        readCount = readout(host, { label: '段数 2ⁿ' });
        readLen = readout(host, { label: '剩余长度 (2/3)ⁿ' });
        hint(host, '$C$ 不可数（和 $[0,1]$ 一样多），但长度是 0 —— 这就是「零测集」。');
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '三进制：这个点在不在 C 里',
      intro: '把 x 写成三进制，只用 0 和 2 的就在，出现 1 的就被挖掉了。',
      captions: ['x 的三进制展开只要出现一位 1，它就在那一层被挖掉。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} 300`,
          role: 'img',
          'aria-label': '用三进制展开判断一个点是否属于康托尔集',
        });
        judgeRoot = el('g', {});
        svg.append(judgeRoot);
        host.append(svg);
        drawJudge();
      },
      mountPanel(host) {
        slider(host, {
          label: '点 x 的位置',
          min: 0,
          max: 1,
          step: 0.001,
          value: judgeX,
          format: (v) => v.toFixed(3),
          onInput(value) {
            judgeX = value;
            drawJudge();
          },
        });
        readTernary = readout(host, { label: '三进制展开' });
        readMember = readout(host, { label: '是否属于 C' });
        hint(host, '试试 $x=1/3$（0.0222…，在）与 $x=0.5$（0.111…，第一层就被挖掉）。');
        drawJudge();
      },
      update() {
        /* 无时间轴：由滑杆驱动 */
      },
    },
  );
}

/** 1 层、2 层…这种读法比「第 0 层」顺口 */
function LevelText(level: number): string {
  return level === 0 ? '起点' : `第 ${level} 层`;
}
