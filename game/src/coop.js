// ---------------- local multiplayer: up to four heroes on one screen ----------------
// Each player owns a full copy of the per-hero globals; the engine runs a player's logic after swapping theirs in.
let HSPR='hero',CHR=CHARS[0],CSDONE=false;
const PCOL=['#7ff6ff','#ff5a70','#8aff9a','#ffd27a'];
const newAN=()=>({trail:[],flipT:0,skidT:0,idleT:0,vAnim:0,uAnim:0,formT:0,lastDj:true,lastVx:0,lastFace:1,ring:[]});
function mkP(i,dev,charId,skin=0){const c=charOf(charId);return {i,dev,char:c.id,skin,ch:c,spr:skinSpr(c.id,skin),ent:null,veil:0,cool:0,host:null,exposed:false,form:i?'vael':CX.form,wo:false,ws:0,wt:0,AN:newAN(),down:0,far:0,in:{}}}
let PL=[mkP(0,{t:'any'},CX.char||'vael',CX.skin||0)],CUR=PL[0];
const MP=()=>PL.length>1;
function saveCtx(P){P.ent=me;P.veil=veil;P.cool=cool;P.host=host;P.exposed=exposed;P.form=CX.form;P.wo=wheelOpen;P.ws=wheelSel;P.wt=wheelT;P.AN=AN}
function loadCtx(P){me=P.ent;veil=P.veil;cool=P.cool;host=P.host;exposed=P.exposed;CX.form=P.form;wheelOpen=P.wo;wheelSel=P.ws;wheelT=P.wt;AN=P.AN;HSPR=P.spr;CHR=P.ch}
function withP(P,fn){const prev=CUR;if(prev===P)return fn();saveCtx(prev);loadCtx(P);CUR=P;try{return fn()}finally{saveCtx(P);loadCtx(prev);CUR=prev}}
const living=()=>PL.filter(P=>!P.down&&P.ent);
const bodyOf=P=>P.host||P.ent;

// ---- spawning the party with every chapter load ----
function partyEnt(dx){const e=JSON.parse(JSON.stringify(me));delete e._s;e.x=me.x+dx;e.safe={x:e.x,y:me.y};if(blocked(e,e.x,e.y)){e.x=me.x;e.safe.x=me.x}return e}
function applyChar(e,c){e.maxHp=Math.max(2,5+CX.masks+c.hp);e.hp=e.maxHp;e.xj=c.jumps}
{const _lc=loadChapter;loadChapter=function(i,keep){if(CUR!==PL[0]){saveCtx(CUR);loadCtx(PL[0]);CUR=PL[0]}_lc(i,keep);
 PL[0].ent=me;PL[0].veil=0;PL[0].cool=0;PL[0].host=null;PL[0].down=0;PL[0].AN=AN=newAN();HSPR=PL[0].spr;CHR=PL[0].ch;applyChar(me,CHR);
 PL.slice(1).forEach((P,k)=>{P.ent=partyEnt((k+1)*(k%2?-12:12));P.veil=0;P.cool=0;P.host=null;P.exposed=false;P.down=0;P.far=0;P.AN=newAN();applyChar(P.ent,P.ch)})}}

// ---- per-character stats inside the shared physics ----
{const _pu=playerUpdate;playerUpdate=function(k){if(CUR.down){bubbleMove(CUR);return}
 if(me.on)me.xj=CHR.jumps;else if(k.jumpP&&!me.dj&&me.xj>0&&!me.wall){me.dj=true;me.xj--}
 _pu(k);if(CHR.spd&&!host&&!MOD.fly)moveX(me,me.vx*CHR.spd)}}
{const _ai=attackInput;attackInput=function(p,k){const was=p.atk;_ai(p,k);if(!was&&p.atk&&CHR.atk!=1)p.acd=Math.round(p.acd*CHR.atk)}}
{const _hf=hurtFoe;hurtFoe=function(f,n,fromX,src){if(SWING&&CHR.dmg)n+=CHR.dmg;return _hf(f,n,fromX,src)}}
{const _hb=hurtBoss;hurtBoss=function(n,fromX,src){if(SWING&&CHR.dmg)n+=CHR.dmg;return _hb(n,fromX,src)}}

// ---- falling in co-op: you become a bubble and drift to a friend ----
{const _die=die;die=function(){if(MP()){const P=CUR;if(PL.some(q=>q!==P&&!q.down)){P.down=1;me.hp=0;if(host)release();veil=0;CX.stats.deaths++;sfx('death');burst(me.x,me.y,PCOL[P.i],24,2.4,30,0,true);say('PLAYER '+(P.i+1)+' IS DOWN  —  STAY CLOSE TO REVIVE',150);return}}_die()}}
function bubbleMove(P){const e=me;P.down++;e.vx=e.vy=0;e.inv=30;const L=living();if(!L.length)return;
 const t=L.map(bodyOf).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];
 e.x=lerp(e.x,t.x,.03);e.y=lerp(e.y,t.y-26+Math.sin(tick/14)*3,.03);
 if(P.down>200&&Math.hypot(t.x-e.x,t.y-e.y)<46){P.down=0;e.hp=Math.max(2,Math.ceil(e.maxHp/2));e.inv=90;e.x=t.x;e.y=t.y;e.vy=-2;if(blocked(e,e.x,e.y))e.y-=8;
  burst(e.x,e.y,PCOL[P.i],30,2.6,34,0,true);ringFx&&AN.ring.push({x:e.x,y:e.y+e.hh,c:PCOL[P.i],t:24,m:24,r:36});sfx('shrine');say('PLAYER '+(P.i+1)+' IS BACK',90)}}
{const _hh=hazardHit;hazardHit=function(e){if(CUR.down&&e!==host)return;_hh(e)}}
{const _hm=hurtMe;hurtMe=function(n,fx){if(CUR.down)return;_hm(n,fx)}}
{const _ft=foeTarget;foeTarget=function(){return CUR.down?null:_ft()}}
{const _it=interact;interact=function(k){if(CUR.down)return;_it(k)}}

// ---- enemies hunt whoever is nearest ----
function nearestP(x,y){let best=CUR,bd=1e9;for(const P of PL){if(P.down||!P.ent)continue;const b=bodyOf(P),d=Math.hypot(b.x-x,b.y-y)*((P===CUR?veil:P.veil)>0&&!P.host?3:1);if(d<bd){bd=d;best=P}}return best}
{const _fu=foeUpdate;foeUpdate=function(f){if(!MP()||f===host)return _fu(f);const P=nearestP(f.x,f.y);return withP(P,()=>_fu(f))}}
{const _bu=bossUpdate;bossUpdate=function(b){if(!MP())return _bu(b);return withP(nearestP(b.x,b.y),()=>_bu(b))}}
{const _su=shotsUpdate;shotsUpdate=function(){if(MP())for(const P of PL.slice(1)){if(P.down)continue;withP(P,()=>{const tg=foeTarget();if(!tg)return;
  for(const s of shots){if(s.me||s.dead||s.tele>0)continue;const hit=s.k=='pillar'?Math.abs(tg.x-s.x)<9+tg.hw&&tg.y>s.y-80&&tg.y<s.y+4:Math.abs(tg.x-s.x)<tg.hw+s.r-1&&Math.abs(tg.y-s.y)<tg.hh+s.r-1;
   if(hit&&s.from!==tg){if(tg===me)hurtMe(s.dmg,s.x-(s.vx||0)*4);else hurtFoe(tg,s.dmg,s.x-(s.vx||0)*4);if(s.k!='pillar')s.dead=true}}})}
 _su()}}

// ---- the other players' turn each frame ----
function stepOther(P,k){withP(P,()=>{
 if(veil>0){veil--;if(veil==0)cool=COOL}else if(cool)cool--;
 if(!P.down){veilInput(k);if(POSS)return}
 if(host)hostUpdate(k);else playerUpdate(k.wheel&&!P.down?{}:k);
 if(host){me.x=host.x;me.y=host.y;me.vx=0;me.vy=0}
 if(!host&&!P.down){if(hazardAt(me)||me.y>MH*T+30)hazardHit(me);
  else if(me.on&&!blocked(me,me.x,me.y)&&[-me.hw,me.hw].every(d=>solidP(me.x+d,me.y+me.hh+3)))me.safe={x:me.x,y:me.y}}
 if(host&&host.y>MH*T+30)killFoe(host);
 if(P.down)return;
 interact(k);arenaClamp();
 for(const c of chests)if(!c.open&&!host&&Math.abs(me.x-c.x)<16&&Math.abs(me.y+me.hh-c.y)<14&&(k.uP||k.atkP))openChest(c);
 // a quick, small form wheel that doesn't stop the world
 if(k.wheel&&!host){if(!wheelOpen){wheelOpen=true;wheelT=0;wheelSel=Math.max(0,wheelIds().indexOf(CX.form))}wheelT++;const d=wheelDir(k);if(d>=0)wheelSel=d}
 else if(wheelOpen){wheelOpen=false;setForm(wheelIds()[wheelSel])}
 animTick()})}
{const _up=update;update=function(k){if(MP()&&!stopT&&!deadT&&!POSS){for(const P of PL.slice(1))stepOther(P,P.in||{});keepTogether()}_up(k)}}
{const _ps=possStep;possStep=function(){const P=POSS&&POSS.P;if(P&&P!==CUR)withP(P,_ps);else _ps()}}
{const _pp=possess;possess=function(f){_pp(f);if(POSS)POSS.P=CUR}}

// ---- one camera for everyone ----
function keepTogether(){const L=living();if(L.length<2)return;const lead=L[0];
 const cx=L.reduce((s,P)=>s+bodyOf(P).x,0)/L.length,cy=L.reduce((s,P)=>s+bodyOf(P).y,0)/L.length;
 for(const P of L){if(P===lead)continue;const b=bodyOf(P);const far=!OPT.split&&(Math.abs(b.x-cx)>VW*.58||Math.abs(b.y-cy)>VH*.66);P.far=far?P.far+1:0;
  let out=false;if(arena&&arena.state=='active'){const [Lb,Rb]=arenaBounds(arena);out=b.x<Lb-24||b.x>Rb+24}
  if(P.far>80||out){const lb=bodyOf(lead);withP(P,()=>{if(host)release();me.x=lb.x;me.y=lb.y-4;me.vx=0;me.vy=0;me.inv=60;burst(me.x,me.y,PCOL[P.i],20,2,26,0,true)});P.far=0}}}
{const _ct=camTarget;camTarget=function(){if(!MP())return _ct();const L=living();if(!L.length)return _ct();
 const cx=L.reduce((s,P)=>s+bodyOf(P).x,0)/L.length,cy=L.reduce((s,P)=>s+bodyOf(P).y,0)/L.length;let x0=0,x1=MW*T-VW,y0=0,y1=MH*T-VH;
 if(camB){x0=Math.max(x0,camB[0]);x1=Math.min(x1,camB[1]-VW);if(x1<x0)x0=x1=(camB[0]+camB[1]-VW)/2}return [clamp(cx-VW/2,x0,x1),clamp(cy-VH*.56,y0,y1)]}}

// ---- drawing the party ----
function drawBubble(P){const e=me,r=13+Math.sin(tick/9);g.save();g.globalAlpha=.85;g.translate(e.x,e.y);g.scale(.6,.6);drawSpr(HSPR,'hover',(tick>>4)&1,0,e.hh,e.face,{mode:'ghost',a:.7});g.restore();
 g.fillStyle='rgba(180,220,255,.12)';g.beginPath();g.arc(e.x,e.y,r,0,7);g.fill();g.strokeStyle=PCOL[P.i];g.lineWidth=1;g.beginPath();g.arc(e.x,e.y,r,0,7);g.stroke();
 R(e.x-r*.5,e.y-r*.6,3,1.5,'rgba(255,255,255,.7)');const k=Math.min(1,P.down/200);g.strokeStyle='#ffffff';g.lineWidth=1.4;g.beginPath();g.arc(e.x,e.y,r+3,-Math.PI/2,-Math.PI/2+k*Math.PI*2);g.stroke();
 txt(k<1?'P'+(P.i+1):'GET CLOSE',e.x,e.y-r-6,PCOL[P.i],'center',3.6)}
{const _dh=drawHero;drawHero=function(){if(CUR.down){drawBubble(CUR);return}if(POSS&&POSS.P&&POSS.P!==CUR){const save=POSS;POSS=null;_dh();POSS=save;return}_dh()}}
function drawTags(){if(!MP())return;for(const P of PL){if(!P.ent||P.down)continue;const b=bodyOf(P),y=b.y-b.hh-9+Math.sin(tick/10+P.i);
 g.fillStyle=PCOL[P.i];g.beginPath();g.moveTo(b.x,y+4);g.lineTo(b.x-3,y);g.lineTo(b.x+3,y);g.fill();txt('P'+(P.i+1),b.x,y-1.5,PCOL[P.i],'center',3.4);
 if(P!==PL[0]&&P.wo){wheelIds().forEach((id,i)=>{const a=WANG[i],x=b.x+Math.cos(a)*16,yy=b.y-6+Math.sin(a)*16;g.fillStyle='rgba(8,4,14,.8)';g.beginPath();g.arc(x,yy,5.5,0,7);g.fill();if(i==P.ws){g.strokeStyle='#fff';g.lineWidth=.8;g.stroke()}if(CX.powers.includes(id))sigil(id,x,yy,.45);else lockGlyph(x,yy,.5)})}}}
{const _ds=drawShots;drawShots=function(){if(MP())for(const P of PL){if(P===CUR||P.host)continue;withP(P,()=>drawHero())}drawTags();_ds()}}
function drawCoopHUD(){}
// the same HUD as player one, for everyone, sized down and tucked into a corner each:
// P1 top-left, P2 top-right, P3 bottom-left, P4 bottom-right; right-hand ones are mirrored so the heart sits in the corner
function drawPartyHUD(){for(const P of PL){if(!P.ent)continue;withP(P,()=>drawCornerHUD(P))}}
function drawCornerHUD(P){const e=me,sx=P.i%2?-1:1,bottom=P.i>=2,X=v=>sx>0?v:VW-v,Y=v=>bottom?VH-v:v,col=PCOL[P.i],al=sx>0?'left':'right';
 // mana heart in the corner
 const r=8,hx=X(12),hy=Y(12);g.fillStyle='#0a0612';heartPath(hx,hy,r+1.6);g.fill();g.save();heartPath(hx,hy,r);g.clip();R(hx-r-2,hy-r-2,r*2+4,r*2+4,'#141026');
 const lvl=hy+r-(e.mana/99)*r*1.85;g.fillStyle=mix(col,'#000000',.25);g.beginPath();g.moveTo(hx-r,hy+r);for(let q=-r;q<=r;q++)g.lineTo(hx+q,lvl+Math.sin(tick/9+q*.5)*.8);g.lineTo(hx+r,hy+r);g.fill();g.restore();
 g.strokeStyle=col;g.lineWidth=.9;heartPath(hx,hy,r);g.stroke();if(e.mana>=33)glow(hx,hy,12,col,.3+.12*Math.sin(tick/10));
 if(P.down){serif('DOWN',X(25),Y(bottom?14:11),7,'#ff9aa8',al);txt('A FRIEND MUST GET CLOSE',X(25),Y(bottom?6:19),'#d8c8d0',al,3.2);return}
 // masks running away from the corner
 const my=Y(bottom?16:7);for(let i=0;i<e.maxHp;i++){const x=X(25+i*7.5),full=i<e.hp,fill=!full&&i==e.hp&&e.heal?e.heal/42:0;
  const dia=(c,s)=>{g.fillStyle=c;g.beginPath();g.moveTo(x,my-s);g.lineTo(x+s*.75,my+1);g.lineTo(x,my+s+1.5);g.lineTo(x-s*.75,my+1);g.fill()};
  dia('#0a0612',4.8);dia(full?'#f4f2ff':'#2a2440',3.7);if(full)dia('#c9d4ff',2.1);if(fill){g.save();g.beginPath();g.rect(x-4,my+5-fill*9,8,9);g.clip();dia('#9ffcff',3.7);g.restore()}}
 // veil gauge, then the form badge at its end
 const gw=40,gx=sx>0?X(21):X(21)-gw,gy=Y(bottom?8:14);R(gx-1,gy-1,gw+2,4,'#0a0612');R(gx,gy,gw,2,'#1c1630');
 const fillW=host?gw*host.hp/host.max:veil?gw*veil/VEIL:cool?gw*(1-cool/COOL):gw,fc=host?(exposed?'#ff6060':'#c9a0ff'):veil?'#c9a0ff':cool?'#5a5070':'#8b5fe0';
 if(sx>0)R(gx,gy,fillW,2,fc);else R(gx+gw-fillW,gy,fillW,2,fc);
 const id=CX.form,F=FORMS[id],bx=X(21+gw+8),by=gy+1;g.fillStyle='#0a0612';g.beginPath();g.arc(bx,by,5.5,0,7);g.fill();g.strokeStyle=F.col;g.lineWidth=.7;g.beginPath();g.arc(bx,by,4.8,0,7);g.stroke();sigil(id,bx,by,.5);
 drawAwareEye(X(21+gw+24),by,awareness(),.5);
 // who this is
 txt('P'+(P.i+1)+'  '+P.ch.name+(host?'  ·  DISGUISED':veil?'  ·  VEILED':''),X(25),Y(bottom?1.5:21.5),col,al,3.1)}
{const _xh=drawXHUD;drawXHUD=function(){_xh();drawCoopHUD()}}

// ---- input per device ----
const DEVPREV={};
function readDev(dev){const key=dev.t=='kb'?'kb':'p'+dev.i;let n;
 if(dev.t=='kb'){const K=c=>!!keys[c],A=a=>BIND[a].k.some(c=>c&&keys[c]);
  n={l:A('l'),r:A('r'),u:A('u'),d:A('d'),jump:A('jump'),atk:A('atk'),dash:A('dash'),bolt:A('bolt'),heal:A('heal'),veil:A('veil'),poss:A('poss'),pause:A('pause'),map:A('map'),wheel:A('wheel'),mod:A('mod'),
   tabL:K('KeyQ'),tabR:K('KeyE'),f1:K('Digit1'),f2:K('Digit2'),f3:K('Digit3'),f4:K('Digit4'),ok:K('Enter')||K('Space')||K('KeyZ')||K('KeyX'),back:K('Escape')||K('Backspace')}}
 else{const p=(navigator.getGamepads?navigator.getGamepads():[])[dev.i],b=i=>i>=0&&!!(p&&p.buttons[i]&&p.buttons[i].pressed),ax=i=>p&&p.axes[i]||0,A=a=>b(BIND[a].p);
  n={l:A('l')||ax(0)<-.4,r:A('r')||ax(0)>.4,u:A('u')||ax(1)<-.5,d:A('d')||ax(1)>.5,jump:A('jump'),atk:A('atk'),dash:A('dash'),bolt:A('bolt'),heal:A('heal'),veil:A('veil'),poss:A('poss'),pause:A('pause'),map:A('map'),wheel:A('wheel'),mod:A('mod'),
   tabL:b(4),tabR:b(5),ok:b(0),back:b(1)}}
 const pv=DEVPREV[key]||{};for(const k of Object.keys(n))n[k+'P']=n[k]&&!pv[k];DEVPREV[key]=n;return n}
const allDevs=()=>{const d=[{t:'kb'}];const ps=navigator.getGamepads?navigator.getGamepads():[];for(let i=0;i<ps.length;i++)if(ps[i])d.push({t:'pad',i});return d};
const devKey=d=>d.t=='kb'?'kb':d.t=='pad'?'p'+d.i:d.t=='bot'?'bot'+d.n:'any';
{const _ri=readInput;readInput=function(){const n=_ri();if(!MP()||state=='chars')return n;
 const m=readDev(PL[0].dev);for(const P of PL.slice(1)){P.in=readDev(P.dev);for(const k of ['pauseP','mapP'])if(P.in[k])m[k]=true}
 if(capT>0)for(const k in m)m[k]=false;return m}}

// ---------------- character select ----------------
let CSS=null;
function csOpen(mp,then,keep){const slots=[null,null,null,null];
 if(keep&&MP())PL.forEach((P,i)=>slots[i]={dev:P.dev,char:P.char,skin:P.skin||0,ready:false});
 else slots[0]={dev:mp?detectDev():{t:'any'},char:CX.char||'vael',skin:CX.skin||0,ready:false};
 CSS={mp,then,slots,t:0,go:0,from:state};state='chars';for(const d of allDevs())readDev(d);sfx('menu')}
function detectDev(){if(['Enter','Space','KeyZ','KeyX'].some(c=>keys[c]))return {t:'kb'};const ps=navigator.getGamepads?navigator.getGamepads():[];for(let i=0;i<ps.length;i++)if(ps[i]&&ps[i].buttons[0]&&ps[i].buttons[0].pressed)return {t:'pad',i};return {t:'kb'}}
function csTaken(id,skin,except){return CSS.slots.some((s,i)=>s&&i!==except&&s.char==id&&(s.skin||0)==skin&&s.ready)}
function freeSkin(id,i,from=0,d=1){for(let n=0;n<4;n++){const k=((from+d*n)%4+4)%4;if(!csTaken(id,k,i))return k}return from}
function csCycle(s,i,d){let k=CHARS.findIndex(c=>c.id==s.char);k=(k+d+4)%4;s.char=CHARS[k].id;s.skin=freeSkin(s.char,i);sfx('menu')}
function csSkin(s,i,d){s.skin=freeSkin(s.char,i,((s.skin||0)+d+4)%4,d);sfx('menu')}
function csInput(k){const C=CSS;C.t++;if(C.t<6)return;
 if(C.go){if(--C.go==0)csFinish();return}
 const act=(s,i,n)=>{if(!s.ready){if(n.lP)csCycle(s,i,-1);if(n.rP)csCycle(s,i,1);if(n.uP)csSkin(s,i,-1);if(n.dP)csSkin(s,i,1);if(n.okP||n.jumpP){if(csTaken(s.char,s.skin||0,i)){sfx('deny');return}s.ready=true;sfx('select')}
  if(n.backP){if(i==0){state=C.from;CSS=null;sfx('menu');return 'quit'}if(i>0){C.slots[i]=null;sfx('menu')}}}else if(n.backP){s.ready=false;sfx('menu')}};
 if(!C.mp){if(act(C.slots[0],0,k)=='quit')return}
 else{for(const d of allDevs()){const n=readDev(d),key=devKey(d);let i=C.slots.findIndex(s=>s&&s.dev&&devKey(s.dev)==key);
   if(i<0){if(n.okP||n.jumpP){let j=C.slots[0]&&!C.slots[0].dev?0:C.slots.findIndex(s=>!s);if(j>=0){if(!C.slots[j]){const ch=CHARS.find(c=>!C.slots.some(s=>s&&s.char==c.id))?.id||'vael';C.slots[j]={char:ch,skin:0,ready:false};C.slots[j].skin=freeSkin(ch,j)}C.slots[j].dev=d;sfx('select')}}continue}
   if(n.veilP&&C.slots.filter(s=>s&&s.dev).length>1){OPT.split=OPT.split?0:1;saveOpt();sfx('menu')}
   if(act(C.slots[i],i,n)=='quit')return;if(!CSS)return}}
 const J=C.slots.filter(s=>s&&s.dev);if(J.length&&J.every(s=>s.ready)){C.go=36;sfx('card')}}
function csFinish(){const C=CSS,J=C.slots.filter(s=>s&&s.dev);CSS=null;
 PL=J.map((s,i)=>mkP(i,C.mp?s.dev:{t:'any'},s.char,s.skin||0));if(PL.length==1)PL[0].dev={t:'any'};CUR=PL[0];HSPR=PL[0].spr;CHR=PL[0].ch;CX.char=PL[0].char;CX.skin=PL[0].skin;saveX();
 state=C.from;C.then()}
function drawCharSelect(){const C=CSS;drawTitleBG();R(0,0,VW,VH,'rgba(4,2,8,.72)');
 serif('CHOOSE YOUR HERO',VW/2,18,10,'#fff7ea');txt(C.mp?'FRIENDS CAN JOIN  ·  PRESS ✕ ON ANOTHER CONTROLLER, OR ENTER ON THE KEYBOARD  ·  UP TO 4':'←→ HERO   ↑↓ OUTFIT   ENTER / ✕ CONFIRM   ESC / ○ BACK',VW/2,27,'#a89cb8','center',3.6);
 const W=72,gap=5,x0=VW/2-(W*4+gap*3)/2;
 for(let i=0;i<4;i++){const x=x0+i*(W+gap),y=34,H=134;
  if(C.mp){const s=C.slots[i];R(x,y,W,H,'rgba(10,6,16,.85)');g.strokeStyle=s&&s.dev?PCOL[i]:'rgba(140,120,170,.3)';g.lineWidth=.8;g.strokeRect(x+.5,y+.5,W-1,H-1);txt(s&&s.dev?'P'+(i+1)+'  ·  '+(s.dev.t=='kb'?'KEYBOARD':'PAD '+(s.dev.i+1)):'PLAYER '+(i+1),x+W/2,y+7,PCOL[i],'center',3.6);
   if(!s||!s.dev){g.globalAlpha=.5+.4*Math.sin(tick/12+i);serif('JOIN',x+W/2,y+60,9,'#e8dcc4');g.globalAlpha=1;txt('✕  OR  ENTER',x+W/2,y+70,'#8a80a0','center',3.4);continue}
   charCard(charOf(s.char),x,y+10,W,H-10,true,s.ready,s.dev,s.skin||0);if(s.ready)banner2(x,y+H-12,W,'READY');else txt('←→ HERO  ↑↓ OUTFIT  ✕ READY',x+W/2,y+H-5,'#7a7088','center',2.9)}
  else{const c=CHARS[i],sel=C.slots[0].char==c.id;charCard(c,x,y,W,H,sel,sel&&C.slots[0].ready,null,sel?C.slots[0].skin||0:0)}}
 if(C.mp&&C.slots.filter(s=>s&&s.dev).length>1){const y=172,lab='SCREEN:  '+(OPT.split?'SPLIT  ·  A VIEW FOR EACH PLAYER':'SHARED  ·  ONE BIG SCREEN');R(VW/2-90,y-7,180,10,'rgba(6,3,10,.85)');txt(lab,VW/2,y,'#ffd27a','center',3.8);txt('△ / E TO SWITCH',VW/2,y+7,'#8a80a0','center',3)}
 const sc=C.mp?null:charOf(C.slots[0].char);if(sc)wrapTxt(sc.abil,VW/2,170,240,5,'#d8cce8',3.8);
 if(C.go){g.globalAlpha=Math.min(1,(36-C.go)/10);serif(C.slots.filter(s=>s&&s.dev).length>1?'TO ARMS, ALL OF YOU':'TO ARMS',VW/2,104,14,'#fff7ea');g.globalAlpha=1}}
function banner2(x,y,w,t){const gr=g.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,'#c0284a');gr.addColorStop(1,'#7a1aa0');g.fillStyle=gr;g.fillRect(x+4,y,w-8,10);txt(t,x+w/2,y+7,'#ffffff','center',4.4,FPIX,'#3a0820')}
function charCard(c,x,y,W,H,sel,ready,dev,skin=0){if(!dev){R(x,y,W,H,sel?'rgba(36,16,48,.95)':'rgba(10,6,16,.85)');g.strokeStyle=sel?c.col:'rgba(140,120,170,.3)';g.lineWidth=sel?1:.5;g.strokeRect(x+.5,y+.5,W-1,H-1)}
 const tg=g.createLinearGradient(0,y,0,y+60);tg.addColorStop(0,c.col+'40');tg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=tg;g.fillRect(x+1,y+1,W-2,60);
 if(sel)glow(x+W/2,y+36,26,c.col,.45);drawSpr(skinSpr(c.id,skin),'idle',sel?(tick>>4)%4:0,x+W/2,y+56,1,{sx:1.5,sy:1.5,a:sel?1:.55});
 if(dev&&!ready){txt('◀',x+6,y+38,'#e8dcc4','center',5);txt('▶',x+W-6,y+38,'#e8dcc4','center',5)}
 if(sel){const sk=SKINS[c.id][skin];txt((ready?'':'▲ ')+sk.name+(ready?'':' ▼'),x+W/2,y+61,'#e8dcc4','center',3.1);
  for(let n=0;n<4;n++){const dx=x+W/2-9+n*6,me2=CSS?CSS.slots.findIndex(s=>s&&s.char==c.id&&(s.skin||0)==skin):-1,tk=CSS&&csTaken(c.id,n,me2);R(dx-1.5,y+64,3,3,n==skin?'#fff7ea':tk?'#4a3a40':SKINS[c.id][n].cloak||'#2a1c5a');if(tk&&n!=skin)R(dx-2,y+65.2,4,.6,'#ff5a70')}}
 serif(c.name,x+W/2,y+73,8,sel?'#fff7ea':'#b8acc0');txt(c.title,x+W/2,y+79,c.col,'center',3.2);
 c.stats.forEach((v,j)=>{const yy=y+84+j*6.3;txt(STATNAMES[j],x+5,yy+2.5,'#9a90a8','left',3);for(let q=0;q<5;q++)R(x+36+q*6.5,yy,5.5,2.6,q<v?c.col:'rgba(255,255,255,.1)')});
}

function partyRebuild(){PL[0].ent=me;PL[0].AN=AN;HSPR=PL[0].spr;CHR=PL[0].ch;CUR=PL[0];PL.slice(1).forEach((P,k)=>{P.ent=partyEnt((k+1)*(k%2?-12:12));applyChar(P.ent,P.ch)})}
