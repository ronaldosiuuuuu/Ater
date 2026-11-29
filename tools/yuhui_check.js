/* 유희(카드 결투) 엔진 점검: 카드 효과가 글대로 도는지, 컴퓨터끼리 여러 판을 돌려도 멈추지 않는지 본다. 쓰는 법: node tools/yuhui_check.js */
const YH=require('../game/yuhui.js'); let fail=0,n=0;
const eq=(a,b,m)=>{ n++; if(JSON.stringify(a)!==JSON.stringify(b)){ fail++; console.log('FAIL',m,'got',JSON.stringify(a),'want',JSON.stringify(b)); } };
const fill=(c)=>{ const o=c.slice(); for(const k of ['stab','aid','guard','tooth','ember','adv','count','add','mfist','k1']) if(o.length<8&&!o.includes(k)) o.push(k); return o; };
const mk=(c0,c1,w0,w1,lay)=>{ const G=YH.newGame({c:fill(c0),w:w0||[]},{c:fill(c1),w:w1||[]},{seed:7,first:0}); if(lay) G.lay=lay; return G; };
// 한 턴: a,b = 카드 이름 배열(없으면 -1), 옵션
const turn=(G,a,b,oa,ob,lay)=>{ if(lay) G.lay=lay; const pk=(i,L,o)=>Object.assign({c:L.map(k=>k===-1?-1:G.P[i].deck.findIndex(c=>c.id===k)),tg:[],pr:[],w:[]},o||{}); const ord=G.peek>=0?[1-G.peek,G.peek]:[0,1]; for(const i of ord){ const e=YH.submit(G,i,pk(i,i?b:a,i?ob:oa)); if(e) throw new Error('submit'+i+': '+e); } YH.resolve(G); return G; };
const L0=[0,1,0,1];
// 1) 찌르기 2피해 · 재사용 대기시간: 레벨 2 → 다음 턴 쉬고 그다음 턴에 다시
{ const G=mk(['stab'],['guard']); turn(G,['stab','aid'],['guard','aid'],0,0,[1,0,1,0]); eq(G.P[1].sh,0,'guard absorbed'); eq(G.P[1].hp,30,'hp after shield'); eq(G.P[0].deck[0].cd,1,'cd after 1 turn'); turn(G,['guard','tooth'],['stab','tooth'],0,0,L0); eq(G.P[0].deck[0].cd,0,'cd ready at turn 3'); }
// 2) 일반 공격: 낼 카드가 없으면
{ const G=mk([],[]); for(const c of G.P[0].deck) c.cd=5; turn(G,[-1,-1],['aid','guard'],0,0,L0); eq(G.P[0].hp,28,'basic self cost'); eq(G.P[1].hp+G.P[1].sh>=28,true,'basic dmg'); }
// 3) 화상: 불지르기 2턴 → 2턴에 걸쳐 2씩, 대분화
{ const G=mk(['arson','ember','erupt'],[]); turn(G,['arson','ember'],['aid','guard'],0,0,L0); eq(G.P[1].st.burn,2,'burn 3 then tick → 2'); eq(G.P[1].hp,28,'burn tick 2'); G.P[1].st.burn=3; const hp=G.P[1].hp,sh=G.P[1].sh; turn(G,['erupt','stab'],['tooth','add'],0,0,L0); eq(hp+sh-(G.P[1].hp+G.P[1].sh),6+2+2,'erupt 6 + stab 2 + tick 2'); }
// 4) 맹독: 중독 2턴 → 끝날 때 4
{ const G=mk(['toxic'],[]); turn(G,['toxic','aid'],['aid','guard'],0,0,L0); eq(G.P[1].hp,30,'poison no dmg yet'); turn(G,['guard','stab'],['tooth','ember'],0,0,[1,0,1,0]); eq(G.P[1].st.pois,0,'poison ended'); eq(30-G.P[1].hp,4+0,'poison burst 4 (stab hit shield 2)'); }
// 5) 반격: 앞 카드가 공격형이면 받은 피해 + 2
{ const G=mk(['counter'],['stab']); turn(G,['counter','aid'],['stab','adv'],0,0,[1,0,1,0]); eq(G.P[1].hp,30-4,'counter 2+2'); }
// 6) 만화경: 앞 카드 복사 · 조건형이면 4
{ const G=mk(['kalei'],['stab','counter']); turn(G,['kalei','aid'],['stab','adv'],0,0,[1,0,1,0]); eq(G.P[1].hp,28,'kalei copies stab'); const G2=mk(['kalei'],['counter']); turn(G2,['kalei','aid'],['counter','adv'],0,0,[1,0,1,0]); eq(G2.P[1].hp,26,'kalei vs 조건형 → 4'); }
// 7) 칼리우스의 창: 앞뒤 무력화
{ const G=mk(['kal'],['stab','guard']); turn(G,['kal','aid'],['stab','guard'],0,0,[1,0,1,0]); eq(G.P[0].hp,30,'stab nullified'); eq(G.P[1].sh,0,'guard nullified'); eq(G.P[1].hp,25,'kal 5'); }
// 8) 굴절: 다시 돈다(오류 없이 끝나고 굴절은 한 번만)
{ const G=mk(['refr'],['stab']); turn(G,['aid','refr'],['stab','aid'],0,0,[1,0,1,0]); eq(G.log.filter(e=>e.k==='re').length,1,'refract once'); eq(G.log.filter(e=>e.k==='c'&&e.id==='stab').length,2,'stab twice'); }
// 9) 맥스: 포인트와 승리
{ const G=mk(['adv','merc','fate','trial','gmax'],[]); const p=G.P[0]; p.hero=7; turn(G,['merc','fate'],['aid','guard'],0,0,L0); eq(p.hero,5,'hero spent'); for(const c of p.deck) c.cd=0; turn(G,['trial','adv'],['tooth','ember'],0,0,L0); eq(p.hero,1,'trial 5 + adv'); for(const c of p.deck) c.cd=0; turn(G,['gmax','stab'],['stab','add'],0,0,L0); eq(G.over&&G.over.w,0,'gmax wins'); }
// 10) 무한셈 성공 · 예언자의 눈 · 덧붙임 · 궤적
{ const G=mk(['count','add','trace'],['stab'],['weye']); turn(G,['count','add'],['stab','adv'],{pr:['A','']},0,L0); eq(G.P[0].cnt.inf,1,'count success'); eq(G.P[1].hp,30-1-3,'weye 1 + add 3'); const G2=mk(['count'],['guard']); turn(G2,['count','aid'],['guard','aid'],{pr:['A','']},0,L0); eq(G2.P[0].cnt.inf,0,'count fail'); }
// 11) 역산: 다음 카드가 상대 것이고 종류가 맞으면 무력화
{ const G=mk(['inv'],['stab']); turn(G,['inv','aid'],['stab','aid'],{pr:['A','']},0,L0); eq(G.P[0].hp,30,'inv nullified stab'); eq(G.P[0].cnt.inv,1,'inv count'); }
// 12) 상대성 이론: 다음 턴에 먼저 본다 · 둘 다 성공했으면 차례 바꾸기 + 깃펜
{ const G=mk(['rel'],['stab'],['wpen']); G.P[0].cnt.inf=1; G.P[0].cnt.inv=1; turn(G,['rel','aid'],['stab','aid'],0,0,L0); eq(G.peek,0,'peek'); eq(G.arrOk,1,'arr'); eq(G.P[0].slots,3,'pen slot'); eq(G.lay.filter(o=>o===0).length,3,'3 slots this turn'); eq(YH.submit(G,0,{c:[0,1,2]}),'상대가 먼저 고른다','peeker waits');
  YH.submit(G,1,{c:[2,3]}); const v=YH.view(G,0); eq(v.pk.length,2,'sees opp picks'); const av=YH.legal(G,0).av; eq(YH.submit(G,0,{c:av.slice(0,3),arr:[4,3,2,1,0]}),'','peeker submits'); YH.resolve(G); eq(!!G.over||G.turn===3,true,'resolved'); }
// 13) 창공: 서풍은 다음 턴 맨 앞에서 다시 · 다시 창공이 되지는 않는다
{ const G=mk(['west'],[]); turn(G,['west','aid'],['aid','guard'],0,0,L0); eq(G.skyQ.length,1,'sky queued'); const hp=G.P[1].hp+G.P[1].sh; turn(G,['guard','tooth'],['tooth','add'],0,0,L0); eq(G.skyQ.length,0,'no re-sky'); eq(G.P[0].sky.made,1,'made 1'); eq(G.log.some(e=>e.k==='c'&&e.id==='west'&&e.sky),true,'sky replay logged'); }
// 14) 북풍 → 순풍만범 발동
{ const G=mk(['north','sail'],[]); turn(G,['north','sail'],['aid','guard'],0,0,L0); eq(G.P[0].st.storm,2,'storm 3 → 2 after tick'); eq(G.skyQ.length,1,'sail sky queued'); }
// 15) 소환물 겨누기 · 치천사 · 천사
{ const G=mk(['stab','k4'],['four','angel']); turn(G,['aid','guard'],['four','angel'],0,0,L0); eq(G.P[1].sum.length,5,'5 summons'); eq(G.P[0].hp+G.P[0].sh,32-4,'seraph 4 to me'); const u=G.P[1].sum[0].u; for(const c of G.P[0].deck) c.cd=0; turn(G,['stab','tooth'],['stab','adv'],{tg:[u,0]},0,L0); eq(G.P[1].sum.length,4,'seraph killed'); }
// 16) 신살자의 검: 10 차이면 상대 회복을 빼앗는다
{ const G=mk([],['grace'],['wgod']); G.P[0].hp=10; turn(G,['guard','ember'],['grace','guard'],0,0,L0); eq(G.P[0].hp,13,'stole heal'); }
// 17) 피투성이 발
{ const G=mk([],[],['wfoot']); const p=G.P[0]; p.hp=15; p.deck[4].cd=6; p.deck[5].cd=4; p.deck[6].cd=2; turn(G,['guard','tooth'],['adv','guard'],0,0,L0); eq([p.deck[4].cd,p.deck[5].cd,p.deck[6].cd],[0,0,1],'foot reset 2 longest'); }
// 18) 무신의 무장: 짝수 턴만
{ const G=mk(['mfist'],[],['warm']); eq(YH.wpUsable(G,0,0),false,'odd turn'); turn(G,['aid','guard'],['aid','guard'],0,0,L0); eq(YH.wpUsable(G,0,0),true,'even turn'); for(const c of G.P[0].deck) c.cd=0; const hp=G.P[1].hp+G.P[1].sh; turn(G,['mfist','ember'],['tooth','add'],{w:[[0,1]]},0,L0); eq(hp-(G.P[1].hp+G.P[1].sh),2+4+2,'spear 2 + fist 4 + burn tick 2'); eq(G.P[0].eq,null,'eq gone next turn'); }
// 19) 공허의 업화: 지원형 막힘 · 피해 대신 보호막
{ const G=mk(['void','stab'],['ember']); turn(G,['void','stab'],['ember','aid'],0,0,L0); eq(G.P[0].st.burn,0,'ember blocked'); eq(G.P[1].hp,30,'no dmg'); eq(G.P[0].sh,2,'shield instead'); }
// 20) 암막: 상대에게 카드가 가려진다
{ const G=mk(['dark','stab'],[]); turn(G,['dark','stab'],['aid','guard'],0,0,L0); const v=YH.view(G,1),c=v.log.filter(e=>e.k==='c'&&e.w===1); eq(c.map(e=>e.id),['dark',''],'stab hidden after dark'); eq(v.op.deck.map(d=>d.id),['dark'],'only dark revealed'); eq(YH.view(G,0).log.filter(e=>e.k==='c'&&e.w===0).map(e=>e.id),['dark','stab'],'owner sees'); }
// 21) 천살
{ const G=mk(['kup','stab'],[]); turn(G,['kup','aid'],['aid','guard'],0,0,L0); eq(G.P[0].hp,29,'chun non-attack -2, aid +1'); }
// 22) 독무: 보호막이 깨지면 맹독
{ const G=mk(['mist'],['pierce']); turn(G,['mist','aid'],['pierce','adv'],0,0,L0); eq(G.P[1].hp,28,'mist → poison 1턴 → 2'); }
// 23) 십차살 · 멸살
{ const G=mk(['k10','kmyul'],[]); G.P[0].hp=10; G.P[1].sh=5; turn(G,['k10','kmyul'],['aid','ember'],0,0,L0); eq(G.P[1].sh,0,'k10 x3 shield'); eq(G.P[1].hp,30-1-(4+19),'k10 rest 1 + myul 4+19'); }
// 24) 덱 검사
eq(YH.okDeck({c:['stab','stab','aid','guard','tooth','ember','adv','count'],w:[]}),false,'dup'); eq(YH.okDeck({c:['basic','stab','aid','guard','tooth','ember','adv','count'],w:[]}),false,'basic'); eq(YH.okDeck({c:fill([]),w:['wdag','wdag']}),false,'dup wp'); eq(YH.okDeck({c:fill([]),w:['wdag','weye']}),true,'ok'); eq(YH.okDeck({c:fill([]).concat(['__proto__']).slice(1),w:[]}),false,'proto');

// 컴퓨터끼리 무작위 덱으로 여러 판
{ const ids=Object.keys(YH.C).filter(k=>k!=='basic'),ws=Object.keys(YH.W),rd=()=>({c:ids.slice().sort(()=>Math.random()-.5).slice(0,8),w:ws.slice().sort(()=>Math.random()-.5).slice(0,2)}); let games=0;
  for(let g=0;g<40;g++){ const G=YH.newGame(rd(),rd(),{first:g%2}); let t=0; while(!G.over&&t++<200){ const ord=G.peek>=0?[1-G.peek,G.peek]:[0,1]; for(const i of ord){ const e=YH.submit(G,i,YH.ai(G,i,g%3)); if(e) throw new Error('컴퓨터가 낼 수 없는 것을 냈다: '+e); } JSON.stringify(YH.view(G,0)); JSON.stringify(YH.view(G,1)); YH.resolve(G); for(const p of G.P) if(!Number.isFinite(p.hp)||!Number.isFinite(p.sh)||p.sh<0) throw new Error('체력 · 보호막 값이 이상하다'); }
    eq(!!G.over,true,'판이 끝나야 한다'); games++; }
  console.log('무작위 덱 '+games+'판 완료'); }
console.log('유희 점검: '+(n-fail)+' / '+n+' 통과'); if(fail) process.exit(1);
