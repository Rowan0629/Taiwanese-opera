import React from 'react';
import { AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { loadFont } from '@remotion/google-fonts/NotoSerifTC';

const { fontFamily } = loadFont('normal', { weights: ['400', '500', '700'] });

/* 橫幅版（1280×480，約 8:3）：寬寬的一條，照片用接近原比例的框一張張排開，左右不留大片黑邊。
   時間表（秒）放在 T，要重新抓節奏只改這裡。 */
export const FPS = 30;
export const W = 1280;
export const H = 480;
const s = (sec) => Math.round(sec * FPS);

export const T = {
  title: [0, 2.8],      // 黑底 + 標題
  origin: [2.8, 10],    // 民戲、外台、劇場，三張舞台照一張一張放，各 2.4 秒
  roles: [10, 21.2],    // 生旦淨丑，各 2.8 秒，每個行當兩張劇照
  xianxi: [21.2, 25],   // 扮仙：福祿壽
  montage: [25, 27.5],  // 四張直式照片依序跳出
  group: [27.5, 30.5],  // 我們六個人的合照
  end: [30.5, 33],      // 結尾
};
export const TOTAL = 33;

const INK = '#0b0809';
const CREAM = '#f6efe3';
const GOLD = '#e8d38c';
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
const Shot = ({ name, dur, zoom = [1.0, 1.08], pos = '50% 30%', style, patches, box, img, filter = 'contrast(1.05) saturate(1.04)' }) => {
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
            <div key={i} style={{ position: 'absolute', left: dx + x * k, top: dy + y * k, width: pw * k, height: ph * k, backdropFilter: 'blur(14px)', background: 'rgba(205,30,24,0.55)' }} />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div style={{ position: 'absolute', overflow: 'hidden', ...style }}>
      <Img src={photo(name)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${sc})`, filter }} />
    </div>
  );
};

/* 武生照片上紙條的人名，要遮起來 */
const WUSHENG_PATCHES = [[0, 215, 140, 290], [326, 240, 104, 256], [404, 250, 176, 262], [895, 195, 471, 300], [978, 486, 112, 98], [226, 258, 106, 76], [160, 404, 66, 82]];

/* 字幕：左下角，一條細線 + 一行字 */
const Sub = ({ children, f0 = 6, style }) => {
  const f = useCurrentFrame();
  const p = fade(f, f0, f0 + 18);
  return (
    <div style={{ position: 'absolute', left: 56, bottom: 40, opacity: p, transform: `translateY(${(1 - p) * 12}px)`, ...style }}>
      <div style={{ width: interpolate(f, [f0, f0 + 26], [0, 80], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.85, marginBottom: 12 }} />
      <div style={{ fontSize: 34, fontWeight: 500, letterSpacing: '0.14em', lineHeight: 1.4, color: CREAM, textShadow: '0 3px 16px rgba(0,0,0,0.8)' }}>{children}</div>
    </div>
  );
};

/* 下方壓暗，讓字幕看得清楚 */
const Shade = () => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.0) 52%, rgba(0,0,0,0.75) 100%)' }} />
);

/* 全片最上層：暗角和顆粒感 */
const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0'/></filter><rect width='240' height='240' filter='url(%23n)'/></svg>\")";
const Finish = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(0,0,0,0.5) 100%)' }} />
      <AbsoluteFill style={{ backgroundImage: GRAIN, backgroundPosition: `${(f * 37) % 240}px ${(f * 91) % 240}px`, opacity: 0.08, mixBlendMode: 'overlay' }} />
    </AbsoluteFill>
  );
};

/* ---------- 照片格：沒有框線，只留一點陰影；照片比例接近原圖，不硬切人臉 ---------- */
const Corner = ({ pos }) => (
  <div style={{ position: 'absolute', width: 12, height: 12, background: GOLD, border: '2px solid #7d6428', transform: 'rotate(45deg)', ...pos }} />
);
const GoldFrame = ({ style, children, gold = false }) => (
  <div style={{ position: 'absolute', background: '#0d0305', boxShadow: gold ? '0 0 0 2px #b09245, 0 0 0 5px #3a0a12, 0 0 0 6px #e8d38c, 0 18px 40px rgba(0,0,0,0.65), 0 0 40px rgba(232,211,140,0.16)' : '0 18px 40px rgba(0,0,0,0.6)', ...style }}>
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>{children}</div>
    {gold && <><Corner pos={{ left: -7, top: -7 }} /><Corner pos={{ right: -7, top: -7 }} /><Corner pos={{ left: -7, bottom: -7 }} /><Corner pos={{ right: -7, bottom: -7 }} /></>}
  </div>
);
const Cap = ({ children, gold = false }) => (
  <div style={{ position: 'absolute', left: 10, bottom: 10, background: gold ? 'rgba(40,6,14,0.85)' : 'rgba(30,6,12,0.8)', border: gold ? '1px solid #b59a4a' : 'none', color: gold ? '#efe3bd' : '#f6efe3', fontSize: 18, fontWeight: 500, letterSpacing: '0.18em', padding: '2px 10px 2px 13px', borderRadius: 3 }}>{children}</div>
);
/* 框景場景的底：黑色加一點很淡的暗紅聚光 */
const Glow = () => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, #2c0b12 0%, #12080a 60%, #0b0809 100%)' }} />
);

/* ---------- 場景 ---------- */

/* 1. 黑底，一條線長出來，標題淡入 */
const Title = () => {
  const f = useCurrentFrame();
  const out = interpolate(f, [s(2.3), s(2.9)], [1, 0], clamp);
  const a = fade(f, 10, 36);
  return (
    <AbsoluteFill style={{ fontFamily, color: CREAM, opacity: out }}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ opacity: a, transform: `translateY(${(1 - a) * 12}px)`, fontSize: 96, fontWeight: 500, letterSpacing: '0.5em', paddingLeft: '0.5em', lineHeight: 1.1 }}>歌仔戲</div>
        <div style={{ width: interpolate(f, [18, 50], [0, 320], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.8, margin: '18px 0 16px' }} />
        <div style={{ opacity: fade(f, 28, 52), fontSize: 22, fontWeight: 400, letterSpacing: '0.7em', paddingLeft: '0.7em' }}>小百科</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* 2. 民戲、外台、劇場：三張舞台照一張一張放，滿版慢慢推近，下方一行字幕 */
const STAGES = [
  // 民戲：夜裡舞台燈太亮，畫面調暗一點、對比放低，讓舞台上的花色看得出來
  { img: 'minxi.jpg', text: '從宜蘭的空地小戲出發', pos: '50% 58%', zoom: [1.0, 1.1], filter: 'brightness(0.68) contrast(0.92) saturate(0.88)' },
  // 外台：原檔只有 1080×810，滿版會稍微軟，推近幅度壓小一點，免得更糊
  { img: 'waitai.jpg', text: '一路唱進廟口、戲院', pos: '50% 38%', zoom: [1.0, 1.03] },
  { img: 'theater.jpg', text: '走上大劇場', pos: '50% 45%', zoom: [1.0, 1.1] },
];
const Origin = () => {
  const per = s(2.4);
  return (
    <>
      {STAGES.map(({ img, text, pos, zoom, filter, panel }, i) => (
        <Sequence key={img} from={i * per} durationInFrames={per + (i < 2 ? OVERLAP : 0)}>
          <Scene>
            {panel ? (
              <>
                <Shot name={img} dur={per + OVERLAP} zoom={[1.25, 1.25]} pos="50% 50%" style={{ inset: 0 }} filter="blur(28px) brightness(0.5) saturate(1.1)" />
                <Shot name={img} dur={per + OVERLAP} zoom={zoom} pos={pos} style={{ left: 320, top: 0, width: 640, height: 480 }} />
              </>
            ) : (
              <Shot name={img} dur={per + OVERLAP} zoom={zoom} pos={pos} style={{ inset: 0 }} {...(filter ? { filter } : {})} />
            )}
            <Shade /><Sub>{text}</Sub>
          </Scene>
        </Sequence>
      ))}
    </>
  );
};

/* 3. 生旦淨丑：中間一個大字，左右各一張照片（3:4，接近原照片比例），不加框 */
const ROLES = [
  { ch: '生', note: '男性角色', shots: [['wensheng.jpg', '文生', '50% 16%'], ['wusheng-1.jpg', '武生', '50% 22%']] },
  { ch: '旦', note: '女性角色', shots: [['xiaodan.jpg', '千金小姐', '50% 14%'], ['huadan-2.jpg', '花旦', '50% 16%']] },
  { ch: '淨', note: '花臉角色', shots: [['guangong.jpg', '關公', '50% 16%'], ['zhongkui.jpg', '鍾馗', '50% 18%']] },
  { ch: '丑', note: '逗趣的角色', shots: [['sanhua-1.jpg', '三花', '50% 18%'], ['sanhua-2.jpg', '三花', '50% 18%']] },
];
const RF = { w: 330, h: 440, top: 20, xs: [150, 800] };
const Role = ({ ch, note, shots, dur }) => {
  const f = useCurrentFrame();
  const big = fade(f, 4, 24);
  return (
    <Scene><Glow />
      <div style={{ position: 'absolute', left: 480, top: 70, width: 320, textAlign: 'center', opacity: big, transform: `scale(${0.92 + big * 0.08})` }}>
        <div style={{ fontSize: 230, fontWeight: 700, lineHeight: 1, color: CREAM, textShadow: '0 6px 30px rgba(0,0,0,0.6)' }}>{ch}</div>
        <div style={{ width: interpolate(f, [16, 44], [0, 100], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.85, margin: '4px auto 14px' }} />
        <div style={{ fontSize: 32, fontWeight: 500, letterSpacing: '0.2em', paddingLeft: '0.2em', opacity: fade(f, 20, 40) }}>{note}</div>
      </div>
      {shots.map(([img, label, pos], i) => {
        const p = fade(f, 6 + i * 8, 26 + i * 8);
        const wu = img === 'wusheng-1.jpg';
        return (
          <GoldFrame gold key={img} style={{ left: RF.xs[i], top: RF.top, width: RF.w, height: RF.h, opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
            <Shot name={img} dur={dur} zoom={[1.0, 1.07]} pos={pos} style={{ inset: 0 }} {...(wu ? { patches: WUSHENG_PATCHES, box: [RF.w, RF.h], img: [1366, 2048] } : {})} />
            <Cap gold>{label}</Cap>
          </GoldFrame>
        );
      })}
    </Scene>
  );
};

/* 4. 扮仙：福祿壽三個金框並排。
   三張照片拍攝距離不同，人物大小差很多，所以各自放大縮小，讓三位的臉一樣大、眼睛在同一條線上。
   以紅衣的福仙為準：fx、fy 是臉中央（兩眼連線的中點）在原圖的位置（原圖以寬 1500 為準），
   z 是相對福仙要放大的倍數（臉寬 280 ÷ 該張臉寬）。 */
const XF = { w: 260, h: 347, top: 66, gap: 30, left: 384 };
const BASE_K = 0.185;                // 福仙的縮放：原圖 1 單位 = 0.185 像素
const EYE = [XF.w / 2, 105];         // 框內臉中央的目標位置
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
  const t = fade(f, 4, 26);
  return (
    <Scene><Glow />
      <div style={{ position: 'absolute', left: 64, top: 128, width: 290, opacity: t, transform: `translateX(${(1 - t) * -30}px)` }}>
        <div style={{ fontSize: 34, fontWeight: 500, letterSpacing: '0.16em', lineHeight: 1.6 }}>正戲開演前，<br />先演一段扮仙，<br />祝福神明</div>
        <div style={{ width: interpolate(f, [14, 40], [0, 90], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.85, marginTop: 14 }} />
      </div>
      {XIAN.map(([img, ch, fx, fy, z], i) => {
        const p = fade(f, 8 + i * 9, 32 + i * 9);
        return (
          <GoldFrame key={img} style={{ left: XF.left + i * (XF.w + XF.gap), top: XF.top, width: XF.w, height: XF.h, opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
            <Equal name={img} fx={fx} fy={fy} z={z} dur={s(4)} />
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 90, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(20,5,8,0.9))' }} />
            <div style={{ position: 'absolute', bottom: 6, left: 0, right: 0, textAlign: 'center', fontSize: 48, fontWeight: 700, lineHeight: 1, color: CREAM, textShadow: '0 3px 14px rgba(0,0,0,0.7)' }}>{ch}仙</div>
          </GoldFrame>
        );
      })}
    </Scene>
  );
};

/* 5. 快切：戲服、胡撇仔、後台、戲神，四張 2:3 的直式照片依序跳出，剛好排滿 1280 寬 */
const CUTS = [
  ['emperor-1.jpg', '戲服', '50% 20%'],
  ['huxipai-2.jpg', '胡撇仔', '50% 20%'],
  ['backstage.jpg', '後台', '50% 30%'],
  ['xishen-opera-1.jpg', '戲神', '50% 20%'],
];
const Panel = ({ img, label, pos, i }) => {
  const f = useCurrentFrame();
  const flash = interpolate(f, [0, 5], [0.6, 0], clamp);
  return (
    <div style={{ position: 'absolute', left: i * 320, top: 0, width: 320, height: 480, overflow: 'hidden', fontFamily, color: CREAM }}>
      <Shot name={img} dur={s(2)} zoom={[1.0, 1.07]} pos={pos} style={{ inset: 0 }} />
      <Shade />
      <AbsoluteFill style={{ background: `rgba(255,246,222,${flash})` }} />
      <div style={{ position: 'absolute', left: 20, bottom: 24, fontSize: 36, fontWeight: 500, letterSpacing: '0.3em', textShadow: '0 3px 14px rgba(0,0,0,0.8)' }}>{label}</div>
    </div>
  );
};
const Montage = () => (
  <AbsoluteFill style={{ background: INK }}>
    {CUTS.map(([img, label, pos], i) => (
      <Sequence key={img} from={i * s(0.5)} durationInFrames={s(2.5) - i * s(0.5)}><Panel img={img} label={label} pos={pos} i={i} /></Sequence>
    ))}
    {[1, 2, 3].map((i) => <div key={i} style={{ position: 'absolute', left: i * 320 - 1, top: 0, bottom: 0, width: 2, background: INK }} />)}
  </AbsoluteFill>
);

/* 6. 六個人的合照：置中的金框（約 16:9，人臉和上半身都在框裡），不放文字 */
const Group = () => {
  const f = useCurrentFrame();
  const p = fade(f, 6, 28);
  return (
    <Scene><Glow />
      <GoldFrame style={{ left: 190, top: 30, width: 900, height: 420, opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
        <Shot name="xishen-opera-group.jpg" dur={s(3)} zoom={[1.0, 1.06]} pos="50% 22%" style={{ inset: 0 }} />
      </GoldFrame>
    </Scene>
  );
};

/* 7. 結尾：黑底，標語淡入 */
const End = () => {
  const f = useCurrentFrame();
  const a = fade(f, 6, 30);
  return (
    <Scene fadeIn={14}>
      <AbsoluteFill style={{ background: INK }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ opacity: a, transform: `translateY(${(1 - a) * 12}px)`, fontSize: 60, fontWeight: 400, letterSpacing: '0.34em', paddingLeft: '0.34em' }}>一起認識歌仔戲</div>
        <div style={{ width: interpolate(f, [14, 46], [0, 340], { ...clamp, easing: ease }), height: 2, background: CREAM, opacity: 0.8, margin: '18px 0 16px' }} />
        <div style={{ opacity: fade(f, 24, 44), fontSize: 20, fontWeight: 400, letterSpacing: '0.6em', paddingLeft: '0.6em' }}>歌仔戲小百科</div>
      </AbsoluteFill>
    </Scene>
  );
};

export const Intro = () => (
  <AbsoluteFill style={{ background: INK }}>
    <Sequence from={s(T.title[0])} durationInFrames={s(T.title[1] - T.title[0])}><Title /></Sequence>
    <Sequence from={s(T.origin[0])} durationInFrames={s(T.origin[1] - T.origin[0])}><Origin /></Sequence>
    {ROLES.map((r, i) => (
      <Sequence key={r.ch} from={s(T.roles[0] + i * 2.8)} durationInFrames={s(2.8) + OVERLAP}><Role {...r} dur={s(2.8) + OVERLAP} /></Sequence>
    ))}
    <Sequence from={s(T.xianxi[0])} durationInFrames={s(T.xianxi[1] - T.xianxi[0]) + OVERLAP}><Xianxi /></Sequence>
    <Sequence from={s(T.montage[0])} durationInFrames={s(T.montage[1] - T.montage[0])}><Montage /></Sequence>
    <Sequence from={s(T.group[0])} durationInFrames={s(T.group[1] - T.group[0]) + OVERLAP}><Group /></Sequence>
    <Sequence from={s(T.end[0])} durationInFrames={s(T.end[1] - T.end[0])}><End /></Sequence>
    <Finish />
  </AbsoluteFill>
);
