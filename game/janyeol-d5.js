/* 잔열 대본 · 5장(단장 · 말의 전투). 6장과 기억 카드 표는 game/janyeol-d6.js. 줄의 꼴은 game/janyeol-data.js 맨 위 설명 그대로({s,t} · {cut:…} · '울란*' 속말 · voice:'desp').
   열쇠는 장 표(game/janyeol-story.js JY.CH · DESIGN flow.md 4절)의 대본 키와 맞춘다. 새 연출 표시: {cut:'bg',k} 배경 · {cut:'mem',id,vivid?} 기억 카드 · {cut:'flag',k} · {cut:'dots'} 점 다섯 줄 ·
   {cut:'tint',k:'dawn'|'dusk'|'night'|'white'|'ash'|'grey'|'memory'|'none'} · 이름 붙은 표시는 화면이 kit.beat로 단다(ui/screens/janyeol-word.js: lean · true_flame · eyes · reach · danjang_ember).
   열쇠: c5_open(컷 · 단장 앞에 선다) · w_*(말의 전투 · game/janyeol-word.js가 부른다) · c5_flame(컷 · 「..많이 컸구나.」) · CHO.w_true(침묵 뒤의 한 줄).
   JY.WORD: 날아가는 글자 덩이에 찍는 글(보낸 말의 한 토막 · 자막에는 w_say의 온 줄이 뜬다) · true 마지막 말(두 줄로 찍는다).
   소설 줄(725–777)은 그대로 두었다. 싸움 중에 흘리는 줄(w_cut · w_hit · w_ow · w_down)은 소설의 말 토막만 쓴다. 조작 안내는 화면 힌트다. */
(function(J){ 'use strict';
  const wL=(s,t)=>({s,t}), wNr=t=>({s:'',t}), wU=t=>({s:'울란*',t}), wC=cut=>({cut});
  const wLK=(at,z)=>({cut:'look',at:'w_'+at,z:z||1}), wB=ms=>({cut:'beat',ms}), wSF=k=>({cut:'sfx',k}), wTI=k=>({cut:'tint',k}), wCAM=(at,z,t)=>({cut:'cam',at:'w_'+at,z,t:t||1.2}), wX=o=>o;
  const wD=t=>({s:'울란*',t,voice:'desp'}), wMEM=id=>({cut:'mem',id}), wFL=k=>({cut:'flag',k}), wCU=(k,f)=>({cut:'cu',k:k||'',f:f||''}), wMU=k=>({cut:'music',k});

  /* 글자 덩이: 차례마다 그 말의 가장 아픈 토막(자막에는 온 줄) */
  J.WORD={glyph:['단장.','왜 나만','다 컸었어','나를 남겼어야지','대답해!'], true:['..빌려 간 돈은','안 갚아도 돼.']};

  J.TXT=Object.assign(J.TXT||{},{
    c5_open:[
      wC('lean'),
      wLK('pair',2),
      wL('울란','너는 물러나 있어.'),
      wLK('ibel',2),
      wL('이벨','싫어. 아저씨의 단장은 우리 아빠잖아. 나도 봐야 돼.'),
      wCAM('pair',1,1.4),
      wNr('이벨의 어깨에 매달려서, 후들후들 떨리는 다리로 겨우 섰다.'),
      wCAM('boss',2,1.6), wX({cut:'music',k:'duck',t:3}),
      wNr('단장은 처음 서 있던 자리에서 한 걸음도 움직이지 않았다.'),
      wCAM('rift',2,2.2),
      wNr('검은 실은 단장의 가슴 한복판에, 대검이 꽂혀 있던 바로 그 자리에 겹겹이 묶여 있었다.'),
      wB(900),
      wCAM('mid',1,1)
    ],

    /* 보낼 말(차례 고정) — 보내는 순간 자막으로 흘린다 */
    w_say:[
      wL('울란','단장.'),
      wL('울란','왜 나만 내보낸 거야.'),
      wL('울란','나도 다 컸었어. 싸울 줄도 알았고 불꽃도 있었어.'),
      wL('울란','페이를 내보내고 나를 남겼어야지..'),
      wL('울란','왜 나야! 왜 나만 살려 놓은 거야! 대답해!')
    ],
    /* 말이 가슴에 닿은 뒤(i번째) — 닿기는 하는데, 실은 타지 않는다 */
    /* i번째 말이 가슴에 닿은 뒤: 소설은 둘째 말 뒤의 한 줄뿐이다(나머지는 빈 표시 · 화면은 건너뛴다) */
    w_land:[
      wC('pass'),
      wNr('한 번도 입 밖에 내 보지 못한 말이었다.'),
      wC('pass'),
      wC('pass'),
      wC('pass')
    ],
    /* 말이 균열에 잘렸을 때(차례로 돈다) */
    w_cut:[
      wD("'입 다물고 살아라.'"),
      wD("'무의미하다.'")
    ],
    /* 베기 예고에 이벨이 외친다(0 윗줄 · 1 아랫줄): 자리만 부른다 */
    w_hit:[
      wL('이벨','숙여!'),
      wL('이벨','물러나!')
    ],
    /* 베기에 닿았을 때 */
    w_ow:[
      wL('이벨','나한테 기대.')
    ],
    w_down:[
      wL('이벨','나한테 기대. 일으켜 줄게.')
    ],
    w_silence:[
      wX({cut:'lb',k:'wide'}), wX({cut:'music',k:'silence',t:6}),
      wCAM('boss',2,2), wCU('cu_danjang','still'),
      wB(2000),
      wNr('단장은 대답하지 않았다.'),
      wCU(''), wLK('ibel',2),
      wNr('이벨은 말없이, 무언가를 참는 듯한 표정으로 나를 바라보았다.'),
      wCAM('pair',2,1.2),
      wU('끝맺음을 지어야겠지.')
    ],
    w_flame:[
      wX({cut:'lb',k:'wide'}),
      wCAM('pair',2,.6),
      /* 근접: 식은 날을 함께 쥔 둘(cu_pair_flame ember) → 불이 붙으며 red → 하얗게 white. 그림자 줄에서 세상으로 돌아온다 */
      wCU('cu_pair_flame','ember'), wB(900),
      wSF('jyTrueFlame'), wC('true_flame'), wCU('cu_pair_flame','red'), wX({cut:'light',c:'ember',a:.6,in:.1,hold:1.4,out:2,rays:1}), wX({cut:'slow',k:.45,t:1.6}),
      {s:'',t:'화르륵ㅡ',w:1},
      wNr('검에서 불꽃이 일었다.'),
      wNr('잔불 따위가 아닌, 진짜 불꽃이었다.'),
      wC('blade_white'), wCU('cu_pair_flame','white'), wX({cut:'light',c:'white',a:.55,in:.4,hold:.6,out:1.6}),
      wNr('사람 키만 한 검날이 붉은빛으로ㅡ 이내 하얗게 달아올랐고,'),
      wCU(''), wCAM('wall',1,2.2),
      wNr('갱도의 넓은 벽에는 우리 둘의 그림자가 길게 드리워졌다.'),
      wU('값도 안 나가는 낡은 쇳덩이가, 다시금 타고 있었다.'),
      wCAM('ibel',2,1.2),
      wL('이벨','..아저씨. 검이, 검이 타오르고 있어.'),
      wX({cut:'music',k:'swell',t:3})
    ],
    /* 실 한 겹이 탈 때마다(흘림) */
    w_layer:[
      wNr('불꽃이 단장의 가슴에 묶인 실을 한 겹,'),
      wNr('또 한 겹,'),
      wNr('마지막 한 겹까지 태워 냈다.')
    ],

    /* 「..많이 컸구나.」: 단장 얼굴 근접(cu_danjang) · 검빛만 · 눈이 울란 → 대검 → 이벨로. 소설 767~777줄. 문장은 그대로, 눈이 옮겨 가는 자리에서만 끊었다 */
    c5_flame:[
      wC('eyes'), wX({cut:'lb',k:'wide'}),
      wLK('boss',2), wCU('cu_danjang','still'), wMU('duck'),
      wB(1200),
      wNr('단장의 눈이 처음으로 움직였다.'),
      wCU('cu_danjang','eyes_ulan'), wB(700),
      wNr('나를 보고,'),
      wCU('cu_danjang','eyes_sword'), wB(700),
      wNr('내 손의 대검을 보고,'),
      wCU('cu_danjang','eyes_ibel'), wB(1000),
      wNr('나를 받치고 선 이벨을 오래 보았다.'),
      wX({cut:'music',k:'silence',t:5}),
      wB(1600),
      wCU('cu_danjang','smile'),
      wB(900),
      wL('단장','..많이 컸구나.'),
      wMEM('m_grown'), wFL('debt_free'),
      wB(1800),
      /* 단장이 가장자리부터 불티로(얼굴은 마지막) · 단장의 가락 한 마디 */
      Object.assign(wCU('cu_danjang','ember'),{tr:'burn'}), wX({cut:'sfx',k:'jyMotif',a:4}), wB(1600),
      /* 근접: 이벨의 손 쪽에서 단장이 불티로 흩어진다(cu_ibel_reach reach → ember). 세상 쪽 상태는 근접 뒤에서 맞춰 둔다 */
      wCU('cu_ibel_reach','reach'), wC('reach'), wC('danjang_ember'), wB(1600),
      Object.assign(wCU('cu_ibel_reach','ember'),{tr:'burn'}), wX({cut:'light',c:'ember',a:.4,in:.3,hold:1.2,out:2}),
      wNr('이벨이 손을 뻗었지만, 손끝에 닿은 것은 따뜻한 불티뿐이었다.'),
      wL('이벨','아빠.'),
      wB(1200), wCU(''), wCAM('reach',2,1.4),
      wNr('대답은 없었다.'),
      wB(900), {cut:'music',k:'stop'}
    ]
  });

  J.CHO=Object.assign(J.CHO||{},{
    /* 침묵 뒤의 한 줄. 고를 수 있는 것은 이것 하나다 */
    w_true:[
      {t:'..빌려 간 돈은 안 갚아도 돼.',heat:0,reply:[]}
    ]
  });

  /* 트로피(이 장) */
  J.TRO=J.TRO||{};
  J.TRO.t_answer={t:'다섯 마디',d:'5장의 다섯 말을 한 번도 잘리지 않고 보낸다'};
  J.TRO.t_grown={t:'단장의 눈',d:'5장을 마친다'};
  if(typeof module!=='undefined') module.exports=J;
})(typeof JY!=='undefined'?JY:typeof module!=='undefined'?require('./janyeol.js'):(window.JY=window.JY||{}));
