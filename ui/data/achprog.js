/* 업적 진행 표(UI.achprog): 업적마다 「지금 얼마 · 목표 얼마」를 센다. 업적의 조건(ACH)과 보상(achPay)은 game/ 그대로이고, 여기는 막대를 그릴 값만 읽는다.
   셈 규칙은 조건 글과 같은 자료를 본다(PF.w · PF.streak · PF.cnt · PF.own · PF.tw · PF.mon · 이야기 별 …). 모르는 업적은 0 / 1(달성하면 1 / 1).
   UI.achprog.of(id)     {cur, n, pct} — 달성한 업적은 cur = n
   UI.achprog.near(k)    아직 못 한 업적 가운데 가장 가까운 k개(진행률 높은 차례, 막대가 있는 것만) — 홈 「다음 목표」 · 업적 창 위 */
(()=>{ 'use strict';
  if(!window.UI||UI.achprog) return;
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const num=x=>Number.isFinite(+x)?+x:0;
  const C=()=>safe(()=>PF.cnt,{})||{};
  const own=()=>safe(()=>Object.keys(PF.own||{}),[]);
  const ownN=()=>own().filter(k=>CH[k]&&!CH[k].re).length;
  const winChars=()=>safe(()=>Object.values(PF.ch||{}).filter(c=>c&&c.w>0).length,0);
  const bestCh=()=>safe(()=>Math.max(0,...Object.values(PF.ch||{}).map(c=>num(c&&c.w))),0);
  const gradeN=g=>own().filter(k=>CH[k]&&CH[k].grade===g).length;
  const sstars=()=>safe(()=>STORY.reduce((a,x)=>a+x.ch.reduce((b,_,j)=>b+stStar(x,j),0),0),0);
  const sall=()=>safe(()=>STORY.reduce((a,x)=>a+x.ch.length*2,0),1);
  const bossN=()=>safe(()=>Object.keys(PF.mon||{}).filter(k=>PF.mon[k]>0).length,0);
  const CLS6=['전사','수호자','마법사','암살자','지원가','척후병'];
  /* [이름 꼴, 지금 값을 세는 함수, 목표(숫자 또는 이름에서 꺼내는 함수)] — 위에서부터 처음 맞는 것 */
  const N=id=>+(/\d+/.exec(id)||[0])[0];
  const RULE=[
    [/^first$/,()=>num(PF.w),1],
    [/^w\d+$/,()=>num(PF.w),N],
    [/^st\d+$/,()=>num(PF.streak),N],
    [/^v\d+$/,winChars,N],
    [/^m3$/,bestCh,15],
    [/^(g10|g50)$/,()=>own().length,N],
    [/^g\d+$/,ownN,N],
    [/^gleg5$/,()=>gradeN('전설'),5],
    [/^gleg$/,()=>gradeN('전설'),1],
    [/^p\d+$/,()=>num(C().play),N],
    [/^l10$/,()=>num(PF.l),10],
    [/^hw\d+$/,()=>num(C().hardw),N],
    [/^sr\d+$/,()=>num(C().sr),N],
    [/^fl5$/,()=>num(C().flawless),5],
    [/^d100k$/,()=>num(C().dmg),1e5],
    [/^d1m$/,()=>num(C().dmg),1e6],
    [/^hit\d+$/,()=>num(C().maxhit),N],
    [/^c(10|50).+$/,id=>num((C().cls||{})[id.slice(3)]),id=>+id.slice(1,3)],
    [/^allcls$/,()=>CLS6.filter(c=>num((C().cls||{})[c])>=1).length,6],
    [/^pu\d+$/,()=>num(C().pull),N],
    [/^re\d+$/,()=>safe(()=>Object.keys(PF.re||{}).length,0),N],
    [/^t\d+$/,()=>safe(()=>num(PF.tw.best),0),N],
    [/^tf\d+$/,()=>num(C().tfloor),N],
    [/^tr\d+$/,()=>safe(()=>num(PF.tw.runs),0),N],
    [/^b\d+$/,bossN,N],
    [/^rw\d+$/,()=>num(C().raidw),N],
    [/^mw\d+$/,()=>num(C().mw),N],
    [/^co\d+$/,()=>num(C().coop),N],
    [/^ms\d+$/,()=>num(C().claim),N],
    [/^dw\d+$/,()=>num(PF.dwin),N],
    [/^d1$/,()=>num(PF.dwin),1],
    [/^d7$/,()=>num(PF.dstreak),7],
    [/^ds\d+$/,()=>num(PF.dstreak),N],
    [/^ss\d+$/,sstars,N],
    [/^stall$/,sstars,()=>sall()],
    [/^stmax$/,()=>safe(()=>(PF.story.max||[]).filter(x=>x>0).length,0),5],
    [/^st1$/,()=>safe(()=>Object.values(PF.story||{}).some(a=>a.some(x=>x>0))?1:0,0),1],
    [/^lv\d+$/,()=>safe(()=>lvInfo().lv,1),N]
  ];
  const P={};
  P.of=id=>{ const done=safe(()=>!!PF.ach[id],false);
    let cur=done?1:0,n=1,bar=false;
    for(const [re,f,g] of RULE){ if(!re.test(id)) continue; n=Math.max(1,num(typeof g==='function'?g(id):g)); cur=Math.min(n,Math.max(0,num(safe(()=>f(id),0)))); bar=n>1; break; }
    if(done) cur=n;
    return { cur, n, pct:Math.round(100*cur/n), bar, done }; };
  P.near=k=>{ const L=safe(()=>ACH.filter(a=>!PF.ach[a[0]]).map(a=>({a,p:P.of(a[0])})).filter(x=>x.p.bar&&x.p.cur>0),[]);
    L.sort((x,y)=>(y.p.cur/y.p.n)-(x.p.cur/x.p.n));
    return L.slice(0,k||3).map(x=>({id:x.a[0],name:x.a[1],desc:x.a[2],cur:x.p.cur,n:x.p.n,pct:x.p.pct,pay:safe(()=>achPay(x.a[0]),[0,0])})); };
  UI.achprog=P;
})();
