// ===== THE LAST OF IT: through the door, and the way back =====
// 1. When the Regent falls in the spire, the door is not finished with him: he rises, dashes at his father, seizes
//    him and drags him through the door.
// 2. THROUGH THE DOOR: the last fight, on broken stone falling through the portal, with spirits streaming past.
// 3. THE WAY BACK: the whole journey backwards, at double speed. One short stretch per land, from the spire down to
//    the crypt. Every enemy is one of the game's bad souls: faster and fiercer, but each falls to a single hit.
//    At the end of each land, its guardian kneels, still suffering.
// 4. In the crypt where it began, the father and the son die together, the raven is gone, and the world is freed.
// Everything is drawn in code; nothing extra has to load.
THEMES.portal={stone:'#2a1840',top:'#c070ff',moss:'#6a3aa0',sky:['#05020a','#1a0830','#4a1060'],far:'#1a0a2a',mid:'#120820',accent:'#ff70ff',amb:.3,amc:'#05020a',weather:'ash',liquid:'water',dust:'#e0b0ff',moon:'#ffffff'};
function portalBG(){if(ART.portalBG)return ART.portalBG;const W=WVW*WS,H=WVH*WS,mk=()=>{const [c,x]=cv(W,H);x.scale(W/320,H/180);return [c,x]};
 const [s,sx]=mk();const gr=sx.createRadialGradient(160,80,4,160,80,200);gr.addColorStop(0,'#f0c8ff');gr.addColorStop(.08,'#8a3aff');gr.addColorStop(.3,'#3a0a6a');gr.addColorStop(.7,'#12041e');gr.addColorStop(1,'#030106');sx.fillStyle=gr;sx.fillRect(0,0,320,180);
 for(let i=0;i<16;i++){sx.strokeStyle=`rgba(200,140,255,${.05+.03*(i%3)})`;sx.lineWidth=1+i*.4;sx.beginPath();sx.ellipse(160,80,10+i*14,6+i*8,i*.2,0,7);sx.stroke()}
 const [f,fx]=mk();for(let i=0;i<90;i++){fx.fillStyle=`rgba(255,220,255,${.2+rnd(i)*.6})`;fx.fillRect(rnd(i*3.3)*320,rnd(i*5.1)*180,.7,.7)}
 const [m,mx]=mk();for(let i=0;i<14;i++){const a=i*.45;mx.fillStyle='rgba(30,10,50,.55)';mx.save();mx.translate(160+Math.cos(a)*(90+rnd(i)*60),80+Math.sin(a)*(50+rnd(i)*40));mx.rotate(a);mx.fillRect(-8,-3,16+rnd(i*2)*10,6);mx.restore()}
 return ART.portalBG=[s,f,m]}
{const _bl=bgLayers;bgLayers=function(name){return name=='portal'?portalBG():_bl(name)}}

// ---- the portal arena ----
const PORTAL={num:'∞',title:'THROUGH THE DOOR',sub:'Between every world at once',theme:'portal',music:'final',w:48,h:20,mode:'portal',hints:[],lore:[],intro:[],after:[],
 arenas:[{x0:1,x1:46,top:1,bot:17,gates:[],boss:'corvin',bossAt:[34,16],portal:1,k:'portal',card:['CORVIN','Between the Worlds'],
  intro:[['king','You will not leave me again, Father. Not this time.'],['hero','Corvin, the door is eating you alive.'],['king','Then it can have us both!'],['raven','Vael! Hold on to something. Anything!']],
  outro:[['king','...it is so cold here, Father. It was always so cold.'],['hero','I know. Come home, son. The long way.'],['raven','The door is collapsing behind us. Every land we left is coming apart. Run!']]}],
 build(m){m.fill(1,17,46,3,'#');m.fill(6,13,5,1,'=');m.fill(37,13,5,1,'=');m.fill(19,10,4,1,'=');m.fill(27,10,4,1,'=');m.set(12,11,'M');m.set(35,9,'M');m.set(5,16,'S')}};
CHAPTERS.push(PORTAL);const PORTAL_CH=CHAPTERS.length-1;
// ---- the way back: one short stretch for every land, from the spire down to the crypt ----
const WB_SUFFER={5:null,4:'shepherd',3:'colossus',2:'bell',1:'warden',0:null};
const WB_LINES={5:'THE REGENT\'S GUARD  ·  THEIR POSTS ARE EMPTY NOW',4:'THE SHEPHERD  ·  STILL CALLING A FLOCK THAT IS GONE',3:'THE CROWNFORGED  ·  STILL BURNING IN HIS OWN FURNACE',2:'THE BELL  ·  RINGING FOR NO ONE',1:'THE WARDEN  ·  STILL BOUND BY HER OWN LAW',0:'THE SEALED CRYPT  ·  WHERE IT BEGAN'};
const WAY0=CHAPTERS.length;
for(const w of [5,4,3,2,1,0]){const src=CHAPTERS[w],W=74;
 const ch={num:'←',title:src.title,sub:'The way back',theme:src.theme,music:src.music,w:W,h:ARC_H,mode:'wayback',wb:w,hints:[],lore:[],intro:[],after:[],arenas:[],seed:9100+w*17,
  build(m){const self=this;self.route=arcLay(m,self.seed,3,W,{len:46,lay(m,x,gy,route,ground){ground(x,W,gy);self.suffer=[x+22,gy];
   for(let y=gy-4;y<gy;y++)m.set(x+44,y,'.');m.set(x+42,gy-1,'>');m.fill(x+45,0,W-x-45,ARC_H,'#');route.push([x+22,gy-1],[x+42.5,gy-1])}})}};
 for(let k=0;k<60;k++){const g=buildMap(ch);if(arcSolvable(g.map(r=>r.map(c=>c=='|'?'.':c))))break;ch.seed+=101}
 CHAPTERS.push(ch)}
const WAY_N=6;
// double speed: the world runs two steps for every frame (the second without fresh button presses)
{const _up=update;update=function(k){_up(k);if(CD&&CD.mode=='wayback'&&state=='play'){const k2={};for(const q in k)k2[q]=/P$/.test(q)?false:k[q];_up(k2)}}}
// bad souls: every foe in the way back is one, faster and fiercer, but each falls to one hit
function soulify(f){if(!f)return;f.hp=f.max=1;f.soul=1;f.spawnT=0}
{const _fu=foeUpdate;foeUpdate=function(f){_fu(f);if(f.soul&&foes.includes(f))_fu(f)}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);if(!CD)return;
 if(CD.mode=='wayback'){CS.shard=true;for(const f of foes)soulify(f);const R=CD.route||[],kinds=['a','d','b','w','k','y','c','e'];
  for(let j=0;j<6;j++){const p=R[Math.floor(R.length*(.15+j*.12))];if(p)soulify(spawnFoe(kinds[(j+CD.wb)%kinds.length],p[0]*T+8,(p[1]+(kinds[(j+CD.wb)%kinds.length]=='w'||kinds[(j+CD.wb)%kinds.length]=='y'?-3:0))*T+16))}
  banner=[CD.title,'THE WAY BACK  ·  '+(WAY_N-CD.wb)+' / '+WAY_N,''];bannerT=150;
  const id=WB_SUFFER[CD.wb];CD.sufferB=null;if(id&&BK[id]&&CD.suffer){const k=BK[id],fy=CD.suffer[1]*T;CD.sufferB={id,k,x:CD.suffer[0]*T+8,y:fy-k.hh-.5,hw:k.hw,hh:k.hh,face:-1,hp:1,max:1,st:'idle',at:0,flash:0,phase:2,dead:true,intro:false,vx:0,vy:0,on:true,ghost:.35,walk:0,ground:fy,name:k.name}}}
 if(CD.mode=='portal')CS.shard=true}}
// leaving a land of the way back goes straight to the next, faster than a normal chapter
{const _nc=nextChapter;nextChapter=function(){if(CD&&CD.mode=='wayback'){if(state!='play')return;state='trans';sfx('veil');
  if(CD.wb>0){const nx=WAY0+(5-(CD.wb-1));fade(()=>{loadChapter(nx);state='play';fadeIn()})}else fade(()=>{state='play';finTheEnd()});return}
 _nc()}}
// the souls and the kneeling guardians
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();if(!CD)return;
 if(CD.mode=='wayback'){for(const f of foes)if(f.soul){glow(f.x,f.y,18,'#ff1a3a',.32+.12*Math.sin(tick/6+f.x));if(tick%7==0)parts.push({x:f.x+(rnd(tick+f.x)-.5)*10,y:f.y-4,vx:0,vy:-.6,g:0,t:22,m:22,c:'#2a0a12',s:1.6})}
  const B=CD.sufferB,sx=CD.suffer;if(sx){const x=sx[0]*T+8,fy=sx[1]*T;
   if(B){B.at=tick;glow(x,fy-B.hh,46,'#ff1a3a',.25);try{drawBoss(B)}catch(e){}g.strokeStyle='rgba(120,100,110,.8)';g.lineWidth=.8;for(const d of [-1,1]){g.beginPath();g.moveTo(x+d*B.hw,fy-B.hh);g.lineTo(x+d*(B.hw+22),fy);g.stroke()}
    if(tick%5==0)parts.push({x:x+(rnd(tick)-.5)*B.hw*2,y:fy-B.hh*1.5,vx:0,vy:-.5,g:0,t:30,m:30,c:'#ff5a7a',glow:true,s:1.2})}
   else for(let i=0;i<5;i++){const kx=x-40+i*20;g.globalAlpha=.55;R(kx-3,fy-7,6,7,'#1a0a12');R(kx-2,fy-10,4,4,'#1a0a12');g.globalAlpha=1;glow(kx,fy-6,8,'#ff1a3a',.2)}
   if(me&&Math.abs(me.x-x)<90)plate(WB_LINES[CD.wb],x,fy-(B?B.hh*2+16:30),'#ffb0c0',4)}}
 if(CD.mode=='portal'){// spirits streaming past, and the long fall
  for(let i=0;i<22;i++){const sp=.6+rnd(i)*1.4,x=((rnd(i*7)*900+tick*sp*1.3)%(CD.w*T+120))-60,y=20+rnd(i*3)*230+Math.sin(tick/30+i)*10,a=.18+.18*Math.sin(tick/20+i);
   g.globalAlpha=a;g.fillStyle='#e8d0ff';g.beginPath();g.ellipse(x,y,3,4,0,0,7);g.fill();g.fillRect(x-3,y,6,6);for(let t=1;t<5;t++){g.globalAlpha=a*(1-t/5);g.fillRect(x-t*5*sp,y+1+Math.sin(tick/8+t)*1.5,3,2)}g.globalAlpha=1}
  for(let i=0;i<16;i++){const x=rnd(i*5.7)*CD.w*T,y=((CD.h*T)-(tick*4+rnd(i)*400)%(CD.h*T+60)),a=.12;g.globalAlpha=a;R(x,y,.8,18,'#f0d8ff');g.globalAlpha=1}}}}

// ---- he rises, seizes his father, and drags him through the door ----
function finGrab(a){const b=boss,hx=me.x,fy=me.y+me.hh,hero=partyActors(fy,hx).slice(0,1).map(h=>(h.a=1,h)),h=hero[0],dx=FIN.riftX,dy=FIN.riftY;let bx0=b.x,by0=b.y;
 playCut([
  {d:1,f:C=>{C.cam=[(b.x+hx)/2,fy-30];C.camK=.06;C.hide=true;C.rift=FIN.rift||1.3;C.act=hero}},
  {d:70,f:(C,t,k)=>{C.rift=lerp(1.3,1.9,k);if(t%8==0){shake=Math.max(shake,5);finRumble(.4,.4,100)}finCap(C,'But the door was not finished with him.',t,70)}},
  {d:40,f:(C,t,k)=>{C.cap=null;if(t==0){b.dead=false;b.st='idle';b.ghost=0;sfx('roar');C.flash=10;shake=20;finRumble(1,.8,500);burst(b.x,b.y,'#c070ff',36,3,36,0,true)}b.y=by0-ease(k)*6;glow(b.x,b.y,30,'#c070ff',.6)}},
  {d:16,f:(C,t,k)=>{if(t==0){sfx('dash');bx0=b.x}b.x=lerp(bx0,h.x-(sgn(h.x-bx0)||1)*10,ease(k));b.face=sgn(h.x-bx0)||1;b.st='dash';for(let i=0;i<2;i++)parts.push({x:b.x,y:b.y+(rnd(tick+i)-.5)*20,vx:-b.face*2,vy:0,g:0,t:16,m:16,c:'#8a3aff',glow:true,s:1.6})}},
  {d:26,f:(C,t,k)=>{if(t==0){sfx('slamBig');shake=24;finRumble(1,1,400);C.flash=6}h.pose='hurt';h.x=b.x+b.face*8;h.y=b.y+b.hh-2;finCap(C,'He seized his father,',t,26)}},
  {d:80,f:(C,t,k)=>{const e=ease(k);b.x=lerp(h.x-b.face*8,dx,e);b.y=lerp(by0,dy,e);h.x=b.x+b.face*8;h.y=b.y+b.hh-2;C.cam=[b.x,b.y];C.camK=.1;C.rift=1.9+k*.4;
   if(t%2==0)parts.push({x:b.x,y:b.y+10,vx:0,vy:1.5,g:0,t:20,m:20,c:'#c070ff',glow:true,s:1.8});finCap(C,'and dragged him through the door.',t,80)}},
  {d:22,f:(C,t,k)=>{if(t==0){C.flash=14;sfx('tele');finRumble(1,1,700)}C.cap=null;h.a=1-k;C.dark=k}}],
  ()=>wayPortalStart(),{cleanup:()=>{}})}
finEnding=function(a){finGrab(a)};
function wayPortalStart(){CX.ended=true;CX.beyond=true;saveX();loadChapter(PORTAL_CH);state='play';fadeIn&&fadeIn();const a=arenas[0];CS.met.add(a.k);startArena(a);if(boss){boss.phase=2;boss.hp=boss.max=150;boss.face=sgn(me.x-boss.x)||-1}talk(a.intro,()=>{state='play'})}
{const _fa=finishArena;finishArena=function(a){if(a.portal){arena=null;camB=null;boss=null;a.state='done';wayStart();return}_fa(a)}}
function wayStart(){playCut([
  {d:1,f:C=>{C.hide=false;C.dark=1}},
  {d:80,f:(C,t)=>finCap(C,'The door folded shut behind them, and the worlds began to unravel.',t,80)},
  {d:80,f:(C,t)=>finCap(C,'There was only one way out. Back. All the way back.',t,80)}],
  ()=>{loadChapter(WAY0);state='play';fadeIn&&fadeIn();say('EVERY FOE IS A BAD SOUL  ·  ONE HIT EACH  ·  RUN!',200)},{hide:false})}

// ---- the end: where it began ----
let FEND=0,FENDK=0;
{const _dc=drawCut;drawCut=function(){if(FEND>0){const a=FEND,cx=VW/2,cy=VH/2+18,t=tick;g.globalAlpha=a;
  if(FENDK<4){R(0,0,VW,VH,'#06040a');glow(cx,cy-10,70,'#c8b0ff',.18);
   // the crypt floor, the father and the son lying side by side
   R(cx-90,cy+8,180,2,'#2a2234');const fade2=FENDK>=3?Math.max(0,1-(t%999)/1):1;
   g.globalAlpha=a*(FENDK>=3?.35:1);R(cx-22,cy+2,18,6,'#3a3050');R(cx-26,cy+1,6,6,'#d8c8b8');R(cx-6,cy+4,4,3,'#5a4a78');
   R(cx+4,cy+2,18,6,'#5a2a3a');R(cx+22,cy+1,6,6,'#d8c8b8');R(cx+2,cy+4,4,3,'#7a3a4a');g.globalAlpha=a;
   glow(cx-14,cy+4,20,'#7ff6ff',FENDK>=3?.1:.35);glow(cx+14,cy+4,20,'#ff8a9a',FENDK>=3?.1:.35);
   if(FENDK==2){const k=(t%120)/120;const rx=cx+Math.cos(t/30)*40,ry=cy-40+Math.sin(t/30)*10;glow(rx,ry,16,'#c8b0ff',.55);g.fillStyle='#2a2036';g.beginPath();g.ellipse(rx,ry,4.5,2.6,0,0,7);g.fill();R(rx-9,ry-1+Math.sin(t/4)*2.4,7,1.6,'#2a2036');R(rx+2,ry-1-Math.sin(t/4)*2.4,7,1.6,'#2a2036');R(rx+3,ry-.8,1,1,'#e8d8ff')}
   for(let i=0;i<12;i++){const k=((t/200+i/12)%1);g.globalAlpha=a*.5*(1-k);R(cx-40+i*7,cy-k*60,1,1,'#e8d8ff')}g.globalAlpha=a}
  else{const k=Math.min(1,(FENDK-4)*.5+.5);const gr=g.createLinearGradient(0,0,0,VH);gr.addColorStop(0,mix('#1a1030','#ffcf9a',k*.8));gr.addColorStop(.6,mix('#3a2040','#ffe8c0',k));gr.addColorStop(1,mix('#1a1020','#fff4dc',k));g.fillStyle=gr;g.fillRect(0,0,VW,VH);
   g.fillStyle='rgba(255,250,230,.9)';g.beginPath();g.arc(VW/2,VH*.62,18+k*6,0,7);g.fill();glow(VW/2,VH*.62,80,'#fff0c0',.5);
   const lands=['#4a5a6a','#3a4a5a','#4a6a6a','#6a4a3a','#5a4a6a','#4a3a5a'];lands.forEach((c,i)=>{g.fillStyle=mix(c,'#ffe8c0',k*.35);g.beginPath();g.moveTo(i*VW/6-10,VH);for(let x=0;x<=VW/6+20;x+=6)g.lineTo(i*VW/6-10+x,VH*.72+Math.sin((x+i*40)/18)*6-(i%2)*8);g.lineTo((i+1)*VW/6+10,VH);g.fill()});
   for(let i=0;i<20;i++){const kk=((t/260+i/20)%1);g.globalAlpha=a*(1-kk)*.8;R(rnd(i*3)*VW,VH*.75-kk*90,1.2,1.2,'#fff8e0')}g.globalAlpha=a}
  g.globalAlpha=1}_dc()}}
function finTheEnd(){FEND=0;FENDK=0;try{playSong('ending')}catch(e){}playCut([
  {d:1,f:C=>{C.hide=true;C.act=[];C.dark=1}},
  {d:40,f:(C,t,k)=>{FEND=k;C.dark=1-k}},
  {d:110,f:(C,t)=>finCap(C,'At the place where it began, the father and the son lay down together.',t,110)},
  {d:100,f:(C,t)=>{FENDK=1;finCap(C,'"I am sorry, Father."  "So am I, my boy."',t,100)}},
  {d:110,f:(C,t)=>{FENDK=2;finCap(C,'A raven flew once around them, the way a girl once ran circles round her brother.',t,110)}},
  {d:100,f:(C,t)=>{FENDK=3;finCap(C,'Then the raven was gone, and the last lights of the Archmage\'s family went out.',t,100)}},
  {d:40,f:(C,t,k)=>{C.cap=null;FENDK=3+k;C.flash=t==0?10:C.flash}},
  {d:120,f:(C,t)=>{FENDK=4;finCap(C,'But across every land, the dead lay down to rest, and the living woke to a morning.',t,120)}},
  {d:120,f:(C,t,k)=>{FENDK=4+k;finCap(C,'THE WORLD IS FREE.',t,120)}},
  {d:30,f:(C,t,k)=>{C.cap=null}}],
  ()=>{FEND=0;finishArena({final:1,gates:[],k:'wayend'})},{cleanup:()=>{FEND=0}})}
