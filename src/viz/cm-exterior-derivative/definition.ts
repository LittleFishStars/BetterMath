/**
 * 外微分与 d²=0
 *
 * 一句话：$d$ 把 0-形式抬成 1-形式、1-形式抬成 2-形式，
 * 在平面上就是 $df=f_x\,dx+f_y\,dy$ 与 $d\omega=(Q_x-P_y)\,dx\wedge dy$；
 * 再取一次 $d$ 落在 $f_{yx}-f_{xy}$ 上，混合偏导可交换，于是 $d^2=0$。
 *
 * 四幕是一条因果链（每幕都给上一幕没有的信息）：
 *   ① $f$ 是一张高度场，等高线把平面分成层。
 *   ② $df$ 就是这张场的梯度；同一族等高线换个读法就是「1-形式 = 密度」。
 *   ③ 再取一次 $d$：系数 $Q_x-P_y$ 处处为 $0$ —— 画面上整片都空了。
 *   ④ 探针在平面上走一圈，读数恒为 $0$ —— 这就是 $d^2=0$、边界两次为空。
 *
 * 数值全部来自同一个多项式 $f=2x^2y+xy-y^2$，且解析求导：
 * 图上画的与面板读的是同一组函数，不是两份手抄的公式。
 *
 * 绘制策略：静态图元在挂载时建好、分层缓存，`update(t)` 只改各层的
 * opacity 与探针坐标 —— 每帧重建上千个 <rect> 会卡，而 720 个格子的
 * 高度场根本不需要重建。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import {
  BOX,
  DF_P,
  DF_Q,
  F,
  F_X,
  F_Y,
  PROBE,
  chainAt,
  contourSegments,
  gridPoint,
  normalize,
  sampleGrid,
  valueRange,
  type Grid,
  type V2,
} from './math';

const TIMER = timing([3.4, 3.8, 4.0, 4.6]);

/** 高度场的采样网格（着色 + 等高线共用） */
const GRID: Grid = { x0: BOX.x0, x1: BOX.x1, y0: BOX.y0, y1: BOX.y1, cols: 32, rows: 26 };

/** 等高线取这些常数 */
const LEVEL_STEP = 0.5;
const LEVEL_COUNT = 7;

/** 预采样：这些值与 t 无关，模块顶层算一次就够 */
const F_GRID = sampleGrid(F, GRID);
const F_RANGE = valueRange(F_GRID);

/** 高度场着色：只用蓝色系的深浅（AGENTS 6.1），低处近乎透明 */
const fillOf = (u: number): string => `rgb(28 111 196 / ${(0.04 + 0.4 * u).toFixed(3)})`;

const fmt2 = (v: number): string => (Math.abs(v) < 5e-3 ? '0.00' : v.toFixed(2));

/** 一组分层容器，update 里只改它们的 opacity */
interface Layers {
  field: SVGGElement;
  contours: SVGGElement;
  arrows: SVGGElement;
  zero: SVGGElement;
  probe: SVGCircleElement;
  probeLabel: SVGTextElement;
  markTop: SVGTextElement;
  markSecond: SVGTextElement;
  zeroTitle: SVGTextElement;
  zeroNote: SVGTextElement;
  conclude: SVGTextElement;
}

export function createExteriorDerivativeViz() {
  let plot: Plot | null = null;
  let layers: Layers | null = null;
  let reads: {
    f: ReturnType<typeof readout>;
    fx: ReturnType<typeof readout>;
    fy: ReturnType<typeof readout>;
    qx: ReturnType<typeof readout>;
    py: ReturnType<typeof readout>;
    sum: ReturnType<typeof readout>;
  } | null = null;

  /** 第 4 幕探针走的椭圆轨迹（只依赖幕内进度，可逆、可拖） */
  const probeAt = (local: number): V2 => {
    const theta = -Math.PI / 2 + local * Math.PI * 1.9;
    return [0.35 + 1.45 * Math.cos(theta), 0.1 + 1.05 * Math.sin(theta)];
  };

  /** 建图：所有静态图元只在这里出现一次 */
  const build = (host: HTMLElement): void => {
    const p = new Plot(host, {
      width: 720,
      height: 520,
      xDomain: [BOX.x0, BOX.x1],
      yDomain: [BOX.y0, BOX.y1],
      equal: true,
    });
    plot = p;

    p.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 4 });

    // ① 高度场：逐格填充
    const field = p.layer();
    const cw = (p.sx(GRID.x1) - p.sx(GRID.x0)) / GRID.cols;
    const ch = (p.sy(GRID.y0) - p.sy(GRID.y1)) / GRID.rows;
    for (let r = 0; r < GRID.rows; r += 1) {
      for (let c = 0; c < GRID.cols; c += 1) {
        field.append(
          el('rect', {
            x: p.sx(GRID.x0) + c * cw,
            y: p.sy(GRID.y1) + r * ch,
            // 多铺 0.6px：同色相邻格在抗锯齿处会留白缝
            width: cw + 0.6,
            height: ch + 0.6,
            fill: fillOf(normalize(F_GRID[r * (GRID.cols + 1) + c], F_RANGE.min, F_RANGE.max)),
          }),
        );
      }
    }

    // ② 真等高线：逐条 level 合成一条 path（几十个节点，不是几百条 line）
    const contours = p.layer();
    for (let k = -LEVEL_COUNT; k <= LEVEL_COUNT; k += 1) {
      const segs = contourSegments(F, k * LEVEL_STEP, GRID);
      if (segs.length === 0) continue;
      const d = segs
        .map(
          ([[x1, y1], [x2, y2]]) =>
            `M ${p.sx(x1).toFixed(2)} ${p.sy(y1).toFixed(2)} L ${p.sx(x2).toFixed(2)} ${p.sy(y2).toFixed(2)}`,
        )
        .join(' ');
      contours.append(
        el('path', {
          d,
          fill: 'none',
          stroke: k === 0 ? 'var(--bm-chart-divider)' : 'var(--bm-chart-outline)',
          'stroke-width': k === 0 ? 1.5 : 1.1,
          'stroke-linecap': 'round',
          opacity: k === 0 ? 0.9 : 0.75,
        }),
      );
    }

    // ③ 梯度箭头：df 的「向量场」读法，每隔几格一支
    const arrows = p.layer();
    const head = (x: number, y: number, dxu: number, dyu: number): void => {
      const len = Math.hypot(dxu, dyu) || 1;
      const ux = dxu / len;
      const uy = -dyu / len; // 屏幕 y 朝下
      const tip = [x, y];
      const size = 4.2;
      arrows.append(
        el('polygon', {
          points: [
            `${tip[0]},${tip[1]}`,
            `${tip[0] - ux * size - uy * size * 0.5},${tip[1] - uy * size + ux * size * 0.5}`,
            `${tip[0] - ux * size + uy * size * 0.5},${tip[1] - uy * size - ux * size * 0.5}`,
          ].join(' '),
          fill: 'var(--bm-chart-line)',
          opacity: 0.85,
        }),
      );
    };
    for (let r = 1; r < GRID.rows; r += 4) {
      for (let c = 1; c < GRID.cols; c += 4) {
        const [x, y] = gridPoint(GRID, c, r);
        const gx = F_X(x, y);
        const gy = F_Y(x, y);
        const len = Math.hypot(gx, gy);
        if (len < 1e-6) continue;
        const ux = gx / len;
        const uy = gy / len;
        const from: V2 = [x - ux * 0.2, y - uy * 0.2];
        const to: V2 = [x + ux * 0.28, y + uy * 0.28];
        arrows.append(
          el('line', {
            x1: p.sx(from[0]),
            y1: p.sy(from[1]),
            x2: p.sx(to[0]),
            y2: p.sy(to[1]),
            stroke: 'var(--bm-chart-line)',
            'stroke-width': 1.4,
            'stroke-linecap': 'round',
            opacity: 0.8,
          }),
        );
        head(p.sx(to[0]), p.sy(to[1]), to[0] - from[0], to[1] - from[1]);
      }
    }

    // ④ 第三次 d 之后的系数场：处处为 0 —— 一层极淡的底色 + 一行大字
    const zero = p.layer();
    zero.append(
      el('rect', {
        x: p.sx(BOX.x0),
        y: p.sy(BOX.y1),
        width: p.sx(BOX.x1) - p.sx(BOX.x0),
        height: p.sy(BOX.y0) - p.sy(BOX.y1),
        fill: 'var(--bm-bg-surface)',
        opacity: 0.6,
      }),
    );

    // ⑤ 探针
    const probeLayer = p.layer();
    const probe = el('circle', {
      r: 6,
      fill: 'var(--bm-accent)',
      stroke: 'var(--bm-bg-canvas)',
      'stroke-width': 2,
    });
    probeLayer.append(probe);
    const probeLabel = el('text', { class: 'kit-plot__text', 'font-size': 12, fill: 'var(--bm-fg-muted)' });
    probeLabel.textContent = '探针 P';
    probeLayer.append(probeLabel);

    // ⑥ 图注：两行主标注 + 零场的两行说明 + 结论大字
    const markTop = el('text', {
      x: 16,
      y: 26,
      class: 'kit-plot__text',
      'font-size': 13,
      'font-weight': 600,
      fill: 'var(--bm-fg-strong)',
    });
    markTop.textContent = 'f = 2x²y + xy − y²';
    markTop.setAttribute('x', '16');
    markTop.setAttribute('y', '26');

    const markSecond = el('text', {
      class: 'kit-plot__text',
      'font-size': 12,
      fill: 'var(--bm-fg-default)',
    });
    markSecond.textContent = '梯度场：df 的两个系数';

    const zeroTitle = el('text', {
      class: 'kit-plot__text',
      'font-size': 26,
      'font-weight': 600,
      fill: 'var(--bm-fg-strong)',
      'text-anchor': 'middle',
    });
    zeroTitle.textContent = 'Qx − Py ≡ 0';

    const zeroNote = el('text', {
      class: 'kit-plot__text',
      'font-size': 12,
      fill: 'var(--bm-fg-muted)',
      'text-anchor': 'middle',
    });
    zeroNote.textContent = '整片平面都是 0：再取一次 d 就什么都没有了';

    const conclude = el('text', {
      class: 'kit-plot__text',
      'font-size': 22,
      'font-weight': 600,
      fill: 'var(--bm-fg-strong)',
      'text-anchor': 'middle',
    });
    conclude.textContent = 'd²f = 0';

    const textLayer = p.layer();
    textLayer.append(markTop, markSecond, zeroTitle, zeroNote, conclude);

    // 位置按 viewBox 像素给（这些是画面角标，不跟世界坐标走）
    const W = p.width;
    const H = p.height;
    markSecond.setAttribute('x', '16');
    markSecond.setAttribute('y', '46');
    zeroTitle.setAttribute('x', String(W / 2));
    zeroTitle.setAttribute('y', String(H / 2 - 6));
    zeroNote.setAttribute('x', String(W / 2));
    zeroNote.setAttribute('y', String(H / 2 + 20));
    conclude.setAttribute('x', String(W / 2));
    conclude.setAttribute('y', String(46));

    layers = {
      field,
      contours,
      arrows,
      zero,
      probe,
      probeLabel,
      markTop,
      markSecond,
      zeroTitle,
      zeroNote,
      conclude,
    };
  };

  /** 每帧只改透明度与探针坐标（不重建图元） */
  const apply = (t: number): void => {
    const p = plot;
    const L = layers;
    if (!p || !L) return;
    const { index, local } = phaseOf(t, TIMER.ends);

    // 各层的透明度：边界处两侧公式在幕尾/幕首取到同一个值，画面不跳
    const fieldAlpha =
      index === 0
        ? 1
        : index === 1
          ? 1 - 0.7 * smoothstep(0, 0.3, local)
          : index === 2
            ? 0.3 * (1 - smoothstep(0, 0.3, local))
            : 0;
    const contourAlpha =
      index === 0
        ? 1
        : index === 1
          ? 1 - 0.35 * smoothstep(0, 0.3, local)
          : index === 2
            ? 0.65 * (1 - smoothstep(0, 0.35, local))
            : 0;
    const arrowAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.12, 0.5, local) : index === 2 ? 1 - smoothstep(0, 0.3, local) : 0;
    const zeroAlpha = index < 2 ? 0 : index === 2 ? smoothstep(0.2, 0.55, local) : 1;
    const concludeAlpha = index === 3 ? smoothstep(0.08, 0.4, local) : 0;

    L.field.setAttribute('opacity', String(fieldAlpha));
    L.contours.setAttribute('opacity', String(contourAlpha));
    L.arrows.setAttribute('opacity', String(arrowAlpha));
    L.zero.setAttribute('opacity', String(zeroAlpha));
    L.zeroTitle.setAttribute('opacity', String(zeroAlpha));
    L.zeroNote.setAttribute('opacity', String(zeroAlpha * 0.9));
    L.conclude.setAttribute('opacity', String(concludeAlpha));
    L.markTop.setAttribute('opacity', String(index <= 1 ? 1 : 1 - smoothstep(0, 0.3, local)));
    L.markSecond.setAttribute('opacity', String(arrowAlpha));

    // 探针：前两幕钉在 P，后两幕沿椭圆走（同一个函数驱动图形与读数，AGENTS 8.3）
    const pos = index <= 1 ? PROBE : index === 2 ? PROBE : probeAt(local);
    L.probe.setAttribute('cx', String(p.sx(pos[0])));
    L.probe.setAttribute('cy', String(p.sy(pos[1])));
    L.probeLabel.setAttribute('x', String(p.sx(pos[0]) + 12));
    L.probeLabel.setAttribute('y', String(p.sy(pos[1]) + 16));

    const v = chainAt(pos[0], pos[1]);
    reads?.f.set(fmt2(v.f));
    reads?.fx.set(`${fmt2(v.fx)} dx`);
    reads?.fy.set(`${fmt2(v.fy)} dy`);
    reads?.qx.set(fmt2(v.qx));
    reads?.py.set(fmt2(v.py));
    reads?.sum.set(fmt2(v.ddf));
  };

  return lesson({
    title: '从 0-形式到 2-形式，再取一次 d',
    intro: '先用一个具体的函数把 $d$ 的两步走完，再看第二次 $d$ 为什么必然是 $0$。',
    seconds: [3.4, 3.8, 4.0, 4.6],
    captions: [
      '$f=2x^2y+xy-y^2$ 是一张高度场：等高线把平面分成高低不同的层。',
      '$df=f_x\\,dx+f_y\\,dy$：系数就是梯度，等高线换个读法就是 1-形式的密度。',
      '再取一次 $d$：$d\\omega=(Q_x-P_y)\\,dx\\wedge dy$，而 $Q_x=P_y=4x+1$。',
      '探针走到哪儿都读到 $0$ —— $d^2=0$，边界两次为空。',
    ],
    // 第 2、3 幕结尾停一下：这两幕的读数要留几秒看清
    pauseAtSegments: [1, 2],
    columns: 1,
    mountFigure(host) {
      build(host);
      apply(0);
    },
    mountPanel(host) {
      reads = {
        f: readout(host, { label: 'f(P)' }),
        fx: readout(host, { label: 'df 的 dx 系数 f_x' }),
        fy: readout(host, { label: 'df 的 dy 系数 f_y' }),
        qx: readout(host, { label: 'Q_x = f_yx' }),
        py: readout(host, { label: 'P_y = f_xy' }),
        sum: readout(host, { label: 'd²f = Q_x − P_y' }),
      };
      hint(
        host,
        `$P=${DF_P}$、$Q=${DF_Q}$；于是 $Q_x=P_y=4x+1$，两者之差恒为 $0$。读数取在探针 $P$ 处，前两幕它钉在 $(${PROBE[0]}, ${PROBE[1]})$。`,
      );
      card(host, {
        title: '两步的坐标公式',
        body: '$d$ 把阶数抬一：0-形式 → 1-形式 → 2-形式。平面上 $2$-形式再往上没有位置，所以 $d$ 到此为止。',
        formula:
          'df=f_x\\,dx+f_y\\,dy,\\quad d\\omega=(Q_x-P_y)\\,dx\\wedge dy,\\quad d^2f=0',
      });
    },
    update(t) {
      apply(t);
    },
  });
}

/** registry 约定认 createViz；这里留一个显式别名 */
export const createViz = createExteriorDerivativeViz;
