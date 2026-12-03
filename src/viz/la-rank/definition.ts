/**
 * 向量组的秩与线性相关性
 *
 * 一句话：秩就是张成空间的维数；三个向量共面 ⇔ 平行六面体体积为 0。
 *
 * 第一节（3 幕，可旋转三维）：两个向量张成平面，第三个先落在平面里；
 *   把它抬起来，平行六面体出现，体积 = |det|，秩从 2 变成 3。
 * 第二节（交互）：在平面里拖三个向量，看秩掉到 1、关系式随之出现。
 */
import { clamp, fmt, smoothstep, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { hint, readout } from '../kit/panel';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { analysePlane, boxEdges, det3, thirdVector, V1, V2 } from './math';

const TIMER = timing([3.0, 4.0, 3.0]);
const ENDS = TIMER.ends;

export function createViz(): VizDefinition {
  // ── 第一节：三维 ────────────────────────────────────────
  let scene: Scene3D | null = null;
  let volumeOut: ReturnType<typeof readout> | null = null;
  let rankOut: ReturnType<typeof readout> | null = null;
  let lastT = 0;

  const drawScene = (t: number): void => {
    const s = scene;
    if (!s) return;
    lastT = t;

    const { index, local } = phaseOf(t, ENDS);
    const h = index === 0 ? 0 : index === 1 ? 0.8 * smoothstep(0.08, 0.8, local) : 0.8;
    const v3 = thirdVector(h);
    const volume = Math.abs(det3(V1, V2, v3));
    const base = thirdVector(0);

    s.begin();
    // 张成平面：辅助面只给很淡的填充 + 虚线轮廓
    s.plane([0, 0, 0], V1, V2, {
      fill: PALETTE.accent,
      alpha: 0.07,
      outline: PALETTE.muted,
      outlineDash: '5 5',
      outlineAlpha: 0.55,
    });

    // 平行六面体的棱：体积一出现就画
    if (volume > 1e-4) {
      for (const [a, b] of boxEdges(V1, V2, v3)) {
        s.curve([a, b], { color: PALETTE.accentSoft, width: 1.1, opacity: 0.5 });
      }
    }

    // 抬升的虚线，从平面上的位置到 v₃
    if (h > 1e-3) {
      s.curve([base, v3], { color: PALETTE.muted, width: 1.2, dash: '4 4', opacity: 0.8 });
      s.point(base, { color: PALETTE.muted, radius: 2.4 });
      s.label([(base[0] + v3[0]) / 2, (base[1] + v3[1]) / 2, (base[2] + v3[2]) / 2], 'h', {
        color: PALETTE.muted,
        size: 12,
      });
    }

    s.arrow([0, 0, 0], V1, { color: PALETTE.accent, width: 2.4 });
    s.arrow([0, 0, 0], V2, { color: PALETTE.accentSoft, width: 2.4 });
    s.arrow([0, 0, 0], v3, { color: PALETTE.strong, width: 2.6 });
    s.label(V1, 'v₁', { color: PALETTE.accent, size: 13 });
    s.label(V2, 'v₂', { color: PALETTE.accentSoft, size: 13 });
    s.label(v3, 'v₃', { color: PALETTE.strong, size: 13 });
    s.end();

    volumeOut?.set(volume.toFixed(2));
    rankOut?.set(volume > 1e-6 ? '3' : '2');
  };

  // ── 第二节：平面内拖动 ──────────────────────────────────
  const SIZE = 560;
  const HALF = SIZE / 2;
  const UNIT = 72;
  const LIMIT = 3.2;

  const toScreenX = (x: number): number => HALF + x * UNIT;
  const toScreenY = (y: number): number => HALF - y * UNIT;

  let svgEl: SVGSVGElement | null = null;
  let planeRoot: SVGGElement | null = null;
  let spanOut: ReturnType<typeof readout> | null = null;
  let planeRankOut: ReturnType<typeof readout> | null = null;

  const vectors: { v1: [number, number]; v2: [number, number]; v3: [number, number] } = {
    v1: [2, 0.6],
    v2: [0.5, 1.8],
    v3: [1.4, 2.2],
  };
  let dragging: 'v1' | 'v2' | 'v3' | null = null;

  const label = (x: number, y: number, content: string, color: string, anchor: 'start' | 'middle' | 'end' = 'start'): void => {
    if (!planeRoot) return;
    const node = el('text', {
      x,
      y,
      'text-anchor': anchor,
      'font-size': 14,
      'font-weight': 500,
      fill: color,
    });
    node.textContent = content;
    planeRoot.append(node);
  };

  const drawArrow = (
    from: [number, number],
    to: [number, number],
    color: string,
    name: string,
    data: string,
  ): void => {
    const g = planeRoot;
    if (!g) return;
    const x1 = toScreenX(from[0]);
    const y1 = toScreenY(from[1]);
    const x2 = toScreenX(to[0]);
    const y2 = toScreenY(to[1]);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = 10;

    g.append(
      el('line', {
        x1,
        y1,
        x2: x2 - Math.cos(angle) * head * 0.8,
        y2: y2 - Math.sin(angle) * head * 0.8,
        stroke: color,
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      }),
    );
    const p1 = [x2 - Math.cos(angle - 0.42) * head, y2 - Math.sin(angle - 0.42) * head];
    const p2 = [x2 - Math.cos(angle + 0.42) * head, y2 - Math.sin(angle + 0.42) * head];
    g.append(el('polygon', { points: `${x2},${y2} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`, fill: color }));

    label(x2 + Math.cos(angle) * 16, y2 + Math.sin(angle) * 16 + 5, name, color, 'middle');

    // 端点：可见小球 + 透明的大命中区
    g.append(el('circle', { cx: x2, cy: y2, r: 6, fill: 'var(--bm-bg-canvas)', stroke: color, 'stroke-width': 2.5 }));
    const hit = el('circle', {
      cx: x2,
      cy: y2,
      r: 20,
      fill: 'transparent',
      'data-vec': data,
      style: 'cursor: grab',
    });
    g.append(hit);
  };

  const drawPlane = (): void => {
    const g = planeRoot;
    if (!g) return;
    g.replaceChildren();

    for (let k = -3; k <= 3; k += 1) {
      if (k === 0) continue;
      g.append(
        el('line', {
          x1: toScreenX(k),
          y1: toScreenY(-3.2),
          x2: toScreenX(k),
          y2: toScreenY(3.2),
          stroke: 'var(--bm-chart-grid)',
          'stroke-width': 1,
        }),
      );
      g.append(
        el('line', {
          x1: toScreenX(-3.2),
          y1: toScreenY(k),
          x2: toScreenX(3.2),
          y2: toScreenY(k),
          stroke: 'var(--bm-chart-grid)',
          'stroke-width': 1,
        }),
      );
    }

    g.append(
      el('line', {
        x1: toScreenX(-3.2),
        y1: HALF,
        x2: toScreenX(3.2),
        y2: HALF,
        stroke: 'var(--bm-chart-axis)',
        'stroke-width': 1.4,
      }),
    );
    g.append(
      el('line', {
        x1: HALF,
        y1: toScreenY(-3.2),
        x2: HALF,
        y2: toScreenY(3.2),
        stroke: 'var(--bm-chart-axis)',
        'stroke-width': 1.4,
      }),
    );

    drawArrow([0, 0], vectors.v1, 'var(--bm-accent)', 'v₁', 'v1');
    drawArrow([0, 0], vectors.v2, 'var(--bm-chart-dot)', 'v₂', 'v2');
    drawArrow([0, 0], vectors.v3, 'var(--bm-fg-strong)', 'v₃', 'v3');

    const relation = analysePlane(vectors.v1, vectors.v2, vectors.v3);
    let line = '';
    if (relation.alpha !== null && relation.beta !== null) {
      line = `v₃ = ${fmt(relation.alpha, 2)}·v₁ + ${fmt(relation.beta, 2)}·v₂`;
    } else if (relation.collinear) {
      line =
        relation.collinear.which === 'v2'
          ? `v₂ = ${fmt(relation.collinear.k, 2)}·v₁（v₃ 在直线外）`
          : `v₁ = ${fmt(relation.collinear.k, 2)}·v₂（v₃ 在直线外）`;
    } else if (relation.rank === 1) {
      line = '三个向量共线：只张成一条直线';
    } else {
      line = '三个都是零向量';
    }
    label(HALF, SIZE - 24, line, 'var(--bm-fg-strong)', 'middle');

    label(24, 34, `秩 = ${relation.rank}`, 'var(--bm-accent)');
    label(24, 56, '拖动三个端点', 'var(--bm-fg-muted)');

    planeRankOut?.set(`${relation.rank}`);
    spanOut?.set(relation.rank === 2 ? '整个平面' : relation.rank === 1 ? '一条直线' : '原点');
  };

  const fromEvent = (event: PointerEvent): [number, number] => {
    const svg = svgEl;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * SIZE;
    const y = ((event.clientY - rect.top) / rect.height) * SIZE;
    return [
      clamp((x - HALF) / UNIT, -LIMIT, LIMIT),
      clamp((HALF - y) / UNIT, -LIMIT, LIMIT),
    ];
  };

  return lesson(
    {
      title: '一、秩是张成空间的维数',
      intro: '两个向量张成一张平面；第三个向量在不在平面里，决定秩是 2 还是 3。',
      seconds: [3.0, 4.0, 3.0],
      captions: [
        '两个不共线的向量张成一张平面，第三个先落在里面。',
        '把它抬离平面：三个向量不再共面，体积从 0 变大。',
        '秩变成 3；$|\\det|$ 正是平行六面体的体积。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        scene = new Scene3D(host, { yaw: -0.72, pitch: 0.42, label: '三个向量张成的平行六面体' });
        scene.onChange = () => drawScene(lastT);
        drawScene(0);
        return () => {
          scene?.destroy();
          scene = null;
        };
      },
      mountPanel(host) {
        readout(host, { label: '向量个数', value: '3' });
        volumeOut = readout(host, { label: '平行六面体体积', value: '0' });
        rankOut = readout(host, { label: '秩', value: '2' });
        hint(host, '体积为 0 ⇔ 三向量共面 ⇔ 线性相关；拖动画面可以换视角。');
      },
      update(t) {
        drawScene(t);
      },
    },
    {
      title: '二、在平面里拖三个向量',
      captions: ['拖动端点：第三个向量永远在前两个张成的平面里，秩最多是 2。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${SIZE} ${SIZE}`,
          role: 'img',
          'aria-label': '平面内三个可拖动的向量与它们的线性关系',
        });
        svg.style.touchAction = 'none';
        planeRoot = el('g', {});
        svg.append(planeRoot);
        host.append(svg);
        svgEl = svg;

        svg.addEventListener('pointerdown', (event) => {
          const key = (event.target as Element | null)?.getAttribute('data-vec');
          if (key !== 'v1' && key !== 'v2' && key !== 'v3') return;
          dragging = key;
          svg.setPointerCapture(event.pointerId);
          event.preventDefault();
        });

        svg.addEventListener('pointermove', (event) => {
          if (!dragging) return;
          const point = fromEvent(event);
          vectors[dragging] = point;
          drawPlane();
        });

        const stop = (event: PointerEvent): void => {
          if (!dragging) return;
          dragging = null;
          if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
        };
        svg.addEventListener('pointerup', stop);
        svg.addEventListener('pointercancel', stop);

        svg.addEventListener('dblclick', () => {
          vectors.v1 = [2, 0.6];
          vectors.v2 = [0.5, 1.8];
          vectors.v3 = [1.4, 2.2];
          drawPlane();
        });

        drawPlane();
      },
      mountPanel(host) {
        planeRankOut = readout(host, { label: '秩', value: '2' });
        spanOut = readout(host, { label: '张成空间', value: '整个平面' });
        hint(host, '把 v₁ 拖到 v₂ 所在直线上，秩会掉到 1；双击画面复位。');
      },
      update() {
        // 无时间轴：拖动驱动
      },
    },
  );
}
