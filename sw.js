/* 에테르 서비스 워커: 홈 화면 앱으로 깔고, 인터넷이 없어도 돌게 한다.
   - 앱 파일: 저장해 둔 것을 바로 쓰고, 뒤에서 새 것을 받아 둔다. 판(V)이 올라가면 화면이 알아서 새 판으로 다시 열린다.
   - 글꼴(구글): 한 번 받은 것은 저장해 두고 계속 쓴다.
   파일을 더하거나 빼면 FILES를 고치고 V의 숫자를 올린다. */
const V='aether-v.0.0.39';
const FILES=['./','boot.js','engine.js','pix.js','pxmon.js','pxlit.js','pxfx.js','start.js','bench.js','build.js','kits.js','wkits1.js','wkits2.js','pkits.js','foes.js','docboss.js','game/hoisted.js','game/core.js','game/meta.js','game/v1.0-1.2.js','game/v1.3-1.5.js','game/v1.6-1.7.0.js','game/v1.7.1-1.8.3.js','game/v1.8.4.js','game/v1.8.5.js','game/v1.8.6.js','game/v1.8.7.js','game/v1.8.10.js','game/v1.8.11.js','game/v1.8.12.js','game/v1.8.13.js','game/v1.8.14.js','game/v1.9.5.js','game/v1.9.8.js','game/v1.9.9.js','game/v1.9.10.js','game/v1.9.11.js','game/v2.0.js','game/v2.0-items.js','game/v2.1.js','game/v2.2.3.js','game/v2.3.js','game/v2.4.js','game/v2.5.js','game/v2.6.js','game/v2.7.js','game/v2.7.1.js','game/v2.7.4.js','game/v2.7.5.js','game/v2.7.6.js','game/v2.7.8.js','game/v2.8.0.js','game/yuhui.js','game/v2.9.0.js','game/v2.9.4.js','game/v2.9.5.js','game/v2.9.6.js','game/juwi.js','game/v3.0.0.js','game/flow.js','game/narak.js','game/narak-sim.js','game/mudeom.js','game/mudeom-data.js','game/mudeom-ev2.js','game/mudeom-ev3.js','game/mudeom-ev4.js','game/mudeom-ev5.js','game/mudeom-ev6.js','game/mudeom-ev7.js','game/janyeol.js','game/janyeol-data.js','game/r2.js','story2.js','ui/tokens.css','ui/legacy.css','ui/kit.css','ui/screens.css','ui/narak.css','ui/mudeom.css','ui/janyeol.css','ui/janyeol-dev.css','ui/pixel.css','ui/load.css','ui/lobby.css','ui/fonts/Galmuri11.woff2','ui/fonts/Galmuri11-Bold.woff2','ui/base.js','ui/icons.js','ui/vm.js','ui/shell.js','ui/screens/home.js','ui/screens/adventure.js','ui/screens/sheets.js','ui/screens/roster.js','ui/screens/detail.js','ui/screens/collect.js','ui/data/achprog.js','ui/screens/result.js','ui/screens/box.js','ui/screens/me.js','ui/screens/settings.js','ui/screens/tower.js','ui/screens/together.js','ui/screens/lobby.js','ui/screens/yuhui.js','ui/data/narak-chr-spr.js','ui/screens/narak-fx.js','ui/screens/narak.js','ui/data/mudeom-spr.js','ui/data/narak-spr.js','ui/data/narak-spr-rot.js','ui/data/narak-relic-spr.js','ui/data/narak-zone-spr.js','ui/data/narak-atk-spr.js','ui/data/narak-fx-spr.js','ui/screens/mudeom.js','ui/data/janyeol-spr.js','ui/screens/janyeol.js','ui/screens/janyeol-dev.js','ui/fight.js','ui/bridge.js','raid.js','lore.js','forge.js','guide.js','net.js','peerjs.min.js','extra.js','igril.js','cardtext6.js','brain.js','brain2.js','brain3.js','cardtext.js','cardtext2.js','cardtext3.js','cardtext4.js','cardtext5.js','chars.js','feel.js','text.js','flair.js','fxs.js','icons/apple-180.png','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','index.html','relay.json','배포.md','jeon1.js','jeon2.js','jeon3.js','look.js','pxchar.js','pxchar1.js','pxchar2.js','pxchar3.js','pxchar4.js','manifest.json','maps.js','rebirth.js','seosa1.js','seosa2.js','seosa3.js','sinhwa.js','team.js'];
/* 설치: 앱 파일을 모두 새로 받는다(파일마다 세 번까지). 다 받았을 때만 이 판(V)의 칸에 넣고 바로 맡는다.
   하나라도 끝내 못 받으면 설치는 실패로 끝나고(지금 워커가 그대로 맡고, 다음에 열 때 다시 깐다), 그 전에 받은 것을 이미 있는 앱 칸에도 넣어 둔다.
   지금 워커는 열 때마다 index.html을 뒤에서 새로 받아 두므로, 그대로 두면 망 없이 열 때 새 index.html이 옛 파일 · 없는 파일과 섞여 화면이 깨진다.
   그래서 새 index.html을 받았으면(./ · index.html 둘 다) 받은 파일 모두를 옛 칸에도 넣어 한 판으로 맞춘다 */
const getFile=f=>{ const once=n=>fetch(new Request(f,{cache:'reload'})).then(r=>{ if(!r.ok) throw new Error(f+' '+r.status); return r; })
  .catch(x=>n>1?new Promise(ok=>setTimeout(ok,600)).then(()=>once(n-1)):Promise.reject(x)); return once(3); };
self.addEventListener('install',e=>{ e.waitUntil(Promise.all(FILES.map(f=>getFile(f).then(r=>[f,r],()=>[f,null]))).then(got=>{ const ok=got.filter(g=>g[1]);
  if(ok.length===got.length) return caches.open(V).then(c=>Promise.all(ok.map(g=>c.put(g[0],g[1])))).then(()=>self.skipWaiting());
  const has=f=>ok.some(g=>g[0]===f);
  const keep=has('./')&&has('index.html')?caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('aether-')&&k!=='aether-fonts').map(k=>caches.open(k).then(c=>Promise.all(ok.map(g=>c.put(g[0],g[1].clone()))))))):Promise.resolve();
  return keep.catch(()=>{}).then(()=>{ throw new Error('앱 파일을 다 받지 못했다 · '+(got.length-ok.length)+'개'); }); })); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='aether-fonts').map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
const timeout=(p,ms)=>new Promise((ok,no)=>{ const t=setTimeout(()=>no(new Error('timeout')),ms); p.then(r=>{ clearTimeout(t); ok(r); },x=>{ clearTimeout(t); no(x); }); });
self.addEventListener('fetch',e=>{ const q=e.request; if(q.method!=='GET') return; const u=new URL(q.url);
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){ e.respondWith(caches.open('aether-fonts').then(c=>c.match(q).then(hit=>hit||fetch(q).then(r=>{ if(r.ok||r.type==='opaque') c.put(q,r.clone()); return r; })))); return; }
  if(u.origin!==location.origin) return;
  /* 앱 파일: 저장해 둔 것을 바로 내주고(느린 망에서도 곧장 뜬다), 뒤에서 새 것을 받아 바꿔 둔다 → 다음에 열 때 새 것.
     판(V)이 올라가면 새 워커가 통째로 다시 받아 깔리고, 화면이 알아서 다시 열린다. 저장해 둔 것이 없을 때만 망을 기다린다.
     망도 저장도 없으면 길 찾기(화면 열기)에만 index.html을 내주고, 딸린 파일(JS · CSS)은 실패로 돌려준다(HTML이 JS · CSS 자리에 들어가 깨지지 않게) */
  /* 저장은 주소 뒤의 ?… 를 떼고 한 칸에만 한다(방 코드마다 쌓이지 않게). 같은 곳에서 온 온전한 응답만 저장한다 */
  const key=u.search?new Request(u.origin+u.pathname):q;
  /* 화면 열기(길 찾기)는 망 먼저: 새 판이 나오면 바로 새 화면이 뜬다. 3초 안에 안 오면 저장해 둔 것을 내준다 */
  if(q.mode==='navigate'){ e.respondWith(caches.open(V).then(c=>{ const net=fetch(q,{cache:'no-cache'}).then(r=>{ if(r.ok&&r.type==='basic') c.put(key,r.clone()); return r; });
    return timeout(net,3000).catch(()=>c.match(q,{ignoreSearch:true}).then(hit=>hit||c.match('./index.html')).then(hit=>hit||net)); })); return; }
  e.respondWith(caches.open(V).then(c=>c.match(q,{ignoreSearch:true}).then(hit=>{ const net=fetch(q,{cache:'no-cache'}).then(r=>{ if(r.ok&&r.type==='basic') c.put(key,r.clone()); return r; }); if(hit){ net.catch(()=>{}); return hit; } return timeout(net,8000).catch(()=>q.mode==='navigate'?c.match('./index.html'):Response.error()); }))); });
