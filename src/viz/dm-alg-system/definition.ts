/**
 * 代数系统与同态
 *
 * 一句话：结合、单位元、逆元层层加上去，半群、幺半群、群就是这条阶梯。
 *
 * 第一节（3 幕动画）：在 $\mathbb Z_4$ 的加法上，从结合律到单位元再到逆元，
 *   看「半群 → 幺半群 → 群」一层层加条件。
 * 第二节（交互）：选两个元素 $a,b$，验证同态是否保运算：
 *   $\varphi(a+b)=\varphi(a)+\varphi(b)$；对照一个不保运算的映射。
 */
import { phaseOf, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import {
  ASSOC_DEMO,
  HOM_BAD,
  HOM_Z4_TO_Z2,
  INV_Z4,
  IDENTITY_Z4,
  checkHomomorphismPair,
  type Homomorphism,
} from './math';

const VIEW_W = 760;
const VIEW_H = 440;

const TIMER_SECONDS = [3.0, 3.2, 3.4];
const TIMER = (() => {
  const total = TIMER_SECONDS.reduce((a, b) => a + b, 0);
  let acc = 0;
  return TIMER_SECONDS.map((sec) => {
    const from = acc / total;
    acc += sec;
    return { from, to: acc / total, seconds: sec };
  });
})();
const SEG_END = TIMER.map((s) => s.to);

/** 三种层级的主色（都取蓝色系，深浅区分） */
const LEVEL_FILL = ['var(--bm-brand-a18)', 'var(--bm-brand-a24)', 'var(--bm-chart-line)'] as const;
const LEVEL_NAME = ['半群', '幺半群', '群'] as const;

interface TextOpts {
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  opacity?: number;
  weight?: number;
}

function addText(g: SVGGElement, x: number, y: number, content: string, opts: TextOpts = {}): void {
  const node = el('text', {
    x,
    y,
    'text-anchor': opts.anchor ?? 'start',
    'font-size': opts.size ?? 14,
    'font-weight': opts.weight ?? 400,
    fill: opts.color ?? 'var(--bm-fg-default)',
    opacity: opts.opacity ?? 1,
  });
  node.textContent = content;
  g.append(node);
}

/** 画一个「运算块」：内容 + 圆角底 */
function block(
  g: SVGGElement,
  x: number,
  y: number,
  w: number,
  h: number,
  content: string,
  options: { fill?: string; opacity?: number; highlight?: boolean } = {},
): void {
  const { fill = 'var(--bm-bg-surface)', opacity = 1, highlight = false } = options;
  g.append(
    el('rect', {
      x,
      y,
      width: w,
      height: h,
      rx: 14,
      fill,
      opacity,
    }),
  );
  addText(g, x + w / 2, y + h / 2 + 6, content, {
    size: highlight ? 20 : 17,
    anchor: 'middle',
    color: 'var(--bm-fg-strong)',
    weight: 600,
    opacity,
  });
}

export function createViz(): VizDefinition {
  /* ── 第一节：阶梯动画 ─────────────────────────────── */
  let root: SVGGElement | null = null;
  let levelRead: ReturnType<typeof readout> | null = null;

  const drawPartOne = (t: number): void => {
    const g = root;
    if (!g) return;
    g.replaceChildren();

    const { index, local } = phaseOf(t, SEG_END);
    const [a, b, c] = ASSOC_DEMO;

    // 阶梯：三行，从下往上依次点亮
    const rows = [
      { y: 250, fill: LEVEL_FILL[0], name: LEVEL_NAME[0], desc: '结合律成立' },
      { y: 180, fill: LEVEL_FILL[1], name: LEVEL_NAME[1], desc: '再加单位元 0' },
      { y: 110, fill: LEVEL_FILL[2], name: LEVEL_NAME[2], desc: '再加逆元，每个元素可逆' },
    ];

    const showLevel = index === 0 ? 1 : index === 1 ? 2 : 3;
    const levelAlpha = (i: number): number => {
      if (i + 1 > showLevel) return 0;
      if (i + 1 === showLevel) return smoothstep(0.1, 0.7, local);
      return 1;
    };

    rows.forEach((row, i) => {
      const alpha = levelAlpha(i);
      if (alpha < 0.01) return;
      g.append(
        el('rect', {
          x: 40,
          y: row.y,
          width: VIEW_W - 80,
          height: 52,
          rx: 16,
          fill: row.fill,
          opacity: alpha,
        }),
      );
      addText(g, 70, row.y + 33, row.name, {
        size: 18,
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: alpha,
      });
      addText(g, 180, row.y + 33, row.desc, {
        size: 14,
        color: 'var(--bm-fg-default)',
        opacity: alpha,
      });
    });

    // 最下面的算式随层级递进
    const exprY = 320;
    if (showLevel >= 1) {
      const alpha = levelAlpha(0);
      block(g, 60, exprY, 200, 50, `(${a}+${b})+${c}`, { opacity: alpha });
      block(g, 300, exprY, 200, 50, `${a}+(${b}+${c})`, { opacity: alpha });
      addText(g, 540, exprY + 33, `= ${a + b + c} ${(a + b + c) % 4}`, {
        size: 16,
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: alpha,
      });
    }

    if (showLevel >= 2) {
      const alpha = levelAlpha(1);
      // 单位元：0+x=x
      block(g, 60, exprY - 70, 160, 46, `${IDENTITY_Z4}+${a}`, { opacity: alpha });
      addText(g, 235, exprY - 47, `=`, {
        size: 18,
        color: 'var(--bm-fg-muted)',
        opacity: alpha,
      });
      block(g, 270, exprY - 70, 120, 46, String(a), {
        fill: 'var(--bm-brand-a18)',
        opacity: alpha,
      });
      addText(g, 420, exprY - 47, '单位元 0：任何元素加它都不变', {
        size: 13,
        color: 'var(--bm-fg-muted)',
        opacity: alpha,
      });
    }

    if (showLevel >= 3) {
      const alpha = levelAlpha(2);
      // 逆元：a 与 a^{-1} 相加得 0
      const invOfA = INV_Z4.find(([x]) => x === a)?.[1] ?? 0;
      block(g, 60, exprY - 140, 120, 46, `${a}+${invOfA}`, { opacity: alpha });
      addText(g, 195, exprY - 117, `=`, {
        size: 18,
        color: 'var(--bm-fg-muted)',
        opacity: alpha,
      });
      block(g, 230, exprY - 140, 100, 46, String(IDENTITY_Z4), {
        fill: 'var(--bm-brand-a18)',
        opacity: alpha,
      });
      addText(g, 380, exprY - 117, '每个元素都有逆元：加上去回到 0', {
        size: 13,
        color: 'var(--bm-fg-muted)',
        opacity: alpha,
      });
    }

    if (levelRead) levelRead.set(LEVEL_NAME[Math.min(showLevel - 1, 2)]);
  };

  /* ── 第二节：同态是否保运算 ─────────────────────── */
  let rootB: SVGGElement | null = null;
  let aRead: ReturnType<typeof readout> | null = null;
  let bRead: ReturnType<typeof readout> | null = null;
  let leftRead: ReturnType<typeof readout> | null = null;
  let rightRead: ReturnType<typeof readout> | null = null;
  let verdict: HTMLElement | null = null;
  let aVal = 1;
  let bVal = 3;
  let useBad = false;

  const currentHom = (): Homomorphism => (useBad ? HOM_BAD : HOM_Z4_TO_Z2);

  const drawPartTwo = (): void => {
    const g = rootB;
    if (!g) return;
    g.replaceChildren();

    const hom = currentHom();
    const check = checkHomomorphismPair(hom, aVal, bVal);

    // 左侧 ℤ₄ 的两个元素
    const yMid = 200;
    block(g, 40, yMid - 30, 130, 56, String(aVal), { fill: 'var(--bm-brand-a18)' });
    block(g, 40, yMid + 40, 130, 56, String(bVal), { fill: 'var(--bm-brand-a18)' });
    addText(g, 105, yMid - 46, 'ℤ₄', { size: 13, anchor: 'middle', color: 'var(--bm-fg-muted)' });
    addText(g, 105, yMid + 88, 'ℤ₄', { size: 13, anchor: 'middle', color: 'var(--bm-fg-muted)' });

    // 中间的加法
    addText(g, 195, yMid - 10, '+', {
      size: 24,
      anchor: 'middle',
      color: 'var(--bm-accent)',
      weight: 600,
    });
    addText(g, 195, yMid + 70, '+', {
      size: 24,
      anchor: 'middle',
      color: 'var(--bm-accent)',
      weight: 600,
    });

    // 映射后 ℤ₂ 的两个像
    block(g, 330, yMid - 30, 110, 56, String(hom.map(aVal)), { fill: 'var(--bm-chart-line)' });
    block(g, 330, yMid + 40, 110, 56, String(hom.map(bVal)), { fill: 'var(--bm-chart-line)' });
    addText(g, 385, yMid - 46, 'ℤ₂', { size: 13, anchor: 'middle', color: 'var(--bm-fg-muted)' });
    addText(g, 385, yMid + 88, 'ℤ₂', { size: 13, anchor: 'middle', color: 'var(--bm-fg-muted)' });

    // φ 的箭头
    g.append(
      el('path', {
        d: `M 175 ${yMid} C 250 ${yMid}, 290 ${yMid}, 330 ${yMid}`,
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1.6,
        'stroke-dasharray': '5 4',
      }),
    );
    addText(g, 252, yMid - 10, 'φ', {
      size: 16,
      anchor: 'middle',
      color: 'var(--bm-accent)',
      weight: 600,
    });

    // 比较两侧
    const compareY = 330;
    block(g, 40, compareY, 210, 56, `φ(${aVal}+${bVal})`, { fill: 'var(--bm-bg-surface)' });
    block(g, 320, compareY, 210, 56, `φ(${aVal})+φ(${bVal})`, { fill: 'var(--bm-bg-surface)' });
    addText(g, 270, compareY + 36, `= ${check.left}`, {
      size: 16,
      anchor: 'middle',
      color: check.ok ? 'var(--bm-fg-strong)' : 'var(--bm-status-warning)',
      weight: 600,
    });
    addText(g, 540, compareY + 36, `= ${check.right}`, {
      size: 16,
      anchor: 'middle',
      color: check.ok ? 'var(--bm-fg-strong)' : 'var(--bm-status-warning)',
      weight: 600,
    });
    addText(g, VIEW_W / 2, compareY - 16, check.ok ? '两边相等：保运算，是同态' : '两边不等：不保运算，不是同态', {
      size: 14,
      anchor: 'middle',
      color: check.ok ? 'var(--bm-accent)' : 'var(--bm-status-warning)',
      weight: 600,
    });

    if (aRead) aRead.set(String(aVal));
    if (bRead) bRead.set(String(bVal));
    if (leftRead) leftRead.set(String(check.left));
    if (rightRead) rightRead.set(String(check.right));
    if (verdict) {
      const value = verdict.querySelector<HTMLElement>('.kit-readout__value');
      if (value) {
        value.style.color = check.ok ? 'var(--bm-fg-strong)' : 'var(--bm-status-warning)';
        value.textContent = check.ok ? '保运算' : '不保运算';
      }
    }
  };

  return lesson(
    {
      title: '一、半群、幺半群、群的阶梯',
      intro: '代数系统从「结合」起步，再补单位元、补逆元，一层层把条件加满。',
      seconds: TIMER_SECONDS,
      captions: [
        '先看结合律：$(1+2)+3=1+(2+3)$，括号怎么加都不影响结果。',
        '补上单位元 $0$：$0+a=a$，得到幺半群。',
        '再补逆元：$a$ 与它的逆相加回到 $0$，于是成了群。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '半群、幺半群、群的条件阶梯',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        drawPartOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '三层条件',
          body: '半群只要结合；幺半群再加单位元；群再加逆元。',
          formula: 'e*a=a,\\quad a*a^{-1}=e',
        });
        levelRead = readout(host, { label: '当前到达', value: '半群' });
        hint(host, '$\mathbb Z_4$ 的加法三条都满足，所以它是群。');
        drawPartOne(0);
      },
      update(t) {
        drawPartOne(t);
      },
    },
    {
      title: '二、同态要保运算',
      captions: ['选两个元素，验证 $\\varphi(a+b)=\varphi(a)+\varphi(b)$ 是否成立。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
          role: 'img',
          'aria-label': '同态保运算的验证',
        });
        rootB = el('g', {});
        svg.append(rootB);
        host.append(svg);
        drawPartTwo();
      },
      mountPanel(host) {
        toggle(host, {
          label: '对照映射 ψ（不保运算）',
          value: false,
          onChange(value) {
            useBad = value;
            drawPartTwo();
          },
        });
        slider(host, {
          label: '元素 a',
          min: 0,
          max: 3,
          step: 1,
          value: aVal,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            aVal = Math.round(value);
            drawPartTwo();
          },
        });
        slider(host, {
          label: '元素 b',
          min: 0,
          max: 3,
          step: 1,
          value: bVal,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            bVal = Math.round(value);
            drawPartTwo();
          },
        });
        aRead = readout(host, { label: 'a', value: '1' });
        bRead = readout(host, { label: 'b', value: '3' });
        leftRead = readout(host, { label: 'φ(a+b)', value: '0' });
        rightRead = readout(host, { label: 'φ(a)+φ(b)', value: '0' });
        verdict = document.createElement('div');
        verdict.className = 'kit-readout';
        const lab = document.createElement('span');
        lab.className = 'kit-readout__label';
        lab.textContent = '保运算';
        const val = document.createElement('span');
        val.className = 'kit-readout__value';
        verdict.append(lab, val);
        host.append(verdict);
        hint(host, '$\varphi(x)=x\\bmod 2$ 把 $\\mathbb Z_4$ 的加法映到 $\\mathbb Z_2$，恒保运算。');
        drawPartTwo();
      },
      update() {
        // 无时间轴：滑杆与开关驱动
      },
    },
  );
}
