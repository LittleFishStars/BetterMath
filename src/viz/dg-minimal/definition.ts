/**
 * 极小曲面与 Weierstrass 表示
 *
 * 一句话：平均曲率 $H=0$ 的曲面是极小曲面（肥皂膜），
 * 而任一对全纯/亚纯函数 $(f,g)$ 都能通过 Weierstrass 公式生成一张。
 *
 * 第一节看悬链面：悬链线旋转出来，两个主曲率一正一负、处处抵消成 $H=0$。
 * 第二节拖 $\theta$，把悬链面连续等距变形成它的共轭曲面螺旋面（associate family）。
 * 第三节切换 Weierstrass 数据 $(f,g)$，看它们各自生成的极小曲面。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  WEIERSTRASS,
  associate,
  catenoid,
  catenoidCurvatures,
  type V3,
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
  const scene = new Scene3D(stage, { yaw: -0.6, pitch, padding: 0.2, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  // ── 第一节：悬链面 H=0 ───────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: { k1: ReturnType<typeof readout>; k2: ReturnType<typeof readout>; H: ReturnType<typeof readout> } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    // 第一幕：悬链线（v=0 剖面）逐渐旋转扫出悬链面；之后保持完整
    const sweep = index === 0 ? Math.PI * 2 * smoothstep(0.06, 0.9, local) : Math.PI * 2;
    const [k1, k2] = catenoidCurvatures(0);

    sceneA.begin();
    sceneA.surface((u, v) => catenoid(u, v), {
      u: [-1.25, 1.25],
      v: [0, sweep],
      res: [30, 60],
      fill: PALETTE.accent,
      alpha: 0.16,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.15,
    });

    // 悬链线（v=0 的子午线）作为参照
    const catenary: V3[] = [];
    for (let i = 0; i <= 80; i += 1) {
      const u = -1.25 + (2.5 * i) / 80;
      catenary.push(catenoid(u, 0));
    }
    sceneA.curve(catenary, { color: PALETTE.strong, width: 2.6 });

    // 标注 u=0 处的主曲率方向
    if (index >= 1) {
      const center = catenoid(0, Math.PI / 3);
      sceneA.point(center, { color: PALETTE.strong, radius: 4 });
      sceneA.label(center, 'u=0', { color: PALETTE.strong });
    }
    sceneA.end();

    readsA?.k1.set(k1.toFixed(3));
    readsA?.k2.set(k2.toFixed(3));
    readsA?.H.set((k1 + k2).toFixed(3));
  };

  // ── 第二节：associate family ─────────────────────────
  let sceneB: Scene3D | null = null;
  const param = { theta: 0 };
  let readsB: { theta: ReturnType<typeof readout> } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    sceneB.begin();
    sceneB.surface((u, v) => associate(u, v, param.theta), {
      u: [-1.3, 1.3],
      v: [0, Math.PI * 2],
      res: [30, 60],
      fill: PALETTE.accent,
      alpha: 0.17,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.15,
    });
    sceneB.end();
    readsB?.theta.set(`${((param.theta * 180) / Math.PI).toFixed(0)}°`);
  };

  // ── 第三节：Weierstrass 表示 ─────────────────────────
  let sceneC: Scene3D | null = null;
  const wparam = { idx: 0 };
  let readsC: { fg: ReturnType<typeof readout> } | null = null;

  const drawC = (): void => {
    if (!sceneC) return;
    const entry = WEIERSTRASS[wparam.idx];
    sceneC.begin();
    sceneC.surface(entry.make, {
      u: entry.u,
      v: entry.v,
      res: [34, 52],
      fill: PALETTE.accent,
      alpha: 0.17,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.15,
    });
    sceneC.end();
    readsC?.fg.set(`${entry.f},\\ ${entry.g}`);
  };

  return lesson(
    {
      title: '悬链面：H 处处为零',
      intro: '把悬链线绕轴旋转，得到悬链面 —— 它的平均曲率处处是 0。',
      seconds: [4.0, 3.2, 3.0],
      captions: [
        '悬链线绕轴旋转，扫出一张悬链面。',
        '在 $u=0$ 处，两个主曲率 $k_1=1$、$k_2=-1$，一正一负。',
        '处处 $k_1+k_2=0$，所以 $H\\equiv0$：这是极小曲面。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '悬链线旋转成悬链面，H≡0', 0.42);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        readsA = {
          k1: readout(host, { label: 'k₁（u=0）' }),
          k2: readout(host, { label: 'k₂（u=0）' }),
          H: readout(host, { label: 'H = (k₁+k₂)/2' }),
        };
        card(host, {
          title: '极小曲面',
          body: '平均曲率处处为零：两个主曲率处处相反。',
          formula: 'H=\\frac{k_1+k_2}{2}=0',
        });
        hint(host, '肥皂膜停在框架上时，取的正是 $H=0$ 的形状。');
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '悬链面 → 螺旋面',
      intro: '悬链面和螺旋面是同一族：拖 θ 看连续等距变形，每一步都是极小曲面。',
      captions: ['$X_\\theta=\\cos\\theta\\,X+\\sin\\theta\\,X^*$：θ 从 0 到 π/2，悬链面扭成螺旋面。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, 'associate family：悬链面到螺旋面的等距变形', 0.42);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          theta: readout(host, { label: 'θ' }),
        };
        slider(host, {
          label: 'θ（associate 参数）',
          min: 0,
          max: Math.PI / 2,
          step: 0.01,
          value: 0,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            param.theta = value;
            drawB();
          },
        });
        card(host, {
          title: '共轭极小曲面',
          body: '两张极小曲面互为共轭，整条 associate family 都保持 $H\\equiv0$。',
          formula: 'X_\\theta=\\cos\\theta\\,X+\\sin\\theta\\,X^*',
        });
        hint(host, '变形过程中长度、角度都不变：是等距变形。');
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
    {
      title: 'Weierstrass 表示',
      intro: '给定全纯 $f$ 与亚纯 $g$，一条积分公式就给出极小曲面。切换看看。',
      captions: ['每一对 $(f,g)$ 生成一张极小曲面；$g$ 正是 Gauss 映射的球极投影。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '由 Weierstrass 数据生成的极小曲面', 0.46);
        sceneC = built.scene;
        sceneC.onChange = drawC;
        drawC();
        return built.destroy;
      },
      mountPanel(host) {
        readsC = {
          fg: readout(host, { label: 'Weierstrass 数据 (f, g)' }),
        };
        slider(host, {
          label: '曲面',
          min: 0,
          max: WEIERSTRASS.length - 1,
          step: 1,
          value: 0,
          format: (v) => WEIERSTRASS[Math.round(v)].label,
          onInput(value) {
            wparam.idx = Math.round(value);
            drawC();
          },
        });
        card(host, {
          title: 'Weierstrass–Enneper',
          body: '两个复函数 $(f,g)$ 经积分生成极小曲面。',
          formula: 'X=\\mathrm{Re}\\int\\Big(\\tfrac{f(1-g^{2})}{2},\\ \\tfrac{if(1+g^{2})}{2},\\ fg\\Big)dz',
        });
        hint(host, '悬链面取 $g=1/z$，螺旋面与 Enneper 取 $g=z$。');
        drawC();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
  );
}
