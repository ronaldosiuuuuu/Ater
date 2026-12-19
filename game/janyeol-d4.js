/* 잔열 대본 · 4장(굴 · 미라 · 도른 · 페이). 요르의 줄(intro · fight_start · ibel_call · sever_arm · win …)은 game/janyeol-data.js 그대로다.
   보스만의 대사는 보스 이름을 앞에 붙인다(JY.lk가 mira_down처럼 먼저 찾는다). 말하기 선택지는 JY.CHO의 mira1~3 · dorn1~2 · fei1~2(마지막은 소설의 한 줄 · peak). 절정 앞 줄 peak_dorn.
   줄의 꼴은 game/janyeol-data.js 맨 위 설명 그대로({s,t} · {cut:…} · '울란*' 속말 · voice:'desp').
   연출 표시: {cut:'bg',k} · {cut:'mem',id} · {cut:'tint',k} · 이름 붙은 표시는 ui/screens/janyeol-b4.js가 kit.beat로 단다
     (mira_wake · dorn_wake · fei_dark · fei_grab · shield_fall · lift · b4_chain · b4_fei_won). 불티가 되어 오르는 것은 화면의 embers 그대로다.
   전투 중 하나만 고르는 줄(게임이 say1로 i번째 하나만 띄운다): mira_ankle · dorn_open · fei_hint(0 왼쪽 · 1 오른쪽) · fei_turn.
   이벨은 약점과 자리만 부른다. 조작 안내(말 걸 틈 · 패턴 · 안을 수 없는 까닭)는 화면 힌트로 띄운다.
   원작 문장 우선: 소설의 줄은 한 글자도 바꾸지 않고, 게임에만 있는 줄은 놀이에 꼭 필요한 것만 둔다. 새 고유명사는 없다. */
(function(J){ 'use strict';
  const d4L=(s,t)=>({s,t}), d4Nr=t=>({s:'',t}), d4U=t=>({s:'울란*',t}), d4C=cut=>({cut});
  const d4LK=(at,z)=>({cut:'look',at,z:z||1}), d4B=ms=>({cut:'beat',ms}), d4SF=k=>({cut:'sfx',k}), d4MU=k=>({cut:'music',k}), d4TI=k=>({cut:'tint',k});
  const d4BG=k=>({cut:'bg',k}), d4MEM=id=>({cut:'mem',id}), d4D=t=>({s:'울란*',t,voice:'desp'}), d4CU=(k,f)=>({cut:'cu',k:k||'',f:f||''});

  J.TXT=Object.assign(J.TXT||{},{
    /* 소설 512~516줄 */
    c4_open:[
      d4BG('cave'), d4MU('jycave'),
      d4LK('company',1),
      d4Nr('굴로 돌아가 단원들 앞에 섰다.'),
      d4LK('ulan',2),
      d4Nr('대검을 들고 이를 악문 채,'),
      {cut:'cam',at:'ulan',z:2,t:2.2},
      d4Nr('균열이 저 사람들에게 한 짓을 떠올리며 처음으로 내 의지로 화를 내 보려 했다.')
    ],

    /* ── 미라(소설 635~660줄) ── */
    c4_mira_in:[
      d4MEM('m_grin'), d4C('b4_chain'),
      d4LK('ibel',1),
      d4L('이벨','다음!'),
      d4LK('mira',2),
      d4L('이벨','미라 아줌마, 왼쪽 발목!'),
      d4C('mira_wake'), d4SF('jyRap'),
      d4MU('jyMira')
    ],
    /* 첫 손등: 소설 그대로 「끝까지 가르쳐 준다고 했잖아.」까지 저절로 */
    mira_rap:[
      d4Nr('창대가 내 손등을 후려쳤고, 대검이 손에서 반쯤 빠져나갔다.'),
      d4U('알고 있는 아픔이었다.'),
      d4Nr("'그렇게 쥐지 말랬지. 손목에 힘 빼. 다시.'"),
      d4L('울란','끝까지 가르쳐 준다고 했잖아.'),
      d4Nr('이를 악물고 검을 고쳐 쥐었다.')
    ],
    mira_rap2:[ d4Nr("'다시.'") ],
    mira_reset:[ d4Nr('미라가 창을 세워 짚었다.') ],
    mira_ankle:[ d4L('이벨','왼쪽 발목!') ],
    mira_heat1:[ d4Nr('검 끝이 붉어졌다.') ],
    mira_heat2:[ d4Nr('붉은빛이 날의 절반까지 올라왔다.') ],
    sever_breath:[
      d4Nr('이번에는 조금 빨랐지만, 그 대가로 창끝이 옆구리를 스쳐 갔다.'),
      d4U("'숨이 반밖에 안 들어오는군ㅡ 아직이다.'")
    ],
    breath_out:[ d4U('숨이 반밖에 안 들어온다.') ],
    heat3:[ d4Nr('붉은빛이 손잡이까지 차올랐다.') ],
    mira_down:[ d4Nr("'그렇게 쥐지 말랬지. 손목에 힘 빼. 다시.'") ],
    c4_mira_win:[
      d4MU('stop'),
      d4LK('mira',2), {cut:'slow',k:.35,t:2},
      d4Nr('붉은 검날이 비어 있는 몸을 타고 휘둘러져 검은 실을 밀어내 부서트렸다.'),
      d4C('shatter'), {cut:'light',c:'white',at:'mira',a:.55,in:.05,hold:.3,out:1.6,r:60,rays:1},
      {cut:'still',t:1.2},
      d4LK('mira',2), {cut:'music',k:'silence',t:4}, d4CU('cu_mira','nod'), d4B(900),
      d4Nr('미라는 창을 세워 짚은 채로, 고개를 한 번 끄덕이고 불티가 되었다.'),
      d4C('embers'), Object.assign(d4CU('cu_mira','ember'),{tr:'burn'}), d4SF('jyEmber'), {cut:'light',c:'ember',at:'mira',a:.65,in:.8,hold:1.8,out:2.4,rays:1}, {cut:'sfx',k:'jyMotif',a:1},
      d4MEM('m_half'), d4MEM('m_nod'),
      d4B(1400), d4CU(''),
      d4LK('ceiling',1), {cut:'lb',k:'wide'},
      d4B(1600)
    ],

    /* ── 도른(소설 662~674줄) ── */
    c4_dorn_in:[
      d4LK('dorn',2),
      d4C('dorn_wake'), d4SF('jyShield'),
      d4LK('ibel',1),
      d4L('이벨','도른 아저씨는 목덜미! 방패 뒤로 돌아가야 돼!'),
      d4LK('dorn',2),
      d4MU('jyDorn')
    ],
    /* 처음 깔릴 때 귀가 끊긴다(소설: 「그사이 한쪽 귀가 들리지 않게 되었는데,」는 페이 앞 c4_fei_in에서 마저 잇는다) */
    dorn_ear:[
      d4Nr('방패에 한 번 깔렸다.'),
      d4L('이벨','아저씨!')
    ],
    dorn_wriggle:[ d4Nr('방패에 한 번 깔렸다가 굴러 나와서 도른의 등 뒤에 검을 댔다.') ],
    dorn_open:[
      d4L('이벨','목덜미!'),
      d4L('이벨','방패 뒤로!')
    ],
    dorn_heat2:[ d4Nr('붉은빛이 날을 타고 올라왔다.') ],
    /* 3단계 줄은 절정 앞 peak_dorn이 이미 했다(소설 차례): 비워 둔다(빈 표시 하나 = 일반 heat3로 넘어가지 않게) */
    dorn_heat3:[ d4C('pass') ],
    dorn_down:[ d4L('이벨','도른 아저씨는 목덜미! 방패 뒤로 돌아가야 돼!') ],
    peak_dorn:[
      {cut:'music',k:'silence',t:3}, d4LK('dorn',2), {cut:'cam',at:'dorn',z:2,t:1,w:1},
      Object.assign(d4L('울란','도른.'),{w:1}),
      d4B(700), {cut:'slow',k:.4,t:1.6},
      d4Nr('그대로 지면을 박차고 몸을 돌리며 완전히 붉은색으로 달궈진 대검을 내리친다.')
    ],
    c4_dorn_win:[
      d4MU('stop'),
      d4LK('dorn',2), {cut:'slow',k:.35,t:2},
      Object.assign(d4Nr('치이익ㅡ'),{w:1}),
      d4C('shield_fall'), d4SF('jyShieldFall'), {cut:'shake',p:3,t:.5}, {cut:'light',c:'white',at:'dorn',a:.55,in:.05,hold:.3,out:1.6,r:60,rays:1},
      d4B(1000), {cut:'music',k:'silence',t:4}, d4CU('cu_dorn','sleep'),
      d4Nr('도른의 방패가 쿵 하고 쓰러졌고, 그 위로 불티가 올라갔다.'),
      d4C('embers'), Object.assign(d4CU('cu_dorn','ember'),{tr:'burn'}), d4SF('jyEmber'), {cut:'light',c:'ember',at:'dorn',a:.65,in:.8,hold:1.8,out:2.4,rays:1}, {cut:'sfx',k:'jyMotif',a:2},
      d4MEM('m_sleep'),
      d4B(1400), d4CU(''),
      d4LK('ceiling',1), {cut:'lb',k:'wide'},
      d4B(1600)
    ],

    /* ── 페이(소설 676~723줄) ── */
    c4_fei_in:[
      d4C('fei_dark'),
      d4LK('ulan',2), d4B(1400),
      d4Nr('그사이 한쪽 귀가 들리지 않게 되었는데,'),
      d4B(700), d4SF('jyCry'),
      d4Nr('남은 귀로 우는 소리가 들렸다.'),
      d4MU('jyFei')
    ],
    fei_hint:[
      d4L('이벨','왼쪽 구석!'),
      d4L('이벨','오른쪽 끝!')
    ],
    c4_fei_grab:[
      d4C('fei_grab'), d4SF('jyCry'),
      {cut:'music',k:'silence',t:3}, d4LK('fei',2), d4CU('cu_fei_grab','grab'), {cut:'cpush',z:.25,t:3},
      d4L('페이','형, 나도 데려가.'),
      d4B(900),
      d4LK('ulan',2), d4CU(''),
      Object.assign(d4Nr('검이 멈췄다.'),{w:1}),
      d4Nr('페이가 내 다리를 붙들고 있었다.'),
      d4Nr('그날 마지막으로 본 모습으로,'),
      d4Nr('그날 마지막으로 들은 말 그대로였다.'),
      d4TI('grey'),
      d4U('그날 나는 한 팔에 어린 이벨을 안고 있었다.'),
      d4U('남은 팔 하나로 다리가 부러진 놈을 어떻게 끌고 가겠는가.'),
      d4U('그렇게 판단하고, 애원하는 페이를 두고 돌아섰다.'),
      d4TI('none')
    ],
    fei_call:[
      d4LK('ibel',1),
      d4L('이벨','등이야! 그 애는 등 한가운데에 묶여 있어!'),
      d4LK('ulan',2),
      d4U('그날 내 팔에 안겨 울던 아이가, 지금은 갱도 입구에서 목이 쉬도록 외치고 있었다.'),
      d4U('페이한테 무슨 화를 내겠는가.'),
      d4U('낼 수 있는 역정은 오직 나 자신을 향한 것뿐이어서, 이를 꺼낸다.')
    ],
    /* 돌아서려 할 때(차례로) */
    fei_turn:[
      d4L('페이','형, 나도 데려가.'),
      d4D("'그렇게 판단하고 돌아섰다.'")
    ],
    fei_heat3:[ d4Nr('붉은빛이 다시금 단숨에 날을 타고 올라왔고, 대검이 손잡이까지 달아올랐다.') ],
    fei_hand:[
      d4Nr('손바닥이 타는 소리와 함께 살가죽이 익는 냄새가 난다.')
    ],
    fei_drop:[ d4Nr('손이 먼저 놓아 버렸다.') ],
    fei_hold:[ d4Nr('검을 쥔 팔로 페이를 끌어안듯이 감아, 등 한가운데의 검은 선에 날을 대고.') ],
    fei_down:[ d4L('페이','형, 나도 데려가.') ],
    c4_fei_win:[
      d4MU('stop'),
      d4LK('ulan',2),
      d4Nr('페이가 붙들고 있던 내 오른쪽 다리에서 감각이 사라졌다.'),
      d4B(900),
      d4LK('fei',2), {cut:'cam',at:'fei',z:2,t:1.6}, {cut:'music',k:'silence',t:5}, d4CU('cu_fei_grab','warm'),
      d4L('페이','..형, 따뜻해.'),
      {cut:'still',t:1.4},
      d4C('embers'), Object.assign(d4CU('cu_fei_grab','ember'),{tr:'burn'}), d4SF('jyEmber'), d4C('b4_fei_won'), {cut:'light',c:'ember',at:'fei',a:.75,in:1,hold:2.2,out:2.6,rays:1}, {cut:'sfx',k:'jyMotif',a:3},
      d4B(1200), d4CU(''),
      d4LK('ulan',2),
      Object.assign(d4Nr('품 안의 무게가 사라졌다. 열여섯은 이렇게 가벼웠던가.'),{w:1}),
      d4MEM('m_warm'),
      d4B(1400),
      d4LK('ibel',1),
      d4L('이벨','아저씨! 일어나, 아직 남았어!'),
      d4LK('ulan',2),
      d4Nr('일어설 수가 없었다.'),
      d4C('lift'),
      d4Nr('이벨이 달려와 내 겨드랑이 밑으로 어깨를 밀어 넣었다.'),
      d4L('이벨','나한테 기대. 일으켜 줄게.')
    ]
  });

  /* 말하기 묶음(data.js의 요르와 같은 약속): 앞 묶음은 셋 · 마지막(peak)은 소설의 한 줄 */
  J.CHO=Object.assign(J.CHO||{},{
    mira1:[
      {t:'손목에 힘 뺐어. 다시 해 봐, 미라.',heat:14,reply:[
        d4Nr('미라의 창끝이 아주 조금 흔들렸다.')]},
      {t:'창잡이가 검을 가르치는 법이 어딨어.',heat:12,reply:[
        d4Nr('창대가 대답처럼 한 번 바닥을 쳤다.')]},
      {t:'배울 건 그때 다 배웠어, 미라.',heat:0,reply:[
        d4U('거짓말이다.'),
        d4L('단장의 입','그래. 다 배웠다고 해 두어라.')]}
    ],
    mira2:[
      {t:'손등 맞은 자리, 아직도 얼얼해.',heat:14,reply:[
        d4U('틀릴 때마다 손등을 때려 가면서 가르쳤지.')]},
      {t:'그날도 창 짚고 끝까지 서 있었지.',heat:12,reply:[
        d4Nr('미라는 창을 고쳐 쥐었다.')]},
      {t:'그날은 다들 어쩔 수 없었잖아.',heat:0,reply:[
        d4U('어쩔 수 없었다고 하면, 화낼 데가 없어진다.'),
        d4L('단장의 입','그래. 늘 그렇게 말해 왔지.')]}
    ],
    mira3:[
      {t:'창잡이 주제에 큰소리만 쳐 놓고, 반밖에 안 가르치고 갔으면서.',heat:40,peak:1,stage:2,reply:[
        d4L('울란','나머지 반은ㅡ 결국 혼자 배우게 만들었지. 미라.')]}
    ],

    dorn1:[
      {t:'방패 좀 내려, 도른. 다 끝났어.',heat:14,reply:[
        d4Nr('방패는 내려가지 않았다.')]},
      {t:'그날도 그 방패로 맨 앞에 섰지.',heat:12,reply:[
        d4Nr('도른의 방패가 한 번 들썩였다.')]},
      {t:'됐다. 너한테는 할 말 없다.',heat:0,reply:[
        d4U('부를 이름이 목에 걸렸다.'),
        d4L('단장의 입','부르지도 못하는구나.')]}
    ],
    dorn2:[
      {t:'네 코 고는 소리가 없어도 나는 잠을 못 자는 체질이더군. 미안했다.',heat:45,peak:1,stage:3,reply:[]}
    ],

    fei1:[
      {t:'그날, 너를 두고 돌아섰었지.',heat:20,reply:[
        d4Nr('페이의 손에 힘이 들어갔다.')]},
      {t:'이번에는 데려갈게. 정말이야.',heat:14,reply:[
        d4U('데려갈 수 없다는 걸, 나도 이 아이도 안다.')]},
      {t:'다리 부러진 놈을 어떻게 끌고 가.',heat:0,reply:[
        d4U('그날 한 판단을, 그대로 입 밖에 냈다.'),
        d4D("'그래. 그렇게 판단하고 돌아서라.'")]}
    ],
    fei2:[
      {t:'미안하다.',heat:30,peak:1,stage:3,reply:[]}
    ]
  });

  /* 트로피(4장 · 저장의 tro). 이름은 대사가 아니라 그 장면의 사물 */
  J.TRO=Object.assign(J.TRO||{},{
    t_drink:{t:'굳은살',d:'요르 판을 한 번도 쓰러지지 않고 첫 판에 이긴다'},
    t_wrist:{t:'맞지 않은 손등',d:'미라 판에서 손등을 한 번도 맞지 않고 이긴다'},
    t_snore:{t:'코 고는 소리',d:'도른 판에서 첫 깔림 말고는 한 번도 깔리지 않고 이긴다'},
    t_warm:{t:'등 한가운데',d:'페이 판에서 한 번도 돌아서지 않는다'},
    t_four:{t:'불티 넷',d:'4장의 네 판을 한 번도 다시 하지 않고 마친다'}
  });
  if(typeof module!=='undefined') module.exports=J;
})(typeof JY!=='undefined'?JY:typeof module!=='undefined'?require('./janyeol.js'):(window.JY=window.JY||{}));
