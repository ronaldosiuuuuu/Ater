"use strict";
/* ════════════════ 유희 — 카드 결투(엔진) ════════════════
   화면과 떨어진 순수 계산만 둔다(화면 · 함께 하기는 game/v2.9.0.js).
   · 덱: 일반 카드 8장 + 무기 2칸. 체력 30.
   · 한 턴에 칸 4개(앞 열 2 · 뒷 열 2). 앞 열과 뒷 열에 내 칸과 상대 칸이 하나씩 들어가고, 왼쪽에서 오른쪽으로(앞 열 → 뒷 열) 발동한다.
   · 쓴 카드는 레벨만큼 재사용 대기시간이 생기고, 턴이 시작될 때마다 1씩 준다. 낼 카드가 없으면 그 칸에는 일반 공격이 들어간다.
   · 카드 글에서 「앞 열의 카드」는 바로 앞 차례의 카드, 「뒷 열의 카드」는 바로 다음 차례의 카드를 뜻한다.
   판 상태 G는 글자 · 숫자만 담는다(그대로 복사해 컴퓨터가 앞을 내다보는 데 쓴다). */
const YH={HP:30,MAXT:40,DECKN:8,WPN:2,SUMMAX:6};
YH.TAG={A:'공격형',D:'방어형',S:'지원형',C:'조건형',X:'특수형',R:'무작위성'};
YH.SER=[['pub','공용'],['burn','화상'],['bleed','출혈'],['pois','맹독'],['prc','관통'],['holy','신성'],['max','맥스'],['mu','무신'],['mech','기계장치'],['sky','창공'],['kill','살해']];
YH.SOON=['빙결','색감','묘지기','깊은 꿈','규격외'];
YH.AIL={burn:'화상',bleed:'출혈',pois:'맹독'};
YH.SUM={angel:['천사',4],ser:['치천사',2],dom:['신역',8]};
YH.EQ=['검','창','방패','활'];
/* 상태 풀이(딱지를 누르면 보인다) */
YH.STD={burn:'화상 · 매 턴 시작할 때 체력을 2 잃는다. 숫자는 남은 턴.',bleed:'출혈 · 매 턴 시작할 때 남은 턴 수만큼 체력을 잃는다.',pois:'맹독 · 끝나는 순간 지속된 턴 x 2 만큼 체력을 잃는다. 숫자는 남은 턴.',guard:'수비 · 매 턴 시작할 때 보호막을 2 얻는다.',dark:'암막 · 내 카드와 그 효과가 상대에게 보이지 않는다.',void:'공허의 업화 · 양쪽의 지원형 카드가 막히고, 건 사람은 피해를 주는 대신 그만큼 보호막을 얻는다.',voidAfter:'업화의 여운 · 상대가 화상으로 잃는 체력이 1 늘어난다.',ward:'빛의 가호 · 화상 · 출혈 · 맹독으로 체력을 잃지 않는다.',fight:'투쟁 · 주는 피해가 1 늘어난다.',storm:'폭풍 · 피해를 줄 때 50% 확률로 1 더 준다.',cross:'구원의 십자가 · 카드가 쓰일 때마다 체력을 1 회복한다.',chun:'천살 · 공격형 카드를 쓰면 체력 1을 잃고 피해 2를 더 준다. 다른 카드를 쓰면 체력 2를 잃는다. 끝나지 않는다.',eq:'장비 · 무신 카드의 효과가 장비에 따라 달라진다. 숫자는 남은 턴.',hero:'영웅 포인트 · 맥스 카드가 쓴다. 모험의 시작으로 모은다.',pred:'예측 성공 횟수 · 앞은 무한셈, 뒤는 역산.',sky:'이번 결투에서 창공 상태로 만든 카드 수 · 10이 되면 대기 순환이 발동한다.',seal:'봉인 · 다음에 쓰는 카드의 재사용 대기시간이 2배가 된다.',sum:'소환물 · 상대는 공격형 카드로 본체 대신 소환물을 겨눌 수 있다.',sh:'보호막 · 피해를 대신 받는다. 화상 같은 체력 소모는 막지 못한다.'};
/* 지금 내면 조건이 맞는지 미리 보기(차례 중에 달라질 수 있는 것은 넣지 않는다). me · op는 YH.view의 me · op */
YH.COND={fblast:(m,o)=>o.st.burn>0,erupt:(m,o)=>o.st.burn>=3,hemo:(m,o)=>o.st.bleed>=3,surge:(m,o)=>o.st.pois>0,inject:(m,o)=>o.st.pois===1,pburst:(m,o)=>o.st.pois>=3,crush:(m,o)=>o.sh>0,sacri:m=>m.sum.some(s=>s.k==='angel'),gmax:m=>m.mx===4,merc:m=>m.hero>=1,fate:m=>m.hero>=1,trial:m=>m.hero>=5,mwar:m=>!!m.eq,mart:m=>!m.eq,mbox:m=>!m.eq,proof:m=>m.ci>0||m.cv>0,cycle:m=>m.sky>=10};
YH.condOk=function(id,m,o){ const c=YH.C[id]; if(!c) return true; if(c.t.includes('S')&&id!=='void'&&(m.st.void>0||o.st.void>0)) return false; const f=YH.COND[id]; return f?!!f(m,o):true; };
/* 카드: 이름 · 레벨 · 종류 · 계열 · 글 */
YH.C={
 basic:['일반 공격',0,'AC','pub','조건 : 낼 수 있는 카드가 없을 때 빈 칸에 자동으로 들어갑니다.\n효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ 대신, 체력을 1 만큼 소모합니다.'],
 stab:['찌르기',2,'A','pub','효과 : 적에게 2 만큼의 피해를 입힙니다.'],
 aid:['응급처치',2,'D','pub','효과 : 체력을 1 만큼 회복합니다.'],
 guard:['수호',3,'D','pub','효과 : 보호막을 2 만큼 획득합니다.'],
 stance:['수비태세',5,'S','pub','효과 : 2 턴 동안 수비 상태를 획득합니다.\n* 수비 상태는 매 턴 시작할 때마다 보호막을 2 만큼 획득합니다.'],
 grace:['신의 은총',5,'S','pub','효과 : 체력을 3 만큼 회복합니다.'],
 dark:['암막',5,'SX','pub','효과 : 3 턴 동안 암막 상태를 획득합니다.\n* 암막 상태는 지속시간 동안 내 카드와 그 효과가 상대에게 공개되지 않습니다.'],
 counter:['반격',5,'AC','pub','조건 : 앞 열의 카드 종류가 공격형일 경우에만 효과가 발동됩니다.\n효과 : 적에게 방금 받은 피해 + 2 만큼의 피해를 입힙니다.'],
 beacon:['반격의 봉화',5,'D','pub','효과 : 보호막을 앞 열의 카드 갯수 x 1 만큼 획득합니다.\n┗ 해당 카드가 가장 앞 열에서 발동될 경우 대신, 체력을 1 만큼 회복합니다.'],
 kalei:['만화경',6,'AX','pub','효과 : 앞 열의 카드 효과를 그대로 복사합니다.\n┗ 해당 카드가 조건형일 경우, 대신 적에게 4 만큼의 피해를 입힙니다.'],
 refr:['굴절',7,'X','pub','효과 : 모든 카드의 배열을 새롭게 결정한 뒤 차례를 재시작합니다.\n┗ 이 과정에서 이미 사용된 카드일 경우에도 다시 발동될 수 있습니다.'],
 ember:['불씨',2,'S','burn','효과 : 적에게 1 턴 동안 화상 상태를 부여합니다.\n* 화상 상태인 적은 매 턴 시작할 때마다 체력을 2 만큼 소모합니다.'],
 fblast:['화염 폭발',4,'AC','burn','조건 : 상대가 화상 상태일 경우에만 효과가 발동됩니다.\n효과 : 적에게 2 만큼의 피해를 입히고 추가로 1 턴 동안 화상 상태를 부여합니다.'],
 arson:['불지르기',5,'S','burn','효과 : 적에게 2 턴 동안 화상 상태를 부여합니다.'],
 burnt:['번제',6,'SC','burn','효과 : 적에게 1 턴 동안 화상 상태를 부여합니다.\n┗ 이번 턴에 지원형 카드를 함께 사용할 경우 적에게 추가로 1 턴 동안 화상 상태를 부여합니다.'],
 erupt:['대분화',7,'AC','burn','조건 : 상대가 화상 상태의 남은 지속시간이 3 턴 이상일 경우에만 효과가 발동됩니다.\n효과 : 상대에게 남은 화상 상태의 지속시간 x 2 만큼의 피해를 입힙니다.'],
 void:['공허의 업화',8,'S','burn','효과 : 3 턴 동안 공허의 업화 상태를 획득하며, 모든 지원형 카드의 효과가 발동되지 않습니다.\n┗ 또한, 공허의 업화 상태에서 피해를 입히지 못하며, 보호막을 피해량 만큼 획득합니다.\n* 공허의 업화가 종료되었을 경우 5 턴 동안 화상으로 인한 피해가 체력을 + 1 만큼 추가 소모합니다.'],
 weak:['약점 공격',4,'AS','bleed','효과 : 적에게 1 만큼의 피해를 입히고 추가로 2 턴 동안 출혈 상태를 부여합니다.\n* 출혈 상태인 적은 매 턴 시작할 때마다 체력을 "출혈 상태의 남은 시간 x 1" 만큼 소모합니다.'],
 hemo:['대출혈',5,'AC','bleed','조건 : 상대가 출혈 상태의 남은 지속시간이 3 턴 이상일 경우에만 효과가 발동됩니다.\n효과 : 적에게 6 만큼의 피해를 입히며 출혈 상태를 제거합니다.'],
 fang:['독니',3,'ASC','pois','효과 : 적에게 1 만큼의 피해를 입힙니다.\n┗ 적이 맹독 상태인 경우, 추가로 1 턴 동안 맹독 상태를 부여합니다.\n* 맹독 상태인 적의 효과가 종료되었을 경우 체력을 "맹독 상태의 지속된 시간 x 2" 만큼 소모합니다.'],
 surge:['치솟는 독',3,'AC','pois','조건 : 상대가 맹독 상태일 경우에만 효과가 발동됩니다.\n효과 : 적에게 2 + 맹독 상태의 남은 지속시간 만큼의 피해를 입힙니다.'],
 mist:['독무',4,'DS','pois','효과 : 보호막을 2 만큼 획득합니다.\n┗ 이번 턴이 종료될 때까지, 보호막이 파괴된다면 추가로 적에게 1 턴 동안 맹독 상태를 부여합니다.'],
 inject:['지속 주입',4,'S','pois','조건 : 상대가 맹독 상태의 남은 지속시간이 1 턴 일 경우에만 효과가 발동됩니다.\n효과 : 적에게 추가로 2 턴 동안 맹독 상태를 부여합니다.'],
 toxic:['중독',6,'S','pois','효과 : 적에게 2 턴 동안 맹독 상태를 부여합니다.\n* 맹독 상태인 적의 효과가 종료되었을 경우 체력을 "맹독 상태의 지속된 시간 x 2" 만큼 소모합니다.'],
 pburst:['맹독 폭발',8,'ASC','pois','조건 : 상대가 맹독 상태의 남은 지속시간이 3 턴 이상일 경우에만 효과가 발동됩니다.\n효과 : 남은 맹독 상태의 지속시간을 2 배로 증가시킵니다.'],
 tooth:['송곳니',2,'A','prc','효과 : 적에게 1 만큼의 피해를 입힙니다.\n┗ 적의 보호막이 존재할 경우 + 1 만큼의 추가 피해를 입힙니다.'],
 guill:['단두대',4,'A','prc','효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ 적의 체력이 20 이하일 경우 + 2 만큼의 추가 피해를 입힙니다.'],
 pierce:['장갑 관통',5,'A','prc','효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ 적의 보호막이 존재할 경우 + 3 만큼의 추가 피해를 입힙니다.'],
 crush:['분쇄자',6,'AC','prc','조건 : 적에게 보호막이 존재할 경우에만 효과가 발동됩니다.\n효과 : 적에게 5 만큼의 피해를 입힙니다.\n┗ 만약 해당 효과로 적의 보호막이 사라졌을 경우 이 카드의 재사용 대기시간을 2 턴 감소시킵니다.'],
 inf:['무한 찌르기',6,'AR','prc','효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ 50% 확률로 무한 찌르기를 재사용합니다.'],
 slight:['서글픈 빛',2,'AS','holy','효과 : 적에게 1 만큼의 피해를 입힙니다.\n┗ 무언가 소환되어 있다면, 해당 소환물의 체력을 1 만큼 회복합니다.'],
 sacri:['희생 전도',3,'AC','holy','조건 : 천사가 소환되어 있는 상태일 경우에만 효과가 발동됩니다.\n효과 : 첫 번째 상태 이상을 천사에게 대신 적용합니다.\n┗ 그 후 "해당 상태 이상의 지속시간" 만큼 적에게 피해를 입힙니다.\n* 상태 이상을 넘겨받은 천사는 그 시간 동안 매 턴마다 피해를 2 만큼 받습니다.'],
 bless:['빛의 가호',4,'DS','holy','효과 : 상태 이상으로 인한 피해를 1 턴 동안 받지 않습니다.\n┗ 자신의 체력이 상대보다 낮을 경우, 체력을 2 만큼 회복합니다.'],
 angel:['주품천사',4,'S','holy','효과 : 체력을 4 만큼 가진 천사를 소환합니다.\n┗ 턴 종료시 천사가 생존하고 있다면, 자신의 체력을 1 만큼 회복합니다.\n* 상대는 피해를 입힐 때, 어떤 대상에게 피해를 입힐 지 선택할 수 있습니다.'],
 bapt:['세례받음',5,'S','holy','효과 : 첫 번째 상태 이상의 지속시간을 절반만큼 감소시킵니다.\n┗ 만약 상태 이상이 없다면, 가장 많이 다친 소환물의 체력을 최대치로 회복시킵니다.'],
 four:['사대천사',6,'X','holy','효과 : 체력을 2 만큼 가진 치천사를 4 마리 소환합니다.\n┗ 턴 종료시 치천사가 생존하고 있다면, 그 수만큼 양 플레이어에게 피해를 입힙니다.\n* 상대는 피해를 입힐 때, 어떤 대상에게 피해를 입힐 지 선택할 수 있습니다.'],
 deny:['신의 부정',8,'S','holy','효과 : 체력을 8 만큼 가진 신역을 소환합니다.\n┗ 신역이 생존하고 있다면, 내 쪽의 무언가가 체력을 회복할 때마다 적에게 1 만큼의 피해를 입힙니다.\n* 상대는 피해를 입힐 때, 어떤 대상에게 피해를 입힐 지 선택할 수 있습니다.'],
 gmax:['위대한 맥스',10,'C','max','조건 : 결투 진행중 아래의 카드를 모두 발동시킨 적이 있을 경우에만 효과가 발동됩니다.\n` 모험의 시작 ` , ` 용병들의 꿈 ` , ` 정해진 운명 ` , ` 다가온 시련 `\n효과 : 사용자는 결투에서 승리합니다.'],
 adv:['모험의 시작',2,'X','max','효과 : {영웅} 포인트를 1 획득합니다.'],
 merc:['용병들의 꿈',3,'ADC','max','조건 : {영웅} 포인트를 1 소모해야만 효과가 발동됩니다.\n효과 : 적에게 2 만큼의 피해를 입히고 체력을 1 만큼 회복합니다.'],
 fate:['정해진 운명',5,'DC','max','조건 : {영웅} 포인트를 1 소모해야만 효과가 발동됩니다.\n효과 : 보호막을 4 만큼 획득합니다.'],
 trial:['다가온 시련',6,'C','max','조건 : {영웅} 포인트를 5 소모해야만 효과가 발동됩니다.\n효과 : 체력을 5 만큼 소모합니다.'],
 kal:['파괴신 칼리우스의 창',10,'AX','max','효과 : 적에게 5 만큼의 피해를 입힙니다.\n┗ 이 카드 앞 열과 뒷 열의 카드 효과를 무력화시킵니다.'],
 pas:['시계신 파스테른의 손',10,'X','max','효과 : 이 카드를 제외한 모든 카드의 재사용 대기시간을 초기화합니다.\n┗ 단, 다음 차례에 사용하게 되는 카드의 재사용 대기시간은 2배가 됩니다.'],
 nor:['운명신 노리엔의 바늘',10,'AX','max','효과 : 상대가 결투에서 사용했던 모든 카드의 재사용 대기시간을 1 증가시킵니다.\n┗ 만약 모든 카드가 해당될 경우, 적에게 4 만큼의 추가 피해를 입힙니다.'],
 via:['절망신 비아누스의 눈',10,'A','max','효과 : 상대가 현재 사용할 수 있는 모든 카드 x 2 만큼의 피해를 입힙니다.\n┗ 만약 모든 카드를 사용할 수 있을 경우, 자신이 그 피해를 받습니다.'],
 mfist:['무신의 권',2,'A','mu','효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ 착용중인 {장비} 가 검 혹은 창이라면 + 2 만큼의 추가 피해를 입힙니다.'],
 mbox:['무예의 함',3,'XR','mu','효과 : 검 , 활 , 창 , 방패중 하나의 {장비} 를 3 턴 동안 무작위로 장착합니다.\n┗ 이미 {장비} 를 착용하고 있다면 효과가 적용되지 않습니다.'],
 mkick:['무신의 각',3,'A','mu','효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ {장비} 를 착용중이었다면 그 효과를 해제하고 + 2 만큼의 추가 피해를 입힙니다.'],
 mwar:['무신투쟁',5,'ADSC','mu','효과 : 착용중인 {장비} 가 검 혹은 창이라면 {투쟁} 버프를 3 턴 동안 획득합니다.\n┗ 착용중인 {장비} 가 방패라면 보호막을 6 만큼 획득합니다.\n┗ 착용중인 {장비} 가 활이라면 적에게 5 만큼의 피해를 입힙니다.\n* {투쟁 : 효과가 지속되는 동안 상대에게 입히는 피해가 추가로 + 1 증가합니다.}'],
 msword:['무신의 검',5,'A','mu','효과 : 착용중인 {장비} 가 검이라면 적에게 1 만큼의 피해를 4 번 입힙니다.\n┗ 이외의 경우 4 만큼의 피해를 입힙니다.'],
 mart:['무신병법',6,'DXC','mu','조건 : {장비} 를 착용하지 않은 상태일 경우에만 효과가 발동됩니다.\n효과 : 보호막을 4 만큼 획득합니다.'],
 mpeak:['무의 극한',7,'AD','mu','효과 : 착용중인 {장비} 가 검이라면 적에게 6 만큼의 피해를 입힙니다.\n┗ 착용중인 {장비} 가 창이라면 적의 모든 보호막을 파괴합니다.\n┗ 착용중인 {장비} 가 방패라면 보호막을 6 만큼 획득합니다.\n┗ 착용중인 {장비} 가 활이라면 이후 적이 사용할 카드를 봉인시킵니다. ( 봉인 : 재사용 대기시간 2 배 )'],
 count:['무한셈',2,'DC','mech','효과 : 다음으로 적이 사용할 카드 타입을 예측합니다.\n┗ 성공시 체력을 1 만큼 회복합니다.'],
 add:['덧붙임',2,'AC','mech','효과 : 적에게 1 만큼의 피해를 입힙니다.\n┗ 무한셈에 성공한 적이 있다면, 추가로 2 만큼의 피해를 입힙니다.'],
 trace:['궤적',3,'AC','mech','효과 : 적에게 1 + {무한셈 성공 횟수} 만큼의 피해를 입힙니다.'],
 inv:['역산',3,'XC','mech','효과 : 뒷 열의 카드 타입을 예측합니다.\n┗ 성공시 해당 카드의 효과를 무력화합니다.\n* 뒷 열의 카드가 상대의 카드일 때만 성공할 수 있습니다.'],
 proof:['가치 증명',4,'XC','mech','효과 : 무한셈에 성공한 적이 있다면, 체력을 2 만큼 회복합니다.\n┗ 역산에 성공한 적이 있다면, 추가로 3 만큼의 피해를 입힙니다.'],
 rel:['상대성 이론',6,'XC','mech','효과 : 다음 턴이 되면, 상대가 사용할 카드를 미리 확인한 뒤 카드를 결정합니다.\n┗ 무한셈과 역산에 모두 성공한 적이 있다면, 배열 또한 원하는 대로 수정합니다.'],
 breeze:['산들바람',2,'XC','sky','조건 : 이번 턴에 창공 상태가 된 카드가 있어야만 효과가 발동됩니다.\n효과 : 발동 시점에 창공 상태인 모든 카드들의 재사용 대기시간을 1 턴 만큼 감소시킵니다.\n* 창공 상태인 카드는 다음 턴 시작시, 가장 앞 열에 이 카드가 추가된 채 효과를 발동합니다.'],
 west:['서풍',3,'A','sky','효과 : 이 카드가 창공 상태가 됩니다.\n┗ 적에게 2 만큼의 피해를 입힙니다.\n* 창공 상태인 카드는 다음 턴 시작시, 가장 앞 열에 이 카드가 추가된 채 효과를 발동합니다.\n* 창공 상태로 다시 발동한 카드는 그 발동으로는 다시 창공 상태가 되지 않습니다.'],
 north:['북풍',3,'D','sky','효과 : 다음으로 사용하는 자신의 카드가 창공 상태가 됩니다.\n┗ 보호막을 2 만큼 획득합니다.'],
 sail:['순풍만범',4,'SC','sky','조건 : 이 카드가 창공 상태가 되어야만 효과가 발동됩니다.\n효과 : 모든 상태이상의 남은 지속시간을 1 턴 만큼 감소시킵니다.\n┗ 이후 {폭풍} 버프를 3 턴간 획득합니다.\n* {폭풍 : 효과가 지속되는 동안 적에게 피해를 입힐 시 50% 확률로 + 1 만큼의 피해를 추가로 입힙니다. }'],
 turb:['난기류',5,'X','sky','효과 : 이 카드로부터 뒷 열인 자신의 모든 카드를 창공 상태로 만듭니다.\n┗ 이후 창공 상태로 만든 카드 한 장당 적에게 1 만큼의 피해를 입힙니다.'],
 gust:['몰아치는 바람',6,'AC','sky','효과 : 적에게 1 만큼의 피해를 입힙니다.\n┗ 발동 시점에 창공 상태였던 카드가 있다면, 그 수만큼 추가로 효과를 발동합니다.'],
 cycle:['대기 순환',10,'AC','sky','조건 : 자신이 게임 중 창공 상태로 만든 카드가 10 장 이상이어야만 효과가 발동됩니다.\n효과 : 적에게 게임 중 창공 상태가 되었던 카드 수 x 1 만큼의 피해를 입힙니다.'],
 k1:['일살',3,'A','kill','효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ 자신의 체력이 15 이하일 경우, 체력을 2 만큼 회복합니다.'],
 k4:['사살',3,'A','kill','효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ 자신의 체력이 15 이하일 경우, 상대 소환물에게 2 배의 피해를 입힙니다.'],
 k6:['육연살',3,'A','kill','효과 : 체력을 3 만큼 소모하고 적에게 4 만큼의 피해를 입힙니다.\n┗ 자신의 체력이 15 이하일 경우, 체력을 소모하지 않습니다.'],
 k10:['십차살',4,'A','kill','효과 : 적에게 2 만큼의 피해를 입힙니다.\n┗ 자신의 체력이 15 이하일 경우, 적의 보호막에게 3 배의 피해를 입힙니다.'],
 k100:['백귀사살',5,'A','kill','효과 : 적에게 3 만큼의 피해를 입힙니다.\n┗ 자신의 체력이 15 이하일 경우, 적에게 존재하는 이로운 상태 효과를 모두 제거합니다.\n* 제거할 수 없는 상태 효과(천살)일 경우, 적에게 추가로 1 만큼의 피해를 입힙니다.'],
 kmyul:['멸살',7,'A','kill','효과 : 적에게 4 만큼의 피해를 입힙니다.\n┗ 자신의 체력이 15 이하일 경우, 서로의 체력 차이만큼 적에게 추가 피해를 입힙니다.\n* 서로 동일한 체력을 보유하고 있을 경우, 적에게 1 만큼의 추가 피해를 입힙니다.'],
 kup:['천살의 업',10,'A','kill','효과 : 영구적으로 지속되는 천살 상태를 획득합니다.\n┗ 만약 상대에게 소환물이 있다면, 모든 소환물을 처치하고 그 수만큼 체력을 회복합니다.\n* {천살 : 효과가 지속되는 동안 공격형 카드 사용시 체력을 1 소모하고 적에게 2 만큼의 피해를 입힙니다. }\n* 해당 효과 지속중 공격형을 제외한 카드를 사용했을 시 체력을 2 만큼 소모합니다.']
};
for(const k in YH.C){ const a=YH.C[k]; YH.C[k]={id:k,n:a[0],lv:a[1],t:a[2],g:a[3],d:a[4]}; }
/* 무기: 이름 · 주(m)/보조(s) · 쓰는 법(act: 고르는 때 눌러 쓴다 · pas: 저절로) · 계열 · 글 · 한마디 */
YH.W={
 wdag:['쇠약의 단검','m','act','맹독 계열','효과 : 적에게 1 턴 동안 맹독 상태를 부여합니다.\n┗ 효과 발동 전, 적이 이미 맹독 상태라면 남은 지속시간 x 1 만큼의 피해를 입힙니다.','늙고 병들어도 아름다운건 한 순간뿐.'],
 wcross:['구원의 십자가','m','act','신성 계열','효과 : 이번 턴과 다음 턴까지 서로 카드를 사용할 때마다 자신의 체력을 1 만큼 회복합니다.','기도하리라. 무엇이든 상관없으니, 나 자신만을 위하여.'],
 wgod:['신살자의 검','m','pas','맥스 시리즈','조건 : 적과 자신의 체력이 10 이상 차이나는 동안 효과가 발동됩니다.\n효과 : 적이 사용하는 모든 체력 회복 효과를 무효화하고 자신에게 적용합니다.','꽃과 같이 피어나, 별과 하늘을 품은채 저물었다.'],
 warm:['무신의 무장','m','act','무신 시리즈','효과 : 짝수가 되는 턴마다 아래의 효과중 한 가지를 선택해 사용할 수 있습니다.\n· 무신의 검 : 적에게 1 만큼의 고정 피해 + 장비 {검} 1 턴\n· 무신의 창 : 적에게 2 만큼의 피해 + 장비 {창} 1 턴\n· 무신의 방패 : 보호막 2 + 장비 {방패} 1 턴\n· 무신의 활 : 적에게 1 턴 동안 출혈 + 장비 {활} 1 턴','모든 생명의 종말 끝에는, 나와 내 무구도 사라지리라 믿는다.'],
 wpen:['공학의 깃펜','m','pas','기계장치 시리즈','조건 : 상대성 이론의 추가 효과 발동에 성공했을 시 효과가 발동됩니다.\n효과 : 가장 뒷 열에 자신이 사용할 수 있는 카드 슬롯을 1 칸 추가합니다.','의문, 기계는 창조할 수 있는가에 대한 답변.'],
 wspear:['천공의 창','m','act','창공 시리즈','효과 : 이번 턴의 자신의 모든 카드를 다음 턴에 창공 상태로 재사용합니다.','비상하리라. 한없이 날아오른 끝에서 너를 마주하며.'],
 wfoot:['피투성이 발','m','pas','살해 시리즈','조건 : 턴이 끝났을 때 자신의 체력이 정확히 15일 경우 효과가 발동됩니다.\n효과 : 남은 재사용 대기시간이 가장 긴 카드 2 장의 재사용 대기시간을 초기화합니다.\n* 재사용 대기시간이 동일한 경우, 레벨이 높은 카드를 우선하여 초기화합니다.','그 발자취가 이끄는 곳에는 피와 살점만이 흘러내린다.'],
 wshield:['기사의 방패','s','pas','방어 계열','효과 : 최대체력을 5 만큼 증가시킵니다.',''],
 weye:['예언자의 눈','s','pas','공격 계열','효과 : 예측에 성공할 때마다 적에게 1 만큼의 피해를 입힙니다.','']
};
for(const k in YH.W){ const a=YH.W[k]; YH.W[k]={id:k,n:a[0],main:a[1]==='m',act:a[2]==='act',g:a[3],d:a[4],q:a[5]}; }
YH.has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
YH.okDeck=d=>!!d&&Array.isArray(d.c)&&d.c.length===YH.DECKN&&new Set(d.c).size===YH.DECKN&&d.c.every(k=>YH.has(YH.C,k)&&k!=='basic')&&Array.isArray(d.w)&&d.w.length<=YH.WPN&&new Set(d.w).size===d.w.length&&d.w.every(k=>YH.has(YH.W,k));
/* 추천 덱(컴퓨터도 이 가운데서 고른다) */
YH.PRE=[
 {n:'불길',c:['ember','fblast','arson','burnt','erupt','stab','guard','aid'],w:['wshield','wcross']},
 {n:'맹독',c:['toxic','fang','surge','inject','mist','pburst','stab','guard'],w:['wdag','wshield']},
 {n:'관통',c:['tooth','guill','pierce','inf','stab','weak','guard','aid'],w:['wshield','wcross']},
 {n:'신성',c:['angel','four','deny','slight','bless','grace','aid','guard'],w:['wcross','wshield']},
 {n:'무신',c:['mbox','mfist','mkick','mwar','msword','mpeak','stab','guard'],w:['warm','wshield']},
 {n:'기계장치',c:['count','add','trace','inv','proof','rel','stab','guard'],w:['weye','wpen']},
 {n:'창공',c:['west','north','breeze','sail','turb','gust','cycle','stab'],w:['wspear','wshield']},
 {n:'살해',c:['k1','k4','k6','k10','k100','kmyul','stab','aid'],w:['wfoot','wgod']},
 {n:'모험',c:['adv','merc','fate','trial','gmax','stab','aid','guard'],w:['wshield','wcross']}
];

/* ───────── 판 만들기 ───────── */
YH.newP=function(d,name){ const p={name:name||'',hp:YH.HP,max:YH.HP,sh:0,deck:d.c.map(id=>({id,cd:0,used:0,seen:0})),wp:d.w.map(id=>({id,used:0,seen:0})),
   st:{burn:0,bleed:0,pois:0,guard:0,dark:0,void:0,voidAfter:0,ward:0,fight:0,storm:0,chun:0,cross:0},poisT:0,ail:[],eq:null,sum:[],hero:0,cnt:{inf:0,inv:0},sky:{made:0,next:[]},skyMark:0,fired:{},pred:'',relNext:0,slots:2,seal:0,pasNext:0,pasNow:0,mist:0};
  if(d.w.includes('wshield')){ p.max+=5; p.hp+=5; } return p; };
YH.newGame=function(d0,d1,o){ o=o||{}; const G={v:1,turn:0,rs:(o.seed==null?Math.floor(Math.random()*2147483647):o.seed)|0,P:[YH.newP(d0,o.n0),YH.newP(d1,o.n1)],first:o.first===1?1:0,lay:[],skyQ:[],sub:[null,null],peek:-1,arrOk:0,log:[],show:[],over:null,ph:'pick',uid:1,took:[0,0],tookPrev:[0,0],cur:null};
  YH.begin(G); return G; };
YH.clone=G=>JSON.parse(JSON.stringify(G));
YH.rnd=function(G){ let t=(G.rs=(G.rs+0x6D2B79F5)|0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
{ const rnd=YH.rnd,C=YH.C;
  const snap=G=>[G.P[0].hp,G.P[0].sh,G.P[1].hp,G.P[1].sh];
  const say=(G,w,s)=>{ const e={k:'t',w,s,h:snap(G)}; if(G.cur&&G.cur.hid) e.mo=G.cur.o; G.log.push(e); };
  const check=G=>{ if(G.over) return true; if(G.hold) return false; const a=G.P[0].hp<=0,b=G.P[1].hp<=0; if(a||b){ G.over={w:a&&b?-1:a?1:0,why:'체력이 다했다'}; return true; } return false; };
  const sumN=s=>YH.SUM[s.k][0];
  /* 피해: 보호막이 먼저 막는다. fixed는 보호막을 무시한다. raw는 투쟁 · 폭풍 · 공허의 업화를 타지 않는다 */
  function hit(G,o,amt,opt){ opt=opt||{}; if(G.over) return 0; const a=G.P[o],ti=opt.to==null?1-o:opt.to,t=G.P[ti]; let n=Math.max(0,Math.round(amt));
    if(!opt.raw){ if(a.st.fight>0) n+=1; if(a.st.storm>0&&rnd(G)<.5) n+=1; if(a.st.void>0){ if(n>0){ a.sh+=n; say(G,o,'공허의 업화 · 피해 대신 보호막 '+n); } return 0; } }
    if(n<=0) return 0;
    const e=G.cur,want=opt.sum!=null?opt.sum:(e&&e.o===o&&ti===1-o?e.tg||0:0),s=want?t.sum.find(x=>x.u===want):null;
    if(s){ const k=n*(opt.sumX||1); s.hp-=k; say(G,o,sumN(s)+'에게 피해 '+k+(s.hp<=0?' · 쓰러뜨렸다':'')); if(s.hp<=0) t.sum.splice(t.sum.indexOf(s),1); return k; }
    let ab=0,rest=n; if(!opt.fixed&&t.sh>0){ const x=opt.shX||1; ab=Math.min(t.sh,n*x); t.sh-=ab; rest=Math.max(0,n-Math.ceil(ab/x)); }
    t.hp-=rest; G.took[ti]+=n; say(G,o,(ti===o?'자신에게 ':'적에게 ')+(opt.fixed?'고정 ':'')+'피해 '+n+(ab?' (보호막이 '+ab+' 막음)':''));
    if(ab&&t.sh===0&&t.mist){ t.mist=0; ail(G,1-ti,'pois',1,ti); }
    check(G); return n; }
  function lose(G,i,n,why,status){ const p=G.P[i]; if(n<=0||G.over) return; if(status&&p.st.ward>0){ say(G,i,why+' · 빛의 가호가 막았다'); return; } p.hp-=n; say(G,i,(why?why+' · ':'')+'체력 '+n+' 소모'); check(G); }
  const godOn=(G,i)=>G.P[i].wp.some(w=>w.id==='wgod')&&Math.abs(G.P[0].hp-G.P[1].hp)>=10;
  function domain(G,i){ if(G.P[i].sum.some(s=>s.k==='dom')){ say(G,i,'신역이 응답한다'); hit(G,i,1,{raw:1,sum:0}); } }
  function heal(G,i,n){ if(n<=0||G.over) return; if(godOn(G,1-i)){ const w=G.P[1-i].wp.find(x=>x.id==='wgod'); w.seen=1; say(G,1-i,'신살자의 검 · 적의 회복을 빼앗는다'); i=1-i; } const p=G.P[i],b=p.hp; p.hp=Math.min(p.max,p.hp+n); say(G,i,p.hp>b?'체력 '+(p.hp-b)+' 회복':'체력이 가득하다'); domain(G,i); }
  function shd(G,i,n){ G.P[i].sh+=n; say(G,i,'보호막 '+n+' 획득'); }
  /* 상태 이상 걸기: i가 걸리는 쪽 */
  function ail(G,i,k,n,by){ const p=G.P[i]; p.st[k]+=n; if(!p.ail.includes(k)) p.ail.push(k); say(G,by==null?1-i:by,'적에게 '+YH.AIL[k]+' '+n+'턴 (남은 '+p.st[k]+'턴)'); }
  const firstAil=p=>p.ail.find(k=>p.st[k]>0)||'';
  const poisEnd=(G,i)=>{ const p=G.P[i],t=p.poisT; p.poisT=0; if(t>0) lose(G,i,t*2,'맹독이 터졌다',true); };
  function summon(G,i,k,n){ const p=G.P[i]; let made=0; for(let j=0;j<n&&p.sum.length<YH.SUMMAX;j++){ p.sum.push({u:G.uid++,k,hp:YH.SUM[k][1],max:YH.SUM[k][1],dot:0}); made++; } say(G,i,YH.SUM[k][0]+(made>1?' '+made+'마리':'')+(made?' 소환':' 소환 실패 · 자리가 없다')); return made>0; }
  function mkSky(G,e){ if(e.sky||e.skyMade) return false; const p=G.P[e.o]; e.skyMade=1; p.sky.made++; p.sky.next.push({id:e.id,di:e.di}); say(G,e.o,C[e.id].n+' · 창공 상태가 된다'); return true; }
  const skyCnt=(G,o)=>G.seq.filter(x=>!x.gone&&x.o===o&&(x.sky||x.skyMade)).length;
  function predRes(G,i,ok,kind){ const p=G.P[i]; if(!ok){ say(G,i,'예측 실패'); return; } p.cnt[kind]++; say(G,i,'예측 성공'); if(kind==='inf') heal(G,i,1); const w=p.wp.find(x=>x.id==='weye'); if(w&&!G.over){ w.seen=1; say(G,i,'예언자의 눈'); hit(G,i,1,{raw:1,sum:0}); } }
  const live=G=>G.seq.filter(x=>!x.gone);
  const prevE=(G,e)=>{ const L=live(G),i=L.indexOf(e); return i>0?L[i-1]:null; };
  const nextE=(G,e)=>{ const L=live(G),i=L.indexOf(e); return i>=0&&i<L.length-1?L[i+1]:null; };
  const eqIs=(p,...k)=>!!p.eq&&k.includes(p.eq.k);
  const low=p=>p.hp<=15;

  /* ───────── 카드 효과: 발동하지 않았으면 false ───────── */
  const FX=YH.FX={
   basic(G,e,o){ hit(G,o,2); lose(G,o,1,''); },
   stab(G,e,o){ hit(G,o,2); }, aid(G,e,o){ heal(G,o,1); }, guard(G,e,o){ shd(G,o,2); },
   stance(G,e,o){ G.P[o].st.guard+=2; say(G,o,'수비 상태 2턴'); }, grace(G,e,o){ heal(G,o,3); },
   dark(G,e,o){ G.P[o].st.dark=3; say(G,o,'암막 상태 3턴'); },
   counter(G,e,o){ const pv=prevE(G,e); if(!pv||!C[pv.eff||pv.id].t.includes('A')) return false; hit(G,o,G.tookPrev[o]+2); },
   beacon(G,e,o){ const n=live(G).indexOf(e); if(n<=0) heal(G,o,1); else shd(G,o,n); },
   kalei(G,e,o){ const pv=prevE(G,e); if(!pv) return false; const id=pv.eff||pv.id; if(id==='kalei'||id==='refr') return false; if(C[id].t.includes('C')){ hit(G,o,4); return; } e.eff=id; say(G,o,C[id].n+'의 효과를 복사한다'); return FX[id](G,e,o); },
   refr(G,e){ G.refract=1; },
   ember(G,e,o){ ail(G,1-o,'burn',1); },
   fblast(G,e,o){ if(!(G.P[1-o].st.burn>0)) return false; hit(G,o,2); if(!G.over) ail(G,1-o,'burn',1); },
   arson(G,e,o){ ail(G,1-o,'burn',2); },
   burnt(G,e,o){ ail(G,1-o,'burn',1); if(G.seq.some(x=>x!==e&&!x.gone&&!x.sky&&x.o===o&&C[x.id].t.includes('S'))) ail(G,1-o,'burn',1); },
   erupt(G,e,o){ const n=G.P[1-o].st.burn; if(n<3) return false; hit(G,o,n*2); },
   void(G,e,o){ G.P[o].st.void=3; say(G,o,'공허의 업화 상태 3턴 · 지원형 카드가 막힌다'); },
   weak(G,e,o){ hit(G,o,1); if(!G.over) ail(G,1-o,'bleed',2); },
   hemo(G,e,o){ const q=G.P[1-o]; if(q.st.bleed<3) return false; hit(G,o,6); q.st.bleed=0; say(G,o,'출혈 상태를 제거했다'); },
   fang(G,e,o){ hit(G,o,1); if(!G.over&&G.P[1-o].st.pois>0) ail(G,1-o,'pois',1); },
   surge(G,e,o){ const n=G.P[1-o].st.pois; if(!(n>0)) return false; hit(G,o,2+n); },
   mist(G,e,o){ shd(G,o,2); G.P[o].mist=1; },
   inject(G,e,o){ if(G.P[1-o].st.pois!==1) return false; ail(G,1-o,'pois',2); },
   toxic(G,e,o){ ail(G,1-o,'pois',2); },
   pburst(G,e,o){ const q=G.P[1-o]; if(q.st.pois<3) return false; q.st.pois*=2; say(G,o,'적의 맹독 시간이 2배가 된다 (남은 '+q.st.pois+'턴)'); },
   tooth(G,e,o){ hit(G,o,1+(G.P[1-o].sh>0?1:0)); },
   guill(G,e,o){ hit(G,o,2+(G.P[1-o].hp<=20?2:0)); },
   pierce(G,e,o){ hit(G,o,2+(G.P[1-o].sh>0?3:0)); },
   crush(G,e,o){ const q=G.P[1-o]; if(!(q.sh>0)) return false; hit(G,o,5); if(q.sh===0&&e.di>=0&&!e.sky){ const c=G.P[o].deck[e.di]; c.cd=Math.max(0,c.cd-2); say(G,o,'보호막을 부쉈다 · 재사용 대기시간 2 감소'); } },
   inf(G,e,o){ let n=0; do{ hit(G,o,2); n++; }while(!G.over&&n<12&&rnd(G)<.5); },
   slight(G,e,o){ hit(G,o,1); const p=G.P[o]; if(!G.over&&p.sum.length){ const s=p.sum.slice().sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]; s.hp=Math.min(s.max,s.hp+1); say(G,o,sumN(s)+'의 체력 1 회복'); domain(G,o); } },
   sacri(G,e,o){ const p=G.P[o],an=p.sum.find(s=>s.k==='angel'); if(!an) return false; const k=firstAil(p); if(!k){ say(G,o,'넘길 상태 이상이 없다'); return; } const n=p.st[k]; p.st[k]=0; if(k==='pois') p.poisT=0; an.dot+=n; say(G,o,YH.AIL[k]+' '+n+'턴을 천사에게 넘겼다'); hit(G,o,n); },
   bless(G,e,o){ const p=G.P[o]; p.st.ward=1; say(G,o,'1턴 동안 상태 이상 피해를 받지 않는다'); if(p.hp<G.P[1-o].hp) heal(G,o,2); },
   angel(G,e,o){ return summon(G,o,'angel',1); },
   bapt(G,e,o){ const p=G.P[o],k=firstAil(p); if(k){ p.st[k]=Math.floor(p.st[k]/2); if(k==='pois'&&!p.st[k]) p.poisT=0; say(G,o,YH.AIL[k]+' 시간이 절반이 된다 (남은 '+p.st[k]+'턴)'); return; } const s=p.sum.filter(x=>x.hp<x.max).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]; if(!s) return false; s.hp=s.max; say(G,o,sumN(s)+'의 체력을 모두 회복'); domain(G,o); },
   four(G,e,o){ return summon(G,o,'ser',4); },
   deny(G,e,o){ return summon(G,o,'dom',1); },
   gmax(G,e,o){ const f=G.P[o].fired; if(!(f.adv&&f.merc&&f.fate&&f.trial)) return false; say(G,o,'위대한 맥스 · 결투에서 승리한다'); G.over={w:o,why:'위대한 맥스'}; },
   adv(G,e,o){ G.P[o].hero++; say(G,o,'{영웅} 포인트 +1 (지금 '+G.P[o].hero+')'); },
   merc(G,e,o){ const p=G.P[o]; if(p.hero<1) return false; p.hero--; hit(G,o,2); heal(G,o,1); },
   fate(G,e,o){ const p=G.P[o]; if(p.hero<1) return false; p.hero--; shd(G,o,4); },
   trial(G,e,o){ const p=G.P[o]; if(p.hero<5) return false; p.hero-=5; lose(G,o,5,'다가온 시련'); },
   kal(G,e,o){ hit(G,o,5); },
   pas(G,e,o){ const p=G.P[o]; p.deck.forEach((c,i)=>{ if(i!==e.di||e.sky||e.eff) c.cd=0; }); if(e.di>=0&&!e.sky) p.deck[e.di].cd=Math.max(p.deck[e.di].cd,C[p.deck[e.di].id].lv); p.pasNext=1; say(G,o,'다른 모든 카드의 재사용 대기시간 초기화 · 다음 턴에 쓰는 카드는 2배'); },
   nor(G,e,o){ const q=G.P[1-o]; let n=0; for(const c of q.deck) if(c.used){ c.cd+=1; n++; } say(G,o,'적이 썼던 카드 '+n+'장의 재사용 대기시간 +1'); if(n===q.deck.length) hit(G,o,4); },
   via(G,e,o){ const q=G.P[1-o],n=q.deck.filter(c=>c.cd===0).length; if(n===q.deck.length) hit(G,o,n*2,{to:o,sum:0}); else if(n) hit(G,o,n*2); else say(G,o,'적이 쓸 수 있는 카드가 없다'); },
   mfist(G,e,o){ hit(G,o,2+(eqIs(G.P[o],'검','창')?2:0)); },
   mbox(G,e,o){ const p=G.P[o]; if(p.eq) return false; p.eq={k:YH.EQ[Math.floor(rnd(G)*4)],t:3}; say(G,o,'장비 {'+p.eq.k+'} 3턴'); },
   mkick(G,e,o){ const p=G.P[o],b=p.eq?2:0; if(p.eq){ say(G,o,'장비 {'+p.eq.k+'} 해제'); p.eq=null; } hit(G,o,2+b); },
   mwar(G,e,o){ const p=G.P[o]; if(eqIs(p,'검','창')){ p.st.fight=3; say(G,o,'{투쟁} 3턴'); } else if(eqIs(p,'방패')) shd(G,o,6); else if(eqIs(p,'활')) hit(G,o,5); else return false; },
   msword(G,e,o){ if(eqIs(G.P[o],'검')){ for(let i=0;i<4&&!G.over;i++) hit(G,o,1); } else hit(G,o,4); },
   mart(G,e,o){ if(G.P[o].eq) return false; shd(G,o,4); },
   mpeak(G,e,o){ const p=G.P[o],q=G.P[1-o]; if(eqIs(p,'검')) hit(G,o,6); else if(eqIs(p,'창')){ const n=q.sh; q.sh=0; say(G,o,'적의 보호막 '+n+' 파괴'); if(n&&q.mist){ q.mist=0; ail(G,o,'pois',1,1-o); } } else if(eqIs(p,'방패')) shd(G,o,6); else if(eqIs(p,'활')){ q.seal=1; say(G,o,'적이 다음에 쓰는 카드를 봉인한다'); } else return false; },
   count(G,e,o){ if(!e.pr) return false; G.P[o].pred=e.pr; say(G,o,'적의 다음 카드를 '+YH.TAG[e.pr]+'으로 예측'); },
   add(G,e,o){ hit(G,o,1+(G.P[o].cnt.inf>0?2:0)); },
   trace(G,e,o){ hit(G,o,1+G.P[o].cnt.inf); },
   inv(G,e,o){ if(!e.pr) return false; const nx=nextE(G,e),ok=!!nx&&nx.o!==o&&C[nx.id].t.includes(e.pr); say(G,o,'뒷 열의 카드를 '+YH.TAG[e.pr]+'으로 예측'); predRes(G,o,ok,'inv'); if(ok) nx.nul=1; },
   proof(G,e,o){ const c=G.P[o].cnt; if(!c.inf&&!c.inv) return false; if(c.inf) heal(G,o,2); if(c.inv) hit(G,o,3); },
   rel(G,e,o){ G.P[o].relNext=1; say(G,o,'다음 턴에 적의 카드를 미리 본다'); },
   breeze(G,e,o){ if(!G.seq.some(x=>!x.gone&&x.o===o&&x.skyMade)) return false; const p=G.P[o]; let n=0; for(const x of G.seq) if(!x.gone&&x.o===o&&(x.sky||x.skyMade)&&x.di>=0){ const c=p.deck[x.di]; if(c.cd>0){ c.cd--; n++; } } say(G,o,'창공 상태인 카드 '+n+'장의 재사용 대기시간 -1'); },
   west(G,e,o){ mkSky(G,e); hit(G,o,2); },
   north(G,e,o){ G.P[o].skyMark=1; say(G,o,'다음에 쓰는 내 카드가 창공 상태가 된다'); shd(G,o,2); },
   sail(G,e,o){ if(!(e.sky||e.skyMade)) return false; const p=G.P[o]; for(const k of ['burn','bleed','pois']) if(p.st[k]>0){ p.st[k]--; if(k==='pois'&&!p.st[k]) poisEnd(G,o); } p.st.storm=3; say(G,o,'상태 이상 -1턴 · {폭풍} 3턴'); },
   turb(G,e,o){ const L=live(G),i=L.indexOf(e); let n=0; for(const x of L.slice(i+1)) if(x.o===o&&mkSky(G,x)) n++; if(n) hit(G,o,n); else say(G,o,'창공 상태로 만들 카드가 없다'); },
   gust(G,e,o){ const n=1+skyCnt(G,o); for(let i=0;i<n&&!G.over;i++) hit(G,o,1); },
   cycle(G,e,o){ const n=G.P[o].sky.made; if(n<10) return false; hit(G,o,n); },
   k1(G,e,o){ const l=low(G.P[o]); hit(G,o,2); if(l) heal(G,o,2); },
   k4(G,e,o){ hit(G,o,2,{sumX:low(G.P[o])?2:1}); },
   k6(G,e,o){ if(!low(G.P[o])) lose(G,o,3,'육연살'); hit(G,o,4); },
   k10(G,e,o){ hit(G,o,2,{shX:low(G.P[o])?3:1}); },
   k100(G,e,o){ const l=low(G.P[o]),q=G.P[1-o]; hit(G,o,3); if(!l||G.over) return; let n=0; for(const k of ['guard','dark','fight','storm','ward','cross','void']) if(q.st[k]>0){ q.st[k]=0; n++; } if(q.eq){ q.eq=null; n++; } say(G,o,n?'적의 이로운 상태 효과 '+n+'개 제거':'제거할 상태 효과가 없다'); if(q.st.chun) hit(G,o,1); },
   kmyul(G,e,o){ const p=G.P[o],q=G.P[1-o]; hit(G,o,4+(low(p)?(Math.abs(p.hp-q.hp)||1):0)); },
   kup(G,e,o){ const p=G.P[o],q=G.P[1-o]; p.st.chun=1; say(G,o,'천살 상태를 얻는다 (영구)'); const n=q.sum.length; if(n){ q.sum=[]; say(G,o,'적의 소환물 '+n+'개를 처치했다'); heal(G,o,n); } }
  };
  /* 무기(눌러 쓰는 것): 차례보다 먼저 발동한다 */
  const WFX={
   wdag(G,o){ const q=G.P[1-o]; if(q.st.pois>0) hit(G,o,q.st.pois,{sum:0}); if(!G.over) ail(G,1-o,'pois',1); },
   wcross(G,o){ G.P[o].st.cross=2; say(G,o,'이번 턴과 다음 턴, 카드가 쓰일 때마다 체력 1 회복'); },
   wspear(G,o){ let n=0; for(const x of G.seq) if(x.o===o&&mkSky(G,x)) n++; if(!n) say(G,o,'창공 상태로 만들 카드가 없다'); },
   warm(G,o,opt){ const p=G.P[o],k=YH.EQ[opt]||'검'; if(k==='검') hit(G,o,1,{fixed:1,sum:0}); else if(k==='창') hit(G,o,2,{sum:0}); else if(k==='방패') shd(G,o,2); else ail(G,1-o,'bleed',1); p.eq={k,t:1}; say(G,o,'장비 {'+k+'} 1턴'); }
  };
  YH.wpUsable=function(G,i,wi){ const w=G.P[i].wp[wi]; if(!w||!YH.W[w.id].act) return false; return w.id==='warm'?G.turn%2===0:!w.used; };

  /* ───────── 턴 시작 ───────── */
  function tick(G,i){ const p=G.P[i],q=G.P[1-i],s=p.st;
    if(s.guard>0){ p.sh+=2; say(G,i,'수비 상태 · 보호막 2 획득'); }
    if(s.burn>0){ lose(G,i,2+(q.st.voidAfter>0?1:0),'화상',true); s.burn--; }
    if(s.bleed>0&&!G.over){ lose(G,i,s.bleed,'출혈',true); s.bleed--; }
    if(s.pois>0&&!G.over){ p.poisT++; s.pois--; if(!s.pois) poisEnd(G,i); }
    for(const m of p.sum.slice()) if(m.dot>0){ m.dot--; m.hp-=2; say(G,i,sumN(m)+' · 넘겨받은 상태 이상으로 피해 2'+(m.hp<=0?' · 쓰러졌다':'')); if(m.hp<=0) p.sum.splice(p.sum.indexOf(m),1); }
    p.ail=p.ail.filter(k=>s[k]>0);
    for(const k of ['guard','dark','ward','fight','storm','cross','voidAfter']) if(s[k]>0) s[k]--;
    if(s.void>0){ s.void--; if(!s.void){ s.voidAfter=5; say(G,i,'공허의 업화가 끝났다 · 5턴 동안 적의 화상 피해 +1'); } }
    if(p.eq&&--p.eq.t<=0) p.eq=null;
    p.pasNow=p.pasNext; p.pasNext=0; p.mist=0; }
  YH.begin=function(G){ if(G.over){ G.ph='end'; return; } G.turn++; if(G.turn>YH.MAXT){ const a=G.P[0].hp,b=G.P[1].hp; G.over={w:a===b?-1:a>b?0:1,why:YH.MAXT+'턴이 지났다 · 남은 체력으로 가린다'}; G.ph='end'; return; }
    G.log.push({k:'n',s:G.turn+'턴',h:snap(G)});
    if(G.turn>1) for(const i of [G.first,1-G.first]){ for(const c of G.P[i].deck) if(c.cd>0) c.cd--; if(!G.over) tick(G,i); }
    if(check(G)){ G.ph='end'; return; }
    const f=G.first,r=()=>rnd(G)<.5;
    if(G.turn===1) G.lay=r()?[f,1-f,f,1-f]:[f,1-f,1-f,f]; else { const a=r()?0:1,b=r()?0:1; G.lay=[a,1-a,b,1-b]; }
    /* 상대성 이론: 한쪽만 걸었으면 그쪽이 상대의 카드를 본 뒤 고른다. 둘 다 걸었으면 서로 지워진다 */
    const ra=G.P[0].relNext,rb=G.P[1].relNext; G.P[0].relNext=G.P[1].relNext=0; G.peek=ra&&!rb?0:rb&&!ra?1:-1; G.arrOk=0;
    if(G.peek>=0){ const p=G.P[G.peek]; if(p.cnt.inf>0&&p.cnt.inv>0){ G.arrOk=1; const w=p.wp.find(x=>x.id==='wpen'&&!x.used); if(w){ w.used=1; w.seen=1; p.slots=3; say(G,G.peek,'공학의 깃펜 · 가장 뒷 열에 내 칸이 하나 늘어난다'); } } }
    const ex=[0,1].filter(i=>G.P[i].slots>2); if(ex.length===2&&r()) ex.reverse(); for(const i of ex) G.lay.push(i);
    G.skyQ=[]; for(const i of [f,1-f]){ for(const x of G.P[i].sky.next) G.skyQ.push({o:i,id:x.id,di:x.di}); G.P[i].sky.next=[]; }
    G.sub=[null,null]; G.ph='pick'; G.first=1-G.first; };
  /* 이번 턴에 i가 낼 수 있는 것 */
  YH.legal=function(G,i){ const p=G.P[i],n=G.lay.filter(o=>o===i).length,av=[]; p.deck.forEach((c,k)=>{ if(c.cd===0) av.push(k); }); return {n,av,use:Math.min(n,av.length)}; };
  /* 고른 것 받기: {c:[덱 자리 또는 -1(일반 공격)], tg:[겨눌 소환물 번호 또는 0], pr:[예측 종류 또는 ''], w:[[무기 자리, 고른 것]], arr:[차례]} */
  YH.submit=function(G,i,pk){ if(G.ph!=='pick'||G.over||G.sub[i]) return '지금은 낼 수 없다'; if(G.peek===i&&!G.sub[1-i]) return '상대가 먼저 고른다';
    const L=YH.legal(G,i); if(!pk||!Array.isArray(pk.c)||pk.c.length!==L.n) return '칸 수가 맞지 않는다';
    const c=pk.c.map(x=>x|0),real=c.filter(x=>x>=0); if(c.some(x=>x<-1||(x>=0&&!L.av.includes(x)))||new Set(real).size!==real.length||real.length!==L.use) return '낼 수 없는 카드가 있다';
    const q=G.P[1-i],tg=c.map((x,k)=>{ const u=Array.isArray(pk.tg)?pk.tg[k]|0:0; return u>0&&q.sum.some(s=>s.u===u)?u:0; }),pr=c.map((x,k)=>{ const v=Array.isArray(pk.pr)?pk.pr[k]:''; return v==='A'||v==='D'||v==='S'||v==='X'?v:''; });
    const w=[]; if(Array.isArray(pk.w)) for(const x of pk.w.slice(0,2)){ if(!Array.isArray(x)) continue; const wi=x[0]|0,op=Math.max(0,Math.min(3,x[1]|0)); if(YH.wpUsable(G,i,wi)&&!w.some(y=>y[0]===wi)) w.push([wi,op]); }
    let arr=null; if(G.arrOk&&G.peek===i&&Array.isArray(pk.arr)&&pk.arr.length===G.lay.length){ const a=pk.arr.map(x=>x|0); if(a.slice().sort((x,y)=>x-y).every((x,k)=>x===k)) arr=a; }
    G.sub[i]={c,tg,pr,w,arr}; return ''; };
  YH.ready=G=>G.ph==='pick'&&!!G.sub[0]&&!!G.sub[1];

  /* ───────── 차례 돌리기 ───────── */
  function scanKal(G){ const L=live(G); for(const x of L) x.nul=0; L.forEach((x,i)=>{ if(x.id==='kal'&&!x.nul){ if(L[i-1]) L[i-1].nul=1; if(L[i+1]) L[i+1].nul=1; } }); }
  function fire(G,e){ const o=e.o,p=G.P[o],q=G.P[1-o],c=C[e.id]; G.tookPrev=G.took; G.took=[0,0]; G.cur=e; e.hid=e.hid||p.st.dark>0?1:0; e.eff='';
    const ev={k:'c',w:o,id:e.id,sky:e.sky?1:0,h:snap(G)}; if(e.hid) ev.mo=o; G.log.push(ev);
    if(e.di>=0&&!e.sky){ const d=p.deck[e.di]; d.used=1; if(!e.hid) d.seen=1; if(p.seal){ p.seal=0; d.cd*=2; say(G,o,'봉인 · 재사용 대기시간 2배'); } }
    if(p.skyMark&&!e.sky){ p.skyMark=0; mkSky(G,e); }
    if(q.pred){ const t=q.pred; q.pred=''; G.cur=null; predRes(G,1-o,c.t.includes(t),'inf'); G.cur=e; }
    for(const i of [o,1-o]) if(G.P[i].st.cross>0&&!G.over){ G.cur=null; say(G,i,'구원의 십자가'); heal(G,i,1); G.cur=e; }
    if(p.st.chun&&!G.over) lose(G,o,c.t.includes('A')?1:2,'천살');
    let ok=false;
    if(G.over){ }
    else if(e.nul) say(G,o,'무력화되어 효과가 발동하지 않는다');
    else if(c.t.includes('S')&&e.id!=='void'&&(p.st.void>0||q.st.void>0)) say(G,o,'공허의 업화 · 지원형 카드는 발동하지 않는다');
    else { ok=FX[e.id](G,e,o)!==false; if(!ok) say(G,o,'조건이 맞지 않아 발동하지 않는다'); }
    if(ok){ p.fired[e.id]=1; if(p.st.chun&&c.t.includes('A')&&!G.over&&e.id!=='kup') hit(G,o,2); }
    e.done=1; G.cur=null; check(G); }
  YH.resolve=function(G){ if(!YH.ready(G)) return false; G.log=[]; G.ph='show'; const seq=G.seq=[];
    for(const x of G.skyQ) seq.push({o:x.o,id:x.id,di:x.di,sky:1,tg:0,pr:''});
    const cnt=[0,0],base=[]; for(const o of G.lay){ const s=G.sub[o],k=cnt[o]++,di=s.c[k]; base.push({o,id:di>=0?G.P[o].deck[di].id:'basic',di,sky:0,tg:s.tg[k],pr:s.pr[k]}); }
    const arr=G.peek>=0&&G.sub[G.peek].arr; if(arr) for(const k of arr) seq.push(base[k]); else for(const b of base) seq.push(b);
    for(const e of base) if(e.di>=0){ const p=G.P[e.o],d=p.deck[e.di]; d.cd=C[d.id].lv*(p.pasNow?2:1); }
    for(const e of seq) e.hid=G.P[e.o].st.dark>0?1:0;
    G.show=seq.map(e=>({w:e.o,id:e.id,sky:e.sky,hid:e.hid}));
    for(const o of [1-G.first,G.first]) for(const [wi,op] of G.sub[o].w){ if(G.over) break; const w=G.P[o].wp[wi]; w.used=1; w.seen=1; G.log.push({k:'w',w:o,id:w.id,h:snap(G)}); WFX[w.id](G,o,op); }
    scanKal(G); let i=0,re=0; G.refract=0;
    while(i<seq.length&&!G.over){ const e=seq[i]; if(e.gone||e.done){ i++; continue; } fire(G,e);
      if(G.refract&&!G.over){ G.refract=0; e.gone=1; if(re++<3){ const L=live(G); for(let a=L.length-1;a>0;a--){ const b=Math.floor(rnd(G)*(a+1)),t=L[a]; L[a]=L[b]; L[b]=t; } for(const x of L) x.done=0; seq.length=0; for(const x of L) seq.push(x); scanKal(G);
          G.log.push({k:'re',seq:L.map(x=>({w:x.o,id:x.id,sky:x.sky,hid:x.hid})),h:snap(G)}); i=0; continue; } }
      i++; }
    if(!G.over) endTurn(G); G.seq=[]; G.skyQ=[]; if(G.over){ G.ph='end'; return true; } YH.begin(G); return true; };
  function endTurn(G){ for(const i of [0,1]){ const p=G.P[i]; if(G.over) break; const an=p.sum.filter(s=>s.k==='angel').length,se=p.sum.filter(s=>s.k==='ser').length;
      if(an){ say(G,i,'천사가 지켜본다'); heal(G,i,an); }
      if(se&&!G.over){ say(G,i,'치천사 '+se+'마리 · 양쪽에 피해 '+se); G.hold=1; hit(G,i,se,{raw:1,sum:0}); hit(G,i,se,{raw:1,to:i,sum:0}); G.hold=0; check(G); } }
    for(const i of [0,1]){ const p=G.P[i],w=p.wp.find(x=>x.id==='wfoot'&&!x.used); if(w&&p.hp===15&&!G.over){ w.used=1; w.seen=1; const L=p.deck.filter(c=>c.cd>0).sort((a,b)=>b.cd-a.cd||C[b.id].lv-C[a.id].lv).slice(0,2); for(const c of L) c.cd=0; say(G,i,'피투성이 발 · '+(L.length?L.map(c=>C[c.id].n).join(', ')+'의 재사용 대기시간 초기화':'초기화할 카드가 없다')); } } }

  /* ───────── 보는 쪽에 맞춘 화면 상태(상대의 숨은 것은 뺀다) ───────── */
  YH.view=function(G,i){ const rel=w=>w<0?-1:w===i?0:1,P=(p,mine)=>({name:p.name,hp:p.hp,max:p.max,sh:p.sh,st:Object.assign({},p.st),eq:p.eq?[p.eq.k,p.eq.t]:null,sum:p.sum.map(s=>({u:s.u,k:s.k,hp:s.hp,max:s.max,dot:s.dot})),hero:p.hero,ci:p.cnt.inf,cv:p.cnt.inv,sky:p.sky.made,slots:p.slots,pred:mine?p.pred:'',seal:p.seal,mx:mine?['adv','merc','fate','trial'].filter(k=>p.fired[k]).length:0,
        deck:mine?p.deck.map(c=>({id:c.id,cd:c.cd})):p.deck.filter(c=>c.seen).map(c=>({id:c.id,cd:c.cd})),wp:mine?p.wp.map(w=>({id:w.id,used:w.used})):p.wp.filter(w=>w.seen).map(w=>({id:w.id,used:w.used})),wn:p.wp.length});
    const mask=e=>e.mo!==undefined&&e.mo!==i,L=YH.legal(G,i),me=G.P[i];
    const log=G.log.map(e=>{ if(e.k==='re') return {k:'re',seq:e.seq.map(x=>({w:rel(x.w),id:x.hid&&x.w!==i?'':x.id,sky:x.sky})),h:rh(e.h)}; const o={k:e.k,w:rel(e.w===undefined?-1:e.w),h:rh(e.h)}; if(e.k==='c'||e.k==='w'){ o.id=mask(e)?'':e.id; o.sky=e.sky?1:0; } else o.s=mask(e)?'':e.s; return o; }).filter(e=>e.k!=='t'||e.s);
    function rh(h){ return i===0?h:[h[2],h[3],h[0],h[1]]; }
    const v={v:1,turn:G.turn,ph:G.ph,me:P(me,true),op:P(G.P[1-i],false),lay:G.lay.map(rel),skyQ:G.skyQ.map(x=>({w:rel(x.o),id:G.P[x.o].st.dark>0&&x.o!==i?'':x.id})),n:L.n,av:L.av,use:L.use,ok:[G.sub[i]?1:0,G.sub[1-i]?1:0],peek:G.peek<0?0:G.peek===i?1:2,arr:G.arrOk&&G.peek===i?1:0,
      wu:me.wp.map((w,k)=>YH.wpUsable(G,i,k)?1:0),show:G.show.map(x=>({w:rel(x.w),id:x.hid&&x.w!==i?'':x.id,sky:x.sky})),log,over:G.over?{r:G.over.w<0?'draw':G.over.w===i?'win':'lose',why:G.over.why}:null};
    if(G.peek===i&&G.sub[1-i]&&G.ph==='pick'){ const s=G.sub[1-i],q=G.P[1-i]; v.pk=s.c.map(d=>d>=0?q.deck[d].id:'basic'); }
    return v; };

  /* ───────── 컴퓨터: 낼 수 있는 조합마다 한 턴을 미리 돌려 보고 고른다 ───────── */
  function evalG(H,i){ if(H.over) return H.over.w===i?1e4:H.over.w<0?0:-1e4; const dot=x=>x.st.burn*2+x.st.bleed*(x.st.bleed+1)/2+(x.st.pois>0?(x.poisT+x.st.pois)*1.6:0);
    const side=(p)=>p.hp+.6*p.sh+p.sum.reduce((a,s)=>a+s.hp,0)*.45+p.hero*.9+p.sky.made*.4+p.sky.next.length*1.5+(p.cnt.inf+p.cnt.inv)*.8+p.st.guard*1.6+p.st.fight*.7+p.st.storm*.4+(p.eq?.5:0)+(p.relNext?2:0)+(p.st.chun?3:0)+(p.pred?.4:0)+['adv','merc','fate','trial'].filter(k=>p.fired[k]).length*1.5-p.deck.reduce((a,c)=>a+c.cd,0)*.1-dot(p);
    return side(H.P[i])-side(H.P[1-i]); }
  function options(G,i,max){ const L=YH.legal(G,i),p=G.P[i],q=G.P[1-i],out=[],av=L.av,pick=(arr)=>arr[Math.floor(Math.random()*arr.length)];
    const perms=[]; const rec=(cur)=>{ if(cur.length===L.use){ perms.push(cur.slice()); return; } for(const a of av) if(!cur.includes(a)){ cur.push(a); rec(cur); cur.pop(); } }; rec([]);
    while(perms.length>max) perms.splice(Math.floor(Math.random()*perms.length),1);
    const tags=[]; for(const c of q.deck) for(const t of 'ADSX') if(YH.C[c.id].t.includes(t)) tags.push(t); if(!tags.length) tags.push('A');
    const ws=[[]]; p.wp.forEach((w,k)=>{ if(YH.wpUsable(G,i,k)) ws.push([[k,Math.floor(Math.random()*4)]]); });
    for(const pm of perms){ const c=pm.concat(Array(L.n-pm.length).fill(-1)); for(const w of ws){ const tgs=q.sum.length?[0,q.sum[0].u]:[0]; for(const t of tgs) out.push({c,tg:c.map(()=>t),pr:c.map(()=>pick(tags)),w}); } }
    return out; }
  YH.ai=function(G,i,lv){ const mine=options(G,i,lv>=2?90:60); if(!mine.length) return {c:[],tg:[],pr:[],w:[]}; if(lv<=0&&Math.random()<.55) return mine[Math.floor(Math.random()*mine.length)];
    const M=lv>=2?7:lv===1?4:2,known=G.peek===i&&G.sub[1-i]?G.sub[1-i]:null,theirs=known?[known]:options(G,1-i,40); let best=null,bs=-1e9;
    for(const m of mine){ let s=0,n=0; for(let k=0;k<(known?2:M);k++){ const H=YH.clone(G); H.rs=Math.floor(Math.random()*2147483647); H.peek=-1; H.arrOk=0; H.sub=[null,null]; const t=known||theirs[Math.floor(Math.random()*theirs.length)];
        if(YH.submit(H,i,m)||YH.submit(H,1-i,{c:t.c,tg:t.tg,pr:t.pr,w:t.w})) continue; YH.resolve(H); s+=evalG(H,i); n++; }
      if(!n) continue; s=s/n-(m.w.length&&G.P[i].wp[m.w[0][0]].id!=='warm'?1.5:0)+(lv<2?(Math.random()-.5)*(lv?1.5:4):0); if(s>bs){ bs=s; best=m; } }
    return best||mine[0]; };
}
if(typeof module!=='undefined') module.exports=YH;
