const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=(()=>{ try{ return require('playwright'); }catch(e){ return require('/opt/node-tools/node_modules/playwright'); } })();
const ROOT=path.resolve(__dirname,'..','..');
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/') p='/index.html'; const f=path.join(ROOT,p); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html'}); fs.createReadStream(f).pipe(r); });
(async()=>{ await new Promise(ok=>srv.listen(0,'127.0.0.1',ok)); const b=await chromium.launch(),p=await b.newPage(); await p.goto('http://127.0.0.1:'+srv.address().port+'/index.html'); await p.waitForSelector('body.ready',{timeout:30000});
 console.log(await p.evaluate(process.argv[2])); await b.close(); srv.close(); })();
