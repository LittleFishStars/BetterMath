/**
 * Hopf 微分与常平均曲率
 *
 * 一句话：平均曲率 $H$ 处处相等的曲面叫常平均曲率（CMC）曲面；
 * 它的 Hopf 微分 $Q$ 全纯，而 $Q=0$ 的点正是脐点 —— 于是紧致嵌入的
 * CMC 曲面处处脐点，只能是球面（Alexandrov 定理）。
 *
 * 第一节在旋转曲面上量 $H$：鼓肚的 $H$ 逐点变，圆柱、球面则处处相同。
 * 第二节把曲面交给读者，看脐点（$k_1=k_2$，$Q=0$）何时出现。
 * 第三节收束成定理。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import {
  PROFILES,
  isUmbilic,
  meanCurvature,
  principalCurvatures,
  revolve,
} from './math';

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
  const scene = new Scene3D(stage, { yaw: -0.55, pitch, padding: 0.2, label });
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

/** 画一个旋转曲面，并在几个采样点标注 H 值 */
function drawProfile(
  scene: Scene3D,
  profile: (typeof PROFILES)[number],
  alpha: number,
  withLabels: boolean,
): void {
  const { f, xMin, xMax } = profile;
  scene.surface((x, t) => revolve(f, x, t), {
    u: [xMin, xMax],
    v: [0, Math.PI * 2],
    res: [34, 56],
    fill: PALETTE.accent,
    alpha,
    wire: PALETTE.accentSoft,
    wireAlpha: 0.14,
  });
  if (withLabels) {
    const xs = [xMin + 0.35 * (xMax - xMin), (xMin + xMax) / 2, xMax - 0.35 * (xMax - xMin)];
    for (const x of xs) {
      const h = meanCurvature(f, x);
      const p = revolve(f, x, Math.PI / 4);
      scene.point(p, { color: PALETTE.strong, radius: 3.4 });
      scene.label(p, `H=${h.toFixed(2)}`, { color: PALETTE.strong, size: 12 });
    }
  }
}

export function createViz() {
  // ── 第一节：量一量 H ─────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: { h1: ReturnType<typeof readout>; h2: ReturnType<typeof readout> } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;
    // 三幕对应三个曲面：鼓肚 → 圆柱 → 球
    const active = PROFILES[index === 0 ? 0 : index === 1 ? 1 : 2];
    const reveal = smoothstep(0.04, 0.6, local);

    sceneA.begin();
    drawProfile(sceneA, active, 0.15 * reveal, reveal > 0.6);

    // 用两个采样点对比 H 是否一致
    const { f, xMin, xMax } = active;
    const xa = xMin + 0.3 * (xMax - xMin);
    const xb = xMax - 0.3 * (xMax - xMin);
    const ha = meanCurvature(f, xa);
    const hb = meanCurvature(f, xb);
    readsA?.h1.set(`${ha.toFixed(2)}`);
    readsA?.h2.set(`${hb.toFixed(2)}`);
    sceneA.end();
  };

  // ── 第二节：脐点与 Hopf 微分 ─────────────────────────
  let sceneB: Scene3D | null = null;
  const param = { idx: 0 };
  let readsB: {
    k1: ReturnType<typeof readout>;
    k2: ReturnType<typeof readout>;
    Q: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const profile = PROFILES[param.idx];
    const { f, xMin, xMax } = profile;
    sceneB.begin();
    sceneB.surface((x, t) => revolve(f, x, t), {
      u: [xMin, xMax],
      v: [0, Math.PI * 2],
      res: [34, 56],
      fill: PALETTE.accent,
      alpha: 0.16,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.14,
    });
    // 在赤道 x=0 处量主曲率
    const [k1, k2] = principalCurvatures(f, 0);
    const p = revolve(f, 0, Math.PI / 5);
    sceneB.point(p, { color: PALETTE.strong, radius: 4 });
    sceneB.label(p, 'x=0', { color: PALETTE.strong });
    sceneB.end();

    readsB?.k1.set(k1.toFixed(3));
    readsB?.k2.set(k2.toFixed(3));
    readsB?.Q.set(isUmbilic(f, 0) ? 'Q = 0（脐点）' : 'Q ≠ 0（非脐点）');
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
    sceneC.begin();
    drawProfile(sceneC, PROFILES[2], 0.15, false);
    sceneC.end();
  };

  return lesson(
    {
      title: '量一量平均曲率',
      intro: '平均曲率 $H=(k_1+k_2)/2$。看看它在曲面上是不是处处相等。',
      seconds: [3.6, 3.2, 3.2],
      captions: [
        '鼓肚：不同点 $H$ 不同，这是非 CMC 曲面。',
        '圆柱：处处 $H=1/(2R)$，是 CMC 曲面，但 $k_1\\ne k_2$。',
        '球面：处处 $H=1/R$，且处处 $k_1=k_2$（脐点）。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '鼓肚、圆柱、球面的平均曲率对比', 0.42);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        readsA = {
          h1: readout(host, { label: 'H（左采样点）' }),
          h2: readout(host, { label: 'H（右采样点）' }),
        };
        card(host, {
          title: '平均曲率',
          body: '两个主曲率的平均。CMC 曲面就是 $H$ 处处相等的曲面。',
          formula: 'H=\\frac{k_1+k_2}{2}',
        });
        hint(host, '读两个采样点：相等就是 CMC，不相等就不是。');
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '脐点与 Hopf 微分',
      intro: 'Hopf 微分 $Q$ 在 CMC 曲面上全纯；$Q=0$ 的点正是脐点。切换曲面看看。',
      captions: ['$k_1=k_2$ 处 $Q=0$，是脐点；球面处处脐点，圆柱则不然。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '切换曲面，看 x=0 处是不是脐点', 0.46);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          k1: readout(host, { label: 'k₁（x=0）' }),
          k2: readout(host, { label: 'k₂（x=0）' }),
          Q: readout(host, { label: 'Hopf 微分' }),
        };
        slider(host, {
          label: '曲面',
          min: 0,
          max: PROFILES.length - 1,
          step: 1,
          value: 0,
          format: (v) => PROFILES[Math.round(v)].label,
          onInput(value) {
            param.idx = Math.round(value);
            drawB();
          },
        });
        card(host, {
          title: 'Hopf 微分',
          body: 'CMC 曲面上 $Q$ 全纯；紧致曲面上全纯函数只能为零。',
          formula: 'Q=0\\ \\Longleftrightarrow\\ k_1=k_2',
        });
        hint(host, '$Q$ 是第二基本形式的无迹 $(2,0)$ 部分：它消失就是脐点。');
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
    {
      title: 'Alexandrov 定理',
      intro: '把「全纯」与「紧致」合起来，只能得到处处脐点的球面。',
      seconds: [4.2],
      captions: ['嵌入的紧致 CMC 曲面，必是球面。'],
      columns: 0,
      mountFigure(host) {
        const built = stageOf(host, '球面：唯一的紧致嵌入 CMC 曲面', 0.42);
        sceneC = built.scene;
        sceneC.onChange = () => drawC(lastCT);
        overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        const cards: readonly [string, string, string][] = [
          ['CMC', '平均曲率 $H$ 处处相等', 'H=\\text{const}'],
          ['全纯', 'Hopf 微分 $Q$ 是全纯函数', 'Q\\,dz^{2}'],
          ['紧致', '紧致曲面上 $Q\\equiv0$，处处脐点', 'Q=0'],
          ['球面', '处处脐点的嵌入曲面就是球', 'S^{2}'],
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
