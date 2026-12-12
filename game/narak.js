/* 떨어지는 나락(4.1.0) 자료와 셈: 유물 300 · 석판 41 · 계열 12(세트 효과 2/4/6/8/10/12) · 무기 여덟과 강화(특성 · 제련 트리) · 가방 셈 · 한 판의 흐름(경로 · 보상 · 상점 · 휴식처).
   일곱 구역 × 다섯 층 = 35층. 화면과 떨어진 순수 계산이라 node로도 돈다(tools/narak_check.js). 싸움은 game/narak-sim.js, 화면은 ui/screens/narak.js.
   밸런스는 이 파일의 표만 고친다: 유물 NK.A · 석판 NK.T · 세트 NK.SET · 무기 NK.WP · 구역 NK.ZONE · 수치 NK.N.
   세계관 글(구역 · 계열 · 무기 · 유물의 한 줄)은 초안이며, 이미 세계관에 적힌 낱말만 빌렸다.
   난수는 판마다의 씨앗(R.rs)으로 돌린다(싸움 셈의 Math.random과 섞이지 않는다). */
const NK=(()=>{ 'use strict';
  const N={ W:6,H:7,open0:24,bossCell:2,tray:4,floors:35,chap:5,zones:7,lvMax:5,awk:25,
    hp:100,heal:{boss:.3,rest:.4,potion:.3},pot:{max:3,start:1},
    depth:{max:5,hp:[0,25,50,80,115,155],dmg:[0,12,24,38,54,72],stone:[0,30,60,95,135,180],elite:3},   /* 심도: 단계별 적 체력% · 적 피해% · 나락석% · 3단계부터는 일반 방의 마지막 웨이브에도 엘리트가 나온다. 완주하면 다음 단계가 열린다 */
    lv:{base:45,step:45,heal:.05,up:1},   /* 레벨: 다음 레벨까지 경험치 = 45 + 45 × (레벨 - 1) · 오르면 유물 · 석판 셋 가운데 하나(등급 덤 1) · 고르면 체력 5% 회복 */
    mx:[0,4,4,3,3],band:[0,[60,120],[130,200],[220,310],[390,570]],bandT:[0,[20,20],[25,50],[60,85],[90,130]],   /* 유물 최대 레벨: 등급마다의 기본값(유물 줄에 「등급/최대」로 적힌 것은 그 값). v.0.0.5에서 절반으로 줄이고 레벨당 값을 두 배로 올렸다 · 최대 레벨에 닿으면 각성: 효과 +awk%(개수 능력치 · 깎는 값 · 최대 레벨 1은 빼고) */
    altar:{n:2,from:3,w:13},   /* 강화 제단: 한 번 들르면 유물 둘의 레벨을 +1(석판 없이도 남는다) · 3층부터 나온다 */
    dash:{n:2,re:1.4},   /* 대시: 기본 2회 · 한 칸이 다시 차는 데 1.4초(대시 쿨타임 감소가 줄인다) */
    combo:{per:.4,max:20,t:2.5},   /* 콤보: 한 대마다 피해 +0.4%(최대 +20%) · 2.5초 동안 못 치거나 맞으면 끊긴다 */
    affix:{from:8,swift:35,tough:40,regen:2,volatile:[2.2,.9,26]},   /* 엘리트 특성: 8층부터(심도 1부터는 처음부터) · 신속 속도% · 강인 체력% · 재생 초당% · 폭발 [반경, 예고, 피해] */
    price:{a:[0,30,55,90,140],t:[0,36,66,108,168],potion:40,dice:35,cell:60,cellUp:20,ench:70,enchUp:35,heal:45,reroll:20,rerollUp:15,sale:30},sell:[0,8,14,22,35],
    gold:{room:[14,3],elite:2,boss:4,skip:20},
    rar:[[70,25,5,0],[55,32,11,2],[42,36,17,5],[30,38,23,9],[20,36,30,14],[12,32,34,22],[8,28,36,28]],   /* 구역마다 등급 확률(일반 · 희귀 · 영웅 · 전설) */
    meta:{hp:[10,10,6],atk:[3,10,8],dice:[1,3,15],slot:[1,4,20],gold:[10,5,10]},   /* [한 단계 값, 최대 단계, 값(나락석 × 단계)] */
    mile:[[5,'pot',1],[12,'slot',2],[20,'popt',1],[28,'hp',20]],   /* 영구 강화를 모두 합쳐 이만큼 올리면: 시작 물약 +1 · 시작 가방 +2칸 · 계약 선택지 +1 · 최대 체력 +20 */
    wpCost:{sword:0,dagger:15,spear:25,staff:35,bow:45,hammer:55,scythe:70,fist:85},
    forge:{at:[3,8,13],dmg:[10,15,20]},   /* 제련(v.0.0.4): 3 · 8 · 13층을 지나면 모루가 나온다(구역 1 · 2 · 3에 한 번씩 · 값 없음) · 단계마다 기본 공격 피해 +10 · 15 · 20% */
    pay:{stone:[1,5,30],coin:[30,200]} };   /* 나락석: 층 × 1 + 보스 × 5 + 끝까지 30 · 코인: 층 × 30 + 보스 × 200 */
  /* 구역: [이름, 들어설 때 한 줄, 보스] */
  const ZONE=[['소모라의 밑바닥','죄악의 도시는 버릴 것을 전부 아래로 흘려보냈다. 나락은 거기서 시작된다.','밑바닥의 왕초'],
    ['으스러진 뿌리','마신의 손에 으스러진 세계수의 뿌리가 여기까지 뻗어 있다. 아직 숨이 남아 있다.','뿌리를 갉는 것'],
    ['가라앉은 신전','파도 아래로 가라앉은 옛 신전. 귀를 기울이면 파도 부서지는 소리가 들린다.','물에 잠긴 사제'],
    ['아룡의 무덤','기사를 태우고 하늘을 날던 용들이 마지막에 내려앉은 곳.','뼈만 남은 아룡'],
    ['명계의 문턱','명왕이 다스리는 땅의 바로 바깥. 푸른 안광이 어둠 속에서 발소리를 센다.','문턱의 사신'],
    ['별이 진 자리','하늘에 올랐다가 떨어진 것들이 쌓인 곳. 별은 아직 식지 않았다.','추락한 성좌'],
    ['이계의 틈','심연과 광기가 이 아래에서 새어 나온다. 가장 먼저 건너온 것들이 기다리고 있다.','이계의 첨병']];
  /* 계열: [이름, 색, 무늬, 한 줄] */
  const FAM={fire:['화염','#ff8a5c','✦','한번 붙은 불은 태울 것이 남아 있는 한 꺼지지 않는다.'],frost:['냉기','#8fd8ff','❄','얼어붙은 것은 느려지고, 느려진 것은 부서진다.'],
    bolt:['번개','#ffe46b','ϟ','벼락은 한 곳에 떨어지지 않는다. 옆으로, 또 옆으로 번진다.'],venom:['맹독','#9be36a','☠','서두를 것 없다. 독은 기다릴 줄 안다.'],
    blade:['칼날','#e8ecff','⚔','천 번을 휘두른 자에게만 천 하고도 한 번째 검이 주어진다.'],guard:['수호','#9fb4ff','◆','버티는 한 벽은 벽이다.'],
    life:['생명','#ff8fa3','♥','세계수는 으스러지는 순간까지 생명들의 안녕을 빌었다.'],swift:['신속','#7ff0d0','»','먼저 움직인 자가 먼저 벤다.'],
    greed:['황금','#e3c377','◎','소모라의 금화는 주인이 매일 바뀐다.'],abyss:['심연','#c79bff','☾','잃을수록 채워진다. 계약은 그렇게 적혀 있었다.'],
    star:['성좌','#fff3a8','★','사람과 신령이 하늘에 오른 것. 떨어진 뒤에도 빛은 남는다.'],dragon:['용','#ff6f6f','▲','진룡 아래 사룡, 그 아래 아룡. 비늘 하나에도 무게가 있다.']};
  const RAR=['','일반','희귀','영웅','전설'];
  /* 능력치: [이름, 단위, 소수 자리] */
  const ST={atk:['공격력','%'],aspd:['공격 속도','%'],crit:['치명타 확률','%'],critd:['치명타 피해','%'],hp:['최대 체력',''],hpp:['최대 체력','%'],def:['받는 피해 감소','%'],
    regen:['초당 체력 회복','',1],ls:['흡혈','%',1],mv:['이동 속도','%'],dashcd:['대시 쿨타임 감소','%'],dashn:['대시 횟수','회'],area:['공격 범위','%'],range:['사거리(쏘는 무기만)','%'],proj:['투사체','개'],pierce:['관통','회'],
    burn:['초당 화상 피해(공격력 비례)','%'],burnd:['화상 상태의 적에게 주는 피해','%'],chill:['적중 시 둔화(적이 느려진다)','%'],slowd:['둔화 상태의 적에게 주는 피해','%'],chain:['연쇄 번개 확률','%'],chaind:['연쇄 번개 피해','%'],
    poison:['초당 중독 피해(중첩당 · 공격력 비례)','%'],toxd:['중독 상태의 적에게 주는 피해','%'],orbit:['회전 칼날','개'],orbd:['회전 칼날 피해','%'],bolt:['낙뢰 피해(3초마다 · 공격력 비례)','%'],
    nova:['냉기 폭발 피해(5초마다 내 주변, 공격력 비례)','%'],aura:['화염 오라 피해(내 주변에 초당, 공격력 비례)','%'],thorns:['피격 시 반사 피해(공격력 비례, 탄환 제외)','%'],shield:['전투 시작 시 보호막',''],killheal:['처치 시 체력 회복','',1],
    dodge:['회피 확률','%'],exec:['처형 기준 체력(이하인 적 즉사, 보스 제외)','%'],boom:['처치 시 폭발 피해(기본 공격 피해 비례)','%'],echo:['추가 타격 확률(60% 피해로 한 번 더)','%'],gold:['골드 획득','%'],luck:['행운(높은 등급 확률)','',1],
    price:['상점 할인','%'],skillcd:['스킬 쿨타임 감소','%'],skilld:['스킬 피해','%'],dashd:['대시로 스친 적에게 주는 피해(기본 공격 피해 비례)','%'],lowatk:['잃은 체력 비례 공격력(최대)','%'],
    fullatk:['체력이 가득할 때 공격력','%'],elite:['엘리트 · 보스에게 주는 피해','%'],goldatk:['가진 골드 100당 공격력(최대 60%)','%',1],revive:['부활(한 판에)','회'],
    burnx:['화상 피해 증가','%'],poisonx:['중독 피해 증가','%'],chainn:['연쇄 번개 대상','명'],spread:['중독된 적 처치 시 독 전이',''],dashhaste:['대시 후 2초간 공격 속도','%'],shieldatk:['보호막이 있는 동안 공격력','%'],novacd:['냉기 폭발 쿨타임 감소','%'],boltcd:['낙뢰 쿨타임 감소','%']};
  const A={},T={};
  /* 고유 유물(5.0.0): 전설 · 자리 조건 유물 · 아래 능력치가 든 유물. 같은 것을 여럿 놓아도 레벨이 가장 높은 하나만 적용된다 */
  const UK={revive:1,dashn:1,proj:1,pierce:1,chainn:1,exec:1,spread:1,orbit:1};
  /* 자리 조건이 붙은 유물(4.7.0): 조건이 맞지 않으면 「비활성」이 된다(수치가 그만큼 높다) */
  const ACOND={top:'맨 윗줄에 놓아야 발동한다',bottom:'열린 칸의 맨 아랫줄에 놓아야 발동한다',edge:'맨 왼쪽이나 맨 오른쪽 세로줄에 놓아야 발동한다',inner:'가장자리가 아닌 안쪽 칸에 놓아야 발동한다',corner:'열린 가방의 네 귀퉁이 중 한 곳에 놓아야 발동한다',lone:'상하좌우에 다른 유물이 없어야 발동한다'};
  /* 유물 한 줄: 번호|이름|등급|능력치:1레벨:레벨당|서사 한 줄(없어도 된다) */
  /* 등급의 성능(v.0.0.7): 능력치마다의 무게 PW로 유물의 위력(1레벨 수치 합)을 재고, 등급마다 위력 구간 N.band가 겹치지 않는다. 석판의 위력은 올리는 레벨의 합(조건이 붙으면 덜 친다) */
  const PW={burn:30,atk:10,burnd:18,aura:22,area:6,boom:30,aspd:4,skilld:20,def:4,mv:5,elite:10,fullatk:15,crit:5,revive:1,chill:8,slowd:20,nova:70,regen:1,dodge:3,shield:30,novacd:15,chain:10,chaind:20,bolt:120,boltcd:10,echo:8,chainn:2,poison:8,toxd:20,poisonx:15,ls:2,exec:5,killheal:1.5,spread:1,critd:22,orbit:2,orbd:30,thorns:50,hp:25,shieldatk:6,hpp:8,lowatk:16,dashcd:8,dashd:80,skillcd:10,dashn:1,dashhaste:30,gold:20,luck:1,price:7,goldatk:1.5,range:6,proj:1,pierce:2};
  const power=a=>{ let b=0; for(const k in a.e) b+=a.e[k][0]/(PW[k]||10); return Math.round(b*100); };
  const powerT=t=>{ let p=0; for(const c of t.c) p+=c[2]>0?c[2]:c[2]/2; p+=(t.row|0)*5+(t.col|0)*6+(t.top|0)*6; return Math.round(p*(t.fam||t.cond==='corner'||t.cond==='alone'?.5:t.cond?.75:1)*10); };
  const pA=(fam,s)=>{ for(const ln of s.trim().split('\n')){ const [id,nm,r0,e,lore,cond]=ln.trim().split('|'),[r,mx0]=r0.split('/'); const ef={}; for(const x of e.split(',')){ const [k,b,p]=x.split(':'); ef[k]=[+b,+p]; if(!ST[k]) throw new Error('모르는 능력치 '+k); } A[id]={id,n:nm,f:fam,r:+r,mx:Math.max(1,Math.min(N.lvMax,+mx0||N.mx[+r])),e:ef,lore:lore||'',cond:cond||'',u:(+r===4||!!cond||Object.keys(ef).some(k=>UK[k]))?1:0}; if(cond&&!ACOND[cond]) throw new Error('모르는 자리 조건 '+cond); } };
  pA('fire',`f1|잔불 조각|1|burn:23:23
f2|그을린 부싯돌|1|atk:6:6,burn:8:8
f3|숯 목걸이|1|burnd:14:14
f4|불씨 주머니|1|aura:17:17
f5|재 묻은 장갑|1|atk:8:8
f6|화덕의 심장|2|burn:27:27,area:5:5
f7|용암 구슬|2|boom:44:44
f8|불꽃 고리|2|aura:32:31
f9|타오르는 깃털|2|burnd:15:13,aspd:4:3
f10|화염의 문장|3|burn:45:40,boom:25:20
f11|태양의 파편|3|atk:14:14,aura:30:30
f12|꺼지지 않는 불꽃|4|burn:60:60,burnd:25:24,boom:40:30|태울 것이 없어도 탄다. 누가 처음 붙였는지는 아무도 모른다.
f13|식은 화산의 심지|2|burn:24:24,burnd:12:12
f14|마탑의 화염식|3|burn:44:40,skilld:19:20|마법의 진리를 파헤치던 자들이 불에 대해 적어 둔 것. 절반은 타서 없다.
f15|불쏘시개|1/4|burn:12:12,aspd:3:3
f16|달군 쇠못|1/4|atk:5:5,burnd:6:6
f17|화로 재|1/3|aura:8:8,def:2:2
f18|불티 망토|2/3|aura:18:18,mv:4:4
f19|녹은 쇳물|2/3|burn:27:27,boom:17:18
f20|터지는 숯|2/3|boom:44:44
f21|불길의 인장|3/3|burnd:25:24,elite:10:10
f22|잿더미의 왕관|4/2|burn:50:50,aura:40:36,fullatk:15:12
f23|가마 밑불|2/3|burn:31:28,aura:17:16||bottom
f24|부지깽이|1/4|burn:16:16,crit:2:2
f25|꺼진 줄 알았던 불씨|4/2|revive:1:0,burn:48:48,aura:36:28`);
  pA('frost',`r1|서릿발 조각|1|chill:8:7
r2|얼음 송곳|1|slowd:15:15
r3|눈꽃 장식|1|nova:53:53
r4|차가운 숨결|1|chill:4:4,def:2:2
r5|성에 낀 방울|1|chill:6:6
r6|빙하의 핵|2|nova:103:103
r7|겨울 외투|2|def:4:4,chill:6:4
r8|얼어붙은 눈물|2|slowd:29:29
r9|북풍의 뿔피리|2|chill:9:7,area:4:4
r10|만년설의 왕관|3|nova:110:110,slowd:17:18
r11|만년빙 조각|3|atk:11:11,chill:14:9
r12|끝나지 않는 겨울|4|nova:134:125,chill:18:11,slowd:22:18|봄을 기다리던 사람들은 결국 기다리는 법을 잊었다.
r13|얼어붙은 종|2|nova:55:56,chill:6:6
r14|녹지 않는 고드름|3|slowd:25:23,crit:6:6
r15|언 물방울|1/4|chill:5:5,regen:0.3:0.3
r16|서리 낀 장갑|1/4|atk:5:5,slowd:6:6
r17|눈 뭉치|1/3|nova:30:30,area:3:3
r18|얼음 거울|2/3|dodge:3:3,chill:6:5
r19|살얼음 방패|2/3|shield:20:20,chill:8:6
r20|눈보라 병|2/3|nova:70:70,novacd:7:7
r21|서리 문장|3/3|slowd:24:22,elite:12:12
r22|한겨울의 숨|4/2|nova:130:120,novacd:15:10,def:8:6
r23|처마 고드름|2/3|chill:10:8,slowd:12:11||top
r24|성에 낀 유리|1/4|chill:6:4,def:1:1
r25|만년설의 심장|4/2|nova:134:107,chill:18:11,slowd:22:20`);
  pA('bolt',`b1|정전기 털뭉치|1|chain:8:8
b2|구리 바늘|1|chaind:15:16
b3|번쩍이는 돌|1|bolt:91:91
b4|천둥 방울|1|aspd:4:4
b5|축전 구슬|1|chain:3:4,aspd:3:3
b6|뇌운 조각|2|bolt:177:177
b7|번개 사슬|2|chain:14:12,chaind:10:10
b8|피뢰침|2|crit:5:5,chaind:15:16
b9|폭풍의 눈|2|aspd:7:7
b10|벼락 박힌 못|3|bolt:155:155,chain:11:11
b11|벼락 맞은 심장|3|chaind:27:23,aspd:6:6
b12|하늘을 가르는 창|4|bolt:220:200,chain:20:16,chaind:30:24|던진 자리에서 하늘 끝까지, 벼락이 창보다 먼저 닿는다.
b13|폭풍의 깃털|2|chain:10:10,mv:4:4|폭풍 한가운데서 뽑아 온 깃털.
b14|벼락 맞은 창날|3|bolt:138:138,crit:6:6
b15|찌릿한 조약돌|1/4|chain:6:6,crit:2:2
b16|구리 반지|1/4|aspd:3:3,chaind:6:6
b17|번개 무늬 천|1/3|bolt:40:40,mv:2:2
b18|먹구름 병|2/3|bolt:87:87,boltcd:7:7
b19|갈라진 피뢰침|2/3|chain:10:10,echo:4:4
b20|감전 장갑|2/3|chaind:20:20,atk:6:6
b21|뇌성의 북|3/3|bolt:144:132,boltcd:12:10
b22|마른하늘의 벼락|4/2|chain:21:17,chainn:1:0,bolt:190:166
b23|지붕 위 벼락받이|3/3|bolt:150:120,boltcd:12:10||top
b24|감긴 구리선|1/4|chain:5:4,aspd:2:2
b25|뇌운의 눈|4/2|chainn:2:0,chain:20:16,chaind:40:36`);
  pA('venom',`v1|독샘|1|poison:6:6
v2|썩은 이빨|1|poison:4:4,atk:4:4
v3|독버섯 포자|1|toxd:15:15
v4|뱀 허물|1|dodge:3:3
v5|늪의 진흙|1|poison:5:5,chill:4:4
v6|맹독 주머니|2|poison:12:12
v7|전갈 꼬리|2|poison:7:6,crit:4:4
v8|역병 향로|2|poisonx:15:16,poison:6:6
v9|거미줄 망토|2|toxd:29:29
v10|늪뱀의 송곳니|3|poison:14:14,echo:8:8
v11|부패의 성배|3|toxd:27:26,ls:2:2
v12|만독의 근원|4|poison:22:20,toxd:30:24,exec:4:2|모든 독은 여기서 한 방울씩 덜어 간 것이다.
v13|수해의 덩굴|2|poison:8:8,chill:6:6|한번 감긴 것은 풀려난 적이 없다.
v14|소모라의 독주|3|poison:13:13,toxd:16:17|뒷골목에서는 술잔을 남에게 맡기지 않는다.
v15|쓴 뿌리|1/4|poison:4:4,regen:0.3:0.3
v16|녹슨 바늘|1/4|poison:4:4,aspd:2:2
v17|독 안개 병|1/3|toxd:8:8,area:3:3
v18|썩은 붕대|2/3|poison:8:8,ls:1:1
v19|두꺼비 기름|2/3|poisonx:12:12,dodge:3:3
v20|독침 통|2/3|poison:9:8,echo:5:5
v21|역병 의사의 가면|3/3|toxd:22:20,def:5:4
v22|마르지 않는 독|4/2|poison:18:16,poisonx:30:24,killheal:1.5:1
v23|구석의 독버섯|2/3|poison:9:8,toxd:13:12||corner
v24|말린 독버섯|1/4|poison:6:6,ls:0.5:0.4
v25|역병이 피는 향로|4/2|spread:1:0,poison:16:14,toxd:25:20`);
  pA('blade',`k1|숫돌|1|atk:8:8
k2|날 선 파편|1|crit:4:4
k3|무딘 단도|1|critd:17:18
k4|가죽 손잡이|1|aspd:4:4
k5|쇠 징|1|atk:5:5,crit:2:2
k6|잘 벼린 날|2|atk:14:14
k7|암살자의 표식|2|crit:7:7
k8|처형인의 도끼날|2|critd:32:32
k9|회전하는 검|2/2|orbit:1:1,orbd:29:29
k10|검무의 고리|3/2|orbit:2:1,orbd:42:42
k11|피 묻은 깃발|3|atk:18:18,echo:8:8
k12|천 개의 칼날|4/2|orbit:3:2,crit:10:8,critd:40:30|멈추지 않는 자의 검 끝에는 언제나 바람이 먼저 닿는다.
k13|천검문의 숫돌|3|atk:14:14,crit:6:6|모든 검수가 선망하는 명가에서는 검보다 숫돌을 먼저 쥐여 준다.
k14|이름 없는 검의 조각|2|critd:20:20,aspd:4:4|이름은 얻지 못했어도 벤 것의 수는 뒤지지 않는다.
k15|이 빠진 칼|1/4|atk:6:6,echo:3:3
k16|칼집 끈|1/4|aspd:3:3,crit:1:1
k17|부러진 창날|1/3|critd:12:12,elite:5:5
k18|쌍날 도끼|2/3|atk:9:9,area:5:5
k19|맴도는 단검|2/2|orbit:1:0.68,orbd:29:39
k20|결투자의 장갑|2/3|crit:6:6,fullatk:8:8
k21|피 고랑|3/3|critd:34:32,ls:1.5:1.5
k22|검의 무덤|4/2|atk:24:20,echo:14:12,orbit:1:0.68
k23|칼집 끝 장식|2/3|crit:5:4,critd:16:13||edge
k24|거친 숫돌|1/4|atk:5:5,crit:3:3
k25|천 번 벼린 날|4/2|orbit:2:1,orbd:40:36,critd:40:32`);
  pA('guard',`g1|나무 방패|1|shield:23:24
g2|가시 박힌 판금|1|thorns:40:40
g3|쇠 미늘|1|def:4:4
g4|두꺼운 가죽|1|hp:20:20
g5|방패 끈|1|shield:10:10,def:2:2
g6|강철 흉갑|2|def:7:7
g7|가시 갑옷|2|thorns:62:62,def:2:2
g8|수호의 부적|2|shield:44:44
g9|성벽 조각|2|hp:30:31,def:3:3
g10|불굴의 문장|3|def:8:7,shield:25:25
g11|반격의 거울|3|thorns:114:107,crit:3:3
g12|무너지지 않는 성벽|4|def:10:7,shield:42:35,hp:35:28|움직이지 않는 것은 무너지지 않는다.
g13|철혈 기사의 투구|3|def:6:6,hp:32:32|옛 기사단의 이름을 걸고 쓰던 투구. 사자의 용맹, 올빼미의 지혜, 기사의 심장.
g14|별철 조각|2|shield:25:24,thorns:40:40|시련의 별이 든 방패와 같은 쇠.
g15|낡은 투구|1/4|hp:15:16,def:2:2
g16|덧댄 가죽|1/4|shield:12:12,hp:10:10
g17|가시 팔찌|1/3|thorns:30:30,atk:3:3
g18|버팀목|2/3|def:5:5,regen:0.5:0.5
g19|방패 징|2/3|shield:22:22,shieldatk:6:6
g20|쇠사슬 갑옷|2/3|def:4:4,thorns:37:37
g21|파수꾼의 등불|3/3|shield:35:32,dodge:4:4
g22|마지막 보루|4/2|def:12:10,revive:1:0,shield:40:40
g23|주춧돌|3/3|def:7:5,shield:31:27||bottom
g24|기운 방패끈|1/4|def:2:2,hp:12:12
g25|무너지지 않는 벽|4/2|def:8:6,thorns:115:104,shield:29:50`);
  pA('life',`l1|말린 약초|1|regen:1:1
l2|붉은 열매|1|hp:25:24
l3|작은 성배|1|ls:1.5:1.6
l4|낡은 붕대|1|killheal:1:1
l5|이슬 병|1|hp:15:16,regen:0.3:0.4
l6|세계수의 잎|2|regen:1.5:1.5|으스러진 나무에서 떨어진 잎. 아직 푸르다.
l7|거인의 심장|2|hp:46:46
l8|흡혈 송곳니|2|ls:3:3
l9|수확의 낫|2|killheal:2:2,atk:5:5
l10|생명의 샘|3|regen:2:2,hpp:8:8
l11|붉은 달|3|ls:4:4,lowatk:15:16
l12|꺼지지 않는 깃털|4/2|revive:1:0,hpp:15:12,regen:1.5:1.6|멈춘 심장이 다시 뛴다. 단 한 번, 그 한 번이 전부를 뒤집는다.
l13|세계수의 수액|3|regen:1.6:1.6,killheal:1.5:1.6|위대한 나무는 마지막까지 품은 것을 놓지 않았다.
l14|알리샤르 한 방울|2|hpp:7:7,regen:0.5:0.5|재능을 여는 비약. 한 방울로는 기운만 조금 돋는다.
l15|마른 빵|1/4|hp:18:18
l16|박하 잎|1/4|regen:0.5:0.5,mv:2:2
l17|작은 심장|1/3|hpp:3:3,killheal:0.5:0.5
l18|따뜻한 수프|2/3|hp:30:30,regen:0.6:0.6
l19|붉은 실|2/3|ls:2:2,hp:15:16
l20|새살 연고|2/3|regen:1:1,def:3:3
l21|두 번째 숨|3/3|killheal:2.5:2.5,hpp:7:7
l22|세계수의 씨앗|4/2|hpp:12:10,regen:2:1.6,fullatk:12:10
l23|뿌리 깊은 싹|2/3|hp:28:23,regen:0.5:0.5||bottom
l24|마른 열매|1/4|hp:20:19,killheal:0.5:0.5
l25|마르지 않는 옹이|4/2|revive:1:0,hpp:15:10,regen:2.5:2`);
  pA('swift',`s1|가벼운 신발|1|mv:5:5
s2|바람 깃털|1|dashcd:8:8
s3|감긴 태엽|1|aspd:4:4
s4|날랜 손목띠|1|aspd:3:3,mv:2:2
s5|잔상 가루|1|dodge:3:3
s6|질풍의 장화|2|mv:7:7,dashcd:4:4
s7|칼바람|2|dashd:118:118
s8|시계 톱니|2|skillcd:15:15
s9|쾌속의 고리|2|aspd:7:7
s10|그림자 걸음|3|dodge:6:5,dashd:69:69|벤 것은 그림자였고, 그림자가 베어 온 것은 진짜였다.
s11|멈춘 초침|3|skillcd:14:12,skilld:20:20
s12|반 박자 빠른 걸음|4|aspd:11:10,mv:7:6,dashcd:9:7|세상이 알아차리기 전에 이미 지나가 있다.
s13|하겔의 바람 매듭|2|mv:6:6,dodge:2:2|초원의 바람을 묶어 두었다는 매듭. 먼 길을 떠나는 이가 지닌다.
s14|빈 에스툼 병|3|aspd:9:8,dashcd:5:5|제국이 법으로 관리하는 각성제. 병에 남은 냄새만으로도 손이 빨라진다.
s15|닳은 밑창|1/4|mv:3:3,dodge:1:1
s16|휘파람|1/4|dashcd:4:4,aspd:2:2
s17|가벼운 망토|1/3|dodge:2:2,dashd:23:23
s18|바람개비|2/3|aspd:5:5,mv:3:3
s19|잔걸음 부적|2/1|dashn:1:2,dashcd:5:10
s20|미끄러운 기름|2/3|dashcd:10:10,dashd:50:50
s21|먼저 뽑은 칼|3/3|dashhaste:29:29,crit:7:7
s22|바람보다 앞선 발|4/2|dashn:1:1,mv:10:8,dodge:6:6
s23|바람길 깃발|2/3|aspd:5:4,mv:3:3||edge
s24|가벼운 신발끈|1/4|mv:3:2,aspd:2:2
s25|돌풍의 발걸음|4/2|dashn:1:1,dashd:155:129,dashhaste:39:24`);
  pA('greed',`d1|낡은 동전|1|gold:15:15
d2|네잎클로버|1/3|luck:1:1
d3|찢어진 지갑|1|gold:8:8,atk:4:4
d4|장물|1|elite:8:8
d5|깨진 주사위|1|luck:0.5:1,crit:2:2
d6|황금 저울|2|gold:29:27
d7|상인의 반지|2|price:10:10
d8|현상금 명부|2|elite:16:16
d9|행운의 토끼발|2|luck:1.5:1.5,dodge:1:1
d10|황금 송아지|3|gold:35:30,goldatk:1:1
d11|도박사의 패|3|crit:6:6,critd:17:17,luck:1:1|소모라의 도박장에서 지갑과 함께 털려 나온 패.
d12|왕의 금고|4|gold:50:40,goldatk:2:2,price:10:8|무한은 나누어도 무한이다. 그러니 욕심에도 끝이 없다.
d13|소모라의 위조 금화|2|gold:18:18,luck:1:1|죄악의 도시에서는 가짜도 돈 노릇을 한다.
d14|판테온의 헌금함|3|gold:30:26,price:6:6|전설들의 성소에 바쳐진 것. 누가 들고 내려왔는지는 묻지 않는다.
d15|구멍 난 주머니|1/4|gold:10:10,mv:2:2
d16|가짜 보석|1/4|price:4:4,luck:0.5:0.5
d17|전당표|1/3|gold:8:8,elite:5:5
d18|금박 단추|2/3|goldatk:1:1,gold:16:16
d19|흥정꾼의 혀|2/3|price:7:7,gold:10:10
d20|눈먼 돈|2/3|gold:20:20,crit:3:3
d21|금고 열쇠|3/3|luck:2:2,price:6:6
d22|소모라의 장부|4/2|gold:35:28,elite:18:14,luck:2:2
d23|금고 속 금괴|3/3|gold:40:32,goldatk:1.5:1||inner
d24|닳은 동전|1/4|gold:10:10,luck:0.5:0.5
d25|금화 더미|4/2|goldatk:2:1.2,gold:35:28,price:10:8`);
  pA('abyss',`a1|금 간 가면|1|atk:12:10,hp:-10:-10
a2|검은 눈물|1|lowatk:12:12
a3|속삭이는 뼈|1|exec:3:2
a4|저주받은 못|1|critd:33:30,def:-3:-2
a5|텅 빈 눈|1|lowatk:12:12
a6|나락의 파편|2|atk:20:18,hp:-15:-12
a7|굶주린 입|2|ls:2.5:2.4,lowatk:10:10|삼킨 것들이 살이 되고 뼈가 된다. 허기는 끝내 채워지지 않는다.
a8|사신의 낫자루|2|exec:5:3,atk:4:4
a9|금서|2/3|skilld:40:40,skillcd:-5:0
a10|무저갱의 심장|3|atk:39:33,def:-6:-4
a11|죽음의 시계|3|lowatk:30:28,exec:4:2
a12|끝없는 추락|4|atk:42:34,critd:42:34,hpp:-15:-6|바닥이 있다고 믿는 동안에만 떨어지는 것이 두렵다.
a13|첨병의 눈|3|exec:5:3,elite:15:16|이계에서 가장 먼저 건너온 것들은 강자를 먹잇감으로 본다.
a14|밤의 석류석 가루|2|lowatk:16:16,ls:1.5:1.6|밤의 석류석 왕관에서 떨어져 나온 가루. 명계의 빛이 어려 있다.
a15|갈라진 손톱|1/4|atk:13:11,def:-2:-2
a16|굶주림|1/4|ls:2:2,hp:-8:-8
a17|빈 맹세|1/3|lowatk:9:9,critd:8:8
a18|가라앉는 돌|2/3|atk:21:18,mv:-3:-2
a19|피로 쓴 글|2/3|skilld:39:39,hp:-12:-10
a20|밑 빠진 잔|2/3|ls:5:4,def:-4:-3
a21|되돌아오지 않는 메아리|3/3|lowatk:26:24,echo:6:6
a22|바닥 없는 바닥|4/2|atk:47:39,exec:5:3,hpp:-12:-6
a23|외딴 제단|3/3|atk:19:15,lowatk:16:13||lone
a24|깨진 거울 조각|1/4|atk:11:11,hpp:-3:-2
a25|끝없는 구덩이|4/2|exec:6:3,lowatk:35:28,ls:2:1.6`);
  pA('star',`c1|별가루|1|skilld:15:15
c2|금 간 망원경|1|range:5:5,crit:1:1
c3|점성술사의 분필|1|skillcd:8:8
c4|길잡이 별|1/3|luck:1:1
c5|빛바랜 성도|1|skilld:8:8,luck:0.5:1
c6|별을 가리키는 바늘|2|crit:5:5,range:5:5|바늘은 북쪽이 아니라 별을 가리킨다.
c7|유성 조각|2|skilld:30:28
c8|쌍둥이 별|2/2|proj:1:1,atk:4:4
c9|별빛 실타래|2|skillcd:9:8,aspd:4:4
c10|운명의 별 조각|3|luck:2:2,echo:8:8|끝내 움켜쥔 자는 잠시 다른 그릇이 된다.
c11|하늘에 오른 이름|3|skilld:35:30,crit:5:5
c12|식지 않은 별|3|skillcd:15:12,skilld:18:20
c13|성좌의 빈자리|4/2|skilld:50:40,skillcd:15:10,proj:1:1|누군가 떨어진 자리. 아직 아무도 채우지 못했다.
c14|떨어진 별의 심장|4|crit:9:7,echo:13:11,luck:2:2|하늘에서는 식었어도 손안에서는 여전히 뜨겁다.
c15|별 모양 조약돌|1/4|skilld:9:9,crit:2:2
c16|밤눈|1/4|range:4:4,luck:0.5:0.5
c17|깨진 렌즈|1/3|skillcd:4:4,range:4:4
c18|별자리 부채|2/3|skilld:18:18,area:4:4
c19|꿰뚫는 별빛|2/2|pierce:1:2,range:6:6
c20|새벽별|2/3|skillcd:9:9,fullatk:9:9
c21|겹쳐 뜬 별|3/2|proj:1:1,skilld:28:30
c22|밤하늘의 지도|4/2|skilld:40:36,skillcd:12:10,echo:10:8
c23|천장의 별자리|3/3|skilld:40:36,skillcd:9:7||top
c24|별가루 한 줌|1/4|skilld:10:10,crit:2:2
c25|식지 않은 유성|4/2|echo:17:13,skilld:46:37,skillcd:9:8`);
  pA('dragon',`n1|아룡의 비늘 조각|1|hp:15:15,def:2:2
n2|그을린 발톱|1|atk:7:7
n3|용의 숨결 자국|1|aura:17:17
n4|깨진 알껍데기|1|hp:22:22
n5|용기사의 안장 끈|1|elite:8:8
n6|아룡의 이빨 파편|2|atk:11:11,elite:7:7
n7|용골 갑주|2|hp:30:30,thorns:30:30
n8|식지 않는 비늘|2|aura:22:22,def:3:3
n9|포효가 밴 뿔|2|area:8:8,atk:5:5
n10|사룡의 눈|3|elite:21:20,crit:4:4
n11|용의 고동|3|fullatk:24:22,hpp:7:7|초원의 고동과 용의 고동이 한 가슴에서 함께 뛴다.
n12|용기사의 창끝|3|atk:16:16,area:8:8
n13|진룡의 역린|4|atk:22:17,elite:22:17,hpp:7:6|신성을 지닌 용의 비늘 가운데 단 하나, 거꾸로 난 것.
n14|하늘을 덮던 날개|4|area:14:11,aura:28:25,hp:42:35|날개가 접힌 뒤에야 사람들은 하늘이 그렇게 넓었다는 것을 알았다.
n15|비늘 가루|1/4|def:2:2,atk:4:4
n16|부러진 뿔|1/4|area:4:4,hp:8:8
n17|용의 그을음|1/3|aura:10:10,burn:10:10
n18|아룡의 힘줄|2/3|atk:9:9,aspd:4:4
n19|용기사의 박차|2/3|mv:5:5,elite:8:8
n20|불 뿜는 턱뼈|2/3|aura:18:18,area:6:6
n21|사룡의 발톱|3/3|atk:18:16,critd:18:18
n22|진룡의 심장|4/2|hpp:14:10,fullatk:20:16,elite:20:16
n23|용의 둥지알|3/3|atk:11:9,elite:12:10,hpp:4:3||inner
n24|닳은 발톱|1/4|atk:6:6,elite:5:5
n25|거꾸로 난 비늘|4/2|pierce:2:1,atk:23:18,elite:20:20`);
  /* 석판: c = [dx,dy,더하기] 목록(아래가 +y) · 특별한 꼴: row(같은 줄 모두) · col(같은 열 모두) · cond: top(맨 윗줄) · left(맨 왼쪽 열) · corner(판의 모서리) · alone(둘레에 다른 석판 없음) · fam(그 계열만) */
  const O4=[[0,-1],[1,0],[0,1],[-1,0]],D4=[[-1,-1],[1,-1],[1,1],[-1,1]],K8=[[1,-2],[2,-1],[2,1],[1,2],[-1,2],[-2,1],[-2,-1],[-1,-2]];
  const mk=(L,v)=>L.map(p=>[p[0],p[1],v]);
  const tb=(id,n,r,c,o)=>{ T[id]=Object.assign({id,n,r,c},o||{}); };
  tb('t1','가로 석판',1,[[-1,0,1],[1,0,1]]); tb('t2','세로 석판',1,[[0,-1,1],[0,1,1]]); tb('t3','십자 석판',2,mk(O4,1)); tb('t4','대각 석판',2,mk(D4,1));
  tb('t5','오른쪽 석판',1,[[1,0,2]]); tb('t6','왼쪽 석판',1,[[-1,0,2]]); tb('t7','위쪽 석판',1,[[0,-1,2]]); tb('t8','아래쪽 석판',1,[[0,1,2]]);
  tb('t9','연쇄 석판',2,[[1,0,2],[2,0,1]]); tb('t10','탑 석판',2,[[0,-1,2],[0,-2,1]]); tb('t11','포위 석판',3,mk(O4.concat(D4),1));
  tb('t12','대가의 석판',3,mk(O4,2).concat(mk(D4,-1))); tb('t13','집중의 석판',3,[[1,0,3],[0,-1,2],[0,1,2],[-1,0,-1]]); tb('t14','희생의 석판',3,[[0,-1,3],[1,0,2],[-1,0,2],[0,1,-1]]);
  tb('t15','지붕 석판',2,[],{row:1,cond:'top'}); tb('t16','기둥 석판',2,[],{col:1,cond:'left'}); tb('t17','모서리 석판',3,mk(O4.concat(D4),2),{cond:'corner'});
  tb('t18','고독의 석판',2,mk(O4,2),{cond:'alone'}); tb('t19','쐐기 석판',2,[[1,-1,2],[1,1,2]]); tb('t20','원거리 석판',2,[[-2,0,1],[2,0,1],[0,-2,1],[0,2,1]]);
  tb('t21','기사 석판',3,mk(K8,1)); tb('t22','가로줄 석판',4,[],{row:2}); tb('t23','세로줄 석판',4,[],{col:2});
  tb('t24','폭군의 석판',4,mk(O4,3).concat(mk(D4,-1))); tb('t25','왕관 석판',4,mk(O4.concat(D4),3),{cond:'alone'});
  { let i=26; for(const f of ['fire','frost','bolt','venom','blade','guard','life','swift','greed','abyss']){ tb('t'+i,FAM[f][0]+'의 석판',2,mk(O4,2),{fam:f}); i++; } }
  tb('t36','꺾쇠 석판',1,[[1,0,1],[0,1,1]]); tb('t37','계단 석판',1,[[1,-1,1],[-1,1,1]]);
  tb('t40','메아리 석판',3,[[0,1,2],[0,2,3],[0,3,1]]); tb('t41','성장의 석판',4,[],{cond:'bottom',top:2});
  tb('t38','성좌의 석판',2,mk(O4,2),{fam:'star'}); tb('t39','용의 석판',2,mk(O4,2),{fam:'dragon'});
  /* 세트 효과: 같은 계열 유물(발동 중인 것)이 2 · 4 · 6 · 8 · 10 · 12개일 때(v.0.0.6에서 10 · 12개 단계를 더했다) */
  const SET={fire:[[2,{burnx:40}],[4,{boom:80}],[6,{burnx:100,burn:30,aura:30}],[8,{aura:120,burnd:40}],[10,{burn:40,boom:60}],[12,{burnx:100,aura:100,atk:20}]],frost:[[2,{chill:20}],[4,{slowd:35}],[6,{nova:160,novacd:50}],[8,{slowd:50,chill:15,def:8}],[10,{nova:150,slowd:30}],[12,{slowd:60,nova:200,def:10}]],
    bolt:[[2,{chain:15}],[4,{chainn:2,chaind:20}],[6,{bolt:200,boltcd:50}],[8,{chain:30,chaind:80}],[10,{bolt:150,chainn:1}],[12,{chain:30,chaind:100,boltcd:20}]],venom:[[2,{poisonx:40}],[4,{spread:1,poison:5}],[6,{poisonx:100,poison:10}],[8,{toxd:50,poison:12}],[10,{poison:12,toxd:30}],[12,{poisonx:100,toxd:50,exec:6}]],
    blade:[[2,{crit:10}],[4,{critd:50}],[6,{echo:50,aspd:10}],[8,{crit:15,critd:80}],[10,{echo:30,aspd:15}],[12,{crit:20,critd:100}]],guard:[[2,{shield:30}],[4,{def:15}],[6,{shieldatk:40}],[8,{def:10,thorns:300,shield:40}],[10,{shield:60,shieldatk:30}],[12,{def:10,thorns:400,revive:1}]],
    life:[[2,{hp:50}],[4,{killheal:3,regen:1}],[6,{revive:1,hp:40}],[8,{hpp:30,regen:3}],[10,{hp:80,killheal:3}],[12,{hpp:30,regen:4,revive:1}]],swift:[[2,{mv:12}],[4,{dashcd:30}],[6,{dashhaste:60,dodge:5}],[8,{aspd:30,dashn:1}],[10,{mv:10,dashcd:20,dashd:150}],[12,{aspd:30,dashn:1,dodge:10}]],
    greed:[[2,{gold:30}],[4,{price:25}],[6,{goldatk:3}],[8,{gold:50,luck:4}],[10,{goldatk:2,gold:30}],[12,{luck:5,price:15,atk:25}]],abyss:[[2,{atk:20,hpp:-10}],[4,{lowatk:60}],[6,{exec:12,ls:2}],[8,{lowatk:70,ls:4}],[10,{atk:25,exec:6}],[12,{lowatk:80,ls:4}]],
    star:[[2,{skilld:30}],[4,{skillcd:25}],[6,{echo:30,crit:10,skilld:20}],[8,{skilld:80,skillcd:20}],[10,{skilld:60,echo:20}],[12,{skilld:100,skillcd:20,crit:10}]],dragon:[[2,{hp:50}],[4,{elite:40}],[6,{atk:35,area:20}],[8,{atk:30,elite:40}],[10,{hp:80,atk:20}],[12,{atk:40,elite:50,area:20}]]};
  /* 무기: 기본 공격과 스킬(sk = [이름, 설명, 쿨타임, 피해, 종류]). 강화는 셋으로 나뉜다.
     특성(up) = 2 · 4 · 6번째 보스 뒤에 셋 중 하나(1 · 3 · 5번째 보스는 유물 고르기를 한 번 더 준다) · 제련 = 모루에서 트리를 따라 세 번(FG) */
  const WP={sword:{n:'무명검',d:'넓게 휩쓰는 근접 무기',lore:'이름은 없어도 날은 서 있다.',dmg:22,cd:.45,range:1.6,arc:1.9,sk:['회전 베기','주변을 한 바퀴 벤다',7,60,'spin'],
      up:[[['넓은 날','공격 범위 +25%',{area:25}],['무거운 날','공격력 +20%',{atk:20}],['빠른 손놀림','공격 속도 +15%',{aspd:15}]],
          [['검기','휘두를 때마다 검기가 날아간다',{f_wave:1}],['연격','추가 타격 확률 +25%',{echo:25}],['받아치기','반사 피해 +120% · 받는 피해 -8%',{thorns:120,def:8}]],
          [['폭풍','스킬 피해 +80% · 스킬 쿨타임 -20%',{skilld:80,skillcd:20}],['처단','치명타 확률 +15% · 치명타 피해 +40%',{crit:15,critd:40}],['검무','회전 칼날 2개가 주변을 돈다 · 회전 칼날 피해 +30%',{orbit:2,orbd:30}]]]},
    dagger:{n:'뒷골목 쌍단검',d:'빠르고 짧은 근접 무기',lore:'소모라의 뒷골목에서는 칼이 말보다 빠르다.',dmg:11,cd:.2,range:1.2,arc:1.3,sk:['그림자 도약','가까운 적에게 뛰어들어 세 번 벤다',6,22,'leap'],
      up:[[['날랜 손','공격 속도 +20%',{aspd:20}],['독 바른 날','초당 중독 피해 +8%',{poison:8}],['가벼운 발','이동 속도 +12% · 대시 쿨타임 -15%',{mv:12,dashcd:15}]],
          [['급소','치명타 확률 +18%',{crit:18}],['수리검','공격이 수리검이 되어 날아간다',{f_shuri:1}],['피 맛','흡혈 +3%',{ls:3}]],
          [['잔상','대시 쿨타임 -30% · 대시로 스친 적에게 기본 공격 피해의 120% 피해',{dashcd:30,dashd:120}],['암살','스킬 피해 +100%',{skilld:100}],['마무리','체력이 8% 이하인 적을 처형한다(보스 제외)',{exec:8}]]]},
    spear:{n:'근위창',d:'좁고 길게 찌르는 근접 무기',lore:'제국의 기사들이 국경에 세워 두던 창.',dmg:26,cd:.5,range:2.6,arc:.6,sk:['돌파','앞으로 창격을 날려 모두 꿰뚫는다',7,70,'pierce'],
      up:[[['긴 자루','공격 범위 +20%',{area:20}],['날카로운 창끝','치명타 확률 +12%',{crit:12}],['단련된 팔','공격력 +18%',{atk:18}]],
          [['창격','찌를 때마다 충격파가 뻗어 나간다',{f_wave:1}],['연속 찌르기','공격 속도 +22%',{aspd:22}],['약점 간파','엘리트 · 보스에게 주는 피해 +30%',{elite:30}]],
          [['관통','스킬 피해 +90%',{skilld:90}],['철벽','받는 피해 -12% · 보호막 +40',{def:12,shield:40}],['뇌창','연쇄 번개 확률 +25% · 연쇄 번개 피해 +30%',{chain:25,chaind:30}]]]},
    staff:{n:'수정 지팡이',d:'작게 터지는 마력탄을 쏜다',lore:'마탑의 꼭대기에서 진리를 가리키던 것.',dmg:16,cd:.5,range:7,proj:9,splash:.7,sk:['유성','가장 가까운 적의 자리에 유성을 떨어뜨린다(잠시 뒤에 터진다)',9,90,'meteor'],
      up:[[['갈래탄','투사체 +1',{proj:1}],['대형 마력탄','공격 범위 +30%',{area:30}],['마력 집중','공격력 +18%',{atk:18}]],
          [['불의 각인','초당 화상 피해 +35%',{burn:35}],['얼음의 각인','적중 시 둔화 +20%',{chill:20}],['번개의 각인','연쇄 번개 확률 +25%',{chain:25}]],
          [['유성우','유성이 세 개 떨어진다',{f_meteor3:1}],['과부하','공격력 +30% · 공격 속도 +15%',{atk:30,aspd:15}],['마력 순환','스킬 쿨타임 -35%',{skillcd:35}]]]},
    bow:{n:'초원의 장궁',d:'멀리서 꿰뚫는 화살을 쏜다',lore:'하겔의 사냥꾼은 늑대보다 먼저 본다.',dmg:24,cd:.65,range:9,proj:14,pierce:1,sk:['화살비','부채꼴로 화살 열두 발을 쏜다',8,15,'volley'],
      up:[[['강궁','공격력 +20%',{atk:20}],['속사','공격 속도 +20%',{aspd:20}],['매의 눈','사거리 +25% · 치명타 확률 +6%',{range:25,crit:6}]],
          [['꿰뚫기','관통 +2',{pierce:2}],['쌍발','투사체 +1',{proj:1}],['독화살','초당 중독 피해 +10%',{poison:10}]],
          [['폭우','스킬 피해 +100%',{skilld:100}],['저격','치명타 확률 +20% · 사거리 +20%',{crit:20,range:20}],['사냥꾼의 직감','엘리트 · 보스에게 주는 피해 +35% · 회피 확률 +8%',{elite:35,dodge:8}]]]},
    hammer:{n:'별철 망치',d:'느리지만 내려찍은 자리를 통째로 부순다',lore:'시련의 별이 든 방패와 같은 쇠로 벼렸다.',dmg:40,cd:1,range:1.7,arc:1,slam:1.25,sk:['지진','주변을 내려찍어 걸어오던 적을 1.3초 멈춰 세운다(보스 제외)',9,80,'quake'],
      up:[[['묵직한 망치머리','공격력 +22%',{atk:22}],['넓은 충격','공격 범위 +30%',{area:30}],['단단한 몸','최대 체력 +50 · 받는 피해 -5%',{hp:50,def:5}]],
          [['여진','처치 시 폭발 피해 +60%',{boom:60}],['서리 망치','적중 시 둔화 +25%',{chill:25}],['반격','반사 피해 +150%',{thorns:150}]],
          [['지각 변동','스킬 피해 +100% · 스킬 쿨타임 -15%',{skilld:100,skillcd:15}],['분쇄','치명타 확률 +10% · 치명타 피해 +60%',{crit:10,critd:60}],['불굴','한 판에 한 번, 쓰러져도 체력 절반으로 부활한다',{revive:1}]]]},
    scythe:{n:'사신의 낫',d:'느리게, 그러나 아주 넓게 벤다',lore:'푸른 안광이 날에 비친다.',dmg:34,cd:.85,range:2.1,arc:3.6,sk:['수확','주변을 크게 베고 벤 적 하나마다 최대 체력의 2.5%를 회복한다(최대 20%)',8,65,'reap'],
      up:[[['긴 날','공격 범위 +25%',{area:25}],['날 선 낫','치명타 확률 +12%',{crit:12}],['굶주린 날','흡혈 +3%',{ls:3}]],
          [['처형','체력이 8% 이하인 적을 처형한다(보스 제외)',{exec:8}],['거두기','처치 시 체력 회복 +3',{killheal:3}],['역병','초당 중독 피해 +10%',{poison:10}]],
          [['대수확','스킬 피해 +90% · 스킬 쿨타임 -20%',{skilld:90,skillcd:20}],['죽음의 표식','잃은 체력만큼 공격력 증가(최대 +40%)',{lowatk:40}],['영혼 폭발','처치 시 폭발 피해 +80%',{boom:80}]]]},
    fist:{n:'굳은 주먹',d:'가장 빠르고 가장 짧은 무기',lore:'굳은살 위에 굳은살이 앉았다. 펴는 법은 잊은 지 오래다.',dmg:9,cd:.16,range:1.1,arc:1.6,sk:['난타','적에게 파고들어 여섯 번 친다',6,20,'flurry'],
      up:[[['빠른 주먹','공격 속도 +20%',{aspd:20}],['묵직한 주먹','공격력 +18%',{atk:18}],['발놀림','이동 속도 +12% · 회피 확률 +5%',{mv:12,dodge:5}]],
          [['연타','추가 타격 확률 +30%',{echo:30}],['급소','치명타 확률 +15%',{crit:15}],['기합','보호막 +40 · 받는 피해 -6%',{shield:40,def:6}]],
          [['폭풍 연타','스킬 피해 +100%',{skilld:100}],['흘려보내기','대시 쿨타임 -35% · 대시로 스친 적에게 기본 공격 피해의 150% 피해',{dashcd:35,dashd:150}],['투지','잃은 체력만큼 공격력 증가(최대 +45%)',{lowatk:45}]]]}};
  /* 계약(4.6.0): 내려가기 전에 셋 가운데 하나를 고른다(안 골라도 된다). 능력치는 판 내내 더해지고, dice · open · g0 · pot은 고를 때 한 번 준다 */
  const PACT={blade:['검의 계약','한 번 더 휘두른다. 그만큼만 바란다.',{aspd:20}],wall:['방벽의 계약','버티는 한 벽은 벽이다.',{hpp:30}],
    frenzy:['광기의 계약','더 세게 치고, 더 아프게 맞는다.',{atk:25,def:-15}],thunder:['벼락의 계약','번개가 옆으로, 또 옆으로 번진다.',{chain:15,bolt:60}],
    dice:['도박의 계약','주사위를 얻고 몸을 내준다.',{dice:5,hpp:-15}],shade:['그림자의 계약','보이지 않는 곳에서 벤다.',{crit:10,dodge:8}],
    hunt:['사냥의 계약','급소만 노린다.',{critd:40}],rime:['서리의 계약','얼어붙은 것은 느려진다.',{chill:15,mv:8}],
    ember:['불씨의 계약','태울 것이 남아 있는 한 꺼지지 않는다.',{burn:25,burnx:25}],bane:['독의 계약','서두를 것 없다.',{poison:8,poisonx:25}],
    gale:['질풍의 계약','먼저 움직인 자가 먼저 벤다.',{dashn:1,dashcd:15}],porter:['짐꾼의 계약','더 많이 지고, 덜 세게 친다.',{open:6,atk:-10}],
    star:['별의 계약','떨어진 뒤에도 빛은 남는다.',{skilld:40,skillcd:10}],gold:['황금의 계약','금화는 주인이 매일 바뀐다.',{gold:40,g0:60}],
    dragon:['용의 계약','큰 것을 잡는 법을 안다.',{elite:25}],flask:['약병의 계약','한 모금이 한 목숨이다.',{pot:2,regen:1}],
    glass:['유리의 계약','깨지기 전에 먼저 깬다.',{atk:40,hpp:-30}],miser:['구두쇠의 계약','싸게 사고, 적게 번다.',{price:25,gold:-20}],reaper:['낫의 계약','쓰러질 것은 미리 쓰러뜨린다.',{exec:6}],
    echo:['메아리의 계약','한 번 친 것은 한 번 더 울린다.',{echo:18}],thorn:['가시의 계약','때린 손이 더 아프다.',{thorns:150,def:5}],dance:['칼춤의 계약','칼날이 곁을 돈다.',{orbit:2}],
    seer:['점쟁이의 계약','좋은 것이 먼저 보인다.',{luck:4,dice:2}],cliff:['벼랑의 계약','물러설 곳이 없을 때 가장 세다.',{lowatk:45,hpp:-10}]};
  const PONCE={dice:'주사위',open:'가방 칸',g0:'시작 골드',pot:'물약'};
  const descPact=k=>{ const e=PACT[k][2]; return Object.keys(e).map(x=>PONCE[x]?PONCE[x]+' +'+e[x]:fmt(x,e[x])).join(' · '); };
  const pactPick=(R,i)=>{ if(R.phase!=='pact') return false; const k=i<0?null:R.popts&&R.popts[i]; if(i>=0&&!PACT[k]) return false;
    if(k){ const e=PACT[k][2]; R.pact=k; if(e.dice) R.dice+=e.dice; if(e.open) R.open=Math.min(ORDER.length,R.open+e.open); if(e.g0) R.gold+=e.g0; if(e.pot) R.pot=Math.min(N.pot.max,(R.pot|0)+e.pot); R.hp=stats(R).max; }
    R.popts=null; R.phase='reward'; return true; };
  /* 용어(4.6.0): [이름, 뜻, 관련 능력치…]. 화면은 유물 · 세트 · 계약 글에 나온 능력치로 이 표를 찾아 뜻을 함께 보여 준다 */
  const KW={burn:['화상','공격이 맞은 적에게 3초 동안 불이 붙어 매초 피해를 준다. 다시 맞히면 3초가 새로 시작된다. 피해는 내 공격력을 따른다.','burn','burnd','burnx'],
    aura:['화염 오라','내 주변 가까이에 있는 모든 적이 매초 피해를 입는다. 공격하지 않아도 계속 나간다.','aura'],
    boom:['처치 폭발','적을 처치하면 그 자리에서 터져 주변 적에게 피해를 준다. 폭발로 죽은 적도 다시 터진다.','boom'],
    chill:['둔화','공격이 맞은 적이 2.2초 동안 느려진다. 수치가 클수록 더 느려진다(최대 70%). 보스는 수치와 상관없이 이동만 25% 느려진다.','chill','slowd'],
    nova:['냉기 폭발','5초마다 내 주변으로 냉기가 터져 가까운 적 모두에게 피해를 준다.','nova','novacd'],
    chain:['연쇄 번개','공격이 맞을 때 확률로 번개가 가까운 다른 적에게 튄다. 처음에는 한 명에게 튀고 「연쇄 번개 대상」이 늘면 그만큼 더 이어진다. 피해는 무기 피해의 60%에서 시작한다.','chain','chaind','chainn'],
    bolt:['낙뢰','3초마다 적 하나의 머리 위로 벼락이 떨어진다. 내가 공격하지 않아도 떨어지며 피해는 내 공격력을 따른다.','bolt','boltcd'],
    poison:['중독','공격이 맞을 때마다 독이 한 겹씩 쌓인다(5겹까지). 겹마다 매초 피해를 주므로 빨리 여러 번 치는 무기와 잘 맞는다.','poison','toxd','poisonx','spread'],
    orbit:['회전 칼날','내 둘레를 도는 칼날이 닿는 적을 벤다. 개수가 늘수록 빈틈이 줄어든다.','orbit','orbd'],
    echo:['추가 타격','공격이 맞을 때 확률로 60% 피해를 한 번 더 준다.','echo'],
    exec:['처형','체력이 기준 아래로 떨어진 적은 그 자리에서 쓰러진다. 보스에게는 통하지 않는다.','exec'],
    shield:['보호막','전투를 시작할 때 생긴다. 체력보다 먼저 깎이고, 다 깎이면 그 전투에서는 돌아오지 않는다.','shield','shieldatk'],
    thorns:['반사','적에게 맞으면 때린 적에게 피해를 돌려준다. 탄환을 쏜 적에게는 돌아가지 않는다.','thorns'],
    ls:['흡혈','준 피해의 일부만큼 체력을 회복한다.','ls'],
    dodge:['회피','확률로 적의 공격을 아예 받지 않는다(최대 50%).','dodge'],
    def:['받는 피해 감소','받는 모든 피해가 그만큼 줄어든다(최대 75%).','def'],
    crit:['치명타','확률로 공격이 더 큰 피해를 준다. 「치명타 피해」가 그 크기를 늘린다.','crit','critd'],
    dash:['대시','짧게 돌진하는 동안에는 피해를 받지 않는다. 횟수만큼 연달아 쓸 수 있고 시간이 지나면 다시 찬다.','dashcd','dashn','dashd','dashhaste'],
    skill:['스킬','무기마다 하나씩 있는 큰 기술이다. 쿨타임이 돌면 다시 쓸 수 있다.','skilld','skillcd'],
    elite:['엘리트 · 보스','엘리트는 테두리가 빛나는 강한 적이고 보스는 구역의 마지막 층에 나온다.','elite'],
    low:['잃은 체력 비례','체력이 줄어들수록 공격력이 오른다. 체력이 거의 없을 때 적힌 수치만큼 오른다.','lowatk'],
    full:['가득한 체력','체력이 최대 체력의 95% 이상일 때만 적용된다. 그 아래로 내려가면 다시 채울 때까지 꺼진다.','fullatk'],
    luck:['행운','보상과 상점에 높은 등급 유물이 더 자주 나온다.','luck'],
    revive:['부활','쓰러지면 그 자리에서 체력 절반으로 일어난다. 한 판에 적힌 횟수만큼만 된다.','revive'],
    goldatk:['황금의 힘','가진 골드가 많을수록 공격력이 오른다(최대 60%). 골드를 쓰면 그만큼 내려간다.','goldatk']};
  KW.uniq=['고유','같은 유물을 여러 개 놓아도 레벨이 가장 높은 하나만 적용된다. 나머지는 「중복」으로 꺼지고 세트 개수에도 들지 않는다. 가진 고유 유물은 보상에 잘 나오지 않는다.'];
  KW.spot=['자리 조건','정해진 자리에 놓아야 발동한다. 자리가 맞지 않으면 「자리」로 표시되고 효과가 없다.'];
  const KWOF=(()=>{ const o={}; for(const k in KW) for(const s of KW[k].slice(2)) o[s]=k; return o; })();
  const kwOf=keys=>{ const L=[]; for(const k of keys){ const w=KWOF[k]; if(w&&!L.includes(w)) L.push(w); } return L; };
  /* 계열마다 먼저 알아 둘 용어 */
  const FAMKW={fire:['burn','aura','boom'],frost:['chill','nova'],bolt:['chain','bolt'],venom:['poison'],blade:['crit','echo','orbit'],guard:['shield','def','thorns'],life:['ls','revive'],swift:['dash'],greed:['goldatk','luck'],abyss:['low','exec'],star:['skill','echo'],dragon:['elite']};
  /* 차림(5.0.0): 내려갈 때 걸치는 것. [이름, 한 줄, 효과, 여는 조건 [무엇, 몇]] · 조건: best = 최고 기록(층) · clears = 완주 · runs = 도전 횟수 */
  const GARB={wander:['떠돌이','아무것도 걸치지 않았다. 그래서 가볍다.',{mv:3},null],thug:['밑바닥 건달','소모라의 밑바닥에서 주운 것은 전부 내 것이다.',{gold:10},['best',5]],
    root:['뿌리 지기','으스러진 뿌리 곁에서 오래 버틴 사람의 옷.',{hp:20},['best',10]],diver:['신전 잠수부','가라앉은 신전을 드나들던 이의 젖은 옷.',{dodge:4},['best',15]],
    grave:['무덤지기','아룡의 무덤을 지키던 이의 낡은 외투.',{elite:8},['best',20]],guide:['문턱의 길잡이','명계의 문턱까지 갔다가 돌아온 사람의 등불.',{ls:1},['best',25]],
    star:['별 줍는 이','별이 진 자리에서 식지 않은 것만 골라 줍는다.',{luck:1,skilld:8},['best',30]],rift:['틈을 본 자','바닥에 닿았다가 올라온 사람.',{atk:6,crit:3},['clears',1]],
    fallen:['스무 번 떨어진 자','떨어지는 데에는 이골이 났다.',{dashcd:8},['runs',20]]};
  const garbOk=(M,k)=>{ const g=GARB[k]; if(!g) return false; if(!g[3]) return true; M=M||{}; return (M[g[3][0]]|0)>=g[3][1]; };
  const garbNeed=k=>{ const c=GARB[k][3]; return !c?'':c[0]==='best'?c[1]+'층에 닿으면 열린다':c[0]==='clears'?'완주하면 열린다':'도전 '+c[1]+'번이면 열린다'; };
  const descGarb=k=>{ const e=GARB[k][2]; return Object.keys(e).map(x=>fmt(x,e[x])).join(' · '); };
  const lvNeed=lv=>N.lv.base+N.lv.step*(Math.max(1,lv|0)-1);
  /* 난수(판마다의 씨앗) */
  const rnd=R=>{ let t=(R.rs=(R.rs+0x6D2B79F5)>>>0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
  const pick=(R,L)=>L[Math.floor(rnd(R)*L.length)];
  const wpick=(R,W)=>{ let s=0; for(const w of W) s+=w; let x=rnd(R)*s; for(let i=0;i<W.length;i++){ x-=W[i]; if(x<0) return i; } return W.length-1; };
  /* ── 가방판 ── 칸 번호 = y × W + x. 처음에는 위 네 줄이 열려 있고 아래로 열린다 */
  const ORDER=(()=>{ const L=[]; for(let i=0;i<N.W*N.H;i++) L.push(i); return L; })();   /* 4.6.0: 처음에 위 네 줄(가로 6 × 세로 4 = 24칸)이 열려 있고, 그 아래로 한 칸씩 왼쪽부터 열린다(가로 6 × 세로 7 = 42칸까지) */
  const lastRow=open=>Math.max(0,Math.ceil(Math.max(1,Math.min(ORDER.length,open))/N.W)-1);   /* 열린 칸이 있는 맨 아랫줄 */
  const openSet=n=>new Set(ORDER.slice(0,Math.max(0,Math.min(ORDER.length,n))));
  const item=it=>it?(it.t==='a'?A[it.id]:T[it.id]):null;
  /* 석판 회전: r = 0~3(시계 방향 90도씩). 오른쪽(1,0) → 아래(0,1) */
  const rotC=(C,r)=>{ let L=C; for(let i=0;i<(r&3);i++) L=L.map(c=>[-c[1],c[0],c[2]]); return L; };
  const canRot=id=>{ const t=T[id]; if(!t||t.fam) return false; if(t.row||t.col) return !t.cond&&!(t.row&&t.col); const key=L=>L.map(c=>c.join(',')).sort().join(' '); return key(rotC(t.c,1))!==key(t.c); };
  /* 석판 하나가 건드리는 칸 [칸, 더하기] · on = 조건을 채웠는가 */
  const reach=(bag,open,i)=>{ const it=bag[i],t=it&&it.t==='t'?T[it.id]:null; if(!t) return {on:false,L:[]};
    const x=i%N.W,y=Math.floor(i/N.W),O=openSet(open); let on=true;
    if(t.cond==='top') on=y===0; else if(t.cond==='left') on=x===0; else if(t.cond==='bottom') on=y===lastRow(open); else if(t.cond==='corner') on=(x===0||x===N.W-1)&&(y===0||y===lastRow(open));
    else if(t.cond==='alone') on=!O4.concat(D4).some(p=>{ const xx=x+p[0],yy=y+p[1]; if(xx<0||yy<0||xx>=N.W||yy>=N.H) return false; const b=bag[yy*N.W+xx]; return b&&b.t==='t'; });
    const L=[]; const add=(xx,yy,v)=>{ if(xx<0||yy<0||xx>=N.W||yy>=N.H) return; const j=yy*N.W+xx; if(j===i||!O.has(j)) return; L.push([j,v]); };
    const q=(it.r|0)&3,row=q%2?t.col:t.row,col=q%2?t.row:t.col;
    if(t.top) for(let xx=0;xx<N.W;xx++) add(xx,0,t.top); if(row) for(let xx=0;xx<N.W;xx++) add(xx,y,row); if(col) for(let yy=0;yy<N.H;yy++) add(x,yy,col);
    for(const c of rotC(t.c,q)) add(x+c[0],y+c[1],c[2]);
    return {on,L,fam:t.fam||''}; };
  /* 가방 셈: 칸마다 레벨 · 계열 수 · 켜진 덤 · 능력치 합 */
  const condOk=(c,i,bag,open)=>{ if(!c) return true; const x=i%N.W,y=Math.floor(i/N.W),yb=lastRow(open);
    if(c==='top') return y===0; if(c==='bottom') return y===yb; if(c==='edge') return x===0||x===N.W-1; if(c==='inner') return x>0&&x<N.W-1&&y>0&&y<yb; if(c==='corner') return (x===0||x===N.W-1)&&(y===0||y===yb);
    if(c==='lone') return !O4.some(p=>{ const xx=x+p[0],yy=y+p[1]; if(xx<0||yy<0||xx>=N.W||yy>=N.H) return false; const b=bag[yy*N.W+xx]; return b&&b.t==='a'; }); return true; };
  const calc=(bag,open)=>{ const lv=new Array(N.W*N.H).fill(0),O=openSet(open);
    for(let i=0;i<bag.length;i++){ const it=bag[i]; if(it&&it.t==='a'&&O.has(i)) lv[i]=1+(it.p|0); }
    for(let i=0;i<bag.length;i++){ const it=bag[i]; if(!it||it.t!=='t'||!O.has(i)) continue; const r=reach(bag,open,i); if(!r.on) continue;
      for(const [j,v] of r.L){ const b=bag[j]; if(b&&b.t==='a'&&(!r.fam||A[b.id].f===r.fam)) lv[j]+=v; } }
    const S={},fam={},sets=[],dup=new Set(),best={}; const addS=(k,v)=>{ S[k]=(S[k]||0)+v; };
    for(let i=0;i<bag.length;i++){ const it=bag[i]; if(!it||it.t!=='a'||!O.has(i)) continue; const a=A[it.id]; lv[i]=Math.max(0,Math.min(a.mx,lv[i])); if(a.cond&&!condOk(a.cond,i,bag,open)) lv[i]=0;
      if(a.u&&lv[i]>0){ const b=best[it.id]; if(b==null) best[it.id]=i; else if(lv[i]>lv[b]){ dup.add(b); best[it.id]=i; } else dup.add(i); } }
    for(let i=0;i<bag.length;i++){ const it=bag[i]; if(!it||it.t!=='a'||!O.has(i)) continue; const a=A[it.id]; if(dup.has(i)) lv[i]=0; if(lv[i]<=0) continue;
      fam[a.f]=(fam[a.f]||0)+1; for(const k in a.e) addS(k,valOf(a,k,lv[i])); }
    for(const f in fam) for(const [n,e] of SET[f]) if(fam[f]>=n){ sets.push([f,n]); for(const k in e) addS(k,e[k]); }
    return {lv,S,fam,sets,dup}; };
  const awake=(a,lv)=>a.mx>1&&lv>=a.mx;
  const valOf=(a,k,lv)=>{ const v=a.e[k][0]+a.e[k][1]*(Math.max(1,lv)-1); return awake(a,lv)&&!UK[k]&&v>0?v*(1+N.awk/100):v; };
  const fmt=(k,v)=>{ const s=ST[k],d=s[2]||0; let x=d?Math.round(v*10)/10:s[1]==='개'||s[1]==='회'||s[1]==='명'?Math.floor(v+1e-9):Math.round(v),nm=s[0]; if(x<0&&/ 감소$/.test(nm)){ nm=nm.replace(/ 감소$/,' 증가'); x=-x; } return nm+' '+(x>=0?'+':'')+x+s[1]; };
  const descA=(id,lv)=>{ const a=A[id]; return (a.cond?ACOND[a.cond]+'. ':'')+Object.keys(a.e).map(k=>fmt(k,valOf(a,k,lv))).join(' · '); };   /* 각성 표시는 화면이 awake로 따로 단다 */
  /* 석판이 건드리는 칸을 말로: 묶음(상하좌우 · 대각선 · 둘레)이면 그 이름, 아니면 방향을 늘어놓는다 */
  const cellN=(dx,dy)=>{ const h=dx>0?'오른쪽':dx<0?'왼쪽':'',v=dy<0?'위':dy>0?'아래':''; if(h&&v) return h+' '+v; const far=Math.abs(dx)>1||Math.abs(dy)>1; return (h||v+'쪽')+(far?' 두 번째':''); };
  const cellsN=L=>{ const K=L.map(x=>x[0]+','+x[1]).sort().join(' '),is=a=>a.map(x=>x[0]+','+x[1]).sort().join(' ')===K;
    if(is(O4.concat(D4))) return '둘레 여덟'; if(is(O4)) return '상하좌우 네'; if(is(D4)) return '대각선 네'; if(is(O4.map(x=>[x[0]*2,x[1]*2]))) return '상하좌우로 한 칸씩 건너뛴 네';
    if(L.length===8&&L.every(x=>Math.abs(x[0])+Math.abs(x[1])===3)) return '체스의 나이트가 가는 자리 여덟'; return L.map(x=>cellN(x[0],x[1])).join(' · '); };
  const descT=(id,r)=>{ const t0=T[id],q=(r|0)&3,t=q?Object.assign({},t0,{c:rotC(t0.c,q),row:q%2?t0.col:t0.row,col:q%2?t0.row:t0.col}):t0,c=t.cond==='top'?'맨 윗줄에 놓아야 발동한다. ':t.cond==='bottom'?'열린 칸의 맨 아랫줄에 놓아야 발동한다. ':t.cond==='left'?'맨 왼쪽 세로줄에 놓아야 발동한다. ':t.cond==='corner'?'열린 가방의 네 귀퉁이(맨 윗줄 · 열린 맨 아랫줄의 양 끝) 중 한 곳에 놓아야 발동한다. ':t.cond==='alone'?'둘레 여덟 칸(대각선 포함)에 다른 석판이 없어야 발동한다. ':'';
    const w=t.top?'맨 윗줄의 모든 유물 레벨 +'+t.top:t.row?'같은 가로줄의 유물 레벨 +'+t.row:t.col?'같은 세로줄의 유물 레벨 +'+t.col:t.fam?'상하좌우의 '+FAM[t.fam][0]+' 유물 레벨 +2(다른 계열은 오르지 않는다)':(()=>{ const G={}; for(const x of t.c) (G[x[2]]=G[x[2]]||[]).push(x); return Object.keys(G).map(Number).sort((a,b)=>b-a).map(d=>(t.cond==='corner'?'맞닿은':cellsN(G[d]))+' 칸의 유물 레벨 '+(d>0?'+':'')+d).join(' · '); })();
    return c+w; };
  const descSet=(f,n)=>{ const e=SET[f].find(x=>x[0]===n)[1]; return Object.keys(e).map(k=>k==='spread'?'중독된 적을 처치하면 독이 주변으로 퍼진다':fmt(k,e[k])).join(' · ')+(f==='venom'&&n===6?' · 중독이 10겹까지 쌓인다':''); };
  /* 무기 제련 트리(v.0.0.4): 무기마다 1단계 셋 → 저마다 2단계 둘 → 저마다 3단계 둘 = 21종. 고른 길은 판의 R.fg(글자 하나가 한 단계: '0' · '01' · '010').
     마디 = g(이름, 한 줄, 능력치와 표시(f_), 무기 모양 배율(dmg · cd · range · arc · slam · splash), 다음 단계). 설명 글은 fgDesc가 수치에서 만든다(글과 효과가 어긋나지 않게) */
  const g=(n,d,e,w,c)=>({n,d:d||'',e:e||{},w:w||null,c:c||[]});
  const FGF={f_wave:'기본 공격마다 충격파가 날아간다(기본 공격 피해의 60%)',f_shuri:'기본 공격이 투사체가 되어 날아간다',f_meteor3:'유성이 세 개 떨어진다',f_far:'3칸 넘게 떨어진 적에게 주는 피해 +35%',f_near:'1.8칸 안에 붙은 적에게 주는 피해 +30%',
    f_first:'체력이 90% 이상인 적에게 주는 피해 +60%',f_low:'체력이 35% 이하인 적에게 주는 피해 +45%',f_killcd:'적을 처치할 때마다 스킬 쿨타임 -0.5초',f_stun:'치명타가 적을 0.6초 멈춰 세운다(보스 제외)'};
  const FGW={dmg:'기본 공격 피해',cd:'공격 간격',range:'공격 거리',arc:'휘두르는 폭',slam:'내려찍는 범위',splash:'폭발 범위'};
  const FG={
    sword:[g('대검','느리지만 무겁고 길게 벤다',{},{dmg:1.35,cd:1.2,range:1.15},[
        g('참마검','',{elite:30,atk:10},null,[g('용 사냥 대검','',{elite:35,critd:40}),g('단죄의 대검','',{f_low:1,exec:8})]),
        g('파쇄검','',{area:25,boom:40},null,[g('지진검','',{boom:70,area:15}),g('폭풍 대검','',{skilld:90,skillcd:20})])]),
      g('세검','가볍고 빠르게, 급소만 노린다',{crit:8},{dmg:.85,cd:.72,arc:.7},[
        g('결투검','',{crit:15,critd:30},null,[g('처단의 세검','',{critd:60,f_stun:1}),g('일격검','',{f_first:1,crit:10})]),
        g('쌍검','',{echo:30,aspd:10},null,[g('연환검','',{echo:30,aspd:15}),g('춤추는 칼날','',{orbit:2,orbd:40,mv:10})])]),
      g('마검','휘두를 때마다 검기가 날아간다',{f_wave:1},null,[
        g('화염검','',{burn:35,burnd:15},null,[g('업화의 검','',{burn:30,burnx:60,aura:25}),g('폭염검','',{boom:60,burnd:25})]),
        g('뇌검','',{chain:25,chaind:25},null,[g('낙뢰검','',{bolt:120,boltcd:30,chainn:1}),g('폭풍검','',{chain:20,chaind:40,aspd:12})])])],
    dagger:[g('암살 단검','한 번에 깊게 찌른다',{crit:10},{dmg:1.25},[
        g('급소 찌르개','',{crit:12,critd:30},null,[g('그림자 송곳니','',{f_first:1,critd:40}),g('처형자의 단검','',{f_low:1,exec:8})]),
        g('도약 단검','',{skilld:60,skillcd:15},null,[g('그림자 무희','',{skilld:80,f_killcd:1}),g('잔상 단검','',{dashcd:30,dashd:150,dashn:1})])]),
      g('독니 단검','벨 때마다 독이 쌓인다',{poison:10},null,[
        g('맹독 단검','',{poison:8,toxd:20},null,[g('역병 단검','',{poisonx:50,spread:1}),g('부식 단검','',{toxd:35,elite:20})]),
        g('흡혈 단검','',{ls:3,killheal:2},null,[g('피의 송곳니','',{ls:3,lowatk:40}),g('거머리 단검','',{killheal:3,hp:40,regen:1.5})])]),
      g('투척 단검','단검을 던져 멀리서 싸운다',{f_shuri:1,range:15},null,[
        g('수리검 다발','',{proj:1},null,[g('칼날 폭풍','',{proj:1,aspd:12}),g('관통 수리검','',{pierce:2,f_far:1})]),
        g('번개 수리검','',{chain:25,chaind:20},null,[g('뇌전 표창','',{chain:15,chainn:1,chaind:30}),g('서리 표창','',{chill:25,slowd:30})])])],
    spear:[g('장창','더 멀리, 더 깊게 찌른다',{},{range:1.25,dmg:1.1},[
        g('기병창','',{f_first:1,mv:8},null,[g('돌격창','',{dashd:150,dashhaste:40}),g('용기병의 창','',{elite:35,critd:30})]),
        g('관통창','',{f_wave:1,skilld:30},null,[g('꿰뚫는 창','',{skilld:90,skillcd:15}),g('폭풍창','',{f_killcd:1,aspd:15})])]),
      g('미늘창','찌르는 대신 넓게 휩쓴다',{area:10},{arc:2.2,dmg:1.05},[
        g('참수창','',{area:20,boom:40},null,[g('처형의 미늘창','',{exec:8,f_low:1}),g('회오리 미늘창','',{orbit:2,orbd:40})]),
        g('수호창','',{def:10,shield:40},null,[g('철벽창','',{thorns:150,def:8,hp:40}),g('불굴의 창','',{revive:1,shieldatk:25})])]),
      g('뇌창','창끝에서 번개가 튄다',{chain:22},null,[
        g('폭뢰창','',{chaind:30,chainn:1},null,[g('천둥창','',{bolt:140,boltcd:30}),g('번개 사슬창','',{chain:20,chaind:40})]),
        g('빙창','',{chill:25,slowd:20},null,[g('서리 폭발창','',{nova:120,novacd:30}),g('얼음송곳','',{slowd:35,crit:12,f_stun:1})])])],
    staff:[g('화염 지팡이','마력탄이 적을 불태운다',{burn:35},null,[
        g('폭염 지팡이','',{burnd:20},{splash:1.5},[g('화산 지팡이','',{boom:70,area:15}),g('업화 지팡이','',{burnx:60,aura:25})]),
        g('유성 지팡이','',{skilld:50,skillcd:15},null,[g('유성우 지팡이','',{f_meteor3:1,skilld:30}),g('별똥 지팡이','',{skillcd:30,f_killcd:1})])]),
      g('서리 지팡이','맞은 적이 느려진다',{chill:22},null,[
        g('빙결 지팡이','',{slowd:30},null,[g('눈보라 지팡이','',{nova:140,novacd:30}),g('얼음 창 지팡이','',{pierce:2,crit:12},{splash:.6,dmg:1.35})]),
        g('수호 지팡이','',{shield:50,def:6},null,[g('얼음 갑옷 지팡이','',{shieldatk:30,shield:40}),g('고요의 지팡이','',{regen:2,hp:50,def:6})])]),
      g('번개 지팡이','마력탄에서 번개가 옮겨 붙는다',{chain:25},null,[
        g('다발 지팡이','',{proj:1},null,[g('탄막 지팡이','',{proj:1,aspd:12}),g('속사 지팡이','',{echo:20},{cd:.7,dmg:.9})]),
        g('폭뢰 지팡이','',{chaind:30,chainn:1},null,[g('천벌 지팡이','',{bolt:150,boltcd:30}),g('저격 지팡이','',{range:30,f_far:1})])])],
    bow:[g('강궁','느리지만 한 발이 무겁다',{},{dmg:1.3,cd:1.15},[
        g('저격궁','',{range:25,f_far:1},null,[g('매의 눈','',{crit:18,critd:40}),g('일격궁','',{f_first:1,elite:25})]),
        g('관통궁','',{pierce:2},null,[g('용 사냥 활','',{elite:35,pierce:1}),g('폭발 화살','',{boom:70})])]),
      g('속사궁','가볍게 당겨 빠르게 쏜다',{},{cd:.72,dmg:.88},[
        g('연발궁','',{proj:1},null,[g('화살 폭풍','',{proj:1,aspd:10}),g('화살비 활','',{skilld:100,skillcd:15})]),
        g('사냥꾼의 활','',{mv:12,dodge:8},null,[g('바람 활','',{dashhaste:50,dashcd:25}),g('추적자의 활','',{f_low:1,f_killcd:1})])]),
      g('독화살 활','화살촉에 독을 바른다',{poison:10},null,[
        g('맹독궁','',{toxd:25,poison:6},null,[g('역병궁','',{spread:1,poisonx:50}),g('부식궁','',{toxd:30,elite:20})]),
        g('불화살 활','',{burn:30},null,[g('들불 활','',{burnx:50,burnd:25}),g('서리 화살','',{chill:25,slowd:30})])])],
    hammer:[g('대형 망치','더 느리게, 더 넓게 부순다',{},{dmg:1.3,slam:1.2,cd:1.1},[
        g('분쇄 망치','',{crit:12,critd:40},null,[g('파성추','',{elite:40}),g('기절 망치','',{f_stun:1,crit:12})]),
        g('지진 망치','',{skilld:60,skillcd:15},null,[g('지각 변동','',{skilld:90,area:15}),g('여진 망치','',{boom:80})])]),
      g('전투 망치','머리를 줄여 빠르게 휘두른다',{},{cd:.75,dmg:.92},[
        g('연타 망치','',{echo:25,aspd:10},null,[g('광전사의 망치','',{lowatk:45,ls:2}),g('쇄도 망치','',{f_killcd:1,mv:10,aspd:10})]),
        g('수호 망치','',{hp:50,def:8},null,[g('불굴의 망치','',{revive:1,hp:30}),g('가시 망치','',{thorns:160,shield:40})])]),
      g('서리 망치','내려찍은 자리가 얼어붙는다',{chill:25},null,[
        g('빙하 망치','',{slowd:30,nova:80},null,[g('눈사태 망치','',{nova:120,novacd:30}),g('얼음 분쇄','',{slowd:35,critd:50})]),
        g('화산 망치','',{burn:30,aura:20},null,[g('용암 망치','',{burnx:60,boom:50}),g('화염 오라 망치','',{aura:40,def:6})])])],
    scythe:[g('대낫','자루를 늘려 더 멀리 벤다',{},{range:1.2,dmg:1.15},[
        g('처형 낫','',{exec:8},null,[g('단두 낫','',{f_low:1,critd:40}),g('사신의 대낫','',{exec:6,elite:30})]),
        g('회오리 낫','',{area:20,skilld:40},null,[g('대수확','',{skilld:90,skillcd:20}),g('칼바람 낫','',{orbit:2,orbd:40})])]),
      g('흡혈 낫','벤 만큼 되찾는다',{ls:3},null,[
        g('영혼 낫','',{killheal:3,hp:30},null,[g('영혼 폭발','',{boom:80}),g('영혼 수확자','',{f_killcd:1,killheal:2})]),
        g('피의 낫','',{lowatk:35},null,[g('광기의 낫','',{lowatk:45,aspd:15}),g('불사의 낫','',{revive:1,ls:2})])]),
      g('역병 낫','벤 자리에 독이 남는다',{poison:10},null,[
        g('부패의 낫','',{toxd:25,poison:6},null,[g('전염의 낫','',{spread:1,poisonx:50}),g('썩은 날','',{toxd:35,area:15})]),
        g('저주 낫','',{chill:22,slowd:15},null,[g('서리 낫','',{nova:120,slowd:25}),g('공포의 낫','',{f_first:1,slowd:30})])])],
    fist:[g('철권','한 방 한 방을 무겁게 친다',{},{dmg:1.3},[
        g('파쇄권','',{crit:12,critd:30},null,[g('급소 지르기','',{f_stun:1,crit:10}),g('일격필살','',{f_first:1,critd:50})]),
        g('강철 주먹','',{shield:40,def:6},null,[g('반격의 주먹','',{thorns:160,def:8}),g('철벽 주먹','',{shieldatk:30,hp:40})])]),
      g('연타권','쉬지 않고 몰아친다',{aspd:15,echo:15},null,[
        g('폭풍 연타','',{skilld:70,skillcd:15},null,[g('무한 연타','',{f_killcd:1,skilld:60}),g('잔상권','',{dashcd:35,dashd:150})]),
        g('투지의 주먹','',{lowatk:35},null,[g('투혼','',{lowatk:45,ls:3}),g('불굴의 주먹','',{revive:1,regen:1.5})])]),
      g('기공권','주먹에서 충격파가 뻗어 나간다',{f_wave:1},null,[
        g('뇌권','',{chain:25,chaind:20},null,[g('천둥 주먹','',{bolt:130,boltcd:30}),g('번개 연쇄권','',{chainn:1,chaind:35,chain:10})]),
        g('화염권','',{burn:30},null,[g('폭염권','',{boom:60,burnd:25}),g('불꽃 오라','',{aura:35,burnx:40})])])]};
  /* 길(글자열) → 마디들 · 지금 고를 수 있는 마디들 · 마디 설명 · 지금 무기 이름 */
  const fgOk=(wp,f)=>{ if(typeof f!=='string'||f.length>N.forge.at.length||!FG[wp]) return false; let L=FG[wp]; for(const ch of f){ const n=L[+ch]; if(!/^[0-9]$/.test(ch)||!n) return false; L=n.c; } return true; };
  const fgPath=(wp,f)=>{ const P=[]; let L=FG[wp]||[]; for(const ch of String(f||'')){ const n=L[+ch]; if(!n) break; P.push(n); L=n.c; } return P; };
  const fgOpts=R=>{ const P=fgPath(R.wp,R.fg); if(P.length!==String(R.fg||'').length) return []; return P.length?P[P.length-1].c:FG[R.wp]; };
  const fgDesc=(nd,stage)=>{ const pc=v=>(v>=0?'+':'')+v+'%',L=['기본 공격 피해 '+pc(Math.round(((1+N.forge.dmg[stage]/100)*(nd.w&&nd.w.dmg||1)-1)*100))]; if(nd.w) for(const k in nd.w) if(k!=='dmg') L.push(FGW[k]+' '+pc(Math.round((nd.w[k]-1)*100))); for(const k in nd.e) L.push(k.startsWith('f_')?FGF[k]:fmt(k,nd.e[k])); return L.join(' · '); };
  const wpName=R=>{ const P=fgPath(R.wp,R.fg); return P.length?P[P.length-1].n:WP[R.wp].n; };
  const fgDue=R=>{ const n=String(R.fg||'').length; return n<N.forge.at.length&&R.floor>=N.forge.at[n]&&R.floor<N.floors&&fgOpts(R).length>0; };
  const fgDmg=R=>{ let d=0; const n=fgPath(R.wp,R.fg).length; for(let i=0;i<n;i++) d+=N.forge.dmg[i]; return d; };
  /* ── 한 판 ── */
  const metaOf=M=>{ M=M||{}; const u=M.up||{}; const g=k=>Math.max(0,Math.min(N.meta[k][1],u[k]|0))*N.meta[k][0]; const o={hp:g('hp'),atk:g('atk'),dice:g('dice'),slot:g('slot'),gold:g('gold'),pot:0,popt:0}; let sum=0; for(const k in N.meta) sum+=Math.max(0,Math.min(N.meta[k][1],u[k]|0)); o.sum=sum; for(const [n,k,v] of N.mile) if(sum>=n) o[k]+=v; return o; };
  const stats=R=>{ const c=calc(R.bag,R.open),S=Object.assign({},c.S),m=R.m||{}; const add=(k,v)=>{ S[k]=(S[k]||0)+v; };
    add('atk',m.atk||0); add('gold',m.gold||0); if(R.pact&&PACT[R.pact]){ const e=PACT[R.pact][2]; for(const k in e) if(ST[k]) add(k,e[k]); } if(R.garb&&GARB[R.garb]){ const e=GARB[R.garb][2]; for(const k in e) add(k,e[k]); } for(const u of R.wup||[]){ const e=wupOf(R,u)[2]; for(const k in e) if(!k.startsWith('f_')) add(k,e[k]); }
    for(const nd of fgPath(R.wp,R.fg)) for(const k in nd.e) if(!k.startsWith('f_')) add(k,nd.e[k]);
    const max=Math.max(20,Math.round((N.hp+(m.hp||0)+(R.bhp|0)+(S.hp||0))*(1+(S.hpp||0)/100)));
    S.def=Math.max(-50,Math.min(75,S.def||0)); S.dodge=Math.min(50,S.dodge||0); S.crit=Math.min(100,S.crit||0); S.price=Math.min(60,S.price||0);
    return {S,max,lv:c.lv,fam:c.fam,sets:c.sets,dup:c.dup}; };
  /* 고른 특성 하나 → [이름, 설명, 효과]. u = ['s',특성 단계,번호] */
  const wupOf=(R,u)=>WP[R.wp].up[u[1]][u[2]];
  const chapOf=f=>Math.max(1,Math.min(N.zones,Math.ceil(f/N.chap))), isBoss=f=>f%N.chap===0;
  const newRun=(M,wp,seed)=>{ const m=metaOf(M); if(!WP[wp]) wp='sword';
    const R={v:3,bhp:0,rs:(seed>>>0)||1,floor:0,wp,wup:[],fg:'',wopts:null,pot:Math.min(N.pot.max,N.pot.start+(m.pot||0)),ev:null,dm:{},garb:M&&garbOk(M,M.garb)?M.garb:'wander',bag:new Array(N.W*N.H).fill(null),open:N.open0+m.slot,tray:[],gold:0,dice:1+m.dice,m,hp:0,lv:1,xp:0,lvp:0,lopts:null,after:null,dep:Math.max(0,Math.min(N.depth.max,M&&M.dep|0,M&&M.dsel|0)),cmax:0,
      phase:'path',opts:null,paths:null,room:null,kills:0,bosses:0,cells:0,seen:[],rev:0,done:0};
    R.hp=stats(R).max; R.paths=[{k:'fight'}]; R.opts=offer(R,3,0,1); R.first=1; const P=Object.keys(PACT),L=[]; while(L.length<3+(m.popt||0)){ const k=pick(R,P); if(!L.includes(k)) L.push(k); } R.popts=L; R.phase='pact'; return R; };
  const owned=R=>{ const s=new Set(); for(const it of R.bag.concat(R.tray)) if(it&&it.t==='a') s.add(it.id); return s; };
  const rollItem=(R,up,forceT)=>{ const W=N.rar[Math.max(0,chapOf(Math.max(1,R.floor))-1)].slice(),L=(stats(R).S.luck||0); W[2]+=L*2+up*10; W[3]+=L+up*5; W[0]=Math.max(5,W[0]-L*3-up*15);
    const r=wpick(R,W)+1, isT=forceT||rnd(R)<.3;
    if(isT){ const L2=Object.values(T).filter(t=>t.r===r); const P=L2.length?L2:Object.values(T).filter(t=>t.r<=r); return {t:'t',id:pick(R,P).id}; }
    const own=owned(R); let P=Object.values(A).filter(a=>a.r===r&&!own.has(a.id)); if(!P.length) P=Object.values(A).filter(a=>!own.has(a.id)); if(!P.length) return {t:'t',id:pick(R,Object.values(T)).id};
    /* 가진 계열이 조금 더 잘 나온다(계열 덤을 노릴 수 있게) */
    const fam=calc(R.bag,R.open).fam; const W2=P.map(a=>1+(fam[a.f]?1.2:0)); return {t:'a',id:P[wpick(R,W2)].id}; };
  const offer=(R,n,up,noT)=>{ const L=[]; let g=0; while(L.length<n&&g++<60){ const it=rollItem(R,up||0,0); if(noT&&it.t==='t') continue; if(L.some(x=>x.t===it.t&&x.id===it.id)) continue; if(it.t==='a'&&A[it.id].u&&g<40&&R.bag.concat(R.tray).some(b=>b&&b.t==='a'&&b.id===it.id)) continue; L.push(it); } return L; };
  const give=(R,it)=>{ if(R.tray.length>=N.tray) return false; R.tray.push({t:it.t,id:it.id}); if(it.t==='a'&&!R.seen.includes(it.id)) R.seen.push(it.id); return true; };
  const heal=(R,p)=>{ const mx=stats(R).max; R.hp=Math.min(mx,Math.round(R.hp+mx*p)); };
  const clampHp=R=>{ const mx=stats(R).max; if(R.hp>mx) R.hp=mx; };
  const mkPaths=R=>{ const f=R.floor+1; if(f>N.floors) return []; if(isBoss(f)) return [{k:'boss'}];
    const P=[{k:'fight'}],pre=isBoss(f+1),W={elite:f>2?24:0,chest:14,shop:pre?40:18,rest:pre?40:14,fight:30,event:f>1?18:0,altar:f>=N.altar.from?N.altar.w:0},K=Object.keys(W); const n=rnd(R)<.45?3:2;
    while(P.length<n){ const k=K[wpick(R,K.map(x=>W[x]))]; if(k!=='fight'&&P.some(p=>p.k===k)) continue; P.push({k}); if(P.filter(p=>p.k==='fight').length>1){ P.pop(); W.fight=0; } }
    for(let i=P.length-1;i>0;i--){ const j=Math.floor(rnd(R)*(i+1)); const t=P[i]; P[i]=P[j]; P[j]=t; } return P; };
  const PATHN={fight:['전투','적을 모두 처치하고 보상 셋(유물 또는 석판) 가운데 하나를 고른다'],elite:['엘리트','강한 적이 섞여 나온다 · 보상이 좋고 석판이 반드시 나온다'],chest:['보물 상자','싸우지 않고 보상 하나를 고른다'],shop:['상점','골드로 유물 · 석판 · 물약 · 가방 칸을 사고 무기를 제련한다'],rest:['휴식처','체력 회복 · 가방 확장 · 석판 제작 · 무기 제련 가운데 하나를 고른다'],boss:['보스','이 구역의 주인 · 처치하면 체력 '+Math.round(N.heal.boss*100)+'% 회복 · 가방 칸 '+N.bossCell+'개 · 무기 특성이나 유물 선택'],altar:['강화 제단','가방이나 보관함의 유물 레벨을 두 번 올린다(한 유물에 두 번도 된다) · 석판 없이도 남는다'],event:['이벤트','무엇이 기다리는지 알 수 없다 · 선택에 따라 얻기도 하고 잃기도 한다']};
  /* 사건: [이름, 글, 고를 것 [이름, 설명, 효과]]. 효과 = xp(경험치) · mhp(최대 체력) · gold(±) · hp(최대 체력의 ±%) · item [등급 덤, 석판만] · dice · pot · cell · forge · bet [거는 골드, 따는 골드] */
  const EV={altar:['버려진 제단','누군가 두고 간 제단. 돌에 아직 온기가 남아 있다.',[['피를 바친다','체력 -20% · 높은 등급 유물 또는 석판 하나',{hp:-20,item:[2,0]}],['골드를 바친다','골드 -60 · 석판 하나',{gold:-60,item:[1,1]}],['지나친다','아무 일도 일어나지 않는다',{}]]],
    peddler:['길 잃은 행상','위에서 떨어진 행상이 짐을 풀어 놓고 있다. 길을 알려 주면 하나를 주겠다고 한다.',[['물약을 받는다','물약 +1',{pot:1}],['주사위를 받는다','주사위 +1',{dice:1}],['골드를 받는다','골드 +40',{gold:40}]]],
    spring:['고인 샘','바닥 틈에 맑은 물이 고여 있다. 손을 담그면 에테르가 희미하게 번진다.',[['마신다','체력 +25%',{hp:25}],['병에 담는다','물약 +1',{pot:1}]]],
    chest:['잠긴 궤짝','녹슨 자물쇠가 걸린 궤짝. 누가 떨어뜨렸는지는 알 수 없다.',[['힘으로 부순다','체력 -12% · 유물 또는 석판 하나',{hp:-12,item:[1,0]}],['자물쇠를 녹인다','골드 -45 · 높은 등급 유물 또는 석판 하나',{gold:-45,item:[2,0]}],['지나친다','아무 일도 일어나지 않는다',{}]]],
    gamble:['밑바닥의 노름꾼','소모라에서 굴러떨어진 노름꾼이 주사위를 흔든다. 여기까지 와서도 판을 벌인다.',[['건다','골드 -50 · 절반의 확률로 골드 +130',{bet:[50,130]}],['지나친다','아무 일도 일어나지 않는다',{}]]],
    crack:['벌어진 틈','벽이 갈라진 자리에 무언가 반짝인다. 손을 넣으려면 조금 다쳐야 한다.',[['손을 넣는다','체력 -15% · 가방 칸 +1',{hp:-15,cell:1}],['지나친다','아무 일도 일어나지 않는다',{}]]],
    fallen:['쓰러진 모험가','먼저 내려온 누군가가 여기서 멈췄다. 짐은 아직 그대로다.',[['짐을 챙긴다','골드 +70',{gold:70}],['묻어 준다','체력 +15% · 주사위 +1',{hp:15,dice:1}]]],
    glow:['떠도는 빛','에테르가 뭉친 빛이 바닥 위를 떠다닌다. 손을 대면 스며든다.',[['받아들인다','경험치 +70',{xp:70}],['병에 담는다','물약 +1',{pot:1}],['흩어 버린다','골드 +35',{gold:35}]]],
    sprout:['돌 틈의 싹','빛도 없는 돌 틈에 싹 하나가 올라와 있다.',[['먹는다','최대 체력 +15',{mhp:15}],['곁에서 쉰다','체력 +20%',{hp:20}]]],
    smith:['떠돌이 대장장이','모루 하나를 지고 내려온 대장장이. 값만 치르면 무엇이든 두드려 준다.',[['날을 갈아 달라고 한다','골드 -50 · 경험치 +110',{gold:-50,xp:110}],['석판을 깎아 달라고 한다','골드 -40 · 석판 하나',{gold:-40,item:[0,1]}],['지나친다','아무 일도 일어나지 않는다',{}]]],
    statue:['금 간 석상','누구를 새긴 것인지는 닳아서 알 수 없다. 금 간 자리에서 빛이 샌다.',[['손을 얹는다','체력 -10% · 최대 체력 +10',{hp:-10,mhp:10}],['금을 메운다','골드 -40 · 경험치 +90',{gold:-40,xp:90}],['지나친다','아무 일도 일어나지 않는다',{}]]],
    bundle:['숨겨진 보따리','돌무더기 뒤에 누군가 숨겨 둔 보따리가 있다.',[['풀어 본다','유물 또는 석판 하나',{item:[0,0]}],['통째로 판다','골드 +55',{gold:55}]]],
    toll:['길을 막은 것','덩치 큰 것이 길 한가운데에 앉아 손을 내민다.',[['통행료를 낸다','골드 -30 · 주사위 +2',{gold:-30,dice:2}],['밀치고 지나간다','체력 -18% · 골드 +60',{hp:-18,gold:60}]]],
    well:['깊은 우물','바닥이 보이지 않는 우물. 무언가 던지면 한참 뒤에 소리가 난다.',[['동전을 던진다','골드 -25 · 높은 등급 석판 하나',{gold:-25,item:[2,1]}],['물을 긷는다','물약 +1',{pot:1}],['지나친다','아무 일도 일어나지 않는다',{}]]]};
  /* 고를 수 없는 까닭(없으면 빈 글) */
  const evNo=(R,i)=>{ const E=EV[R.ev],o=E&&E[2][i]; if(!o||R.phase!=='event') return '고를 수 없다'; const e=o[2];
    if(e.gold<0&&R.gold<-e.gold) return '골드가 부족하다'; if(e.bet&&R.gold<e.bet[0]) return '골드가 부족하다'; if(e.item&&R.tray.length>=N.tray) return '보관함이 가득 찼다';
    if(e.cell&&R.open>=ORDER.length) return '가방을 더 넓힐 수 없다'; if(e.pot&&(R.pot|0)>=N.pot.max) return '물약을 더 들 수 없다'; return ''; };
  /* 사건에서 하나를 고른다 → 결과 글('' = 못 골랐다) */
  const choose=(R,i)=>{ if(evNo(R,i)) return ''; const e=EV[R.ev][2][i][2],mx=stats(R).max; let msg='';
    if(e.gold) R.gold+=e.gold; if(e.bet){ R.gold-=e.bet[0]; if(rnd(R)<.5){ R.gold+=e.bet[1]; msg='땄다 · 골드 +'+e.bet[1]; } else msg='잃었다 · 골드 -'+e.bet[0]; }
    if(e.hp) R.hp=Math.max(1,Math.min(mx,Math.round(R.hp+mx*e.hp/100))); if(e.item){ const it=rollItem(R,e.item[0],e.item[1]); give(R,it); msg=item(it).n+' 획득'; }
    if(e.dice) R.dice+=e.dice; if(e.pot) R.pot=(R.pot|0)+e.pot; if(e.cell){ R.open++; } if(e.mhp){ R.bhp=(R.bhp|0)+e.mhp; R.hp+=e.mhp; } if(e.xp) gainXp(R,e.xp); next(R); lvGate(R); return msg||'지나갔다'; };
  /* 물약: 싸움 밖에서 마신다(싸움 안에서는 sim이 센다) */
  const drink=R=>{ if(!R||R.phase==='fight'||R.phase==='end'||(R.pot|0)<=0) return false; if(R.hp>=stats(R).max) return false; R.pot--; heal(R,N.heal.potion); return true; };
  const rotate=(R,p)=>{ const it=p[0]==='b'?R.bag[p[1]]:R.tray[p[1]]; if(!it||it.t!=='t'||!canRot(it.id)) return false; it.r=((it.r|0)+1)&3; clampHp(R); return true; };
  /* 길을 고른다 → 그 층으로 내려간다 */
  const go=(R,i)=>{ const p=R.paths&&R.paths[i]; if(!p||R.phase!=='path') return false; if(R.tray.length>N.tray) return false; R.floor++; R.first=0; R.room={k:p.k,seed:Math.floor(rnd(R)*4294967296)};
    if(p.k==='fight'||p.k==='elite'||p.k==='boss') R.phase='fight';
    else if(p.k==='chest'){ R.opts=offer(R,3,1); R.phase='reward'; R.rk='chest'; }
    else if(p.k==='shop'){ R.shop=mkShop(R); R.phase='shop'; }
    else if(p.k==='rest'){ R.phase='rest'; }
    else if(p.k==='event'){ R.ev=pick(R,Object.keys(EV)); R.phase='event'; }
    else if(p.k==='altar'){ R.alt=N.altar.n; R.phase='altar'; }
    return true; };
  const priceOf=(R,it)=>{ const S=stats(R).S,base=it.k==='potion'?N.price.potion:it.k==='dice'?N.price.dice:it.k==='cell'?N.price.cell+N.price.cellUp*(R.cells||0):it.k==='ench'?N.price.ench+N.price.enchUp*(R.enchN|0):it.k==='heal'?N.price.heal:N.price[it.t][item(it).r]; return Math.max(1,Math.round(base*(1-(it.sale|0)/100)*(1-(S.price||0)/100))); };
  /* 상점(5.0.0): 유물 다섯 + 내가 가장 많이 놓은 계열의 유물 하나 + 석판 둘. 그 가운데 하나는 할인. 그 밖에 물약 · 주사위 · 유물 강화 · 치료 · 가방 칸 · 제련 */
  const mkShop=R=>{ const L=offer(R,5,0).filter(it=>it.t==='a').map(it=>({t:it.t,id:it.id})); const fam=calc(R.bag,R.open).fam,top=Object.keys(fam).sort((a,b)=>fam[b]-fam[a])[0];
    if(top){ const P=Object.values(A).filter(a=>a.f===top&&!L.some(x=>x.id===a.id)&&!(a.u&&R.bag.concat(R.tray).some(b=>b&&b.t==='a'&&b.id===a.id))); if(P.length){ const W=N.rar[Math.max(0,chapOf(Math.max(1,R.floor))-1)]; L.push({t:'a',id:P[wpick(R,P.map(a=>W[a.r-1]+1))].id,main:1}); } }
    for(let g=0,n=0;n<2&&g<20;g++){ const it=rollItem(R,1,1); if(L.some(x=>x.t==='t'&&x.id===it.id)) continue; L.push({t:'t',id:it.id}); n++; }
    if(L.length) L[Math.floor(rnd(R)*L.length)].sale=N.price.sale; L.push({k:'potion'},{k:'dice'},{k:'ench'},{k:'heal'}); if(R.open<ORDER.length) L.push({k:'cell'}); return L; };
  const buy=(R,i,pos)=>{ const it=R.shop&&R.shop[i]; if(!it||it.sold||R.phase!=='shop') return '살 수 없다';
    const p=priceOf(R,it); if(R.gold<p) return '골드가 부족하다';
    if(it.k==='potion'){ if((R.pot|0)>=N.pot.max) return '물약을 더 들 수 없다'; R.pot=(R.pot|0)+1; }
    else if(it.k==='dice') R.dice++; else if(it.k==='cell'){ if(R.open>=ORDER.length) return '가방을 더 넓힐 수 없다'; R.open++; R.cells=(R.cells||0)+1; }
    else if(it.k==='ench'){ const b=pos&&(pos[0]==='b'?R.bag[pos[1]]:pos[0]==='t'?R.tray[pos[1]]:null); if(!b||b.t!=='a') return '강화할 유물을 가방에서 먼저 누른다'; if(baseLv(b)>=A[b.id].mx) return '이미 최대 레벨이다'; b.p=(b.p|0)+1; R.enchN=(R.enchN|0)+1; }
    else if(it.k==='heal'){ if(R.hp>=stats(R).max) return '체력이 이미 가득하다'; heal(R,N.heal.potion); it.sold=1; }
    else if(!give(R,it)) return '보관함이 가득 찼다 · 먼저 가방에 놓거나 판매한다';
    R.gold-=p; if(!it.k) it.sold=1; else if(it.k==='cell'&&R.open>=ORDER.length) it.sold=1; return ''; };
  const rest=(R,k)=>{ if(R.phase!=='rest') return false; if(k==='heal') heal(R,N.heal.rest); else if(k==='cell'){ if(R.open>=ORDER.length) return false; R.open+=1; } else if(k==='tablet'){ if(!give(R,rollItem(R,0,1))) return false; } else return false; return next(R); };
  const next=R=>{ if(R.floor>=N.floors){ R.phase='end'; R.done=1; return true; } if(fgDue(R)){ R.phase='forge'; R.opts=null; R.shop=null; R.wopts=null; R.ev=null; R.alt=0; R.rk=''; return true; } R.paths=mkPaths(R); R.phase='path'; R.opts=null; R.shop=null; R.wopts=null; R.ev=null; R.alt=0; R.rk=''; return true; };
  /* 싸움이 끝났다: win이면 보상 단계로, 아니면 끝 */
  const fought=(R,o)=>{ if(R.phase!=='fight') return; if(o.pot!=null) R.pot=Math.max(0,Math.min(N.pot.max,o.pot|0)); if(o.dm){ R.dm=R.dm||{}; for(const k in o.dm) if(Number.isFinite(o.dm[k])) R.dm[k]=(R.dm[k]||0)+o.dm[k]; } R.kills+=o.kills|0; R.gold+=o.gold|0; R.rev=(R.rev|0)+(o.rev|0); if(o.cmax>0) R.cmax=Math.max(R.cmax|0,Math.min(9999,o.cmax|0));
    if(!o.win){ R.hp=0; R.phase='end'; return; } R.hp=Math.max(1,Math.round(o.hp)); const k=R.room.k,S=stats(R).S;
    const g=Math.round((N.gold.room[0]+N.gold.room[1]*R.floor)*(k==='boss'?N.gold.boss:k==='elite'?N.gold.elite:1)*(1+(S.gold||0)/100)); R.gold+=g; R.lastGold=g+(o.gold|0);
    gainXp(R,o.xp); let trait=false;
    if(k==='boss'){ R.bosses++; heal(R,N.heal.boss); R.open=Math.min(ORDER.length,R.open+N.bossCell); if(R.floor<N.floors){ R.rk='boss'; if(R.bosses%2===1||R.bosses>6||!WP[R.wp].up[wupTier(R)]) R.lvp=(R.lvp|0)+1; else { R.phase='wup'; R.wopts=null; trait=true; } } }
    if(!trait){ R.opts=offer(R,3,k==='boss'?2:k==='elite'?1:0); if(k==='elite'&&!R.opts.some(x=>x.t==='t')) R.opts[2]=rollItem(R,1,1); R.rk=k; R.phase='reward'; }
    lvGate(R); };
  /* 레벨: 경험치가 차면 레벨이 오르고, 오른 만큼 유물 · 석판 셋 가운데 하나를 고른다(싸움이 끝난 뒤 보상보다 먼저) */
  const gainXp=(R,x)=>{ x=Number.isFinite(x)?Math.max(0,Math.min(1e6,Math.floor(x))):0; R.lv=R.lv||1; R.xp=(R.xp|0)+x; let g=0; while(R.xp>=lvNeed(R.lv)&&g++<99){ R.xp-=lvNeed(R.lv); R.lv++; R.lvp=(R.lvp|0)+1; } };
  const lvGate=R=>{ if(!(R.lvp>0)||R.phase==='end'||R.phase==='lvup') return; const L=offer(R,3,N.lv.up); if(!L.length){ R.lvp=0; return; } R.after=R.phase; R.phase='lvup'; R.lopts=L; };
  const lvDone=R=>{ R.lvp=Math.max(0,(R.lvp|0)-1); heal(R,N.lv.heal); const to=R.after||'reward'; R.lopts=null; R.after=null; R.phase=to; lvGate(R); };
  const lvPick=(R,i)=>{ if(R.phase!=='lvup'||!R.lopts||!R.lopts[i]) return '고를 수 없다'; if(!give(R,R.lopts[i])) return '보관함이 가득 찼다 · 먼저 가방에 놓거나 판매한다'; lvDone(R); return ''; };
  const lvSkip=R=>{ if(R.phase!=='lvup') return false; R.gold+=N.gold.skip; lvDone(R); return true; };
  const lvReroll=R=>{ if(R.phase!=='lvup'||R.dice<=0) return false; R.dice--; const L=offer(R,3,N.lv.up); if(L.length) R.lopts=L; return true; };
  /* 강화 제단: 가방이나 보관함의 유물 하나의 레벨을 +1(유물에 남는다). 최대 레벨이면 못 올린다 */
  const baseLv=it=>1+(it&&it.p|0);
  const enchant=(R,p)=>{ if(R.phase!=='altar'||!(R.alt>0)) return '올릴 수 없다'; const it=p&&(p[0]==='b'?R.bag[p[1]]:R.tray[p[1]]); if(!it||it.t!=='a') return '유물을 먼저 고른다'; if(baseLv(it)>=A[it.id].mx) return '이미 최대 레벨이다'; it.p=(it.p|0)+1; R.alt--; clampHp(R); if(R.alt<=0) next(R); return ''; };
  const altarLeave=R=>{ if(R.phase!=='altar') return false; R.alt=0; return next(R); };
  /* 모루: 다음 단계 마디 하나를 고른다(값 없음 · 건너뛸 수 없다). 고르면 길로 */
  const forge=(R,i)=>{ if(R.phase!=='forge') return false; const O=fgOpts(R); if(!O[i]) return false; R.fg=String(R.fg||'')+i; clampHp(R); return next(R); };
  const wupTier=R=>R.wup.filter(u=>u[0]==='s').length;
  const wup=(R,i)=>{ if(R.phase!=='wup'||!(i>=0&&i<3)) return false; { const t=wupTier(R); if(!WP[R.wp].up[t]||!WP[R.wp].up[t][i]) return false; R.wup.push(['s',t,i]); }
    R.wopts=null; clampHp(R); R.opts=offer(R,3,2); R.phase='reward'; return true; };
  const take=(R,i)=>{ if(R.phase!=='reward'||!R.opts||!R.opts[i]) return '고를 수 없다'; if(!give(R,R.opts[i])) return '보관함이 가득 찼다 · 먼저 가방에 놓거나 판매한다'; R.opts=null; if(R.first){ R.paths=[{k:'fight'}]; R.phase='path'; return ''; } next(R); return ''; };
  const skip=R=>{ if(R.phase!=='reward') return false; R.gold+=N.gold.skip; R.opts=null; if(R.first){ R.paths=[{k:'fight'}]; R.phase='path'; return true; } return next(R); };
  const reroll=R=>{ if(R.phase!=='reward'||R.dice<=0||!R.opts) return false; R.dice--; const k=R.rk; R.opts=offer(R,3,k==='boss'?2:k==='elite'||k==='chest'?1:0,R.first); return true; };
  const shopReroll=R=>{ if(R.phase!=='shop'||!R.shop) return '지금은 할 수 없다'; const c=N.price.reroll+N.price.rerollUp*(R.srr|0); if(R.gold<c) return '골드가 부족하다'; R.gold-=c; R.srr=(R.srr|0)+1; const U=R.shop.filter(it=>it.k); R.shop=mkShop(R).filter(it=>!it.k).concat(U); return ''; };
  const rerollCost=R=>N.price.reroll+N.price.rerollUp*(R.srr|0);
  const leave=R=>{ if(R.phase!=='shop') return false; return next(R); };
  /* 가방 옮기기: from · to = ['b',칸] 또는 ['t',보관 번호]. 서로 바꾼다 */
  const move=(R,from,to)=>{ const O=openSet(R.open); const get=p=>p[0]==='b'?R.bag[p[1]]:R.tray[p[1]]||null; const ok=p=>p[0]==='b'?O.has(p[1]):p[1]>=0&&p[1]<N.tray;
    if(!ok(from)||!ok(to)) return false; const a=get(from),b=get(to); if(!a) return false; if(from[0]===to[0]&&from[1]===to[1]) return false;
    const set=(p,v)=>{ if(p[0]==='b') R.bag[p[1]]=v||null; else { if(v) R.tray[p[1]]=v; else R.tray[p[1]]=null; } };
    set(to,a); set(from,b); R.tray=R.tray.filter(Boolean); clampHp(R); return true; };
  const sell=(R,p)=>{ const it=p[0]==='b'?R.bag[p[1]]:R.tray[p[1]]; if(!it) return 0; const g=N.sell[item(it).r]; if(p[0]==='b') R.bag[p[1]]=null; else R.tray.splice(p[1],1); R.gold+=g; clampHp(R); return g; };
  /* 가방 코드(4.8.0): 가방에 놓인 것을 글 한 줄로. 「NK1:」 + 칸마다 「종류+번호(~돌린 횟수)(+제단 레벨)」을 점으로 잇는다. 읽을 때는 하나라도 어긋나면 버린다 */
  const bagCode=R=>'NK1:'+R.bag.map(it=>it?it.t+it.id+((it.r|0)?'~'+(it.r&3):'')+((it.p|0)?'+'+(it.p|0):''):'').join('.').replace(/\.+$/,'');
  const bagFrom=code=>{ if(typeof code!=='string') return null; code=code.trim(); if(code.length>1200||code.slice(0,4)!=='NK1:') return null; const P=code.slice(4).split('.'); if(P.length>N.W*N.H) return null;
    const bag=new Array(N.W*N.H).fill(null); for(let i=0;i<P.length;i++){ if(!P[i]) continue; const m=/^([at])([a-z]\d{1,3})(?:~([0-3]))?(?:\+(\d))?$/.exec(P[i]); if(!m) return null; const it={t:m[1],id:m[2]}; if(!item(it)) return null;
      if(m[3]){ if(it.t!=='t') return null; it.r=+m[3]; } if(m[4]){ if(it.t!=='a'||+m[4]<1||1+(+m[4])>A[it.id].mx) return null; it.p=+m[4]; } bag[i]=it; } return bag; };
  const payout=R=>{ const f=R.done?N.floors:Math.max(0,R.floor-1); return {floor:R.floor,stone:Math.round((f*N.pay.stone[0]+R.bosses*N.pay.stone[1]+(R.done?N.pay.stone[2]:0))*(1+N.depth.stone[R.dep|0]/100)),coin:f*N.pay.coin[0]+R.bosses*N.pay.coin[1]}; };
  /* 저장에서 읽은 판이 온전한가(깨졌으면 버린다) */
  const okRun=R=>{ try{ if(R&&typeof R==='object'&&R.v===2&&Array.isArray(R.wup)){ R.wup=R.wup.filter(u=>Array.isArray(u)&&u[0]==='s'); R.wopts=null; if(R.phase==='lvup'){ R.phase=['reward','wup'].includes(R.after)?R.after:'reward'; R.lopts=null; R.after=null; } if(R.phase==='wup'&&!WP[R.wp].up[wupTier(R)]){ R.phase='reward'; } if(R.phase==='reward'&&!R.opts) R.opts=offer(R,3,0); R.v=3; }
      if(R&&typeof R==='object'&&R.v===3&&Array.isArray(R.bag)&&R.bag.length===30){ while(R.bag.length<N.W*N.H) R.bag.push(null); R.open=Math.max(N.open0,R.open|0); }   /* 4.5.0까지의 판(가로 6 × 세로 5): 칸 번호는 그대로이고 위 네 줄을 모두 연다 */
      if(R&&R.phase==='pact'&&!(Array.isArray(R.popts)&&R.popts.length&&R.popts.every(k=>PACT[k]))) return false; if(R&&R.pact!=null&&!PACT[R.pact]) return false; if(R&&R.garb!=null&&!GARB[R.garb]) return false;
      if(R&&R.phase==='event'&&!EV[R.ev]) return false; if(!R||typeof R!=='object'||R.v!==3||!WP[R.wp]||!Array.isArray(R.bag)||R.bag.length!==N.W*N.H||!Array.isArray(R.tray)) return false;
      for(const it of R.bag.concat(R.tray)) if(it&&it.t==='a'&&A[it.id]&&it.p>A[it.id].mx-1) it.p=A[it.id].mx-1;   /* v.0.0.4까지의 판: 줄어든 최대 레벨에 맞춘다 */
      for(const it of R.bag.concat(R.tray)) if(it&&(!item(it)||(it.p!=null&&!(it.t==='a'&&it.p>=0&&it.p<N.lvMax&&Number.isInteger(it.p))))) return false; if(!Number.isFinite(R.hp)||!Number.isFinite(R.gold)||!Number.isFinite(R.floor)||R.floor<0||R.floor>N.floors) return false;
      if(!['path','fight','reward','shop','rest','wup','lvup','altar','event','end','pact','forge'].includes(R.phase)) return false; if(R.phase==='lvup'&&(!Array.isArray(R.lopts)||!R.lopts.length||R.lopts.some(it=>!item(it))||!['reward','wup','path','forge'].includes(R.after))) return false; if(R.phase==='altar'&&!(R.alt>0)) return false; if(R.bhp!=null&&!(R.bhp>=0&&R.bhp<=999)) return false; if(!Array.isArray(R.wup)||R.wup.some(u=>!Array.isArray(u)||u[0]!=='s'||!WP[R.wp].up[u[1]]||!WP[R.wp].up[u[1]][u[2]])) return false;
      if(R.fg==null){ R.fg=''; delete R.wlv; if(Array.isArray(R.shop)) R.shop=R.shop.filter(it=>!it||it.k!=='forge'); }   /* v.0.0.3까지의 판: 옛 제련 단계는 버리고 모루를 다시 만난다 */ if(!fgOk(R.wp,R.fg)) return false; if(R.phase==='forge'&&!fgOpts(R).length) return false; if(R.dep!=null&&!(R.dep>=0&&R.dep<=N.depth.max)) return false; if(R.phase==='wup'&&!WP[R.wp].up[wupTier(R)]) return false;
      if(R.opts&&(!Array.isArray(R.opts)||R.opts.some(it=>!item(it)))) return false; if(R.shop&&(!Array.isArray(R.shop)||R.shop.some(it=>!it||(it.k?!['potion','dice','cell','ench','heal'].includes(it.k):!item(it))))) return false;
      stats(R); return true; }catch(e){ return false; } };
  return {N,ZONE,GARB,garbOk,garbNeed,descGarb,shopReroll,rerollCost,bagCode,bagFrom,ACOND,condOk,PACT,descPact,pactPick,KW,kwOf,FAMKW,lastRow,lvNeed,lvPick,lvSkip,lvReroll,gainXp,baseLv,enchant,altarLeave,EV,evNo,choose,drink,rotate,canRot,rotC,wupOf,wupTier,awake,PW,power,powerT,FG,FGF,fgPath,fgOpts,fgDesc,fgDue,fgDmg,wpName,forge,FAM,RAR,ST,A,T,SET,WP,ORDER,PATHN,rnd,pick,openSet,item,reach,calc,stats,fmt,descA,descT,descSet,valOf,metaOf,chapOf,isBoss,newRun,offer,give,go,priceOf,buy,rest,next,fought,wup,take,skip,reroll,leave,move,sell,payout,okRun,heal};
})();
if(typeof module!=='undefined') module.exports=NK;
