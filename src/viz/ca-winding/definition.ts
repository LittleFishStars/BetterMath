/**
 * 辐角变化与卷绕数
 *
 * 一句话：沿闭曲线走一圈，辐角累计变了多少个 $2\pi$，就绕原点几圈。
 *
 * 左边 $z$ 平面画圆 $\gamma(t)=a+e^{it}$ 与从原点指向动点的射线；
 * 右边把逐段累加的连续辐角 $\operatorname{Arg}(t)$ 画成曲线。
 * 三幕：先看动点怎么走 → 看 Arg 爬到 $2\pi$ → 拖圆心 $a$ 越过原点，卷数从 1 跳到 0。
 */
import { phaseOf, smoothstep, timing, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { readout, slider, type ReadoutHandle } from '../kit/panel';
import { accumulateArg, circlePath, fmtAnglePi, windingNumber, type C } from './math';

const SECONDS = [3.0, 3.6, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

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
  const left = make('z 平面 · 动点绕原点');
  const right = make('连续辐角 Arg(t)');
  host.append(wrap);
  return [left, right];
}

/** 在完整圆上采样、走到参数 s∈[0,1] 为止 */
function pathUpTo(a: number, s: number, steps = 360): C[] {
  const path = circlePath(a, 1);
  const n = Math.max(1, Math.round(steps * s));
  const out: C[] = [];
  for (let i = 0; i <= n; i += 1) out.push(path((i / n) * s));
  return out;
}

export function createViz() {
  let plotZ: Plot | null = null;
  let plotArg: Plot | null = null;
  let rDelta: ReadoutHandle | null = null;
  let rWind: ReadoutHandle | null = null;
  let a = 0.45;
  let last: Phase = { index: 0, local: 0 };

  const render = (): void => {
    const pz = plotZ;
    const pa = plotArg;
    if (!pz || !pa) return;
    const { index, local } = last;

    // 行走进度：前两幕走完整圈，第三幕也走完整圈（拖 a 时看终值）
    const s = index === 0
      ? smoothstep(0, 1, local)
      : index === 1
        ? 1
        : 1;
    const points = pathUpTo(a, s);
    const tip = points[points.length - 1];
    const { total, unwrapped } = accumulateArg(points);
    const wind = windingNumber(points);

    // ── z 平面 ──
    pz.clear();
    pz.axes({
      xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true,
      xTicks: 4, yTicks: 4,
    });
    pz.dot(0, 0, { r: 5, fill: 'var(--bm-fg-muted)' });
    pz.text(0.1, -0.18, 'O', { size: 11, color: 'var(--bm-fg-muted)' });

    // 整条圆（虚线）+ 已走过的弧（实线）
    const full = pathUpTo(a, 1);
    pz.curve(full.map((z) => [z.re, z.im] as const), {
      color: 'var(--bm-chart-outline)', width: 1.5, dash: '5 5',
    });
    if (points.length > 1) {
      pz.curve(points.map((z) => [z.re, z.im] as const), {
        color: 'var(--bm-chart-line)', width: 2.6,
      });
    }
    // 从原点指向动点的射线（辐角的可视对应）
    pz.arrow([0, 0], [tip.re, tip.im], { color: 'var(--bm-accent)', width: 2, head: 9 });
    pz.dot(tip.re, tip.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    pz.dot(a, 0, { r: 4, fill: 'var(--bm-chart-outline)' });

    // ── Arg(t) 曲线 ──
    pa.clear();
    pa.axes({
      xLabel: 't', yLabel: 'Arg', grid: true, labels: true,
      xTicks: 4, yTicks: 4,
    });
    if (unwrapped.length > 1) {
      pa.curve(
        unwrapped.map((v, i) => [(i / (unwrapped.length - 1)) * s, v] as const),
        { color: 'var(--bm-chart-line)', width: 2.6 },
      );
    }
    pa.dot(s, unwrapped[unwrapped.length - 1] ?? 0, {
      r: 5.5, fill: 'var(--bm-chart-dot)',
    });

    rDelta?.set(`${fmtAnglePi(total)}（${total.toFixed(2)}）`);
    rWind?.set(String(wind));
  };

  return lesson({
    title: '辐角与卷绕',
    intro: '绕着原点走一圈，辐角一路累加；它记下了你绕了几圈。',
    seconds: SECONDS,
    captions: [
      '动点沿圆走，射线从原点跟着转。',
      '回到起点时，辐角累计变了整整 $2\pi$。',
      '拖圆心 $a$：原点进圈卷数为 1，出圈为 0。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      const [left, right] = splitHost(host);
      plotZ = new Plot(left, {
        width: 380, height: 340, xDomain: [-1.6, 1.6], yDomain: [-1.6, 1.6],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotArg = new Plot(right, {
        width: 380, height: 340, xDomain: [0, 1], yDomain: [-3.6, 3.6],
        padding: [24, 24, 34, 48],
      });
      plotZ.svg.setAttribute('aria-label', '动点沿圆绕原点行走');
      plotArg.svg.setAttribute('aria-label', '连续辐角随参数变化的曲线');
      render();
    },
    mountPanel(host) {
      slider(host, {
        label: '圆心 a', min: -1.4, max: 1.4, step: 0.01, value: a,
        format: (v) => v.toFixed(2),
        onInput: (v) => { a = v; render(); },
      });
      rDelta = readout(host, { label: '辐角累计 ΔArg' });
      rWind = readout(host, { label: '卷绕数' });
      render();
    },
    update(t) {
      last = phaseOf(t, ENDS);
      render();
    },
  });
}
