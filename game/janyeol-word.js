/* 잔열 · 5장 단장과의 말의 전투(JY.MODE.word): 움직이지 않는 단장 앞에서 칼이 아니라 말이 싸움이다. 화면은 ui/screens/janyeol-word.js, 대본은 game/janyeol-d5.js(w_*).
   다리를 잃은 울란은 이벨에게 기대어 한 몸으로 움직인다(구르기 없음 · 함께 숙이기). 말하기를 누르면 차례의 말(다섯)이 글자 덩이로 단장의 가슴까지 날아간다:
     서 있으면 윗줄(머리 높이), 숙이고 있으면 아랫줄(발 높이). 균열은 단장의 등 뒤에서 두 줄 가운데 하나를 가로로 벤다(예고 0.6초 · 다음에 벨 줄은 미리 희미하게 보인다).
     베기와 같은 줄에서 날던 말은 잘려 떨어진다(다시 보내야 한다). 몸에 닿으면 칸 하나 · 칸이 다 떨어지면 처음부터.
     윗줄 베기는 숙여서 피하고(그때 말하면 말은 아랫줄로 간다), 아랫줄 베기는 그 길이 밖으로 물러서서 피한다(그때 말하면 윗줄로 간다). 피하는 몸짓이 곧 안전한 줄이다.
   다섯 말이 다 닿아도 실은 타지 않는다. 침묵 → 고를 말 하나(JY.CHO.w_true) → 흰 말은 균열의 베기가 비켜 간다 → 진짜 불꽃 → 공격을 누르고 있으면 실이 한 겹씩 탄다(세 겹).
   셈만 한다(node로도 읽힌다) · 난수는 판의 씨앗(G.rs) · 입력은 JY.unmask2 꼴 {l,r,d 누르고 있음 · atk 누르고 있음 · talkP 누름}.
   숫자는 JY.WN 한 곳(잔불은 WN.ember 배율). 사건 G.ev: send · land · still · cutword · warn · sweepTell · sweep · hit · down · idle · silence · cho · true · bend · flame · layer · win. */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  const WN=J.WN={
    /* 자리(월드 x): 둘이 오가는 칸 · 단장 가슴(말이 닿는 곳) · 균열의 베기가 시작하는 곳(단장의 등 뒤) · 두 줄의 높이 */
    x0:92, xmin:56, xmax:128, v:34, hw:7, mouth:10, H:200, RX:214, lane:[112,140], duckT:.12,
    /* 말: 차례마다 빠르기(px/초) · 마지막 말 */
    sp:[90,80,66,66,60], vTrue:30,
    /* 베기: 한 말 수(0~4)마다 사이 간격[가장 짧게, 가장 길게] · 아랫줄 길이 고르기 · 윗줄은 끝까지 */
    gap:[[1.8,2.2],[1.8,2.2],[1.5,1.9],[1.5,1.9],[1.2,1.6]], Lbot:[[90,116],[90,116],[90,116,140],[90,116,140],[116,140]], Ltop:240,
    tell:.6, strike:.1, prev:1.8, first:2.4,
    /* 맞음 · 칸 · 쉼 */
    stun:.6, inv:1.2, pips:3, idle:7,
    hush:.6, trueGap:.5, flame:.4, layerT:.8, layerRest:.5, endT:1.4,
    /* 잔불(어려움) */
    ember:{gap:.85, prev:1.2, pips:2, sp:.9}};
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const rnd=G=>J.rnd(G);
  const ev=(G,k,o)=>{ G.ev.push(Object.assign({k},o||{})); };
  const em=G=>G.o.ember?WN.ember:null;
  const pickLane=G=>{ const h=G.sw.hist; let l=rnd(G)<.5?0:1; if(h.length>=2&&h[h.length-1]===h[h.length-2]&&h[h.length-1]===l) l=1-l; return l; };
  const pickL=(G,lane)=>{ if(lane===0) return WN.Ltop; const A=WN.Lbot[clamp(G.said,0,4)]; return A[Math.floor(rnd(G)*A.length)%A.length]; };
  const gapOf=G=>{ const g=WN.gap[clamp(G.said,0,4)], k=em(G)?em(G).gap:1; return (g[0]+(g[1]-g[0])*rnd(G))*k; };
  const prevOf=G=>em(G)?em(G).prev:WN.prev;
  /* 다음 베기를 정한다(줄 · 길이 · 쉬는 시간) */
  const plan=(G,first)=>{ const s=G.sw, lane=pickLane(G); s.lane=lane; s.L=pickL(G,lane); s.ph='rest'; s.t=first?WN.first:Math.max(.2,gapOf(G)-WN.tell); s.hitP=0; s.hitW=0; };

  const make=(seed,o,S)=>{ o=Object.assign({id:'c5_danjang'},o||{}); if(o.ember==null) o.ember=S&&S.ember?1:0; o.ember=o.ember?1:0;
    const G={seed:seed>>>0,o,t:0,ev:[],rs:(seed>>>0)||1,ph:'fight',
      p:{x:WN.x0,dk:0,du:0,st:'idle',sT:0,inv:0,face:1},
      pip:o.ember?WN.ember.pips:WN.pips, pip0:o.ember?WN.ember.pips:WN.pips,
      said:0, cuts:0, sends:0, hits:0, idle:0, idled:0, w:null, tw:null,
      sw:{ph:'rest',t:0,lane:0,L:0,n:0,hist:[],pv:0,hitP:0,hitW:0},
      cho:null, hT:0, layer:3, prog:0, eT:0, win:0};
    plan(G,1); return G; };

  const sweepHits=(G,s)=>{ const p=G.p, reach=WN.RX-s.L;
    if(!s.hitP&&p.inv<=0&&G.ph==='fight'){ const on=s.lane===0?p.du<1:p.x+WN.hw>=reach; if(on){ s.hitP=1; G.pip--; G.hits++; p.st='hit'; p.sT=WN.stun; p.inv=WN.inv; ev(G,'hit',{lane:s.lane,x:p.x,left:G.pip});
        if(G.pip<=0){ G.ph='down'; G.w=null; ev(G,'down',{}); return; } } }
    const w=G.w; if(w&&!s.hitW&&w.lane===s.lane&&w.x+4>=reach){ s.hitW=1; G.cuts++; ev(G,'cutword',{i:w.i,lane:w.lane,x:w.x,n:G.cuts-1}); G.w=null; } };

  const stepFight=(G,dt,I)=>{ const p=G.p, s=G.sw;
    /* 몸: 맞으면 잠깐 멈칫 · 숙이기(누르고 있는 동안) · 숙이면 걷지 못한다 */
    if(p.inv>0) p.inv-=dt;
    if(p.st==='hit'){ p.sT-=dt; if(p.sT<=0) p.st='idle'; p.dk=0; p.du=Math.max(0,p.du-dt/WN.duckT); }
    else { p.dk=I.d?1:0; p.du=clamp(p.du+(p.dk?1:-1)*dt/WN.duckT,0,1);
      const mx=(I.r?1:0)-(I.l?1:0); if(mx&&!p.dk&&p.du<=0){ p.x=clamp(p.x+mx*WN.v*dt,WN.xmin,WN.xmax); p.st='walk'; } else if(p.st==='walk') p.st='idle';
      if(p.sayT>0){ p.sayT-=dt; }
      if(I.talkP&&!G.w){ const i=G.said, k=em(G)?em(G).sp:1; G.w={i,lane:p.dk?1:0,x:p.x+WN.mouth,x0:p.x+WN.mouth,v:WN.sp[i]*k}; G.sends++; G.idle=0; p.sayT=.5; ev(G,'send',{i,lane:G.w.lane,x:G.w.x}); } }
    /* 말 */
    const w=G.w; if(w){ w.x+=w.v*dt; if(w.x>=WN.H){ G.w=null; const i=w.i; G.said++; G.idle=0; ev(G,'land',{i,lane:w.lane}); if(G.said===2) ev(G,'still',{});
        if(G.said>=5){ G.ph='hush'; G.hT=WN.hush; s.ph='off'; s.pv=0; ev(G,'silence',{}); return; } } }
    else { G.idle+=dt; if(G.idle>WN.idle&&G.idled<=G.said){ G.idled=G.said+1; ev(G,'idle',{i:G.said}); } }
    /* 베기 */
    s.t-=dt;
    if(s.ph==='rest'&&s.t<=0){ s.ph='tell'; s.t=WN.tell; const reach=WN.RX-s.L, danger=s.lane===0?!p.dk:p.x+WN.hw>=reach; ev(G,'sweepTell',{lane:s.lane,L:s.L}); if(danger) ev(G,'warn',{lane:s.lane}); }
    else if(s.ph==='tell'&&s.t<=0){ s.ph='strike'; s.t=WN.strike; s.n++; s.hist.push(s.lane); if(s.hist.length>4) s.hist.shift(); ev(G,'sweep',{lane:s.lane,L:s.L,n:s.n}); }
    if(s.ph==='strike'){ sweepHits(G,s); if(G.ph!=='fight') return; if(s.t<=0) plan(G,0); }
    s.pv=s.ph==='tell'||(s.ph==='rest'&&s.t<=prevOf(G)-WN.tell)?1:0; };

  const stepTrue=(G,dt)=>{ const s=G.sw, w=G.tw; w.x+=w.v*dt; s.t-=dt;
    if(s.t<=0){ s.t=WN.trueGap; s.n++; const lane=rnd(G)<.5?0:1; s.lane=lane; s.L=WN.Ltop; ev(G,'bend',{lane,x:w.x,n:s.n}); }
    if(w.x>=WN.H){ G.ph='flame'; G.hT=WN.flame; ev(G,'true',{}); } };

  const step=(G,dt,I)=>{ I=I||{}; G.t+=dt; if(G.win||G.ph==='down'||G.cho) return;
    if(G.ph==='fight'){ stepFight(G,dt,I); return; }
    if(G.ph==='hush'){ G.hT-=dt; if(G.hT<=0){ G.cho='w_true'; ev(G,'cho',{key:'w_true'}); } return; }
    if(G.ph==='true'){ stepTrue(G,dt); return; }
    if(G.ph==='flame'){ G.hT-=dt; if(G.hT<=0){ G.ph='burn'; G.prog=0; ev(G,'flame',{}); } return; }
    if(G.ph==='burn'){ if(I.atk){ G.prog+=dt; if(G.prog>=WN.layerT){ G.layer--; ev(G,'layer',{n:2-G.layer}); G.prog=-WN.layerRest; if(G.layer<=0){ G.ph='end'; G.eT=WN.endT; } } } else if(G.prog>0) G.prog=0; else if(G.prog<0) G.prog=Math.min(0,G.prog+dt); return; }
    if(G.ph==='end'){ G.eT-=dt; if(G.eT<=0){ G.win=1; ev(G,'win',{}); } } };

  const say=(G,i)=>{ if(G.cho!=='w_true'||(i|0)!==0) return false; G.cho=null; G.ph='true'; G.tw={x:G.p.x+WN.mouth,x0:G.p.x+WN.mouth,v:WN.vTrue}; G.sw.ph='true'; G.sw.t=WN.trueGap*.6; G.sw.pv=0; ev(G,'sayTrue',{}); return true; };
  const done=G=>G.win?'win':G.ph==='down'?'down':null;
  const result=G=>({tro:G.cuts===0?['t_answer']:[],flag:{won_boss:1},t:G.t,cuts:G.cuts,hits:G.hits});
  const hash=G=>J.fnv(JSON.stringify([G.ph,G.said,G.cuts,G.hits,G.pip,G.layer,Math.round(G.p.x*100),Math.round(G.t*1000),G.sw.n,G.rs,G.w?Math.round(G.w.x*100):-1,G.win]));

  /* 사람처럼 하는 봇: 다음 베기가 보이면 잠깐(0.25~0.5초) 뒤에 알아채고, 윗줄이면 숙인 채 말하고 · 아랫줄이면 그 길이 밖으로 물러서며 말한다.
     열에 하나쯤은 미리 보기를 놓치고 예고 줄을 보고서야 움직인다. 실 태우기는 공격을 누르고 있는다 */
  const bot=(bseed,o)=>{ let z=(bseed>>>0)||7; const r=()=>{ z=(z+0x6D2B79F5)>>>0; let t=z; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
    const sl=o&&o.sloppy?1:0, pm=sl?.25:.1, rt=sl?[.35,.4]:[.25,.25];
    let seen=-1, at=0, miss=0, home=96+r()*16;
    return {pick:()=>0, inp:G=>{ const p=G.p, s=G.sw;
      if(G.ph==='burn') return {atk:1};
      if(G.ph!=='fight'||p.st==='hit') return {};
      if(s.ph==='strike'||(!s.pv&&s.ph==='rest')){ if(s.n!==seen){ seen=s.n; at=-1; miss=r()<pm; } }
      const vis=s.pv&&(!miss||s.ph==='tell'); if(vis&&at<0) at=G.t+rt[0]+r()*rt[1];
      const know=vis&&at>=0&&G.t>=at, I={};
      if(s.ph==='strike'){ if(s.lane===0) I.d=1; return I; }
      if(know){ if(s.lane===0) I.d=1; else { const safe=WN.RX-s.L-WN.hw-3; if(p.x>safe) I.l=1; }
        if(!G.w) I.talkP=1; }
      else if(p.x<home-2) I.r=1;
      return I; }}; };

  J.MODE=J.MODE||{};
  J.MODE.word={v:1, make, step, say, done, result, hash, bot};
})(JY);
if(typeof module!=='undefined') module.exports=JY;
