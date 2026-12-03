/**
 * 多项式与带余除法
 *
 * 一句话：长除法每一步都把当前式子的最高次消掉，所以余式的次数严格下降，
 * 降到低于除式就停 —— 停下来的那个式子就是余式。
 *
 * 第一节用动画走完一次真实的长除法（4 次 ÷ 2 次，商 2 次）；
 * 第二节把除式换成一次式：这时余式只剩一个数，而且正好是 f(a)。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  degree,
  divideByLinear,
  evaluate,
  longDivision,
  negate,
  polyText,
  termText,
  type Poly,
} from './math';

/** 被除式 2x⁴ − 3x³ + x − 5（缺 x² 项，正好演示「按次数对齐」） */
const F: Poly = [-5, 1, 0, -3, 2];
/** 除式 x² + x + 2 */
const G: Poly = [2, 1, 1];
const DIV = longDivision(F, G);

const SECONDS = [3.4, 3.8, 4.4, 3.4];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;

// ── 竖式版式 ────────────────────────────────────────────────
// 视图框窄一点：手机上缩到 356px 宽时，字号还能保住 11px 上下
const W = 620;
const H = 490;
/** 最左边那一列对应的次数 */
const DEG_MAX = degree(F);
const COL_W = 82;
const TABLE_L = 152;
/** 某一次数的列中心 */
const colX = (k: number): number => TABLE_L + (DEG_MAX - k + 0.5) * COL_W;
const RULE_R = 560;
const INK = 'rgba(27, 39, 57, 0.32)';

const Y = {
  hint: 26,
  quotient: 56,
  rule1: 72,
  dividend: 110,
  p1: 152,
  rule2: 166,
  r1: 202,
  p2: 244,
  rule3: 258,
  r2: 294,
  p3: 336,
  rule4: 350,
  r3: 386,
  note: 428,
  chips: 466,
} as const;

interface TextOpts {
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  opacity?: number;
  weight?: number;
  italic?: boolean;
}

function addText(
  parent: SVGElement,
  x: number,
  y: number,
  content: string,
  opts: TextOpts = {},
): void {
  const node = el('text', {
    x,
    y,
    'text-anchor': opts.anchor ?? 'middle',
    'font-size': opts.size ?? 20,
    fill: opts.color ?? 'var(--bm-fg-strong)',
    ...(opts.weight === undefined ? {} : { 'font-weight': opts.weight }),
    ...(opts.opacity === undefined ? {} : { opacity: opts.opacity }),
  });
  if (opts.italic) node.setAttribute('font-style', 'italic');
  node.textContent = content;
  parent.append(node);
}

/** 一项的文字；行的首项不写正号 */
function termOf(coeff: number, k: number, leading: boolean): string {
  const text = termText(coeff, k);
  return leading && coeff > 0 ? text.slice(1) : text;
}

/** 一行多项式：每一项落在它自己次数的那一列上 */
function addRow(
  parent: SVGElement,
  poly: Poly,
  y: number,
  opacity: number,
  color = 'var(--bm-fg-strong)',
): void {
  if (opacity <= 0.004) return;
  const top = degree(poly);
  for (let k = 0; k <= top; k += 1) {
    const coeff = poly[k] ?? 0;
    if (Math.abs(coeff) < 1e-9) continue;
    addText(parent, colX(k), y, termOf(coeff, k, k === top), { color, opacity });
  }
}

function addRule(parent: SVGElement, y: number, from: number, opacity: number): void {
  if (opacity <= 0.004) return;
  parent.append(
    el('line', {
      x1: from,
      y1: y,
      x2: RULE_R,
      y2: y,
      stroke: INK,
      'stroke-width': 1.4,
      'stroke-linecap': 'round',
      opacity,
    }),
  );
}

/** 减式一行的左端：它的首项所在列再往左一点 */
const ruleFrom = (stepDeg: number): number => colX(stepDeg + degree(G)) - 38;

export function createViz() {
  let svg: SVGSVGElement | null = null;
  let qRead: ReturnType<typeof readout> | null = null;
  let rRead: ReturnType<typeof readout> | null = null;

  const drawTable = (t: number): void => {
    const root = svg;
    if (!root) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 每一块的出现进度：只由 t 决定，任意 t 都是合法中间态
    const head = index === 0 ? smoothstep(0, 0.35, local) : 1;
    const lead = index === 0 ? smoothstep(0.45, 0.8, local) : 1;
    const p1 = index === 0 ? 0 : index === 1 ? smoothstep(0.04, 0.42, local) : 1;
    const q1 = index === 0 ? 0 : index === 1 ? smoothstep(0.5, 0.92, local) : 1;
    const p2 = index <= 1 ? 0 : index === 2 ? smoothstep(0.02, 0.32, local) : 1;
    const q2 = index <= 1 ? 0 : index === 2 ? smoothstep(0.34, 0.62, local) : 1;
    const p3 = index <= 1 ? 0 : index === 2 ? smoothstep(0.64, 0.86, local) : 1;
    const q3 = index <= 1 ? 0 : index === 2 ? smoothstep(0.88, 1, local) : 1;
    const note = index === 3 ? smoothstep(0.1, 0.55, local) : 0;

    root.replaceChildren();

    // 除号的「⌐」：一横一竖，属于式子本身，不是卡片描边
    if (head > 0.01) {
      root.append(
        el('line', {
          x1: TABLE_L - 10,
          y1: Y.rule1,
          x2: TABLE_L - 10,
          y2: Y.dividend + 8,
          stroke: INK,
          'stroke-width': 1.4,
          opacity: head,
        }),
      );
      addRule(root, Y.rule1, TABLE_L - 10, head);
      addText(root, TABLE_L - 24, Y.dividend, polyText(G), {
        anchor: 'end',
        opacity: head,
        color: 'var(--bm-fg-default)',
      });
      addRow(root, F, Y.dividend, head);
    }

    // 商：首项先出现，之后每做完一步长一项
    if (lead > 0.01) {
      const first = DIV.steps[0];
      if (first) {
        addText(root, colX(first.deg), Y.quotient, termOf(first.coeff, first.deg, true), {
          opacity: lead,
          color: 'var(--bm-accent)',
          weight: 600,
        });
      }
      addText(root, TABLE_L - 10, Y.hint, '首项相除：2x⁴ ÷ x² = 2x²', {
        anchor: 'start',
        size: 15,
        color: 'var(--bm-fg-muted)',
        opacity: lead,
      });
    }
    const laterSteps: Array<[number, number]> = [
      [1, q1],
      [2, q2],
    ];
    for (const [i, reveal] of laterSteps) {
      const step = DIV.steps[i];
      if (!step || reveal <= 0.01) continue;
      addText(root, colX(step.deg), Y.quotient, termText(step.coeff, step.deg), {
        opacity: reveal,
        color: 'var(--bm-accent)',
        weight: 600,
      });
    }

    // 三步：减式那一行写成「整行取负」，减完就是下一行
    const rows = [
      { y: Y.p1, rule: Y.rule2, rest: Y.r1, pIn: p1, qOut: q1 },
      { y: Y.p2, rule: Y.rule3, rest: Y.r2, pIn: p2, qOut: q2 },
      { y: Y.p3, rule: Y.rule4, rest: Y.r3, pIn: p3, qOut: q3 },
    ];
    DIV.steps.forEach((step, i) => {
      const row = rows[i];
      if (!row) return;
      addRow(root, negate(step.product), row.y, row.pIn, 'var(--bm-fg-default)');
      addRule(root, row.rule, ruleFrom(step.deg), smoothstep(0.45, 0.7, row.pIn));
      addRow(root, step.rest, row.rest, row.qOut);
    });

    // 结论：余式次数已经低于除式
    if (note > 0.01) {
      addText(root, TABLE_L - 10, Y.note, `余式 ${degree(DIV.r)} 次，除式 ${degree(G)} 次 —— 除不动了`, {
        anchor: 'start',
        size: 16,
        color: 'var(--bm-accent)',
        opacity: note,
        weight: 600,
      });
    }

    // 底部：余式次数的阶梯，每一步降 1
    const levels = [1, q1, q2, q3];
    addText(root, TABLE_L - 10, Y.chips + 6, '余式次数', {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
      opacity: head,
    });
    levels.forEach((level, i) => {
      const on = smoothstep(0.4, 0.75, level);
      const cx = 250 + i * 80;
      const value = String(DEG_MAX - i);
      const chip = el('g', {});
      chip.append(
        el('rect', {
          x: cx - 30,
          y: Y.chips - 16,
          width: 60,
          height: 34,
          rx: 16,
          fill: 'var(--bm-brand-a08)',
          opacity: head,
        }),
        el('rect', {
          x: cx - 30,
          y: Y.chips - 16,
          width: 60,
          height: 34,
          rx: 16,
          fill: 'var(--bm-accent)',
          opacity: on * head,
        }),
      );
      // 深色字与白字各一份，靠透明度交接 —— 颜色不能插值，只能这样叠
      for (const [fill, alpha] of [
        ['var(--bm-fg-default)', head * (1 - on)],
        ['#ffffff', head * on],
      ] as const) {
        if (alpha <= 0.004) continue;
        const label = el('text', {
          x: cx,
          y: Y.chips + 6,
          'text-anchor': 'middle',
          'font-size': 17,
          'font-weight': 600,
          fill,
          opacity: alpha,
        });
        label.textContent = value;
        chip.append(label);
      }
      root.append(chip);
    });

    // 面板读数：图形、读数、动画同源 —— 都从上面那几档 reveal 推
    const qShown: number[] = DIV.q.map(() => 0);
    const reveals = [lead, q1, q2];
    DIV.steps.forEach((step, i) => {
      if ((reveals[i] ?? 1) > 0.45) qShown[step.deg] = step.coeff;
    });
    qRead?.set(qShown.some((v) => Math.abs(v) > 1e-9) ? polyText(qShown) : '—');

    let current: Poly = F;
    if (q1 > 0.55) current = DIV.steps[0]?.rest ?? current;
    if (q2 > 0.55) current = DIV.steps[1]?.rest ?? current;
    if (q3 > 0.55) current = DIV.steps[2]?.rest ?? current;
    rRead?.set(polyText(current));
  };

  // ── 第二节：除式是一次式 ───────────────────────────────────
  /** x³ − 3x² − x + 3 = (x+1)(x−1)(x−3)，三个根都落在滑杆范围里 */
  const F2: Poly = [3, -1, -3, 1];
  let plot: Plot | null = null;
  let a = 0.4;
  let rApart: ReturnType<typeof readout> | null = null;
  let qApart: ReturnType<typeof readout> | null = null;

  const drawLinear = (): void => {
    const target = plot;
    if (!target) return;
    const { q, r } = divideByLinear(F2, a);

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });
    target.curve((x) => evaluate(F2, x), { color: 'var(--bm-chart-line)', width: 3 });

    // 余数就是这个点的高度：横向拉到 y 轴，纵向落到 x 轴
    target.segment([0, r], [a, r], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
      opacity: 0.9,
    });
    target.segment([a, 0], [a, r], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
    });
    target.dot(0, r, { r: 4.5, fill: 'var(--bm-chart-dot)' });
    target.dot(a, r, { r: 6, fill: 'var(--bm-chart-dot)' });
    target.text(a + 0.18, r + 0.7, 'r', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });
    target.text(a, 0.7, 'a', { anchor: 'middle', size: 14, color: 'var(--bm-fg-muted)', italic: true });

    if (Math.abs(r) < 0.08) {
      target.text(a + 0.75, r + 2.6, '余式 ≈ 0：这里是一个根', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-accent)',
      });
    }

    rApart?.set(fmt(r, 2));
    qApart?.set(polyText(q));
  };

  return lesson(
    {
      title: '一层层削下去',
      intro: '四次多项式除以二次多项式，除不尽时剩下的东西能有多大？',
      seconds: SECONDS,
      captions: [
        '被除式 4 次、除式 2 次：商的首项只能是 $2x^2$。',
        '乘回去再减掉，最高次消失，余式降到 3 次。',
        '重复同样的动作：3 次、2 次、1 次，直到低于除式。',
        '$f=gq+r$ 且 $\\deg r<\\deg g$ —— 商与余式都唯一。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '多项式长除法竖式：2x⁴−3x³+x−5 除以 x²+x+2',
        });
        // 别再往上放大：桌面端保持接近原始尺寸，手机上按比例缩
        svg.style.maxWidth = '680px';
        svg.style.margin = '0 auto';
        host.append(svg);
        drawTable(0);
      },
      mountPanel(host) {
        card(host, {
          title: '带余除法',
          body: '余式必须比除式「矮」，否则还能再除一步。',
          formula: 'f=g\\,q+r,\\quad \\deg r<\\deg g',
        });
        qRead = readout(host, { label: '商 q(x)' });
        rRead = readout(host, { label: '当前余式' });
        hint(host, '每一步消掉最高次，余式的次数至少降 1 —— 所以一定会停。');
        drawTable(0);
      },
      update(t) {
        drawTable(t);
      },
    },
    {
      title: '换一个除式：x − a',
      captions: ['除式是一次时，余式只是一个数 —— 而且它等于 $f(a)$。'],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: [-1.75, 3.8],
          yDomain: [-11, 11],
        });
        drawLinear();
      },
      mountPanel(host) {
        card(host, {
          title: '余数定理',
          body: '把 $x=a$ 代进去，右边只剩 $r$。',
          formula: 'f(x)=(x-a)q(x)+r\\;\\Rightarrow\\;r=f(a)',
        });
        slider(host, {
          label: '除式的根 a',
          min: -1.75,
          max: 3.8,
          step: 0.01,
          value: a,
          format: (v) => v.toFixed(2),
          onInput(value) {
            a = value;
            drawLinear();
          },
        });
        rApart = readout(host, { label: '余式 r = f(a)' });
        qApart = readout(host, { label: '商 q(x)' });
        hint(host, '把 $a$ 拖到 $-1$、$1$、$3$，余式三次变成 $0$ —— 那正是三个根。');
        drawLinear();
      },
      update() {
        drawLinear();
      },
    },
  );
}
