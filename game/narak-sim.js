/* 떨어지는 나락의 싸움 셈(4.1.0): 방 하나에서 몰려나오는 적 떼와 싸운다. 화면을 그리지 않는 순수 계산이라 node로도 돈다.
   NK.sim.make(판, 넓이) → 방 상태 G · NK.sim.step(G, dt, 입력) 으로 한 걸음. 그리기는 ui/screens/narak.js가 G를 읽어서 한다.
   적의 공격은 모두 먼저 붉은 예고(G.tele)가 뜬 뒤에 들어간다. 닿기만 해서는 다치지 않는다.
   밸런스 표: 적 NK.sim.MOB · 문지기 NK.sim.BOSS · 층 배율 NK.sim.K. 난수는 방의 씨앗으로 돈다 */
(()=>{ 'use strict';
  const NK_=typeof module!=='undefined'?require('./narak.js'):NK;
  const K={hp:f=>1+.24*(f-1)+.046*(f-1)*(f-1),dmg:f=>1+.125*(f-1),boss:i=>1+.14*i,elite:[2.6,1.3],speed:4.3,dash:[.2,12,1.2,.28],r:.36};   /* dash: [시간, 속도, 재사용, 무적] */
  /* 적: hp · 속도 · 반지름 · 색 · 공격(k) */
  const MOB={ghoul:{n:'망령',hp:34,sp:2.2,r:.38,c:'#b9a7ff',atk:'bite',dmg:9,g:2},
    rusher:{n:'돌격병',hp:46,sp:1.7,r:.42,c:'#ff9d6b',atk:'charge',dmg:14,g:3},
    archer:{n:'사수',hp:28,sp:1.8,r:.34,c:'#8fe3b0',atk:'shot',dmg:10,g:3},
    bomber:{n:'자폭충',hp:22,sp:2.9,r:.32,c:'#ffd166',atk:'blast',dmg:16,g:2},
    hexer:{n:'주술사',hp:36,sp:1.5,r:.36,c:'#e58bff',atk:'hex',dmg:13,g:4},
    brute:{n:'거구',hp:120,sp:1.3,r:.6,c:'#c9b39a',atk:'slam',dmg:18,g:6},
    slime:{n:'분열체',hp:50,sp:1.9,r:.46,c:'#7fd6c2',atk:'bite',dmg:8,g:3,split:'mite'},
    mite:{n:'분열 조각',hp:14,sp:2.8,r:.26,c:'#7fd6c2',atk:'bite',dmg:5,g:1},
    caller:{n:'소환사',hp:44,sp:1.4,r:.4,c:'#ff8fb5',atk:'call',dmg:0,g:5},
    bat:{n:'박쥐',hp:12,sp:3.6,r:.24,c:'#9aa7d8',atk:'bite',dmg:6,g:1},
    turret:{n:'감시탑',hp:70,sp:0,r:.5,c:'#ff7d8c',atk:'burst',dmg:9,g:5},
    /* v.0.0.20: 새 적 일곱. 행동이 저마다 다르다 */
    wisp:{n:'도깨비불',hp:18,sp:3.2,r:.26,c:'#7ff0d0',atk:'orbit',dmg:7,g:2},
    leaper:{n:'도약꾼',hp:38,sp:2.4,r:.38,c:'#8fb4ff',atk:'leap',dmg:13,g:3},
    shell:{n:'갑각충',hp:60,sp:1.5,r:.44,c:'#a8b0c8',atk:'bite',dmg:11,g:4,armor:.5},
    ghost:{n:'원혼',hp:30,sp:1.6,r:.36,c:'#cfd6ee',atk:'blink',dmg:12,g:3},
    mortar:{n:'포격수',hp:40,sp:1.2,r:.42,c:'#c98f5c',atk:'mortar',dmg:15,g:4},
    sniper:{n:'저격수',hp:26,sp:1.5,r:.34,c:'#d8e37f',atk:'snipe',dmg:15,g:4},
    healer:{n:'치유사',hp:34,sp:1.6,r:.36,c:'#9be36a',atk:'mend',dmg:0,g:5}};
  /* 방 변형(v.0.0.20): 일반 · 엘리트 방의 일부가 이 가운데 하나로 바뀐다. [이름, 설명] · 깨면 골드를 더 준다 */
  const MUT={swarm:['무리','적이 훨씬 많이 나오지만 하나하나는 약하다'],frenzy:['광란','적이 빠르다 · 처치 골드 +50%'],hazard:['붕괴','바닥이 계속 무너져 내린다'],ambush:['매복','적이 한꺼번에 가까이에서 나타난다'],elites:['엘리트 무리','첫 웨이브에 엘리트가 하나 더 나온다'],watch:['감시 구역','감시탑이 처음부터 서 있다']};
  /* 보스: 구역마다 하나(이름은 NK.ZONE). 패턴을 차례로 쓴다. 체력이 절반 아래로 내려가면 쉬는 틈이 줄어든다 */
  const BOSS=[{hp:900,r:.9,c:'#d9a066',sp:1.5,pat:['charge3','radial','leap','summon:ghoul:4','fan']},
    {hp:1400,r:1.1,c:'#9be36a',sp:1.2,pat:['rain','cage','summon:slime:2','radial2','aim','leap']},
    {hp:2200,r:1,c:'#8fd8ff',sp:1.3,pat:['rain','spiral','aim','radial2','summon:bat:6','cage']},
    {hp:3200,r:1.2,c:'#ff6f6f',sp:1.8,pat:['charge3','fan','spokes','leap','radial2','rain']},
    {hp:4400,r:.9,c:'#9fb4ff',sp:2.3,pat:['charge3','chase','spokes','aim','wall','radial2','charge3']},
    {hp:5800,r:1,c:'#fff3a8',sp:1.6,pat:['spokes','cage','rain','spiral','aim','radial2','summon:turret:2','wall']},
    {hp:7600,r:1.2,c:'#c79bff',sp:1.4,pat:['radial2','wall','rain','chase','spokes','summon:hexer:3','spiral','aim','charge3','cage','radial']}];
  BOSS.forEach((b,i)=>{ b.n=NK_.ZONE[i][2]; });
  /* 구역마다 나오는 적 */
  const POOL=[['ghoul','bat','rusher','wisp'],['ghoul','slime','bomber','rusher','leaper','shell'],['archer','hexer','slime','bat','rusher','ghost','wisp'],['brute','bomber','archer','rusher','caller','mortar','shell'],['brute','hexer','caller','ghoul','archer','bat','sniper','ghost','healer'],['brute','archer','caller','turret','rusher','hexer','mortar','sniper','leaper'],['brute','turret','caller','hexer','bomber','slime','archer','healer','sniper','ghost','shell']];
  const rnd=G=>{ let t=(G.rs=(G.rs+0x6D2B79F5)>>>0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
  const hyp=Math.hypot, clamp=(v,a,b)=>v<a?a:v>b?b:v;
  /* 방을 만든다. R = 한 판(NK), dim = [가로, 세로](칸) */
  const make=(R,dim)=>{ const st=NK_.stats(R),S=st.S,f=R.floor,k=R.room.k,ch=NK_.chapOf(f),w=Object.assign({},NK_.WP[R.wp]),FP=NK_.fgPath(R.wp,R.fg); w.dmg*=1+NK_.fgDmg(R)/100; for(const nd of FP) if(nd.w) for(const x in nd.w) if(w[x]) w[x]*=nd.w[x];
    const G={rs:R.room.seed>>>0||1,W:dim[0],H:dim[1],t:0,f,k,S,wp:R.wp,w,flags:{},done:0,win:0,ev:[],gold:0,kills:0,rev:0,pot:R.pot|0,dm:{},dep:R.dep|0,xp:0,lv:R.lv||1,xpb:R.xp|0,combo:0,comboT:0,cmax:0,
      p:{x:dim[0]/2,y:dim[1]*.7,r:K.r,hp:R.hp,max:st.max,sh:S.shield||0,fx:0,fy:-1,acd:0,scd:1.5,dcd:0,dn:NK_.N.dash.n+Math.floor(S.dashn||0),dmax:NK_.N.dash.n+Math.floor(S.dashn||0),dr:0,drT:NK_.N.dash.re*Math.max(.3,1-(S.dashcd||0)/100),dt:0,inv:0,dvx:0,dvy:0,haste:0,swing:0,sa:0,revs:(S.revive||0)-(R.rev|0)},
      mobs:[],shots:[],eshots:[],tele:[],waves:[],wi:0,wt:.6,orb:0,boltT:1.5,novaT:2.5,auraT:0,regenT:0,id:1};
    for(const u of R.wup||[]){ const d=NK_.wupOf(R,u),e=d?d[2]:{}; for(const x in e) if(x.startsWith('f_')) G.flags[x]=1; }
    for(const nd of FP) for(const x in nd.e) if(x.startsWith('f_')) G.flags[x]=1;
    G.X={}; for(const x in NK_.SETX) if((st.fam[x]||0)>=NK_.SETX[x][0]) G.X[x]=1;
    const P=POOL[ch-1];
    if(k==='boss') G.waves=[[['boss',ch-1]]];
    else { const nw=k==='elite'?3:2+(f%5>=3?1:0),base=4+Math.floor(f/3)+(k==='elite'?1:0);
      for(let i=0;i<nw;i++){ const L=[]; let n=base+i; while(n>0){ const t=P[Math.floor(rnd(G)*P.length)],c=Math.min(n,MOB[t].hp>=100?1:1+Math.floor(rnd(G)*3)); L.push([t,c]); n-=c*(MOB[t].hp>=100?2:1); } G.waves.push(L); }
      if(k==='elite'||G.dep>=NK_.N.depth.elite) G.waves[nw-1].push(['elite',P[Math.floor(rnd(G)*P.length)]]);
      if(f>=3&&rnd(G)<.3){ const MK=Object.keys(MUT); G.mut=MK[Math.floor(rnd(G)*MK.length)];
        if(G.mut==='swarm') for(const L of G.waves) for(const q of L) if(q[0]!=='elite') q[1]=Math.ceil(q[1]*1.7);
        if(G.mut==='ambush'){ const all=[].concat(...G.waves); G.waves=[all]; }
        if(G.mut==='elites') for(let i=0;i<1;i++) G.waves[i].push(['elite',P[Math.floor(rnd(G)*P.length)]]);
        if(G.mut==='watch') G.waves[0].push(['turret',2]); } }
    return G; };
  /* 적이 나올 자리. 매복은 내 둘레 3.2~4.8칸에 나오되, 벽에 눌려 내 바로 곁(2.5칸 안)이 되면 다른 쪽을 다시 고른다 */
  const spawnAt=G=>{ if(G.mut==='ambush') for(let i=0;i<8;i++){ const a=rnd(G)*6.283,d=3.2+rnd(G)*1.6,x=clamp(G.p.x+Math.cos(a)*d,.8,G.W-.8),y=clamp(G.p.y+Math.sin(a)*d,.8,G.H-.8); if(hyp(x-G.p.x,y-G.p.y)>2.5) return [x,y]; } for(let i=0;i<20;i++){ const x=.8+rnd(G)*(G.W-1.6),y=.8+rnd(G)*(G.H-1.6); if(hyp(x-G.p.x,y-G.p.y)>3) return [x,y]; } return [G.W/2,1]; };
  const DK=G=>1+NK_.N.depth.hp[G.dep|0]/100;
  const addMob=(G,t,x,y,o)=>{ const d=MOB[t],hk=K.hp(G.f)*DK(G)*(G.mut==='swarm'?.55:1),el=o&&o.elite; const m={id:G.id++,t,x,y,r:d.r*(el?1.35:1),hp:d.hp*hk*(el?K.elite[0]:1),sp:d.sp,c:d.c,st:'in',tt:.7,cd:.6+rnd(G)*1.2,el:!!el,slow:0,burn:0,pois:0,poisT:0,flash:0,kx:0,ky:0};
    if(el&&(G.f>=NK_.N.affix.from||G.dep>0)){ const A=NK_.N.affix; m.af=['swift','tough','regen','volatile'][Math.floor(rnd(G)*4)]; if(m.af==='swift') m.sp*=1+A.swift/100; else if(m.af==='tough') m.hp*=1+A.tough/100; }
    if(G.mut==='frenzy') m.sp*=1.3; m.max=m.hp; G.mobs.push(m); return m; };
  const addBoss=(G,i)=>{ const b=BOSS[i],hk=K.hp(G.f)/K.hp((i+1)*5)*K.boss(i)*DK(G); const m={id:G.id++,t:'boss',bi:i,x:G.W/2,y:G.H*.25,r:b.r,hp:b.hp*hk,sp:b.sp,c:b.c,st:'in',tt:1.2,cd:1.2,el:true,boss:true,pi:0,slow:0,burn:0,pois:0,poisT:0,flash:0,kx:0,ky:0}; m.max=m.hp; G.mobs.push(m); return m; };
  const tele=(G,o)=>{ o.t=0; G.tele.push(o); return o; };
  const hurt=(G,dmg,src)=>{ const p=G.p,S=G.S; if(p.inv>0||G.done) return; if(S.dodge&&rnd(G)*100<S.dodge){ G.ev.push(['dodge',p.x,p.y]); G.dgT=3; if(G.X.shadow){ const t=nearest(G,p.x,p.y,6); if(t){ G.ev.push(['sfx','shadow',p.x,p.y,t.x,t.y]); hit(G,t,atkOf(G)*G.w.dmg*4,{noproc:1,c:'skill'}); } } return; }
    if(G.flags.f_guard&&!(G.gdT>0)){ G.gdT=6; p.inv=.35; G.ev.push(['sfx','block',p.x,p.y]); return; }
    let d=dmg*K.dmg(G.f)*(1+NK_.N.depth.dmg[G.dep|0]/100)*(1-(S.def||0)/100); if(S.weaken&&src&&src.weak>0) d*=Math.max(.3,1-S.weaken/100); if(G.X.earth&&!(G.erT>0)){ G.erT=5; d*=.3; G.ev.push(['sfx','earth',p.x,p.y]); } if(p.sh>0){ const a=Math.min(p.sh,d); p.sh-=a; d-=a; if(G.X.guard&&a>0&&!(G.gsT>0)){ G.gsT=1; blast(G,p.x,p.y,2.5,atkOf(G)*G.w.dmg*1.5,{c:'skill'},null,'guard'); } }
    if(d>0){ p.hp-=d; G.combo=0; G.ev.push(['hurt',p.x,p.y,Math.round(d)]); } p.inv=.35; if(G.X.fury){ if(!(G.fyT>0)) G.ev.push(['sfx','fury',p.x,p.y]); G.fyT=4; }
    if(G.X.abyss&&!G.abU&&p.hp>0&&p.hp<=p.max*.3){ G.abU=1; p.inv=2; blast(G,p.x,p.y,3.5,atkOf(G)*G.w.dmg*5,{c:'skill'},null,'abyss'); }
    if(S.thorns&&src&&src.hp>0) hit(G,src,atkOf(G)*22*S.thorns/100,{noproc:1});
    if(G.flags.f_counter&&!(G.ctT>0)&&p.hp>0){ G.ctT=1.5; G.ev.push(['sfx','counter',p.x,p.y,2.5]); const cd=atkOf(G)*G.w.dmg*2; for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&hyp(m.x-p.x,m.y-p.y)<2.5+m.r) hit(G,m,cd,{noproc:1,c:'skill'}); }
    if(p.hp<=0){ if(p.revs>0){ p.revs--; G.rev++; p.hp=p.max*.5; p.inv=2; G.ev.push(['revive',p.x,p.y]); } else { p.hp=0; G.done=1; G.win=0; G.ev.push(['dead',p.x,p.y]); } } };
  const atkOf=G=>{ const S=G.S,p=G.p; let a=(S.atk||0); if(S.lowatk) a+=S.lowatk*(1-p.hp/p.max); if(S.fullatk&&p.hp>=p.max*.95) a+=S.fullatk; if(S.shieldatk&&p.sh>0) a+=S.shieldatk; if(S.goldatk) a+=Math.min(60,S.goldatk*Math.floor(G.gold0/100)); if(S.rage&&G.rage>0) a+=S.rage*G.rage; if(S.hpatk) a+=S.hpatk*p.max/100; if(S.afterskill&&G.askT>0) a+=S.afterskill; if(S.dodgeatk&&G.dgT>0) a+=S.dodgeatk; if(S.soul&&G.soul>0) a+=S.soul*G.soul; return Math.max(.1,1+a/100); };
  /* 적을 친다. base = 이미 공격력을 곱한 피해 */
  const hit=(G,m,base,o)=>{ if(m.hp<=0||m.st==='in') return 0; o=o||{}; const S=G.S; let d=base,crit=false;
    if(!o.noproc&&!o.dot&&(G.sure||o.sure||(S.crit||G.aiT>0)&&rnd(G)*100<(S.crit||0)+(G.aiT>0?30:0))){ crit=true; d*=1.5+(S.critd||0)/100; }
    if(!o.dot&&!m.boss&&MOB[m.t].armor&&m.st!=='wind') d*=1-MOB[m.t].armor;
    if(!o.dot){ const F=G.flags; if(F.f_first&&m.hp>=m.max*.9) d*=1.6; if(F.f_low&&m.hp<=m.max*.35) d*=1.45; if(F.f_far||F.f_near){ const dd=hyp(m.x-G.p.x,m.y-G.p.y)-m.r; if(F.f_far&&dd>3) d*=1.35; if(F.f_near&&dd<1.8) d*=1.3; } }
    if(!o.dot){ const X=G.X; if(G.flags.f_shatter&&m.slow>0) d*=1.25; if(X.venom&&m.pois>0) d*=1+.04*m.pois; if(X.hunt&&!o.noproc){ if(G.htId===m.id){ if(G.htN===4) G.ev.push(['sfx','hunt',m.x,m.y]); G.htN=Math.min(5,(G.htN||0)+1); } else { G.htId=m.id; G.htN=0; } d*=1+.08*G.htN; } }
    if(!o.dot){ if(S.far&&hyp(m.x-G.p.x,m.y-G.p.y)-m.r>3) d*=1+S.far/100; if(S.ambush&&m.hp>=m.max*.9) d*=1+S.ambush/100; if(S.cull&&m.hp<=m.max*.35) d*=1+S.cull/100; if(S.nth&&!o.noproc){ G.nthN=(G.nthN||0)+1; if(G.nthN>=4){ G.nthN=0; d*=1+S.nth/100; } } }
    if(!o.dot&&!o.noproc&&G.flags.f_venom&&m.pois>=5){ d+=base*3; m.pois=0; G.ev.push(['sfx','venom',m.x,m.y]); }
    if(S.mark&&m.mark>0) d*=1+S.mark/100; if(m.el&&S.elite) d*=1+S.elite/100; if(m.slow>0&&S.slowd) d*=1+S.slowd/100; if(m.burn>0&&S.burnd) d*=1+S.burnd/100; if(m.pois>0&&S.toxd) d*=1+S.toxd/100;
    if(!o.dot){ const C=NK_.N.combo; d*=1+Math.min(C.max,G.combo*C.per)/100; if(!o.noproc){ G.combo++; G.comboT=C.t; if(G.combo>G.cmax) G.cmax=G.combo; } }
    m.hp-=d; if(!o.dot) m.flash=.12; G.dealt+=d; if(G.dm){ const dk=o.c||(o.dot?'dot':'atk'); G.dm[dk]=(G.dm[dk]||0)+d; } if(!o.dot) G.ev.push(['hit',m.x,m.y,Math.round(d),crit?1:0,o.c||'']); else { m.dq=(m.dq||0)+d; if(m.dq>=1&&(m.hp<=0||G.t-(m.dqAt==null?-9:m.dqAt)>=.5)){ G.ev.push(['hit',m.x,m.y,Math.round(m.dq),0,'',1]); m.dq=0; m.dqAt=G.t; } }
    if(!o.noproc&&!o.dot&&G.flags.f_ignite&&m.burn>0){ G.ev.push(['sfx','ignite',m.x,m.y,1.4]); for(const q of G.mobs.slice()) if(q.hp>0&&q!==m&&q.st!=='in'&&hyp(q.x-m.x,q.y-m.y)<1.4+q.r) hit(G,q,base*.35,{noproc:1,c:'fire'}); }
    if(!o.noproc&&!o.dot){ if(G.X.frost&&m.slow>0){ m.fz=(m.fz||0)+1; if(m.fz>=4){ m.fz=0; if(m.hp>0&&!m.boss&&m.st==='move'){ m.st='wind'; m.tt=1; G.ev.push(['sfx','freeze',m.x,m.y]); } } }
      if(G.X.blade&&crit&&!(G.blT>0)){ G.blT=.3; G.ev.push(['sfx','blade',G.p.x,G.p.y,Math.atan2(m.y-G.p.y,m.x-G.p.x)]); shoot(G,Math.atan2(m.y-G.p.y,m.x-G.p.x),14,base*.5,{pierce:3,life:.5,r:.3,wave:1,kid:1}); }
      if(S.mark) m.mark=4; if(S.weaken) m.weak=3; if(S.bleed&&crit) m.bleed=3; if(S.stun&&m.hp>0&&!m.boss&&m.st==='move'&&rnd(G)*100<S.stun){ m.st='wind'; m.tt=.6; }
      if(S.burn) m.burn=3; if(S.chill) m.slow=2.2; if(S.poison){ const cap=S.poisonx>=100?10:5; m.pois=Math.min(cap,m.pois+1); m.poisT=4; }
      if(S.ls){ G.p.hp=Math.min(G.p.max,G.p.hp+d*S.ls/100); }
      if(S.chain&&rnd(G)*100<S.chain){ let n=1+(S.chainn||0),last=m; const seen=new Set([m.id]); while(n-->0){ let best=null,bd=4.5; for(const q of G.mobs){ if(q.hp<=0||q.st==='in'||seen.has(q.id)) continue; const dd=hyp(q.x-last.x,q.y-last.y); if(dd<bd){ bd=dd; best=q; } } if(!best) break; seen.add(best.id); G.ev.push(['arc',last.x,last.y,best.x,best.y]); hit(G,best,atkOf(G)*G.w.dmg*(.6+(S.chaind||0)/100),{noproc:1,c:'bolt'}); last=best; } }
      if(S.echo&&!o.echo&&rnd(G)*100<S.echo) hit(G,m,base*.6,{echo:1,noproc:1}); }
    if(crit&&G.flags.f_stun&&m.hp>0&&!m.boss&&m.st==='move'){ m.st='wind'; m.tt=.6; }
    if(m.hp>0&&S.exec&&!m.boss&&m.hp<=m.max*S.exec/100){ m.hp=0; G.ev.push(['exec',m.x,m.y]); }
    if(m.hp<=0) die(G,m); return d; };
  /* 적이 쓰러진다. 한 적은 한 번만 쓰러진다(추가 타격 · 연쇄가 같은 적을 먼저 쓰러뜨려도 골드 · 경험치 · 분열을 두 번 주지 않는다) */
  const die=(G,m)=>{ if(m.dd) return; m.dd=1; const S=G.S; G.kills++; const g=m.boss?0:Math.round((MOB[m.t].g+(m.el?8:0))*(1+(S.gold||0)/100)*(G.mut==='frenzy'?1.5:1)); G.gold+=g; G.ev.push(['kill',m.x,m.y,m.c,g]);
    { const x=m.boss?60:Math.round((MOB[m.t].hp/12+1)*(m.el?4:1)); G.xp+=x; G.xpb+=x; let n=0; while(G.xpb>=NK_.lvNeed(G.lv)&&n++<20){ G.xpb-=NK_.lvNeed(G.lv); G.lv++; G.ev.push(['lvup',G.p.x,G.p.y,G.lv]); } }
    if(G.flags.f_killcd) G.p.scd-=.5;
    { const F=G.flags; if(F.f_killhaste){ if(!(G.khT>0)) G.ev.push(['sfx','haste',G.p.x,G.p.y]); G.khT=3; } if(F.f_chainkill){ const L=G.mobs.filter(q=>q.hp>0&&q!==m&&q.st!=='in'&&hyp(q.x-m.x,q.y-m.y)<5).sort((u,v)=>hyp(u.x-m.x,u.y-m.y)-hyp(v.x-m.x,v.y-m.y)).slice(0,2); for(const q of L){ G.ev.push(['arc',m.x,m.y,q.x,q.y]); hit(G,q,atkOf(G)*G.w.dmg*1.2,{noproc:1,c:'bolt'}); } } if(F.f_killshield){ G.p.sh=Math.max(G.p.sh,Math.min(60,G.p.sh+6)); G.ev.push(['sfx','shield',G.p.x,G.p.y]); }
      if(F.f_killdash){ G.kd=(G.kd||0)+1; if(G.kd>=5){ G.kd=0; if(G.p.dn<G.p.dmax){ G.p.dn++; G.ev.push(['sfx','recharge',G.p.x,G.p.y]); } } }
      if(F.f_soul){ const t=nearest(G,m.x,m.y,7); if(t) G.ev.push(['sfx','soulshot',m.x,m.y]); if(t) shoot(G,Math.atan2(t.y-m.y,t.x-m.x),12,atkOf(G)*G.w.dmg*1.2,{x:m.x,y:m.y,life:.8,r:.25,wave:1,kid:1}); }
      if(F.f_frost&&m.slow>0){ G.ev.push(['nova',m.x,m.y,2]); const fd=atkOf(G)*G.w.dmg*.8; for(const q of G.mobs.slice()) if(q.hp>0&&q!==m&&q.st!=='in'&&hyp(q.x-m.x,q.y-m.y)<2+q.r){ q.slow=2.2; hit(G,q,fd,{noproc:1,c:'frost'}); } } }
    { const X=G.X,p=G.p,A=atkOf(G)*G.w.dmg;
      if(X.fire&&m.burn>0) blast(G,m.x,m.y,1.8,A*.8,{c:'fire'},q=>{ q.burn=3; },'ash');
      if(X.life&&(G.lfN|0)<20){ G.lfN=(G.lfN|0)+1; p.max+=2; p.hp+=2; G.ev.push(['sfx','life',p.x,p.y]); }
      if(X.greed&&!m.boss) blast(G,m.x,m.y,1.6,A*Math.min(2,.5+.15*Math.floor(G.gold0/100)),null,null,'coin');
      if(X.blood&&m.bleed>0){ p.hp=Math.min(p.max,p.hp+3); G.ev.push(['sfx','blood',m.x,m.y]); for(const q of G.mobs) if(q.hp>0&&q!==m&&q.st!=='in'&&hyp(q.x-m.x,q.y-m.y)<2+q.r) q.bleed=3; }
      if(X.curse&&m.weak>0) blast(G,m.x,m.y,2,A,{c:'skill'},q=>{ q.weak=3; },'curse');
      if(X.soul){ G.slN=(G.slN|0)+1; if(G.slN%10===0) G.ev.push(['sfx','soul',p.x,p.y]); if(G.slN%10===0) for(let i=0;i<3;i++){ const t=nearest(G,p.x,p.y,8); shoot(G,(t?Math.atan2(t.y-p.y,t.x-p.x):Math.atan2(p.fy,p.fx))+(i-1)*.25,12,A*1.5,{life:.8,r:.25,wave:1,kid:1}); } } }
    if(S.killheal) G.p.hp=Math.min(G.p.max,G.p.hp+S.killheal); if(S.rage){ G.rage=Math.min(5,(G.rage||0)+1); G.rageT=4; } if(S.soul) G.soul=Math.min(30,(G.soul||0)+1);
    if(m.af==='volatile'){ const A=NK_.N.affix.volatile; tele(G,{k:'circ',x:m.x,y:m.y,r:A[0],T:A[1],dmg:A[2]}); }
    if(S.boom){ G.ev.push(['boom',m.x,m.y,1.6]); for(const q of G.mobs) if(q.hp>0&&q!==m&&hyp(q.x-m.x,q.y-m.y)<1.6+q.r) hit(G,q,atkOf(G)*G.w.dmg*S.boom/100,{noproc:1,c:'fire'}); }
    if(S.spread&&m.pois>0) for(const q of G.mobs) if(q.hp>0&&q!==m&&hyp(q.x-m.x,q.y-m.y)<2.4){ q.pois=Math.max(q.pois,m.pois); q.poisT=4; }
    if(!m.boss&&MOB[m.t].split) for(let i=0;i<2;i++){ const c=addMob(G,MOB[m.t].split,clamp(m.x+(i?.4:-.4),.5,G.W-.5),m.y); c.st='move'; c.tt=0; } };
  /* 한 점 둘레의 적을 친다(세트 고유 효과가 쓴다) */
  const blast=(G,x,y,r,d,o,fn,fx)=>{ if(fx!=='-') G.ev.push(fx?['sfx',fx,x,y,r]:['boom',x,y,r]); for(const q of G.mobs.slice()) if(q.hp>0&&q.st!=='in'&&hyp(q.x-x,q.y-y)<r+q.r){ hit(G,q,d,Object.assign({noproc:1},o||{})); if(fn&&q.hp>0) fn(q); } };
  const nearest=(G,x,y,max)=>{ let best=null,bd=max==null?1e9:max; for(const m of G.mobs){ if(m.hp<=0||m.st==='in') continue; const d=hyp(m.x-x,m.y-y)-m.r; if(d<bd){ bd=d; best=m; } } return best; };
  /* ── 내 공격 ── 세 번째 공격의 확정 치명타(G.sure)는 그 공격이 벤 적과 그 공격이 쏜 탄(s.sure)에만 붙는다 */
  const swing=(G,ang,range,arc,dmg,o)=>{ const p=G.p; p.swing=.16; p.sa=ang; p.sr=range; p.sw=arc; let n=0;
    for(const m of G.mobs.slice()){ if(m.hp<=0||m.st==='in') continue; const dx=m.x-p.x,dy=m.y-p.y,d=hyp(dx,dy); if(d>range+m.r) continue; let da=Math.atan2(dy,dx)-ang; while(da>Math.PI) da-=2*Math.PI; while(da<-Math.PI) da+=2*Math.PI; if(Math.abs(da)<=arc/2||d<m.r+.3){ hit(G,m,dmg,o); n++; } } return n; };
  const shoot=(G,ang,sp,dmg,o)=>{ G.shots.push(Object.assign({x:G.p.x,y:G.p.y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,r:.16,dmg,pierce:0,life:1.2,hit:[],sure:G.sure|0},o||{})); };
  const attack=(G,tg)=>{ const p=G.p,S=G.S,w=G.w,a=atkOf(G),ang=tg?Math.atan2(tg.y-p.y,tg.x-p.x):Math.atan2(p.fy,p.fx); p.fx=Math.cos(ang); p.fy=Math.sin(ang);
    const area=1+(S.area||0)/100,rng=1+(S.range||0)/100,F=G.flags; let dmg=w.dmg*a; G.an=(G.an||0)+1; G.sure=F.f_crit3&&G.an%3===0?1:0; if(F.f_heal5&&G.an%5===0){ p.hp=Math.min(p.max,p.hp+2); G.ev.push(['sfx','heal5',p.x,p.y]); } if(F.f_shield4&&G.an%4===0){ p.sh=Math.max(p.sh,Math.min(60,p.sh+4)); G.ev.push(['sfx','shield',p.x,p.y]); } if(F.f_third&&G.an%3===0){ dmg*=2; if(tg) G.ev.push(['sfx','third',tg.x,tg.y]); } if(F.f_dashatk&&G.dpow){ G.dpow=0; dmg*=2.2; G.ev.push(['sfx','dashatk',p.x,p.y,ang]); } G.ev.push(['atk',p.x,p.y]);
    if(w.proj&&!0||G.flags.f_shuri){ const n=1+Math.floor(S.proj||0),sp=w.proj||13,rg=(w.proj?w.range:6)*rng; for(let i=0;i<n;i++){ const off=(i-(n-1)/2)*.16; shoot(G,ang+off,sp,dmg,{pierce:(w.pierce||0)+(S.pierce||0),life:rg/sp,splash:w.splash?w.splash*area:0,r:.16*Math.sqrt(area)}); } }
    else { if(w.slam){ const d0=tg?Math.min(w.range*area,hyp(tg.x-p.x,tg.y-p.y)):w.range,cx=p.x+Math.cos(ang)*d0,cy=p.y+Math.sin(ang)*d0,rr=w.slam*area; p.swing=.16; p.sa=ang; p.sr=d0+rr; p.sw=w.arc; G.ev.push(['boom',cx,cy,rr]); for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&hyp(m.x-cx,m.y-cy)<rr+m.r) hit(G,m,dmg); }
      else swing(G,ang,w.range*area,w.arc,dmg); if(G.flags.f_wave) shoot(G,ang,10,dmg*.6,{pierce:3,life:.6,r:.4,wave:1}); if(S.proj>=1) for(let i=0;i<Math.floor(S.proj);i++) shoot(G,ang+(i%2?1:-1)*.3*(1+Math.floor(i/2)),11,dmg*.5,{life:.5}); }
    if(tg){ const near=(x,y,r,fn)=>{ for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&hyp(m.x-x,m.y-y)<r+m.r) fn(m); };
      if(F.f_twin&&tg.hp>0){ G.ev.push(['sfx','twin',tg.x,tg.y]); hit(G,tg,dmg*.4,{noproc:1}); }
      if(F.f_knock&&tg.hp>0&&!tg.boss){ const dx=tg.x-p.x,dy=tg.y-p.y,d=hyp(dx,dy)||1; tg.x=clamp(tg.x+dx/d*.7,tg.r,G.W-tg.r); tg.y=clamp(tg.y+dy/d*.7,tg.r,G.H-tg.r); G.ev.push(['sfx','knock',tg.x,tg.y]); }
      if(F.f_spin4&&G.an%4===0){ G.ev.push(['sfx','spin',p.x,p.y,2.2*area]); near(p.x,p.y,2.2*area,m=>hit(G,m,dmg*1.2,{noproc:1})); }
      if(F.f_quake3&&G.an%3===0){ G.ev.push(['sfx','quake',p.x,p.y,2*area]); near(p.x,p.y,2*area,m=>{ hit(G,m,dmg*.8,{noproc:1}); if(m.hp>0&&!m.boss&&m.st==='move'){ m.st='wind'; m.tt=.8; } }); }
      if(F.f_bolt5&&G.an%5===0){ G.ev.push(['bolt',tg.x,tg.y]); near(tg.x,tg.y,1.5,m=>hit(G,m,dmg*2.5,{noproc:1,c:'bolt'})); }
      if(F.f_rain5&&G.an%5===0) tele(G,{k:'circ',x:tg.x,y:tg.y,r:1.8*area,T:.4,mine:1,dmg:dmg*2}); }
    { const X=G.X; if(X.wind) G.ev.push(['sfx','wind',p.x,p.y,ang]); if(X.wind) shoot(G,ang,12,dmg*.3,{pierce:2,life:.5,r:.3,wave:1,kid:1}); if(X.arcane&&G.an%10===0){ p.scd-=2; G.ev.push(['sfx','arcane',p.x,p.y]); }
      if(X.bolt&&G.an%6===0){ const L=G.mobs.filter(m=>m.hp>0&&m.st!=='in'&&hyp(m.x-p.x,m.y-p.y)<7).sort((u,v)=>hyp(u.x-p.x,u.y-p.y)-hyp(v.x-p.x,v.y-p.y)).slice(0,3); if(L.length) G.ev.push(['sfx','storm',p.x,p.y]); for(const m of L){ G.ev.push(['bolt',m.x,m.y]); hit(G,m,dmg*2.5,{noproc:1,c:'bolt'}); } }
      if(X.dragon&&G.an%8===0){ G.ev.push(['sfx','breath',p.x,p.y,ang]); for(const m of G.mobs.slice()){ if(m.hp<=0||m.st==='in') continue; const dx=m.x-p.x,dy=m.y-p.y,dd=hyp(dx,dy); if(dd>4.2+m.r) continue; let da=Math.atan2(dy,dx)-ang; while(da>Math.PI) da-=2*Math.PI; while(da<-Math.PI) da+=2*Math.PI; if(Math.abs(da)<=.8||dd<m.r+.3){ hit(G,m,dmg*3,{noproc:1,c:'fire'}); if(m.hp>0) m.burn=3; } } } }
    p.acd=w.cd/((G.fyT>0?1.4:1)*(1+((S.aspd||0)+(S.ragespd&&G.rage>0?S.ragespd*G.rage:0))/100)*(p.haste>0?1+(S.dashhaste||0)/100:1)*(G.khT>0?1.3:1)*(F.f_berserk&&p.hp<=p.max*.5?1.3:1)); G.sure=0; };
  const skill=(G,tg)=>{ const p=G.p,S=G.S,w=G.w,a=atkOf(G)*(1+(S.skilld||0)/100),sk=w.sk,area=1+(S.area||0)/100; G.ev.push(['skill',p.x,p.y,G.wp]);
    const kt=sk[4]; if(kt==='spin'){ swing(G,0,2.3*area,7,sk[3]*a,{c:'skill'}); p.sw=6.3; }
    else if(kt==='leap'){ const t=tg||nearest(G,p.x,p.y,7); if(t){ const dx=t.x-p.x,dy=t.y-p.y,d=hyp(dx,dy)||1; p.x=clamp(t.x-dx/d*(t.r+.5),.4,G.W-.4); p.y=clamp(t.y-dy/d*(t.r+.5),.4,G.H-.4); p.inv=Math.max(p.inv,.4); for(let i=0;i<3;i++) if(t.hp>0) hit(G,t,sk[3]*a,{c:'skill'}); } else return false; }
    else if(kt==='meteor'){ const n=G.flags.f_meteor3?3:1; for(let i=0;i<n;i++){ const t=i?nearest(G,p.x+(rnd(G)-.5)*6,p.y+(rnd(G)-.5)*6):tg; const x=t?t.x:p.x+p.fx*3,y=t?t.y:p.y+p.fy*3; tele(G,{k:'circ',x,y,r:1.8*area,T:.55+i*.15,mine:1,dmg:sk[3]*a}); } }
    else if(kt==='pierce'){ const ang=tg?Math.atan2(tg.y-p.y,tg.x-p.x):Math.atan2(p.fy,p.fx); shoot(G,ang,17,sk[3]*a,{pierce:99,life:.65,r:.5*Math.sqrt(area),wave:1}); }
    else if(kt==='quake'){ const rr=3.2*area; G.ev.push(['boom',p.x,p.y,rr]); for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&hyp(m.x-p.x,m.y-p.y)<rr+m.r){ hit(G,m,sk[3]*a,{c:'skill'}); if(m.hp>0&&!m.boss&&m.st==='move'){ m.st='wind'; m.tt=1.3; } } }
    else if(kt==='reap'){ const n=swing(G,0,2.9*area,7,sk[3]*a,{c:'skill'}); p.sw=6.3; p.hp=Math.min(p.max,p.hp+p.max*.025*Math.min(8,n)); }
    else if(kt==='flurry'){ const t=tg||nearest(G,p.x,p.y,6); if(!t) return false; const dx=t.x-p.x,dy=t.y-p.y,d=hyp(dx,dy)||1,ang=Math.atan2(dy,dx); p.x=clamp(t.x-dx/d*(t.r+.5),.4,G.W-.4); p.y=clamp(t.y-dy/d*(t.r+.5),.4,G.H-.4); p.inv=Math.max(p.inv,.5); for(let i=0;i<6;i++) swing(G,ang,1.7*area,2.4,sk[3]*a,{c:'skill'}); }
    else { const ang=tg?Math.atan2(tg.y-p.y,tg.x-p.x):Math.atan2(p.fy,p.fx); for(let i=0;i<12;i++) shoot(G,ang+(i-5.5)*.09,14,sk[3]*a,{pierce:1+(S.pierce||0),life:.7}); }
    p.scd=sk[2]*Math.max(.3,1-(S.skillcd||0)/100); if(G.X.star){ const L=G.mobs.filter(m=>m.hp>0&&m.st!=='in').sort((u,v)=>hyp(u.x-p.x,u.y-p.y)-hyp(v.x-p.x,v.y-p.y)).slice(0,3); for(const m of L) G.ev.push(['sfx','starfall',m.x,m.y]); for(const m of L) tele(G,{k:'circ',x:m.x,y:m.y,r:1.2,T:.35,mine:1,dmg:atkOf(G)*G.w.dmg*2}); } if(S.afterskill) G.askT=4; if(S.skillreset&&rnd(G)*100<S.skillreset){ p.scd*=.5; G.ev.push(['sfx','skr',p.x,p.y]); } return true; };
  /* ── 적의 움직임 ── 쏘는 예고(aim)는 예고선이 마지막에 가리킨 쪽으로 쏜다. 예고에 src를 단 적이 예고 중에 쓰러지면 그 공격은 나가지 않는다 */
  const eshot=(G,x,y,ang,sp,dmg,r)=>G.eshots.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,r:r||.18,dmg,life:5});
  const mobAct=(G,m,dt)=>{ const p=G.p,d=MOB[m.t],dx=p.x-m.x,dy=p.y-m.y,dist=hyp(dx,dy)||1,sl=m.slow>0?1-Math.min(.7,(G.S.chill||0)/100):1,sp=m.sp*sl*(m.el&&!m.boss?1.1:1);
    const mv=(ux,uy,s)=>{ m.x=clamp(m.x+ux*s*dt,m.r,G.W-m.r); m.y=clamp(m.y+uy*s*dt,m.r,G.H-m.r); };
    if(m.st==='in'){ m.tt-=dt; if(m.tt<=0) m.st='move'; return; }
    if(m.st==='dash'){ mv(m.ux,m.uy,m.ds); m.tt-=dt; if(m.tt<=0){ m.st='move'; m.cd=1.4+rnd(G); } return; }
    if(m.st==='wind'){ m.tt-=dt; if(m.tt<=0){ m.st='move'; } return; }
    if(m.af==='regen'&&m.hp<m.max) m.hp=Math.min(m.max,m.hp+m.max*NK_.N.affix.regen/100*dt);
    m.cd-=dt*sl; const a=d.atk,dm=d.dmg*(m.el?K.elite[1]:1);
    if(a==='bite'){ if(dist>m.r+p.r+.25) mv(dx/dist,dy/dist,sp); else if(m.cd<=0){ tele(G,{k:'circ',x:m.x,y:m.y,r:m.r+.75,T:.45,dmg:dm,src:m,follow:m}); m.st='wind'; m.tt=.5; m.cd=1.1+rnd(G)*.5; } }
    else if(a==='charge'){ if(m.cd<=0&&dist<8){ const ux=dx/dist,uy=dy/dist,len=Math.min(7,dist+2.5); tele(G,{k:'line',x:m.x,y:m.y,x2:m.x+ux*len,y2:m.y+uy*len,w:m.r*2+.2,T:.75,dmg:dm,src:m,then:()=>{ m.st='dash'; m.ux=ux; m.uy=uy; m.ds=len/.22; m.tt=.22; }}); m.st='wind'; m.tt=.75; } else if(dist>3) mv(dx/dist,dy/dist,sp); }
    else if(a==='shot'){ if(dist<3.2) mv(-dx/dist,-dy/dist,sp); else if(dist>6.5) mv(dx/dist,dy/dist,sp); if(m.cd<=0&&dist<9){ tele(G,{k:'aim',x:m.x,y:m.y,ang:Math.atan2(dy,dx),len:Math.min(9,dist+1),T:.6,follow:m,src:m,then:function(){ eshot(G,m.x,m.y,this.ang,6.5,dm); }}); m.st='wind'; m.tt=.62; m.cd=1.9+rnd(G); } }
    else if(a==='blast'){ if(dist>1.1) mv(dx/dist,dy/dist,sp); else { tele(G,{k:'circ',x:m.x,y:m.y,r:1.9,T:.7,dmg:dm,src:m,follow:m,then:()=>{ if(m.hp>0){ m.hp=0; G.ev.push(['kill',m.x,m.y,m.c,0]); G.kills++; } }}); m.st='wind'; m.tt=.75; } }
    else if(a==='hex'){ if(dist<4) mv(-dx/dist,-dy/dist,sp); else if(dist>7.5) mv(dx/dist,dy/dist,sp); if(m.cd<=0){ tele(G,{k:'circ',x:p.x,y:p.y,r:1.5,T:.85,dmg:dm,src:m}); m.cd=2.4+rnd(G); } }
    else if(a==='slam'){ if(dist>m.r+p.r+.9) mv(dx/dist,dy/dist,sp); else if(m.cd<=0){ tele(G,{k:'circ',x:m.x,y:m.y,r:2.3,T:.8,dmg:dm,src:m}); m.st='wind'; m.tt=.9; m.cd=2+rnd(G); } }
    else if(a==='call'){ if(dist<5) mv(-dx/dist,-dy/dist,sp); if(m.cd<=0&&G.mobs.length<26){ for(let i=0;i<2;i++){ const c=addMob(G,'bat',clamp(m.x+(rnd(G)-.5)*2,.5,G.W-.5),clamp(m.y+(rnd(G)-.5)*2,.5,G.H-.5)); c.tt=.6; } G.ev.push(['call',m.x,m.y]); m.cd=5; } }
    else if(a==='orbit'){ const want=3.2,tx=-dy/dist,ty=dx/dist,k=dist>want+.6?1:dist<want-.6?-1:0; mv(tx*.8+dx/dist*k*.6,ty*.8+dy/dist*k*.6,sp); if(m.cd<=0&&dist<7){ tele(G,{k:'aim',x:m.x,y:m.y,ang:Math.atan2(dy,dx),len:Math.min(7,dist+1),T:.4,follow:m,src:m,then:function(){ eshot(G,m.x,m.y,this.ang,5,dm); }}); m.cd=1.6+rnd(G)*.6; } }   /* 도깨비불도 예고선을 띄운 뒤에 쏜다(모든 적의 공격은 예고가 먼저) */
    else if(a==='leap'){ if(m.cd<=0&&dist<6.5&&dist>1.5){ const tx=p.x,ty=p.y; tele(G,{k:'circ',x:tx,y:ty,r:1.6,T:.7,dmg:dm,src:m,then:()=>{ if(m.hp>0){ m.x=clamp(tx,m.r,G.W-m.r); m.y=clamp(ty,m.r,G.H-m.r); } }}); m.st='wind'; m.tt=.75; m.cd=2.4+rnd(G); } else if(dist>m.r+p.r+.6) mv(dx/dist,dy/dist,sp); }
    else if(a==='blink'){ if(m.cd<=0&&dist<9){ const an=rnd(G)*6.283; m.x=clamp(p.x+Math.cos(an)*1.5,m.r,G.W-m.r); m.y=clamp(p.y+Math.sin(an)*1.5,m.r,G.H-m.r); G.ev.push(['call',m.x,m.y]); tele(G,{k:'circ',x:m.x,y:m.y,r:m.r+1,T:.6,dmg:dm,src:m,follow:m}); m.st='wind'; m.tt=.65; m.cd=3.2+rnd(G); } else if(dist>2.5) mv(dx/dist,dy/dist,sp*.6); }
    else if(a==='mortar'){ if(dist<4) mv(-dx/dist,-dy/dist,sp); else if(dist>8) mv(dx/dist,dy/dist,sp); if(m.cd<=0){ for(let i=0;i<3;i++) tele(G,{k:'circ',x:clamp(p.x+(i?(rnd(G)-.5)*3.4:0),.8,G.W-.8),y:clamp(p.y+(i?(rnd(G)-.5)*3.4:0),.8,G.H-.8),r:1.3,T:.9+i*.25,dmg:dm,src:m}); m.cd=3.4+rnd(G); } }
    else if(a==='snipe'){ if(dist<5) mv(-dx/dist,-dy/dist,sp); if(m.cd<=0){ tele(G,{k:'aim',x:m.x,y:m.y,ang:Math.atan2(dy,dx),len:14,T:1.1,follow:m,track:0,src:m,then:function(){ eshot(G,m.x,m.y,this.ang,13,dm,.2); }}); m.st='wind'; m.tt=1.15; m.cd=3+rnd(G); } }
    else if(a==='mend'){ if(dist<5) mv(-dx/dist,-dy/dist,sp); if(m.cd<=0){ let n=0; for(const q of G.mobs) if(q!==m&&q.hp>0&&!q.boss&&q.hp<q.max&&hyp(q.x-m.x,q.y-m.y)<4.5){ q.hp=Math.min(q.max,q.hp+q.max*.1); n++; G.ev.push(['sfx','mend',q.x,q.y]); } if(n) G.ev.push(['call',m.x,m.y]); m.cd=3.5; } }
    else if(a==='burst'){ if(m.cd<=0){ const off=rnd(G)*6.28,n=8; tele(G,{k:'circ',x:m.x,y:m.y,r:m.r+.3,T:.6,src:m,cast:1,off:off,n:n,then:()=>{ for(let i=0;i<n;i++) eshot(G,m.x,m.y,off+i/n*6.283,4.2,dm); }}); m.cd=2.8; } } };
  const bossAct=(G,m,dt)=>{ const p=G.p,b=BOSS[m.bi],dx=p.x-m.x,dy=p.y-m.y,dist=hyp(dx,dy)||1,rage=m.hp<m.max*.5,dm=10+m.bi*3;
    const mv=(ux,uy,s)=>{ m.x=clamp(m.x+ux*s*dt,m.r,G.W-m.r); m.y=clamp(m.y+uy*s*dt,m.r,G.H-m.r); };
    if(m.st==='in'){ m.tt-=dt; if(m.tt<=0) m.st='move'; return; }
    if(m.st==='dash'){ mv(m.ux,m.uy,m.ds); m.tt-=dt; if(m.tt<=0){ m.st='move'; if(m.q>0){ m.q--; m.cd=.15; m.again=1; } else m.cd=rage?1.1:1.8; } return; }   /* 연속 돌진이 끝나면 다른 패턴처럼 쉬는 틈을 둔다 */
    if(m.st==='wind'){ m.tt-=dt; if(m.tt<=0) m.st='move'; return; }
    if(dist>3.5) mv(dx/dist,dy/dist,m.sp*(m.slow>0?.75:1));
    m.cd-=dt; if(m.cd>0) return;
    const charge=()=>{ const ddx=p.x-m.x,ddy=p.y-m.y,dd=hyp(ddx,ddy)||1,ux=ddx/dd,uy=ddy/dd,len=Math.min(9,dd+2.5); tele(G,{k:'line',x:m.x,y:m.y,x2:m.x+ux*len,y2:m.y+uy*len,w:m.r*2+.2,T:.6,dmg:dm*1.3,src:m,then:()=>{ m.st='dash'; m.ux=ux; m.uy=uy; m.ds=len/.2; m.tt=.2; }}); m.st='wind'; m.tt=.6; };
    if(m.again){ m.again=0; charge(); return; }
    const pat=b.pat[m.pi%b.pat.length]; m.pi++; const rest=rage?1.1:1.8; G.ev.push(['bosspat',m.x,m.y,pat]);
    if(pat==='charge3'){ m.q=rage?3:2; charge(); m.cd=rest; }
    else if(pat==='radial'||pat==='radial2'){ const waves=pat==='radial2'?(rage?4:3):2,n=10+m.bi*2; for(let w=0;w<waves;w++){ const off=w*.3; tele(G,{k:'circ',x:m.x,y:m.y,r:m.r+.4,T:.6+w*.5,follow:m,src:m,cast:1,off:off,n:n,then:()=>{ for(let i=0;i<n;i++) eshot(G,m.x,m.y,off+i/n*6.283,3.8+m.bi*.25,dm); }}); } m.st='wind'; m.tt=.6+waves*.5; m.cd=rest; }
    else if(pat==='aim'){ const n=rage?5:3; for(let i=0;i<n;i++){ tele(G,{k:'aim',x:m.x,y:m.y,ang:0,len:10,T:.5+i*.3,follow:m,track:1,lock:.2,spread:[-.16,0,.16],src:m,then:function(){ for(const o of [-.16,0,.16]) eshot(G,m.x,m.y,this.ang+o,7,dm); }}); } m.st='wind'; m.tt=.5+n*.3; m.cd=rest; }
    else if(pat==='rain'){ const n=rage?9:6; for(let i=0;i<n;i++){ const onMe=i%2===0; tele(G,{k:'circ',x:onMe?p.x+(rnd(G)-.5)*1.5:1+rnd(G)*(G.W-2),y:onMe?p.y+(rnd(G)-.5)*1.5:1+rnd(G)*(G.H-2),r:1.4,T:.8+i*.22,dmg:dm*1.2,src:m}); } m.cd=rest+1; }
    else if(pat==='spokes'){ const n=rage?8:6,off=rnd(G)*6.28,L=Math.max(G.W,G.H); for(let r=0;r<2;r++) for(let i=0;i<n;i++){ const a=off+i/n*6.283+r*(3.1416/n); tele(G,{k:'line',x:m.x,y:m.y,x2:m.x+Math.cos(a)*L,y2:m.y+Math.sin(a)*L,w:.7,T:.9+r*.8,dmg:dm*1.2,src:m}); } m.st='wind'; m.tt=1.7; m.cd=rest; }
    else if(pat==='leap'){ const tx=p.x,ty=p.y; tele(G,{k:'circ',x:tx,y:ty,r:2.2,T:1,dmg:dm*1.3,src:m,then:()=>{ m.x=clamp(tx,m.r,G.W-m.r); m.y=clamp(ty,m.r,G.H-m.r); const n=rage?12:8,off=rnd(G)*6.28; for(let i=0;i<n;i++) eshot(G,m.x,m.y,off+i/n*6.283,4,dm); }}); m.st='wind'; m.tt=.95; m.cd=rest; }
    else if(pat==='spiral'){ const n=rage?22:14,off=rnd(G)*6.28; for(let i=0;i<n;i++) tele(G,{k:'circ',x:m.x,y:m.y,r:m.r+.2,T:.5+i*.11,follow:m,src:m,cast:1,off:off+i*.45,n:2,then:()=>{ eshot(G,m.x,m.y,off+i*.45,4.4,dm); eshot(G,m.x,m.y,off+i*.45+3.1416,4.4,dm); }}); m.st='wind'; m.tt=.5+n*.11; m.cd=rest; }
    else if(pat==='wall'){ const near=(n,s,c,R)=>{ const L=[]; for(let i=0;i<n;i++) if(Math.abs((i+.5)*s-c)<=R) L.push(i); return L.length?L:[clamp(Math.floor(c/s),0,n-1)]; };   /* 벽의 틈은 예고 시간 안에 걸어서 닿는 줄 가운데에서 고른다(세로로 긴 방에서 먼 끝 줄이 틈이면 대시 없이는 피할 수 없었다) */
      const rows=Math.max(4,Math.floor(G.H/1.6)),hh=G.H/rows,GR=near(rows,hh,p.y,5),gap=GR[Math.floor(rnd(G)*GR.length)]; for(let i=0;i<rows;i++) if(i!==gap) tele(G,{k:'line',x:0,y:(i+.5)*hh,x2:G.W,y2:(i+.5)*hh,w:hh*.9,T:1.6,dmg:dm*1.1,src:m});
      if(rage){ const cols=Math.max(4,Math.floor(G.W/1.6)),ww=G.W/cols,GC=near(cols,ww,p.x,6.5),g2=GC[Math.floor(rnd(G)*GC.length)]; for(let i=0;i<cols;i++) if(i!==g2) tele(G,{k:'line',x:(i+.5)*ww,y:0,x2:(i+.5)*ww,y2:G.H,w:ww*.9,T:2.9,dmg:dm*1.1,src:m}); } m.cd=rest+(rage?1.6:.6); }
    else if(pat==='chase'){ const go=i=>{ tele(G,{k:'circ',x:p.x,y:p.y,r:1.3,T:.65,dmg:dm,src:m,then:()=>{ if(i>1&&m.hp>0) go(i-1); }}); }; go(rage?6:4); m.cd=rest+1.2; }
    else if(pat==='fan'){ const n=rage?4:3; for(let i=0;i<n;i++) tele(G,{k:'aim',x:m.x,y:m.y,ang:0,len:8,T:.55+i*.45,follow:m,track:1,lock:.25,spread:[-.6,-.4,-.2,0,.2,.4,.6],src:m,then:function(){ for(let j=-3;j<=3;j++) eshot(G,m.x,m.y,this.ang+j*.2,5.5,dm); }}); m.st='wind'; m.tt=.55+n*.45; m.cd=rest; }
    else if(pat==='cage'){ const n=8,cx=p.x,cy=p.y,off=rnd(G)*6.28; for(let i=0;i<n;i++) tele(G,{k:'circ',x:clamp(cx+Math.cos(off+i/n*6.283)*3,.5,G.W-.5),y:clamp(cy+Math.sin(off+i/n*6.283)*3,.5,G.H-.5),r:1.25,T:.9,dmg:dm*1.2,src:m}); tele(G,{k:'circ',x:cx,y:cy,r:rage?2.2:1.8,T:1.7,dmg:dm*1.4,src:m}); m.cd=rest+.8; }
    else if(pat.startsWith('summon')){ const q=pat.split(':'),n=+q[2]; if(G.mobs.length<22) for(let i=0;i<n;i++){ const s=spawnAt(G); addMob(G,q[1],s[0],s[1]); } m.cd=rest; } };
  /* 줄 예고에 맞았는가: 그려진 띠(길이 × 너비)에 몸이 걸쳐야 맞는다. 띠 끝 너머로 너비의 절반만큼 둥글게 넓어지지 않는다(돌진 예고 끝 너머에 서 있어도 맞던 것) */
  const inLine=(px,py,pr,t)=>{ const dx=t.x2-t.x,dy=t.y2-t.y,l2=dx*dx+dy*dy||1,e=pr*.6/Math.sqrt(l2); let u=((px-t.x)*dx+(py-t.y)*dy)/l2; if(u<-e||u>1+e) return false; u=clamp(u,0,1); return hyp(px-(t.x+dx*u),py-(t.y+dy*u))<=t.w/2+pr*.6; };
  /* 한 걸음. inp = {mx,my(-1~1), atk, dash, skill} */
  const step=(G,dt,inp)=>{ if(G.done) return; const p=G.p,S=G.S; G.t+=dt; G.ev.length=0; if(G.gold0==null) G.gold0=inp.gold0||0; if(G.dealt==null) G.dealt=0;
    /* 물결 */
    if(G.wi<G.waves.length){ const alive=G.mobs.some(m=>m.hp>0); if(!alive){ G.wt-=dt; if(G.wt<=0){ for(const [t,c] of G.waves[G.wi]){ if(t==='boss') addBoss(G,c); else if(t==='elite'){ const s=spawnAt(G); addMob(G,c,s[0],s[1],{elite:1}); } else for(let i=0;i<c;i++){ const s=spawnAt(G); addMob(G,t,s[0],s[1]); } } G.wi++; G.wt=.9; G.ev.push(['wave',G.wi,G.waves.length]); } } }
    else if(!G.mobs.some(m=>m.hp>0)&&!G.tele.some(t=>t.then&&!t.mine&&!(t.src&&t.src.hp<=0))){ G.done=1; G.win=1; if(G.mut) G.gold+=6+G.f; G.ev.push(['clear']); return; }
    if(G.mut==='hazard'&&G.mobs.some(m=>m.hp>0)){ G.hzT=(G.hzT==null?2:G.hzT)-dt; if(G.hzT<=0){ G.hzT=2.2; for(let i=0;i<2;i++) tele(G,{k:'circ',x:i?1+rnd(G)*(G.W-2):clamp(p.x+(rnd(G)-.5)*2,1,G.W-1),y:i?1+rnd(G)*(G.H-2):clamp(p.y+(rnd(G)-.5)*2,1,G.H-1),r:1.4,T:1.2,dmg:8+G.f*.3}); } }
    if(G.t<.05&&p.sh<=0&&S.shield) p.sh=S.shield;
    /* 나: 입력 길이가 1을 넘으면(키보드 대각선) 1로 줄이고, 대시 방향 · 바라보는 쪽은 줄인 길이로 나눈다(대각선 대시도 같은 거리) */
    let mx=inp.mx||0,my=inp.my||0,ml=hyp(mx,my); if(ml>1){ mx/=ml; my/=ml; ml=1; }
    p.acd-=dt; p.scd-=dt; p.dcd-=dt; p.inv-=dt; p.haste-=dt; p.swing-=dt; if(G.combo>0){ G.comboT-=dt; if(G.comboT<=0) G.combo=0; }
    if(G.rage>0){ G.rageT-=dt; if(G.rageT<=0) G.rage=0; } if(G.askT>0) G.askT-=dt; if(G.dgT>0) G.dgT-=dt; if(G.khT>0) G.khT-=dt; if(G.gdT>0) G.gdT-=dt; if(G.ctT>0) G.ctT-=dt; if(G.erT>0) G.erT-=dt; if(G.gsT>0) G.gsT-=dt; if(G.fyT>0) G.fyT-=dt; if(G.blT>0) G.blT-=dt; if(G.aiT>0) G.aiT-=dt;
    if(G.X.holy){ G.hoT=(G.hoT==null?5:G.hoT)-dt; if(G.hoT<=0){ G.hoT=5; p.hp=Math.min(p.max,p.hp+p.max*.03); G.ev.push(['sfx','holy',p.x,p.y,3]); blast(G,p.x,p.y,3,atkOf(G)*G.w.dmg*1.5,{c:'skill'},null,'-'); } }
    if(S.shregen){ G.shT=(G.shT===undefined?6:G.shT)-dt; if(G.shT<=0){ G.shT=6; p.sh=Math.max(p.sh,Math.min((S.shield||0)+S.shregen*3,p.sh+S.shregen)); } }   /* 보호막을 얻는 일은 이미 가진 보호막을 줄이지 않는다(상한은 새로 얻는 몫에만) */
    if(inp.potion&&G.pot>0&&p.hp>0&&p.hp<p.max){ G.pot--; p.hp=Math.min(p.max,p.hp+p.max*NK_.N.heal.potion); G.ev.push(['heal',p.x,p.y]); }
    if(p.dn<p.dmax){ p.dr-=dt; if(p.dr<=0){ p.dn++; p.dr=p.dn<p.dmax?p.drT:0; } }
    if(inp.dash&&p.dn>0&&p.dt<=0){ const ux=ml>.15?mx/ml:p.fx,uy=ml>.15?my/ml:p.fy; p.dt=K.dash[0]; p.dvx=ux*K.dash[1]; p.dvy=uy*K.dash[1]; p.dn--; if(p.dr<=0) p.dr=p.drT; p.inv=Math.max(p.inv,K.dash[3]); p.haste=2; p.dhit=[]; if(S.dodgeatk) G.dgT=3; if(G.flags.f_dashatk) G.dpow=1; if(G.flags.f_dashwave) shoot(G,Math.atan2(uy,ux),14,atkOf(G)*G.w.dmg*1.2,{pierce:99,life:.45,r:.5,wave:1,kid:1}); if(G.flags.f_afterimg){ G.aiT=2; G.ev.push(['sfx','after2',p.x,p.y]); } if(G.flags.f_firetrail) blast(G,p.x,p.y,1.6,atkOf(G)*G.w.dmg,{c:'fire'},q=>{ q.burn=3; },'trail'); if(G.X.swift) G.ev.push(['sfx','after',p.x,p.y]); if(G.X.swift) tele(G,{k:'circ',x:p.x,y:p.y,r:1.8,T:.3,mine:1,dmg:atkOf(G)*G.w.dmg*2}); G.ev.push(['dash',p.x,p.y]); }
    if(p.dt>0){ p.dt-=dt; p.x+=p.dvx*dt; p.y+=p.dvy*dt; if(S.dashd) for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&!p.dhit.includes(m.id)&&hyp(m.x-p.x,m.y-p.y)<m.r+p.r+.3){ p.dhit.push(m.id); hit(G,m,atkOf(G)*G.w.dmg*S.dashd/100,{c:'skill'}); } }
    else { const sp=K.speed*(1+(S.mv||0)/100); p.x+=mx*sp*dt; p.y+=my*sp*dt; if(ml>.15){ p.fx=mx/ml; p.fy=my/ml; } }
    p.x=clamp(p.x,p.r,G.W-p.r); p.y=clamp(p.y,p.r,G.H-p.r);
    const rng=(G.w.proj||G.flags.f_shuri?(G.w.proj?G.w.range:6)*(1+(S.range||0)/100):G.w.range*(1+(S.area||0)/100))+(G.w.proj||G.flags.f_shuri||G.w.slam?.2:0), tg=nearest(G,p.x,p.y,rng);   /* 휘두르는 근접 무기는 칼이 닿는 거리 안의 적만 노린다(0.2칸 밖의 적을 노려 허공을 베고 쿨타임만 돌던 것) */
    if(inp.atk&&p.acd<=0&&(tg||inp.manual)) attack(G,tg);
    if(inp.skill&&p.scd<=0){ const far=nearest(G,p.x,p.y,9); const kt=G.w.sk[4],near=kt==='spin'||kt==='quake'||kt==='reap'; if(near?nearest(G,p.x,p.y,2.6):far) skill(G,far); }
    if(S.regen){ p.hp=Math.min(p.max,p.hp+S.regen*dt); }
    /* 유물이 스스로 하는 일 */
    const a=atkOf(G)*G.w.dmg;
    if(S.orbit>=1){ G.orb+=dt*3.2; const n=Math.floor(S.orbit); G.orbT=(G.orbT||0)-dt; if(G.orbT<=0){ G.orbT=.25; for(let i=0;i<n;i++){ const ang=G.orb+i/n*6.283,ox=p.x+Math.cos(ang)*1.5,oy=p.y+Math.sin(ang)*1.5; for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&hyp(m.x-ox,m.y-oy)<m.r+.35) hit(G,m,a*(.35+(S.orbd||0)/100),{noproc:1,c:'blade'}); } } }
    if(S.bolt){ G.boltT-=dt; if(G.boltT<=0){ const L=G.mobs.filter(m=>m.hp>0&&m.st!=='in'); if(L.length){ const m=L[Math.floor(rnd(G)*L.length)]; G.ev.push(['bolt',m.x,m.y]); hit(G,m,atkOf(G)*22*S.bolt/100,{noproc:1,c:'bolt'}); G.boltT=3*Math.max(.3,1-(S.boltcd||0)/100); } else G.boltT=.3; } }   /* 낙뢰 쿨타임 감소는 스킬 · 대시처럼 70%까지(100%를 넘기면 매 걸음 떨어졌다) */
    if(S.nova){ G.novaT-=dt; if(G.novaT<=0){ if(nearest(G,p.x,p.y,3)){ G.ev.push(['nova',p.x,p.y,3]); for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&hyp(m.x-p.x,m.y-p.y)<3+m.r){ m.slow=3; hit(G,m,atkOf(G)*22*S.nova/100,{noproc:1,c:'frost'}); } G.novaT=5*(1-(S.novacd||0)/100); } else G.novaT=.3; } }
    if(S.aura){ G.auraT-=dt; if(G.auraT<=0){ G.auraT=.5; for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&hyp(m.x-p.x,m.y-p.y)<2.2+m.r) hit(G,m,atkOf(G)*22*S.aura/100*.5,{dot:1,noproc:1}); } }
    /* 내 탄 */
    for(const s of G.shots){ s.x+=s.vx*dt; s.y+=s.vy*dt; s.life-=dt; if(s.x<0||s.y<0||s.x>G.W||s.y>G.H) s.life=0; if(s.life<=0) continue;
      for(const m of G.mobs){ if(m.hp<=0||m.st==='in'||s.hit.includes(m.id)) continue; if(hyp(m.x-s.x,m.y-s.y)<m.r+s.r){ s.hit.push(m.id); hit(G,m,s.dmg,s.sure?{sure:1}:null);
          if(G.flags.f_split&&!s.kid){ s.kid=1; const sa=Math.atan2(s.vy,s.vx),sv=hyp(s.vx,s.vy); for(const o2 of [-.55,.55]) G.shots.push({x:s.x,y:s.y,vx:Math.cos(sa+o2)*sv,vy:Math.sin(sa+o2)*sv,r:s.r,dmg:s.dmg*.5,pierce:0,life:.4,hit:[m.id],kid:1}); }
          if(s.splash){ G.ev.push(['boom',s.x,s.y,s.splash]); for(const q of G.mobs.slice()) if(q.hp>0&&q!==m&&hyp(q.x-s.x,q.y-s.y)<s.splash+q.r) hit(G,q,s.dmg*.5,{noproc:1}); }
          if(s.pierce-->0) continue; s.life=0; break; } } }
    G.shots=G.shots.filter(s=>s.life>0);
    /* 적 */
    for(const m of G.mobs.slice()){ if(m.hp<=0) continue; m.flash-=dt; if(m.slow>0) m.slow-=dt; if(m.mark>0) m.mark-=dt; if(m.weak>0) m.weak-=dt;
      if(m.bleed>0){ m.bleed-=dt; hit(G,m,atkOf(G)*22*(S.bleed||0)/100*dt,{dot:1,noproc:1}); if(m.hp<=0) continue; }
      if(m.burn>0){ m.burn-=dt; hit(G,m,atkOf(G)*22*(S.burn||0)/100*(1+(S.burnx||0)/100)*dt,{dot:1,noproc:1}); if(m.hp<=0) continue; }
      if(m.pois>0){ m.poisT-=dt; if(m.poisT<=0) m.pois=0; else hit(G,m,atkOf(G)*22*(S.poison||0)/100*(1+(S.poisonx||0)/100)*m.pois*dt,{dot:1,noproc:1}); if(m.hp<=0) continue; }
      if(m.boss) bossAct(G,m,dt); else mobAct(G,m,dt); }
    /* 서로 겹치지 않게 살짝 민다. 같은 자리에 겹친 둘도 떼어 놓고, 밀려도 방 밖으로 나가지 않는다(밖에 선 적은 탄이 닿지 않는다) */
    for(let i=0;i<G.mobs.length;i++){ const a2=G.mobs[i]; if(a2.hp<=0||a2.st==='dash') continue; for(let j=i+1;j<G.mobs.length;j++){ const b=G.mobs[j]; if(b.hp<=0||b.st==='dash') continue; const dx=b.x-a2.x,dy=b.y-a2.y,d=hyp(dx,dy)||.01,o=a2.r+b.r-d; if(o>0){ const ux=dx||dy?dx/d:1,uy=dx||dy?dy/d:0,ka=a2.boss||a2.sp===0?0:.5,kb=b.boss||b.sp===0?0:.5; a2.x-=ux*o*ka; a2.y-=uy*o*ka; b.x+=ux*o*kb; b.y+=uy*o*kb; } } }
    for(const m of G.mobs) if(m.hp>0){ m.x=clamp(m.x,m.r,G.W-m.r); m.y=clamp(m.y,m.r,G.H-m.r); }
    G.mobs=G.mobs.filter(m=>m.hp>0);
    /* 예고 → 맞음. 예고를 낸 적이 쓰러지면 그 예고는 바로 지운다(끝까지 차오른 뒤 아무 일 없이 사라져 괜히 피하게 하던 것) */
    for(const t of G.tele){ if(t.src&&t.src.hp<=0&&!t.mine){ t.dead=1; continue; } t.t+=dt; if(t.follow&&t.follow.hp>0&&(t.k==='circ'||t.k==='aim')){ t.x=t.follow.x; t.y=t.follow.y; } if(t.k==='aim'&&(t.track?t.t<t.T-(t.lock||0):t.t<t.T*.6)&&t.follow) t.ang=Math.atan2(p.y-t.y,p.x-t.x);
      if(t.t>=t.T){ t.dead=1;
        if(t.mine){ G.ev.push(['boom',t.x,t.y,t.r]); for(const m of G.mobs.slice()) if(m.hp>0&&m.st!=='in'&&hyp(m.x-t.x,m.y-t.y)<t.r+m.r) hit(G,m,t.dmg,{c:'skill'}); continue; }
        if(t.dmg){ const inside=t.k==='circ'?hyp(p.x-t.x,p.y-t.y)<=t.r+p.r*.5:t.k==='line'?inLine(p.x,p.y,p.r,t):false; if(inside) hurt(G,t.dmg,t.src); G.ev.push(['tfx',t.k,t.x,t.y,t.r||0]); }
        if(t.then) t.then.call(t); } }
    G.tele=G.tele.filter(t=>!t.dead);
    /* 적의 탄 */
    for(const s of G.eshots){ s.x+=s.vx*dt; s.y+=s.vy*dt; s.life-=dt; if(s.x<-.5||s.y<-.5||s.x>G.W+.5||s.y>G.H+.5) s.life=0; else if(hyp(s.x-p.x,s.y-p.y)<s.r+p.r*.7){ if(p.inv<=0){ hurt(G,s.dmg,null); s.life=0; } } }
    G.eshots=G.eshots.filter(s=>s.life>0);
    /* 너무 길어지면(8분) 남은 적이 스스로 무너진다 */
    if(G.t>480) for(const m of G.mobs) m.hp-=m.max*dt*.2; };
  /* 점검용 자동 조작: 예고를 피해 다니며 싸운다 */
  const bot=G=>{ const p=G.p; let mx=0,my=0,dash=false; for(const t of G.tele){ if(t.mine||!t.dmg) continue; const left=t.T-t.t; if(left>.9) continue;
      if(t.k==='circ'){ const dx=p.x-t.x,dy=p.y-t.y,d=hyp(dx,dy)||.01; if(d<t.r+.8){ mx+=dx/d*2; my+=dy/d*2; if(left<.25&&d<t.r+.3) dash=true; } }
      else if(t.k==='line'){ const dx=t.x2-t.x,dy=t.y2-t.y,l=hyp(dx,dy)||1,nx=-dy/l,ny=dx/l,s=(p.x-t.x)*nx+(p.y-t.y)*ny; if(Math.abs(s)<t.w/2+.8&&inLine(p.x,p.y,p.r+1,t)){ const sg=s>=0?1:-1; mx+=nx*sg*2; my+=ny*sg*2; if(left<.2) dash=true; } } }
    for(const s of G.eshots){ const dx=p.x-s.x,dy=p.y-s.y,d=hyp(dx,dy); if(d<1.6){ const l=hyp(s.vx,s.vy)||1,nx=-s.vy/l,ny=s.vx/l,sd=dx*nx+dy*ny>=0?1:-1; mx+=nx*sd*1.5; my+=ny*sd*1.5; } }
    const m=nearest(G,p.x,p.y); if(m&&!mx&&!my){ const dx=m.x-p.x,dy=m.y-p.y,d=hyp(dx,dy)||1,want=G.w.proj?G.w.range*.6:G.w.range*.8+m.r; if(d>want){ mx=dx/d; my=dy/d; } else if(d<want*.6){ mx=-dx/d; my=-dy/d; } }
    mx+=(G.W/2-p.x)*.05; my+=(G.H/2-p.y)*.05; return {mx,my,atk:true,dash,skill:true}; };
  NK_.sim={K,MOB,BOSS,POOL,MUT,make,step,bot,atkOf,nearest};
})();
