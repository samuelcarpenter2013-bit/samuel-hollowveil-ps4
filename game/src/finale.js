// ===== the final battle, told like a film =====
// Everything here is drawn with shapes and glows (no pictures to load), so it costs nothing at start-up.
// Opening: the camera finds death's door in the sky, then the Regent kneeling with his jar.
// Half-way: the door tears wider and a memory plays out. The last blow slows time, the jar falls and breaks.
// After the last words: the Archmage walks into the door, it shuts, and a candle is lit at dawn.
const FIN={rift:0,riftX:0,riftY:0,said:{}};
function finIsFinal(){return boss&&boss.id=='corvin'&&arena&&arena.final==1}
function finRift(x,y,s){if(s<=0)return;const t=tick/60;
 glow(x,y,70*s,'#8a3aff',.55);glow(x,y,34*s,'#ff3a8a',.35);
 g.save();g.translate(x,y);
 for(let i=0;i<10;i++){const a=i*.628+t*.3,L=(38+12*Math.sin(t*1.7+i))*s;g.strokeStyle=`rgba(190,120,255,${.35*s})`;g.lineWidth=1;g.beginPath();g.moveTo(Math.cos(a)*16*s,Math.sin(a)*24*s);
  g.quadraticCurveTo(Math.cos(a+.4)*L*.7,Math.sin(a+.4)*L,Math.cos(a+.2)*L,Math.sin(a+.2)*L*1.3);g.stroke()}
 g.fillStyle=`rgba(216,150,255,${.9*s})`;g.beginPath();g.ellipse(0,0,20*s,32*s,0,0,7);g.fill();
 g.fillStyle='#08020f';g.beginPath();g.ellipse(0,0,17*s,29*s,0,0,7);g.fill();
 for(let i=0;i<14;i++){const a=t*(i%2?1:-1)*.8+i*.45,r=(6+((i*7)%11))*s;R(Math.cos(a)*r*.6-.5,Math.sin(a)*r-.5,1,1,'#e8c8ff')}
 for(let i=0;i<4;i++){const k=((t*.6+i/4)%1),a=k*(1-k)*4;g.globalAlpha=a*.55*s;R(-1+Math.sin(i*2.1+t)*8*s,-20*s+k*40*s,2,3,'#ffffff')}
 g.globalAlpha=1;g.restore()}
function finJar(a){glow(a.x,a.y-3,10,'#bfefff',.7);R(a.x-2.5,a.y-6,5,6,'rgba(190,230,255,.55)');R(a.x-2,a.y-7.5,4,1.5,'#8a7a6a');R(a.x-1,a.y-4,2,2,'#ffffff')}
// the door hangs in the sky over the whole last fight, and grows when he does
{const _dw=drawWorldObjects;drawWorldObjects=function(){if(finIsFinal()&&state!='cut'){const s=boss.dead?1.25:boss.phase==2?1.15:.85;FIN.rift=lerp(FIN.rift||s,s,.03);finRift(FIN.riftX,FIN.riftY,FIN.rift)}_dw()}}
{const _dp=drawParts;drawParts=function(){if(CUT&&CUT.rift>0)finRift(FIN.riftX,FIN.riftY,CUT.rift);_dp()}}
function finCap(C,s,t,d){C.cap={s,a:Math.max(0,Math.min(1,t/14,(d-t)/14))}}
function finRumble(s,w,ms){try{rumble(rumblePad(),s,w,ms)}catch(e){}}

// ---- the opening ----
{const _cb=cutBoss;cutBoss=function(b){if(!(b.id=='corvin'&&arena&&arena.final==1))return _cb(b);
 const x=b.x,y0=b.y,a=arena;FIN.riftX=(a.x0+a.x1)/2*T;FIN.riftY=(a.top+3.5)*T;FIN.said={};const jar={x:x+7*(b.face||-1),y:y0+b.hh-4,draw:finJar};
 return [
  {d:1,f:C=>{C.cam=[FIN.riftX,FIN.riftY+30];C.camK=1;C.hide=false;C.rift=0;C.act=[jar];b.ghost=1}},
  {d:80,f:(C,t,k)=>{C.rift=ease(k)*1.1;if(t==0){sfx('tele');finRumble(.3,.6,500)}if(t%20==0)shake=Math.max(shake,3);finCap(C,'Above the spire, death\'s door hangs open.',t,80)}},
  {d:70,f:(C,t,k)=>{C.camK=.035;C.cam=[lerp(FIN.riftX,x,ease(k)),lerp(FIN.riftY+30,y0,ease(k))];finCap(C,'Beneath it, the Regent keeps his vigil.',t,70);b.ghost=1-k*.8}},
  {d:60,f:(C,t,k)=>{b.ghost=.2*(1-k);C.cap=null;if(t%4==0)parts.push({x:jar.x+(rnd(tick)-.5)*6,y:jar.y-4,vx:0,vy:-.5,g:0,t:30,m:30,c:'#bfefff',glow:true,s:1})}},
  {d:44,f:(C,t,k)=>{b.ghost=0;if(t==4){sfx('roar');C.flash=9;shake=18;finRumble(1,.8,450);burst(x,y0,'#ff3a5a',30,2.6,34,0,true)}C.title={n:'THE LAST GUARDIAN',t:'REGENT CORVIN',s:'The Boy Who Was Told No',a:Math.min(1,t/10)}}},
  {d:40,f:(C,t,k)=>{C.title.a=1-k}},
  {d:10,f:C=>{C.title=null;C.lbT=0}}]}}
// he no longer needs a second name card after the film shows it
{const _c=card;card=function(a,b){if(finIsFinal()&&boss&&boss.phase==1&&a=='REGENT CORVIN')return;_c(a,b)}}

// ---- half-way: the door tears wider, and a memory ----
let FMEM=0;
function finMemory(){if(FMEM<=0)return;const a=FMEM,cx=VW/2,cy=VH/2+8;g.globalAlpha=a;
 R(0,0,VW,VH,'#120a06');const gr=g.createRadialGradient(cx-30,cy-10,4,cx-30,cy-10,140);gr.addColorStop(0,'rgba(255,190,110,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,VW,VH);
 // a bed, a sick girl, her brother holding her hand, a tall figure at the door turning away
 R(cx-70,cy+14,62,5,'#3a2416');R(cx-70,cy+19,3,10,'#3a2416');R(cx-11,cy+19,3,10,'#3a2416');R(cx-68,cy+8,58,6,'#c8b89a');R(cx-66,cy+4,12,6,'#e8dcc4');
 R(cx-62,cy+3,6,5,'#6a4a3a');R(cx-56,cy+7,40,3,'#8a6a5a');
 R(cx-4,cy+5,8,14,'#2a1a12');R(cx-3,cy-2,6,7,'#2a1a12');R(cx-8,cy+9,6,2,'#2a1a12');
 R(cx+58,cy-26,26,56,'rgba(255,220,160,.12)');R(cx+64,cy-18,9,40,'#1a100a');R(cx+65,cy-26,7,9,'#1a100a');R(cx+62,cy-10,13,30,'#1a100a');R(cx+73,cy-6,2,34,'#5a4a3a');
 glow(cx-78,cy+6,18+Math.sin(tick/7)*2,'#ffb060',.8);R(cx-79,cy+6,2,8,'#efe6d8');
 g.globalAlpha=1}
{const _dc=drawCut;drawCut=function(){finMemory();_dc()}}
{const _pc=bossPhaseCheck;bossPhaseCheck=function(){const was=boss&&boss.phase;_pc();
 if(!(was==1&&boss.phase==2&&finIsFinal()&&state=='story'))return;const sc=script,th=storyThen,b=boss;
 playCut([
  {d:1,f:C=>{C.cam=[FIN.riftX,FIN.riftY+40];C.camK=.06;C.hide=false;C.rift=FIN.rift||.9;C.act=[]}},
  {d:60,f:(C,t,k)=>{C.rift=lerp(.9,1.5,ease(k));if(t%6==0){shake=Math.max(shake,6);finRumble(.6,.6,120)}if(t==0)sfx('slamBig');finCap(C,'The door tears wider.',t,60)}},
  {d:16,f:(C,t,k)=>{C.cap=null;FMEM=k;C.flash=t==0?10:C.flash}},
  {d:90,f:(C,t)=>finCap(C,'Three hundred winters ago, a girl named Wren lay dying.',t,90)},
  {d:90,f:(C,t)=>finCap(C,'Her brother begged the Archmage to open the Veil for her.',t,90)},
  {d:90,f:(C,t)=>finCap(C,'Vael said no. The dead must stay where they fall.',t,90)},
  {d:80,f:(C,t)=>finCap(C,'Corvin never forgave the word.',t,80)},
  {d:18,f:(C,t,k)=>{C.cap=null;FMEM=1-k;if(t==0){C.flash=10;sfx('roar');finRumble(1,1,500)}}},
  {d:30,f:(C,t,k)=>{C.cam=[b.x,b.y];C.camK=.12;C.rift=lerp(1.5,1.15,k)}}],
  ()=>{FMEM=0;FIN.rift=1.15;talk(sc,th)},{hide:false,cleanup:()=>{FMEM=0}})}}

// ---- what he says while you fight ----
{const _bu=bossUpdate;bossUpdate=function(b){
 if(b.id=='corvin'&&arena&&arena.final==1){const f=b.hp/b.max,L=FIN.said;
  if(!b.dead&&!b.intro){if(f<.82&&!L.a){L.a=1;say('CORVIN: You taught me the Veil, Father. Look what I made of it.',200)}
   else if(f<.3&&!L.b){L.b=1;say('CORVIN: She is RIGHT THERE. Why can\'t you hear her?',200)}
   else if(f<.12&&!L.c){L.c=1;say('CORVIN: Not again... please, not again...',200)}}
  // the end of the fight: take over before the usual last words
  if(b.dead&&b.at==89&&!b.fin){b.fin=1;b.at=90;const a=arena;_bu(b);finDeath(b,a);return}}
 _bu(b)}}
{const _bd=bossDefeat;bossDefeat=function(){_bd();if(finIsFinal()){hitStop(70);finRumble(1,1,900);sfx('slamBig')}}}
function finDeath(b,a){const jar={x:b.x+6*(b.face||-1),y:b.y+b.hh-14,vy:0,draw:finJar},rv=raven(b.x+160,b.y-90);
 playCut([
  {d:1,f:C=>{C.cam=[b.x,b.y];C.camK=.06;C.hide=false;C.rift=FIN.rift||1.2;C.act=[jar,rv]}},
  {d:40,f:(C,t,k)=>{jar.vy+=.2;jar.y=Math.min(b.y+b.hh-2,jar.y+jar.vy);if(jar.y>=b.y+b.hh-2&&!jar.br){jar.br=1;sfx('clang');C.flash=6;burst(jar.x,jar.y-3,'#bfefff',22,1.8,30,.06,true)}if(jar.br)jar.draw=()=>{}}},
  {d:50,f:(C,t,k)=>{C.rift=lerp(1.2,1.4,k);if(t%10==0)shake=Math.max(shake,3);finCap(C,'The jar is empty. It was always empty.',t,50)}},
  {d:60,f:(C,t,k)=>{C.cap=null;rv.x=lerp(b.x+160,b.x+24,ease(k));rv.y=lerp(b.y-90,b.y-6,ease(k));rv.i=(tick>>2)%4;if(t==0)sfx('swoop')}}],
  ()=>{const out=(a.outro||[]).slice(0,a.outro.length-2);talk(out,()=>{state='play';finEnding(a)})},{hide:false})}

// ---- the ending: he walks into the door, and it shuts ----
let FCANDLE=0;
{const _dc=drawCut;drawCut=function(){if(FCANDLE>0){const a=FCANDLE;g.globalAlpha=a;R(0,0,VW,VH,'#05030a');const cx=VW/2,cy=VH/2+14;
  const gr=g.createLinearGradient(0,0,0,VH);gr.addColorStop(0,'rgba(40,30,70,0)');gr.addColorStop(1,`rgba(255,170,110,${.18*Math.min(1,a*1.5)})`);g.fillStyle=gr;g.fillRect(0,0,VW,VH);
  R(cx-22,cy-70,44,84,'#0c0814');R(cx-26,cy+14,52,4,'#1a1424');glow(cx,cy+2,26+Math.sin(tick/6)*2,'#ffb060',.9);R(cx-1.5,cy+2,3,10,'#efe6d8');R(cx-.5,cy-1+Math.sin(tick/5)*.5,1,3,'#fff2c0');
  R(cx-20,cy+2,4,12,'#2a1a2a');R(cx-21,cy-3,6,6,'#2a1a2a');R(cx+12,cy+8,5,4,'#1a1020');R(cx+16,cy+7,3,2,'#1a1020');g.globalAlpha=1}_dc()}}
function finEnding(a){const fy=me.y+me.hh,hx=me.x,hero=partyActors(fy,hx).slice(0,1).map(h=>(h.a=1,h)),h=hero[0],dx=FIN.riftX,dy=FIN.riftY;
 playCut([
  {d:1,f:C=>{C.cam=[(hx+dx)/2,fy-40];C.camK=.05;C.hide=true;C.rift=FIN.rift||1.3;C.act=hero}},
  {d:Math.max(30,Math.min(110,Math.abs(dx-hx)*1.2)),f:(C,t,k)=>{h.x=lerp(hx,dx,k);h.pose='run';h.i=(tick>>2)%8;h.face=sgn(dx-hx)||1}},
  {d:80,f:(C,t,k)=>{C.cam=[dx,dy+20];h.pose='veil';h.y=lerp(fy,dy+12,ease(k));h.glow='#c070ff';h.ga=.7;h.a=1-k*.7;if(t%3==0)parts.push({x:h.x+(rnd(tick)-.5)*10,y:h.y-6,vx:0,vy:-.8,g:0,t:24,m:24,c:'#d890ff',glow:true,s:1.2});
   finCap(C,'The Archmage walked into the dark, his staff held high.',t,80)}},
  {d:40,f:(C,t,k)=>{h.a=.3*(1-k);C.rift=lerp(1.3,1.6,k);C.cap=null}},
  {d:30,f:(C,t,k)=>{C.rift=1.6*(1-ease(k));if(t==29){C.flash=12;sfx('slamBig');shake=26;finRumble(1,1,900)}}},
  {d:70,f:(C,t,k)=>{C.rift=0;finCap(C,'And the door shut behind him.',t,70)}},
  {d:30,f:(C,t,k)=>{C.cap=null;FCANDLE=k}},
  {d:110,f:(C,t)=>finCap(C,'At dawn, a man and a raven lit a candle at the foot of the tower.',t,110)},
  {d:90,f:(C,t)=>finCap(C,'It has never gone out.',t,90)},
  {d:20,f:(C,t,k)=>{C.cap=null}}],
  ()=>{FCANDLE=0;finishArena(a)},{cleanup:()=>{FCANDLE=0}})}

// ---- a fuller story for the last fight ----
{const A=CHAPTERS[MAINN-1].arenas.find(x=>x.final==1);if(A){
 A.intro=[['king','Father. Three hundred years too late, but you came.'],['hero','I came because the dead are clawing through your door, Corvin.'],
  ['king','You came because someone woke you. Not because you missed me.'],['king','Do you remember the night Wren was dying? I begged you to open the Veil. Just once. Just for her.'],
  ['hero','I told you the dead must stay where they fall.'],['king','So I tore it open myself. Let every mother hold her child again. Let my sister have her morning!'],
  ['king','I have her voice in a jar. It says my name. All night long, it says my name.'],['hero','That is an echo wearing her voice.'],['king','Then you\'ll die calling her a liar.']];
 A.p2talk=[['king','Every shard I gathered, every soul I spent... all of it for ONE voice!'],['king','You will not take her from me TWICE!'],
  ['raven','He\'s torn the door wider! Vael, his shadow is too strong to wear. Break him... but please. Don\'t kill my brother.'],['hero','...Your brother?']];
 const o=A.outro,i=o.findIndex(l=>l[1].startsWith('I slept for three hundred years'));
 if(i>=0)o.splice(i+1,0,['king','Father... I\'m sorry. For all of it.'],['hero','So am I, son. So am I.'])}}
