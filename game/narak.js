/* 떨어지는 나락(4.1.0) 자료와 셈: 유물 120 · 석판 37 · 계열 10(계열 덤 2/4/6) · 무기 넷과 갈래 · 가방판 셈 · 한 판의 흐름(길 · 보상 · 상점 · 쉼터).
   화면과 떨어진 순수 계산이라 node로도 돈다(tools/narak_check.js). 싸움은 game/narak-sim.js, 화면은 ui/screens/narak.js.
   밸런스는 이 파일의 표만 고친다: 유물 NK.A · 석판 NK.T · 계열 덤 NK.SET · 무기 NK.WP · 수치 NK.N.
   난수는 판마다의 씨앗(R.rs)으로 돌린다(싸움 셈의 Math.random과 섞이지 않는다). */
const NK=(()=>{ 'use strict';
  const N={ W:6,H:5,open0:12,tray:4,floors:30,chap:5,lvMax:9,
    hp:100,heal:{boss:.3,rest:.4,potion:.3},
    price:{a:[0,30,55,90,140],t:[0,36,66,108,168],potion:40,dice:35,cell:60,cellUp:20},sell:[0,8,14,22,35],
    gold:{room:[14,3],elite:2,boss:4,skip:20},
    rar:[[70,25,5,0],[55,32,11,2],[42,36,17,5],[30,38,23,9],[20,36,30,14],[12,32,34,22]],   /* 장마다 등급 확률(일반 · 희귀 · 영웅 · 전설) */
    meta:{hp:[10,10,6],atk:[3,10,8],dice:[1,3,15],slot:[1,4,20],gold:[10,5,10]},   /* [한 단계 값, 최대 단계, 값(나락석 × 단계)] */
    wpCost:{sword:0,dagger:20,staff:40,bow:60},
    pay:{stone:[1,5,30],coin:[30,200]} };   /* 나락석: 층 × 1 + 보스 × 5 + 끝까지 30 · 코인: 층 × 30 + 보스 × 200 */
  const FAM={fire:['불씨','#ff8a5c','✦'],frost:['서리','#8fd8ff','❄'],bolt:['뇌전','#ffe46b','ϟ'],venom:['맹독','#9be36a','☠'],blade:['칼날','#e8ecff','⚔'],
    guard:['수호','#9fb4ff','◆'],life:['생명','#ff8fa3','♥'],swift:['신속','#7ff0d0','»'],greed:['탐욕','#e3c377','◎'],abyss:['심연','#c79bff','☾']};
  const RAR=['','일반','희귀','영웅','전설'];
  /* 능력치: [이름, 단위, 소수 자리] */
  const ST={atk:['공격력','%'],aspd:['공격 속도','%'],crit:['치명타 확률','%'],critd:['치명타 피해','%'],hp:['최대 체력',''],hpp:['최대 체력','%'],def:['받는 피해 감소','%'],
    regen:['초당 회복','',1],ls:['흡혈','%',1],mv:['이동 속도','%'],dashcd:['회피 재사용 단축','%'],area:['공격 범위','%'],range:['사거리','%'],proj:['추가 탄환','개'],pierce:['관통','회'],
    burn:['화상(초당 공격력의)','%'],burnd:['화상 걸린 적에게 피해','%'],chill:['둔화','%'],slowd:['둔화된 적에게 피해','%'],chain:['연쇄 번개 확률','%'],chaind:['연쇄 번개 피해','%'],
    poison:['독(중첩마다 초당 공격력의)','%'],toxd:['중독된 적에게 피해','%'],orbit:['맴도는 칼날','개'],orbd:['맴도는 칼날 피해','%'],bolt:['3초마다 벼락(공격력의)','%'],
    nova:['5초마다 서리 고리(공격력의)','%'],aura:['불 고리(초당 공격력의)','%'],thorns:['맞으면 되돌려 주는 피해(공격력의)','%'],shield:['방 시작 보호막',''],killheal:['처치 시 회복','',1],
    dodge:['피해 흘리기 확률','%'],exec:['처형(남은 체력 이하 즉사)','%'],boom:['처치 시 폭발(공격력의)','%'],echo:['추가 타격 확률','%'],gold:['금화 획득','%'],luck:['행운','',1],
    price:['상점 값 할인','%'],skillcd:['스킬 재사용 단축','%'],skilld:['스킬 피해','%'],dashd:['회피로 스치면 피해(공격력의)','%'],lowatk:['체력이 낮을수록 공격력(최대)','%'],
    fullatk:['체력이 가득할 때 공격력','%'],elite:['정예 · 보스에게 피해','%'],goldatk:['금화 100마다 공격력(최대 60%)','%',1],revive:['쓰러지면 한 번 되살아남','회'],
    burnx:['화상 피해','%'],poisonx:['독 피해','%'],chainn:['연쇄 대상','명'],spread:['독 옮기기',''],dashhaste:['회피 뒤 2초 공격 속도','%'],shieldatk:['보호막이 있는 동안 공격력','%'],novacd:['서리 고리가 빨라짐','%'],boltcd:['벼락이 빨라짐','%']};
  const A={},T={};
  const pA=(fam,s)=>{ for(const ln of s.trim().split('\n')){ const [id,nm,r,e]=ln.trim().split('|'); const ef={}; for(const x of e.split(',')){ const [k,b,p]=x.split(':'); ef[k]=[+b,+p]; if(!ST[k]) throw new Error('모르는 능력치 '+k); } A[id]={id,n:nm,f:fam,r:+r,e:ef}; } };
  pA('fire',`f1|잔불 조각|1|burn:20:10
f2|그을린 부싯돌|1|atk:6:3,burn:8:4
f3|숯 목걸이|1|burnd:10:5
f4|불씨 주머니|1|aura:12:6
f5|재 묻은 장갑|1|atk:8:4
f6|화덕의 심장|2|burn:30:15,area:6:3
f7|용암 구슬|2|boom:30:15
f8|불꽃 고리|2|aura:25:12
f9|타오르는 깃|2|burnd:18:8,aspd:5:2
f10|화염 문장|3|burn:45:20,boom:25:10
f11|태양 파편|3|atk:14:7,aura:30:15
f12|꺼지지 않는 불|4|burn:60:30,burnd:25:12,boom:40:15`);
  pA('frost',`r1|서릿발 조각|1|chill:10:4
r2|얼음 송곳|1|slowd:10:5
r3|눈꽃 장식|1|nova:40:20
r4|차가운 숨결|1|chill:6:3,def:3:1.5
r5|성에 낀 방울|1|range:8:4
r6|빙하 핵|2|nova:70:35
r7|겨울 외투|2|def:6:3,chill:8:3
r8|얼어붙은 눈물|2|slowd:18:9
r9|북풍의 뿔|2|chill:14:5,area:6:3
r10|만년설 왕관|3|nova:100:50,slowd:15:8
r11|서리 거인의 손톱|3|atk:12:6,chill:15:5
r12|영원한 겨울|4|nova:150:70,chill:20:6,slowd:25:10`);
  pA('bolt',`b1|정전기 털|1|chain:8:4
b2|구리 침|1|chaind:15:8
b3|번쩍이는 돌|1|bolt:50:25
b4|천둥 방울|1|aspd:6:3
b5|축전 구슬|1|chain:5:3,aspd:4:2
b6|뇌운 조각|2|bolt:90:45
b7|번개 사슬|2|chain:14:6,chaind:10:5
b8|피뢰침|2|crit:5:2.5,chaind:15:8
b9|폭풍의 눈|2|aspd:10:5
b10|뇌신의 못|3|bolt:140:70,chain:10:5
b11|벼락 맞은 심장|3|chaind:35:15,aspd:8:4
b12|하늘 가르는 창|4|bolt:220:100,chain:20:8,chaind:30:12`);
  pA('venom',`v1|독샘|1|poison:6:3
v2|썩은 이빨|1|poison:4:2,atk:4:2
v3|독버섯 포자|1|toxd:10:5
v4|뱀 허물|1|dodge:3:1.5
v5|늪의 진흙|1|poison:5:2.5,chill:4:2
v6|맹독 주머니|2|poison:10:5
v7|전갈 꼬리|2|poison:7:3,crit:4:2
v8|역병 향로|2|aura:10:5,poison:6:3
v9|거미줄 망토|2|toxd:18:9
v10|히드라 송곳니|3|poison:14:7,echo:8:4
v11|부패의 성배|3|toxd:25:12,ls:2:1
v12|만독의 근원|4|poison:22:10,toxd:30:12,exec:4:1`);
  pA('blade',`k1|숫돌|1|atk:8:4
k2|날 선 조각|1|crit:4:2
k3|무딘 단도|1|critd:15:8
k4|가죽 손잡이|1|aspd:5:2.5
k5|쇠 징|1|atk:5:2.5,crit:2:1
k6|연마된 날|2|atk:14:7
k7|암살자의 표식|2|crit:7:3.5
k8|처형인의 추|2|critd:28:14
k9|맴도는 칼|2|orbit:1:0.5,orbd:20:10
k10|검무의 고리|3|orbit:2:0.5,orbd:30:15
k11|피 묻은 깃발|3|atk:18:9,echo:8:4
k12|천 개의 칼날|4|orbit:3:1,crit:10:4,critd:40:15`);
  pA('guard',`g1|나무 방패|1|shield:15:8
g2|가시 박힌 판|1|thorns:40:20
g3|쇠 미늘|1|def:4:2
g4|두꺼운 가죽|1|hp:20:10
g5|방패 끈|1|shield:10:5,def:2:1
g6|강철 흉갑|2|def:7:3.5
g7|가시 갑옷|2|thorns:80:40,def:3:1.5
g8|수호 부적|2|shield:30:15
g9|성벽 조각|2|hp:35:18,def:3:1.5
g10|불굴의 문장|3|def:10:4,shield:30:15
g11|반격의 거울|3|thorns:150:70,crit:4:2
g12|무너지지 않는 벽|4|def:14:5,shield:60:25,hp:50:20`);
  pA('life',`l1|말린 약초|1|regen:0.6:0.3
l2|붉은 열매|1|hp:25:12
l3|작은 성배|1|ls:1.5:0.8
l4|반창고|1|killheal:1:0.5
l5|이슬 병|1|hp:15:8,regen:0.3:0.2
l6|세계수 잎|2|regen:1.2:0.6
l7|거인의 심장|2|hp:50:25
l8|흡혈 송곳니|2|ls:3:1.5
l9|수확의 낫|2|killheal:2:1,atk:5:2.5
l10|생명의 샘|3|regen:2:1,hpp:8:4
l11|붉은 달|3|ls:4:2,lowatk:15:8
l12|불사조 깃털|4|revive:1:0,hpp:15:6,regen:1.5:0.8`);
  pA('swift',`s1|가벼운 신|1|mv:6:3
s2|바람 깃털|1|dashcd:8:4
s3|감긴 태엽|1|aspd:6:3
s4|날랜 손목띠|1|aspd:4:2,mv:3:1.5
s5|잔상 가루|1|dodge:3:1.5
s6|질풍의 장화|2|mv:10:5,dashcd:6:3
s7|칼바람|2|dashd:80:40
s8|시계 톱니|2|skillcd:8:4
s9|쾌속의 고리|2|aspd:11:5
s10|그림자 걸음|3|dodge:7:3,dashd:80:40
s11|멈춘 초침|3|skillcd:14:6,skilld:20:10
s12|빛보다 빠른 것|4|aspd:18:8,mv:12:5,dashcd:15:6`);
  pA('greed',`d1|낡은 동전|1|gold:12:6
d2|네잎 풀|1|luck:1:0.5
d3|찢어진 지갑|1|gold:8:4,atk:4:2
d4|장물|1|elite:8:4
d5|주사위 조각|1|luck:0.5:0.5,crit:2:1
d6|황금 저울|2|gold:22:10
d7|상인의 반지|2|price:8:4
d8|현상금 명부|2|elite:16:8
d9|행운의 토끼발|2|luck:2:1,dodge:2:1
d10|황금 송아지|3|gold:35:15,goldatk:1:0.5
d11|도박사의 패|3|crit:8:4,critd:20:10,luck:1:0.5
d12|왕의 금고|4|gold:50:20,goldatk:2:1,price:10:4`);
  pA('abyss',`a1|금 간 가면|1|atk:12:5,hp:-10:-5
a2|검은 눈물|1|lowatk:12:6
a3|속삭이는 뼈|1|exec:3:1
a4|저주받은 못|1|critd:22:10,def:-3:-1
a5|빈 눈구멍|1|fullatk:10:5
a6|나락의 조각|2|atk:20:9,hp:-15:-6
a7|굶주린 입|2|ls:2.5:1.2,lowatk:10:5
a8|사신의 낫자루|2|exec:5:1.5
a9|금지된 서|2|skilld:30:15,skillcd:-5:0
a10|무저갱의 심장|3|atk:28:12,def:-6:-2
a11|죽음의 시계|3|lowatk:30:14,exec:4:1
a12|끝없는 추락|4|atk:40:16,critd:40:16,hpp:-15:-3`);
  /* 석판: c = [dx,dy,더하기] 목록(아래가 +y) · 특별한 꼴: row(같은 줄 모두) · col(같은 열 모두) · cond: top(맨 윗줄) · left(맨 왼쪽 열) · corner(판의 모서리) · alone(둘레에 다른 석판 없음) · fam(그 계열만) */
  const O4=[[0,-1],[1,0],[0,1],[-1,0]],D4=[[-1,-1],[1,-1],[1,1],[-1,1]],K8=[[1,-2],[2,-1],[2,1],[1,2],[-1,2],[-2,1],[-2,-1],[-1,-2]];
  const mk=(L,v)=>L.map(p=>[p[0],p[1],v]);
  const tb=(id,n,r,c,o)=>{ T[id]=Object.assign({id,n,r,c},o||{}); };
  tb('t1','받침 석판',1,[[-1,0,1],[1,0,1]]); tb('t2','기둥 석판',1,[[0,-1,1],[0,1,1]]); tb('t3','십자 석판',2,mk(O4,1)); tb('t4','사선 석판',2,mk(D4,1));
  tb('t5','화살 석판',1,[[1,0,2]]); tb('t6','왼손 석판',1,[[-1,0,2]]); tb('t7','하늘 석판',1,[[0,-1,2]]); tb('t8','땅 석판',1,[[0,1,2]]);
  tb('t9','쌍둥이 석판',2,[[1,0,2],[2,0,1]]); tb('t10','탑 석판',2,[[0,-1,2],[0,-2,1]]); tb('t11','고리 석판',3,mk(O4.concat(D4),1));
  tb('t12','대가의 석판',3,mk(O4,2).concat(mk(D4,-1))); tb('t13','집중 석판',3,[[1,0,3],[-1,0,-1]]); tb('t14','희생 석판',3,[[0,-1,3],[0,1,-1]]);
  tb('t15','기반 석판',3,[],{row:1,cond:'top'}); tb('t16','척추 석판',3,[],{col:1,cond:'left'}); tb('t17','모서리 석판',2,mk(O4.concat(D4),2),{cond:'corner'});
  tb('t18','고독 석판',2,mk(O4,2),{cond:'alone'}); tb('t19','쐐기 석판',2,[[1,-1,2],[1,1,2]]); tb('t20','먼 손 석판',2,[[-2,0,1],[2,0,1],[0,-2,1],[0,2,1]]);
  tb('t21','기사 석판',2,mk(K8,1)); tb('t22','지평 석판',4,[],{row:1}); tb('t23','수직 석판',4,[],{col:1});
  tb('t24','폭군 석판',4,[[1,0,4],[-1,0,-2],[0,-1,-2],[0,1,-2]]); tb('t25','왕관 석판',4,mk(O4.concat(D4),2),{cond:'alone'});
  { let i=26; for(const f in FAM){ tb('t'+i,FAM[f][0]+'의 석판',2,mk(O4,2),{fam:f}); i++; } }
  tb('t36','균형 석판',1,[[1,0,1],[0,1,1]]); tb('t37','계단 석판',1,[[1,-1,1],[-1,1,1]]);
  /* 계열 덤: 같은 계열 유물(켜진 것)이 2 · 4 · 6개일 때 */
  const SET={fire:[[2,{burnx:30}],[4,{boom:60}],[6,{burnx:100,burn:30}]],frost:[[2,{chill:15}],[4,{slowd:25}],[6,{nova:120,novacd:40}]],
    bolt:[[2,{chain:10}],[4,{chainn:2}],[6,{bolt:150,boltcd:40}]],venom:[[2,{poisonx:30}],[4,{spread:1}],[6,{poisonx:100,poison:8}]],
    blade:[[2,{crit:8}],[4,{critd:40}],[6,{echo:50}]],guard:[[2,{shield:20}],[4,{def:12}],[6,{shieldatk:30}]],
    life:[[2,{hp:40}],[4,{killheal:2}],[6,{revive:1}]],swift:[[2,{mv:10}],[4,{dashcd:25}],[6,{dashhaste:50}]],
    greed:[[2,{gold:25}],[4,{price:20}],[6,{goldatk:2}]],abyss:[[2,{atk:15,hpp:-10}],[4,{lowatk:50}],[6,{exec:12}]]};
  /* 무기: 기본 공격과 스킬, 보스를 잡을 때마다 고르는 갈래(둘 중 하나 × 3번) */
  const WP={sword:{n:'장검',d:'넓게 휩쓰는 근접 무기',dmg:22,cd:.45,range:1.6,arc:1.9,sk:['회전베기','둘레를 한 바퀴 벤다',7,60],
      up:[[['넓은 날','공격 범위 +25%',{area:25}],['무거운 날','공격력 +20%',{atk:20}]],[['검기','휘두를 때 검기가 날아간다',{f_wave:1}],['연격','추가 타격 확률 +25%',{echo:25}]],[['폭풍','회전베기 피해 +80% · 재사용 -20%',{skilld:80,skillcd:20}],['처단','치명타 확률 +15% · 피해 +40%',{crit:15,critd:40}]]]},
    dagger:{n:'쌍단검',d:'빠르고 짧은 근접 무기',dmg:11,cd:.2,range:1.2,arc:1.3,sk:['그림자 도약','가까운 적에게 뛰어들어 세 번 벤다',6,22],
      up:[[['날랜 손','공격 속도 +20%',{aspd:20}],['독 바른 날','독 +8%',{poison:8}]],[['급소','치명타 확률 +18%',{crit:18}],['수리검','공격이 수리검으로 날아간다',{f_shuri:1}]],[['잔상','회피 재사용 -30% · 스치면 피해',{dashcd:30,dashd:120}],['암살','도약 피해 +100%',{skilld:100}]]]},
    staff:{n:'지팡이',d:'작게 터지는 마력탄을 쏜다',dmg:16,cd:.5,range:7,proj:9,splash:.7,sk:['유성','겨눈 곳에 유성을 떨어뜨린다',9,90],
      up:[[['갈래 탄','추가 탄환 +1',{proj:1}],['큰 탄','공격 범위 +30%',{area:30}]],[['불의 인','화상 +35%',{burn:35}],['얼음의 인','둔화 +20%',{chill:20}]],[['유성우','유성이 셋 떨어진다',{f_meteor3:1}],['과부하','공격력 +30% · 공격 속도 +15%',{atk:30,aspd:15}]]]},
    bow:{n:'장궁',d:'멀리서 꿰뚫는 화살을 쏜다',dmg:24,cd:.65,range:9,proj:14,pierce:1,sk:['화살비','부채꼴로 화살 열두 발을 쏜다',8,15],
      up:[[['강궁','공격력 +20%',{atk:20}],['속사','공격 속도 +20%',{aspd:20}]],[['꿰뚫기','관통 +2',{pierce:2}],['두 발','추가 탄환 +1',{proj:1}]],[['폭우','화살비 피해 +100%',{skilld:100}],['저격','치명타 확률 +20% · 사거리 +20%',{crit:20,range:20}]]]}};
  /* 난수(판마다의 씨앗) */
  const rnd=R=>{ let t=(R.rs=(R.rs+0x6D2B79F5)>>>0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
  const pick=(R,L)=>L[Math.floor(rnd(R)*L.length)];
  const wpick=(R,W)=>{ let s=0; for(const w of W) s+=w; let x=rnd(R)*s; for(let i=0;i<W.length;i++){ x-=W[i]; if(x<0) return i; } return W.length-1; };
  /* ── 가방판 ── 칸 번호 = y × W + x. 처음에는 왼쪽 위 4 × 3이 열려 있고 오른쪽 → 아래로 열린다 */
  const ORDER=(()=>{ const L=[]; for(let y=0;y<3;y++) for(let x=0;x<4;x++) L.push(y*N.W+x); for(let x=4;x<6;x++) for(let y=0;y<3;y++) L.push(y*N.W+x); for(let y=3;y<5;y++) for(let x=0;x<6;x++) L.push(y*N.W+x); return L; })();
  const openSet=n=>new Set(ORDER.slice(0,Math.max(0,Math.min(ORDER.length,n))));
  const item=it=>it?(it.t==='a'?A[it.id]:T[it.id]):null;
  /* 석판 하나가 건드리는 칸 [칸, 더하기] · on = 조건을 채웠는가 */
  const reach=(bag,open,i)=>{ const it=bag[i],t=it&&it.t==='t'?T[it.id]:null; if(!t) return {on:false,L:[]};
    const x=i%N.W,y=Math.floor(i/N.W),O=openSet(open); let on=true;
    if(t.cond==='top') on=y===0; else if(t.cond==='left') on=x===0; else if(t.cond==='corner') on=(x===0||x===N.W-1)&&(y===0||y===N.H-1);
    else if(t.cond==='alone') on=!O4.concat(D4).some(p=>{ const xx=x+p[0],yy=y+p[1]; if(xx<0||yy<0||xx>=N.W||yy>=N.H) return false; const b=bag[yy*N.W+xx]; return b&&b.t==='t'; });
    const L=[]; const add=(xx,yy,v)=>{ if(xx<0||yy<0||xx>=N.W||yy>=N.H) return; const j=yy*N.W+xx; if(j===i||!O.has(j)) return; L.push([j,v]); };
    if(t.row) for(let xx=0;xx<N.W;xx++) add(xx,y,1); if(t.col) for(let yy=0;yy<N.H;yy++) add(x,yy,1);
    for(const c of t.c) add(x+c[0],y+c[1],c[2]);
    return {on,L,fam:t.fam||''}; };
  /* 가방 셈: 칸마다 레벨 · 계열 수 · 켜진 덤 · 능력치 합 */
  const calc=(bag,open)=>{ const lv=new Array(N.W*N.H).fill(0),O=openSet(open);
    for(let i=0;i<bag.length;i++){ const it=bag[i]; if(it&&it.t==='a'&&O.has(i)) lv[i]=1; }
    for(let i=0;i<bag.length;i++){ const it=bag[i]; if(!it||it.t!=='t'||!O.has(i)) continue; const r=reach(bag,open,i); if(!r.on) continue;
      for(const [j,v] of r.L){ const b=bag[j]; if(b&&b.t==='a'&&(!r.fam||A[b.id].f===r.fam)) lv[j]+=v; } }
    const S={},fam={},sets=[]; const addS=(k,v)=>{ S[k]=(S[k]||0)+v; };
    for(let i=0;i<bag.length;i++){ const it=bag[i]; if(!it||it.t!=='a'||!O.has(i)) continue; lv[i]=Math.max(0,Math.min(N.lvMax,lv[i])); if(lv[i]<=0) continue;
      const a=A[it.id]; fam[a.f]=(fam[a.f]||0)+1; for(const k in a.e) addS(k,a.e[k][0]+a.e[k][1]*(lv[i]-1)); }
    for(const f in fam) for(const [n,e] of SET[f]) if(fam[f]>=n){ sets.push([f,n]); for(const k in e) addS(k,e[k]); }
    return {lv,S,fam,sets}; };
  const valOf=(a,k,lv)=>a.e[k][0]+a.e[k][1]*(Math.max(1,lv)-1);
  const fmt=(k,v)=>{ const s=ST[k],d=s[2]||0,x=d?Math.round(v*10)/10:Math.round(v); return s[0]+' '+(x>=0?'+':'')+x+s[1]; };
  const descA=(id,lv)=>{ const a=A[id]; return Object.keys(a.e).map(k=>fmt(k,valOf(a,k,lv))).join(' · '); };
  const descT=id=>{ const t=T[id],c=t.cond==='top'?'맨 윗줄에 놓아야 켜진다. ':t.cond==='left'?'맨 왼쪽 열에 놓아야 켜진다. ':t.cond==='corner'?'판의 모서리에 놓아야 켜진다. ':t.cond==='alone'?'둘레에 다른 석판이 없어야 켜진다. ':'';
    const w=t.row?'같은 줄의 유물 모두 +1':t.col?'같은 열의 유물 모두 +1':t.fam?'위아래 양옆의 '+FAM[t.fam][0]+' 유물 +2':(()=>{ const p=t.c.filter(x=>x[2]>0).length,m=t.c.filter(x=>x[2]<0).length,mx=Math.max.apply(null,t.c.map(x=>x[2])); return '둘레 '+p+'칸의 유물 레벨을 올린다(최대 +'+mx+')'+(m?' · '+m+'칸은 내린다':''); })();
    return c+w; };
  const descSet=(f,n)=>{ const e=SET[f].find(x=>x[0]===n)[1]; return Object.keys(e).map(k=>k==='spread'?'독 걸린 적을 처치하면 독이 둘레로 옮는다':fmt(k,e[k])).join(' · '); };
  /* ── 한 판 ── */
  const metaOf=M=>{ M=M||{}; const u=M.up||{}; const g=k=>Math.max(0,Math.min(N.meta[k][1],u[k]|0))*N.meta[k][0]; return {hp:g('hp'),atk:g('atk'),dice:g('dice'),slot:g('slot'),gold:g('gold')}; };
  const stats=R=>{ const c=calc(R.bag,R.open),S=Object.assign({},c.S),m=R.m||{}; const add=(k,v)=>{ S[k]=(S[k]||0)+v; };
    add('atk',m.atk||0); add('gold',m.gold||0); for(const u of R.wup||[]){ const e=WP[R.wp].up[u[0]][u[1]][2]; for(const k in e) add(k,e[k]); }
    const max=Math.max(20,Math.round((N.hp+(m.hp||0)+(S.hp||0))*(1+(S.hpp||0)/100)));
    S.def=Math.max(-50,Math.min(75,S.def||0)); S.dodge=Math.min(50,S.dodge||0); S.crit=Math.min(100,S.crit||0); S.price=Math.min(60,S.price||0);
    return {S,max,lv:c.lv,fam:c.fam,sets:c.sets}; };
  const chapOf=f=>Math.min(6,Math.ceil(f/N.chap)), isBoss=f=>f%N.chap===0;
  const newRun=(M,wp,seed)=>{ const m=metaOf(M); if(!WP[wp]) wp='sword';
    const R={v:1,rs:(seed>>>0)||1,floor:0,wp,wup:[],bag:new Array(N.W*N.H).fill(null),open:N.open0+m.slot,tray:[],gold:0,dice:1+m.dice,m,hp:0,
      phase:'path',opts:null,paths:null,room:null,kills:0,bosses:0,cells:0,seen:[],rev:0,done:0};
    R.hp=stats(R).max; R.paths=[{k:'fight'}]; R.opts=offer(R,3,0,1); R.phase='reward'; R.first=1; return R; };
  const owned=R=>{ const s=new Set(); for(const it of R.bag.concat(R.tray)) if(it&&it.t==='a') s.add(it.id); return s; };
  const rollItem=(R,up,forceT)=>{ const W=N.rar[Math.max(0,chapOf(Math.max(1,R.floor))-1)].slice(),L=(stats(R).S.luck||0); W[2]+=L*2+up*10; W[3]+=L+up*5; W[0]=Math.max(5,W[0]-L*3-up*15);
    const r=wpick(R,W)+1, isT=forceT||rnd(R)<.3;
    if(isT){ const L2=Object.values(T).filter(t=>t.r===r); const P=L2.length?L2:Object.values(T).filter(t=>t.r<=r); return {t:'t',id:pick(R,P).id}; }
    const own=owned(R); let P=Object.values(A).filter(a=>a.r===r&&!own.has(a.id)); if(!P.length) P=Object.values(A).filter(a=>!own.has(a.id)); if(!P.length) return {t:'t',id:pick(R,Object.values(T)).id};
    /* 가진 계열이 조금 더 잘 나온다(계열 덤을 노릴 수 있게) */
    const fam=calc(R.bag,R.open).fam; const W2=P.map(a=>1+(fam[a.f]?1.2:0)); return {t:'a',id:P[wpick(R,W2)].id}; };
  const offer=(R,n,up,noT)=>{ const L=[]; let g=0; while(L.length<n&&g++<60){ const it=rollItem(R,up||0,0); if(noT&&it.t==='t') continue; if(L.some(x=>x.t===it.t&&x.id===it.id)) continue; L.push(it); } return L; };
  const give=(R,it)=>{ if(R.tray.length>=N.tray) return false; R.tray.push({t:it.t,id:it.id}); if(it.t==='a'&&!R.seen.includes(it.id)) R.seen.push(it.id); return true; };
  const heal=(R,p)=>{ const mx=stats(R).max; R.hp=Math.min(mx,Math.round(R.hp+mx*p)); };
  const clampHp=R=>{ const mx=stats(R).max; if(R.hp>mx) R.hp=mx; };
  const mkPaths=R=>{ const f=R.floor+1; if(f>N.floors) return []; if(isBoss(f)) return [{k:'boss'}];
    const P=[{k:'fight'}],pre=isBoss(f+1),W={elite:f>2?24:0,chest:14,shop:pre?40:18,rest:pre?40:14,fight:30},K=Object.keys(W); const n=rnd(R)<.45?3:2;
    while(P.length<n){ const k=K[wpick(R,K.map(x=>W[x]))]; if(k!=='fight'&&P.some(p=>p.k===k)) continue; P.push({k}); if(P.filter(p=>p.k==='fight').length>1){ P.pop(); W.fight=0; } }
    for(let i=P.length-1;i>0;i--){ const j=Math.floor(rnd(R)*(i+1)); const t=P[i]; P[i]=P[j]; P[j]=t; } return P; };
  const PATHN={fight:['싸움','적 무리를 쓰러뜨리고 유물이나 석판 하나를 고른다'],elite:['정예','더 센 무리 · 보상이 좋고 석판이 꼭 나온다'],chest:['보물','싸우지 않고 하나를 고른다'],shop:['상인','금화로 유물 · 석판 · 물약 · 가방 칸을 산다'],rest:['쉼터','체력을 채우거나 가방 칸을 연다'],boss:['문지기','이 장의 끝 · 무기 갈래를 고른다']};
  /* 길을 고른다 → 그 층으로 내려간다 */
  const go=(R,i)=>{ const p=R.paths&&R.paths[i]; if(!p||R.phase!=='path') return false; if(R.tray.length>N.tray) return false; R.floor++; R.first=0; R.room={k:p.k,seed:Math.floor(rnd(R)*4294967296)};
    if(p.k==='fight'||p.k==='elite'||p.k==='boss') R.phase='fight';
    else if(p.k==='chest'){ R.opts=offer(R,3,1); R.phase='reward'; R.rk='chest'; }
    else if(p.k==='shop'){ R.shop=mkShop(R); R.phase='shop'; }
    else if(p.k==='rest'){ R.phase='rest'; }
    return true; };
  const priceOf=(R,it)=>{ const S=stats(R).S,base=it.k==='potion'?N.price.potion:it.k==='dice'?N.price.dice:it.k==='cell'?N.price.cell+N.price.cellUp*(R.cells||0):N.price[it.t][item(it).r]; return Math.max(1,Math.round(base*(1-(S.price||0)/100))); };
  const mkShop=R=>{ const L=offer(R,4,0).concat([rollItem(R,1,1)]).map(it=>({t:it.t,id:it.id})); L.push({k:'potion'},{k:'dice'}); if(R.open<ORDER.length) L.push({k:'cell'}); return L; };
  const buy=(R,i)=>{ const it=R.shop&&R.shop[i]; if(!it||it.sold||R.phase!=='shop') return '없는 물건';
    const p=priceOf(R,it); if(R.gold<p) return '금화가 모자라다';
    if(it.k==='potion'){ if(R.hp>=stats(R).max) return '체력이 가득하다'; heal(R,N.heal.potion); }
    else if(it.k==='dice') R.dice++; else if(it.k==='cell'){ if(R.open>=ORDER.length) return '더 열 칸이 없다'; R.open++; R.cells=(R.cells||0)+1; }
    else if(!give(R,it)) return '보관 칸이 가득하다 · 가방에 놓거나 판다';
    R.gold-=p; if(it.k!=='potion'&&it.k!=='dice'&&it.k!=='cell') it.sold=1; else if(it.k==='cell'&&R.open>=ORDER.length) it.sold=1; return ''; };
  const rest=(R,k)=>{ if(R.phase!=='rest') return false; if(k==='heal') heal(R,N.heal.rest); else if(k==='cell'){ if(R.open>=ORDER.length) return false; R.open+=1; } else if(k==='tablet'){ if(!give(R,rollItem(R,0,1))) return false; } else return false; return next(R); };
  const next=R=>{ if(R.floor>=N.floors){ R.phase='end'; R.done=1; return true; } R.paths=mkPaths(R); R.phase='path'; R.opts=null; R.shop=null; R.rk=''; return true; };
  /* 싸움이 끝났다: win이면 보상 단계로, 아니면 끝 */
  const fought=(R,o)=>{ if(R.phase!=='fight') return; R.kills+=o.kills|0; R.gold+=o.gold|0; R.rev=(R.rev|0)+(o.rev|0);
    if(!o.win){ R.hp=0; R.phase='end'; return; } R.hp=Math.max(1,Math.round(o.hp)); const k=R.room.k,S=stats(R).S;
    const g=Math.round((N.gold.room[0]+N.gold.room[1]*R.floor)*(k==='boss'?N.gold.boss:k==='elite'?N.gold.elite:1)*(1+(S.gold||0)/100)); R.gold+=g; R.lastGold=g+(o.gold|0);
    if(k==='boss'){ R.bosses++; heal(R,N.heal.boss); R.open=Math.min(ORDER.length,R.open+3); const tier=R.wup.length; if(tier<3){ R.phase='wup'; R.rk='boss'; return; } }
    R.opts=offer(R,3,k==='boss'?2:k==='elite'?1:0); if(k==='elite'&&!R.opts.some(x=>x.t==='t')) R.opts[2]=rollItem(R,1,1); R.rk=k; R.phase='reward'; };
  const wup=(R,i)=>{ if(R.phase!=='wup'||(i!==0&&i!==1)) return false; R.wup.push([R.wup.length,i]); R.opts=offer(R,3,2); R.phase='reward'; return true; };
  const take=(R,i)=>{ if(R.phase!=='reward'||!R.opts||!R.opts[i]) return '없다'; if(!give(R,R.opts[i])) return '보관 칸이 가득하다 · 먼저 가방에 놓거나 판다'; R.opts=null; if(R.first){ R.paths=[{k:'fight'}]; R.phase='path'; return ''; } next(R); return ''; };
  const skip=R=>{ if(R.phase!=='reward') return false; R.gold+=N.gold.skip; R.opts=null; if(R.first){ R.paths=[{k:'fight'}]; R.phase='path'; return true; } return next(R); };
  const reroll=R=>{ if(R.phase!=='reward'||R.dice<=0||!R.opts) return false; R.dice--; const k=R.rk; R.opts=offer(R,3,k==='boss'?2:k==='elite'||k==='chest'?1:0,R.first); return true; };
  const leave=R=>{ if(R.phase!=='shop') return false; return next(R); };
  /* 가방 옮기기: from · to = ['b',칸] 또는 ['t',보관 번호]. 서로 바꾼다 */
  const move=(R,from,to)=>{ const O=openSet(R.open); const get=p=>p[0]==='b'?R.bag[p[1]]:R.tray[p[1]]||null; const ok=p=>p[0]==='b'?O.has(p[1]):p[1]>=0&&p[1]<N.tray;
    if(!ok(from)||!ok(to)) return false; const a=get(from),b=get(to); if(!a) return false; if(from[0]===to[0]&&from[1]===to[1]) return false;
    const set=(p,v)=>{ if(p[0]==='b') R.bag[p[1]]=v||null; else { if(v) R.tray[p[1]]=v; else R.tray[p[1]]=null; } };
    set(to,a); set(from,b); R.tray=R.tray.filter(Boolean); clampHp(R); return true; };
  const sell=(R,p)=>{ const it=p[0]==='b'?R.bag[p[1]]:R.tray[p[1]]; if(!it) return 0; const g=N.sell[item(it).r]; if(p[0]==='b') R.bag[p[1]]=null; else R.tray.splice(p[1],1); R.gold+=g; clampHp(R); return g; };
  const payout=R=>{ const f=R.done?N.floors:Math.max(0,R.floor-1); return {floor:R.floor,stone:f*N.pay.stone[0]+R.bosses*N.pay.stone[1]+(R.done?N.pay.stone[2]:0),coin:f*N.pay.coin[0]+R.bosses*N.pay.coin[1]}; };
  /* 저장에서 읽은 판이 온전한가(깨졌으면 버린다) */
  const okRun=R=>{ try{ if(!R||typeof R!=='object'||R.v!==1||!WP[R.wp]||!Array.isArray(R.bag)||R.bag.length!==N.W*N.H||!Array.isArray(R.tray)) return false;
      for(const it of R.bag.concat(R.tray)) if(it&&!item(it)) return false; if(!Number.isFinite(R.hp)||!Number.isFinite(R.gold)||!Number.isFinite(R.floor)||R.floor<0||R.floor>N.floors) return false;
      if(!['path','fight','reward','shop','rest','wup','end'].includes(R.phase)) return false; if(!Array.isArray(R.wup)||R.wup.some(u=>!WP[R.wp].up[u[0]]||!WP[R.wp].up[u[0]][u[1]])) return false;
      if(R.opts&&(!Array.isArray(R.opts)||R.opts.some(it=>!item(it)))) return false; if(R.shop&&(!Array.isArray(R.shop)||R.shop.some(it=>!it||(!it.k&&!item(it))))) return false;
      stats(R); return true; }catch(e){ return false; } };
  return {N,FAM,RAR,ST,A,T,SET,WP,ORDER,PATHN,rnd,pick,openSet,item,reach,calc,stats,fmt,descA,descT,descSet,valOf,metaOf,chapOf,isBoss,newRun,offer,give,go,priceOf,buy,rest,next,fought,wup,take,skip,reroll,leave,move,sell,payout,okRun,heal};
})();
if(typeof module!=='undefined') module.exports=NK;
