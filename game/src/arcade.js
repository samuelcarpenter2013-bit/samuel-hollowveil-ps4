// ===== INFINITE ARCADE =====
// A run that never ends. Each stretch of land is generated from a seed: flats, steps, spike pits, pools,
// beam climbs, pillars, falling platforms and foes, harder the further you go, with the land itself changing
// every stretch. Reaching the end of one flows straight into the next. Three lives; distance and foes score.
// Every stretch is checked before it is used: a walker works out where you can stand and what you can reach
// with a jump and a double jump, and a stretch that can't be crossed is thrown away and made again.
const ARC_W=150,ARC_H=26;
const ARC_THEMES=['crypt','stair','bell','mines','foundry','marsh','choir','frost','library','spire'];
const ARC_NAMES={crypt:'THE SEALED CRYPT',stair:'THE RAVEN STAIR',bell:'THE DROWNED BELLWORKS',mines:'THE HOLLOW MINES',foundry:'THE IRON FOUNDRY',
 marsh:'THE WEEPING MARSH',choir:'THE HOLLOW CHOIR',frost:'THE FROSTFALL PEAKS',library:'THE SUNKEN LIBRARY',spire:'THE SPIRE'};
function arcRng(seed){let s=seed>>>0||1;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// lay one stretch into m (the usual fill/set api); returns the walking route (feet tiles) for tests
function arcLay(m,seed,seg,W=ARC_W,tail=null){const R=arcRng(seed),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[Math.floor(R()*a.length)],d=Math.min(12,seg),route=[];
 const ground=(x0,x1,g)=>{if(x1>x0)m.fill(x0,g,x1-x0,ARC_H-g,'#')};
 const pool=['a','d','b','w',...(d>=1?['e']:[]),...(d>=2?['k','z']:[]),...(d>=4?['y','n','c']:[]),...(d>=6?['q']:[])];
 const foe=(x,g)=>{const k=pick(pool);m.set(x,k=='w'||k=='y'?g-5:g-1,k)};
 m.fill(0,0,2,ARC_H,'#');let gy=19+ri(0,2),x=2;
 ground(2,16,gy);m.set(4,gy-1,'S');m.set(9,gy-1,'C');m.set(7,gy-5,'t');x=16;route.push([14,gy-1]);
 const foeChance=.25+d*.05;
 const stop=tail?W-tail.len:W-20;
 while(x<stop){const r=R();
  if(r<.18){// a flat, maybe guarded
   const n=ri(5,10);ground(x,x+n,gy);if(R()<foeChance)foe(x+ri(2,n-2),gy);if(R()<.2)m.set(x+ri(1,n-1),gy-5,'t');x+=n;route.push([x-1,gy-1])}
  else if(r<.34){// a step up or down
   const g2=Math.max(12,Math.min(22,gy+pick([-2,-2,-1,1,2,3]))),n=ri(4,8);ground(x,x+n,g2);route.push([x+1,g2-1]);gy=g2;if(R()<foeChance*.6)foe(x+n-2,gy);x+=n;route.push([x-1,gy-1])}
  else if(r<.50){// a spike pit; wide ones get a beam or a falling platform halfway
   const g=Math.min(6,ri(2,3+Math.floor(d/3)));m.fill(x,ARC_H-2,g,2,'#');m.fill(x,ARC_H-3,g,1,'^');
   if(g>=5){const mx=x+Math.floor(g/2)-1;m.fill(mx,gy-1,2,1,d>=3&&R()<.5?'F':'=');route.push([mx+.5,gy-2])}
   x+=g;ground(x,x+3,gy);route.push([x+1,gy-1]);x+=3}
  else if(r<.62){// a pool of the land's liquid with beams to hop across
   const n=ri(5,9);m.fill(x,gy,n,1,'~');m.fill(x,gy+1,n,ARC_H-gy-1,'#');for(let k=1;k<n-1;k+=3){m.fill(x+k,gy-2,2,1,'=');route.push([x+k+.5,gy-3])}
   x+=n;ground(x,x+3,gy);route.push([x+1,gy-1]);x+=3}
  else if(r<.74){// a climb on beams, landing on higher ground
   const steps=ri(2,3);let px=x,py=gy;ground(x,x+steps*4+2,gy);for(let k=0;k<steps;k++){px+=3;py-=2;if(py<8)break;m.fill(px,py,3,1,'=');route.push([px+1,py-1])}
   const g2=Math.max(10,py-ri(0,1));x=px+4;ground(x,x+6,g2);route.push([x+1,g2-1]);
   if(g2<gy)m.fill(px+3,g2,1,ARC_H-g2,'#');gy=g2;if(R()<foeChance)foe(x+4,gy);x+=6;route.push([x-1,gy-1])}
  else if(r<.84){// pillars to vault
   const n=ri(7,10);ground(x,x+n,gy);const ph=ri(2,3),pw=ri(1,2),px=x+3;m.fill(px,gy-ph,pw,ph,R()<.3?'x':'#');route.push([px,gy-1-ph]);x+=n;route.push([x-1,gy-1])}
  else if(r<.92){// a strip of floor spikes
   const n=ri(7,10),k=Math.min(3,ri(1,2+Math.floor(d/4)));ground(x,x+n,gy);m.fill(x+3,gy,k,1,'^');route.push([x+2,gy-1]);x+=n;route.push([x-1,gy-1])}
  else if(r<.95&&d>=1){const pick2=R();
   if(pick2<.4){// a wide spike pit, crossed on a gliding platform
    const g=ri(7,9);m.fill(x,gy+3,g,ARC_H-gy-3,'#');m.fill(x,gy+2,g,1,'^');m.set(x+Math.floor(g/2),gy,'M');route.push([x-1,gy-1],[x+g/2,gy-1]);x+=g;ground(x,x+3,gy);route.push([x+1,gy-1]);x+=3}
   else if(pick2<.7&&gy>=15){// a cliff too high to jump, with a lift beside it
    const g2=gy-6;ground(x,x+4,gy);m.set(x+2,gy-3,'V');route.push([x+2,gy-1]);ground(x+4,x+10,g2);route.push([x+5,g2-1]);gy=g2;x+=10;route.push([x-1,gy-1])}
   else{// a pit with a pair of turning platforms over it
    const g=8;m.fill(x,gy+3,g,ARC_H-gy-3,'#');m.fill(x,gy+2,g,1,'^');m.set(x+4,gy-2,'O');route.push([x-1,gy-1],[x+4,gy-5]);x+=g;ground(x,x+3,gy);route.push([x+1,gy-1]);x+=3}}
  else{// a guarded gauntlet
   const n=ri(10,14);ground(x,x+n,gy);foe(x+3,gy);foe(x+n-3,gy);if(d>=5)foe(x+Math.floor(n/2),gy);x+=n;route.push([x-1,gy-1])}}
 if(tail){tail.lay(m,x,gy,route,ground);return route}
 ground(x,W,gy);m.set(W-6,gy-5,'t');m.set(W-5,gy-1,'>');m.fill(W-2,0,2,ARC_H,'#');route.push([W-4.5,gy-1]);
 return route}
// can a stretch be crossed? stand cells + walk/jump/fall reach, from the start to the gate
function arcSolvable(g0){const H=g0.length,W=g0[0].length,sol=c=>c=='#'||c=='x',bad=c=>c=='^'||c=='~';
 const g=g0.map(r=>r.slice()),put=(x,y)=>{if(y>=0&&y<H&&x>=0&&x<W&&g[y][x]=='.')g[y][x]='='};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=g0[y][x];
  if(c=='M')for(let k=-4;k<=4;k++)put(x+k,y);
  if(c=='V')for(const dy of [-3,-2,0,2,3])for(const k of [-1,0,1])put(x+k,y+dy);
  if(c=='O')for(const [a,b] of [[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,-2],[-2,2],[2,2]])for(const k of [-1,0,1])put(x+a+k,y+b)}
 const stand=(x,y)=>y>0&&y<H-1&&!sol(g[y][x])&&!bad(g[y][x])&&(sol(g[y+1][x])||g[y+1][x]=='='||g[y+1][x]=='F');
 let sx=-1,sy=-1,ex=-1,ey=-1;for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(g[y][x]=='S'){sx=x;sy=y}if(g[y][x]=='>'){ex=x;ey=y}}
 if(sx<0||ex<0)return false;const seen=new Set([sx+','+sy]),q=[[sx,sy]];
 const clear=(x0,x1,ytop)=>{for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)for(let y=ytop;y<ytop+2;y++)if(y>=0&&sol(g[y][x]))return false;return true};
 while(q.length){const [x,y]=q.shift();if(x==ex&&y==ey)return true;
  for(let dx=-6;dx<=6;dx++)for(let dy=-5;dy<=8;dy++){const nx=x+dx,ny=y+dy;if(nx<1||nx>=W-1||ny<1||ny>=H-1)continue;
   const k=nx+','+ny;if(seen.has(k)||!stand(nx,ny))continue;const up=-dy,adx=Math.abs(dx);
   if(up>5||up>3&&adx>3||up>0&&adx>5||dy>=0&&adx>6)continue;if(!clear(x,nx,Math.min(y,ny)-(up>0?up:1)))continue;seen.add(k);q.push([nx,ny])}}
 return false}
const ARC={num:'∞',title:'INFINITE ARCADE',sub:'The land goes on for as long as you do',theme:'crypt',music:'gauntlet',w:ARC_W,h:ARC_H,mode:'arcade',hints:[],lore:[],intro:[],after:[],arenas:[],
 seed:1,seg:0,route:[],build(m){this.route=arcLay(m,this.seed,this.seg)}};
const ARC_CH=CHAPTERS.length;CHAPTERS.push(ARC);
let ARCS=null;// the run: {seg,dist,base,kills,lives,score,t,over}
function arcPrepare(seg,runSeed){let s=(runSeed*7919+seg*104729)>>>0;ARC.seg=seg;ARC.theme=ARC_THEMES[seg%ARC_THEMES.length];ARC.music=seg%4==3?'boss':'gauntlet';
 for(let tries=0;tries<12;tries++){ARC.seed=s+tries*31;if(arcSolvable(buildMap(ARC)))return}}
function arcStart(){ARCS={seg:0,base:0,kills:0,lives:3,score:0,t:0,over:false,seed:(Date.now()%100000)|0};arcPrepare(0,ARCS.seed);CS=newProgress();
 fade(()=>{loadChapter(ARC_CH);state='play';fadeIn();songName='';playSong(ARC.music);banner=['INFINITE ARCADE','STRETCH 1  ·  '+ARC_NAMES[ARC.theme],'Run as far as you can'];bannerT=220})}
function arcNext(){const hp=me.hp,mana=me.mana;ARCS.base+=ARC_W-10;ARCS.seg++;arcPrepare(ARCS.seg,ARCS.seed);
 fade(()=>{CS=newProgress();loadChapter(ARC_CH,true);me.hp=Math.min(me.maxHp,hp+1);me.mana=mana;state='play';fadeIn();playSong(ARC.music);
  banner=['STRETCH '+(ARCS.seg+1),ARC_NAMES[ARC.theme],ARCS.seg%4==3?'The land grows angry':''];bannerT=200});state='trans'}
function arcDist(){return ARCS?Math.max(0,Math.floor(ARCS.base+(me?me.x/T:0)-4)):0}
function arcEnd(){if(!ARCS||ARCS.over)return;ARCS.over=true;const dist=arcDist(),score=dist*10+ARCS.kills*50;
 const nb=setBest('arcade',score,(a,b)=>a>b);card('THE RUN ENDS',dist+'M  ·  SCORE '+score+(nb?'  ·  NEW BEST':'  ·  BEST '+bestOf('arcade')));sfx('death');
 setTimeout(()=>{fade(()=>{ARCS=null;state='title';sub='main';menuSel=0;fadeIn();songName='';playSong('title')})},3600)}
// the gate leads on, not out
{const _nc=nextChapter;nextChapter=function(){if(CD&&CD.mode=='arcade'&&ARCS&&!ARCS.over){sfx('select');arcNext();return}_nc()}}
// a fall costs a life and starts the stretch again; the last one ends the run
{const _rs=respawnAtShrine;respawnAtShrine=function(){if(CD&&CD.mode=='arcade'&&ARCS){ARCS.lives--;if(ARCS.lives<=0){arcEnd();return}
  const mana=me.mana;loadChapter(ARC_CH,true);me.mana=mana;fadeIn(40);say(ARCS.lives==1?'LAST LIFE':ARCS.lives+' LIVES LEFT',100);return}_rs()}}
{const _kf=killFoe;killFoe=function(f){_kf(f);if(CD&&CD.mode=='arcade'&&ARCS&&f!==host)ARCS.kills++}}
{const _up=update;update=function(k){_up(k);if(ARCS&&!ARCS.over&&CD&&CD.mode=='arcade')ARCS.t++}}
{const _dh=drawHUD;drawHUD=function(){_dh();if(!ARCS||!CD||CD.mode!='arcade')return;const dist=arcDist(),s=dist+'M   ·   SCORE '+(dist*10+ARCS.kills*50)+'   ·   SPARKS '+(me?Math.max(0,me.hp):0)+' / '+(me?me.maxHp:5);
 R(VW/2-62,3,124,11,'rgba(6,3,10,.75)');R(VW/2-62,13.4,124,.6,'rgba(201,164,106,.6)');txt(s,VW/2,10.5,'#ffd27a','center',4.4)}}
// menu: on the main menu under PLAY, and in EXTRAS
MENUDESC.arcade='An endless, ever-changing land. Run as far as you can.';
{const _mi=menuItems;menuItems=function(){const r=_mi();const lab='INFINITE ARCADE'+(bestOf('arcade')?'   ·   BEST '+bestOf('arcade'):'');
 if(sub=='main'&&state=='title'){const i=r.findIndex(q=>q[1]=='extras');r.splice(i>=0?i:1,0,['INFINITE ARCADE','arcade'])}
 if(sub=='extras')r.splice(0,0,[lab,'arcade']);return r}}
{const _mn=menuInput;menuInput=function(k){if(state=='title'&&(sub=='main'||sub=='extras')&&k.okP){const it=menuItems()[menuSel];if(it&&it[1]=='arcade'){sfx('select');csOpen(true,()=>arcStart());return}}_mn(k)}}
