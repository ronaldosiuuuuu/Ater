/* 떨어지는 나락의 구역 그림 표(UI.nkZone): 싸움 바닥 · 벽 · 빛 · 소품 · 바닥 무늬. 그리기는 ui/screens/narak-fx.js의 pxFloor가 한다.
   글자: k K 함께 쓰는 잉크 · n 0 1 2 3 바닥 단(어두운 것부터) · l 빛 웅덩이 · p q r s t 벽 단 · a b c d 빛깔 단(불 · 빛) · e f g 덧단 1 · h i 덧단 2 · . 비움.
   빛은 왼쪽 위에서 온다. 그림은 한 글자 = 도트 한 칸이고 줄마다 문자열 하나다. 난수는 쓰지 않는다(바닥은 층 번호로 해시해 깐다).
   P  구역마다의 빛깔(덧단: z1 오수 · 녹 / z2 이끼 · 수액 / z3 물 · 산호 / z4 뼈 · 재 / z5 마른 풀 · 쇠 / z6 유리 · 그을음 / z7 수정 · 체액)
   L  벽에 단 빛(몸 g · 불꽃 f 세 장 · 불꽃 자리 fx/fy · 차례 q · 초당 장 수 fps)
   F  벽 앞면 소품(16칸 높이 앞면 안에 놓는다 · y = 앞면 맨 윗줄에서) · C 모서리 소품(경기장 위 모서리 바깥) · D 바닥 무늬(경기장 안에 납작하게)
   Z  구역마다 고르는 것: fl 바닥 · wf 벽 앞면 · F · C · D 목록 · vd 벽 너머 · amb 분위기 입자 */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||UI.nkZone) return;
  const ink={k:'#0b0910',K:'#16121d'};
  const P=[
    {n:'#22160e',0:'#2e1e12',1:'#432c18',2:'#513f26',3:'#605341',l:'#836237',p:'#32221e',q:'#4c342e',r:'#664c40',s:'#7d6659',t:'#938376',a:'#9e612d',b:'#d87f1d',c:'#f9ac40',d:'#ffdfb4',e:'#2d3114',f:'#464513',g:'#615c3d',h:'#62332c',i:'#7e513b'},
    {n:'#041a10',0:'#062315',1:'#0b361d',2:'#2a4524',3:'#47553b',l:'#556d2d',p:'#2f1c13',q:'#492e1e',r:'#5f442c',s:'#755f46',t:'#877864',a:'#508c3a',b:'#6ebd30',c:'#b3e243',d:'#e6fb93',e:'#1f3d22',f:'#33512c',g:'#4d6f2c',h:'#a97d43',i:'#d4a96d'},
    {n:'#152227',0:'#1c2d34',1:'#26414a',2:'#34535a',3:'#4f6869',l:'#4f8284',p:'#2c363d',q:'#3f4e57',r:'#566a73',s:'#728890',t:'#97a9ad',a:'#438c9d',b:'#3ebacf',c:'#68e3ec',d:'#b2fffe',e:'#00263a',f:'#003a4d',g:'#245563',h:'#8a5656',i:'#b07c6d'},
    {n:'#1b0a10',0:'#250e14',1:'#3c181f',2:'#4f2927',3:'#5b403a',l:'#804b35',p:'#291b1a',q:'#3f2a28',r:'#563f39',s:'#6e5850',t:'#83746c',a:'#a04d38',b:'#dd6138',c:'#ff8f50',d:'#ffcba9',e:'#5e574e',f:'#7e7666',g:'#a59c88',h:'#3a393e',i:'#535156'},
    {n:'#16191f',0:'#1e2228',1:'#2a303a',2:'#38424a',3:'#4c555a',l:'#4f6a80',p:'#24272d',q:'#393e47',r:'#4f5760',s:'#687179',t:'#848b91',a:'#5472a3',b:'#669ae2',c:'#83c4ff',d:'#d2ecff',e:'#343f39',f:'#4a584d',g:'#6a7469',h:'#44484f',i:'#686c76'},
    {n:'#04070f',0:'#070e1d',1:'#121a33',2:'#262744',3:'#3b384e',l:'#57503f',p:'#111325',q:'#20223b',r:'#34314f',s:'#4d4562',t:'#655c72',a:'#9a954f',b:'#c9ba4a',c:'#fad86c',d:'#fff4de',e:'#343f5a',f:'#525f88',g:'#8389ad',h:'#3c2824',i:'#503e34'},
    {n:'#12041a',0:'#1b0724',1:'#2e0e37',2:'#451b40',3:'#553248',l:'#743768',p:'#1b172d',q:'#2d2545',r:'#47375b',s:'#604c6d',t:'#77647c',a:'#9651a6',b:'#cd5bda',c:'#ff79eb',d:'#ffcced',e:'#3a3466',f:'#574d8c',g:'#8a78bd',h:'#367a67',i:'#62a182'}];
  for(const p of P) Object.assign(p,ink);
  /* 벽에 단 빛: 앞면 13번째 줄에 아래 가운데를 맞춘다. 불꽃은 몸 왼쪽 위 + (fx, fy)에 매 장면 그린다(움직임 줄이기면 첫 장만) */
  const L=[
    {g:['.pqrqp.','..pqp..','..pqp..','..pqp..','.pqrqp.','pqrsrqp','.ppppp.'],fx:1,fy:-6,fps:7,q:[0,1,2],
     f:[['..b..','.bcb.','.bcb.','bcdcb','bcdcb','.aba.'],['.b...','.bc..','bccb.','bcdcb','bcdcb','.aba.'],['...b.','..cb.','.bccb','bcdcb','bcdcb','.aba.']]},
    {g:['..qrq..','...q...','.fgggf.','fgfffgf','fffffff','.fffff.','..fef..','...e...'],fx:0,fy:2,fps:3,q:[0,1,2,1],
     f:[['.......','..aaa..','..aba..','..aaa..','.......'],['.......','.aabaa.','.abcba.','.aabaa.','..aaa..'],['..aaa..','.abbba.','abcdcba','.abcba.','..aba..']]},
    {g:['srrrrrs','.qrrrq.','..qqq..','...q...','..qrq..','.qrsrq.','.ppppp.'],fx:1,fy:-5,fps:5,q:[0,1,2,1],
     f:[['.....','..b..','.bcb.','bcdcb','abcba'],['..b..','.bcb.','.bdb.','bcdcb','abcba'],['.....','.bcb.','.bdb.','bcddb','abcba']]},
    {g:['f.....f','fe...ef','.fe.ef.','.efffe.','..eee..','...q...','..qrq..','.qpppq.'],fx:1,fy:-3,fps:7,q:[0,1,2],
     f:[['.....','..b..','.bcb.','bcdcb','abcba'],['..b..','.bc..','.bcb.','abdcb','abcba'],['.....','..cb.','.bcb.','bcdca','abcba']]},
    {g:['...h...','..hih..','.hhhhh.','.h...h.','.h...h.','.h...h.','.hhhhh.','..hih..','...h...'],fx:2,fy:3,fps:4,q:[0,1,2,1],
     f:[['.b.','bcb','bdb'],['b..','bcb','bdb'],['..b','bcb','bdb']]},
    {g:['.......','.......','.......','r.....r','qr...rq','.qrrrq.','..qrq..','.qpppq.'],fx:1,fy:-1,fps:4,q:[0,1,2,1],
     f:[['..c..','.bcb.','cbdbc','.bcb.','..c..'],['.....','.bcb.','.cdc.','.bcb.','.....'],['..b..','..c..','bcdcb','..c..','..b..']]},
    {g:['...g...','..fge..','..fge..','.efgee.','.efgfe.','..efe..','.qrrrq.','qrsssrq','.ppppp.'],fx:1,fy:0,fps:5,q:[0,1,2],
     f:[['..d..','.bcb.','..b..','.....','.....'],['..c..','..d..','.bcb.','..b..','.....'],['..b..','..c..','.bdb.','.bcb.','..b..']]}];
  /* 벽 앞면 소품. y는 앞면 맨 윗줄에서 · an은 눈 깜박임처럼 바닥 장면(넷)마다 바뀌는 줄([장면, 줄 번호, 글]) */
  const F={
    z1grate:{y:4,g:['...pqqqqp...','..pqrrrrqp..','.pqkkkkkkqp.','pqkqkqkqkkqp','pqkqkqkqkkqp','pqkqkqkqkkqp','pqkkkkkkkkqp','.pqefgfeeqp.','..pqqqqqqp..','....fee.....'],drip:[5,10]},
    z1hole:{y:7,g:['.pppp...','pKKKKpp.','pKKhKKp.','pKhihKKp','.pKKKKp.','..pppp..']},
    z2hollow:{y:4,g:['...pppppp...','..pKKKKKKp..','.pKKKKKKKKp.','pKKKKgfKKKKp','pKKKgffgKKKp','pKKKKqqKKKKp','pKgfKqqKKKKp','pKffqKqKgfKp','.pKqqKKKqqp.','..pppppppp..']},
    z2strand:{y:0,g:['.q.','.qr','qr.','q..','qr.','.q.','.qp','..q','.qp','.q.']},
    z3niche:{y:2,g:['....rssr....','..rsttttsr..','.rtpKKKKptr.','.spKKKKKKps.','rtKKKKKKKKtr','rsKKKihKKKsr','rsKKihhiKKsr','rsKKKhhKKKsr','rsKKKhKKKKsr','rsKpqqqqpKsr','rsqrrrrrrqsr','qqqqqqqqqqqq']},
    z3frieze:{y:1,g:['.aa...aa..','a..a.a..a.','....a....a']},
    z4skull:{y:4,g:['..effffffe....','.efggggggfe...','efggKKggggfe..','efgKKKgggggfe.','efggKggggggggf','.efggggfeffggf','..eefeeKKefgf.','...efKfKfKfe..','....e.e.e.e...']},
    z4rib:{y:3,g:['.ef.','e..f','e...','f...','e...','.e..','..fe']},
    z5gate:{y:3,g:['...qrrrrq...','..qrssssrq..','.qrKKKKKKrq.','.rKiKiKiKKr.','qrKhKhKhKKrq','qrKhKhKhKKrq','qrihihihiirq','qrKhKhKhKKrq','qrKhKhKhKKrq','qrKhKhKhKKrq','qrKhKhKhKKrq','qqqqqqqqqqqq']},
    z5stele:{y:4,g:['.rssr.','rsttsr','rtpptr','rsttsr','rtpqtr','rsttsr','rsttsr','qrrrrq']},
    z6ring:{y:2,g:['....aaaa....','..aa....aa..','.a..rrrr..a.','.a.r....r.a.','a.r..aa..r.a','a.r.abba.r.a','a.r.abba.r..','a.r..aa..r..','.a.r....r...','.a..rrrr....','..aa........','....aa......']},
    z6win:{y:4,g:['..pp..','.pKKp.','pKeeKp','pKegKp','.pKKp.','..pp..']},
    z7eye:{y:3,g:['....pppppp....','..ppKKKKKKpp..','.pKggggggggKp.','pKggfaaaafggKp','pKgfabccbafgKp','pKgfacKKcafgKp','pKggfaaaafggKp','.pKggggggggKp.','..ppKKKKKKpp..','....pppppp....'],
      an:[[3,2,'.pqqqqqqqqqqp.'],[3,3,'pqrrrrrrrrrrqp'],[3,4,'pqrrrrrrrrrrqp'],[3,5,'pppppppppppppp'],[3,6,'pqqqqqqqqqqqqp'],[3,7,'.pqqqqqqqqqqp.']]},
    z7tear:{y:2,g:['..b..','.bkb.','.bka.','bkka.','bkkb.','.kkb.','.bka.','.bkb.','..b..']}};
  /* 모서리 소품(경기장 위 왼쪽 모서리 바깥 · 오른쪽은 좌우를 뒤집는다). 아래쪽 줄이 경기장 윗줄 바로 위에 온다 */
  const C={
    z1heap:['....qrq.....','..pqrsrqh...','.pqhrqrhiq..','pqrqhqrqqrp.','pqqpqqpqqqqp','.ppppppppp..'],
    z2shroom:['...gfg......','..gffff.....','.gfffffg....','..eqqe..gfg.','...qq..gffff','...qq...eqe.','..eqqe...q..','.eeeeee.eqe.'],
    z3column:['...st.ts..','..sttttts.','.rsssssssr','.qrtsrtsrq','..qtsrtsq.','..qtsrtsq.','..qtsrtsq.','..qtsrtsq.','..qtsrtsq.','..qtsrtsq.','.qrrrrrrrq','qrsssssssr'],
    z4bones:['......fg....','..ef.fggf...','.egfefeef...','efggfeKfgfe.','.eefqKgggfe.','qqeeqqeeefqq'],
    z5grave:['..rssr..','.rsttsr.','rsttttsr','rstpptsr','rsttttsr','rstppqsr','rsttttsr','rsttttsr','qrrrrrrq','pqqqqqqp'],
    z6spire:['...g....','...gf...','..egf...','..egf...','..egff..','.eegff..','.efgfe..','.efgfe..','eefgffe.','pqrrrqqp'],
    z7spire:['....g...','...fg...','...fge..','..efge..','..efgea.','.aefgee.','.eefgfe.','..efafe.','.qrrrrq.','qrssssrq']};
  /* 바닥 무늬(경기장 안 · 납작하게 · 어둡게). 빛깔을 낮게 두어 예고 · 탄과 겹치지 않는다 */
  const D={
    z1pud:['..eeeee...','.eefffee..','eeffgfeee.','.eeefeee..','...eee....'],z1pud2:['.eee.','eefee','.eee.'],
    z1rag:['.hh...','hiih..','.hhih.','..hh..'],z1shard:['r..s','.rs.','..r.'],z1drain:['pppppppp','pKqKqKqp','pKqKqKqp','pppppppp'],z1bone:['s....s','.ssss.','s....s'],
    z2cap:['.a..','aga.','.q..'],z2leaf:['.g..','gfg.','.gf.','..f.'],z2knot:['.qr..','qrrq.','.qqrq','..pq.'],z2peb:['.3.','323','.2.'],z2tuft:['g.g','.g.','fgf'],
    z3shell:['.ih.','ihhi','.hh.'],z3coral:['h.h.','hih.','.hh.','..h.'],z3mos:['aa.aa','a..a.','.....','aa.aa'],z3sand:['..33..','.3ll3.','33ll33','..33..'],
    z4bone:['f...f','.fff.','f...f'],z4claw:['K...','.K.K','K.K.','.K.K','..K.'],z4spear:['......s','.....r.','....q..','...q...','..q....','.q.....'],z4scorch:['.nn.','nKKn','nKKn','.nn.'],
    z5chain:['ih.ih.ih','h.ih.ih.'],z5coin:['.a.','aba','.a.'],z5tile:['3333','2.32','3.23','3332'],z5tuft:['g..g','.gf.','.ff.'],z5grate:['hhhhhhhhhh','hKiKiKiKih','hhhhhhhhhh'],
    z6shard:['.c.','cdc','.c.'],z6glass:['.e..','efe.','.fe.'],z6scorch:['.hh.','hiih','.hh.'],z6dust:['a..a','.a..','a..a'],
    z7eye:['.pp.','pqqp','.pp.'],z7stub:['.s','rs','r.','q.'],z7xtal:['..g.','.fg.','efge','.ee.'],z7pud:['.KKK.','KkkkK','.KaK.'],z7ichor:['h..h','.ih.','h.h.']};
  const Z=[
    {fl:'flag',wf:'brick',F:['z1grate','z1hole'],C:'z1heap',D:[['z1pud',3],['z1pud2',2],['z1rag',2],['z1shard',2],['z1drain',1],['z1bone',1]],vd:'drip',amb:'dust'},
    {fl:'loam',wf:'root',F:['z2hollow','z2strand'],C:'z2shroom',D:[['z2cap',2],['z2leaf',3],['z2knot',2],['z2peb',2],['z2tuft',3]],vd:'roots',amb:'spore'},
    {fl:'marble',wf:'ashlar',F:['z3niche','z3frieze'],C:'z3column',D:[['z3shell',3],['z3coral',2],['z3mos',2],['z3sand',2]],vd:'water',amb:'bubble'},
    {fl:'ash',wf:'strata',F:['z4skull','z4rib'],C:'z4bones',D:[['z4bone',3],['z4claw',2],['z4spear',1],['z4scorch',2]],vd:'ember',amb:'ember'},
    {fl:'slate',wf:'dressed',F:['z5gate','z5stele'],C:'z5grave',D:[['z5chain',2],['z5coin',2],['z5tile',2],['z5tuft',3],['z5grate',1]],vd:'eyes',amb:'wisp'},
    {fl:'glass',wf:'obsid',F:['z6ring','z6win'],C:'z6spire',D:[['z6shard',3],['z6glass',3],['z6scorch',2],['z6dust',2]],vd:'stars',amb:'star'},
    {fl:'flesh',wf:'sinew',F:['z7eye','z7tear'],C:'z7spire',D:[['z7eye',1],['z7stub',2],['z7xtal',3],['z7pud',2],['z7ichor',2]],vd:'rocks',amb:'rift'}];
  UI.nkZone={P,L,F,C,D,Z};
})();
