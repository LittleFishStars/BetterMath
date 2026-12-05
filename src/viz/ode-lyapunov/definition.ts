/**
 * Lyapunov 与极限环
 *
 * 一句话：稳定不稳定不必解方程 —— 找一个「能量」，看它沿轨道是总在下降、
 * 还是会在某个环上反转；一旦反转，轨道就被夹到一条闭合曲线上（极限环）。
 *
 * 第一节：Lyapunov 函数。V = x² + y²，V' = ∇V·f。
 *         场取 x' = −x + k y²，y' = −x³ − y：k 小的时候整片区域 V' < 0，
 *         k 调大以后远处翻出 V' > 0 的暖色块 —— 判据只在「原点附近的邻域」里成立。
 * 第二节：Van der Pol。V = (x'² + x²)/2，V' = μ(1 − x²)x'²，
 *         符号只看 |x| 与 1 的大小；两头夹出同一个极限环，画面上能看见收敛。
 */
import { clamp01, easeInOutCubic, fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  energy,
  energyRate,
  exampleFieldK,
  exampleVdot,
  trajectory,
  vanderPol,
  type Vec,
} from './math';

const W = 720;
const H = 470;
const PAD: readonly [number, number, number, number] = [26, 30, 46, 54];

/* ─────────────────────── 第一节：Lyapunov 函数 ─────────────────────── */

const TIMER_A = timing([3.0, 5.2, 3.0]);
const ENDS_A = TIMER_A.ends;

const V_SPAN = 3;

export function createViz() {
  let plotA: Plot | null = null;
  let k = 1.6;
  let lastA = 0;
  let kRead: ReturnType<typeof readout> | null = null;
  let vRead: ReturnType<typeof readout> | null = null;
  let vdotRead: ReturnType<typeof readout> | null = null;

  /** 沿 x 轴方向的试探轨迹（从 (2.6, 0) 出发）—— 第二幕里会被画出来 */
  const probeTraj = (kk: number): Vec[] =>
    trajectory((p) => exampleFieldK(p, kk), [2.4, 0.15], 3.2, 160);

  const drawA = (t: number): void => {
    if (!plotA) return;
    const { index, local } = phaseOf(t, ENDS_A);
    // 第二幕让 k 从 0 缓慢长到 2.2，第三幕停在滑杆值
    // 第一幕固定用 k=0.6（V′ 全域负），第二幕扫到 2.2，第三幕交给滑杆
    const kNow = index === 0 ? 0.6 : index === 1 ? 0.6 + 1.6 * easeInOutCubic(clamp01(local)) : k;

    plotA.clear();
    plotA.axes({ xLabel: 'x', yLabel: 'y', grid: true, xTicks: 4, yTicks: 4 });

    // V' 的符号地图：暖色只表达「V 在增加」这一件事
    const cells = 26;
    for (let i = 0; i < cells; i += 1) {
      for (let j = 0; j < cells; j += 1) {
        const x = -V_SPAN + (2 * V_SPAN * (i + 0.5)) / cells;
        const y = -V_SPAN + (2 * V_SPAN * (j + 0.5)) / cells;
        const r = exampleVdot([x, y], kNow);
        if (r <= 1e-6) continue;
        const size = (2 * V_SPAN) / cells;
        plotA.rect(x - size / 2, y - size / 2, size, size, {
          fill: 'var(--bm-chart-gap)',
          opacity: Math.min(0.5, 0.12 + r * 0.3),
          rx: 1.5,
        });
      }
    }

    // V 的等值线：几个同心圆
    for (const r of [0.6, 1.2, 1.8, 2.4]) {
      plotA.circle(0, 0, Math.abs(plotA.sx(r) - plotA.sx(0)), {
        stroke: 'var(--bm-chart-outline)',
        width: 1,
        dash: '3 6',
        opacity: 0.6,
      });
    }

    // 一条试探轨道：从 (2.4, 0.15) 出发
    const traj = probeTraj(kNow);
    const reveal = index === 0 ? easeInOutCubic(clamp01(local)) : 1;
    const cut = Math.max(2, Math.round(traj.length * reveal));
    plotA.curve(traj.slice(0, cut), { color: 'var(--bm-chart-line)', width: 2.4 });

    // 轨道上均匀取几个点，标出 V' 的正负
    const marks = Math.max(1, Math.min(6, Math.floor(cut / 26)));
    for (let m = 1; m <= marks; m += 1) {
      const p = traj[Math.min(cut - 1, Math.floor((m * cut) / (marks + 1)))];
      const r = exampleVdot(p, kNow);
      plotA.dot(p[0], p[1], {
        r: 3.5,
        fill: r > 0 ? 'var(--bm-chart-gap)' : 'var(--bm-chart-dot)',
      });
    }

    plotA.dot(0, 0, { r: 5, fill: 'var(--bm-fg-strong)' });
    plotA.text(-V_SPAN + 0.15, V_SPAN - 0.2, 'V = x² + y²', {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-strong)',
    });
    plotA.text(-V_SPAN + 0.15, V_SPAN - 0.6, '阴影：V′ > 0（能量在涨）', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-status-warning)',
    });

    const end = traj[cut - 1] ?? [0, 0];
    kRead?.set(fmt(kNow, 2));
    vRead?.set(fmt(end[0] ** 2 + end[1] ** 2, 3));
    vdotRead?.set(fmt(exampleVdot(end, kNow), 3));
  };

  /* ─────────────────────── 第二节：Van der Pol ─────────────────────── */

  const TIMER_B = timing([3.2, 5.6, 3.4]);
  const ENDS_B = TIMER_B.ends;

  let plotB: Plot | null = null;
  let mu = 1;
  let muRead: ReturnType<typeof readout> | null = null;
  let widthRead: ReturnType<typeof readout> | null = null;
  let gapRead: ReturnType<typeof readout> | null = null;

  /** 两条参考轨道在模块挂载时算一次（μ 与初值变了就重算） */
  let cacheKey = '';
  let inner: Vec[] = [];
  let outer: Vec[] = [];
  let ring: Vec[] = [];

  const ensureTraj = (m: number): void => {
    const key = m.toFixed(3);
    if (key === cacheKey && inner.length && outer.length) return;
    cacheKey = key;
    const f = vanderPol(m);
    inner = trajectory(f, [0.05, 0.05], 26, 900);
    outer = trajectory(f, [3.0, 0.0], 26, 900);
    // 极限环：从 (−2, 0) 起积分很久，取尾段
    ring = trajectory(f, [-2.0, 0], 60, 4600).slice(-1400);
  };

  const drawB = (t: number): void => {
    if (!plotB) return;
    const { index, local } = phaseOf(t, ENDS_B);
    ensureTraj(mu);

    plotB.clear();
    plotB.axes({ xLabel: 'x', yLabel: "x'", grid: true, xTicks: 4, yTicks: 4 });

    // 能量注入区 |x| < 1：淡的竖向条带
    plotB.rect(-1, -4.2, 2, 8.4, { fill: 'var(--bm-brand-a08)', opacity: 1, rx: 10 });
    plotB.segment([1, -4.2], [1, 4.2], {
      color: 'var(--bm-chart-divider)',
      width: 1,
      dash: '4 5',
    });
    plotB.segment([-1, -4.2], [-1, 4.2], {
      color: 'var(--bm-chart-divider)',
      width: 1,
      dash: '4 5',
    });
    plotB.text(1.06, 3.6, '|x| = 1', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    plotB.text(0, -3.9, 'V′ > 0', { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });

    // 进度：第一幕画内圈，第二幕画外圈，第三幕两条一起
    const grow = index === 0 ? easeInOutCubic(clamp01(local)) : index === 1 ? easeInOutCubic(clamp01(local)) : 1;
    const showInner = index !== 1;
    const showOuter = index !== 0;
    if (showInner && inner.length > 2) {
      plotB.curve(inner.slice(0, Math.max(2, Math.round(inner.length * grow))), {
        color: 'var(--bm-chart-line)',
        width: 2,
        opacity: 0.85,
      });
    }
    if (showOuter && outer.length > 2) {
      plotB.curve(outer.slice(0, Math.max(2, Math.round(outer.length * grow))), {
        color: 'var(--bm-chart-outline)',
        width: 2,
        opacity: 0.85,
      });
    }

    // 第三幕：极限环本身（用 μ 对应的近似闭轨：从 (−2, 0) 起的一条轨道尾段）
    if (index >= 2) {
      plotB.curve(ring, {
        color: 'var(--bm-accent)',
        width: 2.6,
        opacity: smoothstep(0, 0.4, local),
      });
    }

    // 当前点在两条轨道上的「瞬时能量变化」：只在第二幕标出来
    if (index === 1 && outer.length > 2) {
      const p = outer[Math.min(outer.length - 1, Math.round(outer.length * grow))];
      const rate = energyRate(p, mu);
      plotB.dot(p[0], p[1], {
        r: 5,
        fill: rate > 0 ? 'var(--bm-chart-dot)' : 'var(--bm-chart-line)',
      });
    }

    const mouth = Math.max(...inner.map((p) => Math.abs(p[0])), 0);
    muRead?.set(fmt(mu, 2));
    widthRead?.set(fmt(mouth, 2));
    gapRead?.set(fmt(energy(inner[inner.length - 1] ?? [0, 0]) - energy(outer[outer.length - 1] ?? [0, 0]), 4));
  };

  return lesson(
    {
      title: '找一个能量',
      intro:
        '系统 $x\'=-x+ky^2,\\; y\'=-x^3-y$。取 $V=x^2+y^2$，沿轨道算 $V\'=\\nabla V\\cdot f$：只要它在原点附近恒为负，原点就渐近稳定。',
      seconds: [3.0, 5.2, 3.0],
      captions: [
        '整片区域里 $V\'<0$：轨道一路朝原点走，$x^2+y^2$ 单调下降。',
        '把 $k$ 调大，远处冒出 $V\'>0$ 的暖色块 —— 陷阱，判据只在原点附近成立。',
        '所以 Lyapunov 判据是一个「邻域」命题：近处站稳，远处不保证。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: W,
          height: H,
          xDomain: [-V_SPAN, V_SPAN],
          yDomain: [-V_SPAN, V_SPAN],
          padding: PAD,
          tickCount: 4,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '判据',
          body: '$V$ 正定、$V\'$ 负定 —— 只要求这些，不要求知道解。',
          formula: "V>0,\\; V'=\\nabla V\\cdot f<0",
        });
        kRead = readout(host, { label: '参数 k' });
        vRead = readout(host, { label: '轨道末端的 V' });
        vdotRead = readout(host, { label: '末端的 V′' });
        slider(host, {
          label: '参数 k',
          min: 0,
          max: 2.2,
          step: 0.02,
          value: k,
          onInput(value) {
            k = value;
            drawA(lastA);
          },
        });
        hint(host, '$V\'=-2(x^2+y^2)+2(k-1)x^2y^2$：$k\le1$ 全域负定；$k>1$ 时远处翻正，原点附近仍为负。');
      },
      update(t) {
        lastA = t;
        drawA(t);
      },
    },
    {
      title: '能量反转就是极限环',
      intro:
        'Van der Pol：$x\'\'-\\mu(1-x^2)x\'+x=0$。能量 $V=\\frac{x\'^2+x^2}{2}$ 的导数只有一项 $\\mu(1-x^2)x\'^2$。',
      seconds: [3.2, 5.6, 3.4],
      captions: [
        '内圈：$|x|<1$，$V\'>0$，振幅被不断喂大。',
        '外圈：$|x|>1$，$V\'<0$，振幅被耗散缩小。',
        '两者被夹到同一条闭轨 —— 这就是极限环。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: W,
          height: H,
          xDomain: [-3.4, 3.4],
          yDomain: [-4.2, 4.2],
          padding: PAD,
          tickCount: 4,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: '能量',
          body: '符号只看 $1-x^2$：竖带里面涨、外面跌。',
          formula: "V'=\\mu(1-x^2)\\,x'^2",
        });
        muRead = readout(host, { label: 'μ' });
        widthRead = readout(host, { label: '极限环半宽 ≈' });
        gapRead = readout(host, { label: '内外圈末段能量差' });
        slider(host, {
          label: '非线性 μ',
          min: 0.2,
          max: 2,
          step: 0.05,
          value: mu,
          onInput(value) {
            mu = value;
            drawB(1);
          },
        });
        hint(host, 'μ 越大，闭轨越长、越方：纵轴振幅约 $\\mu$，横轴仍是 $2$。');
        host.setAttribute('aria-live', 'polite');
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
