/* 도트 표 미리보기(r2): pxmon.js의 보스 그림(PXB)과 몬스터 틀(PXMS)을 한 장의 PNG로 뽑는다. 브라우저 없이 돈다.
   node tools/sprites.js [나올 파일.png] [--only 열쇠,열쇠] [--file 조각.js] [--scale 4] [--mobs]
   --file: module.exports={열쇠:{m,sp,x,f}} 꼴의 조각 파일을 PXB 위에 덮어 본다(게임 파일을 고치기 전에 보기)
   줄 길이가 어긋나거나 모르는 글자가 있으면 알리고 1로 끝난다. 그림 차례는 화면에 적는다 */
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const ROOT=path.join(__dirname,'..'),M=require(path.join(ROOT,'pxmon.js'));
const av=process.argv.slice(2),opt=n=>{ const i=av.indexOf('--'+n); return i<0?null:(av[i+1]||''); };
const out=av[0]&&!av[0].startsWith('--')?av[0]:path.join(ROOT,'sprites.png'),SC=+(opt('scale')||4),only=(opt('only')||'').split(',').filter(Boolean);
/* 미리보기에만 쓰는 몸 색(게임에서는 캐릭터 자료의 색을 쓴다) */
const COL={golem:'#b48cff',ggolem:'#c9a0ff',hydra:'#8fe36b',b_gobking:'#6fae3a',b_skull:'#e0dcc8',b_swamp:'#4a8a5a',b_fgiant:'#e0562a',b_shadow:'#3a2a5a',b_paladin:'#c8b06a',b_storm:'#8ad0ff',b_fdragon:'#9fd8f0',b_eye:'#b04ad8',b_guardian:'#b8a070',
  s_urkan:'#8a6a4a',s_lion:'#d8a84a',s_behemoth:'#5a7a4a',s_centaur:'#a07a5a',s_scorpion:'#c8a04a',s_cactus:'#5fae5a',s_sphinx:'#e0c06a',s_pyrite:'#d8c85a',s_dynamis:'#b08ad8',d_ursaon:'#8a5a3a',d_dryad:'#5fae5a',d_mino:'#a0522d',d_giant:'#7a6a4a',d_park:'#c8a04a',d_antqueen:'#8a3a2a',d_god:'#d8c890',d_sandking:'#e0c06a',korhen:'#c0392b'};
const ELC={golem:'#c9a0ff',ggolem:'#c9a0ff',hydra:'#8fe36b',d_ursaon:'#c8a070',d_mino:'#c8a070',d_giant:'#c8a070',d_antqueen:'#c8a070',d_sandking:'#c8a070',d_dryad:'#8fe36b',d_park:'#ff8a4a'};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],shade=(h,k)=>hex(h).map(v=>Math.max(0,Math.min(255,Math.round(v*k))));
const colOf=(ch,B,c,el)=>ch==='a'?hex(c):ch==='b'?shade(c,.62):ch==='d'?shade(c,.38):ch==='c'?shade(c,1.25):ch==='l'?shade(c,1.55):ch==='e'?hex(el):(B.x&&B.x[ch])?hex(B.x[ch]):M.PXPAL[ch]?hex(M.PXPAL[ch]):null;
let PXB=Object.assign({},M.PXB),bad=0; const frag=opt('file'); if(frag) Object.assign(PXB,require(path.resolve(frag)));
const items=[];
for(const k of Object.keys(PXB)){ if(only.length&&!only.includes(k)) continue; const B=PXB[k]; if(!B||!Array.isArray(B.f)){ console.log('잘못된 칸',k); bad++; continue; }
  const F=B.m?B.f.map(r=>r+r.split('').reverse().join('')):B.f,W=F[0].length; F.forEach((r,j)=>{ if(r.length!==W){ console.log('줄 길이 어긋남',k,'줄',j,r.length,'≠',W); bad++; } });
  items.push({k,B,F,sp:B.sp==null?Math.round(F.length*.5):B.sp,c:COL[k]||'#b48cff',el:ELC[k]||'#b48cff'}); }
if(av.includes('--mobs')) for(const k of Object.keys(M.PXMS)){ if(only.length&&!only.includes(k)) continue; M.PXMS[k].forEach((F,n)=>{ const W=F[0].length; F.forEach((r,j)=>{ if(r.length!==W){ console.log('줄 길이 어긋남',k,n,'줄',j); bad++; } }); }); items.push({k:'틀 '+k,B:{},F:M.PXMS[k][0],sp:0,c:'#8fce6a',el:'#ffd76a'}); }
/* 한 칸에 두 장면(숨쉬기 앞 · 뒤)을 나란히 */
const PAD=3,cw=Math.max(...items.map(i=>i.F[0].length))*2+PAD*3,chh=Math.max(...items.map(i=>i.F.length))+PAD*2+1,COLS=Math.min(4,items.length)||1,ROWS=Math.ceil(items.length/COLS)||1,W=cw*COLS,H=chh*ROWS;
const px=new Uint8Array(W*H*3); for(let i=0;i<W*H;i++){ px[i*3]=20; px[i*3+1]=7; px[i*3+2]=22; } const solid=new Uint8Array(W*H);
const put=(x,y,c)=>{ if(x<0||y<0||x>=W||y>=H) return; const i=y*W+x; px[i*3]=c[0]; px[i*3+1]=c[1]; px[i*3+2]=c[2]; solid[i]=1; };
items.forEach((it,n)=>{ const bx=(n%COLS)*cw,by=Math.floor(n/COLS)*chh,fw=it.F[0].length,fh=it.F.length; console.log('가로 '+(n%COLS+1)+' · 세로 '+(Math.floor(n/COLS)+1)+'  '+it.k+'  '+fw+'×'+fh);
  for(let fr=0;fr<2;fr++){ const ox=bx+PAD+fr*(fw+PAD),oy=by+chh-PAD-fh; for(let j=0;j<fh;j++) for(let i=0;i<fw;i++){ const ch=it.F[j][i]; if(ch==='.') continue; const c=colOf(ch,it.B,it.c,it.el); if(!c){ console.log('모르는 글자',it.k,ch); bad++; continue; } put(ox+i,oy+j+(fr&&j<it.sp?1:0),c); } } });
/* 외곽선(게임의 캐릭터 층과 같은 꼴) */
{ const o=solid.slice(); for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const i=y*W+x; if(o[i]) continue; if((x>0&&o[i-1])||(x<W-1&&o[i+1])||(y>0&&o[i-W])||(y<H-1&&o[i+W])){ px[i*3]=10; px[i*3+1]=6; px[i*3+2]=18; } } }
/* PNG로 쓴다(확대는 점 그대로) */
const OW=W*SC,OH=H*SC,raw=Buffer.alloc((OW*3+1)*OH); for(let y=0;y<OH;y++){ const r=y*(OW*3+1); raw[r]=0; const sy=Math.floor(y/SC); for(let x=0;x<OW;x++){ const s=(sy*W+Math.floor(x/SC))*3,d=r+1+x*3; raw[d]=px[s]; raw[d+1]=px[s+1]; raw[d+2]=px[s+2]; } }
const crcT=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xedb88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })(),crc=b=>{ let c=0xffffffff; for(const v of b) c=crcT[(c^v)&255]^(c>>>8); return (c^0xffffffff)>>>0; };
const chunk=(t,d)=>{ const l=Buffer.alloc(4); l.writeUInt32BE(d.length); const td=Buffer.concat([Buffer.from(t),d]),c=Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l,td,c]); };
const ih=Buffer.alloc(13); ih.writeUInt32BE(OW,0); ih.writeUInt32BE(OH,4); ih[8]=8; ih[9]=2;
fs.writeFileSync(out,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
console.log((bad?'문제 '+bad+'건 · ':'')+'그림 '+items.length+'개 → '+out); process.exit(bad?1:0);
