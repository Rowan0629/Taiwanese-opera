import React from 'react';
import { AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSerifTC';

const { fontFamily } = loadFont('normal', { weights: ['400', '500', '700'] });

/* 電影預告風：黑底、劇照滿版慢慢推近、字幕很少。
   時間表（秒）放在 T，要重新抓節奏只改這裡。 */
export const FPS = 30;
const s = (sec) => Math.round(sec * FPS);

export const T = {
  title: [0, 3],        // 黑底 + 標題
  origin: [3, 9],       // 空地小戲 → 廟口、戲院、劇場
  roles: [9, 21],       // 生旦淨丑，各 3 秒，每個行當兩張劇照
  xianxi: [21, 25],     // 扮仙：福祿壽三張並排
  montage: [25, 27.5],  // 快切
  end: [27.5, 30],      // 結尾
};
export const TOTAL = 30;

const INK = '#0b0809';
const CREAM = '#f6efe3';
const ease = Easing.out(Easing.cubic);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const fade = (f, a, b, from = 0, to = 1) => interpolate(f, [a, b], [from, to], { ...clamp, easing: ease });
const photo = (name) => staticFile('photos/' + name);
const OVERLAP = 10; // 換場時前一幕多留幾格，讓新畫面疊上去淡入

/* 一個場景：從黑（或上一幕）淡入 */
const Scene = ({ children, fadeIn = OVERLAP }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: interpolate(f, [0, fadeIn], [0, 1], clamp), fontFamily, color: CREAM }}>{children}</AbsoluteFill>;
};

/* 劇照：填滿格子，慢慢推近。
   patches：要遮住的小區塊（例如照片裡紙條上的人名），單位是原圖像素；
   需要同時給 box（格子大小）和 img（原圖大小），遮罩會跟著照片一起推近。 */
const parsePos = (pos) => pos.split(' ').map((v) => parseFloat(v) / 100);
const Shot = ({ name, dur, zoom = [1.0, 1.1], pos = '50% 30%', style, patches, box, img }) => {
  const f = useCurrentFrame();
  const sc = interpolate(f, [0, dur], zoom, clamp);
  if (patches && box && img) {
    const [px, py] = parsePos(pos);
    const k = Math.max(box[0] / img[0], box[1] / img[1]);
    const w = img[0] * k, h = img[1] * k;
    const dx = (box[0] - w) * px, dy = (box[1] - h) * py;
    return (
      <div style={{ position: 'absolute', overflow: 'hidden', ...style }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${sc})`, filter: 'contrast(1.05) saturate(1.04)' }}>
          <Img src={photo(name)} style={{ position: 'absolute', left: dx, top: dy, width: w, height: h }} />
          {patches.map(([x, y, pw, ph], i) => (
            <div key={i} style={{ position: 'absolute', left: dx + x * k, top: dy + y * k, width: pw * k, height: ph * k, backdropFilter: 'blur(22px)', background: 'rgba(205,30,24,0.55)' }} />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div style={{ position: 'absolute', overflow: 'hidden', ...style }}>
      <Img src={photo(name)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${sc})`, filter: 'contrast(1.05) saturate(1.04)' }} />
    </div>
  );
};

/* 武生照片上紙條的人名，要遮起來 */
const WUSHENG_PATCHES = [[0, 215, 140, 290], [326, 240, 104, 256], [404, 250, 176, 262], [895, 195, 471, 300], [978, 486, 112, 98], [226, 258, 106, 76], [160, 404, 66, 82]];

/* 字幕：左下角，一條細線 + 一行字 */
const Sub = ({ children, small, f0 = 6, style }) => {
  const f = useCurrentFrame();
  const p = fade(f, f0, f0 + 18);
  return (
    <div style={{ position: 'absolute', left: 84, bottom: 78, opacity: p, transform: `translateY(${(1 - p) * 16}px)`, ...style }}>
      <div style={{ width: interpolate(f, [f0, f0 + 26], [0, 96], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.85, marginBottom: 18 }} />
      <div style={{ fontSize: small ? 34 : 46, fontWeight: 500, letterSpacing: '0.14em', lineHeight: 1.45, color: CREAM, textShadow: '0 3px 18px rgba(0,0,0,0.75)' }}>{children}</div>
    </div>
  );
};

/* 下方壓暗，讓字幕看得清楚 */
const Shade = () => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.0) 50%, rgba(0,0,0,0.72) 100%)' }} />
);

/* 全片最上層：暗角和顆粒感 */
const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0'/></filter><rect width='240' height='240' filter='url(%23n)'/></svg>\")";
const Finish = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.55) 100%)' }} />
      <AbsoluteFill style={{ backgroundImage: GRAIN, backgroundPosition: `${(f * 37) % 240}px ${(f * 91) % 240}px`, opacity: 0.08, mixBlendMode: 'overlay' }} />
    </AbsoluteFill>
  );
};

/* ---------- 場景 ---------- */

/* 1. 黑底，一條線長出來，標題淡入 */
const Title = () => {
  const f = useCurrentFrame();
  const out = interpolate(f, [s(2.3), s(2.9)], [1, 0], clamp);
  const a = fade(f, 10, 36);
  return (
    <AbsoluteFill style={{ fontFamily, color: CREAM, opacity: out }}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ opacity: a, transform: `translateY(${(1 - a) * 14}px)`, fontSize: 110, fontWeight: 500, letterSpacing: '0.5em', paddingLeft: '0.5em' }}>歌仔戲</div>
        <div style={{ width: interpolate(f, [18, 50], [0, 360], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.8, margin: '26px 0 22px' }} />
        <div style={{ opacity: fade(f, 28, 52), fontSize: 26, fontWeight: 400, letterSpacing: '0.7em', paddingLeft: '0.7em' }}>小百科</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- 紅金相框（沿用第一版）：照片完整放進框裡，不硬切人臉 ---------- */
const GOLD = '#e8d38c';
const Corner = ({ pos }) => (
  <div style={{ position: 'absolute', width: 16, height: 16, background: GOLD, border: '2px solid #7d6428', transform: 'rotate(45deg)', ...pos }} />
);
const GoldFrame = ({ style, children }) => (
  <div style={{ position: 'absolute', background: '#0d0305', boxShadow: '0 0 0 3px #b09245, 0 0 0 7px #3a0a12, 0 0 0 9px #e8d38c, 0 26px 60px rgba(0,0,0,0.65), 0 0 60px rgba(232,211,140,0.18)', ...style }}>
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>{children}</div>
    <Corner pos={{ left: -9, top: -9 }} /><Corner pos={{ right: -9, top: -9 }} />
    <Corner pos={{ left: -9, bottom: -9 }} /><Corner pos={{ right: -9, bottom: -9 }} />
  </div>
);
const Cap = ({ children }) => (
  <div style={{ position: 'absolute', left: 14, bottom: 14, background: 'rgba(40,6,14,0.85)', border: '1px solid #b59a4a', color: '#efe3bd', fontSize: 24, fontWeight: 500, letterSpacing: '0.2em', padding: '3px 14px 3px 18px', borderRadius: 4 }}>{children}</div>
);
/* 框景場景的底：黑色加一點很淡的暗紅聚光 */
const Glow = () => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 42%, #2c0b12 0%, #12080a 55%, #0b0809 100%)' }} />
);

/* 2. 空地小戲 → 廟口、戲院、劇場：舞台照片不加框，滿版慢慢推近 */
const Origin = () => {
  const half = s(3);
  return (
    <>
      <Sequence from={0} durationInFrames={half + OVERLAP}>
        <Scene><Shot name="minxi.jpg" dur={half + OVERLAP} zoom={[1.0, 1.12]} pos="50% 45%" style={{ inset: 0 }} /><Shade /><Sub>從宜蘭的空地小戲出發</Sub></Scene>
      </Sequence>
      <Sequence from={half} durationInFrames={half}>
        <Scene><Shot name="waitai.jpg" dur={half} zoom={[1.1, 1.0]} pos="50% 45%" style={{ inset: 0 }} /><Shade /><Sub>一路唱進廟口、戲院和大劇場</Sub></Scene>
      </Sequence>
    </>
  );
};

/* 3. 生旦淨丑：左邊一個大字，右邊兩個金框（比例接近原照片，人臉不會被切） */
const ROLES = [
  { ch: '生', note: '男性角色', a: 'wensheng.jpg', la: '文生', b: 'wusheng-1.jpg', lb: '武生', pa: '50% 16%', pb: '50% 22%' },
  { ch: '旦', note: '女性角色', a: 'xiaodan.jpg', la: '千金小姐', b: 'huadan-2.jpg', lb: '花旦', pa: '50% 14%', pb: '50% 16%' },
  { ch: '淨', note: '花臉角色', a: 'guangong.jpg', la: '關公', b: 'zhongkui.jpg', lb: '鍾馗', pa: '50% 16%', pb: '50% 18%' },
  { ch: '丑', note: '逗趣的角色', a: 'sanhua-1.jpg', la: '三花', b: 'sanhua-2.jpg', lb: '三花', pa: '50% 18%', pb: '50% 18%' },
];
const Role = ({ ch, note, a, la, b, lb, pa, pb, dur }) => {
  const f = useCurrentFrame();
  const big = fade(f, 4, 24);
  const fa = fade(f, 6, 26);
  const fb = fade(f, 16, 36);
  const wu = b === 'wusheng-1.jpg';
  return (
    <Scene><Glow />
      <div style={{ position: 'absolute', left: 84, top: 120, opacity: big, transform: `translateX(${(1 - big) * -40}px)` }}>
        <div style={{ fontSize: 330, fontWeight: 700, lineHeight: 1, color: CREAM, textShadow: '0 8px 40px rgba(0,0,0,0.6)' }}>{ch}</div>
        <div style={{ width: interpolate(f, [16, 44], [0, 120], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.85, margin: '8px 0 16px' }} />
        <div style={{ fontSize: 44, fontWeight: 500, letterSpacing: '0.2em', opacity: fade(f, 20, 40) }}>{note}</div>
      </div>
      <GoldFrame style={{ left: 480, top: 62, width: 390, height: 590, opacity: fa, transform: `translateY(${(1 - fa) * 60}px) rotate(${-1.2 * fa}deg)` }}>
        <Shot name={a} dur={dur} zoom={[1.0, 1.08]} pos={pa} style={{ inset: 0 }} />
        <Cap>{la}</Cap>
      </GoldFrame>
      <GoldFrame style={{ left: 905, top: 160, width: 285, height: 430, opacity: fb, transform: `translateY(${(1 - fb) * 60}px) rotate(${2.4 * fb}deg)` }}>
        <Shot name={b} dur={dur} zoom={[1.08, 1.0]} pos={pb} style={{ inset: 0 }} {...(wu ? { patches: WUSHENG_PATCHES, box: [285, 430], img: [1366, 2048] } : {})} />
        <Cap>{lb}</Cap>
      </GoldFrame>
    </Scene>
  );
};

/* 4. 扮仙：福祿壽三個金框並排。
   三張照片拍攝距離不同，人物大小差很多，所以各自放大縮小，讓三位的臉一樣大、眼睛在同一條線上。
   以紅衣的福仙為準：fx、fy 是臉中央（兩眼連線的中點）在原圖的位置（原圖以寬 1500 為準），
   z 是相對福仙要放大的倍數（臉寬 280 ÷ 該張臉寬）。 */
const FRAME_W = 330, FRAME_H = 544;
const BASE_K = 0.29;                 // 福仙的縮放：原圖 1 單位 = 0.29 像素
const EYE = [FRAME_W / 2, 160];      // 框內臉中央的目標位置
const XIAN = [
  ['fu-xian.jpg', '福', 742, 590, 1.0],
  ['lu-xian.jpg', '祿', 750, 450, 280 / 200],
  ['shou-xian.jpg', '壽', 888, 795, 280 / 145],
];
const Equal = ({ name, fx, fy, z, dur }) => {
  const f = useCurrentFrame();
  const k = BASE_K * z;
  const left = EYE[0] - fx * k, top = EYE[1] - fy * k;
  const m = interpolate(f, [0, dur], [1.0, 1.05], clamp);
  return (
    <Img src={photo(name)} style={{ position: 'absolute', left, top, width: 1500 * k, height: 2000 * k, transformOrigin: `${EYE[0]}px ${EYE[1]}px`, transform: `scale(${m})`, filter: 'contrast(1.05) saturate(1.04)' }} />
  );
};
const Xianxi = () => {
  const f = useCurrentFrame();
  return (
    <Scene><Glow />
      <div style={{ position: 'absolute', top: 30, left: 0, right: 0, textAlign: 'center', fontSize: 40, fontWeight: 500, letterSpacing: '0.2em', opacity: fade(f, 6, 24) }}>
        正戲開演前，先演一段扮仙祝福神明
      </div>
      <div style={{ position: 'absolute', top: 108, bottom: 44, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 62 }}>
        {XIAN.map(([img, ch, fx, fy, z], i) => {
          const p = fade(f, 10 + i * 10, 34 + i * 10);
          return (
            <div key={img} style={{ width: FRAME_W, height: FRAME_H, position: 'relative', opacity: p, transform: `translateY(${(1 - p) * 70}px)` }}>
              <GoldFrame style={{ inset: 0 }}>
                <Equal name={img} fx={fx} fy={fy} z={z} dur={s(4)} />
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(20,5,8,0.9))' }} />
                <div style={{ position: 'absolute', bottom: 8, left: 0, right: 0, textAlign: 'center', fontSize: 70, fontWeight: 700, lineHeight: 1, color: CREAM, textShadow: '0 4px 18px rgba(0,0,0,0.7)' }}>{ch}仙</div>
              </GoldFrame>
            </div>
          );
        })}
      </div>
    </Scene>
  );
};

/* 5. 快切：戲服、胡撇仔、後台、戲神、劇場，每 0.5 秒一張，整張照片放進畫面不裁切 */
const CUTS = [
  ['emperor-2.jpg', '戲服'],
  ['huxipai-2.jpg', '胡撇仔'],
  ['backstage.jpg', '後台'],
  ['xishen-opera-group.jpg', '戲神'],
  ['theater.jpg', '劇場'],
];
const Contain = ({ name, dur }) => {
  const f = useCurrentFrame();
  const sc = interpolate(f, [0, dur], [1.0, 1.06], clamp);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Img src={photo(name)} style={{ position: 'absolute', inset: -40, width: 'calc(100% + 80px)', height: 'calc(100% + 80px)', objectFit: 'cover', filter: 'blur(30px) brightness(0.35)' }} />
      <Img src={photo(name)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', transform: `scale(${sc})`, filter: 'contrast(1.05) saturate(1.04)' }} />
    </AbsoluteFill>
  );
};
const Montage = () => {
  const per = s(0.5);
  return (
    <>
      {CUTS.map(([img, label], i) => (
        <Sequence key={img} from={i * per} durationInFrames={per + 1}>
          <AbsoluteFill style={{ fontFamily, color: CREAM }}>
            <Contain name={img} dur={per} />
            <Shade />
            <div style={{ position: 'absolute', left: 84, bottom: 56, fontSize: 52, fontWeight: 500, letterSpacing: '0.3em', textShadow: '0 3px 18px rgba(0,0,0,0.75)' }}>{label}</div>
          </AbsoluteFill>
        </Sequence>
      ))}
    </>
  );
};

/* 6. 結尾：黑底，標語淡入 */
const End = () => {
  const f = useCurrentFrame();
  const a = fade(f, 6, 30);
  return (
    <Scene fadeIn={14}>
      <AbsoluteFill style={{ background: INK }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ opacity: a, transform: `translateY(${(1 - a) * 16}px)`, fontSize: 78, fontWeight: 400, letterSpacing: '0.34em', paddingLeft: '0.34em' }}>一起認識歌仔戲</div>
        <div style={{ width: interpolate(f, [14, 46], [0, 420], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.8, margin: '28px 0 24px' }} />
        <div style={{ opacity: fade(f, 24, 44), fontSize: 24, fontWeight: 400, letterSpacing: '0.6em', paddingLeft: '0.6em' }}>歌仔戲小百科</div>
      </AbsoluteFill>
    </Scene>
  );
};

export const Intro = () => (
  <AbsoluteFill style={{ background: INK }}>
    <Sequence from={s(T.title[0])} durationInFrames={s(T.title[1] - T.title[0])}><Title /></Sequence>
    <Sequence from={s(T.origin[0])} durationInFrames={s(T.origin[1] - T.origin[0]) + OVERLAP}><Origin /></Sequence>
    {ROLES.map((r, i) => (
      <Sequence key={r.ch} from={s(T.roles[0] + i * 3)} durationInFrames={s(3) + OVERLAP}><Role {...r} dur={s(3) + OVERLAP} /></Sequence>
    ))}
    <Sequence from={s(T.xianxi[0])} durationInFrames={s(T.xianxi[1] - T.xianxi[0]) + OVERLAP}><Xianxi /></Sequence>
    <Sequence from={s(T.montage[0])} durationInFrames={s(T.montage[1] - T.montage[0])}><Montage /></Sequence>
    <Sequence from={s(T.end[0])} durationInFrames={s(T.end[1] - T.end[0])}><End /></Sequence>
    <Finish />
  </AbsoluteFill>
);
