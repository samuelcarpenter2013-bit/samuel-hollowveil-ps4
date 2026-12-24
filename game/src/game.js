// ===== world, physics and simulation =====
const G=.27,MAXF=5.6,VEIL=30*60,COOL=3*60;
let CH=0,CD=null,TH=null,map=null,MW=0,MH=0,gates=new Set(),CS=null;
let respawnQ=[],me,foes,shots,parts,fxs,host,veil,cool,exposed,stopT,shake,lanterns,shrines,stones,torches,arenas,arena,boss,shardPick,exitPos,hurtFlash,tick=0,camB=null,deadT=0,toast='',toastT=0,banner=null,bannerT=0;
const tileAt=(tx,ty)=>tx<0||tx>=MW?'#':ty<0||ty>=MH?'.':map[ty][tx];
const solidT=(tx,ty)=>{const c=tileAt(tx,ty);return c=='#'||c=='x'||(c=='|'&&gates.has(tx+','+ty))};
const solidP=(x,y)=>solidT(Math.floor(x/T),Math.floor(y/T));
const tileP=(x,y)=>tileAt(Math.floor(x/T),Math.floor(y/T));
function samples(e){if(e._s)return e._s;const xs=[],ys=[];const nx=Math.ceil(e.hw*2/7),ny=Math.ceil(e.hh*2/7);
 for(let i=0;i<=nx;i++)xs.push(-e.hw+i*(e.hw*2-.01)/nx);for(let i=0;i<=ny;i++)ys.push(-e.hh+i*(e.hh*2-.01)/ny);return e._s=[xs,ys]}
function blocked(e,x,y){const [xs,ys]=samples(e);for(const a of xs)for(const b of ys)if(solidP(x+a,y+b))return true;return false}
function oneWayBelow(e,y0,y1){const [xs]=samples(e);const r=Math.floor((y1+e.hh)/T),top=r*T;if(y0+e.hh>top+.01||y1+e.hh<=top)return false;for(const a of xs)if(tileAt(Math.floor((e.x+a)/T),r)=='=')return true;return false}
function moveX(e,d){const s=sgn(d);let l=Math.abs(d);while(l>0){const m=Math.min(1,l)*s;if(blocked(e,e.x+m,e.y))return false;e.x+=m;l-=1}return true}
function moveY(e,d){const s=sgn(d);let l=Math.abs(d);while(l>0){const m=Math.min(1,l)*s,ny=e.y+m;if(blocked(e,e.x,ny)||(s>0&&!(e.drop>0)&&oneWayBelow(e,e.y,ny)))return false;e.y=ny;l-=1}return true}
const grounded=e=>blocked(e,e.x,e.y+1)||(!(e.drop>0)&&oneWayBelow(e,e.y,e.y+1));
function hazardAt(e){for(const a of [-e.hw+1,0,e.hw-1])for(const b of [0,e.hh-1]){const c=tileP(e.x+a,e.y+b);if(c=='^'||c=='~')return true}return false}
function los(x0,y0,x1,y1){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/6);for(let i=1;i<n;i++)if(solidP(lerp(x0,x1,i/n),lerp(y0,y1,i/n)))return false;return true}
const overlap=(a,b)=>Math.abs(a.x-b.x)<a.hw+b.hw&&Math.abs(a.y-b.y)<a.hh+b.hh;
const inRect=(e,x,y,w,h)=>Math.abs(e.x-x)<w/2+e.hw&&Math.abs(e.y-y)<h/2+e.hh;

// ---------------- level loading ----------------
function buildMap(cd){const m=Array.from({length:cd.h},()=>Array(cd.w).fill('.'));
 const api={fill(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(y+j>=0&&y+j<cd.h&&x+i>=0&&x+i<cd.w)m[y+j][x+i]=c},set(x,y,c){if(y>=0&&y<cd.h&&x>=0&&x<cd.w)m[y][x]=c}};cd.build(api);return m}
function newProgress(){return {shrine:-1,cleared:new Set(),shard:false,lit:new Set(),boss:false,met:new Set()}}
function loadChapter(i,keep){CH=i;CD=CHAPTERS[i];TH=THEMES[CD.theme];if(!keep)CS=newProgress();
 if(!CS.met)CS.met=new Set();cardT=0;bannerT=0;respawnQ=[];map=buildMap(CD);MW=CD.w;MH=CD.h;gates=new Set();foes=[];shots=[];parts=[];fxs=[];lanterns=[];shrines=[];stones=[];torches=[];host=null;veil=0;cool=0;exposed=false;stopT=0;shake=0;hurtFlash=0;boss=null;shardPick=null;arena=null;camB=null;
 arenas=(CD.arenas||[]).map((a,k)=>({...a,k,state:CS.cleared.has(k)?'done':'idle',wave:-1,spawned:[]}));
 let start=null,si=0,ri=0;exitPos=null;// a level without a gate must not keep the last level's
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const c=map[y][x],px=x*T+8,py=y*T+8;
  if(c=='S'){start={x:px,y:y*T+6.5};map[y][x]='.'}
  else if(c=='C'){shrines.push({x:px,y:py,i:si,lit:CS.lit.has(si)});si++;map[y][x]='.'}
  else if(c=='r'){stones.push({x:px,y:py,i:ri++});map[y][x]='.'}
  
  else if(c=='t'){torches.push({x:px,y:py});map[y][x]='.'}
  else if(c=='>'){exitPos={x:px,y:py}}
  else if(c=='*'&&CS.shard){map[y][x]='.'}
  else if(EK[c]){if(!arenas.some(a=>a.boss&&x>=a.x0&&x<=a.x1&&y>=a.top&&y<a.bot))spawnFoe(c,px,y*T+16);map[y][x]='.'}}
 const sh=CS.shrine>=0?shrines[CS.shrine]:null,sp=sh?{x:sh.x,y:sh.y-1.5}:start;
 me={x:sp.x,y:sp.y,vx:0,vy:0,hw:5,hh:9,face:1,on:false,wall:0,coy:0,buf:0,dj:true,airDash:true,dash:0,dcd:0,lock:0,atk:0,atkK:'',combo:0,comboT:0,acd:0,
  inv:60,hp:5,maxHp:5,mana:me&&keep?me.mana:0,heal:0,cast:0,hurtT:0,land:0,walk:0,safe:{x:sp.x,y:sp.y},drop:0,lookT:0,glide:false};
 for(const a of arenas)if(a.boss&&a.state=='done'&&a.shard&&!CS.shard)map[a.shard[1]][a.shard[0]]='*';
 if(CD.arenas)for(const a of arenas)if(a.state=='done')for(const [gx,gy,gh] of a.gates)for(let k=0;k<gh;k++)gates.delete(gx+','+(gy+k));
 snapCam();buildStatic()}
function spawnFoe(c,x,feetY,alert){const k=EK[c];const f={k,kind:c,origin:[c,x,feetY],x,y:feetY-k.hh-.5,vx:0,vy:0,hw:k.hw,hh:k.hh,face:-1,on:false,hp:k.hp,max:k.hp,st:'patrol',at:0,home:x,homeY:feetY-k.hh-.5,
 alert:alert?240:0,flash:0,kb:0,kbv:0,stun:0,cd:40,walk:0,lx:x,ly:0,idle:0,phase:rnd(x)*6.28,spawnT:alert?30:0};foes.push(f);if(alert&&me){f.face=sgn(me.x-x)||1;f.st='chase'}return f}

// ---------------- combat helpers ----------------
function burst(x,y,c,n=12,sp=1.6,life=26,g=0,glow=false,size=1.5){for(let i=0;i<n;i++){const a=rnd(tick+i*7.3)*6.283,v=sp*(.3+rnd(i*3.1+tick)*.9);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g,t:life*(.6+rnd(i+tick*.7)*.6)|0,m:life,c,glow,s:size})}}
function sparks(x,y,dir,c='#fff4c0',n=8){for(let i=0;i<n;i++){const a=dir+(rnd(tick+i)-.5)*1.4,v=1.5+rnd(i+tick*.3)*3;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.12,t:14+i%6,m:20,c,glow:true,s:1})}}
function hitStop(n){stopT=Math.max(stopT,n)}
function addShake(n){if(OPT.shake)shake=Math.max(shake,n)}
function say(s,t=150){toast=s;toastT=t}
const body=()=>host||me;
function foeTarget(){return host?(exposed?host:null):(veil?null:me)}
function hurtMe(n,fromX){if(state!='play'||me.inv>0||me.dash>3||deadT)return;me.hp-=n;me.inv=75;me.heal=0;me.vx=(sgn(me.x-fromX)||-me.face)*3.2;me.vy=-3.4;me.lock=10;me.hurtT=18;
 hitStop(7);addShake(12);hurtFlash=14;burst(me.x,me.y,'#ff3050',14,2.2,24,.05,true);sfx('hurt');if(me.hp<=0)die()}
function die(){deadT=1;me.hp=0;sfx('death');hitStop(12)}
function respawnAtShrine(){const keepMana=me.mana;loadChapter(CH,true);me.mana=Math.min(keepMana,33);fadeIn(50)}
function hazardHit(e){if(e===host){killFoe(host);return}me.inv=0;me.dash=0;hurtMe(1,me.x-me.face);if(me.hp>0){Object.assign(me,{x:me.safe.x,y:me.safe.y,vx:0,vy:0,lock:12});burst(me.x,me.y,'#7ff6ff',16,1.4,30,0,true)}}
function killFoe(f){foes=foes.filter(q=>q!==f);if(CD.respawn&&CD.respawn.includes(f.kind)&&!f.arena)respawnQ.push({o:f.origin,t:300});burst(f.x,f.y,'#c9a0ff',22,2.4,34,.02,true);burst(f.x,f.y,'#20142e',14,1.6,40,.04,false,2);sfx('kill');
 if(f===host){host=null;exposed=false;cool=COOL;Object.assign(me,{x:f.x,y:Math.min(f.y,f.y+f.hh-me.hh),vx:0,vy:-3,inv:60});if(blocked(me,me.x,me.y))me.y-=8;say('YOUR HOST FELL')}}
// returns true if the hit landed
function hurtFoe(f,n,fromX,src={}){if(f.spawnT>0)return false;const front=sgn(fromX-f.x)==f.face;
 if(f.kind=='e'&&f!==host&&front&&!src.bolt&&!src.above&&!['wind','atk','rec'].includes(f.st)&&!f.stun){sparks(f.x+f.face*8,f.y-2,f.face>0?0:Math.PI,'#dfe6ff',10);sfx('clang');if(src.me){me.vx=-f.face*-1*0+sgn(me.x-f.x)*2.8;me.lock=6}return false}
 f.hp-=n;f.flash=10;sparks(f.x,f.y,fromX<f.x?0:Math.PI);if(!f.k.armor&&!src.light){f.kb=7;f.kbv=sgn(f.x-fromX)*2.6;if(['wind','notice'].includes(f.st)&&f.kind!='c'){f.st='rec';f.at=0}}
 if(f!==host){f.alert=300;if(f.st=='patrol'){f.st='chase'}f.face=sgn(fromX-f.x)||f.face}
 sfx('hit');if(f.hp<=0)killFoe(f);return true}
function hurtBoss(n,fromX,src={}){if(!boss||boss.dead||boss.intro)return false;if(boss.ghost)return false;boss.hp-=n;boss.flash=10;sparks(boss.x+sgn(fromX-boss.x)*boss.hw*.6,boss.y-boss.hh*.3,fromX<boss.x?0:Math.PI,'#fff4c0',10);sfx('hitBoss');
 if(boss.hp<=0)bossDefeat();else bossPhaseCheck();return true}

// ---------------- the hero ----------------
const RUN=2.3;
function playerUpdate(k){const p=me,v=veil>0?1.5:1;
 if(p.inv)p.inv--;if(p.dcd)p.dcd--;if(p.acd)p.acd--;if(p.comboT)p.comboT--;if(p.hurtT)p.hurtT--;if(p.cast)p.cast--;if(p.land)p.land--;if(p.drop)p.drop--;
 const dir=(k.r?1:0)-(k.l?1:0);
 // heal: hold, standing, enough mana
 if(k.heal&&p.on&&p.mana>=33&&p.hp<p.maxHp&&!p.atk&&!p.dash){p.heal++;p.vx*=.6;if(p.heal%12==1)sfx('healTick');if(tick%3==0)parts.push({x:p.x+(rnd(tick)-.5)*16,y:p.y+8,vx:0,vy:-.6,g:0,t:30,m:30,c:'#9ffcff',glow:true,s:1});
  if(p.heal>=42){p.heal=0;p.hp++;p.mana-=33;sfx('heal');burst(p.x,p.y,'#9ffcff',20,1.8,30,0,true)}}else p.heal=0;
 const healing=p.heal>0;
 if(!healing){
  if(p.lock)p.lock--;else{if(dir&&!p.atk)p.face=dir;else if(dir&&p.atk&&p.comboT==0)p.face=dir;const want=dir*RUN*v*(p.atk&&p.on?.4:1);p.vx+=(want-p.vx)*(p.on?.42:.26)}
  if(k.dashP&&!p.dcd&&(p.on||p.airDash)&&!p.atk){if(p.wall)p.face=-p.wall;p.dash=11;p.dcd=22;if(!p.on)p.airDash=false;p.vy=0;sfx('dash');for(let i=0;i<6;i++)parts.push({x:p.x-p.face*4,y:p.y+4-i*2,vx:-p.face*(1+i*.3),vy:0,g:0,t:16,m:16,c:'#9ffcff',glow:true,s:1})}
  if(k.jumpP)p.buf=8;else if(p.buf)p.buf--;
  p.coy=p.on?7:Math.max(0,p.coy-1);
  if(p.buf&&!p.atk){
   if(p.on&&k.d&&tileP(p.x,p.y+p.hh+2)=='='&&!blocked(p,p.x,p.y+2)){p.drop=12;p.buf=0;p.on=false}
   else if(p.coy){p.vy=-5.3;p.coy=0;p.buf=0;p.dash=0;sfx('jump');dust(p.x,p.y+p.hh,4)}
   else if(p.wall){p.vy=-5.15;p.face=-p.wall;p.vx=p.face*3.2;p.lock=9;p.buf=0;p.dj=true;p.airDash=true;p.dash=0;sfx('walljump');burst(p.x-p.face*6,p.y,'#c9c9e0',7,1,16)}
   else if(p.dj){p.vy=-4.9;p.dj=false;p.buf=0;p.dash=0;sfx('djump');for(let i=0;i<10;i++){const a=i/10*6.28;parts.push({x:p.x,y:p.y+8,vx:Math.cos(a)*1.4,vy:Math.sin(a)*.5+.3,g:0,t:18,m:18,c:'#c9a0ff',glow:true,s:1})}}}
  if(!k.jump&&p.vy<-2&&!p.dash)p.vy=-2}
 // vertical forces
 if(p.dash){p.dash--;p.vx=p.face*6.2*v;p.vy=0;if(tick%2==0)fxs.push({k:'ghost',x:p.x,y:p.y,face:p.face,t:14,pose:'dash'})}
 else{const hang=k.jump&&Math.abs(p.vy)<.9?.55:1,ff=k.d&&!p.on&&p.vy>0;p.vy=Math.min(p.vy+G*hang*(ff?1.25:1),ff?7.2:MAXF)}
 p.glide=false;if(k.jump&&!p.dj&&p.vy>1.25&&!p.wall&&!p.dash&&!k.d){p.vy=1.25;p.glide=true;if(tick%4==0)parts.push({x:p.x-p.face*7,y:p.y-2,vx:-p.face*.4,vy:.2,g:0,t:18,m:18,c:'#c9a0ff',glow:true,s:1})}
 // wall slide and ledge pull-up
 p.wall=0;if(!p.on&&dir&&!p.dash&&blocked(p,p.x+dir*1.5,p.y)&&!healing){p.wall=dir;if(p.vy>1.1){p.vy=1.1;if(tick%5==0)parts.push({x:p.x+dir*6,y:p.y+8,vx:0,vy:.3,g:0,t:16,m:16,c:'#b0b0c8',s:1})}p.dj=true;p.airDash=true;
  if(!solidP(p.x+dir*8,p.y-p.hh-1)&&solidP(p.x+dir*8,p.y-p.hh+6)&&p.vy>=-1){p.vy=-4.2;p.wall=0}}
 if(!moveX(p,p.vx)){p.vx=0;p.dash=0}
 const wasOn=p.on,vy0=p.vy;
 if(!moveY(p,p.vy)){if(p.vy<0)p.vy=0}
 p.on=grounded(p);if(p.on){if(p.vy>0)p.vy=0;p.dj=true;p.airDash=true;if(!wasOn&&vy0>3){p.land=8;dust(p.x,p.y+p.hh,6);sfx('land')}}
 if(Math.abs(p.vx)>.4&&p.on)p.walk++;else p.walk=0;
 if(p.on&&p.walk%14==7)sfx('step');
 if(!healing)attackInput(p,k)}
function dust(x,y,n){for(let i=0;i<n;i++)parts.push({x:x+(i-n/2)*2,y,vx:(i-n/2)*.25,vy:-.3-rnd(i+tick)*.4,g:.02,t:22,m:22,c:TH.dust||'#9a92b8',s:1.5})}
function attackInput(p,k){
 if(k.boltP&&!p.atk&&!p.cast){if(p.mana>=33){p.mana-=33;p.cast=16;endVeil();shots.push({k:'bolt',x:p.x+p.face*12,y:p.y-3,vx:p.face*6.5,vy:0,r:5,dmg:5,me:1,life:70,pierce:new Set(),c:'#9ffcff'});addShake(5);sfx('bolt');p.vx-=p.face*1.5}else{say('NOT ENOUGH MANA — STRIKE FOES TO GATHER IT',90);sfx('deny')}}
 if(p.atk){p.atk--;if(p.atk==p.atkHit)doSwing(p)}
 if(k.atkP&&!p.atk&&!p.acd&&!p.cast){endVeil();let kind;if(k.u)kind='up';else if(k.d&&!p.on)kind='down';else{p.combo=p.comboT>0?(p.combo%3)+1:1;kind='h'+p.combo}
  p.atkK=kind;p.atk=kind=='h3'?18:15;p.atkHit=p.atk-3;p.acd=kind=='h3'?26:kind[0]=='h'?15:16;p.comboT=kind[0]=='h'?30:0;if(kind=='h3'){p.vx+=p.face*2.6}sfx(kind=='h3'?'slash3':'slash')}}
function doSwing(p){const K=p.atkK,f=p.face;let hx,hy,w,h,dmg=K=='h3'?3:2;
 if(K=='up'){hx=p.x+f*2;hy=p.y-20;w=26;h=30}else if(K=='down'){hx=p.x;hy=p.y+17;w=24;h=26}else{hx=p.x+f*17;hy=p.y-1;w=K=='h3'?38:32;h=24}
 fxs.push({k:'slash',x:hx,y:hy,K,face:f,t:10});
 let landed=false,bounce=false;
 for(const e of [...foes]){if(e===host)continue;if(inRect(e,hx,hy,w,h)){if(hurtFoe(e,dmg,p.x,{me:1,above:K=='down'})){landed=true;bounce=true}}}
 if(boss&&!boss.dead&&inRect(boss,hx,hy,w,h)){if(hurtBoss(dmg,p.x))landed=true,bounce=true}
 for(const s of shots){if(s.me||!s.parry)continue;if(Math.abs(s.x-hx)<w/2+s.r&&Math.abs(s.y-hy)<h/2+s.r){s.dead=true;sparks(s.x,s.y,0,'#9ffcff',10);sfx('parry');p.mana=Math.min(99,p.mana+6);bounce=true;hitStop(3)}}
 if(K=='down'){for(const dx of [-8,0,8]){const c=tileP(hx+dx,hy+6);if(c=='^'||c=='~')bounce=true}
  if(bounce){p.vy=-5.7;p.dj=true;p.airDash=true;p.dash=0}}
 if(landed){p.mana=Math.min(99,p.mana+11);hitStop(4);addShake(4);if(K[0]=='h'&&p.on)p.vx-=f*1.6;else if(K[0]=='h'&&!p.on)p.vx-=f*1}}
function endVeil(){if(veil>0){veil=0;cool=COOL;sfx('unveil')}}
