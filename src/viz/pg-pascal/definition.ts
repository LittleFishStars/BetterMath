/**
 * Pascal 定理与对偶
 *
 * 第一节看内接六边形三对对边的交点怎样落成一条直线；
 * 第二节看对偶的 Brianchon 构型：外切六边形的三条对角线交于一点。
 * 第三节把六边形的一个顶点交给读者拖动，共线/共点始终成立。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  RADIUS,
  affine,
  brianchon,
  clipLine,
  lineThroughPoints,
  pascal,
  type Vec2,
  type Vec3,
} from './math';

const DEG = Math.PI / 180;
const PASCAL_ANGLES = [5.2, 70.5, 86.4, 101.3, 179.4, 268].map((d) => d * DEG);
const BRIAN_ANGLES = [54.2, 89.2, 168.9, 199.9, 270.5, 345.5].map((d) => d * DEG);
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
const WINDOW: [number, number, number, number] = [-7.5, 7.5, -3.6, 4.2];

function circle(plot: Plot): void {
  plot.circle(0, 0, Math.abs(plot.sx(RADIUS) - plot.sx(0)), {
    stroke: 'var(--bm-chart-line)',
    width: 2,
  });
}

function polygon(plot: Plot, vertices: readonly Vec3[], alpha = 1): void {
  for (let i = 0; i < vertices.length; i += 1) {
    const a = affine(vertices[i]);
    const b = affine(vertices[(i + 1) % vertices.length]);
    if (a && b) plot.segment(a, b, { color: 'var(--bm-chart-line)', width: 2, opacity: alpha });
  }
}

function line(plot: Plot, coefficients: Vec3, color: string, dash?: string, alpha = 1): void {
  const ends = clipLine(coefficients, ...WINDOW);
  if (!ends) return;
  plot.segment(ends[0], ends[1], {
    color,
    width: 1.5,
    ...(dash ? { dash } : {}),
    opacity: alpha,
  });
}

function point(plot: Plot, p: Vec3, label: string, strong = false): void {
  const at = affine(p);
  if (!at) return;
  plot.dot(at[0], at[1], {
    r: strong ? 5.5 : 4,
    fill: strong ? 'var(--bm-accent)' : 'var(--bm-chart-dot)',
    label,
    labelAt: 'right',
  });
}

export function createViz() {
  let stage: Plot | null = null;
  let lab: Plot | null = null;
  let residualRead: ReturnType<typeof readout> | null = null;
  let beta = PASCAL_ANGLES[2];

  const drawLab = (): void => {
    const plot = lab;
    if (!plot) return;
    const angles = [...PASCAL_ANGLES];
    angles[2] = beta;
    const data = pascal(angles);
    if (!data) return;

    plot.clear();
    circle(plot);
    polygon(plot, data.vertices);
    for (const [i, v] of data.vertices.entries()) point(plot, v, NAMES[i]);
    for (const [i, x] of data.intersections.entries()) {
      const at = affine(x);
      if (!at) continue;
      line(plot, data.sides[i], 'var(--bm-chart-outline)', '4 4', 0.85);
      line(plot, data.sides[i + 3], 'var(--bm-chart-outline)', '4 4', 0.85);
      point(plot, x, ['X', 'Y', 'Z'][i], true);
    }
    const xs = data.intersections.map(affine).filter((p): p is Vec2 => p !== null);
    if (xs.length === 3) line(plot, lineThroughPoints(xs[0], xs[2]), 'var(--bm-accent)');
    residualRead?.set(data.residual.toExponential(1));
  };

  return lesson(
    {
      title: '三对对边的交点',
      intro: '在圆上任取六点，连成内接六边形。',
      seconds: [2.6, 3.6, 3.0],
      captions: [
        '圆上任取六点 $A,B,C,D,E,F$。',
        '延长三对对边，交于 $X,Y,Z$。',
        '$X,Y,Z$ 共线：这就是 Pascal 线。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        stage = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-6.2, 6.2],
          yDomain: [-3.6, 4.2],
          padding: [28, 32, 40, 46],
          equal: true,
        });
      },
      mountPanel(host) {
        card(host, {
          title: 'Pascal 定理',
          body: '内接六边形的三对对边交点共线。',
          formula: 'X=AB\\cap DE,\\;Y=BC\\cap EF,\\;Z=CD\\cap FA',
        });
        hint(host, '拖下一节的顶点 $C$，看三交点是否仍共线。');
      },
      update(_t, phase) {
        const plot = stage;
        if (!plot) return;
        const data = pascal(PASCAL_ANGLES);
        if (!data) return;
        plot.clear();
        circle(plot);
        polygon(plot, data.vertices, phase.index === 0 ? 1 : 0.7);
        for (const [i, v] of data.vertices.entries()) point(plot, v, NAMES[i]);

        if (phase.index === 0) return;
        const alpha = smoothstep(0.05, 0.75, phase.local);
        for (const [i, x] of data.intersections.entries()) {
          point(plot, x, ['X', 'Y', 'Z'][i], true);
          line(plot, data.sides[i], 'var(--bm-chart-outline)', '4 4', alpha * 0.8);
          line(plot, data.sides[i + 3], 'var(--bm-chart-outline)', '4 4', alpha * 0.8);
        }
        if (phase.index === 2) {
          const xs = data.intersections.map(affine).filter((p): p is Vec2 => p !== null);
          if (xs.length === 3) {
            line(plot, lineThroughPoints(xs[0], xs[2]), 'var(--bm-accent)', undefined, alpha);
          }
        }
      },
    },
    {
      title: '对偶：Brianchon 定理',
      intro: '把点与线互换：圆的外切六边形会怎样？',
      seconds: [2.6, 3.4, 2.8],
      captions: [
        '在圆外作六条切线，围成外切六边形。',
        '连接三对对顶点，得到三条对角线。',
        '三条对角线交于一点 —— Brianchon。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        stage = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-6.2, 6.2],
          yDomain: [-3.6, 4.2],
          padding: [28, 32, 40, 46],
          equal: true,
        });
      },
      mountPanel(host) {
        card(host, {
          title: '对偶原理',
          body: '点 ↔ 线、相交 ↔ 共线，互换后定理仍成立。',
          formula: '\\text{Pascal}\\ \\longleftrightarrow\\ \\text{Brianchon}',
        });
      },
      update(_t, phase) {
        const plot = stage;
        if (!plot) return;
        const data = brianchon(BRIAN_ANGLES);
        if (!data) return;
        const alpha = smoothstep(0.05, 0.8, phase.local);
        plot.clear();
        circle(plot);
        polygon(plot, data.vertices, phase.index === 0 ? alpha : 0.85);
        if (phase.index === 0) return;

        const diagAlpha = phase.index === 1 ? smoothstep(0.05, 0.8, phase.local) : 1;
        for (const [i, d] of data.diagonals.entries()) {
          line(plot, d, i === 2 ? 'var(--bm-accent)' : 'var(--bm-chart-outline)', i === 2 ? undefined : '4 4', diagAlpha);
        }
        if (phase.index === 2) {
          point(plot, data.concurrency, 'O', true);
        }
      },
    },
    {
      title: '拖一个顶点',
      intro: '改变六边形，定理依然管用。',
      captions: ['拖动 $C$，三个交点始终共线，残差保持为 $0$。'],
      mountFigure(host) {
        lab = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-6.2, 6.2],
          yDomain: [-3.6, 4.2],
          padding: [28, 32, 40, 46],
          equal: true,
        });
        drawLab();
      },
      mountPanel(host) {
        slider(host, {
          label: '顶点 C 的角度',
          min: 65,
          max: 130,
          step: 1,
          value: beta / DEG,
          onInput(value) {
            beta = value * DEG;
            drawLab();
          },
        });
        residualRead = readout(host, {
          label: '共线残差',
          hint: '浮点残差，越接近 0 越共线',
        });
        drawLab();
      },
    },
  );
}
