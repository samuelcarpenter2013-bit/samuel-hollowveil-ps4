// ===== feel: controller rumble, more sound effects, and the sound of each land =====
// Rumble: every sound that means something physical (a hit taken, a slam, a landing, a guardian falling)
// also shakes the controller. In co-op, a hit you take shakes only your controller. Settings > CONTROLLER RUMBLE.
// Sounds: spikes and splashes, chests, arena waves starting and cleared, Infinite Arcade stretches and lives,
// new bests, the level builder. Ambience: each land has its own quiet soundscape (wind, drips, embers, frogs,
// far bells, hum). Settings > AMBIENT SOUND.
if(OPT.rumble===undefined)OPT.rumble=1;if(OPT.amb===undefined)OPT.amb=6;
const RBUSY=[0,0,0,0],RLAST=[0,0,0,0];
function rumble(pad,strong,weak,ms){if(OPT.rumble===0)return;let list=[];try{list=[...(navigator.getGamepads?navigator.getGamepads():[])]}catch(e){}
 const now=performance.now(),targets=pad>=0?[list[pad]]:list;
 for(const p of targets){if(!p||!p.vibrationActuator)continue;const i=p.index,pow=strong+weak;
  if(now<RBUSY[i]&&pow<=RLAST[i])continue;RBUSY[i]=now+ms;RLAST[i]=pow;
  try{p.vibrationActuator.playEffect('dual-rumble',{startDelay:0,duration:ms,strongMagnitude:Math.min(1,strong),weakMagnitude:Math.min(1,weak)})}catch(e){}}}
// whose controller: in co-op the player being updated, otherwise all of them
function rumblePad(){try{if(typeof CUR!='undefined'&&CUR&&CUR.dev&&CUR.dev.t=='pad')return CUR.dev.i}catch(e){}return -1}
const RUMBLE_OF={hurt:[.75,.9,230,1],death:[1,1,650,1],land:[0,.22,55,1],dash:[0,.18,55,1],walljump:[0,.2,50,1],djump:[0,.15,45,1],
 hit:[.15,.35,60,1],hitBoss:[.35,.55,90,1],kill:[.3,.5,90,1],parry:[.5,.75,130,1],clang:[.35,.45,80,1],bolt:[0,.25,60,1],possess:[.3,.35,160,1],heal:[0,.3,200,1],
 slam:[.6,.55,200,0],slamBig:[1,.8,380,0],bossDown:[1,1,1000,0],roar:[.55,.35,520,0],crumble:[.45,.35,240,0],gate:[.35,.25,280,0],pillar:[.5,.45,200,0],
 shard:[.3,.55,320,1],shrine:[.1,.3,160,1],open:[.2,.35,140,1],charge:[.2,.4,220,1],summon:[.25,.2,200,0],chain:[.3,.2,160,0],
 spikes:[.6,.7,200,1],splash:[.3,.5,180,1],chest:[.25,.45,200,1],waveDrum:[.45,.3,200,0],arcadeNext:[.2,.4,260,0],lifeLost:[.8,.6,400,1]};
// new sounds, made the same way as the old ones
function newSfx(n){const t=AC.currentTime;
 switch(n){
 case 'spikes':noise(.12,.22,'highpass',2500,6000);sweep('square',220,90,.18,.12,0,1800);return true;
 case 'splash':noise(.45,.22,'lowpass',2400,300,0,1,.4);sweep('sine',600,180,.3,.06);return true;
 case 'chest':[0,4,7,12].forEach((x,i)=>sweep('triangle',mtof(67+x),mtof(67+x),.35,.07,i*.06));noise(.25,.06,'highpass',5000,9000,0,1,.5);sweep('sawtooth',140,90,.15,.06,0,800);return true;
 case 'waveDrum':sweep('sine',120,45,.5,.32);noise(.25,.18,'lowpass',900,120);sweep('sine',120,45,.5,.22,.18);return true;
 case 'waveClear':[0,7,12].forEach((x,i)=>sweep('triangle',mtof(64+x),mtof(64+x),.6,.07,i*.09));return true;
 case 'arcadeNext':noise(.6,.08,'bandpass',400,5000,0,3,.4);[0,5,9].forEach((x,i)=>sweep('sine',mtof(72+x),mtof(72+x),.5,.06,.2+i*.06));return true;
 case 'lifeLost':[0,-3,-7].forEach((x,i)=>sweep('square',mtof(64+x),mtof(63+x),.25,.07,i*.16,1600));return true;
 case 'fanfare':[[0,0],[4,.12],[7,.24],[12,.36],[7,.52],[12,.64]].forEach(([x,d])=>sweep('square',mtof(67+x),mtof(67+x),.22,.07,d,2200));sweep('sine',mtof(43),mtof(43),1.2,.12,.36);return true;
 case 'edPlace':sweep('square',660,660,.04,.05,0,3000);return true;
 case 'edErase':sweep('square',330,220,.05,.05,0,2000);return true}
 return false}
{const _s=sfx;sfx=function(n){
 if(AC&&AC.state=='running'&&newSfx(n)){}else _s(n);
 const r=RUMBLE_OF[n];if(r)rumble(r[3]?rumblePad():-1,r[0],r[1],r[2])}}
// big shakes without a sound of their own still rumble
{const _as=addShake;addShake=function(n){_as(n);if(n>=12)rumble(-1,Math.min(1,n/40),Math.min(1,n/28),Math.min(600,n*9))}}
// ---- where the new sounds come from ----
{const _hh=hazardHit;hazardHit=function(e){const c=tileP(e.x,e.y+e.hh+2),c2=tileP(e.x,e.y);sfx(c=='~'||c2=='~'?'splash':'spikes');_hh(e)}}
{const _oc=openChest;openChest=function(c){sfx('chest');_oc(c)}}
{const _au=arenaUpdate;arenaUpdate=function(){const a=arena,w=a?a.wave:null;_au();if(a&&!a.boss&&a.wave!==w&&a.wave>=0&&a.wave<(a.waves?a.waves.length:0))sfx('waveDrum')}}
{const _fa=finishArena;finishArena=function(a){const wave=a&&!a.boss;_fa(a);if(wave)sfx('waveClear')}}
{const _an=arcNext;arcNext=function(){sfx('arcadeNext');_an()}}
{let lives=null;const _up=update;update=function(k){_up(k);if(typeof ARCS!='undefined'&&ARCS&&!ARCS.over){if(lives!=null&&ARCS.lives<lives)sfx('lifeLost');lives=ARCS.lives}else lives=null}}
{const _sb=setBest;setBest=function(k,v,better){const nb=_sb(k,v,better);if(nb)setTimeout(()=>sfx('fanfare'),700);return nb}}
if(typeof edSet=='function'){const _es=edSet;edSet=function(L,x,y,c){if(state=='edit'&&typeof EDV!='undefined'&&!EDV.menu&&L===ED&&L.rows[y]&&L.rows[y][x]!==c)sfx(c=='.'?'edErase':'edPlace');_es(L,x,y,c)}}
// ---- the sound of each land ----
const AMB={crypt:['drip','hum'],stair:['wind','wind'],bell:['drip','bells','water'],mines:['drip','embers'],foundry:['embers','hum'],marsh:['frogs','water'],
 choir:['bells','hum'],frost:['wind','wind'],library:['drip','hum'],spire:['wind','hum'],shore:['water','wind'],names:['frogs','wind'],lastdoor:['hum','wind']};
function ambTick(){if(!AC||AC.state!='running'||state!='play'||!TH||OPT.amb===0||(typeof ARCS!='undefined'&&ARCS&&ARCS.over))return;const a=OPT.amb/6,kinds=AMB[CD.theme]||[],r=Math.random;
 for(const k of kinds){
  if(k=='wind'&&r()<1/240)noise(3.6,.03*a,'bandpass',250+r()*300,600+r()*700,0,.8,.5);
  if(k=='drip'&&r()<1/100){const f=1500+r()*1200;sweep('sine',f,f*.55,.1,.025*a,0);}
  if(k=='embers'&&r()<1/25)noise(.03,.025*a,'highpass',3000,6500);
  if(k=='frogs'&&r()<1/70){const f=380+r()*120;sweep('square',f,f*.85,.05,.01*a,0,1400);sweep('square',f,f*.85,.05,.01*a,.09,1400)}
  if(k=='bells'&&r()<1/420){const m=[45,48,52][Math.floor(r()*3)];sweep('sine',mtof(m),mtof(m),3,.022*a);sweep('sine',mtof(m+12),mtof(m+12),2.2,.01*a)}
  if(k=='hum'&&r()<1/200)sweep('sine',55,55,3.4,.016*a);
  if(k=='water'&&r()<1/150)noise(1.6,.02*a,'lowpass',500,250,0,1,.3)}}
{const _up=update;update=function(k){_up(k);ambTick()}}
