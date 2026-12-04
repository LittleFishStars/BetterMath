/**
 * Hilbert 定理
 *
 * 一句话：Hilbert 定理指出，双曲平面不存在完备的等距浸入 $\\mathbb R^3$。
 *
 * 第一节展示 tractricoid 的负曲率模型，并强调它不是完备双曲平面的全局嵌入。
 * 第二节只作示意：局部相切比较可以约束曲率符号，但不能替代全局证明。
 * 第三节收束成定理。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import { ridgeCircle, sphereNormal, spherePoint, tractricoid } from './math';

/** 伪球面的参数范围：u 的下界越小，越逼近那条脊 */
const U_NEAR_RIDGE = 0.08;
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

/** 结论幕卡片补渲染 KaTeX */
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
  // ── 第一节：伪球面的脊 ───────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    // u 的下界：第一幕远离脊，第二幕持续逼近，第三幕停在几乎触到脊的位置
    const uMin =
      index === 0
        ? 1.3
        : index === 1
          ? 1.3 - (1.3 - U_NEAR_RIDGE) * smoothstep(0.06, 0.94, local)
          : U_NEAR_RIDGE;
    const uMax = 2.2;

    sceneA.begin();
    sceneA.surface((u, v) => tractricoid(u, v), {
      u: [uMin, uMax],
      v: [0, Math.PI * 2],
      res: [42, 64],
      fill: PALETTE.accent,
      alpha: 0.16,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.16,
    });

    // 那条脊：u = uMin 处的边界圆，用虚线强调「这里无法再延拓」
    const ridgeAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.4, 0.8, local) : 1;
    if (ridgeAlpha > 0.02) {
      sceneA.curve(ridgeCircle(uMin, 140), {
        color: PALETTE.strong,
        width: 2.6,
        dash: '5 4',
        opacity: ridgeAlpha,
      });
      sceneA.label(tractricoid(uMin, 0), '脊：延拓到此为止', {
        color: PALETTE.strong,
      });
    }

    sceneA.end();
  };

  // ── 第二节：最远点论证 ───────────────────────────────
  let sceneB: Scene3D | null = null;
  let lastPhaseB: Phase = { index: 0, local: 0 };
  let readsB: { status: ReturnType<typeof readout> } | null = null;

  const drawB = (phase: Phase): void => {
    lastPhaseB = phase;
    if (!sceneB) return;
    const { index, local } = phase;

    // 局部比较示意，不模拟最大测地球，也不将其作为 Hilbert 定理证明。
    const R = 1.3;
    const THETA = 1.1;
    const PHI = 0.5;

    sceneB.begin();
    // 球面的局部片只展示正曲率模型，不代表一般完备曲面。
    sceneB.surface((t, p) => spherePoint(R, t, p), {
      u: [0.18, 1.5],
      v: [PHI - 0.72, PHI + 0.72],
      res: [36, 32],
      fill: PALETTE.accent,
      alpha: 0.14,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.14,
    });

    const q = spherePoint(R, THETA, PHI);
    const n = sphereNormal(R, THETA, PHI);
    const qAlpha = index === 1 ? smoothstep(0.05, 0.6, local) : 0;
    if (qAlpha > 0.02) {
      sceneB.point(q, { color: PALETTE.strong, radius: 5 });
      sceneB.arrow(q, [q[0] + n[0] * 0.55, q[1] + n[1] * 0.55, q[2] + n[2] * 0.55], {
        color: PALETTE.strong,
        width: 2.4,
        opacity: qAlpha,
      });
      sceneB.label([q[0] + n[0] * 0.62, q[1] + n[1] * 0.62, q[2] + n[2] * 0.62], '球面局部：K>0', {
        color: PALETTE.strong,
      });
    }

    sceneB.end();
    readsB?.status.set(index === 0 ? '局部相切示意，不构成全局证明' : '此球面模型 K=1/R²>0');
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
    const uMin = U_NEAR_RIDGE + 0.4 * (1 - smoothstep(0, 0.9, t));
    sceneC.begin();
    sceneC.surface((u, v) => tractricoid(u, v), {
      u: [uMin, 2.2],
      v: [0, Math.PI * 2],
      res: [42, 64],
      fill: PALETTE.accent,
      alpha: 0.15,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.15,
    });
    sceneC.end();
  };

  return lesson(
    {
      title: '差一点点：伪球面',
      intro: '要找 $K$ 恒为 $-1$ 的曲面，伪球面是最自然的候选 —— 但它有一道过不去的脊。',
      seconds: [3.6, 4.4, 3.0],
      captions: [
        '先看远离脊的一段：这里的 $K$ 处处等于 $-1$。',
        '把下界往脊推：曲面一路变细，却停在一道尖脊上。',
        '脊上不再光滑、无法延拓 —— 这就是「不能完备」的样子。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '伪球面：K≡-1，却在一条脊上终止', 0.4);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '伪球面',
          body: '由曳物线旋转而成，是 $K\\equiv -1$ 的旋转曲面。',
          formula: 'K=-1\\quad\\text{但}\\ u\\to0\\ \\text{处是尖脊}',
        });
        hint(host, '它在 $u\\to\\infty$ 方向完备，却在脊上停住 —— 离「完备」只差这一步。');
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '完备曲面必有 K>0 的点',
      intro: '局部相切比较可以约束曲率符号，但 Hilbert 定理需要全局论证。',
      seconds: [4.0, 3.6],
      captions: [
        '先看球面局部片：这里 $K=1/R^2>0$，仅作曲率符号示意。',
        '这幅图不证明一般曲面的曲率结论；Hilbert 定理的核心是双曲平面不存在完备等距浸入。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '球面局部曲率示意（不代表 Hilbert 定理证明）', 0.5);
        sceneB = built.scene;
        sceneB.onChange = () => drawB(lastPhaseB);
        drawB(lastPhaseB);
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          status: readout(host, { label: '说明' }),
        };
        card(host, {
          title: '局部示意与全局定理',
          body: '图中球面局部片满足 $K=1/R^2>0$。Hilbert 定理并非由这张图直接推出。',
          formula: '\\text{双曲平面不存在完备等距浸入 }\\mathbb R^3',
        });
        hint(host, '伪球面是常负曲率的局部模型；其有限边界本身不证明一般曲面必不完备。');
      },
      update(_t, phase) {
        drawB(phase);
      },
    },
    {
      title: 'Hilbert 定理',
      intro: '双曲平面具有常负曲率，但不能作为完备曲面等距浸入三维欧氏空间。',
      seconds: [4.2],
      captions: ['Hilbert 定理：不存在双曲平面到 $\\mathbb R^3$ 的完备等距浸入。'],
      columns: 0,
      mountFigure(host) {
        const built = stageOf(host, 'Hilbert 定理：双曲平面不存在完备等距浸入', 0.42);
        sceneC = built.scene;
        sceneC.onChange = () => drawC(lastCT);
        overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        const cards: readonly [string, string, string][] = [
          ['常负曲率', '伪球面是 $K\\equiv-1$ 的局部模型', 'K=-1'],
          ['全局障碍', '不能把局部模型直接延拓为完备嵌入', 'H^2\\not\\hookrightarrow_{\\mathrm{isom}}\\mathbb R^3'],
          ['定理', '双曲平面不存在完备等距浸入三维欧氏空间', 'Hilbert'],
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
