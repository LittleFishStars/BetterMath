/**
 * 度量空间与完备化
 *
 * 一句话：ℚ 里点再密，「尺子量出来的 √2」也不在其中 —— 柯西列欠的那个极限，
 * 补上去就叫完备化；而不同的柯西列可以欠同一个极限，所以补的是「等价类」。
 *
 * 第一节：数轴在 √2 处有个洞，十进截断一步步挤过去；换到「到洞的距离」的对数图上，
 *        就看见它按 10 的幂往下掉 —— 这就是柯西列。
 * 第二节：十进制截断与牛顿迭代是两条完全不同的柯西列，彼此却靠拢到 0，
 *        它们代表补全后的同一个点。拖动 n 自己看。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { SQRT2, decimalTruncations, distance, newtonSqrt2, sci } from './math';

const W = 760;
const H = 460;

/** 三幕：看见洞 → 点列挤过去 → 换成对数距离，看清 10 倍律 */
const TIMER = timing([3.0, 5.2, 3.6]);
const ENDS = TIMER.ends;

const TRUNC = decimalTruncations(6); // x_0 … x_6
const NEWTON = newtonSqrt2(6); // y_0 … y_6

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sub = (n: number): string => SUB[n] ?? String(n);

interface TextOptions {
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}

function label(
  x: number,
  y: number,
  content: string,
  options: TextOptions = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 13,
    'font-weight': options.weight ?? 400,
    fill: options.fill ?? 'var(--bm-fg-muted)',
  });
  node.textContent = content;
  return node;
}

/* ────────────────────────── 第一节 ────────────────────────── */

const A_LEFT = 56;
const A_RIGHT = W - 56;
const A_FROM = 1.392;
const A_TO = 1.436;
const AXIS_Y = 238;
const A_SPAN = A_RIGHT - A_LEFT;
const axOf = (x: number): number => A_LEFT + ((x - A_FROM) / (A_TO - A_FROM)) * A_SPAN;
/** 屏幕 9px 对应的世界长度：数轴在洞两边各断开这么宽 */
const HOLE_W = (9 / A_SPAN) * (A_TO - A_FROM);

const B_LEFT = 104;
const B_RIGHT = 690;
const B_TOP = 106;
const B_BOTTOM = 372;
const bxOf = (n: number): number => B_LEFT + (n - 1) * ((B_RIGHT - B_LEFT) / 5);
const byOf = (log: number): number => B_BOTTOM + (log / -7) * (B_TOP - B_BOTTOM);
const LOG_GAP = TRUNC.slice(1).map((v) => Math.log10(Math.abs(v - SQRT2)));

interface DotBundle {
  dot: SVGCircleElement;
  leader: SVGLineElement;
  text: SVGTextElement;
}

interface SectionOne {
  sceneA: SVGGElement;
  sceneB: SVGGElement;
  dots: DotBundle[];
  boundPath: SVGPathElement;
  gapPath: SVGPathElement;
  gapDots: SVGCircleElement[];
}

function buildSectionOne(host: HTMLElement): SectionOne {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': '有理数轴在根号 2 处留着一个洞，十进截断点列不断逼近它',
  });

  const sceneA = el('g', {});
  const sceneB = el('g', { opacity: 0 });
  svg.append(sceneA, sceneB);

  // ── 数轴：在 √2 处真地断开，露出那个洞 ──
  const holeL = axOf(SQRT2 - HOLE_W);
  const holeR = axOf(SQRT2 + HOLE_W);
  const axis = [
    el('line', { x1: A_LEFT, y1: AXIS_Y, x2: holeL, y2: AXIS_Y, class: 'viz__axis' }),
    el('line', { x1: holeR, y1: AXIS_Y, x2: A_RIGHT, y2: AXIS_Y, class: 'viz__axis' }),
    el('line', { x1: holeL, y1: AXIS_Y - 5, x2: holeL, y2: AXIS_Y + 5, class: 'viz__axis' }),
    el('line', { x1: holeR, y1: AXIS_Y - 5, x2: holeR, y2: AXIS_Y + 5, class: 'viz__axis' }),
  ];
  sceneA.append(...axis);

  // 刻度：只标三位小数，读数交给面板
  for (const value of [1.4, 1.41, 1.42, 1.43]) {
    const px = axOf(value);
    sceneA.append(el('line', { x1: px, y1: AXIS_Y - 3, x2: px, y2: AXIS_Y + 3, class: 'viz__tick' }));
    sceneA.append(label(px, AXIS_Y + 22, value.toFixed(2), { size: 12 }));
  }

  // 稠密的有理数：每隔 0.0004 一个，洞附近留空
  for (let x = A_FROM + 0.0002; x < A_TO; x += 0.0004) {
    if (Math.abs(x - SQRT2) < HOLE_W * 2.1) continue;
    sceneA.append(
      el('circle', { cx: axOf(x), cy: AXIS_Y, r: 1.7, fill: 'var(--bm-brand-a30)' }),
    );
  }
  sceneA.append(
    label(A_RIGHT, AXIS_Y + 44, '每一个小点都是有理数，密密麻麻', {
      anchor: 'end',
      size: 12,
    }),
  );

  // 洞
  sceneA.append(
    el('circle', {
      cx: axOf(SQRT2),
      cy: AXIS_Y,
      r: 11,
      fill: 'none',
      stroke: 'var(--bm-status-warning)',
      'stroke-width': 1.6,
      'stroke-dasharray': '3 4',
    }),
  );
  sceneA.append(
    label(axOf(SQRT2), AXIS_Y - 22, '√2 不在 ℚ 里', {
      size: 15,
      fill: 'var(--bm-status-warning)',
      weight: 500,
    }),
  );

  // 点列：六个标签在上，细线牵到轴上那个几乎相同的落点
  const dots: DotBundle[] = [];
  for (let i = 1; i <= 6; i += 1) {
    const dotX = axOf(TRUNC[i]);
    const dotY = AXIS_Y - 2;
    const labelX = 84 + (i - 1) * 116;
    const leader = el('line', {
      x1: labelX,
      y1: 138,
      x2: dotX,
      y2: dotY - 6,
      stroke: 'var(--bm-brand-a30)',
      'stroke-width': 1,
    });
    const dot = el('circle', {
      cx: dotX,
      cy: dotY,
      r: 5,
      fill: 'var(--bm-chart-dot)',
      stroke: 'var(--bm-bg-canvas)',
      'stroke-width': 1.5,
      opacity: 0,
    });
    const text = label(labelX, 132, `x${sub(i)}`, {
      size: 15,
      fill: 'var(--bm-accent)',
      weight: 500,
    });
    text.setAttribute('opacity', '0');
    leader.setAttribute('opacity', '0');
    sceneA.append(leader, dot, text);
    dots.push({ dot, leader, text });
  }

  // ── 场景 B：到洞的距离（对数）──
  sceneB.append(
    label(B_LEFT, B_TOP - 30, '到 √2 的距离（对数刻度）', {
      anchor: 'start',
      size: 14,
      fill: 'var(--bm-fg-default)',
      weight: 500,
    }),
  );
  sceneB.append(
    el('line', {
      x1: B_LEFT,
      y1: B_TOP - 12,
      x2: B_LEFT,
      y2: B_BOTTOM,
      class: 'viz__axis',
    }),
  );
  sceneB.append(
    el('line', {
      x1: B_LEFT,
      y1: B_BOTTOM,
      x2: B_RIGHT + 24,
      y2: B_BOTTOM,
      class: 'viz__axis',
    }),
  );
  for (let k = 1; k <= 6; k += 1) {
    const py = byOf(-k);
    sceneB.append(
      el('line', { x1: B_LEFT - 4, y1: py, x2: B_LEFT, y2: py, class: 'viz__tick' }),
    );
    sceneB.append(
      label(B_LEFT - 10, py + 4, `10⁻${SUP[k]}`, {
        anchor: 'end',
        size: 11,
      }),
    );
  }
  for (let n = 1; n <= 6; n += 1) {
    sceneB.append(
      label(bxOf(n), B_BOTTOM + 22, String(n), { size: 12 }),
    );
  }
  sceneB.append(label(B_RIGHT + 24, B_BOTTOM + 40, '项数 n', { anchor: 'end', size: 12 }));

  // 10^-n 的上界：对数坐标里是一条直线
  const boundPath = el('path', {
    d: `M ${bxOf(1)} ${byOf(-1)} L ${bxOf(6)} ${byOf(-6)}`,
    fill: 'none',
    stroke: 'var(--bm-chart-outline)',
    'stroke-width': 1.4,
    'stroke-dasharray': '5 5',
  });
  sceneB.append(boundPath);
  sceneB.append(
    label(bxOf(6) + 12, byOf(-6) + 16, '上界 10⁻ⁿ', {
      anchor: 'start',
      size: 11,
      fill: 'var(--bm-fg-muted)',
    }),
  );

  const gapPath = el('path', {
    d: '',
    fill: 'none',
    stroke: 'var(--bm-chart-line)',
    'stroke-width': 2.4,
    'stroke-linecap': 'round',
  });
  sceneB.append(gapPath);

  const gapDots = TRUNC.slice(1).map(() =>
    el('circle', { cx: 0, cy: 0, r: 4, fill: 'var(--bm-chart-dot)', opacity: 0 }),
  );
  sceneB.append(...gapDots);

  host.append(svg);
  return { sceneA, sceneB, dots, boundPath, gapPath, gapDots };
}

/* ────────────────────────── 第二节 ────────────────────────── */

const S2_LEFT = 60;
const S2_RIGHT = W - 60;
const S2_FROM = 0.92;
const S2_TO = 1.56;
const S2_Y = 262;
const S2_SPAN = S2_RIGHT - S2_LEFT;
const s2x = (x: number): number => S2_LEFT + ((x - S2_FROM) / (S2_TO - S2_FROM)) * S2_SPAN;
const S2_HOLE = (9 / S2_SPAN) * (S2_TO - S2_FROM);

interface SectionTwo {
  xDot: SVGCircleElement;
  yRing: SVGCircleElement;
  gapLine: SVGLineElement;
  gapText: SVGTextElement;
  xLabel: SVGTextElement;
  yLabel: SVGTextElement;
}

function buildSectionTwo(host: HTMLElement): SectionTwo {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': '十进制截断与牛顿迭代两条柯西列在数轴上同时逼近根号 2',
  });

  svg.append(
    el('line', { x1: S2_LEFT, y1: S2_Y, x2: s2x(SQRT2 - S2_HOLE), y2: S2_Y, class: 'viz__axis' }),
    el('line', { x1: s2x(SQRT2 + S2_HOLE), y1: S2_Y, x2: S2_RIGHT, y2: S2_Y, class: 'viz__axis' }),
  );

  for (const value of [1, 1.2, 1.4, 1.6]) {
    const px = s2x(value);
    if (px < S2_LEFT + 2 || px > S2_RIGHT - 2) continue;
    svg.append(el('line', { x1: px, y1: S2_Y - 3, x2: px, y2: S2_Y + 3, class: 'viz__tick' }));
    svg.append(label(px, S2_Y + 22, value.toFixed(1), { size: 12 }));
  }

  svg.append(
    el('circle', {
      cx: s2x(SQRT2),
      cy: S2_Y,
      r: 11,
      fill: 'none',
      stroke: 'var(--bm-status-warning)',
      'stroke-width': 1.6,
      'stroke-dasharray': '3 4',
    }),
  );
  svg.append(
    label(s2x(SQRT2), S2_Y - 24, '√2（ℚ 里没有）', {
      size: 14,
      fill: 'var(--bm-status-warning)',
      weight: 500,
    }),
  );

  const gapLine = el('line', {
    x1: 0,
    y1: S2_Y - 60,
    x2: 0,
    y2: S2_Y - 60,
    stroke: 'var(--bm-status-warning)',
    'stroke-width': 1.2,
    'stroke-dasharray': '2 3',
  });
  const gapText = label(0, S2_Y - 68, '', { size: 12, fill: 'var(--bm-status-warning)' });

  const yRing = el('circle', {
    cx: s2x(1),
    cy: S2_Y,
    r: 9,
    fill: 'none',
    stroke: 'var(--bm-chart-outline)',
    'stroke-width': 2,
  });
  const xDot = el('circle', {
    cx: s2x(1),
    cy: S2_Y,
    r: 5,
    fill: 'var(--bm-chart-dot)',
    stroke: 'var(--bm-bg-canvas)',
    'stroke-width': 1.5,
  });
  const xLabel = label(0, 0, 'xₙ（十进截断）', {
    size: 13,
    fill: 'var(--bm-fg-default)',
    weight: 500,
  });
  const yLabel = label(0, 0, 'yₙ（牛顿迭代）', {
    size: 13,
    fill: 'var(--bm-fg-muted)',
    weight: 500,
  });

  svg.append(gapLine, gapText, yRing, xDot, xLabel, yLabel);
  host.append(svg);
  return { xDot, yRing, gapLine, gapText, xLabel, yLabel };
}

/* ────────────────────────── 页面 ────────────────────────── */

export function createViz() {
  let s1: SectionOne | null = null;
  let s2: SectionTwo | null = null;
  let termRead: ReturnType<typeof readout> | null = null;
  let gapRead: ReturnType<typeof readout> | null = null;
  let xRead: ReturnType<typeof readout> | null = null;
  let yRead: ReturnType<typeof readout> | null = null;
  let diffRead: ReturnType<typeof readout> | null = null;
  let n = 0;

  const drawSectionOne = (t: number): void => {
    if (!s1) return;
    const { index, local } = phaseOf(t, ENDS);

    // 先演完、再淡化：边界处前一幕还是完整的
    const fade = smoothstep(ENDS[1], ENDS[1] + 0.05, t);
    s1.sceneA.style.opacity = String(1 - fade);
    s1.sceneB.style.opacity = String(smoothstep(ENDS[1] + 0.006, ENDS[1] + 0.056, t));

    const reveal = index <= 0 ? 0 : index === 1 ? local : 1;
    let shown = 0;
    s1.dots.forEach((item, k) => {
      const start = 0.05 + k * 0.135;
      const alpha = smoothstep(start, start + 0.09, reveal);
      if (alpha > 0.5) shown = k + 1;
      item.dot.style.opacity = String(alpha);
      item.leader.style.opacity = String(alpha * 0.6);
      item.text.setAttribute('opacity', String(alpha));
    });

    termRead?.set(shown === 0 ? '—' : `x${sub(shown)} = ${TRUNC[shown]}`);
    gapRead?.set(shown === 0 ? '—' : sci(Math.abs(TRUNC[shown] - SQRT2)));

    // 距离图：点随幕内进度连续长出
    const progress = (index >= 2 ? local : 0) * 5;
    const whole = Math.min(5, Math.floor(progress));
    const frac = progress - whole;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= whole; i += 1) pts.push([bxOf(i + 1), byOf(LOG_GAP[i])]);
    if (whole < 5 && frac > 0) {
      const a = pts[whole];
      const b = [bxOf(whole + 2), byOf(LOG_GAP[whole + 1])];
      pts.push([a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac]);
    }
    s1.gapPath.setAttribute(
      'd',
      pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`).join(' '),
    );
    s1.gapDots.forEach((dot, i) => {
      const alpha = clamp01(progress - i);
      dot.setAttribute('cx', String(bxOf(i + 1)));
      dot.setAttribute('cy', String(byOf(LOG_GAP[i])));
      dot.setAttribute('opacity', String(alpha));
    });
  };

  const drawSectionTwo = (): void => {
    if (!s2) return;
    const xn = TRUNC[n];
    const yn = NEWTON[n];
    const gap = distance(xn, yn);
    const xPx = s2x(xn);
    const yPx = s2x(yn);

    s2.xDot.setAttribute('cx', String(xPx));
    s2.yRing.setAttribute('cx', String(yPx));
    s2.xLabel.setAttribute('x', String(xPx));
    s2.xLabel.setAttribute('y', String(S2_Y - 20));
    s2.xLabel.setAttribute('text-anchor', 'middle');
    s2.yLabel.setAttribute('x', String(yPx));
    s2.yLabel.setAttribute('y', String(S2_Y + 40));
    s2.yLabel.setAttribute('text-anchor', 'middle');

    // 差距小到画不出来时，就用一个「重合」的标注代替双箭头
    const visible = gap > 0.004;
    s2.gapLine.setAttribute('opacity', visible ? '1' : '0');
    s2.gapText.setAttribute('opacity', visible ? '1' : '0');
    if (visible) {
      const mid = (xPx + yPx) / 2;
      s2.gapLine.setAttribute('x1', String(xPx));
      s2.gapLine.setAttribute('x2', String(yPx));
      s2.gapText.setAttribute('x', String(mid));
      s2.gapText.textContent = `相差 ${sci(gap)}`;
    }

    xRead?.set(xn.toFixed(6));
    yRead?.set(yn.toFixed(6));
    diffRead?.set(sci(gap));
  };

  return lesson(
    {
      title: '有理数轴上的洞',
      intro:
        '有理数在数轴上稠密 —— 随便取一段都能找到有理数。可尺子量出的 $\\sqrt2$，偏偏不在其中。',
      seconds: [3.0, 5.2, 3.6],
      captions: [
        'ℚ 在数轴上密密麻麻，$\\sqrt2$ 那里却是一个洞。',
        '十进截断全是有理数，它们一点点挤向那个洞。',
        '到洞的距离按 $10^{-n}$ 掉下去 —— 这就是柯西列。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        s1 = buildSectionOne(host);
        drawSectionOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '不完备',
          body: '柯西列欠的极限，ℚ 里没有；把极限补进去，就得到完备化的 ℝ。',
          formula: '\\mathbb{Q}\\ \\subset\\ \\mathbb{R}',
        });
        termRead = readout(host, { label: '最新一项' });
        gapRead = readout(host, { label: '它到 √2 的距离' });
        hint(host, '十进截断 $x_n=\\lfloor\\sqrt2\\cdot10^n\\rfloor/10^n$ 永远是有理数。');
      },
      update(t) {
        drawSectionOne(t);
      },
    },
    {
      title: '柯西列的等价类',
      intro: '补全的不是某一条柯西列，而是一整类 —— 只要彼此靠拢，就代表同一个点。',
      captions: ['两条不同路径的柯西列，差趋于 0，就代表补全后的同一个点。'],
      columns: 1,
      mountFigure(host) {
        s2 = buildSectionTwo(host);
        if (!s2) return;
        drawSectionTwo();
      },
      mountPanel(host) {
        slider(host, {
          label: '第 n 项',
          min: 0,
          max: 6,
          step: 1,
          value: n,
          format: (v) => `n = ${v}`,
          onInput(value) {
            n = value;
            drawSectionTwo();
          },
        });
        xRead = readout(host, { label: 'xₙ（十进截断）' });
        yRead = readout(host, { label: 'yₙ（牛顿迭代）' });
        diffRead = readout(host, { label: '|xₙ − yₙ|' });
        hint(
          host,
          '牛顿迭代 $y_{n+1}=\\tfrac12\\left(y_n+\\tfrac{2}{y_n}\\right)$ 从上方逼近，截断从下方逼近。',
        );
        drawSectionTwo();
      },
    },
  );
}
