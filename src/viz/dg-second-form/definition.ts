/**
 * 第二基本形式与法曲率
 *
 * 一句话：第一基本形式量不出弯曲，第二基本形式量的是曲面「离开切平面有多快」，
 * 而它在某个方向上的取值除以第一基本形式，就是那个方向的法曲率 $k_n$。
 *
 * 第一节在椭圆抛物面上取一个一般点：先摆切平面（一阶近似），再用含法向量的
 * 平面切一刀得到法截线，最后让法平面转一整圈 —— 法截线跟着变弯。
 * 第二节把顶点上的 $a$、$b$ 交给读者，看 $k_n$ 变号时法截线翻到切平面另一侧。
 * 第三节用一排法截线收束。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import {
  add,
  curvaturesAt,
  normalCurvature,
  osculatingCircle,
  point,
  scale,
  sectionCurve,
  tangentBasis,
  tangentOf,
  unit,
  type Parab,
} from './math';

const SURF: Parab = { a: 1.6, b: 0.5 };

const U_RANGE: readonly [number, number] = [-1.2, 1.2];
const V_RANGE: readonly [number, number] = [-1.08, 1.08];

/** 第一节研究的那个一般点（不在顶点，L、M、N 都不是常数） */
const P_U = 0.62;
const P_V = -0.38;
const PHI0 = 0.62;
const T_MAX = 0.92;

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
  const scene = new Scene3D(stage, { yaw: -0.7, pitch, padding: 0.2, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 结论幕的卡片是自己搭的，KaTeX 到货后要补渲染一次（外壳管不到这里） */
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
  // ── 第一节：一般点上的法截线 ──────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: { kn: ReturnType<typeof readout>; k1: ReturnType<typeof readout> } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    // 幕内进度：法平面在第二幕淡入，第三幕转满一圈
    const planeAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.02, 0.4, local) : 1;
    const sectionAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.2, 0.62, local) : 1;
    const circleAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.55, 0.95, local) : 1;
    const phi = index <= 1 ? PHI0 : PHI0 + 2 * Math.PI * smoothstep(0.04, 0.94, local);

    const base = point(SURF, P_U, P_V);
    const { e1, e2, n } = tangentBasis(SURF, P_U, P_V);
    const w = tangentOf(SURF, P_U, P_V, phi);
    const kn = normalCurvature(SURF, P_U, P_V, phi);

    sceneA.begin();
    sceneA.surface((u, v) => point(SURF, u, v), {
      u: U_RANGE,
      v: V_RANGE,
      res: [26, 24],
      fill: PALETTE.accent,
      alpha: 0.14,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.22,
    });

    // 切平面：辅助面只描虚线，不填充（叠起来会成灰块）
    sceneA.plane(add(base, scale(e1, -0.62)), scale(e1, 1.24), scale(e2, 1.24), {
      fill: PALETTE.accent,
      alpha: 0,
      outline: PALETTE.muted,
      outlineDash: '4 4',
      outlineAlpha: 0.55,
    });

    // 法平面：过 P 点、张在 w 与 n 上
    if (planeAlpha > 0.02) {
      const corner = add(add(base, scale(w, -T_MAX)), scale(n, -0.42));
      sceneA.plane(corner, scale(w, 2 * T_MAX), scale(n, 0.84), {
        fill: PALETTE.line,
        alpha: 0.07 * planeAlpha,
        outline: PALETTE.line,
        outlineDash: '5 5',
        outlineAlpha: 0.5 * planeAlpha,
      });
    }

    if (sectionAlpha > 0.02) {
      sceneA.curve(sectionCurve(SURF, P_U, P_V, phi, T_MAX), {
        color: PALETTE.accent,
        width: 3,
        opacity: sectionAlpha,
      });
    }

    if (circleAlpha > 0.02) {
      const circle = osculatingCircle(SURF, P_U, P_V, phi);
      if (circle.length > 2) {
        sceneA.curve(circle, {
          color: PALETTE.accentSoft,
          width: 1.6,
          dash: '6 5',
          opacity: circleAlpha * 0.95,
        });
      }
    }

    // 法向量与切方向
    sceneA.arrow(base, add(base, scale(n, 0.52)), { color: PALETTE.strong, width: 2.2 });
    sceneA.label(add(base, scale(n, 0.6)), 'n', { color: PALETTE.strong });
    if (planeAlpha > 0.3) {
      sceneA.arrow(base, add(base, scale(w, 0.55)), { color: PALETTE.line, width: 2.4 });
      sceneA.label(add(base, scale(w, 0.63)), 'w', { color: PALETTE.line });
    }
    sceneA.point(base, { color: PALETTE.strong, radius: 4.2 });
    sceneA.label(add(base, scale(e2, -0.18)), 'P', { color: PALETTE.strong });
    sceneA.end();

    readsA?.kn.set(kn.toFixed(2));
  };

  // ── 第二节：顶点处，把形状参数交给读者 ───────────────
  let sceneB: Scene3D | null = null;
  const params = { phi: 0.4, a: 1.6, b: 0.5 };
  let readsB: {
    kn: ReturnType<typeof readout>;
    ii: ReturnType<typeof readout>;
    shape: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const shape: Parab = { a: params.a, b: params.b };
    // 顶点：E=G=1、F=0，法向量竖直，法截线就是竖直平面里的那条曲线
    const base = point(shape, 0, 0);
    const w = unit([Math.cos(params.phi), Math.sin(params.phi), 0]);
    const n: V3 = [0, 0, 1];
    const kn = normalCurvature(shape, 0, 0, params.phi);
    const { k1, k2 } = curvaturesAt(shape, 0, 0);

    sceneB.begin();
    sceneB.surface((u, v) => point(shape, u, v), {
      u: [-1.1, 1.1],
      v: [-1.05, 1.05],
      res: [26, 24],
      fill: PALETTE.accent,
      alpha: 0.14,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.22,
    });

    // 切平面（z=0 的那一块）
    sceneB.plane([-0.9, -0.85, 0], [1.8, 0, 0], [0, 1.7, 0], {
      fill: PALETTE.accent,
      alpha: 0,
      outline: PALETTE.muted,
      outlineDash: '4 4',
      outlineAlpha: 0.55,
    });

    // 法平面
    const corner = add(add(base, scale(w, -T_MAX)), scale(n, -0.62));
    sceneB.plane(corner, scale(w, 2 * T_MAX), scale(n, 1.24), {
      fill: PALETTE.line,
      alpha: 0.07,
      outline: PALETTE.line,
      outlineDash: '5 5',
      outlineAlpha: 0.5,
    });

    sceneB.curve(sectionCurve(shape, 0, 0, params.phi, T_MAX), {
      color: PALETTE.accent,
      width: 3,
    });

    const circle = osculatingCircle(shape, 0, 0, params.phi);
    if (circle.length > 2) {
      sceneB.curve(circle, { color: PALETTE.accentSoft, width: 1.6, dash: '6 5' });
    }

    sceneB.arrow(base, add(base, scale(n, 0.58)), { color: PALETTE.strong, width: 2.2 });
    sceneB.label(add(base, scale(n, 0.66)), 'n', { color: PALETTE.strong });
    sceneB.arrow(base, add(base, scale(w, 0.6)), { color: PALETTE.line, width: 2.4 });
    sceneB.label(add(base, scale(w, 0.68)), 'w', { color: PALETTE.line });
    sceneB.point(base, { color: PALETTE.strong, radius: 4.2 });
    sceneB.end();

    readsB?.kn.set(kn.toFixed(2));
    readsB?.ii.set(`L=${params.a.toFixed(2)}，M=0，N=${params.b.toFixed(2)}`);
    readsB?.shape.set(
      k1 * k2 > 1e-6
        ? '椭圆点（同号）'
        : k1 * k2 < -1e-6
          ? '双曲点（异号）'
          : '抛物点（有一个为 0）',
    );
  };

  // ── 第三节：一排法截线收束 ───────────────────────────
  let sceneC: Scene3D | null = null;
  let overlay: HTMLElement | null = null;

  const drawC = (t: number): void => {
    if (overlay) {
      const show = t > 0.24;
      overlay.style.opacity = show ? '1' : '0';
      overlay.style.visibility = show ? 'visible' : 'hidden';
    }
    if (!sceneC) return;
    const base = point(SURF, P_U, P_V);
    const { e1, e2, n } = tangentBasis(SURF, P_U, P_V);
    const reveal = smoothstep(0.02, 0.5, t);

    sceneC.begin();
    sceneC.surface((u, v) => point(SURF, u, v), {
      u: U_RANGE,
      v: V_RANGE,
      res: [24, 22],
      fill: PALETTE.accent,
      alpha: 0.1,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.16,
    });

    const count = 12;
    for (let i = 0; i < count; i += 1) {
      const phi = (i / count) * Math.PI * 2;
      const local = Math.min(1, Math.max(0, reveal * 1.35 - i / count));
      if (local <= 0.01) continue;
      sceneC.curve(sectionCurve(SURF, P_U, P_V, phi, T_MAX * local, 30), {
        color: PALETTE.accent,
        width: 1.7,
        opacity: 0.32 + 0.4 * local,
      });
    }

    sceneC.plane(add(base, scale(e1, -0.5)), scale(e1, 1), scale(e2, 1), {
      fill: PALETTE.accent,
      alpha: 0,
      outline: PALETTE.muted,
      outlineDash: '4 4',
      outlineAlpha: 0.45,
    });
    sceneC.arrow(base, add(base, scale(n, 0.46)), { color: PALETTE.strong, width: 2 });
    sceneC.point(base, { color: PALETTE.strong, radius: 4 });
    sceneC.end();
  };

  return lesson(
    {
      title: '切平面看不出弯曲',
      intro: '同一个点，切平面是唯一的；可曲面往哪边弯、弯多少，第一基本形式一个字也说不出。',
      seconds: [3.4, 4.4, 5.4],
      captions: [
        '先把曲面压到切平面上：一阶近似里，它是平的。',
        '用过 $P$ 的法平面切一刀，截线的曲率就是法曲率 $k_n$。',
        '法平面转一圈：同一个点，不同方向的法截线弯得不一样。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '椭圆抛物面上的切平面、法平面与法截线', 0.46);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '第二基本形式',
          body: '它量的是曲面离开切平面的速度，所以带符号：往上弯是正，往下弯是负。',
          formula: 'II=L\\,du^{2}+2M\\,du\\,dv+N\\,dv^{2},\\quad k_n=\\frac{II}{I}',
        });
        readsA = {
          kn: readout(host, { label: 'k_n（当前方向）', value: '1.30' }),
          k1: readout(host, { label: '该点的主曲率', value: '1.51 / 0.52' }),
        };
        const cur = curvaturesAt(SURF, P_U, P_V);
        readsA.k1.set(`${cur.k1.toFixed(2)} / ${cur.k2.toFixed(2)}`);
        hint(host, '密切圆（虚线）的圆心在 $P+\\mathbf{n}/k_n$：$k_n$ 越大，贴得越紧。');
      },
      update(t, phase) {
        void t;
        drawA(phase);
      },
    },
    {
      title: '把它交给读者：变号的弯曲',
      intro:
        '顶点处 $I=du^{2}+dv^{2}$、$II=a\\,du^{2}+b\\,dv^{2}$，法曲率就是 $a\\cos^{2}\\varphi+b\\sin^{2}\\varphi$。',
      captions: ['把 $b$ 拖到负数：法截线翻到切平面另一侧，$k_n$ 也跟着变号。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '顶点处的法截线与密切圆，随形状参数变化', 0.5);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          kn: readout(host, { label: 'k_n', value: '0.40' }),
          ii: readout(host, { label: '顶点处的 II' }),
          shape: readout(host, { label: '这一点的类型' }),
        };
        slider(host, {
          label: '方向 φ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: params.phi,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            params.phi = value;
            drawB();
          },
        });
        slider(host, {
          label: '系数 a',
          min: 0.2,
          max: 2.4,
          step: 0.01,
          value: params.a,
          onInput(value) {
            params.a = value;
            drawB();
          },
        });
        slider(host, {
          label: '系数 b',
          min: -2.4,
          max: 2.4,
          step: 0.01,
          value: params.b,
          onInput(value) {
            params.b = value;
            drawB();
          },
        });
        hint(host, '顶点处 $E=G=1$、$F=0$，所以 $k_n$ 就等于 $II$：曲线的弯曲被原样报出来。');
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
    {
      title: '一句话收住',
      intro: '两个基本形式分工明确：一个管长度，一个管弯曲。',
      seconds: [4.0],
      captions: ['$k_n=II/I$：方向变了、截线变了，但这两个形式没变。'],
      columns: 0,
      mountFigure(host) {
        const built = stageOf(host, '同一点处一串不同方向的法截线', 0.44);
        sceneC = built.scene;
        sceneC.onChange = () => drawC(lastCT);
        overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        const cards: readonly [string, string, string][] = [
          ['第一基本形式 I', '量长度与角度，管的是内蕴几何', 'I=E\\,du^{2}+2F\\,du\\,dv+G\\,dv^{2}'],
          ['第二基本形式 II', '量曲面离开切平面的速度，带符号', 'II=L\\,du^{2}+2M\\,du\\,dv+N\\,dv^{2}'],
          ['法曲率', '两个形式在同一个方向上的比值', 'k_n=\\dfrac{II}{I}'],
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
