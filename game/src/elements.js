// ===== special attacks hit harder, and each form's element does something of its own =====
// Specials (○) deal 50% more damage, and leave a mark that depends on your form:
//  EMBER BRAND: burns (a few seconds of fire)       STORMCALLER: shocks (stuns, and arcs to two foes nearby)
//  FROSTBOUND: freezes solid for two seconds          GRAVE BLADE: reaps (mana back, sometimes a heart)
//  BLOODMOON: bleeds them and mends you               VOIDWALKER: unmakes (they take 50% more damage for a while)
//  STARFALL: a second starburst on impact             HOLLOW KING: staggers them                VAEL: arcane mark (weakened)
// Guardians are burned, bled and weakened like anyone, but only stagger for a moment.
const ELEM_COL={ember:'#ff8a3a',storm:'#fff08a',frost:'#bfe8ff',grave:'#9affc8',blood:'#ff4a6a',void:'#b070ff',star:'#ffe7a0',crown:'#ffd27a',vael:'#7ff6ff'};
const ELEM_NAME={ember:'BURNING',storm:'SHOCKED',frost:'FROZEN',grave:'REAPED',blood:'BLEEDING',void:'UNMADE',star:'STARSTRUCK',crown:'STAGGERED',vael:'MARKED'};
let ZAPL=[];
function elemApply(t,isBoss,x){const F=CX.form;t.etag=ELEM_NAME[F];t.etagT=50;t.ecol=ELEM_COL[F];
 if(F=='ember'){t.burn=4;t.burnT=24}
 else if(F=='storm'){t.frz=Math.max(t.frz||0,isBoss?24:75);t.shock=40;if(!isBoss){let n=0;for(const o of foes){if(o===t||o===host||n>=2||Math.hypot(o.x-t.x,o.y-t.y)>80)continue;n++;ZAPL.push({x1:t.x,y1:t.y,x2:o.x,y2:o.y,t:14});o.frz=Math.max(o.frz||0,40);o.shock=30;hurtFoe(o,3,t.x,{item:2})}}sfx('bolt')}
 else if(F=='frost'){t.frz=Math.max(t.frz||0,isBoss?40:120);t.chill=isBoss?40:120}
 else if(F=='grave'){if(me){me.mana=Math.min(99,me.mana+8);if(Math.random()<.25&&me.hp<me.maxHp){me.hp++;burst(me.x,me.y,'#9affc8',10,1.6,20,0,true)}}}
 else if(F=='blood'){t.bleed=3;t.bleedT=30;if(me&&me.hp<me.maxHp&&Math.random()<.4){me.hp++;burst(me.x,me.y,'#ff4a6a',10,1.6,20,0,true)}}
 else if(F=='void'||F=='vael'){t.weak=F=='void'?240:150}
 else if(F=='star'){burst(t.x,t.y,'#ffe7a0',18,2.6,24,0,true);if(isBoss)hurtBoss(3,x,{item:2});else hurtFoe(t,3,x,{item:2})}
 else if(F=='crown'){t.frz=Math.max(t.frz||0,isBoss?20:55)}}
{const _hf=hurtFoe;hurtFoe=function(f,n,fromX,src={}){if(f&&f.weak>0)n=Math.ceil(n*1.5);if(src.special){n=Math.ceil(n*1.5)}const r=_hf(f,n,fromX,src);if(src.special&&f&&foes.includes(f))elemApply(f,false,fromX);return r}}
{const _hb=hurtBoss;hurtBoss=function(n,fromX,src={}){if(boss&&boss.weak>0)n=Math.ceil(n*1.5);if(src.special)n=Math.ceil(n*1.5);const r=_hb(n,fromX,src);if(src.special&&boss&&!boss.dead)elemApply(boss,true,fromX);return r}}
function elemTick(t,isBoss){
 if(t.burn>0&&--t.burnT<=0){t.burn--;t.burnT=24;if(isBoss)hurtBoss(1,t.x,{item:2});else hurtFoe(t,1,t.x,{item:2})}
 if(t.bleed>0&&--t.bleedT<=0){t.bleed--;t.bleedT=30;if(isBoss)hurtBoss(1,t.x,{item:2});else hurtFoe(t,1,t.x,{item:2})}
 for(const k of ['weak','shock','chill','etagT'])if(t[k]>0)t[k]--}
{const _up=update;update=function(k){_up(k);if(state!='play')return;for(const f of [...foes])if(f!==host)elemTick(f,false);if(boss&&!boss.dead)elemTick(boss,true);for(const z of ZAPL)z.t--;ZAPL=ZAPL.filter(z=>z.t>0)}}
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();const L=[...foes];if(boss&&!boss.dead)L.push(boss);
 for(const t of L){const h=t.hh||10;
  if(t.burn>0&&tick%3==0)parts.push({x:t.x+(rnd(tick)-.5)*12,y:t.y+h*.3,vx:0,vy:-1,g:0,t:18,m:18,c:'#ff8a3a',glow:true,s:1.4});
  if(t.bleed>0&&tick%6==0)parts.push({x:t.x+(rnd(tick)-.5)*8,y:t.y,vx:0,vy:.6,g:.05,t:20,m:20,c:'#c8203a',s:1});
  if(t.shock>0){g.strokeStyle='rgba(255,240,140,.85)';g.lineWidth=.6;for(let i=0;i<2;i++){g.beginPath();let x=t.x+(rnd(tick+i)-.5)*14,y=t.y-h;g.moveTo(x,y);for(let j=0;j<4;j++){x+=(rnd(tick*3+i+j)-.5)*8;y+=h*.5;g.lineTo(x,y)}g.stroke()}}
  if(t.chill>0){glow(t.x,t.y,16,'#bfe8ff',.4);if(tick%8==0)parts.push({x:t.x+(rnd(tick)-.5)*12,y:t.y-h*.5,vx:0,vy:.3,g:0,t:24,m:24,c:'#ffffff',s:1})}
  if(t.weak>0&&tick%10==0)parts.push({x:t.x+(rnd(tick)-.5)*12,y:t.y-h,vx:0,vy:-.4,g:0,t:22,m:22,c:'#b070ff',glow:true,s:1.2});
  if(t.etagT>0){g.globalAlpha=Math.min(1,t.etagT/12);txt(t.etag,t.x,t.y-h-12-(50-t.etagT)*.2,t.ecol,'center',5.4);g.globalAlpha=1}}
 for(const z of ZAPL){g.strokeStyle=`rgba(255,240,140,${z.t/14})`;g.lineWidth=1.1;g.beginPath();g.moveTo(z.x1,z.y1);for(let i=1;i<5;i++)g.lineTo(lerp(z.x1,z.x2,i/5)+(rnd(tick+i)-.5)*10,lerp(z.y1,z.y2,i/5)+(rnd(tick*2+i)-.5)*10);g.lineTo(z.x2,z.y2);g.stroke()}}}
