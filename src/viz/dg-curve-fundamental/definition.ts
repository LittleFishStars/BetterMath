/**
 * 曲线论基本定理
 *
 * 一句话：曲率和挠率两个函数，就把曲线的形状说完了 —— 剩下的差别只有一个
 * 刚体运动（放哪儿、朝哪边）。
 *
 * 第一节从「只给 κ」开始，把圆抬成螺旋线，再用解析螺旋线验证积分是对的；
 * 第二节把 κ、τ 交给读者，让积分器现场造曲线。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { alignedHelix, rangesOf, reconstruct, rigidCopy, type Profile } from './math';

const S_MAX = 6.9;
const STEPS = 240;
const TAU_HALF = 0.45;

function stageOf(host: HTMLElement, label: string): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.72, pitch: 0.5, padding: 0.2, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  // ── 第一节：从圆到螺旋线 ─────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    k: ReturnType<typeof readout>;
    tau: ReturnType<typeof readout>;
    radius: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    // 挠率在第二幕连续抬起来：0 → 0.45
    const tau = index === 0 ? 0 : index === 1 ? TAU_HALF * smoothstep(0.1, 0.65, local) : TAU_HALF;
    const profile: Profile = { k0: 0.9, kAmp: 0, kFreq: 1, tau0: tau, tauAmp: 0 };
    const built = reconstruct(profile, S_MAX, STEPS);

    // 第一幕让曲线边积分边长出来
    const grow = index === 0 ? smoothstep(0.05, 0.92, local) : 1;
    const cut = Math.max(1, Math.round(built.points.length * grow));
    const points = built.points.slice(0, cut);

    const analytic = alignedHelix(0.9, Math.max(tau, 1e-6), S_MAX, 200);
    const showAnalytic = index >= 1 ? 1 : 0;
    const copy = index === 2 ? rigidCopy(built.points, Math.PI / 2, [2.4, 0, 0]) : null;

    sceneA.begin();
    // 虚线画粗一点垫在下面：两条完全重合时，虚线会从实线两侧露出来
    if (showAnalytic > 0) {
      sceneA.curve(analytic, {
        color: PALETTE.accentSoft,
        width: 6,
        dash: '7 6',
        opacity: 0.9,
      });
    }
    sceneA.curve(points, { color: PALETTE.accent, width: 2.4 });
    if (copy) {
      sceneA.curve(copy, { color: PALETTE.accentSoft, width: 2.4, opacity: 0.85 });
    }
    sceneA.point(points[points.length - 1], { color: PALETTE.strong, radius: 4 });
    sceneA.end();

    const radius = 1 / 0.9;
    readsA?.k.set('0.900');
    readsA?.tau.set(tau.toFixed(3));
    readsA?.radius.set(index === 0 || tau < 0.02 ? radius.toFixed(2) : (0.9 / (0.9 ** 2 + tau ** 2)).toFixed(2));
  };

  // ── 第二节：自己给两个函数 ───────────────────────────
  let sceneB: Scene3D | null = null;
  const params: Profile = { k0: 0.8, kAmp: 0.22, kFreq: 1.4, tau0: 0.35, tauAmp: 0 };
  let readsB: {
    k: ReturnType<typeof readout>;
    tau: ReturnType<typeof readout>;
    end: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const built = reconstruct(params, 8.4, STEPS);
    const range = rangesOf(params, 8.4);

    sceneB.begin();
    sceneB.curve(built.points, { color: PALETTE.accent, width: 2.8 });
    sceneB.point(built.points[0], { color: PALETTE.muted, radius: 3.4 });
    sceneB.point(built.end.p, { color: PALETTE.strong, radius: 4 });
    sceneB.end();

    readsB?.k.set(`${range.kMin.toFixed(2)} – ${range.kMax.toFixed(2)}`);
    readsB?.tau.set(`${range.tMin.toFixed(2)} – ${range.tMax.toFixed(2)}`);
    const [x, y, z] = built.end.p;
    readsB?.end.set(`(${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`);
  };

  return lesson(
    {
      title: '反过来：从 κ、τ 造曲线',
      intro: '只知道每一点的曲率和挠率，曲线能不能被确定？先从一个常数曲率开始。',
      seconds: [4.0, 4.2, 3.8],
      captions: [
        '只给 $\\kappa=0.9$、$\\tau=0$：积分出来就是一个半径 $1/0.9$ 的圆。',
        '把挠率抬到 0.45，同一条积分把圆拧成了螺旋线。',
        '虚线是解析螺旋线：两条重合 —— 换初始标架只差一个刚体运动。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '由曲率与挠率积分重建的曲线');
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '要解的方程',
          body: '把 Frenet 公式当作 ODE，从初始标架积出去。',
          formula:
            'P\'=T,\\;\\;T\'=\\kappa N,\\;\\;N\'=-\\kappa T+\\tau B,\\;\\;B\'=-\\tau N',
        });
        readsA = {
          k: readout(host, { label: '曲率 κ', value: '0.900' }),
          tau: readout(host, { label: '挠率 τ', value: '0.000' }),
          radius: readout(host, { label: '半径 a = κ/(κ²+τ²)' }),
        };
        hint(host, 'κ 恒定时曲线落在半径 $1/\\kappa$ 的圆上；τ 一开，它就沿轴匀速升起。');
      },
      update(t, phase) {
        void t;
        drawA(phase);
      },
    },
    {
      title: '自己给两个函数',
      intro: '把 κ 和 τ 都当成函数：κ 有波动，曲线就忽紧忽松地弯。',
      captions: ['κ(s) 越大的地方拐得越急，τ(s) 越大的地方拧得越快。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '参数可调的曲率、挠率重建曲线');
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          k: readout(host, { label: '曲率取值范围' }),
          tau: readout(host, { label: '挠率取值范围' }),
          end: readout(host, { label: '终点坐标' }),
        };
        slider(host, {
          label: 'κ 常数项',
          min: 0.25,
          max: 1.7,
          step: 0.01,
          value: params.k0,
          onInput(value) {
            params.k0 = value;
            drawB();
          },
        });
        slider(host, {
          label: 'κ 波动幅度',
          min: 0,
          max: 0.6,
          step: 0.01,
          value: params.kAmp,
          onInput(value) {
            params.kAmp = value;
            drawB();
          },
        });
        slider(host, {
          label: 'τ 常数项',
          min: -0.85,
          max: 0.85,
          step: 0.01,
          value: params.tau0,
          onInput(value) {
            params.tau0 = value;
            drawB();
          },
        });
        hint(host, '挠率取负号时，螺旋朝另一只手方向拧 —— 曲线与它的镜像不能靠旋转重合。');
        drawB();
      },
      update() {
        /* 无时间轴：由滑杆驱动 */
      },
    },
  );
}