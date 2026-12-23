// ---------------- THE WARDEN (Maren) ----------------
const WC={coat:'#39304f',coatDk:'#251f36',iron:'#7c86a3',ironDk:'#4f5874',chain:'#a7b0c8',lock:'#c9a23a',skin:'#d9b49a',mask:'#9aa3bd',eye:'#ffd24a',cloth:'#6b2338'};
function wardenDraw(d,p){const {E,B,P,L}=d,bob=p.bob||0,ln=p.ln||0,cr=p.cr||0,hx=62,hy=86+bob+cr,nx=64+ln,ny=52+bob+cr,hdx=67+ln,hdy=38+bob+cr;
 const f1=p.f1||[52,124],f2=p.f2||[74,124];
 P([[nx-14,ny-4],[nx-24-(p.cw||0),hy+30],[hx-4,hy+34],[hx+6,hy+8]],WC.cloth);
 arm(d,nx-14,ny+4,...(p.bh||[hx-24,hy+4]),40,13,WC.coatDk,WC.skin);
 leg(d,hx-8,hy,f1[0],f1[1],40,14,11,WC.coatDk,'#1e1828');leg(d,hx+8,hy,f2[0],f2[1],40,14,11,WC.coat,'#1e1828',WC.lock);
 P([[nx-16,ny-4],[nx+15,ny-4],[hx+18,hy+6],[hx+22,hy+30],[hx-20,hy+30],[hx-18,hy+6]],WC.coat);
 P([[nx-3,ny],[nx+4,ny],[hx+5,hy+30],[hx-3,hy+30]],WC.coatDk);L(hx-18,hy+2,hx+18,hy+2,5,'#2a2030');
 for(let k=0;k<5;k++){const kx=hx-14+k*6;L(kx,hy+4,kx+1,hy+12+(k%2)*3,1.6,WC.lock);E(kx+1,hy+13+(k%2)*3,1.8,1.8,WC.lock)}
 E(nx-12,ny+2,10,8,WC.ironDk);E(nx+12,ny+2,11,9,WC.iron);for(const s of [-1,1])for(let k=0;k<3;k++)P([[nx+s*12-5+k*5,ny-5],[nx+s*12-3+k*5,ny-12],[nx+s*12-1+k*5,ny-5]],WC.iron);
 E(hdx-4,hdy-2,13,12,'#d9d2c0');E(hdx,hdy,11,12,WC.mask);B(hdx-11,hdy-4,22,3,WC.ironDk);
 d.glow(1);B(hdx+1,hdy-3.5,4,2.5,WC.eye);B(hdx+8,hdy-3.5,3,2.5,WC.eye);d.glow(0);E(hdx+4,hdy+5,2.5,2.5,'#2a2030');B(hdx+3,hdy+6,2,5,'#2a2030');
 // chain flail
 const [cx,cy]=p.fh||[hx+28,hy-6],[ex,ey]=p.flail||[cx+20,cy+26];
 const n=10;for(let k=0;k<=n;k++){const t=k/n,x=lerp(cx,ex,t),y=lerp(cy,ey,t)+Math.sin(t*Math.PI)*(p.sag??8);E(x,y,2.6,2,k%2?WC.chain:'#7c86a3')}
 E(ex,ey,10,11,WC.lock);E(ex-1,ey-1,7,8,'#e7c46a');B(ex-2.5,ey-3,5,7,'#2a2030');L(ex-6,ey-9,ex-6,ey-15,3,WC.chain);L(ex+6,ey-9,ex+6,ey-15,3,WC.chain);L(ex-6,ey-15,ex+6,ey-15,3,WC.chain);
 arm(d,nx+12,ny+4,cx,cy,40,14,WC.coat,WC.skin);for(let k=0;k<4;k++)E(lerp(nx+12,cx,.5)+k*2-3,lerp(ny+4,cy,.5)+k*3-3,3,1.6,WC.chain)}
const WARDEN={n:128,foot:[62,124],
 idle:i=>({bob:[0,1,2,1][i],cw:i,flail:[94,112+[0,1,2,1][i]],sag:10}),
 walk:i=>{const a=i/6*Math.PI*2;return {f1:[62+13*Math.sin(a),124-Math.max(0,Math.cos(a))*6],f2:[62+13*Math.sin(a+Math.PI),124-Math.max(0,Math.cos(a+Math.PI))*6],bob:-Math.abs(Math.sin(a))*2,ln:2,cw:3,flail:[96,114],sag:10}},
 swW:()=>({ln:-6,cw:4,f1:[46,124],f2:[78,124],fh:[56,52],flail:[26,64],sag:4}),
 sw:()=>({ln:8,cw:8,f1:[44,124],f2:[82,124],fh:[96,80],flail:[124,86],sag:2}),
 crouch:()=>({cr:10,f1:[48,124],f2:[78,124],fh:[86,92],flail:[100,118],sag:6}),
 air:()=>({cw:10,f1:[50,112],f2:[78,108],fh:[90,50],bh:[34,60],flail:[100,22],sag:-6}),
 slam:()=>({cr:8,ln:4,f1:[44,124],f2:[80,124],fh:[94,96],flail:[104,120],sag:0}),
 thW:()=>({ln:-4,fh:[60,46],flail:[34,26],sag:6}),
 hurt:()=>({ln:-8,bob:-3,fh:[84,70],flail:[96,110],sag:12}),
 kneel:()=>({cr:18,ln:4,f1:[50,124],f2:[80,120],fh:[84,104],bh:[44,104],flail:[98,120],sag:4})};

// ---------------- THE CROWNFORGED ----------------
const KC={iron:'#4a4250',ironDk:'#2c2632',ironLt:'#6b6170',gold:'#d6a83e',goldDk:'#8f6a22',molten:'#ff7a2a',core:'#ffd27a'};
function colossusDraw(d,p){const {E,B,P,L}=d,bob=p.bob||0,ln=p.ln||0,hx=78,hy=110+bob,nx=80+ln,ny=66+bob,hdx=84+ln,hdy=48+bob,f=p.f||0;
 const f1=p.f1||[60,156],f2=p.f2||[98,156];
 const fist=(x,y,big)=>{E(x,y,big,big*.9,KC.iron);E(x-2,y-3,big*.6,big*.5,KC.ironLt);for(let k=0;k<4;k++)B(x-big*.6+k*big*.35,y-big*.7,big*.25,3,KC.gold)};
 const [bx,by]=p.bh||[hx-40,hy+4];L(nx-22,ny+4,lerp(nx-22,bx,.5)-4,lerp(ny+4,by,.5)+6,16,KC.ironDk);L(lerp(nx-22,bx,.5)-4,lerp(ny+4,by,.5)+6,bx,by,14,KC.ironDk);fist(bx,by,12);
 leg(d,hx-14,hy,f1[0],f1[1],46,20,17,KC.ironDk,'#1c1720',KC.goldDk);leg(d,hx+14,hy,f2[0],f2[1],46,20,17,KC.iron,'#1c1720',KC.gold);
 P([[nx-30,ny-8],[nx+30,ny-8],[hx+26,hy+10],[hx-26,hy+10]],KC.iron);
 for(let k=0;k<6;k++){const x=nx-25+k*10;P([[x,ny-6],[x+3,ny-16],[x+5,ny-9],[x+7,ny-16],[x+10,ny-6]],k%2?KC.gold:KC.goldDk)}
 d.glow(1);const cracks=[[nx-14,ny+4,nx-4,ny+20],[nx-4,ny+20,nx-12,hy],[nx+8,ny+2,nx+14,ny+24],[nx+14,ny+24,nx+6,hy+4],[nx-6,ny+28,nx+6,ny+30]];
 for(const [a,b,c,e] of cracks)L(a,b,c,e,2.4+(f%2),KC.molten);E(nx+1,ny+16,7+f%2,7+f%2,KC.molten);E(nx+1,ny+16,4,4,KC.core);d.glow(0);
 E(nx-30,ny,14,12,KC.ironDk);E(nx+30,ny,15,13,KC.iron);for(const s of [-1,1])for(let k=0;k<3;k++)P([[nx+s*30-8+k*6,ny-8],[nx+s*30-6+k*6,ny-18],[nx+s*30-3+k*6,ny-8]],KC.gold);
 E(hdx,hdy,11,10,KC.iron);P([[hdx-11,hdy-6],[hdx-9,hdy-18],[hdx-4,hdy-9],[hdx,hdy-20],[hdx+4,hdy-9],[hdx+9,hdy-18],[hdx+11,hdy-6]],KC.gold);
 d.glow(1);B(hdx-5,hdy-1,4,3,KC.core);B(hdx+3,hdy-1,4,3,KC.core);if(p.mouth)E(hdx,hdy+6,5,3+p.mouth,KC.molten);d.glow(0);
 const [fx,fy]=p.fh||[hx+38,hy+6];L(nx+24,ny+4,lerp(nx+24,fx,.5)+4,lerp(ny+4,fy,.5)+8,17,KC.iron);L(lerp(nx+24,fx,.5)+4,lerp(ny+4,fy,.5)+8,fx,fy,15,KC.iron);fist(fx,fy,15);
 if(p.hot){d.glow(1);E(fx,fy,10,9,KC.molten);E(fx,fy,6,5,KC.core);d.glow(0)}}
const COLOSSUS={n:160,foot:[78,156],
 idle:i=>({bob:[0,1,2,1][i],f:i}),
 walk:i=>{const a=i/4*Math.PI*2;return {f1:[78-12+14*Math.sin(a),156-Math.max(0,Math.cos(a))*5],f2:[78+12+14*Math.sin(a+Math.PI),156-Math.max(0,Math.cos(a+Math.PI))*5],bob:-Math.abs(Math.sin(a))*3,ln:3,f:i}},
 slW:()=>({ln:-8,bob:-4,fh:[94,34],bh:[34,80],hot:1,f:1}),
 sl:()=>({ln:10,bob:8,f1:[56,156],f2:[104,156],fh:[128,140],bh:[40,130],hot:1}),
 spew:i=>({ln:6,mouth:3+i*2,fh:[112,110],f:i}),
 chW:()=>({ln:-6,bob:4,fh:[110,120],bh:[44,112]}),
 ch:i=>({ln:12,bob:2,f1:[50+i*6,156],f2:[104-i*6,156],fh:[132,96],bh:[30,100],f:i}),
 hurt:()=>({ln:-8,bob:-3,f:1}),
 fall:()=>({bob:22,ln:8,f1:[56,156],f2:[104,150],fh:[118,150],bh:[42,150],f:0})};

// ---------------- REGENT CORVIN ----------------
const RC={robe:'#7a1a30',robeDk:'#4c0f20',black:'#1d1426',trim:'#d6a83e',mask:'#c7cde0',maskDk:'#8e95ad',hair:'#2b2236',eye:'#ff4a5e',shard:'#8ff8ff',shadow:'#2a1440'};
function corvinDraw(d,p){const {E,B,P,L}=d,bob=p.bob||0,ln=p.ln||0,f=p.f||0,ph2=p.p2||0,hx=46,hy=58+bob,nx=47+ln,ny=34+bob,hdx=49+ln,hdy=24+bob;
 const cw=p.cw||0,wv=Math.sin(f*1.57)*2;
 P([[nx-6,ny-3],[nx-22-cw,hy+30+wv],[nx-10-cw*.5,hy+34],[hx+12,hy+34],[nx+8,ny-2]],RC.robeDk);
 if(ph2){for(let k=0;k<7;k++){const x=hx-14+k*5,w=Math.sin(f*1.57+k)*3;P([[x-3,hy+4],[x+3,hy+4],[x+1+w,hy+30+(k%3)*4],[x-1+w*1.4,hy+36+(k%2)*3]],k%2?RC.shadow:'#3d1c5e')}}
 else{P([[hx-9,hy-2],[hx+9,hy-2],[hx+14,hy+34],[hx-12,hy+34]],RC.robe);B(hx-12,hy+31,26,3,RC.trim);P([[hx-2,hy],[hx+3,hy],[hx+4,hy+33],[hx-2,hy+33]],RC.black)}
 const [bx,by]=p.bh||[hx-12,hy+2];arm(d,nx-6,ny+3,bx,by,24,5.5,RC.robeDk,RC.maskDk);
 P([[nx-8,ny-2],[nx+8,ny-2],[hx+9,hy],[hx-9,hy]],RC.robe);L(nx,ny,hx,hy,2,RC.trim);L(hx-9,hy-1,hx+9,hy-1,3,RC.black);
 E(nx-6,ny,5,4,RC.black);E(nx+6,ny,6,4.5,RC.black);B(nx-12,ny-4,6,2,RC.trim);
 P([[hdx-7,hdy-6],[hdx+2,hdy-9],[hdx+6,hdy-5],[hdx-2,hdy-3],[hdx-6,hdy+10],[hdx-10,hdy+2]],RC.hair);
 E(hdx+1,hdy,6.5,7.5,RC.mask);P([[hdx+5,hdy-2],[hdx+9,hdy],[hdx+6,hdy+2]],RC.maskDk);d.glow(1);B(hdx+2,hdy-2,3,1.6,RC.eye);if(ph2)L(hdx+3,hdy-1,hdx+1,hdy+8,1.2,RC.eye);d.glow(0);
 if(ph2){L(hdx-2,hdy-6,hdx+2,hdy+3,1,'#2a2030');L(hdx+2,hdy+3,hdx,hdy+7,1,'#2a2030')}
 d.glow(1);const sh=p.shards??6,cy=hdy-12+Math.sin(f*1.57)*1.5;for(let k=0;k<sh;k++){const a=-1.2+k*.48,x=hdx+Math.sin(a)*10,y=cy-Math.cos(a)*3;P([[x,y-5],[x+2,y],[x,y+3],[x-2,y]],RC.shard)}d.glow(0);
 const [fx,fy]=p.fh||[hx+12,hy+2];arm(d,nx+6,ny+3,fx,fy,24,6,RC.robe,RC.maskDk);
 if(p.orb){d.glow(1);E(fx+3,fy-1,3+p.orb,3+p.orb,RC.eye);E(fx+3,fy-1,1.5+p.orb*.5,1.5+p.orb*.5,'#ffd0d6');d.glow(0)}}
const CORVIN={n:96,foot:[46,94],
 idle:i=>({bob:[0,1,2,1][i]-2,f:i,cw:i}),
 cast:()=>({ln:4,fh:[66,40],bh:[28,48],orb:3,cw:6,bob:-4}),
 big:()=>({ln:-2,fh:[56,18],bh:[30,18],orb:4,cw:8,bob:-6}),
 dashW:()=>({ln:-6,fh:[40,60],bh:[30,56],cw:4,bob:-2}),
 dash:()=>({ln:10,fh:[72,50],bh:[24,52],cw:18,bob:-2,orb:2}),
 hurt:()=>({ln:-7,fh:[56,34],bh:[30,40],cw:3,bob:-3}),
 p2:i=>({p2:1,bob:[0,1,2,1][i]-8,f:i,cw:6+i,shards:7,fh:[62,52],bh:[30,52],orb:1}),
 p2cast:i=>({p2:1,bob:-8,f:i,ln:5,fh:[68,36],bh:[26,40],orb:4,cw:10,shards:7}),
 kneel:()=>({bob:14,ln:6,fh:[58,76],bh:[34,76],cw:2,shards:0})};

// ---------------- registry ----------------
const SPRITES={hero:[HERO,heroDraw],sword:[SWORD,swordDraw],archer:[ARCHER,archerDraw],shield:[SHIELD,shieldDraw],hound:[HOUND,houndDraw],wisp:[WISP,wispDraw],
 brute:[BRUTE,bruteDraw],raven:[RAVEN,ravenDraw],warden:[WARDEN,wardenDraw],colossus:[COLOSSUS,colossusDraw],corvin:[CORVIN,corvinDraw]};
const SCACHE=new Map();
function spr(name,pose,i=0,mode=''){const k=name+'|'+pose+'|'+i+'|'+mode;let c=SCACHE.get(k);if(c)return c;
 const [S,fn]=SPRITES[name];
 if(!mode){c=raster(S.n,d=>fn(d,S[pose](i)))}
 else{const base=spr(name,pose,i),[c2,x]=cv(S.n,S.n);x.drawImage(base,0,0);x.globalCompositeOperation='source-in';x.fillStyle=mode=='flash'?'#ffffff':mode=='ghost'?'#7ff6ff':mode=='shade'?'#c9a0ff':'#000000';x.fillRect(0,0,S.n,S.n);c=c2}
 SCACHE.set(k,c);return c}
