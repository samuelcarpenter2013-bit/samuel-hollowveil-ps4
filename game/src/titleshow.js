// ===== a small, calm showpiece beside the main menu for every item except PLAY =====
// Each one fades and drifts in when its item is highlighted, and moves slowly; all drawn in code.
const SHOWT={id:null,t:0};
function showBack(cx,cy,col){glow(cx,cy,58,col,.18)}
// LEVEL EDITOR: a blueprint where tiles settle into place one by one, then a little hero walks across
function showEditor(cx,cy){const t=tick;showBack(cx,cy,'#3a7aff');
 const W=92,H=60,X=cx-W/2,Y=cy-H/2;R(X,Y,W,H,'#0c1a34');R(X,Y,W,1,'#5a8acc');R(X,Y+H-1,W,1,'#5a8acc');
 g.globalAlpha=.18;for(let x=0;x<=W;x+=6)R(X+x,Y,.5,H,'#8ab8ff');for(let y=0;y<=H;y+=6)R(X,Y+y,W,.5,'#8ab8ff');g.globalAlpha=1;
 const L=[[0,8],[1,8],[2,8],[3,8],[4,7],[5,7],[6,7],[8,6],[9,6],[11,8],[12,8],[13,8],[14,8],[13,5],[14,5]],cyc=520,ph=t%cyc,n=Math.min(L.length,Math.floor(ph/18));
 for(let i=0;i<n;i++){const [gx,gy]=L[i],dropK=Math.min(1,(ph-i*18)/12),y=Y+2+gy*6-(1-dropK)*8;g.globalAlpha=Math.min(1,dropK*1.5);R(X+2+gx*6,y,6,6,'#4a6aa8');R(X+2+gx*6,y,6,1,'#9ac0ff');g.globalAlpha=1}
 // the pencil hovering where the next tile goes
 if(n<L.length){const [gx,gy]=L[n],px=X+5+gx*6,py=Y+gy*6-6+Math.sin(t/12)*1.2;g.save();g.translate(px,py);g.rotate(.6);R(-1,-9,2,8,'#ffd27a');R(-1,-1,2,2,'#e8c8a0');R(-.4,1,.8,1,'#333');R(-1,-10,2,1.4,'#ff8a9a');g.restore()}
 else{const k=(ph-L.length*18)/(cyc-L.length*18),hx=X+4+k*84,gx=Math.floor((hx-X-2)/6);const top=L.filter(q=>q[0]==gx).map(q=>q[1]).sort((a,b)=>b-a)[0];
  if(top!=null){const hy=Y+2+top*6;R(hx-1.5,hy-5,3,5,'#7ff6ff');R(hx-.5,hy-4,1,1,'#0c1a34')}}
 // two tools drifting beside it
 const b1=Math.sin(t/50)*2,b2=Math.cos(t/55)*2;
 g.save();g.translate(X-6,cy-14+b1);g.rotate(-.5);R(-.7,-2,1.4,10,'#8a6a40');R(-3.5,-4,7,3,'#9a9aa8');g.restore();
 g.save();g.translate(X+W+7,cy+10+b2);g.rotate(.4);R(-.6,-1,1.2,9,'#8a6a40');R(-1.6,-5,3.2,4,'#e8e0d0');R(-1.6,-6,3.2,1.4,'#c070ff');g.restore();
 txt('BUILD  ·  TEST  ·  PLAY',cx,Y+H+9,'#8ab8ff','center',3.4)}
// HOME ISLAND: the island floating over still water, the lighthouse turning, glimmer drifting up
function showHome(cx,cy){const t=tick,bob=Math.sin(t/60)*1.5;showBack(cx,cy,'#ffb050');
 for(let k=0;k<3;k++){g.strokeStyle=`rgba(255,200,140,${.15-k*.04})`;g.lineWidth=.5;g.beginPath();g.ellipse(cx,cy+26,34+k*8+Math.sin(t/40+k)*1.5,5+k*2,0,0,7);g.stroke()}
 g.save();g.translate(0,bob);
 g.fillStyle='#1a1410';g.beginPath();g.moveTo(cx-36,cy+12);g.quadraticCurveTo(cx,cy+40,cx+36,cy+12);g.fill();
 g.fillStyle='#3e6a34';g.beginPath();g.ellipse(cx,cy+12,37,7,0,0,7);g.fill();R(cx-37,cy+12,74,1,'#5a8a4a');
 // cottage
 R(cx-24,cy+1,16,11,'#6a5040');g.fillStyle='#7a3a2a';g.beginPath();g.moveTo(cx-27,cy+1);g.lineTo(cx-16,cy-7);g.lineTo(cx-5,cy+1);g.fill();R(cx-19,cy+4,4,4,'#ffcf7a');glow(cx-17,cy+6,7,'#ffb050',.5);
 R(cx-11,cy-7,3,6,'#5a4a40');for(let i=0;i<3;i++){const k=((t/120+i/3)%1);g.globalAlpha=.3*(1-k);g.fillStyle='#d8d0c8';g.beginPath();g.arc(cx-9.5+Math.sin(k*5+i)*2,cy-9-k*18,1.4+k*2.5,0,7);g.fill()}g.globalAlpha=1;
 // lighthouse and its slow beam
 const lx=cx+18;R(lx-4,cy-16,8,28,'#e8e0d0');R(lx-4,cy-10,8,3,'#c84a4a');R(lx-4,cy-2,8,3,'#c84a4a');R(lx-5,cy-20,10,4,'#ffe8a0');R(lx-5,cy-21,10,1,'#3a3a44');glow(lx,cy-18,12,'#ffe8a0',.6);
 const a=Math.sin(t/90);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.12;g.fillStyle='#fff0c0';g.beginPath();g.moveTo(lx,cy-18);g.lineTo(lx+a*60,cy-30);g.lineTo(lx+a*60,cy-8);g.fill();g.restore();
 // palm and the three market lanterns
 g.strokeStyle='#6a4a30';g.lineWidth=1.2;g.beginPath();g.moveTo(cx+3,cy+11);g.quadraticCurveTo(cx,cy,cx+4,cy-8);g.stroke();
 for(const an of [-2.6,-2,-1.2,-.5]){g.strokeStyle='#3a8a4a';g.lineWidth=1;g.beginPath();g.moveTo(cx+4,cy-8);g.quadraticCurveTo(cx+4+Math.cos(an)*5,cy-10+Math.sin(an)*4,cx+4+Math.cos(an)*9,cy-6+Math.sin(an)*6);g.stroke()}
 ['#5fd8a0','#ff8a3a','#c9a0ff'].forEach((c,i)=>{const x=cx-4+i*5,y=cy+8+Math.sin(t/30+i)*.4;R(x-.8,y,1.6,2,c);glow(x,y+1,4,c,.4)});
 g.restore();
 for(let i=0;i<5;i++){const k=((t/200+i/5)%1),x=cx-28+i*14+Math.sin(t/40+i)*3,y=cy+4-k*44;g.globalAlpha=Math.sin(k*3.14)*.8;txt('✦',x,y,'#ffd27a','center',3.6);g.globalAlpha=1}
 txt('REST  ·  TRADE  ·  YOUR BAG',cx,cy+46,'#ffd27a','center',3.4)}
// EXTRAS: an old chest that opens slowly and lets a few treasures float up
function showExtras(cx,cy){const t=tick;showBack(cx,cy,'#c9a046');const ph=(t%360)/360,open=ph<.15?ph/.15:ph<.85?1:1-(ph-.85)/.15,lid=ease(Math.max(0,open));
 const X=cx-18,Y=cy+6;glow(cx,Y,30*lid,'#ffd27a',.45*lid);
 R(X,Y,36,18,'#6a4426');R(X,Y,36,2,'#8a5a34');R(X,Y+8,36,1.4,'#c9a046');R(X+16,Y+5,4,6,'#c9a046');R(X+17.2,Y+7,1.6,2,'#2a1a10');
 g.save();g.translate(X,Y);g.rotate(-lid*.9);g.fillStyle='#7a5030';g.beginPath();g.moveTo(0,0);g.lineTo(36,0);g.lineTo(36,-6);g.quadraticCurveTo(18,-12,0,-6);g.fill();R(0,-1.4,36,1.4,'#c9a046');g.restore();
 const things=[['mask','#ff5a6a'],['shard','#7ff6ff'],['scroll','#e8dcc4'],['star','#ffd27a']];
 things.forEach(([k,c],i)=>{const kk=Math.max(0,Math.min(1,(lid-.2-i*.08)*1.6)),x=cx-15+i*10+Math.sin(t/40+i)*1.5,y=Y-2-kk*(20+i%2*8)+Math.sin(t/30+i)*1;if(kk<=0)return;g.globalAlpha=kk;glow(x,y,7,c,.35);
  if(k=='mask'){g.fillStyle=c;g.beginPath();g.moveTo(x,y+3);g.bezierCurveTo(x-4,y,x-2.5,y-3.5,x,y-1.5);g.bezierCurveTo(x+2.5,y-3.5,x+4,y,x,y+3);g.fill()}
  else if(k=='shard'){g.fillStyle=c;g.beginPath();g.moveTo(x,y-4);g.lineTo(x+2,y);g.lineTo(x,y+4);g.lineTo(x-2,y);g.fill()}
  else if(k=='scroll'){R(x-3,y-2,6,4,c);R(x-3.6,y-2.4,1.2,4.8,'#a08060');R(x+2.4,y-2.4,1.2,4.8,'#a08060')}
  else txt('✦',x,y+1.5,c,'center',4.4);g.globalAlpha=1});
 txt('TRIALS  ·  SIDE AREAS  ·  SECRETS',cx,cy+36,'#e8c87a','center',3.4)}
// CONTROLS: a controller whose buttons light up one at a time, each with what it does
function showControls(cx,cy){const t=tick;showBack(cx,cy,'#5aa8ff');const pad=padOn,step=Math.floor(t/70);
 if(pad){const P=[['✕','JUMP',14,-1,'#8ab8ff'],['□','STRIKE',8,-1,'#ff8ad8'],['△','WEAR THE VEIL',11,-4,'#7af0c0'],['○','POSSESS',17,-4,'#ff8a8a'],['L2','POWER WHEEL',-16,-16,'#ffd27a'],['R2','DASH  ·  YOUR BAG',16,-16,'#ffd27a'],['R1','BOLT',16,-12,'#c9a0ff'],['L1','MEND',-16,-12,'#c9a0ff']],cur=P[step%P.length];
  g.fillStyle='#1c1a26';g.beginPath();g.moveTo(cx-24,cy-8);g.quadraticCurveTo(cx,cy-12,cx+24,cy-8);g.quadraticCurveTo(cx+34,cy-6,cx+32,cy+14);g.quadraticCurveTo(cx+30,cy+22,cx+22,cy+16);g.lineTo(cx-22,cy+16);g.quadraticCurveTo(cx-30,cy+22,cx-32,cy+14);g.quadraticCurveTo(cx-34,cy-6,cx-24,cy-8);g.fill();
  R(cx-24,cy-8,48,1,'#3a3850');R(cx-20,cy-14,8,4,'#2a2836');R(cx+12,cy-14,8,4,'#2a2836');
  R(cx-19,cy-3,2.4,7,'#3a3850');R(cx-21.3,cy-.7,7,2.4,'#3a3850');for(const [dx,dy] of [[-6,10],[6,10]]){g.fillStyle='#2a2836';g.beginPath();g.arc(cx+dx,cy+dy,3.4,0,7);g.fill()}
  P.forEach(([s,_,dx,dy,c])=>{if(s.length>1){const on=cur[0]==s;R(cx+dx-4,cy+dy+2,8,3,on?c:'#3a3850');return}const on=cur[0]==s;if(on)glow(cx+dx,cy+dy+4,6,c,.8);g.fillStyle=on?c:'#3a3850';g.beginPath();g.arc(cx+dx,cy+dy+4,1.8,0,7);g.fill()});
  const a=Math.min(1,(t%70)/12,(70-t%70)/12);g.globalAlpha=a;txt(cur[0],cx,cy+28,cur[4],'center',5);txt(cur[1],cx,cy+35,'#e8dcc4','center',3.6);g.globalAlpha=1}
 else{const K=[['SPACE','JUMP'],['X','STRIKE'],['SHIFT','DASH'],['E','WEAR THE VEIL'],['TAB','POWER WHEEL'],['TAB + SHIFT','YOUR BAG']],cur=K[step%K.length];
  for(let r=0;r<3;r++)for(let c=0;c<9;c++){const x=cx-38+c*8.6+r*2,y=cy-10+r*8;R(x,y,7,6,'#2a2836');R(x,y,7,1,'#3a3850')}R(cx-22,cy+14,44,6,'#2a2836');
  const a=Math.min(1,(t%70)/12,(70-t%70)/12);glow(cx,cy,20,'#5aa8ff',.3*a);g.globalAlpha=a;txt(cur[0],cx,cy+30,'#8ab8ff','center',5);txt(cur[1],cx,cy+37,'#e8dcc4','center',3.6);g.globalAlpha=1}}
// SETTINGS: two slow gears, a few sliders easing back and forth, a speaker breathing out sound
function showSettings(cx,cy){const t=tick;showBack(cx,cy,'#8a8aa8');
 const gear=(x,y,r,n,rot,c)=>{g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=c;for(let i=0;i<n;i++){g.save();g.rotate(i*6.283/n);g.fillRect(-1.6,-r-2.6,3.2,3.4);g.restore()}g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle='#0b0812';g.beginPath();g.arc(0,0,r*.38,0,7);g.fill();g.restore()};
 gear(cx-16,cy-12,11,10,t/120,'#6a6a80');gear(cx+2,cy-2,7,7,-t/77+.2,'#8a8aa0');
 for(let i=0;i<3;i++){const y=cy+16+i*7,k=.5+.4*Math.sin(t/(70+i*20)+i*2);R(cx-30,y,44,1,'#3a3850');R(cx-30,y,44*k,1,['#ffd27a','#7ff6ff','#c9a0ff'][i]);g.fillStyle='#e8dcc4';g.beginPath();g.arc(cx-30+44*k,y+.5,1.8,0,7);g.fill()}
 const sx=cx+24,sy=cy-14;R(sx-4,sy-2,3,5,'#a8a8c0');g.fillStyle='#a8a8c0';g.beginPath();g.moveTo(sx-1,sy-2);g.lineTo(sx+3,sy-5);g.lineTo(sx+3,sy+6);g.lineTo(sx-1,sy+3);g.fill();
 for(let i=0;i<3;i++){const k=((t/90+i/3)%1);g.strokeStyle=`rgba(200,200,230,${.6*(1-k)})`;g.lineWidth=.7;g.beginPath();g.arc(sx+4,sy+.5,3+k*10,-.8,.8);g.stroke()}
 txt('SOUND  ·  SCREEN  ·  BUTTONS',cx,cy+44,'#b8b8d0','center',3.4)}
// CHANGE VERSION: the three versions as cards, fanned out, each taking its turn at the front
function showVersion(cx,cy){const t=tick;showBack(cx,cy,'#c070ff');const V=[['CLASSIC','#9fb4ff','THE ORIGINAL'],['INFINITE','#ffd27a','THIS ONE'],['REMASTERED','#ff8a9a','v1.3']],front=Math.floor(t/150)%3;
 const order=[0,1,2].sort((a,b)=>(a==front)-(b==front));
 for(const i of order){const off=i-1,on=i==front,k=on?Math.min(1,(t%150)/30):0,ang=off*.28*(1-k*.6),x=cx+off*24*(1-k*.5),y=cy+2-k*6;
  g.save();g.translate(x,y);g.rotate(ang);const w=34,h=48;R(-w/2-1,-h/2-1,w+2,h+2,on?V[i][1]:'#2a2236');R(-w/2,-h/2,w,h,'#140e1c');
  R(-w/2+3,-h/2+3,w-6,24,mix(V[i][1],'#000000',.7));for(let s=0;s<4;s++)R(-w/2+5+s*7,-h/2+14-(s%2)*4,4,13+(s%2)*4,mix(V[i][1],'#000000',.5));
  g.fillStyle=mix(V[i][1],'#ffffff',.3);g.beginPath();g.arc(w/2-8,-h/2+8,3,0,7);g.fill();
  txt(V[i][0],0,h/2-12,on?'#fff7ea':'#8a7a98','center',3.3);txt(V[i][2],0,h/2-6,V[i][1],'center',2.8);g.restore()}
 txt('THREE TALES IN ONE',cx,cy+42,'#c9a0ff','center',3.4)}
const SHOWS={arcade:(x,y)=>drawArcadeShow(x,y,1),edit:showEditor,home:showHome,extras:showExtras,ctrl:showControls,set:showSettings,version:showVersion};
{const _dt=drawTitleScreen;drawTitleScreen=function(){_dt();if(state!='title'||(sub!='main'&&sub!='extras'))return;const it=menuItems()[menuSel];const id=it&&it[1];
 if(id!=SHOWT.id){SHOWT.id=id;SHOWT.t=0}SHOWT.t++;const fn=SHOWS[id];if(!fn||(sub=='extras'&&id!='arcade'))return;
 const a=ease(Math.min(1,SHOWT.t/24));g.save();g.globalAlpha=a*.35;R(200,22,120,112,'rgba(4,2,8,1)');g.globalAlpha=a;g.translate(0,(1-a)*6);
 try{fn(258,74)}catch(e){console.error(e)}g.restore()}}
