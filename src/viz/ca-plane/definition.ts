/**
 * 复平面与复数几何
 *
 * 一句话：$z = r e^{i\theta}$，模 $r$ 是长度，辐角 $\theta$ 是转角。
 *
 * 第一节交给用户拖 $z$（或拖两条滑杆）：图上画出向量、模长与角度弧，
 * 读出 $|z|$ 与 $\operatorname{Arg} z$，Euler 公式 $e^{i\theta}=\cos\theta+i\sin\theta$
 * 就落在这条向量上。
 * 第二节看单位根：$z^n=1$ 的 $n$ 个解正好是单位圆上的正 $n$ 边形顶点。
 */
import { clamp } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { readout, slider, type ReadoutHandle, type SliderHandle } from '../kit/panel';
import { absC, argC, fmtAngle, polar, rootsOfUnity } from './math';
import { el } from '../svg';

/** 复平面留白：上、右、下、左（与 Plot 默认 padding 一致，拖拽反推要用） */
const PAD: readonly [number, number, number, number] = [30, 36, 46, 56];

/** 屏幕坐标 → 复平面上的点（拖拽用） */
function unproject(plot: Plot, clientX: number, clientY: number) {
  const rect = plot.svg.getBoundingClientRect();
  const px = ((clientX - rect.left) / (rect.width || 1)) * plot.width;
  const py = ((clientY - rect.top) / (rect.height || 1)) * plot.height;
  const [top, right, bottom, left] = PAD;
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  const re = x0 + ((px - left) / (plot.width - right - left || 1)) * (x1 - x0);
  const im = y1 - ((py - top) / (plot.height - bottom - top || 1)) * (y1 - y0);
  return { re, im };
}

/** 从正实轴转到角度 θ 的弧（画在单位圆上） */
function arcPath(plot: Plot, θ: number): string {
  const cx = plot.sx(0);
  const cy = plot.sy(0);
  const rPx = Math.abs(plot.sx(1) - plot.sx(0));
  const a = clamp(θ, -Math.PI, Math.PI);
  const x1 = cx + rPx * Math.cos(a);
  const y1 = cy - rPx * Math.sin(a);
  const large = Math.abs(a) > Math.PI - 1e-6 ? 1 : 0;
  const sweep = a < 0 ? 1 : 0; // 数学逆时针在屏幕（y 向下）是 sweep=0
  return `M ${(cx + rPx).toFixed(2)} ${cy.toFixed(2)} A ${rPx.toFixed(2)} ${rPx.toFixed(2)} 0 ${large} ${sweep} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function createViz() {
  // ── 第一节：拖 z，看模与辐角 ──────────────────────────
  let plotA: Plot | null = null;
  let sR: SliderHandle | null = null;
  let sTheta: SliderHandle | null = null;
  let rAbs: ReadoutHandle | null = null;
  let rArg: ReadoutHandle | null = null;
  const stA = { r: 1.35, θ: Math.PI / 3 };
  let dragging = false;

  const syncA = (): void => {
    if (sR && sR.value() !== stA.r) sR.set(stA.r);
    if (sTheta && sTheta.value() !== stA.θ) sTheta.set(stA.θ);
  };

  const drawA = (): void => {
    const plot = plotA;
    if (!plot) return;
    const { r, θ } = stA;
    const z = polar(r, θ);

    plot.clear();
    plot.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true });

    // 单位圆与角度弧
    const unitPx = Math.abs(plot.sx(1) - plot.sx(0));
    plot.circle(0, 0, unitPx, { stroke: 'var(--bm-chart-outline)', width: 1.6, dash: '5 5' });
    plot.layer().append(
      el('path', {
        d: arcPath(plot, θ), fill: 'none',
        stroke: 'var(--bm-chart-outline)', 'stroke-width': 2.4, 'stroke-linecap': 'round',
      }),
    );
    if (Math.abs(θ) > 0.18) {
      const mid = polar(0.68, θ / 2);
      plot.text(mid.re, mid.im, 'θ', { size: 14, color: 'var(--bm-fg-muted)' });
    }

    // 向量 z 与端点
    plot.arrow([0, 0], [z.re, z.im], {
      label: 'z', color: 'var(--bm-accent)', width: 2.6, head: 10,
    });
    plot.dot(z.re, z.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });

    rAbs?.set(absC(z).toFixed(2));
    rArg?.set(fmtAngle(argC(z)));
    syncA();
  };

  const partA = {
    intro: '复数写成 $z = r e^{i\theta}$：一个长度，加上一个转角。',
    seconds: [] as const,
    captions: ['拖动 $z$：模是半径，辐角是它转过的角。'],
    columns: 1,
    mountFigure(host: HTMLElement) {
      const plot = new Plot(host, {
        xDomain: [-2.4, 2.4], yDomain: [-2.4, 2.4],
        padding: [...PAD], equal: true, tickCount: 4,
      });
      plotA = plot;
      plot.svg.setAttribute('aria-label', '复平面：拖动 z 看模与辐角');
      plot.svg.style.touchAction = 'none';
      plot.svg.style.cursor = 'grab';

      const applyPointer = (e: PointerEvent): void => {
        const p = unproject(plot, e.clientX, e.clientY);
        stA.r = clamp(absC(p), 0.2, 2);
        stA.θ = argC(p);
        drawA();
      };
      const onDown = (e: PointerEvent): void => {
        dragging = true;
        plot.svg.setPointerCapture(e.pointerId);
        applyPointer(e);
      };
      const onMove = (e: PointerEvent): void => {
        if (dragging) applyPointer(e);
      };
      const onUp = (e: PointerEvent): void => {
        dragging = false;
        try { plot.svg.releasePointerCapture(e.pointerId); } catch { /* 指针已释放 */ }
      };
      plot.svg.addEventListener('pointerdown', onDown);
      plot.svg.addEventListener('pointermove', onMove);
      plot.svg.addEventListener('pointerup', onUp);
      plot.svg.addEventListener('pointercancel', onUp);

      drawA();
      return () => {
        plot.svg.removeEventListener('pointerdown', onDown);
        plot.svg.removeEventListener('pointermove', onMove);
        plot.svg.removeEventListener('pointerup', onUp);
        plot.svg.removeEventListener('pointercancel', onUp);
      };
    },
    mountPanel(host: HTMLElement) {
      sR = slider(host, {
        label: '模 |z|', min: 0.2, max: 2, step: 0.01, value: stA.r,
        format: (v) => v.toFixed(2),
        onInput: (v) => { stA.r = v; drawA(); },
      });
      sTheta = slider(host, {
        label: '辐角 θ', min: -Math.PI, max: Math.PI, step: 0.01, value: stA.θ,
        format: (v) => fmtAngle(v),
        onInput: (v) => { stA.θ = v; drawA(); },
      });
      rAbs = readout(host, { label: '模 |z|' });
      rArg = readout(host, { label: '辐角 Arg z' });
      drawA();
    },
    update() { drawA(); },
  };

  // ── 第二节：单位根 ────────────────────────────────
  let plotB: Plot | null = null;
  let sN: SliderHandle | null = null;
  let rRoot: ReadoutHandle | null = null;
  const stB = { n: 5 };

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const n = Math.round(stB.n);
    const roots = rootsOfUnity(n);

    plot.clear();
    plot.axes({ xLabel: 'Re', yLabel: 'Im', grid: false, labels: false, arrows: true });
    const unitPx = Math.abs(plot.sx(1) - plot.sx(0));
    plot.circle(0, 0, unitPx, { stroke: 'var(--bm-chart-outline)', width: 1.6, dash: '5 5' });

    // 正 n 边形与顶点
    plot.curve(roots.map((z) => [z.re, z.im] as const), {
      color: 'var(--bm-chart-outline)', width: 1.8, opacity: 0.9,
    });
    roots.forEach((z, i) => {
      plot.dot(z.re, z.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
      plot.text(z.re * 1.24, z.im * 1.24, String(i), {
        size: 11, color: 'var(--bm-fg-muted)',
      });
    });

    rRoot?.set(`${n} 个根，间隔 ${(2 * Math.PI / n).toFixed(2)}`);
    if (sN && sN.value() !== n) sN.set(n);
  };

  const partB = {
    intro: '$z^n=1$ 的解叫单位根，它们排得极其整齐。',
    seconds: [] as const,
    captions: ['$z^n=1$ 的 $n$ 个解，正好是单位圆上的正 $n$ 边形。'],
    columns: 1,
    mountFigure(host: HTMLElement) {
      const plot = new Plot(host, {
        xDomain: [-1.6, 1.6], yDomain: [-1.6, 1.6],
        padding: [...PAD], equal: true, tickCount: 4,
      });
      plotB = plot;
      plot.svg.setAttribute('aria-label', '单位根：正 n 边形的顶点');
      drawB();
    },
    mountPanel(host: HTMLElement) {
      sN = slider(host, {
        label: '单位根个数 n', min: 3, max: 12, step: 1, value: stB.n,
        format: (v) => String(Math.round(v)),
        onInput: (v) => { stB.n = v; drawB(); },
      });
      rRoot = readout(host, { label: '相邻辐角间隔' });
      drawB();
    },
    update() { drawB(); },
  };

  return lesson(partA, partB);
}
