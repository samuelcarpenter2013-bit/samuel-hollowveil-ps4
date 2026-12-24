// ===== every defeat feeds your mana, combos feed it more, and strikes can land critical hits =====
// Whatever brings a foe down (a strike, a bolt, a special, an item, spikes, another foe), blue orbs burst out
// and fly into the nearest player's mana. Keep hitting without a pause and your hit chain grows: the longer the
// chain when a foe falls, the more orbs it gives. Any hit you land has a 15% chance to be critical (double damage).
const CRIT=.15;let MORBS=[],CRITS=[];
function chainOf(){return me&&me.chainT>0?me.chain||0:0}
function hitMark(f,n,src){if(!me||src.item==2)return n;me.chain=(me.chainT>0?me.chain||0:0)+1;me.chainT=110;
 if(Math.random()<CRIT){n*=2;CRITS.push({x:f.x,y:f.y-(f.hh||10)-6,t:40});hitStop(3);sfx('hitBoss');burst(f.x,f.y,'#ffe07a',10,2.2,18,0,true)}return n}
{const _hf=hurtFoe;hurtFoe=function(f,n,fromX,src={}){if(f&&f!==host&&!(f.spawnT>0))n=hitMark(f,n,src);return _hf(f,n,fromX,src)}}
{const _hb=hurtBoss;hurtBoss=function(n,fromX,src={}){if(boss&&!boss.dead&&!boss.intro&&!boss.ghost)n=hitMark(boss,n,src);return _hb(n,fromX,src)}}
{const _kf=killFoe;killFoe=function(f){const was=foes.includes(f)&&f!==host;_kf(f);if(!was)return;const n=3+Math.min(5,Math.floor(chainOf()/3));
 for(let i=0;i<n;i++){const a=rnd(tick+i*2.3)*6.283,s=1.2+rnd(tick*1.3+i)*1.8;MORBS.push({x:f.x,y:f.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,t:0,v:4})}}}
{const _pu=playerUpdate;playerUpdate=function(k){_pu(k);if(me&&me.chainT>0)me.chainT--}}
function orbTargets(){return MP()?PL.filter(P=>P.ent&&!P.down).map(P=>P.ent):me?[me]:[]}
{const _up=update;update=function(k){_up(k);if(state!='play')return;const T2=orbTargets();
 for(const o of MORBS){o.t++;if(o.t<16){o.x+=o.vx;o.y+=o.vy;o.vx*=.9;o.vy*=.9;continue}
  let tg=null,bd=1e9;for(const e of T2){const d=Math.hypot(e.x-o.x,e.y-o.y);if(d<bd){bd=d;tg=e}}if(!tg)continue;
  const sp=Math.min(9,2+o.t*.12),dx=tg.x-o.x,dy=tg.y-4-o.y,d=Math.hypot(dx,dy)||1;o.x+=dx/d*sp;o.y+=dy/d*sp;
  if(d<8){o.dead=1;tg.mana=Math.min(99,(tg.mana||0)+o.v);if(tick%3==0)sfx('orb')}}
 MORBS=MORBS.filter(o=>!o.dead&&o.t<400);for(const c of CRITS)c.t--;CRITS=CRITS.filter(c=>c.t>0)}}
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();
 for(const o of MORBS){glow(o.x,o.y,7,'#5ac8ff',.7);R(o.x-1,o.y-1,2,2,'#dff6ff')}
 for(const c of CRITS){const a=Math.min(1,c.t/12);g.globalAlpha=a;txt('CRIT!',c.x,c.y-(40-c.t)*.5,'#ffe07a','center',6.2);g.globalAlpha=1}}}
// the hit chain, while it lasts
{const _dh=drawHUD;drawHUD=function(){_dh();if(!me||MP()||state!='play')return;const c=chainOf();if(c<3)return;const a=Math.min(1,me.chainT/20);g.globalAlpha=a;
 txt(c+' HIT CHAIN',VW/2,30,c>=12?'#ffe07a':c>=6?'#7ff6ff':'#c9b8ff','center',4.6);R(VW/2-20,33,40*me.chainT/110,.8,'#7ff6ff');g.globalAlpha=1}}
