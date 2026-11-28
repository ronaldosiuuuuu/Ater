/* 이름 뒤에 붙는 조사를 받침에 맞게 고른다: josa('에이','이/가') → '가', josa('척후병','으로/로') → '으로' */
function josa(w,p){ var a=p.split('/'),s=String(w==null?'':w).replace(/[^가-힣0-9A-Za-z]+$/,''),ch=s.slice(-1),c=ch.charCodeAt(0),j=0;   /* j: 0 받침 없음 · 8 ㄹ받침 · 그 밖 받침 */
  if(c>=0xAC00&&c<=0xD7A3) j=(c-0xAC00)%28; else if('178'.indexOf(ch)>=0&&ch) j=8; else if('036'.indexOf(ch)>=0&&ch) j=1; else if(/[mnMN]/.test(ch)) j=1; else if(/[lL]/.test(ch)) j=8;
  if(a[0]==='으로') return (j&&j!==8)?a[0]:a[1]; return j?a[0]:a[1]; }
/* 1.8.0 기록 초기화: 브라우저마다 한 번. 진행 기록 · 닉네임은 지우고, 조합 캐릭터 · 화면 · 소리 설정은 남긴다 */
(function(){ try{ if(localStorage.getItem('aetherWipe')!=='1.8.0'){ ['aetherProfile','aetherTower','aetherGuide','aetherName','aetherSeen'].forEach(function(k){ localStorage.removeItem(k); });
  var d=JSON.parse(localStorage.getItem('aether1')||'null'); if(d&&d.sel){ d.sel.me='ei'; d.sel.meR=false; d.sel.foe='vira'; d.sel.al=[null,null,null,null]; d.recent=[]; localStorage.setItem('aether1',JSON.stringify(d)); }
  localStorage.setItem('aetherWipe','1.8.0'); } }catch(x){} })();
