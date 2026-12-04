/**
 * 曲面论基本定理
 *
 * 一句话：第一、第二基本形式满足 Gauss-Codazzi 方程时局部可积，并在连通域上由初始标架唯一确定（差一个刚体运动）。
 * 本页第二节只检查平坦度量与常系数对角第二基本形式这一特例，不能替代一般条件。
 *
 * 第一节把一张纸卷成筒：$I$ 一点没变，变的只有 $II$。
 * 第二节把它变成一道判定：拖两个主曲率，看两条积分路径走不走得到同一个点。
 * 第三节收束成卡片。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import { add, bendPoint, gaussDefect, twoPaths } from './math';

const U_RANGE: [number, number] = [-1.55, 1.55];
const V_RANGE: [number, number] = [-0.95, 0.95];
/** 第二节两条路径的长度 */
const PATH_U = 1.15;
const PATH_V = 0.92;

let lastCT = 0;

function stageOf(
  host: HTMLElement,
  label: string,
  pitch: number,
): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.62, pitch, padding: 0.2, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 结论幕的卡片是自己搭的，KaTeX 到货后补渲染一次 */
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

/** 沿 v 方向（纸的宽度）平移一段，用来把几片曲面并排放 */
const shift = (offset: number): V3 => [offset, 0, 0];

function sheet(scene: Scene3D, k: number, offset: number, alpha: number, wire: boolean): void {
  scene.surface((u, v) => add(bendPoint(k, u, v), shift(offset)), {
    u: U_RANGE,
    v: V_RANGE,
    res: [24, 12],
    fill: PALETTE.accent,
    alpha,
    ...(wire ? { wire: PALETTE.accentSoft, wireAlpha: 0.24 } : {}),
  });
}

export function createViz() {
  // ── 第一节：卷纸 ─────────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    k: ReturnType<typeof readout>;
    form: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;
    const k = index === 0 ? 1.45 * smoothstep(0.08, 0.92, local) : 1.45;

    sceneA.begin();
    if (index === 0) {
      sheet(sceneA, k, 0, 0.18, true);
      // 一格参数方块：卷起来之后，它的边长依然是 1
      const cell: Array<[number, number]> = [
        [0.15, -0.3],
        [0.95, -0.3],
        [0.95, 0.4],
        [0.15, 0.4],
      ];
      const corners = cell.map(([u, v]) => bendPoint(k, u, v));
      sceneA.polygon(corners, {
        fill: PALETTE.strong,
        alpha: 0.22,
        outline: PALETTE.strong,
        outlineDash: '4 4',
        outlineAlpha: 0.6,
      });
      sceneA.label(bendPoint(k, 0.55, 0.62), '这一格：边长恒为 1', { color: PALETTE.strong });
    } else {
      sheet(sceneA, 0, -2.55, 0.16, true);
      sheet(sceneA, 1.45, 2.55, 0.16, true);
      sceneA.label([-2.55, 0, 0.42], '平面  II = 0', { color: PALETTE.muted });
      sceneA.label([2.55, 1.0, 0.42], '圆筒  II = k₁du²', { color: PALETTE.muted });
    }
    sceneA.end();

    readsA?.k.set(`${k.toFixed(2)}（半径 ${k > 0.05 ? (1 / k).toFixed(2) : '∞'}）`);
    readsA?.form.set('E=1，F=0，G=1');
  };

  // ── 第二节：拼表判定器 ───────────────────────────────
  let sceneB: Scene3D | null = null;
  const params = { k1: 1.1, k2: 0 };
  let readsB: {
    product: ReturnType<typeof readout>;
    gap: ReturnType<typeof readout>;
    status: HTMLElement;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const { k1, k2 } = params;
    const paths = twoPaths(k1, k2, PATH_U, PATH_V, 200);
    const defect = gaussDefect(k1, k2);
    const consistent = defect < 0.02;

    sceneB.begin();
    sceneB.curve(paths.first, { color: PALETTE.accent, width: 2.8 });
    sceneB.curve(paths.second, {
      color: PALETTE.line,
      width: 2.4,
      dash: '6 5',
    });
    sceneB.point([0, 0, 0] as V3, { color: PALETTE.strong, radius: 4 });
    sceneB.label([0.06, -0.08, 0.08] as V3, 'O', { color: PALETTE.strong });

    if (paths.gap > 0.004) {
      // 缺口：暖色只表示「这里对不上」
      sceneB.curve([paths.endFirst, paths.endSecond], {
        color: PALETTE.warm,
        width: 3,
        dash: '4 4',
      });
      sceneB.point(paths.endFirst, { color: PALETTE.warm, radius: 4 });
      sceneB.point(paths.endSecond, { color: PALETTE.warm, radius: 4 });
      sceneB.label(add(paths.endFirst, [0.05, 0.05, 0.05] as V3), '先 u 后 v', {
        color: PALETTE.accent,
      });
      sceneB.label(add(paths.endSecond, [0.05, -0.12, 0.05] as V3), '先 v 后 u', {
        color: PALETTE.line,
      });
    } else {
      sceneB.point(paths.endFirst, { color: PALETTE.strong, radius: 4 });
      sceneB.label(add(paths.endFirst, [0.08, 0.06, 0.06] as V3), '两条路会合', {
        color: PALETTE.strong,
      });
    }
    sceneB.end();

    readsB?.product.set(`${(k1 * k2).toFixed(2)}（要求 0）`);
    readsB?.gap.set(paths.gap.toFixed(3));
    if (readsB) {
      readsB.status.textContent = consistent ? '拼得出：Gauss 方程成立' : '拼不出：两条路对不上';
      readsB.status.className = `kit-badge kit-badge--${consistent ? 'accent' : 'warm'}`;
    }
  };

  // ── 第三节：可展曲面族收束 ───────────────────────────
  let sceneC: Scene3D | null = null;
  let overlay: HTMLElement | null = null;

  const drawC = (t: number): void => {
    if (overlay) {
      const show = t > 0.24;
      overlay.style.opacity = show ? '1' : '0';
      overlay.style.visibility = show ? 'visible' : 'hidden';
    }
    if (!sceneC) return;
    const reveal = smoothstep(0.02, 0.5, t);
    const scene = sceneC;
    scene.begin();
    const ks = [0, 0.85, 1.7];
    ks.forEach((k, i) => {
      if (reveal < i * 0.28) return;
      sheet(scene, k, (i - 1) * 2.5, 0.14, true);
    });
    scene.end();
  };

  return lesson(
    {
      title: '同一张纸，不同的弯法',
      intro: '把纸卷成筒，长度、角度都没变 —— 第一基本形式一模一样。变的只有第二基本形式。',
      seconds: [4.0, 4.4],
      captions: [
        '卷起来：每一格被弯了，可边长还是 1，$I$ 一点没变。',
        '同一张 $I$：配上 $II=0$ 是平面，配上 $II=k_1\\,du^{2}$ 是圆筒。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '一张纸卷成圆筒，以及平面与圆筒的并排对比', 0.42);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '第一基本形式',
          body: '卷纸是等距变换：不管卷成什么样，这一张表都不动。',
          formula: 'I=du^{2}+dv^{2},\\qquad II=k_1\\,du^{2}',
        });
        readsA = {
          k: readout(host, { label: '当前曲率 k₁', value: '0.00' }),
          form: readout(host, { label: '第一基本形式', value: 'E=1，F=0，G=1' }),
        };
        hint(host, '这就是「可展曲面」：$K\\equiv0$，一张纸能弯出来的全部形状。');
      },
      update(t, phase) {
        void t;
        drawA(phase);
      },
    },
    {
      title: '两张表能不能配得上',
      intro: '固定 $I=du^{2}+dv^{2}$，只让 $II=k_1du^{2}+k_2dv^{2}$ 变：大多数组合拼不出曲面。',
      captions: ['此处只演示平坦度量 $I=du^{2}+dv^{2}$ 与常系数对角 $II=k_1du^{2}+k_2dv^{2}$ 这一特例：须有 $k_1k_2=0$。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '从同一点出发的两条积分路径与它们的缺口', 0.5);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          product: readout(host, { label: 'k₁k₂（此特例要求 = 0）' }),
          gap: readout(host, { label: '两条路径的缺口' }),
          status: badge(host, 'accent'),
        };
        slider(host, {
          label: 'k₁',
          min: 0,
          max: 1.6,
          step: 0.01,
          value: params.k1,
          onInput(value) {
            params.k1 = value;
            drawB();
          },
        });
        slider(host, {
          label: 'k₂',
          min: -1.5,
          max: 1.5,
          step: 0.01,
          value: params.k2,
          onInput(value) {
            params.k2 = value;
            drawB();
          },
        });
        hint(
          host,
          '在平坦度量与常系数对角 $II$ 这一特例中，Gauss 方程要求 $k_1k_2=0$。',
        );
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
    {
      title: '定理说的是什么',
      intro: '两张表 + 一组可积性方程 = 一片曲面，而且是唯一的一片。',
      seconds: [4.2],
      captions: ['满足 Gauss-Codazzi，就能积分出来；出来的曲面差一个刚体运动是同一个。'],
      columns: 0,
      mountFigure(host) {
        const built = stageOf(host, '可展曲面族：平面到圆筒的连续弯折', 0.44);
        sceneC = built.scene;
        sceneC.onChange = () => drawC(lastCT);
        overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        const cards: readonly [string, string, string][] = [
          ['两张表', '形状由 $I$ 与 $II$ 完全决定', 'I,\\ II'],
          ['可积性', 'Gauss 方程与 Codazzi 方程必须成立', 'K=\\frac{LN-M^{2}}{EG-F^{2}}'],
          ['唯一性', '满足之后曲面唯一，至多差一个刚体运动', 'I,II\\ \\Longrightarrow\\ S'],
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
