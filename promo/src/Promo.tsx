import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  BottomFade,
  Caption,
  FontGate,
  Kicker,
  PageShot,
  Scene,
  SymbolField,
  Vignette,
} from './components/base';
import {C, F, GRADIENT} from './theme';

const shot = (name: string) => staticFile(`shots/${name}.png`);

/** 花体标题，用站点同款渐变裁字 */
const Wordmark: React.FC<{size: number; opacity?: number}> = ({size, opacity = 1}) => (
  <div
    style={{
      fontFamily: F.display,
      fontSize: size,
      lineHeight: 1,
      backgroundImage: GRADIENT,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
      opacity,
      paddingBottom: size * 0.06,
    }}
  >
    BetterMath
  </div>
);

// ── 01 开场 ──────────────────────────────────────────────
const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - 6, fps, config: {damping: 200}, durationInFrames: 44});
  const scale = interpolate(enter, [0, 1], [0.965, 1]);
  const sub = interpolate(frame, [34, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lineW = interpolate(frame, [30, 58], [0, 220], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const foot = interpolate(frame, [52, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: C.canvas}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(58% 52% at 50% 46%, rgba(28,111,196,0.10) 0%, rgba(28,111,196,0.02) 46%, rgba(247,250,255,0) 72%)',
        }}
      />
      <SymbolField duration={110} opacity={0.9} />
      <AbsoluteFill
        style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}
      >
        <div style={{opacity: enter, transform: `scale(${scale})`}}>
          <Wordmark size={232} />
        </div>
        <div
          style={{
            width: lineW,
            height: 1.5,
            marginTop: 34,
            background: `linear-gradient(90deg, rgba(28,111,196,0), ${C.blue}, rgba(28,111,196,0))`,
          }}
        />
        <div
          style={{
            marginTop: 30,
            fontFamily: F.sans,
            fontSize: 30,
            letterSpacing: '0.3em',
            color: C.body,
            opacity: sub,
            transform: `translateY(${(1 - sub) * 12}px)`,
          }}
        >
          数学可视化
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 92,
          textAlign: 'center',
          fontFamily: F.sans,
          fontSize: 20,
          letterSpacing: '0.18em',
          color: C.muted,
          opacity: foot,
        }}
      >
        把抽象的形状画出来
      </div>
    </AbsoluteFill>
  );
};

// ── 02 首页 ──────────────────────────────────────────────
const HomeScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [26, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{background: C.canvas}}>
      <PageShot src={shot('home')} duration={duration} scale={[1.035, 1.1]} y={[10, -14]} />
      <Vignette />
    <BottomFade height={300} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 120,
          textAlign: 'center',
          opacity: interpolate(frame, [22, 46], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
          transform: `translateY(${(1 - p) * 10}px)`,
        }}
      >
        <div
          style={{
            fontFamily: F.sans,
            fontSize: 58,
            fontWeight: 600,
            color: C.ink,
            letterSpacing: '-0.01em',
          }}
        >
          把抽象的数学，画出来
        </div>
        <div
          style={{
            marginTop: 18,
            fontFamily: F.sans,
            fontSize: 24,
            color: C.muted,
            letterSpacing: '0.04em',
          }}
        >
          十七个章节，一点就进去
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 03 章节网格 ─────────────────────────────────────────
const ChaptersScene: React.FC<{duration: number}> = ({duration}) => (
  <AbsoluteFill style={{background: C.canvas}}>
    <PageShot src={shot('chapters')} duration={duration} scale={[1.07, 1.13]} y={[-30, 36]} />
    <Vignette strength={0.22} />
    <BottomFade height={380} steep />
    <Caption
      kicker="CHAPTERS"
      title={
        <>
          代数、分析、几何、其他
          <br />
          十七个章节都在一张网里
        </>
      }
      note="每个章节下是一个可视化：能拖、能播、能停下来看清楚。"
    />
  </AbsoluteFill>
);

// ── 04 黎曼和：粗切 → 细切 ───────────────────────────────
const RiemannScene: React.FC<{duration: number}> = ({duration}) => {
  const frame = useCurrentFrame();
  // 前段粗切，中段从左往右扫出细切
  const wipe = interpolate(frame, [64, 92], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scan = interpolate(frame, [64, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{background: C.canvas}}>
      <PageShot src={shot('riemann-early')} duration={duration} scale={[1.015, 1.045]} />
      <AbsoluteFill
        style={{
          clipPath: `inset(0 0 0 ${wipe}%)`,
        }}
      >
        <PageShot src={shot('riemann-late')} duration={duration} scale={[1.015, 1.045]} />
      </AbsoluteFill>
      {/* 扫描线：让「切细」这件事有一个发生的位置 */}
      {scan > 0 && scan < 1 ? (
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${wipe}%`,
            width: 2,
            background: `linear-gradient(to bottom, rgba(28,111,196,0), ${C.blue}, rgba(28,111,196,0))`,
            opacity: 0.55,
          }}
        />
      ) : null}
      <Vignette />
    <BottomFade height={300} />
      <Caption
        kicker="MATHEMATICAL ANALYSIS"
        title={
          <>
            一块块矩形切下去
            <br />
            误差从 27.2% 掉到 0.6%
          </>
        }
        note="分割数 2 → 128，上和与下和从两侧夹住同一个数。"
      />
    </AbsoluteFill>
  );
};

// ── 05 边缘分布 ─────────────────────────────────────────
const MarginalScene: React.FC<{duration: number}> = ({duration}) => (
  <AbsoluteFill style={{background: C.canvas}}>
    <PageShot src={shot('marginal')} duration={duration} scale={[1.06, 1.015]} y={[-10, 8]} />
    <Vignette />
    <BottomFade height={300} />
    <Caption
      kicker="PROBABILITY"
      title={
        <>
          三维曲面可以拖着转
          <br />
          切几刀，自己数
        </>
      }
      note="每一片的面积立成等长的线，顶点连起来就是边缘密度。"
    />
  </AbsoluteFill>
);

// ── 06 矩阵乘法 ─────────────────────────────────────────
const MatrixScene: React.FC<{duration: number}> = ({duration}) => (
  <AbsoluteFill style={{background: C.canvas}}>
    <PageShot
      src={shot('matrix')}
      duration={duration}
      scale={[1.02, 1.06]}
      x={[-8, 8]}
      y={[-16, -44]}
    />
    <Vignette />
    <BottomFade height={300} />
    <Caption
      kicker="LINEAR ALGEBRA"
      title={
        <>
          拖动两个基向量
          <br />
          整张网格跟着变形
        </>
      }
      note="矩阵的两列就是新的坐标系，向量 v 被送到 Av。"
    />
  </AbsoluteFill>
);

// ── 07 条件分布 ─────────────────────────────────────────
const ConditionalScene: React.FC<{duration: number}> = ({duration}) => (
  <AbsoluteFill style={{background: C.canvas}}>
    <PageShot
      src={shot('conditional')}
      duration={duration}
      scale={[1.05, 1.02]}
      y={[-44, -86]}
    />
    <Vignette />
    <BottomFade height={300} />
    <Caption
      kicker="CONDITIONAL"
      title={
        <>
          切一刀、再归一化
          <br />
          图形和推导是同步的
        </>
      }
      note="公式不是配图，是画面本身的结论。"
    />
  </AbsoluteFill>
);

// ── 08 收尾 ─────────────────────────────────────────────
const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - 8, fps, config: {damping: 200}, durationInFrames: 46});
  const line = interpolate(frame, [30, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const url = interpolate(frame, [46, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // 收尾的号召：等地址停留一会儿再出来，别和网址抢注意力
  const invite = interpolate(frame, [86, 110], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{background: C.canvas}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(58% 52% at 50% 44%, rgba(28,111,196,0.10) 0%, rgba(28,111,196,0.02) 46%, rgba(247,250,255,0) 72%)',
        }}
      />
      <SymbolField duration={220} opacity={0.85} />
      <AbsoluteFill
        style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}
      >
        <div style={{opacity: enter}}>
          <Wordmark size={168} />
        </div>
        <div
          style={{
            marginTop: 30,
            fontFamily: F.sans,
            fontSize: 22,
            letterSpacing: '0.3em',
            color: C.muted,
            opacity: line,
          }}
        >
          十七个章节 · 五个可视化
        </div>
        <div
          style={{
            marginTop: 54,
            fontFamily: F.sans,
            fontSize: 40,
            fontWeight: 600,
            color: C.navy,
            letterSpacing: '0.02em',
            opacity: url,
            transform: `translateY(${(1 - url) * 10}px)`,
          }}
        >
          math.ylxc.top
        </div>
        <div
          style={{
            marginTop: 18,
            fontFamily: F.sans,
            fontSize: 21,
            color: C.muted,
            opacity: url,
          }}
        >
          打开就能玩，零安装
        </div>
        {/* 一条细线把「现在能用」和「以后想要」分开 */}
        <div
          style={{
            marginTop: 46,
            width: 56,
            height: 1.5,
            background: `linear-gradient(90deg, rgba(28,111,196,0), ${C.blue}, rgba(28,111,196,0))`,
            opacity: invite,
            transform: `scaleX(${invite})`,
          }}
        />
        <div
          style={{
            marginTop: 26,
            fontFamily: F.sans,
            fontSize: 24,
            letterSpacing: '0.14em',
            color: C.blue,
            opacity: invite,
            transform: `translateY(${(1 - invite) * 8}px)`,
          }}
        >
          更多内容，期待你的参与
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── 时间轴 ──────────────────────────────────────────────
const S = {
  intro: {from: 0, dur: 110},
  home: {from: 95, dur: 120},
  chapters: {from: 200, dur: 180},
  riemann: {from: 365, dur: 195},
  marginal: {from: 545, dur: 195},
  matrix: {from: 725, dur: 175},
  conditional: {from: 885, dur: 130},
  outro: {from: 1000, dur: 220},
} as const;

export const TOTAL_FRAMES = S.outro.from + S.outro.dur;

export const Promo: React.FC = () => {
  return (
    <AbsoluteFill style={{background: C.canvas, fontFamily: F.sans}}>
      <FontGate>
        <Sequence from={S.intro.from} durationInFrames={S.intro.dur} name="开场">
          <Scene duration={S.intro.dur} fadeIn={6} fadeOut={18}>
            <Intro />
          </Scene>
        </Sequence>

        <Sequence from={S.home.from} durationInFrames={S.home.dur} name="首页">
          <Scene duration={S.home.dur}>
            <HomeScene duration={S.home.dur} />
          </Scene>
        </Sequence>

        <Sequence from={S.chapters.from} durationInFrames={S.chapters.dur} name="章节">
          <Scene duration={S.chapters.dur}>
            <ChaptersScene duration={S.chapters.dur} />
          </Scene>
        </Sequence>

        <Sequence from={S.riemann.from} durationInFrames={S.riemann.dur} name="黎曼和">
          <Scene duration={S.riemann.dur}>
            <RiemannScene duration={S.riemann.dur} />
          </Scene>
        </Sequence>

        <Sequence from={S.marginal.from} durationInFrames={S.marginal.dur} name="边缘分布">
          <Scene duration={S.marginal.dur}>
            <MarginalScene duration={S.marginal.dur} />
          </Scene>
        </Sequence>

        <Sequence from={S.matrix.from} durationInFrames={S.matrix.dur} name="矩阵乘法">
          <Scene duration={S.matrix.dur}>
            <MatrixScene duration={S.matrix.dur} />
          </Scene>
        </Sequence>

        <Sequence
          from={S.conditional.from}
          durationInFrames={S.conditional.dur}
          name="条件分布"
        >
          <Scene duration={S.conditional.dur}>
            <ConditionalScene duration={S.conditional.dur} />
          </Scene>
        </Sequence>

        <Sequence from={S.outro.from} durationInFrames={S.outro.dur} name="收尾">
          <Scene duration={S.outro.dur} fadeIn={18} fadeOut={0}>
            <Outro />
          </Scene>
        </Sequence>
      </FontGate>
    </AbsoluteFill>
  );
};
