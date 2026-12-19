/* 잔열 대본 · 2장(폐광 입구 · 검집) · 3장 컷신(광차 뒤 · 끝). 줄의 꼴은 game/janyeol-data.js 맨 위 설명 그대로({s,t} · {cut:…} · '울란*' 속말 · voice:'desp').
   열쇠는 장 표(game/janyeol-story.js JY.CH)와 맞춘다. 3장 걷기 장면의 줄(c3_walk · c3_dead · c3_break · c3_run · c3_hide · c3_down)은 game/janyeol-d0.js에 있다.
   이 파일이 쓰는 연출 표시(ui/screens/janyeol-scab.js가 kit.beat · kit.at으로 단다):
     look 자리 sc_post(새 기둥) · sc_guard(보초들) · sc_rock(이벨이 숨은 바위) · sc_ulan · sc_ibel · sc_tunnel(갱도 아가리) · sc_cart(광차)
     표시 guards_warm(보초 다섯이 횃불을 쬔다) · sc_turn(울란이 이벨 쪽으로 돈다) · walk_out(울란이 걸어 나간다) · sc_ibel_out(이벨이 바위 뒤에서 나온다) · prayer_up(기도 소리가 올라온다) ·
       torch_pull(이벨이 벽 횃불을 뽑는다) · sc_ibel_in · sc_ulan_in(갱도 안으로) · sc_stand(광차 뒤에서 일어선다) · rift_out(천장의 검은 선이 바깥으로 빠져나간다)
   전투 중 줄: c2_halt(첫 놈이 다가올 때) · c2_puk(팔꿈치 · 찌르기 · 올려치기가 닿을 때 · 한 판에 세 번까지) · c2_hit(맞을 때 차례로) · c2_hilt(손잡이를 잡았을 때 차례로) ·
     c2_last(마지막 놈 앞 · 전투가 멈춘다) · c2_hoe(돌아보기 · 전투가 멈춘다) · c2_down(쓰러졌을 때).
   소설의 줄은 그대로 두었다. 새 고유명사는 없다. */
(function(J){ 'use strict';
  const d2L=(s,t)=>({s,t}), d2Nr=t=>({s:'',t}), d2U=t=>({s:'울란*',t}), d2C=cut=>({cut});
  const d2LK=(at,z)=>({cut:'look',at,z:z||1}), d2B=ms=>({cut:'beat',ms}), d2SF=k=>({cut:'sfx',k});
  const d2BG=k=>({cut:'bg',k}), d2MEM=(id,vivid)=>({cut:'mem',id,vivid:vivid?1:0});

  J.TXT=Object.assign(J.TXT||{},{
    /* ── 2장 · 입구 ── */
    c2_open:[
      d2BG('mine_gate'),
      d2LK('sc_post',1),
      d2Nr('폐광 입구에는 나무껍질도 벗기지 않은 새 기둥이 세워져 있었다.'),
      d2C('guards_warm'),
      d2LK('sc_guard',2),
      d2Nr('기둥 밑에서 검은 두건을 쓴 보초 다섯이 횃불을 쬐는 중이었다.'),
      d2B(700),
      d2LK('sc_ulan',2),
      d2C('sc_turn'),
      d2L('울란','너는 여기서 기다려.'),
      d2LK('sc_rock',1),
      d2Nr('이벨을 바위 뒤에 세워 두고, 숨지도 않은 채 그대로 걸어 나갔다.'),
      d2C('walk_out'),
      d2B(900)
    ],

    /* 전투 중 흘림 줄 */
    c2_halt:[ d2L('보초','멈춰라! 여기는 아무나..') ],
    c2_puk:[ d2Nr('퍽ㅡ') ],
    c2_hit:[
      d2U('..다시.')
    ],
    c2_hilt:[
      d2U('뽑아 봐야, 아직 피를 볼 일도 없으니까.')
    ],
    /* 소설 293~307줄의 동작 셋. 그 동작이 처음 닿을 때 한 번씩 흘린다(화면 쪽이 부른다 · 없으면 c2_puk만) */
    c2_act_elbow:[
      d2Nr('첫 놈이 내지른 창을 검집으로 흘리면서 자루를 잡아당겼고,'),
      d2Nr('딸려 온 턱에 팔꿈치를 꽂았다.')
    ],
    c2_act_body:[
      d2Nr('옆에서 들어오는 칼은 쓰러지는 첫 놈의 몸으로 받은 뒤,'),
      d2Nr('첫 놈의 어깨 너머로 검집 끝을 뻗어 명치를 찔렀다.')
    ],
    c2_act_trap:[
      d2Nr('남은 둘이 창을 나란히 내질렀지만,'),
      d2Nr('두 자루 사이로 파고들어 양쪽 자루를 겨드랑이에 끼고 몸을 돌리자'),
      d2Nr('둘은 서로 머리를 박고 주저앉았다.')
    ],
    c2_last:[
      d2LK('sc_guard',2),
      d2Nr('마지막 놈은 칼을 든 채로 주춤주춤 뒷걸음질을 쳤다.'),
      d2L('보초','너, 너는 대체 뭐야.')
    ],
    c2_hoe:[
      {cut:'music',k:'silence',t:3.2},
      {cut:'cam',at:'sc_rock',z:2,t:.9},
      d2Nr('잠시 뒤를 돌아 바위 뒤에서 여길 몰래 보고 있는 이벨 쪽을 보았다.'),
      {cut:'lb',k:'wide'},
      {cut:'cam',at:'sc_ulan',z:2,t:.5,w:1}, {cut:'cu',k:'cu_hoe',f:'pov',tr:'cut'},
      Object.assign(d2L('울란','호위.'),{w:'jyHeat'}),
      {cut:'cu',k:''}
    ],
    c2_down:[
      d2L('이벨','아저씨!')
    ],

    c2_after:[
      d2LK('sc_ulan',2),
      d2Nr('검집으로 턱을 올려쳐서 쓰러뜨렸다.'),
      d2U('끝내 검은 뽑지도 않았다. 뽑아 봐야, 아직 피를 볼 일도 없으니까.'),
      d2C('sc_ibel_out'),
      d2LK('sc_ibel',2),
      d2L('이벨','..아저씨, 원래 이렇게 싸웠어?'),
      d2L('이벨','검을 안 뽑고도 이 정도구나..'),
      d2MEM('m_scab'),
      d2B(600),
      d2C('prayer_up'),
      d2LK('sc_tunnel',1),
      d2Nr('갱도 안쪽에서 여럿이 한목소리로 웅얼웅얼 읊는 소리가 올라왔다.'),
      d2LK('sc_ulan',2),
      d2U('비망교.'),
      d2Nr('이벨을 향해 시선을 마주했다.'),
      d2L('울란','입구는 봤으니 됐어. 이제 돌아가자.'),
      d2LK('sc_ibel',2),
      d2L('이벨','저 소리는 뭐야? 안에서 누가 기도하고 있잖아.'),
      d2LK('sc_ulan',2),
      d2U('더는 미룰 수가 없었다.'),
      /* 그날의 이야기는 갱도 어둠을 보며 듣는다(말하는 얼굴에 머물지 않는다) */
      d2LK('sc_tunnel',1), {cut:'tint',k:'night'}, {cut:'cam',at:'sc_tunnel',z:1.6,t:9},
      d2L('울란','그날 저놈들이 이 밑에서 무언가를 갈랐어. 갈라진 선에 닿은 건 전부 끊겼고.'),
      d2L('울란','하늘도, 땅도, 사람도. 그 무언가의 이름은 나도 몰라.'),
      d2L('울란','단장은 그걸 보자마자 안에서부터 갱도를 무너뜨렸지.'),
      {cut:'tint',k:'none'}, d2LK('sc_ibel',2),
      d2L('이벨','..안에서? 단원들이 다 들어가 있는 채로?'),
      d2LK('sc_ulan',2),
      d2L('울란','받침기둥이 갱도 안쪽에 있었어.'),
      {cut:'music',k:'silence',t:4},
      d2L('울란','그리고 누군가는 그게 못 나오게 붙들고 있어야 했고.'),
      d2B(1400),
      d2C('torch_pull'),
      d2LK('sc_ibel',2),
      d2Nr('이벨은 한참 말이 없더니 벽에 걸린 횃불을 뽑아 들었다.'),
      d2L('이벨','그럼 더 들어가 봐야겠네.'),
      d2L('이벨','아빠가 목숨으로 막아 놓은 걸 누가 뜯었는지, 얼굴은 보고 가야지.'),
      d2L('울란','이벨!'),
      d2L('이벨','입구까지만이라며. 아저씨는 여기 있어.'),
      d2C('sc_ibel_in'),
      d2LK('sc_tunnel',1),
      d2U('저 애가 들어가는데 나 혼자 밖에 서 있을 수야 없지.'),
      d2C('sc_ulan_in'),
      d2U('이벨도 내가 따라올 줄 뻔히 알고 한 말일 테니.')
    ],

    /* ── 3장 · 광차 뒤 ── 울란의 「못 돼.」 뒤 intro의 plea 토막(「이벨은 일어서지 않았다.」)으로 바로 이어진다 */
    c3_cart:[
      d2BG('tunnel_cart'),
      d2LK('sc_cart',2),
      d2SF('jyCart'),
      d2Nr('모퉁이를 돌아 쓰러진 광차 뒤에 몸을 숨겼다.'),
      d2B(1200),
      d2C('rift_out'),
      d2LK('sc_tunnel',1),
      d2Nr('단원들은 쫓아오지 않았는데,'),
      d2Nr('그 대신 균열이 갱도 쪽으로, 바깥쪽으로 천천히 움직이기 시작했다.'),
      d2C('sc_stand'),
      d2LK('sc_ulan',2),
      d2L('울란','일어나. 로엔까지 뛴다.'),
      d2LK('sc_ibel',2),
      d2L('이벨','저걸 저대로 두고?'),
      d2LK('sc_ulan',2),
      d2L('울란','저건 사람이 어떻게 할 수 있는 게 아니야.'),
      d2L('울란','왕실 기사단이 할 일이고, 더 나아가면 용사가 할 일이지.'),
      d2LK('sc_ibel',2),
      d2L('이벨','용사는 사십 년째 안 나왔잖아. 기사단은 왕도에 있고!'),
      d2LK('sc_ulan',2),
      d2L('울란','나는 돈 받고 검 쓰는 놈이야. 영웅 같은 건.. 못 돼.'),
      d2B(900)
    ],

    /* ── 3장 끝 ── 대검을 받고 「타올라라.」 뒤. 굴로 돌아가기 전, 두 기억이 남는다 */
    c3_end:[
      d2LK('sc_ulan',2),
      d2MEM('m_mine'),
      d2B(900),
      d2MEM('m_late'),
      d2B(900)
    ]
  });

  /* 트로피(2장 검집) */
  J.TRO=Object.assign(J.TRO||{},{
    t_hoe:{t:'검집 하나',d:'2장의 보초 다섯을 한 번도 맞지 않고 쓰러뜨린다'},
    t_nodraw:{t:'뽑지 않은 검',d:'2장에서 손잡이에 한 번도 손을 대지 않고 이긴다'},
    t_shoulder:{t:'어깨 너머로',d:'2장의 둘째 보초를 쓰러지는 첫 놈의 몸으로 받아 찌른다'}
  });
  if(typeof module!=='undefined') module.exports=J;
})(typeof JY!=='undefined'?JY:typeof module!=='undefined'?require('./janyeol.js'):(window.JY=window.JY||{}));
