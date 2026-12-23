// ---------------- animation layer: new poses, veil & possession sequences, trails, cast circles ----------------
Object.assign(HERO,{
 veil:i=>({ln:0,cr:2,cw:12,cu:17,ph:i,f1:[25,62],f2:[36,62],fh:[38,19],bh:[25,21],sa:-.1,glow:1}),
 veil2:()=>({cr:6,ln:-1,cw:2,cu:5,f1:[24,62],f2:[37,62],fh:[35,40],bh:[33,41],sa:0}),
 skid:()=>({ln:-4,cr:2,cw:11,cu:3,f1:[38,62],f2:[24,60],fh:[38,42],bh:[18,40],sa:-.55,sk:-2}),
 ponder:i=>({bob:i?.5:0,cw:1+i,ph:i*2,ln:-1,fh:[42,41],bh:[35,45],sa:-.05,glow:i}),
 crouch:()=>({cr:4,cw:4,cu:1,f1:[23,62],f2:[38,62],fh:[42,42],bh:[20,46],sa:.2}),
 flip:()=>({cr:6,ln:2,cw:4,cu:6,f1:[27,56],f2:[35,54],fh:[40,38],bh:[24,38],sa:.9}),
 hover:i=>({bob:i?1:0,cw:6+i*2,cu:10,ph:i*2,f1:[27,58],f2:[34,59],fh:[41,30],bh:[21,30],sa:.2,glow:1})});
SCACHE.clear();

let AN={trail:[],flipT:0,skidT:0,idleT:0,vAnim:0,uAnim:0,formT:0,lastDj:true,lastVx:0,lastFace:1,ring:[]};
let POSS=null;

// ---- per-frame bookkeeping, run after the game update ----
function animTick(){const p=me;if(!p||host)return;
 for(const k of ['vAnim','uAnim','flipT','skidT','formT'])if(AN[k]>0)AN[k]--;
 if(AN.lastDj&&!p.dj&&!p.on&&!p.wall){AN.flipT=18;ringFx(p.x,p.y+p.hh,'#e8fbff',18)}
 AN.lastDj=p.dj;
 if(p.on&&Math.abs(AN.lastVx)>2.2&&p.face!=sgn(AN.lastVx)&&!p.atk&&!p.dash){AN.skidT=9;for(let i=0;i<6;i++)parts.push({x:p.x+sgn(AN.lastVx)*4,y:p.y+p.hh,vx:sgn(AN.lastVx)*(1+rnd(tick+i)),vy:-.6-rnd(i)*.6,g:.05,t:18,m:18,c:TH.dust||'#9a92b8',s:1.5});sfx('step')}
 AN.lastVx=p.vx;
 // footfalls, cloak embers, wall sparks
 if(p.on&&Math.abs(p.vx)>1.4&&tick%9==0)parts.push({x:p.x-p.face*4,y:p.y+p.hh,vx:-p.face*.4,vy:-.35,g:.01,t:16,m:16,c:TH.dust||'#9a92b8',s:1.6});
 if(Math.abs(p.vx)>2.4&&tick%5==0)parts.push({x:p.x-p.face*9,y:p.y+2+rnd(tick)*6,vx:-p.face*.6,vy:-.2,g:0,t:14,m:14,c:'#9a1f40',s:1});
 if(p.wall&&p.vy>.5&&tick%3==0)parts.push({x:p.x-p.wall*-5,y:p.y+4,vx:p.wall*.4,vy:-.4,g:.04,t:14,m:14,c:'#ffe0b0',glow:true,s:1});
 // idle timer
 if(p.on&&Math.abs(p.vx)<.3&&!p.atk&&!p.cast&&!p.heal&&!veil)AN.idleT++;else AN.idleT=0;
 // afterimages while dashing, flipping or sprinting
 if((p.dash||AN.flipT||Math.abs(p.vx)>3.6)&&tick%2==0){const [pose,i]=myPose(p);AN.trail.push({x:p.x,y:p.y,hh:p.hh,pose,i,face:p.face,a:1,rot:flipRot()})}
 for(const t of AN.trail)t.a-=.12;AN.trail=AN.trail.filter(t=>t.a>0);
 for(const r of AN.ring)r.t--;AN.ring=AN.ring.filter(r=>r.t>0)}
function ringFx(x,y,c,t=20,r=24){AN.ring.push({x,y,c,t,m:t,r})}
function flipRot(){return AN.flipT?(1-AN.flipT/18)*Math.PI*2*me.face:0}
function myPose(p){if(deadT)return ['hurt',0];
 if(AN.vAnim>0)return AN.vAnim>9?['veil',(tick>>2)&1]:['veil2',0];
 if(AN.uAnim>0)return ['veil',0];
 const base=heroPose(p);
 if(base[0]=='idle'){if(p.land>0)return ['crouch',0];if(AN.skidT)return ['skid',0];if(AN.idleT>300)return ['ponder',(tick>>5)&1]}
 if(base[0]=='run'&&AN.skidT)return ['skid',0];
 if((base[0]=='rise'||base[0]=='fall')&&AN.flipT)return ['flip',0];
 return base}
{const _up=update;update=function(k){_up(k);animTick()}}

// ---- magic circle drawn behind the hero when casting, healing or changing form ----
function runeCircle(x,y,r,col,a,spin){g.save();g.globalAlpha=a;g.translate(x,y);g.scale(1,.38);g.rotate(spin);g.strokeStyle=col;g.lineWidth=1.1;
 g.beginPath();g.arc(0,0,r,0,7);g.stroke();g.lineWidth=.6;g.beginPath();g.arc(0,0,r*.72,0,7);g.stroke();
 g.beginPath();for(let i=0;i<6;i++){const a1=i*Math.PI/3,a2=a1+Math.PI*2/3;g.moveTo(Math.cos(a1)*r*.72,Math.sin(a1)*r*.72);g.lineTo(Math.cos(a2)*r*.72,Math.sin(a2)*r*.72)}g.stroke();
 for(let i=0;i<12;i++){const an=i*Math.PI/6;g.fillStyle=col;g.fillRect(Math.cos(an)*r*.86-1,Math.sin(an)*r*.86-1,2,2)}g.restore()}

// ---- the hero, redrawn with the new layer ----
drawHero=function(){const p=me;if(POSS){drawPossess();return}
 const [pose,i]=myPose(p),face=pose=='wall'?-p.wall:p.face,F=FORMS[CX.form];let sx=1,sy=1,rot=flipRot();
 if(p.land&&pose!='crouch'){sx=1+p.land*.02;sy=1-p.land*.02}else if(!p.on&&p.vy<-3&&!AN.flipT){sx=.93;sy=1.07}
 if(pose=='run')rot=.07*face;
 const a=veil&&!AN.vAnim?.3+Math.sin(tick/8)*.08:(p.inv&&(p.inv>>2)%2&&!deadT)?.35:1;
 for(const r of AN.ring){const k=1-r.t/r.m;g.globalAlpha=(1-k)*.8;g.strokeStyle=r.c;g.lineWidth=1.2;g.beginPath();g.ellipse(r.x,r.y,r.r*k+2,(r.r*k+2)*.4,0,0,7);g.stroke();g.globalAlpha=1}
 for(const t of AN.trail){g.save();g.translate(t.x,t.y);g.rotate(t.rot);drawSpr(HSPR,t.pose,t.i,0,t.hh,t.face,{a:t.a*.4,mode:veil?'shade':CX.form=='vael'?'ghost':'shade'});g.restore()}
 if(p.cast>0)runeCircle(p.x,p.y+p.hh,16+(16-p.cast)*.6,F.col,p.cast/16,tick/8);
 if(p.heal){runeCircle(p.x,p.y+p.hh,18,'#7ff6ff',.7,-tick/14);glow(p.x,p.y,28+Math.sin(tick/5)*3,'#7ff6ff',.5);if(tick%6==0)parts.push({x:p.x+(rnd(tick)-.5)*14,y:p.y+p.hh,vx:0,vy:-1,g:0,t:24,m:24,c:'#bffcff',glow:true,s:1.2})}
 if(AN.formT){const k=AN.formT/24;runeCircle(p.x,p.y+p.hh,22,F.col,k,tick/5);glow(p.x,p.y,34*k+10,F.col,k)}
 if(CX.form!='vael'&&!veil){glow(p.x,p.y-2,20+Math.sin(tick/7)*2,F.col,.35);if(tick%9==0)parts.push({x:p.x+(rnd(tick)-.5)*12,y:p.y+6,vx:0,vy:-.5,g:0,t:24,m:24,c:F.col,glow:true,s:1})}
 // the veil itself: a cloak of ink pulled around him
 if(AN.vAnim){const k=AN.vAnim/20;g.globalAlpha=Math.sin(k*Math.PI)*.8;const gr=g.createRadialGradient(p.x,p.y,2,p.x,p.y,26*(1-k)+8);gr.addColorStop(0,'rgba(20,8,40,.9)');gr.addColorStop(1,'rgba(60,20,110,0)');g.fillStyle=gr;g.beginPath();g.arc(p.x,p.y,26*(1-k)+8,0,7);g.fill();g.globalAlpha=1}
 if(AN.uAnim){const k=AN.uAnim/10;glow(p.x,p.y,30*(1-k)+6,'#c9a0ff',k)}
 g.save();g.translate(p.x,p.y);g.rotate(rot);drawSpr(HSPR,pose,i,0,p.hh,face,{a,sx,sy,mode:veil&&!AN.vAnim?'shade':AN.formT>16&&(AN.formT>>1)%2?'flash':''});g.restore()}

// ---- veil and unveil ----
{const _vi=veilInput;veilInput=function(k){const v0=veil;_vi(k);
 if(!v0&&veil>0){AN.vAnim=20;me.lock=Math.max(me.lock||0,6);for(let i=0;i<18;i++){const a=i/18*6.28;parts.push({x:me.x+Math.cos(a)*4,y:me.y+Math.sin(a)*4,vx:Math.cos(a)*.3,vy:-.8-rnd(i)*.8,g:-.01,t:34,m:34,c:'#2a1040',s:2.2})}ringFx(me.x,me.y+me.hh,'#c9a0ff',22,30)}}}
{const _ev=endVeil;endVeil=function(){if(veil>0&&!host&&!POSS){AN.uAnim=10;ringFx(me.x,me.y+me.hh,'#e8d8ff',16,26);burst(me.x,me.y,'#c9a0ff',16,2.2,22,0,true)}_ev()}}

// ---- possession: rise over the foe, hang there, then dive in ----
{const _ps=possess;possess=function(f){if(POSS)return;POSS={f,t:0,x0:me.x,y0:me.y,go:_ps};me.face=sgn(f.x-me.x)||me.face;sfx('swoop')}}
function possStep(){const P=POSS,f=P.f,hx=f.x,hy=f.y-f.hh-22+Math.sin(P.t/4)*1.5;P.t++;
 if(P.t<=26){const e=1-Math.pow(1-Math.min(1,P.t/14),3);me.x=lerp(P.x0,hx,e);me.y=lerp(P.y0,hy,e);f.flash=P.t%8<3?6:0;
  if(P.t%2==0){const a=rnd(P.t+f.x)*6.28;parts.push({x:f.x+Math.cos(a)*18,y:f.y+Math.sin(a)*18,vx:-Math.cos(a)*.9,vy:-Math.sin(a)*.9,g:0,t:18,m:18,c:'#c9a0ff',glow:true,s:1.2})}
  if(P.t==20)sfx('charge')}
 else if(P.t<=32){const k=(P.t-26)/6;me.x=hx;me.y=lerp(hy,f.y,k*k);AN.trail.push({x:me.x,y:me.y,hh:me.hh,pose:'dash',i:0,face:me.face,a:1,rot:Math.PI/2*me.face,ghost:1})}
 else{POSS=null;AN.trail=[];P.go(f);addShake(12);hitStop(8);ringFx(f.x,f.y+f.hh,'#c9a0ff',24,40);burst(f.x,f.y,'#ffffff',18,3,20,0,true);return}
 for(const t of AN.trail)t.a-=.15;AN.trail=AN.trail.filter(t=>t.a>0);partsUpdate();camUpdate({})}
function drawPossess(){const P=POSS,f=P.f;
 g.globalAlpha=.25+.2*Math.sin(tick/3);g.strokeStyle='#c9a0ff';g.lineWidth=.8;g.beginPath();g.moveTo(me.x,me.y);g.quadraticCurveTo(me.x,(me.y+f.y)/2,f.x,f.y-f.hh*.4);g.stroke();g.globalAlpha=1;
 glow(f.x,f.y,22,'#c9a0ff',.4+.3*Math.sin(tick/3));
 for(const t of AN.trail){g.save();g.translate(t.x,t.y);g.rotate(t.rot);drawSpr(HSPR,t.pose,t.i,0,t.hh,t.face,{a:t.a*.5,mode:'ghost'});g.restore()}
 const dive=P.t>26;glow(me.x,me.y,dive?26:18,'#7ff6ff',.7);
 g.save();g.translate(me.x,me.y);if(dive)g.rotate(Math.PI/2*me.face);drawSpr(HSPR,dive?'dash':'hover',(tick>>3)&1,0,me.hh,me.face,{a:.75,mode:'ghost',sx:dive?.7:1,sy:dive?1.5:1});g.restore();
 if(dive)for(let i=0;i<4;i++)R(me.x-8+i*5,me.y-30-rnd(tick+i)*12,.6,14,'rgba(200,240,255,.5)')}
{const _rl=release;release=function(){const h=host,x=h.x,y=h.y;_rl();ringFx(x,y+h.hh,'#c9a0ff',20,34);for(let i=0;i<5;i++)AN.trail.push({x:me.x,y:me.y+i*5,hh:me.hh,pose:'rise',i:0,face:me.face,a:1-i*.18,rot:0})}}

// ---- form change gets its own flourish ----
{const _sf=setForm;setForm=function(id){const was=CX.form;_sf(id);if(CX.form!=was){AN.formT=24;ringFx(me.x,me.y+me.hh,FORMS[id].col,24,36);addShake(4)}}}
