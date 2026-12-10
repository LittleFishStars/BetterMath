/**
 * 空间几何体与三视图 · 体积与表面积
 *
 * 一屏交互（无时间轴）：
 *   左边是转得动的长方体，底面涂蓝表示底面积 S，竖直箭头是高 h；
 *   右边是主视图、俯视图、侧视图，虚线对正 —— 长对正、高平齐、宽相等。
 *   拖 a、b、h：三维体与三视图同步变化，V = S·h 始终成立。
 */
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { el } from '../svg';
import { baseArea, boxCorners, BOX_EDGE_INDICES, surfaceArea, volume } from './math';

const FONT = 'Inter, "Noto Sans SC", system-ui, sans-serif';

const fmtNum = (value: number): string => String(Number(value.toFixed(1)));

/** 画长方体：底面 S、顶面虚线轮廓、十二棱、从同一顶点出发的 a / b / h */
function drawBox(scene: Scene3D, a: number, b: number, h: number): void {
  const corners = boxCorners(a, b, h);
  const x = a / 2;
  const y = b / 2;

  scene.begin();

  scene.polygon([corners[0], corners[1], corners[2], corners[3]], {
    fill: PALETTE.accent,
    alpha: 0.2,
    seam: false,
  });
  scene.polygon([corners[4], corners[5], corners[6], corners[7]], {
    fill: PALETTE.accent,
    alpha: 0.08,
    seam: false,
    outline: PALETTE.accentSoft,
    outlineDash: '6 5',
    outlineAlpha: 0.7,
  });

  for (const [i, j] of BOX_EDGE_INDICES) {
    scene.curve([corners[i], corners[j]], { color: PALETTE.accentSoft, width: 1.3, opacity: 0.8 });
  }

  scene.arrow(corners[0], corners[1], { color: PALETTE.strong, width: 2.2 });
  scene.arrow(corners[0], corners[3], { color: PALETTE.accent, width: 2.2 });
  scene.arrow(corners[0], corners[4], { color: PALETTE.line, width: 2.2 });
  scene.point(corners[0], { color: PALETTE.strong, radius: 3.2 });

  scene.label([0, -y - 0.35, 0], 'a', { color: PALETTE.strong });
  scene.label([-x - 0.35, 0, 0], 'b', { color: PALETTE.accent });
  scene.label([-x - 0.35, -y, h / 2], 'h', { color: PALETTE.line });
  scene.label([0, 0, 0], 'S', { color: PALETTE.accent, size: 14 });

  scene.end();
}

function buildViews(): SVGSVGElement {
  return el('svg', {
    viewBox: '0 0 520 470',
    role: 'img',
    'aria-label': '主视图、俯视图、侧视图',
    style: 'width: 100%; height: auto; display: block',
  });
}

/** 三视图：主视在左上，俯视在其正下方，侧视在正右方，虚线对正 */
function drawViews(svg: SVGSVGElement, a: number, b: number, h: number): void {
  svg.replaceChildren();

  const s = Math.min(300 / (h + b), 400 / (a + b));
  const x0 = 48;
  const y0 = 44;
  const gapX = 50;
  const gapY = 64;
  const fw = a * s;
  const fh = h * s;
  const td = b * s;
  const sw = b * s;
  const sh = h * s;
  const yTop = y0 + fh + gapY;
  const xSide = x0 + fw + gapX;

  const g = el('g', { 'font-family': FONT });

  const guide = (x1: number, y1: number, x2: number, y2: number): void => {
    g.append(
      el('line', {
        x1, y1, x2, y2,
        stroke: 'var(--bm-chart-tick)',
        'stroke-width': 1.2,
        'stroke-dasharray': '4 4',
        opacity: 0.75,
      }),
    );
  };
  // 长对正：主视图 → 俯视图
  guide(x0, y0 + fh, x0, yTop);
  guide(x0 + fw, y0 + fh, x0 + fw, yTop);
  // 高平齐：主视图 → 侧视图
  guide(x0 + fw, y0, xSide, y0);
  guide(x0 + fw, y0 + fh, xSide, y0 + fh);

  const putRect = (rx: number, ry: number, rw: number, rh: number): void => {
    g.append(el('rect', { x: rx, y: ry, width: rw, height: rh, rx: 6, fill: 'var(--bm-chart-fill)' }));
  };
  putRect(x0, y0, fw, fh);
  putRect(x0, yTop, fw, td);
  putRect(xSide, y0, sw, sh);

  const putText = (
    tx: number,
    ty: number,
    content: string,
    size = 14,
    color = 'var(--bm-fg-muted)',
    anchor: 'start' | 'middle' | 'end' = 'middle',
    weight = 500,
  ): void => {
    const node = el('text', {
      x: tx, y: ty, 'font-size': size, fill: color, 'text-anchor': anchor, 'font-weight': weight,
    });
    node.textContent = content;
    g.append(node);
  };

  putText(x0, y0 - 14, '主视图', 20, 'var(--bm-fg-default)', 'start', 600);
  putText(x0, yTop - 14, '俯视图', 20, 'var(--bm-fg-default)', 'start', 600);
  putText(xSide, y0 - 14, '侧视图', 20, 'var(--bm-fg-default)', 'start', 600);

  putText(x0 + fw / 2, y0 + fh + 24, `长 ${fmtNum(a)}`, 14);
  putText(x0 + fw + 12, y0 + fh / 2, `高 ${fmtNum(h)}`, 14, 'var(--bm-fg-muted)', 'start');
  putText(x0 + fw / 2, yTop + td + 26, `宽 ${fmtNum(b)}`, 14);
  putText(xSide + sw + 12, y0 + sh / 2, `高 ${fmtNum(h)}`, 14, 'var(--bm-fg-muted)', 'start');
  putText(xSide + sw / 2, y0 + sh + 24, `宽 ${fmtNum(b)}`, 14);

  putText(300, 458, '长对正 · 高平齐 · 宽相等', 14);

  svg.append(g);
}

export function createViz() {
  let scene: Scene3D | null = null;
  let views: SVGSVGElement | null = null;
  const params = { a: 4, b: 3, h: 2.5 };

  const readS = { node: null as ReturnType<typeof readout> | null };
  const readV = { node: null as ReturnType<typeof readout> | null };
  const readA = { node: null as ReturnType<typeof readout> | null };
  const sliderA = { node: null as ReturnType<typeof slider> | null };
  const sliderB = { node: null as ReturnType<typeof slider> | null };
  const sliderH = { node: null as ReturnType<typeof slider> | null };

  const draw = (): void => {
    const { a, b, h } = params;
    if (scene) drawBox(scene, a, b, h);
    if (views) drawViews(views, a, b, h);
    readS.node?.set(fmtNum(baseArea(a, b)));
    readV.node?.set(fmtNum(volume(a, b, h)));
    readA.node?.set(fmtNum(surfaceArea(a, b, h)));
    sliderA.node?.set(a);
    sliderB.node?.set(b);
    sliderH.node?.set(h);
  };

  return lesson({
    title: '空间几何体与三视图',
    intro: '转一转左边的长方体，对照右边的三视图读出长、宽、高。',
    captions: ['拖 $a$、$b$、$h$ 时，盯住三视图的虚线：主视图只随长和高变，俯视图只随长和宽变，侧视图只随宽和高变。底面涂蓝是底面积 $S$，竖直箭头是高 $h$，体积永远是 $V=Sh$。'],
    columns: 1,

    mountFigure(host) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display: flex; flex-wrap: wrap; gap: 16px; align-items: stretch';

      const sceneBox = document.createElement('div');
      sceneBox.style.cssText =
        'flex: 1 1 300px; min-width: 260px; aspect-ratio: 4 / 3; max-height: 400px; position: relative';

      const viewsBox = document.createElement('div');
      viewsBox.style.cssText = 'flex: 1 1 300px; min-width: 260px; display: flex; align-items: center';

      wrap.append(sceneBox, viewsBox);
      host.append(wrap);

      scene = new Scene3D(sceneBox, {
        yaw: -0.62,
        pitch: 0.5,
        padding: 0.22,
        label: '可旋转的长方体',
      });
      scene.canvas.style.position = 'absolute';
      scene.canvas.style.left = '0';
      scene.canvas.style.top = '0';
      scene.onChange = () => {
        if (scene) drawBox(scene, params.a, params.b, params.h);
      };

      views = buildViews();
      viewsBox.append(views);
      draw();

      return () => {
        scene?.destroy();
        scene = null;
      };
    },

    mountPanel(host) {
      sliderA.node = slider(host, {
        label: '长 a', min: 1, max: 6, step: 0.5, value: params.a,
        format: (v) => fmtNum(v),
        onInput(v) {
          params.a = v;
          draw();
        },
      });
      sliderB.node = slider(host, {
        label: '宽 b', min: 1, max: 6, step: 0.5, value: params.b,
        format: (v) => fmtNum(v),
        onInput(v) {
          params.b = v;
          draw();
        },
      });
      sliderH.node = slider(host, {
        label: '高 h', min: 1, max: 6, step: 0.5, value: params.h,
        format: (v) => fmtNum(v),
        onInput(v) {
          params.h = v;
          draw();
        },
      });
      readS.node = readout(host, { label: '底面积 S' });
      readV.node = readout(host, { label: '体积 V' });
      readA.node = readout(host, { label: '表面积 A' });
      hint(host, '主视图看 $a$ 与 $h$，俯视图看 $a$ 与 $b$，侧视图看 $b$ 与 $h$。拖动时盯着对应虚线有没有跟着移动。');
      card(host, {
        title: '体积 = 底面积 × 高',
        body: '$V=S_{底}\\cdot h$；长方体表面积 $S_{表}=2(ab+ah+bh)$。',
        formula: 'V=S h',
      });
    },
  });
}
