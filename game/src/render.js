// ===== rendering =====
const cvs=document.getElementById('c');let g=cvs.getContext('2d');
const FSERIF="'Cormorant Garamond','Cormorant',Garamond,'Palatino Linotype',Palatino,Georgia,serif",FPIX="'Silkscreen','Courier New',monospace";
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function txt(s,x,y,c='#fff',al='center',sz=6,font=FPIX,sh='#000'){g.font=(font==FSERIF?'600 ':'')+sz+'px '+font;g.textAlign=al;if(sh){g.fillStyle=sh;g.fillText(s,x+.5,y+.5)}g.fillStyle=c;g.fillText(s,x,y)}
function serif(s,x,y,sz,c='#f3ead8',al='center',it=false){g.font=(it?'italic ':'')+'600 '+sz+'px '+FSERIF;g.textAlign=al;g.fillStyle='#000a';g.fillText(s,x+.5,y+.6);g.fillStyle=c;g.fillText(s,x,y)}
function wrapLines(s,max,font){g.font=font;const out=[];let l='';for(const w of s.split(' ')){const t=l?l+' '+w:w;if(g.measureText(t).width>max&&l){out.push(l);l=w}else l=t}if(l)out.push(l);return out}
// ---- the world is drawn at one pixel per art pixel into its own 480x270 canvas, then scaled up whole.
// Text written in the world (hints, tags, alerts) is deferred and drawn afterwards at full screen resolution.
// WS: screen pixels per world unit. The art is drawn at two pixels per unit, so at 2 every detail shows.
const WS=2,WDIRECT=cvs.width==WVW*WS;// on the console the world goes straight onto the screen canvas; computers scale it up
const [WCV,WG]=WDIRECT?[cvs,g]:cv(WVW*WS,WVH*WS);let WPASS=false,DEFER=[];const wpx=v=>Math.round(v*WS)/WS;
{const _t=txt;txt=function(...a){if(WPASS){DEFER.push({f:_t,a,m:g.getTransform(),al:g.globalAlpha});return}_t(...a)}}
{const _s=serif;serif=function(...a){if(WPASS){DEFER.push({f:_s,a,m:g.getTransform(),al:g.globalAlpha});return}_s(...a)}}
function worldPass(fn){const M=g;worldMode();g=WG;g.save();g.setTransform(WS*WZ,0,0,WS*WZ,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=false;DEFER=[];WPASS=true;
 try{fn()}finally{WPASS=false;g.restore();g=M;uiMode()}
 const K=cvs.width/(WVW*WS);g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.globalAlpha=1;g.globalCompositeOperation='source-over';if(!WDIRECT)g.drawImage(WCV,0,0,cvs.width,cvs.height);
 for(const d of DEFER){const m=d.m;g.setTransform(m.a*K,m.b*K,m.c*K,m.d*K,m.e*K,m.f*K);g.globalAlpha=d.al;d.f(...d.a)}
 g.restore();DEFER=[];g.setTransform(SC,0,0,SC,0,0)}
const ART={};
function lightSprite(){if(ART.light)return ART.light;const [c,x]=cv(64,64),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.45,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return ART.light=c}
// light sprites pre-scaled to each radius, so lights are stamped 1:1 every frame instead of resampled
function lightAt(r){const k='L'+r;if(ART[k])return ART[k];const [c,x]=cv(r*2,r*2);x.imageSmoothingEnabled=true;x.drawImage(lightSprite(),0,0,r*2,r*2);return ART[k]=c}
function glowSprite(col){const k='g'+col;if(ART[k])return ART[k];const [c,x]=cv(64,64),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,col+'cc');gr.addColorStop(.35,col+'55');gr.addColorStop(1,col+'00');x.fillStyle=gr;x.fillRect(0,0,64,64);return ART[k]=c}
function glow(x,y,r,col,a=1){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.drawImage(glowSprite(col),x-r,y-r,r*2,r*2);g.restore()}

// ---------------- painted backgrounds (one set per theme, 2x resolution, tiles horizontally) ----------------
function bgLayers(name){const k='bg'+name;if(ART[k])return ART[k];const th=THEMES[name];
 for(const q in ART)if(/^(bg|shaft|mist)/.test(q))delete ART[q];// only the current theme's big layers stay in memory
 const mk=()=>{const [c,x]=cv(WVW*WS,WVH*WS);x.scale(WVW*WS/320,WVH*WS/180);return [c,x]};
 const [sky,s]=mk(),[far,f]=mk(),[mid,m]=mk();
 const gr=s.createLinearGradient(0,0,0,180);gr.addColorStop(0,th.sky[0]);gr.addColorStop(.6,th.sky[1]);gr.addColorStop(1,th.sky[2]);s.fillStyle=gr;s.fillRect(0,0,320,180);
 for(let i=0;i<160;i++){s.fillStyle=i%7?'rgba(255,255,255,.35)':'rgba(255,255,255,.8)';s.fillRect(rnd(i)*320,rnd(i+300)*120,i%13?.5:1,i%13?.5:1)}
 const moon=(x,y,r)=>{const h=s.createRadialGradient(x,y,r*.6,x,y,r*5);h.addColorStop(0,th.moon+'66');h.addColorStop(1,th.moon+'00');s.fillStyle=h;s.fillRect(0,0,320,180);s.fillStyle=th.moon;s.beginPath();s.arc(x,y,r,0,7);s.fill();
  s.fillStyle=mix(th.moon,th.sky[1],.25);for(const [dx,dy,rr] of [[-.3,-.2,.22],[.25,.3,.18],[.35,-.35,.1],[-.1,.4,.12]]){s.beginPath();s.arc(x+dx*r,y+dy*r,rr*r,0,7);s.fill()}};
 const W=(ctx,fn)=>{for(const o of [-320,0,320]){ctx.save();ctx.translate(o,0);fn(ctx);ctx.restore()}};
 const shape=(ctx,col,pts)=>{ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))p.length==4?ctx.quadraticCurveTo(p[0],p[1],p[2],p[3]):ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fill()};
 const fogBand=(ctx,y,col,a)=>{const g2=ctx.createLinearGradient(0,y-30,0,y+20);g2.addColorStop(0,col+'00');g2.addColorStop(.6,col+a);g2.addColorStop(1,col+'00');ctx.fillStyle=g2;ctx.fillRect(0,y-30,320,50)};
 const win=(ctx,x,y,w,h,lit,col)=>{ctx.fillStyle=lit?col:'rgba(0,0,0,.35)';ctx.fillRect(x,y,w,h);ctx.beginPath();ctx.arc(x+w/2,y,w/2,Math.PI,0);ctx.fill()};
 if(name=='crypt'){moon(240,42,20);
  W(f,c=>{for(let x=0;x<320;x+=40){c.fillStyle=th.far;c.fillRect(x,72,9,108);c.beginPath();c.moveTo(x+9,82);c.quadraticCurveTo(x+24.5,50,x+40,82);c.lineTo(x+40,72);c.lineTo(x+9,72);c.fill();c.fillRect(x-3,68,15,5)}
   c.fillRect(0,40,320,32);for(let x=6;x<320;x+=26)win(c,x,48,6,14,rnd(x)>.75,'#9fb4ff55');for(let x=10;x<320;x+=60){shape(c,th.far,[[x,180],[x,150],[x+8,144],[x+30,144],[x+38,150],[x+38,180]])}});
  W(m,c=>{for(let x=20;x<320;x+=110){c.fillStyle=th.mid;c.fillRect(x,0,20,180);c.fillRect(x-5,20,30,6);c.fillRect(x-5,150,30,8);c.strokeStyle=th.mid;c.lineWidth=1.5;for(let k=0;k<12;k++){c.beginPath();c.ellipse(x+40+k*4.5,30+Math.sin(k*.5)*14+k*2,1.5,2.5,.6,0,7);c.stroke()}
   shape(c,th.mid,[[x+50,180],[x+52,162],[x+86,160],[x+90,180]])}});fogBand(f,170,th.accent,'30')}
 if(name=='stair'){moon(84,46,24);for(let k=0;k<4;k++){s.fillStyle=`rgba(40,10,20,${.25+k*.08})`;s.fillRect(0,60+k*26,320,8)}
  W(f,c=>{for(let i=0;i<7;i++){const x=i*46+10,h=100+rnd(i)*60,w=14+rnd(i+9)*8;c.fillStyle=th.far;c.fillRect(x,180-h,w,h);shape(c,th.far,[[x-3,180-h],[x+w/2,180-h-24-rnd(i)*20],[x+w+3,180-h]]);for(let y=180-h+12;y<170;y+=18)win(c,x+w/2-2,y,4,8,rnd(x+y)>.6,'#ffb07a88')}});
  W(m,c=>{for(let x=0;x<320;x+=160){c.fillStyle=th.mid;c.fillRect(x,30,34,150);for(let k=0;k<9;k++){c.fillRect(x+34+k*7,150-k*12,10,4)}shape(c,th.mid,[[x+28,30],[x+17,0],[x+6,30]]);c.fillStyle='#5a1020';c.fillRect(x+8,44,14,30);shape(c,'#5a1020',[[x+8,74],[x+15,66],[x+22,74]])}});fogBand(f,175,th.accent,'25')}
 if(name=='bell'){moon(60,36,14);
  W(f,c=>{c.fillStyle=th.far;c.fillRect(0,22,320,6);for(let i=0;i<5;i++){const x=i*64+30,y=28+rnd(i)*20;c.fillRect(x-1,22,2,y-22);shape(c,th.far,[[x-6,y],[x+6,y],[x+9,y+14],[x+18,y+30],[x-18,y+30],[x-9,y+14]]);c.fillRect(x-20,y+30,40,3)}
   for(let x=0;x<320;x+=80){c.fillRect(x,22,5,158)}});
  W(m,c=>{c.strokeStyle=th.mid;c.lineWidth=6;for(let x=0;x<320;x+=96){c.beginPath();c.moveTo(x,0);c.lineTo(x,120);c.quadraticCurveTo(x,140,x+20,140);c.lineTo(x+60,140);c.stroke()}c.fillStyle=th.mid;for(let x=40;x<320;x+=96){c.beginPath();c.arc(x,60,16,0,7);c.fill();for(let k=0;k<8;k++){c.save();c.translate(x,60);c.rotate(k*.785);c.fillRect(-3,-20,6,6);c.restore()}}
   c.fillStyle='#04121488';c.fillRect(0,160,320,20)});fogBand(f,160,th.accent,'30')}
 if(name=='foundry'){const h=s.createLinearGradient(0,100,0,180);h.addColorStop(0,'#ff6a2000');h.addColorStop(1,'#ff6a2066');s.fillStyle=h;s.fillRect(0,100,320,80);
  W(f,c=>{for(let i=0;i<6;i++){const x=i*54+12,hh=90+rnd(i)*50;c.fillStyle=th.far;c.fillRect(x,180-hh,12,hh);c.fillRect(x-3,180-hh,18,5);for(let k=0;k<6;k++){c.fillStyle=`rgba(30,14,10,${.5-k*.07})`;c.beginPath();c.arc(x+6+k*6,180-hh-8-k*9,6+k*3,0,7);c.fill()}}
   c.fillStyle=th.far;c.fillRect(0,130,320,50);for(let x=8;x<320;x+=22)win(c,x,140,8,10,rnd(x)>.4,'#ff9a4aaa')});
  W(m,c=>{c.fillStyle=th.mid;for(const [x,y,r] of [[60,70,34],[200,110,26],[280,40,22]]){c.beginPath();c.arc(x,y,r,0,7);c.fill();for(let k=0;k<12;k++){c.save();c.translate(x,y);c.rotate(k*.524);c.fillRect(-4,-r-6,8,8);c.restore()}c.fillStyle='#1a0806';c.beginPath();c.arc(x,y,r*.35,0,7);c.fill();c.fillStyle=th.mid}
   shape(c,th.mid,[[130,0],[150,0],[156,30],[124,30]]);const lv=c.createLinearGradient(0,30,0,180);lv.addColorStop(0,'#ffb347');lv.addColorStop(1,'#ff5a1a');c.fillStyle=lv;c.fillRect(137,30,5,150)});fogBand(f,176,'#ff7a30','40')}
 if(name=='choir'){moon(160,70,16);
  W(f,c=>{c.fillStyle=th.far;c.fillRect(100,60,120,120);shape(c,th.far,[[96,60],[160,8],[224,60]]);for(const x of [80,240]){c.fillRect(x-8,40,16,140);shape(c,th.far,[[x-10,40],[x,4],[x+10,40]])}
   const rw=c.createRadialGradient(160,92,2,160,92,20);rw.addColorStop(0,'#b89a62');rw.addColorStop(1,'#5a4226');c.fillStyle=rw;c.beginPath();c.arc(160,92,18,0,7);c.fill();c.strokeStyle=th.far;c.lineWidth=1.5;for(let k=0;k<8;k++){c.beginPath();c.moveTo(160,92);c.lineTo(160+Math.cos(k*.785)*18,92+Math.sin(k*.785)*18);c.stroke()}
   for(let x=0;x<320;x+=30)if(x<90||x>230){c.fillStyle=th.far;c.fillRect(x,120,22,60)}});
  W(m,c=>{for(let x=10;x<320;x+=36){c.fillStyle=th.mid;const y=128+rnd(x)*14;c.beginPath();c.ellipse(x+10,y+4,7,8,0,0,7);c.fill();shape(c,th.mid,[[x,y+6],[x+20,y+6],[x+26,180],[x-6,180]]);c.fillStyle='#ffd27a';c.fillRect(x+9,y+26,2,3)}});fogBand(f,150,th.accent,'22')}
 if(name=='spire'){const cx=230,cy=60;for(let r=70;r>4;r-=5){s.strokeStyle=`rgba(255,${80+r},${100+r},${.05+(70-r)/300})`;s.lineWidth=2;s.beginPath();s.ellipse(cx,cy,r,r*.55,-.2,r*.07,r*.07+5.4);s.stroke()}
  s.fillStyle='#000';s.beginPath();s.ellipse(cx,cy,10,6,-.2,0,7);s.fill();
  W(f,c=>{c.fillStyle=th.far;shape(c,th.far,[[130,180],[150,40],[158,0],[166,40],[186,180]]);for(const [x,y,w] of [[30,60,24],[70,100,16],[260,120,20],[300,50,14]]){shape(c,th.far,[[x,y],[x+w,y],[x+w*.6,y+w*.9],[x+w*.3,y+w*1.2]])}});
  W(m,c=>{c.fillStyle=th.mid;for(let x=0;x<320;x+=150){for(let k=0;k<14;k++){const a=k*.45;c.fillRect(x+40+Math.cos(a)*30,180-k*11,18,4)}c.fillRect(x+36,20,8,160)}});fogBand(f,170,th.accent,'30')}
 return ART[k]=[sky,far,mid]}

// ---------------- the stonework, baked once per chapter ----------------
// stone blocks as 32x32 pixel art: staggered courses, two-step bevels, grain, chips, cracks and moss in the mortar
function stoneTex(v){const k='st'+CD.theme+v;if(ART[k])return ART[k];const [c,x]=cv(32,32),th=TH,mort=mix(th.stone,'#05030c',.66);x.fillStyle=mort;x.fillRect(0,0,32,32);
 const P=(a,b,col,w=1,h=1)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};let n=0;const dk=(c,k)=>mix(c,'#05030c',k),lt=(c,k)=>mix(c,'#ffffff',k),Q=q=>rnd(v*37.1+q*3.7);
 for(let q=0;q<26;q++)P(Math.floor(Q(q)*32),Math.floor(Q(q+90)*32),q%3?dk(mort,.25):lt(mort,.06));
 const rows=[[0,10,[[0,18],[19,13]]],[11,10,[[0,8],[9,23]]],[22,10,[[0,23],[24,8]]]];
 for(const [y,h,list] of rows)for(const [a,w] of list){const i=n++,r=q=>rnd(v*17+i*5.3+q),m=mix(th.stone,i%2?'#05030c':'#ffffff',r(0)*.13);
  P(a,y,m,w,h);P(a+1,y+Math.floor(h*.6),dk(m,.07),w-2,h-Math.floor(h*.6)-1);// lower half in soft shade
  P(a,y,lt(m,.3),w-1);P(a,y+1,lt(m,.17),1,h-2);P(a+1,y+1,lt(m,.1),w-3);P(a+1,y+h-1,dk(m,.46),w-1);P(a+w-1,y,dk(m,.38),1,h);P(a+2,y+h-2,dk(m,.18),w-3);
  P(a,y,mort);P(a+w-1,y,mort);P(a,y+h-1,mort);P(a+w-1,y+h-1,mort);// worn corners
  for(let q=0;q<w*.7;q++){const gx=a+2+Math.floor(r(q+3)*(w-4)),gy=y+2+Math.floor(r(q+41)*(h-4));P(gx,gy,q%3==0?lt(m,.12):dk(m,q%2?.12:.2))}
  if(r(77)>.62){const gx=a+3+Math.floor(r(78)*Math.max(1,w-8)),gy=y+2+Math.floor(r(79)*(h-6));P(gx,gy,dk(m,.42),3,2);P(gx+1,gy+2,dk(m,.42),2);P(gx,gy+2,lt(m,.16));P(gx+3,gy+1,lt(m,.16))}// chip
  if(r(81)>.74&&w>12){let gx=a+4+Math.floor(r(82)*(w-9)),gy=y;for(let q=0;q<h-2;q++){P(gx,gy+q,dk(m,.55));P(gx+1,gy+q,lt(m,.09));gx+=r(q+90)>.55?1:r(q+90)<.3?-1:0}}// crack
  if(r(85)>.66)for(let q=0;q<5;q++)P(a+Math.floor(r(q+86)*w),y+h-1-(q%2),q%2?dk(th.moss,.25):th.moss,1+q%2)}
 return ART[k]=c}
let STATIC=null;
function drawTileOn(x,tx,ty){const c=tileAt(tx,ty),X=tx*T,Y=ty*T,th=TH,sol=c=='#'||c=='x';
 const up=solidT(tx,ty-1)||tileAt(tx,ty-1)=='|',dn=solidT(tx,ty+1),lf=solidT(tx-1,ty),rt=solidT(tx+1,ty);
 if(sol){x.drawImage(stoneTex((tx*7+ty*13)%9),X,Y,16,16);
  if(!lf){x.fillStyle=mix(th.top,'#ffffff',.15)+'66';x.fillRect(X,Y,1,16)}if(!rt){x.fillStyle='#00000066';x.fillRect(X+14.5,Y,1.5,16)}
  if(!up){x.fillStyle=mix(th.top,th.stone,.35);x.fillRect(X,Y,16,3.5);x.fillStyle=mix(th.top,'#ffffff',.35);x.fillRect(X,Y,16,1);x.fillStyle='#0008';x.fillRect(X,Y+3.5,16,1);
   for(let i=0;i<6;i++){const h=.8+rnd(tx*9+i)*2.2;x.fillStyle=i%2?th.moss:mix(th.top,'#ffffff',.2);x.fillRect(X+i*2.7+.5,Y-h+.5,1,h)}
   for(let i=0;i<3;i++){x.fillStyle=mix(th.moss,'#000000',.2);x.fillRect(X+2+i*5,Y+3.5,1.2,1+rnd(tx+i*7)*4)}}
  if(!dn&&ty<MH-1){x.fillStyle='#05030c';x.fillRect(X,Y+15,16,1);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(X,Y+16,16,3);x.fillStyle='rgba(0,0,0,.15)';x.fillRect(X,Y+19,16,3);
   if(rnd(tx*3+ty*5)>.55){const len=2+Math.floor(rnd(tx+ty)*5);for(let i=0;i<len*4;i++){x.fillStyle=i%5==0?th.top:th.moss;x.fillRect(X+5+Math.sin(i*.7)*1.2+rnd(tx)*6,Y+16+i,1,1)}}}
  if(c=='x'){x.fillStyle='#ffb34799';for(const [a,b] of [[7,1],[8,3],[7,5],[6,7],[7,9],[8,11],[9,13],[5,8],[4,9],[10,12]])x.fillRect(X+a,Y+b,1.5,2);x.fillStyle='#fff3c0';for(const [a,b] of [[8,3],[6,7],[8,11]])x.fillRect(X+a,Y+b,.5,2)}}
 if(c=='^'){x.fillStyle='#120c1a';x.fillRect(X,Y+13,16,3);for(let i=0;i<4;i++){const h=9+(i%2)*3;x.fillStyle='#e8ecff';x.beginPath();x.moveTo(X+i*4,Y+16);x.lineTo(X+i*4+2,Y+16-h);x.lineTo(X+i*4+2,Y+16);x.fill();x.fillStyle='#6a6f94';x.beginPath();x.moveTo(X+i*4+2,Y+16);x.lineTo(X+i*4+2,Y+16-h);x.lineTo(X+i*4+4,Y+16);x.fill()}}
 if(c=='='){const iron=CD.theme=='foundry'||CD.theme=='spire',w=iron?'#4a4250':'#5e3c24',wl=iron?'#7a7086':'#8a5a35';x.fillStyle='#0a0612';x.fillRect(X,Y,16,5);x.fillStyle=w;x.fillRect(X,Y+.5,16,4);x.fillStyle=wl;x.fillRect(X,Y+.5,16,1);x.fillStyle='#0006';x.fillRect(X+(tx%2?11:3),Y+1,1,3.5);
  if(tileAt(tx-1,ty)!='='||tileAt(tx+1,ty)!='='){x.fillStyle=w;const sx=tileAt(tx-1,ty)!='='?X+1:X+13;x.fillRect(sx,Y+4,2,5);x.fillRect(sx-1,Y+8,4,1.5)}}}
function buildStatic(){const [c,x]=cv(MW*T*WS,MH*T*WS);x.scale(WS,WS);x.imageSmoothingEnabled=false;
 // hanging chains and cobwebs, behind the stone
 for(let ty=1;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(solidT(tx,ty-1)&&!solidT(tx,ty)&&tileAt(tx,ty)=='.'&&rnd(tx*31+ty*7)>.93){let len=0;while(len<6&&!solidT(tx,ty+len)&&tileAt(tx,ty+len)=='.')len++;len=Math.min(len-1,2+Math.floor(rnd(tx+ty)*4));
   x.strokeStyle='rgba(20,14,30,.9)';x.lineWidth=1;for(let i=0;i<len*4;i++){x.beginPath();x.ellipse(tx*T+8,ty*T+i*4+2,i%2?.6:1.4,2.2,0,0,7);x.stroke()}}
  if(solidT(tx,ty-1)&&solidT(tx-1,ty)&&!solidT(tx,ty)&&rnd(tx*5+ty*11)>.7){x.strokeStyle='rgba(200,200,230,.18)';x.lineWidth=.5;for(let k=1;k<4;k++){x.beginPath();x.moveTo(tx*T,ty*T+k*4);x.quadraticCurveTo(tx*T+k*2,ty*T+k*2,tx*T+k*4,ty*T);x.stroke()}for(let k=0;k<3;k++){x.beginPath();x.moveTo(tx*T,ty*T);x.lineTo(tx*T+12-k*4,ty*T+k*5);x.stroke()}}}
 for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++)drawTileOn(x,tx,ty);STATIC=c}
function rebuildTile(tx,ty){const x=STATIC.getContext('2d');x.save();x.setTransform(WS,0,0,WS,0,0);for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){x.clearRect(i*T,j*T-3,T,T+6)}for(let j=ty-2;j<=ty+2;j++)for(let i=tx-1;i<=tx+1;i++)if(j>=0&&j<MH&&i>=0&&i<MW)drawTileOn(x,i,j);x.restore()}

// ---------------- dynamic world pieces ----------------
function drawLiquids(cx,cy){const x0=Math.floor(cx/T),x1=x0+Math.ceil(VW/T)+1,y0=Math.floor(cy/T),y1=y0+Math.ceil(VH/T)+1,lq=TH.liquid;
 for(let ty=Math.max(0,y0);ty<Math.min(MH,y1);ty++)for(let tx=Math.max(0,x0);tx<=Math.min(MW-1,x1);tx++){if(tileAt(tx,ty)!='~')continue;const X=tx*T,Y=ty*T,top=tileAt(tx,ty-1)!='~';
  const base=lq=='lava'?'#c2380e':lq=='veil'?'#07040e':'#0b1830',hi=lq=='lava'?'#ffb347':lq=='veil'?'#8ff8ff':'#7fb4ff';
  R(X,Y+(top?3:0),16,top?13:16,base);if(lq=='lava'){for(let i=0;i<4;i++){const ph=Math.sin(tick/20+tx*1.7+i)*1.5;R(X+i*4,Y+6+ph,3,2,'#ff7a2a')}}
  if(top){for(let i=0;i<16;i+=2){const h=Math.sin(tick/14+tx*2+i*.6)*1.2;R(X+i,Y+2+h,2,1.5,hi)}if(lq=='veil'&&rnd(tx+Math.floor(tick/20))>.7)R(X+rnd(tx*7+tick)*14,Y+6,1,1,'#ffffff')}}}
function drawGates(){if(arena&&arena.state=='active')for(const [gx,gy] of arena.gates){const X=gx*T,Y0=arena.top*T,H=gy*T-Y0;if(H<=0)continue;
  for(let i=0;i<3;i++){g.globalAlpha=.10+.06*Math.sin(tick/9+i*2);R(X+2+i*4,Y0,4,H,'#b48cff')}g.globalAlpha=1;
  for(let y=Y0;y<Y0+H;y+=6){const o=(y/6+tick/4)%8;g.globalAlpha=.35;R(X+3+((y*7+tick)%10),y+o%6,1,2,'#e8d8ff')}g.globalAlpha=1;R(X+7.5,Y0,1,H,'rgba(220,200,255,.45)')}
for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++)if(tileAt(tx,ty)=='|'){const k=tx+','+ty,closed=gates.has(k),X=tx*T,Y=ty*T;
  const drop=closed?0:12;if(closed||tileAt(tx,ty-1)!='|'){for(let i=0;i<4;i++){R(X+2+i*3.5,Y-drop,1.6,16-(closed?0:4),'#2a2436');R(X+2.4+i*3.5,Y-drop,.5,16-(closed?0:4),'#8a86a6')}R(X+1,Y+12-drop,14,2,'#2a2436');if(closed)R(X+1,Y+4,14,1.5,'#3a3448')}}}
function drawWorldObjects(){
 for(const o of torches){const fl=Math.sin(tick/4+o.x)*1.2,X=o.x,Y=o.y;R(X-1,Y+2,2,7,'#3a2618');R(X-3,Y+1,6,2,'#8f6a22');
  for(const [w,h,c] of [[6,9,'#ff5a1f'],[4,7,'#ff9a3c'],[2,4,'#fff0a0']]){g.fillStyle=c;g.beginPath();g.moveTo(X-w/2,Y+1);g.quadraticCurveTo(X-w/2,Y-2,X+fl*.6,Y+1-h-fl*.4);g.quadraticCurveTo(X+w/2,Y-2,X+w/2,Y+1);g.fill()}
  if(tick%10==0)parts.push({x:X,y:Y-6,vx:Math.sin(tick+X)*.2,vy:-.5,g:0,t:28,m:28,c:'#ffb060',glow:true,s:1})}
 for(const o of lanterns){const y=o.y+Math.sin(tick/20+o.x)*1.5-(o.p?Math.sin(o.p/18*3.14)*2:0);R(o.x-.5,y-14,1,9,'#4a4660');R(o.x-4,y-6,8,2,'#c9a23a');R(o.x-3.5,y-4,7,9,'#122a34');R(o.x-2.5,y-3,5,7,o.p?'#ffffff':'#3fbfd8');R(o.x-2.5,y-3,2,7,'#a8fbff');R(o.x-4,y+5,8,1.5,'#8a6a20');R(o.x-1,y-1,2,3,'#fff')}
 for(const s of shrines){const X=s.x,Y=s.y+8;R(X-9,Y-6,18,6,'#2a2436');R(X-10,Y-7,20,2,'#5a5470');R(X-7,Y-12,14,5,'#3a3448');
  for(const [dx,h] of [[-5,5],[-1,7],[3,6],[6,4]]){R(X+dx-.75,Y-12-h,1.5,h,'#e8dcc4');if(s.lit){const fl=Math.sin(tick/5+dx)*.5;R(X+dx-.75,Y-15-h+fl,1.5,2.5,'#ffd27a');R(X+dx-.25,Y-14.5-h+fl,.5,1.5,'#fff')}}
  if(!s.lit&&tick%40<20)R(X-.5,Y-24,1,1,'#ffd27a')}
 for(const s of stones){const X=s.x,Y=s.y+8;g.fillStyle='#24203a';g.beginPath();g.moveTo(X-7,Y);g.lineTo(X-6,Y-14);g.quadraticCurveTo(X,Y-20,X+6,Y-14);g.lineTo(X+7,Y);g.fill();
  const a=.5+Math.sin(tick/30+X)*.3;g.fillStyle=`rgba(159,180,255,${a})`;for(let k=0;k<3;k++)R(X-3,Y-12+k*3.5,6-k,1,`rgba(159,180,255,${a})`);if(s.near&&state=='play'){txt('↑  READ',X,Y-24+Math.sin(tick/10),'#cfe0ff','center',5)}}
 if(exitPos){const X=exitPos.x,Y=exitPos.y+8,open=CS.shard;R(X-9,Y-30,18,30,'#0a0612');R(X-8,Y-29,16,29,mix(TH.stone,'#ffffff',.12));R(X-6,Y-27,12,27,'#05030a');
  if(open){for(let i=0;i<6;i++)R(X-5+i*.5,Y-26+i*.6,10-i,26-i*.6,mix('#8a5a10','#fff6c0',i/5));if(tick%6==0)parts.push({x:X+(rnd(tick)-.5)*10,y:Y-4,vx:0,vy:-.6,g:0,t:40,m:40,c:'#ffd27a',glow:true,s:1})}
  else{R(X-1.5,Y-18,3,4,'#3a3448');R(X-.5,Y-17,1,2,'#9fb4ff')}}
 for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++)if(map[ty][tx]=='*'){const X=tx*T+8,Y=ty*T+8+Math.sin(tick/12)*2;for(let k=0;k<6;k++){const a=tick/40+k*1.047;R(X+Math.cos(a)*11,Y+Math.sin(a)*5,1,1,'#d9ffff')}
  g.fillStyle='#b8ffff';g.beginPath();g.moveTo(X,Y-8);g.lineTo(X+4,Y);g.lineTo(X,Y+6);g.lineTo(X-4,Y);g.fill();g.fillStyle='#2f9fb8';g.beginPath();g.moveTo(X,Y-8);g.lineTo(X+4,Y);g.lineTo(X,Y+6);g.fill();R(X-1,Y-4,1,4,'#fff')}}
function drawHints(){if(!CD.hints)return;for(const [hx,hy,s] of CD.hints){const X=hx*T,Y=hy*T,d=Math.abs(me.x-X);const a=clamp(1-(d-60)/80,0,1)*.9;if(a<=0)continue;const t=s.replace(/ {3,}/g,'  ');g.font='8.5px '+FPIX;const w=g.measureText(t).width/2+6,cx=clamp(X,cam.x+w,cam.x+VW-w);g.globalAlpha=a;txt(t,cx,Y,'#f0ecff','center',8.5);g.globalAlpha=1}}

// ---------------- actors ----------------
function drawSpr(name,pose,i,x,fy,face,o={}){const [S]=SPRITES[name],img=spr(name,pose,i,o.mode||''),w=S.n/2;g.save();g.globalAlpha=o.a??1;{const q=WPASS?WS:4;g.translate(Math.round(x*q)/q,Math.round(fy*q)/q)}if(o.rot)g.rotate(o.rot);g.scale(face*(o.sx||1),o.sy||1);g.drawImage(img,-S.foot[0]/2,-S.foot[1]/2,w,w);g.restore()}
function heroPose(p){if(deadT)return ['hurt',0];if(p.heal)return ['heal',(tick>>3)&1];if(p.hurtT>8)return ['hurt',0];if(p.cast>6)return ['cast',0];
 if(p.atk){const M={h1:['atk1a','atk1b'],h2:['atk2a','atk2b'],h3:['atk3a','atk3b'],up:['upa','upb'],down:['dna','dnb']}[p.atkK];return [M[p.atk>p.atkHit?0:1],0]}
 if(p.dash)return ['dash',0];if(p.wall)return ['wall',0];if(!p.on)return [p.vy<-.4?'rise':'fall',0];if(Math.abs(p.vx)>.4)return ['run',(p.walk>>2)%8];return ['idle',(tick>>4)%4]}
function drawHero(){const p=me,[pose,i]=heroPose(p);const face=pose=='wall'?-p.wall:p.face;let sx=1,sy=1;if(p.land){sx=1+p.land*.02;sy=1-p.land*.02}else if(!p.on&&p.vy<-3){sx=.93;sy=1.07}
 const a=veil?.3+Math.sin(tick/8)*.08:(p.inv&&(p.inv>>2)%2&&!deadT)?.35:1;
 if(p.heal)glow(p.x,p.y,28+Math.sin(tick/5)*3,'#7ff6ff',.5);
 drawSpr('hero',pose,i,p.x,p.y+p.hh,face,{a,sx,sy,mode:veil?'shade':''})}
function foePose(f){const k=f.kind,mv=f.walk>0&&Math.abs((f.vx||0))+1>0;
 if(f===host){const at=f.atkT>0;if(k=='a')return at?['lunge',0]:f.walk?['walk',(f.walk>>3)%6]:['idle',(tick>>5)&1];if(k=='b')return at?['loose',0]:f.walk?['walk',(f.walk>>3)%6]:['idle',0];if(k=='e')return at?['bash',0]:f.walk?['walk',(f.walk>>3)%6]:['idle',0];
  if(k=='c')return at?['slam',0]:f.walk?['walk',(f.walk>>3)%6]:['idle',0];if(k=='d')return at?['leap',0]:f.walk?['run',(f.walk>>2)%6]:['idle',0];return at?['flare',(tick>>3)&1]:['float',(tick>>3)%4]}
 if((f.flash>5||f.kb)&&k!='c')return ['hurt',0];
 const st=f.st,wk=['walk',((f.walk>>3)+0)%6],id=['idle',(tick>>5)&1];
 switch(k){case 'a':return st=='wind'?['wind',0]:st=='atk'?['lunge',0]:st=='rec'?['rec',0]:f.moved?wk:id;
  case 'b':return st=='wind'?['aim',0]:(st=='atk'||st=='rec')?['loose',0]:f.moved?wk:id;
  case 'e':return st=='wind'?['wind',0]:st=='atk'?['bash',0]:f.moved?wk:id;
  case 'c':return st=='wind'?['wind',0]:(st=='atk'||(st=='rec'&&f.at<18))?['slam',0]:f.moved?wk:id;
  case 'd':return st=='wind'?['crouch',0]:st=='atk'?['leap',0]:f.moved?['run',(f.walk>>2)%6]:id;
  case 'w':return st=='wind'?['flare',(tick>>3)&1]:['float',(tick>>3)%4]}}
function drawFoe(f){const [pose,i]=foePose(f),a=f.spawnT?1-f.spawnT/30:1;let rot=0;if(f.stun)rot=1.25*-f.face;
 if(f.kind=='w')glow(f.x,f.y,30,'#7ff6ff',.55);
 if(f.st=='wind'&&f!==host&&tick%6<3)glow(f.x+f.face*6,f.y-4,14,'#ff6a6a',.7);
 drawSpr(f.k.spr,pose,i,f.x,f.y+f.hh,f.face,{a,rot,mode:f.flash%4>1?'flash':(f.k.tint||''),sx:f.k.scale||1,sy:f.k.scale||1});
 if(f===host){R(f.x-2,f.y-f.hh-8+Math.sin(tick/8),4,3,exposed?'#ff6060':'#7ff6ff');if(tick%8==0)parts.push({x:f.x+(rnd(tick)-.5)*10,y:f.y+f.hh-2,vx:0,vy:-.4,g:0,t:24,m:24,c:'#8b4fe0',glow:true,s:1})}
 else if(f.stun)txt('z',f.x+5+Math.sin(tick/10)*2,f.y-f.hh-4-(tick%40)/10,'#c9a0ff','center',5);
 else if(f.st=='notice'||(f.alert>230&&f.st=='chase'&&f.at<20))txt('!',f.x,f.y-f.hh-6-Math.abs(Math.sin(tick/6))*2,'#ff5050','center',8);
 if(f.kind=='b'&&f.st=='wind'&&f!==host){g.strokeStyle=`rgba(255,90,90,${.15+f.at/90})`;g.lineWidth=.5;g.beginPath();g.moveTo(f.x,f.y-3);g.lineTo(f.x+Math.cos(f.aim)*140,f.y-3+Math.sin(f.aim)*140);g.stroke()}}
function bossPose(b){if(b.dead)return (b.k.ai||b.id)=='warden'?['kneel',0]:(b.k.ai||b.id)=='colossus'?['fall',0]:['kneel',0];
 const st=b.st;
 if((b.k.ai||b.id)=='warden'){if(b.flash>6&&['idle','rec'].includes(st))return ['hurt',0];return {swW:['swW',0],sw:['sw',0],crouch:['crouch',0],air:['air',0],slam:['slam',0],thW:['thW',0],roar:['thW',0]}[st]||(b.walk?['walk',(b.walk>>3)%6]:['idle',(tick>>4)%4])}
 if((b.k.ai||b.id)=='colossus'){if(b.flash>6&&['idle','rec'].includes(st))return ['hurt',0];return {slW:['slW',0],sl:['sl',0],spew:['spew',(b.at>>3)&1],chW:['chW',0],ch:['ch',(b.at>>3)&1],stag:['hurt',0],roar:['spew',1]}[st]||(b.walk?['walk',(b.walk>>3)%4]:['idle',(tick>>4)%4])}
 const p2=b.phase==2;if(b.flash>6&&['idle','rec'].includes(st))return [p2?'p2':'hurt',0];
 return {fan:['cast',0],rain:[p2?'p2cast':'big',0],homing:['p2cast',0],summon:[p2?'p2cast':'big',0],dashW:['dashW',0],dash:['dash',0],trans:['hurt',0]}[st]||[p2?'p2':'idle',(tick>>4)%4]}
function drawBoss(b){const [pose,i]=bossPose(b);const a=b.ghost?1-b.ghost:1;
 if(b.id=='colossus')glow(b.x,b.y,70,'#ff6a20',.45);if(b.id=='corvin')glow(b.x,b.y-6,46,b.phase==2?'#b040ff':'#ff3a5a',.45);
 if((b.st=='swW'||b.st=='slW'||b.st=='chW'||b.st=='dashW'||b.st=='crouch'||b.st=='thW')&&tick%8<4)glow(b.x,b.y-b.hh*.3,40,'#ff5050',.5);
 if(b.st=='dashW'){g.strokeStyle='rgba(255,70,90,.35)';g.lineWidth=b.hh*1.6;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x+b.face*400,b.y);g.stroke()}
 drawSpr(b.k.spr,pose,i,b.x,b.y+b.hh,b.face,{a,mode:b.flash%4>1?'flash':(b.k.tint||'')})}

// ---------------- effects, projectiles, particles ----------------
function drawShots(){for(const s of shots){
 if(s.tele>0){if(s.k=='pillar'){const a=.25+.25*Math.sin(tick/3);g.fillStyle=`rgba(255,140,50,${a})`;g.fillRect(s.x-8,s.y-3,16,3);glow(s.x,s.y,16,'#ff7a2a',.6)}
  else{g.fillStyle=s.k=='rock'?'rgba(0,0,0,.4)':'rgba(140,250,255,.25)';g.fillRect(s.x-(s.k=='rock'?6:1),s.k=='rock'?groundBelow(s.x)-2:s.y,s.k=='rock'?12:2,s.k=='rock'?2:200)}continue}
 if(s.k=='pillar'){const h=80*Math.min(1,(34-s.life)/5+.2);const gr=g.createLinearGradient(0,s.y-h,0,s.y);gr.addColorStop(0,'rgba(255,200,90,0)');gr.addColorStop(.3,'#ffb347');gr.addColorStop(1,'#ff5a1a');g.fillStyle=gr;g.fillRect(s.x-7,s.y-h,14,h);R(s.x-3,s.y-h,6,h,'#fff3c0');glow(s.x,s.y-30,40,'#ff7a2a',.9);continue}
 glow(s.x,s.y,s.r*3.5,s.c,.8);
 if(s.k=='arrow'){const a=Math.atan2(s.vy,s.vx);g.save();g.translate(s.x,s.y);g.rotate(a);R(-7,-.5,12,1,'#d8c8a0');R(3,-1.5,3,3,'#e8eef8');R(-8,-1.5,3,1,'#c04050');R(-8,.5,3,1,'#c04050');g.restore()}
 else if(s.k=='bolt'){g.save();g.translate(s.x,s.y);g.scale(sgn(s.vx)||1,1);g.fillStyle='#9ffcff';g.beginPath();g.moveTo(8,0);g.lineTo(-2,-4);g.lineTo(-12,0);g.lineTo(-2,4);g.fill();R(-6,-1,12,2,'#ffffff');g.restore();if(tick%1==0)parts.push({x:s.x-s.vx,y:s.y+(rnd(tick)-.5)*6,vx:-s.vx*.1,vy:0,g:0,t:14,m:14,c:'#7ff6ff',glow:true,s:1.5})}
 else if(s.k=='wave'){g.fillStyle=s.c;g.beginPath();g.moveTo(s.x-6,s.y+5);g.quadraticCurveTo(s.x,s.y-8,s.x+6,s.y+5);g.fill();R(s.x-1,s.y-2,2,6,'#fff')}
 else if(s.k=='lock'){R(s.x-6,s.y-5,12,11,'#c9a23a');R(s.x-5,s.y-4,10,9,'#e7c46a');R(s.x-1.5,s.y-2,3,5,'#2a2030')}
 else if(s.k=='rock'){g.fillStyle='#5a4a40';g.beginPath();g.arc(s.x,s.y,6,0,7);g.fill();R(s.x-3,s.y-3,3,2,'#8a7060')}
 else if(s.k=='shardfall'){g.fillStyle='#b8ffff';g.beginPath();g.moveTo(s.x,s.y+9);g.lineTo(s.x+3,s.y-3);g.lineTo(s.x,s.y-9);g.lineTo(s.x-3,s.y-3);g.fill()}
 else{g.fillStyle=s.c;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(s.x-s.r*.3,s.y-s.r*.3,s.r*.4,0,7);g.fill()}}}
function groundBelow(x){for(let y=0;y<MH*T;y+=4)if(solidP(x,y)&&y>cam.y)return y;return MH*T}
function drawFx(){for(const f of fxs){
 if(f.k=='ghost'){drawSpr('hero',f.pose,0,f.x,f.y+9,f.face,{a:f.t/30,mode:'ghost'})}
 else if(f.k=='bghost'){drawSpr('corvin','dash',0,f.x,f.y+20,f.face,{a:f.t/36,mode:'flash'})}
 else if(f.k=='slash'){const k=f.t/10,K=f.K;g.save();g.translate(f.x,f.y);g.globalCompositeOperation='lighter';const col=f.c||'#bffcff';
  const base=K=='up'?-Math.PI/2:K=='down'?Math.PI/2:(f.face>0?0:Math.PI),span=K=='h3'?.5:1.25,r=K=='h3'?20:15,dir=K=='h2'?-1:1;
  for(let j=0;j<3;j++){g.strokeStyle=j==0?col:'#ffffff';g.globalAlpha=k*(j==0?.9:.6);g.lineWidth=(j==0?5:2)*k+.5;g.beginPath();const a0=base-span*dir*(K=='h3'?0:1),a1=base+span*dir*(1-k*.3);
   if(K=='h3'){g.moveTo(-f.face*14,0);g.lineTo(f.face*(16+6*(1-k)),0)}else g.arc(-Math.cos(base)*8,-Math.sin(base)*8,r-j*2,Math.min(a0,a1),Math.max(a0,a1));g.stroke()}g.restore()}}}
function drawParts(){for(const q of parts){const a=Math.min(1,q.t/(q.m*.5));if(q.glow){g.globalCompositeOperation='lighter'}g.globalAlpha=a;g.fillStyle=q.c;g.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s);g.globalAlpha=1;g.globalCompositeOperation='source-over'}}

// ---------------- weather and lighting ----------------
const WX=[];for(let i=0;i<150;i++)WX.push({x:rnd(i*3)*(WVW+40),y:rnd(i*7)*(WVH+20),z:.4+rnd(i*11)*.9,p:rnd(i*13)*6.28});
function drawWeather(){const w=TH.weather;for(const q of WX){const X=((q.x-cam.x*q.z*.6)%(VW+20)+VW+20)%(VW+20)-10;let Y;
 if(w=='rain'){Y=((q.y+tick*5*q.z-cam.y*q.z*.5)%(VH+20)+VH+20)%(VH+20)-10;g.fillStyle=`rgba(160,230,230,${.18*q.z})`;g.fillRect(X,Y,.6,6*q.z)}
 else if(w=='embers'){Y=((q.y-tick*.6*q.z-cam.y*q.z*.5)%(VH+20)+VH+20)%(VH+20)-10;g.fillStyle=`rgba(255,${120+q.z*60|0},40,${.5*q.z})`;g.fillRect(X+Math.sin(tick/30+q.p)*4,Y,1,1)}
 else if(w=='feathers'){Y=((q.y+tick*.35*q.z-cam.y*q.z*.5)%(VH+20)+VH+20)%(VH+20)-10;if(q.z>.9){g.save();g.translate(X+Math.sin(tick/40+q.p)*8,Y);g.rotate(Math.sin(tick/30+q.p));g.fillStyle='rgba(30,20,40,.7)';g.fillRect(-2,0,4,1);g.restore()}}
 else{Y=((q.y+tick*(w=='ash'||w=='redash'?.3:.12)*q.z-cam.y*q.z*.5)%(VH+20)+VH+20)%(VH+20)-10;g.fillStyle=w=='redash'?`rgba(255,120,140,${.35*q.z})`:w=='ash'?`rgba(230,220,200,${.3*q.z})`:`rgba(190,200,255,${.22*q.z})`;g.fillRect(X+Math.sin(tick/50+q.p)*6,Y,q.z>.9?1:.5,q.z>.9?1:.5)}}}
const [LC,lx]=cv(WVW,WVH);
function drawLighting(cx,cy){const th=TH,b=body();let amb=th.amb;if(CD.theme=='spire'&&boss&&boss.phase==2)amb+=.12;
 lx.globalCompositeOperation='source-over';lx.clearRect(0,0,VW,VH);lx.fillStyle=th.amc;lx.globalAlpha=amb;lx.fillRect(0,0,VW,VH);lx.globalAlpha=1;lx.globalCompositeOperation='destination-out';
 const L=(x,y,r,a=1)=>{x-=cx;y-=cy;if(x<-r||x>VW+r||y<-r||y>VH+r)return;const rr=Math.max(2,Math.round(r));lx.globalAlpha=a;lx.drawImage(lightAt(rr),Math.round(x)-rr,Math.round(y)-rr)};
 L(b.x,b.y-4,host?60:veil?50:84,.95);for(const o of torches)L(o.x,o.y,64+Math.sin(tick/4+o.x)*3,.9);for(const o of lanterns)L(o.x,o.y,40,.7);for(const s of shrines)L(s.x,s.y,s.lit?70:30,s.lit?.9:.4);
 for(const s of stones)L(s.x,s.y,26,.5);for(const s of shots)L(s.x,s.y,s.k=='pillar'?60:24,.8);for(const f of foes)if(f.kind=='w')L(f.x,f.y,44,.7);
 if(boss)L(boss.x,boss.y,boss.id=='colossus'?90:60,.7);if(exitPos&&CS.shard)L(exitPos.x,exitPos.y,60,.8);
 if(TH.liquid=='lava'){const x0=Math.floor(cx/T),y0=Math.floor(cy/T);for(let ty=y0;ty<y0+Math.ceil(VH/T)+2;ty++)for(let tx=x0;tx<x0+Math.ceil(VW/T)+2;tx+=2)if(tileAt(tx,ty)=='~'&&tileAt(tx,ty-1)!='~')L(tx*T+8,ty*T,46,.6)}
 for(let ty=0;ty<MH;ty++)for(let tx=Math.floor(cx/T);tx<Math.floor(cx/T)+Math.ceil(VW/T)+1;tx++)if(map[ty]&&map[ty][tx]=='*')L(tx*T+8,ty*T+8,60,.9);
 lx.globalAlpha=1;g.drawImage(LC,0,0,VW,VH,0,0,VW,VH);
 // coloured bloom
 for(const o of torches)glow(o.x-cx,o.y-cy,30,'#ff8a3a',.45);for(const s of shrines)if(s.lit)glow(s.x-cx,s.y-cy,30,'#ffd27a',.4)}
function vignette(){let v=ART.vig;if(!v){let q;[v,q]=cv(VW,VH);const gr=q.createRadialGradient(VW/2,VH/2,VH*.4,VW/2,VH/2,VW*.62);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.7)');q.fillStyle=gr;q.fillRect(0,0,VW,VH);ART.vig=v}g.drawImage(v,0,0,VW,VH)}

// ---------------- scene ----------------
let flashW=0;
function drawScene(){const cx=wpx(cam.x),cy=wpx(cam.y);g.save();
 let sx=0,sy=0;if(shake){shake--;sx=wpx((rnd(tick)-.5)*shake*.35);sy=wpx((rnd(tick+9)-.5)*shake*.35)}g.translate(sx,sy);
 const [sky,far,mid]=bgLayers(CD.theme);g.drawImage(sky,0,0,VW,VH);
 const vspan=Math.max(1,MH*T-VH),vk=(cy-vspan)/vspan;
 for(const [img,sp,dy] of [[far,.14,26],[mid,.32,40]]){const off=wpx(((cx*sp)%VW+VW)%VW),y=wpx(clamp(-(cy-vspan)*sp*.2,0,dy));g.drawImage(img,-off,y,VW,VH);g.drawImage(img,VW-off,y,VW,VH)}
 if(TH.storm&&tick%400<6&&tick%400!=2){g.fillStyle='rgba(255,200,220,.18)';g.fillRect(0,0,VW,VH)}
 if(CD.theme=='stair')for(let i=0;i<6;i++){const x=((i*70+tick*.4)%420)-50,y=40+Math.sin(tick/50+i)*14+i*8,w=Math.sin(tick/6+i)*2;g.strokeStyle='rgba(20,8,14,.8)';g.lineWidth=1;g.beginPath();g.moveTo(x-3,y-w);g.lineTo(x,y);g.lineTo(x+3,y-w);g.stroke()}
 g.save();g.translate(-cx,-cy);
 g.drawImage(STATIC,cx*WS,cy*WS,VW*WS,VH*WS,cx,cy,VW,VH);
 drawGates();drawWorldObjects();drawHints();
 for(const f of foes)if(f!==host)drawFoe(f);if(boss)drawBoss(boss);if(host)drawFoe(host);
 drawFx();if(!host)drawHero();drawShots();drawLiquids(cx,cy);drawParts();
 g.restore();
 drawLighting(cx,cy);drawWeather();vignette();
 drawVeilTint(cx,cy);
 if(hurtFlash){R(0,0,VW,VH,`rgba(255,30,60,${hurtFlash/40})`)}
 g.restore()}
// the Veil drains colour: from the whole screen when you play alone, from a circle around each veiled player in co-op
function drawVeilTint(cx,cy){
 if(!MP()){if(veil){g.globalCompositeOperation='saturation';R(0,0,VW,VH,'#808080');g.globalCompositeOperation='source-over';R(0,0,VW,VH,'rgba(60,40,110,.12)')}return}
 for(const P of PL){const v=P===CUR?veil:P.veil;if(!v||!P.ent||P.host)continue;const b=P===CUR?me:P.ent,x=Math.round(b.x-cx),y=Math.round(b.y-cy),r=58+Math.sin(tick/14+P.i)*2,k=Math.min(1,v/12);
  g.save();g.beginPath();g.arc(x,y,r*k,0,7);g.clip();g.globalCompositeOperation='saturation';R(x-r,y-r,r*2,r*2,'#808080');g.globalCompositeOperation='source-over';R(x-r,y-r,r*2,r*2,'rgba(60,40,110,.14)');g.restore();
  g.strokeStyle=`rgba(201,160,255,${.35*k})`;g.lineWidth=1;g.beginPath();g.arc(x,y,r*k,0,7);g.stroke();g.strokeStyle=`rgba(201,160,255,${.15*k})`;g.lineWidth=3;g.beginPath();g.arc(x,y,r*k+2,0,7);g.stroke()}}
