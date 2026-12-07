/**
 * Hahn-Banach 延拓定理
 *
 * 一句话：子空间 M 上的线性泛函总可以延拓到全空间，而且范数不增。
 * 几何上看：泛函 f 的等值线在 M 上穿过一个定点 p，延拓相当于让这条线
 * 绕 p 转动 —— 只有当它变成单位球的支撑线时才不穿过球内部，范数才不涨。
 *
 * 第一节（播放）欧氏平面：转动等值线，穿过球的部分是暖色，最后与圆相切；
 * 第二节（交互）ℓ∞ 平面（单位球是正方形）：延拓存在，但保持范数的延拓不唯一。
 */
import { phaseOf, smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { chordInside, euclidNorm, splitExtension, supNorm, type Vec2 } from './math';


/** Vec2 / 元组 → Plot 需要的 Point */
const pt = (v: Vec2 | readonly number[]): [number, number] => {
  const anyV = v as unknown as { x?: number; y?: number; 0?: number; 1?: number };
  return typeof anyV.x === 'number'
    ? [anyV.x, anyV.y ?? 0]
    : [Number(anyV[0]), Number(anyV[1])];
};
const seg = (p: Plot, a: Vec2 | readonly number[], b: Vec2 | readonly number[], o?: Parameters<Plot['segment']>[2]): void =>
  p.segment(pt(a), pt(b), o);

const PAD = [30, 36, 46, 56] as const;
const W = 580;
const H = 500;

/** 直线 {n·x = c} 在半径 3.2 的窗口里的一段 */
function lineSegment(n: Vec2, c: number, half = 3.2): { from: Vec2; to: Vec2 } {
  const len = Math.hypot(n.x, n.y) || 1;
  const anchor = { x: (n.x * c) / (len * len), y: (n.y * c) / (len * len) };
  const dir = { x: -n.y / len, y: n.x / len };
  return {
    from: { x: anchor.x - dir.x * half, y: anchor.y - dir.y * half },
    to: { x: anchor.x + dir.x * half, y: anchor.y + dir.y * half },
  };
}

export function createViz() {
  let plot: Plot | null = null;
  let freePlot: Plot | null = null;
  let aSplit = 0.55;
  let reads: {
    norm: ReturnType<typeof readout>;
    dist: ReturnType<typeof readout>;
    tangent: ReturnType<typeof readout>;
  } | null = null;
  let freeReads: {
    left: ReturnType<typeof readout>;
    right: ReturnType<typeof readout>;
    norm: ReturnType<typeof readout>;
  } | null = null;

  const circleRadius = (p: Plot): number => Math.abs(p.sx(1) - p.sx(0));

  const drawTimed = (t: number): void => {
    const p = plot;
    if (!p) return;
    const { index, local } = phaseOf(t, [0.32, 0.72, 1]);
    const b = index === 0 ? 1.6 : index === 1 ? 1.6 * (1 - smoothstep(0.05, 0.92, local)) : 0;
    const line = lineSegment({ x: 1, y: b }, 1);
    const chord = chordInside(b);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
    p.circle(0, 0, circleRadius(p), {
      fill: 'var(--bm-chart-area)',
      stroke: 'var(--bm-chart-outline)',
      width: 1.6,
    });
    // 子空间 M 与 f 在 M 上取值为 1 的点 p
    seg(p, [-3.2, 0], [3.2, 0], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '7 6',
    });
    p.text(3.05, 0.18, 'M', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
    p.dot(1, 0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'p', labelAt: 'bottom' });

    // 延拓 F 的等值线 F=1
    seg(p, line.from, line.to, { color: 'var(--bm-chart-line)', width: 2.4 });
    if (chord.inside) {
      // 线穿过单位球内部的那一段：范数偏大，用暖色标出来
      seg(p, chord.from, chord.to, {
        color: 'var(--bm-chart-gap)',
        width: 6,
        opacity: 0.85,
      });
      p.text(chord.to.x + 0.15, chord.to.y + 0.3, '球内这一段 → ‖F‖>1', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
    } else if (index === 2) {
      p.text(1.18, 1.55, '相切 = 支撑线：‖F‖=1', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    p.text(-3.0, -2.15, index === 2 ? '这条切线把整个单位球留在一侧' : '转动等值线，找一个不切进球里的角度', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-default)',
    });

    reads?.norm.set(`≈ ${euclidNorm(b).toFixed(2)}`);
    reads?.dist.set(`≈ ${(1 / euclidNorm(b)).toFixed(2)}`);
    reads?.tangent.set(chord.inside ? '否（穿过内部）' : '是');
  };

  const drawFree = (): void => {
    const p = freePlot;
    if (!p) return;
    const { a, b } = splitExtension(aSplit);
    const line = lineSegment({ x: a, y: b }, 1, 2.4);
    const contact: Vec2 = a < 1e-6 ? { x: 0.5, y: 1 } : a > 1 - 1e-6 ? { x: 1, y: 0.5 } : { x: 1, y: 1 };

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
    // ℓ∞ 单位球：正方形
    for (const [from, to] of [
      [[-1, -1], [1, -1]],
      [[1, -1], [1, 1]],
      [[1, 1], [-1, 1]],
      [[-1, 1], [-1, -1]],
    ] as const) {
      seg(p, from, to, { color: 'var(--bm-chart-outline)', width: 1.6, dash: '6 5' });
    }
    // 子空间 M = span{(1,1)}
    seg(p, [-1.25, -1.25], [1.25, 1.25], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 5',
    });
    p.dot(1, 1, { r: 4.5, fill: 'var(--bm-chart-outline)' });
    seg(p, line.from, line.to, { color: 'var(--bm-chart-line)', width: 2.4 });
    p.dot(contact.x, contact.y, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    p.text(contact.x + 0.12, contact.y + 0.22, 'F=1 的接触点', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    p.text(-2.55, -2.3, '正方形单位球：整条边都可以是支撑集', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-default)',
    });

    freeReads?.left.set(`≈ ${a.toFixed(2)}`);
    freeReads?.right.set(`≈ ${b.toFixed(2)}`);
    freeReads?.norm.set(`≈ ${supNorm(a, b).toFixed(2)}`);
  };

  return lesson(
    {
      title: '把等值线转起来',
      intro: 'M 是 x 轴，f(x,0)=x。把它延拓成平面上的 F，范数还能保持 1 吗？',
      seconds: [3.0, 4.6, 3.2],
      captions: [
        '任取一个延拓：等值线 F=1 仍然穿过 p，但它切进了单位球。',
        '让等值线绕 p 慢慢转，穿过球的那一段越来越短。',
        '转到与圆相切：范数没有变大 —— 这就是延拓后的支撑线。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [-3.4, 3.4],
          yDomain: [-2.6, 3.4],
          equal: true,
        });
        drawTimed(0);
      },
      mountPanel(host) {
        card(host, {
          title: '范数不增',
          body: '等值线离原点越远，泛函的范数越小。',
          formula: '\\|F\\| = \\frac{1}{\\operatorname{dist}(0,\\{F=1\\})}',
        });
        reads = {
          norm: readout(host, { label: '‖F‖', value: `≈ ${euclidNorm(1.6).toFixed(2)}` }),
          dist: readout(host, { label: '到原点的距离', value: `≈ ${(1 / euclidNorm(1.6)).toFixed(2)}` }),
          tangent: readout(host, { label: '与单位球相切', value: '否（穿过内部）' }),
        };
        hint(host, '等值线转到与圆相切时停下：这时读数 $\\|F\\|$ 刚好回到 1。');
      },
      update(t) {
        drawTimed(t);
      },
    },
    {
      title: '换成 ℓ∞ 范数',
      captions: ['拖 $a$：延拓 $F=ax+(1-a)y$ 的范数一直是 1，支撑点从一条边滑到另一条边。'],
      columns: 1,
      mountFigure(host) {
        freePlot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.6, 2.6],
          equal: true,
        });
        drawFree();
      },
      mountPanel(host) {
        slider(host, {
          label: 'a（b = 1 − a）',
          min: 0,
          max: 1,
          step: 0.01,
          value: aSplit,
          onInput(value) {
            aSplit = value;
            drawFree();
          },
        });
        freeReads = {
          left: readout(host, { label: 'a', value: `≈ ${splitExtension(aSplit).a.toFixed(2)}` }),
          right: readout(host, { label: 'b', value: `≈ ${splitExtension(aSplit).b.toFixed(2)}` }),
          norm: readout(host, { label: '‖F‖ = |a|+|b|', value: '1.00' }),
        };
        hint(host, '把 $a$ 从 0 拖到 1：接触点沿正方形的边滑过去，范数始终是 1。');
      },
    },
  );
}
