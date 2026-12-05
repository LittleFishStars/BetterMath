/**
 * 二阶方程分类
 *
 * 一句话：主部 A u_xx + 2B u_xy + C u_yy 的判别式 B² − AC 只有三种符号，
 * 而符号决定了「扰动往哪儿传」—— 于是方程分成椭圆、抛物、双曲三类。
 *
 * 第一节：三个典型方程各给一组系数，判别式在 −1 / 0 / 1 之间滑动，
 *        特征线从没有（椭圆）变成一族（抛物）再变成两族交叉（双曲）。
 * 第二节：拖 A 与 C，看判别式平面上的点怎样越过抛物线 B² = AC。
 */
import { easeInOutCubic, lerp, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  KIND_LABEL,
  characteristicRay,
  classify,
  kindHint,
  type Coeffs,
} from './math';

const TIMER_A = timing([2.6, 2.4, 2.6, 2.4]);

interface TextOptions {
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}

function text(
  x: number,
  y: number,
  content: string,
  options: TextOptions = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 12,
    'font-weight': options.weight ?? 400,
    fill: options.fill ?? 'var(--bm-fg-muted)',
  });
  node.textContent = content;
  return node;
}

/* ────────────────────────── 第一节：特征线形状 ────────────────────────── */

const A_W = 520;
const A_H = 520;
const A_C = 260;
const A_R = 196;

const ax = (x: number): number => A_C + x * A_R;
const ay = (y: number): number => A_C - y * A_R;

/**
 * 幕内进度 → 系数。
 * 第 1 幕停在椭圆，第 2 幕从椭圆插到抛物（C: 1 → 0），
 * 第 3 幕抛物 → 双曲（C: 0 → −1），第 4 幕停在双曲。
 */
function coeffsAt(index: number, local: number): Coeffs {
  if (index <= 0) return { a: 1, b: 0, c: 1 };
  if (index === 1) return { a: 1, b: 0, c: lerp(1, 0, easeInOutCubic(local)) };
  if (index === 2) return { a: 1, b: 0, c: lerp(0, -1, easeInOutCubic(local)) };
  return { a: 1, b: 0, c: -1 };
}

interface SectionA {
  rays: SVGGElement;
  kernel: SVGGElement;
  readoutEl: SVGTextElement;
  discText: SVGTextElement;
  exampleText: SVGTextElement;
}

function buildSectionA(host: HTMLElement): SectionA {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${A_W} ${A_H}`,
    role: 'img',
    'aria-label': '判别式符号决定特征线的形状：无、一族、两族',
  });

  // 网格
  for (let i = -2; i <= 2; i += 1) {
    svg.append(
      el('line', {
        x1: ax(-2.4),
        y1: ay(i * 0.6),
        x2: ax(2.4),
        y2: ay(i * 0.6),
        stroke: 'rgba(90, 107, 130, 0.10)',
        'stroke-width': 1,
      }),
      el('line', {
        x1: ax(i * 0.6),
        y1: ay(-2.4),
        x2: ax(i * 0.6),
        y2: ay(2.4),
        stroke: 'rgba(90, 107, 130, 0.10)',
        'stroke-width': 1,
      }),
    );
  }
  svg.append(
    el('line', { x1: ax(-2.4), y1: ay(0), x2: ax(2.4), y2: ay(0), class: 'viz__axis' }),
    el('line', { x1: ax(0), y1: ay(2.4), x2: ax(0), y2: ay(-2.4), class: 'viz__axis' }),
  );
  svg.append(text(ax(2.4), ay(0) + 18, 'x', { anchor: 'end', size: 11 }));
  svg.append(text(ax(0) + 14, ay(2.4) + 4, 'y', { anchor: 'start', size: 11 }));

  const kernel = el('g', {});
  const rays = el('g', {});
  svg.append(kernel, rays);

  // 判别式读牌（固定在左上）
  const plate = el('g', {});
  plate.append(
    el('rect', {
      x: 18,
      y: 14,
      width: 178,
      height: 62,
      rx: 16,
      fill: 'rgba(28, 111, 196, 0.07)',
    }),
  );
  const readoutEl = text(34, 38, '', { anchor: 'start', size: 12, fill: 'var(--bm-fg-muted)' });
  const discText = text(34, 64, '', { anchor: 'start', size: 20, fill: 'var(--bm-fg-strong)', weight: 600 });
  plate.append(readoutEl, discText);
  svg.append(plate);

  const exampleText = text(A_W - 20, A_H - 16, '', {
    anchor: 'end',
    size: 12,
    fill: 'var(--bm-fg-default)',
  });
  svg.append(exampleText);

  host.append(svg);
  return { rays, kernel, readoutEl, discText, exampleText };
}

function drawSectionA(sec: SectionA, t: number): void {
  const { index, local } = phaseOf(t, TIMER_A.ends);
  const coeffs = coeffsAt(index, local);
  const info = classify(coeffs);

  sec.discText.textContent = `B² − AC = ${info.disc.toFixed(2)}`;
  sec.readoutEl.textContent = `${KIND_LABEL[info.kind]} · A=${coeffs.a.toFixed(2)} C=${coeffs.c.toFixed(2)}`;
  sec.exampleText.textContent = `${info.example} · ${kindHint(info.kind)}`;

  // 特征线：双曲画两条斜线；抛物画一族竖直线；椭圆什么都不画（实特征线不存在）
  sec.rays.replaceChildren();
  const strength =
    info.kind === 'hyperbolic'
      ? 1
      : info.kind === 'parabolic'
        ? 1
        : 0;

  if (info.kind === 'hyperbolic') {
    for (const slope of info.slopes) {
      const [p0, p1] = characteristicRay(slope, 3.0);
      sec.rays.append(
        el('line', {
          x1: ax(p0[0]),
          y1: ay(p0[1]),
          x2: ax(p1[0]),
          y2: ay(p1[1]),
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2.2,
          'stroke-linecap': 'round',
          opacity: 0.9,
        }),
      );
    }
  } else if (info.kind === 'parabolic') {
    // 一族水平线 y = const（热方程的特征线是 t = const）
    for (let k = -3; k <= 3; k += 1) {
      const y = k * 0.36;
      sec.rays.append(
        el('line', {
          x1: ax(-2.3),
          y1: ay(y),
          x2: ax(2.3),
          y2: ay(y),
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 1.6,
          'stroke-linecap': 'round',
          opacity: 0.55,
        }),
      );
    }
  }
  sec.rays.setAttribute('opacity', String(strength));

  // 椭圆：画同心圆表示「解只在区域内部光滑，没有实特征线」
  sec.kernel.replaceChildren();
  if (info.kind === 'elliptic') {
    for (let k = 1; k <= 3; k += 1) {
      const r = k * 0.52 * A_R;
      sec.kernel.append(
        el('circle', {
          cx: A_C,
          cy: A_C,
          r,
          fill: 'none',
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 1.4,
          'stroke-dasharray': '5 6',
          opacity: 0.55,
        }),
      );
    }
  }
}

/* ────────────────────────── 第二节：判别式平面 ────────────────────────── */

const B_W = 560;
const B_H = 560;
const B_C = 280;
const B_R = 232;
/** 平面显示的 A、C 范围 */
const DOM = 2.4;

const bx = (a: number): number => B_C + (a / DOM) * B_R;
const by = (c: number): number => B_C - (c / DOM) * B_R;

interface SectionB {
  region: SVGPathElement;
  curve: SVGPathElement;
  point: SVGCircleElement;
  guide: SVGGElement;
}

function buildSectionB(host: HTMLElement): SectionB {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${B_W} ${B_H}`,
    role: 'img',
    'aria-label': 'A–C 平面上的判别式 B² − AC 与抛物线 B² = AC',
  });

  svg.append(
    el('line', { x1: bx(-DOM), y1: by(0), x2: bx(DOM), y2: by(0), class: 'viz__axis' }),
    el('line', { x1: bx(0), y1: by(DOM), x2: bx(0), y2: by(-DOM), class: 'viz__axis' }),
  );
  svg.append(text(bx(DOM), by(0) + 18, 'A', { anchor: 'end', size: 11 }));
  svg.append(text(bx(0) + 12, by(DOM) + 4, 'C', { anchor: 'start', size: 11 }));

  // 判别式的正负分区：Δ = −AC（B = 0）
  // 第一、三象限 Δ<0（椭圆），第二、四象限 Δ>0（双曲），轴上 Δ=0（抛物）
  const region = el('path', {
    d: `M ${bx(0)} ${by(0)} L ${bx(DOM)} ${by(0)} L ${bx(DOM)} ${by(DOM)} L ${bx(0)} ${by(DOM)} Z
        M ${bx(0)} ${by(0)} L ${bx(-DOM)} ${by(0)} L ${bx(-DOM)} ${by(-DOM)} L ${bx(0)} ${by(-DOM)} Z`,
    fill: 'rgba(28, 111, 196, 0.07)',
  });
  region.setAttribute('fill-rule', 'nonzero');
  const curve = el('path', {
    d: '',
    fill: 'none',
    stroke: 'var(--bm-chart-outline)',
    'stroke-width': 1.6,
    'stroke-dasharray': '6 5',
  });
  svg.append(region, curve);

  // B = 1 时的分界线 AC = B² = 1：两支双曲线 C = 1/A
  let d = '';
  for (let i = 0; i <= 160; i += 1) {
    const a = lerp(0.42, DOM, i / 160);
    const c = 1 / a;
    d += `${i === 0 ? 'M' : 'L'} ${bx(a).toFixed(2)} ${by(c).toFixed(2)} `;
  }
  for (let i = 160; i >= 0; i -= 1) {
    const a = lerp(0.42, DOM, i / 160);
    d += `${i === 160 ? 'M' : 'L'} ${bx(-a).toFixed(2)} ${by(-1 / a).toFixed(2)} `;
  }
  curve.setAttribute('d', d);

  svg.append(
    text(bx(1.3), by(1.55), '椭圆（Δ<0）', { size: 12, fill: 'var(--bm-fg-muted)' }),
    text(bx(-1.3), by(-1.55), '椭圆（Δ<0）', { size: 12, fill: 'var(--bm-fg-muted)' }),
    text(bx(-1.55), by(1.4), '双曲（Δ>0）', { size: 12, fill: 'var(--bm-fg-muted)' }),
    text(bx(1.55), by(-1.4), '双曲（Δ>0）', { size: 12, fill: 'var(--bm-fg-muted)' }),
    text(bx(1.02), by(1.06), 'AC = 1', { size: 11, fill: 'var(--bm-fg-muted)', anchor: 'start' }),
  );

  const guide = el('g', {});
  const point = el('circle', {
    cx: bx(1),
    cy: by(1),
    r: 8,
    fill: 'var(--bm-accent)',
    stroke: 'rgba(255, 255, 255, 0.9)',
    'stroke-width': 2,
  });
  guide.append(point);
  svg.append(guide);

  host.append(svg);
  return { region, curve, point, guide };
}

function drawSectionB(sec: SectionB, a: number, c: number): void {
  sec.point.setAttribute('cx', String(bx(a)));
  sec.point.setAttribute('cy', String(by(c)));
  sec.guide.replaceChildren(
    el('circle', {
      cx: bx(a),
      cy: by(c),
      r: 14,
      fill: 'rgba(28, 111, 196, 0.14)',
    }),
    el('circle', {
      cx: bx(a),
      cy: by(c),
      r: 8,
      fill: 'var(--bm-accent)',
      stroke: 'rgba(255, 255, 255, 0.9)',
      'stroke-width': 2,
    }),
    text(bx(a) + 16, by(c) - 12, `(${a.toFixed(2)}, ${c.toFixed(2)})`, {
      anchor: 'start',
      size: 11,
      fill: 'var(--bm-accent)',
      weight: 500,
    }),
  );
}

/* ────────────────────────── 页面 ────────────────────────── */

export function createViz() {
  let secA: SectionA | null = null;
  let secB: SectionB | null = null;
  let lastTA = 0;
  let coeffA = 1;
  let coeffC = 1;

  let readDisc: ReturnType<typeof readout> | null = null;
  let readKind: ReturnType<typeof readout> | null = null;
  let kindBadge: HTMLElement | null = null;

  const redrawA = (): void => {
    if (!secA) return;
    drawSectionA(secA, lastTA);
  };

  const redrawB = (): void => {
    if (!secB) return;
    drawSectionB(secB, coeffA, coeffC);
    const info = classify({ a: coeffA, b: 0, c: coeffC });
    readDisc?.set(info.disc.toFixed(3));
    readKind?.set(`${KIND_LABEL[info.kind]} · ${kindHint(info.kind)}`);
    if (kindBadge) {
      kindBadge.textContent = KIND_LABEL[info.kind];
      kindBadge.className = `kit-badge kit-badge--${info.kind === 'hyperbolic' ? 'accent' : 'plain'}`;
    }
  };

  return lesson(
    /* ── 第一节：判别式与特征线 ── */
    {
      title: '判别式定形状',
      intro:
        '二阶方程只看主部 $A u_{xx}+2B u_{xy}+C u_{yy}$。判别式 $B^{2}-AC$ 的符号，决定了特征线长什么样。',
      seconds: [2.6, 2.4, 2.6, 2.4],
      captions: [
        'Laplace 方程：$B^{2}-AC=-1$，没有实特征线，只有一圈圈同心曲线。',
        '$C$ 降到 $0$：判别式触到零，两支特征线合成一族。',
        '$C$ 继续降到 $-1$：判别式转正，特征线裂成两族斜线。',
        '波动方程：$B^{2}-AC=1$，扰动只沿这两族特征线跑。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        secA = buildSectionA(host);
        redrawA();
      },
      mountPanel(host) {
        card(host, {
          title: '判别式',
          body: '三种符号对应三类方程：椭圆、抛物、双曲。',
          formula: '\\Delta=B^{2}-AC',
        });
        card(host, {
          title: '三类代表',
          body: '$\\Delta<0$ Laplace；$\\Delta=0$ 热方程；$\\Delta>0$ 波动方程。',
        });
        hint(host, '特征线方向是 $dy/dx=(B\\pm\\sqrt{\\Delta})/A$：$\\Delta<0$ 时根是虚数。');
      },
      update(t) {
        lastTA = t;
        redrawA();
      },
    },

    /* ── 第二节：判别式平面 ── */
    {
      title: '判别式平面',
      intro:
        '把 $B$ 固定为 $0$，判别式就是 $-AC$。在 $(A,C)$ 平面上拖动这个点，看它跨过坐标轴时分类怎么变。',
      seconds: [],
      captions: ['拖 A 与 C：越过坐标轴，方程就在三类之间切换。'],
      columns: 1,
      mountFigure(host) {
        secB = buildSectionB(host);
        redrawB();
      },
      mountPanel(host, ctx) {
        void ctx;
        readDisc = readout(host, { label: '判别式 B² − AC' });
        readKind = readout(host, { label: '分类' });
        slider(host, {
          label: '系数 A',
          min: -2.2,
          max: 2.2,
          step: 0.02,
          value: coeffA,
          format: (v) => v.toFixed(2),
          onInput(value) {
            coeffA = value;
            redrawB();
          },
        });
        slider(host, {
          label: '系数 C',
          min: -2.2,
          max: 2.2,
          step: 0.02,
          value: coeffC,
          format: (v) => v.toFixed(2),
          onInput(value) {
            coeffC = value;
            redrawB();
          },
        });
        kindBadge = badge(host, 'accent');
        hint(host, '落在两轴之一就是抛物型（$AC=0$）；角落 $A=C=0$ 时主部退化成 $u_{xy}$，也归抛物。');
      },
      update() {
        // 无时间轴：状态由滑杆驱动
      },
    },
  );
}
