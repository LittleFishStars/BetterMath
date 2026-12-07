/**
 * 二分与不动点迭代
 *
 * 先讲二分（3 幕，带「能动手」的步数滑杆）：区间每步减半，
 * 暖色标出被丢掉的半边，误差上界 $(b-a)/2^n$ 在读数里实时可见。
 * 再讲不动点迭代（3 幕）：把「求根」改写成「把点往曲线上投影」，
 * 蛛网图 + 可拖起点，一眼看出 $|\varphi'(x^*)|<1$ 才收敛。
 */
import { fmt, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  A0,
  B0,
  FIXED_ROOT,
  Q,
  ROOT,
  bisectSteps,
  cobweb,
  discardedHalf,
  f,
  fixedSteps,
  phi,
} from './math';

// ── 第一段：二分 ──────────────────────────────────────────
const SECONDS_1 = [3.0, 3.6, 3.2];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const X0 = A0 - 0.22;
const X1 = B0 + 0.22;
const Y0 = f(B0) * 1.06; // ≈17.6
const Y1 = f(A0) * 1.4; // ≈ -1.4（让 y=0 的区间更靠中）

// ── 第二段：不动点迭代 ────────────────────────────────────
const SECONDS_2 = [3.2, 4.0, 3.4];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

const CW_MIN = 0.3;
const CW_MAX = 1.05;
const CW_Y0 = -0.1;
const CW_Y1 = 1.1;

export function createViz() {
  // ── 二分 ──
  let plotA: Plot | null = null;
  let readStepA: ReturnType<typeof readout> | null = null;
  let readLenA: ReturnType<typeof readout> | null = null;
  let readBoundA: ReturnType<typeof readout> | null = null;
  let bisectT = 0;
  let autoBisect = 12; // 第三幕滑杆接管前的时间轴固定步数

  const drawA = (t: number): void => {
    bisectT = t;
    const plot = plotA;
    if (!plot) return;
    const idxLocal = (() => {
      for (let i = 0; i < ENDS_1.length; i += 1) {
        if (t <= ENDS_1[i] + 1e-9) {
          const start = i === 0 ? 0 : ENDS_1[i - 1];
          return { index: i, local: (t - start) / (ENDS_1[i] - start) };
        }
      }
      return { index: 2, local: 1 };
    })();
    const { index, local } = idxLocal;
    // 第一幕固定 1 步；第二幕由动画推进 1→12；第三幕滑杆接管（1..24）
    const count = index === 0 ? 1 : index === 1 ? 1 + Math.min(11, Math.floor(local * 11)) : autoBisect;
    const steps = bisectSteps(count);
    const last = steps[steps.length - 1];

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'f(x)', xTicks: 6, yTicks: 7 });

    // 曲线
    plot.curve((x) => f(x), { from: A0 - 0.08, to: B0 + 0.08, color: 'var(--bm-chart-line)', width: 3 });

    // 当前存活区间：蓝色粗线
    plot.segment([last.a, 0], [last.b, 0], { color: 'var(--bm-accent)', width: 9, opacity: 0.38 });

    // 被丢弃的半边：暖色。历史丢弃的每一半都淡着画一条，让人看见区间在收缩
    for (let i = 1; i < steps.length; i += 1) {
      const h = discardedHalf(steps, i);
      if (!h) continue;
      const isLast = i === steps.length - 1;
      plot.segment([h[0], 0], [h[1], 0], {
        color: 'var(--bm-chart-gap)',
        width: isLast ? 9 : 4,
        opacity: isLast ? 0.85 : Math.max(0.1, 0.4 - i * 0.03),
      });
    }

    // 中点
    plot.dot(last.mid, 0, { r: 4.4, fill: 'var(--bm-chart-dot)' });
    // 根
    plot.dot(ROOT, 0, { r: 3.6, fill: 'var(--bm-accent)' });

    // 误差（暖色）：中点与根之间的一段
    plot.segment([last.mid, f(A0) * 1.1], [ROOT, f(A0) * 1.1], {
      color: 'var(--bm-chart-gap)',
      width: 5,
      opacity: 0.9,
    });

    readStepA?.set(String(count));
    readLenA?.set(fmt(last.len, 4));
    readBoundA?.set(last.bound.toExponential(1));
  };

  // ── 不动点迭代 ──
  let plotB: Plot | null = null;
  let readX0B: ReturnType<typeof readout> | null = null;
  let readErrB: ReturnType<typeof readout> | null = null;
  let readQbB: ReturnType<typeof readout> | null = null;
  let cobT = 0;
  let cobX0 = 1.0; // 用户可拖的起点

  const drawB = (t: number): void => {
    cobT = t;
    const plot = plotB;
    if (!plot) return;
    const idxLocal = (() => {
      for (let i = 0; i < ENDS_2.length; i += 1) {
        if (t <= ENDS_2[i] + 1e-9) {
          const start = i === 0 ? 0 : ENDS_2[i - 1];
          return { index: i, local: (t - start) / (ENDS_2[i] - start) };
        }
      }
      return { index: 2, local: 1 };
    })();
    const { index, local } = idxLocal;
    // 第一幕只画 2 圈；第二幕动画推进到 8；第三幕固定画满 12 圈
    const count = index === 0 ? 2 : index === 1 ? 2 + Math.min(6, Math.floor(local * 6)) : 12;
    const { xs, segs } = cobweb(cobX0, count);
    const shown = segs.slice(0, count * 2);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', xTicks: 6, yTicks: 6 });

    // 曲线 y = cos(x)
    plot.curve((x) => phi(x), { from: CW_MIN, to: CW_MAX, color: 'var(--bm-chart-line)', width: 3 });
    // 对角线 y = x
    plot.curve((x) => x, { from: CW_MIN, to: CW_MAX, color: 'var(--bm-chart-axis)', width: 1.6, dash: '5 5' });
    // 不动点：曲线与对角线交点
    plot.dot(FIXED_ROOT, FIXED_ROOT, { r: 4.2, fill: 'var(--bm-accent)' });

    // 蛛网折线
    shown.forEach((seg, i) => {
      const alpha = 0.2 + 0.8 * (i / Math.max(1, shown.length - 1));
      plot.segment(seg.from, seg.to, { color: 'var(--bm-chart-fill)', width: 2.4, opacity: alpha });
    });

    // 起点在 x 轴上的落点
    plot.dot(xs[0], 0, { r: 3.6, fill: 'var(--bm-chart-dot)' });
    // 最新一点
    const latest = xs[xs.length - 1];
    plot.dot(latest, phi(latest), { r: 4.6, fill: 'var(--bm-chart-dot)' });

    const steps = fixedSteps(cobX0, count);
    readX0B?.set(fmt(cobX0, 2));
    readErrB?.set(steps[steps.length - 1].err.toExponential(1));
    readQbB?.set(fmt(Math.abs(Q), 4));
  };

  return lesson(
    {
      title: '二分：每次丢掉一半',
      intro: '先给一个「保证对、但走得慢」的办法：把夹着根的那段区间，一刀一刀砍短。',
      seconds: SECONDS_1,
      captions: [
        '$[2,3]$ 里 $f(2)<0<f(3)$，根一定藏在中间。',
        '取中点看 $f(m)$ 的符号，把不含根的那一半丢掉 —— 区间长每次减半。',
        '拖滑杆：步数越密，误差上界 $(b-a)/2^n$ 越小，但每步只减一半。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 430,
          xDomain: [X0, X1],
          yDomain: [Y1, Y0],
          padding: [26, 32, 52, 56],
          tickCount: 6,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '二分法',
          body: '中点的 $f(m)$ 与 $f(a)$ 异号就取左半，否则右半 —— 每步区间严格减半。',
          formula: '\\text{误差上界} = \\dfrac{b-a}{2^{n}}',
        });
        readStepA = readout(host, { label: '当前步数', value: '1' });
        readLenA = readout(host, { label: '区间长', value: '1' });
        readBoundA = readout(host, { label: '误差上界', value: '5e-1' });
        slider(host, {
          label: '迭代步数 n',
          min: 1,
          max: 24,
          step: 1,
          value: 12,
          format: (v) => `n=${v}`,
          onInput(value) {
            autoBisect = value;
            drawA(bisectT);
          },
        });
        hint(host, '暖色横条是被丢掉的一半，蓝色粗线是还没丢完的存活区间。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '不动点：把点往曲线上投影',
      intro: '换个角度：求根 $f(x)=0$ 可改写成找 $x=\\varphi(x)$，让 $x$ 自己撞上自己。',
      seconds: SECONDS_2,
      captions: [
        '从 $(x_0,x_0)$ 出发，水平碰到曲线、竖直落回对角线 —— 张成一张蛛网。',
        '蛛网一圈圈往里收，停在 $y=\\varphi(x)$ 与 $y=x$ 的交点 $x^*$。',
        '收敛看 $|\\varphi\'(x^*)|=|-\\sin x^*|\\approx0.67<1$：误差每轮约乘 $0.67$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 430,
          xDomain: [CW_MIN, CW_MAX],
          yDomain: [CW_Y0, CW_Y1],
          padding: [26, 32, 52, 56],
          tickCount: 6,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: '不动点迭代',
          body: '$x_{n+1}=\\varphi(x_n)$。蛛网在 $\\varphi\'$ 与斜率 $1$ 的对角线之间：越平坦越收得住。',
          formula: '|\\varphi\'(x^*)|<1 \\Rightarrow x_n\\to x^*',
        });
        slider(host, {
          label: '起点 x₀',
          min: 0.4,
          max: 1.0,
          step: 0.05,
          value: cobX0,
          format: (v) => v.toFixed(2),
          onInput(value) {
            cobX0 = value;
            drawB(cobT);
          },
        });
        readX0B = readout(host, { label: '起点', value: '1.00' });
        readQbB = readout(host, { label: '|φ′(x*)|', value: '0.674' });
        readErrB = readout(host, { label: '当前误差', value: '—' });
        hint(host, '把起点来回拖：只要 $|\\varphi\'(x^*)|<1$，蛛网就往 $x^*$ 收。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}