"use strict";
/* 뽑기 연출 · 임무 · 함께 등반 · 레벨 · 업적 · 저장 · 시작 화면 · 보상 코드 */
/* ═════ 뽑기 연출과 천장 ═════
   천장: 전설 이상이 PITY번 안에 안 나오면 다음 한 번은 전설 이상이 나온다(시험장에서 정한 값). */
const PITY=60;
{ const po0=pullOne; pullOne=function(minIdx){ PF.pity=(PF.pity||0)+1; const r=po0(PF.pity>=PITY?Math.max(minIdx||0,2):minIdx); if(r&&GORD[r.g]>=2) PF.pity=0; mission('pull',1); return r; };
  /* 모양(CSS)은 ui/legacy.css로 옮겼다 */
  const gs0=gachaScreen; gachaScreen=function(res){ if(res&&res.length&&!res.shown){ res.shown=true; return gachaShow(res,()=>gachaScreen(res)); } gs0(res); const p=$('tw-body').querySelector('.brand p'); if(p) p.textContent+=' · 전설 이상 보장까지 '+Math.max(0,PITY-(PF.pity||0))+'번'; }; }
function gachaShow(res,done){ /* 뒤의 판에서 통째로 바꿨다. 이 몸통은 쓰지 않는다 */ }

/* ═════ 임무: 날마다 셋, 주마다 셋. 채우면 코인과 별무리의 흔적을 받는다(값은 시험장에서 정했다) ═════ */
const MS_D=[['win','이긴다',[2,3],400,1],['hard','컴퓨터 실력 어려움에서 이긴다',[1,2],450,1],['dmg','준 피해를 모은다',[3000,5000],400,1],['tower','등반에서 층을 넘는다',[3,5],500,1],['daily','오늘의 도전을 한다',[1],400,1],['pull','뽑기를 한다',[1],250,1],['cls','{c}{로} 이긴다',[1,2],450,1],['raid','레이드 보스를 쓰러뜨린다',[1],500,1],['play','판을 끝까지 한다',[4,6],300,1]];
const MS_W=[['win','이긴다',[20],2500,5],['tower','등반에서 층을 넘는다',[15],2500,5],['uniq','서로 다른 캐릭터로 이긴다',[5],2000,4],['dmg','준 피해를 모은다',[40000],2000,3],['raid','레이드 보스를 쓰러뜨린다',[5],2500,5],['pull','뽑기를 한다',[10],1500,3]];
const weekKey=()=>{ const d=new Date(),t=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7)); return t.getFullYear()+'-'+(t.getMonth()+1)+'-'+t.getDate(); };
function msRoll(){ const M=PF.ms||(PF.ms={}),mk=(pool,seed,n)=>{ let h=2166136261; for(const ch of seed) h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0; const r=()=>{ h=Math.imul(h^(h>>>15),2246822507)>>>0; h=Math.imul(h^(h>>>13),3266489909)>>>0; return ((h^=h>>>16)>>>0)/4294967296; },L=pool.slice(),out=[]; while(out.length<n&&L.length){ const q=L.splice(Math.floor(r()*L.length),1)[0],g=q[2][Math.floor(r()*q[2].length)],cls=ORDER[Math.floor(r()*6)]; out.push({t:q[0],txt:q[1].replace('{c}',cls).replace('{로}',josa(cls,'으로/로')),n:g,p:0,coin:q[3],star:q[4],cls:q[0]==='cls'?cls:undefined,u:q[0]==='uniq'?[]:undefined}); } return out; };
  let ch=false; if(M.d!==today()){ M.d=today(); M.dl=mk(MS_D,'d'+today(),3); ch=true; } if(M.w!==weekKey()){ M.w=weekKey(); M.wl=mk(MS_W,'w'+weekKey(),3); ch=true; } if(ch) pfSave(); return M; }
function mission(ev,n,meta){ const M=msRoll(); let ch=false; for(const m of M.dl.concat(M.wl)){ if(m.p>=m.n||m.t!==ev) continue; if(ev==='cls'&&m.cls!==meta) continue; if(ev==='uniq'){ if(m.u.includes(meta)) continue; m.u.push(meta); } const was=m.p; m.p=Math.min(m.n,m.p+n); ch=true; if(m.p>=m.n&&was<m.n) setTimeout(()=>toast('임무 완료 · '+m.txt,3000),3400); } if(ch) pfSave(); }
on('end',w=>{ if(practice||!w||NET.client) return; const win=w.team===0; mission('play',1); mission('dmg',Math.round(Object.values(me.dealt).reduce((a,b)=>a+b,0))); if(win){ mission('win',1); if(diff===2) mission('hard',1); mission('cls',1,me.c.cls); mission('uniq',1,baseKey(me.key)); if(ents.some(o=>o.c&&o.c.mon)) mission('raid',1); } if(SPM&&SPM.kind==='daily') mission('daily',1); });
function missionScreen(){ const M=msRoll(),row=(m,i,k)=>'<div class="pl" style="border-left-color:'+(m.c?'var(--line)':m.p>=m.n?'var(--gold)':'var(--aether)')+';opacity:'+(m.c?.5:1)+'"><b>'+esc(m.txt)+' <small style="color:var(--muted)">'+(+m.p||0).toLocaleString()+' / '+(+m.n||0).toLocaleString()+'</small></b><span style="color:var(--muted)">코인 '+(+m.coin||0).toLocaleString()+(m.star?' · 별무리 '+(+m.star||0):'')+'</span>'+(m.c?'<span>받음</span>':m.p>=m.n?'<button type="button" data-mc="'+k+i+'" style="height:34px;border:1px solid var(--gold);border-radius:8px;background:var(--panel);color:var(--gold);padding:0 12px;font-weight:700">받기</button>':'')+'<div class="mbar"><i style="width:'+Math.round(100*m.p/m.n)+'%"></i></div></div>';
  $('tw-body').innerHTML=head('MISSION','임무','코인 '+PF.coin.toLocaleString()+' · 별무리의 흔적 '+PF.star)+'<h2>오늘</h2>'+M.dl.map((m,i)=>row(m,i,'d')).join('')+'<h2>이번 주</h2>'+M.wl.map((m,i)=>row(m,i,'w')).join('')+'<p class="note">오늘 임무는 자정에, 이번 주 임무는 월요일에 바뀐다. 연습은 세지 않는다.</p><div class="dock"><button class="ghost" id="tw-out" type="button">닫기</button></div>'; $('tower').hidden=false; }
document.addEventListener('click',e=>{ const t=e.target.closest('#hub-ms,[data-mc]'); if(!t) return; if(t.id==='hub-ms') return missionScreen(); const M=msRoll(),m=(t.dataset.mc[0]==='d'?M.dl:M.wl)[+t.dataset.mc.slice(1)]; if(!m||m.c||m.p<m.n) return; m.c=1; PF.coin+=m.coin; PF.star+=m.star||0; pfSave(); sfx('win'); toast('코인 +'+m.coin.toLocaleString()+(m.star?' · 별무리 +'+m.star:'')); missionScreen(); hubCard(); });
{ const hc0=hubCard; hubCard=function(){ hc0(); const el=$('twcard'); if(!el) return; const M=msRoll(),all=M.dl.concat(M.wl),rdy=all.filter(m=>m.p>=m.n&&!m.c).length; el.insertAdjacentHTML('beforeend','<button type="button" class="msbar'+(rdy?' new':'')+'" id="hub-ms"><b>임무</b><span>'+(rdy?'받을 보상 '+rdy+'개':'오늘 '+M.dl.filter(m=>m.p>=m.n).length+'/3 · 이번 주 '+M.wl.filter(m=>m.p>=m.n).length+'/3')+'</span></button>'); }; hubCard(); }

/* ═════ 함께 오르는 등반 ═════
   방장이 방을 연 채 등반을 시작하면, 방에 있는 사람들이 모두 같은 편으로 함께 오른다. 층마다 사람 수만큼 상대도 는다(보스는 체력이 는다).
   보상과 길은 방장이 고르고, 고른 권능·장비·단련은 모두에게 똑같이 든다. 체력은 사람마다 따로 이어진다. 모두 쓰러지면 끝난다.
   들어온 사람 화면에는 무기·권능의 추가 스킬 단추가 붙지 않는다(패시브와 수치는 든다). */
/* coopN() → game/hoisted.js */
/* 1.9.11: 손님 체력(TW.php · TW.pmax)은 연결 번호가 아니라 자리 표(토큰)로 기억한다. 다시 들어오거나 그만둔 자리도 이어진다 */
const twSeat=e=>{ if(e.left) return e.left; const p=e.net&&NET.players.find(q=>q.pid===e.net.pid); return p&&p.tok?p.tok:(e.net?'~'+e.net.pid:''); };
on('begin',()=>{ if(NET.client){ $('tower').hidden=true; return; } if(!TW||!TW.on||coopN()<2) return; const f=TW.floor,n=TW.next; TW.php=TW.php||{};
  /* 2.1: 손님마다 자기 권능 · 장비 · 단련으로 채운다(twAs = 그 사람의 주머니로 바꿔 놓고 돈다, game/v2.1.js) */
  for(const e of ents){ if(e.team!==0||!e.net) continue; (typeof twAs==='function'?twAs:(x,fn)=>fn())(e,()=>{ const pid=twSeat(e),ids=twIds(); e.c=empower(e.c,ids,twAtk()); e.atk=e.c.atk; e.r=e.r||{}; e.r._w={}; for(const id of ids){ const P=e.r._w[id]={cdT:0}; if(POWERS[id].init) POWERS[id].init(P); } kitInit(e,ids); e.max=CH[e.key].hp+TW.hpB+statOf(ids).hp; e.hp=Math.max(1,Math.min(e.max,TW.php[pid]==null?e.max:TW.php[pid])); if(n.curse==='frail'){ const c=e.c,mt=c.modTake; e.c=Object.assign({},c,{modTake:(x,src,a,l,o)=>(mt?mt(x,src,a,l,o):a)*(src===x?1:TWB.curse.frail)}); } }); }
  for(const e of ents){ if(e.team!==1||e===foe||e.c.mon) continue; if(!e.c.mob||!n.horde){ e.max=e.hp=Math.round(e.c.hp*(n.elite?TWB.elite.hp:1)); if(n.elite){ const c=e.c,md=c.modDeal; e.c=Object.assign({},c,{modDeal:(x,t,a,l,o)=>(md?md(x,t,a,l,o):a)*TWB.elite.dmg}); } } } });   /* 1.9.10: 정예 길에서 사람 수만큼 는 상대도 주는 피해가 는다 */
{ const st0=twSettle; twSettle=function(w){ if(TW&&TW.on&&!TW.fin&&coopN()>1){ const n=TW.next; TW.php=TW.php||{}; for(const e of ents){ if(e.team!==0||e===me||!(e.net||e.left)) continue; const s=twSeat(e),hp=e.dead?1:Math.max(1,e.hp); TW.php[s]=n.curse==='dry'?hp:Math.min(e.max,hp+Math.round(e.max*twBand(TWB.heal.winBy,TW.floor))); TW.pmax=TW.pmax||{}; TW.pmax[s]=e.max; } } return st0.apply(this,arguments); };
  const te0=towerEnd; towerEnd=function(w){ const win=w.team===0,co=coopN()>1; te0(w); if(win) mission('tower',1); if(co) coopSend(win?null:'모두 쓰러져 등반이 끝났다'); };
  const ts0=towerScreen; towerScreen=function(lost){ ts0(lost); if(!lost&&coopN()>1) coopSend(); }; }
function coopSend(end){ if(!NET.host||!NET.tx||coopN()<2) return; const T=TW; sendAll({t:'tw',end:end||'',floor:T?T.floor:0,what:T?(T.rew?'방장이 보상을 고르는 중':T.shop?'방장이 상인과 거래하는 중':T.fork?'방장이 길을 고르는 중':T.next?'다음 상대 · '+foeLine(T.next):''):'',pw:T?T.pw.map(id=>POWERS[id].name+' '+POWERS[id].lv):[],gear:T?['w','a','t'].filter(s=>GEAR[T.gear[s]]).map(s=>GEAR[T.gear[s]].name):[],best:PF.tw.best}); }
function coopInfo(d){ $('res').hidden=true; $('tw-body').innerHTML=d.end?head('TOWER','함께 등반',esc(d.end))+'<div class="dock"><button class="ghost" id="tw-out" type="button">닫기</button></div>':head('TOWER · 함께','등반 '+(+d.floor|0)+'층',esc(d.what))+(Array.isArray(d.ids)?twOwned(d.ids,'모두에게 든 '):(d.pw.length?'<p class="note">모두에게 든 권능: '+d.pw.map(esc).join(' · ')+'</p>':'')+(d.gear.length?'<p class="note">모두에게 든 장비: '+d.gear.map(esc).join(' · ')+'</p>':''))+'<p class="sub">길과 보상은 방장이 고른다. 방장이 올라가면 함께 시작한다.</p>'; $('tower').hidden=false; $('sel').hidden=false; }
/* 들어온 쪽도 판이 끝나면 코인을 받는다(이기면 처치 몫, 지면 사망 몫) */
{ const sr1=showResult; showResult=function(){ if(NET.client&&over&&over.winner&&me&&!over.paid){ over.paid=true; const g=earn(over.winner.team===me.team); pfSave(); sr1(); $('r-sub').textContent='코인 +'+g.c+(g.st?' · 별무리 +'+g.st:'')+(g.note?' · '+g.note:'')+' · '+$('r-sub').textContent; hubCard(); return; } sr1(); }; }

/* ═════ 계정 레벨 · 업적 보상 ═════ (값은 시험장에서 정했다)
   경험치: 이기면 100, 지면 40, 업적 하나에 80. 레벨 L에서 다음 레벨까지 150+50×L.
   레벨이 오르면 코인 500+100×레벨, 다섯 레벨마다 별무리의 흔적 5. 업적은 달성하는 순간 보상이 들어온다. */
const xpNeed=L=>150+50*L;
function lvInfo(){ let L=1,x=Number.isFinite(+PF.xp)?+PF.xp:0; while(x>=xpNeed(L)&&L<9999){ x-=xpNeed(L); L++; } return {lv:L,cur:x,need:xpNeed(L)}; }
function gainXp(n){ const a=lvInfo().lv; PF.xp=(PF.xp||0)+n; const b=lvInfo().lv; if(b>a){ let c=0,s=0; for(let L=a+1;L<=b;L++){ c+=500+100*L; if(L%5===0) s+=5; } PF.coin+=c; PF.star+=s; setTimeout(()=>{ sfx('win'); toast('레벨 '+b+' · 코인 +'+c.toLocaleString()+(s?' · 별무리 +'+s:''),4200); },4600); } pfSave(); }
const ACHPAY={w50:[2000,8],st7:[1000,3],v10:[800,2],v40:[2500,10],m3:[1000,3],myth:[1000,3],hydra:[1000,3],t10:[1200,4],t15:[2000,6],t25:[3000,10],stmax:[1500,5],stall:[3000,10],d7:[2000,6],g50:[2500,8],gmyth:[1500,5]};
const achPay=id=>ACHPAY[id]||[400,1];
function achSettle(quiet){ PF.achPaid=PF.achPaid||{}; let c=0,s=0,n=0; for(const a of ACH){ if(PF.ach[a[0]]&&!PF.achPaid[a[0]]){ PF.achPaid[a[0]]=1; const p=achPay(a[0]); c+=p[0]; s+=p[1]; n++; } } if(!n) return; PF.coin+=c; PF.star+=s; gainXp(80*n); pfSave(); if(!quiet) setTimeout(()=>toast('업적 보상 · 코인 +'+c.toLocaleString()+' · 별무리 +'+s,3600),2400); else setTimeout(()=>toast('지금까지 이룬 업적 '+n+'개의 보상 · 코인 +'+c.toLocaleString()+' · 별무리 +'+s,4200),1500); }
{ const ac0=achCheck; achCheck=function(x){ ac0(x); achSettle(false); }; achSettle(true);
  on('end',w=>{ if(practice||!w||NET.client) return; gainXp(w.team===0?100:40); });
  const sr2=showResult; showResult=function(){ if(NET.client&&over&&over.winner&&me&&!over.xp){ over.xp=true; gainXp(over.winner.team===me.team?100:40); } sr2(); };
  const hc1=hubCard; hubCard=function(){ hc1(); const el=$('twcard'); if(!el) return; const h=el.querySelector('.hubh'),L=lvInfo(); if(h) h.insertAdjacentHTML('afterend','<div class="lvbar"><b>Lv '+L.lv+'</b><div><i style="width:'+Math.round(100*L.cur/L.need)+'%"></i></div><span>'+L.cur+' / '+L.need+'</span></div>'); }; hubCard();
  const dr0=drawRec; drawRec=function(){ dr0(); const el=$('rec'); if(!el) return; const L=lvInfo(); el.insertAdjacentHTML('afterbegin','<h2>계정</h2><div class="pl"><b>레벨 '+L.lv+'</b><span style="color:var(--muted)">다음 레벨까지 '+(L.need-L.cur)+'</span><div class="mbar"><i style="width:'+Math.round(100*L.cur/L.need)+'%"></i></div></div>');
    el.querySelectorAll('.pl').forEach(p=>{ const b=p.querySelector('b'); if(!b) return; const a=ACH.find(q=>b.textContent.replace(/^[◆◇] /,'')===q[1]); if(a){ const pay=achPay(a[0]); p.insertAdjacentHTML('beforeend','<span style="color:'+(PF.ach[a[0]]?'var(--muted)':'var(--gold)')+';font-size:11.5px;flex-basis:100%">'+(PF.ach[a[0]]?'받음 · ':'보상 · ')+'코인 '+pay[0].toLocaleString()+' · 별무리 '+pay[1]+'</span>'); } });
    const rs=$('rec-reset'); if(rs) rs.insertAdjacentHTML('beforebegin','<h2>저장</h2><p class="note">기록·코인·캐릭터·조합은 이 기기의 브라우저에만 있다. 기기를 바꾸거나 브라우저 자료를 지우기 전에 내보내 둔다.</p><div class="row"><button type="button" id="sv-out">저장 내보내기</button><button type="button" id="sv-in">저장 가져오기</button></div>'); }; }
/* 저장 내보내기 · 가져오기: 이 앱이 브라우저에 적어 둔 것을 한 덩어리 글로 만든다 */
const SAVEKEYS=['aether1','aetherProfile','aetherTower','aetherGuide','aetherName','aetherSeen','aetherSound','aetherForge','aetherBuilds','aetherBuildSel','aetherBench','aetherUI'];   /* aetherUI: 화면이 쓰는 칸(ui/base.js UI.store) */
/* 저장 글 만들기 · 받기. 글로 옮기든 파일로 옮기든 같은 검사를 거친다: 아는 칸만, 꼴이 맞는 것만 받는다(남이 건넨 글에 엉뚱한 것이 섞여 있어도 들어오지 않게) */
function saveText(){ const o={}; for(const k of SAVEKEYS){ const v=localStorage.getItem(k); if(v!==null) o[k]=v; } return 'AETHER1:'+btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }
function saveLoad(v){ v=String(v==null?'':v).trim(); if(!/^AETHER1:/.test(v)||v.length>3e6) throw 0; const o=JSON.parse(decodeURIComponent(escape(atob(v.slice(8))))); if(!o||typeof o!=='object'||Array.isArray(o)||typeof o.aetherProfile!=='string') throw 0;
  const put=[]; for(const k of SAVEKEYS){ if(!Object.prototype.hasOwnProperty.call(o,k)) continue; const x=o[k]; if(k==='aetherUI'){ if(typeof x==='string'&&x.length<=1e6) try{ const j=JSON.parse(x); if(j&&typeof j==='object'&&!Array.isArray(j)) put.push([k,x]); }catch(e){} continue; } /* 화면 칸은 JSON 객체일 때만 받고, 깨졌으면 그 칸만 건너뛴다 */ if(typeof x!=='string'||x.length>1e6) throw 0; if(k==='aetherTab'){ if(/^[a-z]{2,8}$/.test(x)) put.push([k,x]); continue; } /* 마지막 탭은 날글(3.4.1) */ if(k!=='aetherName'&&k!=='aetherSeen'){ const j=JSON.parse(x); if(!j||typeof j!=='object') throw 0; if(['aetherForge','aetherBuilds','aetherGuide'].includes(k)!==Array.isArray(j)) throw 0; } else if(k==='aetherName'){ const nm=cleanName(x); if(!nm) continue; put.push([k,nm]); continue; } put.push([k,x]); }
  if(!put.length) throw 0; for(const [k,x] of put) localStorage.setItem(k,x); }
document.addEventListener('click',async e=>{ const t=e.target.closest('#sv-out,#sv-in,#sv-apply,#sv-copy'); if(!t) return;
  if(t.id==='sv-out'){ const code=saveText();
    $('tw-body').innerHTML=head('SAVE','저장 내보내기','아래 글을 통째로 복사해 보관한다')+'<textarea id="sv-text" readonly style="width:100%;height:180px;border:1px solid var(--line);border-radius:10px;background:var(--deep);color:var(--muted);font:11px var(--mono);padding:10px;user-select:text;-webkit-user-select:text;touch-action:auto">'+code+'</textarea><div class="dock"><button class="go" id="sv-copy" type="button">복사</button><button class="ghost" id="tw-out" type="button">닫기</button></div>'; $('tower').hidden=false; }
  else if(t.id==='sv-copy'){ const v=$('sv-text').value; try{ await navigator.clipboard.writeText(v); toast('복사했다 · 메모장이나 메신저의 나에게 보내기에 붙여 둔다',3600); }catch(x){ $('sv-text').select(); toast('글을 길게 눌러 직접 복사한다'); } }
  else if(t.id==='sv-in'){ $('tw-body').innerHTML=head('SAVE','저장 가져오기','내보낸 글을 붙여 넣는다')+'<textarea id="sv-text" placeholder="AETHER1:…" style="width:100%;height:180px;border:1px solid var(--line);border-radius:10px;background:var(--deep);color:var(--ink);font:11px var(--mono);padding:10px;user-select:text;-webkit-user-select:text;touch-action:auto"></textarea><p class="note">지금 이 기기에 있는 기록은 가져온 것으로 바뀐다.</p><div class="dock"><button class="go" id="sv-apply" type="button">가져온다</button><button class="ghost" id="tw-out" type="button">닫기</button></div>'; $('tower').hidden=false; }
  else if(t.id==='sv-apply'){ try{ saveLoad($('sv-text').value); toast('가져왔다 · 다시 연다'); setTimeout(()=>location.reload(),900); }catch(x){ toast('글이 맞지 않는다. 내보낸 글을 처음부터 끝까지 붙였는지 본다',3600); } } });

/* ═════ 함께 할 때의 임시 캐릭터 ═════
   방에 있는 동안, 가지지 않은 캐릭터 가운데 셋을 무작위로 빌려 쓴다. 전설·히든·신화는 빼고 고른다.
   그 아래 등급을 모두 가졌다면 전설 가운데 셋을 빌린다. 방을 나가면 사라진다. */
function tempRoll(){ const un=g=>gachaPool(g).filter(k=>!PF.own[k]); let pool=un('고화').concat(un('서사')); if(!pool.length) pool=un('전설'); return pool.sort(()=>Math.random()-.5).slice(0,3); }
{ const lk0=locked; locked=function(k){ if((NET.host||NET.client)&&NET.temp&&NET.temp.includes(baseKey(k))&&!(CH[k]&&CH[k].re)) return false; return lk0(k); };
  const dn0=drawNet; drawNet=function(){ const on=NET.host||NET.client; if(on&&!NET.temp){ NET.temp=PF.open?[]:tempRoll(); if(NET.temp.length){ toast('이번 방에서 빌려 쓰는 캐릭터 · '+NET.temp.map(k=>CH[k].name.split(', ')[1]).join(' · '),4600); drawSel(); } } else if(!on&&NET.temp&&!NET.relink){ NET.temp=null; if(!PF.open&&lk0(kOf('me'))){ sel.me='ei'; sel.meR=false; save(); } drawSel(); } dn0();
    const el=$('n-list'); if(on&&el&&NET.temp&&NET.temp.length) el.insertAdjacentHTML('afterend','<p class="note" id="n-temp">이번 방에서 빌려 쓰는 캐릭터: '+NET.temp.map(k=>CH[k].name.split(', ')[1]+' ('+CH[k].grade+' '+CH[k].cls+')').join(' · ')+'\n캐릭터 화면에서 고를 수 있다. 방을 나가면 사라진다.</p>'); const old=document.querySelectorAll('#n-temp'); if(old.length>1||(!on&&old.length)) old.forEach((x,i)=>{ if(!on||i<old.length-1) x.remove(); }); };
  const ln0=lockNote; lockNote=function(tab,qq){ const base=ln0(tab,qq); return (NET.host||NET.client)&&NET.temp&&NET.temp.length&&slot==='me'?'<p class="note" style="margin-top:10px;border-left-color:var(--ok)">이번 방에서 빌려 쓰는 캐릭터: '+NET.temp.map(k=>CH[k].name.split(', ')[1]).join(' · ')+'</p>'+base:base; }; }

/* ═════ 시작 화면 ═════
   다 읽히면(start.js가 body에 ready를 단다 · 글꼴은 1초까지 기다린다) 1초 보이고 저절로 넘어간다. 누르면(Enter · Space도) 바로 넘어간다.
   다 읽히기 전에는 「불러오는 중」이고, 그때 누른 것은 받아 두었다가 다 읽히면 넘긴다. 손을 대고 있는 동안에는 넘기지 않는다(떼면 넘어간다).
   초대 링크 · 자동 시험 · ?bc에서는 띄우지 않는다(boot.js의 BOOTQ). 다 넘어가 지우면 UI 사건 'title:gone'을 낸다(game/v1.0-1.2.js의 들어올 때 흐름이 받는다).
   별 그림은 셈 난수(Math.random)의 차례를 건드리지 않게 UI.rand로 그리고, 다 읽힌 뒤부터 그린다 */
{ /* 모양(CSS)은 ui/legacy.css로 옮겼다 */
  if(!BOOTQ.room&&!BOOTQ.bc&&!BOOTQ.auto){ const L=lvInfo(),own=Object.keys(CH).filter(k=>!CH[k].re&&PF.own[k]).length,sv=twLoad(),el=document.createElement('div'); el.id='title';
    el.innerHTML='<canvas></canvas><div class="en">AETHER</div><div class="tl">에테르</div><div class="rl"></div><div class="sb">오래도록 꿈꿔온 여정의 시작.</div><div class="pf"><span>Lv '+L.lv+'</span><span>캐릭터 '+own+'명</span><span>'+PF.w+'승</span>'+(sv?'<span>등반 '+sv.floor+'층 진행 중</span>':'')+'</div><div class="go2">불러오는 중</div><div class="vr">v'+VER+'<br>© 2026 ronaldosiuuuuu. All rights reserved.</div>';
    document.body.appendChild(el); const cv=el.querySelector('canvas'),c=cv.getContext('2d'),g2=el.querySelector('.go2'); let run=false,S=[]; const rz=()=>{ cv.width=innerWidth; cv.height=innerHeight; S=window.UI?Array.from({length:Math.min(110,Math.round(innerWidth*innerHeight/9000))},()=>({x:UI.rand()*cv.width,y:UI.rand()*cv.height,r:UI.rand()*1.4+.3,v:UI.rand()*.25+.05,p:UI.rand()*6.28})):[]; };
    const tick=t=>{ if(!run) return; c.clearRect(0,0,cv.width,cv.height); for(const s of S){ s.y-=s.v; if(s.y<-4){ s.y=cv.height+4; s.x=UI.rand()*cv.width; } c.globalAlpha=.35+.45*Math.sin(t/900+s.p); c.fillStyle=s.r>1.2?'#e3c377':'#9fe9ff'; c.beginPath(); c.arc(s.x,s.y,s.r,0,7); c.fill(); } requestAnimationFrame(tick); };
    let ready=false,want=false,hold=false,due=false,tm=0;
    const go=tap=>{ if(el.classList.contains('out')) return; el.classList.add('out'); clearTimeout(tm); removeEventListener('keydown',kd); if(tap){ try{ if(typeof audioOn==='function') audioOn(); sfx('ui'); }catch(x){} }
      setTimeout(()=>{ run=false; el.remove(); removeEventListener('resize',rz); if(window.UI) UI.emit('title:gone'); },560); };
    const press=()=>{ if(ready) go(true); else want=true; }, kd=e=>{ if(e.key==='Enter'||e.key===' ') press(); };
    el.addEventListener('pointerdown',()=>{ hold=true; }); el.addEventListener('pointerup',()=>{ hold=false; press(); }); const free=()=>{ if(!hold) return; hold=false; if(due) go(false); }; el.addEventListener('pointercancel',free); el.addEventListener('pointerleave',free); addEventListener('keydown',kd);
    /* 다 읽혔다: 별을 그리고, 받아 둔 누름이 있으면 바로 넘긴다. 없으면 글꼴을 1초까지 기다린 뒤 1초 보이고 넘긴다(화면이 가려져 있으면 보일 때부터 센다) */
    const show=()=>{ if(ready) return; ready=true; g2.textContent=matchMedia('(pointer:fine)').matches?'눌러서 시작':'화면을 눌러 시작'; run=true; rz(); addEventListener('resize',rz); requestAnimationFrame(tick);
      if(want){ go(false); return; }
      const count=()=>{ if(document.hidden){ document.addEventListener('visibilitychange',count,{once:true}); return; } tm=setTimeout(()=>{ due=true; if(!hold) go(false); },1000); };
      Promise.race([(document.fonts&&document.fonts.ready)||0,new Promise(r=>setTimeout(r,1000))]).then(count,count); };
    if(document.body.classList.contains('ready')) show(); else { setTimeout(show,12000); if(window.UI) UI.on('ready',show); else addEventListener('load',show); } } }   /* 오류로 다 읽히지 않아도 12초 뒤에는 넘어갈 수 있다(부팅 막과 같은 때). ui/base.js를 못 받았으면(UI 없음) 별 없이 다 읽힌 때(load) 넘어간다 */

/* 내 캐릭터 무작위: 가진 캐릭터(와 방에서 빌린 캐릭터) 안에서만 고른다. 연습에서는 모두 나온다 */
$('randme').onclick=()=>{ let k=randPool(new Set([sel.foe])); if(!practice){ const mine=k.filter(x=>!locked(x)); k=mine.length?mine:Object.keys(CH).filter(x=>!CH[x].re&&!locked(x)); } if(!k.length) return; if(k.length>1) k=k.filter(x=>x!==sel.me); sel.meR=false; sel.me=k[Math.floor(Math.random()*k.length)]; tab=CH[sel.me].cls; slot='me'; drawSel(); save(); toast('내 캐릭터 · '+CH[sel.me].name.split(', ')[1]); };

/* ═════ 조작키 모아 보기 ═════ 멈춤 메뉴와 설정의 도구에서 연다 */
function keysScreen(){ const pc=matchMedia('(pointer:fine)').matches,row=(k,d)=>'<div style="display:flex;gap:12px;align-items:baseline;padding:9px 0;border-bottom:1px solid var(--line)"><b style="flex:0 0 38%;font:700 13px/1.4 var(--body);color:var(--gold);word-break:keep-all">'+k+'</b><span style="flex:1;min-width:0;font:400 13.5px/1.5 var(--body);color:#d5dbf5;text-align:left;word-break:keep-all">'+d+'</span></div>',tb=L=>'<div>'+L.map(x=>row(x[0],x[1])).join('')+'</div>';
  const K=[['W A S D · 방향키','이동'],['마우스','조준 (스킬과 기본 공격이 마우스 쪽으로 나간다)'],['좌클릭 · J','기본 공격 (누르고 있으면 이어서 친다)'],['1 · 2','일반 스킬 ① ②'],['3','각성 스킬'],['4','궁극기'],['5 · 6 · 7 · 8','추가 스킬 (무기 · 권능 · 일부 캐릭터)'],['Shift','웅크리기 (캐릭터에 따라 전용 스킬)'],['Space','점프'],['Esc','멈춤 메뉴'],['T','채팅 열기 (친구와 함께 할 때) · Enter 보내기 · Esc 닫기'],['숫자패드 1~4','스킬 ①②③④와 같다']];
  const M=[['왼쪽 화면','누른 자리가 이동 스틱이 된다 (설정에서 제자리 스틱으로 바꿀 수 있다)'],['스킬 단추','누르면 가장 가까운 적 쪽으로 나간다'],['스킬 단추를 누른 채 끌기','끄는 방향으로 조준해서 쓴다 (손을 떼면 나간다)'],['기본 공격 단추','누르고 있으면 이어서 친다. 끌면 그 방향으로 친다'],['점프 · 웅크리기','오른쪽 위 단추'],['≡','멈춤 메뉴 (스킬 보기 · 그만두기)'],['뒤로 가기','열린 창을 닫는다']];
  const old=document.getElementById('keysv'); if(old) old.remove(); const d=document.createElement('div'); d.className='overlay'; d.id='keysv'; d.style.zIndex=9; d.innerHTML='<div class="wrap">'+head('CONTROLS','조작',pc?'지금은 컴퓨터로 보고 있다':'지금은 휴대폰으로 보고 있다')+(pc?'<h2>컴퓨터 (자판 · 마우스)</h2>'+tb(K)+'<h2>휴대폰 (터치)</h2>'+tb(M):'<h2>휴대폰 (터치)</h2>'+tb(M)+'<h2>컴퓨터 (자판 · 마우스)</h2>'+tb(K))+'<p class="note" style="white-space:pre-line">· 스킬 단추 색: 일반 하늘색 · 각성 보라 · 궁극 금색 · 권능 주황 · 무기 연두.\n· 궁극기는 한 판에 한 번이고, 조건을 채우면 단추가 금빛으로 뛴다.\n· 단추 크기와 왼손 배치는 설정 → 조작에서 바꾼다.</p><div class="dock"><button class="go" id="kv-out" type="button">닫기</button></div></div>'; document.body.appendChild(d); d.querySelector('#kv-out').onclick=()=>d.remove(); }
{ const pr=$('p-me'); if(pr){ const b=document.createElement('button'); b.className='ghost'; b.id='p-keys'; b.type='button'; b.textContent='조작키 보기'; pr.parentNode.insertBefore(b,pr); }
  const tl=$('tools'); if(tl){ const b=document.createElement('button'); b.className='tool'; b.id='keysb'; b.type='button'; b.innerHTML='<b>조작키</b><small>자판 · 터치 조작 모아 보기</small>'; tl.insertBefore(b,tl.children[3]||null); }
  document.addEventListener('click',e=>{ if(e.target.closest('#p-keys,#keysb')) keysScreen(); }); }

/* ═════ 둘이서(여럿이서) 함께: 레이드와 등반을 방 화면에서 바로 고른다 ═════ */
{ const dn1=drawNet; drawNet=function(){ dn1(); const q=$('n-quick'); if(q) q.hidden=!NET.host; };
  document.addEventListener('click',e=>{ const t=e.target.closest('#n-qraid,#n-qtower'); if(!t||!NET.host) return; const n=NET.players.length;
    if(t.id==='n-qraid'){ NET.players.forEach(p=>{ p.team=0; }); teamN=[1,2,3,5].find(x=>x>=n)||5; $('size').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.n===teamN)); setMode(6); lobbyOut(); goPage('play'); const a=$('acc-mode'); if(a) a.open=true; toast('함께 레이드 '+n+'명 · 보스를 고르고 싸우기를 누른다'+(teamN>n?' (빈 자리는 컴퓨터가 채운다)':''),4200); }
    else { goPage('play'); towerHome(); toast(n>1?n+'명이 함께 오른다 · 오르기 시작을 누른다':'지금은 혼자다. 친구가 들어온 뒤 시작하면 함께 오른다',3600); } }); }

/* ═════ 업적 더하기 ═════ 세는 것(PF.cnt)을 늘리고, 업적을 한꺼번에 얹는다. 보상은 achPay의 규칙대로 달성 순간 들어온다 */
PF.cnt=Object.assign({play:0,pull:0,claim:0,mw:0,raidw:0,sr:0,dmg:0,coop:0,cls:{},maxhit:0,flawless:0,tfloor:0,hardw:0,lose:0},PF.cnt||{});
{ const C=PF.cnt,clsN=c=>C.cls[c]||0,ownN=()=>Object.keys(PF.own).filter(k=>CH[k]&&!CH[k].re).length,stars=()=>STORY.reduce((a,x)=>a+x.ch.reduce((b,_,j)=>b+stStar(x,j),0),0),bossN=()=>Object.keys(PF.mon).filter(k=>PF.mon[k]>0).length;
  const A=(id,name,desc,fn,coin,star)=>{ if(ACH.some(a=>a[0]===id)) return; ACH.push([id,name,desc,fn]); ACHPAY[id]=[coin,star]; };
  A('w100','백 번의 승리','100승',()=>PF.w>=100,3000,10); A('w200','이백 승','200승',()=>PF.w>=200,5000,15); A('w500','전설의 투사','500승',()=>PF.w>=500,10000,30);
  A('st10','열 번 내리','10연승',()=>PF.streak>=10,2000,6); A('st15','멈추지 않는다','15연승',()=>PF.streak>=15,4000,12);
  A('p50','단골','50판을 끝까지 한다',()=>C.play>=50,800,2); A('p200','개근','200판을 끝까지 한다',()=>C.play>=200,2500,8); A('p500','붙박이','500판을 끝까지 한다',()=>C.play>=500,6000,20);
  A('l10','져도 일어난다','10번 진다',()=>PF.l>=10,500,2); A('hw10','어려움 숙련','어려움에서 10승',()=>C.hardw>=10,1500,5); A('hw50','어려움 정복','어려움에서 50승',()=>C.hardw>=50,5000,15);
  A('sr10','깔끔한 손','S 평가 10번',()=>C.sr>=10,1500,5); A('sr50','완벽주의','S 평가 50번',()=>C.sr>=50,5000,15); A('fl5','무결','체력을 하나도 잃지 않고 5번 이긴다',()=>C.flawless>=5,2500,8);
  A('d100k','십만','준 피해 합계 100,000',()=>C.dmg>=1e5,1000,3); A('d1m','백만','준 피해 합계 1,000,000',()=>C.dmg>=1e6,5000,15); A('hit200','한 방','한 번에 200 이상 피해',()=>C.maxhit>=200,1000,3); A('hit500','일격필살','한 번에 500 이상 피해',()=>C.maxhit>=500,3000,10);
  for(const [c,nm] of [['전사','칼잡이'],['수호자','방패잡이'],['마법사','주문꾼'],['암살자','그림자'],['지원가','버팀목'],['척후병','길잡이']]){ A('c10'+c,nm,c+josa(c,'으로/로')+' 10승',()=>clsN(c)>=10,1000,3); A('c50'+c,nm+' 달인',c+josa(c,'으로/로')+' 50승',()=>clsN(c)>=50,4000,12); }
  A('allcls','두루두루','여섯 직업 모두로 이긴다',()=>['전사','수호자','마법사','암살자','지원가','척후병'].every(c=>clsN(c)>=1),1500,5);
  A('g20','모임 스물','캐릭터 20명을 가진다',()=>ownN()>=20,1200,4); A('g30','모임 서른','캐릭터 30명을 가진다',()=>ownN()>=30,2000,6); A('g70','대가족','캐릭터 70명을 가진다',()=>ownN()>=70,5000,15); A('gleg','전설을 품다','전설 캐릭터를 가진다',()=>Object.keys(PF.own).some(k=>CH[k]&&CH[k].grade==='전설'),1000,3); A('gleg5','전설 다섯','전설 캐릭터 5명을 가진다',()=>Object.keys(PF.own).filter(k=>CH[k]&&CH[k].grade==='전설').length>=5,3000,10);
  A('pu10','첫 열 번','뽑기 10번',()=>C.pull>=10,500,2); A('pu50','손맛','뽑기 50번',()=>C.pull>=50,1500,5); A('pu200','중독','뽑기 200번',()=>C.pull>=200,5000,15);
  A('re1','다시 온 자','재림을 하나 연다',()=>Object.keys(PF.re||{}).length>=1,2000,6); A('re5','재림 다섯','재림을 다섯 연다',()=>Object.keys(PF.re||{}).length>=5,6000,20);
  A('t20','스무 층','등반 20층을 넘는다',()=>PF.tw.best>=20,2500,8); A('t30','서른 층','등반 30층을 넘는다',()=>PF.tw.best>=30,4000,12); A('t40','마흔 층','등반 40층을 넘는다',()=>PF.tw.best>=40,6000,18); A('t50','쉰 층','등반 50층을 넘는다',()=>PF.tw.best>=50,10000,30);
  A('tf50','오르고 또 오르고','등반에서 넘은 층 합계 50',()=>C.tfloor>=50,1500,5); A('tf300','산에 사는 사람','등반에서 넘은 층 합계 300',()=>C.tfloor>=300,6000,18); A('tr10','열 번의 등반','등반을 10번 시작한다',()=>PF.tw.runs>=10,800,2);
  A('b3','사냥꾼','서로 다른 보스 셋을 쓰러뜨린다',()=>bossN()>=3,1500,5); A('b10','보스 사냥꾼','서로 다른 보스 열을 쓰러뜨린다',()=>bossN()>=10,4000,12); A('ball','도감 완성','모든 보스를 쓰러뜨린다',()=>typeof MONS!=='undefined'&&MONS.every(k=>PF.mon[k]>0),10000,30); A('rw10','레이드 열 번','레이드 10승',()=>C.raidw>=10,2000,6); A('rw50','레이드 쉰 번','레이드 50승',()=>C.raidw>=50,6000,18);
  A('mw1','함께 첫 승','친구와 함께 한 판에서 이긴다',()=>C.mw>=1,800,3); A('mw10','단짝','친구와 함께 10승',()=>C.mw>=10,2500,8); A('mw50','전우','친구와 함께 50승',()=>C.mw>=50,7000,20); A('co5','함께 다섯 층','함께 등반에서 5층을 넘는다',()=>C.coop>=5,1500,5); A('co15','함께 열다섯 층','함께 등반에서 15층을 넘는다',()=>C.coop>=15,5000,15);
  A('ms10','성실','임무 보상 10번 받기',()=>C.claim>=10,1000,3); A('ms50','근면','임무 보상 50번 받기',()=>C.claim>=50,4000,12); A('dw3','사흘','오늘의 도전 3승',()=>PF.dwin>=3,800,3); A('dw15','보름','오늘의 도전 15승',()=>PF.dwin>=15,3000,10); A('ds14','두 이레','오늘의 도전을 14일 내리 이긴다',()=>PF.dstreak>=14,5000,15);
  A('ss10','이야기꾼','이야기 별 10개',()=>stars()>=10,1500,5); A('ss20','기록자','이야기 별 20개',()=>stars()>=20,3000,10); A('lv5','다섯 걸음','계정 레벨 5',()=>lvInfo().lv>=5,500,2); A('lv10','열 걸음','계정 레벨 10',()=>lvInfo().lv>=10,1500,5); A('lv20','스무 걸음','계정 레벨 20',()=>lvInfo().lv>=20,4000,12); A('lv30','서른 걸음','계정 레벨 30',()=>lvInfo().lv>=30,8000,25);
  on('hit',(s,t,amt)=>{ if(s===me&&!practice&&amt>C.maxhit) C.maxhit=Math.round(amt); });
  on('end',w=>{ if(practice||!w) return; const win=me&&w.team===me.team; C.play++; C.dmg+=Math.round(Object.values(me.dealt||{}).reduce((a,b)=>a+b,0)); if(win){ C.cls[me.c.cls]=(C.cls[me.c.cls]||0)+1; if(diff===2) C.hardw++; const tg=mode===7&&!practice; if(ents.length===2&&!tg&&!RAID()&&me.hp>=me.max*.7) C.sr++; if(!tg&&me.hp>=me.max) C.flawless++; if(ents.some(o=>o.c&&o.c.mon)&&!(TW&&TW.on)) C.raidw++; if(NET.host&&NET.players.length>1) C.mw++; if(TW&&TW.on){ C.tfloor++; if(coopN()>1) C.coop=Math.max(C.coop,TW.floor); } } pfSave(); setTimeout(()=>achCheck({}),50); });
  const po1=pullOne; pullOne=function(m){ const r=po1(m); C.pull++; return r; };
  document.addEventListener('click',e=>{ if(e.target.closest('[data-mc]')){ C.claim++; pfSave(); setTimeout(()=>achCheck({}),100); } },true);
  const sr3=showResult; showResult=function(){ if(NET.client&&over&&over.winner&&me&&!over.cnt){ over.cnt=true; C.play++; { const k=baseKey(me.key),c=hasK(CH,k)?(PF.ch[k]||(PF.ch[k]={w:0,l:0})):null; if(c){ if(over.winner.team===me.team) c.w++; else c.l++; } }   /* 2.7.5: 손님으로 한 판도 그 캐릭터의 숙련(승 · 패)에 든다(예전에는 방장만 쌓였다) */ if(over.winner.team===me.team){ C.mw++; C.cls[me.c.cls]=(C.cls[me.c.cls]||0)+1; PF.w++; if(NET.twFight){ C.tfloor++; C.coop=Math.max(C.coop,+NET.twFloor||0); } } else PF.l++; pfSave(); setTimeout(()=>achCheck({}),50); } sr3(); };
  achCheck({}); }

/* ═════ 보상 코드 ═════ 기록 화면의 코드 칸(또는 캐릭터 찾기 칸)에 적는다 */
const CODES={};   /* 코드 원문은 두지 않는다(아래 CODEH에 암호화한 값만) */
function redeem(v){ /* 뒤의 판에서 통째로 바꿨다. 이 몸통은 쓰지 않는다 */ }
{ const dr1=drawRec; drawRec=function(){ dr1(); const rs=$('rec-reset'); if(rs&&!$('code-in')) rs.insertAdjacentHTML('beforebegin','<h2>보상 코드</h2><div class="row"><input type="text" id="code-in" maxlength="40" placeholder="코드를 적는다" autocomplete="off" style="flex:2"><button type="button" id="code-go">받기</button></div><p class="note" id="code-note">보상은 코드마다 한 번씩 받는다. 띄어쓰기는 상관없다.</p>'); };
  document.addEventListener('click',e=>{ if(!e.target.closest('#code-go')) return; const el=$('code-in'); if(!el) return; if(!el.value.trim()) return toast('코드를 적는다'); if(redeem(el.value)){ el.value=''; drawRec(); } else toast('없는 코드다'); });
  document.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target&&e.target.id==='code-in'){ const b=$('code-go'); if(b) b.click(); } });
  const q=$('q'); if(q) q.addEventListener('input',()=>{ if(CODES[q.value.replace(/\s+/g,'')]&&redeem(q.value)){ q.value=''; drawSel(); } }); }

