/**
 * 牛顿运动定律 · 斜面上的受力分析
 *
 * 一句话：斜面上真正的力只有重力；支持力和摩擦是斜面「抵住」物块才出现的，
 * 而它们的大小又由重力的垂直分量决定。
 *
 * 三幕：
 *   0  只画重力：物块上唯一「真的有」的力，竖直向下
 *   1  把重力拆成两块：沿斜面下滑的 G·sinθ、压向斜面的 G·cosθ
 *   2  斜面顶回来：N = G·cosθ，摩擦最多 μN；G·sinθ 一旦超过它，就滑起来
 *
 * 拖 θ、μ、m 会立刻重画，三幕只是「逐步把力画出来」，不改变物理。
 */
import { fmt, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import { analyze, radOf } from './math';

const TIMER = timing([4.2, 5.6, 5.4]);
const ENDS = TIMER.ends;

export function createViz(): VizDefinition {
  let plot: Plot | null = null;

  let deg = 30;
  let mu = 0.2;
  let mass = 2;

  let outG: ReturnType<typeof readout> | null = null;
  let outF: ReturnType<typeof readout> | null = null;
  let outAcc: ReturnType<typeof readout> | null = null;

  let lastT = 0;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    lastT = t;

    const rad = radOf(deg);
    const a = analyze(mass, rad, mu);
    const weight = mass * 9.8;
    const cosT = Math.cos(rad);
    const sinT = Math.sin(rad);

    // 沿斜面向上 u、斜面法线向外 n
    const u: readonly [number, number] = [cosT, sinT];
    const n: readonly [number, number] = [-sinT, cosT];

    // 三幕的显隐：幕 0 只有重力；幕 1 加分解；幕 2 加支持力与摩擦。
    // 起止从段边界推，不写字面量。
    const aDecomp = smoothstep(ENDS[0], ENDS[0] + 0.05, t);
    const aContact = smoothstep(ENDS[1], ENDS[1] + 0.05, t);

    p.clear();

    // ── 斜面 ──
    const L = 8.5;
    p.segment([-L * u[0], -L * u[1]], [L * u[0], L * u[1]], {
      color: 'var(--bm-chart-outline)',
      width: 3,
    });

    // ── 物块 ──
    const h = 0.8;
    const o = 0.4;
    const corner = (su: number, sn: number): readonly [number, number] => [
      su * u[0] + sn * n[0],
      su * u[1] + sn * n[1],
    ];
    p.area([corner(-h, o), corner(h, o), corner(h, o + 1.2), corner(-h, o + 1.2)], {
      fill: 'var(--bm-chart-fill)',
      opacity: 1,
    });

    const co = o + 0.6;
    const at = (dx: number, dy: number): readonly [number, number] => [co * n[0] + dx, co * n[1] + dy];

    const S = 0.34; // N → 世界长度

    // ── 重力（第一幕起就有）──
    const gLen = weight * S;
    p.arrow(at(0, 0), at(0, -gLen), {
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });
    p.textAt(p.sx(co * n[0]), p.sy(co * n[1] - gLen) + 16, `G=${fmt(weight, 1)}N`, {
      size: 12,
      color: 'var(--bm-chart-line)',
    });

    // ── 分解：沿斜面向下 + 压向斜面（暖色虚线，只表示「拆开看」）──
    if (aDecomp > 0.01) {
      const gsLen = a.gs * S * aDecomp;
      const gnLen = weight * cosT * S * aDecomp;
      p.arrow(at(0, 0), at(-u[0] * gsLen, -u[1] * gsLen), {
        color: 'var(--bm-chart-gap)',
        width: 2,
        dash: '6 4',
      });
      p.textAt(
        p.sx(co * n[0] - u[0] * gsLen) - 6,
        p.sy(co * n[1] - u[1] * gsLen) + 14,
        `Gsinθ=${fmt(a.gs, 1)}N`,
        { size: 12, anchor: 'end', color: 'var(--bm-status-warning)' },
      );
      p.arrow(at(0, 0), at(-n[0] * gnLen, -n[1] * gnLen), {
        color: 'var(--bm-chart-gap)',
        width: 2,
        dash: '6 4',
      });
      p.textAt(
        p.sx(co * n[0] - n[0] * gnLen) + 8,
        p.sy(co * n[1] - n[1] * gnLen) + 4,
        `Gcosθ=${fmt(weight * cosT, 1)}N`,
        { size: 12, anchor: 'start', color: 'var(--bm-status-warning)' },
      );
      // 平行四边形的两条辅助线：G 的箭尖分别落到两个分量的箭尖上
      if (aDecomp > 0.5) {
        p.segment(at(0, -gLen), at(-u[0] * gsLen, -u[1] * gsLen), {
          color: 'var(--bm-chart-gap)',
          width: 1,
          dash: '3 4',
          opacity: 0.5,
        });
        p.segment(at(0, -gLen), at(-n[0] * gnLen, -n[1] * gnLen), {
          color: 'var(--bm-chart-gap)',
          width: 1,
          dash: '3 4',
          opacity: 0.5,
        });
      }
    }

    // ── 支持力与摩擦（第三幕）──
    if (aContact > 0.01) {
      const nLen = weight * cosT * S;
      p.arrow(at(0, 0), at(n[0] * nLen, n[1] * nLen), {
        color: 'var(--bm-accent)',
        width: 2.6,
        opacity: aContact,
      });
      p.textAt(
        p.sx(co * n[0] + n[0] * nLen) + 10,
        p.sy(co * n[1] + n[1] * nLen) - 4,
        `N=${fmt(weight * cosT, 1)}N`,
        { size: 12, anchor: 'start', color: 'var(--bm-accent)' },
      );

      const fLen = a.fs * S;
      p.arrow(at(0, 0), at(u[0] * fLen, u[1] * fLen), {
        color: 'var(--bm-chart-fill)',
        width: 2.4,
        opacity: aContact,
      });
      p.textAt(
        p.sx(co * n[0] + u[0] * fLen) - 4,
        p.sy(co * n[1] + u[1] * fLen) - 10,
        `f=${fmt(a.fs, 1)}N`,
        { size: 12, anchor: 'end', color: 'var(--bm-chart-fill)' },
      );

      // 恰好要滑起来时点明临界
      if (a.sliding) {
        const netLen = a.fNet * S;
        p.arrow(at(0, 0), at(-u[0] * netLen, -u[1] * netLen), {
          color: 'var(--bm-chart-line)',
          width: 2.2,
          dash: '3 4',
          opacity: aContact,
        });
      }
    }

    // ── 右下角的判定 ──
    if (aContact > 0.5) {
      p.textAt(
        20,
        410,
        a.sliding
          ? `Gsinθ=${fmt(a.gs, 1)} > μN=${fmt(a.fr, 1)}：会滑动，a=${fmt(a.accel, 2)} m/s²`
          : `Gsinθ=${fmt(a.gs, 1)} ≤ μN=${fmt(a.fr, 1)}：静摩擦顶得住，物块不动`,
        {
          anchor: 'start',
          size: 13,
          weight: 500,
          color: a.sliding ? 'var(--bm-status-warning)' : 'var(--bm-fg-muted)',
        },
      );
    }

    outG?.set(`${fmt(weight, 1)} N`);
    outF?.set(`${fmt(a.fs, 1)} N`);
    outAcc?.set(a.sliding ? `${fmt(a.accel, 2)} m/s²` : '0（静止）');
  };

  return lesson({
    title: '一、斜面上的力：先找「真力」',
    intro:
      '物块放在斜面上。它受几个力？哪些是真的、哪些是斜面「抵」出来的？先把重力画出来，再一步步拆。',
    seconds: [...TIMER.segments.map((seg) => seg.seconds)],
    captions: [
      '先只画重力：竖直向下，大小 mg。这是物块唯一「自带」的力。',
      '把重力拆成两块：沿斜面向下的 Gsinθ 推它下滑，压向斜面的 Gcosθ 被斜面顶住。',
      '斜面顶回来的就是 N=Gcosθ；摩擦最多 μN。Gsinθ 超过它，物块就滑起来。',
    ],
    pauseAtSegments: [0, 1],
    checkpoints: [
      {
        atSegment: 0,
        prompt: '斜面越陡越容易滑，是因为下面哪个量在变大？',
        options: ['重力 $G$', '沿斜面的分量 $G\\sin\\theta$', '支持力 $N$'],
        answer: 1,
        explain: '$G$ 不变；沿斜面的分量 $G\\sin\\theta$ 随角度变大，而 $N=G\\cos\\theta$ 反而变小。',
      },
    ],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 720,
        height: 440,
        xDomain: [-9, 9],
        yDomain: [-6, 7],
        equal: true,
      });
      draw(0);
    },
    mountPanel(host) {
      slider(host, {
        label: '斜面角 θ',
        min: 5,
        max: 60,
        step: 1,
        value: deg,
        format: (v) => `${fmt(v, 0)}°`,
        onInput: (value) => {
          deg = value;
          draw(lastT);
        },
      });
      slider(host, {
        label: '摩擦系数 μ',
        min: 0,
        max: 0.8,
        step: 0.01,
        value: mu,
        onInput: (value) => {
          mu = value;
          draw(lastT);
        },
      });
      slider(host, {
        label: '质量 m',
        min: 1,
        max: 5,
        step: 0.1,
        value: mass,
        format: (v) => `${fmt(v, 1)} kg`,
        onInput: (value) => {
          mass = value;
          draw(lastT);
        },
      });
      outG = readout(host, { label: '重力 G' });
      outF = readout(host, { label: '摩擦 f' });
      outAcc = readout(host, { label: '加速度 a' });
      card(host, {
        title: '牛顿第二定律',
        body: '沿斜面方向：$ma = G\\sin\\theta - f$，其中 $f\\le \\mu N$。',
        formula: 'f_{\\max}=\\mu N=\\mu mg\\cos\\theta',
      });
      hint(host, '把 θ 调大：Gsinθ 涨、μN 落，总会滑起来。');
    },
    update(t) {
      draw(t);
    },
  });
}
