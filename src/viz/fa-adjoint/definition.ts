/**
 * 自伴算子与酉算子
 *
 * 一句话：在实内积空间里「伴随」就是转置 —— 自伴 ⇔ A = Aᵀ（实对称），
 * 酉（正交）⇔ AᵀA = I ⇔ 保长度。矩阵元 a_ij 就是把 Ae_j 投影到 e_i 上。
 *
 * 第一节（播放）三幕：矩阵元 → ⟨Ax,y⟩=⟨x,Ay⟩ → 自伴的特征方向垂直；
 * 第二节（交互）四个滑杆拖着看「自伴偏差」「酉偏差」与单位圆像。
 */
import { phaseOf } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  apply,
  bilinear,
  eigenSym,
  mat,
  transpose,
  singularValues,
  unitaryDefect,
  type Mat2,
  type Vec2,
} from './math';


/** Vec2 / 元组 → Plot 需要的 Point */
const pt = (v: Vec2 | readonly number[]): [number, number] => {
  const anyV = v as unknown as { x?: number; y?: number; 0?: number; 1?: number };
  return typeof anyV.x === 'number'
    ? [anyV.x, anyV.y ?? 0]
    : [Number(anyV[0]), Number(anyV[1])];
};
const seg = (p: Plot, a: Vec2 | readonly number[], b: Vec2 | readonly number[], o?: Parameters<Plot['segment']>[2]): void =>
  p.segment(pt(a), pt(b), o);
const arrow = (p: Plot, a: Vec2 | readonly number[], b: Vec2 | readonly number[], o?: Parameters<Plot['arrow']>[2]): void =>
  p.arrow(pt(a), pt(b), o);

const PAD = [30, 36, 46, 56] as const;
const W = 580;
const H = 520;
const A0 = mat(1.5, 0.6, 0.6, 0.9);
const X0: Vec2 = { x: 1.1, y: 0.5 };
const Y0: Vec2 = { x: -0.5, y: 1.2 };

const circlePoints = (steps = 160): Vec2[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * Math.PI * 2;
    return { x: Math.cos(t), y: Math.sin(t) };
  });
const UNIT = circlePoints();

const toPoint = (v: Vec2): [number, number] => [v.x, v.y];

export function createViz() {
  let plot: Plot | null = null;
  let freePlot: Plot | null = null;
  let m: Mat2 = mat(1.1, 0.55, 0.2, 1.05);
  let reads: {
    axy: ReturnType<typeof readout>;
    xay: ReturnType<typeof readout>;
    l1: ReturnType<typeof readout>;
    l2: ReturnType<typeof readout>;
  } | null = null;
  let freeReads: {
    self: ReturnType<typeof readout>;
    uni: ReturnType<typeof readout>;
    s1: ReturnType<typeof readout>;
    s2: ReturnType<typeof readout>;
    kind: ReturnType<typeof readout>;
  } | null = null;

  const drawTimed = (t: number): void => {
    const p = plot;
    if (!p) return;
    const { index } = phaseOf(t, [0.32, 0.66, 1]);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    if (index === 0) {
      arrow(p, [0, 0], { x: 1, y: 0 }, { color: 'var(--bm-chart-outline)', width: 2, label: 'e₁' });
      arrow(p, [0, 0], { x: 0, y: 1 }, { color: 'var(--bm-chart-outline)', width: 2, label: 'e₂' });
      const ae1 = apply(A0, { x: 1, y: 0 });
      const ae2 = apply(A0, { x: 0, y: 1 });
      arrow(p, [0, 0], ae1, { color: 'var(--bm-chart-line)', width: 2.6, label: 'Ae₁' });
      arrow(p, [0, 0], ae2, { color: 'var(--bm-chart-line)', width: 2.6, label: 'Ae₂' });
      p.text(-2.9, -2.5, `a₁₁=⟨Ae₁,e₁⟩=${A0.a.toFixed(1)}，a₂₁=⟨Ae₁,e₂⟩=${A0.c.toFixed(1)}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
      p.text(-2.9, -2.85, `a₁₂=⟨Ae₂,e₁⟩=${A0.b.toFixed(1)}，a₂₂=⟨Ae₂,e₂⟩=${A0.d.toFixed(1)}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
    } else if (index === 1) {
      const ax = apply(A0, X0);
      const ay = apply(A0, Y0);
      arrow(p, [0, 0], X0, { color: 'var(--bm-chart-outline)', width: 1.8, label: 'x', dash: '5 4' });
      arrow(p, [0, 0], Y0, { color: 'var(--bm-chart-outline)', width: 1.8, label: 'y', dash: '5 4' });
      arrow(p, [0, 0], ax, { color: 'var(--bm-chart-line)', width: 2.4, label: 'Ax' });
      arrow(p, [0, 0], ay, { color: 'var(--bm-chart-line)', width: 2.4, label: 'Ay' });
      p.text(-3.0, -2.55, '把 ⟨Ax,y⟩ 和 ⟨x,Ay⟩ 两处读数对比', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    } else {
      p.curve(UNIT.map((v) => toPoint(apply(A0, v))), {
        color: 'var(--bm-chart-line)',
        width: 2.8,
      });
      const { l1, l2 } = eigenSym(A0.a, A0.b, A0.d);
      const disc = Math.sqrt(Math.max(0, ((A0.a - A0.d) / 2) ** 2 + A0.b * A0.b));
      const v1: Vec2 = disc > 1e-9
        ? { x: l1 - A0.d, y: A0.b }
        : { x: 1, y: 0 };
      const n1 = Math.hypot(v1.x, v1.y) || 1;
      const u1 = { x: v1.x / n1, y: v1.y / n1 };
      const u2 = { x: -u1.y, y: u1.x };
      for (const [u, len, name] of [
        [u1, l1, 'v₁'],
        [u2, l2, 'v₂'],
      ] as const) {
        seg(p, { x: -u.x * 2.4, y: -u.y * 2.4 }, { x: u.x * 2.4, y: u.y * 2.4 }, {
          color: 'var(--bm-chart-outline)',
          width: 1.6,
          dash: '6 5',
        });
        const tip = Math.sqrt(Math.abs(len)) * 1.05;
        p.dot(u.x * tip, u.y * tip, { r: 5, fill: 'var(--bm-chart-dot)', label: name, labelAt: 'top' });
      }
      p.text(-2.9, -2.5, `特征值都是实数：λ₁=${l1.toFixed(2)}，λ₂=${l2.toFixed(2)}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
      p.text(-2.9, -2.85, '两条特征方向互相垂直', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    reads?.axy.set(bilinear(A0, X0, Y0).toFixed(4));
    reads?.xay.set(bilinear(transpose(A0), X0, Y0).toFixed(4));
  };

  const drawFree = (): void => {
    const p = freePlot;
    if (!p) return;
    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
    p.circle(0, 0, Math.abs(p.sx(1) - p.sx(0)), {
      stroke: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
    });
    p.curve(UNIT.map((v) => toPoint(apply(m, v))), {
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });
    const sv = singularValues(m);
    freeReads?.self.set(Math.abs(m.b - m.c) < 1e-9 ? '0（自伴）' : `${Math.abs(m.b - m.c).toFixed(3)}`);
    freeReads?.uni.set(unitaryDefect(m) < 1e-9 ? '0（酉）' : unitaryDefect(m).toFixed(3));
    freeReads?.s1.set(sv.s1.toFixed(3));
    freeReads?.s2.set(sv.s2.toFixed(3));
    const self = Math.abs(m.b - m.c) < 1e-9;
    const uni = unitaryDefect(m) < 1e-9;
    freeReads?.kind.set(self && uni ? '自伴且正交（±I）' : self ? '自伴（实对称）' : uni ? '正交（保长度）' : '一般算子');
  };

  return lesson(
    {
      title: '伴随与矩阵元',
      intro: '伴随 A* 由 ⟨Ax,y⟩ = ⟨x,A*y⟩ 定义。在实内积空间里，A* 就是转置。',
      seconds: [2.8, 3.8, 3.6],
      captions: [
        '矩阵元 a_ij 就是把 Ae_j 投影到 e_i 上：四条边其实就是内积。',
        '自伴意味着 ⟨Ax,y⟩ = ⟨x,Ay⟩ 对一切 x、y 都相等。',
        '于是 A = Aᵀ：单位圆的像是对称椭圆，两条特征方向互相垂直。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          equal: true,
        });
        drawTimed(0);
      },
      mountPanel(host) {
        card(host, {
          title: '自伴 = 实对称',
          body: '对称矩阵的伴随就是它自己。',
          formula: '\\langle Ax,y\\rangle=\\langle x,Ay\\rangle \\iff A=A^{\\mathsf T}',
        });
        reads = {
          axy: readout(host, { label: '⟨Ax, y⟩', value: bilinear(A0, X0, Y0).toFixed(4) }),
          xay: readout(host, { label: '⟨x, Ay⟩', value: bilinear(transpose(A0), X0, Y0).toFixed(4) }),
          l1: readout(host, { label: 'λ₁', value: eigenSym(A0.a, A0.b, A0.d).l1.toFixed(3) }),
          l2: readout(host, { label: 'λ₂', value: eigenSym(A0.a, A0.b, A0.d).l2.toFixed(3) }),
        };
        hint(host, '对称矩阵的两个特征值都是实数，特征向量取正交方向。');
      },
      update(t) {
        drawTimed(t);
      },
    },
    {
      title: '拖一个矩阵',
      captions: ['拖四个元素：看自伴偏差 |b−c|、酉偏差 ‖AᵀA−I‖ 与单位圆像的轴长。'],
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
        const keys = [
          ['a（左上）', m.a],
          ['b（右上）', m.b],
          ['c（左下）', m.c],
          ['d（右下）', m.d],
        ] as const;
        for (const [label, value] of keys) {
          slider(host, {
            label,
            min: -1.6,
            max: 1.6,
            step: 0.01,
            value,
            onInput(next) {
              const key = label.startsWith('a') ? 'a' : label.startsWith('b') ? 'b' : label.startsWith('c') ? 'c' : 'd';
              m = { ...m, [key]: next };
              drawFree();
            },
          });
        }
        freeReads = {
          self: readout(host, {
            label: '自伴偏差 |b−c|',
            value: Math.abs(m.b - m.c) < 1e-9 ? '0（自伴）' : Math.abs(m.b - m.c).toFixed(3),
          }),
          uni: readout(host, { label: '酉偏差 ‖AᵀA−I‖', value: unitaryDefect(m).toFixed(3) }),
          s1: readout(host, { label: '长轴 σ₁', value: singularValues(m).s1.toFixed(3) }),
          s2: readout(host, { label: '短轴 σ₂', value: singularValues(m).s2.toFixed(3) }),
          kind: readout(host, { label: '类型', value: '一般算子' }),
        };
        hint(host, '把 b 和 c 调成相等 → 自伴；再让 $A^{\\mathsf T}A=I$ → 酉，此时单位圆像仍是单位圆。');
        drawFree();
      },
    },
  );
}
