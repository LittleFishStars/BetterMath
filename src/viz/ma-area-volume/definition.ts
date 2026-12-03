/**
 * 面积与旋转体体积
 *
 * 一句话：把旋转体切成一片片薄圆盘，体积就是这些圆盘底面积的和；换成竖着切，就是壳层法。
 *
 * 第一节（4 幕）：
 *   ① 曲线在轴上方，绕轴转一圈扫出一个旋转体（图上画它的剖面：上下对称两块）；
 *   ② 切成 6 片，每片按圆盘算（台阶高度取右端点）：体积偏低；
 *   ③ 片数加到 24，台阶贴住曲线，暖色那块「多算/少算」的缝迅速变窄；
 *   ④ 片数趋于无穷：V = π∫ f² dx。
 *
 * 第二节（3 幕）：竖着切 —— 一条竖条转一圈成一个薄圆柱壳，剪开摊平就是一块长 2πx、高 f(x) 的板。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { A, B, SHELL_VOLUME, VOLUME, diskRelError, diskVolume, f, stepHeight } from './math';

const SECONDS = [3.0, 3.4, 4.2, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const WIDTH = 760;
const H_MAIN = 330;
const H_SHELL = 236;

const X_DOMAIN = [-0.2, 3.3] as const;
const Y_DOMAIN = [-1.75, 1.75] as const;

interface LabelOptions {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

function label(plot: Plot, x: number, y: number, text: string, options: LabelOptions = {}): void {
  const node = el('text', {
    x: plot.sx(x),
    y: plot.sy(y),
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 15,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

/** 这一帧分成几片：6 → 24，最后一幕定在 24 */
function slicesAt(t: number): { index: number; local: number; n: number } {
  const { index, local } = phaseOf(t, ENDS);
  if (index <= 1) return { index, local, n: 6 };
  if (index === 2) return { index, local, n: Math.round(lerp(6, 24, smoothstep(0.05, 0.95, local))) };
  return { index, local, n: 24 };
}

export function createViz() {
  let plotMain: Plot | null = null;
  let readN: ReturnType<typeof readout> | null = null;
  let readDisk: ReturnType<typeof readout> | null = null;
  let readErr: ReturnType<typeof readout> | null = null;

  // ── 第一节：圆盘法 ────────────────────────────────────────
  const drawMain = (t: number): void => {
    const plot = plotMain;
    if (!plot) return;
    const { index, local, n } = slicesAt(t);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'r' });

    // 旋转体的剖面：上半是母线，下半是镜像
    const rotateIn = index === 0 ? smoothstep(0.15, 0.75, local) : 1;
    plot.area((x) => f(x), { from: A, to: B, baseline: 0, fill: 'var(--bm-chart-area)', opacity: rotateIn });
    plot.area((x) => -f(x), { from: A, to: B, baseline: 0, fill: 'var(--bm-chart-area)', opacity: rotateIn });
    plot.curve((x) => -f(x), {
      from: A,
      to: B,
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '6 5',
      opacity: rotateIn,
    });
    plot.curve((x) => f(x), { from: A, to: B, color: 'var(--bm-chart-line)', width: 3 });

    // 圆盘：每片是一个高为 2·hᵢ、宽为 Δx 的矩形（剖面），体积 πhᵢ²Δx
    const sliceIn = index === 0 ? smoothstep(0.6, 0.95, local) : 1;
    if (sliceIn > 0.01) {
      const dx = (B - A) / n;
      for (let i = 0; i < n; i += 1) {
        const h = stepHeight(i, n);
        const x0 = A + i * dx;
        plot.rect(x0, -h, dx, 2 * h, {
          fill: 'var(--bm-chart-fill)',
          opacity: 0.3 * sliceIn,
          rx: 0,
        });
        // 暖色：台阶与曲线的差（多算或少算的部分），上下各一块
        if (n <= 24) {
          plot.area((x) => f(x), {
            from: x0,
            to: x0 + dx,
            baseline: h,
            fill: 'var(--bm-chart-gap)',
            opacity: 0.4 * sliceIn,
          });
          plot.area((x) => -f(x), {
            from: x0,
            to: x0 + dx,
            baseline: -h,
            fill: 'var(--bm-chart-gap)',
            opacity: 0.4 * sliceIn,
          });
        }
      }
      label(plot, A + dx / 2, -f(A) - 0.22, 'Δx', { size: 13, color: 'var(--bm-fg-muted)', opacity: sliceIn });
      label(plot, B - 0.02, 1.55, `切成 ${n} 片`, {
        size: 15,
        anchor: 'end',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: sliceIn,
      });
    }

    // 第四幕：结论式
    const outIn = index === 3 ? smoothstep(0.35, 0.75, local) : 0;
    if (outIn > 0.01) {
      plot.textAt(WIDTH - 34, 30, `V = π∫ f² dx = ${fmt(VOLUME, 3)}`, {
        anchor: 'end',
        size: 15,
        color: 'var(--bm-accent)',
      });
    }

    readN?.set(String(n));
    readDisk?.set(fmt(diskVolume(n), 3));
    readErr?.set(`${fmt(diskRelError(n) * 100, 2)}%`);
  };

  // ── 第二节：壳层法 ────────────────────────────────────────
  let shellX = 0.6;
  let plotShell: Plot | null = null;
  let readShellX: ReturnType<typeof readout> | null = null;
  let readShellLen: ReturnType<typeof readout> | null = null;

  const drawShell = (): void => {
    const plot = plotShell;
    if (!plot) return;
    const x = shellX;
    const circumference = 2 * Math.PI * x;

    plot.clear();
    plot.axes({ grid: false, xLabel: '展开后的长度', yLabel: '高' });

    // 摊平的壳：长 2πx、高 f(x)、厚 dx
    plot.rect(0, 0, circumference, f(x), {
      fill: 'var(--bm-chart-fill)',
      opacity: 0.32,
      rx: 0,
    });
    plot.curve(
      [
        [0, 0],
        [circumference, 0],
        [circumference, f(x)],
        [0, f(x)],
      ],
      { color: 'var(--bm-chart-outline)', width: 1.6, dash: '6 5' },
    );
    plot.segment([0, f(x)], [circumference, f(x)], { color: 'var(--bm-chart-line)', width: 2.6 });
    label(plot, circumference / 2, f(x) / 2, `长 = 2πx = ${fmt(circumference, 2)}`, {
      size: 15,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
    label(plot, 0.15, f(x) + 0.1, `高 = f(x) = ${fmt(f(x), 2)}`, {
      size: 14,
      anchor: 'start',
      color: 'var(--bm-fg-muted)',
    });
    plot.textAt(WIDTH - 34, 30, `V = 2π∫ x·f dx = ${fmt(SHELL_VOLUME, 3)}`, {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-accent)',
    });

    readShellX?.set(fmt(x, 2));
    readShellLen?.set(fmt(circumference, 3));
  };

  return lesson(
    {
      title: '薄片累成旋转体',
      intro: '一条曲线绕轴转一圈，扫出的体积怎么算？先把它切成一摞圆盘。',
      seconds: SECONDS,
      captions: [
        '曲线绕轴转一圈，扫出一个旋转体 —— 图上画的是它的剖面。',
        '切成 6 片，每片当作圆盘：台阶比曲线矮，体积会偏小。',
        '片数加到 24，台阶贴住曲线，暖色那两块缝迅速变窄。',
        '片数趋于无穷：$V=\\pi\\int_a^b f^2\\,dx$。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotMain = new Plot(host, {
          width: WIDTH,
          height: H_MAIN,
          xDomain: X_DOMAIN,
          yDomain: Y_DOMAIN,
          padding: [26, 30, 42, 56],
          tickCount: 5,
        });
        drawMain(0);
      },
      mountPanel(host) {
        card(host, {
          title: '圆盘法',
          body: '第 $i$ 片是一个薄圆柱，体积 $\\pi f(x_i)^2\\Delta x$，全部加起来再让 $\\Delta x\\to 0$。',
          formula: 'V=\\pi\\int_a^b f(x)^2\\,\\mathrm{d}x',
        });
        readN = readout(host, { label: '片数 n', value: '6' });
        readDisk = readout(host, { label: '圆盘体积 Vₙ', value: '—' });
        readErr = readout(host, { label: '与精确值相差', value: '—' });
        hint(host, '台阶取的是右端点的高度，所以片数少时体积偏小 —— 暖色缝就是差的来源。');
        drawMain(0);
      },
      update(t) {
        drawMain(t);
      },
    },
    {
      title: '竖着切：壳层法',
      captions: ['竖条转一圈成一个薄壳，剪开摊平：长 $2\\pi x$、高 $f(x)$、厚 $dx$。'],
      columns: 1,
      mountFigure(host) {
        plotShell = new Plot(host, {
          width: WIDTH,
          height: H_SHELL,
          xDomain: [0, 20.5],
          yDomain: [0, 1.9],
          padding: [26, 30, 42, 56],
          tickCount: 5,
        });
        drawShell();
      },
      mountPanel(host) {
        card(host, {
          title: '壳层法',
          body: '绕 $y$ 轴转时，竖着切更好算：每片壳展开成一块板，体积 $2\\pi x\\,f(x)\\,\\mathrm{d}x$。',
          formula: 'V=2\\pi\\int_a^b x\\,f(x)\\,\\mathrm{d}x',
        });
        slider(host, {
          label: '薄壳所在的 x',
          min: 0.2,
          max: 2.9,
          step: 0.01,
          value: shellX,
          format: (v) => v.toFixed(2),
          onInput(value) {
            shellX = value;
            drawShell();
          },
        });
        readShellX = readout(host, { label: '薄壳所在的 x', value: fmt(0.6, 2) });
        readShellLen = readout(host, { label: '展开后的长 2πx', value: fmt(2 * Math.PI * 0.6, 3) });
        hint(host, '同一条母线，绕 $x$ 轴用圆盘、绕 $y$ 轴用壳层 —— 选切口比硬算重要。');
        drawShell();
      },
    },
  );
}