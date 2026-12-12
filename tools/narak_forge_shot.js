/* 나락 무기 제련 화면 찍기(v.0.0.4): 모루 단계에 선 판을 저장에 넣고 첫 화면 · 모루 · 고른 뒤 · 능력치를 PC · 폰 크기로 찍는다(shots/ · 올리지 않는다).
   node tools/narak_forge_shot.js */
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),OUT=path.join(ROOT,'shots'),NK=require(path.join(ROOT,'game/narak.js'));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/') p='/index.html'; const f=path.join(ROOT,p); if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
(async()=>{ fs.mkdirSync(OUT,{recursive:true}); await new Promise(ok=>srv.listen(0,'127.0.0.1',ok)); const url='http://127.0.0.1:'+srv.address().port+'/index.html';
  const R=NK.newRun({},'sword',11); NK.pactPick(R,-1); R.floor=3; R.gold=120; R.phase='rest'; NK.rest(R,'heal'); if(R.phase!=='forge') throw new Error('모루 단계가 아니다');
  const b=await chromium.launch(),errs=[];
  for(const [name,vp] of [['pc',{width:1280,height:800}],['ph',{width:390,height:844}]]){ const ctx=await b.newContext({viewport:vp,deviceScaleFactor:+process.env.DPR||1}),p=await ctx.newPage(); p.on('pageerror',e=>errs.push(name+' 오류: '+e.message.slice(0,300))); p.on('console',m=>{ if(m.type()==='error') errs.push(name+' 콘솔: '+m.text().slice(0,300)); });
    await p.addInitScript(run=>{ try{ if(!localStorage.getItem('aetherSeen')){ localStorage.setItem('aetherWipe','1.8.0'); localStorage.setItem('aetherSeen','1'); localStorage.setItem('aetherName','용사'); localStorage.setItem('aetherProfile',JSON.stringify({open:true,palace:1,tut:1,coin:1})); localStorage.setItem('aetherNarak',JSON.stringify({run})); } }catch(e){} },R);
    await p.goto(url); await p.waitForSelector('body.ready',{timeout:20000}); await p.addStyleTag({content:'#toast{display:none!important}'}); await p.waitForTimeout(400);
    const shot=async k=>{ await p.waitForTimeout(500); await p.screenshot({path:path.join(OUT,'forge-'+name+'-'+k+'.png')}); if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) errs.push(name+' 가로 넘침: '+k); };
    await p.evaluate(()=>goPage('abyss')); await p.waitForTimeout(300); 
    await p.click('#abyss [data-nk="resume"]'); await p.waitForTimeout(300); if(!(await p.$('#nkv [data-nk="fggo"]'))) errs.push(name+' 모루 단계가 열리지 않는다'); await shot('1anvil');
    await p.keyboard.press('2'); await shot('2pick'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    const fg=await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('aetherNarak')); return s.run&&s.run.fg+' '+s.run.phase; }); if(fg!=='1 path') errs.push(name+' 제련이 저장되지 않았다: '+fg);
    await p.click('#nkv [data-nk="stats"]'); await shot('3stats'); await ctx.close(); 
    /* 하던 판을 지우고 첫 화면의 제련 트리 */
    { const c2=await b.newContext({viewport:vp}),q=await c2.newPage(); q.on('pageerror',e=>errs.push(name+' 오류: '+e.message.slice(0,300))); await q.addInitScript(()=>{ try{ localStorage.setItem('aetherWipe','1.8.0'); localStorage.setItem('aetherSeen','1'); localStorage.setItem('aetherName','용사'); localStorage.setItem('aetherProfile',JSON.stringify({open:true,palace:1,tut:1,coin:1})); }catch(e){} });
      await q.goto(url); await q.waitForSelector('body.ready',{timeout:20000}); await q.evaluate(()=>goPage('abyss')); await q.waitForTimeout(300); const d=await q.$('#abyss details.nk-fgd>summary'); if(!d) errs.push(name+' 첫 화면에 제련 트리가 없다'); else { await d.click(); await d.scrollIntoViewIfNeeded(); await q.waitForTimeout(400); await q.screenshot({path:path.join(OUT,'forge-'+name+'-0home.png')}); if(await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) errs.push(name+' 가로 넘침: 첫 화면'); } await c2.close(); } }
  const E=[...new Set(errs)]; console.log(E.length?'나락 제련 화면 점검 실패 '+E.length+'건\n'+E.join('\n'):'나락 제련 화면 점검 통과 · 그림은 shots/forge-*.png'); await b.close(); srv.close(); process.exit(E.length?1:0); })().catch(e=>{ console.log('실패',e.message); process.exit(1); });
