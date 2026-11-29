"use strict";
/* ════════════════ 2.6.0 친구 접속 상태 · 마지막 접속 시간 ════════════════
   함께 탭의 친구 목록에 「접속 중」 또는 「마지막 접속 N분 전」을 보인다. 서로 친구로 등록한 사이에서만 보인다.
   · 게임을 켜 둔 동안 켰다는 것을 알리고(처음 · 10분마다 · 화면이 다시 보일 때), 화면이 가려지거나 닫히면 껐다고 알린다.
   · 보내는 것: 내 친구 코드 · 친구 코드 목록 · 기기 확인값뿐이다(이름 · 기기 정보는 보내지 않는다). 친구가 없으면 아무것도 보내지 않는다.
   · 설정 「접속 상태 보이기」로 끌 수 있다(끄면 남아 있던 기록도 지운다).
   · 기기 확인값은 친구 저장 칸(aetherFriends)의 k에 둔다. 저장 내보내기에 함께 실려 기기를 옮겨도 이어진다.
     aetherPresK는 그 값을 이 기기에만 겹쳐 두는 칸이라 SAVEKEYS에 넣지 않는다(가져오기로 덮이면 안 된다). */
const PRES={map:{},now:0,got:0,sent:0,on:null,busy:false,err:0};
/* 기기 확인값: frLoad가 모르는 칸을 버리므로 여기서 따로 읽고, frSave가 함께 적게 한다 */
{ let k=typeof FRD.k==='string'&&/^[A-Za-z0-9_-]{16,64}$/.test(FRD.k)?FRD.k:'';
  /* 예전 저장을 가져오면 k가 빠진다. 이 기기에만 두는 곁 칸(aetherPresK · 내보내지 않는다)에서 같은 코드의 값을 되찾는다 */
  let bk={}; try{ const o=JSON.parse(localStorage.getItem('aetherPresK')||'null'); if(o&&typeof o==='object'&&!Array.isArray(o)) bk=o; }catch(x){}
  if(!k&&typeof bk[FRD.id]==='string'&&/^[A-Za-z0-9_-]{16,64}$/.test(bk[FRD.id])) k=bk[FRD.id];
  if(!k){ const r=new Uint8Array(24); try{ crypto.getRandomValues(r); }catch(x){ for(let i=0;i<24;i++) r[i]=Math.random()*256; } k=[...r].map(b=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b&63]).join(''); }
  try{ const o={}; o[FRD.id]=k; if(bk._live) o._live=1; localStorage.setItem('aetherPresK',JSON.stringify(o)); }catch(x){}
  FRD.k=k; const fl=frLoad; frLoad=function(){ const d=fl(); let kk=k; try{ const s=JSON.parse(localStorage.getItem('aetherFriends')||'null'); if(s&&typeof s.k==='string'&&/^[A-Za-z0-9_-]{16,64}$/.test(s.k)) kk=s.k; }catch(x){} d.k=kk; return d; }; frSave(); }
const presOn=()=>OPT.pres!==0&&/^https:$/.test(location.protocol)&&location.hostname==='ronaldosiuuuuu.github.io'&&!navigator.webdriver;
/* 서버에 내 기록이 남아 있을 수 있는지 이 기기에 적어 둔다(설정을 껐는데 지우기가 실패했으면 다음에 다시 지운다) */
function presMark(v){ try{ const o=JSON.parse(localStorage.getItem('aetherPresK')||'{}')||{}; if(v) o._live=1; else delete o._live; localStorage.setItem('aetherPresK',JSON.stringify(o)); }catch(x){} }
const presLive=()=>{ try{ return !!(JSON.parse(localStorage.getItem('aetherPresK')||'{}')||{})._live; }catch(x){ return false; } };
/* on: 1 켰다 · 0 껐다 · -1 기록 지우기 · undefined 읽기만. q: 친구 상태도 받아 온다 */
function presSend(on,q,last){ if(on!==-1&&(!presOn()||!FRD.list.length)) return Promise.resolve(null); if(!FRD.k) return Promise.resolve(null);
  const body=JSON.stringify({t:'pres',me:FRD.id,k:FRD.k,fr:FRD.list.map(x=>x.c),on,q:q?1:0,ts:Date.now()});   /* ts: 켰다 · 껐다가 뒤바뀌어 닿아도 나중 것이 이긴다 */
  if(on===1||on===0) presMark(1);
  if(on===1||on===0){ PRES.sent=Date.now(); PRES.on=on; } if(q){ PRES.tried=Date.now(); PRES.busy=true; }
  return fetch(STAT_URL,{method:'POST',body,headers:{'Content-Type':'application/json'},keepalive:!!last,credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():null).then(d=>{ if(d&&on===-1) presMark(0); if(d&&q&&d.list&&typeof d.list==='object'){ const m={}; for(const c of Object.keys(d.list)){ const o=d.list[c]; if(frOk(c)&&o) m[c]={at:+o.at||0,on:o.on?1:0}; } PRES.map=m; PRES.now=+d.now||Date.now(); PRES.got=Date.now(); PRES.err=0; presPaint(); } return d; }).then(d=>{ if(q){ PRES.busy=false; if(!d) PRES.err++; } return d; },()=>{ if(q) PRES.busy=false; PRES.err++; return null; }); }
/* 켠 지 12분 안이고 껐다는 표시가 없으면 접속 중으로 본다(10분마다 다시 알리므로) */
const presAgo=ms=>{ const m=Math.floor(ms/60000); if(m<1) return '방금 전'; if(m<60) return m+'분 전'; const h=Math.floor(m/60); if(h<24) return h+'시간 전'; const d=Math.floor(h/24); return d<30?d+'일 전':'오래전'; };
function presText(c){ const o=PRES.map[c]; if(!PRES.got) return ['','확인하는 중']; if(!o||!o.at) return ['','접속 기록 없음']; const age=Math.max(0,(PRES.now+(Date.now()-PRES.got))-o.at); if(o.on&&age<12*60000) return ['on','접속 중']; return ['','마지막 접속 '+presAgo(age)]; }
/* 친구 줄에 상태를 붙인다(글은 정해진 낱말과 숫자뿐이라 textContent로 넣는다) */
function presPaint(){ const box=$('frbox'); if(!box) return; for(const b of box.querySelectorAll('[data-inv]')){ const row=b.closest('.pl'),c=b.dataset.inv; if(!row) continue; let s=row.querySelector('.prs'); if(!presOn()){ if(s) s.remove(); continue; }
    if(!s){ s=document.createElement('span'); s.className='prs'; const code=row.querySelector('span'); (code||row.firstChild).after(s); } const t=presText(c); s.className='prs'+(t[0]?' '+t[0]:''); s.textContent=t[1]; }
  /* 2.7.2: 접속 중인 친구를 위로(나머지 차례는 그대로) */
  try{ const rows=[...box.querySelectorAll('.pl')].filter(r=>r.querySelector('[data-inv]')); if(rows.length>1&&presOn()){ const on=r=>r.querySelector('.prs.on')?0:1,sorted=rows.slice().sort((x,y)=>on(x)-on(y)); if(sorted.some((r,i)=>r!==rows[i])){ const par=rows[0].parentNode,ref=rows[rows.length-1].nextSibling; for(const r of sorted) par.insertBefore(r,ref); } } }catch(x){} }
{ const st=document.createElement('style'); st.textContent='#frbox .prs{flex:1 0 100%;order:9;font-size:12px;color:var(--muted);display:flex;align-items:center;gap:6px;margin-top:-2px}#frbox .prs::before{content:"";width:8px;height:8px;border-radius:50%;background:#5b648f;flex:0 0 auto}#frbox .prs.on{color:#8ff0b0}#frbox .prs.on::before{background:#4be38a;box-shadow:0 0 8px #4be38a}'; document.head.appendChild(st); }
{ const fd=frDraw; frDraw=function(){ const r=fd.apply(this,arguments); try{ presPaint(); }catch(x){} return r; }; }
/* 알리기: 처음 · 10분마다 · 화면이 다시 보일 때 켰다고, 가려지거나 닫히면 껐다고 */
function presBeat(){ if(!presOn()||!FRD.list.length) return; const vis=document.visibilityState!=='hidden',tab=!!document.querySelector('section[data-page="net"]:not([hidden])')&&!running;
  if(!vis){ if(PRES.on!==0) presSend(0,false,true); return; }
  const due=PRES.on!==1||Date.now()-PRES.sent>=10*60000,want=tab&&!PRES.busy&&Date.now()-Math.max(PRES.got,PRES.tried||0)>=(PRES.got&&!PRES.err?2:Math.min(8,1+PRES.err))*60000*(PRES.tried?1:0);
  if(due) presSend(1,tab&&!PRES.busy); else if(want) presSend(undefined,true); }
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') presBeat(); else setTimeout(presBeat,1500); });
addEventListener('pagehide',()=>{ if(presOn()&&FRD.list.length&&PRES.on!==0) presSend(0,false,true); });
setTimeout(presBeat,4000); setInterval(presBeat,20000);
setTimeout(()=>{ try{ if(OPT.pres===0&&presLive()&&/^https:$/.test(location.protocol)&&location.hostname==='ronaldosiuuuuu.github.io'&&!navigator.webdriver) presSend(-1); }catch(x){} },6000);
/* 친구를 더하거나 지우면 목록이 바뀌었으니 곧 다시 알린다 */
{ let n=FRD.list.length; setInterval(()=>{ if(FRD.list.length!==n){ const had=n; n=FRD.list.length; if(!presOn()) return; if(!n&&had) presSend(-1); else { PRES.on=null; PRES.got=0; presBeat(); } } },1500); }
SETTINGS.push({k:'pres',name:'접속 상태 보이기',opts:[[1,'켬'],[0,'끔']],note:'켜 두면 서로 친구로 등록한 사람에게 내가 게임을 켜 두었는지와 마지막 접속 시간이 보이고, 나도 친구의 것을 본다. 끄면 아무것도 보내지 않고 남아 있던 기록도 지운다.',apply:()=>{ if(OPT.pres===0){ PRES.map={}; PRES.got=0; PRES.on=null; if(/^https:$/.test(location.protocol)&&location.hostname==='ronaldosiuuuuu.github.io'&&!navigator.webdriver) presSend(-1); } else { PRES.on=null; presBeat(); } try{ presPaint(); }catch(x){} }});
if(OPT.pres===undefined) OPT.pres=1;
try{ const d=SAVE1; if(d&&d.OPT&&(d.OPT.pres===0||d.OPT.pres===1)) OPT.pres=d.OPT.pres; }catch(x){}
try{ drawOpts(); }catch(x){}
