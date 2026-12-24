// ===== moving and rotating platforms =====
// Map letters: M = a platform sliding side to side (3 tiles each way), V = one rising and falling (3 tiles each
// way), O = the hub of two platforms turning round it (3 tiles out). They are objects, not tiles: anyone who
// lands on one from above stands on it and is carried along; jump off as usual, or drop through with down + jump.
// The level builder has all three, and Infinite Arcade and the new chapters use them.
let MOVERS=[];
const MV_W=40,MV_H=6,MV_R=3*16;
function setupMovers(){MOVERS=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const c=map[y][x];if(c!='M'&&c!='V'&&c!='O')continue;map[y][x]='.';
 const cx=x*T+8,top=y*T,ph=rnd(x*3.7+y)*6.28;
 if(c=='M')MOVERS.push({k:'h',ax:cx,ay:top,a:ph,sp:6.283/260});
 else if(c=='V')MOVERS.push({k:'v',ax:cx,ay:top,a:ph,sp:6.283/240});
 else for(const o of [0,2.094,4.189])MOVERS.push({k:'r',ax:cx,ay:top+8,a:o,sp:6.283/420,hub:o==0})}
 for(const m of MOVERS){moverPlace(m);m.px=m.x;m.py=m.y}}
function moverPlace(m){if(m.k=='h'){m.x=m.ax+Math.sin(m.a)*MV_R-MV_W/2;m.y=m.ay}else if(m.k=='v'){m.x=m.ax-MV_W/2;m.y=m.ay+Math.sin(m.a)*MV_R}else{m.x=m.ax+Math.cos(m.a)*MV_R-MV_W/2;m.y=m.ay+Math.sin(m.a)*MV_R}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);setupMovers()}}
const mvBodies=()=>typeof partyBodies=='function'?partyBodies():[host||me];
const mvOver=(b,m)=>b.x+b.hw*.6>m.x&&b.x-b.hw*.6<m.x+MV_W;
{const _up=update;update=function(k){
 // move first, carrying whoever is standing on each platform
 for(const m of MOVERS){m.px=m.x;m.py=m.y;m.a+=m.sp;moverPlace(m);const dx=m.x-m.px,dy=m.y-m.py;
  for(const b of mvBodies())if(b&&b.ride===m){if(mvOver(b,m)&&!blocked(b,b.x+dx,m.y-b.hh-.5)){b.x+=dx;b.y=m.y-b.hh-.5}else b.ride=null}}
 _up(k);
 // then land anyone falling onto one
 for(const b of mvBodies()){if(!b)continue;let on=null;
  if(!(b.drop>0)&&(b.vy||0)>=0)for(const m of MOVERS){const feet=b.y+b.hh,prevTop=m.py;
   if(mvOver(b,m)&&feet>=m.y-1.5&&feet<=m.y+Math.max(6,(b.vy||0)+3)&&feet-(b.vy||0)<=Math.max(m.y,prevTop)+2){on=m;break}}
  if(on){const land=!b.ride&&(b.vy||0)>3;b.y=on.y-b.hh-.5;b.vy=0;b.on=true;b.coy=7;b.dj=true;b.airDash=true;b.ride=on;
   if(land&&b===me){b.land=8;sfx('land')}}
  else if(b.ride&&!(b.ride&&mvOver(b,b.ride)&&Math.abs(b.y+b.hh-b.ride.y)<3))b.ride=null}}}
// down + jump drops through, like a beam
{const _pu=playerUpdate;playerUpdate=function(k){const p=me;if(p&&p.ride&&k&&k.d&&k.jumpP){p.ride=null;p.drop=12;p.y+=2;p.on=false;p.coy=0}_pu(k)}}
// ---- drawing ----
function drawMovers(){if(!MOVERS.length)return;const iron=['foundry','spire','mines','lastdoor'].includes(CD.theme),body=iron?'#4a4250':'#5e3c24',lite=iron?'#8a80a0':'#8a5a35',rune=TH.accent||'#c9a0ff';
 for(const m of MOVERS)if(m.k=='r'&&m.hub){// the hub and its spokes
  const o=MOVERS.find(q=>q!==m&&q.k=='r'&&q.ax==m.ax&&q.ay==m.ay);g.strokeStyle='rgba(20,14,30,.9)';g.lineWidth=2;
  for(const q of [m,o])if(q){g.beginPath();g.moveTo(m.ax,m.ay);g.lineTo(q.x+MV_W/2,q.y+2);g.stroke()}
  g.strokeStyle=lite;g.lineWidth=.6;for(const q of [m,o])if(q){g.beginPath();g.moveTo(m.ax,m.ay);g.lineTo(q.x+MV_W/2,q.y+2);g.stroke()}
  g.fillStyle='#120c18';g.beginPath();g.arc(m.ax,m.ay,6,0,7);g.fill();g.strokeStyle=lite;g.lineWidth=1;g.beginPath();g.arc(m.ax,m.ay,5,0,7);g.stroke();
  g.save();g.translate(m.ax,m.ay);g.rotate(m.a);R(-.6,-4,1.2,8,rune);R(-4,-.6,8,1.2,rune);g.restore();glow(m.ax,m.ay,10,rune,.35)}
 for(const m of MOVERS){const X=Math.round(m.x*WS)/WS,Y=Math.round(m.y*WS)/WS;
  // the rail or chain it follows
  if(m.k=='h'){g.fillStyle='rgba(10,6,16,.55)';g.fillRect(m.ax-MV_R-MV_W/2,m.ay+2,MV_R*2+MV_W,1)}
  if(m.k=='v'){g.fillStyle='rgba(10,6,16,.55)';g.fillRect(m.ax-.5,m.ay-MV_R,1,MV_R*2+MV_H)}
  R(X,Y,MV_W,MV_H,'#0a0612');R(X+.5,Y+.5,MV_W-1,MV_H-1.5,body);R(X+.5,Y+.5,MV_W-1,1,lite);
  for(let i=1;i<4;i++)R(X+i*10,Y+1.5,.6,MV_H-2.5,'rgba(0,0,0,.35)');
  R(X+MV_W/2-2,Y+2,4,1.4,rune);glow(X+MV_W/2,Y+3,8,rune,.25);
  if(m.k!='r'){R(X+2,Y+MV_H-.5,2,2.5,body);R(X+MV_W-4,Y+MV_H-.5,2,2.5,body)}}}
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();drawMovers()}}
