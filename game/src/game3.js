// ---------------- bosses ----------------
const BK={warden:{spr:'warden',hp:64,hw:15,hh:27,name:'THE WARDEN',p2:.35},colossus:{spr:'colossus',hp:150,hw:22,hh:35,name:'THE CROWNFORGED',p2:.5},corvin:{spr:'corvin',hp:180,hw:9,hh:20,name:'REGENT CORVIN',p2:.5,fly:1}};
function spawnBoss(id,x,feetY){const k=BK[id];boss={id,k,x,y:feetY-k.hh-.5,hw:k.hw,hh:k.hh,face:-1,hp:k.hp,max:k.hp,st:'idle',at:0,flash:0,phase:1,dead:false,intro:true,vx:0,vy:0,on:false,ghost:0,walk:0,ground:feetY,name:k.name};return boss}
function bossPhaseCheck(){const b=boss;if(b.phase==1&&b.hp<=b.max*b.k.p2){b.phase=2;b.st='roar';b.at=0;addShake(24);sfx('roar');
 if(b.id=='corvin'){b.st='trans';talk(arena.p2talk,()=>{state='play';b.st='idle';b.at=0;if(arena&&arena.p2card)card(arena.p2card[0],arena.p2card[1]);else say('THE REGENT RISES AGAIN',100)})}else say(b.k.p2msg||(b.id=='warden'?'THE WARDEN RAGES':'THE MOLTEN CORE SPLITS OPEN'),100)}}
function bossDefeat(){const b=boss;b.dead=true;b.hp=0;b.st='dead';b.at=0;hitStop(30);addShake(30);sfx('bossDown');burst(b.x,b.y,'#ffffff',40,3,50,.02,true);for(const s of shots)if(!s.me)s.dead=true;for(const f of foes)if(f!==host)killFoe(f)}
function bossTarget(){return foeTarget()||body()}
function bossUpdate(b){b.at++;if(b.flash)b.flash--;const tg=bossTarget(),dx=tg.x-b.x,adx=Math.abs(dx),fast=b.phase==2?.92:1.25;
 if(!b.k.fly){b.vy=Math.min(b.vy+G,7);if(!moveY(b,b.vy))b.vy=0;b.on=grounded(b);if(b.on&&b.vy>0)b.vy=0}
 if(b.dead){if(b.id=='colossus'&&b.at%6==0&&b.at<90)burst(b.x+(rnd(b.at)-.5)*40,b.y+(rnd(b.at*3)-.5)*50,'#ff8a3a',10,2,30,.05,true);
  if(b.at==90){const a=arena;talk(a.outro||[],()=>{state='play';finishArena(a)})}return}
 if(b.intro)return;
 const hitT=(x,y,w,h,d)=>{const t=foeTarget();if(t&&inRect(t,x,y,w,h)){if(t===me)hurtMe(d,b.x);else hurtFoe(t,d,b.x)}};
 if(b.st!='stag'&&!b.ghost){const t=foeTarget();if(t&&overlap(b,t)&&!(b.id=='corvin'&&b.st=='trans')){if(t===me)hurtMe(1,b.x);else hurtFoe(t,1,b.x)}}
 const ai=b.k.ai||b.id;if(ai=='warden')wardenAI(b,tg,dx,adx,fast,hitT);else if(ai=='colossus')colossusAI(b,tg,dx,adx,fast,hitT);else corvinAI(b,tg,dx,adx,fast,hitT)}
function wardenAI(b,tg,dx,adx,fast,hitT){
 switch(b.st){
 case 'roar':if(b.at>50){b.st='idle';b.at=0}break;
 case 'idle':b.face=sgn(dx)||b.face;if(adx>70&&b.at<70){if(moveX(b,b.face*1.1))b.walk++}else b.walk=0;
  if(b.at>(b.phase==2?44:72)){const r=rnd(tick*1.7);b.walk=0;b.at=0;b.st=adx<100&&r<.55?'swW':(b.phase==2&&r>.7?'thW':'crouch')}break;
 case 'swW':if(b.at>=46*fast){b.st='sw';b.at=0;sfx('chain')}break;
 case 'sw':if(b.at>=2&&b.at<=10)hitT(b.x+b.face*40,b.y+b.hh-14,78,26,1);if(b.at==4)addShake(6);if(b.at>=18){b.st='rec';b.at=0}break;
 case 'crouch':b.face=sgn(dx)||b.face;if(b.at>=36*fast){b.st='air';b.at=0;b.vy=-6.6;b.vx=clamp(dx/46,-4.2,4.2);b.on=false;sfx('leap')}break;
 case 'air':moveX(b,b.vx);if(b.on&&b.at>4){b.st='slam';b.at=0;slamFx(b.x,b.y+b.hh,true);hitT(b.x,b.y+b.hh-10,52,22,1);if(b.phase==2)for(const s of [-1,1])shots.push({k:'wave',x:b.x+s*18,y:b.y+b.hh-5,vx:s*2.6,vy:0,r:6,dmg:1,life:70,c:'#ffd27a',ground:1})}break;
 case 'slam':if(b.at>=26){b.st='rec';b.at=0}break;
 case 'thW':b.face=sgn(dx)||b.face;if(b.at>=40*fast){b.st='rec';b.at=0;const tt=48;shots.push({k:'lock',x:b.x+b.face*20,y:b.y-20,vx:dx/tt,vy:-5.2,g:.2,r:7,dmg:1,life:200,c:'#ffd27a'});sfx('throw')}break;
 case 'rec':if(b.at>=(b.phase==2?40:60)){b.st='idle';b.at=0}break}}
function colossusAI(b,tg,dx,adx,fast,hitT){const gy=b.y+b.hh;
 switch(b.st){
 case 'roar':if(b.at>60){b.st='idle';b.at=0}break;
 case 'idle':b.face=sgn(dx)||b.face;if(adx>90&&b.at<60){if(moveX(b,b.face*.8))b.walk++}else b.walk=0;
  if(b.at>(b.phase==2?30:50)){const r=rnd(tick*2.3);b.at=0;b.walk=0;b.st=r<.4?'slW':r<.7?'spew':'chW'}break;
 case 'slW':if(b.at>=40*fast){b.st='sl';b.at=0;slamFx(b.x+b.face*40,gy,true);hitT(b.x+b.face*40,gy-16,64,32,1);const n=b.phase==2?5:3;
   for(let i=0;i<n;i++)shots.push({k:'pillar',x:clamp(tg.x+(i-(n-1)/2)*44,arena.x0*T+24,arena.x1*T-8),y:gy,vx:0,vy:0,r:8,dmg:1,life:34,tele:42+i*4,c:'#ffb347'})}break;
 case 'sl':if(b.at>=30){b.st='rec';b.at=0}break;
 case 'spew':b.face=sgn(dx)||b.face;if(b.at%(b.phase==2?5:8)==0&&b.at<50){shots.push({k:'glob',x:b.x+b.face*12,y:b.y-b.hh+18,vx:clamp(dx/52+(rnd(b.at+tick)-.5)*1.6,-4.5,4.5),vy:-4.2-rnd(b.at*7)*1.5,g:.17,r:4,dmg:1,life:200,c:'#ff8a3a',parry:1});sfx('glob')}if(b.at>=56){b.st='rec';b.at=0}break;
 case 'chW':b.face=sgn(dx)||b.face;if(b.at>=30*fast){b.st='ch';b.at=0;sfx('charge')}break;
 case 'ch':hitT(b.x,b.y,b.hw*2+6,b.hh*2,1);if(b.at%10==0)slamFx(b.x-b.face*10,gy,false);if(!moveX(b,b.face*(b.phase==2?5:4.3))||b.at>110){b.st='stag';b.at=0;slamFx(b.x+b.face*20,gy,true);addShake(26);
   for(let i=0;i<(b.phase==2?8:5);i++){const x=arena.x0*T+24+rnd(tick+i*13)*((arena.x1-arena.x0)*T-40);shots.push({k:'rock',x,y:arena.top*T+8,vx:0,vy:2,g:.22,r:6,dmg:1,life:160,tele:30+i*8,c:'#8a7060'})}}break;
 case 'stag':if(b.at>=70){b.st='idle';b.at=0}break;
 case 'rec':if(b.at>=(b.phase==2?26:40)){b.st='idle';b.at=0}break}}
function corvinAI(b,tg,dx,adx,fast,hitT){const gy=b.ground,hy=gy-b.hh-(b.phase==2?34:18)+Math.sin(tick/30)*4;
 const hover=(px)=>{b.y=lerp(b.y,hy,.06);if(px!==undefined)b.x=lerp(b.x,clamp(px,arena.x0*T+30,arena.x1*T-14),.03)};
 switch(b.st){
 case 'trans':case 'roar':hover();if(b.st=='roar'&&b.at>40){b.st='idle';b.at=0}break;
 case 'idle':b.face=sgn(dx)||b.face;hover(tg.x-sgn(dx)*(adx<70?120:95));if(b.at>(b.phase==2?34:52)){const r=rnd(tick*3.1);b.at=0;
   b.st=b.phase==1?(r<.4?'fan':r<.7?'rain':'tout'):(r<.3?'homing':r<.55?'rain':r<.85?'tout':'summon');b.dashes=b.phase==2?2:1}break;
 case 'fan':hover();b.face=sgn(dx)||b.face;if(b.at==26){const a0=Math.atan2(tg.y-b.y,dx);for(let i=-2;i<=2;i++){const a=a0+i*.26;shots.push({k:'orb',x:b.x+b.face*10,y:b.y-4,vx:Math.cos(a)*2.6,vy:Math.sin(a)*2.6,r:4,dmg:1,life:160,c:'#ff4a5e',parry:1})}sfx('orb')}if(b.at>=50){b.st='rec';b.at=0}break;
 case 'rain':hover();if(b.at==30){const n=b.phase==2?10:6,w=(arena.x1-arena.x0)*T,off=rnd(tick)*w/n;for(let i=0;i<n;i++){shots.push({k:'shardfall',x:arena.x0*T+16+((off+i*w/n)%(w-24)),y:arena.top*T+10,vx:0,vy:5.5,r:4,dmg:1,life:120,tele:40+(i%3)*10,c:'#8ff8ff'})}sfx('rain')}if(b.at>=60){b.st='rec';b.at=0}break;
 case 'homing':hover();b.face=sgn(dx)||b.face;if(b.at==30){for(let i=0;i<3;i++){const a=-1.57+(i-1)*.9;shots.push({k:'orb',x:b.x,y:b.y-8,vx:Math.cos(a)*1.9,vy:Math.sin(a)*1.9,r:5,dmg:1,life:240,home:150,c:'#ff4a5e',parry:1})}sfx('orb')}if(b.at>=56){b.st='rec';b.at=0}break;
 case 'summon':hover();if(b.at==30){const alive=foes.filter(f=>f.kind=='w').length;for(let i=alive;i<2;i++)spawnFoe('w',b.x+(i?-40:40),b.y-10,true);sfx('summon')}if(b.at>=50){b.st='rec';b.at=0}break;
 case 'tout':b.ghost=Math.min(1,b.at/18);if(b.at>=18){const side=dx>0?-1:1;b.x=clamp(tg.x+side*-96,arena.x0*T+30,arena.x1*T-14);if(Math.abs(b.x-tg.x)<60)b.x=clamp(tg.x+side*96,arena.x0*T+30,arena.x1*T-14);b.y=clamp(tg.y,gy-70,gy-b.hh-2);b.face=sgn(tg.x-b.x)||1;b.st='tin';b.at=0;sfx('tele')}break;
 case 'tin':b.ghost=1-b.at/18;if(b.at>=18){b.ghost=0;b.st='dashW';b.at=0;b.dy=tg.y}break;
 case 'dashW':b.face=sgn(tg.x-b.x)||b.face;if(b.at>=26*fast){b.st='dash';b.at=0;sfx('dashBoss')}break;
 case 'dash':{const ok=moveX(b,b.face*6.5);hitT(b.x,b.y,b.hw*2+8,b.hh*2,1);if(tick%2==0)fxs.push({k:'bghost',x:b.x,y:b.y,face:b.face,t:16});if(!ok||b.at>36){b.at=0;if(--b.dashes>0){b.st='tout'}else b.st='rec'}break}
 case 'rec':hover();if(b.at>=(b.phase==2?22:36)){b.st='idle';b.at=0}break}}

// ---------------- arenas, shrines, pickups ----------------
function startArena(a){a.state='active';arena=a;for(const [gx,gy,gh] of a.gates)for(let k=0;k<gh;k++)gates.add(gx+','+(gy+k));sfx('gate');addShake(8);camB=[a.x0*T,(a.x1+1)*T];
 if(a.boss){spawnBoss(a.boss,a.bossAt[0]*T+8,a.bossAt[1]*T+16);boss.face=sgn(me.x-boss.x)||-1;endVeil();const go=()=>{state='play';card(a.card[0],a.card[1]);boss.intro=false;sfx('roar')};if(CS.met.has(a.k))go();else{CS.met.add(a.k);talk(a.intro,go)}}
 else{a.wave=-1;a.waitT=40;say(a.label||'THE DOORS SEAL',90)}}
function finishArena(a){a.state='done';CS.cleared.add(a.k);for(const [gx,gy,gh] of a.gates)for(let k=0;k<gh;k++)gates.delete(gx+','+(gy+k));arena=null;camB=null;sfx('open');boss=null;
 if(a.shard&&!CS.shard){map[a.shard[1]][a.shard[0]]='*';burst(a.shard[0]*T+8,a.shard[1]*T+8,'#9ffcff',30,2.4,40,0,true)}else say('THE WAY OPENS',90);save()}
function arenaBounds(a){let L=a.x0*T,R=(a.x1+1)*T;for(const [gx] of a.gates){if(gx<=a.x0+1)L=Math.max(L,(gx+1)*T);if(gx>=a.x1-1)R=Math.min(R,gx*T)}return [L,R]}
function arenaClamp(){if(!arena||arena.state!='active')return;const [L,R]=arenaBounds(arena),e=host||me;
 if(e.x-e.hw<L){e.x=L+e.hw;if(e.vx<0)e.vx=0}if(e.x+e.hw>R){e.x=R-e.hw;if(e.vx>0)e.vx=0}if(host){me.x=host.x;me.y=host.y}}
function arenaUpdate(){for(const a of arenas){if(a.state=='idle'&&!host&&!deadT){const tx=me.x/T,ty=me.y/T;if(tx>a.x0+1.6&&tx<a.x1-.6&&ty>a.top&&ty<a.bot)startArena(a)}}
 const a=arena;if(!a||a.boss)return;
 const alive=foes.some(f=>f.arena===a);
 if(!alive){if(a.waitT>0){a.waitT--;return}a.wave++;if(a.wave>=a.waves.length){finishArena(a);return}
  for(const [c,x,y] of a.waves[a.wave]){const f=spawnFoe(c,x*T+8,y*T+16,true);f.arena=a;burst(f.x,f.y,'#c9a0ff',16,1.8,30,0,true)}a.waitT=50;sfx('summon')}}
function interact(k){const p=me;if(host||deadT)return;
 const c=tileP(p.x,p.y);if(c=='*'){map[Math.floor(p.y/T)][Math.floor(p.x/T)]='.';CS.shard=true;sfx('shard');burst(p.x,p.y,'#9ffcff',36,2.8,50,0,true);addShake(10);hitStop(10);save();talk(CD.after,()=>{state='play';say('THE GATE AWAITS',120)})}
 if(exitPos&&Math.abs(p.x-exitPos.x)<10&&Math.abs(p.y-exitPos.y)<16){if(CS.shard){nextChapter()}else if(!toastT)say('THE GATE WANTS A SHARD OF YOUR CROWN',100)}
 for(const s of shrines){if(Math.abs(p.x-s.x)<14&&Math.abs(p.y-s.y)<16&&p.on){if(!s.lit||CS.shrine!=s.i){s.lit=true;CS.lit.add(s.i);CS.shrine=s.i;p.hp=p.maxHp;sfx('shrine');burst(s.x,s.y-6,'#ffd27a',26,1.6,40,-.01,true);say('THE CANDLE REMEMBERS YOU',110);save()}else if(p.hp<p.maxHp&&tick%30==0){p.hp++;sfx('healTick')}}}
 for(const s of stones){s.near=Math.abs(p.x-s.x)<16&&Math.abs(p.y-s.y)<18;if(s.near&&k.uP&&p.on&&CD.lore[s.i]){sfx('read');talk([['echo',CD.lore[s.i]]],()=>{state='play'})}}}

// ---------------- camera ----------------
let cam={x:0,y:0},look=0;
function camTarget(){const b=body();let x0=0,x1=MW*T-VW,y0=0,y1=MH*T-VH;if(camB){x0=Math.max(x0,camB[0]);x1=Math.min(x1,camB[1]-VW);if(x1<x0)x0=x1=(camB[0]+camB[1]-VW)/2}
 return [clamp(b.x+look-VW/2,x0,x1),clamp(b.y-VH*.56+(me.lookT>30?(me.lookDir*56):0),y0,y1)]}
function snapCam(){look=0;const [x,y]=camTarget();cam.x=x;cam.y=y}
function camUpdate(k){const b=body();look=lerp(look,b.face*34*(Math.abs(b.vx)>.5?1:.5),.035);
 if(!host&&me.on&&Math.abs(me.vx)<.3&&(k.u||k.d)&&!me.atk){me.lookT++;me.lookDir=k.u?-1:1}else me.lookT=0;
 const [x,y]=camTarget();cam.x=lerp(cam.x,x,.12);cam.y=lerp(cam.y,y,b.vy>3?.2:.1)}

// ---------------- main simulation step ----------------
function update(k){tick++;if(toastT)toastT--;if(hurtFlash)hurtFlash--;if(bannerT)bannerT--;
 if(deadT){deadT++;partsUpdate();if(deadT>150){deadT=0;respawnAtShrine()}return}
 if(stopT){stopT--;return}
 if(veil>0){veil--;if(veil==0){cool=COOL;say('THE VEIL FADES',70);sfx('unveil')}}else if(cool)cool--;
 veilInput(k);
 if(host)hostUpdate(k);else playerUpdate(k);
 if(host){me.x=host.x;me.y=host.y;me.vx=0;me.vy=0}
 for(const f of [...foes])foeUpdate(f);
 if(boss)bossUpdate(boss);
 shotsUpdate();partsUpdate();
 if(!host&&!deadT){if(hazardAt(me)||me.y>MH*T+30)hazardHit(me);
  else if(me.on&&!me.ride&&!blocked(me,me.x,me.y)&&[-me.hw,me.hw].every(d=>solidP(me.x+d,me.y+me.hh+3))&&![-20,0,20].some(d=>['^','~'].includes(tileP(me.x+d,me.y+me.hh+3)))&&!foes.some(f=>Math.abs(f.x-me.x)<40&&Math.abs(f.y-me.y)<30))me.safe={x:me.x,y:me.y}}
 if(host&&host.y>MH*T+30)killFoe(host);
 interact(k);arenaUpdate();arenaClamp();
 for(const r of respawnQ)if(--r.t==0){const f=spawnFoe(...r.o);f.spawnT=30;burst(f.x,f.y,'#c9a0ff',16,1.6,30,0,true)}respawnQ=respawnQ.filter(r=>r.t>0);
 camUpdate(k)}
