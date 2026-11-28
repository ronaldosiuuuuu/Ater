"use strict";
/* ════════════════ 2.3 등반: 권능 · 장비 · 시너지 보완, 보기 좋게 ════════════════
   · 새 권능 16개: 빌드를 바꾸는 것 8(전설 · 신화) + 두 시너지를 엮는 것 8. hpMul을 적으면 최대 체력에 곱한다.
   · 새 장비 20개: 소속 무기 10 · 세트 2벌(심연의 사도 · 별의 순례자) · 저주받은 장비 4(세지만 대가가 있다). 번호는 g219부터 차례로.
   · 시너지 스킬 6개 더(화염 · 서리 · 기사도 · 진룡 · 극동 · 심연). 약한 시너지 손질과 끝 단계 효과는 game/v2.0.js에서 고쳤다.
   · 화면: 싸우는 중 시너지 줄 · 적 머리 위 화상/냉기 표시(v2.0.js) · 보상 칸에 지금 낀 장비와의 차이 · 시너지 도감 · 등반 끝 요약 · 고른 캐릭터의 시너지 */

/* ── 새 권능 ── */
{ const N=(id,name,lv,syn,mods,text,hooks)=>{ const base=mods?modHooks(mods):{}; POWERS['n:'+id]=Object.assign(base,hooks||{},{name,lv,tier:String(lv),src:'2.3',syn,text:[base.text,text].filter(Boolean).join('\n')}); };
  const nSy=e=>Object.keys(e._sy||{}).length;
  /* 빌드를 바꾸는 권능 */
  N('유리 대포','유리 대포',8,['맹공'],{deal:35},'최대 체력 25% 감소.',{hpMul:.75});
  N('메아리','메아리',9,['마탑'],null,'스킬 피해의 30%가 한 번 더 들어간다.',{onDeal(e,t,a,l,o){ if((o&&(o.amp||o.basic))||t.dead||!(a>0)) return; damage(e,t,a*.3,'메아리',{amp:true}); }});
  N('수집가','수집가',8,[],null,'켜진 시너지 하나마다 주는 피해 3% 증가, 받는 피해 2% 감소.',{modDeal:(e,t,a)=>a*(1+.03*nSy(e)),modTake:(e,src,a)=>src===e?a:a*Math.max(.5,1-.02*nSy(e))});
  N('일격필살','일격필살',8,['선봉','사냥'],null,'체력이 가득 찬 적에게 주는 첫 타격이 3배가 된다.',{modDeal(e,t,a,l,o){ if((o&&o.amp)||t._op) return a; if(t.hp>=t.max-.5){ t._op=true; return a*3; } t._op=true; return a; }});
  N('불사의 심장','불사의 심장',9,['생명','역경'],null,'싸움마다 한 번, 쓰러지면 최대 체력의 50%로 일어나고 둘레 3칸에 기본 공격의 300% 피해.',{onFatal(e,src,P){ if(!P||P.u) return false; P.u=1; e.hp=Math.round(e.max*.5); add(e,'invuln',1,0,{self:true}); after(.01,()=>{ if(!e.dead) for(const f of foes(e)) if(dist(e,f)<=3.5) damage(e,f,e.atk*3,'불사의 심장',{amp:true}); }); proc(e,'불사의 심장','체력 50%'); return true; }});
  N('시간 왜곡','시간 왜곡',8,['연마','질풍'],{cdr:15},'스킬을 쓰면 2초간 이동속도 20% 증가.',{onCast(e,s){ if(s==='b'||s==='crouch'||s==='jump') return; add(e,'haste',2,.2,{self:true}); }});
  N('쌍둥이 별','쌍둥이 별',9,['성좌'],null,'싸움마다 별자리 축복을 하나 더 받는다. (성좌 시너지가 없어도 하나)');
  N('거인 사냥꾼','거인 사냥꾼',7,['사냥'],null,'보스 · 마왕 · 정예에게 주는 피해 25% 증가.',{modDeal:(e,t,a)=>(t.boss||(t.c&&t.c.mon)||(t.team===1&&typeof TW!=='undefined'&&TW&&TW.next&&TW.next.elite))?a*1.25:a});
  /* 두 시너지를 엮는 권능 */
  N('증기 폭발','증기 폭발',6,['화염','서리'],null,'화상과 냉기가 함께 걸린 적에게 주는 피해 20% 증가.',{modDeal:(e,t,a)=>t._burn&&t._burn.until>now&&t._cold&&t._cold.until>now?a*1.2:a});
  N('폭풍우','폭풍우',6,['뇌전','바다'],null,'둔화된 적을 때리면 번개가 떨어진다. (기본 공격의 60% · 1초에 한 번)',{onDeal(e,t,a,l,o,P){ if((o&&o.amp)||t.dead||!P||!has(t,'slow')||P.cd>now) return; P.cd=now+1; damage(e,t,e.atk*.6,'폭풍우',{amp:true}); }});
  N('성전','성전',6,['기사도','성광'],null,'보호막이 있는 동안 받는 회복 효과 25% 증가, 받는 피해 5% 감소.',{modHeal:(e,a)=>e.sh.some(s=>s.v>0)?a*1.25:a,modTake:(e,src,a)=>src!==e&&e.sh.some(s=>s.v>0)?a*.95:a});
  N('암흑 계약','암흑 계약',6,['심연','혈'],null,'잃은 체력 10%마다 준 피해의 1%를 더 회복한다.',{onDeal(e,t,a,l,o){ if((o&&o.amp)||!(a>0)) return; const k=Math.floor((1-e.hp/e.max)*10); if(k>0) heal(e,a*.01*k,true); }});
  N('야수의 심장','야수의 심장',6,['하겔','진룡'],null,'최대 체력 10% 증가. 내 체력이 50% 이하일 때 이동속도 15% 증가.',{hpMul:1.1,speed:e=>e.hp<=e.max*.5?1.15:1});
  N('그림자 일섬','그림자 일섬',6,['극동','질풍'],null,'3초 동안 공격하지 않다가 하는 첫 기본 공격이 2배가 된다.',{modDeal(e,t,a,l,o,P){ if(!P||(o&&o.amp)) return a; const idle=now-(P.last==null?-9:P.last)>=3; P.last=now; return idle&&o&&o.basic?a*2:a; }});
  N('황금 갑주','황금 갑주',6,['소모라','철벽'],null,'가진 증표 10개마다 받는 피해 1% 감소. (최대 10%)',{modTake:(e,src,a)=>{ if(src===e) return a; const B=twBagOf(e); return a*(1-Math.min(.1,Math.floor(((B&&B.gold)|0)/10)*.01)); }});
  N('망자의 군세','망자의 군세',6,['명계','강철'],null,'적을 쓰러뜨린 자리에 6초간 포탑이 선다. (초당 기본 공격의 15%)',{onKill(e,t){ if(!t||t.team===e.team) return; zone(e,{x:t.x,y:t.y,r:.8,dur:6,every:1,label:'망자의 포탑',tick:z=>turFire(z)}); }}); }

/* ── 새 장비 ── */
Object.assign(TWSET,{심연:{name:'심연의 사도',t2:'주는 피해 6% 증가',t3:'체력이 처음 30% 아래로 떨어지면 4초간 준 피해의 20% 회복'},별:{name:'별의 순례자',t2:'재사용 대기시간이 6% 빨리 돈다',t3:'10초마다 스킬 하나의 재사용 대기시간 2초 감소 + 최대 체력의 3% 회복'}});
{ const G=(slot,g,name,mods,syn,note,extra)=>{ mods=nerfBasic(mods); const id='g'+Object.keys(GEAR).length; GEAR[id]=Object.assign({id,slot,grade:GGR[g],gi:g,name,mods,src:'2.3',note:note||undefined},extra&&extra.gear||{}); POWERS['@'+id]=Object.assign(modHooks(mods),extra&&extra.hooks||{},{name,gear:true,lv:0,tier:GGR[g],syn}); return id; };
  /* 소속 무기 */
  for(const [g,nm,m,sy] of [[3,'제국 근위창',{atk:22,take:4},['제국','철벽']],[2,'밀수꾼의 단검',{atk:12,crit:[.24,2.2]},['소모라','연격']],[3,'신전의 망치',{atk:20,hp:60},['판테온','철벽']],[3,'마탑의 수정 홀',{atk:8,skill:15},['마탑','연마']],[2,'하겔의 뼈 도끼',{atk:18,exec:12},['하겔','사냥']],[4,'용아창',{atk:30,brave:15},['진룡','역경']],[4,'무명도',{atk:25,crit:[.36,2.6]},['극동','연격']],[3,'서약의 검',{atk:22,barrier:40},['기사도','선봉']],[3,'저승의 낫',{atk:20,killheal:20},['명계','사냥']],[3,'조류의 삼지창',{atk:20,onhit:['slow',.15,1.5,.2]},['바다','속박']]])
    G('w',g,nm,m,sy,'「'+sy.join('」 · 「')+'」 시너지 1점씩');
  /* 세트 2벌 */
  const S=(set,g,parts,syn)=>parts.forEach(([slot,nm,m])=>G(slot,g,nm,m,syn,TWSET[set].name+' 세트 · 2개: '+TWSET[set].t2+' · 3개: '+TWSET[set].t3,{gear:{set}}));
  S('심연',3,[['w','사도의 낫',{atk:20,leech:10}],['a','사도의 로브',{hp:110}],['t','사도의 인장',{rage:2}]],['심연','혈']);
  S('별',4,[['w','순례자의 지팡이',{atk:10,skill:16}],['a','별빛 법의',{hp:160,heal:15}],['t','별의 나침반',{cdr:8}]],['성좌','성광']);
  /* 저주받은 장비: 세지만 대가가 있다 */
  G('t',4,'피 묻은 왕관',{deal:20},['맹공'],'저주: 받는 피해 12% 증가',{gear:{curse:true},hooks:{modTake:(e,src,a)=>src===e?a:a*1.12}});
  G('w',4,'굶주린 검',{atk:36},['혈','맹공'],'저주: 매초 최대 체력의 0.5%를 잃는다',{gear:{curse:true},hooks:{tick(e,dt,P){ if(!P) return; P.a=(P.a||0)+dt; if(P.a>=1){ P.a-=1; if(e.hp>1) e.hp=Math.max(1,e.hp-e.max*.005); } }}});
  G('a',4,'족쇄 갑옷',{hp:350,take:10},['철벽'],'저주: 이동속도 12% 감소',{gear:{curse:true},hooks:{speed:()=>.88}});
  G('t',4,'도박꾼의 주사위',{hp:10},['소모라'],'저주: 싸움마다 주사위를 굴린다. 60% 확률로 주는 피해 30% 증가, 40% 확률로 10% 감소',{gear:{curse:true},hooks:{init(P){ P.m=Math.random()<.6?1.3:.9; },modDeal:(e,t,a,l,o,P)=>a*((P&&P.m)||1),tick(e,dt,P){ if(P&&!P.said&&now>1){ P.said=1; say(e,P.m>1?'주사위: 피해 +30%':'주사위: 피해 -10%',P.m>1?'#e3c377':'#c98a8a'); } }}}); }

/* ── 시너지 스킬 6개 더(2단계에 붙는다) ── */
syKit('sy_fstorm','화염 폭풍',{name:'화염 폭풍',cd:16,r:5,txt:'둘레 4칸에 기본 공격의 150% 피해와 3초 화상.',ai:(e,d)=>d<=4,cast(e){ S.circle(e,4,e.atk*1.5,'화염 폭풍',{knock:0,v:'flame',el:'fire',post:t=>{ if(!t.dead){ t._burn={until:now+3,by:e,k:.6,acc:0}; if(!has(t,'syburn')) add(t,'syburn',3,0,{self:true,end:()=>{}}); } }}); }});
syKit('sy_frost','빙결 파동',{name:'빙결 파동',cd:18,r:5,txt:'둘레 4칸에 기본 공격의 80% 피해를 주고 1초 빙결시킨다.',ai:(e,d)=>d<=4,cast(e){ S.circle(e,4,e.atk*.8,'빙결 파동',{knock:0,v:'nova',el:'ice',post:t=>{ if(!t.dead){ t._frz=now+1; t._frzCd=now+5; add(t,'stun',1,0,{by:e}); say(t,'빙결','#8fdcff'); } }}); }});
syKit('sy_oath','수호의 맹세',{name:'수호의 맹세',cd:22,r:99,txt:'나와 둘레 5칸 아군에게 6초간 최대 체력의 15% 보호막.',ai:e=>e.hp<e.max*.75,cast(e){ for(const a of twMates(e)) if(dist(a,e)<=5.5) shield(a,Math.round(a.max*.15),6); proc(e,'수호의 맹세','6초'); }});
syKit('sy_roar','진룡의 포효',{name:'진룡의 포효',cd:24,r:5,txt:'둘레 4칸의 적을 3초간 쇠약 · 둔화시키고, 나는 4초간 받는 피해 25% 감소.',ai:(e,d)=>d<=4,cast(e){ for(const f of foes(e)) if(dist(e,f)<=4.5){ add(f,'weak',3,1,{by:e}); add(f,'slow',3,.3,{by:e}); } e._dr=Math.max(e._dr||0,now+4); fx.push({k:'circle',x:e.x,y:e.y,r:4,t0:now,team:e.team,lab:'진룡의 포효',src:e,v:'shout'}); proc(e,'진룡의 포효','4초'); }});
syKit('sy_iai','발도',{name:'발도',cd:10,r:6,txt:'앞 6칸을 베어 기본 공격의 250% 피해를 주고 4칸 나아간다.',cast(e){ S.line(e,6,e.atk*2.5,'발도',{knock:0,v:'cut'}); S.leap(e,e.aim,4,26,null,true); }});
syKit('sy_hand','심연의 손',{name:'심연의 손',cd:20,r:6,txt:'둘레 6칸의 적을 끌어당겨 기본 공격의 100% 피해를 주고 4초간 회복을 막는다.',ai:(e,d)=>d<=6,cast(e){ for(const f of foes(e)){ const d=dist(e,f); if(d>6.5) continue; knock(f,e,-Math.max(0,Math.min(3,d-1.2))); damage(e,f,e.atk,'심연의 손',{amp:true}); if(!f.dead) add(f,'noheal',4,0,{by:e}); } fx.push({k:'circle',x:e.x,y:e.y,r:6,t0:now,team:e.team,lab:'심연의 손',src:e,v:'nova',el:'shadow'}); }});
Object.assign(SYSK,{화염:['sy_fstorm',2],서리:['sy_frost',2],기사도:['sy_oath',2],진룡:['sy_roar',2],극동:['sy_iai',2],심연:['sy_hand',2]});
for(const [k,t] of [['화염','스킬 「화염 폭풍」'],['서리','스킬 「빙결 파동」'],['기사도','스킬 「수호의 맹세」'],['진룡','스킬 「진룡의 포효」'],['극동','스킬 「발도」'],['심연','스킬 「심연의 손」']]) SY[k].tx[1]+=' · '+t;

/* ── 판 시작: 최대 체력 배율 · 쌍둥이 별 · 새 세트 ── */
on('begin',()=>{ if(!twOn()) return;
  for(const e of twMen()) twAs(e,()=>{ const ids=twIds(),setN=twSetN(); let k=1; for(const id of ids){ const m=POWERS[id]&&POWERS[id].hpMul; if(m>0) k*=m; }
    if(k!==1){ const m=Math.max(1,Math.round(e.max*k)),r=m/e.max; e._hpK=(e._hpK||1)*r; e.hp=Math.max(1,e.hp*r); e.max=m; }
    if(ids.includes('n:쌍둥이 별')){ e._bl=e._bl||{}; const left=BLESS.filter(b=>!e._bl[b[0]]),p=left.length?rnd(left):null; if(p){ e._bl[p[0]]=p[0]==='regen'?.01:.1; if(e===me) msg([[POWERS['n:쌍둥이 별'].name+' ','#e3c377'],[p[1],'#fff6d6']],0,true); } }
    const ab=setN['심연']|0,st=setN['별']|0; if(ab>=2||st>=2){ const c0=e.c,n=Object.assign({},c0),S={sec:0,t:0};
      if(ab>=2) n.modDeal=(x,t,a,l,o)=>{ if(c0.modDeal) a=c0.modDeal(x,t,a,l,o); return a>0&&x!==t?a*1.06:a; };
      if(ab>=3) n.onDeal=(x,t,a,l,o)=>{ if(c0.onDeal) c0.onDeal(x,t,a,l,o); if(!(o&&o.amp)&&a>0&&S.ab>now) heal(x,a*.2,true); };
      n.tick=(x,dt)=>{ if(c0.tick) c0.tick(x,dt); if(x.dead) return; if(st>=2) for(const s in x.cd) if(s!=='b'&&x.cd[s]>0) x.cd[s]=Math.max(0,x.cd[s]-dt*.06);
        if(ab>=3&&!S.abU&&x.hp<=x.max*.3){ S.abU=true; S.ab=now+4; proc(x,TWSET['심연'].name,'4초'); }
        S.sec+=dt; if(S.sec<1) return; S.sec-=1; S.t++; if(st>=3&&S.t%10===0){ const L=Object.keys(x.cd).filter(s=>s!=='b'&&x.cd[s]>0); if(L.length){ const s=rnd(L); x.cd[s]=Math.max(0,x.cd[s]-2); } heal(x,x.max*.03,true); } };
      e.c=n; } });
  for(const e of twMen()) if(e.base0) e.base0=Object.assign({},e.base0,{c:e.c,max:e.max,atk:e.atk}); syBar(); });

/* ── 싸우는 중 시너지 줄 ── */
const syBarEl=(()=>{ const d=document.createElement('div'); d.id='sybar'; d.hidden=true; d.style.cssText='position:fixed;left:max(10px,env(safe-area-inset-left));top:calc(env(safe-area-inset-top,0px) + 74px);z-index:5;display:flex;flex-wrap:wrap;gap:4px;max-width:min(62vw,420px);pointer-events:none'; document.body.appendChild(d); return d; })();
/* 자리: 위쪽 체력 줄 · 왼쪽 기록과 겹치지 않게, 조작 단추(#pad) 바로 위 왼쪽에 놓는다. 물약 단추는 그 위 */
function place23(){ try{ const pad=$('pad'),r=pad&&pad.getBoundingClientRect(),ok=r&&r.height>40&&r.top>innerHeight*.35,base=ok?r.top:innerHeight-8;
    let y=base-6; if(!syBarEl.hidden){ y-=syBarEl.offsetHeight; syBarEl.style.top=Math.max(60,y)+'px'; y-=6; } if(!potEl.hidden){ y-=potEl.offsetHeight; potEl.style.top=Math.max(60,y)+'px'; }
    /* 시너지 줄이 화면 가운데까지 오면(세로 휴대폰) 경기장 아래 패시브 알림을 그 위로 올린다 */ const cv=$('cv')||document.querySelector('canvas'),cr=cv&&cv.getBoundingClientRect(),tops=[syBarEl,potEl].filter(el=>!el.hidden).map(el=>el.getBoundingClientRect().top),top=tops.length?Math.min.apply(null,tops):0;
    PROCLIFT=(tops.length&&cr&&innerWidth<700&&!document.body.classList.contains('land')&&top<cr.bottom&&typeof cell==='number'&&cell>0)?Math.max(0,(cr.bottom-top)/cell+.3):0; }catch(x){} }
let PROCLIFT=0;
function syBar(){ let t=null; try{ if(NET.client){ if(NET.twFight&&running&&NET.twMe) t=coAsMe(()=>synTiers(twCount(),twIds())); } else if(twLive()&&me) t=me._sy; }catch(x){}
  const ks=t&&!over?SYN_NAMES.filter(k=>t[k]).sort((a,b)=>t[b]-t[a]):[]; syBarEl.hidden=!ks.length; if(!ks.length){ place23(); return; } const sig=ks.map(k=>k+t[k]).join(','); if(syBarEl.dataset.sig===sig){ place23(); return; } syBarEl.dataset.sig=sig; setTimeout(place23,0);
  syBarEl.innerHTML=ks.map(k=>'<span style="font:600 11px var(--body);line-height:1.6;padding:0 7px;border-radius:999px;border:1px solid '+(t[k]>=SY[k].tiers.length?'var(--gold)':'rgba(227,195,119,.45)')+';color:var(--ink);background:rgba(10,14,32,.72);white-space:nowrap">'+esc(k)+' <b style="color:var(--gold)">'+t[k]+'</b></span>').join(''); }
{ let acc=0; on('step',dt=>{ acc+=dt; if(acc>=.7){ acc=0; syBar(); } }); } on('end',()=>{ syBarEl.hidden=true; syBarEl.dataset.sig=''; });

/* ── 보상 · 상인 칸: 지금 낀 장비와의 차이 ── */
const DIFFK=[['hp','최대 체력',''],['atk','기본 공격',''],['take','받는 피해 감소','%'],['deal','주는 피해','%'],['skill','스킬 피해','%'],['basicP','기본 공격 피해','%'],['speed','이동속도','%'],['regen','매초 회복',''],['cdr','재사용 속도','%'],['leech','흡혈','%'],['dodge','회피','%'],['heal','받는 회복','%'],['thorns','가시',''],['reflect','되돌림','%'],['exec','마무리 피해','%'],['barrier','시작 보호막','']];
function gearDiff(id){ const G=GEAR[id],cur=G&&GEAR[TW.gear[G.slot]]; if(!G||!cur||cur.id===id) return ''; const a=G.mods||{},b=cur.mods||{},L=[]; for(const [k,nm,u] of DIFFK){ const d=(+a[k]||0)-(+b[k]||0); if(typeof (a[k]||0)!=='number'||typeof (b[k]||0)!=='number'||!d) continue; L.push(nm+' '+(d>0?'+':'')+Math.round(d*10)/10+u); } return L.length?'지금 것보다: '+L.join(' · '):'지금 것과 수치는 같고 효과가 다르다'; }
function gearDeco(root,list,attr){ root.querySelectorAll('['+attr+']').forEach(b=>{ const it=list&&list[+b.getAttribute(attr)]; b.style.borderLeftWidth='6px'; if(!it||it.t!=='gear'||b.querySelector('.sy-diff')) return; const t=gearDiff(it.id),G=GEAR[it.id]; if(G&&G.curse){ const c=document.createElement('p'); c.className='sy-note'; c.style.color='var(--foe)'; c.textContent='저주받은 장비'; b.appendChild(c); } if(t){ const p=document.createElement('p'); p.className='sy-note sy-diff'; p.style.color='var(--muted)'; p.textContent=t; b.appendChild(p); } }); }

/* ── 시너지 도감 ── */
function syDexWin(focus){ const nm=k=>{ const c=CH[k]; return c?c.name.split(', ')[1]+(c.re?'(재림)':''):''; },own=k=>{ try{ return !locked(k); }catch(x){ return true; } };
  const items=s=>{ let pw=0,gr=0; for(const id of Object.keys(POWERS)){ if(!synOf(id).includes(s)) continue; if(id[0]==='@') gr++; else pw++; } return '권능 '+pw+'개 · 장비 '+gr+'개'; };
  let h=head('TOWER','시너지 도감','시너지 30개 · 누르면 그 시너지를 가진 캐릭터가 보인다');
  for(const g of ['소속','힘','성향']){ h+='<p class="sy-g">'+g+'</p>'; for(const k of SYN_NAMES.filter(x=>SY[x].group===g)){ const open=focus===k,ch=Object.keys(TWSYN).filter(c=>CH[c]&&TWSYN[c].includes(k)).sort((a,b)=>own(b)-own(a));
      h+='<details class="sy-d bcard"'+(open?' open':'')+' style="border-left-color:var(--gold)"><summary style="color:var(--ink);font-weight:700;font-size:15px">'+esc(k)+' <small class="tw-lv">'+SY[k].tiers.join(' · ')+'점 · '+items(k)+(SYSK[k]?' · 스킬':'')+'</small></summary>'
        +(SY[k].lore?'<span class="sy-t">#'+esc(SY[k].lore)+'</span>':'')+SY[k].tiers.map((v,i)=>'<span class="sy-t on">'+v+'점: '+esc(SY[k].tx[i])+'</span>').join('')+'<p class="note">캐릭터 '+ch.length+'명: '+ch.map(c=>own(c)?'<b style="color:var(--ink)">'+esc(nm(c))+'</b>':esc(nm(c))).join(' · ')+'</p></details>'; } }
  syWin.open(h+'<p class="note">굵은 이름은 지금 가진 캐릭터다. 권능 · 장비 수는 그 시너지가 붙은 것의 개수다.</p>'); }
const DEXB='<button class="ghost" id="sy-dex" type="button">시너지 도감</button>';
document.addEventListener('click',e=>{ if(e.target.closest('#sy-dex')) syDexWin(); });

/* ── 등반 화면: 도감 단추 · 장비 차이 · 등반 끝 요약 ── */
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments);
    try{ const body=$('tw-body');
      if(lost){ if(!$('sy-sum')&&lost.key){ const ids=(lost.pw||[]).concat(gearIds(lost.gear)),free=CH[lost.key]&&CH[lost.key].grade==='고화'&&SY[lost.free]?lost.free:null,n=synCount(ids,lost.key,free),dock=body.querySelector('.dock');
          const h='<div id="sy-sum"><h2>이번 등반</h2>'+(syRow(n)||'<p class="note">모은 시너지가 없다.</p>')+twOwned(ids)+((lost.pot||[]).length?'<p class="note">물약: '+lost.pot.filter(p=>p&&POT[p.id]).map(p=>esc(POT[p.id].name)).join(' · ')+'</p>':'')+'</div>'; if(dock) dock.insertAdjacentHTML('beforebegin',h); else body.insertAdjacentHTML('beforeend',h); } return r; }
      if(typeof TW==='undefined'||!TW) return r; const bt=body.querySelector('#sy-line .sy-btns'); if(bt&&!$('sy-dex')) bt.insertAdjacentHTML('beforeend',DEXB);
      gearDeco(body,TW.rew,'data-rw'); gearDeco(body,TW.shop,'data-buy');
    }catch(x){ console.error('등반 화면 2.3',x); } return r; }; }
/* 등반 첫 화면: 고른 캐릭터의 시너지 · 도감 */
{ const th=towerHome; towerHome=function(){ const r=th.apply(this,arguments); try{ const body=$('tw-body'),k=kOf('me'),L=charSyn(k),dock=body.querySelector('.dock'); if(dock&&!$('sy-home')){ const U=hasK(UNIQ,k)?UNIQ[k]:null;
        dock.insertAdjacentHTML('beforebegin','<div id="sy-home"><p class="sub">'+esc(CH[k].name.split(', ')[1])+'의 시너지</p><div class="sy-row">'+(L.length?L.map(s=>'<span class="sy-c on">'+esc(s)+'</span>').join(''):'<span class="sy-c">없음</span>')+(CH[k].grade==='고화'?'<span class="sy-c">+ 자유 표식 1</span>':'')+'</div>'+(U?'<p class="note">고유 시너지 「'+esc(U[0])+'」: '+esc(U[1])+'</p>':'')+'<div class="sy-btns">'+DEXB+'</div></div>'); } }catch(x){ console.error('등반 첫 화면',x); } return r; }; }
/* 함께 등반 손님 화면 */
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ const box=$('co-mine'); if(box&&NET.twMe){ const bt=box.querySelector('.sy-btns'); if(bt&&!box.querySelector('#sy-dex')) bt.insertAdjacentHTML('beforeend',DEXB); coAsMe(()=>{ gearDeco(box,TW.rew,'data-crw'); gearDeco(box,TW.shop,'data-cbuy'); }); } }catch(x){ console.error('손님 화면 2.3',x); } return r; }; }
