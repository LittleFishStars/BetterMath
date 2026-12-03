/**
 * 二次型与配方法
 *
 * 一句话：$2x^2+4xy+5y^2$ 的等值线是斜椭圆，配方把它写成 $2(x+y)^2+3y^2$，
 * 也就是在新坐标 $u=x+y,\ v=y$ 下变成正椭圆 —— 形状没变，只是换了坐标轴。
 *
 * 第一节把「斜 → 正」的过程一帧一帧拉直；
 * 第二节给三个滑杆，看等值线怎么在椭圆与双曲线之间切换。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import {
  clipLine,
  completeSquare,
  eigenOf,
  levelSet,
  quadType,
  type Box,
  type Quad,
} from './math';

const Q: Quad = { a: 2, b: 2, c: 5 };
const CS = completeSquare(Q);

const SEC1 = [3.2, 3.8, 4.2];
const ENDS1 = timing(SEC1).ends;

const VIEW: readonly [number, number] = [-1.55, 1.55];
const VIEW_Y: readonly [number, number] = [-1.35, 1.35];

/** 半轴：1/√2 与 1/√3 */
const SEMI_U = 1 / Math.sqrt(CS.alpha);
const SEMI_V = 1 / Math.sqrt(CS.beta);

const boxOf = (target: Plot): Box => ({
  x0: target.xRange[0],
  x1: target.xRange[1],
  y0: target.yRange[0],
  y1: target.yRange[1],
});

export function createViz() {
  let plot: Plot | null = null;

  const drawStraighten = (t: number): void => {
    const target = plot;
    if (!target) return;
    const { index, local } = phaseOf(t, ENDS1);

    // p = 1 是斜坐标，p = 0 是拉直之后
    const p = index >= 2 ? 1 - smoothstep(0.08, 0.86, local) : 1;
    const box = boxOf(target);

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });

    // u、v 两条坐标轴：v 轴随 p 一起转
    if (index >= 1) {
      const axesAlpha = index === 1 ? smoothstep(0.05, 0.5, local) : 1;
      const [ux0, ux1] = clipLine({ x: 0, y: 0 }, { x: 1, y: 0 }, box);
      target.segment(ux0, ux1, {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '6 6',
        opacity: 0.85 * axesAlpha,
      });
      const [vx0, vx1] = clipLine({ x: 0, y: 0 }, { x: -p, y: 1 }, box);
      target.segment(vx0, vx1, {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '6 6',
        opacity: 0.85 * axesAlpha,
      });
      target.text(1.44, 0.16, 'u', { anchor: 'end', size: 15, color: 'var(--bm-fg-muted)' });
      target.text(vx1[0] - 0.05, vx1[1] - 0.05, 'v', {
        anchor: 'end',
        size: 15,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 等值线：先在 (u,v) 里参数化，再按 x = u − p v、y = v 拉斜
    const points: [number, number][] = Array.from({ length: 241 }, (_, i) => {
      const angle = (i / 240) * Math.PI * 2;
      const u = SEMI_U * Math.cos(angle);
      const v = SEMI_V * Math.sin(angle);
      return [u - p * v, v];
    });
    target.curve(points, {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    // 拉直之后标出两条半轴
    if (index >= 2 && p < 0.45) {
      const alpha = smoothstep(0.5, 0.25, p);
      target.arrow([0, 0], [SEMI_U, 0], {
        color: 'var(--bm-chart-dot)',
        width: 2,
        opacity: alpha,
      });
      target.arrow([0, 0], [0, SEMI_V], {
        color: 'var(--bm-chart-dot)',
        width: 2,
        opacity: alpha,
      });
      target.text(SEMI_U + 0.04, -0.2, `1/√2 ≈ ${SEMI_U.toFixed(2)}`, {
        anchor: 'end',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
      target.text(-0.09, SEMI_V + 0.14, `1/√3 ≈ ${SEMI_V.toFixed(2)}`, {
        anchor: 'end',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    }
  };

  /* ── 第二节：交互 ─────────────────────────────────── */
  let quadPlot: Plot | null = null;
  const params = { a: 2, b: 1, c: 5 };
  let reads: {
    type: ReturnType<typeof readout>;
    square: ReturnType<typeof readout>;
    eigen: ReturnType<typeof readout>;
  } | null = null;

  const drawQuad = (): void => {
    const target = quadPlot;
    if (!target) return;
    const q: Quad = { a: params.a, b: params.b, c: params.c };
    const box = boxOf(target);
    const e = eigenOf(q);
    const cs = completeSquare(q);

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y', grid: false });

    // 等值线 q = 1
    for (const run of levelSet(q, 1, box)) {
      target.curve(run, {
        color: 'var(--bm-chart-line)',
        width: 2.8,
      });
    }

    // 主轴（特征方向）：椭圆的轴、双曲线的渐近方向
    if (quadType(q) !== '退化') {
      for (const [vec, name] of [
        [e.v1, 'v₁'],
        [e.v2, 'v₂'],
      ] as const) {
        const [p0, p1] = clipLine({ x: 0, y: 0 }, vec, box);
        target.segment(p0, p1, {
          color: 'var(--bm-chart-outline)',
          width: 1.5,
          dash: '7 6',
          opacity: 0.75,
        });
        target.text(p1[0] * 0.92, p1[1] * 0.92 - 0.12, name, {
          anchor: 'middle',
          size: 13,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    const type = quadType(q);
    reads?.type.set(type);
    reads?.square.set(`${cs.alpha.toFixed(1)} 与 ${cs.beta.toFixed(1)}`);
    reads?.eigen.set(`${e.l1.toFixed(1)} 与 ${e.l2.toFixed(1)}`);
  };

  return lesson(
    {
      title: '把斜椭圆摆正',
      intro: '二次型的等值线被交叉项 $xy$ 拧斜了。配方就是在换一对坐标轴。',
      seconds: SEC1,
      captions: [
        '$2x^2+4xy+5y^2=1$ 的等值线是一个斜着的椭圆。',
        '配方：$2(x+y)^2+3y^2$。令 $u=x+y$、$v=y$，换到这对轴上。',
        '在新坐标里它是 $2u^2+3v^2=1$ —— 半轴 $1/\\sqrt2$ 与 $1/\\sqrt3$。',
      ],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 560,
          height: 520,
          xDomain: VIEW,
          yDomain: VIEW_Y,
          equal: true,
        });
        drawStraighten(0);
      },
      mountPanel(host) {
        card(host, {
          title: '配方用的是可逆替换',
          body: '把 $u=x+y$、$v=y$ 代回去，二次项就只剩平方项，交叉项被吸收掉了。',
          formula: '2x^2+4xy+5y^2=2(x+y)^2+3y^2',
        });
        readout(host, { label: '配方后的系数', value: `${CS.alpha} 与 ${CS.beta}` });
        hint(host, '替换矩阵 $\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$ 可逆，所以形状没变。');
      },
      update(t) {
        drawStraighten(t);
      },
    },
    {
      title: '拖三个系数',
      captions: ['拖 a、b、c：交叉项越强，椭圆越斜；越过临界值就变成双曲线。'],
      columns: 1,
      mountFigure(host) {
        quadPlot = new Plot(host, {
          width: 560,
          height: 520,
          xDomain: [-2.2, 2.2],
          yDomain: [-2.2, 2.2],
          equal: true,
        });
        drawQuad();
      },
      mountPanel(host) {
        card(host, {
          title: '类型只看一个数',
          body: '$ac-b^2>0$ 是椭圆，$<0$ 是双曲线，$=0$ 退化。',
          formula: '\\begin{aligned}q&=ax^2+2bxy+cy^2\\\\ \\det&=ac-b^2\\end{aligned}',
        });
        reads = {
          type: readout(host, { label: '等值线类型' }),
          square: readout(host, { label: '配方得到的系数' }),
          eigen: readout(host, { label: '特征值' }),
        };
        slider(host, {
          label: 'a（x² 系数）',
          min: 0.4,
          max: 3,
          step: 0.05,
          value: params.a,
          onInput(value) {
            params.a = value;
            drawQuad();
          },
        });
        slider(host, {
          label: 'b（xy 系数的一半）',
          min: -1.6,
          max: 1.6,
          step: 0.05,
          value: params.b,
          onInput(value) {
            params.b = value;
            drawQuad();
          },
        });
        slider(host, {
          label: 'c（y² 系数）',
          min: 0.4,
          max: 3,
          step: 0.05,
          value: params.c,
          onInput(value) {
            params.c = value;
            drawQuad();
          },
        });
        hint(host, '配方给 $(2,3)$，正交变换给特征值 $(6,1)$：系数不同，正负个数一样。');
        drawQuad();
      },
    },
  );
}
