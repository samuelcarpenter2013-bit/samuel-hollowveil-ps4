// bot: follow waypoints (tile x, tile y of the row the feet stand in) through each part
const ROUTES=[
 [[19,21],[23,18],[30,21],[35,21],[37,19],[40,17],[45,21],[48,18],[53,17],[58,18],[63,21],[73,21],[75,18],[80,15],[85,12],[99,12],[101,21],[115,21],[132.6,21]],
 [[16,21],[24,21],[33,18],[37,15],[42,13],[47,21],[50,18],[56,18],[62,21],[95,21],[101,21],[115,21],[132.6,21]],
 [[15,21],[24,21],[34,18],[43,18],[47,18],[52,17],[57,18],[63,21],[73,21],[75,18],[80,15],[85,12],[99,12],[101,21],[115,21],[132.6,21]],
 [[16,21],[24,21],[28,21],[36,21],[41,18],[47,15],[53,12],[60,12],[67,21],[69,21],[77,21],[83,21],[90,21],[101,21],[115,21],[132.6,21]]];
const B={X:0,SQ:2,RIGHT:15,LEFT:14,UP:12};
let dbl=false,act=0,wp=0,started=-1,jt=0,stuck=0,lastX=0,log=[],fails=0;
function setPad(b,v){N.pads[1+b]=v?1:0}
function start(k){act=k;wp=0;CS=newProgress();loadChapter(ACT0+k);state='play';me.inv=0;MOD.onehit=1;MOD.god=1;started=0;stuck=0}
__testFrame=f=>{const p=N.pads;p[0]=1;for(let i=0;i<18;i++)p[1+i]=0;
 if(f==5)start(0);
 if(started<0)return;
 if(state=='story'||state=='cut'){if(f%6==0)setPad(B.X,1);return}
 if(state!='play')return;
 started++;
 if(CH!=ACT0+act||started>9000){log.push('act '+act+(CH!=ACT0+act?' CLEARED in '+(started/60).toFixed(0)+'s, deaths/resets '+fails:' TIMED OUT at wp '+wp+' x='+(me.x/16).toFixed(1)+' y='+(me.y/16).toFixed(1)));
  if(act<3){start(act+1);return}console.log(log.join('\n'));N.quit();return}
 const R=ROUTES[act],[tx,ty]=R[Math.min(wp,R.length-1)],mx=me.x/16,my=(me.y+me.hh)/16-1;
 // arena: fight until clear
 if(arena&&!arena.boss){const fo=foes.filter(q=>q!==host&&q.arena);if(fo.length){const t=fo.reduce((a,b)=>Math.abs(a.x-me.x)<Math.abs(b.x-me.x)?a:b);const dx=t.x-me.x;
   if(t.y<me.y-30&&me.on&&jt==0)jt=1;if(jt<0)jt++;if(jt>0){jt++;if(jt<22||jt>24&&jt<40)setPad(B.X,1);if(jt>40||me.on&&jt>8)jt=-5}
   if(Math.abs(dx)>20)setPad(dx>0?B.RIGHT:B.LEFT,1);else if(me.face!=Math.sign(dx))setPad(dx>0?B.RIGHT:B.LEFT,1);if(f%8<4)setPad(B.SQ,1);return}}
 const dx=tx-mx,dy=ty-my;
 if(me.on&&dy<-6&&wp>0&&jt==0){wp--;return}
 if(Math.abs(dx)<.7&&Math.abs(dy)<1.6&&me.on){wp++;return}
 if(Math.abs(dx)>.3&&!(!me.on&&dy<-.3&&(me.y+me.hh)/16-1>ty+.2&&Math.abs(dx)<1.2))setPad(dx>0?B.RIGHT:B.LEFT,1);
 // jump when the next point is higher, or the ground ahead is a hazard or a gap
 const dir=Math.sign(dx)||1,ahead=[1,2].map(n=>tileP(me.x+dir*n*16,me.y+me.hh+4)),hazard=ahead.some(c=>c=='^'||c=='~'||c=='.'||c=='|');
 if(jt<0)jt++;
 if(me.on&&jt==0&&(dy<-.8&&Math.abs(dx)<6||hazard&&dy>-0.5&&Math.abs(dx)>1)){jt=1;dbl=dy<-2.6||hazard&&Math.abs(dx)>4}
 if(jt>0){jt++;if(jt<22)setPad(B.X,1);else if(jt==22){}else if(jt<40&&me.vy>-.5&&dbl)setPad(B.X,1);if(jt>40||me.on&&jt>8)jt=-5}
 if(Math.abs(me.x-lastX)<.05&&!me.on===false){stuck++;if(stuck>60&&jt==0){jt=1;stuck=0}}else stuck=0;lastX=me.x;
 if(me.hp<=0||deadT)fails++};
{const _hh=hazardHit;hazardHit=function(e){fails++;_hh(e)}}
