// ---------------- the overworld: a cursed island, walked node to node ----------------
const WW=640,WH=440,WH0=320,OY=80;// the bottom part is the Far Isles (islands.js)
const WN=[[52,128],[148,74],[252,120],[362,78],[470,118],[586,100]].map(([x,y])=>[x,y+OY]);
const WCTRL=[[96,82],[205,88],[300,70],[418,128],[530,72]].map(([x,y])=>[x,y+OY]);
// the new lands to the north and south, each reached by a side road
const SIDEPTS=[[112,272],[200,66],[440,72],[560,282]];
const WBLOB=[[52,125,64,46],[100,100,52,52],[150,80,62,52],[205,100,52,56],[252,124,70,46],[305,92,56,56],[362,84,64,52],[415,108,52,56],[470,116,64,46],[525,96,56,60],[588,84,58,74],[600,140,40,30]].map(([x,y,a,b])=>[x,y+OY,a,b])
 .concat([[112,268,62,42],[118,220,40,40],[200,70,64,40],[202,114,40,44],[440,76,66,40],[442,120,40,44],[560,278,62,40],[548,234,38,38]]);
const LAKE=[252,210,46,20],ISLE=[252,202,15,7.5];
const LAVA=[[378,150],[392,164],[402,184],[401,206],[410,230],[418,260],[424,320]];
let worldPaint=null,wSel=0,wPos=0,wConfirm=0,wTravel=false,wCam=0,wFace=1,wMsg='',wMsgT=0;

const bez=(i,t)=>{const a=WN[i],c=WCTRL[i],b=WN[i+1],u=1-t;return [u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]]};
const inEll=(x,y,[cx,cy,rx,ry],m=1)=>((x-cx)/(rx*m))**2+((y-cy)/(ry*m))**2<=1;
const onLand=(x,y,m=.88)=>WBLOB.some(b=>inEll(x,y,b,m));
function lavaDist(x,y){let d=1e9;for(let i=0;i<LAVA.length-1;i++){const [ax,ay]=LAVA[i],[bx,by]=LAVA[i+1],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);d=Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t))}return d}
const inLake=(x,y)=>inEll(x,y,LAKE)&&!inEll(x,y,ISLE);
const wet=(x,y)=>inLake(x,y)||lavaDist(x,y)<4.5;
const PATHPTS=(()=>{const o=[];for(let i=0;i<WN.length-1;i++)for(let t=0;t<=1;t+=.02)o.push(bez(i,t));return o})();
const nearPath=(x,y,r)=>PATHPTS.some(([px,py])=>Math.abs(px-x)<r&&Math.abs(py-y)<r);
const regionOf=(x)=>{let b=0,d=1e9;WN.forEach(([nx],i)=>{const e=Math.abs(nx-x);if(e<d){d=e;b=i}});return b};

function paintWorldMap(){const S=2,[c,x]=cv(WW*S,WH*S);x.scale(S,S);
 const F=(px,py,w,h,col)=>{x.fillStyle=col;x.fillRect(Math.round(px*2)/2,Math.round(py*2)/2,w,h)};
 const land=(dy=0)=>{x.beginPath();for(const [cx,cy,rx,ry] of WBLOB){x.moveTo(cx+rx,cy+dy);x.ellipse(cx,cy+dy,rx,ry,0,0,Math.PI*2)}};
 // the abyssal sea
 const sea=x.createLinearGradient(0,0,0,WH);sea.addColorStop(0,'#05030a');sea.addColorStop(1,'#0c0614');x.fillStyle=sea;x.fillRect(0,0,WW,WH);
 for(let i=0;i<420;i++){const px=rnd(i*1.7)*WW,py=rnd(i*2.3+9)*WH;if(onLand(px,py,1.15))continue;F(px,py,3+rnd(i)*4,.5,`rgba(110,70,160,${.06+rnd(i+4)*.12})`)}
 // cliffs under the island, then the island itself
 land(9);x.fillStyle='#07050b';x.fill();land(6);x.fillStyle='#241a2c';x.fill();
 x.save();land(6);x.clip();for(let i=0;i<500;i++){const px=rnd(i*3.1)*WW,py=rnd(i*5.7)*WH;F(px,py,.5,2+rnd(i)*4,'#140e1a')}x.restore();
 land(1.5);x.strokeStyle='rgba(150,100,190,.18)';x.lineWidth=2.5;x.stroke();
 land();x.fillStyle='#19161f';x.fill();
 x.save();land();x.clip();
 // region tints: grave-moss, rust, swamp, ash-and-ember, bone, blood
 const TINT=['#2a3a2e','#4a2630','#173a36','#3a1c10','#3e382c','#4a0c1c'];
 WN.forEach(([nx,ny],i)=>{const r=x.createRadialGradient(nx,ny,4,nx,ny,92);r.addColorStop(0,TINT[i]+'dd');r.addColorStop(1,TINT[i]+'00');x.fillStyle=r;x.fillRect(nx-100,ny-100,200,200)});
 const STINT=['#3a2a16','#16301e','#2a3a52','#30182a','#3a3010'];SIDEPTS.forEach(([nx,ny],i)=>{const r=x.createRadialGradient(nx,ny,4,nx,ny,80);r.addColorStop(0,STINT[i]+'ee');r.addColorStop(1,STINT[i]+'00');x.fillStyle=r;x.fillRect(nx-90,ny-90,180,180)});
 for(let i=0;i<8200;i++){const px=rnd(i*.71)*WW,py=rnd(i*1.31+3)*WH;F(px,py,.5,.5,rnd(i+7)<.5?'rgba(0,0,0,.35)':'rgba(170,150,190,.07)')}
 // dead grass tufts
 for(let i=0;i<820;i++){const px=rnd(i*4.1)*WW,py=rnd(i*6.3)*WH;if(!onLand(px,py,.95)||wet(px,py))continue;F(px,py,.5,1.5,'#2e2838');F(px+1,py+.5,.5,1,'#2e2838')}
 x.restore();
 // poison lake with an island for the bellworks
 x.fillStyle='#0a1c1a';x.beginPath();x.ellipse(LAKE[0],LAKE[1]+1.5,LAKE[2]+1.5,LAKE[3]+1.5,0,0,7);x.fill();
 const lg=x.createRadialGradient(LAKE[0],LAKE[1],2,LAKE[0],LAKE[1],LAKE[2]);lg.addColorStop(0,'#1f5a4a');lg.addColorStop(1,'#0f2e2a');x.fillStyle=lg;x.beginPath();x.ellipse(LAKE[0],LAKE[1],LAKE[2],LAKE[3],0,0,7);x.fill();
 for(let i=0;i<40;i++){const a=rnd(i)*6.28,r=rnd(i+3);const px=LAKE[0]+Math.cos(a)*LAKE[2]*r,py=LAKE[1]+Math.sin(a)*LAKE[3]*r;if(inLake(px,py))F(px,py,2+rnd(i+1)*3,.5,'rgba(120,255,200,.18)')}
 x.fillStyle='#1d1a1c';x.beginPath();x.ellipse(ISLE[0],ISLE[1]+2,ISLE[2],ISLE[3],0,0,7);x.fill();x.fillStyle='#22302a';x.beginPath();x.ellipse(ISLE[0],ISLE[1],ISLE[2],ISLE[3],0,0,7);x.fill();
 // the slag river out of the foundry
 const stroke=(w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.lineJoin='round';x.lineCap='round';x.beginPath();LAVA.forEach(([px,py],i)=>i?x.lineTo(px,py):x.moveTo(px,py));x.stroke()};
 stroke(9,'#1a0804');stroke(6,'#8a2a08');stroke(3.5,'#ff6a1a');stroke(1.2,'#ffd27a');
 // decorations, chosen by region and kept off the road
 const tree=(px,py,col='#0c0a10')=>{F(px,py-9,1.5,9,col);F(px-3,py-7,3,.8,col);F(px-3.5,py-9,.8,2.5,col);F(px+1.5,py-6,3.5,.8,col);F(px+4.5,py-8,.8,2.5,col);F(px-1,py-11,.8,2.5,col);F(px-2,py,5.5,.8,'rgba(0,0,0,.4)')};
 const grave=(px,py)=>{F(px-2,py-5,4,5,'#4a4656');F(px-1.5,py-5.5,3,.5,'#4a4656');F(px-2,py-5,4,.6,'#6a6678');F(px-.25,py-4,.5,2,'#262230');F(px-1,py-3.4,2,.5,'#262230');F(px-2.5,py,5,.8,'rgba(0,0,0,.45)')};
 const cross=(px,py)=>{F(px-.5,py-6,1.2,6,'#5a5464');F(px-2,py-4.5,4.2,1.1,'#5a5464')};
 const skull=(px,py)=>{F(px-1.5,py-2.5,3,2.5,'#d8d0c0');F(px-1,py,2,.8,'#d8d0c0');F(px-1,py-1.6,.8,.8,'#140e14');F(px+.3,py-1.6,.8,.8,'#140e14')};
 const rock=(px,py)=>{F(px-3,py-2,6,2.5,'#2c2634');F(px-2,py-3,3.5,1.2,'#3c3446');F(px-3,py+.5,6,.6,'rgba(0,0,0,.4)')};
 const pillar=(px,py)=>{F(px-1.5,py-8,3,8,'#6a6254');F(px-2.2,py-8.5,4.4,1,'#8a8270');F(px-1.5,py-3,3,.6,'#4a4438');F(px+1.5,py-6,2,1,'#6a6254')};
 const reed=(px,py)=>{for(let k=0;k<3;k++)F(px+k*1.2-1,py-3-k%2*1.5,.5,3+k%2*1.5,'#2f5a3e')};
 const shroom=(px,py)=>{F(px-.25,py-1.5,.5,1.5,'#9fb4a0');F(px-1.2,py-2.4,2.4,1,'#5affc0')};
 const thorn=(px,py)=>{x.fillStyle='#2a0a12';x.beginPath();x.moveTo(px-2,py);x.lineTo(px,py-7);x.lineTo(px+2,py);x.fill();F(px-.25,py-6,.5,1.5,'#8a1a2a')};
 const crystal=(px,py)=>{x.fillStyle='#ff2a4a';x.beginPath();x.moveTo(px-1.5,py);x.lineTo(px,py-5);x.lineTo(px+1.5,py);x.fill();F(px-.4,py-3.5,.6,2,'#ffb0c0')};
 const anvil=(px,py)=>{F(px-2.5,py-3,5,1.4,'#2a2a30');F(px-1,py-1.6,2,1.6,'#2a2a30');F(px-2,py,4,.7,'#1a1a1e')};
 const KIT=[[grave,grave,cross,tree,skull],[rock,tree,rock,skull,tree],[reed,shroom,tree,reed,skull],[rock,anvil,tree,skull,rock],[pillar,grave,pillar,skull,cross],[thorn,thorn,crystal,skull,rock]];
 const placed=[];
 for(let i=0;i<1600&&placed.length<330;i++){const px=8+rnd(i*9.13)*(WW-16),py=14+rnd(i*7.77+2)*(WH0-24);
  if(!onLand(px,py,.82)||wet(px,py)||wet(px,py+3)||nearPath(px,py,9)||WN.some(([nx,ny])=>Math.abs(nx-px)<24&&Math.abs(ny-py)<30))continue;
  if(placed.some(([qx,qy])=>Math.abs(qx-px)<7&&Math.abs(qy-py)<6))continue;placed.push([px,py])}
 placed.sort((a,b)=>a[1]-b[1]);
 const snowrock=(px,py)=>{rock(px,py);F(px-2,py-3,3.5,1,'#dceaf8')},pine=(px,py)=>{x.fillStyle='#0e1a2a';x.beginPath();x.moveTo(px-3,py);x.lineTo(px,py-9);x.lineTo(px+3,py);x.fill();F(px-1.5,py-8,3,.8,'#e8f4ff')},
  cart=(px,py)=>{F(px-3,py-3,6,3,'#4a3020');F(px-2,py,1.2,1.2,'#1a1010');F(px+1,py,1.2,1.2,'#1a1010');F(px-3,py-3.5,6,.6,'#8a8a90')},book=(px,py)=>{F(px-2,py-2,4,2,['#5a2a2a','#2a3a5a','#4a4a2a'][Math.floor(rnd(px)*3)]);F(px-2,py-2.4,4,.5,'#c8a070')},
  willow=(px,py)=>{tree(px,py,'#0a1410');x.strokeStyle='#1a3020';x.lineWidth=.5;for(let k=0;k<4;k++){x.beginPath();x.moveTo(px,py-10);x.lineTo(px-3+k*2,py-3);x.stroke()}};
 const SKIT=[[rock,cart,skull,rock],[willow,reed,shroom,reed],[snowrock,pine,pine,crystal],[book,pillar,book,grave],[pillar,skull,pillar,grave]];
 for(const [px,py] of placed){const si=SIDEPTS.findIndex(([sx,sy])=>Math.hypot(sx-px,sy-py)<76);const K=si>=0?SKIT[si]:KIT[regionOf(px)];K[Math.floor(rnd(px*3+py)*K.length)](px,py)}
 // a crooked fence around the crypt
 for(let k=0;k<9;k++){const px=28+k*6,py=228+Math.sin(k*1.3)*1.5;F(px,py-4,1,4.5,'#3a3446');if(k<8)F(px,py-3,6,.7,'#3a3446')}
 // the road: dotted bone-path, planks where it crosses water
 for(let i=0;i<WN.length-1;i++)for(let t=.06;t<.95;t+=.055){const [px,py]=bez(i,t);
  if(wet(px,py)){F(px-3,py-1.2,6,2.4,'#3a2618');F(px-3,py-1.2,6,.6,'#6a4a2a');F(px-3,py+1.2,6,.6,'rgba(0,0,0,.5)')}
  else{F(px-1.2,py-.4,2.4,1.6,'rgba(0,0,0,.5)');F(px-1.2,py-1,2.4,1.6,'#5a5048')}}
 // landmarks
 const L1=(cx,by)=>{F(cx-12,by-12,24,12,'#3a3646');F(cx-12,by-12,24,1,'#5a566a');x.fillStyle='#2a2636';x.beginPath();x.moveTo(cx-14,by-12);x.lineTo(cx,by-20);x.lineTo(cx+14,by-12);x.fill();
  F(cx-.5,by-25,1,6,'#5a566a');F(cx-2,by-23.5,4,1,'#5a566a');for(const d of [-9,7])F(cx+d,by-11,2,11,'#4a4658');F(cx-3,by-8,6,8,'#0a0810');F(cx-2,by-7,4,1,'#1e2a5a')};
 const L2=(cx,by)=>{F(cx-8,by-48,16,48,'#3c2a34');F(cx-8,by-48,3,48,'#4e3844');F(cx+5,by-48,3,48,'#2a1c24');for(let k=0;k<6;k++)F(cx-8,by-44+k*8,16,.8,'#1c1218');
  for(let k=0;k<4;k++)F(cx-9-((k%2)*2),by-40+k*10,3,1.4,'#6a4a50');x.fillStyle='#24161e';x.beginPath();x.moveTo(cx-11,by-48);x.lineTo(cx,by-62);x.lineTo(cx+11,by-48);x.fill();
  for(const k of [0,1,2])F(cx-2+k*2,by-48,1,-3,'#24161e');F(cx-2,by-38,4,5,'#140a10')};
 const L3=(cx,by)=>{F(cx-5,by-30,10,30,'#2e4644');F(cx-5,by-30,2,30,'#3e5a56');x.fillStyle='#1c302e';x.beginPath();x.moveTo(cx-7,by-30);x.lineTo(cx,by-40);x.lineTo(cx+7,by-30);x.fill();
  F(cx-3,by-27,6,8,'#0a1414');x.fillStyle='#8a7a3a';x.beginPath();x.moveTo(cx-2.5,by-20);x.quadraticCurveTo(cx,by-28,cx+2.5,by-20);x.fill();F(cx-6,by-2,12,2,'rgba(0,0,0,.4)')};
 const L4=(cx,by)=>{F(cx-16,by-16,32,16,'#2c2424');F(cx-16,by-16,32,1.2,'#4a3a32');F(cx-10,by-34,5,18,'#241c1c');F(cx+3,by-38,5,22,'#241c1c');F(cx-11,by-35,7,1.5,'#3a2e2a');F(cx+2,by-39,7,1.5,'#3a2e2a');
  for(const d of [-12,-5,2,9])F(cx+d,by-11,4,5,'#3a1004');F(cx-4,by-7,8,7,'#120808')};
 const L5=(cx,by)=>{F(cx-16,by-18,32,18,'#4a4438');F(cx-16,by-18,32,1,'#6a6250');x.fillStyle='#3a3428';x.beginPath();x.arc(cx,by-18,10,Math.PI,0);x.fill();F(cx-.5,by-34,1,6,'#6a6250');F(cx-2,by-32,4,1,'#6a6250');
  for(const d of [-18,14])F(cx+d,by-28,4,28,'#3e382e');for(const d of [-18,14]){x.fillStyle='#2e2a22';x.beginPath();x.moveTo(cx+d-1,by-28);x.lineTo(cx+d+2,by-36);x.lineTo(cx+d+5,by-28);x.fill()}F(cx-3,by-8,6,8,'#0e0c08')};
 const L6=(cx,by)=>{x.fillStyle='#14060c';x.beginPath();x.moveTo(cx-16,by);x.lineTo(cx-8,by-30);x.lineTo(cx-5,by-70);x.lineTo(cx,by-96);x.lineTo(cx+5,by-70);x.lineTo(cx+8,by-30);x.lineTo(cx+16,by);x.fill();
  x.fillStyle='#2a0c18';x.beginPath();x.moveTo(cx-16,by);x.lineTo(cx-8,by-30);x.lineTo(cx-5,by-70);x.lineTo(cx,by-96);x.lineTo(cx-1,by);x.fill();
  F(cx-14,by-34,28,3,'#1c0810');F(cx-10,by-62,20,2.5,'#1c0810');for(const d of [-12,10]){x.fillStyle='#1c0810';x.beginPath();x.moveTo(cx+d,by-34);x.lineTo(cx+d+1,by-44);x.lineTo(cx+d+2,by-34);x.fill()}
  F(cx-4,by-12,8,12,'#060204')};
 [L1,L2,L3,L4,L5,L6].forEach((f,i)=>f(WN[i][0],WN[i][1]-6));
 for(const st of STOPS)if(st.sp&&!st.x){const [ax,ay]=posS(st.s),[bx,by]=st.sp,n=Math.ceil(Math.hypot(bx-ax,by-ay)/6);for(let k=1;k<n;k++){const px=lerp(ax,bx,k/n),py=lerp(ay,by,k/n);if(wet(px,py)){F(px-3,py-1.2,6,2.4,'#3a2618');F(px-3,py-1.2,6,.6,'#6a4a2a')}else{F(px-1.2,py-.4,2.4,1.6,'rgba(0,0,0,.5)');F(px-1.2,py-1,2.4,1.6,'#5a5048')}}}
 {const [cx,cy]=SIDEPTS[0],by=cy-6;x.fillStyle='#1a120c';x.beginPath();x.moveTo(cx-30,by+4);x.lineTo(cx-10,by-26);x.lineTo(cx+6,by-18);x.lineTo(cx+28,by+4);x.fill();F(cx-8,by-14,16,18,'#0a0604');
  F(cx-10,by-16,2,20,'#6a4a2a');F(cx+8,by-16,2,20,'#6a4a2a');F(cx-12,by-17,22,2.5,'#7a5a32');F(cx-1,by-30,2,14,'#5a3a20');F(cx-6,by-30,12,1.5,'#5a3a20');for(let k=0;k<5;k++)F(cx-14+k*7,by+5,5,.8,'#8a8a90')}
 {const [cx,cy]=SIDEPTS[1],by=cy-6;for(const [dx,h] of [[-16,24],[14,30],[0,20]]){F(cx+dx-1,by-h,2.5,h,'#0a1410');x.strokeStyle='#1e3a26';x.lineWidth=.7;for(let k=0;k<7;k++){x.beginPath();x.moveTo(cx+dx,by-h);x.quadraticCurveTo(cx+dx+(k-3)*4,by-h-3,cx+dx+(k-3)*5,by-h+14+rnd(k+dx)*8);x.stroke()}}
  x.fillStyle='rgba(60,120,80,.35)';x.beginPath();x.ellipse(cx,by+4,30,5,0,0,7);x.fill()}
 {const [cx,cy]=SIDEPTS[2],by=cy-4;x.fillStyle='#22324a';x.beginPath();x.moveTo(cx-40,by+4);x.lineTo(cx-8,by-40);x.lineTo(cx+4,by-30);x.lineTo(cx+12,by-46);x.lineTo(cx+42,by+4);x.fill();
  x.fillStyle='#e8f4ff';x.beginPath();x.moveTo(cx-8,by-40);x.lineTo(cx-16,by-28);x.lineTo(cx-8,by-31);x.lineTo(cx-1,by-26);x.lineTo(cx+4,by-30);x.lineTo(cx+12,by-46);x.lineTo(cx+20,by-32);x.lineTo(cx+12,by-36);x.lineTo(cx+6,by-28);x.fill()}
 if(SIDEPTS[4]){const [cx,cy]=SIDEPTS[4],by=cy-6;F(cx-20,by-18,40,18,'#4a3a1a');F(cx-20,by-18,40,1.2,'#c9a046');for(const d of [-16,-6,4,14])F(cx+d,by-14,3,10,'#1a1208');x.fillStyle='#3a2c12';x.beginPath();x.moveTo(cx-23,by-18);x.lineTo(cx,by-32);x.lineTo(cx+23,by-18);x.fill();
  x.fillStyle='#ffd27a';x.beginPath();x.ellipse(cx,by-38,8,5,0,0,7);x.fill();x.fillStyle='#1a1208';x.beginPath();x.ellipse(cx-3.5,by-38.5,2,1.3,0,0,7);x.ellipse(cx+3.5,by-38.5,2,1.3,0,0,7);x.fill();F(cx-.5,by-33,1,3,'#ffd27a')}
 {const [cx,cy]=SIDEPTS[3],by=cy-6;x.fillStyle='#120814';x.beginPath();x.ellipse(cx,by+4,34,7,0,0,7);x.fill();F(cx-10,by-36,20,40,'#3a2a3a');F(cx-10,by-36,4,40,'#4e3a4c');x.fillStyle='#2a1a2a';x.beginPath();x.moveTo(cx-13,by-36);x.lineTo(cx,by-48);x.lineTo(cx+13,by-36);x.fill();
  for(let k=0;k<4;k++)F(cx-6,by-30+k*8,12,5,'#1a0e18');for(let k=0;k<4;k++)for(let b=0;b<5;b++)F(cx-6+b*2.4,by-29+k*8,1.8,4,['#5a2a2a','#2a3a5a','#4a4a2a'][(k+b)%3]);x.fillStyle='rgba(120,60,140,.5)';x.beginPath();x.ellipse(cx,by+4,26,4,0,0,7);x.fill()}
 return c}

// ---- animated parts, drawn each frame in map space ----
function worldLive(top){const t=tick;
 // sea glints and eyes in the dark water
 for(let i=0;i<26;i++){const px=rnd(i*3.3)*WW,py=rnd(i*4.4)*WH;if(onLand(px,py,1.1))continue;g.globalAlpha=.25+.25*Math.sin(t/20+i);R(px+Math.sin(t/40+i)*2,py,3,.5,'#9a70d0')}
 for(let i=0;i<7;i++){const ph=(t+i*173)%520;if(ph>40)continue;const px=rnd(i*8.8+1)*WW,py=rnd(i*6.1+5)*WH;if(onLand(px,py,1.12))continue;g.globalAlpha=ph<6||ph>34?.4:1;R(px,py,1,.8,'#ff3048');R(px+3,py,1,.8,'#ff3048')}
 g.globalAlpha=1;
 // lake bubbles and lava glow
 for(let i=0;i<6;i++){const ph=(t*.5+i*37)%60,px=LAKE[0]-30+rnd(i)*60,py=LAKE[1]-6+rnd(i+2)*14;if(!inLake(px,py))continue;g.globalAlpha=1-ph/60;g.strokeStyle='#7affc8';g.lineWidth=.4;g.beginPath();g.arc(px,py-ph/20,.6+ph/30,0,7);g.stroke()}
 g.globalAlpha=1;
 for(let i=0;i<14;i++){const k=((t*.004+i/14)%1)*(LAVA.length-1),j=Math.floor(k),f=k-j,[ax,ay]=LAVA[j],[bx,by]=LAVA[j+1];R(lerp(ax,bx,f)-.5,lerp(ay,by,f)-.5,1.2,1.2,i%3?'#ffd27a':'#fff2c0')}
 // foundry fires and smoke
 {const [cx,cy]=WN[3],by=cy-6;for(const [d,h] of [[-7.5,34],[5.5,38]]){for(let k=0;k<4;k++){const ph=(t*.4+k*15+d*3)%60;g.globalAlpha=(1-ph/60)*.5;g.fillStyle='#2a2028';g.beginPath();g.arc(cx+d+ph*.25,by-h-ph*.5,1.5+ph/18,0,7);g.fill()}
  g.globalAlpha=.7+.3*Math.sin(t/3+d);R(cx+d-1.5,by-h-2,3,2,'#ff8a2a')}
  g.globalAlpha=.5+.3*Math.sin(t/5);for(const d of [-12,-5,2,9])R(cx+d,by-11,4,5,'#ff7a20');g.globalAlpha=1}
 // lit windows: crypt door, choir rose, bell glow
 {const [cx,cy]=WN[0];g.globalAlpha=.4+.3*Math.sin(t/14);R(cx-2,cy-13,4,1,'#7f9aff');g.globalAlpha=1}
 {const [cx,cy]=WN[4];g.globalAlpha=.5+.3*Math.sin(t/11);g.fillStyle='#ffd27a';g.beginPath();g.arc(cx,cy-18,2.2,0,7);g.fill();g.globalAlpha=1}
 {const [cx,cy]=WN[2];g.globalAlpha=.3+.25*Math.sin(t/9);g.fillStyle='#8affd8';g.beginPath();g.arc(cx,cy-30,5,0,7);g.fill();g.globalAlpha=1}
 // ravens wheeling over the stair and the spire
 const raven=(cx,cy,r,sp,ph)=>{const a=t*sp+ph,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r*.35,fl=Math.sin(t/4+ph)>0;g.fillStyle='#050308';g.beginPath();g.moveTo(px-3,py-(fl?1.5:-.5));g.lineTo(px,py);g.lineTo(px+3,py-(fl?1.5:-.5));g.lineTo(px,py+.8);g.fill()};
 for(let k=0;k<3;k++)raven(WN[1][0],WN[1][1]-70,14+k*4,.02+k*.005,k*2);for(let k=0;k<4;k++)raven(WN[5][0],WN[5][1]-92,18+k*5,.016+k*.004,k*1.6);
 // the spire's eye and its storm
 {const [cx,cy]=WN[5],by=cy-6;const fl=(t%300)<6||((t+40)%470)<4;
  g.globalAlpha=.5+.4*Math.sin(t/7);R(cx-1.5,by-52,3,2,'#ff2a4a');g.globalAlpha=1;
  const sg=g.createRadialGradient(cx,by-96,2,cx,by-96,46);sg.addColorStop(0,`rgba(255,40,80,${fl?.55:.22})`);sg.addColorStop(1,'rgba(255,40,80,0)');g.fillStyle=sg;g.fillRect(cx-50,by-146,100,100);
  if(fl){g.strokeStyle='#ffd0e0';g.lineWidth=.8;g.beginPath();let lx=cx+14,ly=by-120;g.moveTo(lx,ly);for(let k=0;k<5;k++){lx+=(rnd(t+k)-.5)*10;ly+=7;g.lineTo(lx,ly)}g.stroke()}}
 // creeping fog
 for(let i=0;i<16;i++){const px=((rnd(i)*WW+t*(.08+rnd(i+1)*.1))%(WW+80))-40,py=30+rnd(i+3)*(WH-50);g.globalAlpha=.07;g.fillStyle='#b8a0d8';g.beginPath();g.ellipse(px,py,40,6,0,0,7);g.fill()}
 g.globalAlpha=1;
 // shroud over places not yet reached
 WN.forEach(([nx,ny],i)=>{if(i<=top)return;const by=ny-6,h=i==5?100:i==1?64:40;const fg=g.createRadialGradient(nx,by-h/2,4,nx,by-h/2,h*.75);fg.addColorStop(0,'rgba(6,3,10,.82)');fg.addColorStop(1,'rgba(6,3,10,0)');g.fillStyle=fg;g.fillRect(nx-h,by-h*1.3,h*2,h*1.6)});
 SIDEPTS.forEach(([nx,ny],k)=>{const st=STOPS.find(q=>q.sp===SIDEPTS[k]);if(stopOpen(st,top))return;const fg=g.createRadialGradient(nx,ny-16,4,nx,ny-16,46);fg.addColorStop(0,'rgba(6,3,10,.85)');fg.addColorStop(1,'rgba(6,3,10,0)');g.fillStyle=fg;g.fillRect(nx-50,ny-70,100,100)});
 // the road you have walked glows faintly
 for(let i=0;i<Math.min(top,WN.length-1);i++)for(let k=.06;k<.95;k+=.055){const [px,py]=bez(i,k);if(wet(px,py))continue;g.globalAlpha=.55+.25*Math.sin(t/12-k*8);R(px-.8,py-.9,1.6,1,'#e8d4a8')}
 g.globalAlpha=1}

// stops along the road: the six chapters, with bonus trials halfway along three of the roads
const STOPS=[{s:0,i:0},{s:.5,b:6},{s:.75,b:9,sp:SIDEPTS[0]},{s:1,i:1},{s:1.5,b:10,sp:SIDEPTS[1]},{s:2,i:2},{s:2.5,b:7},{s:3,i:3},{s:3.5,b:8},{s:3.75,b:11,sp:SIDEPTS[2]},{s:4,i:4},{s:4.5,b:12,sp:SIDEPTS[3]},{s:5,i:5}];
let wOff=0,wSpur=null,wCamY=0;
const posS=s=>s>=WN.length-1?WN[WN.length-1]:bez(Math.floor(s),s-Math.floor(s));
for(const st of STOPS)if(st.sp&&!st.x){const [ax,ay]=posS(st.s),[bx,by]=st.sp;for(let k=0;k<=1;k+=.04)PATHPTS.push([lerp(ax,bx,k),lerp(ay,by,k)])}
const stopOpen=(st,top)=>st.x?st.x.open(top):st.i!=null?st.i<=top:bonusOpen(st.b,top);
function stopHere(){const i=STOPS.findIndex(st=>CD&&CD.bonus?st.b===CH:st.i===mainOf(CH));return i<0?0:i}
function worldNode(i,top,C){const [x,y]=WN[i],known=i<=top,here=i==C&&!CD.bonus,done=i<top||i<C,sel=STOPS[wSel].i===i;
 R(x-6,y-1.5,12,4,'rgba(0,0,0,.5)');
 if(here){g.globalAlpha=.3+.2*Math.sin(tick/8);g.fillStyle='#7ff6ff';g.beginPath();g.ellipse(x,y,10,5,0,0,7);g.fill();g.globalAlpha=1}
 g.fillStyle=known?(done?'#c9a046':here?'#2a6a7a':'#5a3a6a'):'#1a1420';g.beginPath();g.ellipse(x,y,6,3.6,0,0,7);g.fill();
 g.fillStyle=known?(done?'#ffe08a':here?'#7ff6ff':'#a07ab8'):'#2a2232';g.beginPath();g.ellipse(x,y-.8,4.6,2.6,0,0,7);g.fill();
 if(done)txt('✦',x,y+1,'#5a3a10','center',4,FPIX,null);
 if(!known){R(x-3.5,y-4,7,.8,'#6a6070');R(x-3.5,y+.5,7,.8,'#6a6070');R(x-1.5,y-3,3,2.5,'#8a8090');g.strokeStyle='#8a8090';g.lineWidth=.5;g.beginPath();g.arc(x,y-3.2,1,Math.PI,0);g.stroke()}
 if(sel)selMark(x,y);txt(CHAPTERS[i].num,x,y+9,known?'#e8dcc4':'#5a5068','center',3.5)}
function selMark(x,y){const b=Math.sin(tick/6);g.strokeStyle='#fff7ea';g.lineWidth=.6;for(const s of [-1,1]){g.beginPath();g.moveTo(x+s*(9+b),y-3);g.lineTo(x+s*(11+b),y);g.lineTo(x+s*(9+b),y+3);g.stroke()}}
function bonusNode(st,k,top){const [x,y]=st.sp||posS(st.s),open=stopOpen(st,top),done=CX.bonus.includes(st.b),here=CD.bonus&&CH==st.b,t=tick;
 // a portal hanging beside the road
 const px=x,py=y-16;if(st.sp){sideNode(x,y,open,done,here,st,t);return}if(open){g.globalAlpha=.25+.15*Math.sin(t/9);glow(px,py,16,done?'#ffd27a':'#c070ff',.8);g.globalAlpha=1}
 g.strokeStyle=open?(done?'#e8c87a':'#c070ff'):'#3a3048';g.lineWidth=1.2;g.beginPath();g.ellipse(px,py,5,8,0,0,7);g.stroke();
 g.fillStyle=open?'rgba(40,10,60,.85)':'rgba(10,8,14,.9)';g.beginPath();g.ellipse(px,py,4,7,0,0,7);g.fill();
 if(open)for(let i=0;i<5;i++){const a=t/14+i*1.257;R(px+Math.cos(a)*3-.4,py+Math.sin(a)*5.5-.4,.8,.8,done?'#ffe08a':'#e8b8ff')}
 R(px-.4,py+8,.8,6,'#3a3048');
 g.fillStyle=open?(done?'#c9a046':'#6a2a8a'):'#1a1420';g.beginPath();g.moveTo(x,y-4);g.lineTo(x+4.5,y);g.lineTo(x,y+4);g.lineTo(x-4.5,y);g.fill();
 g.fillStyle=open?(done?'#ffe08a':'#d890ff'):'#2a2232';g.beginPath();g.moveTo(x,y-2.6);g.lineTo(x+3,y);g.lineTo(x,y+2.6);g.lineTo(x-3,y);g.fill();
 if(here){g.globalAlpha=.3+.2*Math.sin(t/8);g.fillStyle='#d890ff';g.beginPath();g.ellipse(x,y,9,5,0,0,7);g.fill();g.globalAlpha=1}
 if(STOPS[wSel]===st)selMark(x,y);txt('BONUS',x,y+9,open?'#d8b0f0':'#5a5068','center',3.2)}

function sideNode(x,y,open,done,here,st,t){R(x-6,y-1.5,12,4,'rgba(0,0,0,.5)');
 if(here){g.globalAlpha=.3+.2*Math.sin(t/8);g.fillStyle='#7ff6ff';g.beginPath();g.ellipse(x,y,10,5,0,0,7);g.fill();g.globalAlpha=1}
 g.fillStyle=open?(done?'#c9a046':'#2a6a6a'):'#1a1420';g.beginPath();g.ellipse(x,y,6,3.6,0,0,7);g.fill();g.fillStyle=open?(done?'#ffe08a':'#7affe0'):'#2a2232';g.beginPath();g.ellipse(x,y-.8,4.6,2.6,0,0,7);g.fill();
 // a pennant marks each region
 R(x+5,y-14,.8,13,'#3a3048');g.fillStyle=open?(done?'#ffd27a':'#4affd0'):'#3a3048';g.beginPath();g.moveTo(x+5.8,y-14);g.lineTo(x+12+Math.sin(t/8)*1,y-11.5);g.lineTo(x+5.8,y-9);g.fill();
 if(!open){R(x-3.5,y-4,7,.8,'#6a6070');R(x-1.5,y-3,3,2.5,'#8a8090')}
 if(STOPS[wSel]===st)selMark(x,y);txt('REGION',x,y+9,open?'#a8f0e0':'#5a5068','center',3.2)}
function drawWorldMap(){if(!worldPaint)worldPaint=paintWorldMap();
 const top=topNow(),C=curMain();
 const T=STOPS[wSel];let moving=false;const ox=(()=>{const [a]=posS(wPos);return a})();
 if(wSpur&&wSpur!==T){wOff=Math.max(0,wOff-(wSpur.x?.022:.045));moving=true;if(!wOff)wSpur=null}
 else{const d=T.s-wPos;if(Math.abs(d)>.002){wPos+=Math.sign(d)*Math.min(Math.abs(d),Math.max(.03,Math.abs(d)*.09));moving=true}else{wPos=T.s;if(T.sp&&wOff<1){if(!wOff&&T.x)sfx('swoop');wSpur=T;wOff=Math.min(1,wOff+(T.x?.022:.045));moving=true}}}
 let [hx,hy]=posS(wPos),lift=0;if(wSpur){const e=wSpur.x?ease(wOff):wOff;hx=lerp(hx,wSpur.sp[0],e);hy=lerp(hy,wSpur.sp[1],e);if(wSpur.x)lift=Math.sin(Math.PI*wOff)*Math.min(34,8+Math.hypot(wSpur.sp[0]-posS(wPos)[0],wSpur.sp[1]-posS(wPos)[1])*.25)}
 if(moving){const dx=hx-(drawWorldMap.lx??hx);if(Math.abs(dx)>.05)wFace=Math.sign(dx)}drawWorldMap.lx=hx;
 const tc=clamp(hx-(VW-PW*WPK)/2,0,WW-VW),tcy=clamp(hy-VH*.48,0,WH-VH);wCam=mapT<3?tc:lerp(wCam,tc,.1);wCamY=mapT<3?tcy:lerp(wCamY,tcy,.1);mapT++;
 WZM=lerp(WZM,WZOOM?1:0,.12);if(Math.abs(WZM-(WZOOM?1:0))<.002)WZM=WZOOM?1:0;
 g.save();if(WZM>0){const s=lerp(1,Math.min(VW/WW,(VH-34)/WH),WZM),cx0=wCam+VW/2,cy0=wCamY+VH*.48;g.translate(VW/2,lerp(VH*.48,(VH-34)/2+2,WZM));g.scale(s,s);g.translate(-lerp(cx0,WW/2,WZM),-lerp(cy0,WH/2,WZM))}else g.translate(-Math.round(wCam*4)/4,-Math.round(wCamY*4)/4);
 g.drawImage(worldPaint,0,0,WW,WH);worldLive(top);
 for(let i=0;i<WN.length;i++)worldNode(i,top,C);STOPS.forEach((st,k)=>{if(st.x)isleNode(st,k,top);else if(st.b!=null)bonusNode(st,k,top)});
 if(lift>.5){g.globalAlpha=.35*(1-lift/60);g.fillStyle='#000';g.beginPath();g.ellipse(hx,hy+1,5-lift/14,1.6,0,0,7);g.fill();g.globalAlpha=1;const fl=Math.sin(tick/3),wy=hy-lift-8;g.fillStyle='rgba(216,200,255,.85)';for(const s of [-1,1]){g.beginPath();g.moveTo(hx,wy);g.quadraticCurveTo(hx+s*6,wy-4-fl*3,hx+s*10,wy-1-fl*4);g.quadraticCurveTo(hx+s*6,wy+1,hx,wy+2);g.fill()}glow(hx,wy,10,'#c070ff',.35);if(tick%3==0)parts&&0}drawSpr(HSPR,moving&&lift<.5?'run':lift>.5?'fall':'idle',moving?(tick>>2)%8:(tick>>4)%4,hx,hy-lift-1+Math.sin(tick/12)*.3,wFace,{sx:.62,sy:.62});
 g.restore();
 const hg=g.createLinearGradient(0,0,0,30);hg.addColorStop(0,'rgba(5,3,9,.95)');hg.addColorStop(1,'rgba(5,3,9,0)');g.fillStyle=hg;g.fillRect(0,0,VW,30);
 if(wCam>4)txt('◀',6,92,'rgba(232,220,196,.6)','center',5);if(wCam<WW-VW-4)txt('▶',VW-6,92,'rgba(232,220,196,.6)','center',5);if(wCamY>4)txt('▲',VW/2,34,'rgba(232,220,196,.5)','center',5);if(wCamY<WH-VH-4)txt('▼',VW/2,136,'rgba(232,220,196,.5)','center',5);
 const st=STOPS[wSel],open=stopOpen(st,top),PY=144;
 const pg=g.createLinearGradient(0,PY-10,0,VH);pg.addColorStop(0,'rgba(5,3,9,0)');pg.addColorStop(.35,'rgba(5,3,9,.88)');pg.addColorStop(1,'rgba(5,3,9,.95)');g.fillStyle=pg;g.fillRect(0,PY-10,VW,VH-PY+10);
 let title,line2,line3,here;
 if(st.x){const X=st.x;here=X.here();title=open?X.kind+'  ·  '+X.title:X.kind+'  ·  ? ? ?';line2=!open?(X.lockMsg||'SHROUDED'):(here?'YOU ARE HERE':X.status());line3=open?X.sub:''}
 else if(st.b!=null){const c=CHAPTERS[st.b],done=CX.bonus.includes(st.b);here=CD.bonus&&CH==st.b;
  const kind=c.side?'REGION':'BONUS TRIAL';title=open?kind+'  ·  '+c.title:kind+'  ·  ? ? ?';
  line2=!open?'SHROUDED  —  FINISH CHAPTER '+CHAPTERS[c.req-1].num+' TO OPEN IT':(here?'YOU ARE HERE':done?'CLEARED':'NOT YET CLEARED')+'   ·   REWARD: '+c.reward;line3=open?c.sub:''}
 else{const c=CHAPTERS[st.i],ba=(c.arenas||[]).find(a=>a.boss);here=st.i==C&&!CD.bonus;
  title='CHAPTER '+c.num+'  ·  '+(open?c.title:'? ? ?');
  if(!open)line2='SHROUDED  —  THE ROAD THERE IS NOT YET WALKED';
  else{const gd=ba?(st.i==C&&!CD.bonus?(arenas.find(a=>a.boss)?.state=='done'):st.i<top):null;line2=(here?'YOU ARE HERE':st.i<C||st.i<top?'CLEARED':'REACHED')+(ba?'   ·   GUARDIAN: '+ba.card[0]+(gd?'  (FALLEN)':'  (WAITING)'):'')}
  line3=open?c.sub:''}
 serif(title,VW/2,PY+5,7.5,open?'#fff7ea':'#8a8098');txt(line2,VW/2,PY+14,here?'#7ff6ff':open?'#e8c87a':'#7a7088','center',4);if(line3)serif(line3,VW/2,PY+23,6,'#c9b9b0','center',true);
 if(wMsgT>0){wMsgT--;txt(wMsg,VW/2,PY-6,'#ff9aa8','center',4)}
 const act=!open?'':here?'RETURN':wConfirm?'PRESS AGAIN TO TRAVEL'+(st.b!=null||st.x?'':'  ·  THIS CHAPTER RESTARTS'):'TRAVEL HERE';
 txt((padOn?'L1 R1 TABS   ▲▼ PLACES   △ ZOOM   □ HIDE LIST   ✕ ':'Q E TABS   ↑↓ PLACES   E ZOOM   X HIDE LIST   SPACE ')+act+(padOn?'   ○ RESUME':'   ESC RESUME'),VW/2,VH-1.5,wConfirm?'#ffd27a':'#7a7088','center',3.5)}

// zoomed out (△) the whole map fits on screen; □ opens a list of every place you can travel to, so you can jump
// straight to one instead of walking the road. Pick one and press ✕ again on the map to travel.
let WZOOM=false,WZM=0,WPAN=true,WPK=1,WPS=0;
// the places panel: always open on the right of the world map (□ tucks it away to a small tab and back).
// It is split into MAIN ROAD, SIDE AREAS and BONUS TRIALS. Scrolling it moves your selection at once, and your
// character runs there on the map while you keep scrolling; ✕ travels whenever you like, no waiting.
function destName(st){if(st.x)return st.x.title;if(st.b!=null)return CHAPTERS[st.b].title;const c=CHAPTERS[st.i];return c.num+'  ·  '+c.title}
function placesList(top){const sec=[['MAIN ROAD',q=>q.st.x||q.st.b==null],['SIDE AREAS',q=>q.st.b!=null&&CHAPTERS[q.st.b].side],['BONUS TRIALS',q=>q.st.b!=null&&!CHAPTERS[q.st.b].side]];
 const all=STOPS.map((st,i)=>({st,i})).filter(q=>stopOpen(q.st,top)),rows=[];
 for(const [name,f] of sec){const L=all.filter(f);if(!L.length)continue;rows.push({head:name});for(const q of L)rows.push(q)}return rows}
const PW=108;
function placesStep(k,top){const rows=placesList(top),items=rows.filter(r=>!r.head);if(!items.length)return false;
 if(!(k.uP||k.dP))return false;let j=items.findIndex(r=>r.i==wSel);if(j<0)j=0;else j=(j+(k.dP?1:items.length-1))%items.length;
 wSel=items[j].i;wConfirm=0;sfx('menu');return true}
function placesDraw(top){WPK=lerp(WPK,WPAN?1:0,.18);const rows=placesList(top),x0=VW-PW*WPK,Y0=34,H=98;
 // the collapsed tab
 if(WPK<.98){const a=1-WPK;g.globalAlpha=a;R(VW-14,Y0+20,14,44,'rgba(12,8,18,.88)');R(VW-14,Y0+20,1,44,'#ffd27a');g.save();g.translate(VW-6,Y0+42);g.rotate(-Math.PI/2);txt((padOn?'□ ':'X ')+'PLACES',0,1.2,'#ffd27a','center',3.2);g.restore();g.globalAlpha=1}
 if(WPK<.02)return;g.save();g.globalAlpha=Math.min(1,WPK*1.4);
 R(x0,Y0,PW,H,'rgba(12,8,18,.9)');R(x0,Y0,1,H,'#ffd27a');serif('PLACES',x0+PW/2,Y0+8,6.5,'#fff7ea');txt(padOn?'□ HIDE':'X HIDE',x0+PW-4,Y0+7,'#6a5a78','right',2.8);
 const LH=7.4,view=Math.floor((H-14)/LH),si=rows.findIndex(r=>r.i==wSel);let first=Math.max(0,Math.min(si-Math.floor(view/2),rows.length-view));WPS=lerp(WPS,first,.25);if(Math.abs(WPS-first)<.02)WPS=first;
 g.save();g.beginPath();g.rect(x0,Y0+12,PW,H-14);g.clip();
 rows.forEach((r,k)=>{const y=Y0+19+(k-WPS)*LH;if(y<Y0+8||y>Y0+H+4)return;
  if(r.head){txt(r.head,x0+5,y,r.head=='MAIN ROAD'?'#7ff6ff':r.head=='SIDE AREAS'?'#8ad8a0':'#c9a0ff','left',2.9);R(x0+5,y+1.4,PW-10,.4,'rgba(232,220,196,.15)');return}
  const st=r.st,on=r.i==wSel,here=st.x?st.x.here():st.b!=null?(CD.bonus&&CH==st.b):(st.i==curMain()&&!CD.bonus),done=st.b!=null&&CX.bonus.includes(st.b);
  if(on){R(x0+3,y-5,PW-6,6.8,'rgba(255,210,122,.16)');R(x0+3,y-5,1,6.8,'#ffd27a')}
  let nm=destName(st);if(nm.length>24)nm=nm.slice(0,23)+'…';txt(nm,x0+8,y,on?'#fff7ea':'#c8bcd8','left',3.1);
  if(here)txt('●',x0+PW-6,y,'#7ff6ff','right',3);else if(done)txt('✦',x0+PW-6,y,'#ffd27a','right',3.2)});
 g.restore();
 if(WPS>0)txt('▲',x0+PW/2,Y0+14,'#8a7a98','center',2.6);if(WPS+view<rows.length)txt('▼',x0+PW/2,Y0+H-1,'#8a7a98','center',2.6);
 g.restore()}
{const _dw=drawWorldMap;drawWorldMap=function(){_dw();placesDraw(topNow())}}


function worldInput(k,top){if(wTravel)return;
 if(k.veilP){WZOOM=!WZOOM;sfx('menu');return}if(k.atkP){WPAN=!WPAN;sfx('card');return}if(WPAN&&placesStep(k,top))return;
 if(k.lP||k.rP){const dir=k.rP?1:-1;let n=wSel+dir;while(n>=0&&n<STOPS.length&&STOPS[n].x&&!stopOpen(STOPS[n],top))n+=dir;if(n<0||n>=STOPS.length)return;if(!stopOpen(STOPS[n],top)){wMsg='THE CURSE HIDES THAT ROAD';wMsgT=90;sfx('deny');return}wSel=n;wConfirm=0;sfx('menu');return}
 if(k.okP||k.jumpP){const st=STOPS[wSel];if(!stopOpen(st,top))return;
  if(st.x){const X=st.x;if(X.here()){closeMap();return}if(!wConfirm){wConfirm=1;sfx('menu');return}wTravel=true;saveSeen();sfx('select');state='trans';X.go();setTimeout(()=>{wTravel=false},1500);return}const here=st.b!=null?(CD.bonus&&CH==st.b):(st.i==curMain()&&!CD.bonus);
  if(here){closeMap();return}if(!wConfirm){wConfirm=1;sfx('menu');return}
  wTravel=true;saveSeen();sfx('select');const i=st.b!=null?st.b:st.i;state='trans';startChapter(i,false);setTimeout(()=>{wTravel=false},1500)}}
