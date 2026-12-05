/**
 * 解析函数与 Cauchy-Riemann
 *
 * 一句话：$f$ 解析 ⇔ CR 方程 $u_x=v_y,\ u_y=-v_x$ 成立且偏导连续。
 *
 * 第一节用开关在 $z^2$（解析）与 $\bar z$（不解析）之间切换，
 * 把四个偏导摆在面板上亲眼验算 CR；残差非零时用暖色标出「这里不对」。
 * 第二节演 $w=z^2$ 把水平/垂直网格映成两族正交抛物线：保角。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, readout, toggle, type ReadoutHandle } from '../kit/panel';
import {
  apply,
  crResidual,
  numericDerivatives,
  sampleHorizontal,
  sampleVertical,
  type FnId,
} from './math';

const SECONDS = [3.2, 3.2, 3.4];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const toPoints = (list: readonly { re: number; im: number }[]): Array<readonly [number, number]> =>
  list.map((z) => [z.re, z.im] as const);

/** 左右两栏，窄屏自动折成上下 */
function splitHost(host: HTMLElement): [HTMLElement, HTMLElement] {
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
  const left = make('z 平面 · 网格');
  const right = make('w = z² · 像');
  host.append(wrap);
  return [left, right];
}

export function createViz() {
  // ── 第一节：CR 验算（无时间轴，开关切换）──
  let plotA: Plot | null = null;
  let rUx: ReadoutHandle | null = null;
  let rVy: ReadoutHandle | null = null;
  let rUy: ReadoutHandle | null = null;
  let rNegVx: ReadoutHandle | null = null;
  let rRes: ReadoutHandle | null = null;
  let conclusion: HTMLElement | null = null;
  const z0 = { re: 0.8, im: 0.5 };
  let fn: FnId = 'z2';

  const renderA = (): void => {
    const plot = plotA;
    if (!plot) return;
    const d = numericDerivatives(fn, z0);
    const res = crResidual(fn, z0);

    plot.clear();
    plot.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true });
    const w0 = apply(fn, z0);
    plot.arrow([0, 0], [z0.re, z0.im], { color: 'var(--bm-chart-outline)', width: 2, head: 9 });
    plot.arrow([0, 0], [w0.re, w0.im], { color: 'var(--bm-accent)', width: 2.4, head: 9 });
    plot.dot(z0.re, z0.im, { r: 5.5, fill: 'var(--bm-chart-outline)' });
    plot.dot(w0.re, w0.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    plot.text(w0.re, w0.im, 'f(z₀)', { size: 11, color: 'var(--bm-fg-muted)' });

    const fmt = (v: number): string => v.toFixed(2);
    rUx?.set(fmt(d.ux));
    rVy?.set(fmt(d.vy));
    rUy?.set(fmt(d.uy));
    rNegVx?.set(fmt(-d.vx));
    rRes?.set(res < 1e-6 ? '0.00 ✓' : res.toFixed(2));

    // 残差非零 = 「这里不对」，用暖色（唯一允许的暖色语义）
    if (rRes) {
      rRes.root.style.background = res < 1e-6
        ? 'var(--bm-bg-surface)'
        : 'var(--bm-status-warning-surface)';
      rRes.root.style.color = res < 1e-6 ? '' : 'var(--bm-status-warning)';
    }
    if (conclusion) {
      conclusion.textContent = res < 1e-6
        ? 'CR 成立，f 在 z₀ 解析。'
        : 'CR 不成立，f 在 z₀ 不解析。';
      conclusion.classList.toggle('kit-card--warm', res >= 1e-6);
    }
  };

  const partA = {
    title: 'CR 方程验算',
    intro: '可微的复函数，四个偏导必须配成两对相等的搭档。',
    seconds: [] as const,
    captions: ['开关切换函数，看 $u_x=v_y$ 与 $u_y=-v_x$ 是否成立。'],
    columns: 1,
    mountFigure(host: HTMLElement) {
      const plot = new Plot(host, {
        xDomain: [-2, 2], yDomain: [-2, 2],
        padding: [30, 36, 46, 56], equal: true,
      });
      plotA = plot;
      plot.svg.setAttribute('aria-label', '检验点 z0 与它经 f 的像');
      renderA();
    },
    mountPanel(host: HTMLElement) {
      toggle(host, {
        label: 'f = z²（解析）',
        value: true,
        onChange: (on: boolean) => { fn = on ? 'z2' : 'conj'; renderA(); },
      });
      rUx = readout(host, { label: '$u_x$' });
      rVy = readout(host, { label: '$v_y$' });
      rUy = readout(host, { label: '$u_y$' });
      rNegVx = readout(host, { label: '$-v_x$' });
      rRes = readout(host, { label: 'CR 残差', hint: '两对之差的绝对值之和' });
      conclusion = card(host, { title: '结论' });
      renderA();
    },
    update() { renderA(); },
  };

  // ── 第二节：z² 网格正交（三幕动画）──
  let plotZ: Plot | null = null;
  let plotW: Plot | null = null;
  let lastB = 0;
  const LINES = [-1.2, -0.6, 0, 0.6, 1.2];

  const renderB = (): void => {
    const pz = plotZ;
    const pw = plotW;
    if (!pz || !pw) return;
    const { index } = phaseOf(lastB, ENDS);
    const showV = index >= 0;
    const showH = index >= 1;

    const base = (plot: Plot): void => {
      plot.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true, xTicks: 4, yTicks: 4 });
    };

    pz.clear();
    pw.clear();
    base(pz);
    base(pw);
    if (showV) {
      for (const c of LINES) {
        const line = sampleVertical(c);
        pz.curve(toPoints(line), { color: 'var(--bm-chart-outline)', width: 1.5, opacity: 0.85 });
        pw.curve(toPoints(line.map((z) => apply('z2', z))), {
          color: 'var(--bm-chart-line)', width: 2,
        });
      }
    }
    if (showH) {
      for (const c of LINES) {
        const line = sampleHorizontal(c);
        pz.curve(toPoints(line), { color: 'var(--bm-chart-outline)', width: 1.5, dash: '5 5', opacity: 0.85 });
        pw.curve(toPoints(line.map((z) => apply('z2', z))), {
          color: 'var(--bm-chart-outline)', width: 2, dash: '5 5',
        });
      }
    }
    // 幕 2：在某交点标出「正交」的直角提示（两条像曲线的方向导数）
    if (index === 2) {
      const zc = { re: 0.9, im: 0.6 };
      const wc = apply('z2', zc);
      pw.dot(wc.re, wc.im, { r: 5, fill: 'var(--bm-chart-dot)' });
      const s = 0.22;
      const ex = apply('z2', { re: zc.re + s, im: zc.im });
      const ey = apply('z2', { re: zc.re, im: zc.im + s });
      pw.arrow([wc.re, wc.im], [ex.re, ex.im], { color: 'var(--bm-accent)', width: 2, head: 8 });
      pw.arrow([wc.re, wc.im], [ey.re, ey.im], { color: 'var(--bm-accent)', width: 2, head: 8 });
    }
  };

  const partB = {
    title: '网格映成正交曲线',
    intro: '$w=z^2$ 把两族直线映成两族互相垂直的抛物线。',
    seconds: SECONDS,
    captions: [
      '先看竖线族，映过去成了一族抛物线。',
      '横线族也映过去，是另一族抛物线。',
      '两族像仍处处正交：这就是保角。',
    ],
    columns: 1,
    mountFigure(host: HTMLElement) {
      const [left, right] = splitHost(host);
      plotZ = new Plot(left, {
        width: 380, height: 340, xDomain: [-1.5, 1.5], yDomain: [-1.5, 1.5],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotW = new Plot(right, {
        width: 380, height: 340, xDomain: [-1.6, 1.6], yDomain: [-1.6, 1.6],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotZ.svg.setAttribute('aria-label', 'z 平面水平与垂直网格');
      plotW.svg.setAttribute('aria-label', '经 z 平方映射后的正交曲线族');
      renderB();
    },
    update(t: number) {
      lastB = t;
      renderB();
    },
  };

  return lesson(partA, partB);
}
