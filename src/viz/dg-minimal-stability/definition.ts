/**
 * 极小曲面的稳定性
 *
 * 一句话：极小曲面是面积的驻点，第二变分非负就说明它在法向扰动下取极小 —— 稳定。
 *
 * 第一节在平面（最简单的极小曲面）上加一个高斯钟形法向扰动，拖 ε 看面积：
 * 面积只在 ε=0 处最小，任何扰动都让它变大。
 * 第二节把面积画成 ε 的函数，看它像一条开口向上的抛物线，底部正是第二变分 δ²A>0。
 * 第三节收束成稳定性的定义。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import {
  areaFromGrid,
  baseArea,
  perturbedHeight,
  precomputeGradSq,
  secondVariation,
} from './math';

const HALF = 1.5;
const SIGMA = 0.55;
const GRID_N = 140;

function stageOf(host: HTMLElement, label: string, pitch: number): {
  scene: Scene3D;
  destroy: () => void;
} {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.6, pitch, padding: 0.2, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

function renderMathInto(root: HTMLElement): void {
  void preloadMath().then(() => {
    root.querySelectorAll<HTMLElement>('.kit-card__body').forEach((node) => {
      node.innerHTML = renderMathText(node.textContent ?? '');
    });
    root.querySelectorAll<HTMLElement>('.kit-card__formula').forEach((node) => {
      node.innerHTML = renderMathBlock(node.textContent ?? '');
    });
  });
}

export function createViz() {
  // ── 第一节：扰动让面积变大 ───────────────────────────
  let sceneA: Scene3D | null = null;
  const param = { eps: 0.7 };
  const grid = precomputeGradSq(SIGMA, HALF, GRID_N);
  const a0 = baseArea(HALF);
  let readsA: { area: ReturnType<typeof readout>; diff: ReturnType<typeof readout> } | null = null;

  const drawA = (): void => {
    if (!sceneA) return;
    const eps = param.eps;
    sceneA.begin();
    sceneA.surface((x, y) => [x, y, perturbedHeight(x, y, eps, SIGMA)], {
      u: [-HALF, HALF],
      v: [-HALF, HALF],
      res: [56, 56],
      fill: PALETTE.accent,
      alpha: 0.3,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.12,
    });
    // 底面平面（参照）：辅助面只描边
    sceneA.plane([-HALF, -HALF, -0.02], [2 * HALF, 0, 0], [0, 2 * HALF, 0], {
      fill: PALETTE.accent,
      alpha: 0,
      outline: PALETTE.muted,
      outlineDash: '4 4',
      outlineAlpha: 0.4,
    });
    sceneA.end();

    const a = areaFromGrid(grid.g, eps, grid.h);
    readsA?.area.set(a.toFixed(4));
    readsA?.diff.set(`+${(a - a0).toFixed(4)}`);
  };

  // ── 第二节：面积曲线与第二变分 ───────────────────────
  let plot: Plot | null = null;
  let sceneB: Scene3D | null = null;
  let lastPhaseB: Phase = { index: 0, local: 0 };
  let readsB: { d2: ReturnType<typeof readout> } | null = null;

  const d2 = secondVariation(SIGMA, HALF);

  const drawB = (phase: Phase): void => {
    lastPhaseB = phase;
    const { local } = phase;

    if (plot) {
      plot.clear();
      plot.axes({ grid: true, xLabel: 'ε', yLabel: 'A(ε)' });
      // 面积曲线 A(ε)（ε ∈ [-1, 1]）
      const pts: [number, number][] = [];
      for (let i = 0; i <= 120; i += 1) {
        const e = -1 + (2 * i) / 120;
        pts.push([e, areaFromGrid(grid.g, e, grid.h)]);
      }
      plot.curve(pts, { color: 'var(--bm-chart-line)', width: 2.6 });
      // 极小点 ε=0
      plot.dot(0, a0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'ε=0' });
    }

    if (sceneB) {
      // 随动画在 ε 轴上走一遍，曲面同步起伏
      const e = Math.sin(local * Math.PI);
      sceneB.begin();
      sceneB.surface((x, y) => [x, y, perturbedHeight(x, y, e, SIGMA)], {
        u: [-HALF, HALF],
        v: [-HALF, HALF],
        res: [48, 48],
        fill: PALETTE.accent,
        alpha: 0.3,
        wire: PALETTE.accentSoft,
        wireAlpha: 0.12,
      });
      sceneB.end();
    }

    readsB?.d2.set(`> 0：${d2.toFixed(4)}`);
  };

  // ── 第三节：结论 ─────────────────────────────────────
  let overlay: HTMLElement | null = null;
  let sceneC: Scene3D | null = null;
  let lastCT = 0;

  const drawC = (t: number): void => {
    if (overlay) {
      const show = t > 0.3;
      overlay.style.opacity = show ? '1' : '0';
      overlay.style.visibility = show ? 'visible' : 'hidden';
    }
    if (!sceneC) return;
    const e = 0.55 * (1 - smoothstep(0, 0.8, t));
    sceneC.begin();
    sceneC.surface((x, y) => [x, y, perturbedHeight(x, y, e, SIGMA)], {
      u: [-HALF, HALF],
      v: [-HALF, HALF],
      res: [48, 48],
      fill: PALETTE.accent,
      alpha: 0.3,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.12,
    });
    sceneC.end();
  };

  return lesson(
    {
      title: '扰动让面积变大',
      intro: '平面是最简单的极小曲面。给它加一个法向鼓包，看看面积怎么变。',
      captions: ['拖动 ε：鼓包越高，面积越大；只有 ε=0（平面）面积最小。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '平面上的高斯法向扰动与面积', 0.44);
        sceneA = built.scene;
        sceneA.onChange = drawA;
        drawA();
        return built.destroy;
      },
      mountPanel(host) {
        readsA = {
          area: readout(host, { label: '扰动后面积 A(ε)' }),
          diff: readout(host, { label: '面积增量 A(ε)−A(0)' }),
        };
        slider(host, {
          label: '扰动幅度 ε',
          min: -1,
          max: 1,
          step: 0.01,
          value: param.eps,
          onInput(value) {
            param.eps = value;
            drawA();
          },
        });
        card(host, {
          title: '面积泛函',
          body: '一张图的面积，扰动后只会变大或不变。',
          formula: 'A[f]=\\iint\\sqrt{1+f_x^{2}+f_y^{2}}\\,dx\\,dy',
        });
        hint(host, '面积增量恒非负：平面在 ε=0 处是面积的极小点。');
        drawA();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
    {
      title: '第二变分',
      intro: '把面积画成 ε 的函数：一条开口向上的抛物线，底部就是第二变分。',
      seconds: [4.6],
      captions: ['$A(\\varepsilon)=A(0)+\\tfrac{\\varepsilon^2}{2}\\delta^2A+\\cdots$，这里 $\\delta^2A>0$。'],
      columns: 1,
      mountFigure(host) {
        // 左：面积曲线；右：同步起伏的曲面（用两个容器叠放，Plot 占主位）
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.flexDirection = 'column';
        wrap.style.gap = '8px';
        host.append(wrap);
        const plotHost = document.createElement('div');
        plotHost.style.width = '100%';
        plotHost.style.height = '220px';
        wrap.append(plotHost);
        const stageHost = document.createElement('div');
        stageHost.style.width = '100%';
        stageHost.style.aspectRatio = '4 / 3';
        stageHost.style.maxHeight = '240px';
        stageHost.style.position = 'relative';
        wrap.append(stageHost);

        plot = new Plot(plotHost, {
          width: 640,
          height: 220,
          xDomain: [-1.1, 1.1],
          // ε=±1 时面积约 10.34；留出完整曲线范围并稍加余量。
          yDomain: [8.9, 10.5],
          padding: [16, 20, 34, 44],
        });

        sceneB = new Scene3D(stageHost, { yaw: -0.6, pitch: 0.46, padding: 0.18, label: '曲面随 ε 起伏' });
        sceneB.canvas.style.position = 'absolute';
        sceneB.canvas.style.left = '0';
        sceneB.canvas.style.top = '0';
        sceneB.onChange = () => drawB(lastPhaseB);
        drawB(lastPhaseB);
        return () => sceneB?.destroy();
      },
      mountPanel(host) {
        readsB = {
          d2: readout(host, { label: '第二变分 δ²A' }),
        };
        card(host, {
          title: '第二变分公式',
          body: '对法向扰动 u，第二变分由梯度与 Gauss 曲率共同决定。',
          formula: '\\delta^{2}A=\\iint\\big(|\\nabla u|^{2}-2K\\,u^{2}\\big)\\,dA',
        });
        hint(host, '平面 $K=0$，$\\delta^2A=\\iint|\\nabla u|^2>0$，稳定。');
        drawB(lastPhaseB);
      },
      update(_t, phase) {
        drawB(phase);
      },
    },
    {
      title: '稳定性的定义',
      intro: '第二变分非负，面积在法向扰动下取极小 —— 这就是稳定。',
      seconds: [4.2],
      captions: ['极小曲面稳定 ⟺ 第二变分对任意紧支扰动非负。'],
      columns: 0,
      mountFigure(host) {
        const built = stageOf(host, '稳定的极小曲面：扰动只会增大面积', 0.42);
        sceneC = built.scene;
        sceneC.onChange = () => drawC(lastCT);
        overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        const cards: readonly [string, string, string][] = [
          ['驻点', '极小曲面的一阶变分为零', '\\delta A=0'],
          ['第二变分', '法向扰动下的面积二阶变化', '\\delta^{2}A=\\iint(|\\nabla u|^{2}-2Ku^{2})'],
          ['稳定', '对所有紧支扰动第二变分非负', '\\delta^{2}A\\ge 0'],
        ];
        for (const [title, body, formula] of cards) {
          const item = document.createElement('div');
          item.className = 'kit-card';
          const head = document.createElement('h3');
          head.className = 'kit-card__title';
          head.textContent = title;
          const text = document.createElement('p');
          text.className = 'kit-card__body';
          text.textContent = body;
          const formulaEl = document.createElement('div');
          formulaEl.className = 'kit-card__formula';
          formulaEl.textContent = formula;
          item.append(head, text, formulaEl);
          overlay.append(item);
        }
        host.append(overlay);
        renderMathInto(overlay);
        drawC(0);
        return built.destroy;
      },
      update(t) {
        lastCT = t;
        drawC(t);
      },
    },
  );
}
