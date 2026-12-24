// ===== input, game flow, saving, main loop =====
let state='title',sub='press',menuSel=0,fadeA=1,fadeTo=0,fadeCb=null,endT=0;
const keys={};
const wake=()=>{audioInit()};
addEventListener('keydown',e=>{keys[e.code]=true;if(!e.metaKey&&!e.ctrlKey)e.preventDefault();wake()});addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('pointerdown',wake);addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
let prev={};
function readInput(){const pads=navigator.getGamepads?navigator.getGamepads():[];let p=null;for(const q of pads)if(q){p=q;break}
 padOn=!!p;const b=i=>!!(p&&p.buttons[i]&&p.buttons[i].pressed),ax=i=>p&&p.axes[i]||0,K=c=>!!keys[c];
 const n={l:K('ArrowLeft')||K('KeyA')||b(14)||ax(0)<-.4,r:K('ArrowRight')||K('KeyD')||b(15)||ax(0)>.4,u:K('ArrowUp')||K('KeyW')||b(12)||ax(1)<-.5,d:K('ArrowDown')||K('KeyS')||b(13)||ax(1)>.5,
  jump:K('Space')||K('KeyZ')||K('KeyK')||b(0),atk:K('KeyX')||K('KeyJ')||b(2),dash:K('ShiftLeft')||K('ShiftRight')||K('KeyC')||K('KeyL')||b(7)||b(6)&&false,bolt:K('KeyF')||K('KeyV')||K('KeyI')||b(5),
  heal:K('KeyR')||K('KeyH')||b(4),veil:K('KeyE')||K('KeyO')||b(3),poss:K('KeyQ')||K('KeyP')||b(1),pause:K('Escape')||b(9),map:K('KeyM')||b(8),wheel:K('Tab')||b(6),mod:K('Backquote')||b(17),tabL:K('KeyQ')||b(4),tabR:K('KeyE')||b(5),f1:K('Digit1'),f2:K('Digit2'),f3:K('Digit3'),f4:K('Digit4'),
  ok:K('Enter')||K('Space')||K('KeyZ')||K('KeyX')||b(0),back:K('Escape')||K('Backspace')||b(1)};
 for(const k in n)n[k+'P']=n[k]&&!prev[k];prev=n;return n}
// saving
function save(){try{const s={ch:CH,shrine:CS.shrine,lit:[...CS.lit],cleared:[...CS.cleared],shard:CS.shard,top:Math.max(mainOf(CH),loadSave()?.top||0)};localStorage.setItem('hollowveil-r',JSON.stringify(s))}catch(e){}saveSeen()}
function loadSave(){try{return JSON.parse(localStorage.getItem('hollowveil-r'))}catch(e){return null}}
function fade(cb){fadeTo=1;fadeCb=cb}
function fadeIn(){fadeTo=0}
function startChapter(i,fromSave){fade(()=>{if(fromSave){const s=loadSave();CS={shrine:s.shrine,lit:new Set(s.lit),cleared:new Set(s.cleared),shard:s.shard,boss:false};loadChapter(i,true)}else loadChapter(i);
 me.mana=0;save();fadeIn();playSong(CD.music);songCalm=true;
 const go=()=>{state='play';banner=['CHAPTER '+CD.num,CD.title,CD.sub];bannerT=260};
 if(fromSave)go();else playCut(introCut(),()=>talk(CD.intro,go))})}
function nextChapter(){const n=nextOf(CH);if(n>=CHAPTERS.length)return;sfx('select');fade(()=>{CS=newProgress();loadChapter(n);save();fadeIn();playSong(CD.music);playCut(introCut(),()=>talk(CD.intro,()=>{state='play';banner=['CHAPTER '+CD.num,CD.title,CD.sub];bannerT=260}))});state='trans'}
function menuItems(){const s=loadSave();if(sub=='main')return [['PLAY','files'],['CONTROLS','ctrl'],['SETTINGS','set']];
 if(sub=='chap'){const top=s?s.top:0,L=[];for(let i=0;i<=Math.min(top,MAINN-1);i++){L.push([CHAPTERS[i].num+'  ·  '+CHAPTERS[i].title,'ch'+i]);const As=(typeof PARTS_AFTER!='undefined'&&PARTS_AFTER[i])||(ACT_AFTER[i]!=null?[ACT_AFTER[i]]:[]);for(const a of As)if(top>i||s&&s.ch==a)L.push([CHAPTERS[a].num+'  ·  '+CHAPTERS[a].title,'ch'+a])}return [...L,['BACK','back']]}
 if(sub=='bonus'){const top=s?s.top:0;return [...CHAPTERS.slice(BONUS0).map((c,i)=>BONUS0+i).filter(i=>bonusOpen(i,top)).map(i=>[CHAPTERS[i].num+'  '+CHAPTERS[i].title,'b'+i]),['BACK','back']]}
 if(sub=='opt'||sub=='popt')return [['MUSIC   '+'◆'.repeat(OPT.music)+'◇'.repeat(10-OPT.music),'mus'],['SOUND   '+'◆'.repeat(OPT.sfx)+'◇'.repeat(10-OPT.sfx),'sfx'],['SCREEN SHAKE   '+(OPT.shake?'ON':'OFF'),'shk'],['BACK','back']];
 if(sub=='pause')return [['RESUME','res'],['MAP','map'],['RETURN TO LAST SHRINE','shr'],['CONTROLS','pctrl'],['OPTIONS','popt'],['QUIT TO TITLE','quit']];return []}
function menuInput(k){if(sub=='files'){fsInput(k);return}if(sub=='set'){if(!CAP&&k.backP){sub='main';menuSel=0;sfx('menu');return}settingsInput(k);return}if(sub=='press'){if(Object.keys(k).some(x=>x.endsWith('P')&&k[x])){sub='main';menuSel=0;sfx('select')}return}const items=menuItems();if(sub=='ctrl'||sub=='pctrl'){if(k.okP||k.backP){sub=sub=='ctrl'?'main':'pause';menuSel=0;sfx('menu')}return}
 if(k.uP){menuSel=(menuSel+items.length-1)%items.length;sfx('menu')}if(k.dP){menuSel=(menuSel+1)%items.length;sfx('menu')}
 const it=items[menuSel]&&items[menuSel][1];
 if((sub=='opt'||sub=='popt')&&(k.lP||k.rP)){const d=k.rP?1:-1;if(it=='mus')OPT.music=clamp(OPT.music+d,0,10);if(it=='sfx'){OPT.sfx=clamp(OPT.sfx+d,0,10)}if(it=='shk')OPT.shake=OPT.shake?0:1;saveOpt();sfx('menu')}
 if(k.backP&&state=='pause'&&sub=='pause'){state='play';return}
 if(k.backP&&sub!='main'&&sub!='pause'){sub=state=='pause'?'pause':(FS&&(sub=='chap'||sub=='bonus')?'files':'main');menuSel=0;sfx('menu');return}
 if(!k.okP||!it)return;if(state=='title'&&!CSDONE&&(it=='cont'||it=='new'||it=='mp'||/^(ch|b)\d/.test(it))){const sel=menuSel,sb=sub;csOpen(true,()=>{CSDONE=true;sub=sb;menuSel=sel;const ch=CX.char;menuInput({okP:true});CX.char=ch;saveX();CSDONE=false});return}sfx('select');
 switch(it){case 'cont':{const s=loadSave();startChapter(s.ch,true);break}case 'new':clearSeen();seen=null;resetX();WAYPT=null;startChapter(0,false);break;case 'bonus':sub='bonus';menuSel=0;break;case 'files':fsOpen(false);break;case 'mpfiles':fsOpen(true);break;case 'mp':{const s=loadSave();if(s)startChapter(s.ch,true);else{clearSeen();seen=null;startChapter(0,false)}break}case 'set':sub='set';sRow=0;sCol=0;break;case 'map':openMap();break;case 'chap':sub='chap';menuSel=0;break;case 'ctrl':sub='ctrl';break;case 'opt':sub='opt';menuSel=0;break;
  case 'back':sub=state=='pause'?'pause':(FS&&(sub=='chap'||sub=='bonus')?'files':'main');menuSel=0;break;case 'mus':OPT.music=(OPT.music+1)%11;saveOpt();break;case 'sfx':OPT.sfx=(OPT.sfx+1)%11;saveOpt();break;case 'shk':OPT.shake=OPT.shake?0:1;saveOpt();break;
  case 'res':state='play';break;case 'shr':state='play';fade(()=>{respawnAtShrine();fadeIn()});break;case 'pctrl':sub='pctrl';break;case 'popt':sub='popt';menuSel=0;break;
  case 'quit':fade(()=>{state='title';sub='main';menuSel=0;fadeIn();playSong('title')});break;
  default:if(it.startsWith('ch')){const i=+it.slice(2);CS=newProgress();startChapter(i,false)}else if(/^b\d/.test(it))startChapter(+it.slice(1),false)}}
function storyInput(k){if(k.okP||k.atkP||k.jumpP){const s=script[line][1];if(typed<s.length){typed=s.length;return}sfx('menu');if(++line>=script.length){line=0;const f=storyThen;storyThen=null;state='play';f&&f()}else typed=0}}
function step(k){tick++;
 if(fadeTo==1){fadeA=Math.min(1,fadeA+.05);if(fadeA>=1&&fadeCb){const f=fadeCb;fadeCb=null;f()}}else fadeA=Math.max(0,fadeA-.04);
 if(state=='chars'){csInput(k);return}
 if(state=='cut'){cutStep(k);return}
 if(state=='title'){menuInput(k);return}
 if(state=='pause'){pauseInput(k);return}
 if(state=='mod'){modInput(k);return}
 if(state=='map'){mapInput(k);return}
 if(state=='story'){storyInput(k);partsUpdate();camUpdate(k);songCalm=true;return}
 if(state=='end'){endT++;if(endT>200&&(k.okP||k.pauseP)){fade(()=>{state='title';sub='main';menuSel=0;fadeIn();playSong('title')})}return}
 if(state=='trans'){partsUpdate();return}
 if(state=='play'){if((k.pauseP||k.mapP)&&!deadT){wheelOpen=false;openPause(0);return}const k2=xStep(k);if(state!='play')return;if(k2){tick--;update(k2);revealTick()}
  songCalm=state=='story';songHot=foes.some(f=>f.alert>0&&f!==host)||!!(arena&&!arena.boss);
  if(boss&&!boss.intro&&!boss.dead)playSong(boss.k.song||(boss.id=='corvin'?'final':'boss'));else if(boss&&boss.dead&&boss.id=='corvin')playSong('ending');else if(!boss)playSong(CD.music);
  if(boss&&boss.dead&&arena&&arena.final&&state=='play'&&boss.at>90){}}}
// after the final outro
const _finish=finishArena;finishArena=function(a){if(a.final){state='end';endT=0;playSong('ending');save();try{const s=loadSave();s.top=MAINN-1;localStorage.setItem('hollowveil-r',JSON.stringify(s))}catch(e){}return}_finish(a)};
function render(){g.setTransform(SC,0,0,SC,0,0);g.imageSmoothingEnabled=false;
 if(state=='chars')drawCharSelect();
 else if(state=='map')drawMapScreen();
 else if(state=='title')drawTitleScreen();
 else if(state=='end'){drawTitleBG();R(0,0,VW,VH,`rgba(0,0,0,${Math.min(.55,endT/200)})`);const a=Math.min(1,endT/120);g.globalAlpha=a;drawLogo(54);serif('The door is shut. The candle is lit.',104,98,8,'#efe6d8',undefined,true);
  serif('THANK YOU FOR PLAYING',104,118,8,'#ffd9a0');serif('Story, art, music and code made with Claude',104,134,6.5,'#c9b9b0',undefined,true);if(endT>200)serif('PRESS SPACE',104,160,6.5,'#a9939a');g.globalAlpha=1}
 else{worldPass(drawScene);if(state=='play'||state=='story')drawHUD();if(state=='play'||state=='mod')drawXHUD();drawCard();
  if(deadT){const a=clamp((deadT-62)/45,0,1);R(0,0,VW,VH,`rgba(0,0,0,${a*.7})`);g.globalAlpha=a;serif('YOU FELL',VW/2,VH/2,16,'#efe6d8');serif('the candle will remember you',VW/2,VH/2+14,7,'#c9b9b0',undefined,true);g.globalAlpha=1}
  if(state=='story')drawDialog();
  if(state=='pause')drawPause();if(state=='mod')drawMod();if(state=='cut')drawCut()}
 if(fadeA>0){R(0,0,VW,VH,`rgba(0,0,0,${fadeA})`)}}
let last=performance.now(),acc=0;
// the next frame is always booked first, so an error in one frame is logged and the game carries on instead of stopping
let loopErrs=0;function loopErr(e){if(++loopErrs<=20)console.error(e,e&&e.stack)}
function loop(ts){requestAnimationFrame(loop);acc+=Math.min(100,ts-last);last=ts;let n=0;
 while(acc>=1000/60&&n<4){try{step(readInput());musicTick()}catch(e){loopErr(e)}acc-=1000/60;n++}if(n==4)acc=0;try{render()}catch(e){loopErr(e)}}
function boot(){fadeA=1;fadeTo=0;requestAnimationFrame(loop);const tryPlay=()=>{audioInit();playSong(state=='title'?'title':CD?CD.music:'title')};addEventListener('keydown',tryPlay,{once:true});addEventListener('pointerdown',tryPlay,{once:true})}
// FPS counter (Settings > FPS COUNTER): average over half a second of real frames
let fpsLast=0,fpsN=0,fpsT=0,fpsShow=0;
{const _rn=render;render=function(){_rn();const now=performance.now();if(fpsLast){fpsT+=now-fpsLast;fpsN++;if(fpsT>=500){fpsShow=Math.round(fpsN*1000/fpsT);fpsN=0;fpsT=0}}fpsLast=now;
 if(!OPT.fps||!fpsShow)return;g.setTransform(SC,0,0,SC,0,0);const s=fpsShow+' FPS',c=fpsShow>=55?'#9fe6a0':fpsShow>=28?'#ffd27a':'#ff8080';R(2,VH-10,30,8,'rgba(6,3,10,.75)');txt(s,17,VH-4,c,'center',4,FPIX,null)}}
// game logic always works in world units (camera, distances); drawing switches per pass
{const _st=step;step=function(k){worldMode();try{_st(k)}finally{uiMode()}}}
boot();
