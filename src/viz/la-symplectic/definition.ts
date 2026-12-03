/**
 * 辛空间
 *
 * 一句话：辛形式 ω(u, v) = u₁v₂ − u₂v₁ 就是两个向量张成平行四边形的
 * 有向面积；它是反对称的（ω(v,u)=−ω(u,v)）、交错的（ω(u,u)=0）、
 * 且在辛变换（保面积变换）下不变。
 *
 * 第一节看「面积 = 辛形式」与反对称性；第二节拖动两个向量，
 * 看有向面积随位置变化，并验证旋转是保面积的辛变换。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { jay, parallelogram, rotation, selfPair, signedArea, symplectic, swapped, type Vec2 } from './math';

const PAD = [30, 36, 46, 56] as const;

const A_SECONDS = [2.8, 3.6, 3.0];
const A_ENDS = timing(A_SECONDS).ends;

const pt = (v: Vec2): [number, number] => [v.x, v.y];

function makeDrag(plot: Plot) {
  let dragging = false;

  const toWorld = (event: PointerEvent): Vec2 => {
    const svg = plot.svg;
    const rect = svg.getBoundingClientRect();
    const vx = ((event.clientX - rect.left) / rect.width) * plot.width;
    const vy = ((event.clientY - rect.top) / rect.height) * plot.height;
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;
    const left = PAD[3];
    const right = plot.width - PAD[1];
    const top = PAD[0];
    const bottom = plot.height - PAD[2];
    return {
      x: x0 + ((vx - left) / (right - left)) * (x1 - x0),
      y: y0 + ((bottom - vy) / (bottom - top)) * (y1 - y0),
    };
  };

  const attach = (pick: (point: Vec2) => boolean, onMove: (point: Vec2) => void): void => {
    const svg = plot.svg;
    svg.style.touchAction = 'none';
    svg.style.cursor = 'grab';
    svg.addEventListener('pointerdown', (event) => {
      const point = toWorld(event);
      if (!pick(point)) return;
      dragging = true;
      svg.setPointerCapture(event.pointerId);
      svg.style.cursor = 'grabbing';
      onMove(point);
    });
    svg.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      onMove(toWorld(event));
    });
    const stop = (): void => {
      dragging = false;
      svg.style.cursor = 'grab';
    };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
  };

  return { attach, toWorld };
}

function clampTo(point: Vec2, plot: Plot): Vec2 {
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  return {
    x: clamp(point.x, x0 + 0.35, x1 - 0.35),
    y: clamp(point.y, y0 + 0.35, y1 - 0.35),
  };
}

export function createViz(): VizDefinition {
  // ── 第一节：面积 = 辛形式，反对称性 ──────────────────
  let plotA: Plot | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, A_ENDS);

    const u: Vec2 = { x: 1.7, y: 0.4 };
    const v: Vec2 = { x: 0.6, y: 1.4 };

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    // 平行四边形（有向面积）
    const para = parallelogram(u, v);
    const corners = para.map((p) => `${plot.sx(p.x).toFixed(2)},${plot.sy(p.y).toFixed(2)}`).join(' ');
    const layer = plot.layer();
    const poly = el('polygon', {
      points: corners,
      fill: 'var(--bm-chart-area)',
      opacity: 0.8,
    });
    layer.append(poly);

    // 两个向量
    plot.arrow([0, 0], pt(u), { color: 'var(--bm-chart-line)', width: 2.6, label: 'u' });
    plot.arrow([0, 0], pt(v), { color: 'var(--bm-chart-dot)', width: 2.6, label: 'v' });

    const area = signedArea(u, v);

    // 第二幕：标出有向面积 = ω(u, v)
    if (index >= 1) {
      const alpha = smoothstep(0.05, 0.5, local);
      const center = { x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 };
      plot.text(center.x, center.y, `ω(u,v) = ${area.toFixed(2)}`, {
        size: 14,
        color: 'var(--bm-fg-strong)',
        anchor: 'middle',
      });
      // Ju：逆时针转 90°，垂直于 u
      if (index >= 1 && local > 0.3) {
        const ju = jay(u);
        plot.arrow([0, 0], pt(ju), {
          color: 'var(--bm-accent)',
          width: 2,
          dash: '5 4',
          opacity: alpha * 0.9,
          label: 'Ju',
        });
      }
    }

    // 第三幕：交换 u、v，面积变号（反对称）
    if (index >= 2) {
      const alpha = smoothstep(0.05, 0.5, local);
      const swappedArea = swapped(u, v);
      plot.text(center().x, center().y - 0.6, `ω(v,u) = ${swappedArea.toFixed(2)}`, {
        size: 14,
        color: 'var(--bm-fg-muted)',
        anchor: 'middle',
      });
      const g = plot.layer();
      g.setAttribute('opacity', String(alpha));
    }

    function center(): Vec2 {
      return { x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 };
    }
  };

  // ── 第二节：拖向量 + 旋转验证保面积 ──────────────────
  let plotB: Plot | null = null;
  let uB: Vec2 = { x: 1.6, y: 0.5 };
  let vB: Vec2 = { x: 0.4, y: 1.3 };
  let angle = 0;
  let readsB: {
    area: ReturnType<typeof readout>;
    self: ReturnType<typeof readout>;
    rot: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const R = rotation(angle);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    // 原平行四边形
    const para = parallelogram(uB, vB);
    const corners = para.map((p) => `${plot.sx(p.x).toFixed(2)},${plot.sy(p.y).toFixed(2)}`).join(' ');
    const layer = plot.layer();
    const poly = el('polygon', {
      points: corners,
      fill: 'var(--bm-chart-area)',
      opacity: 0.55,
    });
    layer.append(poly);

    // 旋转后的向量与平行四边形
    const ru = { x: R.a * uB.x + R.b * uB.y, y: R.c * uB.x + R.d * uB.y };
    const rv = { x: R.a * vB.x + R.b * vB.y, y: R.c * vB.x + R.d * vB.y };
    const rPara = parallelogram(ru, rv);
    const rCorners = rPara.map((p) => `${plot.sx(p.x).toFixed(2)},${plot.sy(p.y).toFixed(2)}`).join(' ');
    const rLayer = plot.layer();
    const rPoly = el('polygon', {
      points: rCorners,
      fill: 'var(--bm-chart-fill)',
      opacity: 0.4,
    });
    rLayer.append(rPoly);

    plot.arrow([0, 0], pt(ru), { color: 'var(--bm-chart-line)', width: 2.2, dash: '5 4', opacity: 0.9, label: 'Tu' });
    plot.arrow([0, 0], pt(rv), { color: 'var(--bm-chart-dot)', width: 2.2, dash: '5 4', opacity: 0.9, label: 'Tv' });

    // 端点手柄（原向量）
    plot.dot(uB.x, uB.y, { r: 7, fill: 'var(--bm-chart-line)', stroke: 'var(--bm-bg-canvas)' });
    plot.dot(vB.x, vB.y, { r: 7, fill: 'var(--bm-chart-dot)', stroke: 'var(--bm-bg-canvas)' });

    const area = symplectic(uB, vB);
    const rArea = symplectic(ru, rv);
    readsB?.area.set(area.toFixed(2));
    readsB?.self.set(selfPair(uB).toFixed(2));
    readsB?.rot.set(`${rArea.toFixed(2)}（转 ${((angle * 180) / Math.PI).toFixed(0)}°）`);
  };

  return lesson(
    {
      title: '一、辛形式就是有向面积',
      intro: 'ω(u,v)=u₁v₂−u₂v₁ 算出的正是 u、v 张成平行四边形的有向面积。',
      seconds: A_SECONDS,
      captions: [
        '两个向量张成一个平行四边形，它的有向面积就是辛形式 $\\omega(u,v)$。',
        '$\\omega(u,v)=u_1v_2-u_2v_1$；旋转 $u$ 一个直角得到 $Ju$，它垂直于 $u$。',
        '交换两个向量面积变号：$\\omega(v,u)=-\\omega(u,v)$，所以 $\\omega(u,u)=0$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          equal: true,
          padding: [...PAD],
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '辛形式',
          body: '二维标准辛形式就是有向面积。',
          formula: '\\omega(u,v)=u_1v_2-u_2v_1=\\det(u,\\;v)',
        });
        readout(host, { label: 'ω(u, v)', value: '2.14' });
        hint(host, '有向面积：正数表示从 $u$ 到 $v$ 逆时针转，负数表示顺时针。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '二、拖动向量与保面积',
      intro: '拖动 u、v 看有向面积；旋转是辛变换，因为它保持面积。',
      captions: ['拖 u、v 的端点，旋转整幅图：有向面积 $\omega$ 保持不变。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          equal: true,
          padding: [...PAD],
        });
        const { attach } = makeDrag(plotB);
        attach(
          (point) => {
            const d1 = Math.hypot(point.x - uB.x, point.y - uB.y);
            const d2 = Math.hypot(point.x - vB.x, point.y - vB.y);
            return Math.min(d1, d2) < 1.2;
          },
          (point) => {
            const p = clampTo(point, plotB as Plot);
            const d1 = Math.hypot(p.x - uB.x, p.y - uB.y);
            const d2 = Math.hypot(p.x - vB.x, p.y - vB.y);
            if (d1 <= d2) uB = p;
            else vB = p;
            drawB();
          },
        );
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: '辛变换',
          body: '保持 $\\omega$ 的线性变换叫辛变换；二维里等价于 $\\det T=1$。',
          formula: '\\omega(Tu,Tv)=\\omega(u,v)\\quad\\Longleftrightarrow\\quad \\det T=1',
        });
        readsB = {
          area: readout(host, { label: 'ω(u, v)' }),
          self: readout(host, { label: 'ω(u, u)' }),
          rot: readout(host, { label: '旋转后 ω' }),
        };
        hint(host, '拖动向量后 $\omega(u,u)$ 恒为 0；旋转不改变面积 —— 这就是辛结构。');
        drawB();
      },
      update() {
        drawB();
      },
    },
  );
}
