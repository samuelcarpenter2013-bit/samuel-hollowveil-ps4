// ===== sprite rasteriser: shapes -> shaded, outlined pixel art =====
const COLC=new Map();
function colv(c){let v=COLC.get(c);if(v===undefined){v=parseInt(c.slice(1),16);COLC.set(c,v)}return v}
function raster(n,draw,opt={}){
 const N=n*n,px=new Int32Array(N).fill(-1),em=new Uint8Array(N);let gm=0;
 const area=(x0,y0,x1,y1,test,c)=>{const v=colv(c);x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(n,Math.ceil(x1));y1=Math.min(n,Math.ceil(y1));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(test(x+.5,y+.5)){px[y*n+x]=v;em[y*n+x]=gm}};
 const d={n,
  E(cx,cy,rx,ry,c){if(rx<=0||ry<=0)return;area(cx-rx,cy-ry,cx+rx,cy+ry,(x,y)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1,c)},
  B(x,y,w,h,c){area(x,y,x+w,y+h,()=>true,c)},
  P(pts,c){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[a,b]of pts){if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b}
   area(x0,y0,x1+1,y1+1,(x,y)=>{let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[a,b]=pts[i],[c2,e]=pts[j];if((b>y)!=(e>y)&&x<(c2-a)*(y-b)/(e-b)+a)ins=!ins}return ins},c)},
  L(x1,y1,x2,y2,w,c){const r=w/2,dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1e-6;
   area(Math.min(x1,x2)-r,Math.min(y1,y2)-r,Math.max(x1,x2)+r,Math.max(y1,y2)+r,(x,y)=>{let k=((x-x1)*dx+(y-y1)*dy)/l2;k=k<0?0:k>1?1:k;const ex=x1+dx*k-x,ey=y1+dy*k-y;return ex*ex+ey*ey<=r*r},c)},
  glow(on){gm=on?1:0}};
 draw(d);
 const out=new Uint8ClampedArray(N*4),base=px,g=(x,y)=>x<0||y<0||x>=n||y>=n?-1:base[y*n+x],ol=opt.outline??0x0a0612;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,c=base[i],o=i*4;
  if(c<0){if(g(x+1,y)>=0||g(x-1,y)>=0||g(x,y+1)>=0||g(x,y-1)>=0){out[o]=ol>>16;out[o+1]=ol>>8&255;out[o+2]=ol&255;out[o+3]=255}continue}
  let r=c>>16&255,gg=c>>8&255,b=c&255;
  if(!em[i]){const dith=(x+y)&1;let k=0,hl=0;const R=g(x+1,y)<0,D=g(x,y+1)<0,Lf=g(x-1,y)<0,U=g(x,y-1)<0,dn=g(x,y+1),up=g(x,y-1);
   if(R||D)k=.42;else if((g(x+2,y)<0||g(x,y+2)<0)&&dith)k=.2;else if(dn!==c&&dn>=0&&!em[i+n])k=.2;
   if(U||Lf)hl=.34;else if((g(x-2,y)<0||g(x,y-2)<0)&&dith)hl=.14;else if(up!==c&&up>=0)hl=.11;
   k+=Math.max(0,y/n-.45)*.4;
   r+=(16-r)*k;gg+=(9-gg)*k;b+=(38-b)*k;r+=(255-r)*hl;gg+=(244-gg)*hl;b+=(220-b)*hl;
   if(R){r+=(140-r)*.26;gg+=(212-gg)*.26;b+=(255-b)*.26}}
  out[o]=r;out[o+1]=gg;out[o+2]=b;out[o+3]=255}
 const [c2,x2]=cv(n,n);x2.putImageData(new ImageData(out,n,n),0,0);return c2}
// knee-bending leg: hip -> foot with a joint pushed toward +x (forward)
function leg(d,hx,hy,fx,fy,len,w1,w2,c,boot,trim){const dx=fx-hx,dy=fy-hy,l=Math.hypot(dx,dy)||1,b=Math.sqrt(Math.max(0,len*len/4-l*l/4));
 const kx=(hx+fx)/2+dy/l*b,ky=(hy+fy)/2-dx/l*b;d.L(hx,hy,kx,ky,w1,c);d.L(kx,ky,fx,fy-2,w2,c);
 if(boot){d.P([[fx-3,fy-5],[fx+2.5,fy-5],[fx+6,fy-.5],[fx+6,fy+.5],[fx-3.5,fy+.5]],boot);if(trim)d.B(fx-3,fy-5,5.5,1.2,trim)}}
function arm(d,sx,sy,hx,hy,len,w,c,hand){const dx=hx-sx,dy=hy-sy,l=Math.hypot(dx,dy)||1,b=Math.sqrt(Math.max(0,len*len/4-l*l/4));
 const ex=(sx+hx)/2-dy/l*b*.6,ey=(sy+hy)/2+dx/l*b*.6+b*.4;d.L(sx,sy,ex,ey,w,c);d.L(ex,ey,hx,hy,w*.85,c);if(hand)d.E(hx,hy,2.2,2.2,hand)}

// ---------------- Vael, the archmage ----------------
const HC={cloak:'#2a1c5a',lining:'#9a1f40',robe:'#41307f',robeDk:'#2c2062',trim:'#d6a83e',trimDk:'#8f6a22',trimLt:'#ffe490',skin:'#eab48f',skinDk:'#c4876a',hair:'#f2f3ff',hairDk:'#aeb4dc',rune:'#7ff6ff',boot:'#1d1934',staff:'#62402a',staffDk:'#3e2818',crystal:'#a8fbff',crystalDk:'#25b6cf',belt:'#251a36',gem:'#ff4a5e'};
function heroDraw(d,p){
 const {E,B,P,L}=d,bob=p.bob||0,ln=p.ln||0,cr=p.cr||0,cw=p.cw||0,cu=p.cu||0,ph=p.ph||0;
 const hx=30,hy=45+bob+cr,nx=31+ln,ny=31+bob+cr*1.1,hdx=32+ln*1.15,hdy=23+bob+cr*1.2;
 // cloak, streaming behind
 const w1=Math.sin(ph)*1.6,w2=Math.sin(ph+1.7)*1.6;
 const ck=[[nx-2,ny-3],[nx+3,ny-2],[nx,ny+9],[hx-1,hy+11-cu*.4],[hx-6-cw*.45,61-cu*.9+w1],[hx-11-cw*.8,59-cu*1.25+w2],[hx-16-cw*1.05,55-cu*1.55+w1],[nx-13-cw*.75,ny+11-cu*.7],[nx-8,ny+1]];
 P(ck,HC.lining);P(ck.map(([x,y],i)=>i>=3&&i<=6?[x+1.4,y-2]:[x,y]),HC.cloak);
 // back arm and back leg
 const [b1x,b1y]=p.bh||[hx-8,hy+1];arm(d,nx-4,ny+3,b1x,b1y,17,5.5,HC.robeDk,HC.skinDk);
 const f1=p.f1||[hx-5,62],f2=p.f2||[hx+5,62];
 leg(d,hx-1,hy+2,f1[0],f1[1],20,6.5,5.5,HC.robeDk,HC.boot,HC.trimDk);
 leg(d,hx+1,hy+2,f2[0],f2[1],20,6.5,5.5,HC.robe,HC.boot,HC.trim);
 // body: chest, skirt, rune line, belt
 const sk=p.sk||0;
 P([[nx-7,ny-1],[nx+6,ny-1],[hx+7,hy+1],[hx-7,hy+1]],HC.robe);
 P([[hx-7,hy-1],[hx+7,hy-1],[hx+9+sk,hy+12],[hx-9+sk*.3,hy+12]],HC.robe);B(hx-9+sk*.3,hy+10.5,18+sk*.7,1.6,HC.trim);
 d.glow(1);L(nx+1.5,ny+3,hx+1.5+sk*.3,hy+11,1.3,HC.rune);for(const k of [.3,.6])E(lerp(nx+1.5,hx+1.5,k),lerp(ny+3,hy+11,k),1.3,1.3,HC.rune);d.glow(0);
 L(hx-7,hy-1,hx+7,hy-1,3,HC.belt);B(hx-1.5,hy-3,4,4,HC.trim);d.glow(1);B(hx-.5,hy-2,2,2,HC.gem);d.glow(0);
 E(nx-5,ny+1.5,4.5,3.6,HC.trimDk);
 // head: a deep cowl; the face is lost in shadow, one eye catches the light
 P([[hdx-4,hdy-9],[hdx-10-cw*.45,hdy-7-cu*.3],[hdx-15-cw*.6,hdy+1-cu*.45],[hdx-12-cw*.4,hdy+6-cu*.35],[hdx-6,hdy+3]],HC.cloak);
 P([[hdx-8,hdy+6],[hdx-9.5,hdy-3],[hdx-5,hdy-10],[hdx+2,hdy-12],[hdx+7,hdy-8.5],[hdx+10,hdy-3],[hdx+9.5,hdy+4],[hdx+6,hdy+9],[hdx-3,hdy+9]],HC.cloak);
 P([[hdx-6,hdy-7],[hdx-1,hdy-10],[hdx+3,hdy-10],[hdx-2,hdy-6],[hdx-6,hdy+2]],'#3a2a78');
 E(hdx+4.6,hdy+1.8,3.6,5,'#06030c');
 P([[hdx-1,hdy-5],[hdx+3,hdy-9],[hdx+10.5,hdy-4.2],[hdx+9.6,hdy-1.6],[hdx+3.5,hdy-3.6]],HC.robeDk);
 L(hdx+3,hdy-8.4,hdx+10.3,hdy-3.8,1.1,HC.trim);
 L(hdx+9.4,hdy-2,hdx+9.2,hdy+6,1,HC.trimDk);
 P([[hdx+3,hdy+5.5],[hdx+7.5,hdy+5],[hdx+6,hdy+9.5],[hdx+3.6+ln*.3,hdy+14],[hdx+2.4,hdy+9]],HC.hairDk);
 d.glow(1);B(hdx+5.4,hdy+.3,1.5,1,'#9ffcff');d.glow(0);
 // front shoulder, arm and staff
 E(nx+4.5,ny+1.5,5.6,4.3,HC.trim);E(nx+4,ny+.6,3,1.6,HC.trimLt);
 const [hx2,hy2]=p.fh||[hx+11,hy-5],a=p.sa??.1,[dx,dy]=dirv(a);
 const bx=hx2-dx*15,by=hy2-dy*15,tx=hx2+dx*22,ty=hy2+dy*22;
 L(bx,by,tx,ty,2.8,HC.staff);L(bx,by,lerp(bx,tx,.25),lerp(by,ty,.25),2.8,HC.staffDk);
 for(const k of [.62,.86])L(lerp(bx,tx,k)-dy*2,lerp(by,ty,k)+dx*2,lerp(bx,tx,k)+dy*2,lerp(by,ty,k)-dx*2,1.6,HC.trim);
 const cx=tx+dx*4,cy=ty+dy*4,px2=-dy,py2=dx,gl=p.glow||0;
 d.glow(1);P([[tx-dx*1.5,ty-dy*1.5],[cx+px2*3.4,cy+py2*3.4],[cx+dx*(6.5+gl*2),cy+dy*(6.5+gl*2)],[cx-px2*3.4,cy-py2*3.4]],HC.crystal);
 P([[tx-dx*1.5,ty-dy*1.5],[cx-px2*3.4,cy-py2*3.4],[cx+dx*(6.5+gl*2),cy+dy*(6.5+gl*2)]],HC.crystalDk);d.glow(0);
 arm(d,nx+4,ny+3,hx2,hy2,17,6,HC.robe,HC.skin)}
const HERO={n:64,foot:[30,62],
 idle:i=>({bob:[0,.5,1,.5][i],cw:[0,1,2,1][i],ph:i*1.57,fh:[41,40],bh:[22,46],sa:.08}),
 run:i=>{const a=i/8*Math.PI*2,c1=Math.cos(a),c2=Math.cos(a+Math.PI);return {bob:-Math.abs(Math.sin(a))*1.4+.4,ln:3,cw:7+Math.sin(a*2)*2,cu:2,ph:a*2,sk:Math.sin(a)*1.5,
  f1:[30+10*Math.sin(a),62-Math.max(0,c1)*6],f2:[30+10*Math.sin(a+Math.PI),62-Math.max(0,c2)*6],fh:[41+Math.sin(a+Math.PI)*2,41],bh:[23+Math.sin(a)*4,45],sa:.9}},
 rise:()=>({ln:1,cw:3,cu:-2,f1:[25,61],f2:[37,54],fh:[41,38],bh:[21,42],sa:.45,sk:2}),
 fall:()=>({ln:0,cw:5,cu:9,f1:[23,60],f2:[37,60],fh:[42,37],bh:[19,38],sa:.3,sk:-1}),
 dash:()=>({ln:6,cr:3,cw:16,cu:7,f1:[19,58],f2:[31,61],fh:[45,42],bh:[17,42],sa:1.45,sk:-2}),
 wall:()=>({ln:-2,cw:2,cu:2,f1:[34,60],f2:[26,57],fh:[39,40],bh:[15,38],sa:-.15}),
 atk1a:()=>({ln:-1,cw:3,fh:[35,36],bh:[22,44],sa:-1.1}),
 atk1b:()=>({ln:5,cw:7,cu:2,f1:[22,62],f2:[40,62],fh:[46,42],bh:[20,46],sa:1.95}),
 atk2a:()=>({ln:3,cw:5,f1:[24,62],f2:[38,62],fh:[44,46],bh:[22,44],sa:2.3}),
 atk2b:()=>({ln:2,cw:6,cu:3,f1:[24,62],f2:[38,62],fh:[42,32],bh:[20,44],sa:.25}),
 atk3a:()=>({ln:-2,cw:2,f1:[24,62],f2:[36,62],fh:[30,41],bh:[22,44],sa:1.57}),
 atk3b:()=>({ln:7,cr:1,cw:10,cu:3,f1:[18,62],f2:[44,62],fh:[52,40],bh:[16,44],sa:1.57,sk:3}),
 upa:()=>({ln:1,fh:[42,44],bh:[22,44],sa:1.8}),
 upb:()=>({ln:-1,cw:3,cu:2,fh:[38,26],bh:[22,40],sa:-.15}),
 dna:()=>({ln:1,cu:6,f1:[25,58],f2:[37,56],fh:[40,28],bh:[22,40],sa:-.6}),
 dnb:()=>({ln:2,cu:9,cw:3,f1:[25,58],f2:[37,56],fh:[40,48],bh:[22,40],sa:2.95}),
 cast:()=>({ln:5,cw:8,cu:2,f1:[22,62],f2:[40,62],fh:[50,38],bh:[20,44],sa:1.4,glow:1}),
 heal:i=>({cr:6,cw:1,ph:i,f1:[23,62],f2:[38,62],fh:[39,40],bh:[34,46],sa:0,glow:i%2}),
 hurt:()=>({ln:-5,bob:-1,cw:2,cu:6,f1:[24,61],f2:[36,60],fh:[42,32],bh:[16,36],sa:-.7})};

// ---------------- guards: swordsman, archer, shieldbearer ----------------
const GC={steel:'#97a2bf',steelDk:'#5c6684',tab:'#b9344d',tabDk:'#7a1f36',gold:'#d6a83e',skin:'#e7bd96',leather:'#6a4228',boot:'#26202e',plume:'#e2485f',blade:'#eef3ff',
 hood:'#33704a',hoodDk:'#21503a',bow:'#a7713c',plate:'#6f7fa8',plateDk:'#46527a',shield:'#4a3a5e',shieldRim:'#b9c3dc',eye:'#ff5a5a'};
function walkFeet(i,n,hx,amp,lift){const a=i/n*Math.PI*2;return [[hx+amp*Math.sin(a),62-Math.max(0,Math.cos(a))*lift],[hx+amp*Math.sin(a+Math.PI),62-Math.max(0,Math.cos(a+Math.PI))*lift],a]}
function swordDraw(d,p){const {E,B,P,L}=d,bob=p.bob||0,ln=p.ln||0,hx=30,hy=47+bob,nx=31+ln,ny=35+bob,hdx=32+ln,hdy=27+bob;
 const [f1,f2]=[p.f1||[26,62],p.f2||[35,62]];
 arm(d,nx-3,ny+2,...(p.bh||[hx-6,hy]),13,4.5,GC.steelDk,GC.skin);
 leg(d,hx-1,hy,f1[0],f1[1],16,5.5,4.5,GC.steelDk,GC.boot);leg(d,hx+1,hy,f2[0],f2[1],16,5.5,4.5,GC.steel,GC.boot,GC.gold);
 P([[nx-6,ny-1],[nx+5,ny-1],[hx+6,hy+1],[hx-6,hy+1]],GC.steelDk);
 P([[nx-4,ny],[nx+4,ny],[hx+5,hy+7],[hx-5,hy+7]],GC.tab);B(hx-5,hy+6,10,1.3,GC.gold);L(nx,ny+1,hx,hy+6,1.4,GC.gold);
 E(nx+3,ny+1,4,3,GC.steel);
 E(hdx,hdy,6.5,6.5,GC.steel);B(hdx-6,hdy+1,13,2,GC.steelDk);B(hdx+1,hdy-1,6,1.6,'#120c1c');B(hdx+3,hdy-1,1.4,6,GC.steelDk);
 P([[hdx-2,hdy-6],[hdx-9-(p.pl||0),hdy-9],[hdx-12-(p.pl||0),hdy-2],[hdx-5,hdy-3]],GC.plume);
 const [sx,sy]=p.fh||[hx+9,hy-4],a=p.sa??.4,[dx,dy]=dirv(a);
 L(sx+dx*3,sy+dy*3,sx+dx*24,sy+dy*24,3.2,GC.blade);L(sx+dx*4,sy+dy*4,sx+dx*23,sy+dy*23,1,'#c2cbe0');
 L(sx-dy*4.5+dx*3,sy+dx*4.5+dy*3,sx+dy*4.5+dx*3,sy-dx*4.5+dy*3,2,GC.gold);L(sx-dx*2,sy-dy*2,sx+dx*2,sy+dy*2,2.2,GC.leather);
 arm(d,nx+3,ny+2,sx,sy,14,4.8,GC.steel,GC.skin)}
const SWORD={n:64,foot:[30,62],
 idle:i=>({bob:i?.6:0,fh:[40,41],sa:.35}),
 walk:i=>{const [f1,f2,a]=walkFeet(i,6,30,7,4);return {f1,f2,bob:-Math.abs(Math.sin(a))*.8,ln:2,fh:[40+Math.sin(a)*1.5,42],sa:.55,pl:Math.sin(a*2)}},
 wind:()=>({ln:-3,f1:[22,62],f2:[36,62],fh:[30,30],bh:[22,44],sa:-2.2,pl:2}),
 lunge:()=>({ln:6,f1:[18,62],f2:[42,62],fh:[48,42],bh:[18,46],sa:1.55,pl:4}),
 rec:()=>({ln:3,f1:[22,62],f2:[38,62],fh:[42,50],sa:2.5}),
 hurt:()=>({ln:-5,bob:-1,f1:[24,61],f2:[34,61],fh:[36,34],bh:[18,38],sa:-.8,pl:3})};
function archerDraw(d,p){const {E,B,P,L}=d,bob=p.bob||0,ln=p.ln||0,hx=30,hy=47+bob,nx=30+ln,ny=35+bob,hdx=31+ln,hdy=27+bob;
 const f1=p.f1||[26,62],f2=p.f2||[35,62];
 P([[nx-4,ny-2],[nx-11-(p.cw||0),hy+10],[hx-2,hy+11]],GC.hoodDk);
 leg(d,hx-1,hy,f1[0],f1[1],16,5,4.2,'#3d2a1c',GC.boot);leg(d,hx+1,hy,f2[0],f2[1],16,5,4.2,GC.leather,GC.boot);
 P([[nx-6,ny-1],[nx+5,ny-1],[hx+6,hy+2],[hx-6,hy+2]],GC.hood);L(hx-6,hy,hx+6,hy,2.5,GC.leather);L(nx-5,ny,hx+5,hy,1.6,GC.leather);
 B(hx-9,ny+2,4,10,'#5a3620');for(let k=0;k<3;k++)L(hx-8+k*1.2,ny+2,hx-9+k*1.4,ny-4,1,'#e9e1c9');
 E(hdx,hdy,7,7.5,GC.hood);P([[hdx-6,hdy-3],[hdx-1,hdy-12],[hdx+3,hdy-6]],GC.hood);E(hdx+2.5,hdy+1.5,4.3,4.6,GC.skin);B(hdx+3,hdy,1.6,1.8,'#120c1c');
 const [bx,by]=p.fh||[hx+11,hy-6],pull=p.pull||0,ba=p.ba??0;
 const pts=[];for(let k=0;k<=8;k++){const t=-1+k/4,yy=t*14,xx=Math.cos(t*1.3)*5;pts.push([bx+xx*Math.cos(ba)-yy*Math.sin(ba),by+xx*Math.sin(ba)+yy*Math.cos(ba)])}
 for(let k=0;k<8;k++)L(pts[k][0],pts[k][1],pts[k+1][0],pts[k+1][1],2,GC.bow);
 const sx2=bx-pull;L(pts[0][0],pts[0][1],sx2,by,.7,'#e9e1c9');L(pts[8][0],pts[8][1],sx2,by,.7,'#e9e1c9');
 if(p.arrow)L(sx2,by,bx+8,by,1.2,'#e9e1c9');
 arm(d,nx+2,ny+2,bx,by,14,4.2,GC.hood,GC.skin);arm(d,nx-2,ny+2,sx2,by,14,4,GC.hoodDk,GC.skin)}
const ARCHER={n:64,foot:[30,62],
 idle:i=>({bob:i?.6:0,fh:[40,42],ba:.25}),
 walk:i=>{const [f1,f2,a]=walkFeet(i,6,30,7,4);return {f1,f2,bob:-Math.abs(Math.sin(a))*.8,cw:Math.sin(a)*2,fh:[39,43],ba:.35}},
 aim:()=>({ln:-1,f1:[23,62],f2:[37,62],fh:[42,38],pull:12,arrow:1}),
 loose:()=>({ln:1,f1:[23,62],f2:[37,62],fh:[43,38]}),
 hurt:()=>({ln:-5,bob:-1,f1:[24,61],f2:[34,61],fh:[38,32],ba:-.5})};
function shieldDraw(d,p){const {E,B,P,L}=d,bob=p.bob||0,ln=p.ln||0,hx=30,hy=46+bob,nx=30+ln,ny=32+bob,hdx=31+ln,hdy=24+bob;
 const f1=p.f1||[25,62],f2=p.f2||[36,62];
 L(nx-6,ny+2,nx-12,hy-2,5,GC.plateDk);L(nx-12,hy-2,nx-18,hy-12,3,'#3a3348');E(nx-19,hy-14,4,4,'#5d5470');
 leg(d,hx-2,hy,f1[0],f1[1],17,7,6,GC.plateDk,GC.boot);leg(d,hx+2,hy,f2[0],f2[1],17,7,6,GC.plate,GC.boot,GC.gold);
 P([[nx-8,ny-2],[nx+7,ny-2],[hx+8,hy+2],[hx-8,hy+2]],GC.plate);B(hx-8,hy-2,16,3,GC.plateDk);E(nx+5,ny+1,5.5,4.5,GC.plate);E(nx-6,ny+1,5,4,GC.plateDk);
 E(hdx,hdy,7,7.5,GC.plate);B(hdx-7,hdy-1,14,3,GC.plateDk);d.glow(1);B(hdx+1,hdy-.5,6,1.4,GC.eye);d.glow(0);B(hdx+2,hdy-.5,1.3,7,GC.plateDk);P([[hdx-3,hdy-7],[hdx+1,hdy-11],[hdx+3,hdy-7]],GC.gold);
 const sx=p.sx??hx+10,sy=p.sy??hy-8;
 P([[sx-4,sy-18],[sx+4,sy-20],[sx+6,sy-16],[sx+6,sy+16],[sx,sy+21],[sx-4,sy+16]],GC.shieldRim);
 P([[sx-2.5,sy-16],[sx+3,sy-17.5],[sx+4.5,sy-15],[sx+4.5,sy+15],[sx+.5,sy+19],[sx-2.5,sy+15]],GC.shield);
 P([[sx-1,sy-4],[sx,sy-8],[sx+1.5,sy-5],[sx+3,sy-8],[sx+3.5,sy-3],[sx+1,sy+2]],GC.tab);B(sx-1,sy-3,4.5,1.3,GC.gold)}
const SHIELD={n:64,foot:[30,62],
 idle:i=>({bob:i?.6:0}),
 walk:i=>{const [f1,f2,a]=walkFeet(i,6,30,6,3);return {f1,f2,bob:-Math.abs(Math.sin(a))*.6,ln:1}},
 wind:()=>({ln:-4,f1:[22,62],f2:[36,62],sx:34,sy:36}),
 bash:()=>({ln:7,f1:[18,62],f2:[42,62],sx:48,sy:38}),
 hurt:()=>({ln:-5,bob:-1,f1:[24,61],f2:[34,61],sx:36,sy:34})};

// ---------------- hound ----------------
function houndDraw(d,p){const {E,B,P,L}=d,a=p.ph||0,bob=p.bob||0,cr=p.cr||0,st=p.st??1;
 const by=44+bob+cr,bx=30;
 P([[bx-12,by-2],[bx-24-(p.tl||0),by-9+Math.sin(a)*2],[bx-22,by-4],[bx-12,by+2]],'#241a33');
 const legs=[[bx-9,0],[bx-6,Math.PI],[bx+8,Math.PI*.5],[bx+11,Math.PI*1.5]];
 legs.forEach(([lx,o],k)=>{const fx=lx+Math.sin(a+o)*7*st,fy=60-Math.max(0,Math.cos(a+o))*4*st-(p.tuck||0);const c=k%2?'#3a2c52':'#2a1f3d';L(lx,by+2,lx+(fx-lx)*.4+2,by+9,4,c);L(lx+(fx-lx)*.4+2,by+9,fx,fy,3,c);B(fx-1.5,fy-1.5,4,2,'#120c1c')});
 E(bx,by,14,7,'#2f2445');E(bx+2,by-2,10,4,'#3e3060');for(let k=0;k<5;k++)P([[bx-8+k*4,by-6],[bx-6+k*4,by-11-(k%2)*2],[bx-4+k*4,by-6]],'#4b3b74');
 const hx=bx+16,hy=by-5+(p.hb||0);L(bx+9,by-2,hx-2,hy+1,8,'#2f2445');E(hx,hy,6,5,'#2f2445');P([[hx+3,hy-2],[hx+13,hy+1],[hx+12,hy+4],[hx+3,hy+4]],'#2a1f3d');
 if(p.jaw)P([[hx+3,hy+4],[hx+12,hy+6+p.jaw],[hx+4,hy+6]],'#2a1f3d');
 P([[hx-3,hy-3],[hx-5,hy-11],[hx+1,hy-5]],'#2a1f3d');d.glow(1);B(hx+2,hy-1.5,3,1.6,'#ff5ad0');d.glow(0);B(hx+9,hy+3.5,4,1,'#eee')}
const HOUND={n:64,foot:[30,60],
 idle:i=>({bob:i?.5:0,st:0,ph:0,tl:i}),
 run:i=>{const a=i/6*Math.PI*2;return {ph:a,bob:Math.sin(a*2)*1.2,tl:3}},
 crouch:()=>({cr:4,st:0,hb:2,jaw:2}),
 leap:()=>({bob:-2,st:0,tuck:5,tl:6,hb:-2,jaw:3}),
 hurt:()=>({bob:-2,st:.4,ph:1,hb:-3})};

// ---------------- wisp (lantern spirit) ----------------
function wispDraw(d,p){const {E,B,P,L}=d,f=p.f||0,fl=p.fl||0;const cx=24,cy=18;
 for(let k=0;k<5;k++){const x0=cx-8+k*4,wv=Math.sin(f*1.57+k)*2.5;P([[x0-2,cy+6],[x0+2,cy+6],[x0+1+wv,cy+22+(k%2)*4],[x0-1+wv*1.3,cy+26+(k%3)*3]],k%2?'#cfc6e6':'#a99ccc')}
 P([[cx-9,cy+3],[cx+9,cy+3],[cx+11,cy+12],[cx-11,cy+12]],'#e4def3');
 B(cx-7,cy-9,14,14,'#3a2d23');B(cx-6,cy-8,12,12,'#1a1410');
 d.glow(1);E(cx,cy-1,4.5+fl,5.5+fl,'#7ff6ff');E(cx,cy+.5,2.5,3,'#ffffff');B(cx-3,cy-3,2,2,'#1a6a7a');B(cx+1,cy-3,2,2,'#1a6a7a');d.glow(0);
 for(const x of [cx-7,cx-1,cx+5])B(x,cy-9,2,14,'#6b5236');B(cx-8,cy-11,16,3,'#8a6a3e');P([[cx-3,cy-11],[cx,cy-15],[cx+3,cy-11]],'#8a6a3e');B(cx-8,cy+5,16,2.5,'#8a6a3e')}
const WISP={n:48,foot:[24,40],float:i=>({f:i}),flare:i=>({f:i,fl:2}),hurt:()=>({f:0,fl:-1})};

// ---------------- brute jailer ----------------
function bruteDraw(d,p){const {E,B,P,L}=d,bob=p.bob||0,ln=p.ln||0,hx=46,hy=70+bob,nx=48+ln,ny=46+bob,hdx=51+ln,hdy=36+bob;
 const f1=p.f1||[38,94],f2=p.f2||[56,94];
 arm(d,nx-12,ny+4,...(p.bh||[hx-18,hy-2]),28,10,'#6d7690','#b8957a');
 leg(d,hx-6,hy,f1[0],f1[1],26,12,10,'#4c5468','#231d2c');leg(d,hx+6,hy,f2[0],f2[1],26,12,10,'#5f6882','#231d2c','#d6a83e');
 E(hx+1,hy-10,24,22,'#7d879f');E(hx+3,hy-4,15,14,'#8a6a4e');B(hx-12,hy+2,28,5,'#3a2a20');B(hx-2,hy+1,7,7,'#d6a83e');
 for(let k=0;k<4;k++)E(hx-14+k*9,ny+5,2.5,2.5,'#c9cdea');
 E(nx-11,ny+1,11,9,'#5d667e');E(nx+10,ny+1,11,9,'#6f7896');
 E(hdx,hdy,10,10,'#b8957a');B(hdx-8,hdy-6,18,11,'#5d667e');B(hdx-6,hdy-2,14,3,'#120c1c');d.glow(1);B(hdx-2,hdy-1.5,3,2,'#ff5050');B(hdx+5,hdy-1.5,3,2,'#ff5050');d.glow(0);
 for(const s of [-1,1])P([[hdx+s*6,hdy-5],[hdx+s*15,hdy-17],[hdx+s*9,hdy-7]],'#f1e7cf');
 const [cx,cy]=p.fh||[hx+22,hy-6],a=p.sa??.6,[dx,dy]=dirv(a);
 L(cx-dx*6,cy-dy*6,cx+dx*30,cy+dy*30,5,'#5a3820');E(cx+dx*30,cy+dy*30,9,9,'#4c5468');E(cx+dx*30-1,cy+dy*30-1.5,5,5,'#6f7896');
 for(let k=0;k<6;k++){const an=k/6*6.28;P([[cx+dx*30+Math.cos(an)*8,cy+dy*30+Math.sin(an)*8],[cx+dx*30+Math.cos(an)*13,cy+dy*30+Math.sin(an)*13],[cx+dx*30+Math.cos(an+.4)*8,cy+dy*30+Math.sin(an+.4)*8]],'#c9cdea')}
 arm(d,nx+11,ny+4,cx,cy,28,11,'#7d879f','#b8957a')}
const BRUTE={n:96,foot:[46,94],
 idle:i=>({bob:i?1:0}),
 walk:i=>{const a=i/6*Math.PI*2;return {f1:[46+10*Math.sin(a),94-Math.max(0,Math.cos(a))*5],f2:[46+10*Math.sin(a+Math.PI),94-Math.max(0,Math.cos(a+Math.PI))*5],bob:-Math.abs(Math.sin(a))*1.5,ln:2,fh:[66,62],sa:.8}},
 wind:()=>({ln:-4,f1:[34,94],f2:[58,94],fh:[52,38],bh:[30,60],sa:-.5}),
 slam:()=>({ln:8,bob:4,f1:[32,94],f2:[64,94],fh:[70,70],bh:[34,70],sa:1.9}),
 hurt:()=>({ln:-6,bob:-2,fh:[60,50],sa:.1})};

// ---------------- Sable the raven ----------------
function ravenDraw(d,p){const {E,B,P,L}=d,w=p.w||0;
 P([[14,26],[4,30],[7,25]],'#262640');E(22,25,10,7,'#2a2a48');E(30,18,6.5,6,'#33335a');P([[35,16],[44,19],[35,21]],'#ffb347');d.glow(1);B(31,16,2,2,'#ffffff');d.glow(0);
 P([[16,22],[28,21],[18-w*.3,8+w],[8,12+w*.8]],'#47477e');P([[18,22],[26,22],[16-w*.2,13+w*.8]],'#5c5c9e');
 if(p.perch){L(20,31,19,37,1.5,'#ffb347');L(25,31,26,37,1.5,'#ffb347')}}
const RAVEN={n:48,foot:[22,38],fly:i=>({w:[0,8,14,8][i]}),perch:()=>({perch:1,w:4})};
