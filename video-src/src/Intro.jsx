import React from 'react';
import { AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSerifTC';

const { fontFamily } = loadFont('normal', { weights: ['400', '500', '700'] });

/* 配色：戲台的深紅、香檳金、米白。金色刻意偏黃，不偏橘 */
const C = { cream: '#fbf6ec', red: '#8e1f2b', redDark: '#5a0f19', gold: '#b59a4a', goldLight: '#e8d38c', goldSoft: '#efe3bd' };
export const FPS = 30;
const s = (sec) => Math.round(sec * FPS);

/* ===== 時間表（秒）：之後想對上音樂節拍，只要改這裡 ===== */
export const T = {
  curtain: [0, 4.5],     // 紅布幕拉開 + 標題
  origin: [4.5, 8.5],    // 宜蘭空地小戲 → 廟口、戲院
  roles: [8.5, 20.5],    // 生旦淨丑，各 3 秒
  xianxi: [20.5, 24.5],  // 扮仙：福祿壽
  montage: [24.5, 27],   // 戲服、後台、戲神：快切
  end: [27, 30],         // 結尾
};
export const TOTAL = 30;

const ease = Easing.out(Easing.cubic);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const fade = (f, a, b, from = 0, to = 1) => interpolate(f, [a, b], [from, to], { ...clamp, easing: ease });
const photo = (name) => staticFile('photos/' + name);

/* ---------- 共用元件 ---------- */

const Stage = ({ children }) => (
  <AbsoluteFill style={{ fontFamily, color: C.cream }}>{children}</AbsoluteFill>
);

/* 金箔字：香檳金漸層 */
const goldText = {
  backgroundImage: 'linear-gradient(180deg, #f6ebc0 0%, #dcc374 42%, #b09245 62%, #7d6428 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
  filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.55))',
};

/* 全片共用的底：深紅舞台、聚光燈、淡淡的窗花格紋 */
const Backdrop = () => (
  <AbsoluteFill>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 30%, #8a1c2b 0%, #4a0d17 45%, #150508 100%)' }} />
    <AbsoluteFill style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(232,211,140,0.06) 0 2px, transparent 2px 46px), repeating-linear-gradient(-45deg, rgba(232,211,140,0.06) 0 2px, transparent 2px 46px)' }} />
  </AbsoluteFill>
);

/* 最上層：金色微光顆粒往上飄、暗角、顆粒感 */
const PARTS = Array.from({ length: 46 }, (_, i) => {
  const r = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  return { x: r(1) * 1280, y0: r(2) * 800, sp: 0.35 + r(3) * 0.9, size: 2 + r(4) * 4.5, ph: r(5) * 6.28, drift: 10 + r(6) * 30 };
});
const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0'/></filter><rect width='240' height='240' filter='url(%23n)'/></svg>\")";
const Atmosphere = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {PARTS.map((p, i) => {
        const y = ((p.y0 - f * p.sp) % 800 + 800) % 800 - 40;
        const x = p.x + Math.sin(f / 40 + p.ph) * p.drift;
        const tw = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(f / 9 + p.ph));
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: p.size, height: p.size, borderRadius: '50%', background: '#f4e6b0', opacity: tw * 0.7, boxShadow: `0 0 ${p.size * 3}px rgba(244,230,176,0.9)` }} />;
      })}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)' }} />
      <AbsoluteFill style={{ backgroundImage: GRAIN, backgroundPosition: `${(f * 37) % 240}px ${(f * 91) % 240}px`, opacity: 0.09, mixBlendMode: 'overlay' }} />
    </AbsoluteFill>
  );
};

/* 照片調色：不加黃褐色，只微調對比與飽和，再蓋一層帶玫瑰紅的柔光 */
const GRADE = 'contrast(1.06) saturate(1.05) brightness(1.0)';
const Tint = () => (
  <>
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(255,225,215,0.07), rgba(110,20,38,0.22))', mixBlendMode: 'soft-light' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,4,8,0.45) 100%)' }} />
  </>
);

/* 照片：慢慢推近。fit='cover' 填滿；'contain' 配模糊背景，不裁掉人 */
const Photo = ({ name, fit = 'cover', zoom = [1.0, 1.12], pos = '50% 50%', dur, style }) => {
  const f = useCurrentFrame();
  const sc = interpolate(f, [0, dur], zoom, clamp);
  const box = { position: 'absolute', inset: 0, overflow: 'hidden', ...style };
  if (fit === 'cover') {
    return (
      <div style={box}>
        <Img src={photo(name)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${sc})`, filter: GRADE }} />
        <Tint />
      </div>
    );
  }
  return (
    <div style={box}>
      <Img src={photo(name)} style={{ position: 'absolute', inset: -40, width: 'calc(100% + 80px)', height: 'calc(100% + 80px)', objectFit: 'cover', filter: 'blur(28px) brightness(0.4) saturate(0.95)' }} />
      <Img src={photo(name)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', transform: `scale(${sc})`, filter: GRADE }} />
      <Tint />
    </div>
  );
};

/* 金邊相框：雙層金線、四角小菱形、外圈柔光 */
const Corner = ({ pos }) => (
  <div style={{ position: 'absolute', width: 16, height: 16, background: C.goldLight, border: '2px solid #7d6428', transform: 'rotate(45deg)', ...pos }} />
);
const GoldFrame = ({ style, children }) => (
  <div style={{ position: 'absolute', background: '#0d0305', boxShadow: '0 0 0 3px #b09245, 0 0 0 7px #3a0a12, 0 0 0 9px #e8d38c, 0 26px 60px rgba(0,0,0,0.65), 0 0 60px rgba(232,211,140,0.22)', ...style }}>
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>{children}</div>
    <Corner pos={{ left: -9, top: -9 }} /><Corner pos={{ right: -9, top: -9 }} />
    <Corner pos={{ left: -9, bottom: -9 }} /><Corner pos={{ right: -9, bottom: -9 }} />
  </div>
);

/* 相框內的小標籤 */
const Cap = ({ children }) => (
  <div style={{ position: 'absolute', left: 14, bottom: 14, background: 'rgba(40,6,14,0.82)', border: `1px solid ${C.gold}`, color: C.goldSoft, fontSize: 24, fontWeight: 500, letterSpacing: '0.2em', padding: '3px 14px 3px 18px', borderRadius: 4 }}>{children}</div>
);

/* 紅色轉場：像布幕刷過畫面，邊緣帶金光 */
const Wipe = ({ len = 14 }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, len], [0, 112], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  if (f > len) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${x - 112}%`, width: '112%', background: `linear-gradient(90deg, ${C.redDark}, ${C.red} 78%, #efe0a2 96%, #fff6d6 99%, #efe0a2)`, transform: 'skewX(-8deg)', transformOrigin: 'bottom', boxShadow: '0 0 60px rgba(244,230,176,0.75)' }} />
    </AbsoluteFill>
  );
};

const GoldLine = ({ w, style }) => <div style={{ height: 3, width: w, background: `linear-gradient(90deg, transparent, ${C.goldLight}, transparent)`, ...style }} />;

/* ---------- 場景 ---------- */

/* 絲絨布幕：用平滑的正弦波畫出皺褶，不會有條紋斷層；底部有金色流蘇 */
const FOLD = 96; // 一個皺褶的寬度
const velvet = (() => {
  const stops = [];
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const light = 0.5 - 0.5 * Math.cos(t * Math.PI * 2); // 0..1..0
    const r = Math.round(58 + 92 * light), g = Math.round(8 + 20 * light), b = Math.round(18 + 28 * light);
    stops.push(`rgb(${r},${g},${b}) ${(t * FOLD).toFixed(1)}px`);
  }
  return `repeating-linear-gradient(90deg, ${stops.join(', ')})`;
})();
const CurtainPanel = ({ side, shift }) => (
  <div style={{ position: 'absolute', top: 0, bottom: 0, [side]: 0, width: '50%', transform: `translateX(${side === 'left' ? -shift : shift}%)`, overflow: 'hidden', boxShadow: side === 'left' ? '30px 0 70px rgba(0,0,0,0.6)' : '-30px 0 70px rgba(0,0,0,0.6)' }}>
    <div style={{ position: 'absolute', inset: 0, backgroundImage: velvet }} />
    {/* 上下的光影，讓布幕有垂墜感 */}
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.5) 100%)' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, background: `repeating-linear-gradient(90deg, ${C.goldLight} 0 5px, #8c7330 5px 9px, ${C.goldLight} 9px 14px)`, opacity: 0.9, borderTop: '2px solid #f6ebc0' }} />
  </div>
);
const Curtain = () => {
  const f = useCurrentFrame();
  const open = interpolate(f, [s(0.5), s(2.3)], [0, 100], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const title = fade(f, s(1.6), s(2.6));
  const sub = fade(f, s(2.3), s(3.1));
  const out = interpolate(f, [s(3.9), s(4.4)], [1, 0], clamp);
  return (
    <Stage>
      <AbsoluteFill style={{ opacity: out }}>
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 55% 45% at 50% 48%, rgba(244,230,176,${0.26 * title}) 0%, rgba(244,230,176,0) 70%)` }} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <div style={{ opacity: title, transform: `scale(${0.92 + title * 0.08})`, fontSize: 200, fontWeight: 700, letterSpacing: 30, paddingLeft: 30, ...goldText }}>歌仔戲</div>
          <GoldLine w={interpolate(f, [s(2.2), s(3.2)], [0, 600], { ...clamp, easing: ease })} style={{ margin: '14px 0 24px' }} />
          <div style={{ opacity: sub, fontSize: 42, fontWeight: 400, letterSpacing: 20, color: C.goldSoft, paddingLeft: 20, textShadow: '0 3px 14px rgba(0,0,0,0.6)' }}>小百科</div>
        </AbsoluteFill>
        <CurtainPanel side="left" shift={open} />
        <CurtainPanel side="right" shift={open} />
      </AbsoluteFill>
    </Stage>
  );
};

/* 2. 從空地小戲出發 → 廟口、戲院 */
const Origin = () => {
  const f = useCurrentFrame();
  const half = s(2);
  const line = (txt, show, color) => (
    <div style={{ position: 'absolute', left: 80, right: 80, bottom: 70, fontSize: 60, fontWeight: 700, lineHeight: 1.4, opacity: show, transform: `translateY(${(1 - show) * 24}px)`, color, textShadow: '0 4px 24px rgba(0,0,0,0.85)' }}>{txt}</div>
  );
  return (
    <Stage>
      <Sequence from={0} durationInFrames={half + 8}>
        <Photo name="minxi.jpg" dur={half + 8} zoom={[1.0, 1.12]} />
      </Sequence>
      <Sequence from={half} durationInFrames={half}>
        <Photo name="waitai.jpg" dur={half} zoom={[1.12, 1.0]} />
      </Sequence>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(20,5,8,0.88) 100%)' }} />
      {line('從宜蘭的空地小戲出發，', fade(f, 6, 22) * (f < half ? 1 : 0), C.cream)}
      {line('一路唱進廟口、戲院、電視和大劇場。', fade(f, half + 4, half + 20), C.goldSoft)}
      <Wipe />
    </Stage>
  );
};

/* 3. 生旦淨丑：金色大字 + 兩張金框劇照 */
const ROLES = [
  { ch: '生', note: '男性角色', a: 'wensheng.jpg', la: '文生', pa: '50% 30%', b: 'wusheng-1.jpg', lb: '武生', pb: '50% 35%' },
  { ch: '旦', note: '女性角色', a: 'huadan-1.jpg', la: '花旦', b: 'kudan.jpg', lb: '苦旦' },
  { ch: '淨', note: '花臉角色', a: 'guangong.jpg', la: '關公', b: 'zhongkui.jpg', lb: '鍾馗' },
  { ch: '丑', note: '逗趣的角色', a: 'sanhua-1.jpg', la: '三花', b: 'sanhua-2.jpg', lb: '三花' },
];
const Role = ({ ch, note, a, la, pa: posA = '50% 30%', b, lb, pb: posB = '50% 40%', dur }) => {
  const f = useCurrentFrame();
  const big = fade(f, 4, 24);
  const pa = fade(f, 6, 26);
  const pb = fade(f, 16, 36);
  return (
    <Stage>
      <div style={{ position: 'absolute', left: 20, top: 100, width: 470, height: 470, borderRadius: '50%', border: '2px solid rgba(232,211,140,0.45)', boxShadow: '0 0 0 14px rgba(232,211,140,0.07), inset 0 0 90px rgba(232,211,140,0.14)', opacity: big, transform: `scale(${0.85 + big * 0.15}) rotate(${f * 0.15}deg)` }} />
      <div style={{ position: 'absolute', left: 52, top: 112, fontSize: 430, fontWeight: 700, lineHeight: 1, opacity: big, transform: `translateX(${(1 - big) * -60}px)`, ...goldText }}>{ch}</div>
      <div style={{ position: 'absolute', left: 100, bottom: 74, opacity: fade(f, 20, 40) }}>
        <GoldLine w={interpolate(f, [18, 44], [0, 300], { ...clamp, easing: ease })} style={{ marginBottom: 16 }} />
        <div style={{ fontSize: 52, fontWeight: 700, color: C.cream, letterSpacing: 8, textShadow: '0 4px 18px rgba(0,0,0,0.7)' }}>{note}</div>
      </div>
      <GoldFrame style={{ right: 340, top: 56, width: 400, height: 608, opacity: pa, transform: `translateY(${(1 - pa) * 70}px) rotate(${-1.5 * pa}deg)` }}>
        <Photo name={a} dur={dur} zoom={[1.0, 1.14]} pos={posA} />
        <Cap>{la}</Cap>
      </GoldFrame>
      <GoldFrame style={{ right: 80, top: 210, width: 280, height: 420, opacity: pb, transform: `translateY(${(1 - pb) * 70}px) rotate(${3 * pb}deg)` }}>
        <Photo name={b} dur={dur} zoom={[1.1, 1.0]} pos={posB} />
        <Cap>{lb}</Cap>
      </GoldFrame>
      <Wipe />
    </Stage>
  );
};

/* 4. 扮仙：福祿壽 */
const Xianxi = () => {
  const f = useCurrentFrame();
  const items = [['fu-xian.jpg', '福'], ['lu-xian.jpg', '祿'], ['shou-xian.jpg', '壽']];
  return (
    <Stage>
      <div style={{ position: 'absolute', top: 36, left: 0, right: 0, textAlign: 'center', fontSize: 48, fontWeight: 700, opacity: fade(f, 6, 24), letterSpacing: 6, ...goldText }}>
        正戲開演前，先演一段扮仙祝福神明
      </div>
      <div style={{ position: 'absolute', top: 128, bottom: 48, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 56 }}>
        {items.map(([img, ch], i) => {
          const p = fade(f, 10 + i * 10, 34 + i * 10);
          return (
            <div key={img} style={{ width: 330, position: 'relative', opacity: p, transform: `translateY(${(1 - p) * 90}px)` }}>
              <div style={{ position: 'absolute', inset: -60, background: 'radial-gradient(ellipse at 50% 50%, rgba(244,230,176,0.26), rgba(244,230,176,0) 65%)' }} />
              <GoldFrame style={{ inset: 0 }}>
                <Photo name={img} dur={s(4)} zoom={[1.0, 1.1]} pos="50% 25%" />
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 160, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(20,5,8,0.92))' }} />
                <div style={{ position: 'absolute', bottom: 10, left: 0, right: 0, textAlign: 'center', fontSize: 88, fontWeight: 700, lineHeight: 1, ...goldText }}>{ch}仙</div>
              </GoldFrame>
            </div>
          );
        })}
      </div>
      <Wipe />
    </Stage>
  );
};

/* 5. 快切：戲服、胡撇仔、後台、戲神、劇場，每 0.5 秒一張 */
const CUTS = [
  ['emperor-2.jpg', '戲服'],
  ['huxipai-2.jpg', '胡撇仔'],
  ['backstage.jpg', '後台'],
  ['xishen-opera-group.jpg', '戲神'],
  ['theater.jpg', '劇場'],
];
const Flash = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: 'rgba(244,230,176,0.35)', opacity: interpolate(f, [0, 4], [1, 0], clamp) }} />;
};
const Montage = () => {
  const per = s(0.5);
  return (
    <Stage>
      {CUTS.map(([img, label], i) => (
        <Sequence key={img} from={i * per} durationInFrames={per + 1}>
          <Photo name={img} fit="contain" dur={per} zoom={[1.0, 1.08]} />
          <div style={{ position: 'absolute', left: 70, bottom: 60, padding: '4px 34px 10px', fontSize: 64, fontWeight: 700, color: C.cream, background: 'linear-gradient(90deg, rgba(90,15,25,0.95), rgba(90,15,25,0.7))', borderLeft: `8px solid ${C.goldLight}`, boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>{label}</div>
          <Flash />
        </Sequence>
      ))}
    </Stage>
  );
};

/* 6. 結尾：保留照片加暗紅色的版面，字體改細緻 */
const End = () => {
  const f = useCurrentFrame();
  const a = fade(f, 6, 30);
  const out = interpolate(f, [s(2.4), s(3)], [1, 0], clamp);
  return (
    <Stage>
      <div style={{ opacity: out }}>
        <Photo name="xishen-opera-group.jpg" fit="contain" dur={s(3)} zoom={[1.0, 1.05]} />
        <AbsoluteFill style={{ background: 'rgba(36,6,12,0.78)' }} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <div style={{ opacity: a, transform: `translateY(${(1 - a) * 20}px)`, fontSize: 84, fontWeight: 400, letterSpacing: '0.32em', paddingLeft: '0.32em', color: C.cream, textShadow: '0 4px 24px rgba(0,0,0,0.6)' }}>一起認識歌仔戲</div>
          <GoldLine w={interpolate(f, [14, 46], [0, 420], { ...clamp, easing: ease })} style={{ margin: '28px 0 26px' }} />
          <div style={{ opacity: fade(f, 24, 44), fontSize: 26, fontWeight: 500, letterSpacing: '0.55em', paddingLeft: '0.55em', color: C.goldLight }}>歌仔戲小百科</div>
          <div style={{ opacity: fade(f, 32, 52) * 0.8, fontSize: 15, fontWeight: 500, letterSpacing: '0.5em', paddingLeft: '0.5em', color: C.goldSoft, marginTop: 14 }}>TAIWANESE OPERA</div>
        </AbsoluteFill>
      </div>
    </Stage>
  );
};

export const Intro = () => (
  <AbsoluteFill style={{ background: '#150508' }}>
    <Backdrop />
    <Sequence from={s(T.curtain[0])} durationInFrames={s(T.curtain[1] - T.curtain[0])}><Curtain /></Sequence>
    <Sequence from={s(T.origin[0])} durationInFrames={s(T.origin[1] - T.origin[0])}><Origin /></Sequence>
    {ROLES.map((r, i) => (
      <Sequence key={r.ch} from={s(T.roles[0] + i * 3)} durationInFrames={s(3)}><Role {...r} dur={s(3)} /></Sequence>
    ))}
    <Sequence from={s(T.xianxi[0])} durationInFrames={s(T.xianxi[1] - T.xianxi[0])}><Xianxi /></Sequence>
    <Sequence from={s(T.montage[0])} durationInFrames={s(T.montage[1] - T.montage[0])}><Montage /></Sequence>
    <Sequence from={s(T.end[0])} durationInFrames={s(T.end[1] - T.end[0])}><End /></Sequence>
    <Atmosphere />
  </AbsoluteFill>
);
