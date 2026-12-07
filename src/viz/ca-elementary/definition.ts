/**
 * 初等复变函数
 *
 * 一句话：$e^z$ 把竖直线卷成圆，$\log z$ 有无穷多叶，主值只取一叶。
 *
 * 三个交互节：
 *   1 指数：滑杆改 $z=x+iy$，看竖直线 $x=c$ 映成圆 $|w|=e^c$，
 *     $y$ 走过 $2\pi$ 转一圈 —— 周期性。
 *   2 对数：滑杆选叶号 $k$，看 $\log z=\ln|z|+i(\operatorname{Arg}z+2\pi k)$，
 *     负实轴是主值的割线。
 *   3 幂：滑杆改指数 $a$，看主值 $z^a=\exp(a\operatorname{Log}z)$。
 */
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { readout, slider, type ReadoutHandle } from '../kit/panel';
import {
  absC, argC, expC, horizontalLine, logBranch, logPrincipal,
  mapPoints, powPrincipal, verticalLine, type C,
} from './math';

const toPoints = (list: readonly C[]): Array<readonly [number, number]> =>
  list.map((z) => [z.re, z.im] as const);

/** 带自定义两栏标题的分栏 */
function panes(host: HTMLElement, leftLabel: string, rightLabel: string): [HTMLElement, HTMLElement] {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexWrap = 'wrap';
  wrap.style.gap = 'var(--bm-space-3)';
  const make = (label: string): HTMLElement => {
    const box = document.createElement('div');
    box.style.flex = '1 1 260px';
    box.style.minWidth = '0';
    const title = document.createElement('div');
    title.className = 'kit-hint';
    title.textContent = label;
    box.append(title);
    wrap.append(box);
    return box;
  };
  const left = make(leftLabel);
  const right = make(rightLabel);
  host.append(wrap);
  return [left, right];
}

const fmt = (v: number): string => v.toFixed(2);
const showC = (z: C): string => `${fmt(z.re)}${z.im >= 0 ? '+' : '−'}${fmt(Math.abs(z.im))}i`;

export function createViz() {
  // ── 第一节：指数 ──
  let plotZ1: Plot | null = null;
  let plotW1: Plot | null = null;
  let rW1: ReadoutHandle | null = null;
  const st1 = { x: 0, y: 0.9 };

  const render1 = (): void => {
    const pz = plotZ1;
    const pw = plotW1;
    if (!pz || !pw) return;
    const { x, y } = st1;
    const z = { re: x, im: y };
    const w = expC(z);

    pz.clear();
    pw.clear();
    pz.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true, xTicks: 4, yTicks: 4 });
    pw.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true, xTicks: 4, yTicks: 4 });

    // 竖直线 x=c 及其像：圆 |w|=e^c
    pz.curve(toPoints(verticalLine(x)), { color: 'var(--bm-chart-outline)', width: 1.8 });
    pw.circle(0, 0, Math.exp(x) * Math.abs(pw.sx(1) - pw.sx(0)), {
      stroke: 'var(--bm-chart-outline)', width: 1.8,
    });
    // 水平线 y=c 及其像：射线 arg = y
    pz.curve(toPoints(horizontalLine(y)), { color: 'var(--bm-chart-outline)', width: 1.5, dash: '5 5' });
    pw.curve(toPoints(mapPoints(horizontalLine(y), expC)), {
      color: 'var(--bm-chart-outline)', width: 1.5, dash: '5 5',
    });

    pz.arrow([0, 0], [z.re, z.im], { color: 'var(--bm-accent)', width: 2.4 });
    pz.dot(z.re, z.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    pw.arrow([0, 0], [w.re, w.im], { color: 'var(--bm-accent)', width: 2.4 });
    pw.dot(w.re, w.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });

    rW1?.set(`${showC(w)}，|w|=${fmt(absC(w))}`);
  };

  const part1 = {
    title: '指数映射',
    intro: '$e^z=e^x(\\cos y+i\\sin y)$：实部管伸缩，虚部管转角。',
    seconds: [] as const,
    captions: ['竖直线卷成圆；虚部走过 $2\\pi$，像转满一圈。'],
    columns: 1,
    mountFigure(host: HTMLElement) {
      const [left, right] = panes(host, 'z 平面 · x+iy', 'w = e^z · 像');
      plotZ1 = new Plot(left, {
        width: 380, height: 340, xDomain: [-1.4, 1.4], yDomain: [-3.8, 3.8],
        padding: [24, 24, 34, 40],
      });
      plotW1 = new Plot(right, {
        width: 380, height: 340, xDomain: [-3.2, 3.2], yDomain: [-3.2, 3.2],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotZ1.svg.setAttribute('aria-label', 'z 平面：竖直线映成圆');
      plotW1.svg.setAttribute('aria-label', 'w 平面：指数映射的像');
      render1();
    },
    mountPanel(host: HTMLElement) {
      slider(host, {
        label: '实部 x', min: -1, max: 1, step: 0.01, value: st1.x,
        format: fmt, onInput: (v) => { st1.x = v; render1(); },
      });
      slider(host, {
        label: '虚部 y', min: -Math.PI, max: Math.PI, step: 0.01, value: st1.y,
        format: (v) => `${(v / Math.PI).toFixed(2)}π`,
        onInput: (v) => { st1.y = v; render1(); },
      });
      rW1 = readout(host, { label: 'e^z' });
      render1();
    },
    update() { render1(); },
  };

  // ── 第二节：对数多值 ──
  let plotZ2: Plot | null = null;
  let plotW2: Plot | null = null;
  let rL2: ReadoutHandle | null = null;
  const z2 = { re: 1, im: 1 };
  const st2 = { k: 0 };

  const render2 = (): void => {
    const pz = plotZ2;
    const pw = plotW2;
    if (!pz || !pw) return;
    const k = Math.round(st2.k);
    const L = logPrincipal(z2);
    const branch = logBranch(z2, k);

    pz.clear();
    pw.clear();
    pz.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true, xTicks: 4, yTicks: 4 });
    pw.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true, xTicks: 4, yTicks: 4 });

    // z 平面：原点、负实轴割线、点 z
    pz.segment([-2.2, 0], [0, 0], { color: 'var(--bm-chart-gap)', width: 2.4, dash: '6 4' });
    pz.text(-1.2, 0.18, '割线', { size: 11, color: 'var(--bm-status-warning)' });
    pz.dot(z2.re, z2.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    pz.arrow([0, 0], [z2.re, z2.im], { color: 'var(--bm-accent)', width: 2, head: 8 });

    // w 平面：几片叶（水平线 Im = Arg + 2πm），主值叶加粗
    for (let m = -2; m <= 2; m += 1) {
      const y = L.im + 2 * Math.PI * m;
      const isMain = m === 0;
      const isPicked = m === k;
      pw.curve(
        [[-2.4, y], [Math.log(absC(z2)), y]] as Array<readonly [number, number]>,
        {
          color: isPicked ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
          width: isPicked ? 3 : 1.4,
          ...(isMain ? {} : { dash: '5 5' }),
          opacity: isPicked ? 1 : 0.7,
        },
      );
      pw.text(0.3, y, `k=${m}`, { size: 11, color: 'var(--bm-fg-muted)' });
    }
    pw.dot(branch.re, branch.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });

    rL2?.set(`ln|z|=${fmt(L.re)}，Arg=${(argC(z2) / Math.PI).toFixed(2)}π，k=${k}`);
  };

  const part2 = {
    title: '对数的多值',
    intro: '$\\log z=\\ln|z|+i(\\operatorname{Arg}z+2\\pi k)$，$k$ 任取整数。',
    seconds: [] as const,
    captions: ['主值只取 $k=0$ 那一叶，割线沿负实轴。'],
    columns: 1,
    mountFigure(host: HTMLElement) {
      const [left, right] = panes(host, 'z 平面 · 原像', 'w 平面 · 对数的叶');
      plotZ2 = new Plot(left, {
        width: 380, height: 340, xDomain: [-2.4, 2.4], yDomain: [-2.4, 2.4],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotW2 = new Plot(right, {
        width: 380, height: 340, xDomain: [-2.6, 2.6], yDomain: [-8.4, 8.4],
        padding: [24, 24, 34, 44],
      });
      plotZ2.svg.setAttribute('aria-label', 'z 平面与负实轴割线');
      plotW2.svg.setAttribute('aria-label', '对数函数的多叶与所选叶');
      render2();
    },
    mountPanel(host: HTMLElement) {
      slider(host, {
        label: '叶号 k', min: -2, max: 2, step: 1, value: st2.k,
        format: (v) => String(Math.round(v)),
        onInput: (v) => { st2.k = v; render2(); },
      });
      rL2 = readout(host, { label: 'ln|z| 与 Arg' });
      render2();
    },
    update() { render2(); },
  };

  // ── 第三节：幂主值 ──
  let plotZ3: Plot | null = null;
  let plotW3: Plot | null = null;
  let rW3: ReadoutHandle | null = null;
  const st3 = { a: 2 };
  const z3 = { re: 1, im: 1 };

  const render3 = (): void => {
    const pz = plotZ3;
    const pw = plotW3;
    if (!pz || !pw) return;
    const a = st3.a;
    const w = powPrincipal(z3, a);

    pz.clear();
    pw.clear();
    pz.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true, xTicks: 4, yTicks: 4 });
    pw.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true, xTicks: 4, yTicks: 4 });

    pz.dot(z3.re, z3.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    pz.arrow([0, 0], [z3.re, z3.im], { color: 'var(--bm-accent)', width: 2, head: 8 });
    pw.dot(w.re, w.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    pw.arrow([0, 0], [w.re, w.im], { color: 'var(--bm-accent)', width: 2.4, head: 9 });
    // |z|=1 时 z^a 沿单位圆转过 a 倍角：画单位圆作参照
    pw.circle(0, 0, Math.abs(pw.sx(1) - pw.sx(0)), {
      stroke: 'var(--bm-chart-outline)', width: 1.5, dash: '5 5',
    });

    rW3?.set(`|z^a|=${fmt(absC(w))}，arg=${(argC(w) / Math.PI).toFixed(2)}π`);
  };

  const part3 = {
    title: '幂的主值',
    intro: '$z^a=\\exp(a\\operatorname{Log}z)$，主支用主值对数。',
    seconds: [] as const,
    captions: ['指数 $a$ 一变，模与辐角跟着按 $a$ 倍缩放。'],
    columns: 1,
    mountFigure(host: HTMLElement) {
      const [left, right] = panes(host, 'z 平面 · 底数', 'w = z^a · 主值');
      plotZ3 = new Plot(left, {
        width: 380, height: 340, xDomain: [-2, 2], yDomain: [-2, 2],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotW3 = new Plot(right, {
        width: 380, height: 340, xDomain: [-2, 2], yDomain: [-2, 2],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotZ3.svg.setAttribute('aria-label', 'z 平面：底数 z');
      plotW3.svg.setAttribute('aria-label', 'w 平面：幂的主值');
      render3();
    },
    mountPanel(host: HTMLElement) {
      slider(host, {
        label: '指数 a', min: -2, max: 3, step: 0.01, value: st3.a,
        format: fmt, onInput: (v) => { st3.a = v; render3(); },
      });
      rW3 = readout(host, { label: 'z^a 主值' });
      render3();
    },
    update() { render3(); },
  };

  return lesson(part1, part2, part3);
}
