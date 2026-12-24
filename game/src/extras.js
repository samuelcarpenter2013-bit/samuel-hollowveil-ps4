// ---------------- extras: forms & power wheel, chests, bonus levels, stats, mod menu ----------------
const XKEY='hollowveil-x';
let CX=null;
function newX(){return {powers:['vael'],form:'vael',loadout:['ember','storm','grave'],tags:{},chests:[],bonus:[],masks:0,stats:{kills:0,deaths:0,time:0,chests:0,bosses:0}}}
function loadX(){try{const s=JSON.parse(localStorage.getItem(XKEY)||'null');CX=Object.assign(newX(),s||{});if(!Array.isArray(CX.loadout)||CX.loadout.length!=3)CX.loadout=newX().loadout;if(!CX.tags)CX.tags={};CX.stats=Object.assign(newX().stats,CX.stats||{})}catch(e){CX=newX()}}
function saveX(){try{localStorage.setItem(XKEY,JSON.stringify(CX))}catch(e){}}
function resetX(){CX=newX();saveX()}
loadX();

// ---- forms ----
const FORMS={
 vael:{name:'VAEL',sub:'THE ARCHMAGE',col:'#7ff6ff',desc:'Staff combo and the arcane bolt. Balanced and reliable.',how:''},
 ember:{name:'EMBER BRAND',sub:'FORM OF FIRE',col:'#ff8a3a',desc:'Strikes burn for extra damage. The bolt bursts into three fireballs.',how:'DEFEAT THE WARDEN'},
 storm:{name:'STORMCALLER',sub:'FORM OF LIGHTNING',col:'#b8a8ff',desc:'Strikes come lightning-fast. The bolt becomes a piercing lance that costs less mana.',how:'OPEN THE SUNKEN CHEST IN THE DROWNED BELLWORKS'},
 grave:{name:'GRAVE BLADE',sub:'FORM OF SOULS',col:'#8affc8',desc:'Heavy strikes; the third blow hurls a crescent wave. The bolt looses three homing souls.',how:'CLEAR THE HOLLOW CHOIR'},
 frost:{name:'FROSTBOUND',sub:'FORM OF ICE',col:'#bff4ff',desc:'Every hit freezes foes solid for a moment. The bolt is an ice shard that locks them in place.',how:'OPEN THE CHEST IN THE BONE ORCHARD'},
 blood:{name:'BLOODMOON',sub:'FORM OF BLOOD',col:'#ff3a5a',desc:'Every fourth strike that lands mends a mask. The bolt is a scythe that flies out and comes back.',how:'DEFEAT THE CROWNFORGED'},
 void:{name:'VOIDWALKER',sub:'FORM OF THE ABYSS',col:'#b070ff',desc:'The bolt opens a slow black hole that drags foes in and grinds them down.',how:'OPEN THE CHEST IN THE SUNKEN VAULT'},
 star:{name:'STARFALL',sub:'FORM OF THE HEAVENS',col:'#ffe6a0',desc:'The bolt calls three stars down on the foes ahead. Your third strike calls one more.',how:'OPEN THE CHEST IN THE EMBER GAUNTLET'},
 crown:{name:'HOLLOW KING',sub:'FORM OF THE CROWN',col:'#ffd27a',desc:'Strikes hit harder. The bolt splits into twin shockwaves along the ground, both ways at once.',how:'DEFEAT REGENT CORVIN'}};
const ALLFORMS=['vael','ember','storm','grave','frost','blood','void','star','crown'];
const wheelIds=()=>['vael',...CX.loadout]; // top, lower-right, bottom, lower-left
const WANG=[-Math.PI/2,Math.PI/6,Math.PI/2,Math.PI*5/6];
let gainQ=[];
function grant(kind,id){if(kind=='power'){if(CX.powers.includes(id))return false;CX.powers.push(id);let put=CX.loadout.includes(id);if(!put){const k=CX.loadout.findIndex(x=>!CX.powers.includes(x));if(k>=0){CX.loadout[k]=id;put=true}}
  gainQ.push(['POWER AWAKENED',FORMS[id].name,put?'HOLD L2  ·  OR TAB  ·  TO CHANGE FORM':'EQUIP IT FROM THE EQUIP TAB IN THE PAUSE MENU'])}
 else if(kind=='mask'){CX.masks=Math.min(10,CX.masks+1);if(me){me.maxHp=5+CX.masks;me.hp=me.maxHp}gainQ.push(['MASK VESSEL','You can bear one more wound',''])}
 else if(kind=='mana'){if(me)me.mana=99;gainQ.push(['WELL OF MANA','Your vessel brims',''])}
 saveX();return true}

// sigils for the wheel, HUD and menus
function sigil(id,x,y,s=1,col){const c=col||FORMS[id].col;g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=c;g.strokeStyle=c;g.lineWidth=1;
 if(id=='vael'){R(-.6,-2,1.2,9,'#a07a50');g.beginPath();g.moveTo(0,-8);g.lineTo(2.6,-3.5);g.lineTo(0,-1);g.lineTo(-2.6,-3.5);g.fill();R(-.5,-6.5,1,2,'#ffffff')}
 else if(id=='ember'){g.beginPath();g.moveTo(0,-8);g.quadraticCurveTo(5,-2,3.5,3);g.quadraticCurveTo(2,6,0,6);g.quadraticCurveTo(-2,6,-3.5,3);g.quadraticCurveTo(-4,-1,-1,-3);g.quadraticCurveTo(-.5,-5,0,-8);g.fill();g.fillStyle='#ffe0a0';g.beginPath();g.moveTo(0,-1);g.quadraticCurveTo(2.2,2,1.4,4);g.lineTo(-1.4,4);g.quadraticCurveTo(-2,2,0,-1);g.fill()}
 else if(id=='storm'){g.beginPath();g.moveTo(1.5,-8);g.lineTo(-3.5,0.5);g.lineTo(-.3,0.5);g.lineTo(-1.8,7.5);g.lineTo(3.8,-1.2);g.lineTo(.6,-1.2);g.closePath();g.fill()}
 else if(id=='frost'){g.lineWidth=1.3;g.lineCap='round';for(let a=0;a<3;a++){g.save();g.rotate(a*Math.PI/3);g.beginPath();g.moveTo(0,-7);g.lineTo(0,7);g.moveTo(-2,-5);g.lineTo(0,-3.5);g.lineTo(2,-5);g.moveTo(-2,5);g.lineTo(0,3.5);g.lineTo(2,5);g.stroke();g.restore()}}
 else if(id=='blood'){g.beginPath();g.arc(-1,0,6.5,-Math.PI*.6,Math.PI*.6,true);g.arc(-3.5,0,5,Math.PI*.55,-Math.PI*.55);g.fill();g.beginPath();g.moveTo(4,-3);g.quadraticCurveTo(6.5,1,4,3.5);g.quadraticCurveTo(1.5,1,4,-3);g.fill()}
 else if(id=='void'){g.lineWidth=1.5;g.beginPath();g.arc(0,0,6,0,7);g.stroke();g.fillStyle='#0a0414';g.beginPath();g.arc(0,0,4.2,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(1.5,-1.5,1.2,0,7);g.fill();g.lineWidth=.6;g.beginPath();g.arc(0,0,8,.4,2);g.stroke();g.beginPath();g.arc(0,0,8,3.5,5.1);g.stroke()}
 else if(id=='star'){g.beginPath();for(let i=0;i<10;i++){const r=i%2?3:7.5,a=-Math.PI/2+i*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();R(-.8,-.8,1.6,1.6,'#ffffff')}
 else if(id=='crown'){g.beginPath();g.moveTo(-7,4);g.lineTo(-7,-3);g.lineTo(-3.5,1);g.lineTo(0,-6);g.lineTo(3.5,1);g.lineTo(7,-3);g.lineTo(7,4);g.fill();R(-7,5,14,1.6,c);R(-.8,-1,1.6,1.6,'#ff4a5e')}
 else if(id=='grave'){g.beginPath();g.arc(0,0,6.5,-Math.PI*.75,Math.PI*.75);g.arc(2.6,0,5,Math.PI*.7,-Math.PI*.7,true);g.fill();R(-1.2,-1.2,1.2,1.2,'#0a0612');R(.6,-1.2,1.2,1.2,'#0a0612')}
 g.restore()}
function lockGlyph(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);R(-3,-1,6,5,'#6a6078');g.strokeStyle='#6a6078';g.lineWidth=1;g.beginPath();g.arc(0,-1,2,Math.PI,0);g.stroke();R(-.5,.5,1,2,'#1a1424');g.restore()}

// ---- form behaviour ----
let SWING=false;
function castForm(p,F){const f=p.face,x=p.x+f*12,y=p.y-3;
 if(F=='ember'){for(const vy of [-1.3,0,1.3])shots.push({k:'fire',x,y,vx:f*5.2,vy,r:4.5,dmg:3,me:1,life:60,c:'#ff8a3a'});sfx('flare')}
 else if(F=='storm'){shots.push({k:'lance',x,y,vx:f*11,vy:0,r:5,dmg:4,me:1,life:40,pierce:new Set(),c:'#c8c0ff'});sfx('bolt');addShake(7)}
 else if(F=='frost'){shots.push({k:'ice',x,y,vx:f*7,vy:0,r:5,dmg:4,me:1,life:60,c:'#bff4ff'});sfx('parry')}
 else if(F=='blood'){shots.push({k:'scythe',x,y,vx:f*7.5,vy:0,r:7,dmg:3,me:1,life:90,pierce:new Set(),ret:f,c:'#ff3a5a'});sfx('swoop')}
 else if(F=='void'){voids.push({x,y,vx:f*2.2,t:150});sfx('orb')}
 else if(F=='star')callStars(p,3);
 else if(F=='crown'){for(const d of [-1,1])shots.push({k:'wave',x:p.x+d*8,y:p.y+p.hh-5,vx:d*3.4,vy:0,r:6,dmg:3,me:1,life:60,ground:1,pierce:new Set(),c:'#ffd27a'});addShake(8);sfx('slam')}
 else if(F=='grave'){for(let i=0;i<3;i++)shots.push({k:'soul',x,y:y-6+i*6,vx:f*(2.5+i*.4),vy:(i-1)*1.6,r:4,dmg:2,me:1,life:110,seek:1,c:'#8affc8'});sfx('orb')}}
{const _ai=attackInput;attackInput=function(p,k){const F=CX.form;
 if(F!='vael'&&k.boltP&&!p.atk&&!p.cast){const cost=F=='storm'?25:33;if(p.mana>=cost){p.mana-=cost;p.cast=16;endVeil();castForm(p,F);p.vx-=p.face*1.5}else{say('NOT ENOUGH MANA — STRIKE FOES TO GATHER IT',90);sfx('deny')}k=Object.assign({},k,{boltP:false})}
 const was=p.atk;_ai(p,k);
 if(!was&&p.atk){if(F=='storm'){p.acd=Math.round(p.acd*.6);p.atk=Math.max(9,p.atk-4);p.atkHit=p.atk-2}else if(F=='grave')p.acd=Math.round(p.acd*1.15)}}}
{const _ds=doSwing;doSwing=function(p){SWING=true;_ds(p);SWING=false;const F=CX.form,f=p.face;
 if(F=='ember')for(let i=0;i<8;i++)parts.push({x:p.x+f*(10+rnd(tick+i)*20),y:p.y-6+rnd(i+tick)*12,vx:f*.5,vy:-.6-rnd(i)*.8,g:0,t:20,m:20,c:i%2?'#ff8a3a':'#ffd27a',glow:true,s:1.5});
 if(F=='grave'&&p.atkK=='h3'){shots.push({k:'crescent',x:p.x+f*14,y:p.y-2,vx:f*5,vy:0,r:7,dmg:3,me:1,life:36,pierce:new Set(),c:'#8affc8'});sfx('swoop')}
 if(F=='storm')burst(p.x+f*16,p.y-2,'#c8c0ff',5,1.6,12,0,true);
 if(F=='star'&&p.atkK=='h3')callStars(p,1);if(F=='frost')burst(p.x+f*16,p.y-2,'#e8fbff',6,1.2,16,0,true)}}
const BONUSDMG=['ember','grave','crown'];
function bloodHit(){if(CX.form!='blood'||!SWING)return;CX.bloodN=(CX.bloodN||0)+1;if(CX.bloodN%4==0&&me.hp<me.maxHp){me.hp++;burst(me.x,me.y-4,'#ff3a5a',14,1.4,26,-.02,true);sfx('healTick')}}
{const _hf=hurtFoe;hurtFoe=function(f,n,fromX,src={}){if(MOD.onehit&&f!==host)n=999;else if(SWING&&BONUSDMG.includes(CX.form))n+=1;const r=_hf(f,n,fromX,src);
 if(r&&f!==host&&CX.form=='frost'&&foes.includes(f)){f.frz=SWING?50:110}if(r&&f!==host)bloodHit();return r}}
{const _hb=hurtBoss;hurtBoss=function(n,fromX,src){if(MOD.onehit&&boss)n=Math.max(n,boss.hp);else if(SWING&&BONUSDMG.includes(CX.form))n+=1;const r=_hb(n,fromX,src);if(r)bloodHit();return r}}
let voids=[],stars=[];
function callStars(p,n){const tg=foes.filter(e=>e!==host&&sgn(e.x-p.x)==p.face&&Math.abs(e.x-p.x)<240&&Math.abs(e.y-p.y)<120).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)).map(e=>[e.x,e.y+e.hh]);
 if(boss&&!boss.dead&&!boss.intro)tg.unshift([boss.x,boss.y+boss.hh]);for(let i=0;tg.length<n;i++)tg.push([p.x+p.face*(60+i*50),p.y+p.hh]);
 tg.slice(0,n).forEach(([x,gy],i)=>stars.push({x,gy,y:cam.y-20,d:10+i*12}));sfx('rain')}
function extraShots(){
 for(const s of shots)if(s.k=='scythe'){s.vx-=s.ret*.3;if(!s.back&&sgn(s.vx)!=s.ret){s.back=1;s.pierce=new Set()}if(s.back&&Math.abs(s.x-me.x)<12&&Math.abs(s.y-me.y)<16)s.dead=true;if(s.back)s.vy=(me.y-3-s.y)*.08}
 for(const v of voids){v.t--;if(!solidP(v.x+v.vx*3,v.y))v.x+=v.vx;else v.vx=0;
  for(const f of foes){if(f===host)continue;const dx=v.x-f.x,dy=v.y-f.y,d=Math.hypot(dx,dy);if(d<72&&!f.k.armor){moveX(f,sgn(dx)*.9)}if(d<28&&v.t%12==0)hurtFoe(f,1,v.x,{light:1})}
  if(boss&&!boss.dead&&!boss.intro&&Math.abs(boss.x-v.x)<boss.hw+24&&Math.abs(boss.y-v.y)<boss.hh+24&&v.t%18==0)hurtBoss(1,v.x);
  if(tick%2==0){const a=rnd(tick+v.x)*6.28;parts.push({x:v.x+Math.cos(a)*26,y:v.y+Math.sin(a)*26,vx:-Math.cos(a)*1.4,vy:-Math.sin(a)*1.4,g:0,t:18,m:18,c:'#b070ff',glow:true,s:1.2})}
  if(v.t<=0)burst(v.x,v.y,'#b070ff',20,2,30,0,true)}
 voids=voids.filter(v=>v.t>0);
 for(const s of stars){if(s.d>0){s.d--;continue}s.y+=9;if(s.y>=s.gy-4){s.done=1;burst(s.x,s.gy-4,'#ffe6a0',22,2.4,30,0,true);addShake(5);sfx('slam');
  for(const f of [...foes])if(f!==host&&Math.abs(f.x-s.x)<f.hw+18&&Math.abs(f.y-s.gy)<f.hh+26)hurtFoe(f,4,s.x,{bolt:1});
  if(boss&&!boss.dead&&!boss.intro&&Math.abs(boss.x-s.x)<boss.hw+18&&Math.abs(boss.y-s.gy)<boss.hh+30)hurtBoss(4,s.x)}}
 stars=stars.filter(s=>!s.done)}
{const _fu=foeUpdate;foeUpdate=function(f){if(f.frz>0&&f!==host){f.frz--;if(f.flash)f.flash--;return}_fu(f)}}
{const _df=drawFoe;drawFoe=function(f){_df(f);if(f.frz>0){const a=Math.min(1,f.frz/20);g.globalAlpha=.4*a;R(f.x-f.hw-3,f.y-f.hh-3,(f.hw+3)*2,(f.hh+3)*2,'#bff4ff');g.globalAlpha=.8*a;R(f.x-f.hw-3,f.y-f.hh-3,(f.hw+3)*2,1,'#ffffff');R(f.x-f.hw-3,f.y-f.hh-3,1,(f.hh+3)*2,'#ffffff');R(f.x-f.hw+2,f.y-f.hh+2,1,5,'#ffffff');g.globalAlpha=1}}}
function steerSouls(){for(const s of shots){if(!s.seek)continue;let best=null,bd=1e9;
  for(const e of foes){if(e===host)continue;const d=Math.hypot(e.x-s.x,e.y-s.y);if(d<bd){bd=d;best=e}}
  if(boss&&!boss.dead&&!boss.intro){const d=Math.hypot(boss.x-s.x,boss.y-s.y);if(d<bd){bd=d;best=boss}}
  if(best&&bd<220){const a=Math.atan2(best.y-s.y,best.x-s.x),sp=Math.max(3.2,Math.hypot(s.vx,s.vy));s.vx=lerp(s.vx,Math.cos(a)*sp,.12);s.vy=lerp(s.vy,Math.sin(a)*sp,.12)}
  if(tick%2==0)parts.push({x:s.x,y:s.y,vx:0,vy:-.2,g:0,t:14,m:14,c:'#8affc8',glow:true,s:1.2})}}
{const _dsh=drawShots;drawShots=function(){_dsh();
 for(const v of voids){const r=7+Math.sin(tick/5);glow(v.x,v.y,30,'#b070ff',.7);g.fillStyle='#05010a';g.beginPath();g.arc(v.x,v.y,r,0,7);g.fill();g.strokeStyle='#d8a8ff';g.lineWidth=1;g.beginPath();g.arc(v.x,v.y,r+1.5,tick/6,tick/6+4);g.stroke()}
 for(const s of stars){if(s.d>0){g.globalAlpha=.4+.3*Math.sin(tick/2);R(s.x-6,s.gy-2,12,2,'#ffe6a0');g.globalAlpha=1;continue}glow(s.x,s.y,20,'#ffe6a0',.9);R(s.x-.8,s.y-26,1.6,24,'rgba(255,240,200,.5)');g.save();g.translate(s.x,s.y);g.fillStyle='#fffbe8';g.beginPath();for(let i=0;i<10;i++){const r=i%2?2:5,a=-Math.PI/2+i*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.restore()}
 for(const s of shots){
 if(s.k=='ice'){g.save();g.translate(s.x,s.y);g.scale(sgn(s.vx)||1,1);g.fillStyle='#e8fbff';g.beginPath();g.moveTo(9,0);g.lineTo(0,-3.5);g.lineTo(-8,0);g.lineTo(0,3.5);g.fill();g.restore()}
 else if(s.k=='scythe'){g.save();g.translate(s.x,s.y);g.rotate(tick*.5);g.fillStyle='#ff6a80';g.beginPath();g.arc(0,0,8,0,Math.PI*1.2);g.arc(2,-1,6,Math.PI*1.2,0,true);g.fill();g.restore()}
 else if(s.k=='lance'){const d=sgn(s.vx)||1;g.strokeStyle='#ffffff';g.lineWidth=1.4;g.beginPath();g.moveTo(s.x+d*8,s.y);for(let i=1;i<6;i++)g.lineTo(s.x-d*i*5,s.y+(rnd(tick+i)-.5)*6);g.stroke();glow(s.x,s.y,18,'#b8a8ff',.8)}
 else if(s.k=='crescent'){const d=sgn(s.vx)||1;g.fillStyle='#d8ffee';g.beginPath();g.arc(s.x,s.y,9,-Math.PI/2,Math.PI/2,d<0);g.arc(s.x-d*4,s.y,7,Math.PI/2,-Math.PI/2,d>0);g.fill()}
 else if(s.k=='fire'&&tick%2==0)parts.push({x:s.x,y:s.y,vx:-s.vx*.1,vy:-.3,g:0,t:12,m:12,c:'#ffb050',glow:true,s:1.4})}}}
{const _dh=drawHero;drawHero=function(){if(CX.form!='vael'&&!veil){glow(me.x,me.y-2,20+Math.sin(tick/7)*2,FORMS[CX.form].col,.35);if(tick%9==0)parts.push({x:me.x+(rnd(tick)-.5)*12,y:me.y+6,vx:0,vy:-.5,g:0,t:24,m:24,c:FORMS[CX.form].col,glow:true,s:1})}_dh()}}

// ---- the power wheel (hold L2 / Tab) ----
let wheelOpen=false,wheelSel=0,wheelT=0;
function wheelDir(k){if(k.u&&!k.d)return 0;if(k.d&&k.r)return 1;if(k.d&&k.l)return 3;if(k.d)return 2;if(k.r)return 1;if(k.l)return 3;return -1}
function setForm(id){if(id==CX.form)return;if(!CX.powers.includes(id)){sfx('deny');say('THAT POWER SLEEPS  —  '+FORMS[id].how,160);return}
 CX.form=id;saveX();sfx('select');burst(me.x,me.y,FORMS[id].col,24,2,30,0,true);say(FORMS[id].name+'  ·  '+FORMS[id].sub,100)}
// the form wheel opens around the character using it: same size for everyone, P1 included
function drawWheel(){const split=typeof splitOn=='function'&&splitOn(),rects=split?viewRects(PL.length):null;
 for(const P of MP()?PL:[CUR])if(P.ent)withP(P,()=>{if(wheelOpen)drawWheelAround(P,split?rects[PL.indexOf(P)]:null)})}
function drawWheelAround(P,box){const mp=MP(),b=host||me,a=Math.min(1,(wheelT||6)/6),RX=42,RY=30;
 // the same full-size wheel for every player: around them on a shared screen, in the middle of their own view when split
 const cx=box?box[0]+box[2]/2:clamp((b.x-cam.x)*UVW*WZ/WVW,RX+18,VW-RX-18),cy=box?box[1]+box[3]/2-4:clamp((b.y-6-cam.y)*UVH*WZ/WVH,RY+20,VH-RY-(mp&&PL.length>2?44:24)),low=box?box[1]+box[3]/2>VH/2:cy>VH/2-6;
 g.globalAlpha=a;const bg=g.createRadialGradient(cx,cy,RY,cx,cy,RX+46);bg.addColorStop(0,'rgba(6,2,12,.62)');bg.addColorStop(1,'rgba(6,2,12,0)');g.fillStyle=bg;g.fillRect(cx-RX-50,cy-RX-50,RX*2+100,RX*2+100);
 const ring=(rx,ry)=>{g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,7);g.stroke()};
 g.strokeStyle='rgba(232,220,196,.2)';g.lineWidth=6;ring(RX,RY);g.strokeStyle=mp?PCOL[P.i]:'rgba(201,164,106,.55)';g.lineWidth=.6;ring(RX+4,RY+4);
 const ids=wheelIds(),sel=ids[wheelSel],sa=WANG[wheelSel];g.strokeStyle=FORMS[sel].col;g.lineWidth=6;g.beginPath();g.ellipse(cx,cy,RX,RY,0,sa-.42,sa+.42);g.stroke();
 ids.forEach((id,i)=>{const x=cx+Math.cos(WANG[i])*RX,y=cy+Math.sin(WANG[i])*RY,on=i==wheelSel,has=CX.powers.includes(id),r=on?11:9,F=FORMS[id];
  if(on)glow(x,y,24,has?F.col:'#6a6078',.7);
  g.fillStyle='#0b0812';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle=has?F.col:'#4a4058';g.lineWidth=on?1.3:.8;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
  if(has)sigil(id,x,y,on?1.05:.85);else lockGlyph(x,y,on?1.05:.85);if(id==CX.form)R(x-4,y+r+1.5,8,.8,'#e8c87a');
  txt(has?F.name:'? ? ?',x,i==0?y-r-3.5:y+r+6,on?'#fff7ea':has?'#c8bcd8':'#5a5068','center',on?4.4:3.8)});
 // what you're about to pick, under the wheel
 const F=FORMS[sel],has=CX.powers.includes(sel),ly=low?cy-RY-29:cy+RY+30,strong=typeof DEFS!='undefined'?DEFS.filter(d=>mult(ATYPE[sel],d)>1):[],info=has?(strong.length?'STRONG VS '+strong.join(' · '):F.sub):'NOT YET AWAKENED',w=Math.max(84,info.length*3.3+18);
 // in a split view the label goes beside the wheel, so it stays inside that player's own view
 const side=box&&box[2]>=VW-1,lx=side?Math.min(box[0]+box[2]-w/2-4,cx+RX+20+w/2):cx,lyy=side?cy+2:ly;
 R(lx-w/2,lyy-8,w,15,'rgba(8,4,14,.85)');R(lx-w/2,lyy-8,w,.6,has?F.col:'#5a5068');
 serif(has?F.name:'SEALED',lx,lyy-.5,7,'#fff7ea');txt(info,lx,lyy+5.5,has?F.col:'#7a7088','center',3.4);
 if(P===PL[0]&&!mp)txt(padOn?'STICK TO AIM  ·  RELEASE L2 TO CHOOSE':'ARROWS TO AIM  ·  RELEASE TAB  ·  OR 1-4',VW/2,VH-3,'#9a90a8','center',3.8);
 g.globalAlpha=1}
function wrapTxt(s,x,y,w,lh,c,sz,al='center'){g.font=sz+'px '+FPIX;const words=s.split(' ');let line='',yy=y;for(const wd of words){const t=line?line+' '+wd:wd;if(g.measureText(t).width>w&&line){txt(line,x,yy,c,al,sz);line=wd;yy+=lh}else line=t}if(line)txt(line,x,yy,c,al,sz);return yy}

// ---- chests ----
let chests=[];
const CHEST_LOOT={'2:0':['power','storm'],'6:0':['power','frost'],'7:0':['power','void'],'8:0':['power','star']};
function setupChests(){chests=[];let n=0;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(map[y][x]=='H'){const id=CH+':'+n++,o=CX.chests.includes(id);chests.push({x:x*T+8,y:(y+1)*T,id,open:o,lid:o?1:0});map[y][x]='.'}}
function openChest(c){c.open=true;CX.chests.push(c.id);CX.stats.chests++;const [kind,id]=CHEST_LOOT[c.id]||['mask'];
 if(kind=='mask'&&CX.masks>=10)grant('mana');else grant(kind,id);
 burst(c.x,c.y-8,'#ffd27a',30,2.4,44,0,true);addShake(6);hitStop(6);sfx('shard');saveX()}
function drawChests(){for(const c of chests){if(c.open&&c.lid<1)c.lid=Math.min(1,c.lid+.08);const X=c.x,Y=c.y;
 if(!c.open)glow(X,Y-6,16+Math.sin(tick/9)*2,'#ffd27a',.35);
 R(X-7,Y-9,14,9,'#4a2a18');R(X-7,Y-9,14,1,'#6a4228');R(X-7,Y-5,14,1,'#2a160c');for(const d of [-6,4])R(X+d,Y-9,2,9,'#c9a046');R(X-1.5,Y-6,3,3,'#ffd27a');
 if(c.lid<1){R(X-7.5,Y-13,15,4,'#5a3420');R(X-7.5,Y-13,15,1,'#7a4a2c');for(const d of [-6,4])R(X+d,Y-13,2,4,'#c9a046')}
 else{R(X-7.5,Y-17,15,3,'#3a2214');for(const d of [-6,4])R(X+d,Y-17,2,3,'#a07a30');g.globalAlpha=.4+.2*Math.sin(tick/8);R(X-6,Y-10,12,1.5,'#fff0b0');g.globalAlpha=1}
 if(!c.open&&Math.abs(me.x-X)<16&&Math.abs(me.y+me.hh-Y)<14&&!host)txt('↑  OPEN',X,Y-19+Math.sin(tick/10),'#fff7ea','center',4)}}
{const _dwo=drawWorldObjects;drawWorldObjects=function(){_dwo();drawChests()}}

// ---- bonus levels (appended after the six chapters) ----
const BONUS=[
{num:'✦',title:'THE BONE ORCHARD',sub:'A garden of spikes where nothing grows',theme:'crypt',music:'orchard',w:96,h:22,bonus:1,req:1,reward:'THE FROSTBOUND FORM',
 build(m){m.fill(0,0,96,2,'#');m.fill(0,0,2,22,'#');m.fill(94,0,2,22,'#');m.fill(0,19,96,3,'#');m.set(5,18,'S');m.set(9,18,'r');
  m.fill(12,18,6,1,'^');m.fill(14,15,2,1,'=');m.fill(21,15,6,4,'#');m.set(24,14,'a');
  m.fill(27,18,12,1,'^');m.fill(29,14,3,1,'=');m.fill(34,12,3,1,'=');m.fill(39,11,6,8,'#');m.set(42,10,'t');
  m.fill(45,18,15,1,'^');m.fill(47,9,3,1,'=');m.fill(52,7,3,1,'=');m.fill(57,9,3,1,'=');m.fill(60,11,5,8,'#');m.set(62,10,'C');
  m.fill(65,18,18,1,'^');m.fill(67,13,3,1,'=');m.fill(72,11,3,1,'=');m.fill(77,13,3,1,'=');m.fill(83,15,11,4,'#');m.set(86,14,'d');m.set(89,14,'H');m.set(92,14,'>');
  for(const [x,y] of [[16,12],[31,10],[54,4],[74,8],[88,11]])m.set(x,y,'t')},
 hints:[[14,13,'A BONUS TRIAL  ·  REACH THE CHEST AND THE GATE']],lore:['THE ORCHARD WAS PLANTED WITH THE BONES OF THOSE WHO BROKE THE SEALS. IT BEARS NO FRUIT. IT BEARS NO MERCY.'],
 intro:[['raven','A side path. The dead planted a garden here.'],['hero','Then let us see what it grew.']],after:[]},
{num:'✦',title:'THE SUNKEN VAULT',sub:'Pillars in a drowned treasury',theme:'bell',music:'vault',w:100,h:24,bonus:1,req:3,reward:'THE VOIDWALKER FORM',
 build(m){m.fill(0,0,100,2,'#');m.fill(0,0,2,24,'#');m.fill(98,0,2,24,'#');m.fill(0,21,100,3,'#');m.fill(14,20,70,1,'~');m.set(5,20,'S');m.set(9,20,'C');
  [[18,17],[25,14],[32,16],[39,13],[46,15],[53,12],[60,15],[67,13],[74,16],[80,14]].forEach(([x,t])=>m.fill(x,t,3,20-t,'#'));
  m.set(40,12,'b');m.set(54,11,'r');m.set(61,14,'a');m.set(47,8,'w');m.set(70,7,'w');m.set(90,20,'H');m.set(95,20,'>');
  for(const [x,y] of [[8,16],[26,10],[54,8],[81,10],[92,16]])m.set(x,y,'t')},
 hints:[[11,17,'A BONUS TRIAL  ·  CROSS THE DROWNED VAULT']],lore:['THE BELLWORKS KEPT ITS TITHES BELOW THE WATERLINE, WHERE NO THIEF COULD BREATHE. THE VEIL CAME IN, AND NOW NOTHING BREATHES AT ALL.'],
 intro:[['raven','The bell-keepers hid their gold under the water.'],['hero','Gold means nothing to me. But they never kept only gold.']],after:[],respawn:['w']},
{num:'✦',title:'THE EMBER GAUNTLET',sub:'A furnace hall that seals behind you',theme:'foundry',music:'gauntlet',w:70,h:20,bonus:1,req:4,reward:'THE STARFALL FORM',
 build(m){m.fill(0,0,70,3,'#');m.fill(0,0,2,20,'#');m.fill(68,0,2,20,'#');m.fill(0,17,70,3,'#');m.set(5,16,'S');m.set(11,16,'C');
  for(let y=13;y<17;y++){m.set(20,y,'|');m.set(58,y,'|')}m.fill(28,12,6,1,'=');m.fill(44,12,6,1,'=');m.fill(36,8,6,1,'=');
  m.set(63,16,'H');m.set(66,16,'>');for(const [x,y] of [[8,12],[25,8],[39,5],[53,8],[64,12]])m.set(x,y,'t')},
 hints:[[12,13,'A BONUS TRIAL  ·  SURVIVE THE FURNACE HALL']],lore:[],
 arenas:[{x0:20,x1:58,top:3,bot:17,gates:[[20,13,4],[58,13,4]],label:'THE FURNACE SEALS ITS DOORS',
  waves:[[['a',30,16],['d',50,16]],[['c',40,16],['b',30,11]],[['e',34,16],['a',46,16],['w',40,7]],[['c',30,16],['d',48,16],['b',46,11]]]}],
 intro:[['raven','The foundry\'s old proving hall. They tested their iron here.'],['hero','Then let them test it on me.']],after:[]}];
const BONUS0=CHAPTERS.length;CHAPTERS.push(...BONUS);
const MAINN=BONUS0;
function curMain(){return CD&&CD.bonus?mainOf(loadSave()?.ch||0):mainOf(CH)}
function topNow(){return Math.max(curMain(),loadSave()?.top||0)}
function bonusOpen(b,top=topNow()){return top>=CHAPTERS[b].req}
function bonusExit(){if(!CX.bonus.includes(CH)){CX.bonus.push(CH);saveX()}gainQ.push(['BONUS CLEARED',CD.title,'']);sfx('select');state='trans';const s=loadSave();startChapter(s?s.ch:0,!!s)}
{const _nc=nextChapter;nextChapter=function(){if(CD.bonus){bonusExit();return}if(!CD.act&&CH>=MAINN-1)return;if(CH==4)grant('power','grave');_nc()}}
{const _sv=save;save=function(){if(CD&&CD.bonus){saveX();saveSeen();return}_sv();saveX()}}
{const _bd=bossDefeat;bossDefeat=function(){const id=boss&&boss.id;_bd();CX.stats.bosses++;if(id=='warden')grant('power','ember');else if(id=='colossus'){grant('power','blood');grant('mask')}else if(id=='corvin')grant('power','crown');saveX()}}
{const _kf=killFoe;killFoe=function(f){if(f!==host)CX.stats.kills++;_kf(f)}}
{const _die=die;die=function(){CX.stats.deaths++;_die()}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);setupChests();voids=[];stars=[];me.maxHp=5+CX.masks;me.hp=me.maxHp;if(CD.bonus||CD.act)CS.shard=true}}
let TOTAL_CHESTS=0;for(const c of CHAPTERS){const m=buildMap(c);for(const r of m)for(const ch of r)if(ch=='H')TOTAL_CHESTS++}

// ---- mod menu (touchpad / ` key) ----
const MOD={god:0,mana:0,veil:0,onehit:0,jumps:0,speed:0,fly:0};
const MODITEMS=[['god','GOD MODE','Nothing can hurt you. Hazards just put you back.'],['mana','INFINITE MANA','Bolts and healing cost nothing.'],['veil','ENDLESS VEIL','The Veil never fades and never cools down.'],
 ['onehit','ONE-HIT KILLS','Every blow is fatal, even to guardians.'],['jumps','INFINITE JUMPS','Jump and dash again and again in mid-air.'],['speed','SUPER SPEED','Run far faster than any old man should.'],['fly','FLY  ·  NOCLIP','Fly through walls. Hold dash to go faster.'],
 ['act:heal','FULL HEAL','Restore every mask and fill your mana.'],['act:powers','UNLOCK ALL FORMS','Awaken every form at once.'],['act:masks','MAX MASK VESSELS','Raise your health to its limit.'],
 ['act:chapters','UNLOCK EVERY CHAPTER','Open all chapters and bonus trials on the map.'],['act:kill','SMITE ALL ENEMIES','Every foe in this chapter falls.'],['act:boss','FELL THE GUARDIAN','Win the current boss fight instantly.'],
 ['act:shard','GRANT THE CROWN SHARD','Take this chapter\'s shard without the fight.'],['act:exit','TELEPORT TO THE GATE','Jump straight to the way out.'],['act:reset','TURN EVERY MOD OFF','Back to the honest game.']];
let modSel=0,modT=0,modMsg='',modMsgT=0;
function openMod(){state='mod';modT=0;sfx('menu')}
function modAct(id){const a=id.slice(4);
 if(a=='heal'){me.hp=me.maxHp;me.mana=99;modMsg='HEALED'}
 else if(a=='powers'){CX.powers=[...ALLFORMS];saveX();modMsg='ALL FORMS AWAKENED'}
 else if(a=='masks'){CX.masks=10;me.maxHp=15;me.hp=15;saveX();modMsg='NINE MASKS'}
 else if(a=='chapters'){const s=loadSave()||{ch:curMain(),shrine:-1,lit:[],cleared:[],shard:false};s.top=MAINN-1;try{localStorage.setItem('hollowveil-r',JSON.stringify(s))}catch(e){}modMsg='EVERY ROAD IS OPEN'}
 else if(a=='kill'){let n=0;for(const f of [...foes])if(f!==host){killFoe(f);n++}modMsg=n+' FOES SMITTEN'}
 else if(a=='boss'){if(boss&&!boss.dead&&!boss.intro){boss.ghost=false;hurtBoss(boss.hp+999,boss.x);modMsg='THE GUARDIAN FALLS'}else modMsg='NO GUARDIAN IS FIGHTING YOU'}
 else if(a=='shard'){if(CD.bonus){modMsg='NO SHARD IN A BONUS TRIAL'}else{CS.shard=true;for(const r of map)for(let x=0;x<r.length;x++)if(r[x]=='*')r[x]='.';save();modMsg='THE SHARD IS YOURS'}}
 else if(a=='exit'){if(exitPos&&!arena){me.x=exitPos.x;me.y=exitPos.y+8-me.hh-.5;me.vx=me.vy=0;snapCam();modMsg='AT THE GATE'}else modMsg=arena?'THE ARENA HOLDS YOU':'NO GATE HERE'}
 else if(a=='reset'){for(const k in MOD)MOD[k]=0;modMsg='ALL MODS OFF'}
 modMsgT=90}
function modInput(k){modT++;if(modT>3&&(k.modP||k.backP||k.pauseP)){state='play';sfx('menu');return}
 if(k.uP){modSel=(modSel+MODITEMS.length-1)%MODITEMS.length;sfx('menu')}if(k.dP){modSel=(modSel+1)%MODITEMS.length;sfx('menu')}
 if(k.okP||k.jumpP||k.atkP){const [id]=MODITEMS[modSel];if(id.startsWith('act:'))modAct(id);else{MOD[id]=MOD[id]?0:1;modMsg=MODITEMS[modSel][1]+(MOD[id]?'  ON':'  OFF');modMsgT=60}sfx('select')}}
function drawMod(){const W=212,H=156,X=(VW-W)/2,Y=(VH-H)/2;R(0,0,VW,VH,'rgba(2,1,6,.55)');
 R(X,Y,W,H,'rgba(8,4,16,.94)');const hg=g.createLinearGradient(X,0,X+W,0);hg.addColorStop(0,'#ff2a8a');hg.addColorStop(1,'#2af6ff');g.fillStyle=hg;g.fillRect(X,Y,W,13);g.fillRect(X,Y+H-1,W,1);
 txt('VEIL ENGINE  //  MOD MENU',X+6,Y+9,'#0a0410','left',5,FPIX,null);if(modMsgT>0){modMsgT--;txt(modMsg,X+W-6,Y+9,'#ffffff','right',4,FPIX,'#0a0410')}else txt(Object.values(MOD).filter(Boolean).length+' ACTIVE',X+W-6,Y+9,'#0a0410','right',4,FPIX,null);
 const vis=10,start=clamp(modSel-4,0,MODITEMS.length-vis);
 for(let i=0;i<vis;i++){const j=start+i,[id,name]=MODITEMS[j],y=Y+20+i*11,on=j==modSel,act=id.startsWith('act:');
  if(on){const sg=g.createLinearGradient(X,0,X+W,0);sg.addColorStop(0,'rgba(255,42,138,.35)');sg.addColorStop(1,'rgba(42,246,255,.05)');g.fillStyle=sg;g.fillRect(X+3,y-6,W-6,10);R(X+3,y-6,1.5,10,'#2af6ff')}
  txt(name,X+10,y+1,on?'#ffffff':'#b8aed0','left',4.5);
  if(act)txt('▶ RUN',X+W-10,y+1,on?'#2af6ff':'#5a6a80','right',4);
  else{const v=MOD[id];R(X+W-26,y-4,16,6,v?'#2af6ff':'#2a2438');R(v?X+W-18:X+W-26,y-4,8,6,v?'#ffffff':'#6a6080');txt(v?'ON':'OFF',X+W-30,y+1,v?'#2af6ff':'#6a6080','right',3.6)}}
 if(start>0)txt('▲',X+W/2,Y+17,'#5a5070','center',3.5);if(start+vis<MODITEMS.length)txt('▼',X+W/2,Y+H-22,'#5a5070','center',3.5);
 for(let y=Y+14;y<Y+H;y+=2){g.fillStyle='rgba(0,0,0,.12)';g.fillRect(X,y,W,.5)}
 wrapTxt(MODITEMS[modSel][2],X+W/2,Y+H-14,W-20,5,'#d8cce8',3.8);
 txt(padOn?'↑↓ CHOOSE   ✕ TOGGLE   TOUCHPAD CLOSE':'↑↓ CHOOSE   ENTER TOGGLE   `  CLOSE',VW/2,VH-3,'#8a80a0','center',3.8)}
{const _pu=playerUpdate;playerUpdate=function(k){
 if(MOD.fly&&!host){const s=k.dash?7:3.5;me.x=clamp(me.x+((k.r?1:0)-(k.l?1:0))*s,8,MW*T-8);me.y=clamp(me.y+((k.d?1:0)-(k.u?1:0))*s,8,MH*T-8);me.vx=0;me.vy=0;me.on=false;if(k.l)me.face=-1;if(k.r)me.face=1;
  if(me.acd)me.acd--;if(me.cast)me.cast--;if(me.inv)me.inv--;attackInput(me,k);return}
 _pu(k);if(MOD.speed&&!host)moveX(me,me.vx*.7)}}
{const _hm=hurtMe;hurtMe=function(n,fromX){if(MOD.god||MOD.fly)return;_hm(n,fromX)}}
{const _hh=hazardHit;hazardHit=function(e){if(e!==host&&MOD.fly)return;if(e!==host&&MOD.god){Object.assign(me,{x:me.safe.x,y:me.safe.y,vx:0,vy:0});return}_hh(e)}}

// ---- per-frame hook from the main loop; returns the input to play with, or null to hold time ----
let padOn=false;
function xStep(k){if(POSS){possStep();return null}CX.stats.time++;if(CX.stats.time%900==0)saveX();
 if(k.modP){openMod();return null}
 if(MOD.mana)me.mana=99;if(MOD.veil){if(veil>0)veil=VEIL;cool=0}if(MOD.jumps){me.dj=true;me.airDash=true}
 if(gainQ.length&&!cardT&&!bannerT){const [a,b,t]=gainQ.shift();card(a,b);if(t)say(t,240)}
 for(const n of [1,2,3,4])if(k['f'+n+'P'])setForm(wheelIds()[n-1]);
 if(k.wheel&&!deadT&&!host){if(!wheelOpen){wheelOpen=true;wheelT=0;wheelSel=Math.max(0,wheelIds().indexOf(CX.form));sfx('menu')}
  const d=wheelDir(k);if(d>=0&&d!=wheelSel){wheelSel=d;sfx('menu')}wheelT++;if(MP())return {};return wheelT%4==0?{}:null}
 if(wheelOpen){wheelOpen=false;setForm(wheelIds()[wheelSel])}
 for(const c of chests)if(!c.open&&!host&&Math.abs(me.x-c.x)<16&&Math.abs(me.y+me.hh-c.y)<14&&(k.uP||k.atkP)){openChest(c);k=Object.assign({},k,{atkP:false,uP:false})}
 if(WAYPT&&WAYPT.ch==CH&&Math.hypot(me.x-WAYPT.x,me.y-WAYPT.y)<28){WAYPT=null;say('WAYPOINT REACHED',80);sfx('menu')}
 return k}
{const _up=update;update=function(k){steerSouls();extraShots();_up(k)}}

// ---- HUD additions: form badge, waypoint marker, the wheel ----
function drawFormBadge(){const id=CX.form,F=FORMS[id];const bx=16,by=36;
 g.fillStyle='#0a0612';g.beginPath();g.arc(bx,by,7.5,0,7);g.fill();g.strokeStyle=F.col;g.lineWidth=.8;g.beginPath();g.arc(bx,by,6.5,0,7);g.stroke();sigil(id,bx,by,.7);
 txt(padOn?'L2':'TAB',bx,by+12,'#8a80a0','center',3.2)}
function drawXHUD(){
 if(WAYPT&&WAYPT.ch==CH){const sx=(WAYPT.x-cam.x)*UVW*WZ/WVW,sy=(WAYPT.y-cam.y)*UVH*WZ/WVH,on=sx>8&&sx<VW-8&&sy>8&&sy<VH-8,dist=Math.round(Math.hypot(me.x-WAYPT.x,me.y-WAYPT.y)/T);
  if(on){const b=Math.sin(tick/8)*2;g.fillStyle='#ff4aa0';g.beginPath();g.moveTo(sx,sy-10+b);g.lineTo(sx+4,sy-15+b);g.lineTo(sx,sy-20+b);g.lineTo(sx-4,sy-15+b);g.fill();txt(dist+'M',sx,sy-23+b,'#ffd0e8','center',3.6)}
  else{const a=Math.atan2(sy-VH/2,sx-VW/2),ex=clamp(VW/2+Math.cos(a)*200,10,VW-10),ey=clamp(VH/2+Math.sin(a)*200,14,VH-14);g.save();g.translate(ex,ey);g.rotate(a);g.fillStyle='#ff4aa0';g.beginPath();g.moveTo(6,0);g.lineTo(-3,-4);g.lineTo(-1,0);g.lineTo(-3,4);g.fill();g.restore();txt(dist+'M',ex,ey+(ey>VH/2?-7:10),'#ffd0e8','center',3.6)}}
 drawWheel()}
