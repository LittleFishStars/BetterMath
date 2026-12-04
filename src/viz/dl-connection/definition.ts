/**
 * 向量丛上的联络与曲率
 *
 * 一句话：联络规定「沿曲线怎么搬向量」，曲率就是「绕小回路搬一圈之后，
 * 向量被拧了多少」—— 拧的角度除以围出的面积，就是曲率。
 *
 * 第一节（球面上的平行移动，3 幕，可旋转三维）：
 *   · 幕 0 沿**大圆**（测地线）走满一圈：向量与路径的夹角一路不变，
 *     走完精确回到原方向 —— 测地线上的平行移动是闭合的。
 *   · 幕 1 换一条**纬线**（不是测地线）：夹角一路漂移。
 *     「用图形定义平行」（保持夹角）得到的参考向量，会和真正的平行移动分开。
 *   · 幕 2 沿纬线走满一圈回到原点：向量没指回原方向，差了一个角 —— 和乐角。
 *
 * 第二节（同样大小的回路，三个曲面，3 幕）：
 *   平面、圆柱面、球面上各画一个欧氏半径相同的小圆，三个回路长度都是 2πr：
 *     平面 → θ = 0；柱面 → θ = 0（可展曲面，展开后是一条直线，围不出区域）；
 *     球面 → θ = 球冠面积。
 *   于是 θ / 面积 在球面上恒为 1（K = 1），在平面与柱面上恒为 0 ——
 *   那个比值就是曲率。
 */
import { deg, fmt, phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import {
  DEFAULT_TILT,
  TAU,
  add3,
  buildLoop,
  cross3,
  frameAngle,
  holonomyFromTrack,
  initialVector,
  meridianPath,
  referenceVector,
  scale3,
  transportTrack,
  type LoopKind,
  type SurfacePath,
} from './math';

/* ══ 通用：一条路径的平行移动轨迹 ══════════════════════ */

/** 数值积分的步数（RK4） */
const STEPS = 1200;

/**
 * 一条路径的平行移动：采样点、逐点累计转角、长度漂移。
 *
 * 模块顶层算一次即可 —— 拖动进度条时每帧只做查表与投影。
 */
interface TrackInfo {
  readonly samples: readonly V3[];
  /** 每步的弧长 */
  readonly h: number;
  /** |V| 的最大漂移（平行移动保长度，这是自检） */
  readonly maxDrift: number;
}

const makeTrack = (path: SurfacePath): TrackInfo => {
  const track = transportTrack(path, initialVector(path, DEFAULT_TILT), STEPS);
  return {
    samples: track.samples.map((s) => s.v),
    h: path.length / (track.samples.length - 1),
    maxDrift: track.lengthDrift,
  };
};

/** 取弧长 s 处的向量 */
const at = (info: TrackInfo, s: number): V3 => {
  const i = Math.max(0, Math.min(info.samples.length - 1, Math.round(s / info.h)));
  return info.samples[i];
};

/* ══ 第一节：球面上的平行移动 ══════════════════════════ */

const ARC_SECONDS = [3.6, 3.8, 3.6];
const ARC_TIMER = timing(ARC_SECONDS);
const ARC_ENDS = ARC_TIMER.ends;

/** 回路半径（欧氏）—— 第一节与第二节用同一个值，两节讲的是同一条纬线 */
const LOOP_R = 0.6;
/** 对应的余纬：球面上半径 LOOP_R 的小圆 */
const COLAT = Math.asin(LOOP_R);

/** 大圆（测地线）：从余纬 COLAT 处出发，往南走满一整圈 */
const MERIDIAN = meridianPath(COLAT, TAU);
/** 纬线（小圆）：与 MERIDIAN 起点重合，同一个初始点 p */
const LATITUDE = buildLoop({ kind: 'sphere', radius: LOOP_R }).path;

const MERIDIAN_TRACK = makeTrack(MERIDIAN);
const LATITUDE_TRACK = makeTrack(LATITUDE);

/** 纬线在幕 1 走到的比例；幕 2 接着把剩下的走完 */
const LATITUDE_PART = 0.62;

/** 向量图示的长度（世界单位） */
const ARROW_LEN = 0.42;

/**
 * 第二节里向量图示的长度。
 *
 * 第二节的三个回路并排摆开，图形整体被自动取景缩小了，
 * 向量如果还用第一节的长度就几乎看不见 —— 初末方向的差别正是这一幕的重点。
 */
 const LOOP_ARROW_LEN = 0.62;

/* ══ 第二节：同样大小的回路，三个曲面 ══════════════════ */

const LOOP_SECONDS = [3.4, 4.0, 4.0];
const LOOP_TIMER = timing(LOOP_SECONDS);
const LOOP_ENDS = LOOP_TIMER.ends;

/** 滑杆控制的回路半径范围 */
const R_MIN = 0.15;
const R_MAX = 0.8;

/**
 * 三组在 x 方向上的位置（世界单位）。
 *
 * 三组并排摆开，间距要够大，否则自动取景会把它们压在一起看不清。
 */
const GROUP_DX: Record<LoopKind, number> = {
  plane: -2.6,
  cylinder: 0,
  sphere: 2.6,
};

const GROUP_LABEL: Record<LoopKind, string> = {
  plane: '平面',
  cylinder: '圆柱面',
  sphere: '球面',
};

/** 一组回路的完整信息 */
interface LoopView {
  readonly kind: LoopKind;
  readonly dx: number;
  readonly path: SurfacePath;
  readonly info: TrackInfo;
  /** 和乐角（弧度） */
  readonly holonomy: number;
  /** 回路围出的面积 */
  readonly area: number;
  /** 回路长度 */
  readonly length: number;
}

/** 按半径造出三组回路的轨迹（半径变了才重算） */
const makeLoopViews = (radius: number): LoopView[] =>
  (['plane', 'cylinder', 'sphere'] as const).map((kind) => {
    const loop = buildLoop({ kind, radius });
    const info = makeTrack(loop.path);
    const v0 = initialVector(loop.path, DEFAULT_TILT);
    const end = info.samples[info.samples.length - 1];
    return {
      kind,
      dx: GROUP_DX[kind],
      path: loop.path,
      info,
      holonomy: holonomyFromTrack(loop.path, v0, end),
      area: loop.area,
      length: loop.length,
    };
  });

export function createViz() {
  /* ── 第一节的状态 ────────────────────────────────────── */
  let scene: Scene3D | null = null;
  let lastArc = 0;
  let reads: {
    s: ReturnType<typeof readout>;
    angle: ReturnType<typeof readout>;
    drift: ReturnType<typeof readout>;
    holo: ReturnType<typeof readout>;
  } | null = null;

  /** 画一段「把向量沿 path 搬到 walked 处」的图元 */
  const drawTransport = (
    view: Scene3D,
    path: SurfacePath,
    info: TrackInfo,
    walked: number,
    alpha: number,
  ): void => {
    if (alpha <= 0.02) return;
    const v0 = initialVector(path, DEFAULT_TILT);
    const v = at(info, walked);

    // 整条路径（虚线）与已走过的部分（实线）
    view.curve(
      Array.from({ length: 129 }, (_, i) => path.point((path.length * i) / 128)),
      { color: PALETTE.accentSoft, width: 1.2, dash: '5 6', opacity: 0.45 * alpha },
    );
    if (walked > 1e-6) {
      view.curve(
        Array.from({ length: 97 }, (_, i) => path.point((walked * i) / 96)),
        { color: PALETTE.accent, width: 3, opacity: alpha },
      );
    }

    // 起点 p 与它的初始方向（虚线）
    const p0 = path.point(0);
    view.curve([p0, add3(p0, scale3(v0, ARROW_LEN))], {
      color: PALETTE.muted,
      width: 1.8,
      dash: '3 4',
      opacity: 0.9 * alpha,
    });

    // 搬过去的向量
    const here = path.point(walked);
    const tip = add3(here, scale3(v, ARROW_LEN));
    view.curve([here, tip], {
      color: PALETTE.strong,
      width: 3.2,
      arrow: true,
      opacity: alpha,
    });
    view.point(here, { color: PALETTE.strong, radius: 3 });
    view.point(tip, { color: PALETTE.strong, radius: 3.4 });
  };

  /**
   * 第一节的绘制。
   *
   * 幕 0：大圆 —— 平行移动与「保持夹角」完全重合，走满一圈回到原方向。
   * 幕 1：纬线 —— 两者分开，夹角一路漂移（幕首用透明度交叉淡入）。
   * 幕 2：走完一圈 —— 起点上画出 V(0)、V(L) 与它们之间的和乐角。
   */
  const drawArc = (t: number): void => {
    const view = scene;
    if (!view) return;
    lastArc = t;

    const { index, local } = phaseOf(t, ARC_ENDS);
    const onMeridian = index === 0;
    const path = onMeridian ? MERIDIAN : LATITUDE;
    const info = onMeridian ? MERIDIAN_TRACK : LATITUDE_TRACK;

    // 走到哪里
    const walked = onMeridian
      ? TAU * smoothstep(0.04, 0.94, local)
      : index === 1
        ? LATITUDE.length * LATITUDE_PART * smoothstep(0.04, 0.94, local)
        : LATITUDE.length * within(LATITUDE_PART, 1, smoothstep(0.02, 0.62, local));

    view.begin();

    // 球面本体：淡填充，只为看出「这是球」
    view.surface(
      (u, v) => [Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v), Math.cos(u)],
      { u: [0, Math.PI], v: [0, TAU], res: [14, 28], fill: PALETTE.accent, alpha: 0.075 },
    );

    if (onMeridian) {
      drawTransport(view, MERIDIAN, MERIDIAN_TRACK, walked, 1);
    } else {
      // 幕 1 与幕 2：纬线。上一幕的大圆留作淡淡的背景参考。
      const blend = index === 1 ? smoothstep(0, 0.16, local) : 1;
      view.curve(
        Array.from({ length: 129 }, (_, i) => MERIDIAN.point((TAU * i) / 128)),
        { color: PALETTE.accentSoft, width: 1, dash: '4 7', opacity: 0.22 },
      );
      // 幕首把大圆的终态淡出、纬线淡入（两者起点重合，是一次「转向」）
      if (blend < 0.999) {
        drawTransport(view, MERIDIAN, MERIDIAN_TRACK, TAU, 1 - blend);
      }
      drawTransport(view, LATITUDE, LATITUDE_TRACK, walked, blend);

      // 「保持固定夹角」的参考方向：先画，被真正的平行移动盖住 ——
      // 在大圆上两者完全重合，所以只看得到实线的那一支。
      if (blend > 0.03) {
        const ref = referenceVector(LATITUDE, walked, DEFAULT_TILT);
        const here = LATITUDE.point(walked);
        view.curve([here, add3(here, scale3(ref, ARROW_LEN))], {
          color: PALETTE.accentSoft,
          width: 2.2,
          dash: '4 4',
          opacity: 0.95 * blend,
        });
      }

      // 幕 2：起点上 V(0) 与 V(L) 之间的和乐角
      if (index === 2) {
        const v0 = initialVector(LATITUDE, DEFAULT_TILT);
        const vEnd = LATITUDE_TRACK.samples[LATITUDE_TRACK.samples.length - 1];
        const holo = holonomyFromTrack(LATITUDE, v0, vEnd);
        const t0 = LATITUDE.tangent(0);
        const b0 = cross3(LATITUDE.normal(0), t0);
        const a0 = frameAngle(LATITUDE, 0, v0);

        // 圆弧：从 V(0) 的方向转到 V(L) 的方向
        const arc: V3[] = [];
        for (let i = 0; i <= 24; i += 1) {
          const phi = a0 + (holo * i) / 24;
          const dir = add3(scale3(t0, Math.cos(phi)), scale3(b0, Math.sin(phi)));
          arc.push(add3(LATITUDE.point(0), scale3(dir, ARROW_LEN)));
        }
        view.curve(arc, { color: PALETTE.accent, width: 2.4 });
        view.label(arc[12], `θ = ${fmt(deg(holo), 2)}°`, {
          color: PALETTE.accent,
          size: 12,
        });
        // 终点的向量单独描粗一点，好和初始方向对比
        const tipEnd = add3(LATITUDE.point(0), scale3(vEnd, ARROW_LEN));
        view.curve([LATITUDE.point(0), tipEnd], {
          color: PALETTE.strong,
          width: 3.2,
          arrow: true,
        });
      }
    }

    // 起点 p
    const p0 = onMeridian ? MERIDIAN.point(0) : LATITUDE.point(0);
    view.point(p0, { color: PALETTE.strong, radius: 4 });
    view.label(p0, 'p', { color: PALETTE.strong, size: 13 });

    view.end();

    // 读数与图形同源：都读同一条 track
    const v = at(info, Math.min(walked, path.length));

    reads?.s.set(`${fmt(Math.min(walked, path.length), 2)} rad`);
    // 与路径切向的有符号夹角：大圆上恒为 25°，纬线上会一路往负方向漂
    reads?.angle.set(`${fmt(deg(frameAngle(path, Math.min(walked, path.length), v)), 2)}°`);
    reads?.drift.set(info.maxDrift === 0 ? '0' : info.maxDrift.toExponential(1));

    if (index === 2) {
      const vEnd = LATITUDE_TRACK.samples[LATITUDE_TRACK.samples.length - 1];
      reads?.holo.set(
        `${fmt(deg(holonomyFromTrack(LATITUDE, initialVector(LATITUDE, DEFAULT_TILT), vEnd)), 2)}°`,
      );
    } else if (index === 0 && walked >= TAU - 1e-6) {
      // 大圆走满一圈：精确回到原方向
      reads?.holo.set('0°');
    } else {
      reads?.holo.set('—');
    }
  };

  /* ── 第二节的状态 ────────────────────────────────────── */
  let loopScene: Scene3D | null = null;
  let lastLoop = 0;
  let userRadius = LOOP_R;
  let cachedRadius = -1;
  let cachedViews: LoopView[] = [];
  let readsB: {
    area: ReturnType<typeof readout>;
    holo: ReturnType<typeof readout>;
    flatHolo: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
  } | null = null;

  /** 取当前半径下的三组回路（半径没变就复用缓存） */
  const views = (): LoopView[] => {
    if (cachedRadius !== userRadius) {
      cachedRadius = userRadius;
      cachedViews = makeLoopViews(userRadius);
    }
    return cachedViews;
  };

  /**
   * 第二节的绘制：平面、柱面、球面并排，各画一个同样大小的小圆。
   *
   * 幕 0：三个曲面与三个回路浮现 —— 三个回路长度都是 2πr。
   * 幕 1：各自围出的区域高亮 —— 平面的圆盘、球面的球冠；柱面展开后是直线，围不出区域。
   * 幕 2：三个回路同时绕一圈回到起点 —— 球面上差了 θ，平面与柱面精确重合。
   */
  const drawLoop = (t: number): void => {
    const view = loopScene;
    if (!view) return;
    lastLoop = t;

    const { index, local } = phaseOf(t, LOOP_ENDS);
    const groups = views();

    // 曲面与回路浮现的透明度
    const appear = index === 0 ? smoothstep(0.05, 0.55, local) : 1;
    // 围出区域高亮的透明度（幕 1）
    const region = index === 1 ? smoothstep(0.1, 0.6, local) : index === 2 ? 0.55 : 0;
    // 幕 2 的绕行进度
    const progress = index === 2 ? smoothstep(0.06, 0.82, local) : 0;

    view.begin();

    for (const group of groups) {
      const { kind, dx, path, info } = group;
      const walked = path.length * progress;
      const v0 = initialVector(path, DEFAULT_TILT);
      // 这一组的局部坐标 → 世界坐标（整体平移到自己的位置）
      const world = (p: V3): V3 => [p[0] + dx, p[1], p[2]];
      const p0 = world(path.point(0));

      // ── 曲面本体 ──
      if (kind === 'plane') {
        const h = 1.05;
        view.polygon(
          [
            [dx - h, -h, 0],
            [dx + h, -h, 0],
            [dx + h, h, 0],
            [dx - h, h, 0],
          ],
          { fill: PALETTE.accent, alpha: 0.09 * appear },
        );
        // 围出的圆盘
        if (region > 0.01) {
          view.polygon(
            Array.from({ length: 129 }, (_, i) => world(path.point((path.length * i) / 128))),
            { fill: PALETTE.accent, alpha: 0.2 * region },
          );
        }
      } else if (kind === 'cylinder') {
        const R = userRadius;
        const H = 0.95;
        view.surface((u, v) => [dx + R * Math.cos(v), R * Math.sin(v), u], {
          u: [-H, H],
          v: [0, TAU],
          res: [2, 36],
          fill: PALETTE.accent,
          alpha: 0.12 * appear,
        });
      } else {
        view.surface(
          (u, v) => [
            dx + Math.sin(u) * Math.cos(v),
            Math.sin(u) * Math.sin(v),
            Math.cos(u),
          ],
          { u: [0, Math.PI], v: [0, TAU], res: [14, 28], fill: PALETTE.accent, alpha: 0.085 * appear },
        );
        // 围出的球冠：余纬 0 到 COLAT 的那一片
        if (region > 0.01) {
          view.surface(
            (u, v) => [
              dx + Math.sin(u) * Math.cos(v),
              Math.sin(u) * Math.sin(v),
              Math.cos(u),
            ],
            {
              u: [0, Math.asin(Math.min(1, userRadius))],
              v: [0, TAU],
              res: [8, 28],
              fill: PALETTE.accent,
              alpha: 0.26 * region,
            },
          );
        }
      }

      // ── 回路 ──
      view.curve(
        Array.from({ length: 129 }, (_, i) => world(path.point((path.length * i) / 128))),
        { color: PALETTE.accentSoft, width: 1.2, dash: '5 6', opacity: 0.45 * appear },
      );
      if (progress > 0) {
        view.curve(
          Array.from({ length: 97 }, (_, i) => world(path.point((walked * i) / 96))),
          { color: PALETTE.accent, width: 3, opacity: appear },
        );
      }

      // ── 初始方向（虚线）与当前的向量（实线）──
      view.curve([p0, world(add3(path.point(0), scale3(v0, LOOP_ARROW_LEN)))], {
        color: PALETTE.muted,
        width: 1.8,
        dash: '3 4',
        opacity: 0.9 * appear,
      });

      const here = world(path.point(walked));
      const tip = world(
        add3(path.point(walked), scale3(at(info, walked), LOOP_ARROW_LEN)),
      );
      view.curve([here, tip], {
        color: PALETTE.strong,
        width: 3.2,
        arrow: true,
        opacity: appear,
      });
      view.point(here, { color: PALETTE.strong, radius: 3 });

      // ── 幕 2：初末方向之间的角 ──
      if (index === 2) {
        const vEnd = info.samples[info.samples.length - 1];
        const tipEnd = world(add3(path.point(0), scale3(vEnd, LOOP_ARROW_LEN)));
        view.curve([p0, tipEnd], {
          color: PALETTE.strong,
          width: 3.2,
          arrow: true,
        });
        if (Math.abs(group.holonomy) > 1e-6) {
          const t0 = path.tangent(0);
          const b0 = cross3(path.normal(0), t0);
          const a0 = frameAngle(path, 0, v0);
          const arc: V3[] = [];
          for (let i = 0; i <= 24; i += 1) {
            const phi = a0 + (group.holonomy * i) / 24;
            const dir = add3(scale3(t0, Math.cos(phi)), scale3(b0, Math.sin(phi)));
            arc.push(world(add3(path.point(0), scale3(dir, LOOP_ARROW_LEN))));
          }
          view.curve(arc, { color: PALETTE.accent, width: 2.4 });
        }
        // θ 标在组的正上方。z 轴才是屏幕上的「竖直方向」，
        // 用 y 偏移会随视角歪掉 —— 标签跑到曲面中间去了。
        view.label([dx, 0, 1.8], `θ = ${fmt(deg(group.holonomy), 2)}°`, {
          color: PALETTE.strong,
          size: 12,
        });
      }

      // ── 组名 ──
      view.label([dx, 0, -1.8], GROUP_LABEL[kind], {
        color: PALETTE.strong,
        size: 13,
      });
    }

    // 幕 1：球冠上的一句注解
    if (index === 1 && region > 0.3) {
      const sphere = groups.find((g) => g.kind === 'sphere');
      if (sphere) {
        view.label([sphere.dx, 0, 1.5], '围出的球冠面积 = θ', {
          color: PALETTE.strong,
          size: 12,
        });
      }
    }

    view.end();

    // ── 读数 ──
    const sphere = groups.find((g) => g.kind === 'sphere');
    const flat = groups.find((g) => g.kind === 'plane');
    const cyl = groups.find((g) => g.kind === 'cylinder');
    if (sphere) readsB?.area.set(fmt(sphere.area, 4));
    if (index === 2 && sphere) {
      readsB?.holo.set(`${fmt(deg(sphere.holonomy), 2)}°`);
      readsB?.ratio.set(fmt(sphere.holonomy / sphere.area, 4));
    } else {
      readsB?.holo.set('—');
      readsB?.ratio.set('—');
    }
    if (flat && cyl) {
      readsB?.flatHolo.set(
        index === 2
          ? `${fmt(deg(flat.holonomy), 2)}° / ${fmt(deg(cyl.holonomy), 2)}°`
          : '—',
      );
    }
  };

  return lesson(
    {
      title: '沿曲线平行移动',
      intro:
        '在曲面上搬一个向量：联络规定「怎么搬」，曲率就是「绕一圈后被拧了多少」。',
      seconds: ARC_SECONDS,
      captions: [
        '沿大圆（测地线）走满一圈：向量与路径的夹角一路不变，走完精确回到原方向。',
        '换一条纬线：夹角一路漂移。「保持夹角」不是平行，平行由方程给出。',
        '沿纬线走满一圈回到原点：向量没指回原来的方向，差了一个角 —— 和乐角。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        scene = new Scene3D(host, {
          yaw: -0.62,
          pitch: 0.38,
          label: '单位球面上沿大圆与纬线平行移动一个向量',
        });
        scene.onChange = () => drawArc(lastArc);
        drawArc(0);
      },
      mountPanel(host) {
        card(host, {
          title: '平行移动方程',
          body: '向量在曲面内移动时，切向加速度就是「不平行」的那部分；令它为零即得平行移动。',
          formula: "\\frac{dV}{ds}=-\\langle V,n'\\rangle\\,n",
        });
        reads = {
          s: readout(host, { label: '已走弧长 s' }),
          angle: readout(host, {
            label: 'V 与路径切向的夹角',
            hint: '大圆上恒为 25°；纬线上会一路漂',
          }),
          drift: readout(host, {
            label: '|V| 的最大漂移',
            hint: '平行移动保长度，这是自检',
          }),
          holo: readout(host, { label: '绕一圈的和乐角 θ' }),
        };
        hint(
          host,
          '大圆上有闭式解 $V(s)=\\cos\\alpha\\,T(s)+\\sin\\alpha\\,B(s)$，$B$ 是常向量；沿纬线时 $B$ 不再是常数，夹角就漂了。',
        );
        drawArc(0);
      },
      update(t) {
        drawArc(t);
      },
    },
    {
      title: '曲率是绕小回路的转动',
      intro: '同样大小的回路绕一圈，三个曲面给出的转角完全不同。',
      seconds: LOOP_SECONDS,
      captions: [
        '三个曲面上各画一个同样大小的圆：回路长度都是 $2\\pi r$。',
        '围出的区域却不同：平面的圆盘、球面的球冠；柱面展开后是一条直线，围不出区域。',
        '绕一圈回来：平面的转角是 $0$，柱面的转角也是 $0$，球面却拧了一个角 —— 那正是它围出的面积。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        loopScene = new Scene3D(host, {
          yaw: -0.18,
          pitch: 0.4,
          label: '平面、圆柱面与球面上同样大小的小圆，各绕一圈后的转角',
        });
        loopScene.onChange = () => drawLoop(lastLoop);
        drawLoop(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '和乐角与曲率',
          body: '沿闭合回路把向量搬回原点，转过的角就是 $\\oint\\omega$。球面回路的转角恰是它围出的面积，于是转角除以面积就是曲率。',
          formula: '\\theta=\\oint\\omega\\;=\\;K\\cdot\\mathrm{Area}',
        });
        readsB = {
          area: readout(host, { label: '球面 · 围出的球冠面积' }),
          holo: readout(host, { label: '球面 · 和乐角 θ' }),
          flatHolo: readout(host, { label: '平面 / 柱面 · 和乐角 θ' }),
          ratio: readout(host, {
            label: '球面 · θ / 面积',
            hint: '球面 K = 1，平面与柱面 K = 0',
          }),
        };
        slider(host, {
          label: '回路半径 r',
          min: R_MIN,
          max: R_MAX,
          step: 0.01,
          value: userRadius,
          format: (value) => fmt(value, 2),
          onInput(value) {
            userRadius = value;
            // 把进度推到「三个回路都画出来」的那一幕，否则用户看不到变化
            if (ctx.progress < LOOP_ENDS[0]) ctx.setProgress(LOOP_ENDS[0]);
            else ctx.setProgress(ctx.progress);
            drawLoop(lastLoop);
          },
        });
        hint(
          host,
          '球面上的小圆转角恰是球冠面积 $2\\pi(1-\\cos\\theta_0)$；柱面的水平圈展开后是一条直线，围不出区域，所以转角为 $0$。',
        );
        drawLoop(0);
      },
      update(t) {
        drawLoop(t);
      },
    },
  );
}
