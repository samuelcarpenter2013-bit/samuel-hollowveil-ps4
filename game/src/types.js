// ---------------- elemental types, stealth awareness, death and wounded animations ----------------
const ATYPE={vael:'ARCANE',ember:'FIRE',storm:'LIGHTNING',grave:'SOUL',frost:'ICE',blood:'BLOOD',void:'VOID',star:'LIGHT',crown:'CROWN'};
const SHOTTYPE={bolt:'ARCANE',fire:'FIRE',lance:'LIGHTNING',soul:'SOUL',crescent:'SOUL',ice:'ICE',scythe:'BLOOD',wave:'CROWN'};
const ETYPE={a:'STEEL',e:'STEEL',b:'FLESH',d:'FLESH',c:'STONE',w:'SPIRIT',warden:'STEEL',colossus:'MOLTEN',corvin:'SHADOW'};
const DEFS=['STEEL','FLESH','STONE','SPIRIT','MOLTEN','SHADOW'];
const DEFICON={STEEL:['sword','idle'],FLESH:['hound','idle'],STONE:['brute','idle'],SPIRIT:['wisp','idle'],MOLTEN:['colossus','idle'],SHADOW:['corvin','idle']};
const DEFWHO={STEEL:'SWORDSMEN, SHIELDBEARERS, THE WARDEN',FLESH:'HOUNDS, ARCHERS',STONE:'BRUTES',SPIRIT:'WISPS',MOLTEN:'THE CROWNFORGED',SHADOW:'REGENT CORVIN'};
const MX={STEEL:{LIGHTNING:2,FIRE:2,BLOOD:.5,ICE:.5},FLESH:{FIRE:2,BLOOD:2,SOUL:.5,VOID:.5},STONE:{ICE:2,VOID:2,FIRE:.5,LIGHTNING:.5},
 SPIRIT:{SOUL:2,LIGHT:2,ARCANE:.5,BLOOD:.5},MOLTEN:{ICE:2,VOID:2,FIRE:.5,LIGHT:.5},SHADOW:{LIGHT:2,CROWN:2,VOID:.5,SOUL:.5}};
const mult=(atk,def)=>atk&&def&&MX[def]&&MX[def][atk]||1;
let POPS=[];
function popAt(x,y,txt,col){POPS.push({x,y,t:0,txt,col})}
// work out what kind of hit this is from where it came from
function hitType(fromX,src){if(SWING)return ATYPE[CX.form];
 for(const s of shots)if(s.me&&!s.from&&Math.abs((s.x-(s.vx||0)*3)-fromX)<.01)return SHOTTYPE[s.k]||null;
 for(const v of voids)if(v.x===fromX)return 'VOID';for(const s of stars)if(s.x===fromX)return 'LIGHT';return null}
{const _hf=hurtFoe;hurtFoe=function(f,n,fromX,src={}){if(f===host||MOD.onehit)return _hf(f,n,fromX,src);const at=hitType(fromX,src),m=mult(at,ETYPE[f.kind]);
 if(m!=1){n=Math.max(1,Math.round(n*m));if(!f.popT||tick-f.popT>18){f.popT=tick;popAt(f.x,f.y-f.hh-6,m>1?'WEAK!':'RESIST',m>1?'#ffb347':'#9a90a8')}}return _hf(f,n,fromX,src)}}
{const _hb=hurtBoss;hurtBoss=function(n,fromX,src){if(!boss||MOD.onehit)return _hb(n,fromX,src);const at=hitType(fromX,src),m=mult(at,ETYPE[boss.id]);
 if(m!=1){n=Math.max(1,Math.round(n*m));if(!boss.popT||tick-boss.popT>18){boss.popT=tick;popAt(boss.x,boss.y-boss.hh-6,m>1?'WEAK!':'RESIST',m>1?'#ffb347':'#9a90a8')}}return _hb(n,fromX,src)}}
function drawPops(){for(const p of POPS){p.t++;const a=Math.min(1,(40-p.t)/12),s=p.t<6?1+(6-p.t)*.12:1;g.globalAlpha=Math.max(0,a);g.save();g.translate(p.x,p.y-p.t*.4);g.scale(s,s);txt(p.txt,0,0,p.col,'center',p.txt=='WEAK!'?5:4);g.restore();g.globalAlpha=1}POPS=POPS.filter(p=>p.t<40)}

// ---------------- stealth: what each enemy knows ----------------
// they search for longer once you vanish, and they come to investigate noise
{const _fu=foeUpdate;foeUpdate=function(f){const before=f.alert;_fu(f);if(f===host)return;
 const P=MP()?nearestP(f.x,f.y):CUR;const seen=withP(P,()=>{const tg=foeTarget();return !!tg&&canSee(f,tg)&&f.alert>0});
 const aw=seen?'see':(f.alert>0||f.heard>0)?'search':'';if(aw=='see'&&f.aw!='see')f.awT=18;f.aw=aw;if(f.awT)f.awT--;if(f.heard)f.heard--;
 if(!seen&&before>0&&f.alert>0&&f.alert<before)f.alert=before-1.1}}
let noisePrev={atk:0,dash:0,cast:0,land:0};
function noiseTick(){const p=me;if(!p||host)return;const loud=(p.atk&&!noisePrev.atk)||(p.dash&&!noisePrev.dash)||(p.cast&&!noisePrev.cast)||(p.land==8&&noisePrev.land!=8);
 noisePrev={atk:p.atk,dash:p.dash,cast:p.cast,land:p.land};const wasV=p._wv;p._wv=veil;if(!loud||!(veil||wasV))return;
 for(const f of foes){if(f===host)continue;const d=Math.hypot(f.x-p.x,f.y-p.y);if(d<120&&!f.k.fly||d<90){f.alert=Math.max(f.alert,150);f.lx=p.x;f.ly=p.y;f.heard=40;f.face=sgn(p.x-f.x)||f.face;if(f.st=='patrol')f.st='chase'}}}
function awareness(){if(boss&&!boss.intro&&!boss.dead)return 'see';if(host&&exposed)return 'see';let s='';for(const f of foes){if(f===host)continue;if(f.aw=='see'&&Math.hypot(f.x-me.x,f.y-me.y)<260)return 'see';if(f.aw=='search')s='search'}return s}
{const _up=update;update=function(k){_up(k);if(state=='play'&&!deadT){noiseTick();if(MP())for(const P of PL)if(P!==CUR&&P.ent)withP(P,noiseTick)}}}
// the "!" and "?" over their heads
{const _df=drawFoe;drawFoe=function(f){_df(f);if(f===host||!f.aw||f.frz>0)return;const x=f.x,b=Math.sin(tick/8+f.x)*1.2,y=f.y-f.hh-10+b;
 if(f.aw=='see'){const s=f.awT?1+f.awT*.05:1;g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#1a0408';g.beginPath();g.ellipse(0,0,4.2,5.2,0,0,7);g.fill();g.fillStyle='#ff3a4a';g.fillRect(-.9,-3.6,1.8,4.4);g.fillRect(-.9,1.6,1.8,1.6);g.restore();if(f.awT)glow(x,y,10,'#ff3a4a',.5)}
 else{g.save();g.translate(x,y);g.fillStyle='#08101c';g.beginPath();g.ellipse(0,0,4.2,5.2,0,0,7);g.fill();g.strokeStyle='#6ab8ff';g.lineWidth=1.3;g.beginPath();g.arc(0,-1.5,1.9,Math.PI*1.05,Math.PI*2.4);g.stroke();g.fillStyle='#6ab8ff';g.fillRect(-.7,2,1.4,1.4);g.restore()}}}

// ---------------- the watching eye in the corner ----------------
function drawAwareEye(x,y,state,s=1){const red=state=='see',blue=state=='search',col=red?'#ff3a4a':blue?'#4ab0ff':'#e8e0f0';
 g.save();g.translate(x,y);g.scale(s,s);
 if(red||blue)glow(0,0,18+Math.sin(tick/(red?4:9))*2,col,red?.75:.55);
 g.fillStyle='rgba(8,4,14,.75)';g.beginPath();g.ellipse(0,0,13,8,0,0,7);g.fill();
 g.strokeStyle=red||blue?col:'rgba(232,224,240,.45)';g.lineWidth=1;g.beginPath();g.moveTo(-11,0);g.quadraticCurveTo(0,-9,11,0);g.quadraticCurveTo(0,9,-11,0);g.stroke();
 if(red||blue){const look=red?0:Math.sin(tick/20)*3.5;g.fillStyle=col;g.beginPath();g.arc(look,0,4,0,7);g.fill();g.fillStyle='#08040e';g.beginPath();g.ellipse(look,0,1.3,3,0,0,7);g.fill();R(look-2,-2.2,1.3,1.3,'#ffffff')}
 else{g.strokeStyle='rgba(232,224,240,.35)';g.beginPath();g.moveTo(-9,1);g.quadraticCurveTo(0,6,9,1);g.stroke();for(const d of [-5,0,5])R(d-.3,3.5,.6,2,'rgba(232,224,240,.35)')}
 g.restore();txt(red?'SEEN':blue?'SEARCHING':'HIDDEN',x,y+12*s,red?'#ff8a96':blue?'#9ad4ff':'rgba(232,224,240,.5)','center',3.2*s)}
{const _xh=drawXHUD;drawXHUD=function(){_xh();if(!wheelOpen&&!MP())drawAwareEye(VW-20,15,awareness())}}
{const _mh=miniHUD;miniHUD=function(P,r){_mh(P,r);const [x,y,w]=r;withP(P,()=>drawAwareEye(x+w-12,y+10,awareness(),.55))}}

// ---------------- the types tab in the pause menu ----------------
PTABS.splice(PTABS.indexOf('EQUIP')+1,0,'TYPES');
function drawPauseTypes(){serif('TYPES & WEAKNESSES',VW/2,33,8.5,'#fff7ea');txt('EACH FORM STRIKES WITH ITS OWN ELEMENT  ·  ▲ DOUBLE DAMAGE   ▼ HALF DAMAGE',VW/2,40,'#a89cb8','center',3.4);
 const X0=78,Y0=56,cw=38,rh=10.4;
 DEFS.forEach((d,j)=>{const x=X0+j*cw+cw/2,[sp]=DEFICON[d],S=SPRITES[sp][0],po=typeof S.idle=='function'?'idle':Object.keys(S).find(k=>typeof S[k]=='function');const k=S.n>64?.18:S.n>48?.3:.42;drawSpr(sp,po,0,x,Y0-3,-1,{sx:k,sy:k});txt(d,x,Y0+3,'#e8dcc4','center',3.3)});
 ALLFORMS.forEach((id,i)=>{const y=Y0+10+i*rh,has=CX.powers.includes(id),at=ATYPE[id];g.globalAlpha=has?1:.4;
  if(i%2==0)R(10,y-6.5,X0-10+DEFS.length*cw,rh,'rgba(255,255,255,.035)');if(CX.form==id)R(10,y-6.5,1.5,rh,'#ffd27a');
  sigil(id,18,y-1.5,.5);txt(at,26,y,FORMS[id].col,'left',3.6);txt(has?FORMS[id].name:'? ? ?',26,y+3.8,'#8a80a0','left',2.4);
  DEFS.forEach((d,j)=>{const m=mult(at,d),x=X0+j*cw+cw/2;if(m>1){R(x-9,y-5,18,7.5,'rgba(255,179,71,.22)');txt('▲ 2×',x,y,'#ffb347','center',3.6)}else if(m<1){R(x-9,y-5,18,7.5,'rgba(120,110,140,.2)');txt('▼ ½',x,y,'#9a90a8','center',3.6)}else txt('·',x,y,'rgba(255,255,255,.18)','center',4)});g.globalAlpha=1});
 const d=DEFS[Math.floor(tick/150)%DEFS.length];txt(d+':  '+DEFWHO[d],VW/2,Y0+10+ALLFORMS.length*rh+2,'#c9bccc','center',3.4);
 pauseChrome(HK('L1 R1 TABS   ○ RESUME','Q E TABS   ESC RESUME'))}
{const _dp=drawPause;drawPause=function(){if(!pCtrl&&PTABS[pTab]=='TYPES'){R(0,0,VW,VH,'rgba(6,3,12,.88)');drawPauseTypes();return}_dp()}}
// the equip details also name the element
{const _de=drawPauseEquip;drawPauseEquip=function(){_de();const did=pMode=='pick'?ALLFORMS[pGrid]:CX.loadout[pSlot];if(CX.powers.includes(did))txt(ATYPE[did],126,146.5,FORMS[did].col,'right',3.3)}}

// ---------------- wounded: hand to the chest, heavy breaths, a red flicker in the eye ----------------
Object.assign(HERO,{
 pant:i=>({cr:3,ln:2,bob:[0,.8,1.5,.8][i],cw:1,cu:1,ph:i,fh:[42,45],bh:[34+2,34],sa:.06}),
 kneel:i=>({cr:9,ln:3,bob:i?.4:0,cw:2,cu:3,f1:[22,62],f2:[40,61],fh:[44,48],bh:[30,48],sa:.08}),
 collapse:()=>({cr:9,ln:4,cw:6,cu:8,f1:[24,62],f2:[38,62],fh:[40,52],bh:[28,52],sa:1.3})});
SCACHE.clear();
const lowHP=()=>me&&me.hp>0&&me.hp<=Math.max(1,Math.floor(me.maxHp*.34));
function eyeAt(pose,i){const q=HERO[pose]?HERO[pose](i):{};const ln=q.ln||0,bob=q.bob||0,cr=q.cr||0;return [32+ln*1.15+6.1,23+bob+cr*1.2+.8]}
{const _mp=myPose;myPose=function(p){if(deadT){const t=deadT;return t<18?['hurt',0]:t<48?['kneel',(t>>3)&1]:['collapse',0]}const r=_mp(p);
 if(lowHP()&&(r[0]=='idle'||r[0]=='ponder'||r[0]=='crouch'))return ['pant',(tick>>4)%4];return r}}
// redraw the hero with the death sequence and the eye flicker layered on
{const _dh=drawHero;drawHero=function(){const p=me;
 if(deadT&&!CUR.down){const t=deadT,[pose,i]=myPose(p),face=p.face||1;let rot=0,dy=0,a=1;
  if(t>=48){const k=Math.min(1,(t-48)/22);rot=-face*Math.PI/2*ease(k);dy=k*3}
  if(t>=70)a=Math.max(0,1-(t-70)/55);
  if(t>=60&&t<125&&t%2==0)parts.push({x:p.x+(rnd(t)-.5)*22,y:p.y+4+(rnd(t+3)-.5)*8,vx:(rnd(t+5)-.5)*.3,vy:-.5-rnd(t)*.6,g:-.005,t:40,m:40,c:t%4?'#1a0c24':'#3a1a50',s:2});
  if(t<14&&t%4<2)glow(p.x,p.y,24,'#ff3050',.6);
  g.save();g.translate(p.x,p.y+dy);g.rotate(rot);drawSpr(HSPR,pose,i,0,p.hh,face,{a,mode:t<10&&t%4<2?'flash':''});
  // the eye's light goes out last
  if(t<110){const [ex,ey]=eyeAt(pose,i),ox=face*(ex-30)/2,oy=p.hh+(ey-62)/2,ea=t<70?1:Math.max(0,1-(t-70)/40);g.globalAlpha=ea;glow(ox,oy,5,'#7ff6ff',.8);g.globalAlpha=1}
  g.restore();return}
 _dh();
 if(!deadT&&lowHP()&&!host&&!(state=='cut'&&CUT&&CUT.hide)&&!CUR.down){const [pose,i]=myPose(p),face=pose=='wall'?-p.wall:p.face;
  if(tick%120<6){const [ex,ey]=eyeAt(pose,i);g.save();g.translate(p.x,p.y);g.rotate(AN.flipT?(1-AN.flipT/18)*Math.PI*2*face:pose=='run'?.07*face:0);const ox=face*(ex-30)/2,oy=p.hh+(ey-62)/2;glow(ox,oy,7,'#ff2030',.9);R(ox-.8,oy-.5,1.6,1,'#ff3a3a');g.restore()}
  if(pose=='pant'&&tick%64==0)parts.push({x:p.x+p.face*6,y:p.y-5,vx:p.face*.35,vy:-.15,g:0,t:30,m:30,c:'rgba(230,235,255,.5)',s:2})}}}
// screen: drained of colour as you fall; a slow red heartbeat when you're nearly gone
{const _dsc=drawScene;drawScene=function(){_dsc();
 if(deadT){const k=Math.min(1,deadT/50);g.globalCompositeOperation='saturation';g.fillStyle=`rgba(128,128,128,${k*.9})`;g.fillRect(0,0,VW,VH);g.globalCompositeOperation='source-over';
  const vg=g.createRadialGradient(VW/2,VH/2,40,VW/2,VH/2,200);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,`rgba(40,0,8,${k*.7})`);g.fillStyle=vg;g.fillRect(0,0,VW,VH)}
 else if(state=='play'&&lowHP()){const ph=(tick%70)/70,beat=ph<.12?Math.sin(ph/.12*Math.PI):ph>.18&&ph<.3?Math.sin((ph-.18)/.12*Math.PI)*.6:0;
  const vg=g.createRadialGradient(VW/2,VH/2,70,VW/2,VH/2,200);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,`rgba(160,10,30,${.18+beat*.22})`);g.fillStyle=vg;g.fillRect(0,0,VW,VH);
  if(tick%70==0&&AC&&OPT.sfx)drum('k',AC.currentTime,.35,sfxBus)}}}
{const _dw=drawParts;drawParts=function(){_dw();drawPops()}}

// ---------------- crouching and crawling ----------------
Object.assign(HERO,{crawl:i=>{const a=i/4*Math.PI*2;return {cr:6,ln:4,bob:Math.abs(Math.sin(a))*.6,cw:5,cu:2,f1:[24+Math.sin(a)*4,62],f2:[38+Math.sin(a+Math.PI)*4,62],fh:[44+Math.sin(a)*2,48],bh:[26,50],sa:1.2}}});
SCACHE.clear();
function standUp(p){if(!p.crouch)return true;const t={x:p.x,y:p.y-4,hw:p.hw,hh:9};if(blocked(t,t.x,t.y))return false;p.crouch=false;p.y-=4;p.hh=9;p._s=undefined;return true}
{const _pu=playerUpdate;playerUpdate=function(k){const p=me;if(CUR.down||host||MOD.fly||deadT){if(p.crouch)standUp(p);return _pu(k)}
 const want=k.d&&p.on&&!k.jump&&!p.atk&&!p.dash&&!p.heal;
 if(want&&!p.crouch){p.crouch=true;p.y+=4;p.hh=5;p._s=undefined}else if(!want&&p.crouch)standUp(p);
 const k2=p.crouch?Object.assign({},k,{d:false,dashP:false,dash:false}):k;_pu(k2);
 if(p.crouch){moveX(p,-p.vx*.6);if(!p.on)standUp(p);p.cwalk=(p.cwalk||0)+Math.abs(p.vx)}}}
{const _mp=myPose;myPose=function(p){if(p.crouch&&!deadT)return Math.abs(p.vx)>.25?['crawl',Math.floor((p.cwalk||0)/5)%4]:['crouch',0];return _mp(p)}}
// crouched and far away, you're hard to spot
{const _cs=canSee;canSee=function(f,o){if(o&&o.crouch&&Math.abs(o.x-f.x)>80)return false;return _cs(f,o)}}
{const _lc=loadChapter;loadChapter=function(i,keep){_lc(i,keep);if(me)me.crouch=false;POPS=[]}}
// a body falls to the ground before it kneels
{const _up=update;update=function(k){_up(k);if(deadT&&me&&!CUR.down&&!host){for(let i=0;i<4;i++){if(blocked(me,me.x,me.y+1)||oneWayBelow(me,me.y,me.y+1))break;me.y+=1}}}}
