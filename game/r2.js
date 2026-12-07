/* r2: 전투 음악 걸기.
   판이 시작되면 판 종류에 맞는 곡을 튼다(레이드 = dread · 등반 = ascent · 그 밖의 대전 = clash). 판이 끝나면 끈다(메뉴 곡은 돌아갈 때 engine.js가 다시 튼다).
   자동 시험(BOOTQ.auto)과 대전표 돌리기(benching)에서는 틀지 않는다. 곡 표는 engine.js의 TRK, 나락 곡은 ui/screens/narak.js가 건다. */
function fightTrack(){ try{ if(typeof RAID==='function'&&RAID()) return 'dread'; if(typeof TW!=='undefined'&&TW&&TW.on) return 'ascent'; }catch(x){} return 'clash'; }
on('begin',()=>{ try{ if((typeof BOOTQ!=='undefined'&&BOOTQ.auto)||benching||OPT.bgf===0) return; bgmPlay(fightTrack()); }catch(x){} });
on('end',()=>{ try{ if(bgm&&bgmCur!=='journey'&&bgmCur!=='dawn') bgmStop(); }catch(x){} });
