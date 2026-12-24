// ===== THE HOME ISLAND: a small, peaceful island with three merchants, and the inventory =====
// Reach it from the title menu (HOME ISLAND) or from its island at the start of the world map.
// Money is GLIMMER (✦): foes, chests, guardians and cleared chapters all drop some. It is kept with your other progress.
// The inventory (the BAG) has 10 slots to start (the Smith sells two more twice): hold L2 for the power wheel,
// press R2 to swap to the bag, tilt the stick to pick, let go of L2 to use it. On a keyboard: hold TAB, press SHIFT.
// ---------------- saved data ----------------
function cxHome(){if(!CX)return;if(CX.glim==null)CX.glim=60;if(!Array.isArray(CX.bag))CX.bag=[];if(!CX.up)CX.up={};if(!CX.bagN)CX.bagN=10;while(CX.bag.length<CX.bagN)CX.bag.push(null)}
function glimAdd(n,x,y){cxHome();CX.glim+=n;GLP.push({n,x:x??(me?me.x:0),y:y??(me?me.y-14:0),t:50});GLT=90}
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
function bagUse(i){cxHome();const s=CX.bag[i];if(!s){sfx('deny');say('AN EMPTY SLOT',70);return}const it=ITEMS[s.id],no=it.use();if(no){sfx('deny');say(no,100);return}
 s.n--;if(s.n<=0)CX.bag[i]=null;saveX();say(it.name,90)}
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
function invWheel(k){if(host||!me)return false;cxHome();
 if(wheelOpen&&k.dashP){me.invMode=!me.invMode;sfx('card');if(me.invMode){me.invSel=me.invSel||0;me.invT=0;if(!CX.invSeen){CX.invSeen=1;saveX()}}return 'hold'}
 if(!me.invMode)return false;me.invRot=(me.invRot||0)+.006;me.invT=(me.invT||0)+1;
 if(k.wheel){const N=CX.bagN,a=stickAngle(k);
  if(a!=null){let best=0,bd=9;for(let i=0;i<N;i++){const sa=me.invRot+i*6.283/N-1.5708;let d=Math.abs(((a-sa)%6.283+9.425)%6.283-3.1416);if(d<bd){bd=d;best=i}}if(best!=me.invSel){me.invSel=best;sfx('menu')}}
  if(k.lP&&!k.r&&a==null)me.invSel=(me.invSel+N-1)%N;if(k.rP&&!k.l&&a==null)me.invSel=(me.invSel+1)%N;
  wheelT++;return 'hold'}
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
  const b=host||me,cx=box?box[0]+box[2]/2:clamp((b.x-cam.x)*UVW/WVW,60,VW-60),cy=box?box[1]+box[3]/2-4:clamp((b.y-6-cam.y)*UVH/WVH,50,VH-50);
  g.globalAlpha=Math.min(1,(wheelT||0)/10);R(cx-34,cy-49,68,8,'rgba(6,2,12,.75)');txt(padOn?'R2  ·  OPEN YOUR BAG':'SHIFT  ·  OPEN YOUR BAG',cx,cy-43.5,'#ffd27a','center',3.4);g.globalAlpha=1;return}
 cxHome();const b=host||me,N=CX.bagN,RX=50,RY=36,a=Math.min(1,(me.invT||0)/8),e=ease(a);
 const cx=box?box[0]+box[2]/2:clamp((b.x-cam.x)*UVW/WVW,RX+20,VW-RX-20),cy=box?box[1]+box[3]/2-4:clamp((b.y-6-cam.y)*UVH/WVH,RY+24,VH-RY-36);
 g.globalAlpha=a;const bg=g.createRadialGradient(cx,cy,RY*.6,cx,cy,RX+40);bg.addColorStop(0,'rgba(10,6,4,.6)');bg.addColorStop(1,'rgba(10,6,4,0)');g.fillStyle=bg;g.fillRect(cx-RX-46,cy-RX-46,RX*2+92,RX*2+92);
 g.strokeStyle='rgba(255,210,122,.18)';g.lineWidth=5;g.beginPath();g.ellipse(cx,cy,RX*e,RY*e,0,0,7);g.stroke();g.strokeStyle='rgba(255,210,122,.5)';g.lineWidth=.5;g.beginPath();g.ellipse(cx,cy,RX*e+5,RY*e+5,0,0,7);g.stroke();
 for(let i=0;i<N;i++){const an=me.invRot+i*6.283/N-1.5708,x=cx+Math.cos(an)*RX*e,y=cy+Math.sin(an)*RY*e,on=i==me.invSel,s=CX.bag[i],r=on?9.5:7.5;
  if(on)glow(x,y,22,s?ITEMS[s.id].col:'#8a7a6a',.7);g.fillStyle='#0f0a08';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle=on?'#ffd27a':s?'#8a6a40':'#3a2e24';g.lineWidth=on?1.2:.7;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
  if(s){itemIcon(s.id,x,y,on?1.15:.9);if(s.n>1)txt('×'+s.n,x+r-1,y+r,'#fff7ea','center',3)}else R(x-.5,y-.5,1,1,'#3a2e24')}
 // the middle: what's in the chosen slot
 const s=CX.bag[me.invSel],it=s&&ITEMS[s.id];
 txt('BAG  ·  '+CX.bag.filter(q=>q).length+'/'+N,cx,cy-RY-12,'#ffd27a','center',3.6);
 const ly=cy+RY+16,w=Math.max(96,(it?it.desc.length:16)*3.1+16);R(cx-w/2,ly-8,w,22,'rgba(10,6,4,.88)');R(cx-w/2,ly-8,w,.6,'#ffd27a');
 txt(it?it.name:'AN EMPTY SLOT',cx,ly-1.5,it?'#fff7ea':'#8a7a6a','center',4.2);txt(it?it.desc:'Buy things on the Home Island.',cx,ly+4.5,'#c8bcd8','center',3.2);
 txt(padOn?'STICK PICK  ·  LET GO OF L2 TO USE  ·  R2 POWERS':'ARROWS PICK  ·  LET GO OF TAB TO USE  ·  SHIFT POWERS',cx,ly+11,'#8a7a98','center',3);
 txt('✦ '+CX.glim,cx,cy+1,'#ffd27a','center',4);g.globalAlpha=1}}
// ---------------- the HUD: glimmer, active charms, little floating numbers ----------------
{const _dh=drawHUD;drawHUD=function(){_dh();if(!CD||!me||MP()&&splitOn&&splitOn())return;cxHome();if(GLT)GLT--;
 const show=CD.mode=='home'||GLT>0||wheelOpen;if(show){g.globalAlpha=CD.mode=='home'?1:Math.min(1,GLT/20+(wheelOpen?1:0));R(4,40,36,9,'rgba(6,2,12,.6)');txt('✦ '+CX.glim,8,46.5,'#ffd27a','left',4);g.globalAlpha=1}
 let bx=44;for(const [k,id,tm] of [['bTonic','tonic',1200],['bSwift','feather',1200],['bWard','ward',0],['bPlume','plume',0]])if(me[k]>0){R(bx-5,39,10,11,'rgba(6,2,12,.6)');itemIcon(id,bx,44,.8);if(tm)R(bx-4,48.5,8*me[k]/tm,1,ITEMS[id].col);else if(me[k]>1)txt(''+me[k],bx+4,49,'#fff','center',3);bx+=12}}}
{const _dw=drawWorldObjects;drawWorldObjects=function(){_dw();
 for(const p of GLP){p.t--;p.y-=.4;g.globalAlpha=Math.min(1,p.t/15);txt('+'+p.n+' ✦',p.x,p.y,'#ffd27a','center',3.6);g.globalAlpha=1}GLP=GLP.filter(p=>p.t>0);
 for(const z of ZAPS){z.t--;g.strokeStyle=`rgba(255,240,140,${z.t/16})`;g.lineWidth=1.4;g.beginPath();g.moveTo(z.x+(rnd(tick)-.5)*8,z.y-90);for(let i=1;i<6;i++)g.lineTo(z.x+(rnd(tick+i)-.5)*14,z.y-90+i*18);g.stroke();glow(z.x,z.y,20,'#fff08a',z.t/16)}ZAPS=ZAPS.filter(z=>z.t>0);
 if(CD&&CD.mode=='home')drawHome()}}
// ---------------- the island itself ----------------
THEMES.home={stone:'#5a4636',top:'#7ec46a',moss:'#4a8a4a',sky:['#120a1e','#4a2648','#e88a6a'],far:'#3a2440',mid:'#22162a',accent:'#ffd27a',amb:.22,amc:'#0a0610',weather:'dust',liquid:'water',dust:'#ffe8a0',moon:'#fff0d0'};
const MERCH=[
 {id:'mirel',name:'MIREL',role:'THE APOTHECARY',tx:23,col:'#5fd8a0',robe:'#2a5a4a',hood:'#1e4438',hello:'Sit. Rest. Nothing out there is worth bleeding over.',stock:['rest','draught','elixir','vial','incense']},
 {id:'brask',name:'BRASK',role:'THE SMITH',tx:33,col:'#ff8a3a',robe:'#5a2a1a',hood:'#3a1a10',hello:'Steel remembers every swing. Let me teach yours.',stock:['mask','edge','soles','bag']},
 {id:'tamsin',name:'TAMSIN',role:'THE TRADER',tx:43,col:'#c9a0ff',robe:'#3a2a5a',hood:'#261a40',hello:'Odd things from odd shores. All of it for sale, dear.',stock:['tonic','feather','ward','thunder','sand','plume']}];
const UPS={
 rest:{name:'REST AND MEND',desc:'Mirel tends your wounds: every heart, all your mana and your veil.',price:()=>0,ok:()=>true,buy(){me.hp=me.maxHp;me.mana=99;veil=0;cool=0;sfx('heal');burst(me.x,me.y,'#5fd8a0',26,2.2,30,0,true);return 'RESTED AND WHOLE'}},
 mask:{name:'MASK VESSEL',desc:'One more heart to carry, for good.',price:()=>50+30*(CX.up.mask||0),ok:()=>CX.masks<10,full:'YOU CARRY ALL THE HEARTS YOU CAN',buy(){CX.masks++;CX.up.mask=(CX.up.mask||0)+1;me.maxHp=5+CX.masks;me.hp=me.maxHp;return 'ONE MORE HEART  ·  '+me.maxHp+' IN ALL'}},
 edge:{name:'KEEN EDGE',desc:'Every strike and bolt deals one more damage, for good.',price:()=>[80,150][CX.up.edge||0],ok:()=>(CX.up.edge||0)<2,full:'BRASK HAS NOTHING SHARPER',buy(){CX.up.edge=(CX.up.edge||0)+1;return 'KEEN EDGE  ·  LEVEL '+CX.up.edge}},
 soles:{name:'SWIFT SOLES',desc:'Run a little faster, for good.',price:()=>[60,110][CX.up.soles||0],ok:()=>(CX.up.soles||0)<2,full:'THEY COULD NOT BE LIGHTER',buy(){CX.up.soles=(CX.up.soles||0)+1;return 'SWIFT SOLES  ·  LEVEL '+CX.up.soles}},
 bag:{name:'BIGGER BAG',desc:'Two more slots in your bag.',price:()=>[40,80][(CX.bagN-10)/2],ok:()=>CX.bagN<14,full:'THE BAG IS AS BIG AS IT GETS',buy(){CX.bagN+=2;cxHome();return 'YOUR BAG HOLDS '+CX.bagN}}};
function goodOf(id){if(UPS[id])return {...UPS[id],up:1,price:UPS[id].price()};const it=ITEMS[id];return {name:it.name,desc:it.desc,price:it.price,ok:()=>true,item:1}}
let HOME_CH=-1;
const HOME={num:'⌂',title:'HOME ISLAND',sub:'Where the lanterns are always lit',theme:'home',music:'title',w:72,h:24,mode:'home',hints:[],arenas:[],intro:[],after:[],
 lore:['YOUR BAG: HOLD L2 FOR THE POWER WHEEL, THEN PRESS R2 TO SWAP TO YOUR BAG. TILT THE STICK TO PICK A SLOT, AND LET GO OF L2 TO USE IT. ON A KEYBOARD: HOLD TAB, PRESS SHIFT.',
  'THE MERCHANTS TAKE GLIMMER ✦. FOES, CHESTS, GUARDIANS AND EVERY CHAPTER YOU CLEAR WILL GIVE YOU SOME. COME HOME TO SPEND IT.'],
 build(m){m.fill(0,0,1,24,'#');m.fill(71,0,1,24,'#');m.fill(0,0,72,1,'#');
  m.fill(0,23,72,1,'#');m.fill(1,19,9,4,'~');m.fill(1,18,9,1,'=');m.set(3,17,'>');
  m.fill(10,18,46,5,'#');m.fill(52,16,4,2,'#');m.fill(56,14,15,9,'#');
  m.set(13,17,'S');m.set(16,17,'C');m.set(11,17,'r');m.set(60,13,'r');
  m.fill(46,12,4,1,'=');m.fill(50,10,3,1,'=');
  for(const x of [20,28,38,48])m.set(x,14,'t');m.set(62,10,'t')}};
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
 if(CD&&CD.mode=='home'&&k.uP&&!wheelOpen){const m=nearMerch();if(m){SHOP={m,sel:0,t:0,msg:m.hello,mt:0};sfx('card');return null}}
 const iv=invWheel(k);if(iv=='hold')return MP()?{}:(wheelT%4==0?{}:null);if(iv=='used')k=Object.assign({},k,{wheel:false});
 return _xs(k)}}
function shopInput(k){const S=SHOP,L=S.m.stock;S.t++;
 if(k.uP){S.sel=(S.sel+L.length-1)%L.length;sfx('menu')}if(k.dP){S.sel=(S.sel+1)%L.length;sfx('menu')}
 if(k.backP||k.pauseP){SHOP=null;sfx('menu');return}
 if((k.okP||k.jumpP||k.atkP)&&S.t>8){const id=L[S.sel],gd=goodOf(id);cxHome();
  if(!gd.ok()){S.msg=gd.full;sfx('deny');return}if(CX.glim<gd.price){S.msg='YOU NEED '+(gd.price-CX.glim)+' MORE GLIMMER';sfx('deny');return}
  if(gd.item&&!bagAdd(id)){S.msg='YOUR BAG IS FULL';sfx('deny');return}
  CX.glim-=gd.price;S.msg=gd.up?UPS[id].buy():gd.name+' GOES IN YOUR BAG';sfx(gd.up?'fanfare':'chest');saveX()}}
{const _dh=drawHUD;drawHUD=function(){_dh();if(CD&&CD.mode=='home'&&!SHOP&&state=='play'&&!wheelOpen){const m=nearMerch();if(m){txt((padOn?'▲':'↑')+'  TALK TO '+m.name,VW/2,VH-30,'#fff7ea','center',4.2)}}
 if(!SHOP)return;const S=SHOP,m=S.m,a=Math.min(1,S.t/8),W=250,H=126,X=VW/2-W/2,Y=VH/2-H/2-4;cxHome();
 g.globalAlpha=a*.7;R(0,0,VW,VH,'#05030a');g.globalAlpha=a;R(X,Y,W,H,'#140e18');R(X,Y,W,1,m.col);R(X,Y+H-1,W,1,m.col);
 // the merchant, up close
 glow(X+38,Y+52,40,m.col,.3);drawMerchant(m,X+38,Y+80,2.2,true);
 serif(m.name,X+38,Y+96,8,'#fff7ea');txt(m.role,X+38,Y+103,m.col,'center',3.2);
 txt('✦ '+CX.glim,X+W-8,Y+9,'#ffd27a','right',4.2);
 m.stock.forEach((id,i)=>{const gd=goodOf(id),y=Y+16+i*13,on=i==S.sel;if(on)R(X+76,y-6,W-84,12,'rgba(255,255,255,.07)');
  itemIcon(id,X+84,y,on?1.1:.9);txt(gd.name,X+92,y+1.5,on?'#fff7ea':'#c8bcd8','left',3.8);
  const price=!gd.ok()?'—':gd.price?'✦ '+gd.price:'FREE';txt(price,X+W-10,y+1.5,!gd.ok()?'#5a5068':CX.glim>=gd.price?'#ffd27a':'#a06060','right',3.8);
  if(gd.item){const have=CX.bag.reduce((n,s)=>n+(s&&s.id==id?s.n:0),0);if(have)txt('×'+have,X+W-44,y+1.5,'#8a7a98','right',3.2)}});
 const gd=goodOf(m.stock[S.sel]);R(X+76,Y+H-27,W-84,.5,'rgba(232,220,196,.25)');txt(gd.desc,X+80,Y+H-19,'#e8dcc4','left',3.4);
 txt(S.msg,X+80,Y+H-11,'#ffd27a','left',3.4);
 txt(padOn?'▲ ▼ CHOOSE   ✕ BUY   ○ LEAVE':'↑ ↓ CHOOSE   ENTER BUY   ESC LEAVE',VW/2,Y+H+8,'#9a90a8','center',3.4);g.globalAlpha=1}}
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
 for(const [bx,c] of [[29*T+2,'#7a5434'],[38*T+4,'#6a4a2c'],[48*T,'#7a5434']]){R(bx-4,fy-8,8,8,c);R(bx-4,fy-6,8,.8,'#3a2a1a');R(bx-4,fy-2.5,8,.8,'#3a2a1a')}
 R(37*T-2,fy-6,7,6,'#8a6a40');R(37*T-2,fy-6,7,.8,'#a08050');
 // string lights over the market
 g.strokeStyle='rgba(40,30,20,.8)';g.lineWidth=.4;g.beginPath();g.moveTo(20*T,fy-40);g.quadraticCurveTo(28*T,fy-30,33*T+8,fy-38);g.quadraticCurveTo(38*T,fy-30,46*T,fy-40);g.stroke();
 for(let i=0;i<18;i++){const k=i/17,x=lerp(20*T,46*T,k),y=fy-40+Math.sin(k*6.283*2)*-5+5;const c=['#ffd27a','#ff8a9a','#7ff6ff','#c9a0ff'][i%4],on=.6+.4*Math.sin(t/14+i);R(x-.7,y,1.4,1.6,c);glow(x,y+1,5,c,.4*on)}
 for(const m of MERCH){const x=m.tx*T+8;drawStall(m,x,fy);drawMerchant(m,x,fy);
  if(me&&Math.abs(me.x-x)<44){txt(m.name,x,fy-36,m.col,'center',3.6);txt(m.role,x,fy-32,'#c8bcd8','center',2.8)}}
 // flowers and grass along the path
 for(let i=0;i<34;i++){const x=11*T+i*13+rnd(i*3)*6;if(x>52*T)break;const sw=Math.sin(t/25+i)*.8;R(x+sw*.5,fy-3,.6,3,'#3a7a3a');R(x+sw-.6,fy-4,1.4,1.4,['#ff8aa8','#fff0b0','#c8a0ff','#8ad8ff'][i%4])}
 // a palm on the hill, the lighthouse and its turning light
 {const px=55*T,py=16*T;g.strokeStyle='#6a4a30';g.lineWidth=2;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px-4,py-14,px+2,py-26);g.stroke();
  for(let i=0;i<6;i++){const a=-2.6+i*.55+Math.sin(t/40+i)*.05;g.strokeStyle='#3a8a4a';g.lineWidth=1.4;g.beginPath();g.moveTo(px+2,py-26);g.quadraticCurveTo(px+2+Math.cos(a)*8,py-28+Math.sin(a)*6,px+2+Math.cos(a)*14,py-24+Math.sin(a)*10);g.stroke()}}
 {const lx=66*T,ly=14*T;R(lx-7,ly-40,14,40,'#e8e0d0');for(let i=0;i<4;i++)R(lx-7,ly-36+i*10,14,4,'#c84a4a');R(lx-9,ly-44,18,4,'#3a3a44');R(lx-6,ly-52,12,8,'#ffe8a0');R(lx-7,ly-55,14,3,'#3a3a44');glow(lx,ly-48,26,'#ffe8a0',.8);
  const a=Math.sin(t/60);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.18;g.fillStyle='#fff0c0';g.beginPath();g.moveTo(lx,ly-48);g.lineTo(lx+a*260,ly-80);g.lineTo(lx+a*260,ly-30);g.fill();g.restore()}
 // boats on the water by the dock, gulls overhead, fireflies
 {const bx=6*T,by=19*T+Math.sin(t/30)*1.2;R(bx-12,by-3,24,4,'#6a4028');R(bx-14,by-4,28,1.2,'#8a5a38');R(bx-.5,by-22,1,19,'#5a4030');g.fillStyle='#e8e0d0';g.beginPath();g.moveTo(bx+.5,by-21);g.lineTo(bx+10,by-6);g.lineTo(bx+.5,by-6);g.fill()}
 for(let i=0;i<3;i++){const gx=((t*.4+i*160)%(72*T)),gy=5*T+i*14+Math.sin(t/20+i)*4,w=Math.sin(t/6+i)*2;g.strokeStyle='#f0e8e0';g.lineWidth=.7;g.beginPath();g.moveTo(gx-4,gy-w);g.lineTo(gx,gy);g.lineTo(gx+4,gy-w);g.stroke()}
 for(let i=0;i<14;i++){const x=12*T+rnd(i*7)*44*T+Math.sin(t/50+i)*10,y=fy-14-rnd(i*3)*40+Math.cos(t/40+i)*6,a=.5+.5*Math.sin(t/12+i*2);glow(x,y,5,'#fff6a0',.6*a);R(x-.4,y-.4,.8,.8,'#fffbe0')}
 // signs: the bag, and the dock
 {const sx=8.5*T,sy=fy;R(sx-.6,sy-12,1.2,12,'#4a3424');R(sx-14,sy-20,28,9,'#6a4a30');R(sx-14,sy-20,28,1,'#8a6440');txt('◀ SAIL',sx,sy-14,'#fff7ea','center',3.4)}
 {const sx=26*T,sy=fy;R(sx-.6,sy-10,1.2,10,'#4a3424');R(sx-22,sy-20,44,10,'#6a4a30');R(sx-22,sy-20,44,1,'#8a6440');txt(padOn?'BAG: HOLD L2 + R2':'BAG: HOLD TAB + SHIFT',sx,sy-13.5,'#ffd27a','center',3.2)}}
// a home on the title menu, and an island at the very start of the map
{const _mi=menuItems;menuItems=function(){const r=_mi();if(sub=='main'&&state=='title'&&!r.some(q=>q[1]=='home')){const i=r.findIndex(q=>q[1]=='arcade');r.splice(i>=0?i:1,0,['HOME ISLAND','home'])}return r}}
{const _mn=menuInput;menuInput=function(k){if(state=='title'&&sub=='main'&&k.okP){const it=menuItems()[menuSel];if(it&&it[1]=='home'){sfx('select');csOpen(true,()=>homeStart());return}}_mn(k)}}
MENUDESC.home='Your own island: three merchants, a warm hearth, and things for your bag.';
// charms that are still burning come with you to the next place
{const _lc=loadChapter;loadChapter=function(i,keep){const w=me&&me.bWard,p=me&&me.bPlume;_lc(i,keep);if(me){if(w)me.bWard=w;if(p)me.bPlume=p}SHOP=null;if(CD&&CD.mode=='home')CS.shard=true}}
{const _lx=loadX;loadX=function(){_lx();cxHome()}}
try{cxHome()}catch(e){}
