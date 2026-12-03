/**
 * 最大公因式与裴蜀定理
 *
 * 一句话：辗转相除把「找公因式」换成了「越除越小」，而最后一个非零余式
 * 既然是前面几步减出来的，它当然就是 A、B 的一个组合 —— 这就是裴蜀等式。
 *
 * 第一节用动画走完一次辗转相除（A = x³−2x²+3，B = x²−x−2）；
 * 第二节把组合系数交给读者拖，看 uA+vB 这一族曲线始终穿过同一个点。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  add,
  degree,
  euclid,
  evaluate,
  factorText,
  polyText,
  scale,
  type Poly,
} from './math';

const A: Poly = [3, 0, -2, 1]; // x³ − 2x² + 3
const B: Poly = [-2, -1, 1]; // x² − x − 2
const RUN = euclid(A, B);

/** 从数学结果里拼出算式，不手写系数 —— 写错了它自己会露馅 */
function divisionText(step: { a: number[]; b: number[]; q: number[]; r: number[] }): string {
  const right = degree(step.r) < 0 ? '' : ` + ${factorText(step.r)}`;
  return `${polyText(step.a)} = ${factorText(step.q)}·${factorText(step.b)}${right}`;
}

const STEP0 = RUN.steps[0];
const STEP1 = RUN.steps[1];
const GCD = RUN.gcd;

/** 裴蜀等式：gcd = u·A + v·B，按符号挑一种好看的写法 */
const BEZOUT = (() => {
  const { u, v } = RUN;
  const uTxt = degree(u) === 0 && Math.abs((u[0] ?? 0) - 1) < 1e-9 ? 'A' : `${factorText(u)}·A`;
  const vLead = degree(v) >= 0 ? (v[degree(v)] ?? 1) : 1;
  const vTxt = factorText(vLead < 0 ? scale(v, -1) : v);
  const sign = vLead < 0 ? '−' : '+';
  return `${polyText(GCD)} = ${uTxt} ${sign} ${vTxt}·B`;
})();

const SECONDS = [2.8, 3.4, 3.4, 3.8];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;

const W = 720;
const H = 440;
const INK = 'rgba(27, 39, 57, 0.3)';

const Y = {
  a: 52,
  b: 96,
  chip0: 156,
  step0: 164,
  chip1: 222,
  step1: 230,
  gcd: 292,
  box: 322,
  boxH: 74,
  note: 418,
} as const;

interface TextOpts {
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  opacity?: number;
  weight?: number;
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
    'text-anchor': opts.anchor ?? 'start',
    'font-size': opts.size ?? 24,
    fill: opts.color ?? 'var(--bm-fg-strong)',
    ...(opts.weight === undefined ? {} : { 'font-weight': opts.weight }),
    ...(opts.opacity === undefined ? {} : { opacity: opts.opacity }),
  });
  node.textContent = content;
  parent.append(node);
}

/** 步骤编号的小圆点 */
function addChip(parent: SVGElement, cx: number, cy: number, label: string, on: number): void {
  if (on <= 0.004) return;
  parent.append(
    el('circle', {
      cx,
      cy,
      r: 15,
      fill: 'var(--bm-brand-a08)',
      opacity: on,
    }),
    el('circle', {
      cx,
      cy,
      r: 15,
      fill: 'var(--bm-accent)',
      opacity: on,
    }),
  );
  const text = el('text', {
    x: cx,
    y: cy + 5,
    'text-anchor': 'middle',
    'font-size': 15,
    'font-weight': 600,
    fill: '#ffffff',
    opacity: on,
  });
  text.textContent = label;
  parent.append(text);
}

export function createViz() {
  let svg: SVGSVGElement | null = null;

  const drawChain = (t: number): void => {
    const root = svg;
    if (!root) return;
    const { index, local } = phaseOf(t, T_ENDS);

    const head = index === 0 ? smoothstep(0, 0.4, local) : 1;
    const s0 = index === 0 ? 0 : index === 1 ? smoothstep(0.08, 0.7, local) : 1;
    const s1 = index <= 1 ? 0 : index === 2 ? smoothstep(0.08, 0.62, local) : 1;
    const gcdP = index <= 1 ? 0 : index === 2 ? smoothstep(0.66, 0.98, local) : 1;
    const bez = index === 3 ? smoothstep(0.08, 0.6, local) : 0;

    root.replaceChildren();

    addText(root, 40, Y.a, `A = ${polyText(A)}`, { opacity: head });
    addText(root, 40, Y.b, `B = ${polyText(B)}`, { opacity: head });
    addText(root, 40, Y.a - 28, '两个式子，公因式看不出来', {
      size: 14,
      color: 'var(--bm-fg-muted)',
      opacity: head * 0.95,
    });

    // 相除的连线：一根竖线串起两个步骤
    if (s0 > 0.01) {
      root.append(
        el('line', {
          x1: 44,
          y1: Y.chip0,
          x2: 44,
          y2: Y.chip0 + (Y.chip1 - Y.chip0) * s1,
          stroke: INK,
          'stroke-width': 1.4,
          'stroke-dasharray': '4 6',
          opacity: s0,
        }),
      );
    }
    addChip(root, 44, Y.chip0, '1', s0);
    addChip(root, 44, Y.chip1, '2', s1);

    if (s0 > 0.01) {
      addText(root, 74, Y.step0, divisionText(STEP0), { opacity: s0 });
      addText(root, 74, Y.step0 + 26, `余式 ${polyText(STEP0.r)} 只有 1 次，已经比 B 矮`, {
        size: 14,
        color: 'var(--bm-fg-muted)',
        opacity: s0 * 0.95,
      });
    }
    if (s1 > 0.01) {
      addText(root, 74, Y.step1, divisionText(STEP1), {
        opacity: s1,
      });
      addText(root, 74, Y.step1 + 26, '余式是 0：上一个余式就是最大公因式', {
        size: 14,
        color: 'var(--bm-fg-muted)',
        opacity: s1 * 0.95,
      });
    }

    if (gcdP > 0.01) {
      addText(root, 40, Y.gcd, `gcd(A, B) = ${polyText(GCD)}`, {
        color: 'var(--bm-accent)',
        weight: 600,
        size: 26,
        opacity: gcdP,
      });
    }

    // 裴蜀：把最后一步倒过来
    if (bez > 0.01) {
      root.append(
        el('rect', {
          x: 32,
          y: Y.box,
          width: W - 64,
          height: Y.boxH,
          rx: 18,
          fill: 'var(--bm-brand-a05)',
          opacity: bez,
        }),
      );
      addText(root, 58, Y.box + 46, BEZOUT, {
        size: 25,
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: bez,
      });
      addText(root, 58, Y.note, 'gcd 由 A、B 自己组合而成 —— 这就是裴蜀等式', {
        size: 14,
        color: 'var(--bm-fg-muted)',
        opacity: bez * 0.95,
      });
    }
  };

  // ── 第二节：uA + vB 扫过哪一族曲线 ─────────────────────────
  let plot: Plot | null = null;
  let u = 1;
  let v = 0.5;
  let atRead: ReturnType<typeof readout> | null = null;
  let degRead: ReturnType<typeof readout> | null = null;

  const drawFamily = (): void => {
    const target = plot;
    if (!target) return;
    const combo = add(scale(A, u), scale(B, v));

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });

    // 两个原始式子：淡、虚线，只作参照
    target.curve((x) => evaluate(A, x), {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '6 5',
      opacity: 0.8,
    });
    target.curve((x) => evaluate(B, x), {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '2 6',
      opacity: 0.8,
    });
    // 最短的那个组合：gcd 本身
    target.segment([-1.5, -0.5], [1.5, 2.5], {
      color: 'var(--bm-chart-divider)',
      width: 1.4,
      dash: '4 4',
      opacity: 0.85,
    });
    // 用户凑出来的组合
    target.curve((x) => evaluate(combo, x), { color: 'var(--bm-chart-line)', width: 3.2 });
    target.dot(-1, 0, { r: 6, fill: 'var(--bm-chart-dot)' });
    target.text(-1.1, -2.4, '(−1, 0)', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });

    atRead?.set(fmt(evaluate(combo, -1), 2));
    degRead?.set(String(degree(combo)));
  };

  return lesson(
    {
      title: '越除越小',
      intro: '两个多项式有多大一块公共的因式？直接看系数是看不出来的。',
      seconds: SECONDS,
      captions: [
        '$A$ 三次、$B$ 二次：公因式藏在系数里，看不出来。',
        '相除一次：$A=(x-1)B+(x+1)$，余式只剩 1 次。',
        '再用 $x+1$ 除 $B$：余式是 $0$，上一个余式就是 $\\gcd$。',
        '把最后一步倒过来：$x+1$ 本身就是 $A$、$B$ 的组合。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '辗转相除的算式链与裴蜀等式',
        });
        host.append(svg);
        drawChain(0);
      },
      mountPanel(host) {
        card(host, {
          title: '辗转相除',
          body: '余式的次数一路下降，最后不为零的那个就是最大公因式。',
          formula: 'A=q_0B+r_1,\\;B=q_1r_1+0',
        });
        hint(host, '相除次数有限：每次余式的次数至少降 1，一定会到 0。');
        drawChain(0);
      },
      update(t) {
        drawChain(t);
      },
    },
    {
      title: '你能凑出什么',
      captions: ['不管 $u$、$v$ 怎么调，$uA+vB$ 都穿过 $(-1,0)$。'],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [-1.5, 1.5],
          yDomain: [-9, 9],
        });
        drawFamily();
      },
      mountPanel(host) {
        card(host, {
          title: '裴蜀等式',
          body: '反过来调系数，能凑出的最短式子就是 $\\gcd$。',
          formula: 'uA+vB=\\gcd(A,B)',
        });
        slider(host, {
          label: '系数 u',
          min: -1.2,
          max: 1.2,
          step: 0.1,
          value: u,
          format: (value) => value.toFixed(1),
          onInput(value) {
            u = value;
            drawFamily();
          },
        });
        slider(host, {
          label: '系数 v',
          min: -1.2,
          max: 1.2,
          step: 0.1,
          value: v,
          format: (value) => value.toFixed(1),
          onInput(value) {
            v = value;
            drawFamily();
          },
        });
        atRead = readout(host, { label: 'uA+vB 在 x = −1 处的值' });
        degRead = readout(host, { label: '次数' });
        hint(host, '那条虚线就是 $x+1$：它一定整除 $uA+vB$，所以所有曲线都过 $(-1,0)$。');
        drawFamily();
      },
      update() {
        drawFamily();
      },
    },
  );
}
