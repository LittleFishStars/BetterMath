/**
 * Gauss 绝妙定理
 *
 * 一句话：Gauss 曲率是「内蕴」的 —— 只要第一基本形式定了，K 就定了，
 * 你怎么把这个曲面弯到空间里去都改不了它。
 *
 * 第一节：环面上拖着点走一圈，同时用两种办法算 K —— 两个主曲率之积，
 *         和只用 E、G 的公式 —— 两个读数永远一样。
 * 第二节：把纸卷起来。切向的曲率从 0 长到 κ，另一个方向始终是 0，
 *         乘积从头到尾是 0。
 */
import { smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  KAPPA_MAX,
  RAD,
  TAU,
  gaussFromMetric,
  principal,
  stripDirS,
  stripNormal,
  stripPoint,
  stripPrincipal,
  torusDirU,
  torusDirV,
  torusNormal,
  torusPoint,
} from './math';

const TIMER = timing([3.4, 4.8, 4.4]);

function stage(host: HTMLElement, label: string, pitch: number): { scene: Scene3D; destroy: () => void } {
  const box = document.createElement('div');
  box.style.width = '100%';
  box.style.aspectRatio = '4 / 3';
  box.style.maxHeight = '440px';
  box.style.position = 'relative';
  host.append(box);
  const scene = new Scene3D(box, { yaw: -0.72, pitch, padding: 0.16, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

function arrowTo(scene: Scene3D, at: V3, dir: V3, length: number, color: string, width = 2.4): void {
  const n = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const k = length / n;
  scene.arrow(at, [at[0] + dir[0] * k, at[1] + dir[1] * k, at[2] + dir[2] * k], { color, width });
}

export function createViz() {
  // ── 第一节：环面上的两个主曲率（交互，无时间轴）──────────
  const params = { u: 25 };
  let sceneA: Scene3D | null = null;
  let readsA: {
    k1: ReturnType<typeof readout>;
    k2: ReturnType<typeof readout>;
    kExt: ReturnType<typeof readout>;
    kInt: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (): void => {
    if (!sceneA) return;
    const u = params.u * RAD;
    const p = torusPoint(u, 0);
    const pr = principal(u);
    const kInt = gaussFromMetric(u);

    sceneA.begin();
    sceneA.surface((uu, vv) => torusPoint(uu, vv), {
      u: [0, TAU],
      v: [0, TAU],
      res: [26, 40],
      fill: PALETTE.accent,
      alpha: 0.09,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.14,
    });

    // 过这一点的经线与纬线：两个主方向的载体
    const meridian: V3[] = Array.from({ length: 73 }, (_, i) => torusPoint((TAU * i) / 72, 0));
    const circle: V3[] = Array.from({ length: 97 }, (_, i) => torusPoint(u, (TAU * i) / 96));
    sceneA.curve(meridian, { color: PALETTE.accent, width: 2.2, opacity: 0.8 });
    sceneA.curve(circle, { color: PALETTE.line, width: 2.2, opacity: 0.8 });

    // 三个方向：两个主方向 + 法向
    const du = torusDirU(u, 0);
    const dv = torusDirV(0);
    const n = torusNormal(u, 0);
    arrowTo(sceneA, p, du, 0.55, PALETTE.strong, 2.6);
    arrowTo(sceneA, p, dv, 0.55, PALETTE.line, 2.6);
    arrowTo(sceneA, p, n, 0.4, PALETTE.muted, 1.8);

    sceneA.label([p[0] + du[0] * 0.68, p[1] + du[1] * 0.68, p[2] + du[2] * 0.68], 'k₁', {
      color: PALETTE.strong,
      size: 12,
    });
    sceneA.label([p[0] + dv[0] * 0.68, p[1] + dv[1] * 0.68, p[2] + dv[2] * 0.68], 'k₂', {
      color: PALETTE.line,
      size: 12,
    });
    sceneA.label([p[0] + n[0] * 0.5, p[1] + n[1] * 0.5, p[2] + n[2] * 0.5], 'n', {
      color: PALETTE.muted,
      size: 12,
    });
    sceneA.end();

    readsA?.k1.set(pr.k1.toFixed(3));
    readsA?.k2.set(pr.k2.toFixed(3));
    readsA?.kExt.set(pr.k.toFixed(3));
    readsA?.kInt.set(kInt.toFixed(3));
  };

  // ── 第二节：把纸卷起来，K 不动 ─────────────────────────
  let sceneB: Scene3D | null = null;
  let stateB = { index: 0, local: 0 };
  let readsB: {
    k1: ReturnType<typeof readout>;
    k2: ReturnType<typeof readout>;
    k: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (index: number, local: number): void => {
    stateB = { index, local };
    if (!sceneB) return;

      // 外法向约定下，两条主曲率在外圈均为负，乘积 K 仍为正。
      const kappa =
        index === 0 ? 0 : index === 1 ? KAPPA_MAX * smoothstep(0.05, 0.9, local) : KAPPA_MAX;
    const pr = stripPrincipal(kappa);

    sceneB.begin();
    sceneB.surface((s, v) => stripPoint(s, v, kappa), {
      u: [-0.85, 0.85],
      v: [-0.6, 0.6],
      res: [34, 24],
      fill: PALETTE.accent,
      alpha: 0.13,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.24,
    });

    // 在纸的中线上标出两个主方向
    const at = stripPoint(0, 0, kappa);
    const ds = stripDirS(0, kappa);
    const dn = stripNormal(0, kappa);
    arrowTo(sceneB, at, ds, 0.6, PALETTE.strong, 2.8);
    arrowTo(sceneB, at, [0, 1, 0], 0.6, PALETTE.line, 2.8);
    arrowTo(sceneB, at, dn, 0.45, PALETTE.muted, 1.8);
    sceneB.label([at[0] + ds[0] * 0.72, at[1] + ds[1] * 0.72, at[2] + ds[2] * 0.72], 'k₁', {
      color: PALETTE.strong,
      size: 12,
    });
    sceneB.label([at[0], at[1] + 0.72, at[2]], 'k₂', { color: PALETTE.line, size: 12 });
    sceneB.end();

    readsB?.k1.set(pr.k1.toFixed(2));
    readsB?.k2.set(pr.k2.toFixed(2));
    readsB?.k.set(pr.k.toFixed(2));
  };

  return lesson(
    {
      title: '两笔账算同一个 K',
      intro: '环面上一共有三种地方：外侧像球、腰线上像柱面、内侧像马鞍。拖着点走一圈。',
      captions: ['拖到管子的任何位置：$k_1k_2$ 与只用 $E$、$G$ 算出的 $K$ 始终是同一个数。'],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '环面上的两个主方向、法向与 Gauss 曲率', 0.44);
        sceneA = built.scene;
        sceneA.onChange = drawA;
        drawA();
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '绝妙定理',
          body: 'K 不必知道曲面怎么弯在空间里 —— 第一基本形式带着它就够了。',
          formula: 'K=\\frac{1}{r\\,(R+r\\cos u)}\\cos u',
        });
        readsA = {
          k1: readout(host, { label: 'k₁（管子方向，外法向）', value: '-2.222' }),
          k2: readout(host, { label: 'k₂（大圆方向）', value: '-0.409' }),
          kExt: readout(host, { label: 'K = k₁k₂', value: '0.907' }),
          kInt: readout(host, { label: 'K（只用 E、G）', value: '0.907' }),
        };
        slider(host, {
          label: '管角 u（0° 外侧 → 180° 内侧）',
          min: 0,
          max: 180,
          step: 1,
          value: params.u,
          format: (v) => `${v.toFixed(0)}°`,
          onInput(value) {
            params.u = value;
            drawA();
          },
        });
        hint(host, '$u=90^\\circ$ 时 $k_2=0$、$K=0$：环面的上下两条「腰线」局部像柱面，但整张曲面不是柱面。');
        drawA();
      },
    },
    {
      title: '弯折改不了乘积',
      intro: '把整张纸卷起来：每一个方向的弯曲都在变，唯独 K 不变。',
      seconds: [3.4, 4.8, 4.4],
      captions: [
        '平铺：两个主曲率都是 0，$K=0$。',
        '卷起来：沿 s 的方向弯出 $\\kappa$，另一个方向仍然是直的。',
        '两个主曲率变了，乘积从头到尾是 0 —— 内蕴量没跟着变。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '纸条卷成柱面：主曲率变化而 Gauss 曲率不变', 0.48);
        sceneB = built.scene;
        sceneB.onChange = () => drawB(stateB.index, stateB.local);
        drawB(stateB.index, stateB.local);
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          k1: readout(host, { label: 'k₁ = κ（沿弯曲方向）', value: '0.00' }),
          k2: readout(host, { label: 'k₂（沿 v 方向）', value: '0.00' }),
          k: readout(host, { label: 'K = k₁k₂', value: '0.00' }),
        };
        card(host, {
          title: '同一张纸，两种曲率',
          body: '把纸卷成半径为 $1/\\kappa$ 的柱面：$k_1=\\kappa$、$k_2=0$，所以 $K=0$。',
          formula: 'K=0 \\quad\\text{(平面与柱面背着同样的第一基本形式)}',
        });
        hint(host, '柱面能展平、球面不能 —— 差别就在 $K$：柱面 $K=0$，球面 $K=1/R^2\\neq 0$。');
        drawB(stateB.index, stateB.local);
      },
      update(t) {
        const ends = TIMER.ends;
        let index = ends.length - 1;
        let local = 1;
        for (let i = 0; i < ends.length; i += 1) {
          if (t <= ends[i] + 1e-9) {
            index = i;
            const from = i === 0 ? 0 : ends[i - 1];
            local = (t - from) / (ends[i] - from || 1);
            break;
          }
        }
        drawB(index, local);
      },
    },
  );
}
