/**
 * 旋转曲面面积与物理应用
 *
 * 一句话：母线绕轴转一圈扫出一张曲面；把它切成细环带，每条摊开是一个梯形 ——
 * 底边长 $2\pi y$，斜高 $ds$，所以 $S=2\pi\int y\,ds$。
 * 物理上「做功」和「水压力」是同一件事：把一个随位置变化的量切成薄片再累加。
 *
 * 第一节（3 幕，三维）：母线 → 转一圈扫成曲面 → 切成 n 条环带，看每条的 $2\pi y\,ds$。
 * 第二节（2 幕）：变力做功，面积就是功；同面积的矩形高就是平均力。
 * 第三节（2 幕）：竖直闸门上的水压力，深度不同压强不同。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import {
  A,
  B,
  CENTROID_DEPTH,
  DEPTH,
  FLAT_GAP,
  FORCE,
  PRESSURE,
  RHO_G,
  forceMean,
  forceWork,
  frustumError,
  frustumSum,
  meridian,
  meridianPoints,
  plateHalfWidth,
  ringPoints,
  stripForce,
} from './math';

const TWO_PI = Math.PI * 2;

const SECONDS_1 = [2.8, 3.8, 4.6];
const TIMER_1 = timing(SECONDS_1);
const ENDS_1 = TIMER_1.ends;

const SECONDS_2 = [3.4, 3.4];
const TIMER_2 = timing(SECONDS_2);
const ENDS_2 = TIMER_2.ends;

const SECONDS_3 = [3.2, 3.4];
const TIMER_3 = timing(SECONDS_3);
const ENDS_3 = TIMER_3.ends;

/** 三维舞台：固定 4:3 的盒子，canvas 绝对定位，别把容器撑高 */
function stage(host: HTMLElement, label: string): Scene3D {
  const box = document.createElement('div');
  box.style.width = '100%';
  box.style.aspectRatio = '4 / 3';
  box.style.maxHeight = '440px';
  box.style.position = 'relative';
  host.append(box);
  const scene = new Scene3D(box, { yaw: -0.72, pitch: 0.36, padding: 0.2, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return scene;
}

export function createViz() {
  // ── 一、母线转一圈 ─────────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastTA = 0;
  let readBandA: ReturnType<typeof readout> | null = null;
  let readSumA: ReturnType<typeof readout> | null = null;
  let readErrA: ReturnType<typeof readout> | null = null;

  /** 这一幕切成几条环带：前两幕整块算一条，第三幕 1 → 12 连续加密 */
  const bandsAt = (t: number): number => {
    const { index, local } = phaseOf(t, ENDS_1);
    if (index < 2) return 1;
    return Math.max(1, Math.round(lerp(1, 12, smoothstep(0.02, 0.92, local))));
  };

  const drawA = (t: number): void => {
    lastTA = t;
    const scene = sceneA;
    if (!scene) return;

    const { index, local } = phaseOf(t, ENDS_1);
    // 第二幕把母线从 0 转到 2π；第三幕整张曲面都在
    const sweep = index === 0 ? 0 : index === 1 ? smoothstep(0.06, 0.94, local) * TWO_PI : TWO_PI;
    const n = bandsAt(t);
    const bandIn = index === 2 ? smoothstep(0.0, 0.12, local) : 0;

    scene.begin();

    // 转轴：始终画着，读者才知道在绕什么转
    scene.curve(
      [
        [-0.32, 0, 0],
        [B + 0.36, 0, 0],
      ],
      { color: PALETTE.muted, width: 1.3, opacity: 0.5, dash: '6 5' },
    );
    // 两端的圆：让自动取景在每一幕都框住同一个盒子，画面不会忽大忽小
    for (const x of [A, B]) {
      scene.curve(ringPoints(x, 0, TWO_PI, 40), {
        color: PALETTE.accentSoft,
        width: 1,
        opacity: sweep > 0.02 ? 0.22 : 0.12,
      });
    }

    // 母线（转轴上方那条曲线）
    if (sweep < TWO_PI - 0.05) {
      scene.curve(meridianPoints(0), { color: PALETTE.strong, width: 2.6 });
    }

    if (sweep > 0.03) {
      if (index <= 1) {
        // 正在扫出的那一段曲面
        scene.surface((u, v) => [u, meridian(u) * Math.cos(v), meridian(u) * Math.sin(v)], {
          u: [A, B],
          v: [0, sweep],
          res: [44, 40],
          fill: PALETTE.accent,
          alpha: 0.2,
          seam: true,
        });
        // 转动的母线副本：扫到哪儿，它就在哪儿
        scene.curve(meridianPoints(sweep), { color: PALETTE.line, width: 2.2, opacity: 0.9 });
      } else {
        // 切成环带：深浅交替，看得出是一条一条
        const dx = (B - A) / n;
        const hi = n >= 4 ? Math.floor(n / 2) : -1;
        for (let i = 0; i < n; i += 1) {
          const x0 = A + i * dx;
          const x1 = x0 + dx;
          const isHi = i === hi;
          scene.surface((u, v) => [u, meridian(u) * Math.cos(v), meridian(u) * Math.sin(v)], {
            u: [x0, x1],
            v: [0, TWO_PI],
            res: [2, 22],
            fill: isHi ? PALETTE.line : PALETTE.accent,
            alpha: (isHi ? 0.42 : i % 2 === 0 ? 0.16 : 0.1) * (0.4 + 0.6 * bandIn),
            seam: true,
          });
        }
        // 环带的边界圆
        for (let i = 0; i <= n; i += 1) {
          scene.curve(ringPoints(A + i * dx, 0, TWO_PI, 36), {
            color: PALETTE.accentSoft,
            width: 0.9,
            opacity: 0.3 * bandIn,
          });
        }
        if (hi >= 0) {
          // 强调一条环带的斜边 ds —— 不是水平的那段 dx
          const x0 = A + hi * dx;
          const x1 = x0 + dx;
          scene.curve(
            [
              [x0, meridian(x0), 0],
              [x1, meridian(x1), 0],
            ],
            { color: PALETTE.strong, width: 3 },
          );
          scene.label([(x0 + x1) / 2, meridian(x1) + 0.12, 0], 'ds', {
            color: PALETTE.strong,
            size: 14,
          });
        }
      }
    }

    scene.end();

    readBandA?.set(String(n));
    readSumA?.set(fmt(frustumSum(n), 3));
    readErrA?.set(`${fmt(frustumError(n) * 100, 2)}%`);
  };

  // ── 二、变力做功 ───────────────────────────────────────
  let plotB: Plot | null = null;
  let manualB: number | null = null;
  let lastTB = 0;
  let readWB: ReturnType<typeof readout> | null = null;
  let readMeanB: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    lastTB = t;
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_2);

    const auto = lerp(0.25, 3, smoothstep(0.02, 0.9, local));
    const b = manualB ?? (index === 0 ? auto : 3);
    const mean = forceMean(b);
    const stripAlpha = index === 0 ? 1 - smoothstep(0.55, 0.95, local) : 0;
    const meanAlpha = index === 1 ? smoothstep(0.05, 0.5, local) : 0;

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x（m）', yLabel: 'F（N）' });

    // 曲线下的面积 = 功
    plot.area(FORCE, {
      from: 0,
      to: b,
      baseline: 0,
      fill: 'var(--bm-chart-fill)',
      opacity: 0.24,
    });

    // 八根竖条：每根就是一个 F(xᵢ)·Δx
    const strips = 8;
    for (let i = 0; i < strips; i += 1) {
      const x0 = (b * i) / strips;
      const x1 = (b * (i + 1)) / strips;
      plot.rect(x0, 0, Math.max(0.001, x1 - x0 - 0.02), FORCE((x0 + x1) / 2), {
        fill: 'var(--bm-chart-outline)',
        opacity: 0.45 * stripAlpha,
        rx: 1,
      });
    }

    plot.curve(FORCE, { from: 0, to: 3, color: 'var(--bm-chart-line)', width: 3 });
    plot.segment([b, 0], [b, FORCE(b)], {
      color: 'var(--bm-chart-divider)',
      width: 1.6,
      dash: '5 4',
    });

    if (meanAlpha > 0.01) {
      // 同面积的矩形：高就是平均力
      plot.rect(0, 0, b, mean, {
        fill: 'var(--bm-chart-fill)',
        opacity: 0.12 * meanAlpha,
        stroke: 'var(--bm-chart-outline)',
        strokeWidth: 1.8,
        dash: '6 5',
        rx: 0,
      });
      plot.segment([0, mean], [b, mean], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        opacity: meanAlpha,
      });
      if (meanAlpha > 0.55) {
        plot.text(b * 0.5, mean + 0.32, `平均力 F̄ = ${fmt(mean, 2)} N`, {
          anchor: 'middle',
          size: 14,
          color: 'var(--bm-fg-strong)',
        });
      }
    }

    plot.textAt(plot.width - 34, 30, `W = ${fmt(forceWork(b), 3)} J`, {
      anchor: 'end',
      size: 15,
      color: 'var(--bm-accent)',
    });

    readWB?.set(fmt(forceWork(b), 3));
    readMeanB?.set(fmt(mean, 2));
  };

  // ── 三、闸门上的水压力 ─────────────────────────────────
  let plotC: Plot | null = null;
  let lastTC = 0;
  let stripDepth = 1.5;
  let readPc: ReturnType<typeof readout> | null = null;
  let readFc: ReturnType<typeof readout> | null = null;

  const drawC = (t: number): void => {
    lastTC = t;
    const plot = plotC;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS_3);
    const allIn = index === 1 ? smoothstep(0.05, 0.7, local) : 0;

    plot.clear();
    plot.axes({ labels: false, grid: false, arrows: false });

    // 水面就是 x 轴那一条线；深度刻度贴着左边画（坐标轴自己会给负数，会误导）
    plot.textAt(plot.sx(-1.42), plot.sy(0) - 10, '水面', { size: 12, color: 'var(--bm-fg-muted)' });
    for (let d = 1; d <= DEPTH; d += 1) {
      plot.segment([-1.44, -d], [-1.34, -d], { color: 'var(--bm-chart-tick)', width: 1 });
      plot.textAt(plot.sx(-1.44) - 4, plot.sy(-d) + 4, `d=${d}`, {
        anchor: 'end',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 闸门轮廓：上宽下窄的梯形
    plot.curve(
      [
        [plateHalfWidth(0), 0],
        [plateHalfWidth(DEPTH), -DEPTH],
        [-plateHalfWidth(DEPTH), -DEPTH],
        [-plateHalfWidth(0), 0],
      ],
      { color: 'var(--bm-chart-outline)', width: 2, dash: '6 5' },
    );

    // 一层层窄带：越深越蓝（压力越大）
    const rows = 24;
    const dd = DEPTH / rows;
    for (let i = 0; i < rows; i += 1) {
      const d = i * dd;
      const w = plateHalfWidth(d + dd / 2) * 2;
      plot.rect(-w / 2, -(d + dd), w, dd, {
        fill: 'var(--bm-chart-fill)',
        opacity: (0.06 + (0.32 * (d + dd / 2)) / DEPTH) * (index === 1 ? 0.35 + 0.65 * allIn : 0.35),
        rx: 0,
      });
    }

    // 高亮的那一条窄带：它受的力就是 ρg·d·w(d)·dd
    const thick = 0.2;
    const wStrip = plateHalfWidth(stripDepth) * 2;
    plot.rect(-wStrip / 2, -(stripDepth + thick / 2), wStrip, thick, {
      fill: 'var(--bm-accent)',
      opacity: 0.5,
      rx: 1,
    });
    const labelY = -(stripDepth + thick / 2);
    plot.text(wStrip / 2 + 0.12, labelY, `dF = ${fmt(stripForce(stripDepth), 0)} N/m × dd`, {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-strong)',
    });

    if (allIn > 0.01) {
      plot.textAt(
        plot.sx(0),
        plot.sy(-DEPTH) + 46,
        `总压力 F = ρg∫₀³ y·w(y) dy = ${fmt(PRESSURE / 1000, 1)} kN`,
        { anchor: 'middle', size: 14, color: 'var(--bm-accent)' },
      );
    }

    readPc?.set(`${fmt((RHO_G * stripDepth) / 1000, 2)} kPa`);
    readFc?.set(`${fmt(stripForce(stripDepth) / 1000, 1)} kN/m`);
  };

  return lesson(
    {
      title: '母线转一圈',
      intro: '一条曲线绕轴转一圈，扫出一张曲面。它的面积不是 $2\\pi y\\,dx$ —— 母线是斜的。',
      seconds: SECONDS_1,
      captions: [
        '先只看母线：它离转轴的距离，就是每一圈的半径。',
        '转到哪儿，母线就画出一个圆 —— 转满 $2\\pi$，围成一张曲面。',
        '切成细环带，每条摊开是梯形：底 $2\\pi y$，斜高 $ds$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneA = stage(host, '母线绕轴旋转扫出旋转曲面');
        sceneA.onChange = () => drawA(lastTA);
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '旋转曲面面积',
          body: '每条环带摊开近似一个梯形：底边长是周长 $2\\pi y$，高是母线上的斜边 $ds$。',
          formula: "S=2\\pi\\int_a^b y\\sqrt{1+y'^2}\\,dx",
        });
        readBandA = readout(host, { label: '环带数 n', value: '1' });
        readSumA = readout(host, { label: '环带之和', value: '—' });
        readErrA = readout(host, { label: '与精确值相差', value: '—' });
        hint(
          host,
          `用 $2\\pi y\\,dx$ 代替 $2\\pi y\\,ds$ 会稳定少算 ${fmt(FLAT_GAP * 100, 1)}% —— 差的就是那段斜边。`,
        );
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '变力做功',
      intro: '力随位置变化时，功就是 $F$–$x$ 曲线下的面积。',
      seconds: SECONDS_2,
      captions: [
        '每小段上力几乎是常数：把 $F(x_i)\\Delta x$ 一路加起来。',
        '换成同面积的矩形：它的高就是这一段的平均力。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 420,
          xDomain: [0, 3.15],
          yDomain: [0, 4.4],
          padding: [26, 30, 46, 54],
          tickCount: 5,
        });
        drawB(0);
      },
      mountPanel(host) {
        card(host, {
          title: '功是面积',
          body: '把位移切成很多小段，每段上力几乎不变，$F(x_i)\\Delta x$ 就是那块细长的面积。',
          formula: 'W=\\int_a^b F(x)\\,\\mathrm{d}x',
        });
        readWB = readout(host, { label: '已做的功 W', value: '—' });
        readMeanB = readout(host, { label: '平均力 F̄', value: '—' });
        slider(host, {
          label: '推到哪儿 b（m）',
          min: 0.3,
          max: 3,
          step: 0.01,
          value: 3,
          format: (v) => v.toFixed(2),
          onInput(value) {
            manualB = value;
            drawB(lastTB);
          },
        });
        hint(host, '滑杆改终点 $b$：面积（功）和平均力一起变。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
    {
      title: '闸门上的水压力',
      intro: '水越深压强越大，所以闸门上的力不能只算一次 —— 得按深度切开累加。',
      seconds: SECONDS_3,
      captions: [
        '深度 $d$ 处压强是 $\\rho g d$；窄条受力还要乘宽度和厚度。',
        '把所有窄条加起来，总压力等于形心处的压强乘面积。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotC = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [-1.5, 1.5],
          yDomain: [-3.35, 0.55],
          padding: [26, 30, 62, 66],
          tickCount: 3,
        });
        drawC(0);
      },
      mountPanel(host) {
        card(host, {
          title: '压力也是积分',
          body: '深度 $d$ 处取一条宽 $w(d)$、厚 $\\mathrm{d}d$ 的窄带，它受的力是 $\\rho g d\\,w(d)\\,\\mathrm{d}d$。',
          formula: 'F=\\rho g\\int_0^h y\\,w(y)\\,\\mathrm{d}y',
        });
        readPc = readout(host, { label: '该深度的压强', value: '—' });
        readFc = readout(host, { label: '该处窄带受力', value: '—' });
        slider(host, {
          label: '窄带所在深度 d（m）',
          min: 0.05,
          max: 2.85,
          step: 0.01,
          value: stripDepth,
          format: (v) => v.toFixed(2),
          onInput(value) {
            stripDepth = value;
            drawC(lastTC);
          },
        });
        hint(
          host,
          `闸门形心在 ${fmt(CENTROID_DEPTH, 3)} m 深处：$F=\\rho g\\,\\bar y\\,A$ 与逐条累加结果相同。`,
        );
        drawC(0);
      },
      update(t) {
        drawC(t);
      },
    },
  );
}
