/**
 * 单调有界与收敛性质
 *
 * 一句话：数列只要单调、又有界，就必然收敛 —— 而且极限就顶在那条界上，
 * 不必事先知道极限是多少。
 *
 * 第一节：x₁ = 1，x_{n+1} = √(2+x_n)，蛛网图一步步爬向交点；
 * 第二节：换一个起点 x₁，看它从上方还是下方靠近同一个 2。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { LIMIT, cobweb, iterations, step, trim, type Point2 } from './math';

const SECONDS = [3.0, 4.2, 4.4, 3.8];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const STEPS = 12;
/**
 * 蛛网图必须等比例（否则「竖直打到曲线、横着走到对角线」会走形），
 * 而舞台给图的宽度约 900px、高度只有约 500px —— 所以用左右大留白把
 * 绘图区挤成正方形，宽高比再扁一点才不会顶出页面。
 */
const WIDTH = 760;
const HEIGHT = 450;
const DOMAIN = [0, 3] as const;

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
    'font-size': options.size ?? 14,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

function newPlot(host: HTMLElement): Plot {
  return new Plot(host, {
    width: WIDTH,
    height: HEIGHT,
    xDomain: DOMAIN,
    yDomain: DOMAIN,
    equal: true,
    padding: [22, 152, 22, 152],
  });
}

/** 曲线 y = √(2+x) 与对角线，两节的底板 */
function drawFrame(plot: Plot): void {
  const [x0, x1] = plot.xRange;
  plot.axes({ grid: true, xLabel: 'xₙ', yLabel: 'xₙ₊₁' });

  plot.curve(
    (x: number) => step(x),
    {
      from: x0,
      to: x1,
      steps: 200,
      color: 'var(--bm-chart-line)',
      width: 2.8,
    },
  );
  plot.segment([x0, x0], [x1, x1], {
    color: 'var(--bm-chart-outline)',
    width: 1.6,
    dash: '6 5',
  });
  label(plot, 0.4, 2.16, 'y = √(2 + x)', {
    size: 14,
    anchor: 'start',
    color: 'var(--bm-chart-line)',
    weight: 600,
  });
  label(plot, 2.52, 2.78, 'y = x', {
    size: 14,
    anchor: 'start',
    color: 'var(--bm-fg-muted)',
  });
}

function drawCobweb(plot: Plot, points: readonly Point2[], color: string, width = 2.2): void {
  if (points.length < 2) return;
  plot.curve(points, { color, width });
}

export function createViz() {
  // ── 第一节：从 x₁ = 1 爬上去 ───────────────────────────────
  let plotA: Plot | null = null;
  let readX: ReturnType<typeof readout> | null = null;
  let readGap: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS);

    // 阶梯的展开比例：第一幕走两轮，第二幕走完剩下的
    const progress =
      index === 0
        ? 0.02 + 0.16 * smoothstep(0.1, 0.95, local)
        : index === 1
          ? 0.18 + 0.82 * smoothstep(0.02, 0.95, local)
          : 1;

    const boundIn = index === 2 ? smoothstep(0.05, 0.4, local) : index >= 3 ? 1 : 0;
    const limitIn = index === 3 ? smoothstep(0.12, 0.5, local) : 0;
    const points = trim(cobweb(1, STEPS), progress);

    plot.clear();
    drawFrame(plot);

    // 上界 2：每一格都停在它左边
    if (boundIn > 0.01) {
      plot.segment([LIMIT, 0], [LIMIT, LIMIT], {
        color: 'var(--bm-chart-tick)',
        width: 1.6,
        dash: '5 5',
        opacity: boundIn,
      });
      label(plot, LIMIT - 0.06, 0.28, '上界 2', {
        size: 14,
        anchor: 'end',
        color: 'var(--bm-fg-strong)',
        weight: 600,
        opacity: boundIn,
      });
    }

    drawCobweb(plot, points, 'var(--bm-accent)');

    // 起点与当前所在
    plot.dot(1, 0, { r: 4.5, fill: 'var(--bm-chart-dot)' });
    label(plot, 1.14, 0.1, 'x₁', {
      size: 12,
      anchor: 'start',
      color: 'var(--bm-fg-muted)',
    });
    const last = points[points.length - 1];
    if (last) {
      plot.dot(last[0], last[1], { r: 5, fill: 'var(--bm-chart-dot)' });
    }

    // 交点：极限就是它
    if (limitIn > 0.01) {
      plot.dot(LIMIT, LIMIT, { r: 7, fill: 'var(--bm-chart-dot)', opacity: limitIn });
      plot.circle(LIMIT, LIMIT, 13, {
        stroke: 'var(--bm-chart-outline)',
        width: 1.6,
        opacity: limitIn,
      });
      label(plot, LIMIT - 0.14, LIMIT + 0.22, 'L = 2', {
        size: 14,
        anchor: 'end',
        color: 'var(--bm-accent)',
        weight: 600,
        opacity: limitIn,
      });
    }

    // 读数：图形、读数、动画同源 —— 都从同一个 progress 推
    const k = Math.min(STEPS, Math.floor(progress * STEPS));
    const value = iterations(1, STEPS + 1)[k] ?? 1;
    readX?.set(fmt(value, 2));
    readGap?.set(fmt(LIMIT - value, 2));
  };

  // ── 第二节：换个起点 ───────────────────────────────────────
  let plotB: Plot | null = null;
  let start = 1;
  let readStart: ReturnType<typeof readout> | null = null;
  let readAfter: ReturnType<typeof readout> | null = null;
  let readDir: ReturnType<typeof readout> | null = null;

  const drawStart = (): void => {
    const plot = plotB;
    if (!plot) return;
    const series = iterations(start, STEPS + 1);
    const fifth = series[4] ?? start;

    plot.clear();
    drawFrame(plot);

    plot.segment([LIMIT, 0], [LIMIT, LIMIT], {
      color: 'var(--bm-chart-tick)',
      width: 1.6,
      dash: '5 5',
    });
    label(plot, LIMIT + 0.08, 0.3, '2', {
      size: 14,
      anchor: 'start',
      color: 'var(--bm-fg-muted)',
    });

    drawCobweb(plot, cobweb(start, STEPS), 'var(--bm-accent)');
    plot.dot(start, 0, { r: 5, fill: 'var(--bm-chart-dot)' });
    plot.dot(LIMIT, LIMIT, { r: 6, fill: 'var(--bm-chart-dot)' });

    readStart?.set(fmt(start, 2));
    readAfter?.set(fmt(fifth, 4));
    readDir?.set(start < LIMIT ? '递增（从下方贴近）' : start > LIMIT ? '递减（从上方贴近）' : '已经在 2 上');
  };

  return lesson(
    {
      title: '一格一格爬向 2',
      intro: '每一格都比上一格高一点、又总差一点 —— 这样的数列会怎样？',
      seconds: SECONDS,
      captions: [
        '从 $x_1=1$ 出发：竖着打到曲线上，横着回到对角线，就是一次迭代。',
        '阶梯越迈越小，绕着交点 $(2,2)$ 打转，却永远踩不到它。',
        '因为 $x_n<2$ 时 $x_{n+1}=\\sqrt{2+x_n}<2$：所有项都被 2 压住，而且越爬越高。',
        '单调有界必收敛。设极限 $L$，则 $L=\\sqrt{2+L}$，解得 $L=2$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = newPlot(host);
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '单调有界定理',
          body: '先证明极限存在，再去求它 —— 顺序不能反过来。',
          formula: 'x_n\\uparrow,\\ x_n\\le M\\ \\Rightarrow\\ x_n\\to L=\\sup\\{x_n\\}\\le M',
        });
        readX = readout(host, { label: '当前 xₙ', value: '1' });
        readGap = readout(host, { label: '离 2 还差', value: '1' });
        hint(host, '拖进度条，看阶梯一格一格贴近上界 2。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '换个起点试试',
      captions: ['换个起点重画蛛网：无论从下方还是上方出发，阶梯都收向同一个 $L=2$。'],
      columns: 1,
      mountFigure(host) {
        plotB = newPlot(host);
        drawStart();
      },
      mountPanel(host) {
        slider(host, {
          label: '起点 x₁',
          min: 0.2,
          max: 2.9,
          step: 0.05,
          value: start,
          format: (v) => v.toFixed(2),
          onInput(value) {
            start = value;
            drawStart();
          },
        });
        readStart = readout(host, { label: '起点 x₁', value: fmt(start, 2) });
        readAfter = readout(host, { label: 'x₅（≈）', value: fmt(iterations(start, 5)[4] ?? start, 2) });
        readDir = readout(host, { label: '单调方向', value: start < LIMIT ? '递增' : '递减' });
        hint(host, '把起点拖到 2 以上：数列改成单调递减 —— 定理的镜像版本照样成立。');
        drawStart();
      },
      update() {
        drawStart();
      },
    },
  );
}