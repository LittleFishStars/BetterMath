/**
 * 复积分与 Cauchy 定理
 *
 * 一句话：全纯函数沿闭曲线绕一圈，积分为零 —— 除非圈里藏着一个奇点。
 *
 * 第一节演「分割 → 求和 → 取极限」：把圆切成 n 段，每段用中点值乘 Δz，
 * 加出来的复数一步步逼近 2πi。第二节交给用户拖圆心与半径：
 * $1/z$ 只在围住原点时才给出 $2\pi i$，$z^2$ 则永远给 0。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { C } from '../ca-mobius/math';
import { absC, add, cplx, sub } from '../ca-mobius/math';
import {
  byKey,
  contourIntegral,
  contourPoints,
  encloses,
  fmtComplex,
  riemannPieces,
  sumPieces,
  type Contour,
  type Fn,
} from './math';

const TIMER_A = timing([4.6, 4.8, 4.6]);

/** 把点列画成折线，跳过超范围的点 */
function polyline(
  plot: Plot,
  points: readonly C[],
  color: string,
  width: number,
  dash?: string,
  limit = 6,
): void {
  const run: Array<readonly [number, number]> = [];
  for (const p of points) {
    if (Number.isFinite(p.re) && Number.isFinite(p.im) && absC(p) < limit) {
      run.push([p.re, p.im]);
    } else if (run.length >= 2) {
      plot.curve(run, { color, width, ...(dash ? { dash } : {}) });
      run.length = 0;
    } else {
      run.length = 0;
    }
  }
  if (run.length >= 2) plot.curve(run, { color, width, ...(dash ? { dash } : {}) });
}

/** 左右两栏（窄屏自动折成上下） */
function splitHost(host: HTMLElement): [HTMLElement, HTMLElement] {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexWrap = 'wrap';
  wrap.style.gap = 'var(--bm-space-3)';
  wrap.style.alignItems = 'flex-start';
  const make = (): HTMLElement => {
    const box = document.createElement('div');
    box.style.flex = '1 1 240px';
    box.style.minWidth = '0';
    wrap.append(box);
    return box;
  };
  const left = make();
  const right = make();
  host.append(wrap);
  return [left, right];
}

export function createViz() {
  // ── 第一节：分割 → 求和 → 极限 ──────────────────────────
  let plotA: Plot | null = null;
  let readSum = { node: null as ReturnType<typeof readout> | null };

  /** 第几幕决定分段数：2 → 8 → 48 */
  const segmentsAt = (index: number, local: number): number => {
    if (index === 0) return 2;
    if (index === 1) return Math.round(8 + 24 * local);
    return 48;
  };

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const fn = byKey('inv');
    const contour: Contour = { center: cplx(0), radius: 1.4 };
    plot.clear();
    plot.axes({ xLabel: 'Re z', yLabel: 'Im z', grid: false, labels: false, arrows: true });

    // 围道本身
    polyline(plot, contourPoints(contour, 160), 'var(--bm-chart-line)', 2.6);
    // 奇点
    plot.circle(0, 0, 5, { fill: 'var(--bm-bg-canvas)', stroke: 'var(--bm-status-warning)', width: 1.8 });
    plot.text(0.12, -0.26, '1/z 的奇点', {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-status-warning)',
    });

    const count = segmentsAt(index, local);
    const pieces = riemannPieces(contour, fn, count);
    const sum = sumPieces(pieces);

    // 每段：从围道点指向「贡献向量」的箭头
    const arrowFade = index === 0 ? smoothstep(0, 0.5, local) : 1;
    for (const piece of pieces) {
      const end = add(piece.from, piece.contribution);
      if (absC(piece.contribution) > 0.02) {
        plot.segment([piece.from.re, piece.from.im], [end.re, end.im], {
          color: 'var(--bm-accent)',
          width: 1.4,
          opacity: 0.75 * arrowFade,
        });
      }
    }
    // 分割点
    if (count <= 24) {
      for (const piece of pieces) {
        plot.dot(piece.from.re, piece.from.im, {
          r: 2.6,
          fill: 'var(--bm-chart-dot)',
          opacity: 0.85,
        });
      }
    }

    // 部分和的终点：从原点出发的粗箭头，长度 = |Σ|
    if (absC(sum) > 0.01) {
      plot.arrow([0, 0], [sum.re, sum.im], {
        color: 'var(--bm-chart-dot)',
        width: 2.4,
        head: 9,
        opacity: 0.9,
      });
      plot.text(sum.re * 0.5, sum.im * 0.5 + 0.18, `Σ ≈ ${fmtComplex(sum, 2)}`, {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-fg-strong)',
      });
    }

    readSum.node?.set(`${fmtComplex(sum, 3)}  (n = ${count})`);
    plot.text(-2.1, 1.9, `n = ${count}`, { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
  };

  // ── 第二节：拖围道 ─────────────────────────────────────
  let plotB: Plot | null = null;
  let dragging = false;
  let contour: Contour = { center: cplx(0), radius: 1.3 };
  let active: Fn = byKey('inv');
  const readIntegral = { node: null as ReturnType<typeof readout> | null };
  const readExpect = { node: null as ReturnType<typeof readout> | null };
  const readHolo = { node: null as ReturnType<typeof readout> | null };

  const unproject = (svg: SVGSVGElement, plot: Plot, clientX: number, clientY: number): C => {
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / (rect.width || 1)) * plot.width;
    const py = ((clientY - rect.top) / (rect.height || 1)) * plot.height;
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;
    const [top, right, bottom, left] = [22, 24, 36, 40];
    return cplx(
      x0 + ((px - left) / (plot.width - right - left)) * (x1 - x0),
      y1 - ((py - top) / (plot.height - bottom - top)) * (y1 - y0),
    );
  };

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const fn = active;
    plot.clear();
    plot.axes({ xLabel: 'Re z', yLabel: 'Im z', labels: false, arrows: true });

    polyline(plot, contourPoints(contour, 200), 'var(--bm-accent)', 2.8);
    // 奇点：1/z 的 0
    const hasPole = fn.key === 'inv';
    if (hasPole) {
      const trapped = encloses(contour, cplx(0));
      plot.circle(0, 0, 5.5, {
        fill: trapped ? 'var(--bm-status-warning)' : 'var(--bm-bg-canvas)',
        stroke: 'var(--bm-status-warning)',
        width: 1.8,
      });
      plot.text(0.14, -0.26, 'z = 0', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-status-warning)',
      });
    }

    const value = contourIntegral(contour, fn);
    readIntegral.node?.set(fmtComplex(value, 2));
    if (fn.key === 'inv') {
      readExpect.node?.set(encloses(contour, cplx(0)) ? '2πi' : '0');
      readHolo.node?.set(encloses(contour, cplx(0)) ? '圈里有奇点' : '圈内全纯');
    } else if (fn.key === 'square') {
      readExpect.node?.set('0');
      readHolo.node?.set('处处全纯');
    } else {
      readExpect.node?.set('2πi');
      readHolo.node?.set('不解析，但积分不为零');
    }
  };

  const attach = (svg: SVGSVGElement, plot: Plot): void => {
    svg.addEventListener('pointerdown', (evt) => {
      dragging = true;
      svg.setPointerCapture(evt.pointerId);
      const world = unproject(svg, plot, evt.clientX, evt.clientY);
      // 靠近圆周 → 改半径；靠近圆心 → 平移
      const dist = absC(sub(world, contour.center));
      if (Math.abs(dist - contour.radius) > 0.4) {
        contour = {
          center: cplx(
            Math.max(-1.2, Math.min(1.2, world.re)),
            Math.max(-1.2, Math.min(1.2, world.im)),
          ),
          radius: contour.radius,
        };
      } else {
        contour = { center: contour.center, radius: Math.max(0.3, Math.min(2.0, dist)) };
      }
      drawB();
    });
    svg.addEventListener('pointermove', (evt) => {
      if (!dragging) return;
      const world = unproject(svg, plot, evt.clientX, evt.clientY);
      const dist = absC(sub(world, contour.center));
      if (Math.abs(dist - contour.radius) <= 0.4) {
        contour = { center: contour.center, radius: Math.max(0.3, Math.min(2.0, dist)) };
      }
      drawB();
    });
    const stop = (evt: PointerEvent): void => {
      if (dragging) {
        try {
          svg.releasePointerCapture(evt.pointerId);
        } catch {
          /* 已释放 */
        }
      }
      dragging = false;
    };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
    svg.style.touchAction = 'none';
    svg.style.cursor = 'grab';
  };

  return lesson(
    {
      title: '绕一圈，加起来',
      intro: '沿曲线切段、每段乘上函数值再加起来 —— 这就是复积分。',
      seconds: [4.6, 4.8, 4.6],
      captions: [
        '把圆切成两段，每段用中点值乘 $\\Delta z$，和还差得远。',
        '段数加到几十段，部分和开始绕向同一个方向。',
        '切到足够细，和稳稳落在 $2\\pi i$ 上 —— 那就是 $\\oint\\dfrac{dz}{z}$。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        const [left] = splitHost(host);
        plotA = new Plot(left, {
          width: 640,
          height: 460,
          xDomain: [-2.2, 2.2],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [26, 30, 40, 44],
        });
        drawA(0);
      },
      mountPanel(host) {
        readSum.node = readout(host, { label: '部分和 Σ' });
        hint(host, '每段的贡献是 $f(\\zeta_k)\\,\\Delta z_k$，箭头画在起点上，长度就是它。');
        card(host, {
          title: '定义',
          body: '沿曲线取点、求和、取极限。参数化之后就是普通的定积分。',
          formula: '\\int_C f\\,dz=\\int_a^b f\\bigl(\\gamma(t)\\bigr)\\gamma\'(t)\\,dt',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '绕不绕得过奇点',
      intro: '拖动围道：$1/z$ 只在圈住原点时给出 $2\\pi i$，$z^2$ 则永远给零。',
      seconds: [],
      captions: ['拖动圆的边缘改半径，拖圆心平移。'],
      columns: 1,
      mountFigure(host) {
        const [left] = splitHost(host);
        plotB = new Plot(left, {
          width: 560,
          height: 460,
          xDomain: [-2.2, 2.2],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [22, 24, 36, 40],
        });
        attach(plotB.svg, plotB);
        drawB();
      },
      mountPanel(host) {
        readIntegral.node = readout(host, { label: '∮ f dz' });
        readExpect.node = readout(host, { label: '理论值' });
        readHolo.node = readout(host, { label: '圈内情况' });
        hint(host, 'Cauchy 定理：单连通域内全纯，沿任何闭曲线的积分都是 0。');
        card(host, {
          title: 'Cauchy 定理',
          body: '围道与内部全纯，积分就为 0。$1/z$ 只有在圈住 $0$ 时才例外 —— 那里有个奇点。',
          formula: '\\oint_C f\\,dz=0\\quad(f\\text{ 在 }C\\text{ 内全纯})',
        });
        slider(host, {
          label: '函数（0 = 1/z，1 = z²，2 = z̄）',
          min: 0,
          max: 2,
          step: 1,
          value: 0,
          format: (v) => (v < 0.5 ? '1/z' : v < 1.5 ? 'z²' : 'z̄'),
          onInput(value) {
            active = byKey(value < 0.5 ? 'inv' : value < 1.5 ? 'square' : 'conj');
            drawB();
          },
        });
        drawB();
      },
      update() {
        /* 无时间轴：交互驱动 */
      },
    },
  );
}
