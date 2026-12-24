// ===== the version selector =====
// The first screen: CLASSIC (the original), REMASTERED (the remaster as it first shipped, v1.3) or NEWEST (this game,
// with Infinite Arcade, the Wilds, the level builder and the richer art). Each keeps its own saves. The choice is
// remembered and highlighted next time; CHANGE VERSION on the title menu, or holding OPTIONS (Esc) inside Classic
// or Remastered, comes back here.
const VERSIONS=[
 {id:'classic',name:'CLASSIC',tag:'THE ORIGINAL',lines:['Where it all began.','Four chapters of','pure pixel platforming.']},
 {id:'newest',name:'INFINITE',get tag(){return 'VERSION '+COLLECTION_BUILD+'  ·  RECOMMENDED'},lines:['Everything, and more: Infinite Arcade,','six new lands in the Wilds, the level','builder, rumble, richer art and sound.']},
 {id:'remastered',name:'REMASTERED',tag:'VERSION 1.3',lines:['The remaster as','it first shipped.','Forms, co-op, bosses.']}];
const COLLECTION_BUILD='2.12';// shown on the selector, so you can tell which build is installed
let VS={sel:1,t:0,go:null,booted:false};
try{const v=localStorage.getItem('hollowveil-version');const i=VERSIONS.findIndex(q=>q.id==v);if(i>=0)VS.sel=i}catch(e){}
function versionsOpen(){state='versions';VS.t=0;VS.go=null;fadeA=1;fadeTo=0;songName='';if(AC)playSong('title')}
// ---------- Remastered v1.3, running inside ----------
let RM=null,RMraf=null,RMclock=0,RMhold=0,RMin=0,RMstat={frames:0,err:'',stage:''};
const RMmark=s=>{RMstat.stage=s;try{if(typeof N!='undefined'&&N.mark)N.mark('REMASTERED: '+s)}catch(e){}};
function rmStorage(){// its own saves, in its own private Storage (it patches Storage.prototype for its save files, so it gets its own)
 const P='rm:',get=k=>rawGet(k),set=(k,v)=>rawSet(k,v),del=k=>rawDel(k);
 // the first time, progress is carried over from the shared save (chapters it doesn't have become its last main chapter)
 try{if(get(P+'hollowveil-seeded')==null){set(P+'hollowveil-seeded','1');
  for(const k of ['hollowveil-opt','hollowveil-keys','hollowveil-slot','hollowveil-x@0','hollowveil-x@1','hollowveil-x@2','hollowveil-r@0','hollowveil-r@1','hollowveil-r@2','hollowveil-map@0','hollowveil-map@1','hollowveil-map@2']){
   let v=get(k);if(v==null)continue;
   if(/^hollowveil-r/.test(k)){try{const o=JSON.parse(v);if(o.ch>=18){o.ch=Math.min(o.top||0,5);o.shrine=-1;o.lit=[];o.cleared=[]}o.top=Math.min(o.top||0,5);v=JSON.stringify(o)}catch(e){continue}}
   if(/^hollowveil-x/.test(k)){try{const o=JSON.parse(v);if(Array.isArray(o.bonus))o.bonus=o.bonus.filter(b=>b<18);v=JSON.stringify(o)}catch(e){continue}}
   if(/^hollowveil-map/.test(k)){try{const o=JSON.parse(v);for(const q in o)if(+q>=18)delete o[q];v=JSON.stringify(o)}catch(e){continue}}
   set(P+k,v)}}}catch(e){}
 function St(){}
 St.prototype.getItem=function(k){const v=get(P+k);return v==null?null:v};
 St.prototype.setItem=function(k,v){set(P+k,String(v))};
 St.prototype.removeItem=function(k){del(P+k)};
 return {Storage:St,ls:new St()}}
function rmStart(){
 audioInit&&audioInit();
 if(!RM){const L={};RM={L,bus:AC?AC.createGain():null};if(RM.bus)RM.bus.connect(AC.destination);
  const proxyAC=()=>AC?new Proxy(AC,{get:(t,p)=>p==='destination'?RM.bus:(typeof t[p]=='function'?t[p].bind(t):t[p])}):undefined;
  const win={AudioContext:function(){return proxyAC()},webkitAudioContext:null};
  const doc={getElementById:id=>document.getElementById(id),createElement:t=>document.createElement(t)};
  const ael=(type,fn)=>{(L[type]=L[type]||[]).push(fn)};
  // its loop starts its clock from performance.now(); start ours from the same moment, or it waits that long
  // (all the time since the game launched) before its first update, behind its black fade
  RMclock=performance.now();RMmark('STARTING');try{const st=rmStorage();RMmark('LOADING');RM.api=REMASTER_BOOT(doc,win,ael,cb=>{RMraf=cb},st.ls,st.Storage,SC);RMmark(RMraf?'LOADED':'LOADED, NO FRAME BOOKED')}catch(e){console.error(e,e&&e.stack);RMstat.err=String(e&&e.message||e);RMmark('FAILED TO LOAD');RM=null}}
 if(RM&&RM.bus)RM.bus.gain.setValueAtTime(1,AC.currentTime);
 if(AC&&songGain)songGain.gain.setTargetAtTime(0,AC.currentTime,.3);songName='';
 state='remastered';RMhold=0;RMin=0;
 // the remaster starts on its own title; let it think a key was pressed so its sound starts
 if(!RM)return;rmSend('keydown',{code:'',key:'',repeat:false,preventDefault(){}});rmSend('keyup',{code:'',key:'',preventDefault(){}})}
function rmSend(type,e){if(RM&&RM.L[type])for(const fn of RM.L[type]){try{fn(e)}catch(x){console.error(x)}}}
function rmExit(){if(RM&&RM.bus)RM.bus.gain.setTargetAtTime(0,AC.currentTime,.05);rmSend('blur',{});versionsOpen()}
for(const t of ['keydown','keyup','pointerdown','blur'])addEventListener(t,e=>{if(state=='remastered')rmSend(t,e)});
// ---------- the selector screen ----------
function versionsChoose(i){const v=VERSIONS[i];try{localStorage.setItem('hollowveil-version',v.id)}catch(e){}sfx('select');
 fade(()=>{if(v.id=='classic'){classicStart()}else if(v.id=='remastered'){rmStart()}else{state='title';sub='press';menuSel=0;songName='';playSong('title')}fadeIn()})}
{const _st=step;step=function(k){
 if(!VS.booted){VS.booted=true;if(state=='title'&&sub=='press')state='versions'}
 if(state=='versions'){VS.t++;if(fadeA>0&&fadeTo==0)fadeA=Math.max(0,fadeA-.04);if(fadeCb){_st({});return}
  if(VS.t>10){if(k.lP||k.uP){VS.sel=(VS.sel+2)%3;sfx('menu')}if(k.rP||k.dP){VS.sel=(VS.sel+1)%3;sfx('menu')}if(k.okP||k.jumpP){audioInit&&audioInit();versionsChoose(VS.sel)}}return}
 if(state=='remastered'){RMin++;RMclock+=1000/60;const p=[...(navigator.getGamepads?.()||[])].filter(x=>x),opt=p.some(q=>q.buttons[9]?.pressed)||keys.Escape;
  RMhold=opt?RMhold+1:0;if(RMhold>=90){rmExit()}if(fadeCb)_st({});return}
 _st(k)}}
// leaving Classic comes back here too
classicExit=function(){versionsOpen()};
function versionCard(i,X,Y,W,H,big){const v=VERSIONS[i],on=i==VS.sel,t=tick;
 g.save();if(on)g.translate(0,Math.sin(t/20)*1.2);
 if(big)glow(X+W/2,Y+H/2,W*1.1,'#ff3050',on?.28:.16);
 R(X-2,Y-2,W+4,H+4,on?'rgba(255,210,122,.95)':big?'rgba(201,164,106,.55)':'rgba(120,100,140,.3)');R(X,Y,W,H,'#0a0610');
 const ph=H*(big?.56:.5);g.save();g.beginPath();g.rect(X,Y,W,ph);g.clip();g.imageSmoothingEnabled=true;
 if(v.id=='classic')g.drawImage(classicLogo(),X+(W-ph)/2,Y,ph,ph);
 else if(v.id=='remastered'){const c=paintCover();g.drawImage(c,c.width*.28,0,c.width*.6,c.height,X-W*.05,Y,W*1.1,ph)}
 else{const P=panoBuild();if(P.ready){const u=PPX,ox=((t*.3)%(P.len-240))*u;g.drawImage(P.back,ox,0,240*u,180*u,X,Y,W*1.3,ph*1.3);g.drawImage(P.front,ox,0,240*u,180*u,X,Y,W*1.3,ph*1.3)}else R(X,Y,W,ph,'#140a1c')}
 g.restore();g.imageSmoothingEnabled=false;
 const gr=g.createLinearGradient(0,Y+ph-14,0,Y+ph);gr.addColorStop(0,'rgba(10,6,16,0)');gr.addColorStop(1,'rgba(10,6,16,1)');g.fillStyle=gr;g.fillRect(X,Y+ph-14,W,14);
 if(big){serif(v.name,X+W/2,Y+ph+14,on?15:13,'#ffffff');txt(v.tag,X+W/2,Y+ph+23,'#ffd27a','center',3.8);v.lines.forEach((l,k)=>serif(l,X+W/2,Y+ph+34+k*8,6,on?'#e8dcc4':'#b8a8b0','center',true))}
 else{serif(v.name,X+W/2,Y+ph+11,on?8.5:7.5,on?'#f0e6e0':'#a898a8');txt(v.tag,X+W/2,Y+ph+18,on?'#d8b870':'#6a5a70','center',3.2);v.lines.forEach((l,k)=>serif(l,X+W/2,Y+ph+27+k*7,5,on?'#c8bcb8':'#6a5a70','center',true))}
 // the side cards sit back unless chosen
 if(!big&&!on)R(X-2,Y-2,W+4,H+4,'rgba(5,2,10,.45)');
 g.restore()}
{const _rn=render;render=function(){
 if(state=='versions'||(!VS.booted&&state=='title'&&sub=='press')){g.setTransform(SC,0,0,SC,0,0);g.imageSmoothingEnabled=false;R(0,0,VW,VH,'#05020a');
  glow(VW/2,VH*.55,170,'#2a0a2a',.7);
  for(let i=0;i<40;i++){const sp=.15+rnd(i*2.9)*.35,x=rnd(i*8.3)*VW,y=VH-((tick*sp+rnd(i)*200)%(VH+10));g.fillStyle=`rgba(255,170,130,${.15+rnd(i*4)*.35})`;g.fillRect(x,y,.7,.7)}
  g.save();g.shadowColor='#ff3050';g.shadowBlur=10;serif('H O L L O W V E I L',VW/2,22,14,'#fff7ea');g.restore();
  txt('CHOOSE A VERSION',VW/2,32,'#b9a4ff','center',3.8);
  // a soft spotlight on the newest, the others set back either side
  {const sp=g.createRadialGradient(VW/2,VH*.52,20,VW/2,VH*.52,VW*.55);sp.addColorStop(0,'rgba(0,0,0,0)');sp.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=sp;g.fillRect(0,0,VW,VH)}
  const BW=124,BH=126,SW=70,SH=96,cx=VW/2;
  versionCard(0,cx-BW/2-14-SW,38+(BH-SH)/2,SW,SH,false);versionCard(2,cx+BW/2+14,38+(BH-SH)/2,SW,SH,false);versionCard(1,cx-BW/2,38,BW,BH,true);
  txt(padOn?'◀ ▶ CHOOSE     ✕ PLAY':'← → CHOOSE     ENTER PLAY',VW/2,VH-3,'#9a90a8','center',3.6);txt('COLLECTION '+COLLECTION_BUILD,VW-6,VH-3,'#5a4a60','right',3.2);
  if(fadeA>0)R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`);return}
 if(state=='remastered'){const cb=RMraf;RMraf=null;if(cb){try{cb(RMclock);RMstat.frames++;if(RMstat.frames==1)RMmark('RUNNING')}catch(e){console.error(e,e.stack);RMstat.err=String(e&&e.message||e);if(!RMraf)RMraf=cb}}
  // its own picture is already on the canvas; add the way home
  g.setTransform(SC,0,0,SC,0,0);const hint=RMhold>0?'KEEP HOLDING TO CHANGE VERSION':RMin<360?(padOn?'HOLD OPTIONS TO CHANGE VERSION':'HOLD ESC TO CHANGE VERSION'):'';
  if(hint){g.save();g.globalAlpha=RMhold>0?1:Math.min(1,(360-RMin)/60);R(VW-122,VH-11,120,9,'rgba(0,0,0,.6)');txt(hint,VW-62,VH-4.5,'#d8c8c0','center',3.4);
   if(RMhold>0)R(VW-122,VH-2.5,120*RMhold/90,1,'#ffd27a');g.restore()}
  // if it has not drawn, say so and why, instead of a black screen
  if((RMin>90&&RMstat.frames<2)||(RMstat.err&&RMstat.frames<30)){g.save();g.globalAlpha=1;R(10,VH/2-26,VW-20,52,'rgba(10,4,14,.92)');R(10,VH/2-26,VW-20,.7,'#ffd27a');
   serif(RMstat.err?'REMASTERED HIT A PROBLEM':'REMASTERED IS NOT DRAWING',VW/2,VH/2-12,9,'#ff9aa8');
   txt('STEP: '+RMstat.stage+'   ·   FRAMES '+RMstat.frames+'   ·   WAITED '+Math.floor(RMin/60)+'S',VW/2,VH/2,'#e8dcc4','center',3.6);
   if(RMstat.err)txt(RMstat.err.toUpperCase().slice(0,90),VW/2,VH/2+9,'#ffd27a','center',3.4);
   txt('PLEASE TAKE A PHOTO  ·  HOLD OPTIONS TO GO BACK',VW/2,VH/2+19,'#a89cb8','center',3.4);g.restore()}
  if(fadeA>0&&fadeCb)R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`);return}
 _rn()}}
// the title menu: CHANGE VERSION
MENUDESC.version='Play Classic, Remastered or Infinite (this one).';
{const _mi=menuItems;menuItems=function(){const r=_mi();if(sub=='main'&&state=='title'){r.splice(r.length,0,['CHANGE VERSION','version'])}return r}}
{const _mn=menuInput;menuInput=function(k){if(state=='title'&&sub=='main'&&k.okP){const it=menuItems()[menuSel];if(it&&it[1]=='version'){sfx('select');fade(()=>{versionsOpen();fadeIn()});return}}_mn(k)}}
// HollowVeil Classic is chosen here now, not from the title menu
{const _mi=menuItems;menuItems=function(){return _mi().filter(q=>q[1]!='classic')}}
