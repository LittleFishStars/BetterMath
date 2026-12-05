/**
 * 一阶方程的特征线
 *
 * 一句话：一阶方程里，「沿哪条曲线导数已知」这条曲线就是特征线；
 * 沿着它，偏微分方程退化成一元常微分方程。
 *
 * 第一节：线性 u_x + u_y = 0。初值画在 y=0 上，特征线是斜率 1 的直线；
 *        解沿每条特征线不变 —— 初始剖面整块往左上平移，形状分毫不动。
 * 第二节：拟线性 u_t + u u_x = 0。特征线的速度就是 u：峰顶跑得快、两侧慢，
 *        于是特征线追尾、交叉，剖面折叠成激波。
 */
import { easeInOutCubic, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { el } from '../svg';
import {
  SHOCK_TIME,
  characteristicPosition,
  initialProfile,
  linearInitial,
  linearSolution,
  nonlinearSolution,
  shockPosition,
} from './math';

const TIMER_A = timing([2.4, 2.8, 3.4]);
const TIMER_B = timing([2.6, 3.4, 3.6, 3.0]);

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

/* ────────────────────────── 第一节：线性方程 ────────────────────────── */

const A_W = 760;
const A_H = 470;
const A_X0 = 84;
const A_X1 = 712;
const A_Y0 = 396; // y = 0
const A_DOM = 2.0; // x ∈ [−2, 2]，y ∈ [0, 1.6]

const ax = (x: number): number => A_X0 + ((x + A_DOM) / (2 * A_DOM)) * (A_X1 - A_X0);
const ay = (y: number): number => A_Y0 - (y / 1.6) * (A_Y0 - 40);

interface SectionA {
  curves: SVGGElement;
  slide: SVGPathElement;
  ghost: SVGPathElement;
  readoutEl: SVGTextElement;
}

/** 初值在哪些 s 处画特征线 */
const A_SEEDS = Array.from({ length: 17 }, (_, i) => -1.6 + (3.2 * i) / 16);

function buildSectionA(host: HTMLElement): SectionA {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${A_W} ${A_H}`,
    role: 'img',
    'aria-label': '线性方程 u_x + u_y = 0：初始剖面沿特征线整体平移',
  });

  for (let i = 0; i <= 4; i += 1) {
    svg.append(
      el('line', {
        x1: A_X0,
        y1: ay(i * 0.4),
        x2: A_X1,
        y2: ay(i * 0.4),
        stroke: 'rgba(90, 107, 130, 0.10)',
        'stroke-width': 1,
      }),
    );
  }
  svg.append(el('line', { x1: A_X0, y1: A_Y0, x2: A_X1, y2: A_Y0, class: 'viz__axis' }));
  svg.append(el('line', { x1: ax(0), y1: A_Y0, x2: ax(0), y2: 40, class: 'viz__axis' }));
  svg.append(text(A_X1, A_Y0 + 20, 'x', { anchor: 'end', size: 11 }));
  svg.append(text(ax(0) + 14, 46, 'y', { anchor: 'start', size: 11 }));
  svg.append(text(A_X0, A_Y0 + 20, '−2', { anchor: 'middle', size: 11 }));
  svg.append(text(A_X1, A_Y0 + 38, '+2', { anchor: 'end', size: 11 }));

  const curves = el('g', {});
  svg.append(curves);

  // 初值曲线：横躺在 y = 0 上（用 u 当高度）
  const ghost: Array<[number, number]> = [];
  for (let i = 0; i <= 200; i += 1) {
    const s = -A_DOM + (2 * A_DOM * i) / 200;
    ghost.push([ax(s), A_Y0 - linearInitial(s) * 62]);
  }
  const ghostPath = el('path', {
    d: ghost.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`).join(' '),
    fill: 'none',
    stroke: 'var(--bm-chart-outline)',
    'stroke-width': 1.8,
    'stroke-dasharray': '5 5',
  });
  svg.append(ghostPath);
  svg.append(text(A_X0 + 4, A_Y0 - 74, '初值 φ(x)', { anchor: 'start', size: 11 }));

  // 当前时刻的剖面：画成一条「浮动」的曲线，位置随 y 移动
  const slide = el('path', {
    d: '',
    fill: 'none',
    stroke: 'var(--bm-chart-line)',
    'stroke-width': 2.8,
    'stroke-linecap': 'round',
  });
  svg.append(slide);

  const readoutEl = text(A_W - 20, 32, '', { anchor: 'end', size: 12, fill: 'var(--bm-fg-default)' });
  svg.append(readoutEl);

  host.append(svg);
  return { curves, slide, ghost: ghostPath, readoutEl };
}

function drawSectionA(sec: SectionA, t: number): void {
  const { index, local } = phaseOf(t, TIMER_A.ends);

  // 时间 y：第 1 幕固定在 0，第 2 幕 0→0.8，第 3 幕 0.8→1.6
  const y =
    index <= 0 ? 0 : index === 1 ? easeInOutCubic(local) * 0.8 : lerp(0.8, 1.6, easeInOutCubic(local));

  // 特征线：x = s + y，从 y=0 出发，画到 y=1.6 或出界为止
  sec.curves.replaceChildren();
  const visible = index >= 1 ? smoothstep(0, 0.35, local) : 0;
  A_SEEDS.forEach((s, i) => {
    const x0 = s;
    const x1 = s + 1.6;
    if (x1 < -A_DOM || x0 > A_DOM) return;
    const head = Math.min(1.6, y + 0.0001);
    const line = el('line', {
      x1: ax(x0),
      y1: ay(0),
      x2: ax(x0 + head),
      y2: ay(head),
      stroke: 'rgba(28, 111, 196, 0.28)',
      'stroke-width': 1,
      'stroke-linecap': 'round',
    });
    line.setAttribute('opacity', String(visible * (0.5 + 0.5 * Math.sin(i))));
    sec.curves.append(line);
  });

  // 当前剖面：u(x,y) = φ(x − y)，画在高度 y 处
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 240; i += 1) {
    const x = -A_DOM + (2 * A_DOM * i) / 240;
    const u = linearSolution(x, y);
    pts.push([ax(x), ay(y) - u * 62]);
  }
  sec.slide.setAttribute(
    'd',
    pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`).join(' '),
  );
  sec.slide.setAttribute('opacity', String(index <= 0 ? smoothstep(0.2, 0.6, local) : 1));

  sec.readoutEl.textContent = `y = ${y.toFixed(2)} · 剖面 = φ(x − y)`;
}

/* ────────────────────────── 第二节：拟线性方程 ────────────────────────── */

const B_W = 760;
const B_H = 500;
const B_X0 = 84;
const B_X1 = 712;
const B_Y0 = 420; // t = 0
const B_TOP = 46;
const B_TMAX = 2.2;
const B_DOM = 2.2;

const bx = (x: number): number => B_X0 + ((x + B_DOM) / (2 * B_DOM)) * (B_X1 - B_X0);
const bt = (t: number): number => B_Y0 - (t / B_TMAX) * (B_Y0 - B_TOP);

interface SectionB {
  lines: SVGGElement;
  profile: SVGPathElement;
  shock: SVGLineElement;
  readoutEl: SVGTextElement;
}

const B_SEEDS = Array.from({ length: 25 }, (_, i) => -1.8 + (3.6 * i) / 24);

function buildSectionB(host: HTMLElement): SectionB {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${B_W} ${B_H}`,
    role: 'img',
    'aria-label': '拟线性方程 u_t + u u_x = 0：特征线追尾形成激波',
  });

  for (let i = 0; i <= 5; i += 1) {
    svg.append(
      el('line', {
        x1: B_X0,
        y1: bt((i * B_TMAX) / 5),
        x2: B_X1,
        y2: bt((i * B_TMAX) / 5),
        stroke: 'rgba(90, 107, 130, 0.10)',
        'stroke-width': 1,
      }),
    );
  }
  svg.append(el('line', { x1: B_X0, y1: B_Y0, x2: B_X1, y2: B_Y0, class: 'viz__axis' }));
  svg.append(el('line', { x1: bx(0), y1: B_Y0, x2: bx(0), y2: B_TOP, class: 'viz__axis' }));
  svg.append(text(B_X1, B_Y0 + 20, 'x', { anchor: 'end', size: 11 }));
  svg.append(text(bx(0) + 14, B_TOP + 6, 't', { anchor: 'start', size: 11 }));

  // 激波时间参考线
  svg.append(
    el('line', {
      x1: B_X0,
      y1: bt(SHOCK_TIME),
      x2: B_X1,
      y2: bt(SHOCK_TIME),
      stroke: 'var(--bm-chart-divider)',
      'stroke-width': 1.2,
      'stroke-dasharray': '4 5',
      opacity: 0.8,
    }),
    text(B_X0 + 6, bt(SHOCK_TIME) - 8, `t_s = ${SHOCK_TIME.toFixed(2)}（特征线开始追尾）`, {
      anchor: 'start',
      size: 11,
      fill: 'var(--bm-chart-divider)',
    }),
  );

  const lines = el('g', {});
  svg.append(lines);

  const profile = el('path', {
    d: '',
    fill: 'none',
    stroke: 'var(--bm-chart-line)',
    'stroke-width': 2.8,
    'stroke-linecap': 'round',
  });
  const shock = el('line', {
    x1: bx(0),
    y1: B_Y0,
    x2: bx(0),
    y2: B_Y0,
    stroke: 'var(--bm-chart-gap)',
    'stroke-width': 2.6,
    'stroke-linecap': 'round',
    opacity: 0,
  });
  svg.append(shock, profile);

  const readoutEl = text(B_W - 20, 32, '', { anchor: 'end', size: 12, fill: 'var(--bm-fg-default)' });
  svg.append(readoutEl);

  host.append(svg);
  return { lines, profile, shock, readoutEl };
}

function drawSectionB(sec: SectionB, t: number): void {
  const { index, local } = phaseOf(t, TIMER_B.ends);

  // 时间：第 1 幕 0→0.5，第 2 幕 0.5→0.9，第 3 幕 0.9→1.4，第 4 幕 1.4→2.2
  const time =
    index <= 0
      ? easeInOutCubic(local) * 0.5
      : index === 1
        ? lerp(0.5, 0.9, easeInOutCubic(local))
        : index === 2
          ? lerp(0.9, 1.4, easeInOutCubic(local))
          : lerp(1.4, 2.2, easeInOutCubic(local));

  // 特征线：从 (ξ, 0) 出发，斜率由 φ(ξ) 决定（正快负慢）
  sec.lines.replaceChildren();
  B_SEEDS.forEach((xi, i) => {
    const v = initialProfile(xi);
    const tEnd = Math.min(B_TMAX, (B_DOM - xi) / Math.max(0.05, Math.abs(v) + 0.05));
    const x1 = characteristicPosition(xi, tEnd);
    if (x1 < -B_DOM - 0.4 || x1 > B_DOM + 0.4) return;
    const line = el('line', {
      x1: bx(xi),
      y1: bt(0),
      x2: bx(x1),
      y2: bt(tEnd),
      stroke: 'rgba(28, 111, 196, 0.30)',
      'stroke-width': 1.1,
      'stroke-linecap': 'round',
    });
    line.setAttribute('opacity', String(0.35 + 0.35 * Math.cos(i)));
    sec.lines.append(line);
  });

  // 当前时刻的剖面：取每个特征线上的点，若折叠则剪掉（多值 → 单值跳变）
  const pts: Array<[number, number]> = [];
  const pos = shockPosition(time);
  const xStart = -B_DOM;
  const xEnd = B_DOM;
  const samples = 280;
  let lastY: number | null = null;
  for (let i = 0; i <= samples; i += 1) {
    const x = xStart + ((xEnd - xStart) * i) / samples;
    const u = nonlinearSolution(x, time);
    if (u === null) {
      lastY = null;
      continue;
    }
    const py = bt(time) - u * 46;
    if (lastY !== null && Math.abs(py - lastY) > 40) {
      // 折叠后的跳变：断开，让曲线停在激波两侧
      pts.push([bx(x), py]);
      lastY = py;
      continue;
    }
    pts.push([bx(x), py]);
    lastY = py;
  }
  sec.profile.setAttribute(
    'd',
    pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`).join(' '),
  );

  // 激波：竖直的跳变线（暖色 —— 这里表达「多值解的破坏」）
  if (pos !== null && time > SHOCK_TIME) {
    const left = nonlinearSolution(pos - 0.03, time);
    const right = nonlinearSolution(pos + 0.03, time);
    const yTop = bt(time) - Math.max(left ?? 0, right ?? 0) * 46;
    const yBottom = bt(time) - Math.min(left ?? 0, right ?? 0) * 46;
    sec.shock.setAttribute('x1', String(bx(pos)));
    sec.shock.setAttribute('x2', String(bx(pos)));
    sec.shock.setAttribute('y1', String(yTop));
    sec.shock.setAttribute('y2', String(yBottom));
    sec.shock.setAttribute('opacity', String(smoothstep(0, 0.12, time - SHOCK_TIME)));
  } else {
    sec.shock.setAttribute('opacity', '0');
  }

  sec.readoutEl.textContent =
    pos === null
      ? `t = ${time.toFixed(2)} · 特征线尚未交叉`
      : `t = ${time.toFixed(2)} · 激波在 x = ${pos.toFixed(2)}`;
}

/* ────────────────────────── 页面 ────────────────────────── */

export function createViz() {
  let secA: SectionA | null = null;
  let secB: SectionB | null = null;
  let lastTA = 0;
  let lastTB = 0;

  let readA: ReturnType<typeof readout> | null = null;
  let readB: ReturnType<typeof readout> | null = null;

  const redrawA = (): void => {
    if (!secA) return;
    drawSectionA(secA, lastTA);
    const { index, local } = phaseOf(lastTA, TIMER_A.ends);
    const y = index <= 0 ? 0 : index === 1 ? easeInOutCubic(local) * 0.8 : lerp(0.8, 1.6, easeInOutCubic(local));
    readA?.set(`u(x, y) = φ(x − ${y.toFixed(2)})`);
  };

  const redrawB = (): void => {
    if (!secB) return;
    drawSectionB(secB, lastTB);
    const { index, local } = phaseOf(lastTB, TIMER_B.ends);
    const time =
      index <= 0
        ? easeInOutCubic(local) * 0.5
        : index === 1
          ? lerp(0.5, 0.9, easeInOutCubic(local))
          : index === 2
            ? lerp(0.9, 1.4, easeInOutCubic(local))
            : lerp(1.4, 2.2, easeInOutCubic(local));
    const pos = shockPosition(time);
    readB?.set(pos === null ? `t = ${time.toFixed(2)}（未激波）` : `t = ${time.toFixed(2)}，x_s = ${pos.toFixed(2)}`);
  };

  return lesson(
    /* ── 第一节：线性方程 ── */
    {
      title: '线性：解沿特征线不变',
      intro:
        '$u_x+u_y=0$ 里，方向 $(1,1)$ 上的方向导数恰好是零。沿着这个方向走，$u$ 一动不动。',
      seconds: [2.4, 2.8, 3.4],
      captions: [
        '初值 $\\varphi(x)$ 摆在 $y=0$ 上：一座小丘、一道浅坑。',
        '每条特征线都是斜率 $1$ 的直线，起点是初值上的一个点。',
        '剖面向左上平移，形状分毫不变 —— 这就是 $u=\\varphi(x-y)$。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        secA = buildSectionA(host);
        redrawA();
      },
      mountPanel(host) {
        card(host, {
          title: '沿特征线',
          body: '沿 $x=s+\\tau,\\ y=\\tau$ 有 $\\frac{d}{d\\tau}u=\\pmb{0}$，偏微分方程退化成一元常微分方程。',
          formula: 'u(s+\\tau,\\tau)=\\varphi(s)',
        });
        readA = readout(host, { label: '当前解' });
        hint(host, '特征线族是 $y=x-s$；每条线上 $u$ 是常数。');
      },
      update(t) {
        lastTA = t;
        redrawA();
      },
    },

    /* ── 第二节：拟线性方程 ── */
    {
      title: '拟线性：特征线追尾',
      intro:
        '把速度换成 $u$ 自己：$u_t+u\\,u_x=0$。峰顶跑得快，两侧慢，特征线会追上彼此。',
      seconds: [2.6, 3.4, 3.6, 3.0],
      captions: [
        '初值是一座钟形小山，峰值 $1.1$，底部略低于零。',
        '特征线速度就是 $u$：峰顶的线最陡，先往右冲。',
        '过了 $t_s\\approx0.90$，右侧的线追上左侧 —— 剖面开始折叠。',
        '折叠之后剖面出现竖直跳变：激波，多值解在这里失效。',
      ],
      pauseAtSegments: [3],
      columns: 1,
      mountFigure(host) {
        secB = buildSectionB(host);
        redrawB();
      },
      mountPanel(host) {
        card(host, {
          title: '隐式解',
          body: '解沿每条特征线不变，但特征线会交叉；交叉那一刻就是激波。',
          formula: 'x=\\xi+\\varphi(\\xi)\\,t,\\quad u=\\varphi(\\xi)',
        });
        readB = readout(host, { label: '当前时刻' });
        hint(host, `激波时间 $t_s=-1/\\min\\varphi'\\approx${SHOCK_TIME.toFixed(2)}$。`);
      },
      update(t) {
        lastTB = t;
        redrawB();
      },
    },
  );
}
