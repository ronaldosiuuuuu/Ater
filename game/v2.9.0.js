"use strict";
/* ════════════════ 2.9.0 유희 — 카드 결투(화면 · 함께 하기) ════════════════
   규칙과 카드 효과는 game/yuhui.js(엔진)에 있다. 여기에는 탭 화면 · 덱 고치기 · 결투 화면 · 컴퓨터 상대 · 친구 결투를 둔다.
   · 저장 칸 aetherYuhui = {decks:[{n,c,w}×3], cur, rec:{aw,al,ad,fw,fl,fd}, day, fast, lv}
   · 친구 결투: 방장 기기가 판을 돌린다. 주고받는 말은 모두 t:'yh' — 손님→방장: ask(신청) · ans(답) · pick(낸 카드) · quit · re(한 판 더) / 방장→손님: ask · no · st(내가 볼 화면 상태) · end
     상대가 고른 카드와 덱은 차례가 돌 때까지 보내지 않는다(YH.view가 보는 사람에 맞춰 걸러 준다). */
const YHK='aetherYuhui';
function yhLoad(){ let d=null; try{ d=JSON.parse(localStorage.getItem(YHK)||'null'); }catch(x){} d=d&&typeof d==='object'&&!Array.isArray(d)?d:{};
  const pre=[YH.PRE[0],YH.PRE[2],YH.PRE[4]],decks=[0,1,2].map(i=>{ const x=Array.isArray(d.decks)?d.decks[i]:null,ok=x&&typeof x==='object'&&YH.okDeck({c:x.c,w:Array.isArray(x.w)?x.w:[]}); return ok?{n:cleanText(x.n,10)||('덱 '+(i+1)),c:x.c.slice(),w:x.w.slice()}:{n:pre[i].n,c:pre[i].c.slice(),w:pre[i].w.slice()}; });
  const r=d.rec&&typeof d.rec==='object'?d.rec:{},n=v=>Math.max(0,Math.min(1e6,+v|0)),rec={}; for(const k of ['aw','al','ad','fw','fl','fd']) rec[k]=n(r[k]);
  return {v:1,decks,cur:[0,1,2].includes(d.cur)?d.cur:0,rec,day:typeof d.day==='string'?d.day.slice(0,10):'',fast:d.fast?1:0,lv:[0,1,2].includes(d.lv)?d.lv:1,vib:d.vib===0?0:1,tut:d.tut?1:0}; }
let YHD=yhLoad(); function yhSave(){ try{ localStorage.setItem(YHK,JSON.stringify(YHD)); }catch(x){} }
if(typeof SAVEKEYS!=='undefined'&&!SAVEKEYS.includes(YHK)) SAVEKEYS.push(YHK);
const yhDeck=()=>({c:YHD.decks[YHD.cur].c.slice(),w:YHD.decks[YHD.cur].w.slice()});
const YHCOL={pub:'#97a1cf',burn:'#ff9a5c',bleed:'#ff6b7d',pois:'#b98cff',prc:'#e3c377',holy:'#fff1b8',max:'#8fe9ff',mu:'#f0b458',mech:'#7fd3e3',sky:'#9fd0ff',kill:'#ff7d8c'};
const yhTags=t=>t.split('').map(x=>'#'+YH.TAG[x]).join(' ');
const yhSer=g=>(YH.SER.find(x=>x[0]===g)||['',''])[1];

{ const st=document.createElement('style');
  st.textContent='#nav{grid-template-columns:repeat(8,1fr)}#nav button{font-size:11px}body.pc #nav button{font-size:13px}body.land #nav button{min-height:0;padding:1px 0}@media (max-height:440px){body.land #nav button i{font-size:15px}body.land #nav button{font-size:10px;gap:0}}'
   +'#sel[data-pg="yuhui"] .vs,#sel[data-pg="yuhui"] .main>.dock{display:none}#sel[data-pg="yuhui"] .pages{padding-top:14px}'
   +'.yh-chips{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}.yh-chip{font-size:12px;line-height:1.6;padding:1px 8px;border-radius:999px;border:1px solid var(--line);background:var(--panel);color:var(--ink);white-space:nowrap}.yh-chip b{color:var(--gold);font-weight:700}.yh-chip.w{border-color:var(--gold)}'
   +'.yh-tabs{display:flex;gap:6px;margin:6px 0}.yh-tabs button{flex:1 1 0;min-height:36px;border:1px solid var(--line);border-radius:10px;background:var(--panel);font-size:13px}.yh-tabs button[aria-pressed="true"]{border-color:var(--aether);box-shadow:inset 0 0 0 1px var(--aether)}'
   +'.yh-card{position:relative;border:1px solid var(--line);border-left:3px solid var(--c,var(--line));border-radius:2px 10px 10px 2px;background:var(--deep);padding:8px 10px;margin:0 0 6px;text-align:left;width:100%;display:block;color:var(--ink)}.yh-card.on{border-color:var(--aether);box-shadow:inset 0 0 0 1px var(--aether)}.yh-card b{font:600 14.5px var(--display)}.yh-card i{font-style:normal;color:var(--gold);font-size:12px;margin-left:6px}.yh-card em{font-style:normal;color:var(--muted);font-size:11.5px;display:block;margin:2px 0}.yh-card p{margin:2px 0 0;font-size:12.5px;line-height:1.5;color:var(--ink);white-space:pre-line;word-break:keep-all}.yh-card q{display:block;margin-top:4px;font-size:12px;color:var(--muted);quotes:none}'
   +'#yh{z-index:40;display:flex;flex-direction:column;overflow:hidden}#yh .yh-in{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;max-width:720px;width:100%;margin:0 auto;padding:6px 10px calc(8px + env(safe-area-inset-bottom));gap:6px}'
   +'#yh .yh-top{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted)}#yh .yh-top b{color:var(--gold);font:700 15px var(--display)}#yh .yh-top span{flex:1;text-align:center;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#yh .yh-top button{height:32px;min-height:32px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);font-size:12px;flex:none}'
   +'.yh-pan{border:1px solid var(--line);border-radius:10px;background:var(--deep);padding:6px 8px}.yh-pan.op{border-color:rgba(255,125,140,.45)}.yh-pan.me{border-color:rgba(143,233,255,.45)}.yh-pan .nm{display:flex;gap:8px;align-items:baseline;font-size:13px}.yh-pan .nm b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.yh-pan .nm span{font-variant-numeric:tabular-nums;color:var(--ink)}.yh-pan .nm u{text-decoration:none;color:var(--aether)}'
   +'.yh-bar{height:8px;border-radius:5px;background:#0a0f24;overflow:hidden;margin:4px 0}.yh-bar i{display:block;height:100%;background:var(--ok);transition:width .25s ease}.yh-pan.op .yh-bar i{background:var(--foe)}'
   +'.yh-st{display:flex;flex-wrap:wrap;gap:4px;min-height:0}.yh-st span{font-size:11px;line-height:1.5;padding:0 6px;border-radius:999px;border:1px solid var(--line);background:var(--panel);white-space:nowrap}.yh-st span.bad{border-color:var(--foe);color:var(--foe)}.yh-st span.good{border-color:var(--ok);color:var(--ok)}.yh-st span.sm{border-color:var(--gold);color:var(--gold)}.yh-st button{font-size:11px;line-height:1.5;padding:0 6px;border-radius:999px;border:1px dashed var(--line);background:none;color:var(--muted);min-height:0;height:auto}'
   +'.yh-board{display:flex;gap:5px;align-items:stretch}.yh-slot{flex:1 1 0;min-width:0;border:1px solid var(--line);border-radius:8px;background:var(--panel);padding:4px 3px;text-align:center;min-height:54px;display:flex;flex-direction:column;justify-content:center;color:var(--ink)}.yh-slot small{display:block;font-size:10px;color:var(--muted);line-height:1.3}.yh-slot b{display:block;font-size:12px;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere}.yh-slot.me{border-color:var(--aether)}.yh-slot.op{border-color:var(--foe)}.yh-slot.sky{flex:.7 1 0;border-style:dashed}.yh-slot.now{box-shadow:0 0 0 2px var(--gold);background:var(--deep)}.yh-slot.done{opacity:.5}.yh-gap{flex:none;width:1px;background:var(--line);margin:4px 1px}'
   +'.yh-log{flex:1;min-height:56px;overflow-y:auto;border:1px solid var(--line);border-radius:10px;background:#0a0f24;padding:6px 8px;font-size:12.5px;line-height:1.55}.yh-log div{word-break:keep-all}.yh-log .n{color:var(--gold);text-align:center;font-size:11.5px;letter-spacing:.2em;margin:2px 0}.yh-log .c{font-weight:700;margin-top:3px}.yh-log .w0{color:var(--aether)}.yh-log .w1{color:var(--foe)}.yh-log .t{padding-left:10px;color:var(--ink)}.yh-log .t.w1{color:#ffc4cb}.yh-log .t.w0{color:#d6f6ff}'
   +'.yh-info{border:1px solid var(--line);border-radius:10px;background:var(--deep);padding:6px 8px;font-size:12.5px;line-height:1.5;max-height:20vh;overflow-y:auto;flex:none}.yh-info b{font:600 14px var(--display)}.yh-info i{font-style:normal;color:var(--gold);margin-left:6px;font-size:12px}.yh-info em{font-style:normal;color:var(--muted);font-size:11.5px;margin-left:6px}.yh-info p{margin:2px 0 0;white-space:pre-line;word-break:keep-all}.yh-info .yh-tabs button{min-height:32px;font-size:12px}'
   +'.yh-hand{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.yh-hc{position:relative;border:1px solid var(--line);border-top:3px solid var(--c,var(--line));border-radius:8px;background:var(--panel);padding:4px 3px;min-height:50px;text-align:center;color:var(--ink)}.yh-hc b{display:block;font-size:12px;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere}.yh-hc small{display:block;font-size:10.5px;color:var(--gold)}.yh-hc.cd{opacity:.45}.yh-hc.cd::after{content:attr(data-cd);position:absolute;right:3px;top:1px;font-size:11px;color:var(--foe);font-weight:700}.yh-hc.on{border-color:var(--aether);box-shadow:inset 0 0 0 1px var(--aether);background:var(--deep)}.yh-hc.on::before{content:attr(data-n);position:absolute;left:3px;top:1px;font-size:11px;color:var(--aether);font-weight:700}.yh-hc.wp{border-top-color:var(--gold)}.yh-hc.wp.off{opacity:.45}'
   +'.yh-act{display:flex;gap:6px}.yh-act .go{min-height:46px;height:46px;font-size:16px;letter-spacing:.15em;flex:1}.yh-act .ghost{margin:0;min-height:46px;flex:1}.yh-act .go:disabled{filter:grayscale(1);opacity:.5}.yh-wait{text-align:center;color:var(--muted);font-size:13px;padding:12px 0}'
   +'.yh-low{display:flex;flex-direction:column;gap:6px}@media (max-height:700px){.yh-info{max-height:15vh}.yh-hc{min-height:44px}}'
   +'body.land #yh .yh-in{max-width:none;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto auto auto auto minmax(0,1fr);column-gap:10px;row-gap:5px;overflow:hidden;padding:4px max(10px,env(safe-area-inset-right)) 6px max(10px,env(safe-area-inset-left))}body.land #yh .yh-top{grid-column:1 / -1;grid-row:1}body.land #yh .yh-pan.op{grid-column:1;grid-row:3}body.land #yh .yh-board{grid-column:1;grid-row:4}body.land #yh .yh-log{grid-column:1;grid-row:5;min-height:0}body.land #yh .yh-pan.me{grid-column:2;grid-row:3}body.land #yh .yh-low{grid-column:2;grid-row:4 / 6;min-height:0;overflow-y:auto}body.land #yh .yh-info{max-height:none;flex:none}body.land #yh .yh-low .yh-hand{order:-1}body.land #yh .yh-act{position:sticky;bottom:0;background:var(--night)}body.land #yh .yh-hc{min-height:40px}body.land #yh .yh-slot{min-height:44px}'
   +'#yh-sheet{z-index:44}#yh-ask{z-index:46}#chatv{z-index:45!important}'
   +'.yh-st button.b{border-style:solid}.yh-st button.bad{border-color:var(--foe);color:var(--foe)}.yh-st button.good{border-color:var(--ok);color:var(--ok)}.yh-st button.sm{border-color:var(--gold);color:var(--gold)}.yh-st button.pl{color:var(--ink)}.yh-pan .nm u{cursor:pointer}'
   +'@keyframes yhfx{0%{opacity:0;transform:translateY(6px) scale(.8)}20%{opacity:1;transform:translateY(0) scale(1.15)}100%{opacity:0;transform:translateY(-10px) scale(1)}}.yh-fx{display:inline-block;font-weight:800;font-size:15px;margin-right:6px;animation:yhfx .9s ease-out forwards;text-decoration:none}.yh-fx.bad{color:var(--foe)}.yh-fx.good{color:var(--ok)}.yh-fx.shd{color:var(--aether)}@keyframes yhshake{0%,100%{transform:none}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}.yh-pan.hit{animation:yhshake .25s}'
   +'.yh-hc.no b{color:var(--muted)}.yh-hc.no small::after{content:" · 조건 ✕";color:var(--foe)}.yh-hc.soon small::after{content:" · 다음 턴";color:var(--muted)}.yh-act .ghost.sm{flex:none;width:auto;padding:0 14px}.yh-act .go.hurry{border-color:var(--foe);box-shadow:0 0 0 2px var(--foe)}'
   +'.yh-curve{display:flex;gap:4px;align-items:flex-end;height:54px;margin:6px 0 2px}.yh-curve div{flex:1 1 0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:2px;font-size:10.5px;color:var(--muted);height:100%}.yh-curve i{display:block;width:100%;border-radius:3px 3px 0 0;background:var(--gold);min-height:2px}.yh-curve b{font-size:11px;color:var(--ink)}'
   +'@media (prefers-reduced-motion:reduce){.yh-fx{animation:none}.yh-pan.hit{animation:none}}'
   +'.yh-chat{display:flex;gap:6px;align-items:center;width:100%;min-height:30px;border:1px solid var(--line);border-radius:8px;background:var(--deep);padding:3px 8px;font-size:12.5px;color:var(--ink);text-align:left;flex:none}.yh-chat b{color:var(--aether);flex:none}.yh-chat span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.yh-chat em{font-style:normal;color:var(--muted)}.yh-chat i{font-style:normal;flex:none;min-width:18px;text-align:center;border-radius:9px;background:var(--foe);color:#1b0408;font-weight:700;font-size:11px;padding:0 5px}body.land #yh .yh-chat{grid-column:1 / -1;grid-row:2}';
  document.head.appendChild(st); }

/* ───────── 탭 화면 ───────── */
function yhCardHtml(id,on,extra){ const c=YH.C[id]; return '<button type="button" class="yh-card'+(on?' on':'')+'" data-yc="'+id+'" style="--c:'+YHCOL[c.g]+'"><b>'+esc(c.n)+'</b><i>Lv.'+c.lv+'</i><em>'+yhTags(c.t)+' · '+yhSer(c.g)+(extra||'')+'</em><p>'+esc(c.d)+'</p></button>'; }
function yhWpHtml(id,on){ const w=YH.W[id]; return '<button type="button" class="yh-card'+(on?' on':'')+'" data-yw="'+id+'" style="--c:var(--gold)"><b>'+esc(w.n)+'</b><i>'+(w.main?'주 무기':'보조 무기')+'</i><em>'+(w.act?'눌러서 쓴다':'저절로 발동')+' · '+esc(w.g)+'</em><p>'+esc(w.d)+'</p>'+(w.q?'<q>" '+esc(w.q)+' "</q>':'')+'</button>'; }
const yhDeckChips=d=>'<div class="yh-chips">'+d.c.map(id=>'<span class="yh-chip"><b>'+YH.C[id].lv+'</b> '+esc(YH.C[id].n)+'</span>').join('')+d.w.map(id=>'<span class="yh-chip w">'+esc(YH.W[id].n)+'</span>').join('')+'</div>';
function yhHome(){ const el=$('yuhui'); if(!el) return; const d=YHD.decks[YHD.cur],r=YHD.rec,room=inRoom(),avg=(d.c.reduce((a,id)=>a+YH.C[id].lv,0)/8).toFixed(1);
  let fr='';
  if(room){ const L=NET.players.filter(p=>NET.host?!p.host:p.pid!==NET.pid); fr=L.length?L.map(p=>'<div class="pl"><b>'+esc(p.name||'손님')+(p.host?' (방장)':'')+'</b><button type="button" class="chip" style="flex:none;padding:0 12px" data-yask="'+esc(p.pid)+'">결투 신청</button></div>').join(''):'<p class="note">방에 아직 다른 사람이 없다. 「함께」 탭에서 초대 링크를 보내거나, 아래 친구를 부른다.</p>'; }
  const FL=typeof FRD!=='undefined'?FRD.list.filter(f=>!room||!NET.players.some(p=>p.fc===f.c)).slice(0,8):[];
  if(FL.length) fr+=(room?'<p class="sub" style="margin:8px 0 4px">친구 부르기</p>':'')+FL.map(f=>'<div class="pl"><b>'+esc(f.n)+'</b><button type="button" class="chip" style="flex:none;padding:0 12px" data-ycall="'+esc(f.c)+'">'+(room?'이 방으로 부르기':'결투 신청')+'</button></div>').join('');
  if(!room&&!FL.length) fr='<p class="note">「함께」 탭에서 방을 만들고 친구가 들어오면, 여기에 그 사람이 나오고 바로 결투를 신청할 수 있다. 친구로 등록해 두면 방이 없어도 여기서 한 번에 부를 수 있다.</p>';
  el.innerHTML=head('YUHUI','유희','카드 여덟 장과 무기 둘로 겨루는 결투')
   +'<div class="bcard"><b style="font:600 15px var(--display)">내 덱</b> <small style="color:var(--muted)">평균 레벨 '+avg+'</small><div class="yh-tabs" id="yh-slots">'+YHD.decks.map((x,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(i===YHD.cur)+'">'+esc(x.n)+'</button>').join('')+'</div>'+yhDeckChips(d)+'<div class="row"><button type="button" id="yh-edit">덱 고치기</button><button type="button" id="yh-pre">추천 덱</button></div></div>'
   +'<h2>컴퓨터와 결투</h2><div class="row" id="yh-lv">'+['쉬움','보통','어려움'].map((t,i)=>'<button type="button" data-v="'+i+'" aria-pressed="'+(i===YHD.lv)+'">'+t+'</button>').join('')+'</div><button class="go" id="yh-ai" type="button" style="margin-top:8px">결투 시작</button>'
   +'<h2>친구와 결투</h2>'+fr
   +'<h2>기록</h2><div class="pl"><b>컴퓨터</b><span>'+r.aw+'승 '+r.al+'패'+(r.ad?' '+r.ad+'무':'')+'</span></div><div class="pl"><b>친구</b><span>'+r.fw+'승 '+r.fl+'패'+(r.fd?' '+r.fd+'무':'')+'</span></div><p class="note">하루의 첫 승리에는 코인 300을 받는다.</p>'
   +'<div class="row" style="margin-top:8px"><button type="button" id="yh-dex">카드 도감</button><button type="button" id="yh-rule">규칙</button></div><div class="row" style="margin-top:8px"><button type="button" id="yh-vib" aria-pressed="'+!!YHD.vib+'">진동 '+(YHD.vib?'켜짐':'꺼짐')+'</button><button type="button" id="yh-tut">처음 안내 다시 보기</button></div>'; }
function yhSheet(html){ let v=$('yh-sheet'); if(!v){ v=document.createElement('div'); v.className='overlay'; v.id='yh-sheet'; document.body.appendChild(v); } v.innerHTML='<div class="wrap">'+html+'<div class="dock"><button class="ghost" type="button" data-yclose="1">닫기</button></div></div>'; v.hidden=false; v.scrollTop=0; return v; }
const YHRULE=['덱은 일반 카드 8장과 무기 2칸이다. 체력은 30으로 시작한다.','한 턴에 칸이 4개 열린다(앞 열 2칸 · 뒷 열 2칸). 앞 열과 뒷 열에 내 칸과 상대 칸이 하나씩 들어가고, 어느 쪽이 먼저인지는 턴마다 무작위다. 첫 턴에는 신청한 쪽이 맨 앞이다.','둘이 동시에 카드를 고르고, 다 고르면 왼쪽에서 오른쪽으로(앞 열 → 뒷 열) 차례대로 발동한다.','쓴 카드는 레벨만큼 재사용 대기시간이 생기고, 턴이 시작될 때마다 1씩 준다. 낼 카드가 없는 칸에는 일반 공격(피해 2 · 내 체력 1 소모)이 들어간다.','카드 글의 「앞 열의 카드」는 바로 앞 차례의 카드, 「뒷 열의 카드」는 바로 다음 차례의 카드다.','보호막은 피해를 대신 받는다. 화상 · 출혈 · 맹독으로 잃는 체력과 「체력 소모」는 보호막을 지나친다.','주 무기 가운데 눌러 쓰는 것은 카드를 고를 때 함께 누르면 차례보다 먼저 발동하고, 한 번 쓰면 사라진다(무신의 무장은 짝수 턴마다). 보조 무기와 저절로 발동하는 무기는 조건이 맞으면 알아서 발동한다.','상대에게 소환물이 있으면 공격형 카드를 낼 때 겨눌 곳을 고를 수 있다.','체력이 0 이하가 되면 진다. 둘이 함께 쓰러지면 무승부다. 40턴이 지나면 남은 체력이 많은 쪽이 이긴다.','친구 결투에서는 턴마다 90초 안에 고른다. 시간이 지나면 컴퓨터가 대신 고른다.'];
function yhRule(){ yhSheet(head('RULE','유희 규칙','')+'<ul class="tw25-ul" style="list-style:none;padding:0">'+YHRULE.map(s=>'<li style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13.5px;line-height:1.6">'+esc(s)+'</li>').join('')+'</ul>'); }
function yhDex(){ let h=head('CARDS','카드 도감','카드 '+(Object.keys(YH.C).length-1)+'장 · 무기 '+Object.keys(YH.W).length+'종'); for(const [g,n] of YH.SER){ h+='<h2>'+n+'</h2>'+(g==='pub'?yhCardHtml('basic'):'')+Object.keys(YH.C).filter(k=>YH.C[k].g===g&&k!=='basic').sort((a,b)=>YH.C[a].lv-YH.C[b].lv).map(k=>yhCardHtml(k)).join(''); }
  h+='<h2>주 무기</h2>'+Object.keys(YH.W).filter(k=>YH.W[k].main).map(k=>yhWpHtml(k)).join('')+'<h2>보조 무기</h2>'+Object.keys(YH.W).filter(k=>!YH.W[k].main).map(k=>yhWpHtml(k)).join('')+'<h2>준비 중</h2><p class="note">'+YH.SOON.join(' · ')+' 계열은 아직 열리지 않았다.</p>'; yhSheet(h); }
/* 덱 고치기 */
let YHE=null;
function yhEdit(){ const d=YHD.decks[YHD.cur]; YHE={n:d.n,c:d.c.slice(),w:d.w.slice(),g:'all'}; yhEditDraw(); }
function yhEditDraw(){ const E=YHE; if(!E) return; const keep=$('yh-sheet')&&!$('yh-sheet').hidden?$('yh-sheet').scrollTop:0,avg=E.c.length?(E.c.reduce((a,id)=>a+YH.C[id].lv,0)/E.c.length).toFixed(1):'0';
  let h=head('DECK','덱 고치기','카드 '+E.c.length+' / 8 · 무기 '+E.w.length+' / 2 · 평균 레벨 '+avg)+'<div class="row"><input type="text" id="yh-dn" maxlength="10" value="'+esc(E.n)+'" placeholder="덱 이름" autocomplete="off"></div>'
   +'<div class="yh-chips">'+(E.c.map(id=>'<button type="button" class="yh-chip" data-yc="'+id+'"><b>'+YH.C[id].lv+'</b> '+esc(YH.C[id].n)+' ✕</button>').join('')+E.w.map(id=>'<button type="button" class="yh-chip w" data-yw="'+id+'">'+esc(YH.W[id].n)+' ✕</button>').join('')||'<span class="yh-chip">아래에서 카드를 눌러 넣는다</span>')+'</div>'
   +yhCurve(E.c)+'<p class="note">평균 레벨이 4를 넘으면 낼 카드가 자주 모자라 일반 공격이 나간다.</p>'
   +'<details class="opt"><summary>덱 코드 (친구와 덱 나누기)</summary><div class="row" style="margin-top:8px"><input type="text" id="yh-code" maxlength="200" placeholder="덱 코드를 붙여 넣는다" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" id="yh-cin">넣기</button></div><div class="row" style="margin-top:8px"><button type="button" id="yh-cout"'+(E.c.length===8?'':' disabled')+'>이 덱의 코드 복사</button></div></details>'
   +'<div class="row" style="margin-top:8px"><input type="text" id="yh-eq" maxlength="12" value="'+esc(E.q||'')+'" placeholder="카드 이름 · 글로 찾기" autocomplete="off" enterkeyhint="search"></div><div class="yh-chips" id="yh-eg">'+[['all','전체']].concat(YH.SER,[['wp','무기']]).map(x=>'<button type="button" class="yh-chip'+(E.g===x[0]?' w':'')+'" data-g="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>';
  if(E.g==='wp') h+=Object.keys(YH.W).map(k=>yhWpHtml(k,E.w.includes(k))).join('');
  else h+=Object.keys(YH.C).filter(k=>k!=='basic'&&(E.g==='all'||YH.C[k].g===E.g)).sort((a,b)=>(E.g==='all'?YH.SER.findIndex(x=>x[0]===YH.C[a].g)-YH.SER.findIndex(x=>x[0]===YH.C[b].g):0)||YH.C[a].lv-YH.C[b].lv).map(k=>yhCardHtml(k,E.c.includes(k))).join('')+(E.g==='all'?'<h2>무기</h2>'+Object.keys(YH.W).map(k=>yhWpHtml(k,E.w.includes(k))).join(''):'');
  const v=yhSheet(h); v.querySelector('.dock').innerHTML='<button class="go" type="button" id="yh-esave"'+(E.c.length===8?'':' disabled style="filter:grayscale(1);opacity:.5"')+'>저장</button><button class="ghost" type="button" data-yclose="1">그만두기</button>'; v.scrollTop=keep; v.dataset.mode='edit'; yhEditFind(); }
/* 레벨 분포(낮은 레벨이 많을수록 쉬지 않고 낸다) · 종류 수 */
function yhCurve(c){ const B=[[2,'2'],[3,'3'],[4,'4'],[5,'5'],[6,'6'],[7,'7+']],n=B.map(([lv])=>c.filter(id=>lv===7?YH.C[id].lv>=7:YH.C[id].lv===lv).length),mx=Math.max(1,...n),t=k=>c.filter(id=>YH.C[id].t.includes(k)).length;
  return '<div class="yh-curve">'+B.map((b,i)=>'<div><b>'+(n[i]||'')+'</b><i style="height:'+Math.round(n[i]/mx*30)+'px;opacity:'+(n[i]?1:.25)+'"></i>Lv.'+b[1]+'</div>').join('')+'</div><div class="yh-chips"><span class="yh-chip">공격형 <b>'+t('A')+'</b></span><span class="yh-chip">방어형 <b>'+t('D')+'</b></span><span class="yh-chip">지원형 <b>'+t('S')+'</b></span><span class="yh-chip">조건형 <b>'+t('C')+'</b></span></div>'; }
/* 이름 · 글로 찾기: 다시 그리지 않고 맞지 않는 카드만 숨긴다(입력 칸이 풀리지 않게) */
function yhEditFind(){ const v=$('yh-sheet'),i=$('yh-eq'); if(!v||!i) return; const q=i.value.trim(); if(YHE) YHE.q=q; v.querySelectorAll('.yh-card').forEach(el=>{ el.style.display=!q||el.textContent.includes(q)?'':'none'; }); }
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='yh-eq') yhEditFind(); });
/* 덱 코드: 카드 · 무기 이름표를 이어 붙여 글자로 바꾼 것. 넣을 때는 있는 카드인지 · 겹치지 않는지 다시 본다 */
function yhCodeOut(d){ return 'YH1-'+btoa(d.c.join(',')+'|'+d.w.join(',')).replace(/=+$/,''); }
function yhCodeIn(t){ t=String(t||'').trim(); const m=/^YH1-([A-Za-z0-9+/]{8,180})$/.exec(t); if(!m) return null; let raw=''; try{ raw=atob(m[1]); }catch(x){ return null; } if(!/^[a-z0-9,|]{1,160}$/.test(raw)) return null; const a=raw.split('|'); if(a.length!==2) return null; const d={c:a[0].split(',').filter(Boolean),w:a[1].split(',').filter(Boolean)}; return YH.okDeck(d)?d:null; }

function yhPre(){ yhSheet(head('PRESET','추천 덱','누르면 지금 고른 덱 칸에 덮어쓴다')+YH.PRE.map((d,i)=>'<div class="bcard"><b style="font:600 15px var(--display)">'+esc(d.n)+'</b>'+yhDeckChips(d)+'<button type="button" class="ghost" data-ypre="'+i+'" style="margin:0">이 덱 쓰기</button></div>').join('')); }

/* ───────── 결투 화면 ───────── */
let YS=null;   /* 지금 보는 결투: {mode:'ai'|'host'|'guest', id, v, sel, G(컴퓨터 상대), lv, shown, timer, info} */
const yhNewSel=v=>({c:Array(v.n).fill(null),tg:Array(v.n).fill(0),pr:Array(v.n).fill(''),w:[],arr:null,sent:false});
const YHST=[['burn','화상','bad'],['bleed','출혈','bad'],['pois','맹독','bad'],['guard','수비','good'],['dark','암막','good'],['void','공허의 업화','good'],['voidAfter','업화의 여운','good'],['ward','빛의 가호','good'],['fight','투쟁','good'],['storm','폭풍','good'],['cross','십자가','good']];
function yhPanel(p,cls,hp,sh,mine,fx){ const st=[],chip=(k,c,t)=>'<button type="button" class="b '+c+'" data-yst="'+k+'">'+t+'</button>'; for(const [k,n,c] of YHST) if(p.st[k]>0) st.push(chip(k,c,n+' '+p.st[k])); if(p.st.chun) st.push(chip('chun','good','천살')); if(p.eq) st.push(chip('eq','good','장비 '+esc(p.eq[0])+' '+p.eq[1])); if(p.hero) st.push(chip('hero','pl','영웅 '+p.hero)); if(p.ci||p.cv) st.push(chip('pred','pl','예측 성공 '+p.ci+' · '+p.cv)); if(p.sky) st.push(chip('sky','pl','창공 '+p.sky)); if(p.seal) st.push(chip('seal','bad','봉인')); if(mine&&p.pred) st.push('<span>예측 중: '+YH.TAG[p.pred]+'</span>');
  for(const s of p.sum) st.push(chip('sum','sm',YH.SUM[s.k][0]+' '+s.hp+'/'+s.max));
  if(!mine){ for(const c of p.deck) st.push('<button type="button" data-yi="'+c.id+'">'+esc(YH.C[c.id].n)+(c.cd?' ('+c.cd+')':'')+'</button>'); for(const w of p.wp) st.push('<button type="button" data-yiw="'+w.id+'">'+esc(YH.W[w.id].n)+'</button>'); }
  return '<div class="yh-pan '+cls+(fx&&fx.hit?' hit':'')+'"><div class="nm"><b>'+esc(p.name||(mine?'나':'상대'))+'</b>'+(fx&&fx.t?'<s class="yh-fx '+fx.c+'">'+fx.t+'</s>':'')+(sh>0?'<u data-yst="sh">보호막 '+sh+'</u>':'')+'<span>'+Math.max(0,hp)+' / '+p.max+'</span></div><div class="yh-bar"><i style="width:'+Math.max(0,Math.min(100,hp/p.max*100))+'%"></i></div><div class="yh-st">'+st.join('')+'</div></div>'; }
/* 방금 지나간 줄에서 체력 · 보호막이 얼마나 바뀌었는지(패널 옆에 잠깐 띄운다) */
function yhFx(ev,i){ const n=ev.length; if(n<2) return null; const a=ev[n-2].h,b=ev[n-1].h,dh=b[i]-a[i],ds=b[i+1]-a[i+1]; if(dh<0) return {t:String(dh),c:'bad',hit:1}; if(dh>0) return {t:'+'+dh,c:'good'}; if(ds<0) return {t:'보호막 '+ds,c:'shd',hit:1}; if(ds>0) return {t:'보호막 +'+ds,c:'shd'}; return null; }
function yhVib(p){ try{ if(YHD.vib&&navigator.vibrate) navigator.vibrate(p); }catch(x){} }
const yhName=id=>id?(YH.C[id]?YH.C[id].n:YH.W[id]?YH.W[id].n:'?'):'???';
function yhDraw(){ const S=YS,el=$('yh'); if(!S||!el||!S.v) return; const v=S.v,anim=S.shown<v.log.length,ev=v.log.slice(0,S.shown),last=ev.length?ev[ev.length-1].h:null,h=anim&&last?last:[v.me.hp,v.me.sh,v.op.hp,v.op.sh],over=v.over&&!anim,pick=v.ph==='pick'&&!anim&&!over,sel=S.sel;
  /* 판: 고르는 동안은 이번 턴의 칸, 차례가 도는 동안은 발동 순서 */
  let board='';
  if(pick){ const sq=v.skyQ.map(x=>'<div class="yh-slot sky '+(x.w?'op':'me')+'" data-yi="'+x.id+'"><small>창공</small><b>'+esc(yhName(x.id))+'</b></div>').join(''); let mi=0,oi=0;
    const base=v.lay.map((w,i)=>{ const lab=i<2?'앞 열':i<4?'뒷 열':'덧칸'; if(w===0){ const k=mi++,d=sel.c[k],id=d==null?(k>=v.use?'basic':''):v.me.deck[d].id; return {w,h:'<button type="button" class="yh-slot me" data-ys="'+k+'"><small>'+lab+' · 나</small><b>'+(id?esc(YH.C[id].n):'비었다')+'</b></button>'}; } const k=oi++,id=v.pk?v.pk[k]:''; return {w,h:'<div class="yh-slot op"'+(id?' data-yi="'+id+'"':'')+'><small>'+lab+' · 상대</small><b>'+(id?esc(YH.C[id].n):'?')+'</b></div>'}; });
    const ord=sel.arr||base.map((x,i)=>i); board=sq+(sq?'<i class="yh-gap"></i>':'')+ord.map((k,j)=>base[k].h+(j===1&&ord.length>2?'<i class="yh-gap"></i>':'')).join(''); }
  else { let seq=v.show.slice(),ci=-1; for(const e of ev){ if(e.k==='re'){ seq=e.seq.slice(); ci=-1; } else if(e.k==='c') ci++; } board=seq.map((x,i)=>'<div class="yh-slot '+(x.w?'op':'me')+(x.sky?' sky':'')+(i===ci&&anim?' now':i<=ci?' done':'')+'" data-yi="'+x.id+'"><small>'+(x.sky?'창공 · ':'')+(x.w?'상대':'나')+'</small><b>'+esc(yhName(x.id))+'</b></div>').join('')||'<div class="yh-slot"><b>결투 시작</b></div>'; }
  const log=ev.slice(-80).map(yhLine).join('');
  let low='';
  if(over){ const r=v.over.r; low='<div class="yh-info" style="text-align:center"><b style="font-size:22px;color:'+(r==='win'?'var(--gold)':r==='lose'?'var(--foe)':'var(--ink)')+'">'+(r==='win'?'승리':r==='lose'?'패배':'무승부')+'</b><p>'+esc(v.over.why||'')+(S.gain?' · 오늘의 첫 승리 코인 +'+S.gain:'')+'</p>'+(S.mode!=='ai'&&v.re?'<p style="color:var(--muted)">'+(S.gone?'상대가 나갔다':v.re[1]?'상대가 한 판 더를 눌렀다':v.re[0]?'상대를 기다리는 중…':'')+'</p>':'')+'</div><div class="yh-act"><button class="go" type="button" id="yh-re"'+(S.mode!=='ai'&&(S.gone||v.re&&v.re[0])?' disabled':'')+'>한 판 더</button><button class="ghost" type="button" id="yh-out">나가기</button></div>'; }
  else if(anim) low='<div class="yh-wait">차례가 도는 중… <button type="button" class="chip" id="yh-skip" style="flex:none;display:inline-block;padding:0 12px;margin-left:6px">건너뛰기</button></div>';
  else if(pick){ const used=sel.c.filter(x=>x!=null),n=used.length,wait=v.peek===1&&!v.pk;
    const hand=v.me.deck.map((c,i)=>{ const k=sel.c.indexOf(i),C=YH.C[c.id]; return '<button type="button" class="yh-hc'+(c.cd?' cd':'')+(c.cd===1?' soon':'')+(!c.cd&&!YH.condOk(c.id,v.me,v.op)?' no':'')+(k>=0?' on':'')+'" data-yh="'+i+'" data-cd="'+c.cd+'" data-n="'+(k+1)+'" style="--c:'+YHCOL[C.g]+'"><b>'+esc(C.n)+'</b><small>Lv.'+C.lv+'</small></button>'; }).join('')
      +v.me.wp.map((w,i)=>{ const W=YH.W[w.id],on=sel.w.some(x=>x[0]===i); return '<button type="button" class="yh-hc wp'+(on?' on':'')+(W.act&&!v.wu[i]?' off':'')+'" data-ywp="'+i+'" data-n="✓"><b>'+esc(W.n)+'</b><small>'+(!W.act?'저절로':w.used&&w.id!=='warm'?'썼다':v.wu[i]?'쓸 수 있다':'지금은 안 된다')+'</small></button>'; }).join('');
    let desc=''; const I=S.info;
    if(I&&I.c&&YH.C[I.c]){ const C=YH.C[I.c]; desc='<b>'+esc(C.n)+'</b><i>Lv.'+C.lv+'</i><em>'+yhTags(C.t)+'</em><p>'+esc(C.d)+'</p>'+(I.c!=='basic'&&v.me.deck.some(x=>x.id===I.c)&&!YH.condOk(I.c,v.me,v.op)?'<p style="color:var(--foe)">지금 상태로는 조건이 맞지 않는다. 같은 턴에 앞서 발동하는 카드로 맞춰지면 발동한다.</p>':''); }
    else if(I&&I.w&&YH.W[I.w]){ const W=YH.W[I.w]; desc='<b>'+esc(W.n)+'</b><i>'+(W.main?'주 무기':'보조 무기')+'</i><p>'+esc(W.d)+'</p>'; }
    let info='';
    /* 고른 카드마다 더 정할 것: 예측 · 겨눌 곳 · 무신의 무장 */
    sel.c.forEach((d,k)=>{ if(d==null) return; const id=v.me.deck[d].id,C=YH.C[id];
      if(id==='count'||id==='inv') info+='<p style="color:var(--gold)">'+esc(C.n)+' · 예측할 종류</p><div class="yh-tabs">'+['A','D','S','X'].map(t=>'<button type="button" data-ypr="'+k+':'+t+'" aria-pressed="'+((sel.pr[k]||'A')===t)+'">'+YH.TAG[t]+'</button>').join('')+'</div>';
      if(v.op.sum.length&&C.t.includes('A')) info+='<p style="color:var(--gold)">'+esc(C.n)+' · 겨눌 곳</p><div class="yh-tabs"><button type="button" data-ytg="'+k+':0" aria-pressed="'+(!sel.tg[k])+'">상대</button>'+v.op.sum.map(s=>'<button type="button" data-ytg="'+k+':'+s.u+'" aria-pressed="'+(sel.tg[k]===s.u)+'">'+YH.SUM[s.k][0]+' '+s.hp+'</button>').join('')+'</div>'; });
    const wa=sel.w.find(x=>v.me.wp[x[0]]&&v.me.wp[x[0]].id==='warm'); if(wa) info+='<p style="color:var(--gold)">무신의 무장 · 고를 것</p><div class="yh-tabs">'+YH.EQ.map((t,i)=>'<button type="button" data-yeq="'+i+'" aria-pressed="'+(wa[1]===i)+'">'+t+'</button>').join('')+'</div>';
    if(v.arr&&n===v.use&&!wait) info+='<p style="color:var(--gold)">상대성 이론 · 차례를 바꿀 수 있다 (누른 칸을 한 칸 앞으로)</p><div class="yh-tabs">'+(sel.arr||v.lay.map((x,i)=>i)).map((k,j)=>'<button type="button" data-yarr="'+j+'">'+(j+1)+' · '+(v.lay[k]?'상대':'나')+'</button>').join('')+'</div>';
    info+=desc;
    if(!info) info='<p style="color:var(--muted)">카드를 누르면 칸에 놓이고 여기에 설명이 나온다. 다시 누르면 내려놓는다.</p>';
    const tl=S.mode!=='ai'&&S.dl?Math.max(0,Math.ceil((S.dl-performance.now())/1000)):0;
    low='<div class="yh-info">'+info+'</div><div class="yh-hand">'+hand+'</div>'+(sel.sent?'<div class="yh-wait">'+(v.ok[1]?'차례를 돌리는 중…':'상대가 고르는 중…'+(tl?' ('+tl+'초)':''))+'</div>':wait?'<div class="yh-wait">상대성 이론 · 상대가 먼저 고른다…'+(tl?' ('+tl+'초)':'')+'</div>'
      :'<div class="yh-act"><button class="go'+(tl&&tl<=10?' hurry':'')+'" type="button" id="yh-ok"'+(n===v.use?'':' disabled')+'>'+(n===v.use?'확정':'카드 '+(v.use-n)+'장 더')+(tl?' · '+tl+'초':'')+'</button>'+(n||sel.w.length?'<button class="ghost sm" type="button" id="yh-clr">비우기</button>':'')+'</div>'); }
  else low='<div class="yh-wait">기다리는 중…</div>';
  const keepI=el.querySelector('.yh-info'),ki=keepI?keepI.scrollTop:0;
  el.innerHTML='<div class="yh-in"><div class="yh-top"><b>'+(anim&&!v.over&&v.turn>1?v.turn-1:v.turn)+'턴</b><span>'+(S.mode==='ai'?'컴퓨터 · '+['쉬움','보통','어려움'][S.lv]:'친구 결투')+(S.mode!=='ai'&&v.ok[1]&&pick&&!sel.sent?' · 상대는 골랐다':'')+'</span><button type="button" id="yh-fast" aria-pressed="'+!!YHD.fast+'">'+(YHD.fast?'빠르게 ✓':'빠르게')+'</button><button type="button" id="yh-hist">기록</button><button type="button" id="yh-rule2">규칙</button>'+'<button type="button" id="yh-quit">'+(over?'닫기':'그만두기')+'</button></div>'
   +(S.mode!=='ai'&&typeof chatSheet==='function'?'<button type="button" class="yh-chat" id="yh-chat"><b>채팅</b><span>'+(YHC.last?esc(YHC.last.name)+': '+esc(YHC.last.text):'<em>눌러서 말을 건다</em>')+'</span>'+(YHC.unread?'<i>'+YHC.unread+'</i>':'')+'</button>':'')
   +yhPanel(anim&&S.prev?S.prev.op:v.op,'op',h[2],h[3],false,S.fxOn?yhFx(ev,2):null)+'<div class="yh-board">'+board+'</div><div class="yh-log" id="yh-log">'+log+'</div>'+yhPanel(anim&&S.prev?S.prev.me:v.me,'me',h[0],h[1],true,S.fxOn?yhFx(ev,0):null)+'<div class="yh-low">'+low+'</div></div>';
  const lg=$('yh-log'); if(lg) lg.scrollTop=lg.scrollHeight; const ni=el.querySelector('.yh-info'); if(ni) ni.scrollTop=ki; }
const yhLine=e=>e.k==='n'?'<div class="n">'+esc(e.s)+'</div>':e.k==='re'?'<div class="n">굴절 · 차례를 다시 정한다</div>':e.k==='c'||e.k==='w'?'<div class="c w'+e.w+'">'+(e.w?'상대':'나')+' · '+esc(yhName(e.id))+(e.sky?' (창공)':'')+(e.k==='w'?' (무기)':'')+'</div>':'<div class="t w'+(e.w<0?'':e.w)+'">'+(e.w===1?'상대: ':e.w===0?'나: ':'')+esc(e.s)+'</div>';
function yhStep(){ const S=YS; if(!S||!S.v) return; clearTimeout(S.timer); if(S.shown>=S.v.log.length){ yhDraw(); if(S.v.over&&!S.paid){ S.paid=1; yhResult(S.v.over.r); yhDraw(); } return; }
  const e=S.v.log[S.shown++]; S.fxOn=1; yhDraw(); S.fxOn=0; if(e.k==='c'||e.k==='w') try{ sfx(e.w?'hit':'cast'); }catch(x){}
  { const pv=S.shown>1?S.v.log[S.shown-2].h:null; if(pv&&e.h[0]<pv[0]) yhVib(25); }
  const f=YHD.fast?.3:1; S.timer=setTimeout(yhStep,(e.k==='c'||e.k==='w'?620:e.k==='n'?260:380)*f); }
function yhResult(r){ const S=YS,ai=S.mode==='ai',k=(ai?'a':'f')+(r==='win'?'w':r==='lose'?'l':'d'); YHD.rec[k]++; S.gain=0;
  if(r==='win'&&(!ai||S.lv>0)){ const day=new Date().toISOString().slice(0,10); if(YHD.day!==day){ YHD.day=day; S.gain=300; try{ PF.coin+=300; pfSave(); }catch(x){} } }
  yhSave(); try{ sfx(r==='win'?'win':'lose'); }catch(x){} yhVib(r==='win'?[30,50,30,50,60]:r==='lose'?120:40); }
/* 새 화면 상태를 받는다(컴퓨터 상대 · 방장 · 손님이 모두 이 길로 온다) */
function yhShow(v,meta){ let el=$('yh'); if(!el){ el=document.createElement('div'); el.className='overlay'; el.id='yh'; document.body.appendChild(el); }
  if(!YS||YS.id!==meta.id){ if(YS) clearTimeout(YS.timer); YHC.last=null; YHC.unread=0; YS={mode:meta.mode,id:meta.id,lv:meta.lv||0,v:null,sel:null,shown:0,timer:0,info:null,G:meta.G||null,paid:0,gain:0,dl:0,hist:[]}; if(!YHD.tut){ YHD.tut=1; yhSave(); setTimeout(yhTut,350); } }
  const S=YS,old=S.v; S.v=v; el.hidden=false; if(meta.G) S.G=meta.G; S.dl=v.tl?performance.now()+v.tl*1000:0;
  const fresh=!old||old.turn!==v.turn||(!!v.over&&!old.over)||(old.over&&!v.over);
  if(!old||old.turn!==v.turn||(old.over&&!v.over)||!S.sel||S.sel.c.length!==v.n){ S.sel=yhNewSel(v); S.info=null; }
  if(old&&old.over&&!v.over){ S.paid=0; S.gain=0; }
  /* 방금 보낸 카드가 아직 가는 중이면(3초 안) 「확정」으로 되돌리지 않는다 */ if(!v.ok[0]&&S.sel.sent&&!(S.mode==='guest'&&S.last&&S.last.turn===v.turn&&performance.now()-S.last.at<3000)) S.sel.sent=false; if(v.ok[0]) S.sel.sent=true;
  if(old&&old.over&&!v.over) S.hist=[];
  if(fresh){ const cont=old&&!(old.over&&!v.over); S.prev=cont?old:null; if(cont&&v.log.length){ S.hist.push(v.log.filter(e=>!(e.k==='n'&&/턴$/.test(e.s)&&e.s===v.turn+'턴'))); if(S.hist.length>60) S.hist.shift(); } S.shown=cont?0:Math.max(0,v.log.length-1); if(!old&&v.over) S.paid=1;   /* 이미 끝난 판에 다시 들어왔으면 전적을 또 세지 않는다 */ yhStep(); } else { if(S.shown>v.log.length) S.shown=v.log.length; yhDraw(); } }
function yhTut(){ if(!YS) return; yhSheet(head('GUIDE','처음 하는 결투','')+'<ul style="list-style:none;padding:0;margin:0">'+['아래 내 카드를 눌러 이번 턴의 내 칸에 놓는다. 다시 누르면 내려놓는다.','「확정」을 누르면 상대도 고른 뒤, 왼쪽 칸부터 차례대로 발동한다.','쓴 카드는 레벨만큼 쉬어야 다시 쓸 수 있다. 카드 오른쪽 위의 숫자가 남은 턴이다.','카드에 「조건 ✕」가 보이면 지금 상태로는 효과가 나지 않는다는 뜻이다.','상태 딱지(화상 · 수비 …)나 상대가 쓴 카드를 누르면 풀이가 나온다. 위의 「기록」에서 지난 턴을 다시 볼 수 있다.'].map((t,i)=>'<li style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:14px;line-height:1.6"><b style="color:var(--gold);margin-right:8px">'+(i+1)+'</b>'+t+'</li>').join('')+'</ul>'); }
function yhHist(){ const S=YS; if(!S||!S.v) return; const cur=S.v.log.slice(0,S.shown),L=S.hist.slice(0,S.shown<S.v.log.length?-1:undefined); let h=head('LOG','지난 기록','이번 결투에서 지나간 턴'); const blocks=L.map((ev,i)=>'<div class="yh-log" style="margin:0 0 8px;max-height:none">'+ev.map(yhLine).join('')+'</div>'); if(!blocks.length) h+='<p class="note">아직 지나간 턴이 없다.</p>'; yhSheet(h+blocks.reverse().join('')); }
function yhClose(){ const S=YS; YS=null; if(S) clearTimeout(S.timer); const el=$('yh'); if(el) el.hidden=true; try{ yhHome(); }catch(x){} }

/* ───────── 컴퓨터와 결투 ───────── */
function yhAiStart(){ const lv=YHD.lv,pool=YH.PRE.filter(d=>d.n!=='모험'),d=pool[Math.floor(Math.random()*pool.length)];
  const G=YH.newGame(yhDeck(),{c:d.c.slice(),w:d.w.slice()},{n0:'나',n1:'컴퓨터 · '+d.n+' 덱',first:0}); YS=null; yhAiPush(G,lv,'ai'+Date.now()); }
function yhAiPush(G,lv,id){ if(G.ph==='pick'&&!G.sub[1]&&G.peek!==1) YH.submit(G,1,YH.ai(G,1,lv)); yhShow(YH.view(G,0),{mode:'ai',id:id||(YS&&YS.id),lv,G}); }
function yhAiPick(pk){ const S=YS,G=S.G,e=YH.submit(G,0,pk); if(e) return toast(e,1800); if(!G.sub[1]) YH.submit(G,1,YH.ai(G,1,S.lv)); YH.resolve(G); yhAiPush(G,S.lv,S.id); }

/* ───────── 친구와 결투: 방장 쪽 ───────── */
const YHN={duels:new Map(),asks:new Map(),n:1,want:'',auto:null,TURN:90,AWAY:60};
const yhPid=()=>NET.host?'host':NET.pid;
const yhPl=pid=>NET.players.find(p=>pid==='host'?p.host:p.pid===pid&&!p.host);
const yhDuelOf=pid=>{ for(const D of YHN.duels.values()) if(D.pids.includes(pid)&&!D.G.over) return D; return null; };
/* 끝난 채 남아 있는 결투(결과 화면)는 새 결투를 시작할 때 치운다 */
function yhHostSweep(pid){ for(const D of [...YHN.duels.values()]) if(D.G.over&&D.pids.includes(pid)){ YHN.duels.delete(D.id); const o=D.pids[1-D.pids.indexOf(pid)]; yhTo(o,{a:'end',id:D.id,why:'상대가 다른 결투를 시작했다'}); } }
function yhTo(pid,m){ m.t='yh'; if(pid==='host') yhGot(m); else if(NET.tx) try{ NET.tx.send(pid,m); }catch(x){} }
function yhPush(D){ D.pids.forEach((pid,i)=>{ const v=YH.view(D.G,i); v.tl=D.G.ph==='pick'&&!D.G.over?Math.max(1,Math.ceil((D.dl-performance.now())/1000)):0; v.re=[D.re[i]?1:0,D.re[1-i]?1:0]; yhTo(pid,{a:'st',id:D.id,vw:v}); }); }
function yhHostAsk(from,to,deck){ const a=yhPl(from),b=yhPl(to); if(!NET.host||!a||!b||from===to) return; const no=why=>yhTo(from,{a:'no',why});
  { const t=performance.now(); if(a.yhT&&t-a.yhT<3000) return no('잠시 뒤에 다시 신청한다'); a.yhT=t; }   /* 신청은 3초에 한 번 */
  if(running) return no('방장이 싸우는 중이라 지금은 결투를 열 수 없다'); if(yhDuelOf(from)) return no('이미 결투 중이다'); if(yhDuelOf(to)) return no(b.name+' 님은 지금 다른 결투 중이다'); if(!YH.okDeck(deck)) return no('덱이 올바르지 않다');
  for(const [k,x] of YHN.asks) if(x.from===from||performance.now()-x.t>60000) YHN.asks.delete(k);
  const id='d'+(YHN.n++); YHN.asks.set(id,{from,to,deck,t:performance.now()}); yhTo(to,{a:'ask',id,name:a.name||'손님'}); yhTo(from,{a:'no',why:b.name+' 님에게 결투를 신청했다',soft:1}); }
function yhHostAns(pid,id,ok,deck){ const x=YHN.asks.get(id); if(!x||x.to!==pid){ if(ok) yhTo(pid,{a:'no',why:'신청이 이미 사라졌다'}); return; } YHN.asks.delete(id); const a=yhPl(x.from),b=yhPl(pid); if(!a||!b) return;
  if(!ok) return yhTo(x.from,{a:'no',why:b.name+' 님이 결투를 받지 않았다'}); if(!YH.okDeck(deck)) return yhTo(x.from,{a:'no',why:'상대의 덱이 올바르지 않다'}); if(yhDuelOf(x.from)||yhDuelOf(pid)||running) return yhTo(pid,{a:'no',why:'지금은 결투를 시작할 수 없다'}); yhHostSweep(x.from); yhHostSweep(pid);
  const D={id,pids:[x.from,pid],toks:[a.tok||'',b.tok||''],decks:[x.deck,deck],names:[a.name||'손님',b.name||'손님'],G:null,dl:0,re:[0,0],away:[0,0],first:0}; YHN.duels.set(id,D); yhHostNew(D); }
function yhHostNew(D){ D.G=YH.newGame(D.decks[0],D.decks[1],{n0:D.names[0],n1:D.names[1],first:D.first}); D.re=[0,0]; D.dl=performance.now()+YHN.TURN*1000; yhPush(D); }
function yhHostPick(pid,id,turn,pk){ const D=YHN.duels.get(id); if(!D) return; const i=D.pids.indexOf(pid); if(i<0||D.G.over||D.G.turn!==turn) return; if(D.G.sub[i]) return yhPushOne2(D,i);   /* 같은 것이 두 번 오면(다시 보낸 것) 지금 상태만 다시 알려 준다 */ const e=YH.submit(D.G,i,pk); if(e){ yhTo(pid,{a:'no',why:e}); return yhPush(D); }
  if(YH.ready(D.G)){ YH.resolve(D.G); D.dl=performance.now()+YHN.TURN*1000+Math.min(20000,D.G.log.length*500); } else if(D.G.peek===1-i) D.dl=performance.now()+YHN.TURN*1000; yhPush(D); }
function yhPushOne2(D,i){ const v=YH.view(D.G,i); v.tl=D.G.ph==='pick'&&!D.G.over?Math.max(1,Math.ceil((D.dl-performance.now())/1000)):0; v.re=[D.re[i]?1:0,D.re[1-i]?1:0]; yhTo(D.pids[i],{a:'st',id:D.id,vw:v}); }
function yhPushOne(D,i){ const v=YH.view(D.G,i); v.tl=0; v.re=[0,0]; yhTo(D.pids[i],{a:'st',id:D.id,vw:v}); }
function yhHostQuit(pid,id){ const D=YHN.duels.get(id); if(!D) return; const i=D.pids.indexOf(pid); if(i<0) return; YHN.duels.delete(id);
  if(!D.G.over){ D.G.over={w:1-i,why:'상대가 그만두었다'}; D.G.ph='end'; D.G.log=[]; yhPushOne(D,1-i); } yhTo(D.pids[1-i],{a:'end',id,why:'상대가 결투에서 나갔다'}); }
function yhHostRe(pid,id,deck){ const D=YHN.duels.get(id); if(!D) return yhTo(pid,{a:'end',id,why:'상대가 이미 나갔다'}); if(!D.G.over) return; const i=D.pids.indexOf(pid); if(i<0) return; if(YH.okDeck(deck)) D.decks[i]=deck; D.re[i]=1; if(D.re[0]&&D.re[1]){ D.first=1-D.first; yhHostNew(D); } else yhPush(D); }
function yhHostEndAll(why){ for(const D of [...YHN.duels.values()]){ for(const pid of D.pids) yhTo(pid,{a:'end',id:D.id,why}); } YHN.duels.clear(); YHN.asks.clear(); }
/* 1초마다: 시간이 다 된 턴은 컴퓨터가 대신 고르고, 오래 자리를 비운 사람은 진 것으로 한다. 방장이 싸움을 시작하면 결투를 접는다 */
setInterval(()=>{ if(!NET.host){ if(YHN.duels.size){ YHN.duels.clear(); YHN.asks.clear(); } return; } if(!YHN.duels.size) return; if(running) return yhHostEndAll('방장이 싸움을 시작해 결투가 끝났다'); const t=performance.now();
  for(const D of [...YHN.duels.values()]){ D.pids.forEach((pid,i)=>{
      /* 끊긴 줄 모르고 옛 자리가 남아 있어도, 같은 자리 표로 새로 들어온 사람이 있으면 그쪽으로 결투를 넘긴다 */ if(D.toks[i]){ const same=NET.players.filter(q=>!q.host&&q.tok===D.toks[i]),last=same[same.length-1]; if(last&&last.pid!==pid){ D.pids[i]=last.pid; D.away[i]=0; yhPushOne2(D,i); return; } }
      if(yhPl(pid)){ D.away[i]=0; return; }
      /* 끊겼다 다시 들어온 사람: 자리 표가 같으면 결투를 돌려준다 */ const p=D.toks[i]&&NET.players.find(q=>!q.host&&q.tok===D.toks[i]); if(p){ D.pids[i]=p.pid; D.away[i]=0; yhPush(D); return; }
      if(!D.away[i]) D.away[i]=t; else if(t-D.away[i]>YHN.AWAY*1000&&YHN.duels.has(D.id)){ if(D.G.over){ YHN.duels.delete(D.id); yhTo(D.pids[1-i],{a:'end',id:D.id,why:'상대가 방에서 나갔다'}); } else { D.G.over={w:1-i,why:'상대의 연결이 끊겼다'}; D.G.ph='end'; D.G.log=[]; yhPush(D); YHN.duels.delete(D.id); } } });
    if(!YHN.duels.has(D.id)||D.G.over||D.G.ph!=='pick'||t<D.dl) continue;
    const G=D.G,ord=G.peek>=0?[1-G.peek,G.peek]:[0,1]; for(const i of ord) if(!G.sub[i]) YH.submit(G,i,YH.ai(G,i,1)); if(YH.ready(G)){ YH.resolve(G); D.dl=t+YHN.TURN*1000+Math.min(20000,G.log.length*500); yhPush(D); } } },1000);
/* 손님이 보낸 것: 꼴을 다듬어 넘긴다(카드 · 무기 이름은 있는 것만, 숫자는 범위 안에서만 — 낼 수 있는지는 엔진이 다시 본다) */
if(typeof CAPS!=='undefined') CAPS.yh=10;
const yhStrs=(v,n)=>(Array.isArray(v)?v.slice(0,n):[]).filter(x=>typeof x==='string'&&x.length<12);
const yhDeckIn=d=>d&&typeof d==='object'?{c:yhStrs(d.c,8),w:yhStrs(d.w,2)}:null;
const yhIdOk=v=>typeof v==='string'&&/^[a-z0-9]{1,16}$/.test(v);
onMsg('host',{pre(pid,d){ if(!d||d.t!=='yh') return; if(!NET.host||!yhPl(pid)||typeof d.a!=='string') return true; const ints=(v,n,lo,hi)=>(Array.isArray(v)?v.slice(0,n):[]).map(x=>Math.max(lo,Math.min(hi,+x|0)));
  if(d.a==='ask'){ if(typeof d.to==='string'&&d.to.length<=64) yhHostAsk(pid,d.to,yhDeckIn(d.deck)); }
  else if(!yhIdOk(d.id)){ }
  else if(d.a==='ans') yhHostAns(pid,d.id,!!d.ok,yhDeckIn(d.deck));
  else if(d.a==='pick'){ const k=d.pk&&typeof d.pk==='object'?d.pk:{}; yhHostPick(pid,d.id,+d.turn|0,{c:ints(k.c,3,-1,7),tg:ints(k.tg,3,0,1e6),pr:(Array.isArray(k.pr)?k.pr.slice(0,3):[]).map(x=>typeof x==='string'?x.slice(0,1):''),w:(Array.isArray(k.w)?k.w.slice(0,2):[]).filter(Array.isArray).map(x=>ints(x,2,0,3)),arr:Array.isArray(k.arr)?ints(k.arr,6,0,5):null}); }
  else if(d.a==='quit') yhHostQuit(pid,d.id);
  else if(d.a==='re') yhHostRe(pid,d.id,yhDeckIn(d.deck));
  return true; }});

/* ───────── 친구와 결투: 받는 쪽(손님 · 방장 자신) ───────── */
/* 방장이 보낸 화면 상태를 다시 살핀다: 정해진 칸만, 있는 카드 이름만, 숫자는 범위 안에서만. 아래의 손님 쪽 앞 처리가 맨 먼저 부른다(game/v1.8.4.js의 fix와 같은 일) */
function yhFix(d){ const num=(v,a,b)=>{ v=+v; return Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v))):a; },arr=(v,n)=>Array.isArray(v)?v.slice(0,n):[],cid=v=>YH.has(YH.C,v)?v:'',anyid=v=>YH.has(YH.C,v)||YH.has(YH.W,v)?v:'';
  d.a=['ask','no','st','end'].includes(d.a)?d.a:''; d.id=yhIdOk(d.id)?d.id:''; d.name=cleanName(d.name)||'손님'; d.why=cleanText(d.why,80); d.soft=d.soft?1:0; if(d.a!=='st'){ delete d.vw; return; }
  const v=d.vw; if(!v||typeof v!=='object'||Array.isArray(v)){ d.a=''; return; }
  const P=p=>{ p=p&&typeof p==='object'?p:{}; const s=p.st&&typeof p.st==='object'?p.st:{},st={}; for(const k of ['burn','bleed','pois','guard','dark','void','voidAfter','ward','fight','storm','chun','cross']) st[k]=num(s[k],0,999);
    return {name:cleanName(p.name),hp:num(p.hp,-999,999),max:num(p.max,1,999),sh:num(p.sh,0,9999),st,eq:Array.isArray(p.eq)&&YH.EQ.includes(p.eq[0])?[p.eq[0],num(p.eq[1],0,99)]:null,sum:arr(p.sum,6).filter(x=>x&&YH.has(YH.SUM,x.k)).map(x=>({u:num(x.u,1,1e6),k:x.k,hp:num(x.hp,0,99),max:num(x.max,1,99),dot:num(x.dot,0,99)})),hero:num(p.hero,0,999),ci:num(p.ci,0,999),cv:num(p.cv,0,999),sky:num(p.sky,0,999),slots:num(p.slots,2,3),pred:['A','D','S','X'].includes(p.pred)?p.pred:'',seal:p.seal?1:0,mx:num(p.mx,0,4),
      deck:arr(p.deck,8).filter(x=>x&&cid(x.id)).map(x=>({id:x.id,cd:num(x.cd,0,99)})),wp:arr(p.wp,2).filter(x=>x&&YH.has(YH.W,x.id)).map(x=>({id:x.id,used:x.used?1:0})),wn:num(p.wn,0,2)}; };
  const H=h=>{ h=arr(h,4); return [num(h[0],-999,999),num(h[1],0,9999),num(h[2],-999,999),num(h[3],0,9999)]; },sq=L=>arr(L,24).filter(x=>x&&typeof x==='object').map(x=>({w:x.w?1:0,id:cid(x.id),sky:x.sky?1:0}));
  const me=P(v.me),op=P(v.op); if(me.deck.length!==8){ d.a=''; return; }
  d.vw={v:1,turn:num(v.turn,1,99),ph:['pick','show','end'].includes(v.ph)?v.ph:'pick',me,op,lay:arr(v.lay,6).map(x=>x?1:0),skyQ:sq(v.skyQ),n:num(v.n,0,3),av:arr(v.av,8).map(x=>num(x,0,7)),use:num(v.use,0,3),ok:[arr(v.ok,2)[0]?1:0,arr(v.ok,2)[1]?1:0],peek:num(v.peek,0,2),arr:v.arr?1:0,wu:arr(v.wu,2).map(x=>x?1:0),show:sq(v.show),
    log:arr(v.log,600).filter(e=>e&&typeof e==='object'&&['n','t','c','w','re'].includes(e.k)).map(e=>{ const o={k:e.k,w:e.w===0?0:e.w===1?1:-1,h:H(e.h)}; if(e.k==='re') o.seq=sq(e.seq); else if(e.k==='c'||e.k==='w'){ o.id=anyid(e.id); o.sky=e.sky?1:0; } else o.s=cleanText(e.s,120); return o; }),
    over:v.over&&typeof v.over==='object'?{r:['win','lose','draw'].includes(v.over.r)?v.over.r:'draw',why:cleanText(v.over.why,60)}:null,tl:num(v.tl,0,999),re:[arr(v.re,2)[0]?1:0,arr(v.re,2)[1]?1:0]};
  if(d.vw.n!==d.vw.lay.filter(x=>!x).length) d.vw.n=d.vw.lay.filter(x=>!x).length; d.vw.use=Math.min(d.vw.use,d.vw.n);
  if(Array.isArray(v.pk)) d.vw.pk=arr(v.pk,3).map(cid); }
onMsg('client',{pre(d){ if(d&&typeof d==='object'&&d.t==='yh'){ try{ yhFix(d); }catch(x){ return true; } if(NET.client&&d.a) yhGot(d); return true; } }});
function yhGot(d){ if(d.a==='ask') return yhAskShow(d);
  if(d.a==='no'){ toast(d.why,d.soft?1800:2600); if(YS&&YS.mode!=='ai'&&YS.sel&&!d.soft){ YS.sel.sent=false; yhDraw(); } return; }
  if(d.a==='end'){ if(YS&&YS.mode!=='ai'&&YS.id===d.id){ if(YS.v&&YS.v.over){ YS.gone=1; yhDraw(); } else yhClose(); toast(d.why||'결투가 끝났다',2600); } return; }
  if(d.a==='st'&&d.vw){ if(YS&&YS.mode==='ai') YS=null; if(running) return; const a=$('yh-ask'); if(a) a.remove(); yhShow(d.vw,{mode:NET.host?'host':'guest',id:d.id}); } }
function yhSend(m){ m.t='yh'; if(NET.host){ const pid='host';
    if(m.a==='ask') yhHostAsk(pid,m.to,m.deck); else if(m.a==='ans') yhHostAns(pid,m.id,m.ok,m.deck); else if(m.a==='pick') yhHostPick(pid,m.id,m.turn,m.pk); else if(m.a==='quit') yhHostQuit(pid,m.id); else if(m.a==='re') yhHostRe(pid,m.id,m.deck); }
  else if(NET.client&&NET.tx) try{ NET.tx.send(m); }catch(x){} }
function yhAskShow(d){ if(running||(YS&&YS.mode!=='ai'&&YS.v&&!YS.v.over)) return yhSend({a:'ans',id:d.id,ok:0});
  if(YHN.auto&&YHN.auto.room===NET.code&&performance.now()<YHN.auto.until){ YHN.auto=null; return yhSend({a:'ans',id:d.id,ok:1,deck:yhDeck()}); }
  const old=$('yh-ask'); if(old) old.remove(); const v=document.createElement('div'); v.className='overlay'; v.id='yh-ask'; v.dataset.id=d.id;
  const draw=()=>{ v.innerHTML='<div class="wrap">'+head('DUEL','결투 신청','')+'<p class="note" style="font-size:15px"><b>'+esc(d.name)+'</b> 님이 유희 결투를 신청했다.</p><h2>내 덱</h2><div class="yh-tabs">'+YHD.decks.map((x,i)=>'<button type="button" data-yslot="'+i+'" aria-pressed="'+(i===YHD.cur)+'">'+esc(x.n)+'</button>').join('')+'</div>'+yhDeckChips(YHD.decks[YHD.cur])+'<div class="dock"><button class="go" type="button" data-yans="1">받는다</button><button class="ghost" type="button" data-yans="0">나중에</button></div></div>'; };
  draw(); v.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.yslot){ YHD.cur=+b.dataset.yslot; yhSave(); draw(); return; } if(b.dataset.yans){ v.remove(); yhSend({a:'ans',id:d.id,ok:b.dataset.yans==='1'?1:0,deck:yhDeck()}); } });
  document.body.appendChild(v); try{ sfx('win'); }catch(x){} }
function yhAsk(pid){ if(!inRoom()) return; if(YS&&YS.v&&!YS.v.over&&YS.mode!=='ai') return toast('이미 결투 중이다'); if(YS){ clearTimeout(YS.timer); YS=null; const el=$('yh'); if(el) el.hidden=true; } yhSend({a:'ask',to:pid,deck:yhDeck()}); }
/* 친구 부르기: 방이 없으면 방부터 만들고, 초대를 보낸 뒤 그 친구가 들어오면 바로 결투를 신청한다 */
function yhCall(c){ const go=()=>{ if(typeof friendInvite!=='function') return; YHN.want=NET.host?c:''; friendInvite(c,1); };
  if(inRoom()) return go(); toast('방을 여는 중…',1600); $('n-host').click(); let n=0; const iv=setInterval(()=>{ if(NET.host&&NET.code){ clearInterval(iv); go(); yhHome(); } else if(++n>40){ clearInterval(iv); toast('방을 열지 못했다 · 「함께」 탭에서 다시 해 본다',2600); } },250); }
function yhAuto(room){ YHN.auto={room,until:performance.now()+90000}; setTimeout(()=>{ try{ goPage('yuhui'); }catch(x){} },600); }
onMsg('client',{post(d){ if(d&&d.t==='lobby'&&page==='yuhui'&&!$('sel').hidden) yhHome(); }});
{ const lo=lobbyOut; lobbyOut=function(){ lo.apply(this,arguments); try{ if(NET.host&&YHN.want){ const p=NET.players.find(x=>!x.host&&x.fc===YHN.want); if(p&&!yhDuelOf('host')&&!yhDuelOf(p.pid)){ YHN.want=''; yhHostAsk('host',p.pid,yhDeck()); } } if(page==='yuhui'&&!$('sel').hidden) yhHome(); }catch(x){ console.error('유희',x); } }; }
{ const nl=netLeave; netLeave=function(q){ try{ if(NET.host) yhHostEndAll('방장이 방을 닫았다'); if(YS&&YS.mode!=='ai'){ const end=YS.v&&YS.v.over; yhClose(); if(!end) toast(q&&NET.client?'연결이 끊겨 결투 화면을 닫았다 · 다시 이어지면 돌아온다':'방에서 나와 결투가 끝났다',2600); } const a=$('yh-ask'); if(a) a.remove(); YHN.want=''; YHN.auto=null; }catch(x){} const r=nl.apply(this,arguments); try{ if(page==='yuhui') yhHome(); }catch(x){} return r; }; }
{ const gp=goPage; goPage=function(p){ const r=gp.apply(this,arguments); if(p==='yuhui') try{ yhHome(); }catch(x){ console.error('유희',x); } return r; }; }

/* ───────── 누르기 ───────── */
document.addEventListener('click',e=>{ const t=e.target; if(!t||!t.closest) return; const b=t.closest('button,[data-yi],[data-yst]'); if(!b) return;
  /* 탭 화면 */
  if(b.closest('#yuhui')){ if(b.closest('#yh-slots')){ YHD.cur=+b.dataset.i; yhSave(); return yhHome(); } if(b.closest('#yh-lv')){ YHD.lv=+b.dataset.v; yhSave(); return yhHome(); }
    if(b.id==='yh-edit') return yhEdit(); if(b.id==='yh-pre') return yhPre(); if(b.id==='yh-dex') return yhDex(); if(b.id==='yh-rule') return yhRule(); if(b.id==='yh-vib'){ YHD.vib=YHD.vib?0:1; yhSave(); yhVib(20); return yhHome(); } if(b.id==='yh-tut'){ YHD.tut=0; yhSave(); return toast('다음 결투를 시작할 때 안내가 나온다',2000); } if(b.id==='yh-ai') return yhAiStart(); if(b.dataset.yask) return yhAsk(b.dataset.yask); if(b.dataset.ycall) return yhCall(b.dataset.ycall); return; }
  /* 도감 · 덱 고치기 · 추천 덱 */
  const sh=b.closest('#yh-sheet'); if(sh){ if(b.dataset.yclose){ sh.hidden=true; sh.dataset.mode=''; YHE=null; return; }
    if(b.dataset.ypre){ const d=YH.PRE[+b.dataset.ypre]; if(d){ YHD.decks[YHD.cur]={n:d.n,c:d.c.slice(),w:d.w.slice()}; yhSave(); sh.hidden=true; yhHome(); toast(d.n+' 덱을 넣었다',1600); } return; }
    if(sh.dataset.mode==='edit'&&YHE){ const E=YHE,nm=$('yh-dn'); if(nm) E.n=cleanText(nm.value,10)||E.n;
      if(b.id==='yh-esave'){ if(E.c.length!==8) return; YHD.decks[YHD.cur]={n:E.n,c:E.c.slice(),w:E.w.slice()}; yhSave(); sh.hidden=true; sh.dataset.mode=''; YHE=null; yhHome(); return toast('덱을 저장했다',1600); }
      if(b.id==='yh-cin'){ const d=yhCodeIn(($('yh-code')||{}).value); if(!d) return toast('덱 코드가 올바르지 않다',2000); E.c=d.c; E.w=d.w; yhEditDraw(); return toast('코드의 덱을 불러왔다 · 저장을 눌러야 남는다',2400); }
      if(b.id==='yh-cout'){ if(E.c.length!==8) return; const code=yhCodeOut(E),done=()=>toast('덱 코드를 복사했다 · 친구에게 붙여 넣어 보낸다',2400),show=()=>{ const i=$('yh-code'); if(i){ i.value=code; i.focus(); i.select(); } toast('코드를 칸에 적었다 · 길게 눌러 복사한다',2600); }; try{ navigator.clipboard.writeText(code).then(done,show); }catch(x){ show(); } return; }
      if(b.dataset.g){ E.g=b.dataset.g; return yhEditDraw(); }
      if(b.dataset.yc&&YH.has(YH.C,b.dataset.yc)){ const k=b.dataset.yc,i=E.c.indexOf(k); if(i>=0) E.c.splice(i,1); else if(E.c.length<8) E.c.push(k); else return toast('카드는 8장까지다',1600); return yhEditDraw(); }
      if(b.dataset.yw&&YH.has(YH.W,b.dataset.yw)){ const k=b.dataset.yw,i=E.w.indexOf(k); if(i>=0) E.w.splice(i,1); else if(E.w.length<2) E.w.push(k); else return toast('무기는 2개까지다',1600); return yhEditDraw(); } }
    return; }
  /* 결투 화면 */
  if(!b.closest('#yh')||!YS||!YS.v) return; const S=YS,v=S.v,sel=S.sel;
  if(b.id==='yh-fast'){ YHD.fast=YHD.fast?0:1; yhSave(); return yhDraw(); } if(b.id==='yh-rule2') return yhRule(); if(b.id==='yh-chat'){ YHC.unread=0; try{ NET.unread=0; chatSheet(true); }catch(x){} return yhDraw(); }
  if(b.id==='yh-hist') return yhHist(); if(b.id==='yh-clr'){ S.sel=yhNewSel(v); return yhDraw(); }
  if(b.dataset.yst){ const k=b.dataset.yst; if(YH.has(YH.STD,k)) toast(YH.STD[k],3600); return; }
  if(b.id==='yh-skip'){ clearTimeout(S.timer); S.shown=v.log.length; return yhStep(); }
  if(b.id==='yh-quit'||b.id==='yh-out'){ if(v.over||b.id==='yh-out'){ if(S.mode!=='ai') yhSend({a:'quit',id:S.id}); return yhClose(); } const t0=performance.now(); if(!(S.qt&&t0-S.qt<2600)){ S.qt=t0; return toast('한 번 더 누르면 결투를 그만둔다 · 패배가 된다',2400); }
    if(S.mode==='ai'){ S.G.over={w:1,why:'결투를 그만두었다'}; S.G.ph='end'; S.G.log=[]; return yhAiPush(S.G,S.lv,S.id); } yhSend({a:'quit',id:S.id}); YHD.rec.fl++; yhSave(); return yhClose(); }
  if(b.id==='yh-re'){ if(S.mode==='ai') return yhAiStart(); yhSend({a:'re',id:S.id,deck:yhDeck()}); return; }
  if(b.dataset.yi!==undefined&&!b.dataset.ys){ if(b.dataset.yi){ S.info={c:b.dataset.yi}; yhDraw(); } return; } if(b.dataset.yiw){ S.info={w:b.dataset.yiw}; return yhDraw(); }
  if(v.ph!=='pick'||v.over||sel.sent||S.shown<v.log.length) return;
  if(b.dataset.yh!==undefined){ const i=+b.dataset.yh,c=v.me.deck[i]; if(!c) return; S.info={c:c.id}; const k=sel.c.indexOf(i);
    if(k>=0){ sel.c[k]=null; sel.tg[k]=0; sel.pr[k]=''; } else if(c.cd>0) toast('재사용 대기시간 '+c.cd+'턴',1200); else { const f=sel.c.findIndex((x,j)=>x==null&&j<v.use); if(f<0) toast('칸이 다 찼다 · 놓인 카드를 눌러 내려놓는다',1600); else { sel.c[f]=i; if(c.id==='count'||c.id==='inv') sel.pr[f]='A'; } } return yhDraw(); }
  if(b.dataset.ys!==undefined){ const k=+b.dataset.ys,d=sel.c[k]; if(d!=null){ S.info={c:v.me.deck[d].id}; sel.c[k]=null; sel.tg[k]=0; sel.pr[k]=''; } return yhDraw(); }
  if(b.dataset.ywp!==undefined){ const i=+b.dataset.ywp,w=v.me.wp[i]; if(!w) return; S.info={w:w.id}; const k=sel.w.findIndex(x=>x[0]===i); if(k>=0) sel.w.splice(k,1); else if(v.wu[i]) sel.w.push([i,0]); else if(YH.W[w.id].act) toast(w.id==='warm'?'무신의 무장은 짝수 턴에만 쓴다':'이미 쓴 무기다',1500); return yhDraw(); }
  if(b.dataset.ypr){ const [k,t]=b.dataset.ypr.split(':'); sel.pr[+k]=t; return yhDraw(); } if(b.dataset.ytg){ const [k,u]=b.dataset.ytg.split(':'); sel.tg[+k]=+u; return yhDraw(); }
  if(b.dataset.yeq!==undefined){ const w=sel.w.find(x=>v.me.wp[x[0]]&&v.me.wp[x[0]].id==='warm'); if(w) w[1]=+b.dataset.yeq; return yhDraw(); }
  if(b.dataset.yarr!==undefined){ const j=+b.dataset.yarr,a=sel.arr||v.lay.map((x,i)=>i); if(j>0){ const t2=a[j]; a[j]=a[j-1]; a[j-1]=t2; } sel.arr=a; return yhDraw(); }
  if(b.id==='yh-ok'){ if(sel.c.filter(x=>x!=null).length!==v.use) return; const pk={c:sel.c.map(x=>x==null?-1:x),tg:sel.tg.slice(),pr:sel.pr.map((p,k)=>{ const d=sel.c[k],id=d!=null?v.me.deck[d].id:''; return id==='count'||id==='inv'?(p||'A'):''; }),w:sel.w.map(x=>x.slice()),arr:sel.arr};
    yhVib(12); if(S.mode==='ai') return yhAiPick(pk); sel.sent=true; S.last={pk,turn:v.turn,at:performance.now(),n:0}; yhSend({a:'pick',id:S.id,turn:v.turn,pk}); return yhDraw(); } });
/* 남은 시간 숫자를 1초마다 고친다(고르는 동안만) */
setInterval(()=>{ const S=YS;
  /* 낸 카드를 방장이 받았다는 답이 2.5초 안에 없으면 다시 보낸다(다섯 번까지) */ if(S&&S.mode==='guest'&&S.v&&S.sel&&S.sel.sent&&!S.v.ok[0]&&!S.v.over&&S.last&&S.last.turn===S.v.turn&&S.last.n<5&&performance.now()-S.last.at>2500){ S.last.n++; S.last.at=performance.now(); yhSend({a:'pick',id:S.id,turn:S.v.turn,pk:S.last.pk}); }
  if(S&&S.mode!=='ai'&&S.v&&S.dl&&S.v.ph==='pick'&&!S.v.over&&S.shown>=S.v.log.length&&!$('yh').hidden){ const el=$('yh-ok')||document.querySelector('#yh .yh-wait'); if(el){ const tl=Math.max(0,Math.ceil((S.dl-performance.now())/1000)); if(el.id==='yh-ok'){ if(el.firstChild&&el.firstChild.nodeType===3) el.firstChild.nodeValue=el.firstChild.nodeValue.replace(/\d+초/,tl+'초'); el.classList.toggle('hurry',tl<=10); if(tl===10&&!S.sel.sent){ yhVib([40,60,40]); toast('10초 남았다',1400); } } else el.textContent=el.textContent.replace(/\d+초/,tl+'초'); } } },1000);
/* 결투 중 채팅: 방 채팅을 그대로 쓴다. 결투 화면 위에 마지막 말과 안 읽은 수를 보인다 */
const YHC={last:null,unread:0};
{ const cs=window.chatShow; window.chatShow=m=>{ const r=cs(m); try{ if(m&&m.text&&YS&&YS.mode!=='ai'&&$('yh')&&!$('yh').hidden){ YHC.last={name:cleanName(m.name)||'손님',text:cleanText(m.text,80)}; const mine=m.pid===(NET.host?'host':NET.pid); if(!mine&&!document.getElementById('chatv')) YHC.unread++; yhDraw();
      /* 결투 화면에 채팅 줄이 있으니 아래 알림은 띄우지 않는다(확정 단추를 가린다) */ const t=$('toast'); if(t&&t.textContent.indexOf('💬')===0) t.classList.remove('on'); } }catch(x){} return r; }; }
/* 뒤로 가기: 도감 · 덱 창은 닫고, 결투 중에는 화면을 지킨다(끝난 판은 닫는다) */
if(typeof backStep==='function'){ const bs=backStep; backStep=function(){ const sh=$('yh-sheet'); if(sh&&!sh.hidden){ sh.hidden=true; sh.dataset.mode=''; YHE=null; return true; } const el=$('yh'); if(YS&&el&&!el.hidden&&!document.getElementById('chatv')){ if(YS.v&&YS.v.over){ if(YS.mode!=='ai') yhSend({a:'quit',id:YS.id}); yhClose(); } else toast('결투 중이다 · 나가려면 위의 「그만두기」를 누른다',2200); return true; } return bs.apply(this,arguments); }; }
/* 기록 지우기: 유희 전적도 지운다(덱은 남긴다) */
{ const ra=resetAll; resetAll=function(){ try{ YHD.rec={aw:0,al:0,ad:0,fw:0,fl:0,fd:0}; YHD.day=''; yhSave(); }catch(x){} return ra.apply(this,arguments); }; }
/* 싸움이 시작되면 열려 있던 결투 화면은 접는다(컴퓨터와 하던 판은 그대로 끝난다) */
setInterval(()=>{ if(running&&YS){ const el=$('yh'); if(el&&!el.hidden){ const ai=YS.mode==='ai'; yhClose(); toast(ai?'싸움이 시작되어 결투를 접었다':'싸움이 시작되어 결투가 끝났다',2400); } } const a=$('yh-ask'); if(running&&a) a.remove(); },700);
try{ yhHome(); }catch(x){ console.error('유희',x); }
