// ===== special attacks: ○ (keyboard Q) when you are not wearing the Veil =====
// Each form has its own big move. It uses one of three charges (shown by your health; one returns every 3 seconds), not mana; while veiled, ○ still possesses as before.
const SPECIAL_COST=50;
const SPNAME={vael:'ARCANE NOVA',ember:'GREAT FIREBALL',storm:'SKYFALL',grave:'SOUL REAPER',frost:'GLACIER LINE',blood:'CRIMSON MOON',void:'SINGULARITY',star:'METEOR SHOWER',crown:'KING\'S DECREE'};
let SPX=[];
// damage everything (foes and the guardian) touching a box, at most once per special per target
function spHit(s,x,y,w,h,dmg,extra){for(const f of [...foes]){if(f===host||f.spawnT>0)continue;if(Math.abs(f.x-x)<w/2+f.hw&&Math.abs(f.y-y)<h/2+f.hh&&!s.hit.has(f)){s.hit.add(f);hurtFoe(f,dmg,x,{special:1});extra&&extra(f)}}
 if(boss&&!boss.dead&&!boss.intro&&!s.hit.has(boss)&&Math.abs(boss.x-x)<w/2+boss.hw&&Math.abs(boss.y-y)<h/2+boss.hh){s.hit.add(boss);hurtBoss(dmg,x,{special:1});extra&&extra(boss)}}
function spGround(x,y){for(let k=0;k<24;k++){const ty=Math.floor(y/T)+k;if(solidT(Math.floor(x/T),ty)||tileAt(Math.floor(x/T),ty)=='=')return ty*T}return y+40}
function nearestAhead(p,range){let best=null,bd=1e9;for(const f of foes){if(f===host)continue;const dx=(f.x-p.x)*p.face;if(dx>-10&&dx<range&&Math.abs(f.y-p.y)<90&&dx<bd){bd=dx;best=f}}
 if(boss&&!boss.dead&&!boss.intro){const dx=(boss.x-p.x)*p.face;if(dx>-10&&dx<range&&dx<bd)best=boss}return best}
function castSpecial(){const p=me,id=CX.form,F=FORMS[id],col=F.col,base={hit:new Set(),t:0,col,face:p.face,id};
 if(p.spcd>0)return;if(p.spc==null)p.spc=3;if(p.spc<1){say('NO CHARGES LEFT  —  ONE RETURNS EVERY 3 SECONDS',90);sfx('deny');return}
 p.spc--;p.spcd=40;p.cast=14;endVeil();say(SPNAME[id],60);
 const f=p.face,x=p.x,y=p.y;
 if(id=='vael'){SPX.push({...base,k:'nova',x,y,r:0});sfx('flare');addShake(6)}
 else if(id=='ember'){SPX.push({...base,k:'fireball',x:x+f*14,y:y-4,vx:f*3.6,r:11,life:90});sfx('bolt');p.vx-=f*2}
 else if(id=='storm'){const tg=nearestAhead(p,220),tx=tg?tg.x:x+f*110;SPX.push({...base,k:'sky',x:tx,y:spGround(tx,(tg?tg.y:y)-10),warn:16});sfx('charge')}
 else if(id=='grave'){SPX.push({...base,k:'reaper',x:x+f*16,y,vx:f*5.2,life:70});sfx('slash3');addShake(5)}
 else if(id=='frost'){SPX.push({...base,k:'glacier',x,y,n:0});sfx('parry')}
 else if(id=='blood'){SPX.push({...base,k:'moon',x,y,r:0,healed:0});sfx('summon');addShake(6)}
 else if(id=='void'){SPX.push({...base,k:'hole',x:x+f*56,y:y-6,life:110});sfx('orb')}
 else if(id=='star'){SPX.push({...base,k:'meteors',x,y,n:0});sfx('flare')}
 else if(id=='crown'){for(const d of [-1,1])SPX.push({...base,k:'decree',x,y:spGround(x,y)-1,vx:d*4.6,life:70,face:d});sfx('slamBig');addShake(16);hitStop(6)}}
function specialsUpdate(){for(const s of SPX){s.t++;const c=s.col;
 if(s.k=='nova'){s.r=Math.min(78,s.r+5);spHit(s,s.x,s.y,s.r*2,s.r*2,6);if(s.r>=78)s.dead=true}
 else if(s.k=='fireball'){s.x+=s.vx;s.life--;if(tick%2==0)parts.push({x:s.x-s.vx*2,y:s.y+(rnd(tick)-.5)*8,vx:-s.vx*.2,vy:-.3,g:-.02,t:18,m:18,c:'#ffb347',glow:true,s:1.6});
  const hitF=foes.some(f=>f!==host&&Math.abs(f.x-s.x)<s.r+f.hw&&Math.abs(f.y-s.y)<s.r+f.hh)||boss&&!boss.dead&&Math.abs(boss.x-s.x)<s.r+boss.hw&&Math.abs(boss.y-s.y)<s.r+boss.hh;
  if(hitF||solidP(s.x+Math.sign(s.vx)*s.r,s.y)||s.life<=0){spHit(s,s.x,s.y,96,96,10);burst(s.x,s.y,'#ff8a3a',40,3.2,40,.03,true);burst(s.x,s.y,'#ffe08a',20,2,30,0,true);addShake(14);hitStop(5);sfx('slamBig');s.dead=true}}
 else if(s.k=='sky'){if(s.t==s.warn){spHit(s,s.x,s.y-60,34,140,12,f=>{f.stun=Math.max(f.stun||0,40)});addShake(14);hitStop(6);sfx('pillar');burst(s.x,s.y,'#e8e0ff',30,3,30,0,true);flashW=6}if(s.t>s.warn+14)s.dead=true}
 else if(s.k=='reaper'){s.x+=s.vx;s.life--;spHit(s,s.x,s.y,40,44,7);if(s.life<=0||solidP(s.x+Math.sign(s.vx)*16,s.y)){burst(s.x,s.y,c,20,2,24,0,true);s.dead=true}}
 else if(s.k=='glacier'){if(s.t%4==1&&s.n<8){s.n++;const x=s.x+s.face*s.n*22,gy=spGround(x,s.y);if(solidP(x,s.y))s.n=8;else{(s.sp=s.sp||[]).push({x,y:gy,t:0});spHit(s,x,gy-16,24,34,6,f=>{f.stun=Math.max(f.stun||0,90)});sfx('crumble');burst(x,gy-6,'#bff4ff',10,1.6,20,.05,true)}}
  for(const q of s.sp||[])q.t++;if(s.t>70)s.dead=true}
 else if(s.k=='moon'){s.r=Math.min(70,s.r+4.5);const before=s.hit.size;spHit(s,s.x,s.y,s.r*2,s.r*2,6);const got=s.hit.size-before;if(got&&s.healed<2&&me.hp<me.maxHp){me.hp++;s.healed++;burst(me.x,me.y,'#ff3a5a',12,1.6,20,0,true)}if(s.r>=70)s.dead=true}
 else if(s.k=='hole'){s.life--;for(const f of foes){if(f===host)continue;const dx=s.x-f.x,dy=s.y-f.y,d=Math.hypot(dx,dy);if(d<110&&d>4){f.x+=dx/d*1.3;if(!f.k.fly)f.vx=dx/d;else f.y+=dy/d*1.3}}
  if(s.t%10==0){s.hit.clear();spHit(s,s.x,s.y,40,40,1)}if(tick%2==0)parts.push({x:s.x+(rnd(tick)-.5)*90,y:s.y+(rnd(tick+3)-.5)*90,vx:0,vy:0,g:0,t:14,m:14,c:'#b070ff',glow:true,s:1,pull:s});if(s.life<=0){burst(s.x,s.y,'#b070ff',30,2.6,30,0,true);sfx('release');s.dead=true}}
 else if(s.k=='meteors'){if(s.t%9==1&&s.n<6){s.n++;const x=s.x+s.face*(40+s.n*20)+(rnd(s.t)-.5)*20;(s.st=s.st||[]).push({x,y:cam.y-10,tx:x,ty:spGround(x,s.y-30),v:7})}
  for(const m of s.st||[]){if(m.done)continue;m.y+=m.v;m.v+=.4;if(m.y>=m.ty){m.done=true;const q={hit:new Set()};spHit(q,m.x,m.ty-10,44,40,5);burst(m.x,m.ty,'#ffe6a0',18,2.2,24,.04,true);addShake(5);sfx('slam')}}
  if(s.n>=6&&(s.st||[]).every(m=>m.done))s.dead=true}
 else if(s.k=='decree'){s.x+=s.vx;s.life--;spHit(s,s.x,s.y-12,30,30,9);if(tick%2==0)burst(s.x,s.y,'#ffd27a',4,1.4,16,.06,true);if(s.life<=0||solidP(s.x+Math.sign(s.vx)*8,s.y-8))s.dead=true}}
 SPX=SPX.filter(s=>!s.dead)}
function drawSpecials(){for(const s of SPX){const c=s.col;
 if(s.k=='nova'){const a=1-s.r/78;g.strokeStyle=c;g.globalAlpha=a;g.lineWidth=4;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.stroke();g.lineWidth=1.5;g.strokeStyle='#ffffff';g.beginPath();g.arc(s.x,s.y,s.r*.8,0,7);g.stroke();g.globalAlpha=1;glow(s.x,s.y,s.r+20,c,a*.6)}
 else if(s.k=='fireball'){glow(s.x,s.y,40,'#ff8a3a',.9);g.fillStyle='#ff5a1a';g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill();g.fillStyle='#ffb347';g.beginPath();g.arc(s.x+Math.sin(tick/3)*1.5,s.y,s.r*.7,0,7);g.fill();g.fillStyle='#fff3c0';g.beginPath();g.arc(s.x,s.y,s.r*.35,0,7);g.fill()}
 else if(s.k=='sky'){if(s.t<s.warn){g.globalAlpha=.4+.4*Math.sin(s.t);R(s.x-1,cam.y,2,s.y-cam.y,'#e8e0ff');glow(s.x,s.y,20,c,.6);g.globalAlpha=1}
  else{const a=1-(s.t-s.warn)/14;g.globalAlpha=a;glow(s.x,s.y-20,60,c,.9);g.strokeStyle='#ffffff';g.lineWidth=3;g.beginPath();let px=s.x,py=cam.y-4;g.moveTo(px,py);while(py<s.y){py+=14;px=s.x+(rnd(py+s.t)-.5)*16;g.lineTo(px,Math.min(py,s.y))}g.stroke();g.strokeStyle=c;g.lineWidth=7;g.globalAlpha=a*.35;g.stroke();g.globalAlpha=1}}
 else if(s.k=='reaper'){glow(s.x,s.y,34,c,.7);g.save();g.translate(s.x,s.y);g.scale(Math.sign(s.vx),1);g.fillStyle=c;g.globalAlpha=.85;g.beginPath();g.arc(0,0,22,-1.3,1.3);g.arc(-8,0,18,1.1,-1.1,true);g.fill();g.globalAlpha=1;g.restore()}
 else if(s.k=='glacier'){for(const q of s.sp||[]){const h=Math.min(1,q.t/4)*(q.t<50?1:1-(q.t-50)/20);g.fillStyle='#bff4ff';g.beginPath();g.moveTo(q.x-9,q.y);g.lineTo(q.x-2,q.y-30*h);g.lineTo(q.x+2,q.y-22*h);g.lineTo(q.x+9,q.y);g.fill();g.fillStyle='#ffffff';g.beginPath();g.moveTo(q.x-3,q.y);g.lineTo(q.x-2,q.y-26*h);g.lineTo(q.x+1,q.y);g.fill()}}
 else if(s.k=='moon'){const a=1-s.r/70;glow(s.x,s.y,s.r+14,'#ff3a5a',a*.8);g.strokeStyle='#ff3a5a';g.globalAlpha=a;g.lineWidth=5;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.stroke();g.globalAlpha=1}
 else if(s.k=='hole'){const r=16+Math.sin(tick/5)*2;glow(s.x,s.y,56,'#b070ff',.8);g.fillStyle='#05000a';g.beginPath();g.arc(s.x,s.y,r,0,7);g.fill();g.strokeStyle='#d8a0ff';g.lineWidth=1.5;g.beginPath();g.arc(s.x,s.y,r+2,tick/6,tick/6+4.5);g.stroke()}
 else if(s.k=='meteors'){for(const m of s.st||[]){if(m.done)continue;glow(m.x,m.y,22,'#ffe6a0',.9);g.fillStyle='#fff3c0';g.beginPath();g.arc(m.x,m.y,5,0,7);g.fill();R(m.x-1,m.y-24,2,22,'rgba(255,230,160,.45)')}}
 else if(s.k=='decree'){glow(s.x,s.y-10,30,'#ffd27a',.8);g.fillStyle='#ffd27a';g.beginPath();g.moveTo(s.x-10*Math.sign(s.vx),s.y);g.lineTo(s.x,s.y-26);g.lineTo(s.x+6*Math.sign(s.vx),s.y);g.fill()}}}
// ○ with no Veil on and nobody worn: the special
{const _vi=veilInput;veilInput=function(k){if(k.possP&&!host&&!veil&&me&&!deadT&&!CUR.down){castSpecial();k=Object.assign({},k,{possP:false})}_vi(k)}}
{const _up=update;update=function(k){_up(k);if(me&&me.spcd>0)me.spcd--;if(MP())for(const P of PL)if(P!==CUR&&P.ent&&P.ent.spcd>0)P.ent.spcd--;specialsUpdate()}}
{const _ds=drawShots;drawShots=function(){_ds();drawSpecials()}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);SPX=[]}}
CONTROLS.forEach(r=>{if(r[0]=='POSSESS · LEAVE')r[0]='POSSESS · SPECIAL'});
