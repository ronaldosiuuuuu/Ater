/* 전사의 무덤 화면 점검(r7): 게임을 열어 모험 탭 → 전사의 무덤 → 한 판을 키보드로 끝까지 눌러 본다(PC · 폰 크기).
   오류 · 가로 넘침 · 막힘 · 저장을 보고, 단계마다 처음 본 화면을 shots/에 찍는다(저장소에 올리지 않는다). 서버는 이 도구가 잠깐 띄운다.
   node tools/mudeom_play.js */
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),OUT=path.join(ROOT,'shots');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/') p='/index.html'; const f=path.join(ROOT,p); if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
(async()=>{ fs.mkdirSync(OUT,{recursive:true}); await new Promise(ok=>srv.listen(0,'127.0.0.1',ok)); const url='http://127.0.0.1:'+srv.address().port+'/index.html';
  const b=await chromium.launch(),errs=[];
  const run=async(name,vp,runs)=>{ const ctx=await b.newContext({viewport:vp,deviceScaleFactor:+process.env.DPR||1}),p=await ctx.newPage(); p.on('pageerror',e=>errs.push(name+' 오류: '+e.message.slice(0,300))); p.on('console',m=>{ if(m.type()==='error') errs.push(name+' 콘솔: '+m.text().slice(0,300)); });
    await p.addInitScript(()=>{ try{ if(!localStorage.getItem('aetherSeen')){ localStorage.setItem('aetherWipe','1.8.0'); localStorage.setItem('aetherSeen','1'); localStorage.setItem('aetherName','용사'); localStorage.setItem('aetherProfile',JSON.stringify({open:true,palace:1,tut:1,coin:1})); localStorage.setItem('aetherUiDev',JSON.stringify({pv:'9.9.9'})); } }catch(e){} });
    await p.goto(url); await p.waitForSelector('body.ready',{timeout:20000}); await p.addStyleTag({content:'#toast{display:none!important}'}); await p.waitForTimeout(500);
    const seen={},shot=async k=>{ if(seen[k]) return; seen[k]=1; await p.waitForTimeout(900); await p.screenshot({path:path.join(OUT,'tomb-'+name+'-'+k+'.png')}); };
    const wide=async w=>{ if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) errs.push(name+' 가로 넘침: '+w); };
    await p.evaluate(()=>goPage('adv')); await p.waitForTimeout(300); await shot('0adv'); await p.click('[data-adv="tomb"]'); await p.waitForTimeout(300); await shot('1home'); await wide('첫 화면');
    for(let g=0;g<runs;g++){ if(g===1){ await p.click('#tomb .md-org:nth-child(3)'); await p.waitForTimeout(100); } await p.click('#tomb [data-md="start"]'); await p.waitForTimeout(250); let n=0,end=false;
      while(n++<500){ const ph=await p.evaluate(()=>{ const v=document.getElementById('mdv'); if(v.hidden) return 'closed'; if(v.querySelector('.md-end')) return 'end'; const h=v.querySelector('.md-sc h2'); return v.querySelector('.md-fight')?'fight':v.querySelector('.md-roll')?'result':h?h.firstChild.textContent.replace(/^\d+층 · /,''):'?'; });
        if(ph==='closed'){ errs.push(name+' 창이 닫혔다'); break; } await shot('p-'+ph.replace(/[^가-힣a-z]/g,'').slice(0,10)); if(n%9===0) await wide(ph); if(ph==='end'){ end=true; break; }
        if(n===6){ await p.keyboard.press('l'); await shot('log'); await p.keyboard.press('l'); }
        if(ph==='fight'){ const key=await p.evaluate(()=>{ const B=[...document.querySelectorAll('#mdv .md-acts>button')],big=!!document.querySelector('.md-intent.big'),hp=parseFloat(document.querySelector('.md-strip .md-hpb i').style.width); let i=0;
            if(big){ const r=B.findIndex(x=>x.classList.contains('rec')&&!x.disabled&&x.dataset.k==='sk'); i=r>=0?r:1; } else if(hp<35){ const q=B.findIndex(x=>x.dataset.k==='pot'&&!x.disabled); if(q>=0) i=q; } else { const s=B.findIndex(x=>x.dataset.k==='sk'&&!x.disabled&&/피해 \d+%/.test(x.textContent)); if(s>=0&&!document.querySelector('.md-intent em').textContent.includes('막으며')) i=s; } return String(i+1); }); await p.keyboard.press(key); }
        else { const k=await p.evaluate(()=>{ const B=[...document.querySelectorAll('#mdv .md-colA .md-opts>button')]; if(B.length){ let bi=-1,bv=-1; B.forEach((x,i)=>{ if(x.disabled) return; const e=x.querySelector('em'),m=e&&/(\d+)%/.exec(e.textContent),v=m?+m[1]:x.classList.contains('dim')?1:50; if(v>bv){ bv=v; bi=i; } }); if(bi>=0&&!(B[bi].dataset.md==='buy'&&B.filter(x=>x.disabled).length>=2)) return String(bi+1); } return document.querySelector('#mdv .md-go .go:not([disabled])')?'Enter':''; });
          if(!k){ errs.push(name+' 막혔다: '+ph); break; } await p.keyboard.press(k); }
        await p.waitForTimeout(30); }
      const info=await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('aetherTomb')||'{}'); return (s.runs|0)+'판 · 묘비 '+((s.graves||[]).length)+' · 최고 '+(s.best|0)+'층 · 완주 '+(s.clears|0)+' · 저장 '+JSON.stringify(s).length+'자 · 하던 판 '+(s.run?'있음':'없음'); });
      console.log(name+' '+(g+1)+'번째 판: 걸음 '+n+(end?' · 끝 화면':' · 끝나지 않음')+' · '+info); if(!end){ errs.push(name+' 판이 끝나지 않았다'); break; }
      await p.click('#mdv [data-md="close"]'); await p.waitForTimeout(250); if(g===0) await shot('9home'); }
    if(await p.evaluate(()=>!document.getElementById('mdv').hidden)){ await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
    /* 하던 판 이어 하기: 판 중간에 닫았다가 새로 열어도 같은 자리다 */
    if(await p.$('#tomb [data-md="start"]')) await p.click('#tomb [data-md="start"]'); else await p.click('#tomb [data-md="resume"]'); await p.waitForTimeout(200); await p.keyboard.press('1'); await p.waitForTimeout(100); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    const a=await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('aetherTomb')); return s.run?s.run.phase+s.run.floor:''; }); await p.reload(); await p.waitForSelector('body.ready',{timeout:20000}); await p.evaluate(()=>goPage('tomb')); await p.waitForTimeout(300);
    const r=await p.$('#tomb [data-md="resume"]'); if(!a||!r) errs.push(name+' 이어 하기가 없다'); else { await r.click(); await p.waitForTimeout(200); const c=await p.evaluate(()=>!document.getElementById('mdv').hidden); if(!c) errs.push(name+' 이어 하기가 열리지 않는다'); await shot('resume'); }
    await ctx.close(); };
  await run('pc',{width:1280,height:800},3); await run('ph',{width:390,height:844},2);
  const E=[...new Set(errs)]; console.log(E.length?'전사의 무덤 화면 점검 실패 '+E.length+'건\n'+E.join('\n'):'전사의 무덤 화면 점검 통과 · 그림은 shots/tomb-*.png'); await b.close(); srv.close(); process.exit(E.length?1:0); })().catch(e=>{ console.log('실패',e.message); process.exit(1); });
