import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {C, F} from '../theme';

/** 等本地字体就位，避免花体标题掉成 fallback */
export const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [handle] = useState(() => delayRender('Loading local fonts'));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @font-face {
        font-family: 'Send Flowers';
        font-style: normal;
        font-weight: 400;
        font-display: block;
        src: url(${staticFile('fonts/send-flowers-latin.woff2')}) format('woff2');
      }
      * { -webkit-font-smoothing: antialiased; }
    `;
    document.head.append(style);
    Promise.all([document.fonts.load('400 100px "Send Flowers"'), document.fonts.ready])
      .catch(() => undefined)
      .finally(() => {
        setReady(true);
        continueRender(handle);
      });
  }, [handle]);

  if (!ready) return <AbsoluteFill style={{background: C.canvas}} />;
  return <>{children}</>;
};

/** 场景容器：进场淡入 + 退场淡出，配合 Sequence 的重叠实现交叉淡化 */
export const Scene: React.FC<{
  duration: number;
  fadeIn?: number;
  fadeOut?: number;
  children: React.ReactNode;
}> = ({duration, fadeIn = 16, fadeOut = 16, children}) => {
  const frame = useCurrentFrame();
  // fadeOut 为 0 时不能把 [duration, duration] 塞进 inputRange（要求严格递增）
  const opacity =
    fadeOut > 0
      ? interpolate(
          frame,
          [0, fadeIn, Math.max(fadeIn + 1, duration - fadeOut), duration],
          [0, 1, 1, 0],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
        )
      : interpolate(frame, [0, fadeIn, duration], [0, 1, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  return <AbsoluteFill style={{opacity}}>{children}</AbsoluteFill>;
};

/**
 * 底部渐隐：把页面截图的下沿融进画布色，文字压上去不打架。
 * steep 用于内容很满的画面（比如章节网格）：更快落到纯白，字幕区不带杂字。
 */
export const BottomFade: React.FC<{height?: number; steep?: boolean}> = ({
  height = 420,
  steep = false,
}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height,
      background: steep
        ? `linear-gradient(to bottom, rgba(247,250,255,0) 0%, rgba(247,250,255,0.5) 20%, rgba(247,250,255,0.9) 40%, ${C.canvas} 55%, ${C.canvas} 100%)`
        : `linear-gradient(to bottom, rgba(247,250,255,0) 0%, rgba(247,250,255,0.88) 46%, ${C.canvas} 84%)`,
    }}
  />
);

/** 顶部渐隐：让截图顶端的浏览器边缘消失 */
export const TopFade: React.FC<{height?: number}> = ({height = 120}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height,
      background: `linear-gradient(to bottom, ${C.canvas} 0%, rgba(247,250,255,0) 100%)`,
    }}
  />
);

/** 一屏网页截图，带缓慢推进与平移（Ken Burns） */
export const PageShot: React.FC<{
  src: string;
  duration: number;
  scale?: [number, number];
  y?: [number, number];
  x?: [number, number];
}> = ({src, duration, scale = [1.02, 1.07], y = [0, 0], x = [0, 0]}) => {
  const frame = useCurrentFrame();
  const p = Math.min(1, Math.max(0, frame / Math.max(1, duration)));
  const s = scale[0] + (scale[1] - scale[0]) * p;
  const ty = y[0] + (y[1] - y[0]) * p;
  const tx = x[0] + (x[1] - x[0]) * p;
  return (
    <AbsoluteFill style={{background: C.canvas, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          transform: `scale(${s}) translate3d(${tx}px, ${ty}px, 0)`,
          transformOrigin: 'center center',
        }}
      >
        <img
          src={src}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            // 截图本身是大面积冷白，稍微压一点对比与饱和度，蓝才实
            filter: 'brightness(0.975) contrast(1.05) saturate(1.06)',
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * 暗角：站点底色接近纯白，整屏铺满时画面会「浮」起来、像过曝。
 * 四周压一层极淡的海军蓝，中心保持干净，画面才落得下去。
 */
export const Vignette: React.FC<{strength?: number}> = ({strength = 0.2}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background: `radial-gradient(70% 60% at 50% 42%, rgba(18,56,110,0) 26%, rgba(18,56,110,${strength}) 100%)`,
      pointerEvents: 'none',
    }}
  />
);

/** 角标：英文小标签，字距拉开，蓝色 */
export const Kicker: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div
    style={{
      fontFamily: F.sans,
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: '0.26em',
      color: C.blue,
      marginBottom: 14,
    }}
  >
    {children}
  </div>
);

/** 左下角字幕组：kicker + 主句 + 辅助说明，逐行升起 */
export const Caption: React.FC<{
  kicker?: string;
  title: React.ReactNode;
  note?: React.ReactNode;
  /** 起始帧，逐行错开 */
  at?: number;
}> = ({kicker, title, note, at = 18}) => {
  const frame = useCurrentFrame();
  const line = (delay: number, distance = 16) => {
    const p = interpolate(frame, [at + delay, at + delay + 22], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return {opacity: p, transform: `translateY(${(1 - p) * distance}px)`};
  };
  return (
    <div style={{position: 'absolute', left: 108, bottom: 68, maxWidth: 1180}}>
      {kicker ? <div style={line(0, 10)}>{<Kicker>{kicker}</Kicker>}</div> : null}
      <div
        style={{
          ...line(6),
          fontFamily: F.sans,
          fontSize: 46,
          lineHeight: 1.32,
          fontWeight: 600,
          color: C.ink,
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </div>
      {note ? (
        <div
          style={{
            ...line(14),
            marginTop: 12,
            fontFamily: F.sans,
            fontSize: 23,
            lineHeight: 1.55,
            color: C.muted,
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};

/** 背景里缓慢漂移的数学符号，呼应站点首页的符号场 */
const SYMBOLS = [
  {ch: '∑', x: 12, y: 18, size: 96, drift: 22},
  {ch: '∫', x: 78, y: 14, size: 110, drift: -18},
  {ch: 'π', x: 24, y: 72, size: 84, drift: 16},
  {ch: '∇', x: 66, y: 78, size: 78, drift: -24},
  {ch: '∞', x: 48, y: 10, size: 70, drift: 20},
  {ch: '∂', x: 88, y: 62, size: 88, drift: -14},
  {ch: '∀', x: 8, y: 52, size: 66, drift: 18},
  {ch: '≡', x: 58, y: 32, size: 60, drift: -20},
] as const;

export const SymbolField: React.FC<{duration: number; opacity?: number}> = ({
  duration,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const p = frame / Math.max(1, duration);
  return (
    <AbsoluteFill style={{opacity}}>
      {SYMBOLS.map((s, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: `${s.x}%`,
            top: `${s.y}%`,
            fontSize: s.size,
            fontFamily: F.sans,
            color: C.blue,
            opacity: 0.055 + (i % 3) * 0.014,
            transform: `translateY(${(p - 0.5) * s.drift}px)`,
          }}
        >
          {s.ch}
        </div>
      ))}
    </AbsoluteFill>
  );
};
