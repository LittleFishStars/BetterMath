/**
 * 切映射与子流形
 *
 * 一句话：映射把「域里的切向量」按它的微分线性地送到「像的切向量」，
 * 而这个线性映射处处满秩，就叫浸入；再要求到像上是同胚，才叫嵌入。
 *
 * 第一节（动 + 交互，3 幕）：域平面上的两个基向量，被 F 推前成像点的两个切向量；
 *   再把任意 a∂u + b∂v 推前，验证它是线性的（平行四边形还是平行四边形）。
 * 第二节（交互）：三条曲线并排 —— 圆是嵌入，尖点不是浸入，8 字是浸入但不嵌入。
 */
import { smoothstep, timing, phaseOf } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import {
  curveSamples,
  curvePoint,
  dFdu,
  dFdv,
  graphPoint,
  minSpeed,
  norm3,
  paramRange,
  pushforward,
  speed,
  verdictOf,
  type CurveKind,
  type V3,
} from './math';

const TIMER = timing([2.8, 3.4, 3.4]);

const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const smul = (s: number, a: V3): V3 => [a[0] * s, a[1] * s, a[2] * s];

/** 域里的取点与域平面的高度 */
const U0 = 0.5;
const V0 = -0.42;
const PLANE_Z = -1.28;
/** 域里箭头的长度（世界单位） */
const EDGE = 0.34;

const ORDER: readonly CurveKind[] = ['circle', 'cusp', 'eight'];
const LABEL: Record<CurveKind, string> = {
  circle: '圆：嵌入',
  cusp: '尖点：不是浸入',
  eight: '8 字：浸入不嵌入',
};

export function createViz() {
  // ── 第一节：推前 ────────────────────────────────────────
  let scene: Scene3D | null = null;
  let lastT = 0;
  const test = { a: 0.7, b: 0.5 };
  let reads: {
    vec: ReturnType<typeof readout>;
    image: ReturnType<typeof readout>;
  } | null = null;

  const drawMap = (t: number): void => {
    lastT = t;
    const view = scene;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER.ends);

    // 第一幕只有域；第二幕像曲面淡入；第三幕再画测试向量
    const mapIn = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.55, local) : 1;
    const testIn = index >= 2 ? smoothstep(0.1, 0.55, local) : 0;

    const dom = [U0, V0, PLANE_Z] as const;
    const q = graphPoint(U0, V0);
    const pu = dFdu(U0, V0);
    const pv = dFdv(U0, V0);

    view.begin();

    // 域：一张 z = 常数的方格平面，代表 R²
    view.surface((u, v) => [u, v, PLANE_Z], {
      u: [-1.2, 1.2],
      v: [-1.2, 1.2],
      res: 8,
      fill: PALETTE.accent,
      alpha: 0.05,
      seam: false,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.18,
    });

    // 像：F 的图像曲面
    if (mapIn > 0.01) {
      view.surface((u, v) => graphPoint(u, v), {
        u: [-1.2, 1.2],
        v: [-1.2, 1.2],
        res: 20,
        fill: PALETTE.accent,
        alpha: 0.18 * mapIn,
        seam: true,
      });
    }

    // 域点 → 像点 的虚线（「同一个点，换了个地方」）
    view.curve([dom, q], {
      color: PALETTE.muted,
      width: 1.2,
      dash: '4 4',
      opacity: 0.55 + 0.35 * mapIn,
    });
    view.point(dom, { color: PALETTE.strong, radius: 4 });
    view.label(addV(dom, [0, 0, -0.14]), '(u, v)');

    // 域里的两个坐标方向
    view.arrow(dom, addV(dom, [EDGE, 0, 0]), { color: PALETTE.strong, width: 2 });
    view.arrow(dom, addV(dom, [0, EDGE, 0]), { color: PALETTE.strong, width: 2 });
    view.label(addV(dom, [EDGE, 0.06, 0]), '∂u', { size: 12 });
    view.label(addV(dom, [0.06, EDGE, 0]), '∂v', { size: 12 });

    if (mapIn > 0.01) {
      // 推前：两根箭头
      view.arrow(q, addV(q, smul(EDGE, pu)), {
        color: PALETTE.strong,
        width: 2,
        opacity: mapIn,
      });
      view.arrow(q, addV(q, smul(EDGE, pv)), {
        color: PALETTE.strong,
        width: 2,
        opacity: mapIn,
      });
      view.point(q, { color: PALETTE.strong, radius: 4.2 });
      view.label(addV(q, [0, 0, 0.12]), 'F(u, v)');

      // 像点处的切平面（只描边，不填充）
      const corner = (a: number, b: number): V3 =>
        addV(q, addV(smul(EDGE * a, pu), smul(EDGE * b, pv)));
      view.polygon(
        [corner(-1.1, -1.1), corner(1.1, -1.1), corner(1.1, 1.1), corner(-1.1, 1.1)],
        {
          fill: PALETTE.accent,
          alpha: 0,
          outline: PALETTE.muted,
          outlineDash: '5 4',
          outlineAlpha: 0.7 * mapIn,
        },
      );
    }

    // 第三幕：任意 v = a∂u + b∂v 与它的像
    if (testIn > 0.01) {
      const { a, b } = test;
      view.arrow(dom, addV(dom, [EDGE * a, EDGE * b, 0]), {
        color: PALETTE.line,
        width: 2.6,
        opacity: testIn,
      });
      view.label(addV(dom, [EDGE * a * 1.1, EDGE * b * 1.1, 0]), 'v', {
        color: PALETTE.line,
        size: 12,
      });

      const image = pushforward(U0, V0, a, b);
      view.arrow(q, addV(q, smul(EDGE, image)), {
        color: PALETTE.line,
        width: 2.6,
        opacity: testIn,
      });
      view.label(addV(q, smul(EDGE * 1.12, image)), 'dF(v)', {
        color: PALETTE.line,
        size: 12,
      });

      // 平行四边形：域里由 a、b 张成，像里也由 a、b 张成 —— 线性
      view.polygon(
        [
          dom,
          addV(dom, [EDGE * a, 0, 0]),
          addV(dom, [EDGE * a, EDGE * b, 0]),
          addV(dom, [0, EDGE * b, 0]),
        ],
        { fill: PALETTE.line, alpha: 0.16 * testIn, outline: PALETTE.line, outlineAlpha: 0.55 * testIn },
      );
    }

    view.end();

    const image = pushforward(U0, V0, test.a, test.b);
    reads?.vec.set(`(${test.a.toFixed(2)}, ${test.b.toFixed(2)})`);
    reads?.image.set(
      `(${image[0].toFixed(2)}, ${image[1].toFixed(2)}, ${image[2].toFixed(2)})  ·  |dF(v)| = ${norm3(image).toFixed(2)}`,
    );
  };

  // ── 第二节：三条曲线 ────────────────────────────────────
  let plot: Plot | null = null;
  const probe = { s: 0.18 };
  let readsC: {
    circle: ReturnType<typeof readout>;
    cusp: ReturnType<typeof readout>;
    eight: ReturnType<typeof readout>;
  } | null = null;

  const drawCurves = (): void => {
    const view = plot;
    if (!view) return;
    const s = probe.s;

    view.clear();
    view.axes({ xLabel: '', yLabel: '', grid: false, xTicks: 4, yTicks: 4 });

    for (const kind of ORDER) {
      const path = curveSamples(kind);
      view.curve(path, {
        color: 'var(--bm-chart-line)',
        width: 2.4,
        opacity: kind === 'circle' ? 0.9 : 0.85,
      });

      const [from, to] = paramRange(kind);
      const at = from + (to - from) * s;
      const [px, py] = curvePoint(kind, at);

      // 探针 + 速度箭头（同一比例尺；太长的截断，读数里给真值）
      const eps = 1e-4;
      const [ax, ay] = curvePoint(kind, at - eps);
      const [bx, by] = curvePoint(kind, at + eps);
      const dx = (bx - ax) / (2 * eps);
      const dy = (by - ay) / (2 * eps);
      const len = Math.hypot(dx, dy) || 1;
      const shown = Math.min(0.95, 0.34 * len);
      view.arrow([px, py], [px + (dx / len) * shown, py + (dy / len) * shown], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        opacity: len < 1e-3 ? 0 : 1,
      });
      view.dot(px, py, { r: 4.6, fill: 'var(--bm-chart-dot)' });

      // 曲线名
      view.text(px, py + (kind === 'cusp' ? 0.42 : 0.34), LABEL[kind], {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });

      if (kind === 'cusp') {
        // 速度为零的那一点单独圈出来
        const [cx, cy] = curvePoint('cusp', 0);
        view.circle(cx, cy, 7, { stroke: 'var(--bm-chart-gap)', width: 1.6, dash: '3 3' });
      }
      if (kind === 'eight') {
        // 自交点：两个参数都打到这里
        const [cx, cy] = curvePoint('eight', 0);
        view.circle(cx, cy, 8, { stroke: 'var(--bm-chart-gap)', width: 1.6, dash: '3 3' });
      }
    }

    readsC?.circle.set(`${speed('circle', Math.PI * 2 * s).toFixed(2)}`);
    readsC?.cusp.set(`${speed('cusp', -1.15 + 2.3 * s).toFixed(2)}`);
    readsC?.eight.set(`${speed('eight', Math.PI * 2 * s).toFixed(2)}`);
  };

  const verdictText = ORDER.map((kind) => {
    const v = verdictOf(kind);
    return `${LABEL[kind]} —— ${v.reason}`;
  }).join('；');

  // 最小速度：只算一次，写在卡片里
  const minCusp = minSpeed('cusp');

  return lesson(
    {
      title: '把切向量推前',
      intro: '域里的一点有一束切向量，映射把它按 dF 送到像点的那一束里。',
      seconds: [2.8, 3.4, 3.4],
      captions: [
        '域里取一点，两个坐标方向 $\\partial_u,\\partial_v$ 就是它的切向量。',
        '映射 $F$ 把它们推前，得到像点处的两个切向量。',
        '$dF$ 是线性的：域里的平行四边形，推前还是平行四边形。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        scene = new Scene3D(host, {
          yaw: -0.58,
          pitch: 0.52,
          padding: 0.18,
          label: '域平面、像曲面与推前的切向量',
        });
        scene.onChange = () => drawMap(lastT);
        drawMap(0);
      },
      mountPanel(host) {
        reads = {
          vec: readout(host, { label: 'v = a·∂u + b·∂v' }),
          image: readout(host, { label: 'dF(v)' }),
        };
        slider(host, {
          label: '系数 a',
          min: -1.4,
          max: 1.4,
          step: 0.01,
          value: test.a,
          onInput(value) {
            test.a = value;
            drawMap(lastT);
          },
        });
        slider(host, {
          label: '系数 b',
          min: -1.4,
          max: 1.4,
          step: 0.01,
          value: test.b,
          onInput(value) {
            test.b = value;
            drawMap(lastT);
          },
        });
        card(host, {
          title: '微分',
          body: '切映射就是雅可比矩阵：把系数组 $(a,b)$ 线性地送到像空间的向量。',
          formula: 'dF_p(v)=a\\,F_u(p)+b\\,F_v(p)',
        });
      },
      update(t) {
        drawMap(t);
      },
    },
    {
      title: '浸入还是嵌入',
      intro: '同样是「把一条曲线放进平面」，差别在速度是否处处不为零、以及有没有重复。',
      captions: ['拖探针：圆处处不停，尖点停了一下，8 字叠过一次。'],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 720,
          height: 420,
          xDomain: [-3.5, 3.5],
          yDomain: [-1.5, 1.5],
          equal: true,
        });
        drawCurves();
      },
      mountPanel(host) {
        readsC = {
          circle: readout(host, { label: '圆的 |γ′|' }),
          cusp: readout(host, { label: '尖点的 |γ′|' }),
          eight: readout(host, { label: '8 字的 |γ′|' }),
        };
        slider(host, {
          label: '探针位置',
          min: 0,
          max: 1,
          step: 0.005,
          value: probe.s,
          onInput(value) {
            probe.s = value;
            drawCurves();
          },
        });
        card(host, {
          title: '三条曲线的判定',
          body: '浸入只看 $dF$ 是否处处满秩；嵌入还要加上「到像上是同胚」。',
          formula: '\\gamma:\\ S^1\\to\\mathbb{R}^2',
        });
        hint(
          host,
          `拖「探针位置」扫一遍：${verdictText}。尖点最低速度 ${minCusp.value.toFixed(2)}（参数 ${minCusp.at.toFixed(2)}）。`,
        );
      },
      update() {
        // 本节由滑杆驱动，没有时间轴
      },
    },
  );
}
