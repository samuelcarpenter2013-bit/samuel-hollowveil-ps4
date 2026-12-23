// ---------------- enemies ----------------
const EK={
 a:{spr:'sword',name:'SWORDSMAN',hp:6,hw:5,hh:9,spd:.6,chase:1.35,range:32,mspd:1.7,jump:-4.7},
 b:{spr:'archer',name:'ARCHER',hp:4,hw:5,hh:9,spd:.5,chase:1,range:170,mspd:1.5,jump:-4.7},
 e:{spr:'shield',name:'SHIELDBEARER',hp:9,hw:6,hh:9,spd:.45,chase:.75,range:30,mspd:1.25,jump:-4.2},
 c:{spr:'brute',name:'BRUTE',hp:14,hw:10,hh:17,spd:.45,chase:.7,range:40,mspd:1.15,jump:-3.9,armor:1},
 d:{spr:'hound',name:'HOUND',hp:5,hw:8,hh:6,spd:.9,chase:2.2,range:100,mspd:3,jump:-6},
 w:{spr:'wisp',name:'WISP',hp:4,hw:6,hh:7,spd:.6,chase:1,range:110,mspd:2.1,fly:1}};
function edgeAhead(f,d){return !solidP(f.x+d*(f.hw+3),f.y+f.hh+4)&&tileP(f.x+d*(f.hw+3),f.y+f.hh+4)!='='||solidP(f.x+d*(f.hw+2),f.y)||['^','~'].includes(tileP(f.x+d*(f.hw+3),f.y+f.hh+4))}
function canSee(f,o){if(!o)return false;const dx=o.x-f.x,dy=o.y-f.y;if(Math.abs(dx)>(f.k.fly?150:170)||Math.abs(dy)>(f.k.fly?110:56))return false;
 if(dx*f.face<0&&Math.abs(dx)>22&&f.alert<=0)return false;return los(f.x,f.y-4,o.x,o.y-4)}
function foeHit(f,x,y,w,h,dmg){const tg=foeTarget();if(!tg)return;if(inRect(tg,x,y,w,h)){if(tg===me)hurtMe(dmg,f.x);else hurtFoe(tg,dmg,f.x)}}
function foeUpdate(f){if(f===host)return;const k=f.k;f.moved=false;if(f.flash)f.flash--;if(f.cd)f.cd--;if(f.spawnT)f.spawnT--;f.at++;
 if(!k.fly){f.vy=Math.min(f.vy+G,6);if(!moveY(f,f.vy))f.vy=0;f.on=grounded(f);if(f.on&&f.vy>0)f.vy=0}
 if(f.y>MH*T+40||hazardAt(f)){killFoe(f);return}
 if(f.kb){f.kb--;moveX(f,f.kbv*(f.kb/7));return}
 if(f.stun){f.stun--;return}
 if(f.spawnT)return;
 const tg=foeTarget(),seen=canSee(f,tg);
 if(seen){if(f.alert<=0&&f.st=='patrol'){f.st='notice';f.at=0;sfx('alert')}f.alert=260;f.lx=tg.x;f.ly=tg.y}else if(f.alert>0){f.alert-=tg?1:4}
 if(host&&!exposed&&seen)f.alert=0;
 const dx=(tg&&f.alert>0?tg.x:f.lx)-f.x,adx=Math.abs(dx);
 const walk=(d,s)=>{if(k.fly)return;if(!edgeAhead(f,d)){if(moveX(f,d*s)){f.walk++;f.moved=true}}else if(f.st=='patrol'){f.face=-f.face;f.idle=30}};
 switch(f.st){
 case 'patrol':
  if(f.alert>0){f.st='chase';break}
  if(k.fly){const tx=f.home+Math.sin(tick/90+f.phase)*26,ty=f.homeY+Math.cos(tick/55+f.phase)*8;steer(f,tx,ty,.6);break}
  if(f.idle>0){f.idle--;break}
  if(Math.abs(f.x+f.face*8-f.home)>60||edgeAhead(f,f.face)){f.face=-f.face;f.idle=40;break}
  walk(f.face,k.spd);if(rnd(f.at+f.phase*99)<.004)f.idle=70;break;
 case 'notice':f.face=sgn(dx)||f.face;if(f.at>22){f.st='chase';f.at=0}break;
 case 'chase':{
  if(f.alert<=0){f.st='patrol';f.home=f.x;f.homeY=f.y;break}
  if(!tg){f.st='patrol';break}
  f.face=sgn(dx)||f.face;const dy=tg.y-f.y;
  if(k.fly){steer(f,tg.x-sgn(dx)*20,tg.y-38,k.chase);if(Math.hypot(dx,dy)<k.range&&!f.cd&&los(f.x,f.y,tg.x,tg.y)){f.st='wind';f.at=0;sfx('flare')}break}
  if(f.kind=='b'){if(adx<64)walk(-f.face,k.chase*.9),f.face=sgn(dx)||f.face;else if(adx>140)walk(f.face,k.chase);
   if(adx<k.range&&adx>36&&Math.abs(dy)<70&&!f.cd&&los(f.x,f.y-4,tg.x,tg.y-4)){f.st='wind';f.at=0;f.aim=Math.atan2(clamp(dy,-adx*.4,adx*.4),dx)}break}
  if(adx<k.range&&Math.abs(dy)<(f.kind=='d'?26:30)&&!f.cd){f.st='wind';f.at=0;if(f.kind=='c')sfx('bruteWind');break}
  if(adx>k.range*.6)walk(f.face,k.chase);break}
 case 'wind':{const W={a:22,b:34,e:28,c:40,d:18,w:28}[f.kind];if(f.kind=='w')f.vx=f.vy=0;
  if(f.kind=='b'&&tg){const dy=tg.y-f.y;f.aim=Math.atan2(clamp(dy,-adx*.4,adx*.4),dx);f.face=sgn(dx)||f.face}
  if(f.at>=W){f.st='atk';f.at=0;
   if(f.kind=='a')sfx('swing');if(f.kind=='e')sfx('bash');
   if(f.kind=='b'){shots.push({k:'arrow',x:f.x+f.face*8,y:f.y-3,vx:Math.cos(f.aim)*3.8,vy:Math.sin(f.aim)*3.8,r:3,dmg:1,life:110,parry:1,c:'#f4e2b0',from:f});sfx('arrow')}
   if(f.kind=='c'){foeHit(f,f.x+f.face*26,f.y+4,44,34,2);slamFx(f.x+f.face*24,f.y+f.hh,false);for(const s of [-1,1])shots.push({k:'wave',x:f.x+f.face*24,y:f.y+f.hh-5,vx:s*2.6,vy:0,r:5,dmg:1,life:55,c:'#ffd27a',ground:1,from:f})}
   if(f.kind=='d'){f.vy=-3.8;f.vx=f.face*4.6;f.on=false;sfx('bark')}
   if(f.kind=='w'&&tg){const a=Math.atan2(tg.y-f.y,tg.x-f.x);f.vx=Math.cos(a)*3.3;f.vy=Math.sin(a)*3.3;sfx('swoop')}}break}
 case 'atk':{
  if(f.kind=='a'){if(f.at<10)moveX(f,f.face*4*(1-f.at/12));if(f.at>=2&&f.at<=8)foeHit(f,f.x+f.face*13,f.y-1,22,20,1);if(f.at>=12){f.st='rec';f.at=0}}
  else if(f.kind=='e'){if(f.at<10)moveX(f,f.face*3.6*(1-f.at/12));if(f.at>=2&&f.at<=8)foeHit(f,f.x+f.face*12,f.y,20,22,1);if(f.at>=12){f.st='rec';f.at=0}}
  else if(f.kind=='d'){moveX(f,f.vx);foeHit(f,f.x,f.y,f.hw*2+4,f.hh*2+4,1);if(f.on&&f.at>4){f.st='rec';f.at=0;f.vx=0}}
  else if(f.kind=='w'){if(!moveX(f,f.vx)||!moveY(f,f.vy)||f.at>34){f.st='rec';f.at=0}foeHit(f,f.x,f.y,f.hw*2+2,f.hh*2+2,1)}
  else{if(f.at>=6){f.st='rec';f.at=0}}break}
 case 'rec':{const R={a:28,b:18,e:36,c:46,d:28,w:34}[f.kind];if(f.kind=='w')steer(f,f.x,f.homeY,.9);if(f.at>=R){f.st='chase';f.at=0;f.cd={a:50,b:80,e:64,c:80,d:60,w:80}[f.kind]}break}}
 // contact damage
 const t2=foeTarget();if(t2&&f.st!='rec'&&!f.stun&&overlap(f,t2)&&f.kind!='e'){if(t2===me)hurtMe(1,f.x);else if(exposed)hurtFoe(t2,1,f.x)}
 if(f.walk&&!f.on&&!k.fly)f.walk=0}
function steer(f,tx,ty,s){const dx=tx-f.x,dy=ty-f.y,d=Math.hypot(dx,dy)||1;f.vx=lerp(f.vx||0,dx/d*Math.min(s,d*.1),.15);f.vy=lerp(f.vy||0,dy/d*Math.min(s,d*.1),.15);moveX(f,f.vx);moveY(f,f.vy);if(Math.abs(f.vx)>.1)f.face=sgn(f.vx)}
function slamFx(x,y,big){addShake(big?18:10);sfx(big?'slamBig':'slam');for(let i=0;i<(big?20:12);i++)parts.push({x:x+(rnd(i+tick)-.5)*30,y,vx:(rnd(i*3+tick)-.5)*3,vy:-1-rnd(i*5+tick)*2.5,g:.15,t:30,m:30,c:TH.dust||'#9a92b8',s:2})}

// ---------------- veil and possession ----------------
function veilInput(k){
 if(k.veilP&&boss&&!boss.dead&&!host){say('NOTHING CAN HIDE YOU FROM THIS FOE',70);sfx('deny');return}
 if(k.veilP&&!host){if(veil){endVeil()}else if(!cool){veil=VEIL;sfx('veil');for(let i=0;i<24;i++){const a=i/24*6.28;parts.push({x:me.x+Math.cos(a)*14,y:me.y+Math.sin(a)*14,vx:-Math.cos(a)*.8,vy:-Math.sin(a)*.8,g:0,t:20,m:20,c:'#c9a0ff',glow:true,s:1})}}else{say('THE VEIL IS RECOVERING',60);sfx('deny')}}
 if(k.possP){if(host)release();else if(veil){const f=foes.filter(f=>Math.hypot(f.x-me.x,f.y-me.y)<38&&!f.spawnT).sort((a,b)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(b.x-me.x,b.y-me.y))[0];
   if(f)possess(f);else{say('DRAW CLOSER TO A FOE',60);sfx('deny')}}else{say('WEAR THE VEIL FIRST (E)',70);sfx('deny')}}}
function possess(f){burst(me.x,me.y,'#7ff6ff',14,1.6,22,0,true);burst(f.x,f.y,'#c9a0ff',24,2,30,0,true);host=f;Object.assign(f,{stun:0,alert:0,st:'host',at:0,kb:0,vx:0,vy:0,atkT:0,cd:0,flash:0});veil=0;exposed=false;
 for(const o of foes)if(o!==f&&o.alert>0&&o.lx!==undefined){o.alert=0;o.st='patrol'}
 say('YOU WEAR THE '+f.k.name+'  ·  X '+({a:'LUNGE',b:'SHOOT',e:'BASH',c:'SLAM',d:'BITE',w:'SPARK'})[f.kind]+(f.kind=='w'?'  ·  FLY FREELY':'')+'  ·  Q LEAVE',200);sfx('possess')}
function release(){const h=host;host=null;exposed=false;h.stun=200;h.st='patrol';h.alert=0;h.vx=0;h.vy=0;Object.assign(me,{x:h.x,y:h.y+h.hh-me.hh,vx:0,vy:-2.5,inv:50});
 if(blocked(me,me.x,me.y)){for(let d=1;d<24&&blocked(me,me.x,me.y);d++)me.y-=1}cool=COOL;sfx('release');burst(me.x,me.y,'#c9a0ff',18,1.6,24,0,true)}
function hostUpdate(k){const h=host,K=h.k,dir=(k.r?1:0)-(k.l?1:0);if(h.atkT)h.atkT--;if(h.cd)h.cd--;if(h.flash)h.flash--;
 if(K.fly){const dy=(k.d?1:0)-(k.u?1:0);h.vx=lerp(h.vx,dir*K.mspd,.2);h.vy=lerp(h.vy,dy*K.mspd,.2);if(dir)h.face=dir;moveX(h,h.vx);moveY(h,h.vy)}
 else{if(dir&&!h.atkT)h.face=dir;h.vx=lerp(h.vx,dir*K.mspd*(h.atkT?.3:1),.3);if(!moveX(h,h.vx))h.vx=0;h.vy=Math.min(h.vy+G,6);if(k.jumpP&&grounded(h)){h.vy=K.jump;sfx('jump')}if(!k.jump&&h.vy<-2)h.vy=-2;if(!moveY(h,h.vy))h.vy=0;h.on=grounded(h)}
 if(Math.abs(h.vx)>.3)h.walk++;else h.walk=0;
 if(h.y>MH*T+40||hazardAt(h)){killFoe(h);return}
 if(k.atkP&&!h.cd){h.atkT=16;h.cd={a:24,b:30,e:28,c:46,d:20,w:22}[h.kind];const f=h.face;const hitAll=(x,y,w,hh,dmg)=>{for(const e of [...foes])if(e!==h&&inRect(e,x,y,w,hh))hurtFoe(e,dmg,h.x);if(boss&&inRect(boss,x,y,w,hh))hurtBoss(dmg,h.x)};
  if(h.kind=='a'){h.vx=f*4;hitAll(h.x+f*16,h.y,28,22,3);fxs.push({k:'slash',x:h.x+f*16,y:h.y,K:'h1',face:f,t:10,c:'#ffb0bc'});sfx('swing')}
  if(h.kind=='e'){h.vx=f*3.5;hitAll(h.x+f*14,h.y,24,24,2);sfx('bash')}
  if(h.kind=='c'){hitAll(h.x+f*26,h.y+4,46,36,4);slamFx(h.x+f*24,h.y+h.hh,false);
   for(const dx of [14,24,34,44])for(let dy=-h.hh;dy<=h.hh;dy+=8){const tx=Math.floor((h.x+f*dx)/T),ty=Math.floor((h.y+dy)/T);if(tileAt(tx,ty)=='x'){map[ty][tx]='.';burst(tx*T+8,ty*T+8,'#ffd24a',20,2.4,34,.12);addShake(18);sfx('crumble');rebuildTile(tx,ty)}}
   for(const s of [-1,1])shots.push({k:'wave',x:h.x+f*24,y:h.y+h.hh-5,vx:s*2.6,vy:0,r:5,dmg:2,life:55,c:'#ffd27a',ground:1,me:1})}
  if(h.kind=='b'){shots.push({k:'arrow',x:h.x+f*8,y:h.y-3,vx:f*5,vy:0,r:3,dmg:2,life:90,c:'#f4e2b0',me:1});sfx('arrow')}
  if(h.kind=='d'){hitAll(h.x+f*12,h.y,20,16,2);h.vx=f*3;sfx('bark')}
  if(h.kind=='w'){shots.push({k:'spark',x:h.x+f*6,y:h.y,vx:f*4.5,vy:0,r:3,dmg:1,life:60,c:'#7ff6ff',me:1});sfx('flare')}
  if(h.kind!='w'&&foes.some(o=>o!==h&&!o.stun&&canSee(o,h))){if(!exposed){say('THEY SAW YOU!',90);sfx('alert')}exposed=true;for(const o of foes)if(o!==h&&canSee(o,h)){o.alert=260;o.st='chase'}}}}

// ---------------- projectiles, particles, effects ----------------
function shotsUpdate(){for(const s of shots){if(s.dead)continue;
 if(s.tele!==undefined){s.tele--;if(s.tele==0)sfx(s.k=='pillar'?'pillar':'fall');if(s.tele>0)continue}
 if(s.home&&!s.me){const tg=body();const a=Math.atan2(tg.y-s.y,tg.x-s.x),cur=Math.atan2(s.vy,s.vx);let da=a-cur;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;const na=cur+clamp(da,-.04,.04),sp=Math.hypot(s.vx,s.vy);s.vx=Math.cos(na)*sp;s.vy=Math.sin(na)*sp;s.home--}
 if(s.g)s.vy+=s.g;s.x+=s.vx;s.y+=s.vy;s.life--;if(s.life<=0){s.dead=true;continue}
 if(s.k=='pillar'){const tg=foeTarget();if(tg&&Math.abs(tg.x-s.x)<9+tg.hw&&tg.y>s.y-80&&tg.y<s.y+4){if(tg===me)hurtMe(1,s.x);else hurtFoe(tg,1,s.x)}if(tick%2==0)parts.push({x:s.x+(rnd(tick)-.5)*12,y:s.y-rnd(tick*3)*70,vx:0,vy:-1.4,g:0,t:16,m:16,c:'#ffb347',glow:true,s:1.5});continue}
 if(s.ground){if(!solidP(s.x,s.y+s.r+3)||solidP(s.x+sgn(s.vx)*s.r,s.y)){s.dead=true;continue}if(tick%2==0)parts.push({x:s.x,y:s.y+3,vx:0,vy:-1,g:0,t:12,m:12,c:s.c,glow:true,s:1.5})}
 else if(solidP(s.x,s.y)){s.dead=true;burst(s.x,s.y,s.c,6,1.2,14,0,true);if(s.k=='glob'||s.k=='lock'){for(const d of [-1,1])shots.push({k:'wave',x:s.x,y:Math.floor(s.y/T)*T-5,vx:d*2.4,vy:0,r:5,dmg:1,life:40,c:s.k=='glob'?'#ff8a3a':'#ffd27a',ground:1});if(s.k=='lock')slamFx(s.x,s.y,false)}continue}
 if(s.me){for(const e of foes){if(e===host||(s.pierce&&s.pierce.has(e)))continue;if(Math.abs(e.x-s.x)<e.hw+s.r&&Math.abs(e.y-s.y)<e.hh+s.r){hurtFoe(e,s.dmg,s.x-s.vx*3,{bolt:s.k=='bolt'});if(s.pierce)s.pierce.add(e);else{s.dead=true;break}}}
  if(!s.dead&&boss&&!boss.dead&&Math.abs(boss.x-s.x)<boss.hw+s.r&&Math.abs(boss.y-s.y)<boss.hh+s.r&&!(s.pierce&&s.pierce.has(boss))){hurtBoss(s.dmg,s.x-s.vx*3);if(s.pierce)s.pierce.add(boss);else s.dead=true}}
 else{const tg=foeTarget();if(tg&&!(s.from===tg)&&Math.abs(tg.x-s.x)<tg.hw+s.r-1&&Math.abs(tg.y-s.y)<tg.hh+s.r-1){if(tg===me)hurtMe(s.dmg,s.x-s.vx*4);else hurtFoe(tg,s.dmg,s.x-s.vx*4);s.dead=true}}}
 shots=shots.filter(s=>!s.dead)}
function partsUpdate(){for(const q of parts){q.x+=q.vx;q.y+=q.vy;q.vy+=q.g||0;q.t--}parts=parts.filter(q=>q.t>0);if(parts.length>900)parts.splice(0,parts.length-900);for(const f of fxs)f.t--;fxs=fxs.filter(f=>f.t>0)}
