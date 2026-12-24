// ===== THE FAR ISLES: every extra has its own island on the world map =====
// South of the old kingdom the sea goes on, and each extra is an island in it: Infinite Arcade's endless tower,
// the Boss Rush colosseum, the Survival fort, the Level Builder's workshop, the six lands of the Wilds and, once
// it is open, the pale shore Beyond the Door. They join the road as stops (ferry lines run out to them), you walk
// to them with left/right like any other stop, and travel there with ✕ twice.
const ISLE_Y=[372,404];
const ISLES=[
 {k:'home',kind:'HOME',title:'HOME ISLAND',sub:'Merchants, a warm hearth, and things for your bag',col:'#ffd27a',
  open:()=>true,here:()=>CD&&CD.mode=='home',status:()=>{try{cxHome();return '✦ '+CX.glim+' GLIMMER'}catch(e){return ''}},go:()=>homeStart()},
 {k:'arcade',kind:'ENDLESS',title:'INFINITE ARCADE',sub:'The land goes on for as long as you do',col:'#7ff6ff',
  open:()=>true,here:()=>CD&&CD.mode=='arcade',status:()=>bestOf('arcade')?'BEST SCORE '+bestOf('arcade'):'NO RUN YET',go:()=>arcStart()},
 {k:'rush',kind:'TRIAL',title:'BOSS RUSH',sub:'Every guardian, one after another',col:'#ff6a7a',
  open:()=>true,here:()=>CD&&CD.mode=='rush',status:()=>bestOf('rush')?'BEST TIME '+bestOf('rush')+'S':'NO RUN YET',go:()=>startMode('rush')},
 {k:'surv',kind:'TRIAL',title:'ENDLESS SURVIVAL',sub:'How long can you hold the line?',col:'#ffb347',
  open:()=>true,here:()=>CD&&CD.mode=='surv',status:()=>bestOf('surv')?'BEST '+bestOf('surv')+' WAVES':'NO RUN YET',go:()=>startMode('surv')},
 {k:'builder',kind:'WORKSHOP',title:'LEVEL BUILDER',sub:'Paint a level, then play it',col:'#ffd27a',
  open:()=>true,here:()=>CD&&CD.edit,status:()=>'MAKE YOUR OWN LEVELS',go:()=>{if(typeof openEditor=='function')openEditor()}},
 ...WILDS_DEF.map((w,i)=>({k:'wild'+i,wild:i,kind:'THE WILDS',title:w[0],sub:w[1],col:['#ff8a3a','#5fd8c8','#d8b060','#e8e0d0','#e8f4ff','#b070ff'][i],b:WILDS0+i,
  open:()=>true,here:()=>CD&&CD.bonus&&CH==WILDS0+i,status:()=>CX.bonus.includes(WILDS0+i)?'CLEARED':'NOT YET CLEARED',go:()=>startChapter(WILDS0+i,false)})),
 {k:'beyond',kind:'BEYOND THE DOOR',title:'THE PALE SHORE',sub:'Three chapters, after the end',col:'#e8f0ff',
  open:()=>beyondOpen(),here:()=>CD&&CD.post,status:()=>CX.ended2?'THE TALE IS WHOLE':'THE LAST STORY',lockMsg:'SHROUDED  —  FINISH THE STORY TO OPEN IT',go:()=>{CX.beyond=true;saveX();startChapter(POST0,false)}}];
// scattered around the old kingdom, out in the sea: no road reaches them, you fly there from the nearest point
const ISLE_AT={home:[22,290],arcade:[62,58],rush:[318,46],surv:[604,36],builder:[206,300],wild0:[86,352],wild1:[128,398],wild2:[296,372],wild3:[478,302],wild4:[574,372],wild5:[408,414],beyond:[540,424]};
ISLES.forEach((I,i)=>{[I.x,I.y]=ISLE_AT[I.k];
 let best=0,bd=1e9;for(let s=0;s<=WN.length-1;s+=.01){const [px,py]=posS(s),d=Math.hypot(px-I.x,py-I.y);if(d<bd){bd=d;best=s}}
 // only the Home Island is a stop on the road; the others are scenery now (their modes are in the title menu's EXTRAS)
 if(I.k!='home')return;const st={s:Math.min(WN.length-1-.001,best+.0007*i+.0003),sp:[I.x,I.y-6],x:I};STOPS.push(st)});
STOPS.sort((a,b)=>a.s-b.s);
// ---- painting the islands, once, into the map ----
function isleLand(x,I,dy=0){const r=I.rx||24;x.beginPath();for(const [ox,oy,a,b] of [[0,0,r,r*.42],[-r*.5,r*.08,r*.55,r*.36],[r*.55,-r*.04,r*.5,r*.34],[r*.1,-r*.18,r*.5,r*.3]]){x.moveTo(I.x+ox+a,I.y+oy+dy);x.ellipse(I.x+ox,I.y+oy+dy,a,b,0,0,7)}}
function paintIsle(x,I){const cx=I.x,cy=I.y,F=(px,py,w,h,c)=>{x.fillStyle=c;x.fillRect(px,py,w,h)};
 const top={home:'#2e4a2a',arcade:'#1c2a3a',rush:'#3a2026',surv:'#3a2a1c',builder:'#2e2a22',beyond:'#4a5262'}[I.k]||['#3a3434','#1c3a38','#3a3424','#3a3a40','#3e4656','#241a36'][I.wild];
 // a soft reflection in the sea, the cliff, then the top
 x.save();x.globalAlpha=.18;x.fillStyle=I.col;x.beginPath();x.ellipse(cx,cy+12,30,6,0,0,7);x.fill();x.restore();
 isleLand(x,I,8);x.fillStyle='#06040a';x.fill();isleLand(x,I,5);x.fillStyle=mix(top,'#000000',.55);x.fill();
 x.save();isleLand(x,I,5);x.clip();for(let i=0;i<40;i++)F(cx-28+rnd(i*3.3+cx)*56,cy+rnd(i*5.1+cy)*10,.5,1+rnd(i)*3,mix(top,'#000000',.75));x.restore();
 isleLand(x,I);x.fillStyle=top;x.fill();isleLand(x,I,.8);x.strokeStyle='rgba(255,255,255,.08)';x.lineWidth=.6;x.stroke();
 x.save();isleLand(x,I);x.clip();for(let i=0;i<26;i++){const px=cx-26+rnd(i*7.7+cy)*52,py=cy-8+rnd(i*2.3+cx)*14;F(px,py,1,.6,mix(top,'#ffffff',.12))}x.restore();
 const L=(x0,y0,x1,y1,c,w=.6)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke()};
 switch(I.k){
 case 'arcade':{// an endless tower: rings narrowing upward, a stair winding round, neon at the crown
  for(let k=0;k<7;k++){const w=14-k*1.6,y=cy-2-k*4.2;F(cx-w/2,y-4,w,4.2,k%2?'#22344a':'#1a2a3c');F(cx-w/2,y-4,w,.6,'#3a5a7a');F(cx-w/2+1,y-2.6,1,1.2,'#7ff6ff')}
  for(let k=0;k<12;k++){const a=k*.9,y=cy-2-k*2.4,w=14-k*.8;F(cx+Math.cos(a)*w/2-.6,y,1.2,.8,'#9ab8d8')}
  x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(127,246,255,.5)';x.beginPath();x.ellipse(cx,cy-33,6,2,0,0,7);x.fill();x.fillStyle='rgba(255,74,160,.35)';x.beginPath();x.ellipse(cx,cy-36,4,1.4,0,0,7);x.fill();x.restore();
  F(cx-.5,cy-40,1,5,'#7ff6ff');break}
 case 'rush':{// a colosseum ringed with six guardians' banners
  x.fillStyle='#5a3a3a';x.beginPath();x.ellipse(cx,cy-3,15,7,0,0,7);x.fill();x.fillStyle='#2a1418';x.beginPath();x.ellipse(cx,cy-3,10,4.5,0,0,7);x.fill();
  for(let k=0;k<10;k++){const a=Math.PI+k*Math.PI/9,ax=cx+Math.cos(a)*13,ay=cy-3+Math.sin(a)*6;F(ax-.6,ay-1,1.2,2,'#140a0c')}
  F(cx-15,cy-5,30,1,'#7a5050');
  ['#ffd27a','#ff8a3a','#ff4a5e','#5fd8c8','#e8e8ff','#8a4aff'].forEach((c,k)=>{const a=Math.PI*1.08+k*.17*Math.PI,bx=cx+Math.cos(a)*17,by=cy-3+Math.sin(a)*8;F(bx,by-9,.6,9,'#2a1a1a');F(bx+.6,by-9,3,2.4,c)});break}
 case 'surv':{// a walled fort with braziers on its towers
  F(cx-13,cy-9,26,9,'#4a3a2a');for(let k=0;k<7;k++)F(cx-13+k*4,cy-11,2.4,2,'#4a3a2a');F(cx-15,cy-14,5,14,'#5a4630');F(cx+10,cy-14,5,14,'#5a4630');F(cx-2.5,cy-6,5,6,'#140c08');
  for(const bx of [cx-12.5,cx+12.5]){F(bx-1,cy-16,2,2,'#2a1a10');x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,140,60,.55)';x.beginPath();x.arc(bx,cy-17.5,2.4,0,7);x.fill();x.restore();F(bx-.5,cy-18.5,1,1.6,'#ffd27a')}break}
 case 'builder':{// a workshop under scaffolding, a crane and a stack of fresh blocks
  F(cx-8,cy-10,14,10,'#4a3e2c');F(cx-9,cy-12,16,2,'#6a5a3c');F(cx-3,cy-6,3,6,'#1a140c');
  for(let k=0;k<4;k++){L(cx+8+k*3,cy,cx+8+k*3,cy-14,'#a08860');}for(let k=0;k<4;k++)L(cx+8,cy-k*3.5,cx+17,cy-k*3.5,'#a08860');L(cx+8,cy,cx+17,cy-14,'#806848');
  L(cx-12,cy,cx-12,cy-20,'#c8a060',.9);L(cx-12,cy-20,cx+4,cy-20,'#c8a060',.9);L(cx+2,cy-20,cx+2,cy-15,'#c8c0b0',.4);F(cx+.5,cy-15,3,3,'#7a6a9a');
  F(cx-20,cy-4,4,4,'#5a5a7a');F(cx-16,cy-4,4,4,'#7a5a3a');F(cx-18,cy-8,4,4,'#3a6a5a');break}
 case 'home':{// a cottage with a red roof, a little lighthouse and a palm
  F(cx-14,cy-8,12,8,'#6a5040');x.fillStyle='#7a3a2a';x.beginPath();x.moveTo(cx-16,cy-8);x.lineTo(cx-8,cy-14);x.lineTo(cx,cy-8);x.fill();F(cx-10,cy-5,3,3,'#ffcf7a');
  F(cx+6,cy-18,5,18,'#e8e0d0');F(cx+6,cy-14,5,2,'#c84a4a');F(cx+6,cy-8,5,2,'#c84a4a');F(cx+5,cy-21,7,3,'#ffe8a0');
  x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,232,160,.5)';x.beginPath();x.arc(cx+8.5,cy-19.5,5,0,7);x.fill();x.restore();
  L(cx+15,cy,cx+17,cy-9,'#6a4a30',1);for(const a of [-2.6,-2,-1.3,-.6])L(cx+17,cy-9,cx+17+Math.cos(a)*6,cy-9+Math.sin(a)*4+2,'#3a8a4a',.9);break}
 case 'beyond':{// the pale shore and its small, plain door
  F(cx-20,cy-1,40,2,'#c8d0e0');for(let k=0;k<5;k++)F(cx-18+k*8,cy-3,4,.6,'rgba(255,255,255,.3)');
  F(cx-4,cy-13,8,12,'#120820');F(cx-4,cy-13,8,1,'#d8c8ff');x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,240,200,.45)';x.beginPath();x.ellipse(cx,cy-6,7,9,0,0,7);x.fill();x.restore();F(cx+1.5,cy-7,1,1,'#fff0c8');break}
 default:{const w=I.wild;
  if(w==0){// the ashen fields: dead trees, ash and embers
   for(let k=0;k<4;k++){const tx=cx-14+k*9,th=7+((k*5)%4);L(tx,cy,tx,cy-th,'#1a1414',.9);L(tx,cy-th+2,tx+3,cy-th-1,'#1a1414',.6);L(tx,cy-th+3,tx-2,cy-th,'#1a1414',.5)}
   x.save();x.globalCompositeOperation='lighter';for(let k=0;k<10;k++){x.fillStyle='rgba(255,120,40,.7)';x.fillRect(cx-18+rnd(k*3)*36,cy-12+rnd(k*7)*12,.8,.8)}x.restore()}
  else if(w==1){// the glass marsh: a still mirror pool and reeds
   x.fillStyle='#3a8a88';x.beginPath();x.ellipse(cx+2,cy-1,13,4,0,0,7);x.fill();x.fillStyle='rgba(255,255,255,.35)';x.fillRect(cx-4,cy-2,8,.6);
   for(let k=0;k<9;k++){const rx=cx-20+k*5;L(rx,cy+1,rx+.5,cy-6-(k%3)*2,'#5a8a5a',.6);F(rx-.3,cy-7-(k%3)*2,1,2,'#6a4a2a')}}
  else if(w==2){// the bell gardens: old bells full of flowers
   for(let k=0;k<3;k++){const bx=cx-12+k*12,by=cy-2;x.fillStyle='#8a6a2a';x.beginPath();x.moveTo(bx-4,by);x.quadraticCurveTo(bx-4,by-8,bx,by-8);x.quadraticCurveTo(bx+4,by-8,bx+4,by);x.fill();x.fillStyle='#5fb8a0';x.fillRect(bx-4,by-1,8,1);
    for(let f=0;f<3;f++)F(bx-2+f*2,by-9-(f%2),1.2,1.2,['#ff8aa8','#fff0b0','#c8a0ff'][f])}}
  else if(w==3){// the bone steps: a pale stair climbing to a candle
   for(let k=0;k<6;k++)F(cx-14+k*4,cy-2-k*2.4,5,2.4,k%2?'#e8e0d0':'#d0c8b8');F(cx+9.5,cy-18,1,3,'#e8dcc0');F(cx+9.7,cy-19.2,.6,1,'#ffd27a');
   for(let k=0;k<3;k++)F(cx-16+k*3,cy-1,2,1.4,'#e8e0d0')}
  else if(w==4){// the white descent: a snowy peak
   x.fillStyle='#8a9ab0';x.beginPath();x.moveTo(cx-18,cy);x.lineTo(cx-2,cy-20);x.lineTo(cx+14,cy);x.fill();x.fillStyle='#f4f8ff';x.beginPath();x.moveTo(cx-7,cy-11);x.lineTo(cx-2,cy-20);x.lineTo(cx+3,cy-11);x.lineTo(cx,cy-12.5);x.lineTo(cx-3,cy-10.5);x.fill();
   for(let k=0;k<6;k++)F(cx-20+rnd(k*9)*40,cy-2+rnd(k)*3,1.2,.8,'#ffffff')}
  else{// the starless stacks: bookshelves standing in the dark
   for(let k=0;k<4;k++){const sx=cx-16+k*8,sh=10+(k%2)*5;F(sx,cy-sh,6,sh,'#2a1a3a');for(let r=0;r<sh/3-1;r++)for(let b=0;b<3;b++)F(sx+.8+b*1.7,cy-sh+1+r*3,1.2,2.2,['#7a2a3a','#2a4a6a','#6a5a2a'][(k+r+b)%3])}}}}}
{const _pw=paintWorldMap;paintWorldMap=function(){const c=_pw(),x=c.getContext('2d');x.save();x.setTransform(2,0,0,2,0,0);
 // a few wave lines and the name of the sea
 for(let i=0;i<160;i++){const px=rnd(i*2.7+3)*WW,py=330+rnd(i*4.9)*(WH-335);x.fillStyle=`rgba(110,70,160,${.05+rnd(i)*.1})`;x.fillRect(px,py,3+rnd(i+2)*5,.5)}
 // a ring of ripples round each island, so they read as out at sea
 for(const I of ISLES){for(let k=0;k<3;k++){x.strokeStyle=`rgba(150,110,210,${.16-k*.045})`;x.lineWidth=.6;x.beginPath();x.ellipse(I.x,I.y+4,32+k*7,9+k*2.5,0,0,7);x.stroke()}}
 for(const I of ISLES)paintIsle(x,I);x.restore();return c}}
// ---- live parts: names, locks, where you are ----
function isleNode(st,k,top){const I=st.x,open=I.open(top),here=I.here(),t=tick,x=I.x,y=I.y;
 if(!open){const fg=g.createRadialGradient(x,y-8,4,x,y-8,34);fg.addColorStop(0,'rgba(6,3,10,.92)');fg.addColorStop(1,'rgba(6,3,10,0)');g.fillStyle=fg;g.fillRect(x-40,y-44,80,70);
  R(x-3.5,y-10,7,.8,'#6a6070');R(x-1.5,y-9,3,2.5,'#8a8090')}
 else{g.globalAlpha=.25+.12*Math.sin(t/14+k);glow(x,y-10,18,I.col,.6);g.globalAlpha=1}
 if(here){g.globalAlpha=.3+.2*Math.sin(t/8);g.fillStyle=I.col;g.beginPath();g.ellipse(x,y-6,12,5,0,0,7);g.fill();g.globalAlpha=1}
 if(I.wild!=null&&CX.bonus.includes(I.b))txt('✦',x+18,y-12,'#ffd27a','center',4);
 if(STOPS[wSel]===st)selMark(x,y-6);
 txt(open?I.title:'? ? ?',x,y+16,open?mix(I.col,'#ffffff',.4):'#5a5068','center',3.2)}
