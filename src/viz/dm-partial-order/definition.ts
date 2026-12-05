/**
 * 偏序与等价关系
 *
 * 两节：
 *
 *   ① Hasse 图 —— 用 {1, 2, 3, 4, 6, 12} 的整除偏序做例子。
 *      第一幕先把**全部**关系都画出来（1 到 12 也连线），线密得看不清；
 *      第二幕只留下覆盖关系，图立刻干净，这就是 Hasse 图；
 *      第三幕把自反、反对称、传递三条性质摆出来。
 *      面板里的滑杆可以手动在第二幕里逐帧回看「关系从密到疏」。
 *
 *   ② 极大与最大、等价类 —— 无时间轴，用户自己在图上点。
 *      两个例子对照着看：{1,2,3,4,6,12} 有唯一的最大元 12；
 *      {1,2,3,4,6} 的 4 和 6 互不整除，都是极大元，却**没有最大元**
 *      —— 这正是「极大元可以有多个，最大元至多一个」。
 *      再切到「模 3 同余」看等价关系把集合切成互不相交的等价类。
 *
 * 第一节走时间轴，第二节是交互型。
 */
import {
  DIVISIBILITY,
  DIVISIBILITY_SMALL,
  checkOrder,
  closure,
  extrema,
  mod3Classes,
  type Poset,
} from './math';
import { lesson } from '../kit/lesson';
import { card, readout, toggle } from '../kit/panel';
import { lerp, smoothstep, timing } from '../kit/anim';
import { el } from '../svg';

/** 绘图区：viewBox 内的世界坐标 */
const W = 360;
const H = 360;
const X0 = 46;
const X1 = W - 46;
const Y_TOP = 54;
const Y_BOT = 318;
const NODE_R = 16;

/** Hasse 图的图元样式。只写本页独有的类，不碰公共样式表 */
const HASSE_CSS = [
  '.viz__hasse-node { fill: var(--bm-bg-surface); stroke: var(--bm-chart-line); stroke-width: 2.2; }',
  '.viz__hasse-node--mark { fill: var(--bm-brand-a14); }',
  '.viz__hasse-node--chosen { fill: var(--bm-brand-a24); }',
  '.viz__hasse-label { font-size: 14px; font-weight: 600; fill: var(--bm-fg-strong); }',
  '.viz__hasse-cover { stroke: var(--bm-chart-line); stroke-width: 2.2; stroke-linecap: round; }',
  '.viz__hasse-extra { stroke: var(--bm-chart-outline); stroke-width: 1.4; stroke-dasharray: 5 4; stroke-linecap: round; }',
  '.viz__hasse-band { fill: var(--bm-brand-a07); stroke: none; }',
  '.viz__hasse-band-label { font-size: 12px; font-weight: 500; fill: var(--bm-fg-muted); }',
].join('\n');

let cssInjected = false;

/** 把本页的图元样式写进文档（幂等，只写一次） */
function injectHasseCss(): void {
  if (cssInjected) return;
  cssInjected = true;
  const style = document.createElement('style');
  style.textContent = HASSE_CSS;
  document.head.append(style);
}

/** 层号 → 竖直位置（0 在最底下） */
const yOf = (poset: Poset, layer: number): number => {
  const layers =
    poset.elements.reduce((max, d) => Math.max(max, d.layer), 0) + 1;
  return lerp(Y_BOT, Y_TOP, layer / (layers - 1 || 1));
};

/** 元素在画布上的位置 */
const placeOf = (poset: Poset, i: number): { x: number; y: number } => ({
  x: lerp(X0, X1, poset.elements[i].x),
  y: yOf(poset, poset.elements[i].layer),
});

/** 一段「从 a 到 b」的边：两端各让出圆球半径，线收在球面上 */
const edgePath = (a: { x: number; y: number }, b: { x: number; y: number }): string => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const sx = a.x + ux * NODE_R;
  const sy = a.y + uy * NODE_R;
  const ex = b.x - ux * NODE_R;
  const ey = b.y - uy * NODE_R;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} L ${ex.toFixed(2)} ${ey.toFixed(2)}`;
};

/** 第一节的时间轴：三幕，秒数只写这一处，边界由 timing 推 */
const HASSE_TIMING = timing([3.4, 3.6, 3.2]);
const A1_START = HASSE_TIMING.starts[1];
const A1_END = HASSE_TIMING.ends[1];

/**
 * 第一节：Hasse 图。
 *
 * 三幕：全部关系 → 只留覆盖 → 三条性质。
 * 第二幕里「画多少传递闭包」由 t 驱动，滑杆只是在这一幕里回看。
 */
function hassePart() {
  const size = DIVISIBILITY.elements.length;
  const fullPairs = closure(DIVISIBILITY.covers, size);
  const check = checkOrder(fullPairs, size);
  void check;

  let edgeLayer: SVGGElement;
  let nodeLayer: SVGGElement;
  let labelLayer: SVGGElement;
  let density: HTMLInputElement;
  let densityLabel: HTMLElement;
  let panelEl: HTMLElement;

  let amount = 0;
  let drawnAmount = -1;

  const drawEdges = (value: number): void => {
    drawnAmount = value;
    const fragment = document.createDocumentFragment();

    // 覆盖关系始终画满
    for (const edge of DIVISIBILITY.covers) {
      fragment.append(
        el('path', { d: edgePath(placeOf(DIVISIBILITY, edge.from), placeOf(DIVISIBILITY, edge.to)), class: 'viz__hasse-cover' }),
      );
    }

    // 传递闭包里多出来的边按 value 淡入
    for (let from = 0; from < size; from += 1) {
      for (let to = 0; to < size; to += 1) {
        if (from === to) continue;
        if (!fullPairs.has(`${from}->${to}`)) continue;
        if (DIVISIBILITY.covers.some((e) => e.from === from && e.to === to)) continue;
        const node = el('path', {
          d: edgePath(placeOf(DIVISIBILITY, from), placeOf(DIVISIBILITY, to)),
          class: 'viz__hasse-extra',
        });
        node.style.opacity = String(value);
        fragment.append(node);
      }
    }

    edgeLayer.replaceChildren(fragment);
  };

  return {
    title: 'Hasse 图',
    intro: '集合上的关系太密，看不清结构。Hasse 图只留下「直接盖住」的那几条边。',
    seconds: [3.4, 3.6, 3.2],
    captions: [
      '先把所有 $a \\le b$ 都连上，1 到 12 也连，线密得看不清。',
      '只保留覆盖关系：中间没有别的元素，这条边才画。',
      '自反、反对称、传递三条性质，由覆盖关系一并保证。',
    ],
    pauseAtSegments: [1],
    columns: 1,

    mountFigure(host: HTMLElement): void {
      injectHasseCss();

      const svg = el('svg', {
        class: 'viz__plot',
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': '集合 {1,2,3,4,6,12} 的整除偏序 Hasse 图',
      });

      edgeLayer = el('g', {});
      nodeLayer = el('g', {});
      labelLayer = el('g', {});

      for (let i = 0; i < size; i += 1) {
        const p = placeOf(DIVISIBILITY, i);
        nodeLayer.append(el('circle', { cx: p.x, cy: p.y, r: NODE_R, class: 'viz__hasse-node' }));
        const label = el('text', {
          x: p.x,
          y: p.y + 5,
          class: 'viz__hasse-label',
          'text-anchor': 'middle',
        });
        label.textContent = DIVISIBILITY.elements[i].name;
        labelLayer.append(label);
      }

      svg.append(edgeLayer, nodeLayer, labelLayer);
      host.append(svg);
    },

    mountPanel(host: HTMLElement, ctx: { progress: number; setProgress(t: number): void }): void {
      panelEl = document.createElement('div');
      panelEl.className = 'viz__panel-a';

      panelEl.append(
        card(panelEl, {
          title: '三条性质',
          body: '自反、反对称、传递都成立，这就是偏序。',
          formula: 'a \\le b \\land b \\le a \\Rightarrow a = b',
        }),
      );

      const wrap = document.createElement('div');
      wrap.className = 'viz__n-row';
      const label = document.createElement('label');
      label.className = 'viz__n-label';
      label.textContent = '关系密度';
      density = document.createElement('input');
      density.type = 'range';
      density.min = '0';
      density.max = '1';
      density.step = '0.01';
      density.value = '0';
      densityLabel = document.createElement('output');
      densityLabel.className = 'viz__n-value';
      densityLabel.textContent = '覆盖';
      wrap.append(label, density, densityLabel);
      panelEl.append(wrap);

      host.append(panelEl);

      // 滑杆 = 在第二幕里逐帧回看。进度条与滑杆读同一份 t，位置永远一致。
      density.addEventListener('input', () => {
        ctx.setProgress(lerp(A1_START, A1_END, Number(density.value)));
      });
    },

    update(t: number, phase: { index: number; local: number }): void {
      // 第二幕内，传递闭包从「只有覆盖」长到「全关系」；其余两幕固定
      amount = phase.index === 0 ? 0 : phase.index === 1 ? phase.local : 1;
      density.value = String(amount);
      densityLabel.textContent = amount < 0.5 ? '覆盖' : '全关系';

      if (Math.abs(amount - drawnAmount) > 1e-4) drawEdges(amount);

      // 节点、边、标签一起淡入（标签挂在同层，避免字先于图出现）
      const inOp = smoothstep(0, 0.4, t);
      edgeLayer.style.opacity = String(inOp);
      nodeLayer.style.opacity = String(inOp);
      labelLayer.style.opacity = String(inOp);
    },
  };
}

/**
 * 第二节：极大元 vs 最大元，以及等价关系。
 *
 * 无时间轴：用户在图上点元素，读数立刻给出判定；
 * 两个偏序集对照，再切到模 3 同余看等价类。
 */
function extremaPart() {
  let poset: Poset = DIVISIBILITY;
  let equiv = false;
  let chosen = -1;

  let edgeLayer: SVGGElement;
  let nodeLayer: SVGGElement;
  let labelLayer: SVGGElement;
  let panelEl: HTMLElement;
  let reading: ReturnType<typeof readout>;

  const fullPairs = closure(poset.covers, poset.elements.length);

  const drawPoset = (highlight: number): void => {
    const size = poset.elements.length;
    const pairs = closure(poset.covers, size);
    const ex = extrema(pairs, size);

    const edges = document.createDocumentFragment();
    for (const edge of poset.covers) {
      edges.append(
        el('path', { d: edgePath(placeOf(poset, edge.from), placeOf(poset, edge.to)), class: 'viz__hasse-cover' }),
      );
    }
    edgeLayer.replaceChildren(edges);

    const nodes = document.createDocumentFragment();
    const marks = new Set(ex.maximal);
    for (let i = 0; i < size; i += 1) {
      const p = placeOf(poset, i);
      const isChosen = i === highlight;
      nodes.append(
        el('circle', {
          cx: p.x,
          cy: p.y,
          r: isChosen ? NODE_R + 5 : NODE_R,
          class: isChosen
            ? 'viz__hasse-node viz__hasse-node--chosen'
            : marks.has(i)
              ? 'viz__hasse-node viz__hasse-node--mark'
              : 'viz__hasse-node',
        }),
      );
      const label = el('text', {
        x: p.x,
        y: p.y + 5,
        class: 'viz__hasse-label',
        'text-anchor': 'middle',
      });
      label.textContent = poset.elements[i].name;
      nodes.append(label);
    }
    nodeLayer.replaceChildren(nodes);
    labelLayer.replaceChildren();
    void fullPairs;
  };

  /** 模 3 同余：0..8 分成三个等价类，每类用一条浅色带包住 */
  const drawEquiv = (): void => {
    const classes = mod3Classes(9);
    const cy = 190;
    const centers = [92, 180, 268];
    edgeLayer.replaceChildren();
    nodeLayer.replaceChildren();

    const fragment = document.createDocumentFragment();
    classes.forEach((cls, ci) => {
      const cx = centers[ci] ?? 180;
      const members = cls.map((v, k) => ({ x: cx + (k - 1) * 28, y: cy, v }));
      const xs = members.map((m) => m.x);
      fragment.append(
        el('ellipse', {
          cx: (Math.max(...xs) + Math.min(...xs)) / 2,
          cy,
          rx: (Math.max(...xs) - Math.min(...xs)) / 2 + 26,
          ry: 46,
          class: 'viz__hasse-band',
        }),
      );
      for (const m of members) {
        fragment.append(el('circle', { cx: m.x, cy: m.y, r: NODE_R, class: 'viz__hasse-node' }));
        const label = el('text', {
          x: m.x,
          y: m.y + 5,
          class: 'viz__hasse-label',
          'text-anchor': 'middle',
        });
        label.textContent = String(m.v);
        fragment.append(label);
      }
      const cap = el('text', {
        x: cx,
        y: cy - 56,
        class: 'viz__hasse-band-label',
        'text-anchor': 'middle',
      });
      cap.textContent = `余 ${cls[0] % 3}`;
      fragment.append(cap);
    });
    labelLayer.replaceChildren(fragment);
  };

  const report = (): void => {
    if (equiv) {
      reading.set('9 个元素切成 3 个等价类');
      return;
    }
    const size = poset.elements.length;
    const ex = extrema(closure(poset.covers, size), size);
    if (chosen < 0) {
      reading.set('点图上的一个元素');
      return;
    }
    const name = poset.elements[chosen].name;
    reading.set(
      ex.maximum === chosen
        ? `${name}：最大元`
        : ex.maximal.includes(chosen)
          ? `${name}：极大元，非最大`
          : `${name}：两者都不是`,
    );
  };

  return {
    title: '极大与最大，等价类',
    intro: '极大元只看上方有没有，最大元还要管住全图 —— 两者不是一回事。',
    seconds: [],
    captions: [
      '点一个元素，看它是极大元、最大元，还是两者都不是。',
      '模 3 同余把集合切成互不相交的等价类。',
    ],
    columns: 1,

    mountFigure(host: HTMLElement): void {
      injectHasseCss();

      const svg = el('svg', {
        class: 'viz__plot',
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': '偏序集的极大元与最大元，以及模 3 同余的等价类',
      });

      edgeLayer = el('g', {});
      nodeLayer = el('g', {});
      labelLayer = el('g', {});
      svg.append(edgeLayer, nodeLayer, labelLayer);
      host.append(svg);

      drawPoset(-1);

      svg.addEventListener('click', (event) => {
        if (equiv) return;
        const target = event.target as Element;
        if (target.tagName !== 'circle') return;
        const cx = Number(target.getAttribute('cx'));
        const cy = Number(target.getAttribute('cy'));
        let best = -1;
        let bestDist = Infinity;
        for (let i = 0; i < poset.elements.length; i += 1) {
          const p = placeOf(poset, i);
          const dist = Math.hypot(p.x - cx, p.y - cy);
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
        }
        if (bestDist <= NODE_R + 6) {
          chosen = best;
          drawPoset(chosen);
          report();
        }
      });
    },

    mountPanel(host: HTMLElement, ctx: { setPanelColumns(n: number): void }): void {
      ctx.setPanelColumns(1);

      panelEl = document.createElement('div');
      panelEl.className = 'viz__panel-a';

      // 切到「没有最大元」的对照例子
      const swap = toggle(panelEl, {
        label: '换成没有最大元的例子',
        onChange: (on: boolean) => {
          poset = on ? DIVISIBILITY_SMALL : DIVISIBILITY;
          chosen = -1;
          drawPoset(-1);
          report();
        },
      });
      swap.set(false);

      // 切到等价关系
      const equivBtn = toggle(panelEl, {
        label: '看等价关系（模 3 同余）',
        onChange: (on: boolean) => {
          equiv = on;
          if (equiv) drawEquiv();
          else drawPoset(-1);
          report();
        },
      });
      equivBtn.set(false);

      panelEl.append(
        card(panelEl, {
          title: '极大 ≠ 最大',
          body: '极大元可以有多个；最大元要比全图都大，至多一个。',
          formula: 'a\\text{ 极大} \\nRightarrow a\\text{ 最大}',
        }),
      );

      reading = readout(panelEl, { label: '当前元素' });
      host.append(panelEl);
    },

    update(): void {
      // 无时间轴：挂载后只渲染一次，之后由点击与开关驱动
      if (!equiv) drawPoset(chosen);
    },

    caption(): string {
      return equiv
        ? '模 3 同余把集合切成互不相交的等价类。'
        : '点一个元素，看它是极大元、最大元，还是两者都不是。';
    },
  };
}

export function createViz() {
  return lesson(hassePart(), extremaPart());
}
