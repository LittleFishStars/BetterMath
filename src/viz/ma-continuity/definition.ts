/**
 * 连续与间断点分类
 *
 * 一、四种断点并排看：拖探针靠近断点，读左右极限。
 * 二、连续 = 极限存在且等于函数值；可去间断补一点就连续。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el, h } from '../svg';
import type { VizContext, VizDefinition } from '../types';
import { GAPS, X0, gapValue, sampleGap, type GapKind } from './math';

/** 第二节的三幕秒数；幕边界由它自动推 */
const SECONDS_B = [3.0, 3.6, 3.0];
const ENDS_B = timing(SECONDS_B).ends;

function pathFrom(plot: Plot, points: Array<[number, number | null]>, breakAt: (x: number) => boolean, clip: [number, number]): string {
  const parts: string[] = [];
  let open = false;
  for (const [x, y] of points) {
    if (y === null || !Number.isFinite(y) || y < clip[0] || y > clip[1] || breakAt(x)) {
      open = false;
      continue;
    }
    parts.push(`${open ? 'L' : 'M'}${plot.sx(x).toFixed(2)},${plot.sy(y).toFixed(2)}`);
    open = true;
  }
  return parts.join(' ');
}

export function createViz(): VizDefinition {
  let kind: GapKind = 'removable';
  let probe = 0.4;
  let plotA: Plot | null = null;
  let outLeft: ReturnType<typeof readout> | null = null;
  let outRight: ReturnType<typeof readout> | null = null;
  let outProbe: ReturnType<typeof readout> | null = null;
  let noteEl: HTMLElement | null = null;
  const buttons: HTMLButtonElement[] = [];

  const drawA = (): void => {
    const plot = plotA;
    if (!plot) return;
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: true });

    const info = GAPS.find((item) => item.kind === kind) ?? GAPS[0];
    const points = sampleGap(kind, -0.4, 2.4, 720);
    const breakAt = (x: number): boolean =>
      (kind === 'jump' && Math.abs(x - X0) < 1e-9) ||
      (kind === 'removable' && Math.abs(x - X0) < 1e-9) ||
      (kind === 'infinite' && Math.abs(x - X0) < 1e-6);
    const layer = plot.layer();
    layer.append(
      el('path', {
        d: pathFrom(plot, points, breakAt, [-2.4, 4.4]),
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2.8,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );

    const dot = (x: number, y: number, filled: boolean): void => {
      layer.append(
        el('circle', {
          cx: plot.sx(x),
          cy: plot.sy(y),
          r: 4.6,
          fill: filled ? 'var(--bm-chart-dot)' : 'var(--bm-bg-canvas)',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 1.6,
        }),
      );
    };

    if (kind === 'removable') {
      dot(X0, 2, false);
      dot(X0, 3, true);
      plot.text(X0 + 0.1, 3.1, 'f(1)=3', { anchor: 'start', size: 12 });
    } else if (kind === 'jump') {
      dot(X0, 1, false);
      dot(X0, 2, true);
      plot.text(X0 + 0.1, 1.1, '左极限 1', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
      plot.text(X0 + 0.1, 2.1, '右极限 2', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    } else {
      plot.segment([X0, -2.4], [X0, 4.4], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        dash: '5 5',
      });
      plot.text(X0 + 0.08, 3.5, kind === 'infinite' ? '＋∞' : '振荡', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 探针
    const y = gapValue(kind, probe);
    layer.append(
      el('line', {
        x1: plot.sx(probe),
        y1: plot.sy(-2.4),
        x2: plot.sx(probe),
        y2: plot.sy(4.4),
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1,
        'stroke-dasharray': '3 4',
      }),
    );
    if (y !== null && y >= -2.4 && y <= 4.4) {
      layer.append(el('circle', { cx: plot.sx(probe), cy: plot.sy(y), r: 4.5, fill: 'var(--bm-chart-dot)' }));
    }

    outLeft?.set(info.left);
    outRight?.set(info.right);
    outProbe?.set(y === null ? '无定义' : y.toFixed(2));
    if (noteEl) noteEl.textContent = '把探针拖到 x=1 附近，对比左右两个读数。';
    buttons.forEach((button) => {
      const active = button.dataset.kind === kind;
      button.classList.toggle('is-on', active);
      button.setAttribute('aria-pressed', String(active));
    });
  };

  // ── 第二节：连续的定义 ──
  let plotB: Plot | null = null;
  let outL2: ReturnType<typeof readout> | null = null;
  let outR2: ReturnType<typeof readout> | null = null;
  let outV2: ReturnType<typeof readout> | null = null;
  let overlay: HTMLElement | null = null;
  let svgB: SVGSVGElement | null = null;
  let ctxRef: VizContext | null = null;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: true });

    const g = (x: number): number => (x * x) / 2 + 0.5;
    plot.curve(g, { from: -0.4, to: 2.4, width: 2.8 });

    // 幕边界从段秒数自动推，不写死 0.42 / 0.78
    const { index, local } = phaseOf(t, ENDS_B);
    const phase = index;
    const px = phase === 0 ? 0.05 + 0.9 * smoothstep(0, 1, local) : 2.35 - 1.45 * smoothstep(0, 1, local);

    if (phase >= 1) {
      plot.circle(X0, 1, 6, { fill: 'var(--bm-bg-canvas)', stroke: 'var(--bm-chart-line)', width: 1.8 });
      plot.dot(X0, 2.2, { r: 5, fill: 'var(--bm-chart-dot)' });
      plot.segment([X0, 1], [X0, 2.2], {
        color: 'var(--bm-status-warning)',
        width: 1.4,
        dash: '3 3',
      });
    }

    const py = g(px);
    plot.dot(px, py, { r: 5, fill: 'var(--bm-accent)' });
    if (phase >= 1) {
      plot.segment([px, py], [px, 1], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        dash: '3 4',
      });
    }

    outL2?.set('1');
    outR2?.set('1');
    outV2?.set(phase >= 1 ? '2.2' : '1');

    const conclude = phase === 2;
    if (overlay) {
      overlay.style.opacity = conclude ? '1' : '0';
      overlay.style.visibility = conclude ? 'visible' : 'hidden';
    }
    if (svgB) svgB.style.opacity = conclude ? '0.2' : '1';
    ctxRef?.setPanelColumns(conclude ? 0 : 1);
  };

  return lesson(
    {
      title: '一、四类间断，差在哪',
      intro: '换成四种断点，再拖探针从两边逼近，看左右极限是不是同一个数。',
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [-0.4, 2.4],
          yDomain: [-2.4, 4.4],
        });
        drawA();
      },
      mountPanel(host) {
        const row = h('div', {});
        row.style.display = 'flex';
        row.style.flexWrap = 'wrap';
        row.style.gap = '6px';
        for (const info of GAPS) {
          const button = h('button', { class: 'kit-toggle', type: 'button' });
          button.textContent = info.name;
          button.dataset.kind = info.kind;
          button.setAttribute('aria-pressed', 'false');
          button.addEventListener('click', () => {
            kind = info.kind;
            drawA();
          });
          buttons.push(button);
          row.append(button);
        }
        host.append(row);

        slider(host, {
          label: '探针位置 x',
          min: -0.3,
          max: 2.3,
          step: 0.005,
          value: probe,
          format: (v) => v.toFixed(3),
          onInput: (value) => {
            probe = value;
            drawA();
          },
        });
        outLeft = readout(host, { label: '左极限' });
        outRight = readout(host, { label: '右极限' });
        outProbe = readout(host, { label: '探针处 f(x)' });
        noteEl = h('p', { class: 'kit-hint' });
        host.append(noteEl);
        drawA();
      },
      update() {
        // 无时间轴：按钮与滑杆驱动
      },
      captions: ['四种间断并排看：断在 $x=1$ 处，差别只在左右极限。'],
    },
    {
      title: '二、连续要求极限等于函数值',
      intro: '笔尖沿曲线滑到 c：连续时落点正好是 f(c)，可去间断时却落在一个被改高的点上。',
      seconds: SECONDS_B,
      captions: [
        '连续：$x\\to c$ 时 $f(x)\\to f(c)$，笔尖不用抬起来。',
        '可去间断：把被抬高的这一个点改回去，断点就消失。',
        '两类之分：左右极限都在 = 第一类；至少一侧不存在 = 第二类。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [-0.4, 2.4],
          yDomain: [-0.2, 3.2],
        });
        svgB = plotB.svg;

        overlay = h('div', { class: 'kit-overlay' });
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        host.append(overlay);
        const cards = [
          ['连续', '极限存在，并且等于这一点的函数值'],
          ['第一类间断', '左右极限都存在：可去、跳跃'],
          ['第二类间断', '至少一侧极限不存在：无穷、振荡'],
        ];
        for (const [title, body] of cards) {
          const item = h('div', { class: 'kit-card' });
          const head = h('h3', { class: 'kit-card__title' });
          head.textContent = title;
          const text = h('p', { class: 'kit-card__body' });
          text.innerHTML = body;
          item.append(head, text);
          overlay.append(item);
        }
        drawB(0);
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        outL2 = readout(host, { label: '左极限' });
        outR2 = readout(host, { label: '右极限' });
        outV2 = readout(host, { label: 'f(c)' });
        hint(host, '$c=1$ 处：看空心点（极限）与实心点（函数值）分开。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
