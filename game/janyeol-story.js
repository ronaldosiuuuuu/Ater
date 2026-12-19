/* 잔열의 이야기 흐름(JY.CH · JY.story): 장 · 장면 차례와 한 판 동안 이어지는 상태(S). 셈만 한다(화면은 ui/screens/janyeol.js). node로도 읽힌다.
   읽는 차례: game/janyeol.js → janyeol-data.js → janyeol-d0/d2/d4/d5.js(대본) → 이 파일 → janyeol-field/scab/b4/word/final.js(장면 셈).

   ── 장 표 JY.CH ── 장 하나 = {id, n 번호 글('서장' · '1장' …), place 장소, title?, bg? 이 장의 기본 배경(화면의 kit.bg 열쇠), music?, sc:[장면…]}
   장 칸: sel:[{t 이름, s 시작 장면 번호, from? 장면 안 시작 자리(장면의 o.from), mem:[묶인 기억], fin:1 첫 클리어 뒤에만}] 장 선택에 보일 줄(없으면 장면마다 한 줄)
   장면(공통 칸: t 장 선택에 보일 이름 · bg · music('none' = 끈다) · layers {겹:크기}(곡의 처음 겹 · audio.md) · tempo bpm · mem:[마치면 얻는 기억 id] · ck:1(cp:1) 여기서도 이어하기 자리 · id ·
        set:{sword:'old'|'broken'|'great'|'melt', stance:'stand'|'lean'|'crawl'} 마친 뒤 바뀌는 것 · plays:[대본 열쇠] 장면이 안에서 꼭 트는 대본(장 선택이 그 기억을 되짚는다) ·
        memOpt:[기억] 놓칠 수 있는 기억(장 선택은 이 기기에서 모은 적 있는 것만 넣는다))
     {k:'cut',  key, from?, to?, stop?, cho?, next?}  대본 JY.TXT[key]를 컷신으로 튼다. from/to: 대본 안 {cut:from} 표시에서 시작해 {cut:to} 앞에서 멈춘다 ·
                                      stop: 그 표시에서 멈추고 나머지는 버린다 · cho: 대본 끝에 JY.CHO[cho]를 고르게 하고(고른 차례 → S.f['cho_'+cho]) 그 reply, 이어서 next 대본.
                                      잔불(S.ember)이면 key+'_e' 대본이 있으면 그것을 튼다.
     {k:'field',id}                   걷기 · 둘러보기 · 말 걸기 · 줍기 · 숨기(game/janyeol-field.js · JY.MODE.field)
     {k:'fight',boss, pre?, win?, keep?, carry?, cap?}  보스 전투(JY.BOSS[boss]). pre = 처음 한 번 앞에 트는 대본 · win = 이긴 뒤 트는 대본 ·
                                      keep:1 이 전투에서 끊긴 곳은 이긴 뒤에도 끊긴 채 · carry:1 잔열을 S.heat에서 받아 끝난 값을 돌려준다 · cap 잔열 상한
     {k:'scab', id}                   2장 검집 전투(JY.MODE.scab)        {k:'word', id}   5장 말의 전투(JY.MODE.word)
     {k:'final'}                      6장 기억을 태우는 마지막 전투(JY.MODE.final)
     {k:'card', kind:'chapter', n, t, p}  장 카드(위 n · 가운데 t · 아래 p · 2.2초 또는 누르면 넘김 · 체크포인트)
     {k:'card', kind:'end'}           끝 카드(대본 end_card) → 제목 화면     {k:'card', t, s?}  글 카드 하나
     {k:'credits'}                    크레디트(대본 credits가 위로 올라간다) · 끝까지 보면 지난 판에 태운 기억의 잿빛이 걷힌다
     어떤 장면이든 sev:['arm',…]을 주면 그 장면을 마치는 순간 그곳이 끊긴다(소설에서 정해진 단절) · flag:{이름:값} 마친 뒤 S.f에 적는다.
   장마다 첫 장면 · 전투 종류(fight · scab · word · final) · ck:1인 장면이 이어하기 자리(체크포인트)다. 쓰러지면 마지막 자리의 S로 돌아가 그 장면부터.
   장 표는 DESIGN의 flow.md를 옮긴 것이다. 장면 종류의 셈은 JY.MODE[k](game/janyeol.js 끝의 설명), 화면은 UI.jy.scene(k,…)(ui/screens/janyeol.js 맨 위).

   ── 이야기 상태 S ── (저장 칸 aetherJanyeol의 st · 읽을 때 JY.story.san으로 거른다)
     {v:1, c 장 번호, s 장면 번호, body:['arm'|'breath'|'ear'|'leg',…] 끊긴 곳(flow.md 3절 · 장면의 sev가 정한다), sword · stance(위 set),
      heat 이어 오는 잔열, mem:[기억 id] 모은 기억(얻은 차례), mv:[선명한 기억 id], burned:[기억 id] 지난 6장에서 태운 기억,
      f:{깃발:수}(flow.md의 S.flags · 대본 {cut:'flag'} · 이긴 보스 won_<id> · 보스에게 잃은 곳 <id>_<곳> · 컷 끝 선택 cho_<열쇠>) , got:[수집품 id] , ember 0/1 이 판이 잔불(어려움)인가, seed 판의 씨앗(장면마다의 씨앗은 seedOf), t 놀이 시간(초),
      sub:{c,s,d} 장면 안 체크포인트(kit.ck(d) · 다시 할 때 enter의 o.sub로 돌려준다)}
   body · sword · stance는 저장에서 읽을 때 장 표의 정해진 값(stateAt)으로 다시 맞춘다(사람이 고칠 값이 아니다 · body.md 5절). 잔불 판은 저장의 ste에 따로 둔다.
   기억 표 JY.MEM[id] = {t 이름, d 한 줄, kind 'good'(빨리 세게 탄다) | 'held'(오래 약하게 탄다), who? 그 기억의 사람} — 대본 파일이 채운다.
   트로피 표 JY.TRO[id] = {t 이름, d 조건 글, hide?} — 얻으면 저장의 tro(판을 넘어 남는다).

   ── 흐름 함수 JY.story ──
     newS({ember,seed}) · san(o) · at(S)→{c,s,ch,sc}|null(끝) · isCk(sc,s) · seedOf(S,tries) · apply(S,sc,res) · next(S) · stateAt(c,s,{mem}) · label(sc) · memOf(c)
     res(장면이 끝날 때 화면이 넘기는 것) = {r:'win'|'next'|'down', heat?, lost?:[끊긴 곳], mem?:[얻은 기억], vivid?:[선명한 기억], burned?:[태운 기억 · 6장이 주면 새로 쓴다],
       set?:{sword,stance}, flag?:{}, got?:[수집품], tro?:[트로피]} */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  J.MEM=J.MEM||{}; J.TRO=J.TRO||{};
  /* 장 표(flow.md가 오기 전의 기본: 기획안 3절 · 대본 열쇠는 대본 파일이 채운다) */
  /* 장 표: DESIGN flow.md 1판(1절 표 · 2절 장 선택 · 3절 몸 상태)을 옮겼다.
     장면 칸: bg 배경(art.md 2절) · music 곡(audio.md · 'none' = 끈다) · set 마친 뒤 바뀌는 몸 밖의 상태({sword,stance}) · sev 마친 뒤 끊기는 곳 ·
     ck 체크포인트(flow.md의 cp) · from/to 대본 안 {cut:이름} 사이만 튼다 · cho/next 대본 끝의 선택지(JY.CHO[cho])와 그 뒤의 대본 · story(요르 이야기 판) */
  const CARD=(n,t,p)=>({k:'card',kind:'chapter',n,t,p});
  J.CH=J.CH||[
    {id:'c0',n:'서장',title:'대장간',place:'로엔의 대장간',bg:'forge',music:'jyForge',sc:[
      {k:'cut',key:'f_open',bg:'forge_now',music:'jyForge',t:'지금의 대장간'},
      {k:'cut',key:'f_star',bg:'star',music:'jyStar',t:'북극성'},
      CARD('서장','대장간','로엔의 대장간'),
      {k:'cut',key:'c0_door',cho:'c0_swallow',next:'c0_door2',bg:'forge',music:'jyForge',t:'화 좀 내 봐'},
      {k:'field',id:'c0_forge',ck:1,bg:'forge',music:'jyForge',plays:['c0_palm','c0_pouch'],t:'대검'},
      {k:'cut',key:'c0_end',bg:'forge_night',music:'jyForge',t:'입구까지만이다'}],
     sel:[{t:'화 좀 내 봐',s:3,mem:['m_coins','m_fiery']},{t:'대검',s:4,mem:['m_ibelyear','m_verdict']},{t:'은화 열두 개',s:4,from:'c0_pouch',mem:['m_shut']}]},
    {id:'c1',n:'1장',title:'설원',place:'노스필 설원 길',bg:'snow',music:'jySnow',sc:[
      CARD('1장','설원','노스필 설원 길'),
      {k:'cut',key:'c1_open',bg:'snow_dawn',music:'jySnow',t:'폐광까지 하루'},
      {k:'field',id:'c1_snow',ck:1,bg:'snow',music:'jySnow',memOpt:['m_pass','m_eve','m_wood','m_debt','m_drink','m_hand','m_lots','m_crybaby'],t:'노스필 설원 길'},
      {k:'cut',key:'c1_dusk',bg:'snow_dusk',music:'jySnow',t:'해 질 녘'}],
     sel:[{t:'노스필 설원 길',s:2,mem:['m_pass','m_eve','m_wood']},{t:'단원들',s:2,from:'c1_t_dan',mem:['m_drink','m_hand','m_lots','m_crybaby','m_debt']},{t:'해 질 녘',s:3,mem:['m_dusk']}]},
    {id:'c2',n:'2장',title:'입구',place:'노스필 폐광 입구',bg:'mine_gate',music:'jyGate',sc:[
      CARD('2장','입구','노스필 폐광 입구'),
      {k:'cut',key:'c2_open',bg:'mine_gate',music:'jyGate',layers:{beat:0,band:.7},t:'보초 다섯'},
      {k:'scab',id:'c2_guards',bg:'mine_gate',music:'jyGate',t:'검집'},
      {k:'cut',key:'c2_after',bg:'mine_gate',music:'jyPrayer',layers:{pray:0,hum:0},t:'그날의 이야기'}],
     sel:[{t:'보초 다섯',s:2,mem:['m_scab']},{t:'그날의 이야기',s:3}]},
    {id:'c3',n:'3장',title:'갱도',place:'노스필 폐광 갱도',bg:'tunnel',music:'jyPrayer',sc:[
      CARD('3장','갱도','노스필 폐광 갱도'),
      {k:'field',id:'c3_tunnel',ck:1,bg:'tunnel',music:'jyPrayer',t:'기도 소리'},
      {k:'cut',key:'intro',from:'cave',to:'escape',bg:'cave',music:'jycave',t:'그대로 선 용병단'},
      {k:'field',id:'c3_escape',ck:1,bg:'cave',music:'jyCut',set:{sword:'broken'},t:'광차 뒤'},
      {k:'cut',key:'c3_cart',bg:'tunnel_cart',music:'none',t:'로엔까지 뛴다'},
      {k:'cut',key:'intro',from:'plea',to:'ember',bg:'tunnel_cart',music:'jycave',set:{sword:'great'},t:'대검'},
      {k:'cut',key:'c3_end',bg:'tunnel_cart',music:'jycave',t:'기억'}],
     sel:[{t:'기도 소리',s:1},{t:'그대로 선 용병단',s:2},{t:'광차 뒤',s:3,mem:['m_mine']},{t:'대검',s:5,mem:['m_late']}]},
    {id:'c4',n:'4장',title:'단원',place:'굴',bg:'cave',music:'jycave',sc:[
      CARD('4장','단원','굴'),
      {k:'cut',key:'c4_open',bg:'cave',music:'jycave',t:'굴로 돌아간다'},
      {k:'cut',key:'intro',from:'ember',bg:'cave',music:'jycave',t:'타올라라'},
      {k:'cut',key:'fight_start',bg:'cave',t:'요르 앞'},
      {k:'fight',boss:'yor',story:1,bg:'b4_yor',sev:['arm'],t:'요르'},
      {k:'cut',key:'win',bg:'cave',t:'요르의 웃음'},
      {k:'field',id:'c4_rest1',bg:'cave',t:'숨 고르기'},
      {k:'cut',key:'c4_mira_in',bg:'cave',t:'미라 앞'},
      {k:'fight',boss:'mira',bg:'b4_mira',sev:['breath'],t:'미라'},
      {k:'cut',key:'c4_mira_win',bg:'cave',t:'미라의 끄덕임'},
      {k:'field',id:'c4_rest2',bg:'cave',t:'숨 고르기'},
      {k:'cut',key:'c4_dorn_in',bg:'cave',t:'도른 앞'},
      {k:'fight',boss:'dorn',bg:'b4_dorn',sev:['ear'],t:'도른'},
      {k:'cut',key:'c4_dorn_win',bg:'cave',t:'도른의 잠'},
      {k:'field',id:'c4_rest3',bg:'cave',t:'숨 고르기'},
      {k:'cut',key:'c4_fei_in',bg:'cave_dark',music:'jyFei',t:'페이 앞'},
      {k:'fight',boss:'fei',bg:'b4_fei',sev:['leg'],set:{stance:'lean'},t:'페이'},
      {k:'cut',key:'c4_fei_win',bg:'cave',t:'형, 따뜻해'}],
     sel:[{t:'요르',s:4,mem:['m_grin']},{t:'미라',s:8,mem:['m_half','m_nod']},{t:'도른',s:12,mem:['m_sleep']},{t:'페이',s:16,mem:['m_warm']}]},
    {id:'c5',n:'5장',title:'단장',place:'굴 한가운데',bg:'cave',music:'jyDanjang',sc:[
      CARD('5장','단장','굴 한가운데'),
      {k:'cut',key:'c5_open',bg:'cave',music:'jyDanjang',t:'단장'},
      {k:'word',id:'c5_danjang',bg:'cave',music:'jyDanjang',t:'왜 나만'},
      {k:'cut',key:'c5_flame',bg:'cave_white',music:'jyFlame',set:{stance:'crawl'},t:'진짜 불꽃'}],
     sel:[{t:'단장',s:2,mem:['m_grown']}]},
    {id:'c6',n:'6장',title:'절망',place:'균열 앞',bg:'fin6',music:'jyCut',sc:[
      CARD('6장','절망','균열 앞'),
      {k:'cut',key:'c6_open',bg:'fin6',music:'jyCut',t:'꺼진 불'},
      {k:'final',bg:'fin6',music:'jyFinal',set:{sword:'melt'},t:'절망'},
      {k:'cut',key:'c6_end',bg:'fin6_ash',music:'none',t:'뜨거웠다'}],
     sel:[{t:'절망',s:1,fin:1}]},
    {id:'c7',n:'종장',title:'화혼제',place:'노스필 자락',bg:'cave_ash',music:'none',sc:[
      CARD('종장','화혼제','노스필 자락'),
      {k:'cut',key:'c7_dawn',bg:'cave_ash',music:'none',t:'동이 틀 때까지'},
      {k:'field',id:'c7_ash',bg:'cave_ash',music:'none',t:'재'},
      {k:'field',id:'c7_road',ck:1,bg:'snow',music:'jyEnd',t:'돌아오는 길'},
      {k:'field',id:'c7_forge',bg:'forge_cold',music:'none',t:'숯 위에'},
      {k:'cut',key:'c7_light',bg:'forge_cold',music:'jyForge',t:'쳐다보기만 해도'},
      {k:'cut',key:'f_end',bg:'forge_now',music:'jyForge',t:'화혼제'},
      {k:'credits',bg:'forge_now',music:'jyCredits',t:'크레디트'},
      {k:'card',kind:'end',t:'끝'}],
     sel:[{t:'화혼제',s:1}]}];

  const KINDS=['cut','field','fight','scab','word','final','card','credits'], CKK=['fight','scab','word','final'];
  const PART=/^[a-z][a-z_]{0,11}$/, ID=/^[A-Za-z0-9_:.\-]{1,40}$/;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const uniq=a=>Array.from(new Set(a));
  const ids=(a,max)=>Array.isArray(a)?uniq(a.filter(x=>typeof x==='string'&&ID.test(x))).slice(0,max||400):[];
  const clone=o=>JSON.parse(JSON.stringify(o));

  const SWORD=['old','broken','great','melt'], STANCE=['stand','lean','crawl'];
  const newS=o=>{ o=o||{}; return {v:1,c:0,s:0,body:[],sword:'old',stance:'stand',heat:+(J.N&&J.N.heat&&J.N.heat.start)||0,mem:[],mv:[],burned:[],f:{},got:[],ember:o.ember?1:0,seed:(o.seed>>>0)||1,t:0,sub:null}; };
  /* 저장에서 읽은 상태를 거른다(모르는 칸은 버린다 · 장 · 장면 번호는 장 표 안으로) */
  const san=o=>{ if(!o||typeof o!=='object'||Array.isArray(o)) return null; const S=newS({ember:o.ember,seed:o.seed});
    const C=J.CH; S.c=Number.isInteger(o.c)?clamp(o.c,0,Math.max(0,C.length-1)):0; const ch=C[S.c]; S.s=Number.isInteger(o.s)&&ch?clamp(o.s,0,Math.max(0,ch.sc.length-1)):0;
    S.body=Array.isArray(o.body)?uniq(o.body.filter(p=>typeof p==='string'&&PART.test(p))).slice(0,8):[];
    S.heat=Number.isFinite(+o.heat)?clamp(+o.heat,0,100):S.heat; S.mem=ids(o.mem); S.mv=ids(o.mv).filter(x=>S.mem.includes(x)); S.burned=ids(o.burned); S.got=ids(o.got);
    if(SWORD.includes(o.sword)) S.sword=o.sword; if(STANCE.includes(o.stance)) S.stance=o.stance;
    /* 장면 안 체크포인트(kit.ck): 같은 장면일 때만 · 꼴은 장면이 거른다 · 4KB까지 */
    if(o.sub&&typeof o.sub==='object'&&o.sub.c===S.c&&o.sub.s===S.s){ try{ const j=JSON.stringify(o.sub.d); if(j&&j.length<=4096) S.sub={c:S.c,s:S.s,d:JSON.parse(j)}; }catch(e){} }
    if(o.f&&typeof o.f==='object'&&!Array.isArray(o.f)) for(const k of Object.keys(o.f).slice(0,200)) if(ID.test(k)&&Number.isFinite(+o.f[k])) S.f[k]=Math.round(clamp(+o.f[k],-1e6,1e6));
    S.t=Number.isFinite(+o.t)?clamp(Math.floor(+o.t),0,1e7):0;
    /* 몸 · 대검 · 자세는 사람이 고칠 값이 아니다: 장 표의 정해진 값(stateAt)으로 다시 맞춘다(body.md 5절) */
    { const A=stateAt(S.c,S.s,{}); S.body=A.body.slice(); S.sword=A.sword; S.stance=A.stance; }
    return S; };
  const at=S=>{ const ch=J.CH[S.c]; if(!ch) return null; const sc=ch.sc[S.s]; if(!sc) return null; return {c:S.c,s:S.s,ch,sc}; };
  const isCk=(sc,s)=>s===0||!!(sc&&(sc.ck||sc.cp||CKK.includes(sc.k)||(sc.k==='card'&&sc.kind==='chapter')));
  /* 장면마다의 씨앗: 판의 씨앗 · 장 · 장면 · 다시 한 횟수에서 */
  const seedOf=(S,tries)=>{ let h=(S.seed>>>0)^0x85ebca6b; for(const v of [S.c,S.s,tries|0]){ h=Math.imul(h^v,2654435761)>>>0; h^=h>>>13; } return h>>>0||1; };
  /* 장면을 마쳤을 때: 결과를 상태에 적는다(다음 장면으로 옮기지는 않는다) */
  const apply=(S,sc,res)=>{ res=res||{}; sc=sc||{};
    if(sc.carry&&Number.isFinite(+res.heat)) S.heat=clamp(+res.heat,0,100);
    const lost=[].concat(sc.keep&&Array.isArray(res.lost)?res.lost:[],Array.isArray(sc.sev)?sc.sev:[]).filter(p=>typeof p==='string'&&PART.test(p)&&p!=='down');
    for(const p of lost) if(!S.body.includes(p)) S.body.push(p);
    for(const m of ids([].concat(sc.mem||[],res.mem||[]))) if(!S.mem.includes(m)) S.mem.push(m);
    for(const m of ids(res.vivid)) if(S.mem.includes(m)&&!S.mv.includes(m)) S.mv.push(m);
    for(const o of [sc.set,res.set]) if(o&&typeof o==='object'){ if(SWORD.includes(o.sword)) S.sword=o.sword; if(STANCE.includes(o.stance)) S.stance=o.stance; }
    if(sc.k==='final'&&Array.isArray(res.burned)) S.burned=[];
    for(const m of ids(res.burned)) if(!S.burned.includes(m)) S.burned.push(m);
    S.sub=null;
    for(const g of ids(res.got)) if(!S.got.includes(g)) S.got.push(g);
    for(const o of [sc.flag,res.flag]) if(o&&typeof o==='object') for(const k in o) if(ID.test(k)&&Number.isFinite(+o[k])) S.f[k]=+o[k];
    return S; };
  const next=S=>{ const ch=J.CH[S.c]; if(ch&&S.s+1<ch.sc.length) S.s++; else { S.c++; S.s=0; } return at(S); };
  /* 장 선택으로 (c,s)에서 시작할 때의 상태: 앞 장면들이 정해 둔 단절 · 기억 · 깃발을 모은다(o.mem: 이 기기에서 모은 적 있는 기억만 넣고 싶을 때) */
  /* 컷 장면 하나가 대본으로 남기는 것(화면의 cutList와 같은 자르기): {cut:'mem'} 기억 · {cut:'flag'} 깃발. 고르는 말에 따라 갈리는 것(선택지 대답)은 넣지 않는다 */
  const cutMarks=(sc,ember)=>{ const T=J.TXT||{}, out={mem:[],flag:{}}; if(!sc||sc.k!=='cut') return out;
    let key=String(sc.key||''); if(ember&&Array.isArray(T[key+'_e'])&&T[key+'_e'].length) key+='_e'; let L=Array.isArray(T[key])?T[key].slice():[];
    if(sc.from){ const i=L.findIndex(l=>l&&l.cut===sc.from); if(i>=0) L=L.slice(i); }
    if(sc.to){ const i=L.findIndex((l,n)=>n>0&&l&&l.cut===sc.to); if(i>=0) L=L.slice(0,i); }
    if(sc.stop){ const i=L.findIndex(l=>l&&l.cut===sc.stop); if(i>=0) L=L.slice(0,i); }
    if(sc.next&&Array.isArray(T[sc.next])) L=L.concat(T[sc.next]);
    for(const l of L){ if(!l||!l.cut) continue; if(l.cut==='mem'&&typeof l.id==='string') out.mem.push(l.id); else if(l.cut==='flag'&&typeof l.k==='string') out.flag[l.k]=l.v!=null&&Number.isFinite(+l.v)?+l.v:1; }
    return out; };
  /* 장면을 마치면 늘 남는 것: 컷 대본의 기억 · 깃발, 보스를 이기면 won_<보스> · 정해진 단절 <보스>_<곳>, 말의 전투는 won_boss (장 선택이 앞 장면들을 되짚을 때 쓴다) */
  const doneOf=(sc,ember)=>{ const r={mem:[],flag:{}}; if(!sc) return r;
    if(sc.k==='cut'){ const m=cutMarks(sc,ember); r.mem=m.mem; r.flag=m.flag; }
    for(const k of [].concat(sc.plays||[])) r.mem.push(...cutMarks({k:'cut',key:k},ember).mem);
    if(sc.k==='fight'&&sc.boss){ r.flag['won_'+sc.boss]=1; const B=J.BOSS&&J.BOSS[sc.boss], ss=B&&B.storySev||[]; for(const p of [].concat(sc.sev||[])) if(ss.includes(p)) r.flag[sc.boss+'_'+p]=1; for(const k of ['pre','win']) if(sc[k]) r.mem.push(...cutMarks({k:'cut',key:sc[k]},ember).mem); }
    if(sc.k==='word') r.flag.won_boss=1;
    return r; };
  const stateAt=(c,s,o)=>{ o=o||{}; const S=newS({ember:o.ember,seed:o.seed}); const ever=Array.isArray(o.mem)?o.mem:null;
    const fin=()=>{ S.c=clamp(c,0,J.CH.length-1); S.s=s;
      /* 장면 안 자리(o.from)에서 시작하면 같은 장면의 앞 줄(sel)에 묶인 기억은 이미 가진 것으로 본다(줍는 기억은 이 기기에서 모은 적 있을 때만) */
      const ch=J.CH[S.c]; if(o.from&&ch&&Array.isArray(ch.sel)){ const k=ch.sel.findIndex(e=>e.s===s&&e.from===o.from); for(let i=0;i<k;i++) if(ch.sel[i].s===s) for(const m of ch.sel[i].mem||[]){ const d=J.MEM[m]; if(d&&d.get==='ember'&&!(ever&&ever.includes(m))) continue; if(!S.mem.includes(m)) S.mem.push(m); } }
      return S; };
    for(let i=0;i<J.CH.length;i++){ const ch=J.CH[i]; for(let j=0;j<ch.sc.length;j++){ if(i>c||(i===c&&j>=s)) return fin(); const sc=ch.sc[j], d=doneOf(sc,S.ember);
        const m=[].concat(sc.mem||[],d.mem).concat(sc.memOpt&&ever?sc.memOpt.filter(x=>ever.includes(x)):[]); apply(S,{sev:sc.sev,mem:m,flag:Object.assign({},d.flag,sc.flag||{}),set:sc.set},{}); } }
    S.c=J.CH.length-1; S.s=Math.max(0,J.CH[S.c].sc.length-1); return S; };
  const KL={cut:'이야기',field:'탐색',fight:'전투',scab:'검집',word:'말',final:'절망',card:'',credits:'크레디트'};
  const label=sc=>sc&&(sc.t||(sc.k==='card'&&sc.kind==='chapter'?sc.n+' · '+sc.t:'')||(sc.k==='fight'&&J.BOSS&&J.BOSS[sc.boss]?J.BOSS[sc.boss].name:KL[sc.k]||sc.k))||'';
  /* 이 장에서 얻을 수 있는 기억 id(장면의 mem · memOpt) */
  const memOf=c=>{ const ch=J.CH[c]; if(!ch) return []; const a=[]; for(const sc of ch.sc) a.push(...[].concat(sc.mem||[],sc.memOpt||[])); return uniq(a); };
  /* 장 표 꼴 점검(빠진 것 목록 · 점검 도구와 개발 화면이 쓴다) */
  const lint=()=>{ const out=[]; const T=J.TXT||{};
    J.CH.forEach((ch,i)=>{ if(!ch||!Array.isArray(ch.sc)||!ch.sc.length){ out.push('장 '+i+' 장면 없음'); return; } if(!ch.n||!ch.place) out.push('장 '+i+' 이름 · 장소');
      ch.sc.forEach((sc,j)=>{ const w=ch.n+' '+(j+1)+'('+sc.k+')'; if(!KINDS.includes(sc.k)){ out.push(w+' 모르는 종류'); return; }
        const has=k=>Array.isArray(T[k])&&T[k].length>0, marks=k=>has(k)?T[k].filter(l=>l&&l.cut).map(l=>l.cut):[];
        if(sc.k==='cut'){ if(!has(sc.key)) out.push(w+' 대본 없음 '+sc.key); else for(const q of ['from','to']) if(sc[q]&&!marks(sc.key).includes(sc[q])) out.push(w+' 대본 '+sc.key+'에 표시 '+sc[q]+' 없음');
          if(sc.cho&&!(J.CHO&&Array.isArray(J.CHO[sc.cho])&&J.CHO[sc.cho].length)) out.push(w+' 선택지 없음 '+sc.cho); if(sc.next&&!has(sc.next)) out.push(w+' 대본 없음 '+sc.next); }
        if(sc.k==='card'&&!['chapter','end',undefined].includes(sc.kind)) out.push(w+' 모르는 카드 '+sc.kind);
        if(sc.k==='fight'){ if(!(J.BOSS&&J.BOSS[sc.boss])) out.push(w+' 보스 없음 '+sc.boss); for(const q of ['pre','win']) if(sc[q]&&!(Array.isArray(T[sc[q]])&&T[sc[q]].length)) out.push(w+' 대본 없음 '+sc[q]); }
        if(['field','scab','word','final'].includes(sc.k)&&!(J.MODE&&J.MODE[sc.k]&&typeof J.MODE[sc.k].make==='function')) out.push(w+' 셈 없음 JY.MODE.'+sc.k);
        for(const m of [].concat(sc.mem||[],sc.memOpt||[])) if(!J.MEM[m]) out.push(w+' 기억 표에 없음 '+m); });
      for(const e of ch.sel||[]){ if(!Number.isInteger(e.s)||!ch.sc[e.s]) out.push(ch.n+' 장 선택 '+e.t+' 장면 번호'); for(const m of e.mem||[]) if(!J.MEM[m]) out.push(ch.n+' 장 선택 '+e.t+' 기억 표에 없음 '+m); } });
    return out; };
  J.story={KINDS,CKK,SWORD,STANCE,newS,san,at,isCk,seedOf,apply,next,stateAt,doneOf,label,memOf,lint,clone};
})(JY);
if(typeof module!=='undefined') module.exports=JY;
