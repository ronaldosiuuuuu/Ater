"""화면 자료(ui/vm.js) 점검: 진짜 게임 코드를 브라우저에서 열고 UI.vm의 값이 게임 자료와 맞는지 본다.
  python tools/vm_check.py [--json 파일]
본다
  homeVM   레벨 · 재화 · 임무 수 · 등반 · 이야기 · 도전이 PF · msRoll · twLoad와 같다. 부르는 동안 Math.random을 부르지 않고 PF를 바꾸지 않는다
  badgeVM  홈 배지 = 받을 임무 수. 방 밖이면 함께 배지 0
  roomRole 혼자 / 방장 / 손님 세 갈래(NET을 잠깐 꾸며 본다)와 ROLE 표(손님은 판 설정 · 상대 · 모험을 못 고른다)
  화면     위 띠(Lv 고리 · 톱니) · 아래 탭 다섯이 보이고, 홈에 「오늘 할 일」 칸 넷과 나 · 상대 칸이 있다"""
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
