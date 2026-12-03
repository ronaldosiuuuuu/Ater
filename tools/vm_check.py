"""화면 자료(ui/vm.js) 점검: 진짜 게임 코드를 브라우저에서 열고 UI.vm의 값이 게임 자료와 맞는지 본다.
  python tools/vm_check.py [--json 파일]
본다
  homeVM   레벨 · 재화 · 임무 수 · 등반 · 이야기 · 도전이 PF · msRoll · twLoad와 같다. 부르는 동안 Math.random을 부르지 않고 PF를 바꾸지 않는다
  badgeVM  홈 배지 = 받을 임무 수. 방 밖이면 함께 배지 0
  roomRole 혼자 / 방장 / 손님 세 갈래(NET을 잠깐 꾸며 본다)와 ROLE 표(손님은 판 설정 · 상대 · 모험을 못 고른다)
  화면     위 띠(Lv 고리 · 톱니) · 아래 탭 다섯이 보이고, 홈에 「오늘 할 일」 칸 넷과 나 · 상대 칸이 있다
  resultVM 한 판을 이기고 끝낸 뒤 장부 줄의 합 = 합계 = 판 앞뒤 코인 차이, 결과에서 임무를 받으면 장부에 「임무」 줄이 더해지고 합계도 맞다,
           결과 동안 알림 칸이 가려져 있다. 부르는 동안 Math.random을 부르지 않고 PF를 바꾸지 않는다
  boxVM    보상함의 받을 임무 수 = 홈 배지
  towerVM  등반(6단계): 값이 TW와 같고(층 · 체력 · 증표 · 권능 칸 · 고를 것), 손님은 방장이 보낸 내 주머니(NET.twMe)에서 같은 꼴.
           부르는 동안 Math.random을 부르지 않고 TW를 바꾸지 않는다. towerRender는 그리기만(난수 0 · 보내기 0 · 정예 강화 안 정함),
           towerScreen은 앞과 같이 셈(정예 강화 정함)까지 한다. 상태 띠가 보이고, 보상을 고를 때 첫 카드가 위에서 300px 안"""
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tlib  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

CHECK = r"""()=>{ const out=[]; const ok=(c,m)=>out.push([!!c,m]);
  let calls=0; const mr=Math.random; Math.random=function(){ calls++; return mr.apply(this,arguments); };
  const pf0=JSON.stringify(PF); let v,b;
  let cv;
  try{ v=UI.vm.homeVM(); b=UI.vm.badgeVM(); cv=UI.vm.collectVM(); } finally { Math.random=mr; }
  ok(cv&&cv.coin===PF.coin&&cv.left===Math.max(0,PITY-(PF.pity||0))&&b.bag===cv.ready,'뽑기 탭 값 · 배지 '+(cv&&cv.ready)+' · 천장까지 '+(cv&&cv.left));
  ok(calls===0,'homeVM · badgeVM · collectVM이 Math.random을 부르지 않는다('+calls+'번)');
  ok(JSON.stringify(PF)===pf0,'homeVM · badgeVM이 PF를 바꾸지 않는다');
  const L=lvInfo(),M=msRoll(),all=M.dl.concat(M.wl),rdy=all.filter(m=>m.p>=m.n&&!m.c).length,s=twLoad();
  ok(v.lv===L.lv&&v.xp===L.cur&&v.need===L.need,'레벨 '+v.lv+' · '+v.xp+'/'+v.need);
  ok(v.coin===PF.coin&&v.star===PF.star,'재화 '+v.coin+' · '+v.star);
  ok(v.ms.ready===rdy&&v.ms.day===M.dl.filter(m=>m.p>=m.n).length,'임무 받을 것 '+v.ms.ready+' · 오늘 '+v.ms.day);
  ok(v.tower.floor===(s?s.floor:0)&&v.tower.best===PF.tw.best,'등반 '+v.tower.floor+' · 최고 '+v.tower.best);
  ok(v.daily.done===(PF.daily.d===today()),'도전 '+v.daily.done);
  ok(b.play===rdy&&b.net===0,'배지 홈 '+b.play+' · 함께 '+b.net);
  const R=[]; const keep={host:NET.host,client:NET.client,players:NET.players};
  try{ R.push(UI.vm.roomRole());
    NET.players=[{host:true,name:'방장'},{pid:'x',name:'손님'}];
    NET.host=true; NET.client=null; R.push(UI.vm.roomRole());
    NET.host=false; NET.client={}; R.push(UI.vm.roomRole());
  } finally { NET.host=keep.host; NET.client=keep.client; NET.players=keep.players; }
  ok(R.join()==='solo,host,guest','roomRole 세 갈래: '+R.join());
  const G=UI.vm.ROLE.guest,H=UI.vm.ROLE.host,S=UI.vm.ROLE.solo;
  ok(!G.mode&&!G.foe&&!G.adv&&!G.todo&&G.sum==='방장이 정한 판','손님: 판 설정 · 상대 · 모험 · 오늘 할 일을 고르지 않는다');
  ok(H.mode&&H.tower==='co'&&!H.story&&!H.daily,'방장: 판 설정 · 함께 등반 · 이야기 · 도전은 쉰다');
  ok(S.mode&&S.foe&&S.adv&&S.story&&S.daily&&S.tower==='solo','혼자: 모두');
  const vis=e=>!!e&&e.getClientRects().length>0;
  ok(vis(document.querySelector('#topbar [data-p="rec"]'))&&vis(document.querySelector('#topbar [data-p="opts"]')),'위 띠 Lv 고리 · 톱니');
  ok([...document.querySelectorAll('#nav button')].filter(vis).map(x=>x.dataset.p).join()==='play,adv,chars,bag,net','아래 탭 다섯');
  ok(['hub-ms','hub-dy','hub-tw','hub-st'].every(id=>vis(document.getElementById(id))),'홈 오늘 할 일 칸 넷');
  ok(vis(document.querySelector('#twcard [data-a="pick-me"]'))&&vis(document.querySelector('#twcard [data-a="pick-foe"]')),'홈 나 · 상대 칸');
  return out; }"""

FIGHT_PREP = r"""()=>{ const L=lvInfo(); PF.xp=(PF.xp||0)+(L.need-L.cur-30); const M=msRoll(); for(const m of M.dl){ if(m.t==='win'||m.t==='play') m.p=Math.max(0,m.n-1); } const d0=M.dl.find(m=>!m.c); if(d0&&d0.t!=='win'&&d0.t!=='play') d0.p=d0.n; pfSave(); goPage('play'); launch(); }"""
FIGHT_CHECK = r"""()=>{ const out=[]; const ok=(c,m)=>out.push([!!c,m]);
  const C=UI.res.ctx(),S=C.snap; let calls=0; const mr=Math.random; Math.random=function(){ calls++; return mr.apply(this,arguments); };
  const pf0=JSON.stringify(PF); let V,B; try{ V=UI.vm.resultVM(C); B=UI.vm.boxVM(); } finally { Math.random=mr; }
  ok(calls===0&&JSON.stringify(PF)===pf0,'resultVM · boxVM이 Math.random을 부르지 않고 PF를 바꾸지 않는다');
  const L=V.ledger; const sc=L?L.rows.reduce((a,r)=>a+r.c,0):-1,ss=L?L.rows.reduce((a,r)=>a+r.s,0):-1;
  ok(V.kind==='win'&&L&&sc===L.c&&L.c===PF.coin-S.coin&&ss===L.s&&L.s===PF.star-S.star,'장부 줄 합 '+sc+' = 합계 '+(L&&L.c)+' = 코인 차이 '+(PF.coin-S.coin)+' · 별무리 '+ss+'/'+(PF.star-S.star));
  ok(L&&L.rows.some(r=>r.k==='game')&&!L.rows.some(r=>r.k==='etc'),'판 보상 줄이 있고 「그 밖」이 없다: '+(L?L.rows.map(r=>r.k).join(','):''));
  ok(V.xp&&V.xp.up&&L.rows.some(r=>r.k==='lv'),'레벨업 띠 · 레벨 줄');
  ok(document.body.classList.contains('ae-resv')&&getComputedStyle(document.getElementById('toast')).visibility==='hidden','결과 동안 알림 칸이 가려져 있다');
  const M=msRoll(),rd=M.dl.concat(M.wl).filter(m=>m.p>=m.n&&!m.c).length; ok(B.ready===rd&&UI.vm.badgeVM().play===rd,'보상함 받을 임무 '+B.ready+' = 배지 '+rd);
  const btn=document.querySelector('#ae-res [data-a="r-claim"]'); const c0=PF.coin,cl0=PF.cnt.claim;
  if(btn){ btn.click(); const V2=UI.vm.resultVM(UI.res.ctx()),L2=V2.ledger,s2=L2.rows.reduce((a,r)=>a+r.c,0);
    ok(PF.cnt.claim===cl0+1&&L2.rows.some(r=>r.k==='ms')&&s2===L2.c&&L2.c===PF.coin-S.coin&&PF.coin>c0,'결과에서 임무 받기: 받은 수 +1 · 장부 「임무」 줄 · 합계 '+L2.c); }
  else ok(false,'결과에 임무 받기 단추가 없다');
  return out; }"""


# 설정 · 내 정보(5단계): 묶음 없는 설정 0 · 스위치와 멈춤 빠른 다섯이 옛 단추와 같은 길(OPT → save)로 저장 · 내 정보의 저장 칸 · 칭호
OPTS_CHECK = r"""()=>{ const out=[]; const ok=(c,m)=>out.push([!!c,m]);
  goPage('opts'); const box=document.querySelector('#ae-opts .optbox');
  const ks=SETTINGS.map(s=>s.k),inG=k=>box?box.querySelectorAll('.ae-og [data-o="'+k+'"]').length:0,lost=ks.filter(k=>inG(k)!==1);
  ok(box&&!lost.length,'설정 '+ks.length+'개가 모두 묶음 하나에 있다'+(lost.length?' · 빠진 것 '+lost.join(','):''));
  const saved=k=>{ try{ return String(JSON.parse(localStorage.getItem('aether1')).OPT[k]); }catch(e){ return '?'; } };
  const sw=box&&box.querySelector('[data-o="nums"] .ae-sw'),v0=String(OPT.nums);
  if(sw){ sw.click(); const v1=String(OPT.nums); ok(v1!==v0&&saved('nums')===v1&&box.querySelector('[data-o="nums"] .ae-sw').getAttribute('aria-checked')===String(v1==='1'),'스위치(피해 숫자) '+v0+' → '+v1+' · 저장 '+saved('nums'));
    box.querySelector('[data-o="nums"] .ae-sw').click(); ok(String(OPT.nums)===v0&&saved('nums')===v0,'스위치 되누름 → '+OPT.nums); } else ok(false,'피해 숫자 스위치가 없다');
  const pz=document.querySelector('#pause .optbox'),qk=pz?[...pz.querySelectorAll('[data-o]')].map(r=>r.dataset.o):[];
  ok(qk.join()==='vol,shake,nums,tele,ui','멈춤 빠른 다섯: '+qk.join());
  const pb=pz&&pz.querySelector('[data-o="shake"] [data-v="0.5"]'); if(pb){ pb.click(); ok(String(OPT.shake)==='0.5'&&saved('shake')==='0.5','멈춤에서 화면 흔들림 약하게 → 저장 '+saved('shake')); const b2=document.querySelector('#pause .optbox [data-o="shake"] [data-v="1"]'); if(b2) b2.click(); }
  else ok(false,'멈춤 빠른 설정에 화면 흔들림 단추가 없다');
  ok(['bgmb','helpb','keysb','calls','instb','opt-reset28','tools','s-speed'].every(id=>{ const e=document.getElementById(id); return e&&box.contains(e); }),'옮긴 단추 · 칸이 묶음 안에 있다');
  goPage('rec'); drawRec(); const R=document.getElementById('rec');
  ok(['sv-out','sv-in','sv-file','sv-load','code-in','code-go','rec-reset','ach-open','hist28'].every(id=>R.contains(document.getElementById(id))),'내 정보 · 계정 관리와 위험 구역의 칸');
  const kids=[...R.querySelectorAll('.ae-me > *')]; ok(kids.length&&kids[kids.length-1].classList.contains('ae-me-danger'),'위험 구역이 맨 아래');
  const got=ACH.find(a=>PF.ach[a[0]]); if(got){ R.querySelector('[data-me="tpick"]').click(); const b=R.querySelector('[data-me="title"][data-id="'+got[0]+'"]'); if(b) b.click(); ok(UI.store.get('ui').title===got[0]&&UI.vm.homeVM().title===got[1],'칭호 고르기 → '+UI.vm.homeVM().title); }
  UI.store.put('ui',u=>{ u.title='없는업적'; }); ok(UI.vm.homeVM().title==='','이루지 않은 칭호는 보이지 않는다');
  return out; }"""


TOWER_CHECK = r"""async ()=>{ const out=[]; const ok=(c,m)=>out.push([!!c,m]);
  goPage('adv'); towerStart(); const T=TW;
  let calls=0,sent=0; const mr=Math.random; Math.random=function(){ calls++; return mr.apply(this,arguments); };
  const tw0=JSON.stringify(TW); let v; try{ v=UI.vm.towerVM(); } finally { Math.random=mr; }
  ok(calls===0&&JSON.stringify(TW)===tw0,'towerVM이 Math.random을 부르지 않고 TW를 바꾸지 않는다');
  ok(v.role==='solo'&&v.floor===T.floor&&v.gold===T.gold&&v.pw===T.pw.length&&v.cap===plCap(T.floor)&&v.max===Math.round(twMax())&&v.ph==='next','혼자 값: '+v.floor+'층 · '+v.hp+'/'+v.max+' · 증표 '+v.gold+' · 권능 '+v.pw+'/'+v.cap+' · '+v.ph);
  ok(v.rail.length===10&&v.rail.filter(x=>x.st==='now').length===1&&v.boss&&v.boss.at%5===0,'진행 줄 열 칸 · 지금 한 칸 · 보스 '+(v.boss&&v.boss.at)+'층');
  /* 그리기만: 정예 상대(강화 없음)를 두고 towerRender → 난수 0 · aff 그대로, towerScreen → aff 정함(앞 판과 같은 셈) */
  T.floor=Math.max(T.floor,TWB.affixFrom); T.next=Object.assign({},T.next,{elite:true}); delete T.next.aff;
  const sa=sendAll; sendAll=function(){ sent++; return sa.apply(this,arguments); }; calls=0; Math.random=function(){ calls++; return mr.apply(this,arguments); };
  try{ towerRender(); } finally { Math.random=mr; }
  ok(calls===0&&T.next.aff===undefined&&sent===0,'towerRender: 난수 '+calls+' · 보내기 '+sent+' · 강화 '+T.next.aff);
  calls=0; Math.random=function(){ calls++; return mr.apply(this,arguments); }; try{ towerScreen(); } finally { Math.random=mr; sendAll=sa; }
  ok(calls===1&&!!T.next.aff,'towerScreen: 정예 강화를 정한다(난수 '+calls+' · '+T.next.aff+')');
  const vis=e=>!!e&&e.getClientRects().length>0, tick=()=>new Promise(r=>setTimeout(r,30));
  await tick();
  ok(vis(document.getElementById('ae-tw-top'))&&document.getElementById('tw-body').classList.contains('ae-tw'),'상태 띠가 보인다');
  /* 이긴 뒤 보상 */
  T.next=null; T.rewN=1; T.rewPw=false; T.rew=rollRewards(false); twStore(); towerScreen(); await tick();
  const v2=UI.vm.towerVM(),c=document.querySelector('#tw-body>[data-rw]'),y=c?Math.round(c.getBoundingClientRect().top-document.getElementById('tower').getBoundingClientRect().top):-1;
  ok(v2.ph==='rew'&&v2.step===1&&v2.list.length===T.rew.length&&v2.list.every((x,i)=>x.a==='rw'&&x.id===T.rew[i].id),'보상 값: '+v2.list.map(x=>x.t+':'+x.id).join(','));
  ok(y>=0&&y<=300,'첫 보상 카드 y '+y+' (300 이하)');
  ok(vis(document.getElementById('ae-tw-steps')),'단계 줄(보상 → 부름 → 길)');
  /* 손님: 같은 꼴 */
  const keep={host:NET.host,client:NET.client,players:NET.players,me:NET.twMe};
  try{ NET.players=[{host:true,name:'방장'},{pid:'x',name:'손님'}]; NET.host=false; NET.client={};
    NET.twMe={t:'twme',floor:7,key:T.key,on:0,pw:['a','b'],gear:{},hpB:0,atkB:0,gold:9,pot:[],hp:300,max:520,cap:20,rew:[{t:'pw',id:'x'},{t:'gear',id:'y'}],rewN:1,shop:null};
    const g=UI.vm.towerVM();
    ok(g.role==='guest'&&g.floor===7&&g.hp===300&&g.max===520&&g.gold===9&&g.pw===2&&g.cap===20&&g.ph==='rew'&&g.list.length===2&&g.boss.at===10&&g.boss.left===3,'손님 값: '+g.floor+'층 · '+g.hp+'/'+g.max+' · '+g.ph+' · 보스까지 '+(g.boss&&g.boss.left));
    ok(Object.keys(g).join()===Object.keys(v2).join(),'혼자 · 손님 값의 꼴이 같다');
  } finally { NET.host=keep.host; NET.client=keep.client; NET.players=keep.players; NET.twMe=keep.me; }
  return out; }"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--json')
    a = ap.parse_args()
    srv = tlib.serve(tlib.ROOT)
    lines, ok_all, errs = [], True, []
    with sync_playwright() as p:
        br = tlib.launch(p)
        for store in (None, tlib.OPEN_STORE):
            ctx = tlib.new_context(br, '390x844')
            pg = ctx.new_page()
            tlib.watch(pg, errs)
            tlib.boot(pg, srv.url, store=store, name='시험', settle=600)
            pg.evaluate("()=>{ goPage('play'); }")
            pg.wait_for_timeout(300)
            for good, msg in pg.evaluate(CHECK):
                ok_all &= bool(good)
                lines.append(('  통과 ' if good else '  실패 ') + ('[다 열린 저장] ' if store else '[새 저장] ') + msg)
            if store:
                pg.evaluate(FIGHT_PREP)
                pg.wait_for_timeout(900)
                pg.evaluate("()=>{ finish(me); }")
                pg.wait_for_timeout(2600)
                for good, msg in pg.evaluate(FIGHT_CHECK):
                    ok_all &= bool(good)
                    lines.append(('  통과 ' if good else '  실패 ') + '[판 끝 정산] ' + msg)
                for good, msg in pg.evaluate(OPTS_CHECK):
                    ok_all &= bool(good)
                    lines.append(('  통과 ' if good else '  실패 ') + '[설정 · 내 정보] ' + msg)
                for good, msg in pg.evaluate(TOWER_CHECK):
                    ok_all &= bool(good)
                    lines.append(('  통과 ' if good else '  실패 ') + '[등반] ' + msg)
            ctx.close()
        br.close()
    srv.shutdown()
    for e in errs:
        ok_all = False
        lines.append('  실패 스크립트 오류: ' + str(e)[:200])
    tlib.report('화면 자료 점검(vm_check)', ok_all, lines, json_path=a.json)
    sys.exit(0 if ok_all else 1)


if __name__ == '__main__':
    main()
