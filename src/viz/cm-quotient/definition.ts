/**
 * 度量、乘积与商空间
 *
 * 一句话：环面 = 把矩形的两组对边同向粘起来 —— 而「粘」的严格含义是商拓扑。
 *
 * 第一节做一条完整的三维形变：平面矩形 → 卷成圆柱 → 再弯成环面。
 * 每个接缝都精确重合（同一帧同一个公式），所以任意时刻都停得下来。
 * 第二节把镜头拉回一维：圆周 S¹ = [0,1]/{0~1}，
 * 点 [0] 的邻域在圆上是一段弧，回到基本域里却裂成两段。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { el } from '../svg';
import {
  angleOf,
  edgeCurve,
  gridCurves,
  seamNeighbourhood,
  surfacePoint,
  R1,
  R2,
  type V3,
} from './math';

const TIMER_A = timing([3.4, 4.6, 4.0]);
const TIMER_B = timing([4.0, 4.4]);

const TWO_PI = Math.PI * 2;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: V3): number => Math.hypot(a[0], a[1], a[2]) || 1;
const shrink = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export function createViz() {
  // ── 第一节：矩形 → 圆柱 → 环面 ─────────────────────────
  let scene: Scene3D | null = null;
  let lastT = 0;
  let mark = 0.55;
  const readPoint = { node: null as ReturnType<typeof readout> | null };

  const state = (t: number): { index: number; local: number; sigma: number; tau: number } => {
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const sigma = index === 0 ? smoothstep(0, 0.92, local) : 1;
    const tau = index === 0 ? 0 : index === 1 ? TWO_PI * smoothstep(0, 0.92, local) : TWO_PI;
    return { index, local, sigma, tau };
  };

  const draw3 = (t: number): void => {
    lastT = t;
    const view = scene;
    if (!view) return;
    const { index, sigma, tau } = state(t);

    view.begin();
    view.surface((u, v) => surfacePoint(u, v, sigma, tau), {
      u: [0, 1],
      v: [0, 1],
      res: [30, 30],
      fill: PALETTE.accent,
      alpha: 0.24,
      seam: true,
    });

    const mid = surfacePoint(0.5, 0.5, sigma, tau);
    const arrowTo = (from: V3, k: number): V3 =>
      add(from, shrink(sub(mid, from), k / norm(sub(mid, from))));

    if (index === 0) {
      // 要粘合的一对边：u = 0 与 u = 1
      view.curve(edgeCurve('u', 0, sigma, tau), { color: PALETTE.strong, width: 3.4 });
      view.curve(edgeCurve('u', 1, sigma, tau), {
        color: PALETTE.strong,
        width: 2.4,
        dash: '7 6',
      });
      const fade = 1 - sigma;
      if (fade > 0.05) {
        for (const at of [0, 1]) {
          const tip = surfacePoint(at, 0.2, sigma, tau);
          view.arrow(tip, arrowTo(tip, 0.5), {
            color: PALETTE.accent,
            width: 2,
            opacity: fade * 0.9,
          });
        }
      }
    } else if (index === 1) {
      // 第二轮要粘合的一对边：v = 0 与 v = 1
      view.curve(edgeCurve('v', 0, sigma, tau), { color: PALETTE.strong, width: 3.4 });
      view.curve(edgeCurve('v', 1, sigma, tau), {
        color: PALETTE.strong,
        width: 2.4,
        dash: '7 6',
      });
      const fade = Math.max(0, 1 - (tau / TWO_PI) * 3);
      if (fade > 0.05) {
        for (const at of [0, 1]) {
          const tip = surfacePoint(0.2, at, sigma, tau);
          view.arrow(tip, arrowTo(tip, 0.5), {
            color: PALETTE.accent,
            width: 2,
            opacity: fade * 0.9,
          });
        }
      }
    } else {
      // 环面：两族网格线 + 两条接缝
      for (const line of gridCurves(sigma, tau, 8)) {
        view.curve(line.points, { color: PALETTE.accentSoft, width: 1, opacity: 0.42 });
      }
      view.curve(edgeCurve('u', 0, sigma, tau), { color: PALETTE.strong, width: 3 });
      view.curve(edgeCurve('v', 0, sigma, tau), { color: PALETTE.strong, width: 3 });
    }

    // 标记点：一直沿 v 方向的那一圈走
    const p = surfacePoint(0.5, mark, sigma, tau);
    view.curve(edgeCurve('u', 0.5, sigma, tau), {
      color: PALETTE.accent,
      width: 1.6,
      opacity: 0.55,
      dash: '3 5',
    });
    view.point(p, { color: PALETTE.strong, radius: 5.2 });
    view.end();

    readPoint.node?.set(`(0.50, ${mark.toFixed(2)})`);
  };

  // ── 第二节：商拓扑，两段邻域 ────────────────────────────
  let svgB: SVGSVGElement | null = null;
  let layerB: SVGGElement | null = null;
  let eps = 0.18;
  let lastT2 = 0;
  const readNbhd = { node: null as ReturnType<typeof readout> | null };

  const X0 = 110;
  const X1 = 550;
  const BAR_Y = 120;
  const BAR_H = 28;
  const CX = 330;
  const CY = 372;
  const RAD = 118;
  const toX = (s: number): number => X0 + (X1 - X0) * s;

  const buildB = (host: HTMLElement): void => {
    const svg = el('svg', {
      class: 'viz__plot',
      viewBox: '0 0 660 520',
      role: 'img',
      'aria-label': '圆周上一点的两个邻域段',
    });
    layerB = el('g', {});
    svg.append(layerB);
    svgB = svg;
    host.append(svg);
  };

  const drawBs = (t: number): void => {
    const layer = layerB;
    if (!layer || !svgB) return;
    lastT2 = t;
    const { index } = phaseOf(t, TIMER_B.ends);
    layer.replaceChildren();

    // 圆：S¹ = [0,1]/{0~1}
    layer.append(
      el('circle', {
        cx: CX,
        cy: CY,
        r: RAD,
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2,
      }),
    );
    // 圆心到粘合点的半径，帮助看出「0 就是 1」
    layer.append(
      el('line', {
        x1: CX,
        y1: CY,
        x2: CX,
        y2: CY - RAD,
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1,
        'stroke-dasharray': '3 5',
      }),
    );

    // 基本域 [0,1]
    layer.append(
      el('rect', {
        x: X0,
        y: BAR_Y,
        width: X1 - X0,
        height: BAR_H,
        rx: 14,
        fill: 'var(--bm-chart-area)',
      }),
    );
    for (const [s, name] of [
      [0, '0'],
      [1, '1'],
    ] as const) {
      layer.append(
        el('line', {
          x1: toX(s),
          y1: BAR_Y + BAR_H + 4,
          x2: toX(s),
          y2: BAR_Y + BAR_H + 16,
          stroke: 'var(--bm-chart-tick)',
          'stroke-width': 1.6,
        }),
      );
      const label = el('text', {
        x: toX(s),
        y: BAR_Y + BAR_H + 34,
        'text-anchor': 'middle',
        class: 'kit-plot__text',
        fill: 'var(--bm-fg-muted)',
      });
      label.textContent = name;
      layer.append(label);
    }

    // 两端都送到圆上同一个点：这就是粘合
    const seamX = CX;
    const seamY = CY - RAD;
    for (const s of [0, 1]) {
      layer.append(
        el('line', {
          x1: toX(s),
          y1: BAR_Y + BAR_H,
          x2: seamX,
          y2: seamY,
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 1.2,
          'stroke-dasharray': '4 5',
          opacity: 0.8,
        }),
      );
    }
    layer.append(
      el('circle', { cx: seamX, cy: seamY, r: 6, fill: 'var(--bm-chart-dot)' }),
    );
    const seamLabel = el('text', {
      x: seamX + 14,
      y: seamY - 6,
      class: 'kit-plot__text',
      'font-size': 12,
      fill: 'var(--bm-fg-strong)',
    });
    seamLabel.textContent = '[0] = [1]';
    layer.append(seamLabel);

    // 邻域：圆上一段弧，基本域里两段
    if (index === 1) {
      const nb = seamNeighbourhood(eps);
      const arc: string[] = [];
      const steps = 48;
      for (let i = 0; i <= steps; i += 1) {
        const a = nb.arcFrom + ((nb.arcTo - nb.arcFrom) * i) / steps;
        arc.push(`${CX + RAD * Math.cos(a)} ${CY + RAD * Math.sin(a)}`);
      }
      layer.append(
        el('polyline', {
          points: arc.join(' '),
          fill: 'none',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 7,
          'stroke-linecap': 'round',
          opacity: 0.75,
        }),
      );

      // 左段：蓝色；右段：暖色 —— 它才是「多出来那一段」
      layer.append(
        el('rect', {
          x: toX(nb.left[0]),
          y: BAR_Y,
          width: toX(nb.left[1]) - toX(nb.left[0]),
          height: BAR_H,
          rx: 8,
          fill: 'var(--bm-chart-fill)',
        }),
      );
      layer.append(
        el('rect', {
          x: toX(nb.right[0]),
          y: BAR_Y,
          width: toX(nb.right[1]) - toX(nb.right[0]),
          height: BAR_H,
          rx: 8,
          fill: 'var(--bm-chart-gap)',
        }),
      );

      // 把弧的两端接到基本域的两段上
      for (const [a, s] of [
        [nb.arcFrom, nb.left[1]],
        [nb.arcTo, nb.right[0]],
      ] as const) {
        layer.append(
          el('line', {
            x1: CX + RAD * Math.cos(a),
            y1: CY + RAD * Math.sin(a),
            x2: toX(s),
            y2: BAR_Y + BAR_H,
            stroke: 'var(--bm-chart-outline)',
            'stroke-width': 1.2,
            'stroke-dasharray': '3 4',
          }),
        );
      }

      const note = el('text', {
        x: toX(nb.right[0]),
        y: BAR_Y - 14,
        'text-anchor': 'end',
        class: 'kit-plot__text',
        'font-size': 12,
        fill: 'var(--bm-status-warning)',
      });
      note.textContent = '另一段（0 和 1 是同一个点）';
      layer.append(note);

      readNbhd.node?.set(`[0, ${eps.toFixed(2)}] ∪ [${(1 - eps).toFixed(2)}, 1]`);
    } else {
      readNbhd.node?.set('圆周上的一段弧 → 基本域里的两段');
    }

    // 走一圈的标记点：越过 1 就跳回 0，而圆上是连续的
    const s = ((t * 2) % 1 + 1) % 1;
    layer.append(
      el('circle', { cx: toX(s), cy: BAR_Y + BAR_H / 2, r: 6, fill: 'var(--bm-chart-dot)' }),
    );
    const a = angleOf(s);
    layer.append(
      el('circle', {
        cx: CX + RAD * Math.cos(a),
        cy: CY + RAD * Math.sin(a),
        r: 7,
        fill: 'var(--bm-chart-dot)',
      }),
    );
  };

  return lesson(
    {
      title: '把对边粘成环面',
      intro: '一块平面区域，两组对边分别同向粘合 —— 得到的曲面就是环面。',
      seconds: [3.4, 4.6, 4.0],
      captions: [
        '先把两条对边卷起来粘住：得到一圈柱子，也就是圆柱。',
        '再把柱子的两端弯到一起 —— 两组对边都粘上，就是环面。',
        '环面上每个点记着两个角度：$u$ 绕管子，$v$ 绕主圆。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 10';
        host.append(box);
        scene = new Scene3D(box, {
          yaw: -0.66,
          pitch: 0.44,
          padding: 0.2,
          label: '矩形卷成圆柱、再弯成环面的三维形变',
        });
        scene.onChange = () => draw3(lastT);
        draw3(0);
        return () => {
          scene?.destroy();
          scene = null;
        };
      },
      mountPanel(host) {
        slider(host, {
          label: '标记点沿 v 的位置',
          min: 0,
          max: 1,
          step: 0.01,
          value: mark,
          onInput(value) {
            mark = value;
            draw3(lastT);
          },
        });
        readPoint.node = readout(host, { label: '标记点 (u, v)' });
        hint(host, '把标记点拖到 $v=1$：它正好落回 $v=0$ 的位置 —— 两端是同一圈。');
        card(host, {
          title: '为什么是环面',
          body: '矩形的两组对边同向粘合，得到 $S^1\\times S^1$ —— 两个圆周的乘积。',
          formula: 'T^2=[0,1]^2/\\!\\sim',
        });
        hint(
          host,
          `为了能完全落在三维空间里，这里的基本域是 ${(2 * Math.PI * R2).toFixed(1)} × ${(2 * Math.PI * R1).toFixed(1)} 的矩形（长宽比约 ${(R1 / R2).toFixed(1)}）；边长比例不影响拓扑。`,
        );
      },
      update(t) {
        draw3(t);
      },
    },
    {
      title: '商拓扑：一个点，两段邻域',
      intro: '把区间两端粘成一点，得到圆周 $S^1$。看看「$[0]$ 的邻域」长什么样。',
      seconds: [4.0, 4.4],
      captions: [
        '从 0 一路走到 1：在圆上这是绕了一圈回到起点。',
        '同一个邻域：圆上是一段弧，回到基本域里却裂成两段。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        buildB(host);
        drawBs(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '邻域半径 ε',
          min: 0.04,
          max: 0.45,
          step: 0.01,
          value: eps,
          onInput(value) {
            eps = value;
            drawBs(lastT2);
          },
        });
        readNbhd.node = readout(host, { label: '[0] 的邻域（基本域里）' });
        hint(host, '拖 $\\varepsilon$，看圆上那段弧与基本域里的两段一起变宽、变窄。');
        card(host, {
          title: '商映射',
          body: '把基本域里的开集，连同它在粘合边上的另一份，一起做成商空间的开集。',
          formula: '\\pi^{-1}(U)\\ \\text{开}',
        });
      },
      update(t) {
        drawBs(t);
      },
    },
  );
}