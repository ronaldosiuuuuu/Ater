const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=(()=>{ try{ return require('playwright'); }catch(e){ return require('/opt/node-tools/node_modules/playwright'); } })();
const ROOT=path.resolve(__dirname,'..','..');
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/') p='/index.html'; const f=path.join(ROOT,p); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html'}); fs.createReadStream(f).pipe(r); });
(async()=>{ await new Promise(ok=>srv.listen(0,'127.0.0.1',ok)); const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:'+srv.address().port+'/index.html'); await p.waitForSelector('body.ready',{timeout:30000});
 const r=await p.evaluate(async()=>{ const out=[],W=ms=>new Promise(r=>setTimeout(r,ms)); audioOn(); bgmOff=false; muted=false;
  const ids=['jyForge','jyStar','jySnow','jyGate','jyPrayer','jyCut','jyYor','jyMira','jyDorn','jyFei','jyDanjang','jyFlame','jyFinal','jyEnd','jyCredits'];
  // analyser on compressor output
  const an=AC.createAnalyser(); an.fftSize=2048; SB.C.connect(an); const buf=new Float32Array(2048); const lvl=()=>{ an.getFloatTimeDomainData(buf); let s=0; for(const x of buf) s+=x*x; return +(10*Math.log10(s/2048+1e-12)).toFixed(1); };
  for(const id of ids){ bgmPlayL(id,id==='jyFinal'?{forge:1,company:1}:{}); await W(1800); out.push(id+' playing='+(bgmCur===id&&!!bgm)+' lvl='+lvl()); }
  bgmPlayL('jyFinal',{forge:0,company:0}); await W(800); bgmLayers(['forge','company'],[1,1],.5); bgmLayer('yor',0,.2); bgmTempo(96); bgmPan(.5); bgmTone(800,.3); await W(1500); out.push('final layers L='+Object.keys(bgm.L||{}).join(',')+' bpm='+bgm.bpm+' lvl='+lvl());
  bgmTone(22000,.2); bgmPan(0); bgmLayer('star',1,.3); await W(1200); out.push('star lvl='+lvl());
  bgmCut(.5,1); await W(150); out.push('during cut lvl='+lvl()); await W(700); out.push('after cut lvl='+lvl());
  sndEar(.2,.1); await W(400); out.push('ear 0.2 ok'); sndEar(1,.1);
  for(const k of Object.keys(SFX).filter(k=>/^jy/.test(k))){ lastS[k]=0; sfx(k,1); sfxPan(k,0,-1); }
  await W(1000); bgmStop(); await W(1500); return out; });
 console.log(r.join('\n')); console.log('errors',errs); await b.close(); srv.close(); })();
