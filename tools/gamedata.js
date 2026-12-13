/* 게임 자료 내보내기: 캐릭터 · 카드 · 키트 · 등반 · 나락 · 주시 · 유희의 자료를 docs/gamedata/에 JSON으로 뽑는다. 브라우저 없이 돈다(node 18 이상 · 바깥 꾸러미 없음).
   node tools/gamedata.js          지금 코드대로 docs/gamedata/를 다시 쓴다(바뀐 파일만 쓰고, 뽑지 않는 파일은 지운다)
   node tools/gamedata.js --check  다시 뽑아 보고 올려 둔 것과 다르면(내용이 다른 파일 · 빠진 파일 · 남는 파일) 1로 끝난다
   · index.html의 차례대로 game/ 줄 끝까지 vm 한 곳에서 읽는다(ui/는 ui/base.js만 읽는다. 화면 파일은 자료를 바꾸지 않는다).
     브라우저 전역(document · navigator · 그림판 …)은 무엇이든 받아 주는 빈 껍데기로, localStorage는 빈 저장으로 채운다. 난수 · 시각은 고정한다.
   · 게임 함수는 부르지 않는다. 화면에 띄우는 글을 만드는 순수한 셈(카드 읽기 parseCard · 나락 설명 · 주시 글 · 꼬리표 twTags · 시너지 synOf)만 부른다.
   · 파일 하나 = 자료 묶음 하나(chars · kits · tower · narak · mudeom · juwi · yuhui). index.json에 판 번호와 파일마다 칸 수 · 짧은 해시(sha256 앞 12자) · 크기를 적는다.
   · 한 줄에 한 칸이고 차례는 늘 같다(시각 · 난수가 들지 않는다). 칸마다 id(코드의 열쇠) · name · src(그 칸을 처음 만든 파일)를 둔다.
     함수는 빼고, 숫자 Infinity는 글 "Infinity"로, 정규식은 글로 적는다. 이름이 _로 시작하는 칸(속 표시)은 뺀다. 묶음 표(숫자표 등)의 src는 파일 머리의 src에 적는다. */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const ROOT=path.join(__dirname,'..'),OUT=path.join(ROOT,'docs','gamedata'),SCHEMA=1,T0=process.hrtime.bigint(),CHECK=process.argv.includes('--check');
function fail(m){ console.error('게임 자료: '+m); process.exit(2); }

/* ── 1. 읽을 파일: index.html의 스크립트 차례에서 game/ 줄 끝까지(ui/는 ui/base.js만) ── */
const SCRIPTS=[...fs.readFileSync(path.join(ROOT,'index.html'),'utf8').matchAll(/<script\s+src="([^"]+)"/g)].map(m=>m[1]);
const LAST=SCRIPTS.map(s=>s.startsWith('game/')).lastIndexOf(true);
if(LAST<0) fail('index.html에서 game/ 스크립트 줄을 찾지 못했다');
const FILES=SCRIPTS.slice(0,LAST+1).filter(s=>!/^([a-z]+:)?\/\//i.test(s)&&(!s.startsWith('ui/')||s==='ui/base.js'));

/* ── 2. 브라우저 대신: 무엇이든 받아 주는 빈 껍데기(읽으면 또 껍데기 · 부르면 껍데기 · 숫자로는 0 · 글로는 빈 글 · 넣은 값은 기억한다) ── */
function shell(){ const mem=new Map(),t=function(){}; let ret=null;
  return new Proxy(t,{ get(_,p){ if(mem.has(p)) return mem.get(p); if(p===Symbol.toPrimitive) return h=>h==='number'?0:''; if(p===Symbol.iterator) return function*(){}; if(typeof p==='symbol') return undefined;
      if(p==='prototype') return t.prototype; if(p==='length') return 0; const s=shell(); mem.set(p,s); return s; },
    set(_,p,v){ mem.set(p,v); return true; }, has(_,p){ return mem.has(p)||p in t; }, deleteProperty(_,p){ mem.delete(p); return p!=='prototype'; },
    apply(){ return ret||(ret=shell()); }, construct(){ return shell(); } }); }
const store=()=>{ const m=new Map(); return {getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>{ m.set(String(k),String(v)); },removeItem:k=>{ m.delete(String(k)); },clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){ return m.size; }}; };
const box={ console:{log(){},info(){},debug(){},warn(){},error(){}}, localStorage:store(), sessionStorage:store(), innerWidth:1280, innerHeight:800, devicePixelRatio:1,
  matchMedia:()=>({matches:false,media:'',addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}),
  addEventListener(){}, removeEventListener(){}, dispatchEvent:()=>true, scrollTo(){}, alert(){}, confirm:()=>false, prompt:()=>null,
  setTimeout:()=>0, clearTimeout(){}, setInterval:()=>0, clearInterval(){}, requestAnimationFrame:()=>0, cancelAnimationFrame(){}, requestIdleCallback:()=>0,
  performance:{now:()=>0,getEntriesByType:()=>[],mark(){},measure(){}}, crypto:{getRandomValues:a=>a,randomUUID:()=>'00000000-0000-4000-8000-000000000000'},
  URL, URLSearchParams, TextEncoder, TextDecoder, atob, btoa, structuredClone };
for(const n of ['document','navigator','location','history','screen','visualViewport','getComputedStyle','open','fetch','caches','indexedDB','speechSynthesis','customElements',
  'AudioContext','webkitAudioContext','Image','Audio','CustomEvent','Event','MutationObserver','ResizeObserver','IntersectionObserver','BroadcastChannel','WebSocket','Worker','Notification',
  'HTMLElement','Element','Node','HTMLCanvasElement','CanvasRenderingContext2D','Path2D','OffscreenCanvas','FontFace','Blob','FileReader','DOMParser']) box[n]=shell();
const ctx=vm.createContext(box,{name:'gamedata'});
/* 난수는 tools/tlib.py의 SEED_JS와 같은 수열, 시각은 2026-01-01로 멈춘다(읽는 동안 난수 · 시각을 쓰는 곳이 생겨도 결과가 같게) */
vm.runInContext(`globalThis.window=globalThis; globalThis.self=globalThis; globalThis.top=globalThis; globalThis.parent=globalThis;
  (()=>{ let s=0x2545F491>>>0; Math.random=function(){ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; return s/4294967296; };
    const D=Date,T=D.UTC(2026,0,1); function F(...a){ return new.target?(a.length?new D(...a):new D(T)):new D(T).toString(); } F.prototype=D.prototype; F.now=()=>T; F.UTC=D.UTC; F.parse=D.parse; globalThis.Date=F; })();`,ctx);

/* ── 3. 차례대로 읽으며 칸마다 처음 생긴 파일(src)을 적어 둔다 ── */
const TRACK={ ch:'Object.getOwnPropertyNames(CH)', card:'Object.keys(CARDTEXT)', cls:'Object.keys(CLASSES)', pw:'Object.keys(POWERS)', gear:'Object.keys(GEAR)', perk:'Object.keys(PERKS)',
  sy:'Object.keys(SY)', twsyn:'Object.keys(TWSYN)', twset:'Object.keys(TWSET)', uniq:'Object.keys(UNIQ)', boon:'Object.keys(BOONS)', curse:'Object.keys(CURSES)', twb:'Object.keys(TWB)', tag:'TAGRULE.map(r=>r.t)',
  nkN:'Object.keys(NK.N)', nkZ:'NK.ZONE.map((z,i)=>i+1)', nkF:'Object.keys(NK.FAM)', nkA:'Object.keys(NK.A)', nkT:'Object.keys(NK.T)', nkW:'Object.keys(NK.WP)', nkG:'Object.keys(NK.GARB)', nkP:'Object.keys(NK.PACT)',
  nkE:'Object.keys(NK.EV)', nkK:'Object.keys(NK.KW)', nkS:'Object.keys(NK.ST)', nkPa:'Object.keys(NK.PATHN)', nkC:'Object.keys(NK.ACOND)', nkM:'Object.keys(NK.sim.MOB)', nkSK:'Object.keys(NK.sim.K)',
  mdN:'Object.keys(MD.N)', mdO:'Object.keys(MD.ORIGIN)', mdG:'Object.keys(MD.GEAR)', mdS:'Object.keys(MD.SK)', mdM:'Object.keys(MD.MOB)', mdT:'Object.keys(MD.TRAIT)', mdP:'Object.keys(MD.PATRON)', mdC:'Object.keys(MD.CO)', mdD:'Object.keys(MD.END)', mdF:'Object.keys(MD.FEAT)', mdE:'Object.keys(MD.EV)',
  jwF:'JW.F', jwB:'JW.B.map(b=>b.id)', jwG:'Object.keys(JW.GT)', jwI:'JW.IV.map(x=>x.id)', jwT:'Object.keys(JW.TR)', jwY:'Object.keys(JW.SYX)', jwN:'Object.keys(JW.N)', jwV:'Object.keys(JW.BV)', jwX:'Object.keys(JW.FXT)',
  yhC:'Object.keys(YH.C)', yhW:'Object.keys(YH.W)', yhP:'YH.PRE.map(p=>p.n)', yhR:'Object.keys(YH.STD)' };
const tracker=vm.runInContext('(()=>{ const K=f=>{ try{ const v=f(); return Array.isArray(v)?v.map(String):null; }catch(e){ return null; } }; return ()=>({'+Object.entries(TRACK).map(([k,e])=>k+':K(()=>'+e+')').join(',')+'}); })()',ctx);
const SRC={}; for(const k in TRACK) SRC[k]=new Map();
const errs=[];
for(const f of FILES){ let code=null; try{ code=fs.readFileSync(path.join(ROOT,f),'utf8'); }catch(e){ errs.push(f+': 파일이 없다'); }
  if(code!==null) try{ vm.runInContext(code,ctx,{filename:f}); }catch(e){ errs.push(f+': '+String(e&&e.message||e).slice(0,160)); }
  const now=tracker(); for(const k in now) if(now[k]) for(const id of now[k]) if(!SRC[k].has(id)) SRC[k].set(id,f); }
if(errs.length) fail('게임 파일을 읽다가 오류가 났다(빈 껍데기에 없는 브라우저 기능일 수 있다):\n  '+errs.join('\n  '));
const G=n=>vm.runInContext(n,ctx);
const srcOf=(k,id)=>SRC[k].get(String(id))||fail('어느 파일에서 왔는지 모른다: '+k+' '+id);
const tsrc=k=>{ const it=SRC[k].values().next(); return it.done?fail('표를 찾지 못했다: '+k):it.value; };   /* 묶음 표: 첫 칸이 생긴 파일 */

/* ── 4. 값 고르기 ── */
const isRe=v=>Object.prototype.toString.call(v)==='[object RegExp]',isScal=v=>typeof v==='string'||typeof v==='boolean'||typeof v==='number';
function J(v){ if(v===null) return null; const t=typeof v;   /* 함수 · undefined는 undefined를 돌려 뺀다. Infinity · 정규식은 글로 바꾸고, _로 시작하는 열쇠는 뺀다 */
  if(t==='number') return Number.isFinite(v)?v:Number.isNaN(v)?null:v>0?'Infinity':'-Infinity';
  if(t==='string'||t==='boolean') return v; if(t!=='object') return undefined; if(isRe(v)) return String(v);
  if(Array.isArray(v)) return v.map(x=>{ const y=J(x); return y===undefined?null:y; });
  const o={}; for(const k of Object.keys(v)){ if(k[0]==='_') continue; const y=J(v[k]); if(y!==undefined) o[k]=y; } return o; }
/* 칸 하나: id · name을 앞에, 나머지는 자료의 차례대로(skip은 빼고 ren은 이름을 바꾼다), add를 붙이고 src를 끝에 */
function rec(id,name,o,src,opt){ opt=opt||{}; const r={id,name},skip=new Set(['id','name'].concat(opt.skip||[])),ren=opt.ren||{};
  for(const k of Object.keys(o||{})){ if(skip.has(k)||k[0]==='_') continue; const v=J(o[k]); if(v!==undefined) r[ren[k]||k]=v; }
  for(const k in opt.add||{}){ const v=J(opt.add[k]); if(v!==undefined) r[k]=v; } r.src=src; return r; }
const r4=x=>Math.round(x*1e4)/1e4,r2=x=>Math.round(x*100)/100;

/* ── 5. 캐릭터 · 몬스터 · 키트: 스킬과 카드 원문(게임의 카드 읽기 parseCard로 나눈다) ── */
const CH=G('CH'),CT=G('CARDTEXT'),parseCard=G('parseCard'),GRADE=/#(난이도|파괴력|생존력|기동력|제어력|만족감) \(([^)]+)\)/g,PASSIVE=new Set(['패시브','기원']);
const C_SKIP=new Set(['key','col','name','cls','grade','skills','kit','mon','mob','note']),C_FIRST=['re','base','hp','atk','range'];
/* 작은 자료 칸(함수가 아닌 짧은 표 · 목록: 아서의 수치 P · 키트의 이름 줄 names 같은 것)도 싣는다 */
const isData=v=>v!==null&&typeof v==='object'&&!isRe(v)&&(JSON.stringify(J(v))||'').length<=400;
const blk=(b,named)=>{ const r={}; if(named) r.name=b.name; r.kind=b.kind; if(b.cd) r.cd=b.cd; if(b.cond) r.cond=b.cond; r.text=[...b.lines].join('\n'); if(b.tags.length) r.tags=[...b.tags]; return r; };
function chRec(k,c,add){ const nm=String(c.name||''),i=nm.lastIndexOf(', '),r={id:k,name:nm}; if(i>=0){ r.title=nm.slice(0,i); r.short=nm.slice(i+2); } r.grade=c.grade; r.cls=c.cls;
  const ks=Object.keys(c).filter(f=>!C_SKIP.has(f)&&f[0]!=='_'&&(isScal(c[f])||isData(c[f]))); for(const f of C_FIRST) if(ks.includes(f)) r[f]=J(c[f]); for(const f of ks.filter(f=>!C_FIRST.includes(f)).sort()) r[f]=J(c[f]);
  if(typeof c.note==='string'&&c.note) r.note=c.note; Object.assign(r,add);
  const card=typeof CT[k]==='string'?CT[k]:'',P=card?parseCard(card):{blocks:[]},used=new Set();
  if(card){ const g={}; for(const m of card.matchAll(GRADE)) g[m[1]]=m[2]; if(Object.keys(g).length) r.grades=g; }
  const find=(name,pas)=>P.blocks.findIndex((b,j)=>!used.has(j)&&b.name===name&&PASSIVE.has(b.kind)===pas);
  r.skills=Object.keys(c.skills||{}).map(s=>{ const S=c.skills[s],x={id:s}; for(const f of ['name','kind','cd','r','need']) if(isScal(S[f])) x[f]=S[f];
    for(const f of Object.keys(S).filter(f=>!['name','kind','cd','r','need','kit'].includes(f)&&f[0]!=='_'&&isScal(S[f])).sort()) x[f]=S[f];
    let j=find(S.name,false); if(j<0) j=find(S.name,true); if(j>=0){ used.add(j); x.card=blk(P.blocks[j],false); } return x; });
  const pas=P.blocks.filter((b,j)=>!used.has(j)&&PASSIVE.has(b.kind)),rest=P.blocks.filter((b,j)=>!used.has(j)&&!PASSIVE.has(b.kind));
  if(pas.length) r.passives=pas.map(b=>blk(b,true)); if(rest.length) r.cardOnly=rest.map(b=>blk(b,true));   /* cardOnly: 카드에 있으나 스킬 칸과 이름이 맞지 않는 것 */
  return [r,card]; }
const withCard=(r,k,card,extra)=>{ Object.assign(r,extra||{}); if(card){ r.card=card; r.cardSrc=srcOf('card',k); } r.src=srcOf('ch',k); return r; };

function charsGroup(){ const LORE=G('LORE'),CL=G('CLASSES'),bal=balance(),MONTIER=G('MONTIER'),MONHP=G('MONHP'),TBOSS=[...G('TBOSS')],DB=[...G('DB')];
  const chars=Object.keys(CH).map(k=>{ const c=CH[k],w=bal.rows.get(k),[r,card]=chRec(k,c,w?{win:{rate:r4(w.rate),w:w.w,g:w.g,t:r2(w.time)}}:{}),L=LORE[k],lore={};
    if(L){ if(L.me) lore.me=L.me; for(const f of ['rel','st']) if(L[f]&&L[f].length) lore[f]=J(L[f]); }
    return withCard(r,k,card,Object.keys(lore).length?{lore}:null); });
  const monsters=Object.getOwnPropertyNames(CH).filter(k=>CH[k].mon||CH[k].mob).map(k=>{ const c=CH[k],[r,card]=chRec(k,c,{kind:c.mon?'boss':'mob'}),x={};
    if(MONTIER[k]!=null||MONHP[k]) x.raid={tier:MONTIER[k],hp:J(MONHP[k])}; if(TBOSS.includes(k)) x.tower=TBOSS.indexOf(k)+1; if(DB.includes(k)) x.doc=true; return withCard(r,k,card,x); });
  const classes=Object.keys(CL).map(k=>rec(k,k,CL[k],srcOf('cls',k)));
  return {sets:{chars,classes,monsters,balance:bal.meta},src:{balance:bal.src}}; }
/* 밸런스 보고(tools/balance.py --json)의 캐릭터마다 승률. 없으면 빈 표 */
function balance(){ const f=path.join(ROOT,'docs','밸런스.json'),rows=new Map(); let d=null; try{ d=JSON.parse(fs.readFileSync(f,'utf8')); }catch(e){}
  if(!d||!Array.isArray(d.rows)) return {rows,meta:{},src:'docs/밸런스.json'}; for(const w of d.rows) rows.set(w.k,w);
  return {rows,meta:{ver:d.ver,date:d.date,pool:d.pool,n:d.n,chars:d.rows.length},src:'docs/밸런스.json'}; }

function kitsGroup(){ const PERKS=G('PERKS');
  const kits=Object.getOwnPropertyNames(CH).filter(k=>CH[k].kit).map(k=>{ const c=CH[k],[r,card]=chRec(k,c,{kind:c.kind||c.cls}); return withCard(r,k,card); });
  const perks=Object.keys(PERKS).map(k=>rec(k,PERKS[k].name,PERKS[k],srcOf('perk',k)));
  return {sets:{kits,perks},src:{}}; }

/* ── 6. 등반: 수치표 · 권능 · 장비 · 시너지 ── */
function towerGroup(){ const P=G('POWERS'),GE=G('GEAR'),SY=G('SY'),twTags=G('twTags'),synOf=G('synOf'),TPOW=new Set(G('TPOW()')),FLAT=G('PLFLAT'),UNIQ=G('UNIQ'),TWSET=G('TWSET'),BOONS=G('BOONS'),CURSES=G('CURSES');
  const powers=Object.keys(P).filter(id=>id[0]!=='@').map(id=>{ const p=P[id],add={syn:synOf(id),tags:twTags(id)}; if(typeof p.active==='function') add.active=true; if(TPOW.has(id)) add.tower=true; if(FLAT.has(id)) add.flat=true;
    return rec(id,p.name,p,srcOf('pw',id),{skip:['syn'],ren:{src:'origin'},add}); });
  const gear=Object.keys(GE).map(id=>{ const g=GE[id],p=P['@'+id]||{}; return rec(id,g.name,g,srcOf('gear',id),{ren:{src:'origin'},add:{text:p.text,syn:synOf('@'+id),tags:twTags('@'+id)}}); });
  const synergies=Object.keys(SY).map(k=>rec(k,SY[k].name,SY[k],srcOf('sy',k)));
  const unique=Object.keys(UNIQ).map(k=>({id:k,name:UNIQ[k][0],text:UNIQ[k][1],src:srcOf('uniq',k)}));
  const gearSets=Object.keys(TWSET).map(k=>rec(k,TWSET[k].name,TWSET[k],srcOf('twset',k)));
  const shop=Object.keys(BOONS).map(k=>rec(k,BOONS[k].name,BOONS[k],srcOf('boon',k))),curses=Object.keys(CURSES).map(k=>rec(k,CURSES[k].name,CURSES[k],srcOf('curse',k)));
  const tagging={order:J(G('TAGS')),rules:G('TAGRULE').map(r=>[r.t,String(r.re),r.not?String(r.not):'']),toSyn:J(G('TAG2SY'))};
  return {sets:{numbers:J(G('TWB')),powers,gear,synergies,charSyn:J(G('TWSYN')),unique,gearSets,shop,curses,tagging},src:{numbers:tsrc('twb'),charSyn:tsrc('twsyn'),tagging:tsrc('tag')}}; }

/* ── 7. 떨어지는 나락(game/narak.js · game/narak-sim.js) ── */
function narakGroup(){ const NK=G('NK'),N=NK.N,S=NK.sim||{},BOSS=S.BOSS||[],POOL=S.POOL||[];
  const zones=NK.ZONE.map((z,i)=>{ const B=BOSS[i]||{},boss={name:z[2]}; for(const f of ['hp','r','sp','pat']) if(B[f]!==undefined) boss[f]=J(B[f]);
    return {id:i+1,name:z[0],line:z[1],boss,pool:J(POOL[i]||[]),rar:J(N.rar[i]),src:srcOf('nkZ',i+1)}; });
  const sets=Object.keys(NK.FAM).map(f=>{ const F=NK.FAM[f]; return {id:f,name:F[0],col:F[1],icon:F[2],lore:F[3],kw:J(NK.FAMKW[f]||[]),relics:Object.values(NK.A).filter(a=>a.f===f).length,
    tiers:(NK.SET[f]||[]).map(([n,e])=>({n,eff:J(e),desc:NK.descSet(f,n)})),src:srcOf('nkF',f)}; });
  const relics=Object.values(NK.A).map(a=>({id:a.id,name:a.n,fam:a.f,rar:a.r,mx:a.mx,u:a.u,cond:a.cond,eff:J(a.e),desc:NK.descA(a.id,1),descMax:NK.descA(a.id,a.mx),lore:a.lore,src:srcOf('nkA',a.id)}));
  const tablets=Object.values(NK.T).map(t=>rec(t.id,t.n,t,srcOf('nkT',t.id),{skip:['n'],ren:{r:'rar',c:'cells'},add:{desc:NK.descT(t.id),rot:NK.canRot(t.id)}}));
  const weapons=Object.keys(NK.WP).map(k=>{ const w=NK.WP[k],sk=w.sk||[];   /* 무기마다 다른 칸(투사체 속도 proj · 튀는 범위 splash · 관통 pierce · 내려찍기 slam …)은 있는 것만 */
    return rec(k,w.n,w,srcOf('nkW',k),{skip:['n','d','lore','sk','up'],add:{desc:w.d,lore:w.lore,cost:N.wpCost[k],
      skill:{name:sk[0],text:sk[1],cd:sk[2],dmg:sk[3],type:sk[4]},up:(w.up||[]).map(T=>T.map(u=>({name:u[0],text:u[1],eff:J(u[2])}))),
      traits:Object.keys((NK.WT||{})[k]||{}).map(f=>({form:f,list:NK.WT[k][f].map(u=>({name:u[0],text:u[1],eff:J(u[2])}))})),   /* 형태별 특성(v.0.0.13): form = 제련길 · x = 극의 */
      forge:(()=>{ const L=[],walk=(A,st,pre)=>A.forEach((nd,i)=>{ const o={id:pre+i,stage:st+1,name:nd.n,desc:NK.fgDesc(nd,st),eff:J(nd.e)}; if(nd.d) o.line=nd.d; if(nd.w) o.shape=J(nd.w); L.push(o); walk(nd.c,st+1,pre+i); }); walk((NK.FG||{})[k]||[],0,''); return L; })()}}); });   /* 제련 트리(v.0.0.4): id = 길(글자 하나가 한 단계) */
  const garb=Object.keys(NK.GARB).map(k=>{ const g=NK.GARB[k]; return {id:k,name:g[0],lore:g[1],eff:J(g[2]),desc:NK.descGarb(k),need:NK.garbNeed(k),unlock:J(g[3]),src:srcOf('nkG',k)}; });
  const pacts=Object.keys(NK.PACT).map(k=>{ const p=NK.PACT[k]; return {id:k,name:p[0],lore:p[1],eff:J(p[2]),desc:NK.descPact(k),src:srcOf('nkP',k)}; });
  const events=Object.keys(NK.EV).map(k=>{ const E=NK.EV[k]; return {id:k,name:E[0],text:E[1],options:E[2].map(o=>({label:o[0],text:o[1],eff:J(o[2])})),src:srcOf('nkE',k)}; });
  const keywords=Object.keys(NK.KW).map(k=>{ const K=NK.KW[k]; return {id:k,name:K[0],text:K[1],stats:J(K.slice(2)),src:srcOf('nkK',k)}; });
  const stats=Object.keys(NK.ST).map(k=>{ const s=NK.ST[k]; return {id:k,name:s[0],unit:s[1],dec:s[2]||0,src:srcOf('nkS',k)}; });
  const paths=Object.keys(NK.PATHN).map(k=>({id:k,name:NK.PATHN[k][0],text:NK.PATHN[k][1],src:srcOf('nkPa',k)}));
  const rarity=NK.RAR.map((n,i)=>({id:i,name:n})).filter(x=>x.name).map(x=>Object.assign(x,{src:tsrc('nkN')}));
  const mobs=Object.keys(S.MOB||{}).map(k=>rec(k,S.MOB[k].n,S.MOB[k],srcOf('nkM',k),{skip:['n','c']}));
  return {sets:{numbers:J(N),zones,sets,relics,tablets,weapons,garb,pacts,events,keywords,stats,paths,rarity,conds:J(NK.ACOND),mobs,simNumbers:J(S.K||{})},
    src:{numbers:tsrc('nkN'),conds:tsrc('nkC'),simNumbers:tsrc('nkSK')}}; }

/* ── 7-2. 전사의 무덤(game/mudeom.js · game/mudeom-data.js · game/mudeom-ev2~7.js) ── */
function mudeomGroup(){ const MD=G('MD'),T=(tab,k,o)=>Object.keys(tab).map(id=>rec(id,tab[id].n||tab[id].by,tab[id],srcOf(k,id),Object.assign({skip:['n','c']},o||{})));
  const br=b=>Array.isArray(b)?b.map(x=>({text:x.t,eff:J(x.e)})):{text:(b||{}).t,eff:J((b||{}).e)};
  const events=Object.keys(MD.EV).map(id=>{ const E=MD.EV[id]; return {id,name:E.n,kind:E.k,zone:E.z==null?1:E.z,origin:E.org,floors:J(E.f),need:J(E.need),text:E.t,
    options:E.o.map(o=>o.chk?{label:o.l,check:J(o.chk),tag:o.tag,hide:o.hide,need:J(o.need),ok:br(o.ok),no:br(o.no)}:{label:o.l,hide:o.hide,need:J(o.need),text:o.t,eff:J(o.e)}),src:srcOf('mdE',id)}; });
  const abilities=MD.ABK.map(k=>({id:k,name:MD.AB[k][0],trait:MD.AB[k][1],text:MD.AB[k][2],src:tsrc('mdN')}));
  const zones=MD.ZONE.map((z,i)=>z?{id:i,name:z.n,sub:z.s,text:z.d,out:z.out,src:tsrc('mdO')}:null).filter(Boolean);
  return {sets:{numbers:J(MD.N),abilities,zones,origins:T(MD.ORIGIN,'mdO'),gear:T(MD.GEAR,'mdG'),skills:T(MD.SK,'mdS'),traits:T(MD.TRAIT,'mdT'),patrons:T(MD.PATRON,'mdP'),companions:T(MD.CO,'mdC'),mobs:T(MD.MOB,'mdM'),
      endings:T(MD.END,'mdD'),feats:T(MD.FEAT,'mdF'),events,epitaphs:MD.EPI.map((t,i)=>({id:i,text:t,src:tsrc('mdO')}))},
    src:{numbers:tsrc('mdN')}}; }

/* ── 8. 주시(game/juwi.js) ── */
function juwiGroup(){ const JW=G('JW'),ivt=(iv)=>JW.IVT[iv.k]?JW.ivText(iv,'{x}'):'';   /* 글 틀이 없는 종류(chaos = 그때마다 다른 개입으로 바뀐다)는 빈 글 */
  const ivRec=(iv,src)=>({id:iv.id,name:iv.n,faction:iv.f,kind:iv.k,v:iv.v,t:iv.t,bad:iv.bad,text:ivt(iv),src});
  const factions=JW.F.map(f=>({id:f,name:f,col:JW.FCOL[f],opp:JW.OPP[f]||'',watch:J(JW.FTR[f]),gifts:J(JW.FGT[f]),live:J(JW.FLV[f]),mood:J(JW.MOOD[f]),quotes:J(JW.FQ[f]),src:srcOf('jwF',f)}));
  const beings=JW.B.map(b=>{ const r={id:b.id,name:b.t,who:b.w,faction:b.f,faction2:b.f2,char:b.k,watch:b.tr,gift:b.g}; if(JW.BTR[b.t]) r.trial=JW.BTR[b.t]; r.bad=b.bad; r.iv=J(b.iv);
    if(JW.BIV[b.t]) r.ivs=JW.BIV[b.t].map(iv=>{ const x=ivRec(iv); delete x.faction; delete x.src; return x; }); r.quotes=J(b.q); r.src=srcOf('jwB',b.id); return r; });
  const gifts=Object.keys(JW.GT).map(k=>{ const g=JW.GT[k]; return {id:k,name:g[0],faction:g[1],eff:J(g[2]),text:[1,2,3].map(t=>JW.fxText(g[2],t)),src:srcOf('jwG',k)}; });
  const interventions=JW.IV.map(iv=>ivRec(iv,srcOf('jwI',iv.id)));
  const trials=Object.keys(JW.TR).map(k=>{ const T=JW.TR[k],r={id:k,name:T[0],text:JW.trText(k),reward:JW.trReward(k),kind:T[2],amount:T[3]};
    if(T[4]) r.cond=J(T[4]); r.free=JW.TRFREE.includes(k); r.src=srcOf('jwT',k); return r; });   /* cond: 존재마다의 시련이 붙인 조건 표([셈, 견줌, 값]) */
  const bonds=Object.keys(JW.SYX).map(k=>{ const X=JW.SYX[k]; return {id:k,name:k,key:X[0],value:J(JW.BV[X[0]]),text:X[1],beings:J(X[2]),src:srcOf('jwY',k)}; });
  const js=tsrc('jwN');
  return {sets:{numbers:J(JW.N),factions,beings,gifts,interventions,trials,bonds,bondValues:J(JW.BV),fxText:J(JW.FXT),ivText:J(JW.IVT),ivName:J(JW.IVN),sit:J(JW.SIT),full:J(JW.FULL),watchText:J(JW.TRT),
      lines:{bad:J(JW.BADM),sponsor:J(JW.SPM)},rules:{live:J(JW.LIVE),ivKey:J(JW.IVKEY),giftIv:J(JW.GIVK)}},
    src:{numbers:js,bondValues:tsrc('jwV'),fxText:tsrc('jwX'),ivText:js,ivName:js,sit:js,full:js,watchText:js,lines:js,rules:js}}; }

/* ── 9. 유희 카드 결투(game/yuhui.js) ── */
function yuhuiGroup(){ const YH=G('YH'),SER=new Map(YH.SER.map(x=>[x[0],x[1]]));
  const cards=Object.keys(YH.C).map(k=>{ const c=YH.C[k]; return {id:k,name:c.n,lv:c.lv,type:c.t,types:[...String(c.t)].map(ch=>YH.TAG[ch]).filter(Boolean),series:c.g,seriesName:SER.get(c.g)||'',text:c.d,src:srcOf('yhC',k)}; });
  const weapons=Object.keys(YH.W).map(k=>{ const w=YH.W[k]; return {id:k,name:w.n,main:w.main,act:w.act,series:w.g,text:w.d,quote:w.q,src:srcOf('yhW',k)}; });
  const presets=YH.PRE.map(p=>({id:p.n,name:p.n,cards:J(p.c),weapons:J(p.w),src:srcOf('yhP',p.n)}));
  const ys=tsrc('yhR');
  return {sets:{rules:{HP:YH.HP,MAXT:YH.MAXT,DECKN:YH.DECKN,WPN:YH.WPN,SUMMAX:YH.SUMMAX,EQ:J(YH.EQ),SOON:J(YH.SOON)},cards,weapons,presets,tags:J(YH.TAG),series:J(Object.fromEntries(SER)),status:J(YH.STD),ailments:J(YH.AIL),summons:J(YH.SUM)},
    src:{rules:ys,tags:ys,series:ys,status:ys,ailments:ys,summons:ys}}; }

/* ── 10. 쓰기: 파일 머리(schema · group · src) + sets. 목록은 한 줄에 한 칸, 표는 한 줄에 한 열쇠
   판 번호(ver)는 index.json에만 적는다(판만 올라도 모든 파일의 해시가 바뀌면 무엇이 바뀌었는지 가릴 수 없다) ── */
const VER=G('VER'),q=JSON.stringify;
function body(v,ind){ if(Array.isArray(v)) return v.length?'[\n'+v.map((x,i)=>ind+'  '+q(x)+(i<v.length-1?',':'')).join('\n')+'\n'+ind+']':'[]';
  const ks=Object.keys(v); return ks.length?'{\n'+ks.map((k,i)=>ind+'  '+q(k)+': '+q(v[k])+(i<ks.length-1?',':'')).join('\n')+'\n'+ind+'}':'{}'; }
function fileText(group,g){ const L=['{','  "schema": '+SCHEMA+',','  "group": '+q(group)+','];
  if(Object.keys(g.src).length) L.push('  "src": '+q(g.src)+','); L.push('  "sets": {'); const ns=Object.keys(g.sets);
  ns.forEach((n,i)=>L.push('    '+q(n)+': '+body(g.sets[n],'    ')+(i<ns.length-1?',':''))); L.push('  }','}'); return L.join('\n')+'\n'; }
const GROUPS={chars:charsGroup,kits:kitsGroup,tower:towerGroup,narak:narakGroup,mudeom:mudeomGroup,juwi:juwiGroup,yuhui:yuhuiGroup},out=new Map(),files={};
for(const name of Object.keys(GROUPS)){ const g=GROUPS[name](),n={};
  for(const s of Object.keys(g.sets)){ const v=g.sets[s]; n[s]=Array.isArray(v)?v.length:Object.keys(v).length; if(!n[s]&&!(name==='chars'&&s==='balance')) fail(name+'.'+s+'가 비었다'); }
  const text=fileText(name,g); try{ JSON.parse(text); }catch(e){ fail(name+'.json이 JSON이 아니다: '+e.message); }
  const buf=Buffer.from(text,'utf8'); out.set(name+'.json',buf); files[name+'.json']={n,hash:crypto.createHash('sha256').update(buf).digest('hex').slice(0,12),bytes:buf.length}; }
out.set('index.json',Buffer.from('{\n  "schema": '+SCHEMA+',\n  "ver": '+q(VER)+',\n  "files": '+body(files,'  ')+'\n}\n','utf8'));

/* ── 11. 쓰거나(기본) 견주거나(--check) ── */
const have=fs.existsSync(OUT)?fs.readdirSync(OUT).filter(f=>fs.statSync(path.join(OUT,f)).isFile()):[];
const read=f=>{ try{ return fs.readFileSync(path.join(OUT,f),'utf8').replace(/\r\n/g,'\n'); }catch(e){ return null; } };
const diff=[...out.keys()].filter(f=>read(f)!==out.get(f).toString('utf8')).map(f=>f+(have.includes(f)?' 다름':' 빠짐')).concat(have.filter(f=>!out.has(f)).map(f=>f+' 남음'));
const total=[...out.values()].reduce((a,b)=>a+b.length,0),ms=Number(process.hrtime.bigint()-T0)/1e6,sum='파일 '+out.size+'개 · '+(total/1048576).toFixed(2)+'MB · '+(ms/1000).toFixed(1)+'초';
if(CHECK){ if(diff.length){ console.log('게임 자료가 코드와 다르다: '+diff.join(' · ')+' — node tools/gamedata.js로 다시 뽑아 함께 올린다'); process.exit(1); }
  console.log('게임 자료 그대로: '+sum); process.exit(0); }
fs.mkdirSync(OUT,{recursive:true});
for(const [f,b] of out) if(read(f)!==b.toString('utf8')) fs.writeFileSync(path.join(OUT,f),b);
for(const f of have) if(!out.has(f)) fs.unlinkSync(path.join(OUT,f));
console.log('게임 자료: '+(diff.length?'바뀜 '+diff.join(' · '):'바뀐 것 없음')+' · '+sum+' → docs/gamedata/');   /* 바뀐 것을 앞에(관문 표는 줄 앞쪽만 보인다) */
