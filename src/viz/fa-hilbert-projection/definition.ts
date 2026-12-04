/**
 * 内积空间与投影定理
 *
 * 一句话：闭凸集 M 上离 x 最近的点唯一，它就是垂足 p，
 * 而且 x = p + (x − p) 中两项正交 —— 于是 ‖x‖² = ‖p‖² + ‖d‖²。
 *
 * 第一节（播放）投影到一条过原点的直线：扫描找最近点 → 垂足 → 勾股分解；
 * 第二节（交互）投影到一个闭圆盘：拖点 x，盘外的点沿径向压到圆周，
 * 盘内的点最近点就是它自己。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import {
  addv,
  norm,
  projectOnDisk,
  projectOnLine,
  scale,
  subv,
  unit,
  type Vec2,
} from './math';

const U = unit({ x: Math.cos(0.44), y: Math.sin(0.44) });
const X: Vec2 = { x: 2.0, y: 1.5 };
const DEC = projectOnLine(X, U);
const LINE_SECONDS = [2.8, 4.0, 3.4] as const;
const LINE_ENDS = timing(LINE_SECONDS).ends;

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

const DISK_C: Vec2 = { x: 0.85, y: -0.35 };
const DISK_R = 1.35;

/** 直角小方块（两条边各取一角），标出 d ⟂ M */
function rightAngle(plot: Plot, corner: Vec2, u1: Vec2, u2: Vec2, size: number): void {
  const a = addv(corner, scale(u1, size));
  const b = addv(corner, scale(addv(u1, u2), size));
  const c = addv(corner, scale(u2, size));
  seg(plot, a, b, { color: 'var(--bm-fg-a30)', width: 1.2 });
  seg(plot, b, c, { color: 'var(--bm-fg-a30)', width: 1.2 });
}

/** 世界坐标 → 屏幕像素比例（等比例坐标下 x、y 同比例） */
function pxPerUnit(plot: Plot): number {
  const [x0, x1] = plot.xRange;
  return (plot.width - PAD[1] - PAD[3]) / (x1 - x0 || 1);
}

export function createViz() {
  let plot: Plot | null = null;
  let diskPlot: Plot | null = null;
  let target: Vec2 = { x: 2.35, y: 1.45 };
  let lineReads: {
    p: ReturnType<typeof readout>;
    d: ReturnType<typeof readout>;
  } | null = null;
  let diskReads: {
    dist: ReturnType<typeof readout>;
    where: ReturnType<typeof readout>;
  } | null = null;

  const drawLine = (t: number): void => {
    const p = plot;
    if (!p) return;
    const { index, local } = phaseOf(t, LINE_ENDS);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
    seg(p, scale(U, -3.3), scale(U, 3.3), {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '7 6',
    });
    p.text(scale(U, 3.05).x + 0.1, scale(U, 3.05).y + 0.1, 'M', {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-fg-muted)',
    });

    if (index === 0) {
      // 第一幕：沿 M 扫一遍，最近的那一点就是垂足
      const s = 3.2 + (DEC.t - 3.2) * smoothstep(0.02, 0.92, local);
      const q = scale(U, s);
      seg(p, X, q, { color: 'var(--bm-chart-line)', width: 1.8, dash: '5 5' });
      p.dot(q.x, q.y, { r: 4 });
      p.text((X.x + q.x) / 2 + 0.14, (X.y + q.y) / 2 + 0.16, `‖x−q‖ = ${norm(subv(X, q)).toFixed(2)}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
      if (local > 0.9) {
        seg(p, X, DEC.p, { color: 'var(--bm-chart-line)', width: 2.4 });
        rightAngle(p, DEC.p, unit(subv(X, DEC.p)), scale(U, -1), 0.14);
      }
    } else {
      // 第二、三幕：正交分解 x = p + d
      arrow(p, [0, 0], DEC.p, { color: 'var(--bm-chart-line)', width: 2.6, label: 'p' });
      arrow(p, DEC.p, X, { color: 'var(--bm-chart-line)', width: 2.6, label: 'd' });
      seg(p, [0, 0], X, { color: 'var(--bm-chart-outline)', width: 1.6, dash: '6 5' });
      rightAngle(p, DEC.p, unit(subv(X, DEC.p)), scale(U, -1), 0.14);
      if (index === 2) {
        p.text((DEC.p.x + X.x) / 2 + 0.18, (DEC.p.y + X.y) / 2 + 0.05, `‖d‖ = ${norm(DEC.d).toFixed(2)}`, {
          anchor: 'start',
          size: 12,
          color: 'var(--bm-fg-default)',
        });
        p.text(DEC.p.x / 2 - 0.1, DEC.p.y / 2 + 0.22, `‖p‖ = ${norm(DEC.p).toFixed(2)}`, {
          anchor: 'end',
          size: 12,
          color: 'var(--bm-fg-default)',
        });
      }
    }

    p.dot(X.x, X.y, { r: 5.5, label: 'x', labelAt: 'right' });

    lineReads?.p.set(norm(DEC.p).toFixed(3));
    lineReads?.d.set(norm(DEC.d).toFixed(3));
  };

  const drawDisk = (): void => {
    const p = diskPlot;
    if (!p) return;
    const rPx = DISK_R * pxPerUnit(p);
    const res = projectOnDisk(target, DISK_C, DISK_R);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
    p.circle(DISK_C.x, DISK_C.y, rPx, {
      fill: 'var(--bm-chart-area)',
      stroke: 'var(--bm-chart-outline)',
      width: 1.6,
    });
    p.dot(DISK_C.x, DISK_C.y, { r: 3, fill: 'var(--bm-chart-outline)' });
    seg(p, target, res.p, {
      color: 'var(--bm-chart-line)',
      width: 2.2,
      ...(res.inside ? { dash: '5 5' } : {}),
    });
    if (!res.inside) {
      p.dot(res.p.x, res.p.y, { r: 5, label: 'p', labelAt: 'left' });
    }
    p.dot(target.x, target.y, { r: 5.5, label: 'x', labelAt: 'right' });

    diskReads?.dist.set(res.distance.toFixed(3));
    diskReads?.where.set(res.inside ? '盘内（p = x）' : '盘外（p 在边界）');
  };

  const attachDrag = (svg: SVGSVGElement, p: Plot): void => {
    const toWorld = (ev: PointerEvent): Vec2 => {
      const rect = svg.getBoundingClientRect();
      const vx = ((ev.clientX - rect.left) / rect.width) * p.width;
      const vy = ((ev.clientY - rect.top) / rect.height) * p.height;
      const [x0, x1] = p.xRange;
      const [y0, y1] = p.yRange;
      const left = PAD[3];
      const right = p.width - PAD[1];
      const top = PAD[0];
      const bottom = p.height - PAD[2];
      return {
        x: x0 + ((vx - left) / (right - left)) * (x1 - x0),
        y: y0 + ((bottom - vy) / (bottom - top)) * (y1 - y0),
      };
    };
    let dragging = false;
    svg.style.touchAction = 'none';
    svg.style.cursor = 'grab';
    svg.addEventListener('pointerdown', (ev) => {
      dragging = true;
      svg.setPointerCapture(ev.pointerId);
      target = toWorld(ev);
      drawDisk();
    });
    svg.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      target = toWorld(ev);
      drawDisk();
    });
    const stop = (): void => {
      dragging = false;
    };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
  };

  const box = (host: HTMLElement): Plot => {
    const created = new Plot(host, {
      width: W,
      height: H,
      padding: PAD,
      xDomain: [-3.5, 4.1],
      yDomain: [-2.9, 3.7],
      equal: true,
    });
    return created;
  };

  return lesson(
    {
      title: '投影到一条直线',
      intro: 'M 是过原点的一条直线。在 M 上找离 x 最近的点，该从哪里下手？',
      seconds: LINE_SECONDS,
      captions: [
        '把 M 上的点逐个试一遍：距离在某个位置取到最小。',
        '最近点 p 来自正交：x − p 垂直于 M，这条垂线只有一条。',
        '于是 x = p + d，且 ‖x‖² = ‖p‖² + ‖d‖² —— 勾股定理。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = box(host);
        drawLine(0);
      },
      mountPanel(host) {
        card(host, {
          title: '正交分解',
          body: 'p 是 x 在 M 上的投影，d ⟂ M。',
          formula: 'x = p + d,\\quad \\|x\\|^2 = \\|p\\|^2 + \\|d\\|^2',
        });
        lineReads = {
          p: readout(host, { label: '‖p‖', value: norm(DEC.p).toFixed(3) }),
          d: readout(host, { label: '‖d‖', value: norm(DEC.d).toFixed(3) }),
        };
        hint(host, '垂足满足 $\\langle x - p,\\, u\\rangle = 0$，所以 $d \\perp M$。');
      },
      update(t) {
        drawLine(t);
      },
    },
    {
      title: '投影到一个闭圆盘',
      captions: ['拖动图上的 x：盘外的点沿径向落到边界，盘内的点最近点就是它自己。'],
      columns: 1,
      mountFigure(host) {
        diskPlot = box(host);
        drawDisk();
        attachDrag(diskPlot.svg, diskPlot);
      },
      mountPanel(host) {
        card(host, {
          title: '闭凸集上的最近点',
          body: '放进来的闭圆盘仍是闭凸集，最近点照样存在且唯一。',
          formula: 'p=\\begin{cases}x, & \\|x-c\\|\\le r\\\\ c+r\\frac{x-c}{\\|x-c\\|}, & \\|x-c\\|>r\\end{cases}',
        });
        diskReads = {
          dist: readout(host, { label: '到圆盘的距离', value: '—' }),
          where: readout(host, { label: '最近点位置', value: '—' }),
        };
        hint(host, '点在盘内时 $p = x$；点到盘的距离 $\\|x - p\\| = \\|x-c\\| - r$。');
        drawDisk();
      },
    },
  );
}
