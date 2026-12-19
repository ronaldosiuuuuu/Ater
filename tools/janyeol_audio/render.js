/* 잔열 소리 오프라인 점검: node render.js [tracks|sfx|all] [id,id] — 곡 · 효과음을 OfflineAudioContext로 그려 수치를 내고 그림(파형 · 스펙트로그램)을 남긴다 */
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=(()=>{ try{ return require('playwright'); }catch(e){ return require('/opt/node-tools/node_modules/playwright'); } })();
const ROOT=path.resolve(__dirname,'..','..'),OUT=process.env.JY_AUDIO_OUT||path.join(require('os').tmpdir(),'janyeol_audio'),mode=process.argv[2]||'all',only=(process.argv[3]||'').split(',').filter(Boolean);
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/') p='/index.html'; const f=path.join(ROOT,p); if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
/* 곡 시나리오: [곡, 마디 수, 처음 겹, [[초, {겹:크기}, 바뀌는 시간]…], 이름] */
const TR=[
 ['journey',8],['jycave',8],['jyfight',8],['clash',8],
 ['jyForge',16,{base:0,pad:.35}],['jyForge',16,null,null,'full'],['jyStar',8],['jySnow',16,null,[[12,{yor:1},1],[24,{yor:0,mira:1},1],[36,{mira:0,fei:1},1]]],['jyGate',16,null,[[25,{beat:0},.05],[28,{beat:1},.05]]],
 ['jyPrayer',8,null,[[10,{},0,'pan',-.8],[20,{},0,'tone',600]]],['jyCut',8],
 ['jyYor',16],['jyMira',16,null,[[25,{band:0},.3]]],['jyDorn',16],['jyFei',8],['jyDanjang',16,null,[[8,{yor:1},1],[14,{mira:1},1],[20,{dorn:1},1],[26,{fei:1},1],[32,{chief:1},1]]],['jyFlame',8],
 ['jyFinal',24,null,[[6,{forge:1},2],[14,{company:1,yor:1,mira:0,dorn:0,fei:0,chief:0},1],[20,{mira:1},1],[24,{dorn:1},1],[28,{fei:1},1],[32,{chief:1},1],[38,{},0,'tempo',96],[44,{star:1},.5],[62,{desp:0},3]]],
 ['jyEnd',16],['jyCredits',24]];
(async()=>{ fs.mkdirSync(OUT,{recursive:true}); await new Promise(ok=>srv.listen(0,'127.0.0.1',ok)); const url='http://127.0.0.1:'+srv.address().port+'/index.html';
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),p=await (await b.newContext({viewport:{width:1200,height:700}})).newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,300))); p.on('console',m=>{ if(m.type()==='error') errs.push('console '+m.text().slice(0,200)); });
  await p.addInitScript(()=>{ try{ localStorage.setItem('aetherWipe','1.8.0'); localStorage.setItem('aetherSeen','1'); localStorage.setItem('aetherName','용사'); localStorage.setItem('aetherProfile',JSON.stringify({open:true,palace:1,tut:1,coin:1})); }catch(e){} });
  await p.goto(url); await p.waitForSelector('body.ready',{timeout:30000});
  await p.evaluate(()=>{ let mr=0; const R0=Math.random; Math.random=function(){ mr++; return R0(); }; window.__mr=()=>mr;
    window.__stats=(buf,name)=>{ const L=buf.getChannelData(0),R=buf.getChannelData(1),sr=buf.sampleRate,n=L.length; let pk=0,nan=0,ss=0,sl=0,sr2=0; const sec=Math.floor(n/sr),per=[];
      for(let i=0;i<n;i++){ const a=L[i],c=R[i]; if(!Number.isFinite(a)||!Number.isFinite(c)){ nan++; continue; } const m=Math.max(Math.abs(a),Math.abs(c)); if(m>pk) pk=m; ss+=(a*a+c*c)/2; sl+=a*a; sr2+=c*c; }
      const W=Math.floor(sr*.05),env=[]; for(let i=0;i+W<=n;i+=W){ let s=0; for(let j=i;j<i+W;j++) s+=(L[j]*L[j]+R[j]*R[j])/2; env.push(Math.sqrt(s/W)); }
      const db=x=>x>0?20*Math.log10(x):-200; const act=env.filter(x=>x>1e-4); const sorted=act.slice().sort((a,b)=>a-b);
      let gaps=0; for(let i=1;i<env.length;i++) if(env[i]<1e-3&&env[i-1]>=3e-3) gaps++;
      return {name,peak:+pk.toFixed(3),rmsDb:+db(Math.sqrt(ss/n)).toFixed(1),actRmsDb:+db(Math.sqrt(act.reduce((a,x)=>a+x*x,0)/Math.max(1,act.length))).toFixed(1),p95Db:+db(sorted[Math.floor(sorted.length*.95)]||0).toFixed(1),lr:+(db(Math.sqrt(sl/n))-db(Math.sqrt(sr2/n))).toFixed(1),nan,gaps,env}; };
    window.__draw=(buf,env,title)=>{ let c=document.getElementById('__cv'); if(!c){ c=document.createElement('canvas'); c.id='__cv'; c.width=1200; c.height=420; c.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#000'; document.body.appendChild(c); }
      const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,1200,420); const L=buf.getChannelData(0),sr=buf.sampleRate,N=1024,cols=1200,step=Math.max(1,Math.floor((L.length-N)/cols));
      const re=new Float32Array(N),im=new Float32Array(N); const fft=()=>{ for(let i=1,j=0;i<N;i++){ let bit=N>>1; for(;j&bit;bit>>=1) j^=bit; j^=bit; if(i<j){ [re[i],re[j]]=[re[j],re[i]]; [im[i],im[j]]=[im[j],im[i]]; } } for(let len=2;len<=N;len<<=1){ const a=-2*Math.PI/len; for(let i=0;i<N;i+=len) for(let k=0;k<len/2;k++){ const wr=Math.cos(a*k),wi=Math.sin(a*k),ur=re[i+k],ui=im[i+k],vr=re[i+k+len/2]*wr-im[i+k+len/2]*wi,vi=re[i+k+len/2]*wi+im[i+k+len/2]*wr; re[i+k]=ur+vr; im[i+k]=ui+vi; re[i+k+len/2]=ur-vr; im[i+k+len/2]=ui-vi; } } };
      const img=x.createImageData(cols,300); for(let cI=0;cI<cols;cI++){ const o=cI*step; for(let i=0;i<N;i++){ re[i]=(L[o+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/N)); im[i]=0; } fft();
        for(let y=0;y<300;y++){ const fr=30*Math.pow(16000/30,(299-y)/299),bin=Math.min(N/2-1,Math.round(fr/sr*N)),mg=Math.hypot(re[bin],im[bin]),d=Math.max(0,Math.min(1,(20*Math.log10(mg/(N/4)+1e-9)+85)/70)),q=(y*cols+cI)*4; img.data[q]=255*Math.min(1,d*1.6); img.data[q+1]=255*Math.max(0,d*1.6-.6); img.data[q+2]=255*Math.max(0,d-.7)*3; img.data[q+3]=255; } }
      x.putImageData(img,0,0); x.strokeStyle='#6af'; x.beginPath(); env.forEach((v,i)=>{ const X=i/env.length*1200,Y=419-Math.max(0,Math.min(118,(20*Math.log10(v+1e-9)+60)*2)); i?x.lineTo(X,Y):x.moveTo(X,Y); }); x.stroke(); x.fillStyle='#fff'; x.font='14px monospace'; x.fillText(title,6,16); x.fillStyle='#345'; for(const d of [-40,-30,-20,-10]){ x.fillRect(0,419-(d+60)*2,1200,1); } };
  });
  const res=[];
  if(mode==='tracks'||mode==='all') for(const [id,bars,lay0,chg,tag] of TR){ if(only.length&&!only.includes(id)) continue;
    const r=await p.evaluate(async([id,bars,lay0,chg,tag])=>{ const sr=44100,T=TRK[id],bl=(T.bt||4)*60/T.bpm,dur=bars*bl+3; const m0=__mr();
      AC=new OfflineAudioContext(2,Math.ceil(sr*dur),sr); SB=null; bgmNzB=null; sndBus(); BG=T; bgmCur=id;
      const G0=AC.createGain(); G0.gain.value=.55; G0.connect(SB.mu); const rs=AC.createGain(); rs.gain.value=T.st.rv||.18; G0.connect(rs); rs.connect(SB.rv);
      bgm={g:G0,rs,next:.05,bar:0,lv:Object.assign({},lay0||{})}; let err=null;
      const tick=()=>{ try{ while(bgm.next<AC.currentTime+.7&&bgm.next<bars*bl){ bgmBar(bgm.next,bgm.bar%(T.len||16)); bgm.next+=bl; bgm.bar++; } }catch(e){ err=err||e.message; } };
      for(let s=0;s<dur;s+=.25) AC.suspend(s).then(()=>{ tick(); for(const [at,o,sec,fn,arg] of chg||[]) if(at>=s&&at<s+.25){ bgmLayers(o,sec); if(fn==='pan') bgmPan(arg,1); if(fn==='tone') bgmTone(arg,1); if(fn==='tempo') bgmTempo(arg); } AC.resume(); });
      const buf=await AC.startRendering(); const st=__stats(buf,id+(tag?'#'+tag:'')); __draw(buf,st.env,id+' · '+T.name+(chg?' · 겹 바뀜 '+chg.map(c=>c[0]+'s '+JSON.stringify(c[1])).join(' '):'')); delete st.env; st.err=err; st.mathRandom=__mr()-m0; st.sec=+dur.toFixed(1); bgm=null; return st; },[id,bars,lay0,chg,tag]);
    await p.screenshot({path:path.join(OUT,'t_'+id+(tag?'_'+tag:'')+'.png'),clip:{x:0,y:0,width:1200,height:420}}); res.push(r); console.log(JSON.stringify(r)); }
  if(mode==='sfx'||mode==='all'){ const ks=await p.evaluate(()=>Object.keys(SFX)); for(const k of ks){ if(only.length?!only.includes(k):!/^jy/.test(k)&&!['hit','crit','kill','forge','win','boss'].includes(k)) continue;
      for(const a of (k==='jyStage'?[1,2,3,4]:k==='jyMem'||k==='jyEmberFall'?[0,1,2,3,4,5]:k==='jyTear'?[0,1]:k==='jyIgnite'?[0,.3]:k==='jyGrunt'?[0,1,2,3]:[0])){ const r=await p.evaluate(async([k,a])=>{ const sr=44100,dur=k==='jyBurnLong'||k==='jyTrueFlame'||k==='jyCall'?5:3; const m0=__mr();
        AC=new OfflineAudioContext(2,sr*dur,sr); SB=null; sndBus(); let err=null; try{ SFX[k](a,1); }catch(e){ err=e.message; } const buf=await AC.startRendering(); const st=__stats(buf,k+(a?'#'+a:'')); __draw(buf,st.env,k+' a='+a); delete st.env; st.err=err; st.mathRandom=__mr()-m0; return st; },[k,a]);
        await p.screenshot({path:path.join(OUT,'s_'+k+(a?'_'+a:'')+'.png'),clip:{x:0,y:0,width:1200,height:420}}); res.push(r); console.log(JSON.stringify(r)); } } }
  fs.writeFileSync(path.join(OUT,'stats-'+mode+'.json'),JSON.stringify(res,null,1)); console.log('errors:',errs.length?errs:'none'); await b.close(); srv.close(); })().catch(e=>{ console.error(e); process.exit(1); });
