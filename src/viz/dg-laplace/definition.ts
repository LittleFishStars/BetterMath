/**
 * 曲面上的 Laplace 算子
 *
 * 一句话：$\Delta f$ 度量函数在某点「比邻域平均高还是低」——凸处为正、凹处为负、
 * 鞍点处为零。对二次型 $f=ax^2+by^2$，$\Delta f = 2(a+b)$，而圆盘均值满足
 * $\bar f_r - f(0) = r^2\Delta f / 8$，把 $r\to 0$ 就得到 Laplace。
 *
 * 第一节在高度场上放一个半径可变的圆盘：中心值 $f(0)$ 与圆盘均值 $\bar f_r$ 的
 * 垂直差随 $r$ 缩小而按 $r^2$ 衰减，比值 $8(\bar f_r - f(0))/r^2$ 收敛到 $\Delta f$。
 * 第二节把系数交给读者：拖动 $a$、$b$，看 $\Delta f = 2(a+b)$ 的符号如何对应
 * 曲面的凸、凹与鞍点。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { diskMeanExcessExact, f, laplacian, type Params } from './math';

/** 高度场定义域 */
const DOMAIN = 2.0;
/** 圆盘半径的动画范围（幕内从大到小） */
const R_FROM = 1.55;
const R_TO = 0.4;

function stageOf(host: HTMLElement, label: string): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.7, pitch: 0.52, padding: 0.2, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 圆盘边界曲线（在曲面上）：x = r cosθ, y = r sinθ, z = f(x,y) */
function diskRim(params: Params, r: number, count = 96): V3[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const theta = (Math.PI * 2 * i) / count;
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta);
    return [x, y, f(params, x, y)] as V3;
  });
}

/** 水平均值圆盘（z = f̄_r 处的圆盘，只描虚线轮廓） */
function meanDisk(params: Params, r: number, count = 64): V3[] {
  const z = diskMeanExcessExact(params, r); // f(0)=0，故 f̄_r = 超出量
  return Array.from({ length: count + 1 }, (_, i) => {
    const theta = (Math.PI * 2 * i) / count;
    return [r * Math.cos(theta), r * Math.sin(theta), z] as V3;
  });
}

export function createViz() {
  // ── 第一节：圆盘均值逼近 Laplace ───────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    center: ReturnType<typeof readout>;
    mean: ReturnType<typeof readout>;
    lap: ReturnType<typeof readout>;
  } | null = null;

  const A_FIXED: Params = { a: 1.0, b: 1.0 };

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    // 幕 1：圆盘半径从大到小；其余幕取中等半径展示
    const r =
      index === 1 ? R_FROM + (R_TO - R_FROM) * smoothstep(0.05, 0.95, local) : index >= 2 ? R_TO : R_FROM;
    const params = A_FIXED;
    const lap = laplacian(params);
    const mean = diskMeanExcessExact(params, r);

    sceneA.begin();

    // 高度场曲面
    sceneA.surface((x, y) => [x, y, f(params, x, y)], {
      u: [-DOMAIN, DOMAIN],
      v: [-DOMAIN, DOMAIN],
      res: [34, 34],
      fill: PALETTE.accent,
      alpha: 0.2,
      seam: true,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.16,
    });

    // 均值圆盘：半透明 + 虚线轮廓，z = f̄_r
    sceneA.polygon(meanDisk(params, r), {
      fill: PALETTE.fill,
      alpha: 0.35,
      outline: PALETTE.line,
      outlineDash: '6 5',
      outlineAlpha: 0.9,
    });

    // 曲面上的圆盘边界（真实取值范围）
    sceneA.curve(diskRim(params, r), { color: PALETTE.strong, width: 2.4 });

    // 中心点 f(0,0)=0 与均值圆盘之间的垂直连线（展示「偏离」）
    sceneA.arrow([0, 0, 0], [0, 0, mean], {
      color: PALETTE.warm,
      width: 2.6,
      opacity: Math.abs(mean) > 1e-6 ? 0.95 : 0,
    });

    // 中心点
    sceneA.point([0, 0, 0], { color: PALETTE.strong, radius: 4.5 });
    sceneA.label([0, 0, -0.1], 'f(0)=0', { color: PALETTE.strong });

    if (Math.abs(mean) > 1e-6) {
      sceneA.label([0, 0, mean + 0.16], 'f̄_r', { color: PALETTE.warm });
    }

    sceneA.end();

    readsA?.center.set('0');
    readsA?.mean.set(mean.toFixed(4));
    readsA?.lap.set(`${(8 * mean) / (r * r) === 0 ? '0' : ((8 * mean) / (r * r)).toFixed(3)} → ${lap.toFixed(2)}`);
  };

  // ── 第二节：调系数看凹凸 ───────────────────────────
  let sceneB: Scene3D | null = null;
  const paramsB: Params = { a: 1.0, b: -0.6 };
  let readsB: {
    lap: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const p = paramsB;
    const lap = laplacian(p);

    sceneB.begin();
    sceneB.surface((x, y) => [x, y, f(p, x, y)], {
      u: [-DOMAIN, DOMAIN],
      v: [-DOMAIN, DOMAIN],
      res: [34, 34],
      fill: PALETTE.accent,
      alpha: 0.2,
      seam: true,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.16,
    });

    // 原点处的小圆盘 + 中心，看局部是凸还是鞍
    const r = 0.7;
    sceneB.curve(diskRim(p, r), { color: PALETTE.strong, width: 2.2 });
    sceneB.point([0, 0, 0], { color: PALETTE.strong, radius: 4.5 });

    // 标出 Δf 的符号
    const sign = lap > 1e-6 ? 'Δf>0' : lap < -1e-6 ? 'Δf<0' : 'Δf=0';
    sceneB.label([DOMAIN * 0.72, DOMAIN * 0.72, f(p, DOMAIN * 0.72, DOMAIN * 0.72) + 0.4], sign, {
      color: lap >= 0 ? PALETTE.line : PALETTE.warm,
      size: 15,
    });

    sceneB.end();
    readsB?.lap.set(`${lap.toFixed(2)}`);
  };

  return lesson(
    {
      title: '圆盘均值逼近 Laplace',
      intro: '在一张高度场上放一个圆盘：中心值比邻域平均高还是低？',
      seconds: [3.4, 4.6, 3.4],
      captions: [
        '凸函数 $f=x^2+y^2$：中心 $f(0)=0$ 明显低于圆盘均值 $\bar f_r$。',
        '把圆盘缩小，差 $\bar f_r-f(0)$ 按 $r^2$ 衰减，比值 $\frac{8(\bar f_r-f(0))}{r^2}$ 稳住。',
        '这个极限就是 $\Delta f=2(a+b)$：它度量函数局部的凹凸。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '高度场上的圆盘均值与 Laplace');
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: 'Laplace 的几何意义',
          body: '中心值减去邻域平均，除以 $r^2$ 再乘 8，就是 $\Delta f$。',
          formula: '\\Delta f(p)=\\lim_{r\\to 0}\\frac{8}{r^{2}}\\big(\\bar f_r(p)-f(p)\\big)',
        });
        readsA = {
          center: readout(host, { label: '中心值 f(0)' }),
          mean: readout(host, { label: '圆盘均值 f̄_r' }),
          lap: readout(host, { label: '8(f̄−f)/r² → Δf' }),
        };
        hint(host, '$f=x^2+y^2$ 处处凸，$\\Delta f=4$：中心总比邻域平均低。');
        drawA(lastPhaseA);
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '凹凸与 Δf 的符号',
      intro: '拖动两个系数，看 $\Delta f = 2(a+b)$ 的符号如何对应曲面的凸、凹与鞍点。',
      captions: ['凸则正、凹则负、鞍点为零。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '二次型的凸、凹与鞍点');
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = { lap: readout(host, { label: 'Δf = 2(a+b)' }) };
        slider(host, {
          label: '系数 a',
          min: -1.2,
          max: 1.2,
          step: 0.01,
          value: paramsB.a,
          onInput(value) {
            paramsB.a = value;
            drawB();
          },
        });
        slider(host, {
          label: '系数 b',
          min: -1.2,
          max: 1.2,
          step: 0.01,
          value: paramsB.b,
          onInput(value) {
            paramsB.b = value;
            drawB();
          },
        });
        hint(host, '$a+b>0$ 凸、$a+b<0$ 凹、$a+b=0$ 是鞍点（调和）。');
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
  );
}
