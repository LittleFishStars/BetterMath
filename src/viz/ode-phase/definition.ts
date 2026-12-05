/**
 * 相平面与线性化稳定（交互型，没有时间轴）
 *
 * 一句话：非线性系统在平衡点附近长得像它的雅可比矩阵，而雅可比只靠
 * 迹与行列式就能分成鞍点、节点、焦点、中心四类。
 *
 * 两栏：
 *   左 —— 相平面。拖任意一点，看它被矩阵送到哪里；轨道用解析解画，拖动时不会漂。
 *   右 —— 迹–行列式平面。每个 (τ, Δ) 都对应一种形态，当前矩阵是一个游标点。
 *
 * 底下的两个滑杆控制 A = [[a, −b], [b, a]]：a 决定「进去还是出来」，
 * b 决定「转多快」。a 穿过 0 时，焦点会瞬间变成中心。
 */
import { clamp, fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  apply,
  classify,
  eigen,
  eigenDirections,
  familyMatrix,
  fmtNum,
  orbit,
  positionInTraceDet,
  type Mat,
  type Vec,
} from './math';

const W = 640;
const H = 520;
const PAD: readonly [number, number, number, number] = [26, 28, 44, 54];

const VIEW = 3.2;

/** 相图里的采样种子：极坐标铺开，避开原点 */
const SEEDS: readonly Vec[] = (() => {
  const out: Vec[] = [];
  const radii = [0.7, 1.35, 2.0, 2.7];
  for (let r = 0; r < radii.length; r += 1) {
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2 + r * 0.22;
      out.push([radii[r] * Math.cos(a), radii[r] * Math.sin(a)]);
    }
  }
  return out;
})();

/** 迹–行列式平面的范围 */
const TD_VIEW = { trace: [-5, 5] as const, det: [-4, 6] as const };

export function createViz() {
  let a = -0.4;
  let b = 2;
  let probe: Vec = [1.4, 0.9];
  let dragging = false;

  let plot: Plot | null = null;
  let kindRead: ReturnType<typeof readout> | null = null;
  let eigenRead: ReturnType<typeof readout> | null = null;
  let stabRead: ReturnType<typeof readout> | null = null;
  let mapRead: ReturnType<typeof readout> | null = null;
  let probeRead: ReturnType<typeof readout> | null = null;
  let panelHost: HTMLElement | null = null;

  const matrix = (): Mat => familyMatrix(a, b);

  /** 相图里的世界坐标 → 让「不稳定」那一块斜线阴影淡出 */
  const drawUnstableWash = (p: Plot, kind: string): void => {
    if (kind === 'saddle' || kind === 'unstable') {
      // 暖色只在这里出现：这一块里的轨道越走越远
      p.rect(-VIEW, -VIEW, VIEW * 2, VIEW * 2, {
        fill: 'var(--bm-chart-gap)',
        opacity: 0.06,
        rx: 18,
      });
    }
  };

  const drawPhase = (): void => {
    if (!plot) return;
    const m = matrix();
    const info = classify(m);
    plot.clear();
    drawUnstableWash(plot, info.stability === 'unstable' ? 'unstable' : info.kind);
    plot.axes({ xLabel: 'x₁', yLabel: 'x₂', grid: true, xTicks: 4, yTicks: 4 });

    // 轨道：实根用解析式；复根绕圈，tMax 取大一点
    const tMax = info.kind === 'center' ? 6.4 : 5;
    for (const seed of SEEDS) {
      const pts: Vec[] = [];
      for (let i = 0; i <= 200; i += 1) {
        const t = (tMax * i) / 200;
        const p = orbitPoint(m, seed, t);
        if (!Number.isFinite(p[0]) || Math.abs(p[0]) > VIEW * 1.5 || Math.abs(p[1]) > VIEW * 1.5) break;
        pts.push(p);
      }
      if (pts.length < 2) continue;
      plot.curve(pts, {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        opacity: 0.55,
      });
    }

    // 特征方向
    const dirs = eigenDirections(m);
    if (dirs) {
      for (const [dx, dy] of dirs) {
        plot.segment([-dx * VIEW, -dy * VIEW], [dx * VIEW, dy * VIEW], {
          color: 'var(--bm-chart-divider)',
          width: 1,
          dash: '5 5',
          opacity: 0.9,
        });
      }
    }

    // 被拖动的探针点：原像、像、以及一小段轨道
    const image = apply(m, probe);
    plot.dot(probe[0], probe[1], {
      r: 6,
      fill: 'var(--bm-accent)',
      label: 'x',
      labelAt: 'right',
    });
    plot.arrow(probe, image, { color: 'var(--bm-accent)', width: 2, head: 8 });
    plot.dot(image[0], image[1], { r: 4, fill: 'var(--bm-chart-dot)', label: 'Ax', labelAt: 'left' });

    plot.dot(0, 0, { r: 5, fill: 'var(--bm-fg-strong)' });

    // 左上角：形态名
    plot.text(-VIEW + 0.15, VIEW - 0.2, info.name, {
      anchor: 'start',
      size: 15,
      color: 'var(--bm-fg-strong)',
    });

    kindRead?.set(info.name);
    eigenRead?.set(info.eigenText);
    stabRead?.set(info.stabilityName);
    mapRead?.set(
      `|Ax| = ${fmt(Math.hypot(image[0], image[1]), 2)}，|x| = ${fmt(Math.hypot(probe[0], probe[1]), 2)}`,
    );
    probeRead?.set(`(${fmtNum(probe[0])}, ${fmtNum(probe[1])})`);
    if (panelHost) {
      panelHost.dataset.kind = info.kind;
      panelHost.dataset.stability = info.stability;
    }
    if (tdHostCached) drawTraceDet(tdHostCached);
  };

  /** 单点轨道（探针尾巴） */
  const orbitPoint = (m: Mat, x0: Vec, t: number): Vec => {
    // 复用 orbit 的解析解：取足够密的采样取最后一点
    const pts = orbit(m, x0, t, 1);
    return pts[pts.length - 1];
  };

  let tdHostCached: HTMLElement | null = null;

  /** 右栏那张小图：内容全由当前矩阵决定，滑杆一动就整张重画 */
  const drawTraceDet = (host: HTMLElement): void => {
    tdHostCached = host;
    host.replaceChildren();
    const p = new Plot(host, {
      width: 360,
      height: 300,
      xDomain: TD_VIEW.trace,
      yDomain: TD_VIEW.det,
      padding: [22, 22, 36, 44],
      tickCount: 4,
    });
    const m = matrix();
    const { trace, det } = positionInTraceDet(m);
    p.axes({ xLabel: '迹 τ', yLabel: 'Δ', grid: true, xTicks: 4, yTicks: 4 });

    // 抛物线 τ² = 4Δ：把平面分成「实根」和「复根」
    p.curve((tau) => (tau * tau) / 4, {
      from: TD_VIEW.trace[0],
      to: TD_VIEW.trace[1],
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });
    // Δ = 0：鞍点与节点/焦点的分界
    p.segment([TD_VIEW.trace[0], 0], [TD_VIEW.trace[1], 0], {
      color: 'var(--bm-chart-divider)',
      width: 1,
      dash: '2 5',
    });

    p.text(-3.6, 4.6, '鞍点 Δ<0', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    p.text(-4.6, 2.2, '稳定', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    p.text(1.4, 2.2, '不稳定', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });

    p.dot(trace, det, { r: 6, fill: 'var(--bm-accent)' });
    const e = eigen(m);
    p.text(trace + 0.15, det + 0.45, `${fmtNum(trace)}, ${fmtNum(det)}`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });
    p.text(
      -4.6,
      -3.4,
      e.im > 1e-9 ? '抛物线下方：复根，绕圈' : '抛物线上方：两个实根',
      { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' },
    );
  };

  return lesson({
    title: '平衡点附近的样子',
    intro:
      '相平面上每一点都带着一个速度 $Ax$。把 $A$ 当成某个非线性系统在平衡点处的雅可比 —— 这里看到的，就是原点附近真正发生的事。',
    // 无时间轴：由滑杆与拖拽驱动
    captions: ['拖动画布上的 $x$，或调 $a$、$b$，看平衡点怎样从焦点变成中心。'],
    columns: 1,
    mountFigure(host) {
      const wrap = document.createElement('div');
      wrap.className = 'viz__phase-wrap';

      const phaseHost = document.createElement('div');
      phaseHost.className = 'viz__phase-main';
      const tdHost = document.createElement('div');
      tdHost.className = 'viz__phase-side';
      wrap.append(phaseHost, tdHost);
      host.append(wrap);

      plot = new Plot(phaseHost, {
        width: W,
        height: H,
        xDomain: [-VIEW, VIEW],
        yDomain: [-VIEW, VIEW],
        padding: PAD,
        tickCount: 4,
      });

      // 画布上拖动探针
      const svg = plot.svg;
      const toWorld = (clientX: number, clientY: number): Vec => {
        const rect = svg.getBoundingClientRect();
        const vx = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
        const vy = ((clientY - rect.top) / Math.max(1, rect.height)) * H;
        const [x0, x1] = plot!.xRange;
        const [y0, y1] = plot!.yRange;
        const left = PAD[3];
        const right = W - PAD[1];
        const top = PAD[0];
        const bottom = H - PAD[2];
        return [
          clamp(x0 + ((vx - left) / Math.max(1, right - left)) * (x1 - x0), -VIEW, VIEW),
          clamp(y1 - ((vy - top) / Math.max(1, bottom - top)) * (y1 - y0), -VIEW, VIEW),
        ];
      };

      const onDown = (event: PointerEvent): void => {
        dragging = true;
        svg.setPointerCapture?.(event.pointerId);
        probe = toWorld(event.clientX, event.clientY);
        drawPhase();
      };
      const onMove = (event: PointerEvent): void => {
        if (!dragging) return;
        probe = toWorld(event.clientX, event.clientY);
        drawPhase();
      };
      const onUp = (event: PointerEvent): void => {
        dragging = false;
        svg.releasePointerCapture?.(event.pointerId);
      };
      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('pointermove', onMove);
      svg.addEventListener('pointerup', onUp);
      svg.addEventListener('pointercancel', onUp);
      svg.style.touchAction = 'none';
      svg.style.cursor = 'crosshair';

      // 右栏：迹–行列式平面（不随滑杆重画整张 SVG，只更新游标）
      const sideWrap = document.createElement('div');
      sideWrap.className = 'viz__phase-td';
      tdHost.append(sideWrap);
      drawTraceDet(sideWrap);

      drawPhase();

      return () => {
        svg.removeEventListener('pointerdown', onDown);
        svg.removeEventListener('pointermove', onMove);
        svg.removeEventListener('pointerup', onUp);
        svg.removeEventListener('pointercancel', onUp);
      };
    },
    mountPanel(host) {
      panelHost = host;
      host.setAttribute('aria-live', 'polite');

      card(host, {
        title: '线性化',
        body: '只要特征值没有零实部，非线性系统在平衡点附近与 $Ax$ 拓扑等价。',
        formula: '\\dot x=f(x),\\; A=Df(0)',
      });

      kindRead = readout(host, { label: '平衡点类型' });
      eigenRead = readout(host, { label: '特征值' });
      stabRead = readout(host, { label: '稳定性' });
      mapRead = readout(host, { label: '像的长度' });
      probeRead = readout(host, { label: '探针位置 x' });

      slider(host, {
        label: '实部 a',
        min: -1.2,
        max: 0.8,
        step: 0.02,
        value: a,
        format: (v) => fmt(v, 2),
        onInput(value) {
          a = value;
          drawPhase();
        },
      });
      slider(host, {
        label: '虚部 b（转速）',
        min: 0.2,
        max: 3.4,
        step: 0.05,
        value: b,
        format: (v) => fmt(v, 2),
        onInput(value) {
          b = value;
          drawPhase();
        },
      });

      hint(
        host,
        '沿轨迹走：焦点每转一圈半径乘 $e^{2\\pi a/|b|}$。$a<0$ 收，$a=0$ 闭，$a>0$ 散。',
      );
      const note = document.createElement('p');
      note.className = 'kit-hint';
      note.textContent = '注意：中心最不牢靠 —— 非线性项会把闭合椭圆扭成螺旋。';
      host.append(note);
    },
    update() {
      // 无时间轴：挂载时已经画好，之后由滑杆与拖拽驱动
    },
  });
}
