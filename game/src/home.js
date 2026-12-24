// ===== THE HOME ISLAND: a small, peaceful island with three merchants, and the inventory =====
// Reach it from the title menu (HOME ISLAND) or from its island at the start of the world map.
// Money is GLIMMER (✦): foes, chests, guardians and cleared chapters all drop some. It is kept with your other progress.
// The inventory (the BAG) holds 12: three pages of 4 (R1 flips the page). Hold L2 for the power wheel,
// press R2 to swap to the bag, tilt the stick to pick, let go of L2 to use it. On a keyboard: hold TAB, press SHIFT.
// ---------------- saved data ----------------
function cxHome(){if(!CX)return;if(CX.glim==null)CX.glim=60;if(!Array.isArray(CX.bag))CX.bag=[];if(!CX.up)CX.up={};CX.bagN=12;while(CX.bag.length<CX.bagN)CX.bag.push(null);if(CX.bag.length>CX.bagN){const extra=CX.bag.splice(CX.bagN).filter(q=>q);for(const q of extra)for(let n=0;n<q.n;n++){const i=CX.bag.findIndex(b=>!b||(b.id==q.id&&b.n<STACK));if(i<0){CX.glim+=Math.ceil(ITEMS[q.id].price/2)}else if(CX.bag[i])CX.bag[i].n++;else CX.bag[i]={id:q.id,n:1}}}}
function glimAdd(n,x,y){cxHome();CX.glim+=n;GLT=150;coinBurst(n,x??(me?me.x:0),y??(me?me.y-14:0))}
let GLP=[],GLT=0;
// ---------------- what you can carry ----------------
const ITEMS={
 draught:{name:'HEALING DRAUGHT',desc:'Mends two hearts.',price:15,col:'#ff5a6a',use(){if(me.hp>=me.maxHp)return 'YOU ARE ALREADY WHOLE';me.hp=Math.min(me.maxHp,me.hp+2);sfx('heal');burst(me.x,me.y,'#ff8a9a',18,2,26,0,true)}},
 elixir:{name:'GREATER ELIXIR',desc:'Mends every heart and fills your mana.',price:40,col:'#ffd27a',use(){if(me.hp>=me.maxHp&&me.mana>=99)return 'YOU ARE ALREADY WHOLE';me.hp=me.maxHp;me.mana=99;sfx('heal');burst(me.x,me.y,'#ffe0a0',26,2.4,30,0,true)}},
 vial:{name:'MANA VIAL',desc:'Fills your mana for bolts and specials.',price:20,col:'#5aa8ff',use(){me.mana=99;sfx('orb');burst(me.x,me.y,'#8ac8ff',18,2,24,0,true)}},
 incense:{name:'VEIL INCENSE',desc:'Your veil is ready again at once.',price:25,col:'#c070ff',use(){veil=0;cool=0;sfx('veil');burst(me.x,me.y,'#d890ff',18,2,24,0,true)}},
 tonic:{name:'EMBER TONIC',desc:'Your strikes deal double damage for 20 seconds.',price:30,col:'#ff8a3a',use(){me.bTonic=1200;sfx('flare');burst(me.x,me.y,'#ffb060',22,2.4,26,0,true)}},
 feather:{name:'SWIFT FEATHER',desc:'Run much faster for 20 seconds.',price:25,col:'#e8f4ff',use(){me.bSwift=1200;sfx('swoop');burst(me.x,me.y,'#ffffff',16,2,22,0,true)}},
 ward:{name:'WARD CHARM',desc:'A shield that stops the next three hits.',price:35,col:'#7ff6ff',use(){me.bWard=3;sfx('parry');burst(me.x,me.y,'#7ff6ff',22,2.2,26,0,true)}},
 thunder:{name:'THUNDER FLASK',desc:'Lightning strikes every foe near you.',price:30,col:'#fff08a',use(){let n=0;for(const f of [...foes])if(f!==host&&Math.abs(f.x-me.x)<200&&Math.abs(f.y-me.y)<120){hurtFoe(f,6,me.x,{item:1});ZAPS.push({x:f.x,y:f.y,t:16});n++}
  if(boss&&!boss.dead&&!boss.intro&&Math.abs(boss.x-me.x)<220){hurtBoss(10,me.x,{item:1});ZAPS.push({x:boss.x,y:boss.y,t:16});n++}addShake(10);sfx('bolt');if(!n)return 'NOTHING TO STRIKE NEAR YOU'}},
 sand:{name:'STILLWATER SAND',desc:'Freezes nearby foes for 5 seconds (a guardian for 2).',price:45,col:'#d8c080',use(){let n=0;for(const f of foes)if(f!==host&&Math.abs(f.x-me.x)<240){f.frz=300;n++}if(boss&&!boss.dead&&!boss.intro){boss.frz=120;n++}sfx('tele');FREEZE=40;if(!n)return 'NOTHING HERE TO FREEZE'}},
 plume:{name:'PHOENIX PLUME',desc:'Carry it lit: the next fall that would end you, you rise again.',price:80,col:'#ff6a3a',use(){if(me.bPlume)return 'A PLUME ALREADY BURNS';me.bPlume=1;sfx('shrine');burst(me.x,me.y,'#ff8a3a',26,2.4,30,0,true)}}};
const ITEM_IDS=Object.keys(ITEMS),STACK=5;
let ZAPS=[],FREEZE=0;
function bagAdd(id){cxHome();for(const s of CX.bag)if(s&&s.id==id&&s.n<STACK){s.n++;return true}const i=CX.bag.findIndex(s=>!s);if(i<0)return false;CX.bag[i]={id,n:1};return true}
let BAG_INF=null;function BAG(){if(typeof MOD!='undefined'&&MOD.items){if(!BAG_INF)BAG_INF=[...ITEM_IDS.map(id=>({id,n:99,inf:1})),null,null];return BAG_INF}return CX.bag}
function bagUse(i){cxHome();const s=BAG()[i];if(!s){sfx('deny');say('AN EMPTY SLOT',70);return}const it=ITEMS[s.id],no=it.use();if(no){sfx('deny');say(no,100);return}
 if(!s.inf){s.n--;if(s.n<=0)CX.bag[i]=null;saveX()}say(it.name,90)}
// ---------------- what the items and upgrades do ----------------
{const _hf=hurtFoe;hurtFoe=function(f,n,fromX,src={}){if(me&&!src.item){n+=CX&&CX.up?CX.up.edge||0:0;if(me.bTonic>0)n*=2}return _hf(f,n,fromX,src)}}
{const _hb=hurtBoss;hurtBoss=function(n,fromX,src={}){if(me&&!src.item){n+=CX&&CX.up?CX.up.edge||0:0;if(me.bTonic>0)n*=2}return _hb(n,fromX,src)}}
{const _hm=hurtMe;hurtMe=function(n,fromX){if(state=='play'&&me&&!(me.inv>0)&&!(me.dash>3)&&!deadT){
  if(me.bWard>0){me.bWard--;me.inv=50;sfx('parry');burst(me.x,me.y,'#7ff6ff',16,2,22,0,true);say(me.bWard?'THE WARD HOLDS  ·  '+me.bWard+' LEFT':'THE WARD BREAKS',80);return}
  if(me.bPlume&&me.hp-n<=0&&!MOD.god){me.bPlume=0;me.hp=me.maxHp;me.inv=150;addShake(16);sfx('shrine');burst(me.x,me.y,'#ff8a3a',40,3,40,0,true);card('THE PLUME BURNS','You rise again');return}}
 _hm(n,fromX)}}
{const _pu=playerUpdate;playerUpdate=function(k){_pu(k);if(!me||host)return;
 for(const b of ['bTonic','bSwift'])if(me[b]>0)me[b]--;
 const bonus=((CX&&CX.up&&CX.up.soles)||0)*.12+(me.bSwift>0?.4:0);if(bonus&&Math.abs(me.vx)>.2)moveX(me,me.vx*bonus)}}
{const _fu=foeUpdate;foeUpdate=function(f){if(f.frz>0){f.frz--;if(f.frz%10==0)parts.push({x:f.x+(rnd(tick)-.5)*12,y:f.y-6,vx:0,vy:-.3,g:0,t:20,m:20,c:'#d8f0ff',glow:true,s:1});return}_fu(f)}}
{const _bu=bossUpdate;bossUpdate=function(b){if(b.frz>0&&!b.dead){b.frz--;return}_bu(b)}}
// ---------------- earning glimmer ----------------
{const _kf=killFoe;killFoe=function(f){const hit=f!==host&&foes.includes(f);_kf(f);if(hit&&CD&&!CD.edit)glimAdd(2,f.x,f.y-10)}}
{const _bd=bossDefeat;bossDefeat=function(){_bd();if(boss)glimAdd(40,boss.x,boss.y-20)}}
{const _oc=openChest;openChest=function(c){_oc(c);glimAdd(10,c.x,c.y-14)}}
{const _nc=nextChapter;nextChapter=function(){if(CD&&CD.mode=='home'){homeLeave();return}if(CD&&!CD.mode&&!CD.edit&&state=='play')glimAdd(15);_nc()}}
// ---------------- the inventory ring, swapped in from the power wheel ----------------
function stickAngle(k){try{const d=CUR&&CUR.dev;let p=null;const L=[...(navigator.getGamepads?navigator.getGamepads():[])].filter(x=>x);
  if(d&&d.t=='pad')p=L.find(q=>q.index==d.i)||L[d.i];else if(!d||d.t=='any')p=L[0];
  if(p&&p.axes){const x=p.axes[0]||0,y=p.axes[1]||0;if(Math.hypot(x,y)>.55)return Math.atan2(y,x)}}catch(e){}
 const x=(k.r?1:0)-(k.l?1:0),y=(k.d?1:0)-(k.u?1:0);return (x||y)?Math.atan2(y,x):null}
const BAG_PAGE=4,BAG_PAGES=3,BAG_ANG=i=>i*Math.PI/2-Math.PI/2;
function invWheel(k){if(host||!me)return false;cxHome();
 if(wheelOpen&&k.dashP){me.invMode=!me.invMode;sfx('card');if(me.invMode){me.invSel=me.invSel||0;me.invT=0;if(!CX.invSeen){CX.invSeen=1;saveX()}}return 'hold'}
 if(!me.invMode)return false;me.invT=(me.invT||0)+1;
 if(k.wheel){const pg=Math.floor(me.invSel/BAG_PAGE);let i=me.invSel%BAG_PAGE;
  if(k.tabRP||k.tabLP){me.invSel=((pg+(k.tabLP?BAG_PAGES-1:1))%BAG_PAGES)*BAG_PAGE+i;me.invFlip=10;sfx('card');wheelT++;return 'hold'}
  const a=stickAngle(k);if(a!=null){let best=0,bd=9;for(let j=0;j<BAG_PAGE;j++){const d=Math.abs(((a-BAG_ANG(j))%6.283+9.425)%6.283-3.1416);if(d<bd){bd=d;best=j}}if(best!=i){i=best;sfx('menu')}}
  me.invSel=pg*BAG_PAGE+i;wheelT++;return 'hold'}
 wheelOpen=false;me.invMode=false;bagUse(me.invSel);return 'used'}
function itemIcon(id,x,y,s=1){const c=(ITEMS[id]||{}).col||'#fff';g.save();g.translate(x,y);g.scale(s,s);
 const bottle=(w,h,col)=>{R(-w/2,-h/2+1.5,w,h-1.5,col);R(-w/2+.6,-h/2+2,1,h-3,'rgba(255,255,255,.45)');R(-1,-h/2-.5,2,2.2,'#c8b890');R(-1.4,-h/2-1.3,2.8,1,'#8a6a40')};
 switch(id){
  case 'draught':bottle(5,7,c);break;case 'elixir':bottle(6,8,c);R(-.5,-1,1,3,'#fff');R(-1.5,0,3,1,'#fff');break;case 'vial':bottle(4,7,c);break;
  case 'incense':R(-.5,-4,1,8,'#8a6a5a');R(-.7,-4.6,1.4,1,'#ffb070');g.globalAlpha=.6;R(-1+Math.sin(tick/9),-7,1,2,'#d8b0ff');R(.5+Math.sin(tick/7),-9,1,2,'#c090ff');break;
  case 'tonic':g.fillStyle=c;g.beginPath();g.arc(0,1.5,3,0,7);g.fill();R(-1,-4,2,3,c);R(-1.2,-4.6,2.4,.8,'#8a6a40');R(-1.5,.5,1,1,'#fff6c0');break;
  case 'feather':g.strokeStyle=c;g.lineWidth=.6;g.beginPath();g.moveTo(-3,4);g.quadraticCurveTo(0,-1,3,-5);g.stroke();g.fillStyle=c;g.beginPath();g.ellipse(.6,-1,1.6,4,.7,0,7);g.fill();break;
  case 'ward':g.fillStyle=c;g.beginPath();g.moveTo(0,-4.5);g.lineTo(3.5,0);g.lineTo(0,4.5);g.lineTo(-3.5,0);g.fill();R(-1,-1,2,2,'#0b0812');break;
  case 'thunder':bottle(5,7,'#5a5a3a');g.fillStyle=c;g.beginPath();g.moveTo(.5,-3);g.lineTo(-1.5,.5);g.lineTo(0,.5);g.lineTo(-.5,3.5);g.lineTo(1.6,-.5);g.lineTo(0,-.5);g.fill();break;
  case 'sand':R(-2.5,-4,5,1,'#8a6a40');R(-2.5,3,5,1,'#8a6a40');g.fillStyle=c;g.beginPath();g.moveTo(-2,-3);g.lineTo(2,-3);g.lineTo(0,0);g.lineTo(2,3);g.lineTo(-2,3);g.lineTo(0,0);g.fill();break;
  case 'plume':glow(0,0,7,c,.5);g.fillStyle=c;g.beginPath();g.ellipse(0,-.5,1.8,4.5,-.5,0,7);g.fill();g.fillStyle='#ffd27a';g.beginPath();g.ellipse(.6,-1.5,.8,2.5,-.5,0,7);g.fill();break;
  case 'mask':g.fillStyle='#ff5a6a';g.beginPath();g.moveTo(0,3.5);g.bezierCurveTo(-5,0,-3,-4.5,0,-2);g.bezierCurveTo(3,-4.5,5,0,0,3.5);g.fill();break;
  case 'edge':R(-.6,-5,1.2,7,'#d8e0f0');R(-2.5,2,5,1,'#c9a46a');R(-.5,3,1,2,'#6a4a2a');break;
  case 'soles':R(-2.5,-3,3,5,'#8a5a3a');R(-2.5,1.5,5.5,2,'#6a3a24');R(1,-2,2.4,.6,'#e8f4ff');R(1.6,-.8,2,.6,'#e8f4ff');break;
  case 'bag':g.fillStyle='#8a6a3a';g.beginPath();g.ellipse(0,1,3.6,3.2,0,0,7);g.fill();R(-1.5,-3.5,3,1.6,'#6a4a2a');R(-.5,-.5,1,1,'#ffd27a');break;
  case 'rest':g.fillStyle='#5fd8a0';g.beginPath();g.ellipse(-1.2,.5,2.4,3.6,-.6,0,7);g.fill();g.fillStyle='#ff8a9a';g.beginPath();g.ellipse(1.4,.5,2.4,3.6,.6,0,7);g.fill();break}
 g.restore()}
{const _dw=drawWheelAround;drawWheelAround=function(P,box){if(!me||!me.invMode){_dw(P,box);
  // how to get to the bag, under the power wheel
  const b=host||me,cx=box?box[0]+box[2]/2:clamp((b.x-cam.x)*UVW*WZ/WVW,60,VW-60),cy=box?box[1]+box[3]/2-4:clamp((b.y-6-cam.y)*UVH*WZ/WVH,50,VH-50);
  g.globalAlpha=Math.min(1,(wheelT||0)/10);R(cx-34,cy-49,68,8,'rgba(6,2,12,.75)');txt(padOn?'R2  ·  OPEN YOUR BAG':'SHIFT  ·  OPEN YOUR BAG',cx,cy-43.5,'#ffd27a','center',3.4);g.globalAlpha=1;return}
 cxHome();const b=host||me,RX=40,RY=30,a=Math.min(1,(me.invT||0)/8),e=ease(a),pg=Math.floor(me.invSel/BAG_PAGE),fl=me.invFlip>0?me.invFlip--/10:0;
 const cx=box?box[0]+box[2]/2:clamp((b.x-cam.x)*UVW*WZ/WVW,RX+20,VW-RX-20),cy=box?box[1]+box[3]/2-4:clamp((b.y-6-cam.y)*UVH*WZ/WVH,RY+24,VH-RY-36);
 g.globalAlpha=a;const bg=g.createRadialGradient(cx,cy,RY*.6,cx,cy,RX+40);bg.addColorStop(0,'rgba(10,6,4,.6)');bg.addColorStop(1,'rgba(10,6,4,0)');g.fillStyle=bg;g.fillRect(cx-RX-46,cy-RX-46,RX*2+92,RX*2+92);
 g.strokeStyle='rgba(255,210,122,.18)';g.lineWidth=5;g.beginPath();g.ellipse(cx,cy,RX*e,RY*e,0,0,7);g.stroke();
 for(let j=0;j<BAG_PAGE;j++){const idx=pg*BAG_PAGE+j,an=BAG_ANG(j),x=cx+Math.cos(an)*RX*e,y=cy+Math.sin(an)*RY*e-fl*4,on=idx==me.invSel,s=BAG()[idx],r=on?10:8;
  if(on)glow(x,y,22,s?ITEMS[s.id].col:'#8a7a6a',.7);g.fillStyle='#0f0a08';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle=on?'#ffd27a':s?'#8a6a40':'#3a2e24';g.lineWidth=on?1.2:.7;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
  if(s){itemIcon(s.id,x,y,on?1.2:.95);if(s.inf)txt('∞',x+r-1,y+r,'#ffd27a','center',3.6);else if(s.n>1)txt('×'+s.n,x+r-1,y+r,'#fff7ea','center',3.2)}else R(x-.5,y-.5,1,1,'#3a2e24')}
 // the page you are on
 for(let p=0;p<BAG_PAGES;p++){const px=cx-8+p*8,py=cy-RY-20;g.fillStyle=p==pg?'#ffd27a':'#3a2e24';g.beginPath();g.arc(px,py,2,0,7);g.fill()}
 txt('PAGE '+(pg+1)+' / '+BAG_PAGES+'   ·   '+(padOn?'R1':'E')+' NEXT PAGE',cx,cy-RY-12,'#ffd27a','center',3.4);
 // the middle: what's in the chosen slot
 const s=BAG()[me.invSel],it=s&&ITEMS[s.id];
 const ly=cy+RY+16,w=Math.max(96,(it?it.desc.length:16)*3.1+16);R(cx-w/2,ly-8,w,22,'rgba(10,6,4,.88)');R(cx-w/2,ly-8,w,.6,'#ffd27a');
 txt(it?it.name:'AN EMPTY SLOT',cx,ly-1.5,it?'#fff7ea':'#8a7a6a','center',4.2);txt(it?it.desc:'Buy things on the Home Island.',cx,ly+4.5,'#c8bcd8','center',3.2);
 txt(padOn?'STICK PICK  ·  R1 PAGE  ·  LET GO OF L2 TO USE  ·  R2 POWERS':'ARROWS PICK  ·  E PAGE  ·  LET GO OF TAB TO USE  ·  SHIFT POWERS',cx,ly+11,'#8a7a98','center',3);
 txt('✦ '+CX.glim,cx,cy+1,'#ffd27a','center',4);g.globalAlpha=1}}
// ---------------- coins: they burst out of what you defeat and fly into your sack ----------------
// The sack shows your total, then fades. On the Home Island it stays, at the bottom of the screen (single player);
// with friends, every player has a small sack and total beside their hearts.
let COINS=[],SACKT=0,SACKP=0;
function coinBurst(n,x,y){const k=Math.min(n,14),v=n/k;for(let i=0;i<k;i++){const a=-Math.PI/2+(rnd(tick+i*3.1)-.5)*2.4,s=1.6+rnd(tick*1.7+i)*2.2;COINS.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,t:0,ph:0,val:v,spin:rnd(i)*6})}sfx('orb')}
function sackPos(){if(MP()){return [30,30]}return CD&&CD.mode=='home'?[VW/2-20,VH-11]:[42,45]}
function coinsUpdate(){for(const c of COINS){c.t++;c.spin+=.25;
  if(c.ph==0){c.vy+=.18;c.x+=c.vx;c.y+=c.vy;c.vx*=.97;if(solidP(c.x,c.y+2)&&c.vy>0){c.vy*=-.45;c.y-=1}if(c.t>28+((c.spin*7)|0)%10){c.ph=1;c.sx=(c.x-cam.x)*UVW*WZ/WVW;c.sy=(c.y-cam.y)*UVH*WZ/WVH;c.t=0}}
  else{const [tx,ty]=sackPos(),k=Math.min(1,c.t/24),e=k*k;c.ux=lerp(c.sx,tx,e);c.uy=lerp(c.sy,ty,e)-Math.sin(k*3.14)*18;if(k>=1){c.dead=1;SACKT=140;SACKP=10;if(rnd(tick)>.5)sfx('menu')}}}
 COINS=COINS.filter(c=>!c.dead);if(SACKT>0&&!COINS.length)SACKT--;if(SACKP)SACKP--}
{const _up=update;update=function(k){_up(k);if(state=='play')coinsUpdate()}}
function coinDraw(x,y,spin,s=1){const w=Math.abs(Math.cos(spin))*2.4*s+.4;g.fillStyle='#b8862a';g.beginPath();g.ellipse(x,y,w+.5,2.9*s,0,0,7);g.fill();g.fillStyle='#ffd27a';g.beginPath();g.ellipse(x,y,w,2.4*s,0,0,7);g.fill();if(w>1.4)R(x-.4,y-1.2*s,.8,2.4*s,'#fff2b0')}
function sackDraw(x,y,total,a,small){g.globalAlpha=a;const s=small?.75:1,b=SACKP?1+SACKP/30:1;g.save();g.translate(x,y);g.scale(s*b,s*b);
 glow(0,-2,12,'#ffd27a',.25);g.fillStyle='#7a5430';g.beginPath();g.moveTo(-5,-4);g.quadraticCurveTo(-8,4,-4,5);g.lineTo(4,5);g.quadraticCurveTo(8,4,5,-4);g.fill();
 R(-3,-6,6,2,'#5a3a20');R(-2,-8,4,2,'#7a5430');R(-4,-4.5,8,1,'#c9a046');txt('✦',0,2.2,'#ffd27a','center',4);g.restore();
 txt(''+total,x+9*s,y+2,'#fff7ea','left',small?3.6:4.6);g.globalAlpha=1}
// the coins themselves: bursting in the world, then flying through the screen to the sack
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();for(const c of COINS)if(c.ph==0)coinDraw(c.x,c.y,c.spin,.9)}}
{const _dh=drawHUD;drawHUD=function(){_dh();if(!CD||!me||state=='cut')return;cxHome();const pend=Math.round(COINS.reduce((n,c)=>n+c.val,0)),shown=CX.glim-pend;
 if(!MP()&&!SHOP){const home=CD.mode=='home',a=home?1:Math.min(1,SACKT/25+(COINS.length?1:0)+(wheelOpen?1:0));const [x,y]=sackPos();if(a>0){if(home){R(x-10,y-9,46,15,'rgba(6,2,12,.6)')}sackDraw(x,y,shown,a)}}
 for(const c of COINS)if(c.ph==1)coinDraw(c.ux,c.uy,c.spin,1.1)}}
// with friends: a small sack beside every player's hearts
{const _ch=drawCornerHUD;drawCornerHUD=function(P){_ch(P);if(!me||P.down)return;cxHome();const sx=P.i%2?-1:1,bottom=P.i>=2,e0=25+me.maxHp*7.5+4,x=sx>0?e0+24:VW-e0-24-22,y=bottom?VH-16:7;
 const pend=Math.round(COINS.reduce((n,c)=>n+c.val,0));sackDraw(x,y+1,CX.glim-pend,1,true)}}
// your special move's three charges, beside your health
{const _pu=playerUpdate;playerUpdate=function(k){_pu(k);if(!me)return;if(me.spc==null)me.spc=3;if(me.spc<3){me.spt=(me.spt||0)+1;if(me.spt>=180){me.spt=0;me.spc++;sfx('orb');burst(me.x,me.y-8,FORMS[CX.form]?FORMS[CX.form].col:'#fff',8,1.4,18,0,true)}}else me.spt=0}}
function chargesDraw(x,y,e,s=1){const col=FORMS[CX.form]?FORMS[CX.form].col:'#c9a0ff',n=e.spc==null?3:e.spc;
 for(let i=0;i<3;i++){const cx=x+i*8*s,full=i<n;g.fillStyle='#0a0612';g.beginPath();g.arc(cx,y,3.6*s,0,7);g.fill();
  if(full){g.fillStyle=col;g.beginPath();g.arc(cx,y,2.6*s,0,7);g.fill();R(cx-.5*s,y-1.6*s,1*s,1*s,'#ffffff');glow(cx,y,6*s,col,.3)}
  else if(i==n){g.strokeStyle=col;g.lineWidth=1*s;g.beginPath();g.arc(cx,y,2.6*s,-Math.PI/2,-Math.PI/2+6.283*((e.spt||0)/180));g.stroke()}
  else{g.strokeStyle='#3a3050';g.lineWidth=.6*s;g.beginPath();g.arc(cx,y,2.6*s,0,7);g.stroke()}}
 txt(padOn?'○':'Q',x+3*8*s+1,y+1.5,'#8a80a0','left',3.2*s)}
{const _dp=drawPlayerHUD;drawPlayerHUD=function(){_dp();if(!me)return;chargesDraw(35,29,me,.85)}}
{const _ch=drawCornerHUD;drawCornerHUD=function(P){_ch(P);if(!me||P.down)return;const sx=P.i%2?-1:1,bottom=P.i>=2,e0=25+me.maxHp*7.5+4,x=sx>0?e0:VW-e0-17,y=bottom?VH-16:7;chargesDraw(x,y,me,.7)}}
// no watching eye on the peaceful island
{const _ae=drawAwareEye;drawAwareEye=function(...a){if(CD&&CD.mode=='home')return;_ae(...a)}}

// ---------------- the HUD: active charms ----------------
{const _dh=drawHUD;drawHUD=function(){_dh();if(!CD||!me||MP()&&splitOn&&splitOn())return;cxHome();if(GLT)GLT--;
 let bx=44;for(const [k,id,tm] of [['bTonic','tonic',1200],['bSwift','feather',1200],['bWard','ward',0],['bPlume','plume',0]])if(me[k]>0){R(bx-5,39,10,11,'rgba(6,2,12,.6)');itemIcon(id,bx,44,.8);if(tm)R(bx-4,48.5,8*me[k]/tm,1,ITEMS[id].col);else if(me[k]>1)txt(''+me[k],bx+4,49,'#fff','center',3);bx+=12}}}
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();
 for(const p of GLP){p.t--;p.y-=.4;g.globalAlpha=Math.min(1,p.t/15);txt('+'+p.n+' ✦',p.x,p.y,'#ffd27a','center',3.6);g.globalAlpha=1}GLP=GLP.filter(p=>p.t>0);
 for(const z of ZAPS){z.t--;g.strokeStyle=`rgba(255,240,140,${z.t/16})`;g.lineWidth=1.4;g.beginPath();g.moveTo(z.x+(rnd(tick)-.5)*8,z.y-90);for(let i=1;i<6;i++)g.lineTo(z.x+(rnd(tick+i)-.5)*14,z.y-90+i*18);g.stroke();glow(z.x,z.y,20,'#fff08a',z.t/16)}ZAPS=ZAPS.filter(z=>z.t>0);
 if(CD&&CD.mode=='home')drawHome()}}
// ---------------- the island itself ----------------
THEMES.home={stone:'#5a4636',top:'#7ec46a',moss:'#4a8a4a',sky:['#120a1e','#4a2648','#e88a6a'],far:'#3a2440',mid:'#22162a',accent:'#ffd27a',amb:.22,amc:'#0a0610',weather:'dust',liquid:'water',dust:'#ffe8a0',moon:'#fff0d0'};
const MERCH=[
 {id:'mirel',name:'MIREL',role:'THE APOTHECARY',tx:23,col:'#5fd8a0',robe:'#2a5a4a',hood:'#1e4438',hello:'Sit. Rest. Nothing out there is worth bleeding over.',stock:['rest','draught','elixir','vial','incense']},
 {id:'brask',name:'BRASK',role:'THE SMITH',tx:33,col:'#ff8a3a',robe:'#5a2a1a',hood:'#3a1a10',hello:'Steel remembers every swing. Let me teach yours.',stock:['mask','edge','soles']},
 {id:'tamsin',name:'TAMSIN',role:'THE TRADER',tx:43,col:'#c9a0ff',robe:'#3a2a5a',hood:'#261a40',hello:'Odd things from odd shores. All of it for sale, dear.',stock:['tonic','feather','ward','thunder','sand','plume']}];
const UPS={
 rest:{name:'REST AND MEND',desc:'Mirel tends your wounds: every heart, all your mana and your veil.',price:()=>0,ok:()=>true,buy(){me.hp=me.maxHp;me.mana=99;veil=0;cool=0;sfx('heal');burst(me.x,me.y,'#5fd8a0',26,2.2,30,0,true);return 'RESTED AND WHOLE'}},
 mask:{name:'MASK VESSEL',desc:'One more heart to carry, for good.',price:()=>50+30*(CX.up.mask||0),ok:()=>CX.masks<10,full:'YOU CARRY ALL THE HEARTS YOU CAN',buy(){CX.masks++;CX.up.mask=(CX.up.mask||0)+1;me.maxHp=5+CX.masks;me.hp=me.maxHp;return 'ONE MORE HEART  ·  '+me.maxHp+' IN ALL'}},
 edge:{name:'KEEN EDGE',desc:'Every strike and bolt deals one more damage, for good.',price:()=>[80,150][CX.up.edge||0],ok:()=>(CX.up.edge||0)<2,full:'BRASK HAS NOTHING SHARPER',buy(){CX.up.edge=(CX.up.edge||0)+1;return 'KEEN EDGE  ·  LEVEL '+CX.up.edge}},
 soles:{name:'SWIFT SOLES',desc:'Run a little faster, for good.',price:()=>[60,110][CX.up.soles||0],ok:()=>(CX.up.soles||0)<2,full:'THEY COULD NOT BE LIGHTER',buy(){CX.up.soles=(CX.up.soles||0)+1;return 'SWIFT SOLES  ·  LEVEL '+CX.up.soles}},
 bag:{name:'BIGGER BAG',desc:'Two more slots in your bag.',price:()=>[40,80][(CX.bagN-10)/2],ok:()=>CX.bagN<14,full:'THE BAG IS AS BIG AS IT GETS',buy(){CX.bagN+=2;cxHome();return 'YOUR BAG HOLDS '+CX.bagN}}};
function goodOf(id){if(UPS[id])return {...UPS[id],up:1,price:UPS[id].price()};const it=ITEMS[id];return {name:it.name,desc:it.desc,price:it.price,ok:()=>true,item:1}}
let HOME_CH=-1;
const HOME={num:'⌂',title:'HOME ISLAND',sub:'Where the lanterns are always lit',theme:'home',music:'home',w:92,h:24,mode:'home',hints:[],arenas:[],intro:[],after:[],
 lore:['YOUR BAG: HOLD L2 FOR THE POWER WHEEL, THEN PRESS R2 TO SWAP TO YOUR BAG. TILT THE STICK (UP, RIGHT, DOWN OR LEFT) TO PICK ONE OF 4 SLOTS, PRESS R1 FOR THE NEXT OF 3 PAGES, AND LET GO OF L2 TO USE IT. ON A KEYBOARD: HOLD TAB, PRESS SHIFT.',
  'THE MERCHANTS TAKE GLIMMER ✦. FOES, CHESTS, GUARDIANS AND EVERY CHAPTER YOU CLEAR WILL GIVE YOU SOME. COME HOME TO SPEND IT.'],
 build(m){
  m.fill(0,23,92,1,'#');m.fill(0,19,10,4,'~');m.fill(1,18,9,1,'=');m.set(3,17,'>');
  m.fill(10,18,60,5,'#');m.fill(66,16,4,2,'#');m.fill(70,14,8,9,'#');m.fill(78,15,2,8,'#');m.fill(80,16,2,7,'#');m.fill(82,17,2,6,'#');m.fill(84,18,2,5,'#');m.fill(86,19,6,4,'~');
  m.set(13,17,'S');m.set(16,17,'C');m.set(11,17,'r');m.set(72,13,'r');
  for(const x of [20,28,38,48])m.set(x,14,'t')}};
CHAPTERS.push(HOME);HOME_CH=CHAPTERS.length-1;
function homeStart(){cxHome();fade(()=>{CS=newProgress();loadChapter(HOME_CH);state='play';fadeIn();songName='';playSong('title');
 banner=['HOME ISLAND','Merchants  ·  rest  ·  your bag','✦ '+CX.glim+' GLIMMER'];bannerT=220;
 if(!CX.homeSeen){CX.homeSeen=1;saveX();say(padOn?'HOLD L2 AND PRESS R2 TO OPEN YOUR BAG':'HOLD TAB AND PRESS SHIFT TO OPEN YOUR BAG',300)}})}
function homeLeave(){me.x+=3*T;me.vx=0;sfx('select');try{const k=PTABS.indexOf('WORLD');openPause(k>=0?k:0)}catch(e){openPause(0)}}
// talking to a merchant
let SHOP=null;
function nearMerch(){if(!CD||CD.mode!='home'||!me)return null;return MERCH.find(m=>Math.abs(me.x-(m.tx*T+8))<20&&Math.abs(me.y+me.hh-18*T)<10)}
{const _xs=xStep;xStep=function(k){
 if(SHOP){shopInput(k);return null}
 if(CD&&CD.mode=='home'&&k.uP&&!wheelOpen){const m=nearMerch();if(m){SHOP={m,sel:0,t:0,msg:'',mt:0};sfx('card');return null}const v=nearVillager();if(v){villagerTalk(v);return null}}
 const iv=invWheel(k);if(iv=='hold')return MP()?{}:(wheelT%4==0?{}:null);if(iv=='used')k=Object.assign({},k,{wheel:false});
 return _xs(k)}}
const LORE={
 rest:"Mirel's cot by the window, a bowl of broth and a poultice of sea-lavender. You wake with every wound closed and the veil quiet in your chest.",
 draught:"Red thornberry boiled down with honey and salt. It tastes the way a scraped knee feels. Drink it mid-fight and two hearts knit back together.",
 elixir:"Mirel brews only three a week, from moon-kelp that blooms once a month. It closes every wound and fills your mana to the brim.",
 vial:"Blue water drawn from the well at midnight, still humming. One sip and your bolts and specials are ready again.",
 incense:"A stick of ash and violet resin. Light it and the veil forgets it was ever tired: you can wear it again at once.",
 mask:"Brask hammers a mask vessel from the old crown's copper. Wear it under your own and you can take one more blow. It lasts forever.",
 edge:"Brask folds starlight into your blade on the anvil behind the forge. Every strike and bolt deals one more damage, for good. Two levels.",
 soles:"Boots stitched with gull feathers and stuffed with sea moss. You run a little faster everywhere you go, for good. Two levels.",
 bag:"A sailcloth bag with clever pockets sewn inside the pockets. Two more slots each time, up to fourteen.",
 tonic:"Bottled forge-fire, tamed with clove. For twenty seconds every strike lands twice as hard.",
 feather:"A feather from a storm-gull, still twitching. Hold it and the wind carries you: run much faster for twenty seconds.",
 ward:"Three runes cut into driftwood. The charm takes the next three hits meant for you, then crumbles to sand.",
 thunder:"A flask with a little storm trapped inside. Uncork it and lightning finds every foe near you. Guardians feel it too.",
 sand:"Sand from the bottom of the stillwater, where time pools. Throw it and nearby foes freeze for five seconds, a guardian for two.",
 plume:"A feather that never stops burning. Light it, and the next blow that would end you, you rise again with every heart."};
// ---- two tabs in every shop: STOCK (always there, never runs out) and SPECIALS (three deals that change every
// two hours, real time; you can buy at most three things from SPECIALS before it restocks) ----
const ROT_MS=2*60*60*1000,ROT_MAX=3;
const ROT_POOL={
 mirel:[{name:'THREE DRAUGHTS',items:['draught','draught','draught'],price:32},{name:'ELIXIR, HALF PRICE',items:['elixir'],price:20},{name:'TWO MANA VIALS',items:['vial','vial'],price:28},{name:'TWO VEIL INCENSE',items:['incense','incense'],price:36},{name:'DRAUGHT AND ELIXIR',items:['draught','elixir'],price:42},{name:'MIDNIGHT REMEDY',items:['elixir','vial','incense'],price:65}],
 brask:[{name:'MASK VESSEL, CHEAP',up:'mask',off:.6},{name:'KEEN EDGE, CHEAP',up:'edge',off:.6},{name:'SWIFT SOLES, CHEAP',up:'soles',off:.6},{name:'WARD AND TONIC',items:['ward','tonic'],price:50},{name:'TWO WARD CHARMS',items:['ward','ward'],price:55}],
 tamsin:[{name:'PHOENIX PLUME, 40% OFF',items:['plume'],price:48},{name:'TWO THUNDER FLASKS',items:['thunder','thunder'],price:45},{name:'TWO STILLWATER SANDS',items:['sand','sand'],price:70},{name:'TONIC AND FEATHER',items:['tonic','feather'],price:42},{name:'STORM KIT',items:['thunder','ward','feather'],price:75},{name:'THREE FEATHERS',items:['feather','feather','feather'],price:55}]};
const rotPeriod=()=>Math.floor(Date.now()/ROT_MS),rotLeftMs=()=>ROT_MS-(Date.now()%ROT_MS);
function rotOffers(m){const p=rotPeriod(),pool=ROT_POOL[m.id].slice(),out=[],f=rotState(m).f||0;let seed=p*7.31+m.tx+f*13.7;while(out.length<3&&pool.length){seed+=1.7;out.push(pool.splice(Math.floor(rnd(seed)*pool.length),1)[0])}return out}
function rotState(m){cxHome();CX.rot=CX.rot||{};const p=rotPeriod();let r=CX.rot[m.id];if(!r||r.p!=p)r=CX.rot[m.id]={p,n:0,got:[],f:0};return r}
// force a restock early: 10 glimmer the first time, 10 more each time after, back to 10 when the real restock comes
const restockCost=m=>10*((rotState(m).f||0)+1);
function forceRestock(S){const m=S.m,c=restockCost(m);cxHome();if(CX.glim<c&&!MOD.glim){S.msg='A RESTOCK COSTS '+c+' GLIMMER';sfx('deny');return}
 CX.glim-=c;const R=rotState(m);R.f=(R.f||0)+1;R.n=0;R.got=[];S.sel=0;S.msg='FRESH STOCK!  NEXT RESTOCK COSTS '+restockCost(m);S.buyT=20;sfx('chest');saveX()}
function bagFree(){cxHome();return CX.bag.reduce((n,s)=>n+(s?STACK-s.n:STACK),0)}
// one shelf entry, whichever tab it is on
function shopList(S){const m=S.m;if(S.tab==0)return m.stock.map(id=>{const gd=goodOf(id);return {...gd,icon:id,lore:LORE[id],
  buy:()=>{if(gd.item){if(!bagAdd(id))return [false,'YOUR BAG IS FULL'];return [true,gd.name+' GOES IN YOUR BAG']}return [true,UPS[id].buy()]}}});
 const R=rotState(m);return rotOffers(m).map((o,k)=>{const got=R.got.includes(k),left=ROT_MAX-R.n;
  if(o.up){const U=UPS[o.up],full=!U.ok();return {name:o.name,desc:U.desc,icon:o.up,price:Math.round(U.price()*o.off),was:U.price(),up:1,rot:1,got,
   ok:()=>!full&&!got&&left>0,full:got?'YOU ALREADY BOUGHT THIS ONE':left<=0?'COME BACK WHEN THE SPECIALS RESTOCK':U.full,lore:LORE[o.up],buy:()=>[true,U.buy()]}}
  const was=o.items.reduce((n,id)=>n+ITEMS[id].price,0);
  return {name:o.name,desc:o.items.length>1?o.items.map(id=>ITEMS[id].name).join(' + '):ITEMS[o.items[0]].desc,icon:o.items[0],items:o.items,qty:o.items.length,price:o.price,was,item:1,rot:1,got,
   ok:()=>!got&&left>0,full:got?'YOU ALREADY BOUGHT THIS ONE':'COME BACK WHEN THE SPECIALS RESTOCK',lore:LORE[o.items[0]],
   buy:()=>{if(bagFree()<o.items.length)return [false,'YOUR BAG IS TOO FULL FOR THIS'];for(const id of o.items)bagAdd(id);return [true,o.name+' GO IN YOUR BAG']}}})}
function shopInput(k){const S=SHOP,C=3;S.t++;
 if(k.tabLP||k.tabRP){S.tab=S.tab?0:1;S.sel=0;S.msg='';sfx('card');return}
 const L=shopList(S),mv=d=>{S.sel=Math.max(0,Math.min(L.length-1,S.sel+d));sfx('menu')};
 if(k.lP&&S.sel%C>0)mv(-1);if(k.rP&&S.sel%C<C-1&&S.sel<L.length-1)mv(1);if(k.uP&&S.sel>=C)mv(-C);if(k.dP&&S.sel+C<L.length)mv(C);
 if(k.backP||k.pauseP){SHOP=null;sfx('menu');return}
 if(k.veilP&&S.tab==1&&S.t>8){forceRestock(S);return}
 if((k.okP||k.jumpP||k.atkP)&&S.t>8){const gd=L[S.sel];cxHome();if(!gd)return;
  if(!gd.ok()){S.msg=gd.full;sfx('deny');return}if(CX.glim<gd.price){S.msg='YOU NEED '+(gd.price-CX.glim)+' MORE GLIMMER';sfx('deny');return}
  const [ok,msg]=gd.buy();if(!ok){S.msg=msg;sfx('deny');return}
  CX.glim-=gd.price;if(gd.rot){const R=rotState(S.m);R.n++;R.got.push(S.sel)}S.msg=msg;S.buyT=20;sfx(gd.up?'fanfare':'chest');saveX()}}
{const _dh=drawHUD;drawHUD=function(){_dh();if(CD&&CD.mode=='home'&&!SHOP&&state=='play'&&!wheelOpen){const m=nearMerch();if(m){txt((padOn?'▲':'↑')+'  TALK TO '+m.name,VW/2,VH-30,'#fff7ea','center',4.2)}}
 if(!SHOP)return;const S=SHOP,m=S.m,a=ease(Math.min(1,S.t/10));cxHome();if(S.buyT)S.buyT--;S.tab=S.tab||0;const L=shopList(S);
 g.globalAlpha=a*.78;R(0,0,VW,VH,'#05030a');g.globalAlpha=a;g.save();g.translate(0,(1-a)*8);
 const X=8,Y=8,W=VW-16,H=VH-22;R(X,Y,W,H,'#120c16');R(X,Y,W,1.2,m.col);R(X,Y+H-1,W,1,m.col);
 // the seller, large, under their own awning
 const sx=X+44;for(let i=0;i<6;i++)R(X+2+i*14,Y+2,14,9,i%2?m.col:'#efe4cc');R(X+2,Y+11,84,1,'rgba(0,0,0,.4)');
 glow(sx,Y+70,46,m.col,.28);R(X+6,Y+104,76,2,'#4a3424');drawMerchant(m,sx,Y+104,3.4,true);
 serif(m.name,sx,Y+116,10,'#fff7ea');txt(m.role,sx,Y+123,m.col,'center',3.4);
 const lines=wrapLine(S.tab?'Fresh in today. Only three to a customer, mind.':m.hello,24);R(X+6,Y+128,76,6+lines.length*5,'rgba(250,244,230,.9)');lines.forEach((l,i)=>txt(l,sx,Y+133+i*5,'#2a1a20','center',3));
 // the two tabs
 const gx=X+94;[['STOCK','ALWAYS HERE'],['SPECIALS',null]].forEach(([t,sub],i)=>{const on=S.tab==i,tx=gx+i*72;R(tx,Y+3,68,10,on?mix(m.col,'#000000',.55):'#1c1422');if(on)R(tx,Y+12,68,1,m.col);
  txt(t,tx+5,Y+9.5,on?'#fff7ea':'#8a7a98','left',3.6);
  if(i==1){const ms=rotLeftMs(),h=Math.floor(ms/3600000),mm=Math.floor(ms/60000)%60,R2=rotState(m);txt(h+'H '+String(mm).padStart(2,'0')+'M  ·  '+R2.n+'/'+ROT_MAX,tx+64,Y+9.5,on?'#ffd27a':'#6a5a78','right',2.8)}
  else txt(sub,tx+64,Y+9.5,on?'#c8bcd8':'#5a4a68','right',2.6)});
 txt(padOn?'L1 R1':'Q E',gx+150,Y+9.5,'#6a5a78','left',2.8);
 if(S.tab==1){const c=restockCost(m),ok=CX.glim>=c,ry=Y+16+2*(40+5)-8;R(gx,ry,W-(gx-X)-6,8,'rgba(255,210,122,.08)');txt((padOn?'△':'E')+'  FORCE A RESTOCK  ·  ✦ '+c+'   (+10 EACH TIME, BACK TO 10 AT THE REAL RESTOCK)',gx+4,ry+5.6,ok?'#ffd27a':'#a06060','left',2.9)}
 // the wares, as cards
 const C=3,cw=64,ch=40,gy=Y+16;
 L.forEach((gd,i)=>{const cx=gx+(i%C)*(cw+5),cy=gy+Math.floor(i/C)*(ch+5),on=i==S.sel,lift=on?-1.5:0,can=gd.ok(),afford=CX.glim>=gd.price,id=gd.icon;
  if(on)glow(cx+cw/2,cy+ch/2,40,m.col,.35);R(cx,cy+lift,cw,ch,on?'#2a1e30':'#1c1422');R(cx,cy+lift,cw,1.2,on?m.col:mix(m.col,'#000000',.5));
  if(on){g.strokeStyle=m.col;g.lineWidth=.8;g.strokeRect(cx+.4,cy+lift+.4,cw-.8,ch-.8)}
  const ix=cx+cw/2,iy=cy+lift+14;R(ix-9,iy+7,18,2,'rgba(0,0,0,.4)');R(ix-7,iy+6,14,1.4,mix(m.col,'#000000',.4));glow(ix,iy,14,(ITEMS[id]||{}).col||m.col,on?.55:.3);
  if(gd.qty>1){itemIcon(gd.items[0],ix-5,iy+1,1.6);itemIcon(gd.items[1],ix+5,iy+1,1.6);txt('×'+gd.qty,ix+12,iy+6,'#fff7ea','left',3.2)}else itemIcon(id,ix,iy+Math.sin(tick/20+i)*(on?1:0),on?2.4:2);
  txt(gd.name,ix,cy+lift+30,on?'#fff7ea':can?'#c8bcd8':'#5a5068','center',gd.name.length>16?2.7:3.1);
  const price=gd.got?'BOUGHT':!can?'SOLD OUT':gd.price?'✦ '+gd.price:'FREE';txt(price,ix+(gd.was&&can?6:0),cy+lift+36,!can?'#5a5068':afford?'#ffd27a':'#c06060','center',3.2);
  if(gd.was&&can){const wx=ix-12;txt(''+gd.was,wx,cy+lift+36,'#7a6a88','center',2.8);R(wx-4,cy+lift+34.6,8,.5,'#c06060')}
  if(gd.item&&!gd.rot){const have=CX.bag.reduce((n,s)=>n+(s&&s.id==id?s.n:0),0);if(have)txt('×'+have,cx+cw-3,cy+lift+5,'#8a7a98','right',2.8)}
  if(gd.up&&!gd.rot&&id!='rest'){const lv=id=='mask'?(CX.up.mask||0):id=='bag'?(CX.bagN-10)/2:(CX.up[id]||0);txt('LV '+lv,cx+3,cy+lift+5,'#8a7a98','left',2.8)}});
 // the chosen one, in depth, and your glimmer at the bottom
 const gd=L[S.sel]||L[0],dy=gy+2*(ch+5)+2,dw=W-(gx-X)-6;R(gx,dy,dw,Y+H-dy-4,'#1a1220');R(gx,dy,dw,.6,'rgba(232,220,196,.3)');
 if(gd){glow(gx+16,dy+16,18,(ITEMS[gd.icon]||{}).col||m.col,.5);itemIcon(gd.icon,gx+16,dy+16,2.6+(S.buyT?S.buyT/40:0));
  serif(gd.name,gx+34,dy+9,7.5,'#fff7ea','left');txt(gd.desc,gx+34,dy+15,m.col,'left',3.2);
  wrapLine(gd.lore||'',54).forEach((l,i)=>txt(l,gx+34,dy+21+i*5,'#d8ccbc','left',3))}
 txt(S.msg,gx+dw-4,dy+9,'#ffd27a','right',3.2);
 g.restore();sackDraw(X+10,VH-5,CX.glim,a,true);txt(padOn?'✥ CHOOSE   ✕ BUY   L1 R1 TAB   ○ LEAVE':'ARROWS CHOOSE   ENTER BUY   Q E TAB   ESC LEAVE',VW/2+20,VH-4,'#9a90a8','center',3.4);g.globalAlpha=1}}
function plate(s,x,y,col,size=4){const w=s.length*size*.62+6,h=size+3.2;g.fillStyle='rgba(10,6,14,.72)';g.fillRect(x-w/2,y-h+1.4,w,h);txt(s,x,y,col,'center',size)}
function drawMerchant(m,x,y,s=1,big){const bob=Math.sin(tick/20+m.tx)*.6;g.save();g.translate(x,y);g.scale(s,s);
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,0,6,1.4,0,0,7);g.fill();
 g.fillStyle=m.robe;g.beginPath();g.moveTo(-5.5,0);g.lineTo(-4,-11+bob);g.lineTo(4,-11+bob);g.lineTo(5.5,0);g.fill();
 R(-5.5,-1,11,1,m.hood);R(-.5,-10+bob,1,9,'rgba(255,255,255,.08)');
 g.fillStyle=m.hood;g.beginPath();g.arc(0,-13+bob,4,0,7);g.fill();R(-4,-13+bob,8,3,m.hood);
 R(-2.4,-13.4+bob,4.8,3.6,'#120a10');const bl=(tick+m.tx*30)%200<6;if(!bl){R(-1.6,-12.2+bob,1,.8,m.col);R(.6,-12.2+bob,1,.8,m.col)}
 R(-6.5,-6+bob,2.4,2,'#e8c8a8');R(4.1,-6+bob,2.4,2,'#e8c8a8');
 if(m.id=='brask'){R(4.5,-10+bob,1,6,'#8a8a9a');R(3.5,-11+bob,3,2,'#6a6a7a')}
 if(m.id=='mirel'){R(-7,-7+bob,2,3,'#5fd8a0');R(-6.6,-8+bob,1.2,1,'#c8b890')}
 if(m.id=='tamsin'){g.fillStyle='#ffd27a';g.beginPath();g.arc(-5.5,-4.5+bob,1.4,0,7);g.fill();R(3,-16+bob,4,1,'#c9a0ff')}
 g.restore()}
function drawStall(m,x,fy){const c=m.col,W=34;
 R(x-W/2-1,fy-26,2,26,'#4a3424');R(x+W/2-1,fy-26,2,26,'#4a3424');
 for(let i=0;i<7;i++){const sx=x-W/2-3+i*(W+6)/7;R(sx,fy-31,(W+6)/7,5,i%2?c:'#f0e6d0');g.fillStyle=i%2?c:'#f0e6d0';g.beginPath();g.moveTo(sx,fy-26);g.lineTo(sx+(W+6)/14,fy-23.5);g.lineTo(sx+(W+6)/7,fy-26);g.fill()}
 R(x-W/2-3,fy-32,W+6,1.2,'rgba(0,0,0,.35)');
 R(x-W/2+2,fy-9,W-4,9,'#6a4a30');R(x-W/2+2,fy-9,W-4,1.4,'#8a6440');
 // wares on the counter and hanging
 m.stock.forEach((id,i)=>{const wx=x-W/2+6+i*((W-10)/Math.max(1,m.stock.length-1));itemIcon(id,wx,fy-12,.8)});
 for(let i=0;i<3;i++){const lx=x-W/2+6+i*11,sw=Math.sin(tick/30+i)*1;g.strokeStyle='#3a2a1a';g.lineWidth=.4;g.beginPath();g.moveTo(lx,fy-26);g.lineTo(lx+sw,fy-22);g.stroke();R(lx+sw-1.2,fy-22,2.4,3,i==1?'#ffd27a':'#c8a060');glow(lx+sw,fy-20.5,8,'#ffd27a',.35)}}
function drawHome(){const fy=18*T,t=tick;
 // the cottage at the start, smoke from its chimney
 {const x=6*T+0,y=fy;}
 const cx=17*T;R(cx-26,fy-28,40,28,'#6a5040');R(cx-26,fy-28,40,1.5,'#8a6a50');for(let i=0;i<5;i++)R(cx-24+i*8,fy-24,6,.6,'rgba(0,0,0,.2)');
 g.fillStyle='#7a3a2a';g.beginPath();g.moveTo(cx-30,fy-28);g.lineTo(cx-6,fy-46);g.lineTo(cx+18,fy-28);g.fill();R(cx-30,fy-29,48,1.4,'#5a2a1a');
 R(cx+4,fy-46,5,10,'#5a4a40');for(let i=0;i<4;i++){const k=((t/90+i/4)%1);g.globalAlpha=.35*(1-k);g.fillStyle='#d8d0c8';g.beginPath();g.arc(cx+6.5+Math.sin(k*6+i)*3,fy-48-k*30,2+k*4,0,7);g.fill()}g.globalAlpha=1;
 R(cx-20,fy-16,8,16,'#3a2418');R(cx-13.6,fy-9,1,1,'#ffd27a');R(cx-6,fy-20,9,7,'#ffcf7a');R(cx-6,fy-17,9,.6,'#6a5040');R(cx-1.8,fy-20,.6,7,'#6a5040');glow(cx-1.5,fy-16,16,'#ffb050',.5);
 R(cx-34,fy-6,3,6,'#5a4a3a');R(cx-36,fy-6,7,1,'#7a6a5a');
 // a well, barrels and crates between the cottage and the market
 {const wx=19.5*T+4;R(wx-6,fy-7,12,7,'#6a6a72');R(wx-6,fy-7,12,1.2,'#8a8a92');R(wx-5,fy-16,1,9,'#4a3424');R(wx+4,fy-16,1,9,'#4a3424');R(wx-7,fy-17,14,2,'#7a3a2a');R(wx-.5,fy-15,1,4,'#8a7a6a')}
 for(const [bx,c] of [[30.6*T,'#7a5434'],[38*T+4,'#6a4a2c'],[48*T,'#7a5434']]){R(bx-4,fy-8,8,8,c);R(bx-4,fy-6,8,.8,'#3a2a1a');R(bx-4,fy-2.5,8,.8,'#3a2a1a')}
 R(37*T-2,fy-6,7,6,'#8a6a40');R(37*T-2,fy-6,7,.8,'#a08050');
 // string lights over the market
 g.strokeStyle='rgba(40,30,20,.8)';g.lineWidth=.4;g.beginPath();g.moveTo(20*T,fy-40);g.quadraticCurveTo(28*T,fy-30,33*T+8,fy-38);g.quadraticCurveTo(38*T,fy-30,46*T,fy-40);g.stroke();
 for(let i=0;i<18;i++){const k=i/17,x=lerp(20*T,46*T,k),y=fy-40+Math.sin(k*6.283*2)*-5+5;const c=['#ffd27a','#ff8a9a','#7ff6ff','#c9a0ff'][i%4],on=.6+.4*Math.sin(t/14+i);R(x-.7,y,1.4,1.6,c);glow(x,y+1,5,c,.4*on)}
 for(const m of MERCH){const x=m.tx*T+8;drawStall(m,x,fy);drawMerchant(m,x,fy);
  if(me&&Math.abs(me.x-x)<44){plate(m.name+'  ·  '+m.role,x,fy-38,m.col,4)}}
 // flowers and grass along the path
 for(let i=0;i<34;i++){const x=11*T+i*13+rnd(i*3)*6;if(x>50*T)break;const sw=Math.sin(t/25+i)*.8;R(x+sw*.5,fy-3,.6,3,'#3a7a3a');R(x+sw-.6,fy-4,1.4,1.4,['#ff8aa8','#fff0b0','#c8a0ff','#8ad8ff'][i%4])}
 // a palm on the hill, the lighthouse and its turning light
 {const px=71*T,py=14*T;g.strokeStyle='#6a4a30';g.lineWidth=2;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px-4,py-14,px+2,py-26);g.stroke();
  for(let i=0;i<6;i++){const a=-2.6+i*.55+Math.sin(t/40+i)*.05;g.strokeStyle='#3a8a4a';g.lineWidth=1.4;g.beginPath();g.moveTo(px+2,py-26);g.quadraticCurveTo(px+2+Math.cos(a)*8,py-28+Math.sin(a)*6,px+2+Math.cos(a)*14,py-24+Math.sin(a)*10);g.stroke()}}
 {const lx=75*T,ly=14*T;R(lx-7,ly-40,14,40,'#e8e0d0');for(let i=0;i<4;i++)R(lx-7,ly-36+i*10,14,4,'#c84a4a');R(lx-9,ly-44,18,4,'#3a3a44');R(lx-6,ly-52,12,8,'#ffe8a0');R(lx-7,ly-55,14,3,'#3a3a44');glow(lx,ly-48,26,'#ffe8a0',.8);
  const a=Math.sin(t/60);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.18;g.fillStyle='#fff0c0';g.beginPath();g.moveTo(lx,ly-48);g.lineTo(lx+a*260,ly-80);g.lineTo(lx+a*260,ly-30);g.fill();g.restore()}
 // boats on the water by the dock, gulls overhead, fireflies
 {const bx=6*T,by=19*T+Math.sin(t/30)*1.2;R(bx-12,by-3,24,4,'#6a4028');R(bx-14,by-4,28,1.2,'#8a5a38');R(bx-.5,by-22,1,19,'#5a4030');g.fillStyle='#e8e0d0';g.beginPath();g.moveTo(bx+.5,by-21);g.lineTo(bx+10,by-6);g.lineTo(bx+.5,by-6);g.fill()}
 for(let i=0;i<3;i++){const gx=((t*.4+i*160)%(72*T)),gy=5*T+i*14+Math.sin(t/20+i)*4,w=Math.sin(t/6+i)*2;g.strokeStyle='#f0e8e0';g.lineWidth=.7;g.beginPath();g.moveTo(gx-4,gy-w);g.lineTo(gx,gy);g.lineTo(gx+4,gy-w);g.stroke()}
 for(let i=0;i<14;i++){const x=12*T+rnd(i*7)*44*T+Math.sin(t/50+i)*10,y=fy-14-rnd(i*3)*40+Math.cos(t/40+i)*6,a=.5+.5*Math.sin(t/12+i*2);glow(x,y,5,'#fff6a0',.6*a);R(x-.4,y-.4,.8,.8,'#fffbe0')}
 drawRange();for(const v of VILLAGERS)drawVillager(v);
 // signs: the bag, and the dock
 {const sx=8.5*T,sy=fy;R(sx-.6,sy-12,1.2,12,'#4a3424');R(sx-17,sy-22,34,11,'#6a4a30');R(sx-17,sy-22,34,1,'#8a6440');txt('◀ SAIL',sx,sy-14.6,'#fff7ea','center',4.4)}
 {const sx=28*T,sy=fy;R(sx-.6,sy-10,1.2,10,'#4a3424');R(sx-26,sy-26,52,16,'#6a4a30');R(sx-26,sy-26,52,1,'#8a6440');txt('YOUR BAG',sx,sy-19.5,'#fff7ea','center',4);txt(padOn?'HOLD L2 + R2':'HOLD TAB + SHIFT',sx,sy-13.5,'#ffd27a','center',3.6)}}
// ---------------- a closer camera, sand, and a village behind the island ----------------
{const _wm=worldMode;worldMode=function(){WZ=CD&&CD.mode=='home'&&state!='title'?1.3:1;VW=WVW/WZ;VH=WVH/WZ}}
{const _bs=buildStatic;buildStatic=function(){_bs();if(!CD||CD.mode!='home'||!STATIC)return;const x=STATIC.getContext('2d');x.save();x.setTransform(WS,0,0,WS,0,0);
 for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(tileAt(tx,ty)!='#')continue;const X=tx*T,Y=ty*T,top=!solidT(tx,ty-1);let depth=0;while(depth<6&&solidT(tx,ty-depth-1))depth++;
  x.fillStyle=mix('#e8cf98','#8a6a48',Math.min(1,depth/5));x.fillRect(X,Y,T,T);
  for(let i=0;i<10;i++){const r=rnd(tx*13.1+ty*7.3+i);x.fillStyle=r>.5?'rgba(255,245,215,.35)':'rgba(120,90,50,.25)';x.fillRect(X+rnd(tx*3+i*1.7+ty)*15,Y+rnd(ty*5+i*2.3+tx)*15,.8,.8)}
  if(top){x.fillStyle='#f4e2b0';x.fillRect(X,Y,T,2.4);x.fillStyle='rgba(255,255,240,.6)';x.fillRect(X,Y,T,.7);
   if(tx>=10&&tx<50&&rnd(tx*9.1)>.55){x.fillStyle='#6aa84a';for(let k=0;k<3;k++){const gx=X+2+rnd(tx+k*3.3)*12;x.fillRect(gx,Y-2.2,.7,2.4);x.fillRect(gx+1,Y-1.6,.7,1.8)}}
   if(rnd(tx*4.4+1)>.8){x.fillStyle='#f0d0c0';x.beginPath();x.ellipse(X+rnd(tx)*12+2,Y+1.4,1.4,.8,0,0,7);x.fill()}}}
 x.restore()}}
function homeBG(){if(ART.homeBG)return ART.homeBG;const W=WVW*WS,H=WVH*WS;const mk=()=>{const [c,x]=cv(W,H);x.scale(W/320,H/180);return [c,x]};
 const [s,sx]=mk();const gr=sx.createLinearGradient(0,0,0,180);gr.addColorStop(0,'#1a1030');gr.addColorStop(.45,'#5a2a50');gr.addColorStop(.75,'#e8806a');gr.addColorStop(1,'#ffc890');sx.fillStyle=gr;sx.fillRect(0,0,320,180);
 sx.fillStyle='rgba(255,230,180,.9)';sx.beginPath();sx.arc(220,128,16,0,7);sx.fill();sx.fillStyle='rgba(255,200,150,.25)';sx.beginPath();sx.arc(220,128,30,0,7);sx.fill();
 for(let i=0;i<40;i++){sx.fillStyle=`rgba(255,255,255,${.2+rnd(i)*.5})`;sx.fillRect(rnd(i*3.1)*320,rnd(i*7.7)*70,.6,.6)}
 for(let i=0;i<6;i++){sx.fillStyle='rgba(255,190,170,.18)';sx.beginPath();sx.ellipse(rnd(i*5)*320,40+rnd(i*9)*50,30+rnd(i)*30,4,0,0,7);sx.fill()}
 const [f,fx]=mk();fx.fillStyle='#4a2a4a';fx.fillRect(0,138,320,42);fx.fillStyle='rgba(255,200,160,.35)';for(let i=0;i<30;i++)fx.fillRect(rnd(i*2.2)*320,140+rnd(i*4.1)*30,6+rnd(i)*10,.5);
 fx.fillStyle='#3a2240';fx.beginPath();fx.moveTo(0,138);for(let x=0;x<=320;x+=8)fx.lineTo(x,124+Math.sin(x/40)*6+Math.sin(x/13)*2);fx.lineTo(320,138);fx.fill();
 const [m,mx]=mk();mx.fillStyle='#2a1830';mx.beginPath();mx.moveTo(0,150);for(let x=0;x<=320;x+=6)mx.lineTo(x,132+Math.sin(x/55)*5);mx.lineTo(320,180);mx.lineTo(0,180);mx.fill();
 for(let i=0;i<26;i++){const x=i*12.5+rnd(i)*4,w=9+rnd(i*2)*5,h=8+rnd(i*3)*7,y=136+Math.sin(x/55)*5-h;mx.fillStyle=i%3?'#24142a':'#2c1a32';mx.fillRect(x,y,w,h+10);
  mx.beginPath();mx.moveTo(x-1.5,y);mx.lineTo(x+w/2,y-5-rnd(i)*3);mx.lineTo(x+w+1.5,y);mx.fill();
  for(let k=0;k<2;k++)if(rnd(i*5+k)>.35){mx.fillStyle='rgba(255,200,110,.9)';mx.fillRect(x+2+k*(w-6),y+3,1.8,2.2)}
  if(rnd(i*11)>.7){mx.fillStyle='#24142a';mx.fillRect(x+w-3,y-6,2,4)}}
 {const x=150,y=124;mx.fillStyle='#24142a';mx.fillRect(x,y-14,10,24);mx.beginPath();mx.moveTo(x-1,y-14);mx.lineTo(x+5,y-26);mx.lineTo(x+11,y-14);mx.fill();mx.fillStyle='rgba(255,210,120,.9)';mx.beginPath();mx.arc(x+5,y-8,1.6,0,7);mx.fill()}
 {const x=262,y=128;mx.fillStyle='#24142a';mx.beginPath();mx.moveTo(x-4,y+8);mx.lineTo(x-2,y-10);mx.lineTo(x+2,y-10);mx.lineTo(x+4,y+8);mx.fill();
  for(let i=0;i<4;i++){const a=i*1.571+.4;mx.save();mx.translate(x,y-10);mx.rotate(a);mx.fillRect(-1,0,2,12);mx.restore()}}
 return ART.homeBG=[s,f,m]}
{const _bl=bgLayers;bgLayers=function(name){return name=='home'?homeBG():_bl(name)}}
// ---------------- a sad little piano for home ----------------
INST.piano=function(m,t,d,v,out){const g=envG(t,.003,v*.55,.25,1.6,out);send(g,.5);const f=lp(2400,.8,g);osc('triangle',mtof(m),t,t+2.4,f);const g2=AC.createGain();g2.gain.value=.35;g2.connect(f);osc('sine',mtof(m+12),t,t+1.2,g2);const g3=AC.createGain();g3.gain.value=.18;g3.connect(f);osc('sine',mtof(m-12),t,t+2.4,g3)};
SONGS.home={bpm:56,chords:[CHD(45,'m'),CHD(41,'M'),CHD(48,'M'),CHD(40,'M'),CHD(45,'m'),CHD(38,'m'),CHD(41,'M'),CHD(40,'M')],mel:'soft',melody:'-',arp:'piano',arpPat:[0,2,4,2,1,2,4,5],arpEvery:2,pad:0,bassPat:[],drums:null,calm:1,notes:[],len:8*16,bars:8};
// ---------------- villagers ----------------
// villagers: walk up to one, stand in front of them and press up (d-pad or left stick) to talk. Each has two
// conversations about the story, and you hear the next one each time you talk to them.
Object.assign(WHO,{hob:['OLD HOB','#8ab0d0'],nell:['NELL','#e8a0b0'],pip:['PIP','#ffd27a'],marek:['MAREK','#8ad8a0'],edda:['GRAN EDDA','#c8b8e8']});
const VILLAGERS=[
 {id:'hob',name:'OLD HOB',x:8*T,col:'#6a8aa8',robe:'#2a3a4a',fish:1,talks:[
  [['hob','Evening. You look like you came a long way, and you are not done yet.'],['hob','Before the Regent, these waters were full. My boy used to row out with me.'],['hob','Then the Veil tore. The fish went quiet, and the dead started walking the shallows at low tide.'],['hob','He sailed for the mainland to see what the Regent was doing. He never came back.'],['hero','I am sorry.'],['hob','Don\'t be sorry. Be quick. Whatever you are doing out there, finish it.']],
  [['hob','The old songs say the Archmage Vael could part the Veil with a single word.'],['hob','The same songs say he refused to, when it mattered most. Funny, what people remember.'],['hob','Sit with me sometime. The sea does not ask questions.']]]},
 {id:'nell',name:'NELL',x0:20,x1:30,col:'#e8a0b0',robe:'#5a2a3a',talks:[
  [['nell','Oh! You are the one Mirel patched up. The quiet one with the staff.'],['nell','The lighthouse keeper used to say the light is for the living, and the candles are for the dead.'],['nell','Since the Regent opened his door, the candles light themselves at night.'],['nell','I don\'t think the dead want to hurt us. I think they are trying to get home.'],['hero','Some of them are. Some are only echoes wearing their faces.']],
  [['nell','Mirel says the Regent was a kind boy once. He brought his sister seashells from this very beach.'],['nell','Then she fell ill, and the Archmage would not save her. That is the story, anyway.'],['nell','Everyone has a story about the Archmage. Nobody ever asks what he thought.']]]},
 {id:'pip',name:'PIP',x0:34,x1:48,col:'#ffd27a',robe:'#5a4a1a',kid:1,speed:1.2,talks:[
  [['pip','Are you a real hero? You look really tired for a hero.'],['pip','Marek says a raven follows you around and TALKS. Can I meet it?'],['raven','...Hello, Pip.'],['pip','IT TALKED!'],['raven','Go and practise at the range. Heroes have to aim, you know.']],
  [['pip','I hit three targets today! The flying one keeps getting away.'],['pip','When I grow up I am going to sail to the spire and tell the Regent to stop being sad.'],['hero','...That might work better than anything I have tried.']]]},
 {id:'marek',name:'MAREK',x0:44,x1:50,col:'#8ad8a0',robe:'#2a4a32',talks:[
  [['marek','I wore the Regent\'s colours once. Stood guard on the Raven Stair for eleven winters.'],['marek','The Warden up there, Maren, was my captain. Fair. Hard. She believed in the law.'],['marek','When the Regent bound her to that tower, I threw down my spear and rowed here.'],['marek','If you climb the stair, be gentle with her. There is still a person in that armour.']],
  [['marek','Seven shards of the old crown. The Regent took one from every land.'],['marek','Every shard is a bargain with the dead. Take them back, and his door grows weaker.'],['marek','That is what the soldiers whispered, anyway. We were not paid to understand.']]]},
 {id:'edda',name:'GRAN EDDA',x:12.5*T,col:'#c8b8e8',robe:'#3a3050',sit:1,talks:[
  [['edda','Come here, dear. Let me look at you. Yes... you have his eyes. The Archmage\'s.'],['edda','I was a maid in the Regent\'s household, a very long time ago. I knew the children.'],['edda','Corvin, serious as a candle. Wren, all laughter. They were never apart.'],['edda','When Wren took ill, the boy begged his father to open the Veil and bring her back.'],['edda','The Archmage said the dead must stay where they fall. The boy never forgave the word.'],['edda','I think the father never forgave himself, either. That is why he let them bury him.']],
  [['edda','A raven sits on the lighthouse rail every evening. Black as soot, with eyes like a girl\'s.'],['edda','I leave it crusts. It never eats them. It just watches the sea, towards the spire.'],['edda','Some birds are waiting for someone. You can always tell.']]]}];
VILLAGERS.forEach((v,i)=>{if(v.x==null)v.x=(v.x0+(v.x1-v.x0)*.5)*T;v.dir=i%2?1:-1;v.pause=0;v.face=1;v.ti=0});
function nearVillager(){if(!CD||CD.mode!='home'||!me)return null;let best=null,bd=1e9;for(const v of VILLAGERS){const d=Math.abs(me.x-v.x);if(d<16&&Math.abs(me.y+me.hh-18*T)<12&&d<bd){bd=d;best=v}}return best}
function villagerTalk(v){v.face=sgn(me.x-v.x)||1;v.walk=0;v.talking=1;const lines=v.talks[v.ti%v.talks.length];v.ti++;sfx('card');talk(lines,()=>{state='play';v.talking=0})}
function villagersUpdate(){const nv=nearVillager();for(const v of VILLAGERS){v.near=v===nv;
  if(v.near||v.talking){v.face=sgn(me.x-v.x)||v.face;v.walk=0;continue}
  if(v.fish||v.sit)continue;if(v.pause>0){v.pause--;v.walk=0;continue}
  v.x+=v.dir*(v.speed||.4);v.walk=(v.walk||0)+1;v.face=v.dir;if(v.x<v.x0*T||v.x>v.x1*T){v.dir*=-1;v.x=clamp(v.x,v.x0*T,v.x1*T);v.pause=60+Math.floor(rnd(tick+v.x0)*120)}}}
function drawVillager(v){const fy=18*T,x=v.x,t=tick,s=v.kid?.75:1,leg=v.walk?Math.sin(v.walk/4)*1.5:0;g.save();g.translate(x,fy);g.scale((v.face||1)*s,s);
 g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,0,5,1.2,0,0,7);g.fill();
 if(v.sit){R(-7,-5,14,2,'#6a4a30');R(-7,-3,1.5,3,'#4a3424');R(5.5,-3,1.5,3,'#4a3424');g.translate(0,-4)}
 if(!v.sit){R(-2.5+leg,-3,1.6,3,'#2a1a1a');R(1-leg,-3,1.6,3,'#2a1a1a')}
 g.fillStyle=v.robe;g.beginPath();g.moveTo(-4.5,-2);g.lineTo(-3.4,-11);g.lineTo(3.4,-11);g.lineTo(4.5,-2);g.fill();
 R(-3.4,-11,6.8,1.2,v.col);R(-2.6,-16,5.2,5,'#e8c8a8');R(-3,-17,6,2,v.kid?'#8a5a2a':v.sit?'#e8e8f0':'#4a3424');R(.4,-14.4,1,1,'#1a1010');
 if(v.fish){g.strokeStyle='#8a6a40';g.lineWidth=.6;g.beginPath();g.moveTo(3,-8);g.lineTo(16,-20);g.stroke();g.strokeStyle='rgba(230,230,230,.6)';g.lineWidth=.3;g.beginPath();g.moveTo(16,-20);g.lineTo(18,8+Math.sin(t/30)*1.5);g.stroke();R(17.4,7+Math.sin(t/30)*1.5,1.4,1.4,'#ff5a5a')}
 g.restore();
 if(v.near&&!SHOP&&state=='play'){plate(v.name+'   '+(padOn?'▲':'↑')+' TALK',x,fy-(v.kid?22:v.sit?28:26),v.col,4)}
}
// ---------------- the practice range ----------------
const RANGE={line:51,targets:[{tx:58,row:16.2,move:0},{tx:62,row:13,move:1},{tx:66,row:15.6,move:0},{tx:60,row:10.5,move:2}],hits:0};
function rangeReset(){RANGE.hits=0;for(const q of RANGE.targets){q.down=0;q.x=q.tx*T+8;q.y=q.row*T}}
function rangeUpdate(){for(const q of RANGE.targets){q.x=q.tx*T+8+(q.move==2?Math.sin(tick/50)*30:0);q.y=q.row*T+(q.move==1?Math.sin(tick/40)*14:0);
  if(q.down>0){q.down--;continue}
  let hit=false;for(const s of shots)if(s.me&&!s.dead&&Math.hypot(s.x-q.x,s.y-q.y)<9){hit=true;if(!s.pierce)s.dead=true}
  for(const P of (MP()?PL.filter(p=>p.ent):[CUR]))withP(P,()=>{const e=me;if(e.atk>0&&Math.abs(e.y-q.y)<18&&(q.x-e.x)*e.face>0&&Math.abs(q.x-e.x)<26)hit=true});
  if(hit){q.down=150;RANGE.hits++;burst(q.x,q.y,'#ffd27a',18,2.2,24,0,true);sfx('hitBoss');addShake(3);
   if(RANGE.targets.every(z=>z.down>0)){glimAdd(5,q.x,q.y-12);sfx('fanfare');say('ALL FOUR TARGETS DOWN  ·  +5 ✦',120)}
   if(RANGE.hits>(CX.rangeBest||0))CX.rangeBest=RANGE.hits}}}
function drawRange(){const fy=18*T,lx=RANGE.line*T;
 R(lx-1,fy-1,2,1,'rgba(255,255,255,.7)');R(lx-12,fy-14,1.2,14,'#4a3424');R(lx-34,fy-27,44,14,'#6a4a30');R(lx-34,fy-27,44,1,'#8a6440');
 txt('PRACTICE RANGE',lx-12,fy-20.5,'#fff7ea','center',4);txt('SHOOT OR STRIKE',lx-12,fy-15,'#ffd27a','center',3.4);
 for(let x=lx+6;x<69*T;x+=10)R(x,fy-.6,5,.6,'rgba(255,240,200,.35)');
 for(const q of RANGE.targets){const up=q.down<=0,k=up?1:Math.max(.08,1-Math.min(1,(150-q.down)/12));
  if(q.move!=2)R(q.x-.8,q.y+6,1.6,fy-q.y-6,'#5a3a24');else{g.strokeStyle='rgba(200,180,140,.5)';g.lineWidth=.4;g.beginPath();g.moveTo(q.x,q.y-8);g.lineTo(q.x,q.y-40);g.stroke()}
  g.save();g.translate(q.x,q.y);g.scale(1,k);for(const [r,c] of [[7,'#f0e6d0'],[5.5,'#c84a4a'],[4,'#f0e6d0'],[2.5,'#c84a4a'],[1,'#ffd27a']]){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()}g.restore();
  if(!up&&q.down>130)txt('+1',q.x,q.y-10-(150-q.down)*.4,'#ffd27a','center',4.6)}
 if(me&&me.x>(RANGE.line-3)*T&&me.x<69*T)plate('TARGETS  '+RANGE.hits+'    BEST  '+(CX.rangeBest||0),(RANGE.line+8)*T,fy-50,'#fff7ea',4)}
{const _up=update;update=function(k){_up(k);if(CD&&CD.mode=='home'&&state=='play'){villagersUpdate();rangeUpdate()}}}
{const _lc2=loadChapter;loadChapter=function(i,keep){_lc2(i,keep);if(CD&&CD.mode=='home')rangeReset()}}

// a home on the title menu, and an island at the very start of the map
{const _mi=menuItems;menuItems=function(){const r=_mi();if(sub=='main'&&state=='title'&&!r.some(q=>q[1]=='home')){const i=r.findIndex(q=>q[1]=='arcade');r.splice(i>=0?i:1,0,['HOME ISLAND','home'])}return r}}
{const _mn=menuInput;menuInput=function(k){if(state=='title'&&sub=='main'&&k.okP){const it=menuItems()[menuSel];if(it&&it[1]=='home'){sfx('select');csOpen(true,()=>homeStart());return}}_mn(k)}}
MENUDESC.home='Your own island: three merchants, a warm hearth, and things for your bag.';
// charms that are still burning come with you to the next place
{const _lc=loadChapter;loadChapter=function(i,keep){const w=me&&me.bWard,p=me&&me.bPlume;_lc(i,keep);if(me){if(w)me.bWard=w;if(p)me.bPlume=p}SHOP=null;if(CD&&CD.mode=='home')CS.shard=true}}
{const _lx=loadX;loadX=function(){_lx();cxHome()}}
try{cxHome()}catch(e){}
