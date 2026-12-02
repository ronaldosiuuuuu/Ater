/* 켤 때 주소에서 읽은 것(맨 먼저 잡아 둔다). 함께 하기(net.js)가 읽는 동안 주소 뒤를 지우므로, 그 뒤에 읽히는 파일은 location.search 대신 이것을 본다.
   room: 초대 링크(?room=코드)의 방 코드(영문 · 숫자 4~6자, 대문자로. 없으면 빈 글) · bc: 같은 기기 탭끼리 하는 시험 함께 하기(?bc) · auto: 자동 시험 브라우저(navigator.webdriver)
   제목 · 패치 내역 · 마지막 탭 · 처음 화면은 auto · bc면 건너뛰고, room이면 함께 탭의 「들어가기」로 바로 간다 */
const BOOTQ=(function(){ var s='',m=null,auto=false; try{ s=String(location.search||''); }catch(x){} m=/[?&]room=([A-Za-z0-9]{4,6})/.exec(s); try{ auto=!!navigator.webdriver; }catch(x){}
  return Object.freeze({room:m?m[1].toUpperCase():'',bc:/[?&]bc\b/.test(s),auto:auto}); })();
/* 이름 뒤에 붙는 조사를 받침에 맞게 고른다: josa('에이','이/가') → '가', josa('척후병','으로/로') → '으로' */
function josa(w,p){ var a=p.split('/'),s=String(w==null?'':w).replace(/[^가-힣0-9A-Za-z]+$/,''),ch=s.slice(-1),c=ch.charCodeAt(0),j=0;   /* j: 0 받침 없음 · 8 ㄹ받침 · 그 밖 받침 */
  if(c>=0xAC00&&c<=0xD7A3) j=(c-0xAC00)%28; else if('178'.indexOf(ch)>=0&&ch) j=8; else if('036'.indexOf(ch)>=0&&ch) j=1; else if(/[mnMN]/.test(ch)) j=1; else if(/[lL]/.test(ch)) j=8;
  if(a[0]==='으로') return (j&&j!==8)?a[0]:a[1]; return j?a[0]:a[1]; }
/* 1.8.0 기록 초기화: 브라우저마다 한 번. 진행 기록 · 닉네임은 지우고, 조합 캐릭터 · 화면 · 소리 설정은 남긴다 */
(function(){ try{ if(localStorage.getItem('aetherWipe')!=='1.8.0'){ ['aetherProfile','aetherTower','aetherGuide','aetherName','aetherSeen'].forEach(function(k){ localStorage.removeItem(k); });
  var d=JSON.parse(localStorage.getItem('aether1')||'null'); if(d&&d.sel){ d.sel.me='ei'; d.sel.meR=false; d.sel.foe='vira'; d.sel.al=[null,null,null,null]; d.recent=[]; localStorage.setItem('aether1',JSON.stringify(d)); }
  localStorage.setItem('aetherWipe','1.8.0'); } }catch(x){} })();
