/* 그림 모아 보기(r2): 게임을 열어 도트 그림을 한 장으로 찍는다. 그림을 고친 뒤 눈으로 확인할 때 쓴다.
   node tools/gallery.js chars [열쇠,열쇠…]   캐릭터를 경기장에 늘어놓는다(안 적으면 모두)
   node tools/gallery.js mons  [열쇠,열쇠…]   몬스터 · 레이드 보스
   node tools/gallery.js fight [넷]          2대2 전투에서 스킬을 쓰는 장면 다섯 장(나,우리 팀,상대,상대 팀 열쇠)
   node tools/gallery.js bgm                 곡마다 열여섯 마디가 오류 없이 깔리는지(소리를 듣지는 못한다)
   그림은 shots/ 에 남는다(저장소에 올리지 않는다). 서버는 이 도구가 잠깐 띄운다 */
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),OUT=path.join(ROOT,'shots'),mode=process.argv[2]||'chars',keys=(process.argv[3]||'').split(',').filter(Boolean);
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/') p='/index.html'; const f=path.join(ROOT,p); if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
(async()=>{ fs.mkdirSync(OUT,{recursive:true}); await new Promise(ok=>srv.listen(0,'127.0.0.1',ok)); const url='http://127.0.0.1:'+srv.address().port+'/index.html';
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),ctx=await b.newContext({viewport:{width:1280,height:760},deviceScaleFactor:+process.env.DPR||1}),p=await ctx.newPage(); p.on('pageerror',e=>console.log('오류',e.message.slice(0,300)));
  await p.addInitScript(()=>{ try{ localStorage.setItem('aetherWipe','1.8.0'); localStorage.setItem('aetherSeen','1'); localStorage.setItem('aetherName','용사'); localStorage.setItem('aetherProfile',JSON.stringify({open:true,palace:1,tut:1,coin:1})); localStorage.setItem('aetherUiDev',JSON.stringify({pv:'9.9.9'})); }catch(e){} });
  await p.goto(url); await p.waitForSelector('body.ready',{timeout:20000}); await p.addStyleTag({content:'#toast{display:none!important}'}); await p.waitForTimeout(800);
  const shot=async n=>{ const f=path.join(OUT,n+'.png'); await p.screenshot({path:f}); console.log('→',f); };
  if(mode==='bgm'){ const r=await p.evaluate(()=>{ const out=[]; audioOn(); for(const id of Object.keys(TRK)){ try{ bgmPlay(id); if(!bgm){ out.push(id+' 소리 장치 없음'); continue; } for(let n=0;n<16;n++) bgmBar(AC.currentTime+2+n,n); out.push(id+' 통과 · '+TRK[id].name); }catch(e){ out.push(id+' 오류 '+e.message); } } bgmStop(); return out; }); console.log(r.join('\n')); }
  else if(mode==='fight'){ await p.evaluate(k=>{ setMode(1); teamN=2; diff=2; sel.me=k[0]||'arthur'; sel.al=[k[1]||'stella',null,null,null]; sel.foe=k[2]||'max'; sel.fo=[k[3]||'ei',null,null,null]; OPT.map='basic'; launch(); },keys); await p.waitForTimeout(4200);
    for(let i=0;i<5;i++){ await p.evaluate(i=>{ for(const e of ents){ if(e.dead) continue; const k=['n1','n2','aw'][i%3]; try{ e.cd[k]=0; e.busy=0; cast(e,k); }catch(x){} } },i); await p.waitForTimeout(350); await shot('fight-'+(keys[0]?keys[0]+'-':'')+i); } }
  else { await p.evaluate(()=>{ setMode(1); teamN=1; diff=0; sel.me='castor'; sel.foe='vega'; OPT.map='basic'; launch(); }); await p.waitForTimeout(3200);
    const all=await p.evaluate(m=>m==='mons'?[...new Set(MONS.concat(Object.keys(PXMK)))].filter(k=>CH[k]):Object.keys(CH).filter(k=>!CH[k].mon&&!CH[k].re),mode),list=keys.length?keys:all,PER=mode==='mons'?24:48;
    for(let pg=0;pg*PER<list.length;pg++){ const miss=await p.evaluate(([ks,mons])=>{ paused=true; const base=ents[1],out=[],C=mons?8:12,sx=mons?3.4:2.2,sy=mons?4.2:2.6; ents.length=1; ents[0].x=-99; ents[0].y=-99;
        ks.forEach((k,i)=>{ if(!CH[k]){ out.push(k); return; } ents.push(Object.assign({},base,{key:k,c:CH[k],rad:CH[k].rad,x:cam.x+2.2+(i%C)*sx,y:cam.y+2.6+Math.floor(i/C)*sy,aim:{x:i%3?1:-1,y:.2},st:[],sh:[],mv:{x:0,y:0},pname:'',hp:1,max:1,dead:false})); });
        floats.length=0; fx.length=0; parts.length=0; projs.length=0; feats.length=0; draw(); return out; },[list.slice(pg*PER,pg*PER+PER),mode==='mons']); if(miss.length) console.log('없는 열쇠',miss.join(' ')); await shot(mode+'-'+(pg+1)); } }
  await b.close(); srv.close(); })().catch(e=>{ console.log('실패',e.message); process.exit(1); });
