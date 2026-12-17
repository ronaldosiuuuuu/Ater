/* 잔열 대본 · 5장(단장 · 말의 전투). 6장과 기억 카드 표는 game/janyeol-d6.js. 줄의 꼴은 game/janyeol-data.js 맨 위 설명 그대로({s,t} · {cut:…} · '울란*' 속말 · voice:'desp').
   열쇠는 장 표(game/janyeol-story.js JY.CH · DESIGN flow.md 4절)의 대본 키와 맞춘다. 새 연출 표시: {cut:'bg',k} 배경 · {cut:'mem',id,vivid?} 기억 카드 · {cut:'flag',k} · {cut:'dots'} 점 다섯 줄 ·
   {cut:'tint',k:'dawn'|'dusk'|'night'|'white'|'ash'|'grey'|'memory'|'none'} · 이름 붙은 표시는 화면이 kit.beat로 단다(ui/screens/janyeol-word.js: lean · true_flame · eyes · reach · danjang_ember).
   열쇠: c5_open(컷 · 단장 앞에 선다) · w_*(말의 전투 · game/janyeol-word.js가 부른다) · c5_flame(컷 · 「..많이 컸구나.」) · CHO.w_true(침묵 뒤의 한 줄).
   JY.WORD: 날아가는 글자 덩이에 찍는 글(보낸 말의 한 토막 · 자막에는 w_say의 온 줄이 뜬다) · true 마지막 말(두 줄로 찍는다).
   소설 줄(725–777)은 그대로 두었다. 싸움 중에 흘리는 줄(w_land · w_cut · w_hit · w_ow · w_idle · w_down)만 새로 썼다. 낱말은 소설에 이미 나온 것만 빌린다. */
(function(J){ 'use strict';
  const wL=(s,t)=>({s,t}), wNr=t=>({s:'',t}), wU=t=>({s:'울란*',t}), wC=cut=>({cut});
  const wLK=(at,z)=>({cut:'look',at:'w_'+at,z:z||1}), wB=ms=>({cut:'beat',ms}), wSF=k=>({cut:'sfx',k}), wTI=k=>({cut:'tint',k});
  const wD=t=>({s:'울란*',t,voice:'desp'}), wMEM=id=>({cut:'mem',id}), wFL=k=>({cut:'flag',k});

  /* 글자 덩이: 차례마다 그 말의 가장 아픈 토막(자막에는 온 줄) */
  J.WORD={glyph:['단장.','왜 나만','다 컸었어','나를 남겼어야지','대답해!'], true:['..빌려 간 돈은','안 갚아도 돼.']};

  J.TXT=Object.assign(J.TXT||{},{
    c5_open:[
      wC('lean'),
      wLK('pair',2),
      wL('울란','너는 물러나 있어.'),
      wLK('ibel',2),
      wL('이벨','싫어. 아저씨의 단장은 우리 아빠잖아. 나도 봐야 돼.'),
      wNr('이벨의 어깨에 매달려서, 후들후들 떨리는 다리로 겨우 섰다.'),
      wLK('boss',2),
      wNr('단장은 처음 서 있던 자리에서 한 걸음도 움직이지 않았다.'),
      wLK('chest',3),
      wNr('검은 실은 단장의 가슴 한복판에, 대검이 꽂혀 있던 바로 그 자리에 겹겹이 묶여 있었다.'),
      wLK('pair',2),
      wU('그날, 단장은 나를 내보내면서 한마디만 남겼다.'),
      wU("'입 다물고 살아라.'"),
      wU('그래서 이십 년을 다물고 살았다.'),
      wLK('pair',1),
      wU('이제는 해야 할 말이 있다.')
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
    w_land:[
      wU('불러 놓고, 다음 말이 목에 걸린다.'),
      wNr('한 번도 입 밖에 내 보지 못한 말이었다.'),
      wU('다 큰 놈을, 왜 애처럼 내보냈나.'),
      wU('열여섯짜리를 두고, 나를.'),
      wNr('단장의 가슴에 묶인 실이 붉게 한 번 빛났다가, 그대로 남았다.')
    ],
    /* 닿았는데도 실이 그대로일 때(두 번째 말부터 한 번) */
    w_still:[
      wU('닿았다. 그런데 실이 그대로다.'),
      wU('화가 나면 불이 붙었다. 여태 그랬다. ..여기서는 아니다.')
    ],
    /* 말이 균열에 잘렸을 때(차례로 · 넷째부터는 둘째와 셋째와 울란의 대답을 돈다) */
    w_cut:[
      wD("'입 다물고 살아라.'"),
      wD("'이십 년을 삼켰다. 한 번 더 삼키면 그만이다.'"),
      wD("'말해 봐야 끊긴다. 이어진 것은 다 끊긴다.'"),
      wU('..다시. 끝까지 한다.')
    ],
    /* 베기 예고에 이벨이 외친다(0 윗줄 · 1 아랫줄) */
    w_hit:[
      wL('이벨','숙여!'),
      wL('이벨','뒤로! 아래로 와!')
    ],
    /* 베기에 닿았을 때(차례로) */
    w_ow:[
      wL('이벨','..괜찮아. 아직 서 있어.'),
      wU('이벨의 어깨가 떨린다. 내 무게까지 지고 서 있다.'),
      wL('이벨','하나 남았어. 놓치지 마, 아저씨.')
    ],
    /* 말을 못 하고 오래 서 있을 때(한 말마다 한 번) */
    w_idle:[
      wU('..입이 떨어지지 않는다.'),
      wD("'늘 하던 대로 삼켜. 그게 편하다.'")
    ],
    w_down:[
      wNr('이벨의 어깨가 내 무게에 꺾인다. 둘이 함께 무릎을 꿇는다.'),
      wL('이벨','..괜찮아. 다시 일어나. 다시 해.')
    ],
    w_silence:[
      wLK('boss',2),
      wB(1500),
      wNr('단장은 대답하지 않았다.'),
      wLK('ibel',3),
      wNr('이벨은 말없이, 무언가를 참는 듯한 표정으로 나를 바라보았다.'),
      wLK('pair',2),
      wU('끝맺음을 지어야겠지.')
    ],
    w_flame:[
      wLK('pair',3),
      wSF('jyTrueFlame'),
      wNr('화르륵ㅡ'),
      wC('true_flame'),
      wNr('검에서 불꽃이 일었다.'),
      wNr('잔불 따위가 아닌, 진짜 불꽃이었다.'),
      wLK('wall',1),
      wNr('사람 키만 한 검날이 붉은빛으로ㅡ 이내 하얗게 달아올랐고,'),
      wNr('갱도의 넓은 벽에는 우리 둘의 그림자가 길게 드리워졌다.'),
      wU('값도 안 나가는 낡은 쇳덩이가, 다시금 타고 있었다.'),
      wLK('ibel',2),
      wL('이벨','..아저씨. 검이, 검이 타오르고 있어.'),
      wLK('pair',1)
    ],
    /* 실 한 겹이 탈 때마다(흘림) */
    w_layer:[
      wNr('불꽃이 단장의 가슴에 묶인 실을 한 겹,'),
      wNr('또 한 겹,'),
      wNr('마지막 한 겹까지 태워 냈다.')
    ],

    c5_flame:[
      wC('eyes'),
      wLK('boss',2),
      wNr('단장의 눈이 처음으로 움직였다.'),
      wNr('나를 보고, 내 손의 대검을 보고, 나를 받치고 선 이벨을 오래 보았다.'),
      wB(900),
      wL('단장','..많이 컸구나.'),
      wMEM('m_grown'), wFL('debt_free'),
      wB(700),
      wC('reach'),
      wLK('ibel',2),
      wNr('이벨이 손을 뻗었지만, 손끝에 닿은 것은 따뜻한 불티뿐이었다.'),
      wC('danjang_ember'),
      wL('이벨','아빠.'),
      wB(1200),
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
  if(!J.TRO.t_answer) J.TRO.t_answer={t:'대답해!',d:'5장의 다섯 말을 한 번도 잘리지 않고 보낸다'};
  if(!J.TRO.t_grown) J.TRO.t_grown={t:'..많이 컸구나.',d:'5장을 마친다'};
  if(typeof module!=='undefined') module.exports=J;
})(typeof JY!=='undefined'?JY:typeof module!=='undefined'?require('./janyeol.js'):(window.JY=window.JY||{}));
