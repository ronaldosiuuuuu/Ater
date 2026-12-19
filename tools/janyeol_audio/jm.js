/* ───── 잔열 음악 · 소리 장치(이야기 전체) ─────
   주제 셋(JYM · 모두 라 단조 / 라장조): 화로 forge(A3–C4–E4 · D4–C4 · 쉼 · A3–G3–A3 · 뜯는 줄 + 낮은 종 + 바닥음 A2) ·
   용병단 comp(E4–E4–G4–A4 · G4–E4–D4 · E4–A3 · 북 둘 · 단원마다 악기 하나: 요르 = 피리 jmPipe · 미라 = 북 jmFrame · 도른 = 낮은 현 jmBow · 페이 = 높은 종 jmBell · 단장 = 모두의 화음 · 이벨 = 망치의 쇠종 jmIron) ·
   절망 desp(C2 바닥 + B5 · C6 반음 부딪힘 · 낮은 쇠 울림. 마디 안 몇 박이 통째로 빈다: 고정 표 JYM.desp.gap). 겹치는 자리(jyFlame · jyFinal의 북극성 · jyCredits)에서는
   화로와 용병단이 라장조로 맞물린다(JYM.ns: 용병단이 쉬는 마디에 화로가, 화로가 쉬는 마디에 용병단이 노래한다).
   곡은 TRK의 한 칸에 마디 그리기 bar(t,n,bt,a)를 단다(n = 곡 안의 마디 · a = 튼 뒤로 센 마디 · len 마디 수). 곡 안의 소리는 겹(layer)마다 따로 모인다:
     bgmLayer(겹,크기 0~1.5,초) · bgmLayers({겹:크기},초) 또는 bgmLayers([겹…],[크기…],초): 곡을 다시 틀지 않고 겹을 더하거나 뺀다(곡의 lay = 처음 크기 · grp = 겹을 묶는 겹)
     bgmPlayL(곡,{겹:크기}): 처음 크기를 정해 튼다(같은 곡이면 겹만 옮긴다) · bgmTempo(bpm): 다음 마디부터 빠르기 · bgmPan(-1~1,초): 곡 전체 소리 자리(기도가 들리는 쪽) ·
     bgmTone(Hz,초): 곡을 먹먹하게(멀리서 들림 · 22000 = 그대로) · bgmCut(초,효과음도,늦춤): 칼로 자르듯 끊었다가 돌아온다(균열 · 「모든 소리가 비었다」) ·
     sndEar(왼쪽 크기 0~1,초): 음악 버스의 왼쪽 채널(왼쪽 귀를 잃은 뒤 0.2 · 되돌리기 1). 곡의 ear = 그 곡만 왼쪽 크기(jyFei = 0).
   악기: jmPipe 피리 · jmBell 종 · jmBox 오르골 · jmPluck 뜯는 줄 · jmBow 활 현 · jmIron 쇠종(망치 · 절망의 쇠 울림) · jmPad 따뜻한 화음 · jmStr 현 화음 · jmChoir 목소리(모음) · jmSub 낮은 울림 · jmGlass 맞울림 ·
   jmFrame 틀북 · jmKick · jmHeart 심장 · jmShk · jmCrunch 눈 밟는 박 · jmBreath 코 고는 숨 · jmWind 바람 · jmBand 잡음 띠 · jmCrackle 화로.
   잡음은 LCG 버퍼(jmNb), 흔들림은 정수 해시 jh: Math.random을 부르지 않는다. */
const jh=(a,b)=>{ let z=(Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x632be5ab,0xc2b2ae35))>>>0; z^=z>>>15; z=Math.imul(z,0x27d4eb2d)>>>0; z^=z>>>13; return (z>>>0)/4294967296; };
let jmNbB=null;
function jmNb(){ if(jmNbB&&jmNbB.sampleRate===AC.sampleRate) return jmNbB; const R=AC.sampleRate,n=R*2,b=AC.createBuffer(1,n,R),a=b.getChannelData(0); let z=77031; for(let i=0;i<n;i++){ z=(z*1664525+1013904223)>>>0; a[i]=z/2147483648-1; } return jmNbB=b; }
function jmNs(t,d,off){ const s=AC.createBufferSource(); s.buffer=jmNb(); s.loop=true; s.start(t,(off||0)%1.9); s.stop(t+d+.05); return s; }
function jmEnv(g,t,v,a,h,r){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+a); if(h>0) g.gain.setValueAtTime(v,t+a+h); g.gain.exponentialRampToValueAtTime(0.0001,t+a+Math.max(0,h)+r); return t+a+Math.max(0,h)+r; }
function jmOsc(ty,f,t,end,dst,det){ const o=AC.createOscillator(); o.type=ty; o.frequency.setValueAtTime(f,t); if(det) o.detune.value=det; o.connect(dst); o.start(t); o.stop(end+.05); return o; }
function jmNf(dst,t,d,v,ft,f,q,off){ const s=jmNs(t,d,off),fl=AC.createBiquadFilter(),g=AC.createGain(); fl.type=ft; fl.frequency.value=f; fl.Q.value=q||1; s.connect(fl); fl.connect(g); g.connect(dst); return [g,fl]; }
/* 피리(요르): 사인 + 숨소리, 늦게 걸리는 떨림 */
function jmPipe(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(),lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=Math.min(6000,f*5); lp.connect(g); g.connect(dst);
  const end=jmEnv(g,t,v,.05,Math.max(0,d-.12),.18),o=jmOsc('sine',f,t,end,lp),o2=AC.createOscillator(),g2=AC.createGain(); o2.type='triangle'; o2.frequency.value=f*2; g2.gain.value=.12; o2.connect(g2); g2.connect(lp); o2.start(t); o2.stop(end+.05);
  if(d>.35){ const l=AC.createOscillator(),lg=AC.createGain(); l.frequency.value=5.1; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(f*.007,t+Math.min(d,.6)); l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency); l.start(t); l.stop(end+.05); }
  const [ng]=jmNf(dst,t,.14,0,'bandpass',f*2.2,1.5,jh(m,t*7)*1.5); jmEnv(ng,t,v*.35,.01,0,.12); }
/* 종(페이): 어긋난 FM 배음, 길게 남는다 */
function jmBell(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(); g.connect(dst); const L=Math.max(1.4,d+.6),end=jmEnv(g,t,v,.003,0,L),o=jmOsc('sine',f,t,end,g),mo=AC.createOscillator(),mg=AC.createGain(); mo.frequency.value=f*3.5; mg.gain.setValueAtTime(f*1.6,t); mg.gain.exponentialRampToValueAtTime(f*.03,t+L*.7); mo.connect(mg); mg.connect(o.frequency); mo.start(t); mo.stop(end+.05);
  const g2=AC.createGain(); g2.connect(dst); jmEnv(g2,t,v*.3,.002,0,L*.5); jmOsc('sine',f*2.76,t,t+L*.5,g2); }
/* 쇠종(이벨의 망치 · 절망의 쇠 울림): 1.41배 FM, 둔탁하게 시작해 오래 운다 */
function jmIron(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(),lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(Math.min(7000,f*9),t); lp.frequency.exponentialRampToValueAtTime(Math.max(200,f*2),t+Math.max(.8,d)); lp.connect(g); g.connect(dst);
  const L=Math.max(1.2,d+.8),end=jmEnv(g,t,v,.002,0,L),o=jmOsc('sine',f,t,end,lp),mo=AC.createOscillator(),mg=AC.createGain(); mo.frequency.value=f*1.414; mg.gain.setValueAtTime(f*2.4,t); mg.gain.exponentialRampToValueAtTime(f*.1,t+L*.6); mo.connect(mg); mg.connect(o.frequency); mo.start(t); mo.stop(end+.05);
  const [ng]=jmNf(dst,t,.03,0,'bandpass',f*4,2,jh(m,t*3)); jmEnv(ng,t,v*.5,.001,0,.025); }
function jmBox(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(); g.connect(dst); const end=jmEnv(g,t,v,.002,0,Math.max(.9,Math.min(2,d+.5))); jmOsc('sine',f,t,end,g); const g2=AC.createGain(); g2.connect(dst); jmEnv(g2,t,v*.22,.001,0,.25); jmOsc('sine',f*4,t,t+.26,g2); const g3=AC.createGain(); g3.connect(dst); jmEnv(g3,t,v*.12,.001,0,.5); jmOsc('triangle',f*2,t,t+.5,g3); }
/* 뜯는 줄(울란 · 화로의 주제) */
function jmPluck(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(),fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.Q.value=1.6; fl.frequency.setValueAtTime(Math.min(8000,f*7),t); fl.frequency.exponentialRampToValueAtTime(Math.max(120,f*1.3),t+.3); fl.connect(g); g.connect(dst);
  const end=jmEnv(g,t,v,.003,0,Math.min(1.4,d+.35)); jmOsc('sawtooth',f,t,end,fl); jmOsc('triangle',f*.5,t,end,fl); }
/* 활 현(도른): 두 겹 톱니, 천천히 올라온다 */
function jmBow(dst,m,t,d,v,att){ const f=mf(m),g=AC.createGain(),fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.Q.value=.8; fl.frequency.setValueAtTime(Math.min(2600,f*3),t); fl.frequency.linearRampToValueAtTime(Math.min(3200,f*4.5),t+Math.min(d,.8)); fl.connect(g); g.connect(dst);
  const a=att||.09,end=jmEnv(g,t,v,a,Math.max(0,d-a-.05),.25),o1=jmOsc('sawtooth',f,t,end,fl,-6),o2=jmOsc('sawtooth',f,t,end,fl,6);
  if(d>.5){ const l=AC.createOscillator(),lg=AC.createGain(); l.frequency.value=4.8; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(f*.004,t+.5); l.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency); l.start(t); l.stop(end+.05); } }
function jmBowA(a){ return (d,m,t,dd,v)=>jmBow(d,m,t,dd,v,a); }
function jmPad(dst,ch,t,d,v){ for(const m of ch){ const g=AC.createGain(); g.connect(dst); const end=jmEnv(g,t,v,.6,Math.max(0,d-.6),.8); jmOsc('triangle',mf(m),t,end,g); const g2=AC.createGain(); g2.gain.value=.45; g2.connect(g); jmOsc('sine',mf(m+12)*1.002,t,end,g2); } }
function jmStr(dst,ch,t,d,v){ const fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.Q.value=.6; fl.frequency.setValueAtTime(800,t); fl.frequency.linearRampToValueAtTime(1500,t+d*.5); fl.frequency.linearRampToValueAtTime(900,t+d); fl.connect(dst);
  for(const m of ch) for(const dt of [-9,9]){ const g=AC.createGain(); g.connect(fl); const end=jmEnv(g,t,v,.5,Math.max(0,d-.5),.6); jmOsc('sawtooth',mf(m),t,end,g,dt); } }
/* 목소리: 톱니 두 겹 → 모음 포먼트 셋 */
const JMV={a:[730,1090,2440],o:[500,850,2500],u:[330,700,2400],e:[530,1840,2480],m:[280,900,2200],i:[300,2200,2950]};
function jmChoir(dst,m,t,d,v,vw,det){ const f=mf(m),g=AC.createGain(); g.connect(dst); const F=JMV[vw]||JMV.o,end=jmEnv(g,t,v,.07,Math.max(0,d-.1),.2),src=AC.createGain();
  const o1=jmOsc('sawtooth',f,t,end,src,(det||0)-4),o2=jmOsc('sawtooth',f,t,end,src,(det||0)+5),l=AC.createOscillator(),lg=AC.createGain(); l.frequency.value=5.4; lg.gain.value=f*.006; l.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency); l.start(t); l.stop(end+.05);
  F.forEach((x,i)=>{ const b=AC.createBiquadFilter(),bg=AC.createGain(); b.type='bandpass'; b.frequency.value=x; b.Q.value=i?9:6; bg.gain.value=[1,.55,.22][i]; src.connect(b); b.connect(bg); bg.connect(g); }); }
function jmSub(dst,m,t,d,v){ const g=AC.createGain(); g.connect(dst); const a=Math.min(1,d*.3),end=jmEnv(g,t,v,a,Math.max(0,d-a),Math.min(1.5,d*.4)); jmOsc('sine',mf(m),t,end,g); const g2=AC.createGain(); g2.gain.value=.25; g2.connect(g); jmOsc('triangle',mf(m+12),t,end,g2); }
function jmGlass(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(); g.connect(dst); const end=jmEnv(g,t,v,Math.min(.8,d*.3),Math.max(0,d*.4),Math.min(1.5,d*.4)); jmOsc('sine',f,t,end,g); jmOsc('sine',f+4.3,t,end,g); }
function jmFrame(dst,t,v,p){ p=p||1; const g=AC.createGain(); g.connect(dst); jmEnv(g,t,v,.002,0,.32); const o=jmOsc('sine',170*p,t,t+.34,g); o.frequency.exponentialRampToValueAtTime(82*p,t+.14); const [ng]=jmNf(dst,t,.09,0,'bandpass',900*p,.9,jh(t*100,p*9)); jmEnv(ng,t,v*.45,.001,0,.08); }
function jmKick(dst,t,v,f0){ const g=AC.createGain(); g.connect(dst); jmEnv(g,t,v,.002,0,.26); const o=jmOsc('sine',f0||115,t,t+.28,g); o.frequency.exponentialRampToValueAtTime(40,t+.13); }
function jmHeart(dst,t,v){ for(const [dt,k] of [[0,1],[.24,.62]]){ const g=AC.createGain(),fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.frequency.value=160; fl.connect(g); g.connect(dst); jmEnv(g,t+dt,v*k,.012,0,.22); jmOsc('sine',68,t+dt,t+dt+.26,fl).frequency.exponentialRampToValueAtTime(42,t+dt+.18); jmOsc('triangle',60,t+dt,t+dt+.24,fl).frequency.exponentialRampToValueAtTime(40,t+dt+.18); } }
function jmShk(dst,t,v){ const [g]=jmNf(dst,t,.07,0,'highpass',6500,.7,jh(t*31,3)); jmEnv(g,t,v,.008,0,.05); }
function jmCrunch(dst,t,v,k){ const [g,f]=jmNf(dst,t,.12,0,'bandpass',k?1500:1250,1.2,jh(t*13,k)); f.frequency.exponentialRampToValueAtTime(700,t+.1); jmEnv(g,t,v,.004,0,.09); const [g2]=jmNf(dst,t+.02,.06,0,'bandpass',3600,2.5,jh(t*17,k+2)); jmEnv(g2,t+.02,v*.6,.003,0,.05); }
/* 코 고는 숨(도른): 들숨은 0.9초 동안 걸걸하게 오르고, 날숨은 길게 빠진다 */
function jmBreath(dst,t,v,out){ const d=out?1.3:.9,[g,f]=jmNf(dst,t,d,0,'bandpass',out?420:260,out?1.2:3,jh(t*7,out?1:0)); f.frequency.linearRampToValueAtTime(out?220:520,t+d); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v,t+d*(out?.25:.85)); g.gain.linearRampToValueAtTime(0.0001,t+d);
  if(!out){ const o=AC.createGain(),lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=300; lp.connect(o); o.gain.setValueAtTime(0,t); o.gain.linearRampToValueAtTime(v*.5,t+d*.85); o.gain.linearRampToValueAtTime(0,t+d); o.connect(dst); jmOsc('sawtooth',38,t,t+d,lp); } }
/* 바람 바닥: 고리 잡음을 거르개 자리를 천천히 옮기며 한 마디(+겹침)를 깐다 */
function jmWind(dst,t,d,v,sd,hi){ const s=jmNs(t,d+.9,jh(sd,1)*1.8),bp=AC.createBiquadFilter(),g=AC.createGain(); bp.type='bandpass'; bp.Q.value=.9; s.connect(bp); bp.connect(g); g.connect(dst);
  const base=hi||520; bp.frequency.setValueAtTime(base*(.7+jh(sd,2)*.6),t); for(let i=1;i<=4;i++) bp.frequency.linearRampToValueAtTime(base*(.55+jh(sd,i+3)*1.3),t+d*i/4);
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v*(.6+jh(sd,9)*.4),t+.9); g.gain.linearRampToValueAtTime(v*(.5+jh(sd,10)*.7),t+d*.55); g.gain.linearRampToValueAtTime(v*(.6+jh(sd+1,9)*.4),t+d); g.gain.linearRampToValueAtTime(0.0001,t+d+.9);
  const s2=jmNs(t,d+.9,jh(sd,11)*1.8),b2=AC.createBiquadFilter(),g2=AC.createGain(); b2.type='bandpass'; b2.Q.value=7; b2.frequency.setValueAtTime(base*1.8,t); b2.frequency.linearRampToValueAtTime(base*(1.5+jh(sd,12)),t+d*.5); b2.frequency.linearRampToValueAtTime(base*1.8,t+d+.9); s2.connect(b2); b2.connect(g2); g2.connect(dst);
  g2.gain.setValueAtTime(0.0001,t); g2.gain.linearRampToValueAtTime(v*.25*jh(sd,13),t+d*.5); g2.gain.linearRampToValueAtTime(0.0001,t+d+.9); }
/* 잡음 띠: 좁은 거르개를 한 마디 동안 쓸어 간다(절망 · 문 앞 전투의 바람 가르기) */
function jmBand(dst,t,d,v,f0,f1,q){ const [g,f]=jmNf(dst,t,d,0,'bandpass',f0,q||6,jh(t*11,f0|0)); f.frequency.exponentialRampToValueAtTime(f1,t+d); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v,t+d*.6); g.gain.linearRampToValueAtTime(0.0001,t+d); }
function jmCrackle(dst,t,d,v,sd,k){ const s=jmNs(t,d+.6,jh(sd,5)*1.8),lp=AC.createBiquadFilter(),g=AC.createGain(); lp.type='lowpass'; lp.frequency.value=260; s.connect(lp); lp.connect(g); g.connect(dst);
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v*.9,t+.5); g.gain.linearRampToValueAtTime(v*(.6+jh(sd,6)*.5),t+d*.5); g.gain.linearRampToValueAtTime(0.0001,t+d+.6);
  for(let i=0;i<(k||6);i++){ const tt=t+jh(sd,20+i)*d,[cg]=jmNf(dst,tt,.03,0,'bandpass',1800+jh(sd,60+i)*4200,2.5,jh(sd,40+i)*1.8); jmEnv(cg,tt,v*(1.2+jh(sd,80+i)*2.2),.0008,0,.012+jh(sd,90+i)*.02); } }
/* 겹 · 곡의 길: 겹 → (묶음 겹) → 박 잘림 k → 먹먹함 lp → 소리 자리 pn → (곡의 왼쪽 크기 ear) → 곡 크기 vol → bgm.g */
function jmLR(src,l){ src.channelCountMode='explicit'; src.channelCount=2; src.channelInterpretation='speakers'; const sp=AC.createChannelSplitter(2),mg=AC.createChannelMerger(2),gl=AC.createGain(),gr=AC.createGain(); gl.gain.value=l; src.connect(sp); sp.connect(gl,0); sp.connect(gr,1); gl.connect(mg,0,0); gr.connect(mg,0,1); return [mg,gl]; }
function jmK(){ if(!bgm.k){ const k=AC.createGain(),lp=AC.createBiquadFilter(),o=AC.createGain(); k.gain.value=1; lp.type='lowpass'; lp.frequency.value=BG.lp||22000; lp.Q.value=.5; o.gain.value=BG.vol||1; k.connect(lp); let x=lp;
    if(typeof AC.createStereoPanner==='function'){ const pn=AC.createStereoPanner(); pn.pan.value=bgm.pan0||0; x.connect(pn); x=pn; bgm.pn=pn; }
    if(BG.ear!=null){ x=jmLR(x,BG.ear)[0]; } x.connect(o); o.connect(bgm.g); bgm.k=k; bgm.lp=lp; } return bgm.k; }
function jmLv(k){ const b=bgm; if(b&&b.lv&&k in b.lv) return b.lv[k]; return (BG.lay&&k in BG.lay)?BG.lay[k]:1; }
function jmOn(k){ if(jmLv(k)<=.01) return false; const p=BG.grp&&BG.grp[k]; return !p||jmLv(p)>.01; }
function jmL(k){ const b=bgm; if(!b.L) b.L={}; if(b.L[k]) return b.L[k]; const g=AC.createGain(); g.gain.value=jmLv(k); let out=g;
  if(BG.pan&&BG.pan[k]&&typeof AC.createStereoPanner==='function'){ const p=AC.createStereoPanner(); p.pan.value=BG.pan[k]; g.connect(p); out=p; } out.connect(BG.grp&&BG.grp[k]?jmL(BG.grp[k]):jmK()); return b.L[k]=g; }
/* 박 잘림: t부터 d초 동안 곡을 비운다(앞뒤 4ms만 깎는다). 곡의 gapfx가 1이면 효과음 버스도 함께 */
function jmChop(t,d){ const gs=[jmK().gain]; if(BG.gapfx&&SB) gs.push(SB.fx.gain); for(const g of gs){ g.setValueAtTime(1,t); g.linearRampToValueAtTime(0,t+.004); g.setValueAtTime(0,t+Math.max(.01,d-.004)); g.linearRampToValueAtTime(1,t+d); } }
function jmGaps(t,i,bt,on){ if(!on) return; for(const b of JYM.desp.gap[i%8]) jmChop(t+b*bt,bt*(b%1?.5:1)); }
function jmMel(dst,fn,mel,t,bt,v,tr,dk){ if(!mel) return; for(const [b,m,d] of mel) fn(dst,m+(tr||0),t+b*bt,d*bt*(dk||.92),v); }
function jmBar(t,n){ BG.bar(t,n,60/(bgm.bpm||BG.bpm),bgm.bar|0); }
function bgmLayer(k,lv,sec){ if(!bgm||!AC||!BG.bar) return false; try{ lv=Math.max(0,Math.min(1.5,+lv||0)); if(!bgm.lv) bgm.lv={}; bgm.lv[k]=lv; const g=jmL(k).gain,t=AC.currentTime,s=Math.max(.02,sec==null?1:+sec||0); g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(lv,t+s); return true; }catch(x){ return false; } }
function bgmLayers(o,v,sec){ let r=false; if(Array.isArray(o)){ o.forEach((k,i)=>{ r=bgmLayer(k,Array.isArray(v)?v[i]:v,sec)||r; }); return r; } for(const k in o) r=bgmLayer(k,o[k],v)||r; return r; }
function bgmPlayL(id,o){ if(!TRK[id]) return; const same=bgm&&bgmCur===id; if(!same) bgmPlay(id); if(!bgm) return; if(same){ bgmLayers(o||{},1.5); return; } bgm.lv=Object.assign({},o||{}); if(bgm.L) for(const k in bgm.L) bgm.L[k].gain.setValueAtTime(jmLv(k),AC.currentTime); }
function bgmTempo(bpm){ if(bgm&&BG.bar) bgm.bpm=Math.max(30,Math.min(200,+bpm||BG.bpm)); }
function bgmPan(p,sec){ if(!bgm||!AC||!BG.bar) return; try{ p=Math.max(-1,Math.min(1,+p||0)); bgm.pan0=p; jmK(); if(!bgm.pn) return; const a=bgm.pn.pan,t=AC.currentTime; a.cancelScheduledValues(t); a.setValueAtTime(a.value,t); a.linearRampToValueAtTime(p,t+Math.max(.02,sec==null?.5:+sec||0)); }catch(x){} }
function bgmTone(hz,sec){ if(!bgm||!AC||!BG.bar) return; try{ jmK(); const a=bgm.lp.frequency,t=AC.currentTime; a.cancelScheduledValues(t); a.setValueAtTime(a.value,t); a.exponentialRampToValueAtTime(Math.max(80,Math.min(22000,+hz||22000)),t+Math.max(.02,sec==null?.8:+sec||0)); }catch(x){} }
function bgmCut(sec,fx,dl){ if(!AC||!SB) return; try{ const t=AC.currentTime+Math.max(0,+dl||0),s=Math.max(.05,+sec||.6); for(const g of fx?[SB.mu.gain,SB.fx.gain]:[SB.mu.gain]){ g.cancelScheduledValues(AC.currentTime); g.setValueAtTime(1,t); g.linearRampToValueAtTime(0,t+.005); g.setValueAtTime(0,t+s); g.linearRampToValueAtTime(1,t+s+.06); } }catch(x){} }
function sndEar(l,sec){ if(!AC) return; const b=SB||sndBus(); if(!b) return; try{ if(!b.earL){ b.mu.disconnect(); const [m,gl]=jmLR(b.mu,1); m.connect(b.C); b.earL=gl; } const g=b.earL.gain,t=AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(Math.max(0,Math.min(1,l==null?1:+l)),t+Math.max(.02,sec==null?.4:+sec||0)); }catch(x){} }
/* 주제 표. 화음은 세 음(미디 번호), 가락은 [박, 음, 길이]. jmMaj = 라장조로 데운다(C → C# · F → F# · G → G#) */
const jmMaj=m=>{ const p=((m%12)+12)%12; return m+(p===0||p===5||p===7?1:0); };
const jmMajM=mel=>mel.map(([b,m,d])=>[b,jmMaj(m),d]);
const JYM={
 /* 화로: Am | Dm | F(가락 쉼 · 줄이 대답 ans) | Am | Am | Dm | E | Am */
 forge:{ch:[[45,48,52],[50,53,57],[41,45,48],[45,48,52],[45,48,52],[50,53,57],[40,44,47],[45,48,52]],
  mel:[[[0,57,1],[1,60,1],[2,64,2]],[[0,62,1.5],[1.5,60,2.5]],[],[[0,57,1],[1,55,1],[2,57,2]],[[0,57,1],[1,60,1],[2,64,1],[3,67,1]],[[0,65,1.5],[1.5,64,.5],[2,62,2]],[[0,64,1],[1,62,1],[2,59,2]],[[0,57,4]]],
  ans:[[2,72],[2.5,69],[3,65],[3.5,64]]},
 /* 용병단: Am | G | Am | E(가락 쉼 · 북 둘) | Am | F | G | E */
 comp:{ch:[[45,48,52],[43,47,50],[45,48,52],[40,44,47],[45,48,52],[41,45,48],[43,47,50],[40,44,47]],
  mel:[[[0,64,1],[1,64,.5],[1.5,67,.5],[2,69,2]],[[0,67,1],[1,64,1],[2,62,2]],[[0,64,2],[2,57,2]],[],[[0,64,1],[1,64,.5],[1.5,67,.5],[2,69,1],[3,72,1]],[[0,72,1],[1,69,1],[2,65,2]],[[0,67,1],[1,71,1],[2,74,1],[3,71,1]],[[0,68,2],[2,64,1],[3,59,1]]]},
 /* 절망: C2 바닥 · B5 / C6. 낮은 쇠 울림 가락(네 마디) · 비는 박(여덟 마디 고정 표: 박 자리, .5 자리는 반 박만) */
 desp:{ch:[[48,51,55],[49,53,56],[48,51,55],[47,50,53]],
  mel:[[[0,48,2],[2,49,2]],[[0,53,1.5],[1.5,49,.5],[2,48,2]],[[0,46,2],[2,49,1],[3,53,1]],[[0,54,3],[3,48,1]]],
  gap:[[],[3],[1.5],[2,3],[],[1,3],[.5,2.5],[2,3]]},
 /* 겹침(라장조): A | D | F#m | A | A | D | E | A. 용병단 가락은 화로가 쉬는 셋째 마디에 노래하고 넷째 마디를 화로에 비켜 준다 */
 ns:{ch:[[45,49,52],[50,54,57],[42,45,49],[45,49,52],[45,49,52],[50,54,57],[40,44,47],[45,49,52]],
  comp:[[[0,64,1],[1,64,.5],[1.5,68,.5],[2,69,2]],[[0,66,1],[1,64,1],[2,62,2]],[[0,64,2],[2,61,2]],[],[[0,64,1],[1,64,.5],[1.5,68,.5],[2,69,1],[3,73,1]],[[0,74,1],[1,69,1],[2,66,2]],[[0,68,1],[1,71,1],[2,76,1],[3,71,1]],[[0,73,2],[2,69,2]]]},
 /* 최종전(균열이 이기는 동안): 화로의 화음(일곱째 마디는 E5)에 용병단 가락을 얹는다 */
 fin:{ch:[[45,48,52],[50,53,57],[41,45,48],[45,48,52],[45,48,52],[50,53,57],[40,47,52],[45,48,52]],
  comp:[[[0,64,1],[1,64,.5],[1.5,67,.5],[2,69,2]],[[0,67,1],[1,64,1],[2,62,2]],[[0,64,2],[2,57,2]],[],[[0,64,1],[1,64,.5],[1.5,67,.5],[2,69,1],[3,72,1]],[[0,72,1],[1,69,1],[2,65,2]],[[0,67,1],[1,71,1],[2,74,1],[3,71,1]],[[0,64,2],[2,57,2]]]},
 star:88   /* 북극성의 음(E6): jyStar · jyCall · 최종전의 별 */
};
JYM.forge.maj=JYM.forge.mel.map(jmMajM);
const jmT=(c,o)=>c.map(m=>m+o);
/* 용병단 한 마디(단원 곡 · 크레디트): o.lead 'pipe' | 'drum' | 'bow' | 'bell' · ch · mel · hi(둘째 바퀴) · v · acc(미라: 세 박마다 창 강세, a = 마디 번호) */
function jmCompBar(t,i,bt,o,a){ const c=o.ch[i],v=o.v||1,hi=o.hi,B=jmL('band'),D=jmL('drum');
  jmStr(B,c,t,bt*4,.012*v);
  for(let k=0;k<8;k++){ const m=c[0]-12+((k===3||k===7)?7:0); (o.lead==='bow'?jmBow:jmPluck)(B,m,t+k*bt*.5,bt*.42,(k%2?.05:.07)*v); }
  { const N=o.lead==='bell'?16:8,pat=[0,1,2,1,2,1,0,2]; for(let k=0;k<N;k++) (o.lead==='bell'?jmBell:jmPluck)(B,c[pat[k%8]]+24+(k%8===6?12:0),t+k*bt*4/N,bt*.3,(o.lead==='bell'?.014:.02)*(k%2?.7:1)*v); }
  { const hv=o.lead==='drum'?1.4:1; if(o.acc){ for(let k=0;k<4;k++){ const g=((a|0)*4+k)%3===0; jmFrame(D,t+k*bt,(g?.2:.09)*v,g?.8:1.1); if(g) jmBand(D,t+k*bt,.22,.05*v,700,2600,2); } jmKick(D,t,.16*v); }
    else { jmKick(D,t,.2*v*hv); jmKick(D,t+2*bt,.16*v*hv); jmFrame(D,t+bt,.13*v*hv,1); jmFrame(D,t+3*bt,.13*v*hv,1); }
    for(let k=0;k<8;k++) jmShk(D,t+(k+.5)*bt*.5,.02*v);
    if(i===3||i===7){ jmFrame(D,t+2*bt,.2*v,.75); jmFrame(D,t+3*bt,.22*v,.7); } }
  const L=o.lead==='drum'?D:jmL('lead'),mel=o.mel[i];
  if(o.lead==='pipe') jmMel(L,jmPipe,mel,t,bt,.075*v,hi?24:12);
  else if(o.lead==='bow') jmMel(L,jmBowA(.05),mel,t,bt,.075*v,hi?0:-12);
  else if(o.lead==='bell') jmMel(L,jmBell,mel,t,bt,.06*v,hi?24:12);
  else { for(const [b,m] of mel) jmFrame(D,t+b*bt,.15*v,.7+(m-57)*.04); jmMel(B,jmBowA(.06),mel,t,bt,.03*v,0); }
  if(o.rift!==false&&jmOn('rift')){ const R=jmL('rift'); if(i===3||i===7) jmGlass(R,83,t,bt*4,.012); if(i===7||(hi&&i===3)) jmChop(t+3*bt,bt*(i===7?1:.5)); } }
/* ── 곡: 잔열 이야기 ── */
TRK.jyForge={name:'화로',vol:1.6,bpm:66,len:16,lay:{base:1,hearth:1,pad:1,mel:1,bell:1},pan:{mel:-.08,bell:.15},st:{rv:.3},bar(t,n,bt,a){ const i=n%8,c=JYM.forge.ch[i],F=JYM.forge;
  jmCrackle(jmL('hearth'),t,bt*4,.028,a,7);
  if(n%2===0) jmSub(jmL('base'),33,t,bt*8.2,.085);
  jmPad(jmL('pad'),jmT(c,12),t,bt*4,.012);
  jmMel(jmL('mel'),jmPluck,F.mel[i],t,bt,.075,0); if(n>=8) jmMel(jmL('mel'),jmBox,F.mel[i],t,bt,.035,12);
  if(i===2) for(const [b,m] of F.ans) jmPluck(jmL('mel'),m-12,t+b*bt,bt*.5,.05);
  if(i%4===0) jmBell(jmL('bell'),45,t,bt*4,.05); }};
TRK.jyStar={name:'북극성',vol:1.3,bpm:50,len:8,lay:{bell:1,glow:1},pan:{bell:.1},st:{rv:.6},bar(t,n,bt){
  jmBell(jmL('bell'),JYM.star,t,bt*4,.05); if(n%2) jmBell(jmL('bell'),81,t+bt*2.5,bt*2,.022); if(n%4===3) jmBell(jmL('bell'),76,t+bt*3.25,bt,.016);
  if(n%2===0){ jmSub(jmL('glow'),33,t,bt*8,.05); jmGlass(jmL('glow'),100,t,bt*8,.005); } }};
TRK.jySnow={name:'노스필 설원',vol:1.5,bpm:88,len:16,lay:{wind:1,step:1,pad:1,mel:1,yor:0,mira:0,dorn:0,fei:0},pan:{yor:-.25,fei:.3,mira:.1,dorn:-.1},st:{rv:.35},bar(t,n,bt,a){ const i=n%8,c=JYM.comp.ch[i],M=JYM.comp.mel[i];
  jmWind(jmL('wind'),t,bt*4,.05,a);
  for(let k=0;k<4;k++) jmCrunch(jmL('step'),t+k*bt,.045,k%2);
  jmPad(jmL('pad'),c,t,bt*4,.01);
  jmMel(jmL('mel'),jmPluck,M,t,bt,.055,0); if(i===3||i===7) jmMel(jmL('mel'),jmPluck,[[2,c[0]+12,1],[3,c[0]+12,1]],t,bt,.03,0);
  if(jmOn('yor')) jmMel(jmL('yor'),jmPipe,M,t,bt,.06,12);
  if(jmOn('mira')){ const D=jmL('mira'); jmFrame(D,t,.14,.8); jmFrame(D,t+2*bt,.1,.9); jmFrame(D,t+3.5*bt,.06,1.1); if(i===3||i===7){ jmFrame(D,t+2*bt,.16,.72); jmFrame(D,t+3*bt,.18,.7); } }
  if(jmOn('dorn')){ const S=jmL('dorn'); jmBow(S,c[0]-12,t,bt*2,.05,.1); jmBow(S,c[0]-12+7,t+2*bt,bt*2,.04,.1); }
  if(jmOn('fei')&&n%4===0){ const B=jmL('fei'); jmBell(B,c[2]+24,t,bt,.03); jmBell(B,c[0]+36,t+bt,bt,.026); } }};
TRK.jyGate={name:'문 앞의 검집',vol:1.15,bpm:112,len:16,lay:{beat:1,band:1},pan:{band:-.05},st:{rv:.2},bar(t,n,bt,a){ const i=n%8,c=JYM.forge.ch[i],F=JYM.forge,B=jmL('band'),D=jmL('beat');
  jmPad(B,jmT(c,12),t,bt*4,.008);
  for(let k=0;k<8;k++) jmPluck(B,c[0]-12+(k%4===3?7:0),t+k*bt*.5,bt*.4,k%2?.04:.055);
  jmMel(B,jmPluck,F.mel[i],t,bt,.06,12); if(n>=8) jmMel(B,jmBox,F.mel[i],t,bt,.03,24);
  if(i===2) for(const [b,m] of F.ans) jmPluck(B,m,t+b*bt,bt*.5,.045);
  jmKick(D,t,.17); jmKick(D,t+1.5*bt,.12); jmKick(D,t+2.5*bt,.12); jmFrame(D,t+bt,.12,1.2); jmFrame(D,t+3*bt,.12,1.2); for(let k=0;k<8;k++) jmShk(D,t+(k+.5)*bt*.5,.022);
  if(i%2===1) jmBand(D,t+2*bt,bt*2,.03,900,4200,4); if(i===7) for(let k=0;k<4;k++) jmFrame(D,t+(3+k*.25)*bt,.07+k*.03,1.4-k*.1); }};
TRK.jyPrayer={name:'기도 소리',vol:1.25,bpm:60,len:8,lay:{pray:1,hum:1},st:{rv:.55},bar(t,n,bt,a){ const P=jmL('pray'),V='aoueoaum';
  for(let v=0;v<5;v++){ const dl=jh(v,7)*.09,dt=(jh(v,3)-.5)*18; for(let k=0;k<7;k++){ const cad=k===6&&n%2===1; jmChoir(P,(cad?43:45)+(v===4?-12:0),t+k*bt*.55+dl,bt*(k===6?1.1:.5),.018,V[(k+n+v)%8],dt); } }
  jmChoir(jmL('hum'),33,t,bt*4.1,.03,'m'); if(n%2===0) jmSub(jmL('hum'),33,t,bt*8,.022); }};
TRK.jyCut={name:'끊김',vol:1.05,bpm:90,len:8,gapfx:1,lay:{drone:1,clash:1,toll:1,band:1},pan:{clash:.15},st:{rv:.08},bar(t,n,bt){ const i=n%4,D=JYM.desp;
  jmSub(jmL('drone'),36,t,bt*4.2,.1); jmBow(jmL('drone'),36,t,bt*4,.02,.4);
  jmGlass(jmL('clash'),83,t,bt*4,.016); jmGlass(jmL('clash'),84,t+bt,bt*3,.016);
  jmMel(jmL('toll'),jmIron,D.mel[i],t,bt,.05,0); jmMel(jmL('toll'),jmBowA(.2),D.mel[i],t,bt,.025,12);
  jmBand(jmL('band'),t,bt*4,.035,1800+i*300,500,8);
  jmGaps(t,n,bt,n>0); }};
/* 단원 넷 · 단장: 용병단의 주제를 그 사람의 악기가 이끈다. 겹 rift = 균열의 손길(넷째 · 여덟째 마디 끝 박을 자른다). 요르는 지금의 jyfight를 쓰고, 피리가 이끄는 판 jyYor도 둔다 */
TRK.jyYor={name:'요르의 피리',vol:1.15,bpm:118,len:16,lay:{band:1,drum:1,lead:1,rift:1},pan:{lead:-.15},st:{rv:.22},bar(t,n,bt,a){ jmCompBar(t,n%8,bt,{lead:'pipe',ch:JYM.comp.ch,mel:JYM.comp.mel,hi:n>=8},a); }};
TRK.jyMira={name:'미라의 북',vol:1.15,bpm:100,len:16,lay:{band:1,drum:1,rift:1},pan:{drum:.05},st:{rv:.18},bar(t,n,bt,a){ jmCompBar(t,n%8,bt,{lead:'drum',ch:JYM.comp.ch,mel:JYM.comp.mel,hi:n>=8,acc:1},a); }};
TRK.jyDorn={name:'도른의 현',vol:1.3,bpm:76,len:16,lay:{str:1,breath:1,rift:1},pan:{breath:-.1},st:{rv:.25},bar(t,n,bt,a){ const i=n%8,c=JYM.comp.ch[i],S=jmL('str'),hi=n>=8;
  jmStr(S,jmT(c,-12),t,bt*4,.014); jmBow(S,c[0]-24,t,bt*4,.06,.3);
  jmMel(S,jmBowA(.12),JYM.comp.mel[i],t,bt,.085,hi?0:-12); if(i===3||i===7){ jmBow(S,c[0]-12,t+2*bt,bt,.07,.05); jmBow(S,c[0]-12,t+3*bt,bt,.08,.05); }
  jmBreath(jmL('breath'),t,.07,0); jmBreath(jmL('breath'),t+2*bt,.05,1);
  if(jmOn('rift')&&(i===7||(hi&&i===3))){ jmGlass(jmL('rift'),83,t,bt*4,.012); jmChop(t+3*bt,bt*(i===7?1:.5)); } }};
TRK.jyFei={name:'페이의 종',vol:1.5,bpm:60,len:8,ear:0,lay:{bell:1},st:{rv:.04},bar(t,n,bt){ const B=jmL('bell'),M=[76,72,69,71,74,69,67,64],Q=[[0,2.6],[1.3],[.4,3.1],[2.2],[0,1.1,3.4],[2.8],[.7],[1.9,3.6]][n%8];
  Q.forEach((b,k)=>jmBell(B,M[(n+k*3)%8]+12,t+b*bt,bt,.045-k*.008)); }};
TRK.jyDanjang={name:'단장',vol:1.4,bpm:72,len:16,lay:{heart:1,yor:0,mira:0,dorn:0,fei:0,chief:0},pan:{yor:-.25,fei:.3,mira:.1,dorn:-.1},st:{rv:.3},bar(t,n,bt){ const i=n%8,c=JYM.comp.ch[i],M=JYM.comp.mel[i];
  jmHeart(jmL('heart'),t,.26); jmHeart(jmL('heart'),t+2*bt,.2);
  if(jmOn('yor')) jmMel(jmL('yor'),jmPipe,M,t,bt,.05,12);
  if(jmOn('mira')){ const D=jmL('mira'); jmFrame(D,t+bt,.11,.85); jmFrame(D,t+3*bt,.11,.85); if(i===3||i===7){ jmFrame(D,t+2*bt,.15,.72); jmFrame(D,t+3*bt,.17,.7); } }
  if(jmOn('dorn')) jmBow(jmL('dorn'),c[0]-12,t,bt*4,.05,.3);
  if(jmOn('fei')) jmBell(jmL('fei'),c[2]+24,t+bt*1.5,bt,.025);
  if(jmOn('chief')){ const C=jmL('chief'); jmStr(C,jmT(c,12),t,bt*4,.011); for(const m of c) jmPluck(C,m+12,t,bt,.025); jmIron(C,c[0],t,bt*2,.03); } }};
TRK.jyFlame={name:'진짜 불꽃',vol:1.3,bpm:72,len:8,lay:{forge:1,company:1,pad:1},pan:{company:-.2,forge:.1},st:{rv:.32},bar(t,n,bt,a){ const i=n%8,c=JYM.ns.ch[i];
  jmStr(jmL('pad'),jmT(c,12),t,bt*4,.012); jmSub(jmL('pad'),c[0]-12,t,bt*4,.06);
  { const F=jmL('forge'); jmMel(F,jmPluck,JYM.forge.maj[i],t,bt,.07,0); jmMel(F,jmBox,JYM.forge.maj[i],t,bt,.03,12); if(i===2) for(const [b,m] of JYM.forge.ans) jmPluck(F,jmMaj(m)-12,t+b*bt,bt*.5,.045); jmCrackle(F,t,bt*4,.02,a,5); }
  { const C=jmL('company'); jmMel(C,jmPipe,JYM.ns.comp[i],t,bt,.055,12); jmFrame(C,t,.1,.8); jmFrame(C,t+2*bt,.08,.85); if(i===3||i===7){ jmFrame(C,t+2*bt,.14,.72); jmFrame(C,t+3*bt,.16,.7); } [0,1.5,3].forEach((b,k)=>jmBell(C,c[k]+24,t+b*bt,bt,.014)); } }};
/* 최종전: desp(절망 · 처음부터 · 박이 빈다) · forge(울란의 불 = 화로 · 크기 = 불길 세기) · company(불티 = 용병단, 안에 yor · mira · dorn · fei · chief 묶음) · star(0.5를 넘으면 라장조로 바뀌어 세 주제가 겹치고 빈 박이 멎는다).
   빠르기 84 → bgmTempo(96). 균열이 자를 때마다 bgmCut(.12) */
TRK.jyFinal={name:'잔열',vol:1.15,bpm:84,len:16,grp:{yor:'company',mira:'company',dorn:'company',fei:'company',chief:'company'},lay:{desp:1,forge:0,company:0,star:0},pan:{yor:-.3,fei:.35,dorn:-.1,mira:.15},st:{rv:.15},bar(t,n,bt,a){ const i=n%8,st=jmLv('star')>.5,c=st?JYM.ns.ch[i]:JYM.fin.ch[i];
  { const R=jmL('desp');
    if(st){ jmSub(R,33,t,bt*4.2,.08); jmBow(R,40,t,bt*4,.018,.8); }
    else { jmSub(R,36,t,bt*4.2,.085); jmGlass(R,83,t,bt*4,.014); if(i%2) jmGlass(R,84,t+bt,bt*3,.014); jmMel(R,jmIron,JYM.desp.mel[i%4],t,bt,.04,0); jmBand(R,t,bt*4,.02,1600,500,8); jmGaps(t,i,bt,jmLv('desp')>.05&&n>0); } }
  if(jmOn('forge')){ const F=jmL('forge'),mel=st?JYM.forge.maj[i]:JYM.forge.mel[i]; jmMel(F,jmPluck,mel,t,bt,.06,12); jmMel(F,jmBox,mel,t,bt,.03,24); if(i===2) for(const [b,m] of JYM.forge.ans) jmPluck(F,st?jmMaj(m):m,t+b*bt,bt*.5,.04); jmCrackle(F,t,bt*4,.018,a,5); jmPad(F,jmT(c,12),t,bt*4,.008); }
  if(jmOn('company')){ const M=st?JYM.ns.comp[i]:JYM.fin.comp[i];
    if(jmOn('yor')) jmMel(jmL('yor'),jmPipe,M,t,bt,.06,12);
    if(jmOn('mira')){ const D=jmL('mira'); jmFrame(D,t,.13,.8); jmFrame(D,t+2*bt,.1,.85); jmFrame(D,t+3.5*bt,.06,1.1); if(i===3||i===7){ jmFrame(D,t+2*bt,.16,.72); jmFrame(D,t+3*bt,.18,.7); } }
    if(jmOn('dorn')){ const S=jmL('dorn'); jmBow(S,c[0]-12,t,bt*2,.05,.08); jmBow(S,c[0]-12+(i===6?-5:7),t+2*bt,bt*2,.045,.08); }
    if(jmOn('fei')) [0,1.5,3].forEach((b,k)=>jmBell(jmL('fei'),c[[0,2,1][k]]+24,t+b*bt,bt,.022));
    if(jmOn('chief')){ const C=jmL('chief'); jmStr(C,jmT(c,12),t,bt*4,.011); jmKick(C,t,.16,90); if(i%2) jmKick(C,t+2*bt,.11,80); } }
  if(jmOn('star')){ const S=jmL('star'); jmBell(S,JYM.star,t,bt*4,.03); jmBell(S,JYM.star+5,t+2*bt,bt*2,.016); jmIron(S,57,t,bt*4,.025); } }};
/* 종장: 이벨이 대검을 메고 걷는다. 화로의 주제를 용병단 걸음 박으로, 망치의 쇠종이 노래한다(아홉째 마디부터 라장조) */
TRK.jyEnd={name:'돌아오는 길',vol:1.5,bpm:60,len:16,lay:{wind:1,step:1,pad:1,iron:1},pan:{iron:.1},st:{rv:.35},bar(t,n,bt,a){ const i=n%8,mj=n>=8,c=(mj?JYM.ns:JYM.forge).ch[i],mel=mj?JYM.forge.maj[i]:JYM.forge.mel[i];
  jmWind(jmL('wind'),t,bt*4,.028,a+300,900);
  for(let k=0;k<4;k++) jmCrunch(jmL('step'),t+k*bt,.03,k%2); jmFrame(jmL('step'),t,.06,.7); jmFrame(jmL('step'),t+2*bt,.045,.72);
  jmPad(jmL('pad'),c,t,bt*4,.012); if(n%2===0) jmSub(jmL('pad'),33,t,bt*8,.045);
  jmMel(jmL('iron'),jmIron,mel,t,bt,.045,0); if(i===2) for(const [b,m] of JYM.forge.ans) jmIron(jmL('iron'),(mj?jmMaj(m):m)-12,t+b*bt,bt*.5,.03); }};
/* 크레디트: 화로 → 용병단(단원 모두) → 둘이 라장조로 겹친다 → 북극성 한 음 */
TRK.jyCredits={name:'잔열 — 끝',vol:1.45,bpm:66,len:24,lay:{band:1,drum:1,lead:1,fire:1,pad:1,base:1,star:1,rift:0},pan:{lead:-.15},st:{rv:.32},bar(t,n,bt,a){ const p=Math.floor(n/8),i=n%8;
  if(p===1){ jmCompBar(t,i,bt,{lead:'pipe',ch:JYM.comp.ch,mel:JYM.comp.mel,v:.85,rift:false},a); jmMel(jmL('lead'),jmBowA(.08),JYM.comp.mel[i],t,bt,.03,-12); return; }
  const ns=p===2,c=(ns?JYM.ns:JYM.forge).ch[i],mel=ns?JYM.forge.maj[i]:JYM.forge.mel[i],F=jmL('fire');
  jmPad(jmL('pad'),jmT(c,12),t,bt*4,.012); if(n%2===0) jmSub(jmL('base'),33,t,bt*8.2,.07);
  jmMel(F,jmPluck,mel,t,bt,.07,0); jmMel(F,jmBox,mel,t,bt,.03,12); if(i===2) for(const [b,m] of JYM.forge.ans) jmPluck(F,(ns?jmMaj(m):m)-12,t+b*bt,bt*.5,.045); if(i%4===0) jmBell(F,45,t,bt*4,.04);
  jmCrackle(F,t,bt*4,.02,a,5);
  if(ns){ jmMel(jmL('lead'),jmPipe,JYM.ns.comp[i],t,bt,.055,12); const D=jmL('drum'); jmFrame(D,t,.11,.8); jmFrame(D,t+2*bt,.09,.85); if(i===3||i===7){ jmFrame(D,t+2*bt,.14,.72); jmFrame(D,t+3*bt,.16,.7); } jmBow(jmL('band'),c[0]-12,t,bt*4,.03,.2); [0,1.5,3].forEach((b,k)=>jmBell(jmL('band'),c[k]+24,t+b*bt,bt,.014));
    if(i===7) jmBell(jmL('star'),JYM.star,t+2*bt,bt*2,.04); } }};
/* 잔열의 곡 이름(돌아갈 때 bgmBack에 넘긴다) */
const BGM_JY=['jycave','jyfight','jyForge','jyStar','jySnow','jyGate','jyPrayer','jyCut','jyYor','jyMira','jyDorn','jyFei','jyDanjang','jyFlame','jyFinal','jyEnd','jyCredits'];
/* 효과음 쪽 목소리(말이 아닌 숨 · 신음 · 울음): 보초 · 페이 · 깔린 숨. sndFx로 간다(좌우 나누기 · 설정 음량을 따른다) */
const JSV={hit:[150,98,.18,'u',.09],push:[112,128,.28,'m',.07],fall:[140,68,.55,'o',.08],alert:[126,162,.22,'m',.06],sob:[330,250,.42,'u',.05],sob2:[300,360,.3,'e',.04],choke:[190,120,.35,'a',.06]};
function jsVoice(k,m,dl){ if(!AC||muted) return; const V=sndVol(); if(V<=0) return; try{ const P=JSV[k]||JSV.hit,t=AC.currentTime+(dl||0),v=(sndN.jyGrunt|0)%3,f=P[0]*(m||1)*(1+v*.04),d=P[2],o=AC.createGain(); o.gain.value=V; o.connect(sndFx());
  const g=AC.createGain(); g.connect(o); jmEnv(g,t,P[4],.02,d*.4,d*.6); const src=AC.createGain(),s1=jmOsc('sawtooth',f,t,t+d+.1,src),s2=jmOsc('square',f*.5,t,t+d+.1,src); s1.frequency.exponentialRampToValueAtTime(P[1]*(m||1),t+d); s2.frequency.exponentialRampToValueAtTime(P[1]*(m||1)*.5,t+d);
  (JMV[P[3]]||JMV.u).forEach((x,i)=>{ const b=AC.createBiquadFilter(),bg=AC.createGain(); b.type='bandpass'; b.frequency.value=x*(P[0]>250?1.25:1); b.Q.value=i?8:4; bg.gain.value=[.9,.4,.12][i]; src.connect(b); b.connect(bg); bg.connect(g); });
  const [ng]=jmNf(o,t,d,0,'bandpass',1400,.8,(sndN.jyGrunt|0)*.37); jmEnv(ng,t,P[4]*.35,.01,0,d*.8); }catch(x){} }
/* 노인의 기도 한 토막(효과음 · 소리 자리를 sfxPan으로 옮길 수 있다) */
function jsChant(a,m){ if(!AC||muted) return; const V=sndVol(); if(V<=0) return; try{ const t=AC.currentTime,o=AC.createGain(); o.gain.value=V; o.connect(sndFx());
  const L=[[45,'m',.5],[45,'o',.4],[45,'a',.35],[43,'o',.45],[45,'m',.9]],k=(a|0)%2; let tt=t; L.forEach(([x,vw,d],i)=>{ jmChoir(o,x+(k&&i===3?-2:0),tt,d*(m||1),.05,vw); tt+=d*.95; }); jmChoir(o,33,t,tt-t,.025,'m'); }catch(x){} }
/* 효과음이 따로 만든 노드를 내보내는 곳(설정 음량 · 좌우 나누기를 따른다) */
function jsOut(){ const o=AC.createGain(); o.gain.value=sndVol(); o.connect(sndFx()); return o; }
function jsDo(f){ if(!AC||muted||sndVol()<=0) return; try{ f(jsOut(),AC.currentTime); }catch(x){} }
/* 단원의 악기 한 음(효과음 · 기억 줍기 · 불티가 내려옴): 0 요르 피리 · 1 미라 북 · 2 도른 현 · 3 페이 종 · 4 단장 화음 · 5 이벨 망치 쇠종(그 밖은 소리 없음) */
function jsMember(a,m,dl,k){ const d=dl||0,v=k||1; m=m||1; switch(a|0){
  case 0: vox(mf(81)*m,.9,{v:.05*v,a:.06,dl:d,rv:.35}); vox(mf(93)*m,.6,{w:'triangle',v:.006*v,a:.06,dl:d}); nz(.14,{v:.025*v,f:2000,q:1.5,dl:d}); break;
  case 1: vox(170*m,.32,{v:.16*v,to:82,dl:d}); nz(.08,{v:.07*v,f:900,q:.9,dl:d}); vox(150*m,.3,{v:.1*v,to:75,dl:d+.22}); break;
  case 2: vox(mf(45)*m,1.3,{w:'sawtooth',v:.04*v,lp:900,det:10,a:.18,dl:d,rv:.3}); break;
  case 3: vox(mf(88)*m,1.4,{v:.04*v,fm:[3.5,.6],dl:d,rv:.45}); break;
  case 4: [57,61,64,69].forEach((x,i)=>vox(mf(x)*m,1.4,{w:'triangle',v:.022*v,a:.03,dl:d+i*.012,rv:.35})); vox(mf(45)*m,1.4,{w:'sawtooth',v:.02*v,lp:700,dl:d}); break;
  case 5: vox(mf(69)*m,1.6,{v:.045*v,fm:[1.414,1.4],dl:d,rv:.35}); nz(.03,{v:.06*v,f:3000,q:2,dl:d}); break; } }
