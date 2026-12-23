// ---------------- falling platforms, power gates, freezing water, and the watching Eye ----------------
let FALLS=[],PGATE=new Map(),CRYS=[],ICE=new Map(),EYES=[],gateHintT=0;
const GATEINFO={v:{form:'ember',hint:'THORNS  ·  ONLY FIRE CLEARS THEM  —  EMBER BRAND'},G:{form:'grave',hint:'A WALL OF GRIEF  ·  ONLY SOULS BREAK IT  —  GRAVE BLADE'},D:{form:'storm',hint:'A SEALED DOOR  ·  CHARGE ITS CRYSTAL WITH LIGHTNING  —  STORMCALLER'}};
const tk=(x,y)=>x+','+y;
function setupPuzzles(){FALLS=[];PGATE=new Map();CRYS=[];ICE=new Map();EYES=(CD.watch||[]).map(z=>({...z,alarm:{},beam:0,look:0}));const redo=[];
 for(let y=0;y<MH;y++){let run=-1;for(let x=0;x<=MW;x++){const c=x<MW?map[y][x]:'';
  if(c=='F'){if(run<0)run=x;map[y][x]='=';redo.push([x,y])}else if(run>=0){FALLS.push({y,x0:run,x1:x-1,st:'idle',t:0,dy:0,vy:0});run=-1}
  if(c=='v'||c=='G'||c=='D'){PGATE.set(tk(x,y),{x,y,type:c,t:0});map[y][x]='x';redo.push([x,y])}
  if(c=='Z'){CRYS.push({x:x*T+8,y:y*T+8,on:false});map[y][x]='.'}}}
 for(const [x,y] of redo)rebuildTile(x,y)}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);setupPuzzles()}}

// ---- breaking gates ----
function gateAt(tx,ty){return PGATE.get(tk(tx,ty))}
function hitGate(G,form){if(G.t)return;const info=GATEINFO[G.type];
 if(form!==info.form){if(!gateHintT){say(info.hint,170);sfx('deny');gateHintT=120}return}
 if(G.type=='D')return;G.t=1;sfx(G.type=='v'?'flare':'parry')}
function openDoors(){for(const G of PGATE.values())if(G.type=='D'&&!G.t)G.t=1;sfx('open');addShake(8);say('THE DOOR GRINDS OPEN',100)}
function gatesTick(){if(gateHintT)gateHintT--;
 for(const G of [...PGATE.values()]){if(!G.t)continue;G.t++;
  if(G.t==7)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const N=gateAt(G.x+dx,G.y+dy);if(N&&N.type==G.type&&!N.t)N.t=1}
  if(G.t%4==0)burst(G.x*T+8,G.y*T+8,G.type=='v'?'#ff8a3a':G.type=='G'?'#8affc8':'#b8a8ff',4,1.2,18,G.type=='v'?-.03:0,true);
  if(G.t>=24){map[G.y][G.x]='.';rebuildTile(G.x,G.y);PGATE.delete(tk(G.x,G.y))}}
 // projectiles against gates, crystals and water
 for(const s of shots){if(!s.me||s.dead)continue;const tx=Math.floor((s.x+(s.vx||0))/T),ty=Math.floor(s.y/T),G=gateAt(tx,ty);
  if(G){hitGate(G,s.k=='fire'?'ember':s.k=='soul'||s.k=='crescent'?'grave':s.k=='lance'?'storm':'none');if(G.type!='D'||s.k!='lance')s.dead=true}
  if(s.k=='lance')for(const c of CRYS)if(!c.on&&Math.abs(c.x-s.x)<12&&Math.abs(c.y-s.y)<14)chargeCrystal(c);
  if(s.k=='ice'){const tx2=Math.floor(s.x/T);for(let dy=0;dy<5;dy++){const ty2=ty+dy;if(tileAt(tx2,ty2)=='~'&&tileAt(tx2,ty2-1)!='~'){freeze(tx2,ty2);break}if(solidT(tx2,ty2))break}}}
 // melting ice
 for(const [k,I] of [...ICE]){if(--I.t<=0){map[I.y][I.x]='~';rebuildTile(I.x,I.y);ICE.delete(k);burst(I.x*T+8,I.y*T+4,'#bff4ff',4,1,14,0,true)}}}
function chargeCrystal(c){c.on=true;burst(c.x,c.y,'#d8c8ff',24,2.4,30,0,true);sfx('bolt');if(CRYS.every(q=>q.on))openDoors()}
function freeze(tx,ty){for(let d=-1;d<=1;d++){const x=tx+d;if(tileAt(x,ty)!='~'||tileAt(x,ty-1)=='~')continue;map[ty][x]='x';rebuildTile(x,ty);ICE.set(tk(x,ty),{x,y:ty,t:600})}}
// strikes count too: Ember burns, Grave breaks, Storm charges, Frost freezes what it touches
{const _ds=doSwing;doSwing=function(p){_ds(p);const f=p.face,F=CX.form,x0=Math.floor((p.x+f*17-18)/T),x1=Math.floor((p.x+f*17+18)/T),y0=Math.floor((p.y-14)/T),y1=Math.floor((p.y+12)/T);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const G=gateAt(tx,ty);if(G)hitGate(G,F)}
 if(F=='storm')for(const c of CRYS)if(!c.on&&Math.abs(c.x-(p.x+f*17))<22&&Math.abs(c.y-p.y)<20)chargeCrystal(c);
 if(F=='frost')for(let tx=x0;tx<=x1;tx++)for(let ty=y1;ty<=y1+3;ty++)if(tileAt(tx,ty)=='~'&&tileAt(tx,ty-1)!='~')freeze(tx,ty)}}

// ---- falling platforms: two seconds after you land, they go ----
function partyBodies(){return MP()?living().map(bodyOf):[host||me]}
function fallsTick(){const B=partyBodies();
 for(const f of FALLS){const over=b=>b.x+b.hw>f.x0*T&&b.x-b.hw<(f.x1+1)*T;
  if(f.st=='idle'){if(B.some(b=>over(b)&&Math.abs(b.y+b.hh-f.y*T)<2.5&&(b.vy||0)>=0)){f.st='shake';f.t=0;sfx('crumble')}}
  else if(f.st=='shake'){f.t++;if(f.t%20==0)burst((f.x0+f.x1+1)/2*T,f.y*T+6,'#8a7a70',3,.8,16,.05,false,1.4);
   if(f.t>=120){f.st='fall';f.t=0;f.vy=0;for(let x=f.x0;x<=f.x1;x++){map[f.y][x]='.';rebuildTile(x,f.y)}sfx('crumble');addShake(4)}}
  else if(f.st=='fall'){f.t++;f.vy+=.3;f.dy+=f.vy;if(f.t>45){f.st='gone';f.t=0}}
  else if(f.st=='gone'){f.t++;if(f.t>240&&!B.some(b=>over(b)&&Math.abs(b.y-f.y*T)<T*2)){f.st='idle';f.t=0;f.dy=0;for(let x=f.x0;x<=f.x1;x++){map[f.y][x]='=';rebuildTile(x,f.y)}burst((f.x0+f.x1+1)/2*T,f.y*T+4,'#c9b8a0',10,1,20,0,true)}}}}

// ---- the Eye: undisguised in its gaze, you die ----
function eyesTick(){for(const Z of EYES){if(Z.beam)Z.beam--;const L=MP()?living():[CUR];let watched=null;
 for(const P of L){const isMe=P===CUR,b=isMe?(host||me):bodyOf(P),h=isMe?host:P.host,ex=isMe?exposed:P.exposed;
  const inside=b.x>Z.x0*T&&b.x<(Z.x1+1)*T&&b.y>Z.y0*T&&b.y<(Z.y1+1)*T,ok=h&&h.kind==Z.kind&&!ex;
  if(inside)watched=b;
  if(inside&&!ok&&!MOD.god&&!MOD.fly){const a=(Z.alarm[P.i]||0)+1;Z.alarm[P.i]=a;if(a==1){say('THE EYE HAS SEEN YOU',90);sfx('alert')}
   if(a==34){Z.beam=20;Z.bx=b.x;Z.by=b.y;Z.alarm[P.i]=0;sfx('slamBig');addShake(16);withP(P,()=>{if(host)killFoe(host);me.inv=0;me.hp=0;die()})}}
  else Z.alarm[P.i]=0}
 Z.look=watched?Math.atan2(watched.y-(Z.ey||Z.eye[1]*T+8),watched.x-(Z.ex||Z.eye[0]*T+8)):Math.sin(tick/60)*.8+Math.PI/2;Z.calm=!Object.values(Z.alarm).some(a=>a>0)}}
{const _up=update;update=function(k){_up(k);if(state=='play'&&!deadT){gatesTick();fallsTick();eyesTick()}}}

// ---- drawing ----
function drawPuzzles(){
 for(const f of FALLS){if(f.st=='gone')continue;const sh=f.st=='shake'?(rnd(tick+f.x0)-.5)*Math.min(3,f.t/30):0,Y=f.y*T+f.dy;g.globalAlpha=f.st=='fall'?Math.max(0,1-f.t/45):1;
  for(let x=f.x0;x<=f.x1;x++){const X=x*T+sh;R(X,Y,T,7,'#4a4250');R(X,Y,T,1.5,'#8a8098');R(X,Y+5.5,T,1.5,'#2a2430');R(X+3+(x%2)*6,Y+2,1,4,'#2a2430');if(f.st=='shake'&&f.t>40){R(X+8,Y+1,.8,5,'#1a1420');R(X+5,Y+3,4,.8,'#1a1420')}}
  g.globalAlpha=1}
 for(const G of PGATE.values()){if(map[G.y][G.x]!='x')continue;const X=G.x*T,Y=G.y*T,b=G.t?Math.min(1,G.t/24):0;
  if(G.type=='v'){R(X,Y,T,T,'#1a2a14');for(let i=0;i<4;i++){g.strokeStyle='#3a5a24';g.lineWidth=2;g.beginPath();g.moveTo(X+2+i*4,Y);g.quadraticCurveTo(X+(i%2?14:2),Y+8,X+2+i*4,Y+16);g.stroke()}for(let i=0;i<5;i++)R(X+rnd(G.x*7+i)*14,Y+rnd(G.y*3+i)*14,1.5,1.5,'#c02a3a');
   if(G.t){g.globalAlpha=b;R(X,Y+T*(1-b),T,T*b,'#ff7a20');g.globalAlpha=1;glow(X+8,Y+8,14,'#ff8a3a',.8)}}
  else if(G.type=='G'){g.globalAlpha=.75-b*.6;R(X,Y,T,T,'#123a32');for(let i=0;i<3;i++){const yy=Y+((tick*.4+i*6+G.x*5)%16);R(X+2+i*5,yy,2,3,'#8affc8')}R(X+5,Y+5,1.5,1.5,'#d8fff0');R(X+9,Y+5,1.5,1.5,'#d8fff0');g.globalAlpha=1;glow(X+8,Y+8,10,'#8affc8',.3)}
  else if(G.type=='D'){R(X,Y,T,T,'#2a2832');R(X,Y,T,1,'#5a5868');R(X+7,Y,2,T,'#1a1820');for(const yy of [4,11])R(X+2,Y+yy,12,1,'#4a4858');const on=CRYS.some(c=>c.on);R(X+6,Y+6,4,4,on?'#e8d8ff':'#4a4070');if(!on&&tick%60<30)glow(X+8,Y+8,6,'#8a70d0',.4)}}
 for(const c of CRYS){const y=c.y+Math.sin(tick/14+c.x)*2;glow(c.x,y,c.on?22:12,c.on?'#e8d8ff':'#8a70d0',c.on?.9:.5);g.fillStyle=c.on?'#ffffff':'#b8a8ff';g.beginPath();g.moveTo(c.x,y-7);g.lineTo(c.x+4,y);g.lineTo(c.x,y+7);g.lineTo(c.x-4,y);g.fill();R(c.x-.5,y-5,1,4,'#ffffff');
  if(!c.on&&Math.hypot(me.x-c.x,me.y-c.y)<90)txt('LIGHTNING WAKES IT',c.x,y-12,'#d8c8ff','center',3.4)}
 for(const I of ICE.values()){const X=I.x*T,Y=I.y*T,a=Math.min(1,I.t/60);g.globalAlpha=.85*a+.15;R(X,Y,T,T,'#bfe8ff');R(X,Y,T,2,'#ffffff');R(X+3,Y+5,6,1,'#8ac8f0');if(I.t<120&&tick%10<5)R(X+8,Y+2,1,8,'#5a90c0');g.globalAlpha=1}
 for(const Z of EYES){const x0=Z.x0*T,x1=(Z.x1+1)*T,ex=clamp(me.x,x0+20,x1-20),ey=Math.max(Z.eye[1]*T+8,cam.y+38);Z.ex=ex;Z.ey=ey;const _u=0,al=Object.values(Z.alarm).reduce((a,b)=>Math.max(a,b),0)/34;
  const hz=g.createLinearGradient(0,Z.y0*T,0,(Z.y1+1)*T);hz.addColorStop(0,'rgba(255,210,120,0)');hz.addColorStop(1,al?`rgba(255,60,80,${.12+al*.2})`:'rgba(255,210,120,.08)');g.fillStyle=hz;g.fillRect(x0,Z.y0*T,x1-x0,(Z.y1-Z.y0+1)*T);
  // a cone of sight from the Eye
  g.globalAlpha=.08+al*.15;g.fillStyle=al?'#ff3a5a':'#ffd27a';g.beginPath();g.moveTo(ex,ey);g.arc(ex,ey,220,Z.look-.35,Z.look+.35);g.fill();g.globalAlpha=1;
  glow(ex,ey,30,al?'#ff3a5a':'#ffd27a',.6+al*.4);g.fillStyle='#f4ecd8';g.beginPath();g.ellipse(ex,ey,13,7,0,0,7);g.fill();g.strokeStyle='#8a6a3a';g.lineWidth=1.2;g.stroke();
  const px=ex+Math.cos(Z.look)*6,py=ey+Math.sin(Z.look)*3;g.fillStyle=al?'#c0102a':'#6a3a10';g.beginPath();g.arc(px,py,4.2,0,7);g.fill();g.fillStyle='#0a0408';g.beginPath();g.ellipse(px,py,1.4,3.6,0,0,7);g.fill();R(px-2,py-2.5,1.4,1.4,'#ffffff');
  for(let i=0;i<7;i++){const a=Math.PI+.2+i*.45;R(ex+Math.cos(a)*15-.5,ey+Math.sin(a)*9-2,1,4,'#8a6a3a')}
  if(Z.beam){g.globalAlpha=Z.beam/20;g.strokeStyle='#ff3a5a';g.lineWidth=6*Z.beam/20+1;g.beginPath();g.moveTo(ex,ey);g.lineTo(Z.bx,Z.by);g.stroke();g.strokeStyle='#ffffff';g.lineWidth=1.5;g.stroke();g.globalAlpha=1}
  const kn={a:'SWORDSMAN',d:'HOUND',w:'WISP',b:'ARCHER',e:'SHIELDBEARER',c:'BRUTE'}[Z.kind];if(Math.abs(me.x-x0)<110&&me.x<x0+20)txt('THE EYE SEES THROUGH THE VEIL  ·  WEAR A '+kn+'\'S FACE',x0-4,(Z.y1-2)*T,'#ffd27a','right',3.8)}}
{const _dwo=drawWorldObjects;drawWorldObjects=function(){_dwo();drawPuzzles()}}
// gate hint signs in the world when you come close
{const _dh=drawHints;drawHints=function(){_dh();let n=0;for(const G of PGATE.values()){if(G.t||n)continue;if(Math.hypot(me.x-G.x*T,me.y-G.y*T)<70){const I=GATEINFO[G.type];txt(I.hint,G.x*T+8,G.y*T-20,'#e8dcc4','center',3.6);sigil(I.form,G.x*T+8,G.y*T-32,.6);n=1}}}}

// ---------------- THE MASQUERADE: three crowds, one Eye each ----------------
CHAPTERS.push({num:'◈',title:'THE MASQUERADE',sub:'The Regent\'s procession, where only a borrowed face survives',theme:'choir',music:'library',w:170,h:22,bonus:1,side:1,req:2,reward:'A MASK VESSEL',
 build(m){m.fill(0,0,170,2,'#');m.fill(0,0,2,22,'#');m.fill(168,0,2,22,'#');m.fill(0,18,170,4,'#');m.set(4,17,'S');m.set(8,17,'C');m.set(12,17,'r');
  m.set(18,17,'a');for(const x of [30,36,42,48,54])m.set(x,17,'a');m.fill(38,17,3,1,'#');
  m.set(66,17,'C');m.set(63,17,'r');m.fill(70,2,3,10,'#');m.fill(71,12,2,6,'v');
  m.set(78,17,'d');m.fill(82,2,37,9,'#');for(const x of [88,96,104,112])m.set(x,17,'d');
  m.set(124,17,'C');m.set(130,15,'w');m.fill(132,18,27,2,'.');m.fill(132,20,27,1,'~');for(const [x,y] of [[138,10],[144,8],[150,11],[155,9]])m.set(x,y,'w');
  m.set(162,17,'H');m.set(165,17,'>');for(const [x,y] of [[6,13],[20,12],[64,13],[76,13],[122,13],[160,13]])m.set(x,y,'t')},
 watch:[{x0:24,x1:60,y0:2,y1:17,kind:'a',eye:[42,4]},{x0:82,x1:118,y0:11,y1:17,kind:'d',eye:[100,11]},{x0:132,x1:158,y0:2,y1:21,kind:'w',eye:[145,3]}],
 hints:[[12,14,'A NEW REGION  ·  VEIL (E), THEN POSSESS (Q) A SWORDSMAN TO JOIN THE PROCESSION'],[64,14,'LEAVE YOUR HOST (Q)  ·  THEN BURN THE THORNS'],[120,14,'POSSESS THE WISP  ·  ONLY A WISP CROSSES THE PIT']],
 lore:['THE PROCESSION HAS MARCHED FOR NINE YEARS. NONE OF THEM REMEMBER WHY. THE EYE REMEMBERS FOR THEM.','IT WAS LISSA\'S BIRTHDAY PARADE. HE NEVER LET IT END.'],
 intro:[['raven','A parade that never stops. And an Eye that sees through any Veil.'],['hero','Then I shall not hide. I shall wear one of their faces.']],after:[]});
TOTAL_CHESTS=0;for(const c of CHAPTERS){const mm=buildMap(c);for(const r of mm)for(const ch of r)if(ch=='H')TOTAL_CHESTS++}
SIDEPTS.push([300,292]);WBLOB.push([300,288,60,36],[302,244,36,36]);
STOPS.splice(STOPS.findIndex(s=>s.s==2)+1,0,{s:2.25,b:CHAPTERS.length-1,sp:SIDEPTS[4]});
{const st=STOPS.find(s=>s.sp===SIDEPTS[4]),[ax,ay]=posS(st.s),[bx,by]=st.sp;for(let k=0;k<=1;k+=.04)PATHPTS.push([lerp(ax,bx,k),lerp(ay,by,k)])}
