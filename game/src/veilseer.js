// ===== your presence while veiled, and the VEIL SEER =====
// While you wear the Veil a soft circle rings you: your presence. Moving widens it a little and a dash widens it
// a lot; standing still lets it shrink back. Ordinary foes cannot see you through the Veil, but a Veil Seer
// (map letter v, a pale eye-wisp; at most two in any level) can: if one stays inside your circle for two seconds it
// tears your veil away and calls every foe nearby. Its eye fills up as it watches, so you can see it coming.
const VS_MAX=2,VS_BASE=30,VS_SEE=120;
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
 for(const f of seers()){const inside=veil>0&&!host&&Math.hypot(f.x-b.x,f.y-b.y)<PRES.r;
  if(inside){f.see=(f.see||0)+1;if(f.see%30==1)sfx('alert');if(f.see>=VS_SEE){f.see=0;endVeil();say('A VEIL SEER SEES YOU!',110);sfx('roar');addShake(8);burst(b.x,b.y,'#bffcff',24,2.4,28,0,true);
    for(const o of foes)if(o!==host&&Math.hypot(o.x-b.x,o.y-b.y)<220){o.alert=260}}}
  else f.see=Math.max(0,(f.see||0)-2)}}}
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();if(!me)return;
 if(veil>0&&!host){const b=me,r=PRES.r,danger=Math.max(0,...seers().map(f=>(f.see||0)/VS_SEE),0),pulse=.5+.5*Math.sin(tick/12);
  g.save();g.strokeStyle=danger>0?`rgba(191,252,255,${.35+danger*.6})`:`rgba(201,160,255,${.22+.08*pulse})`;g.lineWidth=danger>0?1.2:.8;g.setLineDash([3,3]);g.lineDashOffset=-tick/4;
  g.beginPath();g.arc(b.x,b.y-4,r,0,7);g.stroke();g.setLineDash([]);g.globalAlpha=.06+danger*.1;g.fillStyle=danger>0?'#bffcff':'#c9a0ff';g.beginPath();g.arc(b.x,b.y-4,r,0,7);g.fill();g.restore()}
 // each seer's eye fills as it watches you
 for(const f of seers()){glow(f.x,f.y-2,12,'#bffcff',.35);if(f.see>0){const k=f.see/VS_SEE;g.strokeStyle='#bffcff';g.lineWidth=1.2;g.beginPath();g.arc(f.x,f.y-16,4,-Math.PI/2,-Math.PI/2+6.283*k);g.stroke();
   g.fillStyle='#bffcff';g.beginPath();g.ellipse(f.x,f.y-16,2.2,1.2*k+.3,0,0,7);g.fill()}}}}
// in Infinite Arcade, from the third stretch on, a seer or two watch the road
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);if(!CD||CD.mode!='arcade'||typeof ARCS=='undefined'||!ARCS||ARCS.seg<2||!CD.route)return;
 const n=ARCS.seg>=5?2:1;for(let j=0;j<n;j++){const p=CD.route[Math.floor(CD.route.length*(.35+.35*j))];if(p)spawnFoe('v',p[0]*T+8,(p[1]-4)*T)}}}
