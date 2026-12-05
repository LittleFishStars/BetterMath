/**
 * 复变函数与极限连续
 *
 * 一句话：映射 $w=z^n$ 把 $z$ 平面的圆与射线搬到 $w$ 平面，辐角放大 $n$ 倍。
 *
 * 两栏并排：左边 $z$ 平面，右边 $w$ 平面，三幕各自回答一个问题：
 *   0  一个点沿单位圆走一圈，它的像走几圈？
 *   1  整条曲线（圆、射线）映过去变成什么？
 *   2  一个足够小的圆映过去还是小的 —— 这就是连续。
 * 右侧滑杆随时切换幂次 $n$，两栏与读数同源重绘。
 */
import { phaseOf, timing, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { readout, slider, type ReadoutHandle } from '../kit/panel';
import { mapPoints, onCircle, powC, sampleCircle, type C } from './math';

const SECONDS = [3.2, 3.6, 3.2];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;
const DOMAIN: readonly [number, number] = [-1.35, 1.35];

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
  const left = make('z 平面 · 原像');
  const right = make('w 平面 · 像');
  host.append(wrap);
  return [left, right];
}

const toPoints = (points: readonly C[]): Array<readonly [number, number]> =>
  points.map((z) => [z.re, z.im] as const);

/** 沿单位圆从 0 走到 endAngle 的轨迹点 */
function arcPoints(endAngle: number, steps = 120): C[] {
  const out: C[] = [];
  const n = Math.max(1, Math.ceil((Math.abs(endAngle) / (2 * Math.PI)) * steps));
  for (let i = 0; i <= n; i += 1) out.push(onCircle((endAngle * i) / n));
  return out;
}

export function createViz() {
  let plotZ: Plot | null = null;
  let plotW: Plot | null = null;
  let readZ: ReadoutHandle | null = null;
  let readW: ReadoutHandle | null = null;
  let n = 2;
  let last: Phase = { index: 0, local: 0 };

  const basePlane = (plot: Plot, label: string): void => {
    plot.axes({
      xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true,
      xTicks: 4, yTicks: 4,
    });
    plot.circle(0, 0, Math.abs(plot.sx(1) - plot.sx(0)), {
      stroke: 'var(--bm-chart-outline)', width: 1.5, dash: '5 5',
    });
    plot.text(0.9, -0.18, label, { size: 12, color: 'var(--bm-fg-muted)' });
  };

  const render = (): void => {
    const pz = plotZ;
    const pw = plotW;
    if (!pz || !pw) return;
    const { index, local } = last;

    pz.clear();
    pw.clear();
    basePlane(pz, '');
    basePlane(pw, `z^${n}`);

    if (index === 0) {
      // 幕 0：动点走一圈，像按 n 倍角走
      const θ = 2 * Math.PI * local;
      const z = onCircle(θ);
      const w = powC(z, n);

      pz.curve(toPoints(arcPoints(θ)), { color: 'var(--bm-chart-line)', width: 2.4 });
      pw.curve(toPoints(arcPoints(n * θ)), { color: 'var(--bm-chart-line)', width: 2.4 });
      pz.arrow([0, 0], [z.re, z.im], { color: 'var(--bm-accent)', width: 2.4 });
      pw.arrow([0, 0], [w.re, w.im], { color: 'var(--bm-accent)', width: 2.4 });
      pz.dot(z.re, z.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
      pw.dot(w.re, w.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });

      readZ?.set(`|z|=${Math.hypot(z.re, z.im).toFixed(2)}, θ=${θ.toFixed(2)}`);
      readW?.set(`|w|=${Math.hypot(w.re, w.im).toFixed(2)}, ${n}θ=${(n * θ).toFixed(2)}`);
    } else if (index === 1) {
      // 幕 1：整条圆映成整条圆；几条射线映成辐角放大后的射线
      pz.curve(toPoints(sampleCircle(1)), { color: 'var(--bm-chart-line)', width: 2.6 });
      pw.curve(toPoints(sampleCircle(1)), { color: 'var(--bm-chart-line)', width: 2.6 });
      for (const k of [0, 1, 2, 3]) {
        const θ = (k * Math.PI) / 2;
        const ray = [onCircle(θ, 0.12), onCircle(θ, 1.05)];
        pz.curve(toPoints(ray), { color: 'var(--bm-chart-outline)', width: 1.8, dash: '5 5' });
        const wRay = mapPoints(ray, (z) => powC(z, n));
        pw.curve(toPoints(wRay), { color: 'var(--bm-chart-outline)', width: 1.8, dash: '5 5' });
      }
      readZ?.set('圆 |z|=1，四条射线');
      readW?.set(`圆 |w|=1，辐角放大 ${n} 倍`);
    } else {
      // 幕 2：以 z₀ 为中心的小圆映成 w₀ 附近的小闭曲线（连续）
      const z0 = onCircle(0.6, 0.72);
      const eps = 0.16;
      const small = sampleCircle(eps, 72).map((d) => ({
        re: z0.re + d.re,
        im: z0.im + d.im,
      }));
      const w0 = powC(z0, n);
      const image = mapPoints(small, (z) => powC(z, n));
      pz.curve(toPoints(small), { color: 'var(--bm-chart-line)', width: 2.4 });
      pw.curve(toPoints(image), { color: 'var(--bm-chart-line)', width: 2.4 });
      pz.dot(z0.re, z0.im, { r: 5, fill: 'var(--bm-chart-dot)' });
      pw.dot(w0.re, w0.im, { r: 5, fill: 'var(--bm-chart-dot)' });
      readZ?.set(`小圆半径 ε=${eps.toFixed(2)}`);
      readW?.set(`像落在 w₀=${w0.re.toFixed(2)}${w0.im >= 0 ? '+' : ''}${w0.im.toFixed(2)}i 附近`);
    }
  };

  return lesson({
    title: '映射的几何',
    intro: '复变函数 $w=f(z)$ 把 $z$ 平面的一张网格搬到 $w$ 平面。',
    seconds: SECONDS,
    captions: [
      '点沿单位圆走一圈，像 $w=z^n$ 走 $n$ 圈。',
      '圆映成圆，射线映成射线，辐角放大 $n$ 倍。',
      '小圆映成小圆：靠得近的点，像也靠得近。',
    ],
    pauseAtSegments: [0],
    columns: 1,
    mountFigure(host) {
      const [left, right] = splitHost(host);
      plotZ = new Plot(left, {
        width: 380, height: 340, xDomain: [...DOMAIN], yDomain: [...DOMAIN],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotW = new Plot(right, {
        width: 380, height: 340, xDomain: [...DOMAIN], yDomain: [...DOMAIN],
        padding: [24, 24, 34, 40], equal: true,
      });
      plotZ.svg.setAttribute('aria-label', 'z 平面：原像');
      plotW.svg.setAttribute('aria-label', 'w 平面：经幂函数映射后的像');
      render();
    },
    mountPanel(host) {
      slider(host, {
        label: '幂次 n', min: 1, max: 5, step: 1, value: n,
        format: (v) => String(Math.round(v)),
        onInput: (v) => { n = Math.round(v); render(); },
      });
      readZ = readout(host, { label: 'z 平面' });
      readW = readout(host, { label: 'w 平面' });
      render();
    },
    update(t) {
      last = phaseOf(t, ENDS);
      render();
    },
  });
}
