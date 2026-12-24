// ===== your presence while veiled, and the VEIL SEER =====
// While you wear the Veil a soft circle rings you: your presence. Moving widens it a little and a dash widens it
// a lot; standing still lets it shrink back. Ordinary foes cannot see you through the Veil, but a Veil Seer
// (map letter v, a pale eye-wisp; at most two in any level) can: if one stays inside your circle for two seconds it
// tears your veil away and calls every foe nearby. It takes only one second, but you are warned at once: the seer
// glows purple the moment it enters your circle, its purple eye fills as it watches, and the controller rumbles.
const VS_MAX=2,VS_BASE=30,VS_SEE=60,VS_PUR='#c070ff';
VARS.v={base:'w',name:'VEIL SEER',hp:7,tint:'#7ff6ff',chase:.8,seer:1};EK.v=Object.assign({},EK.w,VARS.v);ETYPE.v=ETYPE.w;
if(typeof ED_TILES!='undefined'){const i=ED_TILES.findIndex(t=>t[0]=='z');ED_TILES.splice(i+1,0,['v','VEIL SEER  ·  SEES THROUGH THE VEIL  ·  2 AT MOST']);ED_FOE.v='#bffcff'}
let PRES={r:VS_BASE,extra:0};
const seers=()=>foes.filter(f=>f.var=='v'&&f!==host);
{const _sf=spawnFoe;spawnFoe=function(c,x,feetY,alert){if(c=='v'&&seers().length>=VS_MAX)return null;const f=_sf(c,x,feetY,alert);if(f&&c=='v')f.see=0;return f}}
// the level builder will not place a third
{const _es=edSet;edSet=function(L,x,y,c){if(c=='v'&&L.rows&&L.rows.reduce((n,r)=>n+[...r].filter(q=>q=='v').length,0)>=VS_MAX&&edGet(L,x,y)!='v'){if(typeof say=='function'&&!toastT)say('TWO VEIL SEERS AT MOST',90);return}_es(L,x,y,c)}}
{const _up=update;update=function(k){_up(k);if(state!='play'||!me)return;
 const b=me,mv=Math.abs(b.vx||0)>.5,dash=(b.dash||0)>0;
 if(veil>0&&!host){PRES.extra=Math.min(30,PRES.extra+(dash?1.6:mv?.22:0));PRES.extra=Math.max(0,PRES.extra-(mv||dash?0:.18));PRES.r=VS_BASE+PRES.extra}else{PRES.extra=0;PRES.r=VS_BASE}
 // while you are veiled, seers within range come looking for you: they wander in a searching weave and drift
 // closer, so standing still in a corner is not enough. Other foes still cannot find you.
 if(veil>0&&!host)for(const f of seers()){if(f.frz>0||f.spawnT>0)continue;const dx=b.x-f.x,dy=(b.y-8)-f.y,d=Math.hypot(dx,dy);
  if(d<260&&d>PRES.r*.55){f.hunt=(f.hunt||0)+1;const sp=.55+Math.min(.5,f.hunt/600),w=Math.sin(f.hunt/40+f.x*.01)*.9;
   if(f.home0==null){f.home0=f.home;f.homeY0=f.homeY}
   // it hunts on its own: drifting towards you in a searching weave (its usual flight is set aside meanwhile)
   f.st='patrol';f.alert=0;moveX(f,dx/d*sp+(-dy/d)*w*.6);moveY(f,dy/d*sp*.8+(dx/d)*w*.35);f.home=f.x;f.homeY=f.y;f.vx=f.vy=0;f.face=sgn(dx)||f.face;f.searching=1}else f.searching=0}
 else for(const f of seers()){f.hunt=0;f.searching=0;if(f.home0!=null){f.home=lerp(f.home,f.home0,.01);f.homeY=lerp(f.homeY,f.homeY0,.01)}}
 for(const f of seers()){const inside=veil>0&&!host&&Math.hypot(f.x-b.x,f.y-b.y)<PRES.r;
  if(inside){f.see=(f.see||0)+1;if(f.see==1){sfx('alert');finRumble(.45,.25,160)}else if(f.see%15==0)finRumble(.2+.6*f.see/VS_SEE,.2,90);if(f.see>=VS_SEE){f.see=0;endVeil();say('A VEIL SEER SEES YOU!',110);sfx('roar');addShake(8);burst(b.x,b.y,'#bffcff',24,2.4,28,0,true);
    for(const o of foes)if(o!==host&&Math.hypot(o.x-b.x,o.y-b.y)<220){o.alert=260}}}
  else f.see=Math.max(0,(f.see||0)-2)}}}
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();if(!me)return;
 if(veil>0&&!host){const b=me,r=PRES.r,danger=Math.max(0,...seers().map(f=>(f.see||0)/VS_SEE),0),pulse=.5+.5*Math.sin(tick/12);
  g.save();g.strokeStyle=danger>0?`rgba(200,120,255,${.45+danger*.55})`:`rgba(201,160,255,${.22+.08*pulse})`;g.lineWidth=danger>0?1.2:.8;g.setLineDash([3,3]);g.lineDashOffset=-tick/4;
  g.beginPath();g.arc(b.x,b.y-4,r,0,7);g.stroke();g.setLineDash([]);g.globalAlpha=.06+danger*.1;g.fillStyle=danger>0?VS_PUR:'#c9a0ff';g.beginPath();g.arc(b.x,b.y-4,r,0,7);g.fill();g.restore()}
}}
// drawn after the veil's grey tint, so the warning stays purple and easy to see
{const _ds=drawScene;drawScene=function(){_ds();if(!me||!foes)return;g.save();g.translate(-wpx(cam.x),-wpx(cam.y));
 for(const f of seers())if(f.searching&&!(f.see>0)){g.globalAlpha=.6+.4*Math.sin(tick/8);txt('?',f.x,f.y-16,VS_PUR,'center',6);g.globalAlpha=1}
 // the presence circle turns purple while a seer is inside it
 {const d=Math.max(0,...seers().map(f=>(f.see||0)/VS_SEE),0);if(d>0&&veil>0&&!host){g.strokeStyle=`rgba(200,120,255,${.55+d*.45})`;g.lineWidth=1.4;g.setLineDash([3,3]);g.lineDashOffset=-tick/3;g.beginPath();g.arc(me.x,me.y-4,PRES.r,0,7);g.stroke();g.setLineDash([]);g.globalAlpha=.1+d*.12;g.fillStyle=VS_PUR;g.beginPath();g.arc(me.x,me.y-4,PRES.r,0,7);g.fill();g.globalAlpha=1}}
 // each seer's eye fills as it watches you
 for(const f of seers()){const watching=f.see>0&&veil>0;glow(f.x,f.y-2,12,'#bffcff',.35);
  if(watching){const k=f.see/VS_SEE,p=.5+.5*Math.sin(tick/3);glow(f.x,f.y-2,26+k*10,VS_PUR,.55+.3*p);
   g.strokeStyle=VS_PUR;g.lineWidth=1.6;g.beginPath();g.arc(f.x,f.y-18,5,-Math.PI/2,-Math.PI/2+6.283*k);g.stroke();
   g.fillStyle='#f0d8ff';g.beginPath();g.ellipse(f.x,f.y-18,3.4,1.8,0,0,7);g.fill();g.fillStyle=VS_PUR;g.beginPath();g.arc(f.x,f.y-18,1.4+k*.6,0,7);g.fill()}}
 g.restore()}}
// in Infinite Arcade, from the third stretch on, a seer or two watch the road
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);if(!CD||CD.mode!='arcade'||typeof ARCS=='undefined'||!ARCS||ARCS.seg<2||!CD.route)return;
 const n=ARCS.seg>=5?2:1;for(let j=0;j<n;j++){const p=CD.route[Math.floor(CD.route.length*(.35+.35*j))];if(p)spawnFoe('v',p[0]*T+8,(p[1]-4)*T)}}}
