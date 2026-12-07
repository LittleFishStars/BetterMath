/**
 * 适定性与适定问题
 *
 * 一句话：方程有解、解唯一，都还不够 —— 初值稍微动一下，解也必须只动一点点，
 * 否则这个「解」在真实数据下根本算不出来。
 *
 * 第一节：热方程。u_t = u_xx 的初值被加一个高频小扰动，
 *        时间往前推，扰动迅速被抹平 —— 三种适定性一目了然。
 * 第二节：唯一性。两解相减，能量 E(t) 单调下降且初值为 0，只能恒为 0。
 * 第三节：Hadamard 反例。把时间倒着推，初值差 1/k 越来越小，
 *        解却越推越大 —— 连续依赖在这里断掉。
 */
import { clamp, easeInOutCubic, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizContext } from '../types';
import {
  backwardSolution,
  blowUpTime,
  energy,
  heatInitial,
  heatSolution,
  solutionGap,
} from './math';

const TIMER_A = timing([2.4, 2.6, 4.6]);
const TIMER_C = timing([2.6, 4.4, 3.2]);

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

function pathOf(points: readonly (readonly [number, number])[]): string {
  return points
    .map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`)
    .join(' ');
}

/* ────────────────────────── 第一节：热方程 ────────────────────────── */

const A_W = 760;
const A_H = 440;
const A_X0 = 76;
const A_X1 = 724;
const A_Y0 = 250; // u = 0
const A_SCALE = 150; // 1 个单位的高度（像素）
const A_AMP = 0.3;
const A_K = 6;

const ax = (x: number): number => A_X0 + x * (A_X1 - A_X0);
const au = (u: number): number => A_Y0 - u * A_SCALE;

interface SectionA {
  wave: SVGPathElement;
  ghost: SVGPathElement;
  fill: SVGPathElement;
  timeLabel: SVGTextElement;
  gapLabel: SVGTextElement;
  plate: SVGTextElement;
}

function buildSectionA(host: HTMLElement): SectionA {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${A_W} ${A_H}`,
    role: 'img',
    'aria-label': '热方程：初值上的高频小扰动随时间被抹平',
  });

  // 竖直时间刻度线（0 / 1 / 2 / 3）
  for (let i = -1; i <= 1; i += 1) {
    svg.append(
      el('line', {
        x1: A_X0,
        y1: au(i * 0.3),
        x2: A_X1,
        y2: au(i * 0.3),
        stroke: 'var(--bm-chart-axis)',
        opacity: 0.1,
        'stroke-width': 1,
      }),
    );
  }
  svg.append(el('line', { x1: A_X0, y1: A_Y0, x2: A_X1, y2: A_Y0, class: 'viz__axis' }));
  svg.append(el('line', { x1: A_X0, y1: au(-0.42), x2: A_X0, y2: au(0.42), class: 'viz__axis' }));
  svg.append(text(A_X0, A_Y0 + 20, '0', { anchor: 'middle' }));
  svg.append(text(A_X1, A_Y0 + 20, '1', { anchor: 'middle' }));
  svg.append(text(A_X1, A_Y0 + 40, 'x（两端恒为 0）', { anchor: 'end', size: 11 }));
  svg.append(text(A_X0 - 12, au(0.3) + 4, '0.3', { anchor: 'end', size: 11 }));
  svg.append(text(A_X0 - 12, au(0) + 4, '0', { anchor: 'end', size: 11 }));

  const fill = el('path', { d: '', fill: 'var(--bm-accent)', opacity: 0.1 });
  const ghost = el('path', {
    d: '',
    fill: 'none',
    stroke: 'var(--bm-chart-outline)',
    'stroke-width': 1.8,
    'stroke-dasharray': '6 5',
  });
  const wave = el('path', {
    d: '',
    fill: 'none',
    stroke: 'var(--bm-chart-line)',
    'stroke-width': 2.8,
    'stroke-linecap': 'round',
  });
  svg.append(fill, ghost, wave);

  const plate = text(A_W - 22, 40, '', { anchor: 'end', size: 12, fill: 'var(--bm-fg-default)' });
  const timeLabel = text(A_X0 + 4, 40, '', { anchor: 'start', size: 12, fill: 'var(--bm-accent)', weight: 500 });
  const gapLabel = text(A_X0 + 4, 60, '', { anchor: 'start', size: 11 });
  svg.append(plate, timeLabel, gapLabel);

  host.append(svg);
  return { wave, ghost, fill, timeLabel, gapLabel, plate };
}

function drawSectionA(sec: SectionA, t: number, amp: number, k: number): void {
  const { index, local } = phaseOf(t, TIMER_A.ends);

  // 时间：第 1 幕固定在 0，第 2 幕 0→1，第 3 幕 1→3
  const time =
    index <= 0 ? 0 : index === 1 ? easeInOutCubic(local) * 1.0 : lerp(1.0, 3.0, easeInOutCubic(local));

  const wave: Array<[number, number]> = [];
  const ghost: Array<[number, number]> = [];
  for (let i = 0; i <= 220; i += 1) {
    const x = i / 220;
    wave.push([ax(x), au(heatSolution(x, time, amp, k))]);
    ghost.push([ax(x), au(heatInitial(x, amp, k))]);
  }
  const d = pathOf(wave);
  sec.wave.setAttribute('d', d);
  sec.ghost.setAttribute('d', pathOf(ghost));
  sec.ghost.setAttribute('opacity', String(0.35 + 0.45 * (1 - smoothstep(0, 2.4, time))));
  sec.fill.setAttribute('d', `${d} L ${A_X1} ${A_Y0} L ${A_X0} ${A_Y0} Z`);

  const gap = solutionGap(time, amp, k);
  sec.timeLabel.textContent = `t = ${Number(time.toFixed(2))}`;
  sec.gapLabel.textContent = `扰动残留 ${gap < 0.01 ? '<0.01' : gap.toFixed(2)}`;
  sec.plate.textContent = `u_t = u_xx，初值 = sin πx + ${Number(amp.toFixed(2))}·sin ${k}πx`;
}

/* ────────────────────────── 第三节：Hadamard 反例 ────────────────────────── */

const C_W = 760;
const C_H = 440;
const C_X0 = 76;
const C_X1 = 724;
const C_Y0 = 250;
const C_SCALE = 92;

const cx = (x: number): number => C_X0 + x * (C_X1 - C_X0);
const cu = (u: number): number => C_Y0 - clamp(u, -1.9, 1.9) * C_SCALE;

interface SectionC {
  wave: SVGPathElement;
  readAmp: SVGTextElement;
  readK: SVGTextElement;
}

function buildSectionC(host: HTMLElement): SectionC {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${C_W} ${C_H}`,
    role: 'img',
    'aria-label': 'Hadamard 反例：反向热方程的解随频率指数爆炸',
  });

  for (let i = -1; i <= 1; i += 1) {
    svg.append(
      el('line', {
        x1: C_X0,
        y1: cu(i * 0.8),
        x2: C_X1,
        y2: cu(i * 0.8),
        stroke: 'var(--bm-chart-axis)',
        opacity: 0.1,
        'stroke-width': 1,
      }),
    );
  }
  svg.append(el('line', { x1: C_X0, y1: C_Y0, x2: C_X1, y2: C_Y0, class: 'viz__axis' }));
  svg.append(el('line', { x1: C_X0, y1: cu(-1.9), x2: C_X0, y2: cu(1.9), class: 'viz__axis' }));
  svg.append(text(C_X0, C_Y0 + 20, '0', { anchor: 'middle' }));
  svg.append(text(C_X1, C_Y0 + 20, '1', { anchor: 'middle' }));
  svg.append(text(C_X0 - 12, cu(0) + 4, '0', { anchor: 'end', size: 11 }));
  svg.append(text(C_X0 - 12, cu(1) + 4, '1', { anchor: 'end', size: 11 }));
  svg.append(text(C_X0 - 12, cu(-1) + 4, '−1', { anchor: 'end', size: 11 }));

  const wave = el('path', {
    d: '',
    fill: 'none',
    stroke: 'var(--bm-chart-line)',
    'stroke-width': 2.6,
    'stroke-linecap': 'round',
  });
  svg.append(wave);

  const readAmp = text(C_W - 22, 40, '', { anchor: 'end', size: 12, fill: 'var(--bm-fg-default)' });
  const readK = text(C_W - 22, 60, '', { anchor: 'end', size: 11 });
  svg.append(readAmp, readK);

  host.append(svg);
  return { wave, readAmp, readK };
}

function drawSectionC(sec: SectionC, t: number, k: number): void {
  const { index, local } = phaseOf(t, TIMER_C.ends);
  const time = index <= 0 ? 0 : index === 1 ? easeInOutCubic(local) * 0.35 : lerp(0.35, 1.0, easeInOutCubic(local));

  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 260; i += 1) {
    const x = i / 260;
    pts.push([cx(x), cu(backwardSolution(x, time, k))]);
  }
  sec.wave.setAttribute('d', pathOf(pts));

  const peak = Math.cosh(k * Math.PI * time) / k;
  sec.readAmp.textContent = `t = ${Number(time.toFixed(2))}，峰值 ${peak > 99 ? peak.toExponential(1) : peak.toFixed(2)}`;
  sec.readK.textContent = `v_t = −v_xx，k = ${k}，初值幅度 1/k = ${(1 / k).toFixed(2)}`;
}

/* ────────────────────────── 页面 ────────────────────────── */

export function createViz() {
  let ctxRef: VizContext | null = null;
  let secA: SectionA | null = null;
  let secC: SectionC | null = null;
  let lastTA = 0;
  let lastTC = 0;
  let amp = A_AMP;
  let freq = A_K;
  let badK = 4;

  let readAmp: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;
  let readBadK: ReturnType<typeof readout> | null = null;
  let readBadInitial: ReturnType<typeof readout> | null = null;

  const redrawA = (): void => {
    if (!secA) return;
    drawSectionA(secA, lastTA, amp, freq);
    const { index, local } = phaseOf(lastTA, TIMER_A.ends);
    const time = index <= 0 ? 0 : index === 1 ? easeInOutCubic(local) : lerp(1.0, 3.0, easeInOutCubic(local));
    const gap = solutionGap(time, amp, freq);
    readAmp?.set(`${Number(amp.toFixed(2))}·sin ${freq}πx`);
    readGap?.set(gap < 0.01 ? '<0.01（已抹平）' : gap.toFixed(2));
  };

  const redrawC = (): void => {
    if (!secC) return;
    drawSectionC(secC, lastTC, badK);
    const { index, local } = phaseOf(lastTC, TIMER_C.ends);
    const time = index <= 0 ? 0 : index === 1 ? easeInOutCubic(local) * 0.35 : lerp(0.35, 1.0, easeInOutCubic(local));
    readBadInitial?.set((1 / badK).toFixed(2));
    const peak = Math.cosh(badK * Math.PI * time) / badK;
    readBadK?.set(`k = ${badK} · t = ${Number(time.toFixed(2))} · 峰值 ${peak > 99 ? peak.toExponential(1) : peak.toFixed(2)}`);
  };

  return lesson(
    /* ── 第一节：热方程 ── */
    {
      title: '热方程：扰动被抹平',
      intro:
        '适定要求三件事：解存在、解唯一、解连续依赖初值。先看一维热方程，它三样都占。',
      seconds: [2.4, 2.6, 4.6],
      captions: [
        '初值是基模加一个高频小扰动：虚线是基模，实线多了几道高频小波纹。',
        '时间推起来，高频那一项按 $e^{-k^{2}\\pi^{2}t}$ 迅速衰减。',
        '推到 $t=3$，初值只剩基模的 $e^{-\\pi^{2}t}$，扰动早已看不见。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        secA = buildSectionA(host);
        redrawA();
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        card(host, {
          title: '存在 · 唯一 · 连续依赖',
          body: '分离变量给出显式解；差两个解再取能量，初值为零只能恒为零；扰动被指数压住。',
          formula: 'u=\\sin\\pi x\\,e^{-\\pi^{2}t}+a\\sin k\\pi x\\,e^{-k^{2}\\pi^{2}t}',
        });
        readAmp = readout(host, { label: '初值扰动' });
        readGap = readout(host, { label: '两解之差（当前 t）' });
        slider(host, {
          label: '扰动幅度 a',
          min: 0,
          max: 0.3,
          step: 0.01,
          value: amp,
          format: (v) => String(Number(v.toFixed(2))),
          onInput(value) {
            amp = value;
            redrawA();
            if (ctxRef && ctxRef.progress < TIMER_A.ends[1]) ctxRef.setProgress(TIMER_A.ends[1]);
          },
        });
        slider(host, {
          label: '扰动频率 k',
          min: 2,
          max: 10,
          step: 1,
          value: freq,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            freq = Math.round(value);
            redrawA();
            if (ctxRef && ctxRef.progress < TIMER_A.ends[1]) ctxRef.setProgress(TIMER_A.ends[1]);
          },
        });
        hint(host, '拖频率 $k$ 滑杆，看扰动多久被抹平。');
      },
      update(t) {
        lastTA = t;
        redrawA();
      },
    },

    /* ── 第二节：唯一性 ── */
    {
      title: '唯一性：能量只能下降',
      intro:
        '若两个解 $u_1,u_2$ 满足同一初值，令 $w=u_1-u_2$，它仍是热方程的解且初值为 $0$。',
      seconds: [],
      captions: ['$E(t)=\\frac12\\int w^{2}$ 单调下降且 $E(0)=0$，所以 $w\\equiv0$：解唯一。'],
      columns: 1,
      mountFigure(host) {
        const wrap = document.createElement('div');
        wrap.className = 'viz__plot';
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: '0 0 760 380',
          role: 'img',
          'aria-label': '能量恒等式：能量对时间单调不增，初值为零只能恒为零',
        });
        // 一张示意图：三个时间点的能量条
        const times = [0, 1, 2];
        times.forEach((t, i) => {
          const e = energy(t);
          const width = 560 * Math.min(1, e / 0.25);
          svg.append(
            el('rect', { x: 120, y: 70 + i * 84, width: 560, height: 26, rx: 13, fill: 'var(--bm-accent)', opacity: 0.07 }),
            el('rect', {
              x: 120,
              y: 70 + i * 84,
              width,
              height: 26,
              rx: 13,
              fill: 'var(--bm-accent)',
              opacity: 0.42,
            }),
            text(104, 88 + i * 84, `t = ${t}`, { anchor: 'end', size: 12 }),
            text(120 + Math.max(24, width) + 12, 88 + i * 84, `E = ${e.toFixed(2)}`, {
              anchor: 'start',
              size: 12,
              fill: 'var(--bm-fg-default)',
            }),
          );
        });
        svg.append(
          text(120, 330, 'E(0) = 0 时，这条单调下降的曲线只能贴着零 —— 两解处处相同。', {
            anchor: 'start',
            size: 12,
            fill: 'var(--bm-fg-muted)',
          }),
        );
        wrap.append(svg);
        host.append(wrap);
      },
      mountPanel(host) {
        card(host, {
          title: '能量恒等式',
          body: '分部积分把边界项消掉（$w$ 在两端为 $0$），只剩一个负项。',
          formula: "\\frac{dE}{dt}=\\int w\\,w_t=\\int w\\,w_{xx}=-\\int w_x^{2}\\le0",
        });
        hint(host, '这条论证对热方程成立，对反向热方程就不成立 —— 下一节见。');
      },
      update() {
        // 无时间轴
      },
    },

    /* ── 第三节：Hadamard 反例 ── */
    {
      title: 'Hadamard：反例',
      intro:
        '把热方程的时间倒过来（$v_t=-v_{xx}$）：初值取 $\\frac1k\\sin k\\pi x$，$k$ 越大初值越小，解却越推越高。',
      seconds: [2.6, 4.4, 3.2],
      captions: [
        '初值是一条幅度 $1/k$ 的细波纹，几乎贴着零。',
        '往 $t>0$ 推，波纹被 $\\cosh k\\pi t$ 放大 —— 推得越久越大。',
        '换更大的 $k$：初值更小，解却更早冲出画面 —— 不连续依赖。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        secC = buildSectionC(host);
        redrawC();
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        card(host, {
          title: '爆炸解',
          body: '$v_t=-v_{xx}$ 的解随频率指数增长，初值却随频率线性缩小。',
          formula: 'v=\\frac{1}{k}\\sin k\\pi x\\,\\cosh k\\pi t',
        });
        readBadK = readout(host, { label: '当前状态' });
        readBadInitial = readout(host, { label: '初值幅度 1/k' });
        slider(host, {
          label: '频率 k',
          min: 2,
          max: 10,
          step: 1,
          value: badK,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            badK = Math.round(value);
            redrawC();
            if (ctxRef && ctxRef.progress < TIMER_C.ends[1]) ctxRef.setProgress(TIMER_C.ends[1]);
          },
        });
        const tBreak = blowUpTime(2, badK);
        hint(
          host,
          tBreak === null
            ? '增大 k：初值越小，解越大。'
            : `k = ${badK} 时，解在 $t\\approx${tBreak.toFixed(2)}$ 就冲出画面。`,
        );
      },
      update(t) {
        lastTC = t;
        redrawC();
      },
    },
  );
}
